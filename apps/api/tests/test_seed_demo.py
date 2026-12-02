import random
import re
from decimal import Decimal
from pathlib import Path

from shapely import Polygon, box

from app.geo.validate import validate_plot
from scripts.seed_demo import (EXPORTER, FIXED_FARMER_ROWS, FIXED_GROUP, FIXED_GROUP_ROW, FIXED_PLOTS, GROUPS, polygon_around,
                               plot_shape)


def test_polygon_area_is_close_to_declared() -> None:
    rng = random.Random(1)
    field = polygon_around((107.6, -7.2), 3.0, rng)
    # Degrees to hectares at -7.2 latitude.
    hectares = field.area * 111320 * 0.99212 * 110570 / 10000
    assert field.is_valid and 2.4 < hectares < 3.6


def test_generated_plots_are_valid_and_inside_the_area() -> None:
    rng = random.Random(2)
    area: Polygon = box(107.47, -7.33, 107.84, -7.02)
    for group in GROUPS:
        for _ in range(40):
            geom, declared = plot_shape(group, area, rng)
            assert area.covers(geom)
            validate_plot(geom, declared)
            assert declared > Decimal("0")


def test_reset_restores_the_seed_sql_rows() -> None:
    seed_sql = (Path(__file__).parents[3] / "supabase" / "seed.sql").read_text(encoding="utf-8")
    flat = " ".join(seed_sql.split())
    assert "'{}', '{}', '{}'".format(*FIXED_GROUP_ROW) in flat
    for farmer_id, (name, doc, method) in FIXED_FARMER_ROWS.items():
        assert re.search(rf"\('{farmer_id}', '{FIXED_GROUP}', '{EXPORTER}', [^,]+, '{name}', '{doc}', true\)", flat), name
        assert f"('{farmer_id}', '{EXPORTER}', '{method}', now())" in flat, name
    for plot_id, (farmer_id, label, wkt) in FIXED_PLOTS.items():
        assert f"('{plot_id}', '{farmer_id}', '{label}', 'SRID=4326;{wkt}', 0.5)" in flat, label
