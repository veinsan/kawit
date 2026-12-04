"""GET /public/lots/{slug} against local Supabase with the demo seed (scripts.seed_demo).

The page behind the QR code is public, so the test checks that no farmer name, phone
number, or coordinate of the lot appears anywhere in the response.
"""

import os
import re

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.main import app

pytestmark = pytest.mark.skipif("DATABASE_URL" not in os.environ, reason="needs local Supabase")

ALLOWED_KEYS = {
    "code", "market", "exporter", "is_demo", "harvest_season", "villages", "plots", "plots_verified",
    "plots_clear", "plots_reviewed", "deliveries", "weight_g", "first_delivery", "last_delivery", "dossier_at",
    # The exporter's business contact and the coffee profile (migration 20261207000001).
    "exporter_city", "exporter_email", "variety", "process", "altitude_min_m", "altitude_max_m",
}


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(app)


def test_demo_lot_returns_only_aggregate_fields(client: TestClient) -> None:
    response = client.get("/public/lots/contoh")
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == ALLOWED_KEYS
    assert all(set(v) == {"village", "kecamatan"} for v in body["villages"])
    # The demo lot carries the sample profile and the exporter's reserved example address, never a phone.
    assert body["variety"] and body["process"] and body["altitude_min_m"] <= body["altitude_max_m"]
    assert body["exporter_email"].endswith(".example")

    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        lot_id, = conn.execute("select id from lots where public_slug = 'contoh'").fetchone()
        totals = conn.execute(
            "select count(*), count(distinct d.plot_id), sum(d.weight_g) from lot_items li "
            "join deliveries d on d.id = li.delivery_id where li.lot_id = %s",
            (lot_id,),
        ).fetchone()
        names = [r[0] for r in conn.execute(
            "select distinct f.name from lot_items li join deliveries d on d.id = li.delivery_id "
            "join farmers f on f.id = d.farmer_id where li.lot_id = %s", (lot_id,),
        )]
        phones = [r[0] for r in conn.execute("select phone from farmer_private")]
    assert (body["deliveries"], body["plots"], body["weight_g"]) == totals
    assert body["plots_verified"] == body["plots"] == body["plots_clear"] + body["plots_reviewed"]

    text = response.text
    assert names and not [n for n in names if n in text]
    assert not [p for p in phones if p and p in text]
    # Coordinates are stored with six decimals; no such number may leave the API.
    assert not re.search(r"-?\d{1,3}\.\d{5,}", text)


def test_unknown_slug_is_404(client: TestClient) -> None:
    assert client.get("/public/lots/tidak-ada").status_code == 404
