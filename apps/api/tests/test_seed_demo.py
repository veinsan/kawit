import random
from decimal import Decimal

from shapely import Polygon, box

from app.geo.validate import validate_plot
from scripts.seed_demo import GROUPS, polygon_around, plot_shape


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
