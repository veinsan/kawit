"""Public figures for /metodologi, each computed or read from the app, never typed by hand
(docs/PRD.md section 2 and US-17)."""

import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from app.db import transaction
from app.dossier import DATA_LIMITS
from app.engine import THRESHOLDS, compute_status
from app.engine.cases import ENGINE_CASES

router = APIRouter()

# Written by benchmark/measure.py; copied into the API image next to app/.
RESULTS = Path(__file__).resolve().parents[2] / "benchmark" / "results.json"


class EngineCheck(BaseModel):
    passed: int
    total: int
    failed: list[str]


class Methodology(BaseModel):
    thresholds: dict[str, str]
    engine_cases: EngineCheck
    data_version: str | None
    sources: dict[str, Any]
    demo_area: dict[str, Any] | None
    status_counts: dict[str, int]
    limits: list[str]
    benchmark: dict[str, Any] | None


def engine_check() -> EngineCheck:
    """Runs every hand-computed case through the engine now, so the figure cannot go stale."""
    failed = [
        case for case, area, forest, loss, estate, status, reasons in ENGINE_CASES
        if (r := compute_status(area, forest, loss, estate)).status != status or r.reason_codes != reasons
    ]
    return EngineCheck(passed=len(ENGINE_CASES) - len(failed), total=len(ENGINE_CASES), failed=failed)


@router.get("/public/methodology")
def methodology() -> Methodology:
    with transaction() as conn:
        meta = {r["key"]: r["value"] for r in conn.execute("select key, value from ref_meta").fetchall()}
        counts = conn.execute(
            """select status, count(*) as n from (
                 select distinct on (plot_id) status from plot_checks order by plot_id, computed_at desc, id desc
               ) latest group by status"""
        ).fetchall()
    return Methodology(
        thresholds=THRESHOLDS.as_dict(),
        engine_cases=engine_check(),
        data_version=meta.get("data_version"),
        sources=meta.get("sources", {}),
        demo_area=meta.get("demo_area"),
        status_counts={r["status"]: r["n"] for r in counts},
        limits=DATA_LIMITS,
        benchmark=json.loads(RESULTS.read_text(encoding="utf-8")) if RESULTS.exists() else None,
    )
