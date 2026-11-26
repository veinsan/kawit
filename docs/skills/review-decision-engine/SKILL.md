---
name: review-decision-engine
description: Use when code in apps/api/app/engine/ or the decision endpoint changes, or before recording the demo video, to check that Buildify's batch recommendations are correct and reproducible.
---

# Review Decision Engine

Read the Decision Engine section of `docs/ARCHITECTURE.md` and the changed files in `apps/api/app/engine/`.

## Checks

1. **Formulas match the spec.** Compare the code with each numbered step in `docs/ARCHITECTURE.md`: the Beta posterior, demand simulation, profit formula, batch limit, critical ratio, break-even units, and the rules table with its thresholds.
2. **Hand-calculated case.** Confirm a pytest case exists with these inputs and expected values: price Rp30.000, variable cost Rp18.000, fixed cost Rp150.000. Contribution per unit is Rp12.000 and break-even is 13 units. With 28 buyers out of 120 visitors and one unit each, the posterior mean conversion is 29/122 (about 0.238).
3. **Edge cases.** Confirm tests cover zero orders, price at or below variable cost, capital limit below fixed cost (batch limit 0), capacity smaller than the unconstrained optimum, empty launch audience, and a single price variant.
4. **Reproducibility.** Run the engine twice with the same inputs and seed and confirm identical output.
5. **Units against buyers.** Confirm conversion uses buyers (orders not cancelled) over unique visitors, never units over visitors.
6. **Cancelled orders.** Confirm cancelled orders are excluded from buyers, quantities, and reserved units.
7. **Speed.** Time 10,000 simulations at the largest batch limit used in the seed data and confirm the endpoint stays under 2 seconds.

## Commands

```bash
cd apps/api
uv run pytest tests/engine -q
```

Pending: the exact test path is confirmed when D-01 creates the test folder.

## Output

Report each check as passed, failed, or not run, with file and line references for failures. Record the result in the D-01 or D-02 row of `docs/TODO.md`.
