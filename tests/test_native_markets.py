from datetime import date, datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path
import json
import re
from unittest import TestCase
from zipfile import ZipFile

from scripts import markets
from scripts.build_dashboard import ROOT, pack_snapshot, build_dashboard
from scripts.update_data import build_snapshot


class NativePrices(TestCase):
    def setUp(self):
        self.today = date(2026, 12, 14)
        self.now = datetime(2026, 12, 14, 17, tzinfo=timezone.utc)

    def ecb(self, last="1.11", shift=0, extra="", header="Date,USD,GBP,JPY"):
        rows=[header]
        for j in range(55):
            d=self.today-timedelta(days=j+shift)
            rows.append(f"{d},{last if j == 0 else 1.10},0.81,159.1")
        text=BytesIO()
        with ZipFile(text, "w") as archive:
            archive.writestr("eurofxref-hist.csv", "\n".join(rows)+extra)
        return markets.fx(text.getvalue(), self.today)

    def test_fx_validates_currency_direction_and_order(self):
        fx=self.ecb()
        self.assertEqual(len(fx["series"]["fx_eurusd"]), 55)
        self.assertEqual(fx["metrics"][0]["unit"],"USD/EUR")
        self.assertAlmostEqual(fx["metrics"][0]["change"], .01)
        self.assertEqual(fx["series"]["fx_eurjpy"][-1]["date"],"2026-12-14")

    def test_fx_rejects_bad_rows(self):
        for args in (dict(last="NaN"),dict(last="222"),dict(shift=9),dict(shift=-1),
                     dict(extra="\n2026-12-14,1.1,0.8,150"),dict(header="Date,JPY,GBP,JPY")):
            with self.subTest(args=args), self.assertRaises(ValueError):
                self.ecb(**args)

    def test_pink_only_closed_months_and_valid_units(self):
        rows=[{k:v[0] for k,v in markets.PINK.items()},{k:v[1] for k,v in markets.PINK.items()}]
        for year in (2025, 2026):
            for m in range(1,13):
                rows.append(dict(dict.fromkeys(markets.PINK,"100"),A=f"{year}M{m:02}"))
        out=markets.pink(rows,self.today)
        self.assertEqual(out["as_of"],"2026-11")
        self.assertEqual(out["series"]["pink_corn"][-1]["date"],"2026-11-01")
        for broken in (rows+[rows[-2]],rows[:1]+[{**rows[1],"gold":"($/kg)"}]+rows[2:],
                       rows[:-2]+[{**rows[-2],"copper":"NaN"}]):
            with self.assertRaises(ValueError):
                markets.pink(broken,self.today)

    def test_failure_retention_and_stale_response(self):
        s=build_snapshot({},{"ecb_daily":self.ecb()},self.now)
        for outcome in (ValueError(), self.ecb(shift=1)):
            latest=build_snapshot(s,{"ecb_daily":outcome},self.now+timedelta(days=1))
            self.assertEqual(latest["sources"]["ecb_daily"]["status"],"error")
            self.assertEqual(latest["history"]["fx_eurusd"][-1],{"date":"2026-12-14","value":1.11})
        self.assertFalse(markets.due("ecb_daily",s,self.now+timedelta(hours=1)))
        self.assertTrue(markets.due("ecb_daily",s,self.now+timedelta(days=1)))

    def test_all_reference_levels_are_consistent(self):
        ref=json.loads((ROOT/"data/market_reference.json").read_text())
        self.assertEqual(set(ref["feeds"]),set(markets.FEEDS))
        for feed,block in ref["feeds"].items():
            for m in block["metrics"]:
                points=block["series"][m["id"]]
                self.assertEqual(m["value"],points[-1]["value"])
                self.assertTrue(points[-1]["date"].startswith(m["as_of"]))
                self.assertEqual([p["date"] for p in points],sorted(set(p["date"] for p in points)))
                self.assertEqual(m["source_key"],feed)

    def test_date_packing_rejects_duplicate_days(self):
        p={"date":"2026-01-02","value":0}
        with self.assertRaises(ValueError):
            pack_snapshot({"history":{"a":[p,p]}})

    def test_old_html_is_not_a_build_target(self):
        import shutil, tempfile
        with tempfile.TemporaryDirectory() as work:
            folder=Path(work)
            for name in ("app","data"):
                shutil.copytree(ROOT/name,folder/name)
            legacy=folder/"index.html"
            legacy.write_bytes(b"unchanged")
            new=build_dashboard(folder)
            self.assertEqual(new.name,"index2.html")
            self.assertEqual(legacy.read_bytes(),b"unchanged")
            self.assertIsNone(re.search(r"tradingview|tvwdb|<iframe|<script\s+src",new.read_text(),re.I))
