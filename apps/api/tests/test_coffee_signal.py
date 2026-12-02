"""G-04: the coffee overlap is measured only when a coffee layer exists, and never changes the status.

Runs inside one transaction that is rolled back, so the synthetic coffee polygon and the extra checks
never persist. The validation gate in tools/geoprep/coffee.py is not involved.
"""

import os

import psycopg
import pytest
from psycopg.rows import dict_row

from app.checks import run_check

pytestmark = pytest.mark.skipif("DATABASE_URL" not in os.environ, reason="needs local Supabase")
KUNING_PLOT = "d0000000-0000-0000-0000-0000000000c3"  # Kebun Pasir Jambu


def test_coffee_overlap_appears_with_a_layer_and_leaves_the_status_alone() -> None:
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        conn.execute("set search_path = public, extensions")
        try:
            if conn.execute("select exists (select 1 from ref_coffee) as e").fetchone()["e"]:
                pytest.skip("a coffee layer is loaded in this database")
            before = run_check(conn, KUNING_PLOT)
            row = conn.execute("select coffee_ha from plot_checks where id = %s", (before.id,)).fetchone()
            assert row["coffee_ha"] is None  # no layer: no signal, not zero

            # A synthetic coffee area covering the whole plot.
            conn.execute("insert into ref_coffee (geom) select st_buffer(geom::geography, 500)::geometry from plots where id = %s",
                         (KUNING_PLOT,))
            after = run_check(conn, KUNING_PLOT)
            row = conn.execute("select coffee_ha, analysis_area_ha from plot_checks where id = %s", (after.id,)).fetchone()
            assert row["coffee_ha"] == row["analysis_area_ha"]
            assert after.status == before.status and after.reason_codes == before.reason_codes
        finally:
            conn.rollback()
