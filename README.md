# Kawit

Plot evidence for small coffee exporters selling to Europe. *Unggal siki aya kawitna*: every bean has its origin.

<p align="center">
  <img src="docs/screenshots/landing.webp" alt="Kawit landing page: aerial Bandung arabica coffee landscape with scroll-scrubbed hero and instant demo entry" width="49%">
  <img src="docs/screenshots/dasbor.webp" alt="Exporter dashboard with evergreen sidebar, compact demo tour stage, and unified KPI hairline ledger" width="49%">
</p>

- Web app: https://kawit-omega.vercel.app (one-tap demo roles at `/masuk`, no account needed)
- Methodology, data sources, limits, and evaluation: https://kawit-omega.vercel.app/metodologi
- Buyer's page for the demo EU lot: https://kawit-omega.vercel.app/l/contoh

Entry for the Techcomfest 2027 Web Application Competition. The interface is Indonesian; every name in the demo is fictional and labelled "Data contoh". Kawit prepares evidence. The EU operator decides compliance.

## The problem

From 30 December 2026, large and medium importers in the European Union may only buy coffee from plots that cleared no forest after 2020 (the EU Deforestation Regulation, EUDR). They will ask their suppliers for the location of every plot. In Kabupaten Bandung many of those plots are shade coffee, often on state forest land managed with Perhutani, and global forest maps read shade trees as forest. A small exporter cannot tell a false alarm from real clearing, so it either holds up a container or drops legal farmers. Kawit gives that exporter one workflow: map the plots, check them against satellite data, collect evidence from the farmer, decide, and ship a lot with its evidence attached.

## What each role does

| Role | What they can do |
| --- | --- |
| Exporter | See every supplier plot on a risk map; add plots by point, drawing, or spreadsheet import and get a status in under a second; review flagged plots with 2020 and 2024 imagery, an AI summary whose numbers are checked, and the legal basis cited from official texts; ask the farmer for evidence in the app and on WhatsApp; record a decision in an audit log; build lots that refuse unverified deliveries; export a dossier (GeoJSON in the EU TRACES format and a printable page) with a QR code |
| Farmer (phone, 360 px) | See each plot's status in one sentence, send a photo with GPS from the plot, see deliveries and prices, grant or revoke each exporter's access to their data, read requests as they arrive |
| Buyer | Scan the QR code on a sack and see where the coffee comes from, without farmer names or coordinates |

Every plot gets one of four statuses, always shown as color, label, and icon:

| Status | Meaning | Evidence asked for |
| --- | --- | --- |
| HIJAU | No forest in 2020, no state forest land, no tree cover loss after 2020 | None |
| KUNING | The 2020 forest map marks trees in the plot, often shade over coffee, or small loss | Photo under the canopy, planting year |
| MERAH | Tree cover loss after 2020 above the threshold | Field visit, recent photos, cause of the loss |
| BIRU | The plot lies on state forest land | LMDH agreement or social forestry permit, photo of the agroforestry system, statement that no stand was cleared after 2020 |

BIRU is the reason Kawit exists: legal agroforestry coffee on forest land gets an evidence path instead of an automatic rejection.

## A five-minute tour

The demo exporter's dashboard carries the same steps as a checklist that ticks itself from the data, and switches to the farmer view and back without signing out.

1. Open https://kawit-omega.vercel.app and tap the plot pins on the map.
2. Tap **Coba sebagai eksportir** on the landing (or choose **Eksportir** at `/masuk`). The **Tur demo** card is at the top of the dashboard.
3. **Peta Risiko**: every plot by status over the forest 2020, tree cover loss, and forest land layers; drag the year slider.
4. Open **Kebun Leuweung Malabar** (BIRU). The page runs in three steps: read the check, ask for evidence, decide. Send the request.
5. **Masuk sebagai petani** from the tour: open **Pesan** as Pak Asep and send a photo from the plot.
6. **Kembali ke eksportir**: the photo is already on the review page, with its distance from the plot. Record **Lolos dengan catatan**.
7. **Lot** → **EU-2026-01**: add the delivery from Kebun Cikembang (MERAH). The lot refuses it; move it to the regular lot.
8. **Buat dossier**: GeoJSON for TRACES, an A4 page, and the QR code.
9. Open `/l/contoh`, the page a buyer reaches from the QR code. Then `/metodologi` for how every figure is computed.

`scripts.seed_demo --reset` puts the demo back to its starting state, and the tour starts over.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/stack-dark.png">
  <img alt="Kawit architecture: farmers, exporters, and buyers reach the Next.js app on Vercel, which calls the FastAPI service on Azure Container Apps; FastAPI queries Postgres with PostGIS and pgvector on Supabase and asks Gemini for texts. GitHub builds the web app on Vercel and GitHub Actions deploys the API image. Offline Python scripts load the reference layers, with Earth Engine exporting the coffee signal." src="docs/diagrams/stack.png" width="880">
</picture>

```text
plot (point or polygon)
  -> geometry rules (WGS84, six decimals, polygon above 4 ha, no self-intersection)
  -> PostGIS overlap with forest 2020 (JRC), tree cover loss 2021-2025 (Hansen), state forest land
  -> status engine: a pure function with fixed thresholds, MERAH > BIRU > KUNING > HIJAU
  -> review: evidence from the farmer, a person decides, an audit row is written by a trigger
  -> lot: a database trigger refuses unverified plots or farmers without consent in an EU lot
  -> dossier: every delivery re-checked, GeoJSON in the TRACES format, snapshot, QR page
```

A plot's status comes only from the engine in `apps/api/app/engine`. The AI never sets a status and never writes a number of its own.

| Part | What it does |
| --- | --- |
| `apps/web` | Next.js 16: exporter workspace, farmer phone view, public pages |
| `apps/api` | FastAPI: status engine, PostGIS measurements, CSV import, dossier, AI texts, legal-basis retrieval |
| `supabase` | Postgres with PostGIS and pgvector, row level security on every table, the EU lot guard, pgTAP tests, demo seed |
| `tools/geoprep`, `tools/rag` | Offline scripts: clip and load the forest layers; fetch, chunk, and approve the legal corpus |

## AI, and how it is kept honest

| Component | Model | Guardrail |
| --- | --- | --- |
| Reviewer summary and farmer message | `gemini-3.5-flash-lite` through Gemini's OpenAI-compatible endpoint | Sees only check values, never names or coordinates. Every number in the text must equal a measured value, numbers written as words are refused, and anything else falls back to a template |
| Legal basis ("Dasar aturan") per reason code | Gemini embeddings and pgvector with full-text search, a model rerank, a writer, and a verifier | Corpus of six official texts approved by a person; each claim quotes its source verbatim and is checked for numbers, language, support, relevance, and overclaiming; a person approves every text before it is shown |
| LLM judge | `gemini-3-flash-preview` | Grades retrieval, claims, and AI texts; reported as uncalibrated until its agreement with human labels is measured |
| Coffee signal (in progress) | Forest Data Partnership coffee model in Earth Engine | Shown only if it passes a precision bar fixed before the team's labels are read |

## Evaluation

All figures come from files in the repository (`apps/api/benchmark/`) and most are recomputed on `/metodologi`.

| Area | Measure | Result |
| --- | --- | --- |
| Status engine | Hand-computed cases, re-run live on `/metodologi` | 11 of 11 |
| Plot check | p95 over 100 calls, auth included | 208 ms local, 384 ms hosted (laptop in Indonesia to Azure Malaysia West) |
| Legal-basis retrieval | recall@5 on 40 labelled queries | full-text 0.202, vector 0.548, hybrid 0.446, **hybrid + rerank 0.672** (MRR@10 0.712) |
| Legal-basis retrieval | nDCG@5 graded by the LLM judge, all 40 queries | full-text 0.35, vector 0.71, hybrid 0.57, **hybrid + rerank 0.85** |
| Legal-basis texts | Claims that passed every check and the verifier | 10 of 14; the 9 graded scored 5 of 5 on faithfulness, relevance, and clarity |
| AI texts | Calls whose text passed the number check (2026-12-04, current prompt) | 9 of 12 used; 0 refused by the number check; the 3 fallbacks were Gemini 503s and a timeout |
| AI texts | Judge grades, 1 to 5 (earlier prompt, 2026-12-02) | Summaries: faithful 4.83, status right 5, useful 5. Farmer messages: faithful 4.67, useful 4.67, plain 5 |
| Public pages | Lighthouse mobile, hosted (2026-12-02) | Performance 98, accessibility 96, best practices 100, SEO 100 |
| Tests | Counts | Vitest 26, pytest 107 (24 need local Supabase), pgTAP 91 assertions, Playwright 10 including the whole demo story |

The retrieval labels are a draft written with a model and wait for a person's review; until then the judge's agreement with them (Cohen's kappa 0.15) is not a calibration.

What did not work, and stays in the record:

- Rewriting the retrieval query with a model halved recall (0.332): the production queries already use the corpus's words.
- The first legal-basis writer quoted its sources faithfully and still answered the wrong question, once in English. A question per reason code, a relevance check, and a language check fixed it.
- The judge flagged an approved claim that restated a rule as a verdict ("tidak patuh"). The verifier now drops overclaims, and that text was rewritten and approved again.
- The model slipped a year past the number check by writing it in words, and once computed a percentage it was not given. Spelled numbers are refused, and every share is computed by the API.

## Screens

<p align="center">
  <img src="docs/screenshots/kawasan-hutan.webp" alt="Scroll-scrubbed 3D point-cloud showcase for state forest agroforestry (BIRU) morphing across three verification acts" width="49%">
  <img src="docs/screenshots/masuk.webp" alt="Minimalist one-tap role selector at /masuk with corner dot-wave canvas and interactive role cards" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/review.webp" alt="Review workspace for a BIRU plot: three steps, 2020 and 2024 imagery, AI summary, check values, evidence request" width="49%">
  <img src="docs/screenshots/peta.webp" alt="Risk map with forest 2020, tree cover loss, and forest land layers, and plots clustered by status" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/lot.webp" alt="Lots and the delivery flow from farmer groups through plot status to lots" width="49%">
  <img src="docs/screenshots/metodologi.webp" alt="Methodology page with the status rules and live evaluation figures" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/petani-kebunku.webp" alt="Farmer mobile view: simple status cards with one primary action and high-contrast bottom navigation" width="24%">
  <img src="docs/screenshots/pembeli.webp" alt="Buyer provenance page for lot KWT-2026-EU01 with evergreen hero stage and hairline specification sheet" width="24%">
</p>

## Run it locally

You need Node.js with pnpm, Python 3.12 with uv, and Docker for the local Supabase stack.

```bash
pnpm install
pnpm dlx supabase@3.4.0 start          # local Postgres, Auth, Storage, Realtime; prints the local keys
pnpm dlx supabase@3.4.0 db reset       # migrations and supabase/seed.sql
```

Copy `apps/api/.env.example` to `apps/api/.env` and `apps/web/.env.example` to `apps/web/.env.local`, and fill them with the values from `supabase status`. The local demo password is in `supabase/seed.sql`.

```bash
cd tools/geoprep
uv run --env-file ../../apps/api/.env python download.py   # small clipped rasters into raw/
uv run --env-file ../../apps/api/.env python prepare.py    # vectors into out/
uv run --env-file ../../apps/api/.env python load.py       # PostGIS tables and map files in Storage

cd ../../apps/api
uv run --env-file .env python -m scripts.seed_demo        # 300 farmers, 357 plots, 698 deliveries, two lots
uv run --env-file .env uvicorn app.main:app --port 8000

pnpm --filter web dev                                      # from the repository root, http://localhost:3000
```

The AI texts need `GEMINI_API_KEY` and `GEMINI_MODEL` in `apps/api/.env`. The legal-basis RAG runs offline: `scripts.ingest_rag` embeds the approved corpus in `tools/rag/corpus`, `scripts.eval_rag` compares the retrieval variants, `scripts.build_legal_basis` writes and checks the texts (`--reason CODE` for one), and `scripts.build_legal_basis --reviewer NAME --confirm APPROVE` records a person's approval after `--show`. `scripts.judge_ai` runs the LLM judge.

For UI-only work without running Supabase or FastAPI locally, set `UI_PREVIEW=1` in `apps/web/.env.local` (development mode only) and run `pnpm --filter web dev` to browse `/masuk`, `/eksportir`, `/petani/kebunku`, and `/l/contoh` with built-in sample fixtures.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web | Supabase project URL and publishable key; every query runs under row level security |
| `NEXT_PUBLIC_API_URL` | web | Base URL of the FastAPI service |
| `DEMO_PASSWORD` | web, server only | Password of the demo users, read only by the sign-in server actions |
| `UI_PREVIEW` | web, dev only | Optional (`1` in development) to preview role dashboards with local sample fixtures without Supabase |
| `DATABASE_URL` | api | Postgres connection string |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | api | Token checks with Supabase Auth and writes to Storage |
| `WEB_ORIGINS` | api | Comma-separated origins allowed by CORS |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | api | AI texts through Gemini's OpenAI-compatible endpoint; when empty, the template text is used |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | api, web | Error monitoring; off when empty |

The service role key, database URL, Gemini key, and demo password never reach the browser.

## Tests

```bash
pnpm --filter web lint
pnpm --filter web typecheck
pnpm --filter web test                 # Vitest
pnpm --filter web test:e2e             # Playwright with the installed Chrome
pnpm dlx supabase@3.4.0 test db        # pgTAP: RLS, EU lot guard, review audit
cd apps/api && uv run pytest
```

Endpoint tests and Playwright need the local stack running. The Playwright demo-flow test writes data, so it runs only with `E2E_ALLOW_WRITES=1` and the local service role key, and removes its rows afterwards.

## Deploy

- Web: Vercel builds `apps/web` on every push to `main`.
- API: GitHub Actions tests the API, pushes the Docker image to `ghcr.io/veinsan/kawit-api`, and deploys it to Azure Container Apps through OIDC.
- Database: Supabase in Singapore. Migrations, reference layers, and demo data are applied from a laptop; the steps are in `docs/ARCHITECTURE.md` section 8.

## Documents

| File | Contents |
| --- | --- |
| `docs/PRD.md` | Scope, user stories, acceptance criteria |
| `docs/BUSINESS.md` | Business decisions, sources, demo story |
| `docs/ARCHITECTURE.md` | Stack, data model, status engine, API, AI and RAG, hosting |
| `docs/DESIGN.md` | Design tokens and visual rules |
| `docs/TODO.md` | Task status and verification notes |

## Data and credits

Forest cover 2020: JRC GFC2020 V4 (CC BY 4.0). Tree cover loss: Hansen et al. Global Forest Change v1.13 (CC BY 4.0). Administrative boundaries: geoBoundaries (CC BY 3.0 IGO). Satellite basemap: Sentinel-2 cloudless by EOX (non-commercial use). The forest estate layer in the demo is sample data drawn by the team, not the forestry ministry layer. Typeface: Allo (SIL OFL). Design system: BoardUI free tier.
