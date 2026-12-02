"""Coffee probability signal for the reviewer (G-04, docs/ARCHITECTURE.md section 5.2).

    uv run --env-file ../../apps/api/.env python coffee.py export     # FDP coffee 2026a rasters into raw/
    uv run --env-file ../../apps/api/.env python coffee.py sample     # stratified points and the labelling kit

Needs Earth Engine access (`uv run earthengine authenticate`) on EE_PROJECT. The export clips the
Forest Data Partnership coffee model 2026a to the demo area for 2020 (the EUDR cut-off year, same as
the JRC forest map) and 2024, as 0 to 100 integers at 10 m. Nothing here sets a plot status.
"""

import json
import math
import os
import random
import sys
import urllib.request
from pathlib import Path

import numpy as np
import psycopg
import rasterio
from shapely import Point, from_wkb, prepared
from shapely.geometry import mapping

EE_PROJECT = os.environ.get("EE_PROJECT", "gen-lang-client-0813072101")
COLLECTION = "projects/forestdatapartnership/assets/coffee/model_2026a"
RAW = Path(__file__).parent / "raw"
LABELS = Path(__file__).parent / "labels"
YEARS = (2020, 2024)
# FDP's own precision/recall crossing for coffee on its model selection set (model_2026a README, table 6).
FDP_THRESHOLD = 0.33
MIN_SPACING_M = 640  # half the 1,280 m context of an AlphaEarth embedding: FDP's independence distance
PER_STRATUM = 90
SEED = 2026


def demo_area_and_forest() -> tuple[object, object]:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        conn.execute("set search_path = public, extensions")
        area = conn.execute("select st_asbinary(st_union(geom)) from ref_admin where level = 'demo_area'").fetchone()[0]
        forest = conn.execute("select st_asbinary(st_union(geom)) from ref_forest2020").fetchone()[0]
    return from_wkb(bytes(area)), from_wkb(bytes(forest))


def export() -> None:
    import ee

    ee.Initialize(project=EE_PROJECT)
    area, _ = demo_area_and_forest()
    region = ee.Geometry(mapping(area))
    RAW.mkdir(exist_ok=True)
    for year in YEARS:
        image = (ee.ImageCollection(COLLECTION).filterDate(f"{year}-01-01", f"{year + 1}-01-01").filterBounds(region)
                 .mosaic().select("probability").multiply(100).round().toUint8().clip(region))
        url = image.getDownloadURL({"region": region, "scale": 10, "crs": "EPSG:4326", "format": "GEO_TIFF"})
        target = RAW / f"fdp_coffee_{year}.tif"
        with urllib.request.urlopen(url, timeout=300) as response:
            target.write_bytes(response.read())
        with rasterio.open(target) as src:
            data = src.read(1)
            print(f"{target.name}: {src.width} x {src.height} px, {target.stat().st_size:,} bytes, "
                  f"share >= {FDP_THRESHOLD}: {(data >= FDP_THRESHOLD * 100).mean():.1%}")


def metres(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Distance between two lon/lat points; equirectangular is exact enough over a few kilometres."""
    lat = math.radians((a[1] + b[1]) / 2)
    return math.hypot((a[0] - b[0]) * 111_320 * math.cos(lat), (a[1] - b[1]) * 110_574)


def sample() -> None:
    area, forest = demo_area_and_forest()
    area_p, forest_p = prepared.prep(area), prepared.prep(forest)
    rng = random.Random(SEED)
    with rasterio.open(RAW / "fdp_coffee_2020.tif") as src:
        probability, transform = src.read(1), src.transform
    minx, miny, maxx, maxy = area.bounds
    strata = {(c, f): [] for c in (True, False) for f in (True, False)}  # (FDP says coffee, JRC forest 2020)
    chosen: list[tuple[float, float]] = []
    attempts = 0
    while any(len(v) < PER_STRATUM for v in strata.values()) and attempts < 400_000:
        attempts += 1
        lon, lat = rng.uniform(minx, maxx), rng.uniform(miny, maxy)
        point = Point(lon, lat)
        if not area_p.contains(point):
            continue
        row, col = rasterio.transform.rowcol(transform, lon, lat)
        if not (0 <= row < probability.shape[0] and 0 <= col < probability.shape[1]):
            continue
        p = int(probability[row, col])
        key = (p >= FDP_THRESHOLD * 100, forest_p.contains(point))
        if len(strata[key]) >= PER_STRATUM or any(metres((lon, lat), q) < MIN_SPACING_M for q in chosen):
            continue
        strata[key].append({"lon": round(lon, 6), "lat": round(lat, 6), "fdp_2020": p})
        chosen.append((lon, lat))
    LABELS.mkdir(exist_ok=True)
    points = [{"stratum": f"{'fdp_coffee' if coffee else 'fdp_other'}__{'jrc_forest' if in_forest else 'jrc_nonforest'}", **item}
              for (coffee, in_forest), items in strata.items() for item in items]
    # Shuffled before numbering, so neither the order nor the id reveals the stratum (the model's answer).
    rng.shuffle(points)
    points = [{"id": f"P{i:03d}", **p} for i, p in enumerate(points, start=1)]
    write_kit(points, strata)


def write_kit(points: list[dict], strata: dict) -> None:
    fields = "id,stratum,lon,lat"
    (LABELS / "sample_points.csv").write_text(
        fields + "\n" + "".join(f"{p['id']},{p['stratum']},{p['lon']},{p['lat']}\n" for p in points), encoding="utf-8")
    # The labelling sheet carries no stratum or model value, so the model does not steer the label.
    (LABELS / "labels_template.csv").write_text(
        "id,lon,lat,label,confidence,evidence,labeller,labelled_on\n"
        + "".join(f"{p['id']},{p['lon']},{p['lat']},,,,,\n" for p in points), encoding="utf-8")
    placemarks = "".join(
        f"<Placemark><name>{p['id']}</name><Point><coordinates>{p['lon']},{p['lat']},0</coordinates></Point></Placemark>"
        for p in points)
    (LABELS / "sample_points.kml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>'
        f"<name>Kawit G-04 label points</name>{placemarks}</Document></kml>", encoding="utf-8")
    counts = {f"{'coffee' if k[0] else 'other'}/{'forest' if k[1] else 'nonforest'}": len(v) for k, v in strata.items()}
    (LABELS / "sample_meta.json").write_text(json.dumps({
        "seed": SEED, "per_stratum_target": PER_STRATUM, "min_spacing_m": MIN_SPACING_M, "fdp_threshold": FDP_THRESHOLD,
        "fdp_collection": COLLECTION, "year": 2020, "counts": counts, "points": len(points),
    }, indent=2), encoding="utf-8")
    print(f"{len(points)} points: {counts}")


if __name__ == "__main__":
    {"export": export, "sample": sample}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: sys.exit(__doc__))()
