# Workflow: Kawit

## Starting a Session

Read `CLAUDE.md`, then `docs/TODO.md`. Pick the first task that is Pending or In progress and whose dependencies in `docs/ARCHITECTURE.md` are Done. Read the related user stories in `docs/PRD.md` and, for UI work, `docs/DESIGN.md`.

## When to Proceed

- Work without asking on a task that is in `docs/ARCHITECTURE.md` and within the scope of `docs/PRD.md`.
- Choose implementation details (file names, component split, library usage within the stack) without asking, following `CLAUDE.md`.
- Write interface text in Indonesian without asking. Exporter screens use the trade words "kebun", "setoran", "lot", "bukti", "review". The farmer view uses short sentences with "kebun", "setoran", "izin", and "bukti".

## When to Ask

- A feature, page, or dependency is not in `docs/PRD.md` or the stack table in `docs/ARCHITECTURE.md`.
- A change would alter a frozen decision in `docs/BUSINESS.md`.
- A task would need model training or a machine learning model. The team gives guidance before any work starts.
- A status engine threshold, rule, or the analysis geometry method in `docs/ARCHITECTURE.md` section 4 would change.
- A requirement is ambiguous in a way that changes plot status, lot eligibility, consent, or what a public page shows.
- A step needs an account, a paid service, a secret, or a production change (deploys, migrations on the hosted project).
- A reference dataset would be used before its license check in K-05 is Done.

## Priority Rule

The demo flow in `docs/BUSINESS.md` section 15 comes first. When tasks compete, finish the path F-01, F-02, G-01, G-02, G-03, P-02, M-01, R-01, L-01, L-03 before polish tasks. Feature freeze is 14 December 2026. After that date, only bug fixes, deploys, and the video.

## Definition of Done

A task is Done when all of these hold:

1. Its completion criteria in `docs/ARCHITECTURE.md` are checked, and the related acceptance criteria in `docs/PRD.md` hold.
2. The applicable commands pass: `pnpm --filter web lint`, `pnpm --filter web typecheck`, `pnpm --filter web test`, `uv run pytest` in `apps/api`, and `pnpm --filter web build` for web changes.
3. Changes to `apps/api/app/engine/`, the plot check endpoint, or `lot_items_eu_guard` pass the `docs/skills/review-plot-status/SKILL.md` procedure.
4. UI changes are checked in a browser at 360 px for farmer and public screens and at 1280 px for exporter screens.
5. `docs/TODO.md` records the status and the verification result. Checks that could not run are written there as pending.

## Hand Off Git Commands

After code changes, summarize the work and give the user these commands with real values:

1. `git add -- <changed-files>`
2. `git diff --cached`
3. `git commit -m "<message>"`
4. `git push <remote> <branch>`

The user stages, commits, and pushes. The remote is `origin` (`https://github.com/veinsan/kawit.git`) and the branch is `main`.

## Keeping Documents Current

When an agreed decision changes, update the source document (`PRD.md` for scope, `ARCHITECTURE.md` for technical choices and steps, `DESIGN.md` for visual rules, `BUSINESS.md` for business decisions and sources) and any affected rows in `TODO.md` in the same change.
