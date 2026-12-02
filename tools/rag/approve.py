"""Human approval of the legal-basis corpus, the gate before ingest (docs/ARCHITECTURE.md 7.1).

    cd tools/rag && uv run --no-project python approve.py                  # review summary only
    cd tools/rag && uv run --no-project python approve.py --reviewer NAME --confirm APPROVE

Prints every source with its licence, hash, and chunk count, plus one sample chunk each. With
--confirm APPROVE it writes corpus/approval.json with the reviewer, the date, and the SHA-256 of
corpus/chunks.jsonl. The ingest refuses a corpus whose hash differs from the approved one, so a
re-chunked or edited corpus needs a new approval.
"""

import argparse
import hashlib
import json
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from sources import SOURCES

HERE = Path(__file__).parent
CHUNKS, APPROVAL, MANIFEST = HERE / "corpus" / "chunks.jsonl", HERE / "corpus" / "approval.json", HERE / "raw" / "manifest.json"


def summary() -> str:
    chunks = [json.loads(line) for line in CHUNKS.read_text(encoding="utf-8").splitlines()]
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    counts = Counter(c["source"] for c in chunks)
    lines = []
    for s in SOURCES:
        sample = next(c for c in chunks if c["source"] == s["id"] and c["words"] > 80)
        raw = manifest.get(s["id"], {})
        lines += [
            f"{s['id']}: {s['title']}",
            f"  publisher {s['publisher']}; licence {s['licence']}",
            f"  page {s['page']}",
            f"  raw sha256 {raw.get('sha256', 'not downloaded here')}; {counts[s['id']]} chunks",
            f"  sample {sample['id']} [{sample['locator']}]: {sample['text'][:220]}...",
            "",
        ]
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--reviewer")
    parser.add_argument("--confirm")
    args = parser.parse_args()
    print(summary())
    digest = hashlib.sha256(CHUNKS.read_bytes()).hexdigest()
    print(f"corpus/chunks.jsonl sha256 {digest}")
    if args.confirm != "APPROVE" or not args.reviewer:
        print("Not approved. After reading the corpus, run again with --reviewer NAME --confirm APPROVE.")
        return
    APPROVAL.write_text(json.dumps({
        "reviewer": args.reviewer,
        "approved_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "chunks_sha256": digest,
        "sources": [s["id"] for s in SOURCES],
        "statement": "I read the source list, licences, and sample chunks, and approve this corpus for the legal-basis RAG.",
    }, indent=2), encoding="utf-8")
    print(f"Approved by {args.reviewer}: {APPROVAL.relative_to(HERE)}")


if __name__ == "__main__":
    main()
