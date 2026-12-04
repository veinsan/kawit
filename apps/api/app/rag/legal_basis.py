"""Legal basis per reason code: writer, then checks, then verifier (docs/ARCHITECTURE.md section 7.1).

The writer sees only the reason code, its fixed meaning, and retrieved chunks; nothing about any
plot or farmer. A claim is kept only if its quote appears verbatim in the cited chunk, every number
in it appears in that chunk, it spells no number out, and a second model call finds it supported.
"""

import json
import re
import time
from typing import Any

from pydantic import BaseModel

from app.ai.numbers import SPELLED, numbers_in, parse

PROMPT_VERSION = "legal-basis-3"
MAX_CLAIMS = 4

# The production query per reason code, in the terms the corpus uses, English and Indonesian.
REASON_QUERIES = {
    "forest_2020_present": (
        "definition of forest and agricultural use; agroforestry systems where crops are grown under tree cover; "
        "shade trees over coffee read as forest by the Global Forest Cover 2020 map; "
        "definisi hutan, agroforestri, kopi di bawah pohon naungan"
    ),
    "loss_above_threshold": (
        "deforestation after the cut-off date of 31 December 2020; deforestation-free; conversion of forest to "
        "agricultural use; products that may not be placed on the market; deforestasi setelah 2020"
    ),
    "loss_below_threshold": (
        "small tree cover loss after 2020; deforestation-free; forest degradation; conversion of forest to "
        "agricultural use; kehilangan tutupan pohon"
    ),
    "in_forest_estate": (
        "legal status of the area of production; land use rights; relevant legislation of the country of production; "
        "social forestry and forestry partnership on state forest land; persetujuan pengelolaan perhutanan sosial, "
        "kemitraan kehutanan, kawasan hutan"
    ),
    "clear": (
        "deforestation-free products; geolocation of all plots of land; information for due diligence; "
        "produced in accordance with relevant legislation"
    ),
}

# What each reason code means in Kawit, so the writer explains the right rule.
REASON_MEANING = {
    "forest_2020_present": "Peta hutan 2020 menandai pohon di kebun; sering karena pohon naungan di atas kopi.",
    "loss_above_threshold": "Ada kehilangan tutupan pohon setelah 2020 di atas ambang Kawit.",
    "loss_below_threshold": "Ada kehilangan tutupan pohon setelah 2020, tetapi di bawah ambang Kawit.",
    "in_forest_estate": "Kebun berada di kawasan hutan negara.",
    "clear": "Tidak ada hutan 2020, kawasan hutan, atau kehilangan tutupan pohon di atas ambang.",
}

# The question the reviewer needs answered for each reason code. The first texts were faithful to their
# sources but off topic (a definition of private forest for a plot inside state forest), so the writer
# answers this question and the verifier checks the answer is relevant to it.
REASON_QUESTION = {
    "forest_2020_present": "Apakah pohon naungan di atas kopi membuat kebun dianggap hutan? Jelaskan definisi hutan, "
                           "penggunaan pertanian, dan agroforestri, serta batasan peta hutan satelit.",
    "loss_above_threshold": "Mengapa kehilangan tutupan pohon setelah 2020 membuat kopi dari kebun ini tidak boleh masuk lot Eropa?",
    "loss_below_threshold": "Kapan kehilangan pohon dihitung sebagai deforestasi menurut aturan, dan apa batas tanggalnya?",
    "in_forest_estate": "Bukti legalitas apa yang dibutuhkan untuk kopi dari kebun di kawasan hutan negara? Jelaskan aturan "
                        "legalitas negara produksi dan akses legal pengelolaan perhutanan sosial.",
    "clear": "Walaupun tidak ada tanda hutan atau deforestasi, kewajiban apa yang tetap berlaku untuk kopi dari kebun ini?",
}

WRITER = """Kamu menyusun "dasar aturan" untuk reviewer eksportir kopi yang memeriksa kebun untuk EUDR.
Dari potongan dokumen di JSON, tulis 2 sampai 4 klaim dalam bahasa Indonesia yang bersama-sama menjawab "pertanyaan".
Utamakan teks aturan: regulasi EUDR, panduan Komisi Eropa, dan Peraturan Menteri LHK. Pakai dokumen JRC atau ESSD
hanya untuk menjelaskan batasan peta hutan. Jangan memakai definisi yang tidak menjawab pertanyaan.
Untuk setiap klaim:
- "text": satu kalimat jelas dalam bahasa Indonesia, hanya berisi hal yang tertulis di potongan yang dikutip.
- "chunk_id": id satu potongan dari daftar.
- "quote": kutipan persis 5 sampai 30 kata dari teks potongan itu, disalin huruf per huruf dalam bahasa aslinya.
Aturan: angka ditulis dengan digit dan hanya angka yang ada di potongan itu. Jangan memutuskan lolos atau ditolak,
jangan menjanjikan kepatuhan, jangan memakai pengetahuan di luar potongan. Tulis isi aturan sebagai syarat atau definisi
("dihitung sebagai deforestasi jika ..."), bukan sebagai vonis bahwa komoditas atau kebun patuh atau tidak patuh,
karena keputusan ada di reviewer dan operator UE. Lebih baik sedikit klaim yang benar."""

VERIFIER = """Untuk setiap klaim, nilai dua hal secara terpisah.
supported: true hanya jika isi klaim bisa disimpulkan langsung dari teks sumbernya saja, tanpa pengetahuan luar.
relevant: true hanya jika klaim membantu menjawab "pertanyaan" untuk kebun dengan kode alasan ini.
overclaim: true jika klaim menyatakan sesuatu patuh atau tidak patuh, memutuskan lolos atau ditolak, menjanjikan
kepatuhan, atau menyatakan lebih dari isi sumber."""


class Claim(BaseModel):
    text: str
    chunk_id: str
    quote: str


class Draft(BaseModel):
    claims: list[Claim]


class Verdict(BaseModel):
    index: int
    supported: bool
    relevant: bool
    overclaim: bool


class Verdicts(BaseModel):
    verdicts: list[Verdict]


# Common English words that do not occur in Indonesian prose; three or more mark an English claim.
ENGLISH = re.compile(r"\b(the|of|and|that|which|is|are|was|were|with|from|this|land|forest|means)\b", re.IGNORECASE)


def _norm(text: str) -> str:
    """Compare quotes without caring about whitespace, quote marks, or dashes."""
    text = text.replace("‘", "'").replace("’", "'").replace("“", '"').replace("”", '"').replace("–", "-").replace("—", "-")
    return re.sub(r"\s+", " ", text).strip().lower()


def failed_check(claim: Claim, chunks: dict[str, dict[str, Any]]) -> str | None:
    """The first deterministic check a claim fails, or None. Order: source, quote, spelled, numbers."""
    chunk = chunks.get(claim.chunk_id)
    if chunk is None:
        return "unknown chunk"
    words = len(claim.quote.split())
    if not 5 <= words <= 40 or _norm(claim.quote) not in _norm(chunk["content"]):
        return "quote not in source"
    if SPELLED.search(claim.text):
        return "spelled number"
    if len(ENGLISH.findall(claim.text)) >= 3:
        return "not Indonesian"
    source_values = {parse(n)[0] for n in numbers_in(chunk["content"])}
    if any(parse(n)[0] not in source_values for n in numbers_in(claim.text)):
        return "number not in source"
    return None


def _call(client: Any, model: str, system: str, payload: dict[str, Any], schema: type[BaseModel]) -> tuple[Any, dict[str, int]]:
    response = client.chat.completions.parse(
        model=model,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": json.dumps(payload, ensure_ascii=False)}],
        response_format=schema,
    )
    usage = response.usage
    tokens = {"input": getattr(usage, "prompt_tokens", 0) or 0, "output": getattr(usage, "completion_tokens", 0) or 0}
    return response.choices[0].message.parsed, tokens


def write_and_check(client: Any, model: str, reason_code: str, chunks: list[dict[str, Any]]) -> dict[str, Any]:
    """Claims that passed every check, the reasons the others were dropped, time, and tokens."""
    started = time.perf_counter()
    by_id = {c["id"]: c for c in chunks}
    payload = {
        "kode_alasan": reason_code,
        "arti": REASON_MEANING[reason_code],
        "pertanyaan": REASON_QUESTION[reason_code],
        "potongan": [{"id": c["id"], "sumber": c["source_title"], "lokasi": c["locator"], "teks": c["content"]} for c in chunks],
    }
    draft, tokens = _call(client, model, WRITER, payload, Draft)
    claims = (draft.claims if draft else [])[:MAX_CLAIMS]
    dropped: dict[str, int] = {}
    passing: list[Claim] = []
    for claim in claims:
        reason = failed_check(claim, by_id)
        if reason:
            dropped[reason] = dropped.get(reason, 0) + 1
        else:
            passing.append(claim)
    kept: list[dict[str, Any]] = []
    if passing:
        verdicts, more = _call(client, model, VERIFIER, {
            "pertanyaan": REASON_QUESTION[reason_code],
            "klaim": [{"index": i, "klaim": c.text, "kutipan": c.quote, "teks_sumber": by_id[c.chunk_id]["content"]}
                      for i, c in enumerate(passing)],
        }, Verdicts)
        tokens = {k: tokens[k] + more[k] for k in tokens}
        judged = {v.index: v for v in (verdicts.verdicts if verdicts else [])}
        for i, claim in enumerate(passing):
            verdict = judged.get(i)
            if verdict is None or not verdict.supported:
                dropped["not supported"] = dropped.get("not supported", 0) + 1
                continue
            if not verdict.relevant:
                dropped["not relevant"] = dropped.get("not relevant", 0) + 1
                continue
            # The judge flagged a v2 claim that restated a rule as a verdict ("menjadi tidak patuh aturan").
            if verdict.overclaim:
                dropped["overclaim"] = dropped.get("overclaim", 0) + 1
                continue
            chunk = by_id[claim.chunk_id]
            kept.append({"text": claim.text, "quote": claim.quote, "chunk_id": claim.chunk_id, "locator": chunk["locator"],
                         "source_id": chunk["source_id"], "source_title": chunk["source_title"], "page_url": chunk["page_url"],
                         "language": chunk["language"]})
    return {"claims": kept, "written": len(claims), "dropped": dropped, "seconds": round(time.perf_counter() - started, 2),
            "tokens": tokens}
