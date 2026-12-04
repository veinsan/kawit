"""A-02: rank fusion and the deterministic checks every legal-basis claim must pass."""

from app.rag.legal_basis import Claim, failed_check
from app.rag.retrieve import rrf

CHUNK = {
    "eudr-004": {
        "content": "(13) ‘deforestation-free’ means that the relevant products contain, have been fed with or have been "
                   "made using relevant commodities that were produced on land that has not been subject to "
                   "deforestation after 31 December 2020;",
    }
}
QUOTE = "produced on land that has not been subject to deforestation after 31 December 2020"


def test_rrf_rewards_chunks_ranked_well_in_both_lists() -> None:
    fused = rrf(["a", "b", "c"], ["b", "c", "d"])
    assert fused[0] == "b"  # second and first beats first and absent
    assert set(fused) == {"a", "b", "c", "d"}


def test_claim_with_verbatim_quote_and_its_numbers_passes() -> None:
    claim = Claim(text="Kopi harus berasal dari lahan yang tidak dideforestasi setelah 31 Desember 2020.", chunk_id="eudr-004",
                  quote=QUOTE.replace("'", "’"))
    assert failed_check(claim, CHUNK) is None


def test_claims_fail_on_source_quote_spelling_and_numbers() -> None:
    def check(text: str, quote: str = QUOTE, chunk_id: str = "eudr-004") -> str | None:
        return failed_check(Claim(text=text, chunk_id=chunk_id, quote=quote), CHUNK)

    assert check("Batas 2020.", chunk_id="eudr-999") == "unknown chunk"
    assert check("Batas 2020.", quote="produced on land cleared before 2020 is always allowed here") == "quote not in source"
    assert check("Batas tahun dua ribu dua puluh.") == "spelled number"
    assert check("Batasnya 31 Desember 2021.") == "number not in source"


def test_english_claims_are_refused() -> None:
    # The first generation wrote a whole text in English although the writer was told Indonesian.
    english = Claim(text="Deforestation-free means that the land was not subject to deforestation after 2020.",
                    chunk_id="eudr-004", quote=QUOTE)
    assert failed_check(english, CHUNK) == "not Indonesian"
    # Indonesian with a few English names in it still passes.
    named = Claim(text="Peta Global Forest Cover tidak dipakai; lahan harus bebas deforestasi setelah 31 Desember 2020.",
                  chunk_id="eudr-004", quote=QUOTE)
    assert failed_check(named, CHUNK) is None


def test_judge_metrics() -> None:
    from app.rag.judge import cohen_kappa, ndcg_at, precision_at

    grades = {"a": 2, "b": 0, "c": 1, "d": 0}
    assert precision_at(["a", "b", "c", "d"], grades, k=4) == 0.5
    assert ndcg_at(["a", "c", "b", "d"], grades) == 1.0  # already the best order
    assert 0 < ndcg_at(["b", "d", "c", "a"], grades) < 1
    assert cohen_kappa([(True, True), (False, False)] * 5) == 1.0
    assert cohen_kappa([(True, False), (False, True)] * 5) == -1.0
    assert cohen_kappa([]) is None


def test_verifier_drops_a_claim_that_reads_as_a_verdict() -> None:
    from types import SimpleNamespace

    from app.rag.legal_basis import Draft, Verdict, Verdicts, write_and_check

    rule = Claim(text="Deforestasi dihitung jika terjadi setelah 31 Desember 2020.", chunk_id="eudr-004", quote=QUOTE)
    verdict = Claim(text="Kopi dari lahan yang dideforestasi setelah 31 Desember 2020 tidak patuh.", chunk_id="eudr-004", quote=QUOTE)
    answers = iter([Draft(claims=[rule, verdict]),
                    Verdicts(verdicts=[Verdict(index=0, supported=True, relevant=True, overclaim=False),
                                       Verdict(index=1, supported=True, relevant=True, overclaim=True)])])

    def parse(**_: object) -> SimpleNamespace:
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(parsed=next(answers)))],
                               usage=SimpleNamespace(prompt_tokens=1, completion_tokens=1))

    client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(parse=parse)))
    chunk = {"id": "eudr-004", "content": CHUNK["eudr-004"]["content"], "locator": "Article 2(13)", "source_id": "eudr",
             "source_title": "EUDR", "page_url": "https://example.test", "language": "english"}
    out = write_and_check(client, "model", "loss_below_threshold", [chunk])
    assert [c["text"] for c in out["claims"]] == [rule.text]
    assert out["dropped"] == {"overclaim": 1}
