"""POST /ai/plot-summary and /ai/farmer-message against local Supabase, with OpenAI unset,
so they answer with the template at once and cache nothing."""

import os

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.main import app
from tests.test_check_endpoint import NEEDED, token

pytestmark = pytest.mark.skipif(any(k not in os.environ for k in NEEDED), reason="needs local Supabase")

BIRU_PLOT = "d0000000-0000-0000-0000-0000000000c2"


@pytest.fixture(autouse=True)
def no_model(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_MODEL", raising=False)


def latest_check() -> str:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        row = conn.execute(
            "select id from plot_checks where plot_id = %s order by computed_at desc, id desc limit 1", (BIRU_PLOT,)
        ).fetchone()
    assert row is not None
    return str(row[0])


def uncached_biru_check() -> str:
    """A latest BIRU check with no cached AI text: scripts.warm_ai may have cached the core plot's."""
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        row = conn.execute(
            "select c.id from (select distinct on (plot_id) id, status from plot_checks order by plot_id, computed_at desc, id desc) c "
            "where c.status = 'BIRU' and not exists (select 1 from ai_texts a where a.source_id = c.id) order by c.id limit 1"
        ).fetchone()
    assert row is not None
    return str(row[0])


def test_plot_summary_falls_back_to_template_and_is_not_cached() -> None:
    check_id = uncached_biru_check()
    response = TestClient(app).post(
        f"/ai/plot-summary/{check_id}", headers={"Authorization": f"Bearer {token('eksportir@demo.kawit.test')}"}
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["is_fallback"] is True and body["text"].startswith("Status Kawasan hutan:")
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        assert conn.execute("select count(*) from ai_texts where source_id = %s", (check_id,)).fetchone() == (0,)


def test_summary_needs_access_to_the_check() -> None:
    client = TestClient(app)
    assert client.post(f"/ai/plot-summary/{latest_check()}").status_code == 401
    unknown = "00000000-0000-0000-0000-000000000000"
    headers = {"Authorization": f"Bearer {token('eksportir@demo.kawit.test')}"}
    assert client.post(f"/ai/plot-summary/{unknown}", headers=headers).status_code == 404


def test_farmer_message_for_a_request() -> None:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        request_id, = conn.execute(
            "insert into evidence_requests (plot_id, exporter_id, message) values "
            "(%s, 'd0000000-0000-0000-0000-0000000000e1', 'Mohon kirim bukti') returning id",
            (BIRU_PLOT,),
        ).fetchone()
        conn.commit()
    try:
        for email in ("eksportir@demo.kawit.test", "petani@demo.kawit.test"):
            response = TestClient(app).post(
                f"/ai/farmer-message/{request_id}", headers={"Authorization": f"Bearer {token(email)}"}
            )
            assert response.status_code == 200, response.text
            assert response.json()["is_fallback"] is True and "LMDH" in response.json()["text"]
    finally:
        with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
            conn.execute("delete from audit_logs where detail->>'request_id' = %s", (str(request_id),))
            conn.execute("delete from evidence_requests where id = %s", (request_id,))
