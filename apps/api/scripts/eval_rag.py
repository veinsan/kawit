"""Compare the five retrieval variants on the labelled queries (A-02, docs/ARCHITECTURE.md section 7.1).

    uv run --env-file .env python -m scripts.eval_rag

Reads evals/rag_queries.json and writes the "retrieval" part of benchmark/rag_results.json:
recall@5 and MRR@10 per variant, overall and for production queries, with time per query and
the label status. Results on draft labels are marked draft; they count once a person approves
the labels. Env: DATABASE_URL, GEMINI_API_KEY, GEMINI_MODEL.
"""

import json
import os
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.ai.texts import GEMINI_BASE_URL
from app.rag.legal_basis import REASON_QUERIES
from app.rag.retrieve import EMBEDDING_MODEL, VARIANTS, ranked

ROOT = Path(__file__).resolve().parents[1]
LABELS, RESULTS = ROOT / "evals" / "rag_queries.json", ROOT / "benchmark" / "rag_results.json"


def recall_at(ranking: list[str], relevant: list[str], k: int) -> float:
    return len(set(ranking[:k]) & set(relevant)) / len(relevant)


def mrr_at(ranking: list[str], relevant: list[str], k: int) -> float:
    return next((1 / rank for rank, chunk in enumerate(ranking[:k], start=1) if chunk in relevant), 0.0)


def mean(values: list[float]) -> float:
    return round(sum(values) / len(values), 3) if values else 0.0


def main() -> None:
    from openai import OpenAI

    labels = json.loads(LABELS.read_text(encoding="utf-8"))
    queries = [{**q, "query": q.get("query") or REASON_QUERIES[q["reason_code"]]} for q in labels["queries"]]
    model = os.environ["GEMINI_MODEL"]
    client = OpenAI(api_key=os.environ["GEMINI_API_KEY"], base_url=GEMINI_BASE_URL, timeout=60, max_retries=0)
    embeddings: dict[str, list[float]] = {}
    per_variant: dict[str, Any] = {}
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        conn.execute("set search_path = public, extensions")
        corpus = conn.execute("select count(*) as n, min(corpus_sha256) as sha from rag_chunks").fetchone()
        for variant in VARIANTS:
            rows = []
            for q in queries:
                started = time.perf_counter()
                ranking = ranked(variant, conn, client, model, q["query"], embeddings)
                rows.append({"id": q["id"], "kind": q["kind"], "seconds": round(time.perf_counter() - started, 2),
                             "recall5": recall_at(ranking, q["relevant"], 5), "mrr10": mrr_at(ranking, q["relevant"], 10),
                             "top5": ranking[:5]})
                if variant in ("hybrid_rerank", "hybrid_rewrite"):
                    time.sleep(4)  # model calls: stay under the free tier's requests per minute
            production = [r for r in rows if r["kind"] == "production"]
            per_variant[variant] = {
                "recall_at_5": mean([r["recall5"] for r in rows]),
                "mrr_at_10": mean([r["mrr10"] for r in rows]),
                "production_recall_at_5": mean([r["recall5"] for r in production]),
                "mean_seconds": mean([r["seconds"] for r in rows]),
                "queries": rows,
            }
            print(f"{variant}: recall@5 {per_variant[variant]['recall_at_5']}, MRR@10 {per_variant[variant]['mrr_at_10']}, "
                  f"production recall@5 {per_variant[variant]['production_recall_at_5']}, {per_variant[variant]['mean_seconds']} s/query")
    # Best recall@5, then MRR@10; ties go to the simpler variant, which comes first in VARIANTS.
    chosen = max(VARIANTS, key=lambda v: (per_variant[v]["recall_at_5"], per_variant[v]["mrr_at_10"], -VARIANTS.index(v)))
    print(f"chosen: {chosen}")
    results = json.loads(RESULTS.read_text(encoding="utf-8")) if RESULTS.exists() else {}
    results["retrieval"] = {
        "generated_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "labels_status": labels["status"],
        "labels_reviewed_by": labels.get("reviewed_by"),
        "queries": len(queries),
        "corpus_chunks": corpus["n"],
        "corpus_sha256": corpus["sha"],
        "embedding_model": EMBEDDING_MODEL,
        "chat_model": model,
        "chosen": chosen,
        "variants": per_variant,
    }
    RESULTS.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
