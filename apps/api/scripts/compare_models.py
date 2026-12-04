"""Compare Gemini models on the real AI texts before one is picked (A-01, docs/ARCHITECTURE.md section 7).

    uv run --env-file .env python -m scripts.compare_models gemini-3.1-flash-lite gemini-3.5-flash-lite

For each model, runs the reviewer summary and the farmer message for the core demo plots through
the same code the API uses (8 s timeout, number check, template fallback) and records time,
whether the AI text was used, and why it fell back. Writes benchmark/ai_models.json. Sends only
check values, as the API does. Paced for the free tier.
"""

import json
import os
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.ai.numbers import numbers_ok
from app.ai.texts import GEMINI_BASE_URL, MAX_CHARS, TIMEOUT_S, allowed_numbers, facts, farmer_message, plot_summary
from scripts.warm_ai import CORE_PLOTS

RUNS = 2
PAUSE_S = 5.0  # about 12 requests a minute, under the free-tier limit
OUT = Path(__file__).resolve().parents[1] / "benchmark" / "ai_models.json"


class Recorder:
    """Wraps the OpenAI client and records the outcome of each call."""

    def __init__(self, client: Any) -> None:
        self._client = client
        self.last: dict[str, Any] = {}
        self.chat = type("Chat", (), {"completions": type("Completions", (), {"parse": self._parse})()})()

    def _parse(self, **kwargs: Any) -> Any:
        started = time.perf_counter()
        try:
            response = self._client.chat.completions.parse(**kwargs)
        except Exception as error:  # recorded, then re-raised so the API code falls back as usual
            self.last = {"seconds": time.perf_counter() - started, "error": type(error).__name__, "detail": str(error)[:160]}
            raise
        self.last = {"seconds": time.perf_counter() - started, "error": None,
                     "text": (response.choices[0].message.parsed.text if response.choices[0].message.parsed else "")}
        return response


def reason(call: dict[str, Any], kind: str, check: dict[str, Any]) -> str:
    """Why an AI text was not used."""
    if call.get("error"):
        return f"error: {call['error']}"
    text = (call.get("text") or "").strip()
    if not text:
        return "empty"
    if len(text) > MAX_CHARS:
        return "too long"
    allowed = allowed_numbers(facts(check)) if kind == "summary" else []
    return "number check" if kind == "summary" and not numbers_ok(text, allowed) else "number check (farmer)"


def main() -> None:
    from openai import OpenAI

    models = sys.argv[1:]
    if not models:
        raise SystemExit("Name the models to compare")
    client = OpenAI(api_key=os.environ["GEMINI_API_KEY"], base_url=GEMINI_BASE_URL, timeout=TIMEOUT_S, max_retries=0)
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        checks = [conn.execute("select * from plot_checks where plot_id = %s order by computed_at desc, id desc limit 1", (p,)).fetchone()
                  for p in CORE_PLOTS]
    results = []
    for model in models:
        os.environ["GEMINI_MODEL"] = model
        recorder = Recorder(client)
        rows = []
        for _ in range(RUNS):
            for check in checks:
                for kind, fn in (("summary", plot_summary), ("farmer", farmer_message)):
                    result = fn(check, recorder)
                    call = recorder.last
                    rows.append({"status": check["status"], "kind": kind, "seconds": round(call["seconds"], 2),
                                 "ai": not result.is_fallback, "why": None if not result.is_fallback else reason(call, kind, check),
                                 "text": result.text if not result.is_fallback else call.get("text") or call.get("detail")})
                    time.sleep(PAUSE_S)
        times = sorted(r["seconds"] for r in rows)
        summary = {
            "model": model,
            "measured_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "calls": len(rows),
            "ai_used": sum(r["ai"] for r in rows),
            "p50_s": times[len(times) // 2],
            "max_s": times[-1],
            "fallbacks": {w: sum(1 for r in rows if r["why"] == w) for w in {r["why"] for r in rows if r["why"]}},
            "samples": rows,
        }
        results.append(summary)
        print(f"{model}: {summary['ai_used']}/{summary['calls']} AI texts used, p50 {summary['p50_s']} s, max {summary['max_s']} s, "
              f"fallbacks {summary['fallbacks']}")
    # Models not named in this run keep their earlier results, so re-measuring the chosen one keeps the comparison.
    earlier = json.loads(OUT.read_text(encoding="utf-8"))["results"] if OUT.exists() else []
    results += [r for r in earlier if r["model"] not in models]
    OUT.write_text(json.dumps({"generated_at": datetime.now(UTC).isoformat(timespec="seconds"), "timeout_s": TIMEOUT_S,
                               "runs": RUNS, "results": results}, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
