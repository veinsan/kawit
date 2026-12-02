"""LLM as a judge for retrieval, legal-basis claims, and AI texts (docs/ARCHITECTURE.md section 7.1).

The judge is a larger model than the writer and grades with fixed rubrics. Its figures count as
calibrated only once they are compared with labels people reviewed without seeing the grades.
"""

import json
import math
from typing import Any

from pydantic import BaseModel

# gemini-3.5-flash answered 503 (overloaded) through a whole run on 2026-12-02 and the pro models have no free-tier
# quota, so the judge is the previous Flash generation: another generation and a larger tier than the writer.
JUDGE_MODEL = "gemini-3-flash-preview"
JUDGE_EFFORT = "low"


class Grade(BaseModel):
    query_id: str
    chunk_id: str
    grade: int


class Grades(BaseModel):
    grades: list[Grade]


class ClaimScore(BaseModel):
    index: int
    faithful: int
    relevant: int
    clear: int
    overclaim: bool


class ClaimScores(BaseModel):
    scores: list[ClaimScore]


class TextScore(BaseModel):
    index: int
    faithful: int
    status_correct: int
    useful: int
    plain: int


class TextScores(BaseModel):
    scores: list[TextScore]


RELEVANCE = """You grade passages from EU and Indonesian legal and technical documents against queries.
Each query comes with its own passages. Grade every passage against its own query only: 2 if the passage itself
answers the query, 1 if it is related and partly useful, 0 if it does not help answer the query. Judge each passage
by its own text, independently of the others. Return one grade for every (query id, passage id) pair."""

CLAIM_RUBRIC = """Kamu menilai klaim "dasar aturan" yang ditulis untuk reviewer eksportir kopi, masing-masing dengan teks sumbernya.
Beri skor 1 sampai 5 untuk setiap klaim:
- faithful: 5 jika isi klaim sepenuhnya didukung teks sumber, 1 jika bertentangan atau menambah hal yang tidak ada.
- relevant: 5 jika klaim langsung membantu menjawab "pertanyaan", 1 jika tidak berhubungan.
- clear: 5 jika bahasa Indonesianya jelas dan wajar, 1 jika sulit dipahami atau bukan bahasa Indonesia.
overclaim: true jika klaim menjanjikan kepatuhan, memutuskan lolos atau ditolak, atau menyatakan lebih dari isi sumber."""

TEXT_RUBRIC = """Kamu menilai teks AI dari aplikasi verifikasi kebun kopi untuk EUDR. Setiap teks punya jenis ("ringkasan"
untuk reviewer atau "pesan" untuk petani), data hasil cek, dan arti statusnya. Beri skor 1 sampai 5:
- faithful: 5 jika setiap angka dan fakta sesuai data, 1 jika ada angka atau fakta yang salah atau dikarang.
- status_correct: 5 jika arti status dijelaskan sesuai "arti_status", 1 jika salah.
- useful: 5 jika jelas bukti apa yang perlu diperiksa atau dikirim, 1 jika tidak membantu.
- plain: 5 jika bahasanya sederhana dan sopan untuk pembacanya, 1 jika berbelit atau teknis untuk petani."""


def _parse(client: Any, system: str, payload: dict[str, Any], schema: type[BaseModel]) -> Any:
    response = client.chat.completions.parse(
        model=JUDGE_MODEL,
        reasoning_effort=JUDGE_EFFORT,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": json.dumps(payload, ensure_ascii=False)}],
        response_format=schema,
    )
    return response.choices[0].message.parsed


def judge_relevance(client: Any, batch: list[dict[str, Any]]) -> dict[str, dict[str, int]]:
    """Grades 0, 1, or 2 per query id and chunk id, several queries per call to spare the free-tier daily quota.

    `batch` holds {"id", "query", "chunks"}. A grade the judge left out or bent out of range counts as 0.
    """
    parsed = _parse(client, RELEVANCE, {"queries": [
        {"query_id": q["id"], "query": q["query"],
         "passages": [{"id": c["id"], "locator": c["locator"], "text": c["content"][:1200]} for c in q["chunks"]]}
        for q in batch]}, Grades)
    given = {(g.query_id, g.chunk_id): g.grade for g in (parsed.grades if parsed else [])}
    return {q["id"]: {c["id"]: g if (g := given.get((q["id"], c["id"]), 0)) in (0, 1, 2) else 0 for c in q["chunks"]}
            for q in batch}


def judge_claims(client: Any, question: str, claims: list[dict[str, Any]]) -> list[ClaimScore]:
    parsed = _parse(client, CLAIM_RUBRIC, {"pertanyaan": question, "klaim": claims}, ClaimScores)
    return parsed.scores if parsed else []


def judge_texts(client: Any, items: list[dict[str, Any]]) -> list[TextScore]:
    parsed = _parse(client, TEXT_RUBRIC, {"teks": items}, TextScores)
    return parsed.scores if parsed else []


def precision_at(ranking: list[str], grades: dict[str, int], k: int = 5) -> float:
    """Share of the top k the judge found at least partly useful."""
    top = ranking[:k]
    return sum(1 for c in top if grades.get(c, 0) >= 1) / len(top) if top else 0.0


def ndcg_at(ranking: list[str], grades: dict[str, int], k: int = 5) -> float:
    """Graded nDCG: the ranking's discounted gain over the best possible order of the judged chunks."""
    def dcg(gains: list[int]) -> float:
        return sum((2 ** g - 1) / math.log2(i + 2) for i, g in enumerate(gains[:k]))

    ideal = dcg(sorted(grades.values(), reverse=True))
    return dcg([grades.get(c, 0) for c in ranking]) / ideal if ideal else 0.0


def cohen_kappa(pairs: list[tuple[bool, bool]]) -> float | None:
    """Agreement between two yes/no raters beyond chance; None when it is undefined."""
    n = len(pairs)
    if n == 0:
        return None
    observed = sum(1 for a, b in pairs if a == b) / n
    yes_a, yes_b = sum(a for a, _ in pairs) / n, sum(b for _, b in pairs) / n
    expected = yes_a * yes_b + (1 - yes_a) * (1 - yes_b)
    return None if expected == 1 else (observed - expected) / (1 - expected)
