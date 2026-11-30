---
version: alpha
name: Kawit
description: Dense, map-first exporter screens and a large-type farmer view on one palette of coffee leaf green and daluang paper cream, where plot status always shows as color, label, and icon together.
colors:
  primary: "#1F4D3A"
  primary-hover: "#173B2C"
  primary-soft: "#E4EEE8"
  on-primary: "#FFFFFF"
  accent-gold: "#B8892B"
  brand-cherry: "#8E1F24"
  ink: "#1E1B16"
  muted: "#6B6358"
  background: "#F6F0E4"
  surface: "#FFFFFF"
  border: "#E4DACB"
  focus: "#1F5FAD"
  status-hijau: "#1E7A46"
  status-hijau-soft: "#E3F2E8"
  status-kuning: "#8A5A00"
  status-kuning-soft: "#FDF1D6"
  status-merah: "#B3261E"
  status-merah-soft: "#FBE4E2"
  status-biru: "#1F5FAD"
  status-biru-soft: "#E2ECF8"
  map-forest2020: "#2F6B4F"
  map-loss: "#A21CAF"
  map-estate: "#1F5FAD"
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.2
  h1:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.25
  h2:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.4
  metric:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.75rem
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: tabular-nums
  farmer-title:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.25
  farmer-body:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.5
  aksara:
    fontFamily: Noto Sans Sundanese
    fontSize: 1.5rem
    fontWeight: 400
    lineHeight: 1.3
rounded:
  sm: 6px
  md: 10px
  lg: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: 12px 16px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-farmer:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.lg}"
    minHeight: 56px
    typography: "{typography.farmer-body}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  kpi-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
    valueTypography: "{typography.metric}"
  status-badge-hijau:
    backgroundColor: "{colors.status-hijau-soft}"
    textColor: "{colors.status-hijau}"
    rounded: "{rounded.full}"
  status-badge-kuning:
    backgroundColor: "{colors.status-kuning-soft}"
    textColor: "{colors.status-kuning}"
    rounded: "{rounded.full}"
  status-badge-merah:
    backgroundColor: "{colors.status-merah-soft}"
    textColor: "{colors.status-merah}"
    rounded: "{rounded.full}"
  status-badge-biru:
    backgroundColor: "{colors.status-biru-soft}"
    textColor: "{colors.status-biru}"
    rounded: "{rounded.full}"
  farmer-status-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
    typography: "{typography.farmer-title}"
  side-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    width: 400px
---

## Overview

Kawit has two experiences on one system. Exporter screens are dense and map-first, built for a desk at 1280 px. The farmer view is a large-type phone screen at 360 px with at most four actions. Both use the same palette, fonts, and status system. All values in this file are proposals awaiting the Frontend and UI/UX Lead's confirmation.

## Colors

- `{colors.primary}` for primary buttons, active navigation, and links.
- `{colors.background}` for page backgrounds, the daluang paper tone. `{colors.surface}` for cards and panels.
- `{colors.ink}` for text and `{colors.muted}` for secondary text. Both meet WCAG AA on `{colors.background}` and `{colors.surface}`.
- `{colors.accent-gold}` is decorative only: the aksara watermark, the logo, and illustration lines. It fails AA contrast for text, so it never carries text or meaning.
- `{colors.brand-cherry}` appears only in the logo. Red in the interface always means MERAH.
- Status colors: `status-*` for text, icons, and outlines, `status-*-soft` for badge and card backgrounds. Each pair meets AA.
- Map layers: `{colors.map-forest2020}` fill at 35% opacity, `{colors.map-loss}` fill at 70% opacity, `{colors.map-estate}` as a dashed outline with no fill. Plots use their status color as outline and the soft status color as fill.
- `{colors.focus}` for the keyboard focus ring.

## Typography

Use Plus Jakarta Sans throughout, self-hosted through `next/font`. Apply `metric` with tabular numbers to every KPI, area, weight, and price. Exporter screens use `body` at 15 px. The farmer view uses `farmer-title` and `farmer-body` only. Noto Sans Sundanese renders aksara in the logo, loading animation, empty states, and the dossier watermark; aksara never replaces Latin text that a user must read.

## Layout

- Exporter screens: a left navigation rail of 240 px, a content area, and `side-panel` at 400 px on map and review screens. Use a 12-column grid with `{spacing.lg}` gutters.
- Farmer view: a single column with `{spacing.md}` page padding and `{spacing.lg}` between cards. A bottom navigation bar holds Kebunku, Setoran, Izin Data, and Pesan.
- Public origin page: a single column, max width 480 px.
- Dossier print page: A4 portrait with 15 mm margins.

## Elevation & Depth

Surfaces are flat with a 1 px `{colors.border}` border. Shadows appear only on the map side panel, dropdowns, and modals, using one shadow of 0 4px 16px at 12% black.

## Shapes

`{rounded.md}` for cards, buttons, and inputs on exporter screens. `{rounded.lg}` for farmer cards and buttons. `{rounded.full}` for status badges and avatars.

## Components

- `button-primary` is the single primary action per screen. `button-primary-hover` darkens it.
- `button-farmer` is at least 56 px high and spans the full width.
- `kpi-card` shows a label in `small`, the value in `metric`, and an optional sparkline.
- `status-badge-*` always shows an icon and the label HIJAU, KUNING, MERAH, or BIRU. Icons: check for HIJAU, eye for KUNING, alert for MERAH, tree for BIRU.
- `farmer-status-card` shows the status icon at 48 px, the label, and one plain sentence.
- `side-panel` slides in from the right on plot click and closes with Escape.

## Do's and Don'ts

- **Do** show status as color, label, and icon together.
- **Do** label demo data "Data contoh" and sample reference layers on the map legend.
- **Do** use token references so each value has one source. Add a token here before using a new color.
- **Don't** use red, yellow, green, or blue outside the status system on exporter screens.
- **Don't** put more than four actions on a farmer screen.
- **Don't** show farmer names or exact coordinates on the public origin page.
