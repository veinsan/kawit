"""Reviewer summary and farmer message (docs/ARCHITECTURE.md section 7, FR-18).

The model (Gemini, through its OpenAI-compatible endpoint and the OpenAI SDK) receives only
numbers, the status, reason codes, and the evidence checklist. Never a farmer name, phone number,
plot label (labels often carry names), or coordinate. The text comes back as structured output,
passes the number check, or the template is used instead.
"""

import json
import os
from decimal import Decimal
from typing import Any, Protocol

from pydantic import BaseModel

from app.ai.numbers import numbers_ok

TIMEOUT_S = 8
MAX_CHARS = 700
GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"

# Mirrors EVIDENCE_CHECKLIST in apps/web/lib/evidence.ts; keep both in sync.
CHECKLIST: dict[str, list[str]] = {
    "KUNING": ["Foto di bawah tajuk pohon naungan", "Pernyataan tahun tanam kopi"],
    "MERAH": ["Kunjungan verifikasi lapangan", "Foto kondisi kebun saat ini", "Penjelasan penyebab kehilangan tutupan pohon"],
    "BIRU": [
        "Perjanjian kerja sama LMDH atau izin perhutanan sosial",
        "Foto sistem agroforestri di kebun",
        "Pernyataan tidak ada tegakan yang dibuka setelah 2020",
    ],
}

SUMMARY_INSTRUCTIONS = """Kamu membantu reviewer eksportir kopi yang memeriksa satu kebun untuk EUDR.
Tulis ringkasan 2 sampai 3 kalimat dalam bahasa Indonesia yang jelas dari data JSON.
Aturan:
- Pakai hanya angka yang ada di data, dengan koma desimal dan satuan ha atau %. Jangan menghitung angka baru.
- Tulis angka dengan digit, jangan dengan kata.
- Kalimat pertama: nama status dari "nama_status" (jangan tulis kode warna seperti BIRU atau MERAH) dan artinya, hanya dari "arti_status".
- Kalimat kedua: angka yang membuat status itu, dengan persentase yang ada di data. Nilai yang nol jangan ditulis sebagai angka; cukup sebut bahwa
  tidak ada hutan 2020, kawasan hutan, atau kehilangan tutupan pohon.
- Jangan memutuskan lolos atau ditolak dan jangan menjanjikan kepatuhan.
- Kalimat terakhir menyebut bukti yang perlu diperiksa reviewer, dengan kata-katamu sendiri. Jangan menyalin kalimat aturan ini.
- Jangan menulis nama orang, nama kebun, atau koordinat."""

FARMER_INSTRUCTIONS = """Kamu menulis pesan WhatsApp untuk petani kopi di Jawa Barat yang jarang membaca teks panjang.
Dari data JSON, jelaskan dalam 2 sampai 3 kalimat pendek dan sopan mengapa eksportir meminta bukti dan apa yang perlu dikirim.
Aturan:
- Bahasa Indonesia sederhana, sapa dengan "Bapak/Ibu", tanpa salam waktu seperti "selamat pagi". Tanpa istilah teknis seperti EUDR, GFC, atau poligon.
- Yang meminta bukti adalah eksportir. Alasannya hanya dari "fakta"; jangan menambah alasan atau tanggal lain.
- Boleh menyebut tahun 2020 dengan digit. Jangan menulis angka lain, juga dalam bentuk kata.
- Jangan menulis nama orang, nama kebun, atau koordinat. Jangan menjanjikan kopi pasti lolos."""

STATUS_NOTE = {
    "HIJAU": "Tidak ada tanda hutan 2020, kawasan hutan, atau kehilangan tutupan pohon di atas ambang.",
    "KUNING": "Peta hutan 2020 menandai pohon di kebun, sering karena pohon naungan di atas kopi. Perlu foto di bawah naungan dan pernyataan tahun tanam.",
    "MERAH": "Kehilangan tutupan pohon setelah 2020 di atas ambang. Perlu kunjungan lapangan, foto terbaru, dan penjelasan penyebab.",
    "BIRU": "Kebun berada di kawasan hutan negara. Perlu perjanjian LMDH atau izin perhutanan sosial, foto agroforestri, dan pernyataan tidak ada tegakan yang dibuka setelah 2020.",
}


# The names a person reads, the same as apps/web/components/status-badge.tsx STATUS_LABEL.
STATUS_LABEL = {"HIJAU": "Lolos cek", "KUNING": "Perlu bukti", "MERAH": "Berisiko", "BIRU": "Kawasan hutan"}


class AiText(BaseModel):
    text: str


class Result(BaseModel):
    text: str
    is_fallback: bool


class Client(Protocol):
    """The part of openai.OpenAI used here, so tests can pass a fake."""

    @property
    def chat(self) -> Any: ...


def _id(value: Decimal) -> str:
    """Indonesian notation with the stored precision: 0.4993 -> "0,4993"."""
    return f"{value:f}".replace(".", ",")


def _share(part: Decimal, whole: Decimal) -> Decimal:
    return (part / whole * 100).quantize(Decimal("0.1")) if whole else Decimal(0)


def facts(check: dict[str, Any]) -> dict[str, Any]:
    """The only data that may reach the model: plain values of one plot check."""
    area = Decimal(check["analysis_area_ha"])
    return {
        "status": check["status"],
        "reason_codes": list(check["reason_codes"]),
        "analysis_area_ha": Decimal(check["analysis_area_ha"]),
        "forest2020_ha": Decimal(check["forest2020_ha"]),
        "forest2020_share_pct": _share(Decimal(check["forest2020_ha"]), area),
        "estate_overlap_ha": Decimal(check["estate_overlap_ha"]),
        "estate_share_pct": _share(Decimal(check["estate_overlap_ha"]), area),
        "loss_total_ha_2021_2025": Decimal(check["loss_total_ha"]),
        # Given, not left to the model: asked for shares, it computed this one itself (99,98% for 0,4993 ha of 0,4993 ha).
        "loss_share_pct": _share(Decimal(check["loss_total_ha"]), area),
        "loss_ha_by_year": {y: Decimal(v) for y, v in dict(check["loss_ha_by_year"]).items()},
        "thresholds": {k: Decimal(v) for k, v in dict(check["thresholds"]).items()},
    }


def allowed_numbers(f: dict[str, Any]) -> list[Decimal]:
    values = [v for v in f.values() if isinstance(v, Decimal)]
    values += list(f["loss_ha_by_year"].values())
    values += [Decimal(y) for y in f["loss_ha_by_year"]] + [Decimal(y) for y in range(2020, 2026)]
    for name, v in f["thresholds"].items():
        values += [v, v * 100] if name.endswith("SHARE") else [v]
    return values


def summary_template(f: dict[str, Any]) -> str:
    """Meaning first, then only the measurements that are not zero, so the reason for the status stands out."""
    measured = [
        ("hutan 2020", f["forest2020_ha"], f["forest2020_share_pct"]),
        ("kawasan hutan", f["estate_overlap_ha"], f["estate_share_pct"]),
        ("kehilangan tutupan pohon 2021 sampai 2025", f["loss_total_ha_2021_2025"], f["loss_share_pct"]),
    ]
    found = [f"{name} {_id(ha)} ha ({_id(pct)}%)" for name, ha, pct in measured if ha > 0]
    absent = [name for name, ha, _ in measured if ha == 0]
    text = f"Status {STATUS_LABEL[f['status']]}: {STATUS_NOTE[f['status']]}"
    if found:
        text += f" Terukur pada luas analisis {_id(f['analysis_area_ha'])} ha: {', '.join(found)}."
    if absent:
        text += f" Tidak ada {' maupun '.join(absent)}."
    return text


def farmer_template(status: str) -> str:
    items = CHECKLIST.get(status) or ["Foto kebun dari lokasi kebun"]
    wanted = "; ".join(i[0].lower() + i[1:] for i in items)
    return f"Bapak/Ibu, eksportir perlu bukti agar kopi dari kebun ini bisa masuk lot Eropa. Mohon kirim: {wanted}."


def _json(value: Any) -> str:
    return json.dumps(value, default=lambda d: f"{d:f}".replace(".", ","), ensure_ascii=False)


def default_client() -> Client | None:
    if not (os.environ.get("GEMINI_API_KEY") and os.environ.get("GEMINI_MODEL")):
        return None
    from openai import OpenAI

    return OpenAI(api_key=os.environ["GEMINI_API_KEY"], base_url=GEMINI_BASE_URL, timeout=TIMEOUT_S, max_retries=0)


def _ask(client: Client | None, instructions: str, payload: dict[str, Any], allowed: list[Decimal], fallback: str) -> Result:
    if client is None:
        return Result(text=fallback, is_fallback=True)
    try:
        # Chat Completions: Gemini's OpenAI-compatible endpoint does not document the Responses API.
        response = client.chat.completions.parse(
            model=os.environ.get("GEMINI_MODEL", ""),
            messages=[{"role": "system", "content": instructions}, {"role": "user", "content": _json(payload)}],
            response_format=AiText,
            timeout=TIMEOUT_S,
        )
        parsed = response.choices[0].message.parsed
    except Exception:  # timeout, network, refusal, schema error: all fall back the same way
        return Result(text=fallback, is_fallback=True)
    text = parsed.text.strip() if parsed else ""
    if not text or len(text) > MAX_CHARS or not numbers_ok(text, allowed):
        return Result(text=fallback, is_fallback=True)
    return Result(text=text, is_fallback=False)


def plot_summary(check: dict[str, Any], client: Client | None) -> Result:
    f = facts(check)
    # The meaning of each status comes from us, not the model: it once explained BIRU as shade read as forest.
    payload = {**f, "nama_status": STATUS_LABEL[f["status"]], "arti_status": STATUS_NOTE[f["status"]]}
    return _ask(client, SUMMARY_INSTRUCTIONS, payload, allowed_numbers(f), summary_template(f))


# Why the exporter asks, stated for the model: it once wrote that the rule took effect in 2020.
FARMER_FACT = (
    "Pembeli kopi di Eropa hanya menerima kopi dari kebun yang tidak dibuka dari hutan setelah tahun 2020, "
    "dan eksportir harus bisa menunjukkan bukti untuk setiap kebun."
)


def farmer_message(check: dict[str, Any], client: Client | None) -> Result:
    status = check["status"]
    payload = {"status": status, "reason_codes": list(check["reason_codes"]), "bukti_yang_diminta": CHECKLIST.get(status, []),
               "fakta": FARMER_FACT}
    allowed = [Decimal(y) for y in range(2020, 2026)]
    return _ask(client, FARMER_INSTRUCTIONS, payload, allowed, farmer_template(status))
