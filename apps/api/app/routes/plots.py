from decimal import Decimal
from typing import Any
from uuid import UUID

import psycopg
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from shapely.errors import GeometryTypeError
from shapely.geometry import shape

from app.auth import current_user_id
from app.checks import CheckError, PlotCheck, run_check
from app.db import acting_as, transaction
from app.geo.validate import GeometryError, round6, validate_plot

router = APIRouter()


class PlotInput(BaseModel):
    label: str = Field(min_length=1, max_length=80)
    declared_area_ha: Decimal = Field(gt=0, max_digits=8, decimal_places=4)
    geometry: dict[str, Any]  # GeoJSON Point or Polygon, WGS84


class NewPlot(PlotInput):
    farmer_id: UUID


class SavedPlot(BaseModel):
    plot_id: str
    check: PlotCheck


def _geometry_wkt(body: PlotInput) -> str:
    """Rounded and validated before anything is written, so a bad shape never reaches the table."""
    try:
        geom = round6(shape(body.geometry))
    except (GeometryTypeError, KeyError, TypeError, ValueError, AttributeError) as error:
        raise HTTPException(status_code=422, detail="Kebun harus berupa titik atau poligon") from error
    try:
        validate_plot(geom, body.declared_area_ha)
    except GeometryError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return geom.wkt


def _checked(conn: psycopg.Connection, plot_id: str) -> SavedPlot:
    # A failed check raises inside the transaction, so the plot write rolls back with it.
    try:
        return SavedPlot(plot_id=plot_id, check=run_check(conn, plot_id))
    except CheckError as error:
        raise HTTPException(status_code=error.status_code, detail=str(error)) from error


@router.post("/plots")
def create_plot(body: NewPlot, user_id: str = Depends(current_user_id)) -> SavedPlot:
    wkt = _geometry_wkt(body)
    with transaction() as conn:
        # Written as the caller: RLS allows it only for a farmer with active consent.
        with acting_as(conn, user_id):
            try:
                row = conn.execute(
                    "insert into plots (farmer_id, label, geom, declared_area_ha) "
                    "values (%s, %s, st_geomfromtext(%s, 4326), %s) returning id",
                    (str(body.farmer_id), body.label.strip(), wkt, body.declared_area_ha),
                ).fetchone()
            except psycopg.errors.InsufficientPrivilege as error:
                raise HTTPException(status_code=403, detail="Petani belum memberi izin data") from error
        assert row is not None
        return _checked(conn, str(row["id"]))


@router.put("/plots/{plot_uuid}")
def update_plot(plot_uuid: UUID, body: PlotInput, user_id: str = Depends(current_user_id)) -> SavedPlot:
    wkt = _geometry_wkt(body)
    plot_id = str(plot_uuid)
    with transaction() as conn:
        with acting_as(conn, user_id):
            row = conn.execute(
                "update plots set label = %s, geom = st_geomfromtext(%s, 4326), declared_area_ha = %s "
                "where id = %s returning id",
                (body.label.strip(), wkt, body.declared_area_ha, plot_id),
            ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Kebun tidak ditemukan")
        # A new check is stored, so review decisions on the old geometry stop applying.
        return _checked(conn, plot_id)


@router.post("/plots/{plot_uuid}/check")
def check_plot(plot_uuid: UUID, user_id: str = Depends(current_user_id)) -> PlotCheck:
    plot_id = str(plot_uuid)
    with transaction() as conn:
        # Read the plot as the caller: RLS returns it only to an exporter with active consent.
        with acting_as(conn, user_id):
            visible = conn.execute(
                "select 1 from plots where id = %s and public.current_exporter_id() is not null", (plot_id,)
            ).fetchone()
        if visible is None:
            raise HTTPException(status_code=404, detail="Kebun tidak ditemukan")
        return _checked(conn, plot_id).check
