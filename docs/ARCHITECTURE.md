# Architecture: Buildify

> **Status** Planned. No code exists yet.
> **Last updated** 2026-11-26

## Technical Stack

| Area | Choice | Role |
| --- | --- | --- |
| Web | Next.js (App Router), TypeScript strict, Tailwind CSS, shadcn/ui | Owner app, public test page, landing and methodology pages |
| Charts | Recharts | Profit curve and dashboard charts |
| API | FastAPI, Python 3.12, Pydantic | Public visit and order ingestion, decision engine, AI calls, benchmark results |
| Numerics | NumPy | Monte Carlo simulation in the decision engine |
| Database and auth | Supabase (Postgres, Auth, Realtime, Storage) | Data, email and anonymous sign-in, live dashboard updates, product photos |
| AI | OpenAI API through the official Python SDK, structured outputs | Experiment draft and decision explanation |
| Web package manager | pnpm workspace | Node dependencies |
| Python package manager | uv | Python dependencies |
| Web hosting | Vercel | `apps/web` |
| API hosting | Azure Container Apps, Docker image in GitHub Container Registry | `apps/api` |
| CI/CD | GitHub Actions | Lint, type check, tests, build, API image deploy |
| Tests | Vitest, Playwright, pytest | Web unit tests, end-to-end flow, engine and API tests |
| Monitoring | Sentry (web and API) | Errors and performance traces |
| Anti-spam | Cloudflare Turnstile | Reservation form, added in Q-05 if spam appears |

Not used in this version: Vercel AI SDK (AI calls run in the API), LangGraph (no multi-step agent), pgvector (no retrieval), OpenTelemetry (Sentry covers tracing), Kubernetes and Terraform (two managed hosts are enough).

Pending: the team picks the OpenAI model. The API reads it from `OPENAI_MODEL`.
Pending: the team picks the Supabase and Azure regions. Singapore (Supabase) and Southeast Asia (Azure) are the proposal.

The decision engine needs no model training. It computes results from each experiment's own data with Bayesian estimation and Monte Carlo simulation.

## System Structure

```text
Buyer phone ──> Next.js test page /t/{slug} ──> FastAPI /public/* ──> Postgres
Owner ───────> Next.js owner app ──supabase-js (RLS)──> Postgres, Realtime, Storage
                                 ──JWT──> FastAPI /experiments/*, /ai/* ──> Postgres, OpenAI
Judge ───────> Next.js landing, demo, /metodologi ──> FastAPI /benchmark
```

- **Owner app (`apps/web`)** reads and writes products, cost lines, experiments, variants, order status, and outcomes directly through `supabase-js`. Row level security limits each owner to their own rows. The dashboard subscribes to Realtime changes on `visits` and `orders`.
- **Test page (`apps/web/app/t/[slug]`)** is server-rendered. Next.js middleware sets a `bfy_vid` visitor ID cookie (UUID). The page calls `GET /public/experiments/{slug}` with the visitor ID and source, which records the visit and returns the product and the assigned price.
- **API (`apps/api`)** owns every write that comes from anonymous buyers, every computation, and every AI call. It connects to Postgres with the service role and checks ownership itself. Authenticated endpoints verify the Supabase JWT against the project's JWKS.
- **Decision engine (`apps/api/app/engine/`)** is a pure Python module with no database or network access. The API loads experiment data, passes plain values to the engine, and stores the result.

### Data Model

All money columns are `bigint` rupiah. Every table has row level security.

| Table | Key columns | Access |
| --- | --- | --- |
| `profiles` | `id` (auth user), `business_name`, `city`, `is_demo` | Owner |
| `products` | `id`, `owner_id`, `name`, `description`, `category`, `photo_path` | Owner |
| `cost_items` | `id`, `product_id`, `label`, `kind` (`variable` or `fixed`), `amount_idr` | Owner |
| `experiments` | `id`, `owner_id`, `product_id`, `slug`, `status` (`draft`, `live`, `closed`), `hypothesis`, `start_at`, `end_at`, `capacity_units`, `capital_limit_idr`, `salvage_idr`, `launch_audience`, `min_orders`, `min_conversion` | Owner |
| `price_variants` | `id`, `experiment_id`, `label` (`A`, `B`), `price_idr` | Owner |
| `visits` | `id`, `experiment_id`, `visitor_id`, `variant_id`, `source`, `created_at`; unique (`experiment_id`, `visitor_id`) | Owner reads, API writes |
| `orders` | `id`, `experiment_id`, `variant_id`, `visitor_id`, `buyer_name`, `buyer_whatsapp`, `quantity`, `note`, `status` (`reserved`, `paid`, `fulfilled`, `cancelled`), `created_at` | Owner reads and updates status, API inserts |
| `decisions` | `id`, `experiment_id`, `engine_version`, `seed`, `inputs` (jsonb), `result` (jsonb), `recommendation`, `explanation`, `created_at` | Owner reads, API writes |
| `outcomes` | `id`, `experiment_id`, `produced_units`, `sold_units`, `unsold_units`, `recorded_at` | Owner |

Deleting an experiment deletes its variants, visits, orders, decisions, and outcomes.

### API Endpoints

| Method and path | Auth | Purpose |
| --- | --- | --- |
| `GET /health` | None | Liveness check |
| `GET /public/experiments/{slug}?vid=&src=` | None | Record the visit once per visitor, assign a variant, return product and price |
| `POST /public/experiments/{slug}/orders` | None, rate limited | Validate and store a reservation for a live experiment |
| `POST /experiments/{id}/decision` | Owner JWT | Run the engine, store and return the decision |
| `POST /decisions/{id}/explanation` | Owner JWT | Generate and store the Indonesian explanation |
| `POST /ai/experiment-draft` | Owner JWT | Suggest hypothesis and success criteria |
| `POST /demo/session` | Anonymous JWT | Copy the seeded sample experiment into the caller's account |
| `GET /benchmark` | None | Return the stored simulation benchmark results |

Public endpoints accept 10 requests per minute per IP for orders and 60 per minute for visits (proposal awaiting the team's confirmation).

### Decision Engine

Inputs for one experiment and one price variant: unique visitors `n`, buyers `k` (orders not cancelled), observed quantities per order, price `P`, variable cost per unit `c`, fixed cost `F`, salvage value per unsold unit `s`, capacity, capital limit, and launch audience `N`. When `N` is empty, `N = n`.

1. **Conversion:** posterior `p ~ Beta(1 + k, 1 + n - k)`. Report the mean and the 5th and 95th percentiles.
2. **Launch demand:** for each of `S = 10,000` simulations, draw `p`, draw buyers `b ~ Binomial(N, p)`, and draw units per buyer by resampling the observed quantities. Demand `D` is the total units.
3. **Profit for a batch `Q`:** `P × min(Q, D) + s × max(Q - D, 0) - c × Q - F`.
4. **Batch limit:** `Q_max = min(capacity, floor((capital_limit - F) / c))`.
5. **Recommended batch:** the `Q` in `0..Q_max` with the highest mean simulated profit. Also report the newsvendor critical ratio `(P - c) / (P - s)`.
6. **Outputs:** recommended batch, mean profit, probability of profit below zero, mean unsold units, mean unmet demand, break-even units `ceil(F / (P - c))` when `P > c`, and a curve of mean profit and probability of loss for each `Q` (used by the slider). With two variants, the probability that variant A gives higher contribution per visitor than B.
7. **Reserved units:** units in reserved, paid, and fulfilled orders, reported separately as units to fulfill now. They are not part of the recommended batch.

**Recommendation rules**, applied in order (thresholds are a proposal awaiting the team's confirmation):

| Condition | Recommendation |
| --- | --- |
| `n < 30` or `k < 5` | Extend test |
| `P <= c` for every variant | Pivot (price or cost) |
| Success criteria met and probability of profit at or above 0.70 | Launch with the recommended batch |
| Probability of profit from 0.40 to below 0.70, or success criteria partly met | Iterate |
| Otherwise | Stop |

The seed is derived from the experiment ID and the decision timestamp and stored with the inputs, so `inputs` plus `seed` plus `engine_version` reproduce the result exactly.

### AI Rules

- The AI receives only structured data: product, costs, experiment fields, and for explanations the stored engine result.
- Explanation output is checked: every number in the text must appear in the engine result. On failure or timeout (8 seconds), the API returns a template explanation built from the result.
- Buyer names and WhatsApp numbers are never sent to OpenAI.

### Simulation Benchmark

`apps/api/benchmark/run.py` generates synthetic launches (true conversion, audience, price, cost, salvage drawn from stated ranges), simulates a test of `n` visitors for each, and compares four batch policies: the Buildify engine, reserved units plus 20%, a fixed batch of 50, and reserved units scaled to the launch audience. It reports mean profit, mean unsold units, and mean unmet demand per policy, writes `apps/api/benchmark/results.json`, and `GET /benchmark` serves it. The ranges are assumptions listed in the results and on the methodology page.

Pending: the team confirms the parameter ranges for the synthetic launches.

### Security

- Row level security on every table; owner policies check `owner_id = auth.uid()` directly or through the parent experiment.
- `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, and `SENTRY_DSN` for the API live only in the API environment. The web app uses only the Supabase anon key.
- CORS on the API allows only the production web origin and `http://localhost:3000`.
- Pydantic validates every request body. WhatsApp numbers must match Indonesian mobile format (`08` or `+628`, 10 to 15 digits).
- Sentry runs with `send_default_pii` off and strips request bodies.

### Environments

| Environment | Web | API | Database |
| --- | --- | --- | --- |
| Local | `pnpm --filter web dev` on port 3000 | `uv run fastapi dev` on port 8000 | Supabase CLI local stack |
| Production | Vercel | Azure Container Apps | Supabase hosted project |

## Implementation Plan

Order follows the pilot deadline: the test page and dashboard must be live in production before the pilots start, so they come before the decision report.

| ID | Step | Depends on | Completion criteria |
| --- | --- | --- | --- |
| F-01 | Monorepo scaffold: `apps/web`, `apps/api`, `supabase/`, pnpm workspace, uv project, `.env.example` files | None | `pnpm --filter web dev` serves a page and `GET /health` returns 200 locally. |
| F-02 | Database schema, RLS policies, seed data in `supabase/migrations` and `supabase/seed.sql` | F-01 | `supabase db reset` succeeds. A pgTAP or pytest check shows owner A cannot read owner B rows. |
| F-03 | Design tokens from `DESIGN.md` in Tailwind config, app shell with bottom navigation | F-01 | Tokens resolve in a sample page at 360 px and 1280 px. |
| F-04 | Email sign-in and sign-out | F-02 | An owner signs up, signs in, refreshes, and signs out. |
| E-01 | Products and cost lines with live contribution calculation | F-03, F-04 | Vitest covers the cost calculation. Warning shows when price is at or below variable cost. |
| E-02 | Experiment builder, validation, publish and close | E-01 | Required fields block publishing. Publishing sets status `live` and creates the slug. |
| T-01 | Public test page with visitor cookie, variant assignment, visit recording | E-02 | Two browsers get stable variants. One visit row per visitor. |
| T-02 | Reservation endpoint and form with validation and rate limit | T-01 | Valid order stored, invalid input rejected with field messages, the 11th order in a minute from one IP returns 429. |
| T-03 | Share tools: WhatsApp share link and `src` links | T-01 | WhatsApp opens with the prefilled message. Visits show the correct source. |
| T-04 | Live dashboard with Realtime | T-02 | A new order appears within 5 seconds without reload. |
| T-05 | Order status management | T-04 | Status changes persist. Cancelled orders drop out of counts. |
| Q-01 | Production deploy: Vercel, Azure Container Apps, Supabase project, GitHub Actions deploy for the API | T-05 | The full test page flow works on production URLs. |
| D-01 | Decision engine module with pytest | F-01 | Tests pass for hand-calculated cases, the constraint limits, the rules table, and seed reproducibility. |
| D-02 | Decision endpoint storing inputs, seed, and result | D-01, F-02 | Endpoint returns in less than 2 seconds for 10,000 simulations and the stored decision reproduces. |
| D-03 | Decision report UI: decision card, profit chart, batch slider, "Cara menghitung" disclosures | D-02 | Slider updates expected profit and probability of loss from the stored curve. Every number has a disclosure. |
| D-04 | AI experiment draft and decision explanation with number check and template fallback | D-02, E-02 | A test with a fake model output containing a foreign number falls back to the template. |
| D-05 | Outcome recording and predicted against actual view | D-03 | Owner saves an outcome and sees both values. |
| D-06 | Simulation benchmark script, `GET /benchmark`, methodology page | D-01 | `results.json` is generated and the page renders it with the assumptions listed. |
| F-05 | Demo session: anonymous sign-in plus copy of the seeded experiment | F-02, D-03 | "Coba demo" opens a populated dashboard. Two demo sessions do not see each other's changes. |
| L-01 | Landing page with flow, pricing, and demo button | F-03 | Content above the fold at 360 px matches US-01. |
| Q-02 | CI: lint, type check, Vitest, pytest, web build on every push | F-01 | The workflow passes on the main branch. |
| Q-03 | Playwright test for the main flow: create experiment, reserve, close, view decision | D-03 | Test passes locally and in CI. |
| Q-04 | Sentry for web and API with PII scrubbing | Q-01 | A test error appears in Sentry without buyer data. |
| Q-05 | Cloudflare Turnstile on the reservation form | T-02 | Only if spam orders appear. Orders without a valid token are rejected. |
| Q-06 | Pre-submission check | All above | Lighthouse mobile at or above 90 on the test page, RLS check passes on production, demo flow works from a fresh browser. |
