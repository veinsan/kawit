# Project Tasks: Kawit

Status values: Pending, In progress, Blocked, Done.

## Milestones

Proposed dates, awaiting the team's confirmation.

| Milestone | Date | Tasks |
| --- | --- | --- |
| Setup, data, and design | 30 November to 4 December 2026 | F-01 to F-04, G-01, G-02, K-01 to K-04 |
| Core flow | 5 to 10 December 2026 | G-03, P-01, P-02, S-01, M-01, C-01, U-01 |
| Review, lots, dossier, AI | 11 to 14 December 2026 | R-01, R-02, L-01 to L-04, A-01, W-01, Q-01 |
| Feature freeze | 14 December 2026 | No new features after this date |
| Quality, video, internal submission | 15 to 16 December 2026 | Q-02, Q-03, K-05, K-06, K-07 |
| Buffer | 17 to 18 December 2026, 23:59 WIB | Final fixes only |

## Build Tasks

| ID | Task | Status | Next step or verification |
| --- | --- | --- | --- |
| F-01 | Monorepo scaffold and CI | Done | Verified 2026-11-30: web lint, typecheck, and build (Next.js 16.4.6); `uv run pytest`; `GET /health` 200 locally; CI green on push, including the API image health check. |
| F-02 | Schema, PostGIS, RLS, EU lot trigger | Done | Verified 2026-12-01 on local Supabase (CLI 3.4.0): three migrations apply on a fresh database; `supabase test db` passes 33 pgTAP assertions (RLS and every trigger case in the review skill). A mutation check (guard disabled, plot policy opened) fails the expected assertions. Pending: first run of the CI `db` job. Hosted Supabase project waits for Q-01. |
| F-03 | Design tokens, fonts, app shell | Done | Verified 2026-12-01: `check:tokens` confirms 32 tokens in `globals.css` match `docs/DESIGN.md` (also runs in CI); lint, typecheck, build pass. Browser check at 1280 px (rail 240 px, both fonts loaded, one active link) and 360 px (four 56 px tabs, no horizontal scroll, 18 px text). Routes: exporter under `/eksportir`, farmer under `/petani`; pages are placeholders. Hand-written components until K-04 answers on shadcn/ui. |
| F-04 | Email and demo sign-in | Done | Verified 2026-12-01 on local Supabase: demo Eksportir opens `/eksportir`, demo Petani opens `/petani/kebunku` (740 ms in dev mode), Pembeli opens `/l/contoh` without sign-in; email sign-in works and a wrong password shows an error; `proxy.ts` sends signed-out users to `/masuk` and each role away from the other's section. `DEMO_PASSWORD` stays server-side (not found in the client bundle). Pending: demo users and `DEMO_PASSWORD` on the hosted project (Q-01); "Data contoh" label inside the shells (S-01). |
| G-01 | Geoprep for the demo area | Done | Verified 2026-12-01 on local Supabase: `ref_forest2020` 1,624, `ref_loss` 1,678 (2021 to 2025), `ref_forest_estate` 3 sample polygons, `ref_admin` 1; all geometries valid; 23,750 ha forest in a 98,638 ha demo area. Display files 0.3 to 95 KB gzipped in bucket `reference`; anon gets no access, signed-in users do. `data_version` in `ref_meta`. A sample 0.5 ha plot measurement takes 8 ms. Pending: load into the hosted project (Q-01); real forest-estate layer. |
| G-02 | Status engine with pytest | Done | Verified 2026-12-01: `apps/api/app/engine/` passes cases A to K, both point radius cases, and the 4 ha point rejection in `uv run pytest` (22 tests). Review-plot-status procedure steps 1 to 6 checked; a mutation check (boundary operators, rule order) fails the expected tests. Thresholds are still proposals awaiting the team. |
| G-03 | Plot check endpoint and desk measurement | Done | Verified 2026-12-01 on local Supabase: `POST /plots/{id}/check` gives HIJAU, BIRU, KUNING, MERAH (2022 loss) for the four seeded demo plots and stores each check with thresholds and `data_version`; p95 208 ms over 100 calls (`apps/api/benchmark/results.json`). 401, 404 (farmer or no consent), and 422 (outside the demo area, zero area) checked. 35 pytest pass with local Supabase; the 6 endpoint tests skip without it. Review-plot-status steps 1 to 6 checked. Pending: the team picks which desk figures `/metodologi` shows; endpoint tests do not run in CI. |
| P-01 | Groups, farmers, consent, CSV import | Done | Verified 2026-12-01 on local Supabase and API: `/eksportir/petani` creates groups and farmers (with paper consent and phone), records paper consent, edits and deletes under RLS. The sample CSV imports 5 rows (1 group, 3 farmers, 4 checked plots) and lists 4 rejected rows with reasons; a second import adds nothing. Fixed the `farmers` select policy that blocked insert-and-return (new pgTAP case, 34 pass). 48 pytest pass, 56 with local Supabase (8 need it). |
| P-02 | Plot editor and validation | Done | Verified 2026-12-01 in the browser on local Supabase and API: `/eksportir/kebun` lists plots with their latest status; `/eksportir/kebun/baru` saves a point (map click or typed coordinates) and a drawn polygon and shows the status with reasons; `/eksportir/kebun/[id]` moves a plot and shows the new status. Messages shown: "Batas kebun saling berpotongan" (drawn bowtie), over 4 ha as a point, outside the service area, zero area, field limits, non-numeric coordinates. `POST /plots` and `PUT /plots/{id}` write nothing on failure (7 new tests; 63 pass with local Supabase). Basemap: self-hosted Sentinel-2 cloudless 2024 with EOX credit, checked in the browser. |
| S-01 | Seed data | Done | Verified 2026-12-01 from a clean local database (db reset, geoprep load, `scripts.seed_demo`): 1 exporter, 6 groups, 300 farmers (277 active consent, 12 none, 8 revoked), 357 plots (18 polygons), 698 deliveries (110 t, May to September 2026). Engine statuses: 163 HIJAU, 133 KUNING, 51 BIRU, 10 MERAH; the four core plots keep their statuses. Same result on every run. All farmers `is_demo`, no phones. The exporter sees all of it under RLS; 34 pgTAP and 65 pytest pass on the seeded database. Pending: seeding the hosted project (Q-01). |
| M-01 | Risk map | Done | Verified 2026-12-01 in the browser on the seeded local database: `/eksportir/peta` shows the 2024 imagery, forest 2020, loss, sample forest estate, and 357 plots in status-colored clusters with counts. Each layer toggles; the year slider shows loss up to the chosen year (none at 2020); clicking a cluster zooms in; clicking a plot opens the 400 px side panel with status, reasons, measurements, check history, farmer, and season deliveries; Escape closes it. A loading overlay covers the map until the imagery is drawn. Map setup shared with the plot editor in `components/map/base-map.ts`. |
| C-01 | Command center | Pending | Waits for S-01. |
| U-01 | Farmer view | Pending | Waits for F-04 and S-01. |
| R-01 | Review workspace and audit log | Done | Verified 2026-12-01 in the browser on the seeded local database: `/eksportir/review` lists 194 plots needing a decision (MERAH, then BIRU, then KUNING). `/eksportir/review/[id]` shows synced 2020 and 2024 imagery with the analysed area, the check values, the evidence checklist for the status, the recorded land document, farmer evidence (none yet), and the decision history. Recording Lolos dengan catatan on the BIRU demo plot turned it to Terverifikasi and wrote a `review.decision` audit row; Ditolak on the MERAH plot kept it unverified. pgTAP `review.test.sql` (7 cases) covers the trigger; a mutation check fails it without the trigger. Test decisions removed afterwards so the demo plot starts open. Pending: AI summary (A-01), evidence requests (R-02). |
| R-02 | Evidence requests and Realtime | Pending | Waits for R-01 and U-01. |
| L-01 | Deliveries and lot builder | Done | Verified 2026-12-01 in the browser on the seeded local database: `/eksportir/lot` lists EU-2026-01 (124 deliveries, 19,200 kg) and REG-2026-01, creates a lot, and records a delivery (85.5 kg stored as 85,500 g). In EU-2026-01, adding a HIJAU and a MERAH delivery together added the HIJAU one and showed the trigger message "Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa" with the reason "Kebun Cikembang berstatus MERAH dan belum lolos review", then moved it to the regular lot on request. Fixed infinite RLS recursion between `lots` and `lot_items` (migration `20261202000003`, 5 new pgTAP cases, mutation-checked); added `plot_verification` view. 48 pgTAP and 65 pytest pass. Test rows removed afterwards. |
| L-02 | Lot flow diagram | Pending | Waits for L-01. |
| L-03 | Dossier GeoJSON and print page | Done | Verified 2026-12-01 on the seeded local database: TRACES property names copied from the TRACES GeoJSON description (updated 17 August 2026) into `tests/test_dossier.py`. "Buat dossier" on EU-2026-01 (clicked in headless Chrome over CDP with a real demo session) created a dossier and opened `/eksportir/lot/[id]/dossier/[dossierId]`: 95 plots, 89 farmers, 124 deliveries, 19,200 kg, "Data contoh" label, sources, thresholds, data limits. Print to PDF gives 8 A4 pages with the rail hidden. The GeoJSON downloads as `EU-2026-01-2026-12-01.geojson`: 95 features (Point and Polygon), all valid in shapely, six decimals, closed rings, only the four TRACES properties, Area as a number. A farmer and anon get no access to the file. API: 422 for a regular or empty lot, 404 for a farmer, 401 without a token, 409 when a farmer in the lot revoked consent (mutation-checked). pgTAP `dossier.test.sql` (6 cases, mutation-checked on the storage policy); 54 pgTAP, 75 pytest with local Supabase (54 without), lint, typecheck, build pass. Test dossiers removed afterwards. Pending: the Chrome extension could not open the local dev server, so checks ran in headless Chrome; a GeoJSON viewer check (for example geojson.io) by the team; the TRACES 25 MB limit is not enforced (the demo file is about 20 KB). |
| L-04 | QR and public origin page | Pending | Unblocked: L-03 is Done. |
| A-01 | AI summary and farmer message | Pending | Waits for G-03 and R-02. Needs `OPENAI_API_KEY` and a model choice. |
| W-01 | Landing page and methodology page | Pending | Waits for G-03 and F-03. |
| Q-01 | Production deploy | Pending | Waits for F-04 and G-03. Needs Vercel, Azure, and Supabase accounts. |
| Q-02 | Playwright demo flow and Sentry | Pending | Waits for Q-01, L-04, A-01. |
| Q-03 | Mobile and performance pass | Pending | Waits for Q-02. |

## Competition Tasks

| ID | Task | Status | Next step or verification |
| --- | --- | --- | --- |
| K-01 | Register in wave II before 17 December 2026 (Rp85.000) | Pending | The team names three members and a team name. |
| K-02 | Registration PDF `WebApplication-NamaTim.pdf`: student cards, active student letters, twibbon and follow screenshots | Pending | Each member uploads the twibbon and follows @techcomfest. |
| K-03 | Confirm the meaning and register of "Kawit" | Pending | Ask a Sundanese speaker or lecturer. Backup names: Galeuh, Patali, Purwa, Tilas. |
| K-04 | Ask the organizer whether shadcn/ui counts as a template | Pending | Contact the Web App liaison listed in the rulebook. |
| K-05 | Verify open facts: 2026 EUDR country review, TRACES GeoJSON fields, JRC and forestry layer licenses, imagery license, legality documents for Perhutani land | In progress | Record each answer in `docs/BUSINESS.md` or `docs/ARCHITECTURE.md`. Done 2026-12-01: JRC, Hansen, geoBoundaries licences; TRACES GeoJSON fields (`docs/ARCHITECTURE.md` section 6.1). Open: country review, forestry layer, EOX imagery (non-commercial), Perhutani legality documents. |
| K-06 | Demo video, about three minutes | Pending | Script follows the demo story in `docs/BUSINESS.md` section 15. Upload to Google Drive with viewer access. |
| K-07 | Submit hosted link, GitHub link, and video link | Pending | Internal target 16 December 2026. Final deadline 18 December 2026, 23:59 WIB. |

## Decisions Pending

- Pending: the team confirms the status engine thresholds in `docs/ARCHITECTURE.md` section 4.2.
- Pending: the AI Lead picks the OpenAI model.
- Pending: the Frontend Lead confirms the palette and fonts in `docs/DESIGN.md`.
- Pending: the team confirms the Supabase and Azure regions.
- Pending: the team confirms the milestone dates above.
