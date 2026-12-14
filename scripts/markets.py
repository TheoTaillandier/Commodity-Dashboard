"""Public observations for the native market screen. No broker or API credential."""
import csv
import json
import math
import re
from datetime import date, datetime, timedelta, timezone
from io import BytesIO, StringIO
from pathlib import Path
from zipfile import ZipFile

import xlrd
from scripts import eia, metals

ECB_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.zip"
ECB_PAGE = "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html"
FX = {"USD": (.4, 3), "GBP": (.3, 2), "JPY": (40, 400)}
SPOT = {
    "henry": ("price_henry", "RNGWHHD", "Henry Hub · spot", "$/MMBtu", -20, 250),
    "price_usgc_regular": ("price_usgc_regular", "EER_EPMRU_PF4_RGC_DPG", "Essence USGC · regular FOB", "$/gal", 0, 20),
    "price_usgc_diesel": ("price_usgc_diesel", "EER_EPD2DXL0_PF4_RGC_DPG", "Diesel USGC · ULSD n° 2", "$/gal", 0, 20),
}
# Spreadsheet header, unit in the file, label, unit shown, upper sanity limit.
PINK = {
    "henry": ("Natural gas, US", "($/mmbtu)", "Henry Hub", "$/MMBtu", 250),
    "gold": ("Gold", "($/troy oz)", "Or · once troy", "$/oz t", 60000),
    "wheat": ("Wheat, US SRW", "($/mt)", "Blé US · SRW n° 2", "$/t", 5000),
    "corn": ("Maize", "($/mt)", "Maïs US · jaune n° 2", "$/t", 5000),
    "coffee": ("Coffee, Arabica", "($/kg)", "Café · Arabica autres doux", "$/kg", 200),
    "cocoa": ("Cocoa", "($/kg)", "Cacao · ICCO", "$/kg", 200),
    **{key: (title, "($/mt)", label, "$/t", 200000) for key, (title, label) in metals.METALS.items()},
}
FEEDS = (*SPOT, "ecb_daily", "pink_monthly")


def spot_url(feed):
    code = SPOT[feed][1]
    folder = "ng" if feed == "henry" else "pet"
    return f"https://www.eia.gov/dnav/{folder}/hist_xls/{code}d.xls"


def result(feed, url, provider, records, today, age, sector="markets"):
    monthly = feed == "pink_monthly"
    metrics, series, dates = [], {}, set()
    for key, (label, unit, points) in records.items():
        if len(points) < (12 if monthly else 52):
            raise ValueError(f"{key} insufficient history")
        prev, end = points[-2:]
        last = date.fromisoformat(end["date"])
        if last > today or (today-last).days > age:
            raise ValueError(f"{key} stale or future")
        adjacent = (last-date.fromisoformat(prev["date"])).days <= (31 if monthly else 5)
        stamp = end["date"][:7] if monthly else end["date"]
        dates.add(stamp)
        series[key] = points
        metrics.append(dict(id=key, source_key=feed, sector=sector, label=label, unit=unit,
                            value=end["value"], as_of=stamp, source=provider, url=url,
                            change=round(end["value"]-prev["value"], 6) if adjacent else None,
                            comparison=("vs mois précédent" if monthly else "vs relevé précédent")
                            if adjacent else "intervalle trop long",
                            max_age_days=67 if monthly else 5 if feed == "ecb_daily" else 8,
                            detail="Moyenne mensuelle" if monthly else "Référence quotidienne BCE"
                            if feed == "ecb_daily" else "Spot publié avec décalage"))
    if len(dates) != 1:
        raise ValueError(f"{feed} latest periods disagree")
    return dict(as_of=dates.pop(), metrics=metrics, series=series, url=url, provenance=provider)


def spot(raw, feed, today):
    key, *spec = SPOT[feed]
    book = xlrd.open_workbook(file_contents=raw, on_demand=True)
    try:
        pts = eia.validated_prices(book.sheet_by_name("Data 1"), book.datemode, spec, today)
    finally:
        book.release_resources()
    return result(feed, spot_url(feed), "EIA · " + spec[0], {key:(spec[1], spec[2], pts)},
                  today, 12, "gas" if feed == "henry" else "oil")


def fx(raw, today):
    with ZipFile(BytesIO(raw)) as archive:
        info = archive.getinfo("eurofxref-hist.csv")
        if info.file_size > 8_000_000:
            raise ValueError("Unexpected ECB archive size")
        rows = csv.DictReader(StringIO(archive.read(info).decode("utf-8-sig")))
    if not rows.fieldnames or any(rows.fieldnames.count(col) != 1 for col in ("Date", *FX)):
        raise ValueError("ECB columns missing or repeated")
    observations = {code:{} for code in FX}
    for row in rows:
        day = date.fromisoformat(row["Date"])
        if day.year < today.year-3:
            continue
        if day > today:
            raise ValueError("Future ECB reference")
        for code, (low, high) in FX.items():
            value = float(row[code])
            if not low < value < high or day in observations[code]:
                raise ValueError(f"Invalid or duplicate ECB {code}")
            observations[code][day] = value
    records = {"fx_eur"+code.lower(): ("EUR/"+code, code+"/EUR",
               [{"date":d.isoformat(), "value":v} for d,v in sorted(values.items())])
               for code,values in observations.items()}
    return result("ecb_daily", ECB_PAGE, "BCE · taux de référence", records, today, 8)


def pink(rows, today):
    header = next((i for i,r in enumerate(rows) if "Maize" in r.values()), None)
    if header is None:
        raise ValueError("Missing commodity price header")
    records = {}
    for key, (title, expected, label, unit, upper) in PINK.items():
        cols = [k for k,v in rows[header].items() if v == title]
        if len(cols) != 1 or rows[header+1].get(cols[0]) != expected:
            raise ValueError(f"Unexpected World Bank header or unit for {key}")
        points = {}
        for row in rows[header+2:]:
            tag = row.get("A", "")
            if not re.fullmatch(r"20\d\dM\d\d", tag):
                continue
            d = date(int(tag[:4]), int(tag[-2:]), 1)
            if d >= today.replace(day=1) or d.year < today.year-3:
                continue
            val = row.get(cols[0])
            if val in (None, "", "..", "..."):
                continue
            v = float(val)
            if not math.isfinite(v) or not 0 < v < upper or d in points:
                raise ValueError(f"Duplicate or invalid monthly {key}")
            points[d] = round(v, 6)
        records["pink_"+key] = (label+" · moy. mensuelle", unit,
                                [{"date":d.isoformat(),"value":v} for d,v in sorted(points.items())])
    return result("pink_monthly", metals.REPORT, "Banque mondiale · Pink Sheet", records, today, 95)


def seed(snapshot, root):
    """Fill price history in an old snapshot, never override newer/revised observations."""
    path = root/"data/market_reference.json"
    if not path.exists():
        return snapshot
    ref = json.loads(path.read_text(encoding="utf-8"))
    h, sources = snapshot["history"], snapshot["sources"]
    metrics = {m["id"]:m for m in snapshot["metrics"]}
    since = str(int(snapshot["generated_at"][:4])-3)+"-01-01"
    for feed, block in ref["feeds"].items():
        old = sources.get(feed, {})
        for key, points in block["series"].items():
            h[key] = eia.merge(points, h.get(key, []), since)
        if old.get("as_of", "") > block["as_of"] or (old.get("as_of")==block["as_of"] and
                old.get("checked_at", "") >= ref["checked_at"]):
            continue
        for m in block["metrics"]:
            if m["as_of"] >= metrics.get(m["id"],{}).get("as_of",""):
                metrics[m["id"]] = m
        if old.get("checked_at","") <= ref["checked_at"]:
            sources[feed] = dict(status="ok", url=block["url"], provenance=block["provenance"],
                                 as_of=block["as_of"], checked_at=ref["checked_at"],
                                 last_success_at=ref["checked_at"])
    snapshot["metrics"] = list(metrics.values())
    return snapshot


def due(feed, previous, now):
    last = previous.get("sources", {}).get(feed, {})
    if last.get("status") != "ok" or not last.get("checked_at"):
        return True
    wait = 12 if feed == "pink_monthly" else 6
    if feed == "ecb_daily":
        # Pick up a new ECB fixing at the first successful post-publication run.
        wait = 2 if last.get("as_of") != now.date().isoformat() and 14 <= now.hour <= 20 else 12
    return now-datetime.fromisoformat(last["checked_at"]) >= timedelta(hours=wait)


def write_reference(destination, fetch, workbook, rows):
    today = datetime.now(timezone.utc).date()
    feeds = {key:spot(fetch(spot_url(key)), key, today) for key in SPOT}
    feeds["ecb_daily"] = fx(fetch(ECB_URL), today)
    feeds["pink_monthly"] = pink(rows(workbook(), "Monthly Prices"), today)
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    raw = json.dumps(dict(checked_at=now, feeds=feeds), separators=(",", ":"), ensure_ascii=False,
                     allow_nan=False)
    destination.write_text(raw+"\n", encoding="utf-8")


if __name__ == "__main__":
    from scripts.update_data import fetch, fetch_monthly_workbook, xlsx_rows
    write_reference(Path(__file__).resolve().parents[1]/"data/market_reference.json",
                    fetch, fetch_monthly_workbook, xlsx_rows)
