from datetime import datetime, date, timezone
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch, MagicMock
from urllib.error import HTTPError
import json
import xlrd

from scripts import eia, metals, update_data as data
from scripts.build_dashboard import pack_prices, pack_rte, load_snapshot


class EiaIntegrity(TestCase):
    def setUp(self):
        self.sheet = MagicMock(nrows=55)
        self.header = {(1, 0): 'Sourcekey', (1, 1): 'WCRFPUS2', (2, 0): 'Date',
                       (2, 1): 'Field production (Thousand Barrels per Day)'}
        self.sheet.cell_type.side_effect = lambda i, col: xlrd.XL_CELL_DATE if not col else xlrd.XL_CELL_NUMBER
        self.sheet.cell_value.side_effect = lambda i, col: self.header.get((i, col), 14000 + i if col else 46360 - (54-i)*7)

    def test_xls_units_and_change(self):
        r = eia.parse_sheet(self.sheet, 0, 'oil_production', date(2026, 12, 14))
        self.assertEqual((r['as_of'], r['metrics'][0]['value'], r['metrics'][0]['change']),
                         ('2026-12-04', 14.054, .001))
        self.header[2, 1] = 'Barrels'
        with self.assertRaises(ValueError):
            eia.parse_sheet(self.sheet, 0, 'oil_production', date(2026, 12, 14))

    def test_wrong_code_future_time_stale_and_outlier(self):
        for key, today in [('oil_imports', date(2026,12,14)), ('oil_production', date(2026,11,30)),
                           ('oil_production', date(2027,1,1))]:
            with self.assertRaises(ValueError):
                eia.parse_sheet(self.sheet, 0, key, today)
        self.header[54,1] = 100000000
        with self.assertRaises(ValueError):
            eia.parse_sheet(self.sheet, 0, 'oil_production', date(2026,12,14))

    def test_reference_not_allowed_to_overwrite_live(self):
        snapshot = {'history': {}, 'sources': {}, 'metrics': [], 'generated_at': '2026-12-14T11:00:00Z'}
        sample = eia.parse_sheet(self.sheet, 0, 'oil_production', date(2026,12,14))
        eia.apply(snapshot, 'oil_production', sample, snapshot['generated_at'])
        self.header[54,1] = 10000
        earlier = eia.parse_sheet(self.sheet, 0, 'oil_production', date(2026,12,14))
        eia.apply(snapshot, 'oil_production', earlier, snapshot['generated_at'], True)
        self.assertEqual(snapshot['metrics'][0]['value'], 14.054)
        self.assertEqual(snapshot['history']['oil_production'][-1]['value'], 14.054)

    def test_seed_integrity(self):
        s = load_snapshot()
        ids = {x["id"] for x in s["metrics"]}
        self.assertEqual(len(ids),len(s["metrics"]))
        self.assertTrue(ids.issuperset(eia.SPECS))
        for key in eia.SPECS:
            points = s["history"]["oil_prices"][key[6:]] if key.startswith("price_") else s["history"][key]
            self.assertEqual(sorted(set(p["date"] for p in points)), [p["date"] for p in points])
            self.assertTrue(len(points) >= 52)

    def test_daylight_saving_one_missing_quarter(self):
        start = int(datetime(2026,10,24,22,tzinfo=timezone.utc).timestamp())
        raw = dict(license_info='CC BY 4.0', unit='EUR/MWh',price=[-1]*99,
                   unix_seconds=[start+i*900 for i in range(99)])
        with self.assertRaisesRegex(ValueError, 'complete'):
            data.parse_power_daily(json.dumps(raw).encode(), date(2026,10,25), date(2026,10,25))

    def test_release_exceptions(self):
        for today, expected in [(date(2027,1,21), '2027-01-21T17:00:00+00:00'),
                                (date(2027,11,8), '2027-11-10T17:00:00+00:00')]:
            self.assertIn(expected, [e['at'] for e in data.verified_calendar(today)])

    @patch('scripts.update_data.sleep')
    @patch('scripts.update_data.urlopen')
    def test_retry_respects_embargo_and_denial(self, get, wait):
        reply = MagicMock()
        reply.__enter__.return_value.read.return_value = b'valid'
        get.side_effect = [HTTPError('https://example.org',429,'',{'Retry-After':'4'},None),reply]
        self.assertEqual(data.fetch('https://example.org'),b'valid')
        wait.assert_called_once_with(4)
        for code in [403,429]:
            get.reset_mock()
            get.side_effect=HTTPError('https://example.org',code,'',{'Retry-After':'720'},None)
            with self.assertRaises(HTTPError):
                data.fetch('https://example.org')
            self.assertEqual(get.call_count,1)

    def test_gap_not_extended_by_packing(self):
        p={'series':{'fr':[{'at':'2026-12-01T10:00:00+00:00','value':-12},
                            {'at':'2026-12-01T10:30:00+00:00','value':51}]}}
        self.assertEqual(len(pack_prices(p)['runs900']['fr']),2)
        self.assertEqual(len(pack_rte({'points':[{'a':1},{'b':2}]})['groups']),2)

    def test_change_with_gap_is_absent(self):
        raw = {'data':[dict(gasDayStart=d,full=55,gasInStorage=92,status='C',code='FR')
                       for d in ('2026-12-12','2026-12-10')]}
        self.assertIsNone(data.parse_gie(json.dumps(raw).encode(), 'fr')['metrics'][0]['change'])

    def test_wb_metal_matching_month_and_units(self):
        labels = [title for title,_ in metals.METALS.values()]
        rows = [dict(enumerate(labels)),dict.fromkeys(range(4),'($/mt)')]
        for year in (2024,2025):
            for month in range(1,13):
                rows.append({**dict.fromkeys(range(4),1000 if year==2024 else 1200),
                             'A':str(year)+'M'+str(month).zfill(2)})
        self.assertEqual(metals.parse(rows,date(2026,1,1))['metrics'][0]['value'],20)
        rows[1][0]='$/lb'
        with self.assertRaises(ValueError):
            metals.parse(rows,date(2026,1,1))

    def test_prices_reject_wrong_energy_denominator_and_conflicting_revisions(self):
        now=datetime(2026,12,14,tzinfo=timezone.utc)
        stamps=[int(now.timestamp())+900*i for i in range(26)]
        data1=dict(license_info='CC BY 4.0',unit='EUR/kWh',unix_seconds=stamps,price=[8]*26)
        with self.assertRaises(ValueError):
            data.parse_power_price(json.dumps(data1).encode(),'fr',now)
        data1['unit']='EUR/MWh'
        data1['price'].append(10)
        stamps.append(stamps[0])
        with self.assertRaises(ValueError):
            data.parse_power_price(json.dumps(data1).encode(),'fr',now)

    def test_revised_peak_can_move_earlier(self):
        previous={'sources':{'entsoe_fr':{'as_of':'2026-12-15T12:00:00+00:00'}},
                  'metrics':[{'id':'power_forecast_fr','value':50000,'as_of':'2026-12-15'}]}
        incoming={'as_of':'2026-12-14T20:00:00+00:00',
                  'metrics':[{'id':'power_forecast_fr','value':55000,'as_of':'2026-12-14'}]}
        s=data.build_snapshot(previous,{'entsoe_fr':incoming},datetime(2026,12,14,12,tzinfo=timezone.utc))
        self.assertEqual(s['metrics'][0]['value'],55000)

    def test_inventory_has_unique_entries(self):
        from scripts.audit import inventory
        rows=list(inventory())
        self.assertEqual(len(rows),len({r[0] for r in rows}))
        self.assertTrue(all(r[2] and r[4] and r[11]>0 for r in rows))
