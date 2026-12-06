# CLAUDE.md: Kawit

Kawit is a web app for small coffee exporters in Kabupaten Bandung and their smallholder suppliers. The exporter maps supplier plots, checks each plot against preprocessed satellite forest data, reviews flagged plots with farmer evidence (including shade coffee on Perhutani forest land, status BIRU), blocks unverified deliveries from EU lots, and exports an EUDR dossier per lot. Farmers use a simple phone view to see plot status, send evidence, and manage consent. It is the team's entry for the Techcomfest 2027 Web Application Competition, due 18 December 2026, 23:59 WIB.

The GitHub repository is `veinsan/kawit`, which was named `buildify` before 30 November 2026. The documents in `docs/` are the source of truth for the project.

## Documents

| File | Use it for |
| --- | --- |
| `docs/PRD.md` | Scope, user stories, acceptance criteria |
| `docs/BUSINESS.md` | Frozen business decisions, sources, demo story |
| `docs/ARCHITECTURE.md` | Stack, data model, status engine, API, implementation steps |
| `docs/DESIGN.md` | Design tokens and visual rules |
| `docs/TODO.md` | Task status |
| `docs/WORKFLOW.md` | When to proceed, when to ask, definition of done |
| `docs/skills/review-plot-status/SKILL.md` | Review procedure for status engine and EU lot rule changes |

## Tech Stack

| Tool | Version or role |
| --- | --- |
| Next.js | 16.4.6, App Router, in `apps/web`, React 19.3 |
| TypeScript | Strict mode |
| Tailwind CSS v4 and BoardUI (free tier) | Styling, design tokens, and base components, installed as source in `apps/web/components/base`, `styles/`, `utils/`, with `react-aria-components`, `@remixicon/react`, `tailwind-merge`, and `motion`. Whether a component library counts as a template waits on task K-04. |
| Allo | Typeface (SIL OFL), self-hosted from `apps/web/app/fonts` |
| Kubai Icons | Line icons with hover motion, generated into `apps/web/components/kubai` |
| MapLibre GL JS and terra-draw | Maps and plot drawing |
| GSAP (with `@gsap/react`, ScrollTrigger, SplitText) | Landing motion: scroll reveals, magnetic buttons. Added 6 Dec 2026 at the user's request |
| three.js | Landing satellite-terrain illustration, loaded only when it nears the viewport. Added 6 Dec 2026 at the user's request |
| Recharts | Charts and the lot flow Sankey diagram |
| qrcode | QR images for lots |
| supabase-js and `@supabase/ssr` | Owner data access, auth, Realtime |
| FastAPI | API in `apps/api`, Python 3.12 |
| psycopg 3 and shapely | PostGIS queries and geometry validation |
| OpenAI Python SDK | Gemini through its OpenAI-compatible endpoint: reviewer summary, farmer message, and the legal-basis RAG; model from `GEMINI_MODEL` |
| pgvector | Vector and full-text hybrid search over the legal-basis corpus |
| Supabase | Postgres with PostGIS, Auth, Storage, Realtime |
| rasterio, numpy, and earthengine-api | One-off data preprocessing in `tools/geoprep`, including the coffee signal export (G-04) |
| pnpm | Node package manager and script runner |
| uv | Python package manager and runner |
| Vitest, Playwright, pytest | Tests |
| Sentry | Error and performance monitoring |
| Vercel, Azure Container Apps, GitHub Actions | Web hosting, API hosting with Docker, CI |

## Design System

BoardUI is the design system: semantic tokens and composite type utilities from `apps/web/styles/`, rebranded to Kawit evergreen and Allo in `apps/web/app/globals.css`, which also holds Kawit's own tokens (status, map, glass). Tokens live in the YAML frontmatter of `docs/DESIGN.md`; `pnpm --filter web check:tokens` compares them with both CSS files. When a token changes, update `docs/DESIGN.md` and the CSS in the same change. Style with semantic tokens (`text-text-secondary`, `bg-background-primary-default`, `accent-*`), composite type (`text-body-regular`, `text-title-1-semibold`), and `cx()` from `@/utils/cx`; buttons and fields through `apps/web/lib/ui.ts` or the BoardUI components. Status colors, labels, and icons come from one component, `apps/web/components/status-badge.tsx`.

## Project Structure

Planned layout, created in F-01:

```text
apps/
  web/                      # Next.js app
    app/
      (public)/             # Landing page, /metodologi, login
      (exporter)/           # Command center, map, review, farmers, lots, dossier print page
      (farmer)/             # Kebunku, Setoran, Izin Data, Pesan
      l/[slug]/             # Public origin page opened from the QR code
      globals.css           # Tailwind theme mirroring docs/DESIGN.md
    components/             # Shared UI components, including map and status badge
    lib/                    # Supabase clients, API client, formatters
    proxy.ts                # Auth session refresh and role routing (Next 16 renamed middleware.ts)
  api/                      # FastAPI service
    app/
      engine/               # Pure status engine, no I/O
      routes/               # Endpoint modules
      geo/                  # Geometry validation and PostGIS measurement queries
      ai/                   # Gemini prompts, number check, template fallback, legal-basis RAG
      db.py                 # Postgres access
    benchmark/              # Desk measurement script and results.json
    tests/
    Dockerfile
supabase/
  migrations/               # Schema, PostGIS, RLS policies, lot_items_eu_guard trigger
  seed.sql                  # Demo data
tools/
  geoprep/                  # Raster download, clip, vectorize, load scripts
docs/                       # Project documents
.github/workflows/          # CI and API deploy
```

## Code Conventions

- TypeScript strict, no `any`. Functional React components with typed props.
- Use the `@/` import alias for `apps/web`.
- Server components by default. Add `"use client"` only for interactive parts such as maps and forms.
- Money is an integer number of rupiah. Weight is an integer number of grams. Area is hectares with four decimals. Format all three with helpers in `apps/web/lib/format.ts` (`Rp110.000`, `1.250 kg`, `0,8500 ha`).
- Coordinates are WGS84 longitude and latitude with six decimal places.
- Interface text is Indonesian. Code, comments, and documents are English.
- Python uses type hints and Pydantic models for every request and response.
- The engine in `apps/api/app/engine/` takes plain values and returns plain values. It never reads the database, the network, or the clock.
- Plot status comes only from the engine. The AI, the seed file, and the web never set a status.
- If a request is ambiguous, ask what it means before coding.

## Features

Built and verified locally (status and evidence per task in `docs/TODO.md`):

- Sign-in: one-tap demo roles and email (`/masuk`), role routing in `proxy.ts`.
- Exporter: command center with KPIs from `exporter_kpis()`, risk map, plot editor with check on save, CSV import, farmers and paper consent, review workspace with AI or template summary, evidence requests with WhatsApp link and Realtime, deliveries and lot builder with the EU guard, lot flow Sankey, dossier with TRACES GeoJSON and A4 print page, lot QR.
- Farmer (360 px): Kebunku, field update with GPS and photo, Setoran, Izin Data (grant and revoke), Pesan with Realtime.
- Public: landing page, `/metodologi` with live evaluation figures, `/l/[slug]` origin page without personal data.
- Hosted (Q-01): web https://kawit-omega.vercel.app on Vercel, API on Azure Container Apps (Malaysia West), Supabase in Singapore. Details in `docs/ARCHITECTURE.md` section 1.
- AI texts: Gemini `gemini-3.5-flash-lite` locally and hosted (A-01).
- Not done: the legal-basis RAG (A-02), the coffee signal (G-04), Sentry DSNs.

## Do Not

- Do not use npm or yarn. Use pnpm for Node and uv for Python.
- Do not add dependencies outside the stack table without asking. Vercel AI SDK, LangGraph, OpenTelemetry, Kubernetes, and Terraform are out of the stack until the team adds them.
- Do not expose `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `GEMINI_API_KEY`, or `DEMO_PASSWORD` to the browser. `DEMO_PASSWORD` is read only by the sign-in server action. Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL`, and `NEXT_PUBLIC_SENTRY_DSN` reach the browser.
- Do not let anonymous users read Supabase directly. Public lot data goes through `GET /public/lots/{public_slug}`.
- Do not send farmer names, phone numbers, or exact coordinates to Gemini or any model, Sentry, or logs, or show them on public pages.
- Do not let the AI produce or alter numbers or statuses.
- Do not call an external API in the main demo flow. Reference layers come from PostGIS and Supabase Storage.
- Do not create a table without row level security.
- Do not change a status threshold or rule without the team's approval and the `review-plot-status` procedure.
- Do not add model training or machine learning without the team's guidance.
- Do not commit `.env`, `.env.local`, raw raster downloads, or any file with real keys.
- Do not use website builders or page templates. The rulebook forbids them.

## Testing

All commands below work. Endpoint pytest cases and Playwright need local Supabase, the API, and the web dev server; endpoint tests skip without the Supabase env. The Playwright demo-flow test writes demo data, so it runs only with `E2E_ALLOW_WRITES=1` and the local `SUPABASE_SERVICE_ROLE_KEY`, and removes its rows afterwards.

```bash
pnpm --filter web lint
pnpm --filter web typecheck
pnpm --filter web test          # Vitest
pnpm --filter web test:e2e      # Playwright, installed Chrome
pnpm dlx supabase@3.4.0 test db # pgTAP
cd apps/api && uv run pytest
```

## Build

```bash
pnpm --filter web build
docker build -t kawit-api apps/api
```

A successful web build reports zero TypeScript errors. A successful API image starts and returns 200 on `GET /health`.

## Git Rules

After finishing code changes, summarize the result and provide Git commands in the response. The user runs `git add`, `git commit`, and `git push` themselves. Claude Code leaves staging, commits, and pushes to the user, including through other tools.

Provide the commands in this order, with values that match the task:

1. `git add -- <changed-file-path>`
2. `git diff --cached`
3. `git commit -m "<commit-message>"`
4. `git push origin main`
