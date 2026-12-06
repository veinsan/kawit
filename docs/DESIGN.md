---
version: alpha
name: Kawit
description: BoardUI rebranded in Kawit evergreen and set in Allo; quiet white working surfaces over one blurred highland photograph, glass only where a surface floats over imagery, and plot status always shown as color, label, and icon together.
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
  paper: "#F6F3EC"
  border: "#D9E3DE"
  focus: "#1F5FAD"
  sage: "#8FB5A0"
  mist: "#DDEEF6"
  sky: "#EEF5F6"
  primary-light: "#1F5E49"
  primary-light-hover: "#24694F"
  glass: "#FFFFFFA3"
  glass-strong: "#FFFFFFD9"
  glass-edge: "#FFFFFFB3"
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
  accent-50: "#ECF5F0"
  accent-100: "#D3E9DD"
  accent-200: "#A9D3BD"
  accent-300: "#74B595"
  accent-400: "#3F8F6C"
  accent-500: "#1F5E49"
  accent-600: "#174D3B"
  accent-700: "#0F3B2E"
  accent-800: "#0B2D23"
  accent-900: "#082119"
  accent-950: "#04140F"
  neutral-50: "#F5F8F6"
  neutral-100: "#EDF2EF"
  neutral-200: "#D9E3DE"
  neutral-300: "#BCCAC3"
  neutral-400: "#5E6F67"
  neutral-500: "#4D5D55"
  neutral-600: "#3D4B44"
  neutral-700: "#2C3832"
  neutral-800: "#1D2722"
  neutral-900: "#14201A"
  neutral-950: "#0E1F18"
typography:
  display:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 3rem
    fontWeight: 600
    lineHeight: 4rem
    fontVariation: "'opsz' auto"
  headline-display:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 2.75rem
  title:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 2.125rem
  farmer-title:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 2.125rem
  subtitle:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.625rem
  farmer-body:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.5rem
  headline:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.375rem
  body:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.25rem
  body-medium:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.25rem
  small:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.125rem
  small-semibold:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1.125rem
  label:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1rem
    letterSpacing: 0.15px
  metric:
    fontFamily: Allo, ui-sans-serif, system-ui, sans-serif
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 2.125rem
    fontFeature: tnum
  aksara:
    fontFamily: Noto Sans Sundanese
    fontSize: 1.5rem
    fontWeight: 400
    lineHeight: 1.3
rounded:
  2lg: 10px
  2-5xl: 20px
components:
  button-primary:
    backgroundColor: "{colors.accent-500}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.2lg}"
    padding: 8px
    height: 36px
  button-primary-hover:
    backgroundColor: "{colors.accent-400}"
    textColor: "{colors.on-primary}"
  button-primary-active:
    backgroundColor: "{colors.accent-600}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.2lg}"
    padding: 8px
    height: 36px
  button-secondary-hover:
    backgroundColor: "{colors.neutral-100}"
  button-secondary-active:
    backgroundColor: "{colors.neutral-200}"
  button-ghost:
    backgroundColor: "{colors.accent-100}"
    textColor: "{colors.accent-700}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.2lg}"
    padding: 8px
    height: 36px
  button-ghost-hover:
    backgroundColor: "{colors.accent-200}"
  button-farmer:
    backgroundColor: "{colors.accent-500}"
    textColor: "{colors.on-primary}"
    typography: "{typography.subtitle}"
    rounded: 16px
    height: 56px
    width: 100%
  field:
    backgroundColor: "{colors.neutral-200}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.2lg}"
    padding: 8px 12px
    height: 36px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: 24px
    padding: 16px
  status-badge-hijau:
    backgroundColor: "{colors.status-hijau-soft}"
    textColor: "{colors.status-hijau}"
    typography: "{typography.label}"
    rounded: 6px
    padding: 4px 6px
  status-badge-kuning:
    backgroundColor: "{colors.status-kuning-soft}"
    textColor: "{colors.status-kuning}"
    typography: "{typography.label}"
    rounded: 6px
    padding: 4px 6px
  status-badge-merah:
    backgroundColor: "{colors.status-merah-soft}"
    textColor: "{colors.status-merah}"
    typography: "{typography.label}"
    rounded: 6px
    padding: 4px 6px
  status-badge-biru:
    backgroundColor: "{colors.status-biru-soft}"
    textColor: "{colors.status-biru}"
    typography: "{typography.label}"
    rounded: 6px
    padding: 4px 6px
  filter-chip:
    textColor: "{colors.muted}"
    typography: "{typography.small-semibold}"
    rounded: 9999px
    padding: 0 16px
    height: 36px
  filter-chip-active:
    backgroundColor: "{colors.accent-700}"
    textColor: "{colors.on-primary}"
  nav-row:
    textColor: "{colors.muted}"
    typography: "{typography.body-medium}"
    rounded: 12px
    padding: 8px 12px
  nav-row-hover:
    backgroundColor: "{colors.neutral-200}"
    textColor: "{colors.ink}"
  nav-row-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  farmer-nav-item:
    textColor: "{colors.muted}"
    typography: "{typography.body-medium}"
    rounded: 24px
    height: 60px
  farmer-nav-item-active:
    backgroundColor: "{colors.accent-700}"
    textColor: "{colors.on-primary}"
  glass:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
  glass-strong:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.ink}"
  side-panel:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.ink}"
    rounded: 24px
    padding: 16px
    width: 400px
---

# Design System: Kawit

## Overview

**Creative North Star: "The Satellite Lens"**

Kawit lays clear readings over real highland coffee. Under every screen sits the same ground: a misty West Java hillside of coffee under shade trees, blurred down to light and color. The product's point is that a satellite forest map produces a reading, not a verdict: shade coffee read as forest can be questioned with evidence. Glass, used only where a surface floats over imagery, is how that reading becomes something you look through.

The working system is BoardUI (React and Tailwind CSS v4, source-owned components in `apps/web/components/base`), rebranded for Kawit. BoardUI's accent ramp is Kawit evergreen and its neutral ramp is tinted from the same green, so every BoardUI semantic token (text, surfaces, borders, focus ring, button gradients) follows Kawit without per-component overrides. Working screens (exporter desk at 1280 px, farmer phone at 360 px) are quiet and paper-like: white cards with a hairline border and a 1 px contact shadow, BoardUI's compact type ramp, and dense tables. Public pages (landing, `/masuk`, `/metodologi`) keep the diorama map, glass pins, a frosted nav pill, and clay 3D objects. The farmer view is large type with at most four actions.

The palette and fonts still await the Frontend Lead's confirmation. The landing visual assets are Figma AI renders pending a Limora regeneration. The status system, the farmer view rules, and the privacy and print rules below are settled.

**Key Characteristics:**
- BoardUI components and semantic tokens, re-tinted through the evergreen accent ramp and the green-tinted neutral ramp.
- Allo, one variable family for every role; its optical-size axis tightens headlines on its own.
- One warm paper ground (`paper`) behind every surface, like a field ledger; white cards sit on it.
- Allo for every text on every screen, headlines included; no second family.
- White working cards (24 px corners, 1 px hairline, 1 px contact shadow); glass only over imagery and for the floating shell.
- Kubai line icons whose small hover motion plays when the surrounding control is hovered or focused.
- Status is always color, label, and icon, and status hues mean status only.

## Colors

Evergreen and green-tinted neutrals on misty pale green, with sage, mist, and sky from the landscape and four status hues held back for status alone.

### Primary
- **Evergreen ramp** (`accent-50` to `accent-950`): BoardUI's CTA and selection hue. Brand evergreen sits on `accent-500` (the same value as `primary-light`); Kawit's deep Evergreen `primary` sits on `accent-700`. Primary buttons run BoardUI's vertical gradient from 500 to 600 (hover 400 to 500, active 600 to 700); the focus ring, the selected-nav ring, checkboxes, and tabs all read from this ramp.
- **Deep Evergreen** (`accent-700`, `primary`): avatars, the active farmer nav item, the active "Semua" filter chip, links and figures on public pages.
- **Evergreen Mist** (`accent-50`, `accent-100`): soft selection fills, text selection, ghost button fill (`accent-100`, hover `accent-200`, text `accent-700`).

### Secondary
- **Sage** (`sage`), **Mist Blue** (`mist`), **Sky White** (`sky`): landscape accents for decorative gradients on public pages.

### Tertiary
- **Kawung Gold** (`accent-gold`): decorative only, the aksara mark. It fails AA for text, so it never carries text or meaning.
- **Cherry** (`brand-cherry`): logo only. Red in the interface always means MERAH.

### Neutral
- **Green-tinted neutral ramp** (`neutral-50` to `neutral-950`): every BoardUI text, surface, and border token. Text primary is `neutral-950` (the same value as `ink`), secondary `neutral-500` (`muted`), tertiary and placeholder `neutral-400`. Secondary surfaces and hover trays are `neutral-100` (`background`); field fills, borders, separators, and table rules are `neutral-200` (`border`).
- **Paper White** (`surface`): cards, secondary buttons, the selected nav row, the dossier print page.
- **Glass** (`glass`, white at 64%), **Strong Glass** (`glass-strong`, white at 85%), **Glass Edge** (`glass-edge`, white at 70%): the glass fills and their 1 px rim.
- `primary-hover`, `primary-soft`, `primary-light-hover`, `on-primary`, and `focus` remain declared Kawit tokens; new work reaches the same values through the accent and neutral ramps and BoardUI's semantic tokens.

### Status
- `status-*` for text, icons, and outlines; `status-*-soft` for badge, chip, and pin backgrounds. Each pair meets AA. Icons: check for HIJAU, eye for KUNING, triangle alert for MERAH, tree for BIRU.

### Map layers
- `map-forest2020` fill at 35% opacity, `map-loss` fill at 70% opacity, `map-estate` as a 2.5 px dashed outline with no fill. Plots use their status color as outline and as a 25% fill. The legend repeats each swatch.

### Named Rules
**The Status-Only Hue Rule.** On exporter screens, red, yellow, green, and blue appear only as plot status (and the map layers above). Everything else is evergreen, the green-tinted neutrals, sage, or glass.

**The Three Signals Rule.** A status is never shown by color alone. Color, a label that says what it means (Lolos cek, Perlu bukti, Berisiko, Kawasan hutan), and its icon travel together, all from `components/status-badge.tsx`. The codes HIJAU, KUNING, MERAH, and BIRU stay in the engine, the database, and these documents; screens never print them, because a color name told users nothing (UI review, 2026-12-04).

**The Gold Is Ornament Rule.** Kawung Gold and Cherry never carry text a user must read, a state, or an action.

**The Semantic Token Rule.** Screens color through BoardUI's semantic tokens (`text-text-*`, `bg-background-*`, `border-border-*`, `text-foreground-icon-*`) and the accent ramp, never raw palette classes or hex. Kawit's own status and map tokens are the exception, and only for status and map meaning.

## Typography

**Font:** Allo by Josh Puckett (SIL OFL), Friendly cut, self-hosted variable font (wght 100 to 900, opsz 9 to 32, Latin subset), with ui-sans-serif and system-ui as fallbacks. `font-optical-sizing: auto` lets the opsz axis tighten large sizes.
**Aksara Font:** Noto Sans Sundanese, decorative only.

**Character:** One friendly, slightly rounded grotesque carries the whole system, from 48 px public headlines to 12 px status labels; hierarchy comes from BoardUI's size and weight steps, not a second family.

### Hierarchy
All sizes are BoardUI composite utilities (`styles/typography.css`) that set size, weight, line-height, and tracking together.
- **Display** (`text-display-2-semibold`, 600, 48/64): the landing tour headline from `md` up and the `/masuk` statement.
- **Headline display** (`text-display-4-semibold`, 600, 32/44): public section headings, the tour headline on phones, the `/masuk` and `/metodologi` titles, and the tour's plot names (set in capitals).
- **Title** (`text-title-1-semibold`, 600, 24/34): working-screen page titles and side-panel titles. Farmer page titles use the bold cut (`text-title-1-bold`).
- **Subtitle** (`text-title-3-semibold`, 600, 18/26): card and section titles; farmer action labels.
- **Farmer body** (`text-title-3-regular`, 400, 18/24): the base text size of the farmer view.
- **Headline** (`text-headline-regular`, 400, 16/22): lead paragraphs on public pages.
- **Body** (`text-body-regular` 400 and `text-body-medium` 500, 15/22, one step above BoardUI's 14/20): the document default and button and nav labels.
- **Small** (`text-body-2-regular` and `text-body-2-semibold`, 14/20, one step above BoardUI's 13/18): the most used size; table meta, notes, KPI labels, chips.
- **Label** (`text-caption-1-semibold`, 600, 12/16, 0.15px): status badges.
- **Metric**: figures use the title steps with tabular numerals (`text-title-1-semibold` on the landing facts, `text-title-3-semibold` on the dossier).
- **Aksara** (400, 1.5rem, 1.3): the logo mark, loading, empty states, the dossier watermark.

### Named Rules
**The Composite Type Rule.** Type is set only with BoardUI composite utilities; never rebuild a style from `text-sm font-medium leading-5`.

**The Tabular Numbers Rule.** Money, weight, area, counts, and percentages always set tabular numerals, formatted by `lib/format.ts`.

**The Aksara Is Ornament Rule.** Sundanese script is `aria-hidden` decoration and never replaces Latin text a user must read.

## Layout

Spacing is Tailwind's 4 px scale (`gap-2`, `p-4`, `py-18`), with `gap` preferred over per-child margins.
- **Public pages:** content in a 1120 px column with 16 px side padding; section rhythm 72 px vertical (`py-18`), 40 px between blocks. The landing tour is full-bleed. Map pins sit on the diorama by percentage; on phones they show only their status icon.
- **`/masuk`:** two columns from `lg` (landscape statement and role cards); the statement panel hides on smaller screens.
- **Exporter screens:** a flat dark rail (`rail`, 256 px, `neutral-950`, white hairlines, no ornament) inset 16 px from the viewport and full height, beside the content area. Below `lg` the rail becomes a sticky top bar with horizontally scrolling nav. The map side panel (`panel`, 400 px) floats 8 px inside the map's right edge.
- **Farmer view:** one column, max 480 px, 16 px page padding, 24 px between blocks. A floating strong-glass bottom bar holds exactly four items (Kebunku, Setoran, Izin Data, Pesan) with 60 px targets; the page reserves 120 px at the bottom for it. Designed and tested at 360 px.
- **Public origin page (`/l/[slug]`):** a single column, max width 480 px.
- **Dossier print page:** A4 portrait with 15 mm margins; the photographic ground is removed and status colors print exactly.

## Elevation & Depth

A hybrid. The ground is one flat paper tone (`paper`, set unlayered on `html` and `body` because BoardUI paints them white). Working content sits on it as BoardUI's flat white cards, lifted only by a hairline and a 1 px contact shadow. Glass (backdrop blur and saturation, 1 px white rim, long soft green-black shadow) is reserved for surfaces that float over imagery: the exporter rail and farmer bottom bar over the ground, map overlays and the side panel over the map, and the landing pins, nav pill, lot card, and role cards over the diorama. `liquid` adds a light-catching gradient rim and a sheen from the top left on public glass.

### Shadow Vocabulary
- **Card** (`--shadow-card`, `0 1px 1px 0 rgb(0 0 0 / 0.05)`): every working card, with a 1 px `neutral-200` border.
- **Dropdown** (`--shadow-dropdown`): menus, MapLibre control groups, and the attribution pill.
- **Nav selected** (`--shadow-nav-selected`, a 1 px `accent-500` ring plus a white inner top highlight): the selected exporter nav row.
- **Button** (`shadow-xs`): primary and secondary buttons.
- **Glass** (`--shadow-glass`): every `glass` and `glass-strong` surface.

### Named Rules
**The Glass Over Imagery Rule.** Glass appears only where a surface floats over a photograph, a diorama, or the map. Tables, forms, and numbers sit in white cards.

**The Paper Ground Rule.** Every screen sits on the same paper tone. Screens do not add their own backgrounds, gradients, or photographs behind content; the landing hero is the one immersive scene. Exception since 6 Dec 2026: the landing's sliding sheet uses the cooler `background` mist, after the reference measured in `docs/design-dna/primero.json`.

## Shapes

Softly rounded, following BoardUI. Cards, panels, the rail, and the farmer bar take 24 px (`rounded-3xl`). Medium buttons and fields take `2lg` (10 px), small buttons 8 px, nav rows 12 px, status badges 6 px. Farmer actions take 16 px. Filter chips, pins, avatars, and the landing nav are full pills. `2-5xl` (20 px) is BoardUI's large inset-panel step. Strokes are 1 px hairlines; there are no hard edges or offset shadows.

## Components

### Buttons
BoardUI's Button (`components/base/buttons/button.tsx`); Next links and file labels use the same classes through `buttonClass()` in `lib/ui.ts`.
- **Shape:** medium 36 px high, 8 px padding, `2lg` corners, `text-body-medium`, 20 px icon; small 32 px; xs 24 px.
- **Primary:** evergreen gradient (`accent-500` to `accent-600`), white text, `shadow-xs`. Hover cross-fades to the 400 to 500 gradient; active swaps to 600 to 700.
- **Secondary:** white with a `neutral-200` border; hover `neutral-100`, active `neutral-200`.
- **Ghost:** `accent-100` fill, `accent-700` text; hover `accent-200`, active `accent-300`.
- **Danger:** BoardUI's red gradient, for destructive actions only (consent revoke).
- **Press:** `button-press-motion` darkens through the active tokens and settles the button to 98% scale (150 ms in, 420 ms back). Focus is a 2 px `accent-500` ring with a 2 px offset.
- **Farmer:** full width, 56 px high (`h-14`), 16 px corners, `text-title-3-semibold`.

### Chips
- **Status filter chips** (`components/list-filter.tsx`): 36 px pills, `text-body-2-semibold`, 16 px side padding, white at 70% at rest. "Semua" is `accent-700` with white text when active; status chips use their status text color, and when active take the soft status fill with a 1.5 px inset ring in the status color. Each chip carries its tabular count.

### Status Badge
- BoardUI chip geometry in the status tones: soft status fill, status text, `text-caption-1-semibold`, 14 px Kubai icon, 6 px corners, 4 px by 6 px padding. The only source of status color, label, and icon. `StatusIcon` supplies the same glyph alone for pins and map markers.

### Cards / Containers
- **Card** (`card` utility, the BoardUI card recipe): white, 1 px `neutral-200` border, 24 px corners, card shadow, 16 px padding (24 px on public fact grids).
- **Tables:** native tables take BoardUI's `.bui-table bui-table-sm`: `neutral-200` row rules, `text-body-2` cells, tabular numerals on figures.

### Inputs / Fields
- BoardUI's input shell (`fieldClass` in `lib/ui.ts`) for native controls in server-action forms: `neutral-200` fill, `2lg` corners, 36 px minimum height, 8 px by 12 px padding, `text-body-regular`, tertiary placeholder.
- **Hover:** a 2 px inset `neutral-300` ring. **Focus:** the ring steps to `neutral-400`. **Disabled:** 60% opacity. Client forms use BoardUI's Input, Select, and Textarea.

### Navigation
- **Exporter rail:** white rows at 75% on the dark rail with no fill at rest, a white 10% tray on hover, 15% on press. The selected row is white at 12% with a white hairline and a 12% top highlight; focus is an `accent-300` ring.
- **Landing nav:** a fixed liquid-glass pill, max 1120 px, logo left, nav-row links, the audio icon button, and one Masuk button right. In the exporter rail and the farmer header the logo links back to the landing.
- **Farmer bottom bar:** a white bar with a hairline and a soft neutral shadow, four equal columns, 60 px items with 24 px icons over a semibold label; active is `accent-700` with white text. The top bar is a white pill with the logo and Keluar.

### Icons
Kubai line icons (24 px grid, stroke 2, outline, `currentColor`), generated into `components/kubai/icons-data.ts` and rendered by `KIcon` (`components/kubai/icon.tsx`). Each icon's hover motion (`components/kubai/motion.js`) plays when the surrounding link, button, label, or summary is hovered or focused. Screens import meaning-named icons from `components/icons.tsx`.

### Plot Reading (signature)
A glass pin on the diorama: a 36 px liquid-glass disc with the status icon (a dot for the lot) and, from `md`, a strong-glass pill with the plot name and status. Pins condense onto the map in sequence; hover lifts the disc to 110%, press darkens it. Every pinned sample is labelled "Data contoh".

### Demo Tour (`app/(exporter)/eksportir/demo-tour.tsx`)
A white card under the dashboard header, shown only to the demo exporter: on the left the current step ("Langkah N dari 7", its title at `text-title-2-semibold`, one sentence, the one primary button); on the right a vertical timeline of the seven steps joined by a line. Done steps go grey with a check and a strike-through, the current step is bold with an evergreen disc and ring, and the rest stay secondary, so the next step is what you see when you squint.

### Dashboard
Plain page header (title, exporter name, "Data contoh" in tertiary text, secondary and primary button). Figures: one wide card for "Kg siap Eropa" with the ready EU lot codes as mono tags, the signature of the lot stencilled on a sack, beside three compact number cards; no pattern, no icons, no hover lift. The plot map is the one colourful moment: full bleed inside its card, 480 px, zoomed until the imagery fills the width, with one stacked bar of the four status shares and the counts under it. The task queue sits beside it as a list (plot, farmer, badge), counts in mono.

### Loading
Every Suspense fallback is a skeleton shaped like what it stands for (`components/skeleton.tsx`: map, list, stats, table, card, lines), with the words for screen readers; each main route has a `loading.tsx` with the page title bone, one sentence on what is being prepared, and its blocks. The pulse is the one looping motion, and it stops under reduced motion.

### Plot Thumbnail
A 40 px square of the 2024 Sentinel-2 image around a plot (400 m of ground), cut with CSS from the file the maps already load (`lib/plot-thumb.ts`, `components/plot-thumb.tsx`), with a ring in the status color at the centre. Shown beside the plot name in the dashboard queue, the review queue, and the plot list. The signed URL is reused for 50 minutes so the browser caches the image across pages.

### Add Menu (`components/add-menu.tsx`)
Pages whose main job is showing data (Petani, Lot) keep their forms out of the page: one primary "Tambah" button beside the title opens a small menu, and each choice opens its form in a native `<dialog>` (24 px corners, backdrop at 40%, Escape and the backdrop close it). Progressive disclosure: the table and the diagram come first.

### Map Layer Panel
On a phone the layer panel of the risk map folds behind a "Lapisan" button and is closed by default, so the map is visible; from `md` it stays open.

### Review Steps
The review workspace reads as three steps: a row of three tiles under the header (Periksa hasil cek, Minta bukti, Putuskan; the current one in `accent-50` with an `accent-500` border, a check in an `accent-500` disc when done) and the same numbered headings on the sections. The left column is step 1 (imagery, summary, check values, legal basis); the right column is step 2 above step 3, so the request comes before the decision. Check values list loss per year only for years with loss.

### Demo Role Card
On `/masuk`: a liquid-glass card at 24 px corners with a clay object, the role and a short note; hover lifts 2 to 4 px and brightens toward white, press darkens.

### Landing Tour (`app/(public)/jelajah.tsx`)
- **Map view:** headline, lead, then the two actions under the lead ("Coba sebagai eksportir" light, "Lihat kebun contoh" outline), so they never cover a pin, then the diorama map (`jelajah-map.webp`) feathered into the ground by a radial mask, captioned as an illustration with sample data. Five glass pins: four plots and the lot. The map drifts up to 16 px with the pointer (`.parallax`, transform only).
- **Plot slides:** a carousel of five slides (four plots, then Lot EU-2026-01). Each slide pairs a diorama with the plot name in capitals, its area and "Data contoh", a status badge, and two rows: what the satellite reads, what Kawit does. The KUNING slide carries the satellite lens labelled "Ilustrasi". The lot slide lists each plot's outcome and the demo calls to action.
- **Lot card:** the strong-glass progress card bottom-left counts plots visited and fills one status-colored segment per plot; it opens the lot slide.
- **Controls:** back to the map, previous/next, dots, arrow keys, Escape, and drag or swipe. Rules in `lib/carousel.ts`: a drag over 22% of the width or a flick over 0.45 px/ms moves one slide; past either end the slide follows with rubber-band resistance; release settles on the spring curve.

### Motion
- **Rise** (560 ms, expo-out, staggered 70 ms): content arrives from 8 px lower, 97% scale, and a 6 px blur.
- **Condense** (900 ms, from 400 ms, staggered 140 ms): glass pins lift from 14 px and 97% scale while their backdrop blur forms.
- **Settle** (320 ms, 40 ms steps up to 160 ms): each working page's top-level blocks rise in on navigation.
- **Shake** (380 ms): every `role="alert"` shakes once as it appears; under reduced motion it only flashes.
- **Spring** (`--ease-spring`, damped at 0.72): the carousel settles on it after a drag or click.
- **Scroll parallax:** `.parallax-scroll` layers drift by their own `--depth` across a `view()` cover range; `.parallax-hero` layers drift over the first 100vh of `scroll(root)`. Both use the `translate` property, so they compose with transform animations, and both are off under reduced motion.
- **Clouds and dive:** on load two blurred cloud banks part over the map; they rest hidden, so a page without animation is never covered. Opening a pin zooms toward it; leaving zooms back out (`map-return`).
- **Unveil** (1400 ms) and **Reveal** (scroll-driven rise where `view()` exists) for public imagery and sections.
- **Accordions:** `<details>` opens to its real height through `interpolate-size: allow-keywords`.
- **Splash and sound:** the splash and the angklung and gamelan audio belong to the landing only, and the audio toggle is a 40 px icon button in the landing nav, never floating over content. The splash shows once per browser session; the audio is off until the visitor turns it on, and the choice is remembered on the device.
- Only opacity, transform, translate, and filter animate. Under reduced motion every animation becomes a 180 ms fade with no delay and transitions shorten to 120 ms.

### Assets
Soft clay 3D objects, the dioramas, and the highland landscape are Figma AI rasters (`public/assets/*.webp`), pending a Limora regeneration. Each file ships with a sibling `*.webp.json` recording its prompt, model, and date.

## Do's and Don'ts

### Do:
- **Do** show status as color, label, and icon together, from `components/status-badge.tsx`.
- **Do** label demo data "Data contoh", including pinned samples on public pages and sample reference layers on the map legend.
- **Do** build with BoardUI components and semantic tokens; reach Kawit color through the accent and neutral ramps.
- **Do** set type with BoardUI composite utilities and figures with tabular numerals.
- **Do** put working content in white cards and keep glass for surfaces over imagery.
- **Do** use 56 px targets for farmer actions.
- **Do** give every shipping raster a `*.webp.json` provenance sidecar.
- **Do** add a token here and in `app/globals.css` in the same change; `node scripts/check-tokens.mjs` fails on drift.

### Don't:
- **Don't** use red, yellow, green, or blue outside the status system on exporter screens.
- **Don't** put more than four actions on a farmer screen (the demo-only tour strip is the one exception).
- **Don't** play sound or show a splash on working screens.
- **Don't** show farmer names or exact coordinates on the public origin page.
- **Don't** let aksara carry text a user must read.
- **Don't** put tables or forms directly on glass.
- **Don't** use raw palette classes or hex literals in screens.
- **Don't** add uppercase tracked labels above headings.

## Separators

UI text never uses the middle dot (·) or a bullet as a separator. Join parts with a comma, put a qualifier such as Data contoh in parentheses, or start a new sentence. Browser tab titles use "Page | Kawit".
