"""Run a plot check: validate, measure in PostGIS, apply the engine, store the result.

Callers verify access first. Used by POST /plots/{id}/check and the CSV import.
"""

from datetime import datetime
from decimal import Decimal

import psycopg
from psycopg.types.json import Jsonb
from pydantic import BaseModel
from shapely import wkb

from app.engine import THRESHOLDS, compute_status, point_radius_m
from app.geo.measure import measure
from app.geo.validate import GeometryError, validate_plot


class CheckError(Exception):
    """A plot that cannot be checked. message is shown to the exporter as it is."""

    def __init__(self, message: str, status_code: int = 422) -> None:
        super().__init__(message)
        self.status_code = status_code


class PlotCheck(BaseModel):
    id: str
    plot_id: str
    status: str
    reason_codes: list[str]
    analysis_area_ha: Decimal
    forest2020_ha: Decimal
    loss_ha_by_year: dict[str, Decimal]
    loss_total_ha: Decimal
    estate_overlap_ha: Decimal
    thresholds: dict[str, str]
    data_version: str
    computed_at: datetime


def run_check(conn: psycopg.Connection, plot_id: str) -> PlotCheck:
    plot = conn.execute(
        "select st_asbinary(geom) as geom, declared_area_ha from plots where id = %s", (plot_id,)
    ).fetchone()
    if plot is None:
        raise CheckError("Kebun tidak ditemukan", 404)

    geom = wkb.loads(bytes(plot["geom"]))
    try:
        validate_plot(geom, plot["declared_area_ha"])
    except GeometryError as error:
        raise CheckError(str(error)) from error

    meta = conn.execute("select value from ref_meta where key = 'data_version'").fetchone()
    if meta is None:
        raise CheckError("Data referensi belum dimuat", 503)

    radius = point_radius_m(plot["declared_area_ha"]) if geom.geom_type == "Point" else None
    m = measure(conn, plot_id, radius)
    if not m["in_demo_area"]:
        raise CheckError("Kebun berada di luar wilayah layanan")
    if m["analysis_area_ha"] <= 0:
        # Below 0.00005 ha the area rounds to zero; the engine must not run on it.
        raise CheckError("Kebun terlalu kecil untuk dianalisis")

    result = compute_status(m["analysis_area_ha"], m["forest2020_ha"], m["loss_total_ha"], m["estate_overlap_ha"])
    if radius is None:
        conn.execute("update plots set area_ha = %s where id = %s", (m["analysis_area_ha"], plot_id))
    row = conn.execute(
        """insert into plot_checks (plot_id, analysis_area_ha, forest2020_ha, loss_ha_by_year,
             loss_total_ha, estate_overlap_ha, status, reason_codes, thresholds, data_version, coffee_ha)
           values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
           returning id, computed_at""",
        (
            plot_id, m["analysis_area_ha"], m["forest2020_ha"],
            Jsonb({k: str(v) for k, v in m["loss_ha_by_year"].items()}),
            m["loss_total_ha"], m["estate_overlap_ha"], result.status, list(result.reason_codes),
            Jsonb(THRESHOLDS.as_dict()), meta["value"], m["coffee_ha"],
        ),
    ).fetchone()
    assert row is not None

    return PlotCheck(
        id=str(row["id"]),
        plot_id=plot_id,
        status=result.status,
        reason_codes=list(result.reason_codes),
        analysis_area_ha=m["analysis_area_ha"],
        forest2020_ha=m["forest2020_ha"],
        loss_ha_by_year=m["loss_ha_by_year"],
        loss_total_ha=m["loss_total_ha"],
        estate_overlap_ha=m["estate_overlap_ha"],
        thresholds=THRESHOLDS.as_dict(),
        data_version=meta["value"],
        computed_at=row["computed_at"],
    )
