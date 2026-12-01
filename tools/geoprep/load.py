"""Load out/ into PostGIS and Supabase Storage, and record data_version in ref_meta.

Env: DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Replaces every reference row.
"""

import json
import os
import urllib.request
from pathlib import Path

import psycopg
from shapely import MultiPolygon, Polygon, set_srid, to_wkb
from shapely.geometry import shape

from sources import SOURCES

OUT = Path(__file__).parent / "out"
RAW = Path(__file__).parent / "raw"

# table -> (display file, extra columns copied from feature properties)
TABLES = {
    "ref_forest2020": ("forest2020", []),
    "ref_loss": ("loss", ["year"]),
    "ref_forest_estate": ("forest_estate", ["function", "is_sample_data"]),
    "ref_admin": ("admin", ["level", "name"]),
}


def features(name: str) -> list[dict]:
    return json.loads((OUT / "full" / f"{name}.geojson").read_text(encoding="utf-8"))["features"]


def ewkb(geom_json: dict, multi: bool) -> str:
    """Hex EWKB with SRID 4326, which PostGIS accepts as geometry text in COPY."""
    geom = shape(geom_json)
    if multi and isinstance(geom, Polygon):
        geom = MultiPolygon([geom])
    return to_wkb(set_srid(geom, 4326), hex=True, include_srid=True)


def load_tables(conn: psycopg.Connection) -> dict[str, int]:
    counts = {}
    with conn.cursor() as cur:
        cur.execute("truncate " + ", ".join(f"public.{t}" for t in TABLES) + " restart identity")
        for table, (name, columns) in TABLES.items():
            rows = features(name)
            with cur.copy(f"copy public.{table} ({', '.join(columns + ['geom'])}) from stdin") as copy:
                for f in rows:
                    # ref_admin.geom is MultiPolygon; every other table stores single polygons.
                    geom = ewkb(f["geometry"], multi=table == "ref_admin")
                    copy.write_row([f["properties"][c] for c in columns] + [geom])
            counts[table] = len(rows)
    return counts


def upload(path: Path, object_name: str, content_type: str) -> None:
    url = f"{os.environ['SUPABASE_URL']}/storage/v1/object/reference/{object_name}"
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    body = path.read_bytes()
    request = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "Authorization": f"Bearer {key}",
            "apikey": key,
            "Content-Type": content_type,
            "x-upsert": "true",
        },
    )
    with urllib.request.urlopen(request) as response:
        response.read()


def main() -> None:
    manifest = json.loads((OUT / "manifest.json").read_text(encoding="utf-8"))
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        counts = load_tables(conn)
        meta = {
            "data_version": manifest["data_version"],
            "sources": SOURCES,
            "demo_area": {"bounds": manifest["aoi_bounds"], "name": "Pangalengan, Kertasari, Ibun"},
            "row_counts": counts,
        }
        with conn.cursor() as cur:
            for key, value in meta.items():
                cur.execute(
                    "insert into public.ref_meta (key, value) values (%s, %s) "
                    "on conflict (key) do update set value = excluded.value, updated_at = now()",
                    (key, json.dumps(value)),
                )
    uploaded = []
    for name, _ in TABLES.values():
        upload(OUT / "display" / f"{name}.geojson", f"{name}.geojson", "application/geo+json")
        uploaded.append(f"{name}.geojson")
    # Basemap and before/after imagery, georeferenced to AOI_BOUNDS (ref_meta demo_area.bounds).
    for key in ("imagery2020", "imagery2024"):
        image = RAW / SOURCES[key]["file"]
        object_name = f"{key}.jpg"
        upload(image, object_name, "image/jpeg")
        uploaded.append(object_name)
    print(json.dumps(meta | {"uploaded": uploaded}, indent=2))


if __name__ == "__main__":
    main()
