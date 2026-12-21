"""Validated public EIA series. Never infer a series from its column position."""
from datetime import date, datetime, timedelta, timezone
import math
import json
from pathlib import Path

import xlrd

BASE = "https://www.eia.gov/dnav/pet/hist_xls/"
# source key, displayed label, unit, plausibility limits in display units
SPECS = {
    "price_brent": ("RBRTE", "Brent Europe · spot FOB", "$/bbl", -150, 500),
    "price_wti": ("RWTC", "WTI Cushing · spot FOB", "$/bbl", -150, 500),
    "oil_crude": ("WCESTUS1", "Stocks commerciaux de brut", "M bbl", 100, 800),
    "oil_cushing": ("W_EPC0_SAX_YCUOK_MBBL", "Stocks de Cushing", "M bbl", 0, 100),
    "oil_gulf": ("WCESTP31", "Stocks de brut Gulf Coast", "M bbl", 10, 500),
    "oil_gasoline": ("WGTSTUS1", "Stocks d’essence", "M bbl", 50, 450),
    "oil_distillate": ("WDISTUS1", "Stocks de distillats", "M bbl", 20, 350),
    "oil_jet": ("WKJSTUS1", "Stocks de jet fuel", "M bbl", 5, 120),
    "oil_spr": ("WCSSTUS1", "Réserve stratégique US", "M bbl", 0, 900),
    "oil_production": ("WCRFPUS2", "Production de brut US", "M bbl/j", 2, 25),
    "oil_imports": ("WCRIMUS2", "Importations de brut US", "M bbl/j", 0, 20),
    "oil_exports": ("WCREXUS2", "Exportations de brut US", "M bbl/j", 0, 12),
    "oil_refinery": ("WCRRIUS2", "Brut traité par les raffineries US", "M bbl/j", 2, 25),
    "oil_utilization": ("WPULEUS3", "Utilisation des capacités de raffinage US", "%", 0, 110),
    "oil_gasoline_supplied": ("WGFUPUS2", "Essence finie · product supplied US", "M bbl/j", 0, 16),
}
UNITS = {"%": "(Percent)", "M bbl": "(Thousand Barrels)", "M bbl/j": "(Thousand Barrels per Day)",
         "$/bbl": "(Dollars per Barrel)", "$/gal": "(Dollars per Gallon)",
         "$/MMBtu": "(Dollars per Million Btu)"}


def url(key):
    return BASE + SPECS[key][0] + ("d" if key.startswith("price_") else "w") + ".xls"


def validated_prices(sheet, datemode, spec, today):
    code, _, unit, low, high = spec
    if (sheet.cell_value(1, 0) != "Sourcekey" or sheet.cell_value(1, 1) != code
            or sheet.cell_value(2, 0) != "Date" or not sheet.cell_value(2, 1).strip().endswith(UNITS[unit])):
        raise ValueError(f"{code} unexpected identifier or unit")
    daily = unit.startswith("$/")
    start = date(today.year - 3, 1, 1)
    points = {}
    for i in range(3, sheet.nrows):
        if sheet.cell_type(i, 0) != xlrd.XL_CELL_DATE:
            continue
        d = xlrd.xldate_as_datetime(sheet.cell_value(i, 0), datemode).date()
        if d < start or sheet.cell_type(i, 1) != xlrd.XL_CELL_NUMBER:
            continue
        raw = sheet.cell_value(i, 1)
        value = raw / 1000 if unit.startswith("M bbl") else raw
        if d > today or not math.isfinite(value) or not low <= value <= high or d in points:
            raise ValueError(f"{code} implausible value, duplicate or date")
        points[d] = round(value, 3)
    dates = sorted(points)
    if len(dates) < 52 or (today - dates[-1]).days > (12 if daily else 18):
        raise ValueError(f"{code} stale or incomplete")
    return [{"date": d.isoformat(), "value": points[d]} for d in dates]


def parse_sheet(sheet, datemode, key, today):
    code, label, unit, *_ = SPECS[key]
    daily = unit.startswith("$/")
    observations = validated_prices(sheet, datemode, SPECS[key], today)
    current, previous = observations[-1], observations[-2]
    weekly_pair = date.fromisoformat(current["date"]) - date.fromisoformat(previous["date"]) == timedelta(days=7)
    metric = dict(id=key, sector="oil", label=label, unit=unit, value=current["value"],
                  change=round(current["value"] - previous["value"], 3) if daily or weekly_pair else None,
                  comparison="vs observation précédente" if daily else "sur 1 semaine" if weekly_pair else "semaine manquante",
                  as_of=current["date"], source="EIA · " + code, url=url(key), source_key=key,
                  detail={"oil_gasoline_supplied": "Proxy de demande intérieure, hors ventes finales mesurées",
                          "oil_utilization": "Entrées brutes de distillation / capacité opérable",
                          "oil_crude": "Hors réserve stratégique"}.get(key, "Spot FOB différé" if daily else "WPSR"))
    return {"as_of": metric["as_of"], "metrics": [metric], "url": url(key), "provenance": metric["source"],
            "points": observations}


def parse(raw, key, today):
    book = xlrd.open_workbook(file_contents=raw, on_demand=True)
    try:
        return parse_sheet(book.sheet_by_name("Data 1"), book.datemode, key, today)
    finally:
        book.release_resources()


def merge(old, incoming, since):
    by_date = {p["date"]: p for p in [*old, *incoming] if p["date"] >= since}
    return [by_date[k] for k in sorted(by_date)]


def apply(snapshot, key, result, checked, is_seed=False):
    """Independent clocks per series. A stored reference never wins a tie."""
    history, sources = snapshot["history"], snapshot["sources"]
    metrics = {m["id"]: m for m in snapshot["metrics"]}
    old = metrics.get(key, {})
    if key.startswith("price_"):
        target, field = history.setdefault("oil_prices", {}), key[6:]
    else:
        target, field = history, key
    left, right = target.get(field, []), result["points"]
    since = str(int(snapshot["generated_at"][:4]) - 3) + "-01-01"
    target[field] = merge(right, left, since) if is_seed else merge(left, right, since)
    if old.get("as_of", "") > result["as_of"] or (is_seed and old.get("as_of") == result["as_of"]):
        return
    metrics[key] = result["metrics"][0]
    snapshot["metrics"] = list(metrics.values())
    if not is_seed or key not in sources:
        sources[key] = dict(status="ok", url=result["url"], as_of=result["as_of"],
                            provenance=result["provenance"], checked_at=checked, last_success_at=checked)


def seed(snapshot, root):
    path = root / "data/eia_reference.json"
    if not path.exists():
        return snapshot
    reference = json.loads(path.read_text(encoding="utf-8"))
    for key, result in reference["series"].items():
        apply(snapshot, key, result, reference["checked_at"], is_seed=True)
    # Retired CSV/HTML paths are recorded separately. Their failure should
    # not count against the new, independently checked workbooks.
    for retired in ("brent", "wti", "oil", "oil_flows"):
        entry = snapshot["sources"].pop(retired, None)
        if entry:
            snapshot.setdefault("retired_sources", {})[retired] = entry
    return snapshot


def write_reference(destination, read):
    """Reproducible, dated offline baseline. Routine updates use snapshot.json."""
    now = datetime.now(timezone.utc).replace(microsecond=0)
    series = {}
    for key in SPECS:
        result = parse(read(url(key)), key, now.date())
        # Existing archive already covers the longer crude and spot histories.
        result["points"] = result["points"][-10 if key in ("price_brent", "price_wti", "oil_crude") else -106:]
        series[key] = result
    destination.write_text(json.dumps({"checked_at": now.isoformat(), "series": series},
                                     ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n",
                           encoding="utf-8")


if __name__ == "__main__":
    from scripts.update_data import fetch
    write_reference(Path(__file__).resolve().parents[1] / "data/eia_reference.json", fetch)
