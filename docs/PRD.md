# PRD: Kawit

> **Status** Draft for the Techcomfest 2027 build
> **Last updated** 2026-11-30
> **Submission deadline** 18 December 2026, 23:59 WIB

## 1. Problem Statement

Small specialty coffee exporters in Kabupaten Bandung must give EU buyers geolocation and deforestation evidence for every supplier plot from 30 December 2026. Their suppliers are hundreds of smallholders, and many farm shade coffee on Perhutani land that the JRC GFC2020 map can read as forest. Supplier data sits in spreadsheets and WhatsApp threads, so the exporter cannot tell which plots are proven, which flags are false alarms, and which deliveries can go into an EU lot. Exporters risk holding up containers or dropping legal agroforestry farmers. Sourced evidence for each claim is in `docs/BUSINESS.md` section 4.

## 2. Goals

- An exporter maps a plot and sees its status and the reason within one second of saving.
- An exporter resolves a BIRU or KUNING plot by requesting evidence from the farmer and recording a decision, with every step in the audit log.
- An EU lot accepts deliveries only from verified plots, and the exporter generates its GeoJSON and PDF dossier in one action.
- A farmer sees the plot status, sends evidence, and manages consent from a phone at 360 px.
- The judges can open the hosted app, sign in with a demo account in one tap, and complete the demo flow without errors.

Evaluation figures shown on `/metodologi`, each computed from the app's data and never typed in by hand:

- The status engine passes every hand-computed case in `docs/skills/review-plot-status/SKILL.md`.
- A desk measurement on the preprocessed layers for Kab. Bandung, such as the share of the forest estate inside the demo area that GFC2020 marks as forest. Pending: the Geo and Backend Lead picks the final measurements in task G-03.
- The measured p95 time of the plot check endpoint.

## 3. Target Users

- **Exporter (primary user):** owner or staff of a small green-bean export business. One account covers the exporter, reviewer, and field officer roles in the MVP. Persona: Raka Pradipta, hypothetical.
- **Farmer (secondary user):** smallholder who owns plots and grants consent. A group leader can operate the farmer view on the farmer's behalf. Persona: Pak Asep, hypothetical.
- **Buyer (passive user):** EU roaster who scans the QR code on a sack and opens the public origin page without signing in.
- **Judges:** Techcomfest 2027 judges who open the hosted app and the demo video.
- **Project owner:** the three-person team.
- **Builder:** the team with Claude Code, following `CLAUDE.md`.

## 4. User Stories

### Access

- **US-01** As a judge, I want one-tap demo sign-in as Eksportir, Petani, or Pembeli so that I can try every view without registering.
  - **Acceptance criteria:** The login page shows three demo buttons. Each opens its view with seeded data within three seconds. Demo data is labeled "Data contoh".
- **US-02** As an exporter, I want to sign in with email so that my supplier data is private.
  - **Acceptance criteria:** Email sign-in works through Supabase Auth. An exporter sees only farmers who granted consent to that exporter.
  - **Status (2026-12-03, team decision):** deferred for the competition build. `/masuk` shows only the one-tap demo roles, with no email or password form. Accounts still live in Supabase Auth and RLS still limits each exporter to consented farmers, so an email form can return after the competition.

### Exporter

- **US-03** As an exporter, I want a command center so that I see readiness at a glance.
  - **Acceptance criteria:** KPI cards show total plots, percent mapped, percent verified, verified EU-ready kilograms, and lots ready. A mini map shows plots by status color. A task queue lists plots to review, farmers without consent, and blocked lots. Every number matches a database query.
- **US-04** As an exporter, I want to import farmer groups, farmers, and plots from a CSV file so that I do not retype my spreadsheet.
  - **Acceptance criteria:** A CSV with the documented columns imports valid rows and lists rejected rows with the reason for each.
- **US-05** As an exporter, I want to draw a plot on the map or enter a point so that I record its geolocation.
  - **Acceptance criteria:** A plot of 4 ha or less saves as a point or polygon. A plot over 4 ha saves only as a polygon. Coordinates are stored with six decimal places. A self-intersecting polygon is rejected with the message "Batas kebun saling berpotongan".
- **US-06** As an exporter, I want each plot checked against forest data on save so that I know its risk.
  - **Acceptance criteria:** Saving a plot returns HIJAU, KUNING, MERAH, or BIRU with the measured forest 2020 area, loss after 2020 by year, forest-estate overlap, and the thresholds used. The result matches the engine rules in `docs/ARCHITECTURE.md`.
- **US-07** As an exporter, I want a risk map with layer toggles and a 2020 to 2025 time slider so that I see where and when tree cover changed.
  - **Acceptance criteria:** Layers for forest 2020, tree cover loss by year, forest estate, and plots toggle independently. Moving the slider shows loss up to the selected year. Clicking a plot opens a side panel with its status, reason, history, and farmer.
- **US-08** As a reviewer, I want a review workspace for KUNING, MERAH, and BIRU plots so that I decide with evidence.
  - **Acceptance criteria:** The workspace shows imagery before and after for the plot, the measured values, the evidence checklist for the status, farmer evidence received, and an AI summary whose numbers all come from the check result. The reviewer records Lolos, Lolos dengan catatan, Perlu verifikasi lapangan, or Ditolak with a reason. Each decision writes an audit log row.
- **US-09** As a reviewer, I want to request evidence from the farmer so that the farmer knows what to send.
  - **Acceptance criteria:** The request creates a notification in the farmer view and offers a WhatsApp share link with a prefilled message in plain Indonesian. Its status moves from Terkirim to Dijawab when the farmer responds.
- **US-10** As an exporter, I want to record deliveries and build lots so that EU lots contain only verified coffee.
  - **Acceptance criteria:** A delivery records farmer, plot, kilograms, price per kilogram, and date. Adding a delivery from a plot that is not verified to an EU lot is refused with the reason, and the app offers to add it to a regular lot. A lot flow diagram shows plots, groups, lots, and blocked deliveries.
- **US-11** As an exporter, I want a dossier per EU lot so that I can hand evidence to the importer.
  - **Acceptance criteria:** The dossier action produces a GeoJSON file that follows the TRACES GeoJSON description and a print-ready page listing plots, statuses, review decisions, data sources, and data limits, which the browser saves as PDF. The dossier is stored with the lot and listed in its history.

### Farmer

- **US-12** As a farmer, I want to see my plot status in one sentence so that I know whether my coffee can go to Europe.
  - **Acceptance criteria:** "Kebunku" shows one large card per plot with the status color, an icon, and one sentence in plain Indonesian.
- **US-13** As a farmer, I want to update my plot location and photos from the field so that my evidence is current.
  - **Acceptance criteria:** "Saya sedang di kebun" reads the phone's GPS, shows the accuracy, and uploads photos from the camera. The exporter sees the update in the review workspace.
- **US-14** As a farmer, I want to grant and revoke consent per exporter so that I control who sees my data.
  - **Acceptance criteria:** "Izin Data" lists exporters with Izinkan and Cabut buttons. After Cabut, that exporter no longer reads the farmer's personal data or plot geometry, verified by an RLS test.
- **US-15** As a farmer, I want to see my deliveries and prices so that I know what I sold and which deliveries went into EU lots.
  - **Acceptance criteria:** "Setoran" lists date, kilograms, price per kilogram, total, and an EU lot label where it applies.

### Buyer

- **US-16** As a buyer, I want to scan a QR code on a sack so that I see the coffee's origin.
  - **Acceptance criteria:** The public page shows the village, number of plots in the lot, verification status, and harvest date. It never shows farmer names, phone numbers, or exact coordinates.

### Judges

- **US-17** As a judge, I want a methodology page so that I see how statuses are computed and what the data cannot prove.
  - **Acceptance criteria:** `/metodologi` shows the thresholds, data sources with versions and licenses, the limits of each dataset, and the evaluation figures from section 2.

## 5. Functional Requirements

| ID | Requirement |
| --- | --- |
| FR-01 | The login page offers three demo sign-in buttons and email sign-in. |
| FR-02 | The app has three role views: exporter, farmer, and public buyer page. |
| FR-03 | The exporter imports farmer groups, farmers, and plots from CSV and sees rejected rows with reasons. |
| FR-04 | The exporter creates, edits, and deletes farmer groups, farmers, and plots. |
| FR-05 | Plot geometry follows EUDR rules: point or polygon up to 4 ha, polygon above 4 ha, WGS84, six decimal places, no self-intersection. |
| FR-06 | The API computes a plot status on every geometry change and stores the check result with its thresholds and data version. |
| FR-07 | The risk map shows plots and three reference layers with toggles, clustering, and a year slider from 2020 to 2025. |
| FR-08 | The review workspace shows check values, before and after imagery, the evidence checklist, farmer evidence, and the AI summary. |
| FR-09 | Review decisions and evidence requests write audit log rows with actor, action, entity, and time. |
| FR-10 | The farmer view shows plot cards, the field update flow, consent controls, deliveries, and notifications. |
| FR-11 | Evidence requests create farmer notifications and a WhatsApp share link built with `wa.me`. |
| FR-12 | The exporter records deliveries and assembles lots marked EU or Reguler. |
| FR-13 | An EU lot refuses deliveries from plots that are not verified, as defined in `docs/ARCHITECTURE.md`. |
| FR-14 | The lot view shows a flow diagram from plots to lots, with blocked deliveries in a separate color. |
| FR-15 | The dossier action produces a GeoJSON file and a print-ready dossier page for an EU lot, and stores the GeoJSON and the dossier snapshot. The exporter saves the page as PDF from the browser. |
| FR-16 | Each lot has a QR code that opens the public origin page. |
| FR-17 | The command center shows the KPI cards, mini map, and task queue. |
| FR-18 | The AI summary and the farmer message use numbers from the check result only and fall back to a template when the AI fails, times out after eight seconds, or returns a number not in the check result. |
| FR-19 | `/metodologi` shows thresholds, data sources, data limits, and evaluation figures. |
| FR-20 | The landing page explains the problem, the BIRU path, and links to the demo sign-in. |

## 6. Non-Functional Requirements

- **Language:** interface text is Indonesian. Farmer view text uses short sentences and the words "kebun", "setoran", "izin", and "bukti".
- **Responsive:** the farmer view and public page work from 360 px. Exporter screens work from 1280 px and stay usable at 768 px.
- **Performance:** the plot check endpoint answers in under one second at p95 for the seeded data. The public page scores 90 or more on Lighthouse mobile performance.
- **Stability:** the main demo flow calls no external API. All reference layers are preprocessed and stored in Supabase.
- **Security and privacy:** every table has row level security. Farmer names, phone numbers, and exact coordinates are never sent to OpenAI, Sentry, or logs, and never appear on public pages.
- **Accessibility:** text and status colors meet WCAG AA contrast. Status is never shown by color alone; each status also has a label and an icon.
- **Data units:** money is an integer number of rupiah. Weight is an integer number of grams in the database and is shown in kilograms. Area is hectares with four decimals.
- **Honesty:** every screen with a status shows that Kawit prepares evidence and the EU operator decides compliance. Demo data is labeled "Data contoh".

## 7. Scope

- **In scope:** demo and email sign-in, exporter command center, CSV import, plot registry with EUDR geometry rules, status engine with four statuses, risk map with toggles and year slider, review workspace with audit log and evidence requests, farmer view (Kebunku, field update, consent, deliveries, notifications), lot builder with EU blocking and flow diagram, GeoJSON and PDF dossier, QR public page, AI summary and farmer message with fallback, `/metodologi`, landing page, seed data for Kab. Bandung.
- **Out of scope:** regulatory chatbot and RAG, AI photo analysis, Sundanese interface, offline PWA, WhatsApp Business API, payments and billing, multiple exporter staff accounts with separate roles, phone OTP sign-in, regions outside Kab. Bandung, other commodities, native apps, model training.
- **Changes:** Record agreed changes to scope here.
  - 2026-12-04, after a UI review by a designer: US-16 now centres what a buyer asks for (the lot's weight, the coffee profile with variety, process, and altitude, the seller with a contact, and the origin by kecamatan with a map link); the plot verification shrinks to one card. Status labels on screen say what they mean (Lolos cek, Perlu bukti, Berisiko, Kawasan hutan) while the codes stay. Forms on the Petani and Lot pages open from one Tambah menu in dialogs.
  - 2026-12-04, at the user's request after a readability review against other competition entries: a demo tour on the demo exporter's dashboard (the demo story as a checklist ticked from the data), a demo-only switch between the demo exporter and the demo farmer without signing out, the review workspace as three steps, a glossary and plainer copy on the landing page, and the splash and audio limited to the landing with audio off by default. US-01 now also covers the tour: a judge can follow the demo story from the dashboard without reading the README.
