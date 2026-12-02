"""Public figures for /metodologi, each computed or read from the app, never typed by hand
(docs/PRD.md section 2 and US-17)."""

import json
import os
from pathlib import Path
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from app.db import transaction
from app.dossier import DATA_LIMITS
from app.engine import THRESHOLDS, compute_status
from app.engine.cases import ENGINE_CASES

router = APIRouter()

# Written by benchmark/measure.py, scripts.compare_models, scripts.eval_rag, and scripts.build_legal_basis;
# copied into the API image next to app/.
BENCHMARK = Path(__file__).resolve().parents[2] / "benchmark"
RESULTS = BENCHMARK / "results.json"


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
    ai_evaluation: dict[str, Any] | None


def ai_evaluation() -> dict[str, Any] | None:
    """The Gemini model comparison and the RAG evaluation, without per-query rows or sample texts."""
    out: dict[str, Any] = {}
    models = BENCHMARK / "ai_models.json"
    if models.exists():
        data = json.loads(models.read_text(encoding="utf-8"))
        keep = ("model", "calls", "ai_used", "p50_s", "max_s", "fallbacks")
        out["models"] = {"generated_at": data["generated_at"], "chosen": os.environ.get("GEMINI_MODEL") or None,
                         "results": [{k: r[k] for k in keep} for r in data["results"]]}
    rag = BENCHMARK / "rag_results.json"
    if rag.exists():
        data = json.loads(rag.read_text(encoding="utf-8"))
        if "retrieval" in data:
            r = data["retrieval"]
            out["retrieval"] = {**{k: v for k, v in r.items() if k != "variants"},
                                "variants": {name: {k: v for k, v in m.items() if k != "queries"} for name, m in r["variants"].items()}}
        if "generation" in data:
            out["generation"] = {k: v for k, v in data["generation"].items() if k != "per_reason"}
        if "judge" in data:
            j = data["judge"]
            out["judge"] = {"model": j["model"], "generated_at": j["generated_at"], "legal_basis": j["legal_basis"], "texts": j["texts"],
                            "retrieval": {k: v for k, v in j["retrieval"].items() if k != "grades"}}
    return out or None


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
        ai_evaluation=ai_evaluation(),
    )
