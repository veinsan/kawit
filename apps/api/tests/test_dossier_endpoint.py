"""POST /lots/{id}/dossier against local Supabase with the demo seed (scripts.seed_demo) loaded.

Skipped without the local Supabase env, like the other endpoint tests.
"""

import json
import os
import urllib.request
from collections.abc import Iterator

import psycopg
import pytest
from fastapi.testclient import TestClient

from app import storage
from app.main import app
from tests.test_check_endpoint import NEEDED, token

pytestmark = pytest.mark.skipif(any(k not in os.environ for k in NEEDED), reason="needs local Supabase")

EXPORTER = "eksportir@demo.kawit.test"


def db() -> psycopg.Connection:
    return psycopg.connect(os.environ["DATABASE_URL"], autocommit=True)


def lot_id(code: str) -> str:
    with db() as conn:
        row = conn.execute("select id from lots where code = %s", (code,)).fetchone()
    assert row is not None, f"seed lot {code} missing; run scripts.seed_demo"
    return str(row[0])


def download(path: str) -> dict:
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    request = urllib.request.Request(
        f"{os.environ['SUPABASE_URL']}/storage/v1/object/dossiers/{path}",
        headers={"Authorization": f"Bearer {key}", "apikey": key},
    )
    with urllib.request.urlopen(request) as response:
        return json.load(response)


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture
def created() -> Iterator[list[dict]]:
    """Dossiers made by a test, removed afterwards so the demo lot starts without history."""
    made: list[dict] = []
    yield made
    with db() as conn:
        for d in made:
            conn.execute("delete from audit_logs where action = 'dossier.created' and detail->>'dossier_id' = %s", (d["id"],))
            conn.execute("delete from dossiers where id = %s", (d["id"],))
            storage.remove("dossiers", d["geojson_path"])


def post(client: TestClient, lot: str, email: str = EXPORTER):
    return client.post(f"/lots/{lot}/dossier", headers={"Authorization": f"Bearer {token(email)}"})


def test_eu_lot_dossier_stores_snapshot_traces_geojson_and_audit(client: TestClient, created: list[dict]) -> None:
    lot = lot_id("EU-2026-01")
    response = post(client, lot)
    assert response.status_code == 200, response.text
    body = response.json()
    created.append(body)

    with db() as conn:
        expected = conn.execute(
            "select count(*), count(distinct d.plot_id), sum(d.weight_g) from lot_items li "
            "join deliveries d on d.id = li.delivery_id where li.lot_id = %s",
            (lot,),
        ).fetchone()
        snapshot, path = conn.execute(
            "select snapshot, geojson_path from dossiers where id = %s", (body["id"],)
        ).fetchone()
        audit = conn.execute(
            "select count(*) from audit_logs where action = 'dossier.created' and entity_id = %s "
            "and detail->>'dossier_id' = %s",
            (lot, body["id"]),
        ).fetchone()
    assert expected is not None and audit is not None
    deliveries, plots, grams = expected
    assert (body["deliveries"], body["plots"], body["weight_g"]) == (deliveries, plots, grams)
    assert snapshot["totals"] == {"plots": plots, "farmers": snapshot["totals"]["farmers"],
                                  "deliveries": deliveries, "weight_g": grams}
    assert snapshot["lot"]["code"] == "EU-2026-01" and snapshot["limits"]
    # Every plot in the dossier is verified: HIJAU, or a passing review on its latest check.
    for p in snapshot["plots"]:
        assert p["status"] == "HIJAU" or (p["review"] or {}).get("decision") in ("lolos", "lolos_catatan")
    assert audit[0] == 1

    geojson = download(path)
    assert geojson["type"] == "FeatureCollection" and len(geojson["features"]) == plots
    for feature in geojson["features"]:
        assert set(feature["properties"]) == {"ProducerName", "ProducerCountry", "ProductionPlace", "Area"}
        assert feature["geometry"]["type"] in ("Point", "Polygon")
        assert isinstance(feature["properties"]["Area"], float)


def test_regular_lot_has_no_dossier(client: TestClient) -> None:
    assert post(client, lot_id("REG-2026-01")).status_code == 422


def test_farmer_cannot_create_a_dossier(client: TestClient) -> None:
    assert post(client, lot_id("EU-2026-01"), "petani@demo.kawit.test").status_code == 404


def test_missing_token_is_rejected(client: TestClient) -> None:
    assert client.post(f"/lots/{lot_id('EU-2026-01')}/dossier").status_code == 401


def test_revoked_consent_blocks_the_dossier(client: TestClient) -> None:
    lot = lot_id("EU-2026-01")
    with db() as conn:
        consent = conn.execute(
            "select c.id from lot_items li join deliveries d on d.id = li.delivery_id "
            "join lots l on l.id = li.lot_id "
            "join consents c on c.farmer_id = d.farmer_id and c.exporter_id = l.exporter_id "
            "where li.lot_id = %s and c.revoked_at is null limit 1",
            (lot,),
        ).fetchone()
        assert consent is not None
        conn.execute("update consents set revoked_at = now() where id = %s", (consent[0],))
    try:
        response = post(client, lot)
    finally:
        with db() as conn:
            conn.execute("update consents set revoked_at = null where id = %s", (consent[0],))
    assert response.status_code == 409
    assert "tidak lagi memenuhi syarat" in response.json()["detail"]


def test_empty_eu_lot_has_no_dossier(client: TestClient) -> None:
    with db() as conn:
        exporter = conn.execute("select exporter_id from lots where code = 'EU-2026-01'").fetchone()
        assert exporter is not None
        row = conn.execute(
            "insert into lots (exporter_id, code, market) values (%s, 'TEST-KOSONG', 'eu') returning id", (exporter[0],)
        ).fetchone()
    assert row is not None
    try:
        assert post(client, str(row[0])).status_code == 422
    finally:
        with db() as conn:
            conn.execute("delete from lots where id = %s", (row[0],))
