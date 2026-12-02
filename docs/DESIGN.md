---
version: alpha
name: Kawit
description: Light liquid glass over a misty highland coffee landscape; full glass on public pages, thin near-opaque glass on working screens, and plot status always shown as color, label, and icon together.
colors:
  primary: "#0F3B2E"
  primary-hover: "#0A2B21"
  primary-soft: "#E3EEE8"
  on-primary: "#FFFFFF"
  accent-gold: "#B8892B"
  brand-cherry: "#8E1F24"
  ink: "#0E1F18"
  muted: "#4D5D55"
  background: "#EDF2EF"
  surface: "#FFFFFF"
  border: "#D9E3DE"
  sage: "#8FB5A0"
  mist: "#DDEEF6"
  sky: "#EEF5F6"
  primary-light: "#1F5E49"
  primary-light-hover: "#24694F"
  glass: "#FFFFFFA3"
  glass-strong: "#FFFFFFD9"
  glass-edge: "#FFFFFFB3"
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
  title:
    fontFamily: Funnel Display
    fontSize: clamp(2.25rem, 1.4rem + 2.8vw, 3.75rem)
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -0.03em
  hero:
    fontFamily: Funnel Display
    fontSize: clamp(2.75rem, 1.6rem + 4.4vw, 5rem)
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: -0.035em
  display:
    fontFamily: Funnel Display
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.025em
  h1:
    fontFamily: Funnel Display
    fontSize: 1.625rem
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
  h2:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.3
  lead:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: ss01
  small:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.4
  metric:
    fontFamily: Plus Jakarta Sans
    fontSize: 2rem
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: -0.02em
    fontFeature: tnum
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
  sm: 10px
  md: 14px
  lg: 22px
  xl: 28px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  2xl: 72px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    padding: 0 18px
    height: 44px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    padding: 0 18px
    height: 44px
  button-ghost:
    textColor: "{colors.muted}"
    rounded: "{rounded.full}"
    padding: 0 18px
    height: 44px
  button-ghost-hover:
    textColor: "{colors.ink}"
  button-farmer:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    typography: "{typography.farmer-body}"
    height: 56px
    width: 100%
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 0 12px
    height: 44px
  glass:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
  glass-strong:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.ink}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  kpi-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.metric}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  status-badge-hijau:
    backgroundColor: "{colors.status-hijau-soft}"
    textColor: "{colors.status-hijau}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: 4px 8px
  status-badge-kuning:
    backgroundColor: "{colors.status-kuning-soft}"
    textColor: "{colors.status-kuning}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: 4px 8px
  status-badge-merah:
    backgroundColor: "{colors.status-merah-soft}"
    textColor: "{colors.status-merah}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: 4px 8px
  status-badge-biru:
    backgroundColor: "{colors.status-biru-soft}"
    textColor: "{colors.status-biru}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: 4px 8px
  filter-chip:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.muted}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: 0 16px
    height: 36px
  filter-chip-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  farmer-status-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.farmer-title}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  side-panel:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
    width: 400px
  farmer-nav-item:
    textColor: "{colors.muted}"
    rounded: "{rounded.lg}"
    height: 60px
  farmer-nav-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
---

# Design System: Kawit

## Overview

**Creative North Star: "The Satellite Lens"**

Kawit lays clear glass readings over real highland coffee. Under every screen sits the same ground: a misty West Java hillside of coffee under shade trees, blurred down to light and color. Glass panels float on that ground the way a satellite reading floats over a plot, so a reading is something you can look through and question. This is how the product makes its core point visible: shade coffee that a forest map reads as forest is a reading, not a verdict.

The system runs at two densities on one palette. Public pages (landing, `/masuk`) use full glass: the landing opens on an illustrated clay diorama map of the demo highlands with glass pins, a swipeable tour of four plot dioramas and their lot, frosted pill navigation, and soft clay 3D objects for steps and roles. Working screens (exporter desk at 1280 px, farmer phone at 360 px) use thin glass: a frosted shell and rail, and near-opaque white cards so tables, forms, and numbers read as on paper. Exporter screens stay dense and map-first; the farmer view is large type with at most four actions.

The palette and fonts are proposals that still await the Frontend Lead's confirmation. The status system, the farmer view rules, and the privacy and print rules below are settled.

**Key Characteristics:**
- One blurred highland photograph as the fixed ground behind every surface.
- Frosted white glass with a light-catching top edge and deep, soft, green-tinted shadows.
- Pill controls everywhere; 14 to 28 px radii on containers.
- Funnel Display for the display voice, Plus Jakarta Sans for UI and tabular numbers.
- Status is always color, label, and icon, and status hues mean status only.
- Motion is a short blur-and-lift: readings condense onto the landscape, working pages settle in.

## Colors

Evergreen ink on misty pale green and sky white, with sage from the landscape and four status hues held back for status alone.

### Primary
- **Evergreen** (`primary`): primary buttons, the active farmer nav item, links, the step numerals, and avatars. Primary buttons run a vertical gradient from **Lit Evergreen** (`primary-light`) at the top to Evergreen at 55%, so the pill reads as lit from above; hover shifts to `primary-light-hover` over `primary-hover`.
- **Evergreen Mist** (`primary-soft`): soft tint for primary-related backgrounds.

### Secondary
- **Sage** (`sage`): landscape accent. The step track gradient on the landing page and the text selection color (sage at 45%).
- **Mist Blue** (`mist`) and **Sky White** (`sky`): the hero mist gradient behind the headline and the cool end of decorative gradients.

### Tertiary
- **Kawung Gold** (`accent-gold`): decorative only. The aksara mark in the logo and on `/masuk`. It fails AA for text, so it never carries text or meaning.
- **Cherry** (`brand-cherry`): logo only. Red in the interface always means MERAH.

### Neutral
- **Forest Ink** (`ink`): text. **Moss Grey** (`muted`): secondary text, ghost buttons, idle nav items. Both meet WCAG AA on `background` and `surface`.
- **Highland Mist** (`background`): the page tone under the blurred ground and its fallback while the image loads.
- **Paper White** (`surface`): fields, the dossier print page, and the base of cards (cards render it at 90% opacity).
- **Hairline** (`border`): dividers inside cards, field strokes, the footer rule.
- **Glass** (`glass`, white at 64%), **Strong Glass** (`glass-strong`, white at 85%), **Glass Edge** (`glass-edge`, white at 70%): the three glass fills and the 1 px rim on every glass surface.
- **Focus Blue** (`focus`): the 2 px keyboard focus ring, offset 2 px.

### Status
- `status-*` for text, icons, and outlines; `status-*-soft` for badge, chip, and pin backgrounds. Each pair meets AA. Icons: check for HIJAU, eye for KUNING, alert for MERAH, tree for BIRU.

### Map layers
- `map-forest2020` fill at 35% opacity, `map-loss` fill at 70% opacity, `map-estate` as a 2.5 px dashed outline with no fill. Plots use their status color as outline and as a 25% fill. The legend repeats each swatch.

### Named Rules
**The Status-Only Hue Rule.** On exporter screens, red, yellow, green, and blue appear only as plot status (and the map layers above). Everything else is evergreen, ink, sage, or glass.

**The Three Signals Rule.** A status is never shown by color alone. Color, the label HIJAU, KUNING, MERAH, or BIRU, and its icon travel together, all from `components/status-badge.tsx`.

**The Gold Is Ornament Rule.** Kawung Gold and Cherry never carry text a user must read, a state, or an action.

## Typography

**Display Font:** Funnel Display (with Plus Jakarta Sans, then ui-sans-serif)
**Body Font:** Plus Jakarta Sans (with ui-sans-serif, system-ui), stylistic set ss01 on
**Aksara Font:** Noto Sans Sundanese, decorative only

**Character:** Funnel Display gives headlines a tight, slightly engineered voice with negative tracking; Plus Jakarta Sans keeps every working surface friendly, legible, and numeric. All three are self-hosted through `next/font`.

### Hierarchy
- **Title** (600, clamp 2.25rem to 3.75rem, 1.05, -0.03em): the landing tour headline (one line on desktop) and the `/masuk` statement.
- **Hero** (600, clamp 2.75rem to 5rem, 1.02, -0.035em): reserved for a full-bleed headline; not used since the tour replaced the photo hero.
- **Display** (600, 2.25rem, 1.1, -0.025em): section headings on public pages and the `/masuk` title.
- **H1** (600, 1.625rem, 1.2, -0.02em): page titles on working screens and the wordmark. Every `h1` uses Funnel Display by default.
- **H2** (600, 1.125rem, 1.3): card and section titles, step titles.
- **Lead** (400, 1.0625rem, 1.55): the one intro paragraph under the hero, max 54ch.
- **Body** (400, 0.9375rem, 1.5): exporter screens.
- **Small** (400, 0.8125rem, 1.4): labels, notes, badges, table meta. The most used size.
- **Metric** (400, 2rem, 1.05, -0.02em, tabular): every KPI, area, weight, and price. On the landing facts it takes Funnel Display at 600 in evergreen.
- **Farmer title** (700, 1.5rem, 1.25) and **Farmer body** (400, 1.125rem, 1.5): the only sizes in the farmer view.
- **Aksara** (400, 1.5rem, 1.3): the logo mark, loading, empty states, the dossier watermark.

### Named Rules
**The Tabular Numbers Rule.** Money, weight, area, counts, and percentages always set tabular numerals, formatted by `lib/format.ts`.

**The Aksara Is Ornament Rule.** Sundanese script is `aria-hidden` decoration and never replaces Latin text a user must read.

**The Plain Labels Rule.** Headings carry the content directly. There are no uppercase tracked labels above headings.

## Layout

- **Public pages:** content in a 1120 px column with 16 px side padding; framed bands (BIRU path, demo) widen to 1152 px. The landing tour is full-bleed on a mist-to-mint gradient, at least 640 px tall and fixed at `min(100svh, 980px)` from `lg` up. Section rhythm is `2xl` (72 px) vertical, `xl` (40 px) between blocks. Map pins sit on the map by percentage; on phones they show only their status icon and the map overflows the width a little.
- **`/masuk`:** two columns from `lg` (landscape panel 1.1fr, form 1fr) inside a 1200 px frame; the landscape panel hides on smaller screens.
- **Exporter screens:** a floating glass rail of 248 px, inset 16 px from the viewport and full height, beside the content area. Below `lg` the rail becomes a sticky top bar with horizontally scrolling nav. The map side panel is 400 px, floating 8 px inside the map's right edge.
- **Farmer view:** one column, max 480 px, `md` page padding, `lg` between cards. A floating glass bottom bar holds exactly four items (Kebunku, Setoran, Izin Data, Pesan) with 60 px targets; the page reserves 120 px at the bottom for it. Designed and tested at 360 px.
- **Public origin page (`/l/[slug]`):** a single column, max width 480 px.
- **Dossier print page:** A4 portrait with 15 mm margins; the blurred ground is removed and status colors print exactly.

## Elevation & Depth

Depth is glass over a photograph. A fixed layer behind the page holds the highland image (`/assets/ambient.webp`, a 96 px blur upscaled) under a white radial highlight at top right and a mist gradient, so every surface above it frosts real light and color. Glass surfaces blur and saturate what is behind them, carry a 1 px white rim, and cast long, soft, green-black shadows; the `liquid` treatment adds a light-catching gradient rim and a sheen from the top left.

### Shadow Vocabulary
- **Glass** (`inset 0 1px 0 rgb(255 255 255 / 0.9), inset 0 -1px 0 rgb(14 31 24 / 0.04), 0 18px 40px -18px rgb(14 31 24 / 0.28), 0 2px 6px -2px rgb(14 31 24 / 0.08)`): every glass and strong glass surface, MapLibre controls.
- **Card** (`inset 0 1px 0 rgb(255 255 255 / 0.9), 0 12px 32px -20px rgb(14 31 24 / 0.22), 0 1px 3px rgb(14 31 24 / 0.05)`): working-screen cards and framed public bands.
- **Primary lift** (`0 8px 18px -8px rgb(15 59 46 / 0.6)` with inner highlights): primary buttons and the active farmer nav item.

### Named Rules
**The Two Glass Weights Rule.** Full glass (blur 22 to 28 px) belongs to public pages, the shell, overlays, and the map side panel. Working content sits in cards at 90% white with a 14 px blur, so tables and numbers read as on paper.

**The Ground Is One Photo Rule.** The ambient ground is the same blurred highland image on every screen. Screens do not add their own backgrounds.

## Shapes

Soft and pill-shaped. Every button, chip, nav item, badge, and the landing navigation is a full pill (9999px). Containers step up with their weight: fields at 14 px (`md`), cards, tiles, and the side panel at 22 px (`lg`), the exporter rail, farmer bottom bar, and framed public bands at 28 px (`xl`). Step and role objects sit in circular glass frames. Strokes are 1 px; there are no hard edges or offset shadows.

## Components

### Buttons
Pill-shaped and lit from above.
- **Shape:** full pill, 44 px default height via a height variable (36 to 56 px), 18 px side padding, 600 weight, 8 px icon gap.
- **Primary:** evergreen gradient with an inner top highlight and a soft green lift. One per screen.
- **Secondary:** strong white glass with a faint evergreen inner stroke and evergreen text.
- **Ghost:** muted text, no fill; hover turns ink over a 6% evergreen tint. Used in navigation and for sign-out.
- **States:** press scales to 0.98; disabled and `aria-disabled` drop to 55% opacity. Transitions run 160 ms on the expo-out curve.
- **Farmer:** full width, 56 px high, farmer body size.

### Chips
- **Filter chips:** 36 px pills in small semibold. "Semua" is evergreen when active; status chips use their status text color, and when active take the soft status fill with a 1.5 px inset ring in the status color. Idle chips are white at 70%.

### Status Badge
- Soft status fill, status text, small semibold label, 14 px icon, full pill. The only source of status color, label, and icon. `farmer-status-card` shows the icon at 48 px, the label, and one plain sentence.

### Cards / Containers
- **Card:** 22 px corners, white at 90% with a 14 px blur, glass-edge rim, card shadow; internal padding `md` to `lg`. Dividers inside use `border`.
- **KPI card:** a small muted label, the value in Metric, a small muted note.

### Inputs / Fields
- Paper white, 1 px hairline stroke, 14 px corners, 44 px high, 12 px side padding.
- **Hover:** stroke darkens to evergreen at 30%. **Focus:** evergreen stroke with a 4 px evergreen halo at 12%.

### Navigation
- **Landing nav:** a fixed liquid-glass pill, max 1120 px, logo left, ghost links and one primary Masuk right.
- **Exporter rail:** glass panel, pill nav items in muted medium; hover goes white at 70%; active is solid white with evergreen text and a soft lift.
- **Farmer bottom bar:** strong glass, four equal columns, 60 px items with 24 px icons over the label; active is solid evergreen.

### Plot Reading (signature)
A liquid-glass pill pinned to a plot: a pulsing status dot, a 32 px soft status disc with the icon, the plot name with its status label, and one short note. Readings condense onto the landscape in sequence. Every pinned sample is labelled "Data contoh".

### Demo Role Tile
A liquid-glass tile at 22 px corners with a 64 px clay object, the role verb and name, a muted note, and an arrow; hover lifts 2 px and brightens the glass.

### Map Controls
MapLibre's attribution renders as a strong-glass pill (14 px corners when expanded); control groups take 14 px corners and the glass shadow.

### Landing Tour (`app/(public)/jelajah.tsx`)
- **Map view:** title, lead, Masuk and Mulai jelajah, then the diorama map (`jelajah-map.webp`) feathered into the ground by a radial mask. Five glass pins: four plots (status icon, name from `md`) and the lot. The map drifts up to 16 px with the pointer through `transform` only.
- **Plot slides:** a carousel of five slides (four plots, then Lot EU-2026-01). Each slide pairs a diorama with the plot name in Funnel Display caps, its area and "Data contoh", a status badge, and two glass rows: what the satellite reads, what Kawit does. The KUNING slide carries the satellite lens labelled "Ilustrasi". The lot slide lists each plot's outcome and the demo calls to action.
- **Lot card:** the progress card bottom-left counts plots visited and fills one status-colored segment per plot; it opens the lot slide.
- **Controls:** back to the map, previous/next, dots, arrow keys, Escape, and drag or swipe. Rules in `lib/carousel.ts`: a drag over 22% of the width or a flick over 0.45 px/ms moves one slide; past either end the slide follows with rubber-band resistance; release settles on the spring curve.

### Motion
- **Rise** (560 ms, expo-out, staggered 70 ms): content arrives from 8 px lower, 97% scale, and a 6 px blur. Nothing enters from zero scale.
- **Condense** (900 ms, from 400 ms, staggered 140 ms): glass readings and map pins lift from 14 px and 97% scale while their backdrop blur forms.
- **Press:** buttons, tiles, pins, and cards scale to 97% while pressed.
- **Shake** (380 ms): every `role="alert"` error shakes once as it appears, so a refused input is obvious; under reduced motion it only flashes.
- **Spring** (`--ease-spring`, damped at 0.72, about 4% overshoot): the carousel settles on it after a drag or a click, so a flick keeps its speed.
- **Clouds and dive:** on load two blurred cloud banks part over the map (1700 ms); they rest hidden, so a page without animation is never covered. Opening a pin zooms the map toward it (340 ms, ease-in) and the slide rises in; leaving zooms the map back out from that pin.
- **Accordions:** `<details>` opens to its real height through `interpolate-size: allow-keywords` instead of snapping.
- **Unveil** (1400 ms): the hero landscape sharpens from 106% scale and a 14 px blur.
- **Settle** (320 ms, 40 ms steps up to 160 ms): each working page's top-level blocks rise in on navigation.
- **Reveal:** scroll-driven rise where `animation-timeline: view()` exists; content stays visible elsewhere.
- Only opacity, transform, and filter animate. Under reduced motion every animation becomes a 180 ms fade with no delay and transitions shorten to 120 ms.

### Assets
Soft clay 3D objects and the highland landscape are Figma AI rasters (`public/assets/*.webp`). Each file ships with a sibling `*.webp.json` recording its prompt, model, and date. Objects sit on transparent ground inside circular glass frames; empty states use the 96 px `empty.webp`.

## Do's and Don'ts

### Do:
- **Do** show status as color, label, and icon together, from `components/status-badge.tsx`.
- **Do** label demo data "Data contoh", including pinned samples on public pages and sample reference layers on the map legend.
- **Do** put working content in cards (white at 90%) and keep full glass for public pages, the shell, and overlays.
- **Do** use pill controls with a 44 px minimum, and 56 px for farmer actions.
- **Do** give every shipping raster a `*.webp.json` provenance sidecar.
- **Do** use token references so each value has one source. Add a token here and in `app/globals.css` before using a new color.

### Don't:
- **Don't** use red, yellow, green, or blue outside the status system on exporter screens.
- **Don't** put more than four actions on a farmer screen.
- **Don't** show farmer names or exact coordinates on the public origin page.
- **Don't** let aksara carry text a user must read.
- **Don't** put tables or forms directly on full glass.
- **Don't** add uppercase tracked labels above headings.
