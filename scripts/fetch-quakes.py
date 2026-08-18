#!/usr/bin/env python3
"""Fetch USGS earthquake catalogs used by the animation."""

from __future__ import annotations

import json
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "data"

QUERIES = {
    "kyushu.json": {
        "starttime": "2016-04-14",
        "minlatitude": "30.5",
        "maxlatitude": "34.5",
        "minlongitude": "129.5",
        "maxlongitude": "132.5",
        "minmagnitude": "3.5",
    },
    "japan-major.json": {
        "starttime": "2016-04-14",
        "minlatitude": "24",
        "maxlatitude": "46",
        "minlongitude": "122",
        "maxlongitude": "148",
        "minmagnitude": "6",
    },
}


def fetch_geojson(params: dict[str, str]) -> dict:
    query = {
        "format": "geojson",
        "eventtype": "earthquake",
        "orderby": "time-asc",
        **params,
    }
    url = "https://earthquake.usgs.gov/fdsnws/event/1/query?" + urllib.parse.urlencode(
        query
    )
    with urllib.request.urlopen(url, timeout=120) as res:
        return json.load(res)


def slim(geojson: dict) -> list[dict]:
    events = []
    for feat in geojson.get("features", []):
        props = feat.get("properties") or {}
        geom = feat.get("geometry") or {}
        coords = geom.get("coordinates") or []
        mag = props.get("mag")
        if mag is None or len(coords) < 2:
            continue
        lon, lat, *rest = coords
        depth = rest[0] if rest else None
        events.append(
            {
                "t": props["time"],
                "mag": round(float(mag), 1),
                "lat": round(float(lat), 3),
                "lon": round(float(lon), 3),
                "depth": None if depth is None else round(float(depth), 1),
                "place": props.get("place") or "",
                "id": feat.get("id") or props.get("code") or "",
            }
        )
    events.sort(key=lambda e: e["t"])
    return events


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for filename, params in QUERIES.items():
        geojson = fetch_geojson(params)
        events = slim(geojson)
        payload = {
            "source": "USGS Earthquake Catalog",
            "start": "2016-04-14",
            "events": events,
        }
        out = OUT_DIR / filename
        out.write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        print(f"{out.name}: {len(events)} events")


if __name__ == "__main__":
    main()
