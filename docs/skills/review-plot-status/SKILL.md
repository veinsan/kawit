---
name: review-plot-status
description: Use when changing or reviewing the status engine in apps/api/app/engine/, the plot check endpoint, the analysis geometry for point plots, or the lot_items_eu_guard trigger.
---

# Review Plot Status

Plot status decides whether a farmer's coffee can enter an EU lot, so a wrong status either blocks a legal farmer or lets an unproven plot through. Review every change against `docs/ARCHITECTURE.md` sections 3.2 and 4.

## Inputs

- The diff under `apps/api/app/engine/`, `apps/api/app/routes/`, and `supabase/migrations/`.
- `docs/ARCHITECTURE.md` sections 3.2 (verified plot and trigger) and 4 (status engine).

## Procedure

1. Confirm the engine is pure: no database, network, file, or clock access, and no randomness.
2. Confirm the engine rounds every input area to four decimals and compares with `Decimal`, so boundary values behave as in the table below.
3. Confirm the thresholds come from one constants module and are written into `plot_checks.thresholds` on every check.
4. Confirm the rule order is MERAH, then BIRU, then KUNING, then HIJAU, and that reason codes list every condition that holds.
5. Confirm an analysis area of zero is rejected by validation before the engine runs.
6. Run `cd apps/api && uv run pytest` and check that each case below is a test.
7. For trigger changes, run `pnpm dlx supabase test db` against the local database.

## Reason Codes

- `loss_above_threshold`: rule 1 holds.
- `loss_below_threshold`: loss total is above zero and rule 1 does not hold.
- `in_forest_estate`: estate overlap share is at least `ESTATE_MIN_SHARE`.
- `forest_2020_present`: forest 2020 share is at least `FOREST_MIN_SHARE`.
- `clear`: none of the above.

## Engine Cases

Thresholds: `LOSS_MAX_HA` 0.10, `LOSS_MAX_SHARE` 0.10, `ESTATE_MIN_SHARE` 0.10, `FOREST_MIN_SHARE` 0.10. Areas in hectares.

| Case | Analysis area | Forest 2020 | Loss total | Estate overlap | Status | Reason codes |
| --- | --- | --- | --- | --- | --- | --- |
| A | 0.8000 | 0.0000 | 0.0000 | 0.0000 | HIJAU | `clear` |
| B | 1.0000 | 0.6000 | 0.0000 | 0.0000 | KUNING | `forest_2020_present` |
| C | 1.0000 | 0.6000 | 0.1500 | 0.0000 | MERAH | `loss_above_threshold`, `forest_2020_present` |
| D | 2.0000 | 0.5000 | 0.0800 | 0.0000 | KUNING | `forest_2020_present`, `loss_below_threshold` |
| E | 0.5000 | 0.0000 | 0.0600 | 0.0000 | MERAH | `loss_above_threshold` (12% share) |
| F | 0.9000 | 0.9000 | 0.0000 | 0.9000 | BIRU | `in_forest_estate`, `forest_2020_present` |
| G | 0.9000 | 0.9000 | 0.2000 | 0.9000 | MERAH | `loss_above_threshold`, `in_forest_estate`, `forest_2020_present` |
| H | 1.0000 | 0.0500 | 0.0000 | 0.0500 | HIJAU | `clear` |
| I | 2.0000 | 0.0000 | 0.1000 | 0.0000 | KUNING | `loss_below_threshold` (0.10 is not above 0.10, share 5%) |
| J | 1.0000 | 0.1000 | 0.0000 | 0.0000 | KUNING | `forest_2020_present` (share exactly 10%) |
| K | 1.0000 | 0.0000 | 0.0000 | 0.1000 | BIRU | `in_forest_estate` (share exactly 10%) |

## Point Plot Cases

Radius in metres = sqrt(declared_area_ha × 10000 / π).

| Declared area | Radius |
| --- | --- |
| 0.50 ha | 39.89 m |
| 4.00 ha | 112.84 m |

A point plot with a declared area above 4 ha is rejected by validation.

## Trigger Cases

| Lot market | Plot state | Consent | Expected |
| --- | --- | --- | --- |
| eu | Latest check HIJAU | Active | Insert accepted |
| eu | Latest check BIRU, latest review `lolos_catatan` on that check | Active | Insert accepted |
| eu | Latest check BIRU, review on an older check only | Active | Refused |
| eu | Latest check MERAH, no review | Active | Refused |
| eu | Latest check HIJAU | Revoked | Refused |
| reguler | Latest check MERAH | Active | Insert accepted |
| eu | Delivery has no plot | Active | Refused |

Related guards, tested in `supabase/tests/eu_guard.test.sql`: switching a regular lot that holds an ineligible delivery to `eu` is refused, and changing the plot of a delivery inside an EU lot to an unverified plot is refused.

## Output

Report the commands run, their results, each case that failed with its file and line, and any rule in the diff that differs from `docs/ARCHITECTURE.md`. A threshold or rule change also needs the team's approval and an update to `docs/ARCHITECTURE.md` and this file in the same change.
