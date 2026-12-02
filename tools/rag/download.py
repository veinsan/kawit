"""Fetch the legal-basis corpus into raw/ (git-ignored) and record what was fetched.

    cd tools/rag && uv run --no-project python download.py

Skips files already present. Writes raw/manifest.json with the fetched URL, size, SHA-256,
content type, and time for each source. A source that refuses scripted access is reported and
skipped, never worked around.
"""

import hashlib
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import UTC, datetime
from pathlib import Path

from sources import SOURCES

RAW = Path(__file__).parent / "raw"
HEADERS = {"User-Agent": "kawit-rag-corpus/1.0 (+https://github.com/veinsan/kawit)"}
EXTENSION = {"xhtml": "xhtml", "html": "html", "pdf": "pdf", "pdf-from-page": "pdf"}


def get(url: str, accept: str = "*/*") -> tuple[bytes, str, str]:
    headers = {**HEADERS, "Accept": accept, "Accept-Language": "eng"}
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60) as response:
        return response.read(), response.headers.get("Content-Type", ""), response.geturl()


def pdf_link(page: bytes, base: str) -> str:
    """The first PDF link on a landing page, made absolute."""
    links = re.findall(rb'href="([^"]+\.pdf[^"]*)"', page, flags=re.IGNORECASE)
    if not links:
        raise ValueError(f"no PDF link on {base}")
    return urllib.parse.urljoin(base, links[0].decode())


def fetch(source: dict) -> dict:
    kind = source["format"]
    if kind == "xhtml":
        body, ctype, final = get(source["url"], "application/xhtml+xml")
    elif kind == "html":
        body, ctype, final = get(source["url"], "text/html")
    elif kind == "pdf":
        body, ctype, final = get(source["url"], "application/pdf")
    else:
        page, _, page_url = get(source["url"], "text/html")
        body, ctype, final = get(pdf_link(page, page_url), "application/pdf")
    if not body:
        raise ValueError("empty response")
    # A viewer or challenge page saved as .pdf would be chunked as if it were the regulation.
    if EXTENSION[kind] == "pdf" and not body.startswith(b"%PDF"):
        raise ValueError(f"expected a PDF, got {ctype or 'unknown content'} from {final}")
    return {"body": body, "content_type": ctype, "fetched_url": final}


def main() -> None:
    RAW.mkdir(exist_ok=True)
    manifest_path = RAW / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    failed = []
    for source in SOURCES:
        target = RAW / f"{source['id']}.{EXTENSION[source['format']]}"
        if target.exists():
            print(f"{source['id']}: present, {target.stat().st_size:,} bytes")
            continue
        try:
            result = fetch(source)
        except (urllib.error.URLError, ValueError, TimeoutError) as error:
            failed.append(source["id"])
            print(f"{source['id']}: skipped ({error})")
            continue
        target.write_bytes(result["body"])
        manifest[source["id"]] = {
            "file": target.name,
            "fetched_url": result["fetched_url"],
            "content_type": result["content_type"],
            "bytes": len(result["body"]),
            "sha256": hashlib.sha256(result["body"]).hexdigest(),
            "retrieved_at": datetime.now(UTC).isoformat(timespec="seconds"),
        }
        print(f"{source['id']}: {len(result['body']):,} bytes, {result['content_type']}")
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    if failed:
        sys.exit(f"Not fetched: {', '.join(failed)}")


if __name__ == "__main__":
    main()
