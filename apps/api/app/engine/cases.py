"""Hand-computed engine cases from docs/skills/review-plot-status/SKILL.md. Keep both in sync.

Used by tests/test_engine.py and by GET /public/methodology, which re-runs them live.
"""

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
