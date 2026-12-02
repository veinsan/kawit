# Kawit

Kawit helps small coffee exporters in Kabupaten Bandung prove that every plot behind an EU lot is deforestation-free, as the EU Deforestation Regulation (EUDR) requires. The exporter maps supplier plots, checks each one against satellite forest data, reviews flagged plots with evidence from the farmer, keeps unverified deliveries out of EU lots, and exports a dossier per lot. Shade coffee on Perhutani forest land gets its own evidence path (status BIRU) instead of an automatic rejection. Farmers use a phone view to see their plot status, send photos from the plot, and grant or revoke data access.

Entry for the Techcomfest 2027 Web Application Competition. Interface text is Indonesian. Every name in the demo is fictional and labeled "Data contoh".

- Web app: https://kawit-omega.vercel.app (one-tap demo sign-in at `/masuk` for Eksportir, Petani, and Pembeli)
- Methodology, data sources, and limits: https://kawit-omega.vercel.app/metodologi
- Buyer's origin page for the demo EU lot: https://kawit-omega.vercel.app/l/contoh

Kawit prepares evidence. The EU operator decides compliance.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/stack-dark.png">
  <img alt="Kawit architecture: farmers, exporters, and buyers reach the Next.js app on Vercel, which calls the FastAPI service on Azure Container Apps; FastAPI queries Postgres with PostGIS and pgvector on Supabase and asks Gemini for texts. GitHub builds the web app on Vercel and GitHub Actions deploys the API image. Offline Python scripts load the reference layers, with Earth Engine exporting the coffee signal." src="docs/diagrams/stack.png" width="880">
</picture>

| Part | What it does |
| --- | --- |
| `apps/web` | Next.js 16 app: exporter workspace (command center, risk map, plot editor, review, farmers, lots, dossier), farmer phone view, public pages |
| `apps/api` | FastAPI service: status engine, PostGIS measurements, CSV import, dossier GeoJSON in the TRACES format, AI texts checked against the measured numbers |
| `supabase` | Postgres with PostGIS, row level security on every table, the EU lot guard trigger, pgTAP tests, demo seed |
| `tools/geoprep` | One-off scripts that clip JRC forest 2020, Hansen tree cover loss, and the demo forest estate to the demo area and load them into PostGIS |

A plot's status comes only from the engine in `apps/api/app/engine`, a pure function with hand-computed test cases. The AI writes a reviewer summary and a farmer message, but every number in its text must match a measured value or the template text is used instead. The full design is in `docs/ARCHITECTURE.md`.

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

`uv run --env-file .env python -m scripts.seed_demo --reset` puts the demo back to its starting state.

The AI texts need `GEMINI_API_KEY` and `GEMINI_MODEL` in `apps/api/.env`. The legal-basis RAG runs offline in four steps: `scripts.ingest_rag` (embeds the approved corpus in `tools/rag/corpus`), `scripts.eval_rag` (compares the retrieval variants), `scripts.build_legal_basis` (writes and checks the texts), then `scripts.build_legal_basis --reviewer NAME --confirm APPROVE` after a person reads them with `--show`.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web | Supabase project URL and publishable key; every query runs under row level security |
| `NEXT_PUBLIC_API_URL` | web | Base URL of the FastAPI service |
| `DEMO_PASSWORD` | web, server only | Password of the demo users, read only by the sign-in server action |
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
| `docs/ARCHITECTURE.md` | Stack, data model, status engine, API, hosting |
| `docs/DESIGN.md` | Design tokens and visual rules |
| `docs/TODO.md` | Task status and verification notes |

## Data and credits

Forest cover 2020: JRC GFC2020 V4 (CC BY 4.0). Tree cover loss: Hansen et al. Global Forest Change v1.13 (CC BY 4.0). Administrative boundaries: geoBoundaries (CC BY 3.0 IGO). Satellite basemap: Sentinel-2 cloudless by EOX (non-commercial use). The forest estate layer in the demo is sample data drawn by the team, not the forestry ministry layer.
