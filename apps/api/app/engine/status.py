"""Plot status engine. Source: docs/ARCHITECTURE.md section 4.

Pure: plain values in, plain values out. No database, network, file, or clock access.
"""

import math
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal
from typing import Literal

from app.engine.thresholds import THRESHOLDS, Thresholds

Status = Literal["HIJAU", "KUNING", "MERAH", "BIRU"]
ReasonCode = Literal[
    "loss_above_threshold",
    "in_forest_estate",
    "forest_2020_present",
    "loss_below_threshold",
    "clear",
]

AREA_QUANTUM = Decimal("0.0001")
MAX_POINT_AREA_HA = Decimal("4")


@dataclass(frozen=True)
class StatusResult:
    status: Status
    reason_codes: tuple[ReasonCode, ...]


def to_area(value: Decimal | float | int | str) -> Decimal:
    """Round an area in hectares to four decimals, the precision stored and shown."""
    # str() first so a float like 0.1 becomes Decimal("0.1"), not its binary expansion.
    return Decimal(str(value)).quantize(AREA_QUANTUM, rounding=ROUND_HALF_UP)


def compute_status(
    analysis_area_ha: Decimal | float | int | str,
    forest2020_ha: Decimal | float | int | str,
    loss_total_ha: Decimal | float | int | str,
    estate_overlap_ha: Decimal | float | int | str,
    thresholds: Thresholds = THRESHOLDS,
) -> StatusResult:
    area = to_area(analysis_area_ha)
    forest = to_area(forest2020_ha)
    loss = to_area(loss_total_ha)
    estate = to_area(estate_overlap_ha)

    if area <= 0:
        raise ValueError("analysis_area_ha must be above zero")
    if min(forest, loss, estate) < 0:
        raise ValueError("measured areas cannot be negative")

    # Shares compared as products, so there is no division rounding at the boundary.
    loss_above = loss > thresholds.loss_max_ha or loss > thresholds.loss_max_share * area
    in_estate = estate >= thresholds.estate_min_share * area
    forest_present = forest >= thresholds.forest_min_share * area
    loss_below = loss > 0 and not loss_above

    # Every condition that holds is recorded, in this fixed order.
    reasons: list[ReasonCode] = []
    if loss_above:
        reasons.append("loss_above_threshold")
    if in_estate:
        reasons.append("in_forest_estate")
    if forest_present:
        reasons.append("forest_2020_present")
    if loss_below:
        reasons.append("loss_below_threshold")

    # Rules in order: the first match sets the status.
    status: Status
    if loss_above:
        status = "MERAH"
    elif in_estate:
        status = "BIRU"
    elif forest_present or loss_below:
        status = "KUNING"
    else:
        status = "HIJAU"
        reasons = ["clear"]

    return StatusResult(status=status, reason_codes=tuple(reasons))


def point_radius_m(declared_area_ha: Decimal | float | int | str) -> float:
    """Radius of the circle used to analyse a point plot with its declared area.

    Kawit's analysis method, not an EUDR rule. A point plot above 4 ha is invalid.
    """
    area = to_area(declared_area_ha)
    if area <= 0:
        raise ValueError("declared_area_ha must be above zero")
    if area > MAX_POINT_AREA_HA:
        raise ValueError("a plot above 4 ha must be a polygon")
    return math.sqrt(float(area) * 10000 / math.pi)
