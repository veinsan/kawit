import os

import pytest
from fastapi.testclient import TestClient

from app.engine import THRESHOLDS
from app.main import app
from app.routes.methodology import engine_check


def test_engine_check_runs_every_case() -> None:
    check = engine_check()
    assert check.total == 11 and check.passed == 11 and check.failed == []


@pytest.mark.skipif("DATABASE_URL" not in os.environ, reason="needs local Supabase")
def test_methodology_reports_thresholds_sources_and_benchmark() -> None:
    body = TestClient(app).get("/public/methodology").json()
    assert body["thresholds"] == THRESHOLDS.as_dict()
    assert body["engine_cases"] == {"passed": 11, "total": 11, "failed": []}
    assert {"forest2020", "loss", "forest_estate"} <= set(body["sources"])
    assert body["benchmark"]["plot_check"]["p95_ms"] > 0
    assert sum(body["status_counts"].values()) > 0
    # Public endpoint: no plot-level or personal data.
    assert "name" not in str(body["status_counts"]) and "coordinates" not in body
