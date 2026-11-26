# CLAUDE.md: Buildify

Buildify is a web app for home bakery, dessert, and snack owners in Bandung. An owner publishes a test page for a new product, collects real reservations from WhatsApp and Instagram buyers, and gets a recommended batch size with expected profit and probability of loss. It is the team's entry for the Techcomfest 2027 Web Application Competition, due 18 December 2026, 23:59 WIB.

## Documents

| File | Use it for |
| --- | --- |
| `docs/PRD.md` | Scope, user stories, acceptance criteria |
| `docs/BUSINESS.md` | Frozen business decisions for copy and pitch |
| `docs/ARCHITECTURE.md` | Stack, data model, API, decision engine spec, implementation steps |
| `docs/DESIGN.md` | Design tokens and visual rules |
| `docs/TODO.md` | Task status |
| `docs/WORKFLOW.md` | When to proceed, when to ask, definition of done |
| `docs/skills/review-decision-engine/SKILL.md` | Review procedure for engine changes |

## Tech Stack

| Tool | Version or role |
| --- | --- |
| Next.js | App Router, in `apps/web`. Version pinned in `package.json` at F-01. |
| TypeScript | Strict mode |
| Tailwind CSS and shadcn/ui | Styling and base components |
| Recharts | Charts |
| supabase-js and `@supabase/ssr` | Owner data access, auth, Realtime |
| FastAPI | API in `apps/api`, Python 3.12 |
| NumPy | Decision engine simulation |
| OpenAI Python SDK | AI draft and explanation, model from `OPENAI_MODEL` |
| Supabase | Postgres, Auth, Realtime, Storage |
| pnpm | Node package manager and script runner |
| uv | Python package manager and runner |
| Vitest, Playwright, pytest | Tests |
| Sentry | Error and performance monitoring |
| Vercel and Azure Container Apps | Web and API hosting |

## Design System

Tokens live in the YAML frontmatter of `docs/DESIGN.md`. `apps/web/tailwind.config.ts` (or the Tailwind v4 theme in `apps/web/app/globals.css`) mirrors them. When a token changes, update `docs/DESIGN.md` and the Tailwind theme in the same change.

## Project Structure

Planned layout, created in F-01:

```text
apps/
  web/                    # Next.js app
    app/
      (public)/           # Landing page, /metodologi
      (owner)/            # Signed-in owner screens: products, experiments, dashboard, decision
      t/[slug]/           # Public test page for buyers
    components/           # Shared UI components
    lib/                  # Supabase clients, API client, formatters
    middleware.ts         # Visitor ID cookie and auth session refresh
  api/                    # FastAPI service
    app/
      engine/             # Pure decision engine, no I/O
      routes/             # Endpoint modules
      ai/                 # OpenAI prompts, number check, template fallback
      db.py               # Postgres access
    benchmark/            # Simulation benchmark script and results.json
    tests/
    Dockerfile
supabase/
  migrations/             # Schema and RLS policies
  seed.sql                # Demo data
docs/                     # Project documents
.github/workflows/        # CI and API deploy
```

## Code Conventions

- TypeScript strict, no `any`. Functional React components with typed props.
- Use the `@/` import alias for `apps/web`.
- Server components by default. Add `"use client"` only for interactive parts.
- Money is an integer number of rupiah everywhere. Format it with one helper in `apps/web/lib/format.ts` as `Rp29.000`.
- Interface text is Indonesian. Code, comments, and documents are English.
- Python uses type hints and Pydantic models for every request and response.
- The engine in `apps/api/app/engine/` takes plain values and returns plain values. It never reads the database, the network, or the clock.
- If a request is ambiguous, ask what it means before coding.

## Features

None built yet. Planned features are listed in `docs/PRD.md` and tracked in `docs/TODO.md`.

## Do Not

- Do not use npm or yarn. Use pnpm for Node and uv for Python.
- Do not add dependencies outside the stack table without asking.
- Do not expose `SUPABASE_SERVICE_ROLE_KEY` or `OPENAI_API_KEY` to the web app. Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_API_URL` reach the browser.
- Do not let anonymous buyers write to Supabase directly. Buyer writes go through `/public/*` in the API.
- Do not send buyer names or WhatsApp numbers to OpenAI, Sentry, or logs.
- Do not let the AI produce or alter numbers. Numbers come from the engine.
- Do not create a table without row level security.
- Do not add model training or machine learning without the team's guidance.
- Do not commit `.env`, `.env.local`, or any file with real keys.

## Testing

Planned commands, available after F-01 and Q-02:

```bash
pnpm --filter web lint
pnpm --filter web typecheck
pnpm --filter web test          # Vitest
pnpm --filter web test:e2e      # Playwright
cd apps/api && uv run pytest
```

## Build

```bash
pnpm --filter web build
docker build -t buildify-api apps/api
```

A successful web build reports zero TypeScript errors. A successful API image starts and returns 200 on `GET /health`.

## Git Rules

After finishing code changes, summarize the result and provide Git commands in the response. The user runs `git add`, `git commit`, and `git push` themselves. Claude Code leaves staging, commits, and pushes to the user, including through other tools.

Provide the commands in this order, with values that match the task:

1. `git add -- <changed-file-path>`
2. `git diff --cached`
3. `git commit -m "<commit-message>"`
4. `git push <remote> <branch>`

The repository is not initialized yet. Mark the remote and branch as values for the user to fill in until it is.
