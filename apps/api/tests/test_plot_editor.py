"""POST /plots and PUT /plots/{id} against local Supabase. Skipped without it.

Every failure case also checks that nothing was written: validation and the check run in
the same transaction as the plot write.
"""

import os

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.main import app
from tests.test_check_endpoint import NEEDED, token

pytestmark = pytest.mark.skipif(any(k not in os.environ for k in NEEDED), reason="needs local Supabase")

ASEP = "d0000000-0000-0000-0000-0000000000f1"  # demo farmer with active consent
LABEL = "Kebun Uji Editor"
HIJAU_POINT = {"type": "Point", "coordinates": [107.5000004, -7.144]}  # rounds to six decimals
BOWTIE = {
    "type": "Polygon",
    "coordinates": [[[107.6, -7.2], [107.601, -7.201], [107.601, -7.2], [107.6, -7.201], [107.6, -7.2]]],
}


def rows() -> list[tuple]:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        return conn.execute(
            "select id, st_astext(geom) from plots where label like %s", (f"{LABEL}%",)
        ).fetchall()


def cleanup() -> None:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        conn.execute("delete from plots where label like %s", (f"{LABEL}%",))
        conn.execute(
            "delete from farmers where name = 'Petani Tanpa Izin Uji'"
        )


@pytest.fixture
def client():
    cleanup()
    yield TestClient(app)
    cleanup()


def headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {token('eksportir@demo.kawit.test')}"}


def create(client: TestClient, geometry: dict, area: str = "0.5", farmer: str = ASEP):
    body = {"farmer_id": farmer, "label": LABEL, "declared_area_ha": area, "geometry": geometry}
    return client.post("/plots", json=body, headers=headers())


def test_create_saves_rounded_point_and_returns_status(client: TestClient) -> None:
    response = create(client, HIJAU_POINT)
    assert response.status_code == 200, response.text
    assert response.json()["check"]["status"] == "HIJAU"
    assert rows()[0][1] == "POINT(107.5 -7.144)"


@pytest.mark.parametrize(
    ("geometry", "area", "message"),
    [
        (BOWTIE, "1", "Batas kebun saling berpotongan"),
        (HIJAU_POINT, "4.5", "Kebun di atas 4 ha harus digambar sebagai poligon"),
        ({"type": "Point", "coordinates": [106.8, -6.2]}, "0.5", "Kebun berada di luar wilayah layanan"),
        ({"type": "LineString", "coordinates": [[107.6, -7.2], [107.61, -7.2]]}, "1", "Kebun harus berupa titik atau poligon"),
    ],
)
def test_create_rejects_and_writes_nothing(client: TestClient, geometry: dict, area: str, message: str) -> None:
    response = create(client, geometry, area)
    assert response.status_code == 422
    assert response.json()["detail"] == message
    assert rows() == []


def test_create_for_farmer_without_consent_is_refused(client: TestClient) -> None:
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        farmer = conn.execute(
            "insert into farmers (created_by_exporter, name) values "
            "('d0000000-0000-0000-0000-0000000000e1', 'Petani Tanpa Izin Uji') returning id"
        ).fetchone()
    assert farmer is not None
    response = create(client, HIJAU_POINT, farmer=str(farmer[0]))
    assert response.status_code == 403
    assert rows() == []


def test_update_keeps_old_geometry_when_new_one_fails(client: TestClient) -> None:
    plot_id = create(client, HIJAU_POINT).json()["plot_id"]
    body = {"label": LABEL, "declared_area_ha": "1", "geometry": BOWTIE}
    response = client.put(f"/plots/{plot_id}", json=body, headers=headers())
    assert response.status_code == 422
    assert rows()[0][1] == "POINT(107.5 -7.144)"

    moved = {"label": f"{LABEL} 2", "declared_area_ha": "0.5", "geometry": {"type": "Point", "coordinates": [107.596, -7.272]}}
    response = client.put(f"/plots/{plot_id}", json=moved, headers=headers())
    assert response.status_code == 200, response.text
    assert response.json()["check"]["status"] == "BIRU"
