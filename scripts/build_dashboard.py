#!/usr/bin/env python3
"""Compile maintained sources and published JSON into one portable HTML file."""
from __future__ import annotations

import json
from pathlib import Path
import tempfile
import sys
from datetime import date, datetime, timezone


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
from scripts import eia, metals, markets



def encode_json(data: dict) -> str:
    # Escape HTML delimiters even in titles supplied by an external source.
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace(
        "<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def load_snapshot(root: Path = ROOT) -> dict:
    snapshot = json.loads((root / "data/snapshot.json").read_text(encoding="utf-8"))
    archive_path = root / "data/long_history.json"
    if archive_path.exists():
        archive = json.loads(archive_path.read_text(encoding="utf-8"))
        history = snapshot.setdefault("history", {})
        for name, previous in archive.get("history", {}).items():
            current = history.get(name, {} if isinstance(previous, dict) else [])
            def combine(old, new):
                points = {p["date"]: p for p in [*old, *new]}
                return sorted(points.values(), key=lambda p: p["date"])
            history[name] = {**current, **{key: combine(value, current.get(key, []))
                             for key, value in previous.items()}} if isinstance(previous, dict) else combine(previous, current)
        for name, source in archive.get("sources", {}).items():
            snapshot.setdefault("sources", {}).setdefault(name, source)
    return markets.seed(metals.seed(eia.seed(snapshot, root), root), root)


def pack_snapshot(snapshot):
    """Delta encode dates of simple observations. No rounding, filling or interpolation."""
    def encode(rows):
        if not isinstance(rows, list) or not rows or any(set(p) != {"date", "value"} for p in rows):
            return rows
        last = date(1970, 1, 1)
        pairs = []
        for point in rows:
            d = date.fromisoformat(point["date"])
            if d.isoformat() != point["date"] or d <= last:
                raise ValueError("Invalid daily archive order")
            pairs.extend([(d-last).days, point["value"]])
            last = d
        return {"daySteps": pairs}
    data = {}
    for key, rows in snapshot.get("history", {}).items():
        data[key] = {k:encode(v) for k,v in rows.items()} if key == "oil_prices" else encode(rows)
    return {**snapshot, "history": data}


def pack_prices(prices):
    """Lossless runs. Explicit breaks keep outages, DST and price resolution changes intact."""
    if not prices.get("series"):
        return prices
    runs = {}
    for zone, points in prices["series"].items():
        blocks = []
        last = None
        for p in points:
            at = datetime.fromisoformat(p["at"])
            if (at.tzinfo is None or at.astimezone(timezone.utc).isoformat() != p["at"]
                    or at.microsecond or set(p) != {"at", "value"}):
                return prices  # unrecognised representation, preserve original
            stamp = int(at.timestamp())
            if last is None or stamp - last != 900:
                blocks.append([stamp, []])
            blocks[-1][1].append(p["value"])
            last = stamp
        runs[zone] = blocks
    return {**{k: v for k, v in prices.items() if k != "series"}, "runs900": runs}


def pack_rte(data):
    if not data.get("points"):
        return data
    # Group consecutive rows with exactly the same fields, including missing keys.
    groups = []
    for row in data["points"]:
        if not groups or groups[-1][0] != list(row):
            groups.append([list(row), []])
        groups[-1][1].append(list(row.values()))
    return {**{k: v for k, v in data.items() if k != "points"}, "groups": groups}



def build_dashboard(root: Path = ROOT) -> Path:
    template = (root / "app/template.html").read_text(encoding="utf-8")
    def bundle(names):
        return "\n".join((root / "app" / path).read_text(encoding="utf-8") for path in names)

    inputs = {
        "/*__STYLES__*/": bundle(["styles.css", "desk.css", "markets.css"]),
        "/*__APP__*/": bundle(["power_metrics.js", "analytics.js", "desk.js", "scenarios.js", "markets.js", "cockpit.js"]),
        "__SNAPSHOT__": encode_json(pack_snapshot(load_snapshot(root))),
        "__POWER_HISTORY__": encode_json(pack_rte(json.loads((root / "data/power_fr.json").read_text(encoding="utf-8")))),
        "__POWER_PRICES__": encode_json(pack_prices(json.loads((root / "data/power_prices.json").read_text(encoding="utf-8")))),
    }
    # Check all tokens before replacement: an article could itself contain a token.
    if any(template.count(token) != 1 for token in inputs):
        raise ValueError("Dashboard template has missing or duplicate placeholders")
    import re
    html = re.sub("|".join(re.escape(token) for token in inputs),
                  lambda match: inputs[match.group()], template)
    if "</script" in inputs["/*__APP__*/"].lower() or "</style" in inputs["/*__STYLES__*/"].lower():
        raise ValueError("Source contains an unsafe inline closing tag")
    output = root / "index2.html"
    # Never leave a half-written dashboard if the build is interrupted.
    with tempfile.NamedTemporaryFile("w", dir=root, suffix=".html", delete=False,
                                     encoding="utf-8") as handle:
        handle.write(html)
        temporary = Path(handle.name)
    temporary.chmod(0o644)
    temporary.replace(output)
    return output


if __name__ == "__main__":
    print(build_dashboard())
