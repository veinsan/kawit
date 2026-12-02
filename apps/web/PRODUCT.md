# Product

<!-- impeccable:product-schema 1 -->

The full record lives in `docs/PRD.md` (scope, stories), `docs/BUSINESS.md` (frozen decisions, sources, demo story), and `docs/ARCHITECTURE.md`. This file keeps only what design work needs.

## Platform

web

## Users

- **Exporter (primary):** owner or staff of a small green-bean export business in Kabupaten Bandung, working at a desk on a laptop (1280 px). One account covers exporter, reviewer, and field officer. Job: prove every plot behind an EU lot is deforestation-free before the EUDR deadline. Persona Raka Pradipta, hypothetical.
- **Farmer (secondary):** smallholder on a phone (360 px), often outdoors in daylight, sometimes helped by a group leader. Job: see plot status, send evidence, control consent. Persona Pak Asep, hypothetical.
- **Buyer (passive):** EU roaster who scans the QR on a sack and opens the public origin page without signing in.
- **Judges:** Techcomfest 2027 judges who open the hosted app and try every role through one-tap demo accounts.

## Product Purpose

Kawit checks each supplier plot against preprocessed satellite forest data, routes shade-grown coffee on Perhutani forest land through an evidence path (status BIRU), blocks unverified deliveries from EU lots, and exports an EUDR dossier per lot. Success is verified EU-ready kilograms.

## Positioning

Global forest maps read shade trees over coffee as forest. Kawit is the only tool here that treats that false alarm as an evidence path instead of a rejection, so legitimate agroforestry farmers stay in EU lots.

## Operating Context

Exporter: map plots, import CSV, check on save, review flagged plots with farmer evidence and an AI summary, request evidence over WhatsApp, record deliveries, build lots under the EU guard, export TRACES GeoJSON and a printed dossier. Farmer: Kebunku, Setoran, Izin Data, Pesan. Buyer: `/l/[slug]`. Judges: landing page, `/masuk`, `/metodologi`.

## Capabilities and Constraints

- Plot status (HIJAU, KUNING, MERAH, BIRU) comes only from the engine and always shows as color, label, and icon together. Red, yellow, green, and blue carry status meaning on exporter screens.
- Interface text is Indonesian. Money in rupiah, weight in grams, area in hectares, formatted by `lib/format.ts`.
- Public pages never show farmer names, phone numbers, or exact coordinates.
- No website builders or page templates (competition rule). No new dependencies outside the stack without asking.
- Feature freeze 14 December 2026; submission 18 December 2026.

## Brand Commitments

- Name Kawit, Sundanese script ᮊᮝᮤᮒ᮪ (decorative only, never replaces Latin text). Tagline *Unggal siki aya kawitna.*
- Visual direction pinned by the team on 2 December 2026: clean, modern, light liquid glass; full glass on the landing and sign-in pages, thin glass on working screens where tables and forms stay solid. Generated assets (Figma AI, 3D allowed) are welcome.

## Evidence on Hand

Sourced facts S1 to S17 in `docs/BUSINESS.md`; live evaluation figures on `/metodologi`. Demo data is seeded and labeled "Data contoh". There are no customers, testimonials, or traction; do not invent any. Pricing is a hypothesis.

## Product Principles

1. A false alarm is a path, not a verdict.
2. Every number traces to a query or a source ID.
3. The farmer owns the data and always sees one plain sentence.
4. Judges reach every role in one tap.

## Accessibility & Inclusion

WCAG AA contrast, keyboard focus, `prefers-reduced-motion`. Farmer screens: large type, at most four actions, targets of 56 px, readable in sunlight.
