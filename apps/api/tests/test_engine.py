"""Cases from docs/skills/review-plot-status/SKILL.md. Keep both in sync."""

import ast
from decimal import Decimal
from pathlib import Path

import pytest

from app.engine import THRESHOLDS, compute_status, point_radius_m

ENGINE_CASES = [
    # case, area, forest2020, loss_total, estate, status, reason codes
    ("A", "0.8000", "0.0000", "0.0000", "0.0000", "HIJAU", ("clear",)),
    ("B", "1.0000", "0.6000", "0.0000", "0.0000", "KUNING", ("forest_2020_present",)),
    ("C", "1.0000", "0.6000", "0.1500", "0.0000", "MERAH", ("loss_above_threshold", "forest_2020_present")),
    ("D", "2.0000", "0.5000", "0.0800", "0.0000", "KUNING", ("forest_2020_present", "loss_below_threshold")),
    ("E", "0.5000", "0.0000", "0.0600", "0.0000", "MERAH", ("loss_above_threshold",)),
    ("F", "0.9000", "0.9000", "0.0000", "0.9000", "BIRU", ("in_forest_estate", "forest_2020_present")),
    (
        "G", "0.9000", "0.9000", "0.2000", "0.9000", "MERAH",
        ("loss_above_threshold", "in_forest_estate", "forest_2020_present"),
    ),
    ("H", "1.0000", "0.0500", "0.0000", "0.0500", "HIJAU", ("clear",)),
    ("I", "2.0000", "0.0000", "0.1000", "0.0000", "KUNING", ("loss_below_threshold",)),
    ("J", "1.0000", "0.1000", "0.0000", "0.0000", "KUNING", ("forest_2020_present",)),
    ("K", "1.0000", "0.0000", "0.0000", "0.1000", "BIRU", ("in_forest_estate",)),
]


@pytest.mark.parametrize(
    ("case", "area", "forest", "loss", "estate", "status", "reasons"),
    ENGINE_CASES,
    ids=[c[0] for c in ENGINE_CASES],
)
def test_engine_cases(
    case: str, area: str, forest: str, loss: str, estate: str, status: str, reasons: tuple[str, ...]
) -> None:
    result = compute_status(area, forest, loss, estate)
    assert result.status == status
    assert result.reason_codes == reasons


def test_float_inputs_round_to_four_decimals() -> None:
    # PostGIS returns floats; 0.1 + 0.2 is 0.30000000000000004 in binary floating point.
    assert compute_status(1.0, 0.0, 0.0, 0.1 + 0.2 - 0.2).status == "BIRU"
    assert compute_status(1.0, 0.09999, 0.0, 0.0).status == "KUNING"  # rounds to 0.1000
    assert compute_status(1.0, 0.09994, 0.0, 0.0).status == "HIJAU"  # rounds to 0.0999


@pytest.mark.parametrize("area", ["0", "0.00004", "-1"])
def test_zero_or_negative_analysis_area_is_rejected(area: str) -> None:
    with pytest.raises(ValueError):
        compute_status(area, "0", "0", "0")


def test_negative_measured_area_is_rejected() -> None:
    with pytest.raises(ValueError):
        compute_status("1", "-0.1", "0", "0")


def test_thresholds_are_stored_with_doc_names() -> None:
    assert THRESHOLDS.as_dict() == {
        "LOSS_MAX_HA": "0.10",
        "LOSS_MAX_SHARE": "0.10",
        "ESTATE_MIN_SHARE": "0.10",
        "FOREST_MIN_SHARE": "0.10",
    }


@pytest.mark.parametrize(("area", "radius"), [("0.50", 39.89), ("4.00", 112.84)])
def test_point_radius(area: str, radius: float) -> None:
    assert round(point_radius_m(area), 2) == radius


def test_point_plot_above_four_hectares_is_rejected() -> None:
    with pytest.raises(ValueError):
        point_radius_m(Decimal("4.0001"))


def test_engine_is_pure() -> None:
    allowed = {"math", "dataclasses", "decimal", "typing", "app.engine.thresholds", "app.engine.status"}
    for path in (Path(__file__).parent.parent / "app" / "engine").glob("*.py"):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if isinstance(node, ast.Import):
                names = {alias.name for alias in node.names}
            elif isinstance(node, ast.ImportFrom):
                names = {node.module or ""}
            else:
                continue
            assert names <= allowed, f"{path} imports {names - allowed}"
