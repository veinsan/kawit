# Workflow: Buildify

## Starting a Session

Read `CLAUDE.md`, then `docs/TODO.md`. Pick the first task that is Pending or In progress and whose dependencies in `docs/ARCHITECTURE.md` are Done. Read the related user stories in `docs/PRD.md` and, for UI work, `docs/DESIGN.md`.

## When to Proceed

- Work without asking on a task that is in `docs/ARCHITECTURE.md` and within the scope of `docs/PRD.md`.
- Choose implementation details (file names, component split, library usage within the stack) without asking, following `CLAUDE.md`.
- Write interface text in Indonesian without asking. Keep it short and use the words a home seller uses ("pesanan", "modal", "untung", "rugi", "produksi").

## When to Ask

- A feature, page, or dependency is not in `docs/PRD.md` or the stack table in `docs/ARCHITECTURE.md`.
- A change would alter a frozen decision in `docs/BUSINESS.md`.
- A task would need model training or a machine learning model. The team gives guidance on training before any work starts.
- A requirement is ambiguous in a way that changes data, money calculations, or what buyers see.
- A step needs an account, a paid service, a secret, or a production change (deploys, database migrations on the hosted project).
- A decision engine threshold or formula in `docs/ARCHITECTURE.md` would change.

## Priority Rule

The pilots need the test page in production by 5 December 2026. When tasks compete, the path F-01 to Q-01 comes first. D-01 can run in parallel because it has no web dependency.

## Definition of Done

A task is Done when all of these hold:

1. Its completion criteria in `docs/ARCHITECTURE.md` are checked, and the related acceptance criteria in `docs/PRD.md` hold.
2. The applicable commands pass: `pnpm --filter web lint`, `pnpm --filter web typecheck`, `pnpm --filter web test`, `uv run pytest` in `apps/api`, and `pnpm --filter web build` for web changes.
3. Changes to `apps/api/app/engine/` pass the `docs/skills/review-decision-engine/SKILL.md` procedure.
4. UI changes are checked in a browser at 360 px and 1280 px.
5. `docs/TODO.md` records the status and the verification result. Checks that could not run are written there as pending.

## Hand Off Git Commands

After code changes, summarize the work and give the user these commands with real values:

1. `git add -- <changed-files>`
2. `git diff --cached`
3. `git commit -m "<message>"`
4. `git push <remote> <branch>`

The user stages, commits, and pushes. Mark the remote and branch as values to fill in while the repository has none.

## Keeping Documents Current

When an agreed decision changes, update the source document (`PRD.md` for scope, `ARCHITECTURE.md` for technical choices and steps, `DESIGN.md` for visual rules, `BUSINESS.md` for business decisions) and any affected rows in `TODO.md` in the same change.
