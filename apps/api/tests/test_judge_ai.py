"""A-02: a judge call the free tier refuses keeps the earlier grades, and flagged claims are named."""

from typing import Any

from app.rag.judge import ClaimScore
from scripts import judge_ai

CLAIMS = [{"text": "Klaim satu.", "quote": "q1", "chunk_id": "c1"}, {"text": "Klaim dua.", "quote": "q2", "chunk_id": "c2"}]


class Rows:
    def __init__(self, rows: list[dict[str, Any]]) -> None:
        self.rows = rows

    def fetchall(self) -> list[dict[str, Any]]:
        return self.rows


class Conn:
    def execute(self, sql: str, *_: Any) -> Rows:
        if "from legal_basis" in sql:
            return Rows([{"reason_code": "clear", "claims": CLAIMS}])
        return Rows([{"id": "c1", "content": "sumber satu"}, {"id": "c2", "content": "sumber dua"}])


def run(monkeypatch: Any, answer: list[ClaimScore] | None, previous: dict[str, Any] | None) -> dict[str, Any]:
    monkeypatch.setattr(judge_ai, "attempt", lambda *_: answer)
    monkeypatch.setattr(judge_ai, "PAUSE_S", 0)
    return judge_ai.legal_basis(None, Conn(), previous)


def test_refused_call_keeps_previous_grades(monkeypatch: Any) -> None:
    previous = {"claims": 2, "faithful": 5, "relevant": 5, "clear": 5, "overclaims": 0, "overclaim_claims": []}
    assert run(monkeypatch, None, previous) is previous


def test_flagged_claim_is_named(monkeypatch: Any) -> None:
    scores = [ClaimScore(index=0, faithful=5, relevant=5, clear=5, overclaim=False),
              ClaimScore(index=1, faithful=4, relevant=5, clear=5, overclaim=True)]
    out = run(monkeypatch, scores, None)
    assert out["overclaims"] == 1
    assert out["overclaim_claims"] == [{"reason_code": "clear", "index": 1, "text": "Klaim dua."}]
