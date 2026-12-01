from datetime import datetime
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from psycopg.types.json import Jsonb
from pydantic import BaseModel
from shapely import wkb

from app.auth import current_user_id
from app.db import acting_as, transaction
from app.engine import THRESHOLDS, compute_status, point_radius_m
from app.geo.measure import measure
from app.geo.validate import GeometryError, validate_plot

router = APIRouter()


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


@router.post("/plots/{plot_uuid}/check")
def check_plot(plot_uuid: UUID, user_id: str = Depends(current_user_id)) -> PlotCheck:
    plot_id = str(plot_uuid)
    with transaction() as conn:
        # Read the plot as the caller: RLS returns it only to an exporter with active consent.
        with acting_as(conn, user_id):
            plot = conn.execute(
                "select st_asbinary(geom) as geom, declared_area_ha from plots "
                "where id = %s and public.current_exporter_id() is not null",
                (plot_id,),
            ).fetchone()
        if plot is None:
            raise HTTPException(status_code=404, detail="Kebun tidak ditemukan")

        geom = wkb.loads(bytes(plot["geom"]))
        try:
            validate_plot(geom, plot["declared_area_ha"])
        except GeometryError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error

        meta = conn.execute("select value from ref_meta where key = 'data_version'").fetchone()
        if meta is None:
            raise HTTPException(status_code=503, detail="Data referensi belum dimuat")

        radius = point_radius_m(plot["declared_area_ha"]) if geom.geom_type == "Point" else None
        m = measure(conn, plot_id, radius)
        if not m["in_demo_area"]:
            raise HTTPException(status_code=422, detail="Kebun berada di luar wilayah layanan")
        if m["analysis_area_ha"] <= 0:
            # Below 0.00005 ha the area rounds to zero; the engine must not run on it.
            raise HTTPException(status_code=422, detail="Kebun terlalu kecil untuk dianalisis")

        result = compute_status(m["analysis_area_ha"], m["forest2020_ha"], m["loss_total_ha"], m["estate_overlap_ha"])
        if radius is None:
            conn.execute("update plots set area_ha = %s where id = %s", (m["analysis_area_ha"], plot_id))
        row = conn.execute(
            """insert into plot_checks (plot_id, analysis_area_ha, forest2020_ha, loss_ha_by_year,
                 loss_total_ha, estate_overlap_ha, status, reason_codes, thresholds, data_version)
               values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
               returning id, computed_at""",
            (
                plot_id, m["analysis_area_ha"], m["forest2020_ha"],
                Jsonb({k: str(v) for k, v in m["loss_ha_by_year"].items()}),
                m["loss_total_ha"], m["estate_overlap_ha"], result.status, list(result.reason_codes),
                Jsonb(THRESHOLDS.as_dict()), meta["value"],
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
