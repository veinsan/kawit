"""Write the legal basis for each reason code, then let a person approve it (A-02, section 7.1).

    uv run --env-file .env python -m scripts.build_legal_basis                  # generate, unapproved
    uv run --env-file .env python -m scripts.build_legal_basis --reason CODE    # regenerate one text, others keep their approval
    uv run --env-file .env python -m scripts.build_legal_basis --show           # print the texts
    uv run --env-file .env python -m scripts.build_legal_basis --reviewer NAME --confirm APPROVE
    uv run --env-file .env python -m scripts.build_legal_basis --export approved.json   # then --import on hosted

Generation retrieves with the variant chosen by scripts.eval_rag, writes claims, keeps only those
that pass every check, and stores them unapproved; regenerating clears an approval. The app shows
only approved texts. Generation figures go into the "generation" part of benchmark/rag_results.json.
Env: DATABASE_URL, GEMINI_API_KEY, GEMINI_MODEL.
"""

import argparse
import json
import os
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.ai.texts import GEMINI_BASE_URL
from app.rag.legal_basis import PROMPT_VERSION, REASON_QUERIES, write_and_check
from app.rag.retrieve import patiently, ranked

RESULTS = Path(__file__).resolve().parents[1] / "benchmark" / "rag_results.json"
TOP_K = 8


def generate(conn: psycopg.Connection, only: str | None = None) -> None:
    from openai import OpenAI

    results = json.loads(RESULTS.read_text(encoding="utf-8"))
    variant = results["retrieval"]["chosen"]
    model = os.environ["GEMINI_MODEL"]
    client = OpenAI(api_key=os.environ["GEMINI_API_KEY"], base_url=GEMINI_BASE_URL, timeout=60, max_retries=0)
    sha = conn.execute("select min(corpus_sha256) as sha from rag_chunks").fetchone()["sha"]
    embeddings: dict[str, list[float]] = {}
    rows = []
    for code, query in REASON_QUERIES.items():
        if only and code != only:
            continue
        ids = ranked(variant, conn, client, model, query, embeddings, k=TOP_K)
        chunks = conn.execute(
            "select c.id, c.locator, c.content, c.source_id, s.title as source_title, s.page_url, s.language "
            "from rag_chunks c join rag_sources s on s.id = c.source_id where c.id = any(%s)", (ids,)).fetchall()
        chunks.sort(key=lambda c: ids.index(c["id"]))
        out = patiently(write_and_check, client, model, code, chunks)
        conn.execute(
            "insert into legal_basis (reason_code, claims, dropped_claims, model, prompt_version, retrieval, corpus_sha256) "
            "values (%s, %s, %s, %s, %s, %s, %s) on conflict (reason_code) do update set claims = excluded.claims, "
            "dropped_claims = excluded.dropped_claims, model = excluded.model, prompt_version = excluded.prompt_version, "
            "retrieval = excluded.retrieval, corpus_sha256 = excluded.corpus_sha256, created_at = now(), "
            "approved_by = null, approved_at = null",
            (code, json.dumps(out["claims"], ensure_ascii=False), sum(out["dropped"].values()), model, PROMPT_VERSION, variant, sha),
        )
        rows.append({"reason_code": code, "written": out["written"], "kept": len(out["claims"]), "dropped": out["dropped"],
                     "seconds": out["seconds"], "tokens": out["tokens"]})
        print(f"{code}: kept {len(out['claims'])} of {out['written']} claims, dropped {out['dropped']}, {out['seconds']} s")
        time.sleep(5)
    if only:
        # Keep the other reason codes' figures, so the totals still describe the five texts in the table.
        rows = [r for r in results.get("generation", {}).get("per_reason", []) if r["reason_code"] != only] + rows
        rows.sort(key=lambda r: list(REASON_QUERIES).index(r["reason_code"]))
    written = sum(r["written"] for r in rows)
    times = sorted(r["seconds"] for r in rows)
    results["generation"] = {
        "generated_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "model": model,
        "prompt_version": PROMPT_VERSION,
        "prompt_versions": {r["reason_code"]: r["prompt_version"] for r in conn.execute(
            "select reason_code, prompt_version from legal_basis order by reason_code").fetchall()},
        "retrieval": variant,
        "claims_written": written,
        "claims_kept": sum(r["kept"] for r in rows),
        "pass_rate": round(sum(r["kept"] for r in rows) / written, 3) if written else 0.0,
        "empty_texts": sum(1 for r in rows if r["kept"] == 0),
        "p50_seconds": times[len(times) // 2],
        "max_seconds": times[-1],
        "tokens_per_text": round(sum(r["tokens"]["input"] + r["tokens"]["output"] for r in rows) / len(rows)),
        "per_reason": rows,
    }
    RESULTS.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")


def show(conn: psycopg.Connection) -> None:
    for row in conn.execute("select * from legal_basis order by reason_code").fetchall():
        state = f"approved by {row['approved_by']}" if row["approved_at"] else "NOT approved"
        print(f"\n== {row['reason_code']} ({state}; {row['retrieval']}; dropped {row['dropped_claims']})")
        for c in row["claims"]:
            where = c["source_title"] if c["locator"] == c["source_title"] else f"{c['source_title']}, {c['locator']}"
            print(f"- {c['text']}\n  \"{c['quote']}\"\n  {where}")


def approve(conn: psycopg.Connection, reviewer: str) -> None:
    show(conn)
    n = conn.execute("update legal_basis set approved_by = %s, approved_at = now() where approved_at is null", (reviewer,)).rowcount
    print(f"\nApproved {n} texts as {reviewer}.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--show", action="store_true")
    parser.add_argument("--reason", choices=list(REASON_QUERIES), help="regenerate only this reason code")
    parser.add_argument("--reviewer")
    parser.add_argument("--confirm")
    parser.add_argument("--export", type=Path, help="write the approved texts to a JSON file")
    parser.add_argument("--import", dest="import_", type=Path, help="load approved texts from --export, approval kept")
    args = parser.parse_args()
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        conn.execute("set search_path = public, extensions")
        if args.export:
            rows = conn.execute("select * from legal_basis where approved_at is not null order by reason_code").fetchall()
            args.export.write_text(json.dumps(rows, default=str, ensure_ascii=False, indent=2), encoding="utf-8")
            print(f"Exported {len(rows)} approved texts")
        elif args.import_:
            # The hosted project gets the exact texts a person approved, not a fresh generation.
            for row in json.loads(args.import_.read_text(encoding="utf-8")):
                conn.execute(
                    "insert into legal_basis (reason_code, claims, dropped_claims, model, prompt_version, retrieval, corpus_sha256, "
                    "created_at, approved_by, approved_at) values (%(reason_code)s, %(claims)s, %(dropped_claims)s, %(model)s, "
                    "%(prompt_version)s, %(retrieval)s, %(corpus_sha256)s, %(created_at)s, %(approved_by)s, %(approved_at)s) "
                    "on conflict (reason_code) do update set claims = excluded.claims, dropped_claims = excluded.dropped_claims, "
                    "model = excluded.model, prompt_version = excluded.prompt_version, retrieval = excluded.retrieval, "
                    "corpus_sha256 = excluded.corpus_sha256, created_at = excluded.created_at, "
                    "approved_by = excluded.approved_by, approved_at = excluded.approved_at",
                    {**row, "claims": json.dumps(row["claims"], ensure_ascii=False)},
                )
            print("Imported approved texts")
        elif args.show:
            show(conn)
        elif args.reviewer and args.confirm == "APPROVE":
            approve(conn, args.reviewer)
        elif args.reviewer or args.confirm:
            raise SystemExit("Approval needs both --reviewer NAME and --confirm APPROVE, after reading --show.")
        else:
            generate(conn, args.reason)


if __name__ == "__main__":
    main()
