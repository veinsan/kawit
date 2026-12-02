from typing import Any
from uuid import UUID

import psycopg
from fastapi import APIRouter, Depends, HTTPException

from app.ai.texts import Result, default_client, farmer_message, plot_summary
from app.limits import per_minute
from app.db import acting_as, transaction

router = APIRouter()

CHECK_COLUMNS = "c.id, c.status, c.reason_codes, c.analysis_area_ha, c.forest2020_ha, c.loss_ha_by_year, c.loss_total_ha, c.estate_overlap_ha, c.thresholds"


def _cached(conn: psycopg.Connection, kind: str, source_id: str) -> Result | None:
    # Only AI texts are cached; the template is instant, so a later call can try the AI again.
    row = conn.execute(
        "select text from ai_texts where kind = %s and source_id = %s and not is_fallback order by created_at desc limit 1",
        (kind, source_id),
    ).fetchone()
    return Result(text=row["text"], is_fallback=False) if row else None


def _store(conn: psycopg.Connection, kind: str, source_id: str, result: Result) -> Result:
    if not result.is_fallback:
        conn.execute(
            "insert into ai_texts (kind, source_id, text, is_fallback) values (%s, %s, %s, false)", (kind, source_id, result.text)
        )
    return result


# Each AI text can be an OpenAI call, and the demo account is shared, so calls are limited.
ai_limit = per_minute(30)


@router.post("/ai/plot-summary/{check_uuid}")
def plot_summary_route(check_uuid: UUID, user_id: str = Depends(ai_limit)) -> Result:
    check_id = str(check_uuid)
    with transaction() as conn:
        # Read as the caller: RLS returns the check only to an exporter with consent or its farmer.
        with acting_as(conn, user_id):
            check: dict[str, Any] | None = conn.execute(f"select {CHECK_COLUMNS} from plot_checks c where c.id = %s", (check_id,)).fetchone()
        if check is None:
            raise HTTPException(status_code=404, detail="Hasil cek tidak ditemukan")
        cached = _cached(conn, "plot_summary", check_id)
        if cached:
            return cached
        return _store(conn, "plot_summary", check_id, plot_summary(check, default_client()))


@router.post("/ai/farmer-message/{request_uuid}")
def farmer_message_route(request_uuid: UUID, user_id: str = Depends(ai_limit)) -> Result:
    request_id = str(request_uuid)
    with transaction() as conn:
        with acting_as(conn, user_id):
            request = conn.execute("select plot_id from evidence_requests where id = %s", (request_id,)).fetchone()
        if request is None:
            raise HTTPException(status_code=404, detail="Permintaan bukti tidak ditemukan")
        cached = _cached(conn, "farmer_message", request_id)
        if cached:
            return cached
        # The latest check of the plot, read as owner: the request's visibility was checked above.
        check = conn.execute(
            f"select {CHECK_COLUMNS} from plot_checks c where c.plot_id = %s order by c.computed_at desc, c.id desc limit 1",
            (request["plot_id"],),
        ).fetchone()
        if check is None:
            raise HTTPException(status_code=404, detail="Kebun belum dicek")
        return _store(conn, "farmer_message", request_id, farmer_message(check, default_client()))
