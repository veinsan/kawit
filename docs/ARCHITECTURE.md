# Architecture: Kawit

> **Status** In build. Task status is in `docs/TODO.md`.
> **Last updated** 2026-12-01

## 1. Technical Stack

| Area | Choice | Notes |
| --- | --- | --- |
| Web framework | Next.js App Router, TypeScript strict | `apps/web`. Version pinned in `package.json` at F-01. |
| Styling | Tailwind CSS v4, BoardUI (free tier), Allo, Kubai Icons | Since 2026-12-03 (W-04): BoardUI tokens and components installed as source, rebranded to Kawit evergreen; Allo self-hosted; Kubai line icons with hover motion. Pending: the team asks the organizer whether a component library counts as a template (task K-04). |
| Maps | MapLibre GL JS 6 | Plot, reference, and imagery layers. The worker URL is set explicitly because Turbopack cannot follow MapLibre's runtime worker lookup. The basemap is the self-hosted Sentinel-2 cloudless 2024 image (MapLibre image source), so the map makes no external call |
| Map drawing | terra-draw with its MapLibre adapter | Point and polygon drawing and editing |
| Charts | Recharts | KPI sparklines and the lot flow Sankey diagram |
| QR codes | `qrcode` | QR image for each lot |
| Data access from web | supabase-js and `@supabase/ssr` | Owner CRUD, auth, Realtime |
| API | FastAPI, Python 3.12, Pydantic | `apps/api` |
| API database driver | psycopg 3 | PostGIS queries |
| Geometry validation | shapely | Pure validation in the API, testable without a database |
| AI | OpenAI Python SDK with structured output, pointed at Gemini's OpenAI-compatible endpoint | Chat model `gemini-3.5-flash-lite` from `GEMINI_MODEL`, picked by `scripts.compare_models` (A-01, `benchmark/ai_models.json`); the Gemini embedding model for the RAG corpus (A-02). One SDK, no Gemini package. |
| Retrieval | pgvector 0.8 in Supabase and Postgres full-text search (`english`, `indonesian`) | Hybrid search over the legal-basis corpus (section 7.1) |
| Database | Supabase Postgres with PostGIS, Auth, Storage, Realtime | Hosted project `kawit` in `ap-southeast-1` (Singapore), created with "Grant API access to new tables automatically" on, because the migrations rely on the default table grants that the local stack also gives. Uses the publishable and secret API keys; the legacy JWT keys retire in early 2027. Public sign-ups are off. |
| Data preprocessing | Python with rasterio, numpy, shapely; `earthengine-api` for the coffee signal (section 5.2) | `tools/geoprep` and `tools/rag`, run on a laptop, never deployed |
| Package managers | pnpm for Node, uv for Python | |
| Web hosting | Vercel | Project `kawit` (https://kawit-omega.vercel.app), root `apps/web`, functions in `sin1` (Singapore), deploys on every push to `main`. `ENABLE_EXPERIMENTAL_COREPACK=1` makes the build use the pnpm version in `packageManager`. |
| API hosting | Azure Container Apps, Docker image in GitHub Container Registry | App `kawit-api` in resource group `kawit-rg`, environment `kawit-env`, Malaysia West: the Azure for Students policy allows only eastasia, centralindia, japanwest, koreacentral, and malaysiawest. 0.25 vCPU, 0.5 GiB, 1 to 2 replicas, so judges never wait for a cold start. CI pushes the public image `ghcr.io/veinsan/kawit-api` (`latest` and the commit SHA) on every push to `main`, then deploys that SHA with `az containerapp update` and waits until the new revision is ready. CI signs in to Azure through OIDC as the app registration `kawit-github-deploy` (Contributor on `kawit-rg` only, trusted for the subject `repo:veinsan@157286510/kawit@1473220887:ref:refs/heads/main`, the form GitHub now sends with the owner and repository IDs), with the IDs in repository variables and no Azure secret in GitHub. A manual deploy is the same `az containerapp update -n kawit-api -g kawit-rg --image ghcr.io/veinsan/kawit-api:<sha>`. |
| CI | GitHub Actions | Lint, typecheck, tests, API image build with a health check, and the image push to GHCR |
| Tests | Vitest, Playwright, pytest | Vitest covers pure helpers in `apps/web/lib`. Playwright (`apps/web/e2e`) drives the installed Chrome, so no browser download; the demo story test writes data and runs only with `E2E_ALLOW_WRITES=1` locally. |
| Monitoring | Sentry for web and API | Off without a DSN. Collects no user info, cookies, headers, bodies, query strings, database query data, stack frame variables, or AI inputs and outputs (`apps/web/lib/sentry.ts`, `apps/api/app/main.py`) |

Not used, because the MVP has no need for them: Vercel AI SDK (no streaming chat), LangGraph (no agent: the RAG pipeline is a fixed sequence with no tools), OpenTelemetry (Sentry covers errors and traces), Kubernetes, Terraform, Cloudflare. Plot status stays a deterministic spatial computation. The only model is the coffee signal in section 5.2, which runs in Earth Engine and at most adds a small logistic head, so RunPod and Vast are not needed.

## 2. System Structure

### 2.1 Components

- **Web (`apps/web`):** all screens. Reads and writes owner data through supabase-js under row level security. Calls the API for plot checks, CSV import, dossiers, AI text, and the public lot page.
- **API (`apps/api`):** FastAPI service. Verifies the caller's Supabase access token on every owner request by asking Supabase Auth (`GET /auth/v1/user`); Supabase signs tokens with ES256, and this avoids a crypto dependency. Reads owner data as the caller (`set local role authenticated` with the user's claims), so the RLS helpers decide access, then writes results as the table owner. Runs PostGIS measurements, the status engine, dossier generation, and AI calls. Uses `DATABASE_URL` for Postgres and the service role key for Storage.
- **Status engine (`apps/api/app/engine/`):** pure Python. Takes measured areas and thresholds, returns a status and reason codes. It never reads the database, the network, or the clock.
- **Database (`supabase/`):** schema, PostGIS reference layers, RLS policies, triggers, and seed data.
- **Geoprep (`tools/geoprep`):** downloads and clips raster data, vectorizes it, and writes two outputs: full-resolution polygons loaded into PostGIS for measurement, and simplified GeoJSON uploaded to Supabase Storage for map display.

### 2.2 Data Flow

1. The exporter saves a plot with `POST /plots` or `PUT /plots/{id}`. The API writes it as the exporter (RLS), validates it, and runs the check in one transaction, so a rejected shape is never stored.
2. The API validates the geometry, builds the analysis geometry, measures overlaps in PostGIS, calls the engine, and writes a `plot_checks` row.
3. The web shows the status. The map reads plots from Supabase and reference layers from Storage.
4. A reviewer requests evidence. The farmer view receives the request through Supabase Realtime. The farmer's photo goes to the private bucket `evidence` and writes an `evidence` row, which answers the request and reaches the open review workspace through Realtime.
5. The exporter adds deliveries to lots through supabase-js. A database trigger refuses unverified deliveries in EU lots.
6. The exporter calls `POST /lots/{id}/dossier`. The API re-checks every delivery, writes a dossier snapshot, an audit row, and a GeoJSON file to the private bucket `dossiers`. The web renders the print page from the snapshot.
7. A buyer opens `/l/{public_slug}`. The web calls `GET /public/lots/{public_slug}`, which returns fields without personal data.

## 3. Data Model

All tables have row level security. Money is integer rupiah. Weight is integer grams. Geometry is `geometry(…, 4326)`.

| Table | Columns |
| --- | --- |
| `profiles` | `id` (auth user), `role` (`exporter`, `farmer`), `exporter_id`, `farmer_id`, `display_name` |
| `exporters` | `id`, `name`, `is_demo`, `city`, `contact_email` (business contact shown to buyers, migration `20261207000001`) |
| `farmer_groups` | `id`, `exporter_id`, `name`, `village`, `kecamatan` |
| `farmers` | `id`, `group_id`, `created_by_exporter`, `user_id` (nullable), `name`, `doc_status` (`shm`, `stdb`, `lmdh`, `ps_permit`, `none`), `is_demo` |
| `farmer_private` | `farmer_id`, `phone` |
| `consents` | `id`, `farmer_id`, `exporter_id`, `method` (`app`, `paper_form`), `evidence_path`, `granted_at`, `revoked_at` |
| `plots` | `id`, `farmer_id`, `label`, `geom` (Point or Polygon), `declared_area_ha` (numeric(8,4)), `area_ha` (numeric(8,4)), `is_polygon`, `updated_at` |
| `plot_checks` | `id`, `plot_id`, `analysis_area_ha`, `forest2020_ha`, `loss_ha_by_year` (jsonb, keys 2021 to 2025), `loss_total_ha`, `estate_overlap_ha`, `status`, `reason_codes` (text[]), `thresholds` (jsonb), `data_version`, `computed_at` |
| `reviews` | `id`, `plot_id`, `check_id`, `exporter_id`, `reviewer_id`, `decision` (`lolos`, `lolos_catatan`, `verifikasi_lapangan`, `ditolak`), `reason`, `created_at` |
| `evidence_requests` | `id`, `plot_id`, `exporter_id`, `message`, `status` (`terkirim`, `dijawab`, `selesai`), `created_at`, `answered_at` |
| `evidence` | `id`, `request_id`, `plot_id`, `kind` (`photo`, `gps`, `document`), `storage_path`, `lat`, `lon`, `accuracy_m`, `created_at` |
| `deliveries` | `id`, `exporter_id`, `farmer_id`, `plot_id` (nullable), `weight_g`, `price_per_kg_rp`, `delivered_on` |
| `lots` | `id`, `exporter_id`, `code`, `market` (`eu`, `reguler`), `status`, `public_slug`, `harvest_season`, `variety`, `process`, `altitude_min_m`, `altitude_max_m` (the coffee profile on the origin page, migration `20261207000001`) |
| `lot_items` | `id`, `lot_id`, `delivery_id` |
| `dossiers` | `id`, `lot_id`, `snapshot` (jsonb), `geojson_path`, `created_at` |
| `ai_texts` | `id`, `kind` (`plot_summary`, `farmer_message`), `source_id`, `text`, `is_fallback`, `created_at` |
| `audit_logs` | `id`, `actor_id`, `exporter_id`, `action`, `entity`, `entity_id`, `detail` (jsonb), `created_at` |
| `ref_forest2020` | `id`, `geom` (Polygon) |
| `ref_loss` | `id`, `year`, `geom` (Polygon) |
| `ref_forest_estate` | `id`, `function` (`HL`, `HP`, `HPT`, `HK`), `is_sample_data`, `geom` (Polygon) |
| `ref_admin` | `id`, `level`, `name`, `geom` (MultiPolygon) |
| `ref_meta` | `key`, `value` (jsonb), `updated_at`. Keys: `data_version`, `sources`, `demo_area`, `row_counts` |

### 3.1 Access Rules

- An exporter reads and writes its own `farmer_groups`, `farmers`, `lots`, `deliveries`, `reviews`, and `evidence_requests`. The `farmers` select policy checks `created_by_exporter` on the row itself, because a lookup through a stable function cannot see a row inserted by the same statement (migration `20261201000002`).
- An exporter reads `plots`, `plot_checks`, `evidence`, and `farmer_private` only for farmers with an active consent row for that exporter (`granted_at` set and `revoked_at` null).
- A farmer reads own `farmers`, `plots`, `plot_checks`, `deliveries`, `consents`, and `evidence_requests`, and writes own `evidence` and `consents`.
- Cross-table checks in the `lots`, `lot_items`, and `dossiers` policies go through the security definer helpers `exporter_owns_lot` and `farmer_has_delivery_in_lot`, because policies that read each other's tables recurse (migration `20261202000003`).
- Reference tables are readable by signed-in users. Nobody writes them from the web.
- Field photos sit in the private bucket `evidence` at `<farmer_id>/<plot_id>/<file>`. The farmer writes and reads own files; an exporter reads them only while that farmer's consent is active (migration `20261203000002`).
- The command center reads `exporter_kpis()` and the view `lot_readiness`, both security invoker, so the caller's RLS decides what is counted (migration `20261203000001`).
- `dossiers` rows and files in the Storage bucket `dossiers` are written only by the API. An exporter reads the rows of its own lots and the files under its own `<exporter_id>/` folder.
- Anonymous users read nothing directly. Public lot data comes from the API.

### 3.2 Verified Plot

The view `plot_verification` (`security_invoker`, so the caller's plots RLS applies) exposes `plot_is_verified` for every visible plot; the lot builder reads it to mark deliveries before they are added.

A plot is verified when its latest `plot_checks` row has status `HIJAU`, or when the latest `reviews` row for that latest check has decision `lolos` or `lolos_catatan`. A geometry change creates a new check, so earlier decisions stop applying.

Every insert into `reviews` fires `reviews_audit`, which writes an `audit_logs` row (`action = review.decision`, `entity = plot`, detail with check, decision, reason, and reviewed status) in the same transaction, so no client path records a decision without its audit row (migration `20261202000001`).

The trigger `lot_items_eu_guard` refuses an insert into `lot_items` when the lot's market is `eu` and the delivery's plot is not verified, or when the farmer has no active consent for the lot's exporter. A delivery without a plot is also refused. The error message is "Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa".

Every insert into `evidence_requests` fires `evidence_requests_audit` (`action = evidence.requested`). The farmer cannot update requests, so `evidence_answers_request`, a definer trigger on `evidence`, moves a request from `terkirim` to `dijawab` when evidence names it. A review decision marks answered requests `selesai`. Both tables are in the `supabase_realtime` publication, and Realtime delivers a row only to users whose select policy allows it (migration `20261203000003`). `plot_checks` joined the publication later, so a new check refreshes an open review workspace (migration `20261204000001`).

Two more triggers apply the same rule so it cannot be bypassed: `lots_eu_market_guard` refuses switching a lot to `eu` while it holds an ineligible delivery, and `deliveries_eu_guard` refuses changing the plot or farmer of a delivery that sits in an EU lot. Consent revoked after a delivery entered an EU lot does not remove it; the dossier step (L-03) re-checks eligibility.

## 4. Status Engine

### 4.1 Analysis Geometry

- A polygon plot is analysed as drawn.
- A point plot is analysed as a circle centred on the point with the declared area: radius in metres = sqrt(declared_area_ha × 10000 / π). This is Kawit's analysis method, not an EUDR rule, and `/metodologi` says so.
- Areas are computed in PostGIS with `ST_Area(ST_Intersection(analysis_geom, ref.geom)::geography) / 10000`, summed over intersecting reference polygons.

### 4.2 Inputs and Thresholds

Inputs: `analysis_area_ha`, `forest2020_ha`, `loss_total_ha` (sum of 2021 to 2025), `estate_overlap_ha`.

Proposed thresholds, awaiting the team's confirmation. They are stored with every check.

| Name | Value |
| --- | --- |
| `LOSS_MAX_HA` | 0.10 |
| `LOSS_MAX_SHARE` | 0.10 |
| `ESTATE_MIN_SHARE` | 0.10 |
| `FOREST_MIN_SHARE` | 0.10 |

`ESTATE_MIN_SHARE` is above zero because the forest estate layer is mapped at 1:250.000, so boundary error near a plot edge is expected.

### 4.3 Rules

Applied in order. The first match sets the status. Reason codes list every condition that holds, even after a match.

1. `loss_total_ha > LOSS_MAX_HA` or `loss_total_ha / analysis_area_ha > LOSS_MAX_SHARE` gives `MERAH`. Reason `loss_above_threshold`.
2. `estate_overlap_ha / analysis_area_ha >= ESTATE_MIN_SHARE` gives `BIRU`. Reason `in_forest_estate`.
3. `forest2020_ha / analysis_area_ha >= FOREST_MIN_SHARE` gives `KUNING` with reason `forest_2020_present`, or `loss_total_ha > 0` gives `KUNING` with reason `loss_below_threshold`.
4. Otherwise `HIJAU`. Reason `clear`.

### 4.4 Meaning and Evidence Checklist

| Status | Meaning shown to the exporter | Evidence checklist |
| --- | --- | --- |
| HIJAU | Forest 2020 and forest estate overlap are below their thresholds, and the plot has no loss after 2020 | None |
| KUNING | GFC2020 marks forest in the plot, often shade trees over coffee, or small loss below the thresholds | Photo under the shade canopy, statement of planting year |
| MERAH | Tree cover loss after 2020 above the thresholds | Field verification visit, photos, explanation of the loss |
| BIRU | The plot lies in the state forest estate | LMDH cooperation agreement or social forestry permit, photo of the agroforestry system, statement that no stand was cleared after 2020 |

Pending: the team checks which documents prove legal coffee farming on Perhutani land before the BIRU checklist is final (task K-05).

## 5. Reference Data

| Layer | Source | Processing | Status |
| --- | --- | --- | --- |
| Forest 2020 | JRC Global map of forest cover 2020 V4, 10 m, tile `JRC_GFC2020_V4_N0_E100` | Read the demo-area rows over HTTP, vectorize pixel value 1 (forest) | Done. CC BY 4.0 (JRC `copyright.txt`). Credit: European Commission, Joint Research Centre, doi:10.2905/JRC.3KATEH8 |
| Tree cover loss | Hansen/UMD Global Forest Change 2000-2025 v1.13, `lossyear`, 30 m, tile `00N_100E` | Read the demo-area rows, keep values 21 to 25 (2021 to 2025), vectorize per year | Done. CC BY 4.0. Credit: "Source: Hansen/UMD/Google/USGS/NASA". UMD notes that 2011-2025 was reprocessed and year-to-year comparisons need care |
| Forest estate | Sample polygons drawn by the team in `tools/geoprep/prepare.py` (`is_sample_data = true`) | Clipped to the demo area | Done as sample data, labeled "Data contoh" on the map. The forestry ministry layer (IGT Kawasan Hutan 1:250.000) replaces it after its license and access check |
| Admin boundaries | geoBoundaries Indonesia ADM2 (simplified), source BPS, WFP, OCHA ROAP | Kabupaten Bandung intersected with the demo-area box | Done. CC BY 3.0 IGO. geoBoundaries has no kecamatan level for Indonesia |
| Basemap and review imagery | Sentinel-2 cloudless by EOX, years 2020 and 2024 | One WMS GetMap per year for the demo-area box (4096 x 3432 px JPEG, about 9 m per pixel), stored as `imagery2020.jpg` and `imagery2024.jpg` in bucket `reference` and placed on the map with the `demo_area` bounds. 2024 is the basemap; 2020 is for before and after in R-01 | Done 2026-12-01. CC BY-NC-SA 4.0: fine for the non-commercial competition, credit shown on the map. Commercial use needs an EOX licence or an own Copernicus composite |

The demo area is the box lon 107.47 to 107.84, lat -7.33 to -7.02 around kecamatan Pangalengan, Kertasari, and Ibun, intersected with Kabupaten Bandung (98,638 ha). It covers parts of neighbouring kecamatan too. `tools/geoprep` writes `data_version` (dataset versions and preprocessing date), sources, licences, and the demo area into `ref_meta`; the API copies `data_version` into every `plot_checks` row.

Run order: `uv run python download.py`, `uv run python prepare.py`, then `uv run python load.py` with `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` set. Display files go to the private Storage bucket `reference`, readable by signed-in users only. `supabase db reset` empties the reference tables and the bucket, so run `load.py` again after a reset.

Display files are simplified GeoJSON, each under 3 MB gzipped. If a file exceeds that, the Geo Lead reduces the demo area before adding a vector tile format.

### 5.1 Demo Data

A clean local database is built in three steps:

1. `pnpm dlx supabase@3.4.0 db reset` applies the migrations and `supabase/seed.sql`: demo accounts, the exporter, Kelompok Tani Margamulya, and the four core plots of the demo story (one per status).
2. `tools/geoprep/load.py` loads the reference layers and imagery.
3. `cd apps/api && uv run python -m scripts.seed_demo` adds five more groups, 297 farmers, plots, and one season of deliveries (May to September 2026), then runs the engine on every plot, then fills `EU-2026-01` (public slug `contoh`) with 19,200 kg from verified plots and `REG-2026-01` with about 6,000 kg from unverified plots, through the EU lot guard. Deliveries of the four core plots stay outside lots for the live demo. `--reset` is the demo reset: it removes everything the demo exporter gained through the app, restores the `seed.sql` farmers, consents, group, and core plots, then seeds again, so every juror starts from the same story. Audit logs stay; evidence photos and dossier files of removed rows stay in their private buckets with no row pointing at them.

The generator is deterministic (fixed random seed). Locations are chosen, statuses are not: the three forest-land groups sit at the edge of the sample forest estate, so part of their plots come out BIRU. Every name is fictional and flagged `is_demo`. No phone numbers are generated, because an invented Indonesian number may belong to a real person.

### 5.2 Model Signal: Coffee Probability (G-04)

Approved by the user on 2026-12-02 as the team's guidance for adding a model (CLAUDE.md). The JRC forest 2020 map reads shade trees over coffee as forest, which creates most KUNING plots. A model signal helps the reviewer judge those plots. It never sets or changes a status: the engine and its thresholds stay as they are, and any rule built on the signal would need the `review-plot-status` procedure.

- **Baseline, no training.** Forest Data Partnership Coffee Probability model 2026a (Earth Engine `projects/forestdatapartnership/assets/coffee/model_2026a`, CC BY 4.0, "Produced by Google for the Forest Data Partnership"): a per-pixel coffee probability at 10 m for 2018 to 2024, a neural network on the 64-dimensional AlphaEarth satellite embeddings. Its own documentation reports precision and recall of about 71% for coffee at a 0.33 threshold on its model selection set, calls that an overestimate, and lists two limitations that hit this area directly: coffee in multi-canopy systems is missed, and tea in the Java highlands is read as coffee. Pangalengan and Kertasari have large tea estates. So the baseline is not shown to reviewers until it is validated here.
- **Local labels, made by people.** Points are sampled at random within strata (FDP coffee at or above 0.33 or not, crossed with JRC forest 2020 or not), at least 640 m apart, which is the distance FDP treats as independent (half the 1,280 m context of an embedding). Team members label each point from very high resolution imagery with corroborating evidence, as kopi naungan, kopi terbuka, teh, hutan alam, pertanian lain, lainnya, or tidak yakin; "tidak yakin" points are left out. A model never labels.
- **Pre-registered bar.** Before any result is seen, the team fixes the bar a signal must pass to be shown. Proposal: coffee precision of at least 0.80 inside JRC forest 2020, where KUNING arises, with recall reported beside it.
- **Evaluation.** Precision, recall, and F1 for coffee against everything else, plus the confusion with tea and natural forest, estimated with stratum weights (Olofsson et al. 2014) and spatial block cross-validation on 2.5 km blocks. A threshold other than 0.33 is chosen on validation folds only, never on the test fold.
- **Local adaptation only if the baseline fails the bar.** A logistic regression on the same AlphaEarth embeddings, trained on the local labels with the same spatial folds: a frozen foundation model with a small head. It ships only if it beats the baseline on held-out blocks and passes the bar.
- **Ship gate.** The better model is shown only if it passes the bar. Otherwise the signal stays off and `/metodologi` reports the failed check with its numbers.
- **Serving.** No model runs in production. Training and inference run in Earth Engine from a laptop (`earthengine-api` in `tools/geoprep` only, Earth Engine access on the user's Google account for non-commercial use). The probability raster for the demo area is exported once as 0 to 100 integers, vectorized into bins like the other layers, and loaded into PostGIS. Each check stores the plot's area-weighted coffee probability and the model version beside the forest and estate measurements, so new plots get the signal the same way.
- **Where it shows.** A "Sinyal model" line in the review workspace with the value, the local precision and recall, and the limitations; a map layer; the evaluation on `/metodologi`.
- **Code.** `tools/geoprep/coffee.py`: `export` clips FDP 2026a to the demo area for 2020 and 2024 (`raw/fdp_coffee_<year>.tif`, 0 to 100). `sample` draws the blinded stratified sample, writes the labelling kit in `tools/geoprep/labels/` (protocol in its `README.md`), and records each point's FDP values and each stratum's pixel count, the estimation weights. `embeddings` fetches the 64 AlphaEarth 2020 values at every point. `evaluate` reads `labels/labels.csv`, leaves out `tidak_yakin`, and writes `labels/evaluation.json`: weighted precision and recall for coffee inside JRC forest and over the demo area, a bootstrap 95% interval for the precision, what the predicted coffee in forest was labelled as, and the same figures for a logistic regression on the embeddings with five spatial folds of 2.5 km blocks (threshold picked by F1 on the training folds only). The decision is `fdp` if FDP passes the bar, `local` if only the local model passes and beats FDP, otherwise `none`. `selftest` checks the estimators, the model, and the folds on synthetic data. `load` refuses unless the decision passed; it vectorizes the layer into `ref_coffee`, records the model and its local figures in `ref_meta.coffee_signal`, and fills `coffee_ha` on each plot's latest check over the check's own analysis geometry, because re-checking would void the reviewers' decisions. Migration `20261206000001_coffee_signal.sql` adds `ref_coffee` and `plot_checks.coffee_ha`; `app/geo/measure.py` measures it (null while no layer is loaded) and the engine never reads it; `review/[id]/coffee-signal.tsx` shows the line only when both the value and `ref_meta.coffee_signal` exist. `tests/test_coffee_signal.py` covers the measurement inside a rolled-back transaction. Not yet run for real: `load` and its backfill, which need an evaluation that passed.

## 6. API

| Method and path | Purpose |
| --- | --- |
| `GET /health` | Returns 200 |
| `POST /plots` | Creates a plot for a consented farmer from GeoJSON (Point or Polygon), rounds coordinates to six decimals, validates, checks, and returns the plot id with its check. Any failure rolls the insert back: 403 without consent, 422 with the rule message |
| `PUT /plots/{id}` | Replaces label, declared area, and geometry, then stores a new check, so earlier review decisions stop applying. A failure keeps the old geometry |
| `POST /plots/{id}/check` | Validates geometry, measures overlaps, runs the engine, stores and returns the check. 401 without a valid token, 404 unless the caller is an exporter with active consent for the plot's farmer, 422 with the Indonesian rule message for invalid geometry, a plot outside the demo area, or an analysis area that rounds to zero, 503 when the reference layers are not loaded |
| `POST /imports/csv` | Imports groups, farmers, and plots, returns accepted and rejected rows |
| `POST /lots/{id}/dossier` | Builds the snapshot and GeoJSON for an EU lot, stores both, returns the dossier |
| `POST /ai/plot-summary/{check_id}` | Returns `{text, is_fallback}`: the reviewer summary for a check the caller can read under RLS, or the template. AI texts are cached in `ai_texts` |
| `POST /ai/farmer-message/{request_id}` | Returns `{text, is_fallback}`: a plain message for the farmer about a request the caller can read (exporter or farmer), or the checklist template |
| `GET /public/lots/{public_slug}` | No sign-in. Lot code, exporter with its city and business e-mail, the coffee profile (variety, process, altitude), villages and kecamatan, plot counts (verified, HIJAU, passed review), deliveries, kg, first and last delivery, latest dossier date. No names, phones, coordinates, or geometry; pytest checks the response against every farmer name and phone in the lot |
| `GET /public/methodology` | No sign-in. Thresholds, the hand-computed engine cases re-run live, `ref_meta` sources and data version, status counts of all plots, data limits, and `benchmark/results.json` (copied into the image) |

Protection. Every API response carries `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, HSTS, and `frame-ancestors 'none'`; the CSP stops there because `/docs` loads Swagger UI from its CDN. The AI routes allow 30 calls a minute per user, and CSV import and dossier 10 each (`app/limits.py`, 429 beyond that). The counts live in each replica's memory, so two replicas allow up to twice the limit. The web app sends a Content Security Policy (scripts from itself, with inline scripts because Next.js streams them; connections only to Supabase, the API, and Sentry; no framing), HSTS, `nosniff`, a referrer policy, and a permissions policy that allows only camera and geolocation (`apps/web/next.config.ts`).

Point plots are analysed with `ST_Buffer(geography, radius, 'quad_segs=64')`, which stays within 0.2 percent of the declared area. Geometry validation rules (`apps/api/app/geo/validate.py`): WGS84 longitude and latitude, six decimal places, polygon closed and valid by shapely, no self-intersection, polygon required when declared area is above 4 ha, point or polygon must fall inside the demo area.

### 6.1 Dossier

- GeoJSON follows the TRACES GeoJSON description at https://eudr.webcloud.ec.europa.eu/tracesnt/help/eudr-documentation/operator/geojson-description.html (page updated 17 August 2026, checked 2026-12-01). It is a `FeatureCollection` with one `Feature` per plot, WGS84, coordinates `[longitude, latitude]` at six decimals, closed polygon rings, no holes. TRACES processes only four properties, case-sensitive, and ignores others: `ProducerName` (farmer name), `ProducerCountry` (`ID`, on every feature because a lot has many producers), `ProductionPlace` (plot label and village), and `Area` (hectares as a JSON number; TRACES reads the string `"3"` as 0). Points carry the declared area; polygons carry the measured area. The builder is pure (`apps/api/app/dossier.py`) and `tests/test_dossier.py` pins the names. TRACES limits a submission to 25 MB.
- `POST /lots/{id}/dossier` reads the lot as the caller, so only the owning exporter gets it (404 otherwise, 422 for a regular or empty lot). It re-checks every delivery: a plot hidden by revoked consent, an unverified plot, or a missing plot refuses the dossier with 409 and names the deliveries to remove. It writes the `dossiers` row, a `dossier.created` audit row, and the GeoJSON file in one transaction; the file upload runs last, so a failed upload leaves no row.
- The snapshot holds the lot, exporter (with `is_demo`), totals, plots with farmer, group, village, geometry type, area, status, reason codes, check values, latest review on the latest check, and kilograms per plot, the deliveries, the thresholds and data versions of the checks, sources from `ref_meta`, data limits, and the generation time.
- GeoJSON files go to the private Storage bucket `dossiers` at `<exporter_id>/<lot_id>/<dossier_id>.geojson` (migration `20261202000004`). Only the exporter whose id is the first folder can read a file; the web hands out ten-minute signed download URLs.
- The web print page `/eksportir/lot/{id}/dossier/{dossierId}` renders the snapshot. Print CSS sets A4 portrait with 15 mm margins and hides the navigation rail; the exporter saves it as PDF from the browser. "Buat dossier" on the EU lot page creates a dossier and opens this page; the lot page lists earlier dossiers.
- The farmer names in the GeoJSON are included only for farmers with active consent for that exporter, which the re-check guarantees.

### 6.2 CSV Import

`POST /imports/csv` takes a UTF-8 CSV body (`Content-Type: text/csv`, at most 1 MB and 2,000 rows) from a signed-in exporter. The web posts it from a server action with the session token. A sample file is at `apps/web/public/contoh-impor.csv`.

| Column | Required | Rule |
| --- | --- | --- |
| `kelompok`, `desa`, `kecamatan` | Yes | A group is matched by name within the exporter; a new name creates the group |
| `petani` | Yes | A farmer is matched by name within the group; a new name creates the farmer |
| `telepon` | No | Indonesian mobile number, stored as `62...`. Needs `izin_kertas = ya` |
| `dokumen` | No | `shm`, `stdb`, `lmdh`, `ps_permit`, or `none` (default) |
| `izin_kertas` | No | `ya` records a paper consent form (`method = paper_form`) when none is active |
| `kebun`, `luas_ha` | For a plot row | Plot label and declared area. A row without plot columns imports only the farmer |
| `bujur`, `lintang` or `batas_wkt` | For a plot row | A point, or a `POLYGON` in WKT. Coordinates are rounded to six decimals, then the rules in section 6 apply |

Each row runs in its own savepoint as the exporter, so RLS decides every write and a failed row leaves nothing behind. A plot needs `izin_kertas = ya`, because an exporter cannot store plots of a farmer without consent. A plot whose label already exists for that farmer is rejected, so re-importing a file creates no duplicates. Each new plot is checked at once. The response lists accepted rows with their status and rejected rows with their line number and reason.

## 7. AI

- `apps/api/app/ai/texts.py` sends the model only plain check values (areas, shares, loss by year, thresholds), the status, reason codes, and the evidence checklist. Never a farmer name, phone number, plot label (labels often carry names), plot or check id, or coordinate. A pytest fake client asserts the payload keys.
- The call uses `chat.completions.parse` on Gemini's OpenAI-compatible endpoint (the Responses API is not documented there) with a one-field structured output (`text`), the model from `GEMINI_MODEL`, an eight-second timeout, and no retries.
- On Gemini's free tier, Google may use prompts and answers to improve its products. That is acceptable only because no personal data is ever sent: check values, status, reason codes, the checklist, and public legal text.
- The summary payload also carries `arti_status`, the fixed meaning of the status, and the farmer payload carries `fakta`, the fixed reason for the request: in the comparison the model explained BIRU as shade read as forest and wrote that the rule took effect in 2020.
- The number check (`app/ai/numbers.py`) refuses any number written as words ("dua ribu dua puluh", "setengah"), because the model used words to slip a year past a digits-only check. It parses Indonesian and plain notation and accepts the text only when every number equals an allowed value after rounding to the shown precision: check values, shares, thresholds, and the years 2020 to 2025. A farmer message may contain years only.
- On a missing key or model, an exception, a timeout, an empty or over-long text, or a failed number check, the API returns the template and `is_fallback = true`. Only AI texts are stored in `ai_texts`; the template is computed again on each call.
- The review workspace streams the summary in its own Suspense boundary and links each measured number to the check values. The farmer's Pesan screen and the WhatsApp text use the plain message.
- `uv run python -m scripts.warm_ai` caches summaries for the core demo plots, trying up to three times each, so the recorded demo never waits on the model. `--refresh` replaces the cached summaries after a prompt change.
- Model choice, 2026-12-02: `scripts.compare_models` ran the real summary and farmer message for the three core plots twice per model, with the 8 s timeout and the number check. In the committed run, `gemini-3.5-flash-lite` used 12 of 12 AI texts (p50 0.95 s, max 1.21 s); `gemini-3.1-flash-lite` 8 of 12 (4 timeouts); `gemini-2.5-flash-lite` was not available; `gemini-3.8-flash` failed every call (server errors, timeouts, rate limits). The texts were also read by hand, which found the three problems fixed above. 2026-12-04: the summary now leads with the meaning of the status, then gives only the measurements behind it, naming zero values without digits; the template follows the same order. Asked for shares, the model computed a loss share itself (99,98%), which the number check refused, so the payload now carries `loss_share_pct` computed by the API. Re-measured on the chosen model (other models keep their 2026-12-02 results in `benchmark/ai_models.json`): 9 of 12 AI texts used, none refused by the number check, the 3 fallbacks Gemini 503s and a timeout, p50 1.58 s.

### 7.1 Legal Basis (RAG, A-02)

Problem first: a reviewer has to justify each decision, and the EU importer receives that justification in the dossier, but a small exporter does not read EUDR articles or forestry regulations. So the RAG answers one fixed question per check: what rule makes this status, and which evidence counts. It is not a chatbot: the query comes from the status and reason codes, never from free text, so it cannot be steered into topics outside the corpus.

- **Corpus.** Official texts only: Regulation (EU) 2023/1115 with its amendments, Commission guidance and FAQ, the EU Green Forum myth buster, the geolocation note behind the TRACES GeoJSON fields, the country benchmarking regulation, the JRC GFC2020 documentation and accuracy report, and the Indonesian social forestry regulations. News and vendor pages are excluded. Each source records its URL, publisher, licence, language, retrieval date, and SHA-256. A team member approves the corpus before ingest, and the approval (name, date, file hashes) is stored with it. `tools/rag/download.py` fetches the sources (EU acts through Cellar, the Publications Office API for scripts, because EUR-Lex answers scripts with a bot challenge), `tools/rag/chunk.py` writes `tools/rag/corpus/chunks.jsonl`, and `tools/rag/approve.py` records the approval in `tools/rag/corpus/approval.json` with the hash of that file. The chunker drops front matter, tables of contents, and any block with an e-mail address or phone number, because the corpus is sent to the embedding model. Two official pages refuse scripted access and are left out rather than worked around: the EU Green Forum myth buster and the Capacity4dev geolocation note.
- **Chunks.** Split on articles, paragraphs, and section headings, about 150 to 400 words, each with a locator such as "Article 2(4)" or "Pasal 3 ayat (1)". Table `rag_chunks` holds the text, a generated `tsvector` in the chunk's language, and the embedding (`vector`, pgvector). RLS on, read by the API only.
- **Retrieval, measured before it is chosen.** Five variants run on the evaluation set: full-text, vector, hybrid with reciprocal rank fusion (k = 60), hybrid plus a model rerank of the top 20, and hybrid with a model-rewritten query. The variant with the best recall@5 within the time budget ships. The comparison is stored in `apps/api/benchmark/rag_results.json` and shown on `/metodologi`, including the variants that lost.
- **Generation: writer, then verifier.** The writer receives the reason code, its meaning, the question a reviewer needs answered for that code (`REASON_QUESTION`), and the retrieved chunks, nothing about the plot or the farmer. It returns two to four claims in Indonesian, each citing one chunk with a short verbatim quote, preferring the legal texts over the map documentation. Deterministic checks follow: the quote appears verbatim in the cited chunk, every number in the claim appears in that chunk, no number is spelled out, and the claim is not English. A second model call then judges each claim on two points, supported by the cited text and relevant to the question. A claim failing any check is dropped. With no claim left, the panel says "Dasar aturan untuk hasil cek ini belum disetujui tim." The status never comes from this text.
- **Why the question and the relevance check.** The first generation (`legal-basis-1`) passed every faithfulness check yet was off topic: for a plot inside state forest it cited the definition of private forest (*hutan rakyat*), and one text came out in English. `legal-basis-2` added the question, the relevance judgement, the language check, and the preference for legal texts; all five texts became relevant and Indonesian, citing EUDR Articles 2, 3, and 9, the Commission guidance, and Permen LHK 9/2021 Pasal 1 and 6. The LLM judge then flagged one approved `legal-basis-2` claim as an overclaim: for `loss_below_threshold` it restated the guidance as a verdict ("... menjadi tidak patuh aturan"). `legal-basis-3` (2026-12-04) tells the writer to state rules as conditions or definitions, never as a verdict on a commodity or plot, and the verifier now also returns `overclaim`, which drops the claim. Only that text was regenerated (`scripts.build_legal_basis --reason loss_below_threshold`), so the other four keep their approval; `legal_basis.prompt_version` records the version per text.
- **First retrieval results, 2026-12-02, on draft labels (40 queries).** Recall@5 and MRR@10: hybrid plus model rerank 0.672 and 0.712 (chosen; 0.643 recall on the five production queries), vector 0.548 and 0.491, hybrid 0.446 and 0.483, model-rewritten query 0.332 and 0.318, full-text 0.202 and 0.280. Rewriting the query hurt: the production queries already use the corpus's terms. These figures become final once the team corrects the labels.
- **Human approval and cache.** The engine has five reason codes, so there is one text per reason code and a plot shows the texts of its codes: any new combination is covered. `scripts.build_legal_basis` writes them into `legal_basis` with the model, prompt version, retrieval variant, corpus hash, and the number of dropped claims, unapproved. A team member reads them (`--show`) and approves them (`--reviewer NAME --confirm APPROVE`); regenerating clears the approval. RLS lets signed-in users read approved texts only. The demo never calls the model for the legal basis.
- **Where it shows.** A "Dasar aturan" panel in the review workspace, each claim linked to its source and locator, and an annex in the dossier with the texts and sources for the statuses in the lot.
- **Evaluation.** About 40 labelled queries with the expected chunks. The team writes or corrects the labels; the model never grades its own retrieval. Retrieval: recall@5 and MRR@10 per variant. Generation: share of claims that pass all three checks, citation precision on a sample the team checks by hand, empty-panel rate, p50 and p95 time per text, and tokens per text. Results are kept per run, so a change to chunking, retrieval, or prompts shows its before and after.
- **LLM as a judge, calibrated against people.** A second model grades what the first one produced, so quality can be measured on more than the labelled set. The judge is `gemini-3-flash-preview` at low reasoning effort: another generation and a larger tier than the writer `gemini-3.5-flash-lite`. The pro models have no free-tier quota, and `gemini-3.5-flash` answered 503 throughout the first run; a preview model can change, so each result records the judge it used. It grades three things with fixed rubrics and structured output. Retrieval: for each query, every chunk in the top 5 of any variant gets 0 (not useful), 1 (partly), or 2 (answers the query), which gives each variant a judged precision@5 and nDCG@5 without labels. Legal-basis claims: 1 to 5 for faithfulness to the quoted source, relevance to the reviewer's question, and clear Indonesian, plus a flag for any claim that promises compliance or makes the decision. AI summaries and farmer messages from `scripts.compare_models`: 1 to 5 for faithfulness to the check values, the right meaning of the status, usefulness, and plain language. People label without seeing the judge's grades (`evals/rag_review.html` shows none), and agreement between the judge and the reviewed labels is reported as Cohen's kappa; until the labels are reviewed, the judge's figures are shown as uncalibrated. The judge never decides what ships: approvals stay with people. Limit: judge and writer are both Gemini models, which can favour the writer's style. `scripts.judge_ai` writes the `judge` part of `benchmark/rag_results.json`. It grades eight queries per call and keeps every grade in `benchmark/judge_grades.json`, because the free tier allows few requests a day on these models: a run stopped by the quota resumes where it left off, and a query it could not grade is reported as missing rather than counted. A refused claim or text call keeps the previous run's grades for that part instead of writing zeros, and each claim flagged as an overclaim is stored by reason code and index so a person can read it against its source. First complete run, 2026-12-04: all 40 queries judged; hybrid plus rerank leads on judged nDCG@5 (0.85; precision@5 0.75, tied with vector), so the judge agrees with the variant chosen on the draft labels; kappa against the draft labels is 0.15 over 509 pairs, shown as uncalibrated until the review.
- **Limits and monitoring.** No agent and no tools. The build records time and tokens per text in `benchmark/rag_results.json`, never content. Embeddings use `gemini-embedding-2` at 768 dimensions. Its free tier allows 30,000 tokens a minute and 1,000 texts a day per model, each text in a batch counting as one request, so `scripts.ingest_rag` paces its batches, splits a refused batch, and caches the vectors in `tools/rag/raw/` so an interrupted run resumes and the hosted ingest calls the model not at all.
- **Code.** Migration `20261205000001_legal_basis_rag.sql` (pgvector, `rag_sources`, `rag_chunks`, `legal_basis`); `app/rag/retrieve.py` (variants and fusion); `app/rag/legal_basis.py` (queries per reason code, writer, checks, verifier); `scripts.ingest_rag`, `scripts.eval_rag`, `scripts.build_legal_basis`; labels in `evals/rag_queries.json`; results in `benchmark/rag_results.json`, which the API image carries to `/metodologi`. The review workspace panel is `review/[id]/legal-basis.tsx`; the dossier snapshot stores the approved texts for the reason codes in the lot.

## 8. Environment Variables

| Name | Used by | Browser |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | web | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web | Yes |
| `NEXT_PUBLIC_API_URL` | web | Yes |
| `SUPABASE_URL` | api | No |
| `SUPABASE_SERVICE_ROLE_KEY` | api | No |
| `WEB_ORIGINS` | api | No. Comma-separated web origins allowed by CORS |
| `DATABASE_URL` | api | No |
| `GEMINI_API_KEY` | api | No. Google AI Studio key; empty turns the AI texts into templates |
| `GEMINI_MODEL` | api | No |
| `SENTRY_DSN` | web server and api | No. Empty turns Sentry off |
| `NEXT_PUBLIC_SENTRY_DSN` | web browser | Yes. A Sentry DSN is public by design; it only allows sending events |
| `DEMO_PASSWORD` | web server actions | No. Password of the demo users; `kawit-demo-lokal` from `supabase/seed.sql` locally, a secret on the hosted project. |

Hosted, Vercel holds the web variables (`DEMO_PASSWORD` as a sensitive variable) and Azure holds `DATABASE_URL` (the Supabase session pooler, which has IPv4; the direct `db.*` host is IPv6 only) `SUPABASE_SERVICE_ROLE_KEY` (the `sb_secret_` key), and `GEMINI_API_KEY` as secrets. The hosted data steps run from a laptop with a gitignored `apps/api/.env.hosted`: `supabase db push --db-url "$DATABASE_URL" --include-seed`, `load.py`, and `scripts.seed_demo` through `uv run --env-file`, then the demo users' password is set to the hosted `DEMO_PASSWORD`. Before a recording and before judging, the demo is reset on the hosted project: `cd apps/api && uv run --env-file .env.hosted python -m scripts.seed_demo --reset`, then `scripts.warm_ai` the same way once Gemini is set (the reset creates new checks, so cached summaries no longer apply). New migrations reach the hosted project with `supabase db push --db-url "$DATABASE_URL"` through the same env file. The free Supabase project pauses after a week without database queries, so `.github/workflows/keepalive.yml` calls `GET /public/methodology` every 6 hours.

Locally the API reads `apps/api/.env` (copied from `.env.example`): `uv run uvicorn app.main:app --port 8000 --env-file .env`. Values already set in the shell win. Playwright reads `E2E_BASE_URL` (default `http://localhost:3000`); the writing demo-flow test also needs `E2E_ALLOW_WRITES=1` and the local `SUPABASE_SERVICE_ROLE_KEY` for its cleanup.

## 9. Implementation Plan

| ID | Step | Depends on | Completion criteria |
| --- | --- | --- | --- |
| F-01 | Monorepo scaffold: `apps/web`, `apps/api`, `supabase/`, `tools/geoprep`, CI workflow | None | `pnpm --filter web build` passes, `uv run pytest` passes with one test, `GET /health` returns 200 locally, CI runs on push |
| F-02 | Schema with PostGIS, RLS policies, `lot_items_eu_guard` trigger | F-01 | Migrations apply on a fresh database. RLS tests show an exporter cannot read plots without consent and a farmer cannot read another farmer's data. |
| F-03 | Design tokens, fonts, app shell, exporter and farmer layouts | F-01 | Tokens match `docs/DESIGN.md`. Shell renders at 360 px and 1280 px. |
| F-04 | Email sign-in and three demo sign-in buttons | F-02 | Each demo button opens its view. Email sign-in works. |
| G-01 | Geoprep for the demo area, layers loaded into PostGIS and Storage | F-02 | The four reference tables have rows. Display files load on a test map. `data_version` is recorded. |
| G-02 | Status engine with pytest | F-01 | Every case in `docs/skills/review-plot-status/SKILL.md` passes. |
| G-03 | Plot check endpoint and desk measurement script | G-01, G-02 | A seeded plot returns a stored check in under one second locally. The measurement script writes `apps/api/benchmark/results.json`. |
| P-01 | Farmer groups, farmers, consent records, CSV import | F-04 | CRUD works under RLS. A sample CSV imports and lists rejected rows with reasons. |
| P-02 | Plot editor with drawing and validation | P-01, G-03 | Each validation rule shows its message. Saving shows the status. |
| S-01 | Seed data: one exporter, six groups, about 300 farmers, about 350 plots, one season of deliveries | G-03, P-01 | Seed runs from a clean database. Statuses come from the engine, not from the seed file. All names are fictional and flagged `is_demo`. |
| M-01 | Risk map with layer toggles, clustering, year slider, side panel | G-01, S-01 | All layers toggle. The slider filters loss by year. Clicking a plot opens its panel. |
| C-01 | Command center | S-01 | KPI values match SQL queries in a test. |
| R-01 | Review workspace, decisions, audit log | M-01 | A decision changes verification and writes an audit row. |
| R-02 | Evidence requests, WhatsApp link, Realtime updates | R-01, U-01 | A farmer upload appears in the open workspace without a reload. |
| U-01 | Farmer view: Kebunku, field update, consent, deliveries, notifications | F-04, S-01 | Works at 360 px. Revoking consent hides the plot from the exporter. |
| L-01 | Deliveries and lot builder | F-02, S-01 | The trigger refuses an unverified delivery in an EU lot and the UI shows the reason. |
| L-02 | Lot flow diagram | L-01 | Blocked deliveries show in a separate color. |
| L-03 | Dossier GeoJSON, snapshot, print page | L-01 | GeoJSON passes the property name test and opens in a GeoJSON viewer. The print page fits A4. |
| L-04 | QR code and public origin page | L-03 | The page shows no names or coordinates, checked by a Playwright test. Lighthouse mobile performance is 90 or more. |
| A-01 | AI summary and farmer message with number check and fallback | G-03, R-02 | A test with an invented number falls back to the template. A timeout falls back to the template. |
| W-01 | Landing page and `/metodologi` | G-03, F-03 | `/metodologi` reads thresholds and figures from `results.json` and the database. |
| Q-01 | Production deploy on Vercel, Azure Container Apps, and Supabase | F-04, G-03 | The hosted URL opens all three demo views. `GET /health` on the hosted API returns 200. |
| Q-02 | Playwright demo flow and Sentry | Q-01, L-04, A-01 | The end-to-end test passes against production. Sentry receives a test error from web and API. |
| Q-03 | Mobile and performance pass | Q-02 | Checks at 360 px and 1280 px recorded in `docs/TODO.md`. Plot check p95 under one second recorded. |
