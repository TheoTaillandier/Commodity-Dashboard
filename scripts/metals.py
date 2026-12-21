"""Comparisons of published monthly World Bank averages. No exchange feed."""
from datetime import date
import math
import re
import json

REPORT = 'https://www.worldbank.org/en/research/commodity-markets'
METALS = {'copper': ('Copper','Cuivre'), 'aluminum':('Aluminum','Aluminium'),
          'nickel':('Nickel','Nickel'), 'zinc':('Zinc','Zinc')}


def parse(rows, today):
    header = next((i for i, r in enumerate(rows) if 'Copper' in r.values()), None)
    if header is None:
        raise ValueError('Metal header missing')
    series, metrics = {}, []
    for key, (title, label) in METALS.items():
        matches = [col for col, value in rows[header].items() if value == title]
        if len(matches) != 1 or rows[header+1].get(matches[0]) != '($/mt)':
            raise ValueError('Ambiguous column or invalid metal unit')
        quotes = {}
        for record in rows[header+2:]:
            tag = record.get('A','')
            if not re.fullmatch(r'20\d\dM\d\d', tag):
                continue
            month = date(int(tag[:4]), int(tag[-2:]), 1)
            if month >= today.replace(day=1) or month.year < today.year-4:
                continue
            try:
                price = float(record.get(matches[0], ''))
            except (TypeError, ValueError):
                continue
            if month in quotes or not math.isfinite(price) or not 100 < price < 200000:
                raise ValueError('Duplicate or implausible monthly price')
            quotes[month] = price
        points = []
        for month, price in sorted(quotes.items()):
            previous = quotes.get(month.replace(year=month.year-1))
            if previous is not None and month.year >= today.year-3:
                points.append({'date':month.isoformat(),'value':round(100*(price/previous-1),3)})
        if len(points)<12 or (today-date.fromisoformat(points[-1]['date'])).days > 95:
            raise ValueError('Metal history incomplete')
        metric_key = 'metal_yoy_'+key
        series[metric_key] = points
        end, prev = points[-1], points[-2]
        adjacent = (date.fromisoformat(end['date'])-date.fromisoformat(prev['date'])).days <= 31
        metrics.append(dict(id=metric_key,sector='metals',label=label+' · moyenne en dollars',
                            value=end['value'],unit='% sur 1 an',source_key='metals_monthly',
                            change=round(end['value']-prev['value'],3) if adjacent else None,
                            comparison='points vs mois précédent' if adjacent else 'mois précédent absent',
                            as_of=end['date'][:7],source='Banque mondiale · Pink Sheet',url=REPORT,
                            max_age_days=67,detail='Variation sur douze mois de la moyenne mensuelle en $/t'))
    periods = {m['as_of'] for m in metrics}
    if len(periods)!=1:
        raise ValueError('Unaligned metals')
    return dict(as_of=periods.pop(), metrics=metrics, series=series, url=REPORT,
                licence='World Bank Commodity Prices, CC BY 4.0, variations calculées',
                provenance='Banque mondiale · Pink Sheet · variations sur douze mois')


def seed(snapshot, root):
    path=root/'data/metals_reference.json'
    if not path.exists():
        return snapshot
    reference=json.loads(path.read_text(encoding='utf-8'))
    sources=snapshot['sources']
    if sources.get('metals_monthly',{}).get('as_of','')>=reference['as_of']:
        return snapshot
    old={m['id']:m for m in snapshot['metrics']}
    old.update({m['id']:m for m in reference.pop('metrics')})
    snapshot['metrics']=list(old.values())
    snapshot['history'].update(reference.pop('series'))
    sources.setdefault('metals_monthly',reference)
    return snapshot
