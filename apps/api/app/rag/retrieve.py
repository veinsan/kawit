"""Retrieval over the legal-basis corpus (docs/ARCHITECTURE.md section 7.1).

Five variants are compared on labelled queries before one is used: full-text, vector, hybrid
(reciprocal rank fusion), hybrid plus a model rerank, and hybrid on a model-rewritten query.
All run offline: the app only shows cached, approved legal-basis texts.
"""

import json
import re
from collections import defaultdict
from typing import Any

import psycopg
from pydantic import BaseModel

EMBEDDING_MODEL = "gemini-embedding-2"
DIMENSIONS = 768
RRF_K = 60


def embed(client: Any, texts: list[str]) -> list[list[float]]:
    response = client.embeddings.create(model=EMBEDDING_MODEL, input=texts, dimensions=DIMENSIONS)
    return [item.embedding for item in response.data]


def vector_literal(values: list[float]) -> str:
    return "[" + ",".join(f"{v:.7f}" for v in values) + "]"


def full_text(conn: psycopg.Connection, query: str, k: int) -> list[str]:
    """Chunks matching any word of the query, in English or Indonesian stemming, by cover density."""
    words = " or ".join(re.findall(r"\w+", query))
    rows = conn.execute(
        "with q as (select websearch_to_tsquery('english', %(q)s) || websearch_to_tsquery('indonesian', %(q)s) as tsq) "
        "select c.id from rag_chunks c, q where c.tsv @@ q.tsq "
        "order by ts_rank_cd(c.tsv, q.tsq) desc, c.id limit %(k)s",
        {"q": words, "k": k},
    ).fetchall()
    return [r["id"] for r in rows]


def vector(conn: psycopg.Connection, query_embedding: list[float], k: int) -> list[str]:
    rows = conn.execute(
        "select id from rag_chunks order by embedding <=> %s::extensions.vector, id limit %s",
        (vector_literal(query_embedding), k),
    ).fetchall()
    return [r["id"] for r in rows]


def rrf(*rankings: list[str], k: int = RRF_K) -> list[str]:
    """Reciprocal rank fusion: each list adds 1 / (k + rank) to a chunk's score."""
    scores: dict[str, float] = defaultdict(float)
    for ranking in rankings:
        for rank, chunk_id in enumerate(ranking, start=1):
            scores[chunk_id] += 1 / (k + rank)
    return sorted(scores, key=lambda c: (-scores[c], c))


class Ranked(BaseModel):
    ids: list[str]


class Rewritten(BaseModel):
    query: str


RERANK_INSTRUCTIONS = """You rank passages from EU and Indonesian legal and technical documents for a reviewer.
Return the ids of the passages that best answer the query, most relevant first, at most 10.
Use only ids from the list. Judge by the passage text alone."""

REWRITE_INSTRUCTIONS = """Rewrite the query into a short search query for a corpus of EUDR legal texts,
Commission guidance, JRC forest map documentation, and Indonesian social forestry regulations.
Use the terms these documents use, in English and Indonesian. Return only the query."""


def rerank(client: Any, model: str, conn: psycopg.Connection, query: str, candidates: list[str]) -> list[str]:
    rows = conn.execute("select id, locator, content from rag_chunks where id = any(%s)", (candidates,)).fetchall()
    passages = [{"id": r["id"], "locator": r["locator"], "text": r["content"][:1500]} for r in rows]
    response = client.chat.completions.parse(
        model=model,
        messages=[{"role": "system", "content": RERANK_INSTRUCTIONS},
                  {"role": "user", "content": json.dumps({"query": query, "passages": passages}, ensure_ascii=False)}],
        response_format=Ranked,
    )
    parsed = response.choices[0].message.parsed
    chosen = [i for i in (parsed.ids if parsed else []) if i in candidates]
    # Passages the model left out keep their fused order after the ones it ranked.
    return list(dict.fromkeys(chosen + candidates))


VARIANTS = ("full_text", "vector", "hybrid", "hybrid_rerank", "hybrid_rewrite")


def patiently(fn: Any, *args: Any) -> Any:
    """Run a model call, waiting out the free tier's per-minute quota instead of failing a long run."""
    import time

    from openai import APIConnectionError, APITimeoutError, InternalServerError, RateLimitError

    for _ in range(6):
        try:
            return fn(*args)
        # Quota and transient server trouble (503 "overloaded" is common on the free tier) both pass.
        except (RateLimitError, InternalServerError, APITimeoutError, APIConnectionError):
            time.sleep(20)
    raise SystemExit("The model kept refusing after six tries; run again later.")


def ranked(variant: str, conn: psycopg.Connection, client: Any, model: str, query: str,
           embeddings: dict[str, list[float]], k: int = 10) -> list[str]:
    """Top-k chunk ids for one query with one variant. `embeddings` caches query vectors across variants."""

    def embedding(text: str) -> list[float]:
        if text not in embeddings:
            embeddings[text] = patiently(embed, client, [text])[0]
        return embeddings[text]

    if variant == "full_text":
        return full_text(conn, query, k)
    if variant == "vector":
        return vector(conn, embedding(query), k)
    if variant == "hybrid_rewrite":
        query = patiently(rewrite, client, model, query)
    fused = rrf(full_text(conn, query, 20), vector(conn, embedding(query), 20))
    if variant == "hybrid_rerank":
        return patiently(rerank, client, model, conn, query, fused[:20])[:k]
    return fused[:k]


def rewrite(client: Any, model: str, query: str) -> str:
    response = client.chat.completions.parse(
        model=model,
        messages=[{"role": "system", "content": REWRITE_INSTRUCTIONS}, {"role": "user", "content": query}],
        response_format=Rewritten,
    )
    parsed = response.choices[0].message.parsed
    return parsed.query.strip() if parsed and parsed.query.strip() else query
