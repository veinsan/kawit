"""Pre-generate AI reviewer summaries for the demo plots that need review, so the recorded
demo never waits on the model (docs/ARCHITECTURE.md section 7).

Run with GEMINI_API_KEY, GEMINI_MODEL, and DATABASE_URL set:
    uv run python -m scripts.warm_ai
    uv run python -m scripts.warm_ai --refresh   # after a prompt change: replace the cached summaries
Only texts that pass the number check are stored; others keep falling back to the template.
"""

import os
import sys

import psycopg
from psycopg.rows import dict_row

from app.ai.texts import default_client, plot_summary

CORE_PLOTS = [
    "d0000000-0000-0000-0000-0000000000c2",  # Kebun Leuweung Malabar, BIRU
    "d0000000-0000-0000-0000-0000000000c3",  # Kebun Pasir Jambu, KUNING
    "d0000000-0000-0000-0000-0000000000c4",  # Kebun Cikembang, MERAH
]


def main() -> None:
    client = default_client()
    if client is None:
        raise SystemExit("GEMINI_API_KEY and GEMINI_MODEL are not set")
    refresh = "--refresh" in sys.argv[1:]
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        for plot_id in CORE_PLOTS:
            check = conn.execute(
                "select * from plot_checks where plot_id = %s order by computed_at desc, id desc limit 1", (plot_id,)
            ).fetchone()
            if check is None:
                continue
            if refresh:
                conn.execute("delete from ai_texts where kind = 'plot_summary' and source_id = %s", (check["id"],))
            cached = conn.execute(
                "select 1 from ai_texts where kind = 'plot_summary' and source_id = %s and not is_fallback", (check["id"],)
            ).fetchone()
            if cached:
                print(plot_id, "already cached")
                continue
            # The model varies between calls; an offline warm-up can afford two more tries.
            for _ in range(3):
                result = plot_summary(check, client)
                if not result.is_fallback:
                    break
            if not result.is_fallback:
                conn.execute(
                    "insert into ai_texts (kind, source_id, text, is_fallback) values ('plot_summary', %s, %s, false)",
                    (check["id"], result.text),
                )
            print(plot_id, check["status"], "fallback" if result.is_fallback else "ai", "-", result.text[:90])


if __name__ == "__main__":
    main()
