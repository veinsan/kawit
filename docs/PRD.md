# PRD: Buildify

> **Status** Draft for the Techcomfest 2027 Web Application Competition
> **Owner** Buildify team
> **Last updated** 2026-11-26

Tagline: *Prove demand before you produce.*

## 1. Problem Statement

Home bakery, dessert, and snack owners in Bandung sell new products through WhatsApp and Instagram pre-orders. Before a launch they decide how many units to make without knowing how many people will buy. They pick the batch size from intuition, so a weak launch leaves perishable stock unsold and a strong launch sells out while buyers are still asking. Both outcomes cost capital that a home business cannot easily replace.

Owners already use separate tools for parts of this job. Pre-order apps record orders, HPP calculators compute cost per unit, and chat assistants answer general questions. None of them turns a small real demand test into a recommended batch size with a stated chance of loss.

The problem statement rests on interviews with F&B and service MSME owners recorded in the team's MK3017 midterm report. No new interviews are planned before submission. The real pilot experiments in `TODO.md` (G-02, G-03) are the evidence for this version.

## 2. Goals

**Product goal:** An owner runs a demand test for a new product and leaves with a batch size, expected profit, and probability of loss, all computed from real orders on the owner's own test page.

**Competition goal:** Submit a hosted web app, a public GitHub monorepo, and a demo video before 18 December 2026, 23:59 WIB.

| Metric | Definition | Target |
| --- | --- | --- |
| North Star | Production decisions completed with evidence: a decision saved on an experiment that met the minimum evidence threshold in `ARCHITECTURE.md` | Pending: the team sets the target after the pilots. |
| Pilot experiments | Real experiments run by Bandung home bakeries on the production app before the demo video is recorded | 2 to 3 |
| Pilot accuracy | Predicted units sold compared with actual units sold, for each pilot that records an outcome | Pending: reported as measured, no target set. |
| Simulation benchmark | Mean profit and unsold units of the Buildify batch policy compared with heuristic policies across simulated launches | Reported as measured and labeled as simulation. |
| Activation | Share of new owners who publish a test page | Pending: the team sets the target. |

The preliminary round scores the submission on web functionality and performance (30%), theme and solution fit (25%), UI/UX and visual design (25%), and demo video quality (20%).

## 3. Target Users

- **Owner (end user and paying customer):** Owner-operator of a home bakery, dessert, or snack business in Bandung who already sells through WhatsApp or Instagram pre-orders and plans to launch a new product. Runs production, pricing, and sales alone or with a small team, mostly from a phone.
- **Buyer:** A customer of the owner who opens the test page from a WhatsApp or Instagram link and places a reservation. Has no Buildify account.
- **Judge or demo visitor:** Opens the hosted app during judging and needs to try the full flow without registering.
- **Project owner:** The Buildify team (three members at most) decides scope and priorities.
- **Builders:** The Buildify team working with Claude Code.

## 4. User Stories

- **US-01** As a visitor, I want the landing page to show what Buildify does so that I can decide whether to try it.
  - **Acceptance criteria:** The landing page shows the problem, the five-step flow, the pricing plan, and a "Coba demo" button above the fold on a 360 px wide screen.
- **US-02** As a judge, I want to try Buildify without registering so that I can see the full flow in a few minutes.
  - **Acceptance criteria:** "Coba demo" opens the owner dashboard in one click with a sample experiment that already has visits and orders. Changes made in one demo session do not appear in another.
- **US-03** As an owner, I want to sign in with my email so that my experiments stay private.
  - **Acceptance criteria:** An owner can sign up, sign in, and sign out. The session survives a page refresh. One owner cannot read another owner's data.
- **US-04** As an owner, I want to enter my product and its costs so that I know my margin at each price.
  - **Acceptance criteria:** Variable cost per unit is the sum of variable cost lines. Fixed cost is the sum of fixed cost lines. Contribution per unit updates as the owner types a price. A price at or below variable cost shows a warning.
- **US-05** As an owner, I want to set up an experiment so that the test has clear success criteria before it starts.
  - **Acceptance criteria:** The form takes a hypothesis, one or two price variants, start and end dates, production capacity, capital limit, salvage value per unsold unit, expected launch audience (optional), minimum orders, and minimum conversion rate. The experiment cannot be published while a required field is empty.
- **US-06** As an owner, I want a suggested hypothesis and success criteria so that I do not start from a blank form.
  - **Acceptance criteria:** "Bantu susun" fills a draft hypothesis and success criteria from the product and cost data. The owner can edit every field. The form still works when the AI service is unavailable.
- **US-07** As an owner, I want a public test page and share links so that my existing buyers can see the product.
  - **Acceptance criteria:** Publishing creates a page at `/t/{slug}`. A WhatsApp share button opens WhatsApp with a prefilled message and link. Links carry a `src` parameter so visits are counted per channel.
- **US-08** As a buyer, I want to reserve the product from my phone so that I can get it when it is made.
  - **Acceptance criteria:** The form asks for name, WhatsApp number, quantity, and an optional note. Invalid input shows a message next to the field. After submitting, the buyer sees a confirmation screen. A returning buyer sees the same price variant as on the first visit.
- **US-09** As an owner, I want to watch visits and orders while the test runs so that I know whether to share the link more.
  - **Acceptance criteria:** The dashboard shows unique visitors, orders, units, conversion rate per price variant, and visits per source. A new order appears within 5 seconds without a page reload.
- **US-10** As an owner, I want to mark orders as paid, fulfilled, or cancelled so that the evidence reflects what happened.
  - **Acceptance criteria:** Cancelled orders are excluded from demand. The dashboard shows how many orders are paid. The decision report states whether its evidence comes from paid orders or reservations only.
- **US-11** As an owner, I want a production decision when the test ends so that I know what to do next.
  - **Acceptance criteria:** The report shows one recommendation (Launch, Iterate, Pivot, Stop, or Extend test), the recommended batch size, expected profit, probability of loss, expected unsold units, break-even units, conversion rate with a 90% interval, and the units already reserved that must be fulfilled. A chart plots expected profit against batch size. A slider changes the batch size and updates expected profit and probability of loss. Each number has a "Cara menghitung" disclosure that shows its formula and inputs.
- **US-12** As an owner, I want the result explained in plain Indonesian so that I understand the numbers and their limits.
  - **Acceptance criteria:** The explanation uses only numbers present in the engine output and mentions sample size and traffic sources. When the AI service fails, a template explanation is shown instead.
- **US-13** As an owner, I want to record what happened after the launch so that I can compare the prediction with reality.
  - **Acceptance criteria:** The owner enters units produced, sold, and unsold. The experiment page shows predicted and actual units side by side.
- **US-14** As a judge, I want to see how the decision engine was evaluated so that I can trust its recommendations.
  - **Acceptance criteria:** A methodology page lists the simulation assumptions, the compared policies, and the measured results, labeled as simulation results.

## 5. Functional Requirements

**Public pages**
- FR-01 The landing page presents the problem, the flow, pricing, and a demo button.
- FR-02 The methodology page shows the decision engine formulas and the simulation benchmark results.

**Accounts**
- FR-03 Owners sign up and sign in with email through Supabase Auth.
- FR-04 "Coba demo" creates an anonymous session and copies a seeded sample experiment into it.

**Products and costs**
- FR-05 Owners create, edit, and delete products with name, description, category, and photo.
- FR-06 Owners add variable cost lines (per unit) and fixed cost lines (per experiment) to a product.
- FR-07 The app shows variable cost per unit, fixed cost, and contribution per unit for each entered price.

**Experiments**
- FR-08 Owners create an experiment for a product with the fields in US-05.
- FR-09 The AI draft endpoint suggests a hypothesis and success criteria; the owner edits them before saving.
- FR-10 Publishing an experiment creates a public test page and sets its status to live. Closing it stops new orders.

**Test page and orders**
- FR-11 The test page shows the product photo, description, price, pickup or delivery note, and the reservation form.
- FR-12 Each new visitor gets a visitor ID cookie and a randomly assigned price variant that stays fixed for that visitor.
- FR-13 The app records one visit per visitor per experiment, with its source.
- FR-14 The app validates and stores reservations and rate limits submissions per IP address.
- FR-15 The test page states what data is collected and that it is visible only to the seller.

**Dashboard**
- FR-16 The dashboard shows live counts from FR-13 and FR-14, split by variant and source.
- FR-17 Owners change order status between reserved, paid, fulfilled, and cancelled.

**Decision**
- FR-18 The decision engine computes the outputs listed in US-11 from the experiment's data.
- FR-19 Each decision is stored with its inputs, engine version, and random seed so it can be reproduced.
- FR-20 The AI explanation summarizes a stored decision in Indonesian and is checked against the engine output.
- FR-21 Owners record launch outcomes and see predicted against actual units.

## 6. Non-Functional Requirements

- The interface is in Indonesian. Project documents and code are in English.
- Layouts work from 360 px wide screens to desktop. The test page is designed for phones first.
- The test page scores 90 or higher on Lighthouse mobile performance on the production deployment.
- The decision endpoint returns in less than 2 seconds for 10,000 simulations.
- Every Supabase table has row level security. Buyer names and WhatsApp numbers are readable only by the experiment's owner.
- Secret keys stay on the server. The Supabase service role key and OpenAI key exist only in the API environment.
- Sentry events exclude buyer names, WhatsApp numbers, and request bodies.
- Money is stored as whole rupiah integers.
- Text and interactive elements meet WCAG 2.1 AA contrast.
- The production web app and API stay reachable from submission until the finalist announcement on 6 January 2027.

## 7. Scope

- **In scope:** Landing page, methodology page, email and demo sign-in, products and cost sheets, experiment builder with AI draft, public test page with price variants, reservations, live dashboard, order status, decision engine and report, AI explanation, outcome recording, simulation benchmark.
- **Out of scope:** Online payment and payment gateways, billing and subscriptions, team accounts, models that require training, LangGraph agents, pgvector or retrieval, institution dashboards, LMS or academic features, POS, inventory, ERP, marketplace features, learning priors across owners, native mobile apps, English interface.
- **Changes:** None recorded.
