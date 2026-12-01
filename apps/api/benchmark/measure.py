"""Desk measurement and plot check timing for /metodologi. Writes benchmark/results.json.

Run against a running API with the G-01 layers loaded:
    uv run python benchmark/measure.py
Env: DATABASE_URL, SUPABASE_URL, SUPABASE_ANON_KEY, DEMO_PASSWORD, API_URL (default http://127.0.0.1:8000).

The figures are descriptive. The team sets any success threshold before reading them
(docs/BUSINESS.md section 11), so this script reports numbers and never a pass or fail.
"""

import json
import os
import statistics
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import psycopg

DEMO_PLOTS = [f"d0000000-0000-0000-0000-0000000000c{n}" for n in range(1, 5)]
ROUNDS = 25  # 4 plots x 25 = 100 timed calls
RESULTS = Path(__file__).parent / "results.json"

DESK_SQL = """
with area as (select st_union(geom) g from ref_admin where level = 'demo_area'),
forest as (select st_union(geom) g from ref_forest2020),
estate as (select st_union(geom) g from ref_forest_estate)
select
  st_area((select g from area)::geography) / 10000 as demo_area_ha,
  st_area((select g from forest)::geography) / 10000 as forest2020_ha,
  st_area((select g from estate)::geography) / 10000 as estate_ha,
  coalesce(st_area(st_intersection((select g from estate), (select g from forest))::geography), 0) / 10000
    as estate_marked_forest_ha,
  (select jsonb_object_agg(year, ha) from (
     select year, sum(st_area(geom::geography)) / 10000 as ha from ref_loss group by year) y) as loss_ha_by_year,
  (select value from ref_meta where key = 'data_version') as data_version
"""


def post(url: str, headers: dict[str, str], body: dict | None = None) -> dict:
    data = json.dumps(body).encode() if body is not None else b""
    request = urllib.request.Request(url, data=data, method="POST", headers={"Content-Type": "application/json", **headers})
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.load(response)


def sign_in() -> str:
    session = post(
        f"{os.environ['SUPABASE_URL']}/auth/v1/token?grant_type=password",
        {"apikey": os.environ["SUPABASE_ANON_KEY"]},
        {"email": "eksportir@demo.kawit.test", "password": os.environ["DEMO_PASSWORD"]},
    )
    return session["access_token"]


def time_checks(token: str) -> tuple[dict, list[str], dict[str, str]]:
    api = os.environ.get("API_URL", "http://127.0.0.1:8000")
    timings, check_ids, statuses = [], [], {}
    for _ in range(ROUNDS):
        for plot_id in DEMO_PLOTS:
            start = time.perf_counter()
            check = post(f"{api}/plots/{plot_id}/check", {"Authorization": f"Bearer {token}"})
            timings.append((time.perf_counter() - start) * 1000)
            check_ids.append(check["id"])
            statuses[plot_id] = check["status"]
    timings.sort()
    summary = {
        "calls": len(timings),
        "p50_ms": round(statistics.median(timings)),
        "p95_ms": round(timings[int(0.95 * len(timings)) - 1]),
        "max_ms": round(timings[-1]),
        "note": "Local run: API, Supabase Auth, and Postgres on one laptop. Includes the Auth token check.",
    }
    return summary, check_ids, statuses


def r(value: float) -> float:
    return round(float(value), 4)


def main() -> None:
    token = sign_in()
    check_timing, check_ids, statuses = time_checks(token)
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        conn.execute("set search_path = public, extensions")
        # The timing run is not part of the plots' history.
        conn.execute("delete from plot_checks where id = any(%s::uuid[])", (check_ids[:-len(DEMO_PLOTS)],))
        row = conn.execute(DESK_SQL).fetchone()
    assert row is not None
    demo_area, forest, estate, estate_forest, loss, data_version = row
    results = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "data_version": data_version,
        "plot_check": check_timing,
        "demo_plot_statuses": statuses,
        "desk": {
            "demo_area_ha": r(demo_area),
            "forest2020_ha": r(forest),
            "forest2020_share_of_demo_area": r(forest / demo_area),
            "loss_ha_by_year": {year: r(ha) for year, ha in sorted(loss.items())},
            "loss_total_ha_2021_2025": r(sum(loss.values())),
            "sample_forest_estate_ha": r(estate),
            "sample_forest_estate_share_marked_forest": r(estate_forest / estate),
            "note": "Forest estate figures use the sample polygons (Data contoh), not the official layer.",
        },
    }
    RESULTS.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
