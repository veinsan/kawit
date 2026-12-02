"""Coffee probability signal for the reviewer (G-04, docs/ARCHITECTURE.md section 5.2).

    uv run --env-file ../../apps/api/.env python coffee.py export      # FDP coffee 2026a rasters into raw/
    uv run --env-file ../../apps/api/.env python coffee.py sample      # stratified points and the labelling kit
    uv run --env-file ../../apps/api/.env python coffee.py embeddings  # AlphaEarth 2020 vectors at the points
    uv run python coffee.py evaluate     # after the team fills labels/labels.csv
    uv run python coffee.py selftest     # checks the estimators and the model on synthetic data
    uv run --env-file ../../apps/api/.env python coffee.py load        # only after evaluate passed the bar

Needs Earth Engine access (`uv run earthengine authenticate`) on EE_PROJECT. The export clips the
Forest Data Partnership coffee model 2026a to the demo area for 2020 (the EUDR cut-off year, same as
the JRC forest map) and 2024, as 0 to 100 integers at 10 m. Nothing here sets a plot status.
"""

import csv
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
from psycopg.types.json import Jsonb
from rasterio.features import rasterize, shapes
from shapely import Point, from_wkb, prepared
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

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
EMBEDDINGS = "GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL"
BAR_PRECISION = 0.80  # fixed before any label was seen (docs/ARCHITECTURE.md section 5.2)
COFFEE = {"kopi_naungan", "kopi_terbuka"}
LABELS_KNOWN = COFFEE | {"teh", "hutan_alam", "pertanian_lain", "lainnya", "tidak_yakin"}
BLOCK_DEG = 0.0225  # about 2.5 km at -7 degrees
FOLDS = 5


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
    with rasterio.open(RAW / "fdp_coffee_2024.tif") as src:
        probability_2024 = src.read(1)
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
        strata[key].append({"lon": round(lon, 6), "lat": round(lat, 6), "fdp_2020": p, "fdp_2024": int(probability_2024[row, col])})
        chosen.append((lon, lat))
    LABELS.mkdir(exist_ok=True)
    points = [{"stratum": f"{'fdp_coffee' if coffee else 'fdp_other'}__{'jrc_forest' if in_forest else 'jrc_nonforest'}", **item}
              for (coffee, in_forest), items in strata.items() for item in items]
    # Shuffled before numbering, so neither the order nor the id reveals the stratum (the model's answer).
    rng.shuffle(points)
    points = [{"id": f"P{i:03d}", **p} for i, p in enumerate(points, start=1)]
    # Pixels per stratum inside the demo area: each sampled point stands for its stratum's share of the area.
    shape = probability.shape
    inside = rasterize([area], out_shape=shape, transform=transform, fill=0, default_value=1).astype(bool)
    in_forest = rasterize([forest], out_shape=shape, transform=transform, fill=0, default_value=1).astype(bool)
    coffee_px = probability >= FDP_THRESHOLD * 100
    pixels = {f"{'fdp_coffee' if c else 'fdp_other'}__{'jrc_forest' if f else 'jrc_nonforest'}":
              int((inside & (coffee_px == c) & (in_forest == f)).sum()) for c in (True, False) for f in (True, False)}
    write_kit(points, strata, pixels)


def write_kit(points: list[dict], strata: dict, pixels: dict[str, int]) -> None:
    fields = "id,stratum,lon,lat,fdp_2020,fdp_2024"
    (LABELS / "sample_points.csv").write_text(
        fields + "\n" + "".join(f"{p['id']},{p['stratum']},{p['lon']},{p['lat']},{p['fdp_2020']},{p['fdp_2024']}\n" for p in points),
        encoding="utf-8")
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
        "fdp_collection": COLLECTION, "year": 2020, "counts": counts, "points": len(points), "stratum_pixels": pixels,
    }, indent=2), encoding="utf-8")
    print(f"{len(points)} points: {counts}")


def embeddings() -> None:
    """AlphaEarth 2020 embeddings (64 values) at every sample point, for the local model."""
    import ee

    ee.Initialize(project=EE_PROJECT)
    rows = list(csv.DictReader((LABELS / "sample_points.csv").open(encoding="utf-8")))
    points = ee.FeatureCollection([ee.Feature(ee.Geometry.Point(float(r["lon"]), float(r["lat"])), {"id": r["id"]}) for r in rows])
    image = ee.ImageCollection(EMBEDDINGS).filterDate("2020-01-01", "2021-01-01").filterBounds(points).mosaic()
    features = image.sampleRegions(collection=points, properties=["id"], scale=10, geometries=False).getInfo()["features"]
    bands = [f"A{i:02d}" for i in range(64)]
    with (RAW / "alphaearth_2020_points.csv").open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(["id", *bands])
        for f in features:
            writer.writerow([f["properties"]["id"], *(f["properties"][b] for b in bands)])
    print(f"{len(features)} of {len(rows)} points have an embedding")


def weighted_scores(pred: np.ndarray, truth: np.ndarray, weight: np.ndarray, mask: np.ndarray) -> dict[str, float | None]:
    """Area-weighted precision and recall for coffee within `mask` (Olofsson et al. 2014, stratified estimators)."""
    tp = float((weight * (pred & truth & mask)).sum())
    predicted = float((weight * (pred & mask)).sum())
    actual = float((weight * (truth & mask)).sum())
    return {"precision": tp / predicted if predicted else None, "recall": tp / actual if actual else None}


def bootstrap_precision(pred: np.ndarray, truth: np.ndarray, weight: np.ndarray, mask: np.ndarray, rng: np.random.Generator,
                        n: int = 2000) -> list[float] | None:
    """95% interval of the weighted precision, resampling points with replacement."""
    values = []
    for _ in range(n):
        i = rng.integers(0, len(pred), len(pred))
        p = weighted_scores(pred[i], truth[i], weight[i], mask[i])["precision"]
        if p is not None:
            values.append(p)
    return [round(float(np.percentile(values, 2.5)), 3), round(float(np.percentile(values, 97.5)), 3)] if values else None


def fit_logistic(x: np.ndarray, y: np.ndarray, l2: float = 1.0, steps: int = 2000, rate: float = 0.5) -> np.ndarray:
    """Plain L2 logistic regression by gradient descent: the small head on frozen AlphaEarth embeddings."""
    xb = np.hstack([x, np.ones((len(x), 1))])
    w = np.zeros(xb.shape[1])
    for _ in range(steps):
        p = 1 / (1 + np.exp(-xb @ w))
        w -= rate * (xb.T @ (p - y) / len(y) + l2 * np.r_[w[:-1], 0] / len(y))
    return w


def predict_logistic(w: np.ndarray, x: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-(np.hstack([x, np.ones((len(x), 1))]) @ w)))


def best_threshold(prob: np.ndarray, y: np.ndarray) -> float:
    """The threshold with the best F1 on training data only; it is then applied to the held-out fold."""
    def f1(t: float) -> float:
        pred = prob >= t
        tp = (pred & y).sum()
        return 2 * tp / (pred.sum() + y.sum()) if pred.sum() + y.sum() else 0.0
    return max(np.arange(0.05, 0.96, 0.05), key=f1)


def spatial_folds(lon: np.ndarray, lat: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Fold per 2.5 km block, so no held-out point has a training point in the same block."""
    blocks = [f"{int(np.floor(a / BLOCK_DEG))}:{int(np.floor(b / BLOCK_DEG))}" for a, b in zip(lon, lat, strict=True)]
    unique = sorted(set(blocks))
    order = rng.permutation(len(unique))
    fold_of = {block: int(order[i] % FOLDS) for i, block in enumerate(unique)}
    return np.array([fold_of[b] for b in blocks])


def evaluate() -> None:
    points = {r["id"]: r for r in csv.DictReader((LABELS / "sample_points.csv").open(encoding="utf-8"))}
    meta = json.loads((LABELS / "sample_meta.json").read_text(encoding="utf-8"))
    labels = [r for r in csv.DictReader((LABELS / "labels.csv").open(encoding="utf-8")) if r["label"].strip()]
    unknown = {r["label"] for r in labels} - LABELS_KNOWN
    if unknown:
        raise SystemExit(f"Unknown labels in labels.csv: {sorted(unknown)}")
    used = [r for r in labels if r["label"] != "tidak_yakin"]
    ids = [r["id"] for r in used]
    stratum = np.array([points[i]["stratum"] for i in ids])
    sampled = {s: sum(1 for p in points.values() if p["stratum"] == s) for s in meta["stratum_pixels"]}
    weight = np.array([meta["stratum_pixels"][s] / sampled[s] for s in stratum])
    truth = np.array([r["label"] in COFFEE for r in used])
    forest = np.char.endswith(stratum.astype(str), "jrc_forest")
    everywhere = np.ones(len(ids), dtype=bool)
    fdp = np.array([int(points[i]["fdp_2020"]) >= FDP_THRESHOLD * 100 for i in ids])
    rng = np.random.default_rng(SEED)

    def report(pred: np.ndarray) -> dict:
        predicted_coffee = pred & forest
        mix = {label: int(sum(1 for r, p in zip(used, predicted_coffee, strict=True) if p and r["label"] == label))
               for label in ("teh", "hutan_alam", "pertanian_lain")}
        return {"jrc_forest": {**weighted_scores(pred, truth, weight, forest), "precision_95": bootstrap_precision(pred, truth, weight, forest, rng)},
                "demo_area": weighted_scores(pred, truth, weight, everywhere),
                "predicted_coffee_in_forest_labelled_as": mix}

    result = {"labelled": len(labels), "not_sure": len(labels) - len(used), "used": len(used),
              "by_label": {label: sum(1 for r in used if r["label"] == label) for label in sorted(LABELS_KNOWN - {"tidak_yakin"})},
              "bar": {"metric": "coffee precision inside JRC forest 2020", "at_least": BAR_PRECISION},
              "fdp": {"threshold": FDP_THRESHOLD, **report(fdp)}}

    embedded = RAW / "alphaearth_2020_points.csv"
    if embedded.exists():
        vectors = {r["id"]: [float(r[f"A{i:02d}"]) for i in range(64)] for r in csv.DictReader(embedded.open(encoding="utf-8"))}
        keep = np.array([i in vectors for i in ids])
        x = np.array([vectors[i] for i in np.array(ids)[keep]])
        y = truth[keep]
        folds = spatial_folds(np.array([float(points[i]["lon"]) for i in np.array(ids)[keep]]),
                              np.array([float(points[i]["lat"]) for i in np.array(ids)[keep]]), rng)
        held_out = np.zeros(len(y), dtype=bool)
        thresholds = []
        for k in range(FOLDS):
            train, test = folds != k, folds == k
            if y[train].all() or not y[train].any() or not test.any():
                continue
            w = fit_logistic(x[train], y[train].astype(float))
            t = best_threshold(predict_logistic(w, x[train]), y[train])
            thresholds.append(float(t))
            held_out[test] = predict_logistic(w, x[test]) >= t
        pred = np.zeros(len(ids), dtype=bool)
        pred[keep] = held_out
        result["local"] = {"model": "logistic regression on AlphaEarth 2020 embeddings", "folds": FOLDS,
                           "block_km": 2.5, "thresholds": [round(t, 2) for t in thresholds], **report(pred)}

    def passes(part: dict | None) -> bool:
        p = part and part["jrc_forest"]["precision"]
        return p is not None and p >= BAR_PRECISION

    fdp_p = result["fdp"]["jrc_forest"]["precision"] or 0
    local = result.get("local")
    if passes(result["fdp"]):
        decision = "fdp"
    elif passes(local) and local["jrc_forest"]["precision"] > fdp_p:
        decision = "local"
    else:
        decision = "none"
    result["decision"] = decision
    (LABELS / "evaluation.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps({k: result[k] for k in ("used", "decision")} | {"fdp_forest": result["fdp"]["jrc_forest"],
                     "local_forest": local["jrc_forest"] if local else None}, indent=2))


def selftest() -> None:
    """Hand-checkable cases for the estimators and the model; no labels or network needed."""
    pred = np.array([1, 1, 0, 0], dtype=bool)
    truth = np.array([1, 0, 1, 0], dtype=bool)
    weight = np.array([1.0, 3.0, 2.0, 2.0])
    scores = weighted_scores(pred, truth, weight, np.ones(4, dtype=bool))
    assert scores["precision"] == 0.25 and abs(scores["recall"] - 1 / 3) < 1e-12, scores
    assert weighted_scores(pred, truth, weight, np.zeros(4, dtype=bool)) == {"precision": None, "recall": None}
    rng = np.random.default_rng(1)
    x = rng.normal(size=(400, 64))
    y = x[:, 0] + 0.5 * x[:, 1] > 0
    w = fit_logistic(x[:300], y[:300].astype(float))
    prob = predict_logistic(w, x[300:])
    accuracy = ((prob >= best_threshold(predict_logistic(w, x[:300]), y[:300])) == y[300:]).mean()
    assert accuracy > 0.9, accuracy
    lon, lat = rng.uniform(107.5, 107.8, 200), rng.uniform(-7.3, -7.0, 200)
    folds = spatial_folds(lon, lat, rng)
    blocks = {(int(np.floor(a / BLOCK_DEG)), int(np.floor(b / BLOCK_DEG))): set() for a, b in zip(lon, lat, strict=True)}
    for a, b, f in zip(lon, lat, folds, strict=True):
        blocks[(int(np.floor(a / BLOCK_DEG)), int(np.floor(b / BLOCK_DEG)))].add(int(f))
    assert all(len(f) == 1 for f in blocks.values()), "a block was split across folds"
    print(f"selftest ok: weighted precision and recall, logistic accuracy {accuracy:.2f}, {len(blocks)} blocks kept whole")


# The latest check of every plot, measured over the same analysis geometry the check used: a point plot
# as a circle of its declared area (app/engine point_radius_m), a polygon as drawn.
BACKFILL_SQL = """
with latest as (
  select distinct on (c.plot_id) c.id, c.plot_id from plot_checks c order by c.plot_id, c.computed_at desc, c.id desc
), shapes as (
  select l.id, case when geometrytype(p.geom) = 'POINT'
           then st_buffer(p.geom::geography, sqrt(p.declared_area_ha * 10000 / pi()), 'quad_segs=64')::geometry
           else p.geom end as g
  from latest l join plots p on p.id = l.plot_id
)
update plot_checks c set coffee_ha = round((coalesce((select sum(st_area(st_intersection(s.g, r.geom)::geography))
  from ref_coffee r where st_intersects(s.g, r.geom)), 0) / 10000)::numeric, 4)
from shapes s where c.id = s.id and c.coffee_ha is null
"""


def load() -> None:
    """Load the validated coffee layer and fill coffee_ha on each plot's latest check; refuses below the bar."""
    result = json.loads((LABELS / "evaluation.json").read_text(encoding="utf-8"))
    if result["decision"] == "none":
        raise SystemExit("The coffee signal did not pass the bar, so nothing is loaded (docs/ARCHITECTURE.md section 5.2).")
    if result["decision"] == "local":
        # shortcut: the local model's Earth Engine export is written the first time an evaluation chooses it.
        raise SystemExit("The local model passed: add its Earth Engine export before loading it.")
    with rasterio.open(RAW / "fdp_coffee_2020.tif") as src:
        band, transform = src.read(1), src.transform
    mask = band >= FDP_THRESHOLD * 100
    area, _ = demo_area_and_forest()
    coffee = unary_union([shape(g) for g, _ in shapes(mask.astype(np.uint8), mask=mask, transform=transform)]).intersection(area)
    parts = [coffee] if coffee.geom_type == "Polygon" else [g for g in getattr(coffee, "geoms", []) if g.geom_type == "Polygon"]
    scores = result["fdp"]["jrc_forest"]
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        conn.execute("set search_path = public, extensions")
        conn.execute("delete from ref_coffee")
        with conn.cursor().copy("copy ref_coffee (geom) from stdin") as copy:
            for part in parts:
                copy.write_row([f"SRID=4326;{part.wkt}"])
        conn.execute(
            "insert into ref_meta (key, value) values ('coffee_signal', %s) on conflict (key) do update set value = excluded.value",
            (Jsonb({"model": "Forest Data Partnership coffee model 2026a", "collection": COLLECTION, "year": 2020,
                    "threshold": FDP_THRESHOLD, "precision_jrc_forest": scores["precision"], "recall_jrc_forest": scores["recall"],
                    "precision_95": scores["precision_95"], "labelled_points": result["used"],
                    "licence": "CC BY 4.0, Produced by Google for the Forest Data Partnership"}),),
        )
        # An evidence field filled on existing checks: re-checking would void the reviewers' decisions.
        filled = conn.execute(BACKFILL_SQL).rowcount
    print(f"{len(parts)} coffee polygons loaded; coffee_ha filled on {filled} latest checks")


if __name__ == "__main__":
    commands = {"export": export, "sample": sample, "embeddings": embeddings, "evaluate": evaluate, "selftest": selftest,
                "load": load}
    commands.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: sys.exit(__doc__))()
