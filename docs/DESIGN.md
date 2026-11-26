---
version: alpha
name: Buildify
description: Warm, phone-first interface for home food sellers, where decision numbers are the largest element on the screen.
colors:
  primary: "#1F6F4A"
  primary-hover: "#185A3C"
  primary-soft: "#E3F1E8"
  on-primary: "#FFFFFF"
  accent: "#E9A23B"
  on-accent: "#1C1917"
  ink: "#1C1917"
  muted: "#6B635B"
  background: "#FBF7F1"
  surface: "#FFFFFF"
  border: "#E7DFD3"
  focus: "#1D4ED8"
  decision-launch: "#1F6F4A"
  decision-iterate: "#B45309"
  decision-pivot: "#1D4ED8"
  decision-stop: "#B91C1C"
  decision-extend: "#57534E"
  loss-zone: "#FDECEC"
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
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4
  metric:
    fontFamily: Plus Jakarta Sans
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: tabular-nums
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
    padding: 12px 20px
    minHeight: 44px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    padding: 12px 20px
    minHeight: 44px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.sm}"
    padding: 12px
    minHeight: 44px
  input-focus:
    borderColor: "{colors.focus}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  metric-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    labelColor: "{colors.muted}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  decision-card:
    backgroundColor: "{colors.surface}"
    borderWidth: 2px
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  badge:
    rounded: "{rounded.full}"
    padding: 2px 10px
  chart-optimal-marker:
    color: "{colors.accent}"
---

## Overview

Buildify is used by home food sellers on their phones and by judges on laptops. The interface is warm and plain: a cream background, white cards, and one green action color. The decision numbers (batch size, expected profit, chance of loss) are the largest text on any screen where they appear. This palette and typeface are a proposal awaiting the team's confirmation.

## Colors

- `{colors.primary}` for primary buttons, links, active navigation, and the profit line in charts.
- `{colors.primary-soft}` for selected rows and highlighted panels.
- `{colors.accent}` for the optimal batch marker in charts and small highlights. Text on accent uses `{colors.on-accent}`. Accent is never used as text color on white.
- `{colors.ink}` for body text and headings. `{colors.muted}` for labels and helper text.
- `{colors.background}` for the page and `{colors.surface}` for cards and inputs. `{colors.border}` for dividers and outlines.
- `{colors.focus}` for the keyboard focus ring.
- Decision colors mark the recommendation: `{colors.decision-launch}` Launch, `{colors.decision-iterate}` Iterate, `{colors.decision-pivot}` Pivot, `{colors.decision-stop}` Stop, `{colors.decision-extend}` Extend test. Each badge pairs its color with the word, so meaning never depends on color alone.
- `{colors.loss-zone}` fills the region of the profit chart where expected profit is below zero.

## Typography

Plus Jakarta Sans for all text. `display` for the landing page headline, `h1` for page titles, `h2` for card titles, `body` for content, `small` for labels and captions. `metric` for numbers in metric tiles and the decision card, with tabular figures so digits line up. Rupiah values use the format `Rp29.000`.

## Layout

Phone first. Single column below 768 px, with `{spacing.md}` page padding. From 768 px, the owner dashboard uses a sidebar and a 12-column content grid with `{spacing.lg}` gaps. Owner screens use a bottom navigation bar on phones. The test page is a single column with a maximum width of 480 px and a sticky reservation button.

## Elevation & Depth

Cards are flat with a `{colors.border}` outline. Only dialogs, dropdowns, and the sticky reservation bar use a shadow: `0 4px 16px rgba(28, 25, 23, 0.08)`.

## Shapes

`{rounded.sm}` for inputs, `{rounded.md}` for buttons and metric tiles, `{rounded.lg}` for cards and the decision card, `{rounded.full}` for badges and avatars.

## Components

- `button-primary` is the main action on a screen, one per screen. `button-primary-hover` darkens it.
- `button-secondary` for other actions.
- `input` and `input-focus` for form fields. Errors show below the field in `{colors.decision-stop}` text.
- `card` groups related content.
- `metric-tile` shows one number with its label, used in the live dashboard.
- `decision-card` shows the recommendation. Its border uses the decision color of the result. It contains the recommendation badge, batch size in `metric` style, expected profit, chance of loss, and a "Cara menghitung" disclosure for each number.
- `badge` shows order status and recommendation.
- `chart-optimal-marker` marks the recommended batch size on the profit chart.
- Touch targets are at least 44 px high.

## Do's and Don'ts

- **Do** reference tokens such as `{colors.primary}` in Tailwind config instead of raw hex values in components.
- **Do** show a label and unit next to every number.
- **Don't** use colors outside this palette. Add a token here first.
- **Don't** use gradients, decorative illustrations, or emoji in the owner interface.
- **Don't** show a decision number without its "Cara menghitung" disclosure.
