"""A-01: number check, timeout and failure fallback, and what is sent to the model (mocked)."""

import json
from decimal import Decimal
from types import SimpleNamespace
from typing import Any

import pytest

from app.ai.numbers import numbers_ok, parse
from app.ai.texts import AiText, allowed_numbers, facts, farmer_message, plot_summary

CHECK = {
    "id": "c0000000-0000-0000-0000-000000000001",
    "status": "BIRU",
    "reason_codes": ["in_forest_estate"],
    "analysis_area_ha": Decimal("0.4993"),
    "forest2020_ha": Decimal("0.0000"),
    "loss_ha_by_year": {"2021": "0", "2022": "0", "2023": "0", "2024": "0", "2025": "0"},
    "loss_total_ha": Decimal("0.0000"),
    "estate_overlap_ha": Decimal("0.4993"),
    "thresholds": {"LOSS_MAX_HA": "0.10", "LOSS_MAX_SHARE": "0.10", "ESTATE_MIN_SHARE": "0.10", "FOREST_MIN_SHARE": "0.10"},
}


class FakeClient:
    """Stands in for openai.OpenAI pointed at Gemini: records the request and answers with text or raises."""

    def __init__(self, text: str | None = None, error: Exception | None = None) -> None:
        self.calls: list[dict[str, Any]] = []
        self._text, self._error = text, error
        self.chat = SimpleNamespace(completions=SimpleNamespace(parse=self._parse))

    def _parse(self, **kwargs: Any) -> Any:
        self.calls.append(kwargs)
        if self._error:
            raise self._error
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(parsed=AiText(text=self._text or "")))])


def test_parse_indonesian_and_plain_numbers() -> None:
    assert parse("0,50") == (Decimal("0.50"), 2)
    assert parse("1.250") == (Decimal("1250"), 0)
    assert parse("2022") == (Decimal("2022"), 0)
    assert parse("0.4993") == (Decimal("0.4993"), 4)


def test_number_check_accepts_rounded_values_and_rejects_invented_ones() -> None:
    allowed = allowed_numbers(facts(CHECK))
    assert numbers_ok("Kebun 0,4993 ha, sekitar 0,50 ha, seluruhnya (100,0%) di kawasan hutan sejak 2020.", allowed)
    assert numbers_ok("Ambang kawasan hutan 10%.", allowed)
    assert not numbers_ok("Kebun 0,75 ha di kawasan hutan.", allowed)
    assert not numbers_ok("Sebanyak 3 pohon ditebang.", allowed)


def test_spelled_out_numbers_are_refused() -> None:
    # Found in the Gemini comparison: a year written as words passed a digits-only check.
    allowed = allowed_numbers(facts(CHECK))
    assert not numbers_ok("Aturan berlaku sejak tahun dua ribu dua puluh.", allowed)
    assert not numbers_ok("Sekitar setengah kebun di kawasan hutan.", allowed)
    assert not numbers_ok("Kirim tiga foto.", allowed)
    assert numbers_ok("Salah satu bukti: perjanjian LMDH sejak 2020.", allowed)
    assert numbers_ok("Periksa bukti kedua dari petani.", allowed)


def test_valid_ai_summary_is_used() -> None:
    text = "Status BIRU: seluruh 0,4993 ha kebun berada di kawasan hutan, tanpa kehilangan tutupan pohon. Periksa perjanjian LMDH."
    result = plot_summary(CHECK, FakeClient(text))
    assert result.is_fallback is False and result.text == text


def test_invented_number_falls_back_to_template() -> None:
    result = plot_summary(CHECK, FakeClient("Kebun 0,75 ha di kawasan hutan."))
    assert result.is_fallback is True
    assert result.text.startswith("Status Kawasan hutan: Kebun berada di kawasan hutan negara.")


@pytest.mark.parametrize("error", [TimeoutError("8 s"), ConnectionError("down"), ValueError("refusal")])
def test_timeout_or_failure_falls_back_to_template(error: Exception) -> None:
    assert plot_summary(CHECK, FakeClient(error=error)).is_fallback is True


def test_no_configuration_means_template_without_a_call() -> None:
    assert plot_summary(CHECK, None).is_fallback is True
    assert "LMDH" in farmer_message(CHECK, None).text


def test_request_carries_timeout_and_only_plot_check_values() -> None:
    client = FakeClient("Status BIRU, 0,4993 ha di kawasan hutan.")
    plot_summary(CHECK, client)
    call = client.calls[0]
    assert call["timeout"] == 8
    sent = call["messages"][1]["content"]
    payload = json.loads(sent)
    assert set(payload) == {
        "status", "reason_codes", "analysis_area_ha", "forest2020_ha", "forest2020_share_pct", "estate_overlap_ha",
        "estate_share_pct", "loss_total_ha_2021_2025", "loss_share_pct", "loss_ha_by_year", "thresholds", "nama_status", "arti_status",
    }
    # No plot id, label, name, or coordinate leaves the API.
    assert CHECK["id"] not in sent and "lat" not in sent and "lon" not in sent


def test_farmer_message_sends_only_status_and_checklist() -> None:
    client = FakeClient("Bapak/Ibu, mohon kirim foto kebun dan perjanjian LMDH. Kebun ada di kawasan hutan sejak sebelum 2020.")
    result = farmer_message(CHECK, client)
    assert result.is_fallback is False
    assert set(json.loads(client.calls[0]["messages"][1]["content"])) == {"status", "reason_codes", "bukti_yang_diminta", "fakta"}
    # Any number other than a year is refused in a farmer message.
    assert farmer_message(CHECK, FakeClient("Kirim 3 foto.")).is_fallback is True


def test_template_leads_with_the_meaning_and_names_zero_values_without_digits() -> None:
    from app.ai.texts import STATUS_NOTE, summary_template

    f = facts(CHECK)
    text = summary_template(f)
    assert text.startswith(f"Status Kawasan hutan: {STATUS_NOTE['BIRU']}")
    assert "kawasan hutan 0,4993 ha (100,0%)" in text
    assert "0,0000" not in text  # zero measurements are named, not printed
    assert "Tidak ada hutan 2020 maupun kehilangan tutupan pohon 2021 sampai 2025." in text
    assert numbers_ok(text, allowed_numbers(f))  # the template passes the same number check as the model
