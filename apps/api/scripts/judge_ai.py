"""Grade retrieval, legal-basis claims, and AI texts with an LLM judge (docs/ARCHITECTURE.md section 7.1).

    uv run --env-file .env python -m scripts.judge_ai

Run after scripts.eval_rag, scripts.build_legal_basis, and scripts.compare_models. Writes the
"judge" part of benchmark/rag_results.json. Agreement with the labels is computed every run but
counts as calibration only when evals/rag_queries.json has been reviewed by a person.
Env: DATABASE_URL, GEMINI_API_KEY, GEMINI_MODEL.
"""

import json
import os
import time
from datetime import UTC, datetime
from pathlib import Path
from statistics import mean
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.ai.texts import CHECKLIST, GEMINI_BASE_URL, STATUS_NOTE, facts
from app.rag.judge import (JUDGE_EFFORT, JUDGE_MODEL, cohen_kappa, judge_claims, judge_relevance, judge_texts, ndcg_at,
                           precision_at)
from app.rag.legal_basis import REASON_QUERIES, REASON_QUESTION
from scripts.warm_ai import CORE_PLOTS

ROOT = Path(__file__).resolve().parents[1]
RESULTS, LABELS, MODELS = ROOT / "benchmark" / "rag_results.json", ROOT / "evals" / "rag_queries.json", ROOT / "benchmark" / "ai_models.json"
# Grades kept per judge model and query, so a run that the free tier interrupts resumes where it stopped.
CACHE = ROOT / "benchmark" / "judge_grades.json"
PAUSE_S = 4
BACKOFF_S = (10, 20, 40, 60, 60, 60)
# The free tier allows few requests a day on the stronger models, so queries are graded in groups.
QUERIES_PER_CALL = 8


def attempt(fn: Any, *args: Any) -> Any:
    """One judge call with growing waits on quota or overload; None if the model keeps refusing."""
    from openai import APIConnectionError, APITimeoutError, InternalServerError, RateLimitError

    for wait in (*BACKOFF_S, None):
        try:
            return fn(*args)
        except (RateLimitError, InternalServerError, APITimeoutError, APIConnectionError) as error:
            if wait is None:
                print(f"skipped after {len(BACKOFF_S) + 1} tries: {type(error).__name__}")
                return None
            time.sleep(wait)
    return None


def avg(values: list[float]) -> float:
    return round(mean(values), 2) if values else 0.0


def retrieval(client: Any, conn: psycopg.Connection, results: dict[str, Any]) -> dict[str, Any]:
    labels = json.loads(LABELS.read_text(encoding="utf-8"))
    queries = {q["id"]: {**q, "query": q.get("query") or REASON_QUERIES[q["reason_code"]]} for q in labels["queries"]}
    variants = results["retrieval"]["variants"]
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    cached = cache.setdefault(JUDGE_MODEL, {})
    todo = []
    for qid, q in queries.items():
        candidates = sorted({c for v in variants.values() for row in v["queries"] if row["id"] == qid for c in row["top5"]})
        if qid in cached and set(cached[qid]) == set(candidates):
            continue
        chunks = conn.execute("select id, locator, content from rag_chunks where id = any(%s) order by id", (candidates,)).fetchall()
        todo.append({"id": qid, "query": q["query"], "chunks": chunks})
    for start in range(0, len(todo), QUERIES_PER_CALL):
        graded = attempt(judge_relevance, client, todo[start:start + QUERIES_PER_CALL])
        if graded is not None:
            cached.update(graded)
            CACHE.write_text(json.dumps(cache, indent=1), encoding="utf-8")
        time.sleep(PAUSE_S)
    grades = {qid: cached[qid] for qid in queries if qid in cached}
    missing = sorted(set(queries) - set(grades))
    print(f"judged {len(grades)} of {len(queries)} queries" + (f"; missing {missing}, run again to fill them" if missing else ""))
    per_variant = {
        name: {"precision_at_5": avg([precision_at(r["top5"], grades[r["id"]]) for r in v["queries"] if r["id"] in grades]),
               "ndcg_at_5": avg([ndcg_at(r["top5"], grades[r["id"]]) for r in v["queries"] if r["id"] in grades])}
        for name, v in variants.items()
    }
    # Every judged (query, chunk) pair, the judge's yes (grade 1 or 2) against the label's yes.
    pairs = [(grade >= 1, chunk in queries[qid]["relevant"]) for qid, g in grades.items() for chunk, grade in g.items()]
    kappa = cohen_kappa(pairs)
    for name, v in per_variant.items():
        print(f"{name}: judged precision@5 {v['precision_at_5']}, nDCG@5 {v['ndcg_at_5']}")
    print(f"agreement with {labels['status']} labels: kappa {kappa:.2f} over {len(pairs)} pairs" if kappa is not None else "no pairs")
    return {"variants": per_variant, "grades": grades, "judged_queries": len(grades), "missing_queries": missing,
            "calibration": {"labels_status": labels["status"], "labels_reviewed_by": labels.get("reviewed_by"),
                            "pairs": len(pairs), "kappa": round(kappa, 2) if kappa is not None else None,
                            "agreement": round(sum(a == b for a, b in pairs) / len(pairs), 2) if pairs else None}}


def legal_basis(client: Any, conn: psycopg.Connection, previous: dict[str, Any] | None) -> dict[str, Any]:
    scores, flagged, failed = [], [], False
    for row in conn.execute("select reason_code, claims from legal_basis order by reason_code").fetchall():
        if not row["claims"]:
            continue
        sources = {c["id"]: c["content"] for c in conn.execute(
            "select id, content from rag_chunks where id = any(%s)", ([c["chunk_id"] for c in row["claims"]],)).fetchall()}
        items = [{"index": i, "klaim": c["text"], "kutipan": c["quote"], "teks_sumber": sources.get(c["chunk_id"], "")}
                 for i, c in enumerate(row["claims"])]
        graded = attempt(judge_claims, client, REASON_QUESTION[row["reason_code"]], items)
        failed = failed or graded is None
        graded = graded or []
        scores += graded
        # Name each flagged claim, so a person can read it against its source instead of trusting a count.
        flagged += [{"reason_code": row["reason_code"], "index": s.index, "text": row["claims"][s.index]["text"]}
                    for s in graded if s.overclaim and 0 <= s.index < len(row["claims"])]
        time.sleep(PAUSE_S)
    out = {"claims": len(scores), "faithful": avg([s.faithful for s in scores]), "relevant": avg([s.relevant for s in scores]),
           "clear": avg([s.clear for s in scores]), "overclaims": sum(s.overclaim for s in scores), "overclaim_claims": flagged}
    if failed and previous:
        print(f"legal basis: a call was refused, kept the previous grades {previous}")
        return previous
    print(f"legal basis: {out}")
    return out


def texts(client: Any, conn: psycopg.Connection, previous: dict[str, Any] | None) -> dict[str, Any]:
    models = json.loads(MODELS.read_text(encoding="utf-8"))
    chosen = next(r for r in models["results"] if r["model"] == os.environ["GEMINI_MODEL"])
    checks = {}
    for plot_id in CORE_PLOTS:
        check = conn.execute("select * from plot_checks where plot_id = %s order by computed_at desc, id desc limit 1", (plot_id,)).fetchone()
        checks[check["status"]] = check
    out: dict[str, Any] = {"model": chosen["model"]}
    for kind, label in (("summary", "ringkasan"), ("farmer", "pesan")):
        samples = [s for s in chosen["samples"] if s["kind"] == kind and s["ai"]]
        items = []
        for i, s in enumerate(samples):
            status = s["status"]
            data = facts(checks[status]) if kind == "summary" else {"status": status, "bukti_yang_diminta": CHECKLIST.get(status, [])}
            items.append({"index": i, "jenis": label, "data": json.loads(json.dumps(data, default=str)),
                          "arti_status": STATUS_NOTE[status], "teks": s["text"]})
        scores = (attempt(judge_texts, client, items) or []) if items else []
        kept = (previous or {}).get(kind)
        # A refused call must not overwrite earlier grades with zeros; the page shows these figures.
        if items and not scores and kept and kept.get("texts") and previous.get("model") == chosen["model"]:
            out[kind] = kept
            print(f"{kind}: the call was refused, kept the previous grades {kept}")
            continue
        out[kind] = {"texts": len(scores), "faithful": avg([s.faithful for s in scores]), "status_correct": avg([s.status_correct for s in scores]),
                     "useful": avg([s.useful for s in scores]), "plain": avg([s.plain for s in scores])}
        print(f"{kind}: {out[kind]}")
        time.sleep(PAUSE_S)
    return out


def main() -> None:
    from openai import OpenAI

    client = OpenAI(api_key=os.environ["GEMINI_API_KEY"], base_url=GEMINI_BASE_URL, timeout=90, max_retries=0)
    results = json.loads(RESULTS.read_text(encoding="utf-8"))
    before = results.get("judge", {})
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        conn.execute("set search_path = public, extensions")
        judged = {"generated_at": datetime.now(UTC).isoformat(timespec="seconds"), "model": JUDGE_MODEL, "reasoning_effort": JUDGE_EFFORT,
                  "retrieval": retrieval(client, conn, results), "legal_basis": legal_basis(client, conn, before.get("legal_basis")),
                  "texts": texts(client, conn, before.get("texts"))}
    results["judge"] = judged
    RESULTS.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
