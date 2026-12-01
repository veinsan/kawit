from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.auth import current_user_id
from app.checks import CheckError, PlotCheck, run_check
from app.db import acting_as, transaction

router = APIRouter()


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
        try:
            return run_check(conn, plot_id)
        except CheckError as error:
            raise HTTPException(status_code=error.status_code, detail=str(error)) from error
