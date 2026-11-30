"""Status thresholds. Source: docs/ARCHITECTURE.md section 4.2.

Proposed values awaiting the team's confirmation. Changing one needs the team's
approval and the docs/skills/review-plot-status procedure.
"""

from dataclasses import asdict, dataclass
from decimal import Decimal


@dataclass(frozen=True)
class Thresholds:
    loss_max_ha: Decimal = Decimal("0.10")
    loss_max_share: Decimal = Decimal("0.10")
    estate_min_share: Decimal = Decimal("0.10")
    forest_min_share: Decimal = Decimal("0.10")

    def as_dict(self) -> dict[str, str]:
        """Shape stored in plot_checks.thresholds, keys as named in the docs."""
        return {name.upper(): str(value) for name, value in asdict(self).items()}


THRESHOLDS = Thresholds()
