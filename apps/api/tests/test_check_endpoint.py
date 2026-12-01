"""POST /plots/{id}/check against local Supabase with the seed and G-01 layers loaded.

Skipped unless DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY,
and DEMO_PASSWORD are set, so the plain `uv run pytest` in CI stays database-free.
"""

import json
import os
import urllib.request

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.engine import THRESHOLDS, compute_status
from app.main import app

NEEDED = ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ANON_KEY", "DEMO_PASSWORD"]
pytestmark = pytest.mark.skipif(any(k not in os.environ for k in NEEDED), reason="needs local Supabase")

EXPECTED = {
    "d0000000-0000-0000-0000-0000000000c1": "HIJAU",
    "d0000000-0000-0000-0000-0000000000c2": "BIRU",
    "d0000000-0000-0000-0000-0000000000c3": "KUNING",
    "d0000000-0000-0000-0000-0000000000c4": "MERAH",
}


def token(email: str) -> str:
    request = urllib.request.Request(
        f"{os.environ['SUPABASE_URL']}/auth/v1/token?grant_type=password",
        data=json.dumps({"email": email, "password": os.environ["DEMO_PASSWORD"]}).encode(),
        headers={"apikey": os.environ["SUPABASE_ANON_KEY"], "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request) as response:
        return json.load(response)["access_token"]


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(app)


@pytest.mark.parametrize(("plot_id", "status"), EXPECTED.items())
def test_demo_plot_gets_status_and_stored_check(client: TestClient, plot_id: str, status: str) -> None:
    response = client.post(
        f"/plots/{plot_id}/check", headers={"Authorization": f"Bearer {token('eksportir@demo.kawit.test')}"}
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == status
    # The stored row matches the response, and the engine gives the same status from it.
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        row = conn.execute(
            "select status, reason_codes, analysis_area_ha, forest2020_ha, loss_total_ha, estate_overlap_ha,"
            " thresholds, data_version from plot_checks where id = %s",
            (body["id"],),
        ).fetchone()
        conn.execute("delete from plot_checks where id = %s", (body["id"],))
    assert row is not None
    stored_status, reasons, area, forest, loss, estate, thresholds, data_version = row
    assert stored_status == status and list(reasons) == body["reason_codes"]
    assert compute_status(area, forest, loss, estate).status == status
    assert thresholds == THRESHOLDS.as_dict()
    assert data_version == body["data_version"]


def test_farmer_cannot_run_a_check(client: TestClient) -> None:
    plot_id = next(iter(EXPECTED))
    response = client.post(
        f"/plots/{plot_id}/check", headers={"Authorization": f"Bearer {token('petani@demo.kawit.test')}"}
    )
    assert response.status_code == 404


def test_missing_or_bad_token_is_rejected(client: TestClient) -> None:
    plot_id = next(iter(EXPECTED))
    assert client.post(f"/plots/{plot_id}/check").status_code == 401
    assert client.post(f"/plots/{plot_id}/check", headers={"Authorization": "Bearer nope"}).status_code == 401
