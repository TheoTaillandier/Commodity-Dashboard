"""Write a reproducible UTF-8 data dictionary and coverage report to stdout."""
from datetime import datetime
import csv
import json
import math
import sys
from scripts.build_dashboard import load_snapshot, ROOT


def source_for(m):
    key = m["id"]
    if m.get("source_key"):
        return m["source_key"]
    if key.endswith(("_condition", "_harvest")) and not key.startswith("ag_fr_"):
        return "crop_progress"
    for prefix, src in (("price_henry","henry"), ("oil_norway","norway"), ("gas_fr","gie_fr"),
                        ("gas_eu","gie"), ("lng_fr","alsi_fr"), ("lng_eu","alsi"),
                        ("gas_","gas"),("power_forecast_fr","entsoe_fr"),("power_forecast_de","entsoe_de"),
                        ("power_","rte_power"), ("ag_fr_","cereobs"), ("ag_coffee","coffee"),
                        ("ag_cocoa","cocoa"),("ag_","wasde"),("metal_","metals"),("price_ttf","ttf_ngp")):
        if key.startswith(prefix):
            return src
    return key


def cadence(k):
    if k == "pink_monthly":
        return "Moyenne mensuelle, mois terminé"
    if k == "ecb_daily":
        return "Référence BCE, jour de publication"
    if k.startswith("power_price_"):
        return "J−1, pas de livraison 15 / 30 / 60 min"
    if k.startswith("entsoe_"):
        return "Prévision J−1, maximum des pas reçus"
    if k.startswith(("price_", "henry")):
        return "Séances, spot différé"
    if k.startswith(("gie","alsi")):
        return "Jour gazier, révisable"
    if k.startswith("oil_") or k=="gas":
        return "Hebdomadaire, semaine finissant le vendredi"
    return {"rte_power":"15 min provisoire","power_seasonal":"Jour de livraison complet",
            "wasde":"Rapport mensuel","cereobs":"Hebdomadaire en saison","coffee":"Campagne, PSD",
            "crop_progress":"Hebdomadaire en saison", "cocoa":"Trimestriel",
            "metals":"Annuel, estimation", "metals_monthly":"Moyenne mensuelle / même mois N−1",
            "norway":"Mensuel, relevé manuel", "ttf_monthly":"Mois écoulé, change mensuel BCE",
            "ttf_ngp":"Jour gazier, sous licence"}[k]


def coverage(points, key):
    if not points:
        return ["", "", 0, "", "", "", ""]
    stamps = [p.get("date",p.get("at")) for p in points]
    values = [p.get(key) for p in points]
    if (any(not isinstance(v,(float,int)) or not math.isfinite(v) for v in values)
            or len(set(stamps))!=len(stamps) or stamps!=sorted(stamps)):
        raise ValueError(f"Invalid order, duplicates or missing values near {stamps[-1]}")
    if len(points)==1:
        return [stamps[0],stamps[0],1,"",values[0],values[0],values[0]]
    parsed = [datetime.fromisoformat(d) for d in stamps]
    gap = max(((b-a).total_seconds()/3600 for a,b in zip(parsed,parsed[1:])),default=0)
    return [stamps[0],stamps[-1],len(values),round(gap,2),min(values),max(values),values[-1]]


def inventory(root=ROOT):
    snap = load_snapshot(root)
    src, h = snap["sources"],snap["history"]
    for m in sorted(snap["metrics"],key=lambda m:m["id"]):
        k, key = source_for(m),m["id"]
        feed=src[k]
        points=h.get(key,[])
        if key in ("price_brent","price_wti"):
            points=h["oil_prices"][key[6:]]
        if not points:
            points=[dict(date=m["as_of"],value=m["value"])]
        obs=m.get("observed_at") or m.get("target_at") or (feed.get("as_of") if m["sector"]=="power" else m["as_of"])
        yield [key,m["label"],m["unit"],m["source"],cadence(k),obs,m.get('published_at') or feed.get("published"),
               feed.get('checked_at'),feed["status"],*coverage(points,"value"),m["url"]]
    for key,k,label,unit in [('power_prices_daily','power_seasonal','France, moyenne day-ahead','€/MWh'),
                             ('ttf_monthly','ttf_monthly','TTF, moyenne mensuelle convertie','€/MWh')]:
        feed=src.get(k,{})
        yield [key,label,unit,feed.get('provenance'),cadence(k),feed.get('as_of'),feed.get('published'),
               feed.get('checked_at'),feed.get('status'),*coverage(h.get(key,[]),'value'),feed.get('url')]
    prices=json.loads((root/'data/power_prices.json').read_text(encoding="utf-8"))
    for zone,points in prices['series'].items():
        k='power_price_'+zone
        feed=src.get(k,{})
        yield [k,'Livraison '+zone,'€/MWh',prices['source'],cadence(k),feed.get('as_of'),None,
               feed.get('checked_at'),feed.get('status'),*coverage(points,'value'),feed.get('url')]
    rte=json.loads((root/'data/power_fr.json').read_text(encoding="utf-8"))
    fields=sorted({field for item in rte["points"] for field in item if field!="at"})
    for field in fields:
        pts=[p for p in rte["points"] if p.get(field) is not None]
        yield ['rte_hourly_'+field,field,'MW',rte['source'],'Dernier relevé reçu par heure UTC',
               pts[-1]['at'] if pts else None,None,rte["generated_at"],src['rte_power']['status'],
               *coverage(pts,field),rte['url']]


if __name__=="__main__":
    writer=csv.writer(sys.stdout,lineterminator='\n')
    writer.writerow(['id','série','unité','source','cadence','observation ou cible','publication connue',
                     'contrôle collecte','statut','début série','fin série','n','plus grand intervalle h',
                     'min','max','dernier','lien'])
    for row in inventory():
        writer.writerow(["'"+v if isinstance(v,str) and v.lstrip().startswith(("=","+","-","@")) else v for v in row])
