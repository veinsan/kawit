"""PostGIS measurements of a plot against the reference layers (docs/ARCHITECTURE.md 4.1)."""

from decimal import Decimal

import psycopg

from app.engine.status import to_area

LOSS_YEARS = range(2021, 2026)

MEASURE_SQL = """
with plot as (
  select case when geometrytype(geom) = 'POINT'
           -- Point plots are analysed as a circle with the declared area. 64 segments per
           -- quarter keep the circle within 0.2 percent of the declared area.
           then st_buffer(geom::geography, %(radius_m)s, 'quad_segs=64')::geometry
           else geom end as g,
         st_coveredby(geom, (select st_union(geom) from ref_admin where level = 'demo_area')) as in_demo_area
  from plots where id = %(plot_id)s
)
select
  st_area(g::geography) / 10000 as analysis_area_ha,
  in_demo_area,
  coalesce((select sum(st_area(st_intersection(g, r.geom)::geography))
            from ref_forest2020 r where st_intersects(g, r.geom)), 0) / 10000 as forest2020_ha,
  coalesce((select sum(st_area(st_intersection(g, r.geom)::geography))
            from ref_forest_estate r where st_intersects(g, r.geom)), 0) / 10000 as estate_overlap_ha,
  coalesce((select jsonb_object_agg(year, ha) from (
              select r.year, sum(st_area(st_intersection(g, r.geom)::geography)) / 10000 as ha
              from ref_loss r where st_intersects(g, r.geom) group by r.year) y), '{}') as loss_by_year,
  -- The coffee signal (section 5.2) is null until a validated layer is loaded; the engine never reads it.
  case when exists (select 1 from ref_coffee) then
    coalesce((select sum(st_area(st_intersection(g, r.geom)::geography))
              from ref_coffee r where st_intersects(g, r.geom)), 0) / 10000 end as coffee_ha
from plot
"""


def measure(conn: psycopg.Connection, plot_id: str, radius_m: float | None) -> dict:
    """Areas rounded to four decimals, the precision stored, shown, and fed to the engine."""
    row = conn.execute(MEASURE_SQL, {"plot_id": plot_id, "radius_m": radius_m or 0}).fetchone()
    assert row is not None
    loss = {str(y): to_area(row["loss_by_year"].get(str(y), 0)) for y in LOSS_YEARS}
    return {
        "in_demo_area": bool(row["in_demo_area"]),
        "analysis_area_ha": to_area(row["analysis_area_ha"]),
        "forest2020_ha": to_area(row["forest2020_ha"]),
        "estate_overlap_ha": to_area(row["estate_overlap_ha"]),
        "loss_ha_by_year": loss,
        # The total is the sum of the shown yearly values, so the numbers add up on screen.
        "loss_total_ha": sum(loss.values(), Decimal("0")),
        "coffee_ha": to_area(row["coffee_ha"]) if row["coffee_ha"] is not None else None,
    }
