from typing import Annotated

import psycopg
from fastapi import APIRouter, Body, Depends, HTTPException
from pydantic import BaseModel

from app.auth import current_user_id
from app.checks import CheckError, run_check
from app.csv_import import ImportRow, parse_csv
from app.db import acting_as, transaction

router = APIRouter()

MAX_BYTES = 1_000_000


class AcceptedRow(BaseModel):
    line: int
    farmer: str
    plot: str | None
    status: str | None


class RejectedRow(BaseModel):
    line: int
    reason: str


class ImportResult(BaseModel):
    accepted: list[AcceptedRow]
    rejected: list[RejectedRow]
    groups_created: int
    farmers_created: int
    plots_created: int


def _save_row(conn: psycopg.Connection, row: ImportRow) -> tuple[bool, bool, str | None]:
    """Insert one row as the caller, so RLS decides. Returns (group created, farmer created, plot id)."""
    group = conn.execute(
        "select id from farmer_groups where exporter_id = public.current_exporter_id() and lower(name) = lower(%s)",
        (row.group,),
    ).fetchone()
    group_created = group is None
    if group is None:
        group = conn.execute(
            "insert into farmer_groups (exporter_id, name, village, kecamatan) "
            "values (public.current_exporter_id(), %s, %s, %s) returning id",
            (row.group, row.village, row.kecamatan),
        ).fetchone()

    # shortcut: a farmer is matched by name within the group; two farmers with one name need distinct spellings.
    farmer = conn.execute(
        "select id from farmers where group_id = %s and lower(name) = lower(%s)", (group["id"], row.farmer)
    ).fetchone()
    farmer_created = farmer is None
    if farmer is None:
        farmer = conn.execute(
            "insert into farmers (group_id, created_by_exporter, name, doc_status) "
            "values (%s, public.current_exporter_id(), %s, %s) returning id",
            (group["id"], row.farmer, row.doc_status),
        ).fetchone()
    farmer_id = farmer["id"]

    if row.paper_consent and not conn.execute(
        "select public.exporter_sees_farmer(%s) as ok", (farmer_id,)
    ).fetchone()["ok"]:
        conn.execute(
            "insert into consents (farmer_id, exporter_id, method, granted_at) "
            "values (%s, public.current_exporter_id(), 'paper_form', now())",
            (farmer_id,),
        )
    if row.phone:
        conn.execute(
            "insert into farmer_private (farmer_id, phone) values (%s, %s) "
            "on conflict (farmer_id) do update set phone = excluded.phone",
            (farmer_id, row.phone),
        )

    plot_id = None
    if row.plot_label:
        # Re-importing the same file must not duplicate plots.
        if conn.execute(
            "select 1 from plots where farmer_id = %s and lower(label) = lower(%s)", (farmer_id, row.plot_label)
        ).fetchone():
            raise CheckError(f"Kebun {row.plot_label} milik {row.farmer} sudah ada")
        plot = conn.execute(
            "insert into plots (farmer_id, label, geom, declared_area_ha) "
            "values (%s, %s, st_geomfromtext(%s, 4326), %s) returning id",
            (farmer_id, row.plot_label, row.geom_wkt, row.declared_area_ha),
        ).fetchone()
        plot_id = str(plot["id"])
    return group_created, farmer_created, plot_id


@router.post("/imports/csv")
def import_csv(
    body: Annotated[bytes, Body(media_type="text/csv")], user_id: str = Depends(current_user_id)
) -> ImportResult:
    if len(body) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Berkas CSV maksimal 1 MB")
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as error:
        raise HTTPException(status_code=422, detail="Simpan CSV dengan encoding UTF-8") from error

    rows, errors = parse_csv(text)
    rejected = [RejectedRow(line=e.line, reason=e.reason) for e in errors]
    accepted: list[AcceptedRow] = []
    groups = farmers = plots = 0

    with transaction() as conn:
        with acting_as(conn, user_id):
            if conn.execute("select public.current_exporter_id() as id").fetchone()["id"] is None:
                raise HTTPException(status_code=403, detail="Hanya eksportir yang bisa mengimpor")
        for row in rows:
            try:
                # Savepoint per row: a failed row leaves nothing behind, the others still import.
                with conn.transaction():
                    with acting_as(conn, user_id):
                        group_created, farmer_created, plot_id = _save_row(conn, row)
                    status = run_check(conn, plot_id).status if plot_id else None
            except CheckError as error:
                rejected.append(RejectedRow(line=row.line, reason=str(error)))
                continue
            except psycopg.errors.InsufficientPrivilege:
                rejected.append(RejectedRow(line=row.line, reason="Tidak punya akses ke data petani ini"))
                continue
            groups += group_created
            farmers += farmer_created
            plots += plot_id is not None
            accepted.append(AcceptedRow(line=row.line, farmer=row.farmer, plot=row.plot_label, status=status))

    rejected.sort(key=lambda r: r.line)
    return ImportResult(
        accepted=accepted, rejected=rejected, groups_created=groups, farmers_created=farmers, plots_created=plots
    )
