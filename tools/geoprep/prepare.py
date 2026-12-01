"""Clip and vectorize the raw layers for the demo area.

Writes out/full/*.geojson (full resolution, loaded into PostGIS for measurement),
out/display/*.geojson (simplified, uploaded to Storage for the map), and out/manifest.json.
"""

import gzip
import json
from datetime import date
from pathlib import Path

import numpy as np
import rasterio
from rasterio.features import shapes
from rasterio.windows import from_bounds
from shapely import MultiPolygon, Polygon, box, set_precision, unary_union
from shapely.geometry import mapping, shape

from download import clipped
from sources import AOI_BOUNDS, SOURCES

HERE = Path(__file__).parent
RAW = HERE / "raw"
OUT = HERE / "out"

# geoBoundaries has no kecamatan level for Indonesia, so the demo area is AOI_BOUNDS
# intersected with the Kabupaten Bandung boundary.
KABUPATEN = "Bandung"

FOREST_VALUE = 1  # JRC GFC2020: 1 = forest in 2020. Checked against the raster in check_values().
LOSS_YEARS = range(21, 26)  # Hansen lossyear: value = year - 2000; 2021 to 2025 are after the EUDR cutoff.
DISPLAY_TOLERANCE = 0.00015  # degrees, about 16 m; display only, never used for measurement.
DISPLAY_MAX_GZIP_BYTES = 3_000_000  # docs/ARCHITECTURE.md section 5

# Sample forest estate, labelled "Data contoh" everywhere. Not an official boundary.
SAMPLE_ESTATE: list[tuple[str, list[tuple[float, float]]]] = [
    ("HP", [(107.555, -7.235), (107.610, -7.225), (107.625, -7.265), (107.580, -7.285), (107.550, -7.265)]),
    ("HL", [(107.640, -7.170), (107.700, -7.160), (107.715, -7.205), (107.665, -7.220), (107.635, -7.200)]),
    ("HP", [(107.745, -7.075), (107.790, -7.070), (107.800, -7.110), (107.760, -7.120)]),
]


def polygons(geom: Polygon | MultiPolygon) -> list[Polygon]:
    """Reference tables store single polygons."""
    if geom.is_empty:
        return []
    return [geom] if isinstance(geom, Polygon) else [g for g in geom.geoms if isinstance(g, Polygon)]


def demo_area() -> Polygon | MultiPolygon:
    data = json.loads((RAW / SOURCES["admin"]["file"]).read_text(encoding="utf-8"))
    matches = [f for f in data["features"] if f["properties"].get("shapeName") == KABUPATEN]
    if len(matches) != 1:
        names = sorted(f["properties"].get("shapeName") for f in data["features"] if "Bandung" in str(f["properties"]))
        raise SystemExit(f"Expected one ADM2 feature named {KABUPATEN!r}, found {len(matches)}. Candidates: {names}")
    return shape(matches[0]["geometry"]).intersection(box(*AOI_BOUNDS))


def vectorize(path: Path, area: Polygon | MultiPolygon, values: list[int]) -> dict[int, list[Polygon]]:
    """Polygons per raster value, clipped to the demo area."""
    with rasterio.open(path) as src:
        window = from_bounds(*AOI_BOUNDS, transform=src.transform)
        band = src.read(1, window=window)
        transform = src.window_transform(window)
    result: dict[int, list[Polygon]] = {}
    for value in values:
        mask = band == value
        parts = [shape(g) for g, _ in shapes(mask.astype(np.uint8), mask=mask, transform=transform)]
        inside = unary_union(parts).intersection(area) if parts else Polygon()
        result[value] = polygons(inside)
    return result


def check_values(path: Path) -> dict[int, int]:
    """Pixel value counts inside the box, to confirm the value meanings before trusting them."""
    with rasterio.open(path) as src:
        band = src.read(1, window=from_bounds(*AOI_BOUNDS, transform=src.transform))
    values, counts = np.unique(band, return_counts=True)
    return {int(v): int(c) for v, c in zip(values, counts)}


def write(path: Path, features: list[dict]) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps({"type": "FeatureCollection", "features": features}, separators=(",", ":"))
    path.write_text(text, encoding="utf-8")
    return len(gzip.compress(text.encode()))


def feature(geom: Polygon | MultiPolygon, **props: object) -> dict:
    return {"type": "Feature", "properties": props, "geometry": mapping(geom)}


def display(geom: Polygon | MultiPolygon) -> Polygon | MultiPolygon:
    return set_precision(geom.simplify(DISPLAY_TOLERANCE, preserve_topology=True), 0.00001)


def main() -> None:
    area = demo_area()
    forest_path = clipped("forest2020")
    loss_path = clipped("loss")
    print("forest2020 values:", check_values(forest_path))
    print("lossyear values:", check_values(loss_path))

    forest = vectorize(forest_path, area, [FOREST_VALUE])[FOREST_VALUE]
    loss = vectorize(loss_path, area, list(LOSS_YEARS))
    estate = [
        (function, part)
        for function, ring in SAMPLE_ESTATE
        for part in polygons(Polygon(ring).intersection(area))
    ]

    full = OUT / "full"
    write(full / "forest2020.geojson", [feature(p) for p in forest])
    write(full / "loss.geojson", [feature(p, year=2000 + y) for y, ps in loss.items() for p in ps])
    write(full / "forest_estate.geojson", [feature(p, function=f, is_sample_data=True) for f, p in estate])
    write(full / "admin.geojson", [feature(area, level="demo_area", name="Pangalengan, Kertasari, Ibun")])

    disp = OUT / "display"
    sizes = {
        "forest2020": write(disp / "forest2020.geojson", [feature(display(unary_union(forest)))]),
        "loss": write(
            disp / "loss.geojson",
            [feature(display(unary_union(ps)), year=2000 + y) for y, ps in loss.items() if ps],
        ),
        "forest_estate": write(
            disp / "forest_estate.geojson",
            [feature(display(p), function=f, is_sample_data=True) for f, p in estate],
        ),
        "admin": write(disp / "admin.geojson", [feature(display(area), level="demo_area")]),
    }
    too_big = {k: v for k, v in sizes.items() if v > DISPLAY_MAX_GZIP_BYTES}
    if too_big:
        raise SystemExit(f"Display files over 3 MB gzipped: {too_big}. Reduce AOI_BOUNDS.")

    prepared_on = date.today().isoformat()
    manifest = {
        "data_version": f"gfc2020-v4+hansen-gfc2025-v1.13+estate-sample@{prepared_on}",
        "prepared_on": prepared_on,
        "aoi_bounds": AOI_BOUNDS,
        "counts": {
            "forest2020": len(forest),
            "loss": {2000 + y: len(ps) for y, ps in loss.items()},
            "forest_estate": len(estate),
        },
        "display_gzip_bytes": sizes,
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
