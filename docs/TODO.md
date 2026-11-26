# Project Tasks: Buildify

Status values: Pending, In progress, Blocked, Done.

## Milestones

Proposed dates, awaiting the team's confirmation.

| Milestone | Date | Tasks |
| --- | --- | --- |
| Test page live in production | 5 December 2026 | F-01 to F-04, E-01, E-02, T-01 to T-05, Q-01 |
| Pilots running | 6 to 12 December 2026 | G-02, G-03 |
| Decision report complete | 12 December 2026 | D-01 to D-06, F-05, L-01 |
| Quality and video | 13 to 17 December 2026 | Q-02 to Q-06, G-04, G-05 |
| Submission | 18 December 2026, 23:59 WIB | G-06 |

## Build Tasks

| ID | Task | Status | Next step or verification |
| --- | --- | --- | --- |
| F-01 | Monorepo scaffold | Pending | Create `apps/web`, `apps/api`, `supabase/`. |
| F-02 | Schema, RLS, seed | Pending | Waits for F-01. |
| F-03 | Design tokens and app shell | Pending | Waits for F-01. |
| F-04 | Email sign-in | Pending | Waits for F-02. |
| E-01 | Products and cost lines | Pending | Waits for F-03 and F-04. |
| E-02 | Experiment builder and publish | Pending | Waits for E-01. |
| T-01 | Public test page and visits | Pending | Waits for E-02. |
| T-02 | Reservation endpoint and form | Pending | Waits for T-01. |
| T-03 | Share tools | Pending | Waits for T-01. |
| T-04 | Live dashboard | Pending | Waits for T-02. |
| T-05 | Order status management | Pending | Waits for T-04. |
| Q-01 | Production deploy | Pending | Waits for T-05. Needs Vercel, Azure, and Supabase accounts. |
| D-01 | Decision engine with pytest | Pending | Can start after F-01, in parallel with the web tasks. |
| D-02 | Decision endpoint | Pending | Waits for D-01 and F-02. |
| D-03 | Decision report UI | Pending | Waits for D-02. |
| D-04 | AI draft and explanation | Pending | Waits for D-02 and E-02. Needs `OPENAI_API_KEY` and a model choice. |
| D-05 | Outcome recording | Pending | Waits for D-03. |
| D-06 | Simulation benchmark and methodology page | Pending | Waits for D-01. Needs confirmed parameter ranges. |
| F-05 | Demo session | Pending | Waits for F-02 and D-03. |
| L-01 | Landing page | Pending | Waits for F-03. |
| Q-02 | CI workflow | Pending | Waits for F-01. |
| Q-03 | Playwright main flow | Pending | Waits for D-03. |
| Q-04 | Sentry | Pending | Waits for Q-01. |
| Q-05 | Turnstile | Pending | Only if spam orders appear. |
| Q-06 | Pre-submission check | Pending | Waits for all build tasks. |

## Competition Tasks

| ID | Task | Status | Next step or verification |
| --- | --- | --- | --- |
| G-00 | Eligibility and originality of the MK3017 work | Done | The team confirmed it. |
| G-01 | Register the team (wave II closes 17 December 2026, Rp85.000) | Pending | Team registers on techcomfest.ukmpcc.org. |
| G-02 | Recruit 2 to 3 Bandung home bakeries for pilots | Pending | Team contacts sellers from its own network. |
| G-03 | Run pilot experiments on production | Pending | Waits for Q-01 and G-02. |
| G-04 | Verify the BPS figure and competitor list | Pending | See `BUSINESS.md`, Pending Verification. |
| G-05 | Demo video: script, recording, upload to Google Drive with viewer access | Pending | Waits for D-03 and G-03. |
| G-06 | Submit video link, hosted web link, and GitHub link | Pending | Deadline 18 December 2026, 23:59 WIB. |
