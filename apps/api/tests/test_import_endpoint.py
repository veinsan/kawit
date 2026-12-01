"""POST /imports/csv with the sample file, against local Supabase. Skipped without it."""

import os
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.main import app
from tests.test_check_endpoint import NEEDED, token

pytestmark = pytest.mark.skipif(any(k not in os.environ for k in NEEDED), reason="needs local Supabase")

SAMPLE = Path(__file__).parents[2] / "web" / "public" / "contoh-impor.csv"
GROUP = "Kelompok Tani Contoh Sukaluyu"


def cleanup() -> None:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        conn.execute(
            "delete from farmers where group_id in (select id from farmer_groups where name = %s)", (GROUP,)
        )
        conn.execute("delete from farmer_groups where name = %s", (GROUP,))


@pytest.fixture
def client():
    cleanup()
    yield TestClient(app)
    cleanup()


def post(client: TestClient, email: str) -> object:
    return client.post(
        "/imports/csv",
        content=SAMPLE.read_bytes(),
        headers={"Authorization": f"Bearer {token(email)}", "Content-Type": "text/csv"},
    )


def test_sample_csv_imports_valid_rows_and_lists_rejected(client: TestClient) -> None:
    response = post(client, "eksportir@demo.kawit.test")
    assert response.status_code == 200, response.text
    body = response.json()
    assert [r["line"] for r in body["accepted"]] == [2, 3, 4, 5, 6]
    assert {r["line"]: r["status"] for r in body["accepted"]}[2] == "HIJAU"
    assert all(r["status"] for r in body["accepted"] if r["plot"])
    reasons = {r["line"]: r["reason"] for r in body["rejected"]}
    assert set(reasons) == {7, 8, 9, 10}
    assert "izin" in reasons[7]
    assert "telepon" in reasons[8]
    assert reasons[9] == "Kebun berada di luar wilayah layanan"
    assert "4 ha" in reasons[10]
    assert (body["groups_created"], body["farmers_created"], body["plots_created"]) == (1, 3, 4)

    # Importing the same file again creates nothing new.
    again = post(client, "eksportir@demo.kawit.test").json()
    assert again["plots_created"] == 0 and again["farmers_created"] == 0
    assert all("sudah ada" in r["reason"] for r in again["rejected"] if r["line"] in (2, 3, 4, 5))


def test_farmer_cannot_import(client: TestClient) -> None:
    assert post(client, "petani@demo.kawit.test").status_code == 403
