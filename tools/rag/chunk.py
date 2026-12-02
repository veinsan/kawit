"""Split the downloaded corpus into article- and section-level chunks (docs/ARCHITECTURE.md 7.1).

    cd tools/rag && uv run --no-project python chunk.py

Reads raw/ (download.py), writes corpus/chunks.jsonl, which is committed so the API and the
evaluation never need the raw files. PDFs go through `pdftotext` (poppler), a laptop-only tool
like the rest of this folder. Each chunk keeps its source and a locator such as "Article 2(4)"
or "Pasal 3", so every claim built on it can be cited.
"""

import json
import re
import subprocess
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

from sources import SOURCES

HERE = Path(__file__).parent
RAW, OUT = HERE / "raw", HERE / "corpus" / "chunks.jsonl"
TARGET_WORDS, MAX_WORDS = 350, 450
SKIP_TAGS = {"script", "style", "nav", "header", "footer", "button", "noscript"}

Block = tuple[str, str]  # ("h", heading) or ("p", paragraph)


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text.replace("\xa0", " ")).strip()


FRONT_MATTER = ("Contact information", "Acknowledgements", "Contents", "ISSN", "Article Assets", "Article (PDF",
                "Official Journal of the European Union", "How to cite", "Copyright", "EU Science Hub",
                "For any use or reproduction", "C/20")
EMAIL_OR_PHONE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+|\bTel\.?\s*:?\s*\+?\d")


def is_noise(text: str) -> bool:
    """Front matter, tables of contents, and anything with an e-mail address or phone number.

    The corpus is sent to the embedding model, so contact details of authors never enter it.
    """
    if text.startswith(FRONT_MATTER) or EMAIL_OR_PHONE.search(text):
        return True
    # A table of contents has dot leaders, or page numbers followed by the next "(a)" entry.
    # Counting bare numbers is not enough: legal text is full of "Pasal 6 ayat (2)" and "0,5 hectares".
    if "....." in text or len(re.findall(r"\s\d{1,3}\s(?:\|\s)?\([a-z]\)\s", text)) >= 4:
        return True
    # One table-of-contents line per paragraph: a short title ending in its page number.
    if len(text.split()) < 25 and re.search(r"[A-Za-z’)]\s\d{1,3}$", text):
        return True
    # A citation block that starts with the author list ("Bourgoin, C., Verhegghen, A., ...").
    return bool(re.match(r"([A-Z][\w-]+, [A-Z]\.(-[A-Z]\.)?, ){3}", text))


# EU acts and notices: well-formed XHTML from Cellar ------------------------------------------

def xhtml_blocks(path: Path, heading_classes: set[str], para_classes: set[str]) -> list[Block]:
    root = ET.parse(path).getroot()
    blocks: list[Block] = []

    def walk(el: ET.Element) -> None:
        classes = set((el.get("class") or "").split())
        if classes & heading_classes:
            blocks.append(("h", clean("".join(el.itertext()))))
            return
        if classes & para_classes or "grid-container" in classes or el.tag.endswith("}table"):
            # Take the outermost paragraph, list item, or table whole, so nested items are not repeated.
            # Pieces are joined with spaces so a point number such as "(4)" stays apart from its text.
            text = " | ".join(clean(" ".join(row.itertext())) for row in el.iter() if row.tag.endswith("}tr")) \
                if el.tag.endswith("}table") else clean(" ".join(el.itertext()))
            if text:
                blocks.append(("p", text))
            return
        if "oj-note" in classes:  # footnotes repeat references, not rules
            return
        for child in el:
            walk(child)

    walk(root)
    return blocks


# ESSD article: HTML5 -------------------------------------------------------------------------

class ArticleParser(HTMLParser):
    """Headings and paragraphs of the article body; stops at the reference list."""

    def __init__(self) -> None:
        super().__init__()
        self.blocks: list[Block] = []
        self.kind: str | None = None
        self.buffer: list[str] = []
        self.skip = 0
        self.done = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in SKIP_TAGS:
            self.skip += 1
        elif not self.skip and tag in {"h2", "h3", "h4", "p", "li"} and self.kind is None:
            self.kind, self.buffer = ("h" if tag.startswith("h") else "p"), []

    def handle_endtag(self, tag: str) -> None:
        if tag in SKIP_TAGS:
            self.skip = max(0, self.skip - 1)
        elif self.kind and tag in {"h2", "h3", "h4", "p", "li"}:
            text = clean("".join(self.buffer))
            # Menus and link lists on the article page are runs of one- or two-word items.
            if self.kind == "p" and len(text.split()) < 5:
                self.kind = None
                return
            if self.kind == "h" and re.match(r"(\d+\s+)?(References|Code and data availability|Author contributions)", text):
                self.done = True
            if text and not self.done:
                self.blocks.append((self.kind, text))
            self.kind = None

    def handle_data(self, data: str) -> None:
        if self.kind and not self.skip:
            self.buffer.append(data)


def html_blocks(path: Path) -> list[Block]:
    parser = ArticleParser()
    parser.feed(path.read_text(encoding="utf-8", errors="replace"))
    return parser.blocks


# PDFs ------------------------------------------------------------------------------------------

def pdf_lines(path: Path) -> list[str]:
    text = subprocess.run(["pdftotext", "-enc", "UTF-8", str(path), "-"], capture_output=True, check=True).stdout.decode()
    lines = [clean(line) for line in text.splitlines() if clean(line)]
    # Running headers and footers repeat on most pages; page numbers stand alone.
    counts: dict[str, int] = {}
    for line in lines:
        counts[line] = counts.get(line, 0) + 1
    return [line for line in lines if not re.fullmatch(r"[-\d\s]+", line) and not (counts[line] > 5 and len(line) < 60)
            and "www.peraturan.go.id" not in line]


def pdf_blocks(path: Path, heading: re.Pattern[str]) -> list[Block]:
    blocks: list[Block] = []
    paragraph: list[str] = []
    for line in pdf_lines(path):
        # A regulation prints "Pasal 6 (1) Akses legal ..." on one line: split the article off.
        # A wrapped cross-reference can also start a line ("Pasal 69 ayat (1) ..."), so those words
        # after the number mean a reference, not a new article.
        inline = re.match(r"(Pasal \d+[A-Z]?)\s+(?!ayat|huruf|angka|sebagaimana|dan\b|atau\b|sampai\b)(\S.*)", line)
        if inline:
            line, rest = inline.group(1), inline.group(2)
        else:
            rest = ""
        if heading.fullmatch(line):
            if paragraph:
                blocks.append(("p", clean(" ".join(paragraph))))
                paragraph = []
            blocks.append(("h", line))
            if rest:
                paragraph.append(rest)
            continue
        paragraph.append(line)
        if line.endswith((".", ";", ":")) and len(" ".join(paragraph).split()) > 60:
            blocks.append(("p", clean(" ".join(paragraph))))
            paragraph = []
    if paragraph:
        blocks.append(("p", clean(" ".join(paragraph))))
    return blocks


# Chunking --------------------------------------------------------------------------------------

def locator_of(heading: str, paras: list[str]) -> str:
    """'Article 2' plus the numbered paragraphs or points the chunk covers, as in 'Article 2(4)-(9)'."""
    if not heading.startswith(("Article", "Pasal")):
        return heading
    numbers = [m.group(1) for p in paras if (m := re.match(r"\(?(\d+[a-z]?)[.)]\s", p))]
    if not numbers:
        return heading
    return f"{heading}({numbers[0]})" if numbers[0] == numbers[-1] else f"{heading}({numbers[0]})-({numbers[-1]})"


def split_long(text: str) -> list[str]:
    """A paragraph over MAX_WORDS split at sentence ends."""
    parts, current = [], []
    for sentence in re.split(r"(?<=[.;])\s+", text):
        if current and len(" ".join(current + [sentence]).split()) > TARGET_WORDS:
            parts.append(" ".join(current))
            current = []
        current.append(sentence)
    return parts + ([" ".join(current)] if current else [])


def chunks_of(source: dict, blocks: list[Block], is_section: re.Pattern[str]) -> list[dict]:
    chunks: list[dict] = []
    section, title, paras = source["title"], "", []

    def flush() -> None:
        if paras:
            text = " ".join(paras)
            chunks.append({
                "id": f"{source['id']}-{len(chunks) + 1:03d}",
                "source": source["id"],
                "locator": locator_of(section, paras),
                "heading": title,
                "language": source["language"],
                "text": text,
                "words": len(text.split()),
            })
            paras.clear()

    for kind, text in blocks:
        if kind == "p" and is_noise(text):
            continue
        if kind == "h":
            if is_section.match(text):
                flush()
                section, title = text, ""
            elif not paras:
                title = f"{title} · {text}" if title else text  # article subtitle such as "Definitions"
            else:
                flush()
                title = text
            continue
        for part in split_long(text) if len(text.split()) > MAX_WORDS else [text]:
            if paras and len(" ".join(paras + [part]).split()) > TARGET_WORDS:
                flush()
            paras.append(part)
    flush()
    return chunks


def blocks_for(source: dict) -> tuple[list[Block], re.Pattern[str]]:
    path = RAW / f"{source['id']}.{ {'xhtml': 'xhtml', 'html': 'html'}.get(source['format'], 'pdf') }"
    if source["id"] == "eudr":
        return xhtml_blocks(path, {"title-article-norm", "stitle-article-norm", "title-division-1", "title-division-2"}, {"norm"}), re.compile(r"Article \d+")
    if source["id"] == "benchmarking":
        return xhtml_blocks(path, {"oj-ti-art", "oj-ti-section-1", "oj-doc-ti"}, {"oj-normal"}), re.compile(r"Article \d+|ANNEX")
    if source["id"] == "guidance":
        return xhtml_blocks(path, {"oj-ti-grseq-1", "oj-doc-ti"}, {"oj-normal"}), re.compile(r".+")
    if source["id"] == "essd-gfc2020":
        return html_blocks(path), re.compile(r"\d+(\.\d+)*\s")
    if source["id"] == "permenlhk-9-2021":
        return pdf_blocks(path, re.compile(r"(Pasal \d+[A-Z]?|BAB [IVXLC]+)")), re.compile(r"Pasal \d+")
    if source["id"] == "jrc-accuracy":
        return pdf_blocks(path, re.compile(r"\d+(\.\d+)*\.?\s+[A-Z][^.]{2,80}")), re.compile(r"\d+(\.\d+)*\.?\s+[A-Z]")
    raise SystemExit(f"No chunking rule for {source['id']}")


def main() -> None:
    all_chunks = []
    for source in SOURCES:
        blocks, is_section = blocks_for(source)
        chunks = chunks_of(source, blocks, is_section)
        # Self-check: every source yields text, and no chunk outgrows what one citation can carry.
        assert chunks, f"{source['id']}: no chunks"
        assert max(c["words"] for c in chunks) <= MAX_WORDS + 60, f"{source['id']}: chunk too long"
        all_chunks += chunks
        words = [c["words"] for c in chunks]
        print(f"{source['id']}: {len(chunks)} chunks, {sum(words):,} words, median {sorted(words)[len(words) // 2]}")
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("".join(json.dumps(c, ensure_ascii=False) + "\n" for c in all_chunks), encoding="utf-8")
    print(f"{len(all_chunks)} chunks -> {OUT.relative_to(HERE)}")


if __name__ == "__main__":
    main()
