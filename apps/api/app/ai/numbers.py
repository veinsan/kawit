"""Number check for AI text (docs/ARCHITECTURE.md section 7).

Every number in the text must equal a value from the check result after rounding to the
precision the text shows it with. Otherwise the caller falls back to the template, because
the AI must never produce or alter a number.
"""

import re
from decimal import Decimal, InvalidOperation

NUMBER = re.compile(r"\d+(?:[.,]\d+)*")
THOUSANDS = re.compile(r"\d{1,3}(?:\.\d{3})+")
# A model can dodge the check by spelling numbers out ("dua ribu dua puluh"), so spelled numbers
# fail outright. "satu" is left out: "salah satu" is common and carries no figure.
SPELLED = re.compile(
    r"\b(dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|seratus|seribu|sejuta"
    r"|\w+ ?(puluh|belas|ratus|ribu|juta)|setengah|separuh)\b",
    re.IGNORECASE,
)


def parse(token: str) -> tuple[Decimal, int]:
    """Indonesian or plain notation to (value, decimals shown): "0,50" -> (0.50, 2), "1.250" -> (1250, 0)."""
    if "," in token:
        whole, _, fraction = token.replace(".", "").partition(",")
        return Decimal(f"{whole}.{fraction}"), len(fraction)
    if THOUSANDS.fullmatch(token):
        return Decimal(token.replace(".", "")), 0
    _, _, fraction = token.partition(".")
    return Decimal(token), len(fraction)


def numbers_in(text: str) -> list[str]:
    return NUMBER.findall(text)


def numbers_ok(text: str, allowed: list[Decimal]) -> bool:
    if SPELLED.search(text):
        return False
    for token in numbers_in(text):
        try:
            value, places = parse(token)
        except InvalidOperation:
            return False
        if not any(round(a, places) == value for a in allowed):
            return False
    return True
