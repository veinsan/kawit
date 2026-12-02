"""Load the approved legal-basis corpus into Postgres with full-text vectors and embeddings (A-02).

    uv run --env-file .env python -m scripts.ingest_rag

Refuses unless tools/rag/corpus/approval.json carries the SHA-256 of the current chunks.jsonl,
so only the corpus a person approved is ever embedded or retrieved. Replaces the whole corpus.
Env: DATABASE_URL, GEMINI_API_KEY.
"""

import hashlib
import importlib.util
import json
import os
import time
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

from app.ai.texts import GEMINI_BASE_URL
from app.rag.retrieve import DIMENSIONS, EMBEDDING_MODEL, embed, vector_literal

CORPUS = Path(__file__).resolve().parents[3] / "tools" / "rag" / "corpus"
# Vectors are cached next to the raw downloads (git-ignored), so an interrupted run resumes and
# the hosted ingest reuses them without calling the model again.
CACHE = CORPUS.parent / "raw" / f"embeddings-{EMBEDDING_MODEL}-{DIMENSIONS}.json"
# The free tier allows 30,000 embedding tokens a minute. Tables of figures tokenize far denser than
# prose, so batches start small and split in half whenever the quota refuses them.
BATCH_TOKENS, PAUSE_S = 12_000, 30


def approved_corpus() -> tuple[list[dict], str]:
    raw = (CORPUS / "chunks.jsonl").read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    approval_path = CORPUS / "approval.json"
    if not approval_path.exists():
        raise SystemExit("No approval: run tools/rag/approve.py first.")
    approval = json.loads(approval_path.read_text(encoding="utf-8"))
    if approval.get("chunks_sha256") != digest:
        raise SystemExit("chunks.jsonl changed after approval: approve the corpus again.")
    print(f"Corpus approved by {approval['reviewer']} on {approval['approved_at']}")
    return [json.loads(line) for line in raw.decode("utf-8").splitlines()], digest


def sources() -> list[dict]:
    spec = importlib.util.spec_from_file_location("rag_sources", CORPUS.parent / "sources.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.SOURCES


def embed_adaptive(client: object, batch: list[str], tries: int = 6) -> list[list[float]]:
    """Embed a batch; on the quota error wait, and split it in half if it holds more than one text."""
    from openai import RateLimitError

    try:
        return embed(client, batch)
    except RateLimitError:
        if tries == 0:
            raise SystemExit("Still rate limited; run again later, cached vectors are kept.") from None
        print(f"rate limited on {len(batch)} texts, waiting {PAUSE_S} s")
        time.sleep(PAUSE_S)
        if len(batch) == 1:
            return embed_adaptive(client, batch, tries - 1)
        half = len(batch) // 2
        return embed_adaptive(client, batch[:half], tries - 1) + embed_adaptive(client, batch[half:], tries - 1)


def cached_vectors(client: object, chunks: list[dict], digest: str) -> dict[str, list[float]]:
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    if cache.get("corpus_sha256") != digest:
        cache = {"corpus_sha256": digest, "vectors": {}}
    todo = [c for c in chunks if c["id"] not in cache["vectors"]]
    print(f"{len(chunks) - len(todo)} vectors cached, {len(todo)} to embed")
    batch: list[dict] = []
    for i, chunk in enumerate(todo):
        batch.append(chunk)
        words = sum(len(f"{c['heading']} {c['text']}".split()) for c in batch + todo[i + 1:i + 2])
        if i == len(todo) - 1 or words * 2.5 > BATCH_TOKENS:
            texts = [f"{c['locator']} {c['heading']}\n{c['text']}" for c in batch]
            for c, values in zip(batch, embed_adaptive(client, texts), strict=True):
                cache["vectors"][c["id"]] = values
            CACHE.write_text(json.dumps(cache), encoding="utf-8")
            print(f"embedded {len(cache['vectors'])}/{len(chunks)}")
            batch = []
            if i < len(todo) - 1:
                time.sleep(PAUSE_S)
    return cache["vectors"]


def main() -> None:
    from openai import OpenAI

    chunks, digest = approved_corpus()
    client = OpenAI(api_key=os.environ["GEMINI_API_KEY"], base_url=GEMINI_BASE_URL, timeout=60, max_retries=0)
    vectors = cached_vectors(client, chunks, digest)

    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        conn.execute("set search_path = public, extensions")
        conn.execute("delete from rag_sources")  # chunks cascade
        for s in sources():
            conn.execute(
                "insert into rag_sources (id, title, publisher, page_url, licence, language) values (%s, %s, %s, %s, %s, %s)",
                (s["id"], s["title"], s["publisher"], s["page"], s["licence"], s["language"]),
            )
        for chunk in chunks:
            values = vectors[chunk["id"]]
            conn.execute(
                "insert into rag_chunks (id, source_id, locator, heading, content, tsv, embedding, corpus_sha256) "
                "values (%s, %s, %s, %s, %s, to_tsvector(%s::regconfig, %s), %s::vector, %s)",
                (chunk["id"], chunk["source"], chunk["locator"], chunk["heading"], chunk["text"],
                 chunk["language"], f"{chunk['heading']} {chunk['text']}", vector_literal(values), digest),
            )
    print(f"Loaded {len(chunks)} chunks from {len(sources())} sources")


if __name__ == "__main__":
    main()
