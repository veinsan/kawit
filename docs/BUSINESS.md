# Business Case: Kawit

> **Status** Frozen for the Techcomfest 2027 submission
> **Last updated** 2026-11-30

Kawit is a web app for small coffee exporters in Kabupaten Bandung. It checks every supplier plot against satellite forest data, routes shade-grown coffee on Perhutani land through a dedicated evidence path, blocks unverified deliveries from EU lots, and exports an EUDR dossier per lot. Farmers keep control of their plot data and see a simple phone view.

This file is the source for landing page copy, the demo video script, and the final presentation. A change needs the team's agreement and an update to this file and `PRD.md`.

Evidence rules for this file:

- **Sourced:** a fact with a source ID from the Sources section.
- **Team judgment:** a scoring or choice the team made from public information. It is not field evidence.
- **Hypothesis:** an assumption that the post-competition validation plan tests.
- **Simulation:** a number computed from stated assumptions. It is never presented as traction.

The team did not run interviews for this submission. Personas are hypothetical and are labeled as such everywhere they appear.

## 1. Frozen Decisions

| Area | Decision |
| --- | --- |
| Product name | Kawit (Sundanese script ᮊᮝᮤᮒ᮪) |
| Tagline | *Unggal siki aya kawitna.* (Every bean has its origin.) |
| One sentence | Kawit helps small coffee exporters prove that every plot behind an EU lot is deforestation-free, including shade-grown coffee on Perhutani land that satellite maps misread as forest. |
| Competition | Techcomfest 2027 Web Application, Sub-theme 2 Economy & Digital Empowerment (UMKM/Ekonomi Kreatif), SDG 8 |
| Beachhead | Small specialty green-bean exporters and aggregators in Kabupaten Bandung who sell to EU buyers and source from farmer groups on Perhutani land |
| Paying customer | The exporter. The exporter can pass the fee to the EU buyer as a traceability fee. |
| Free user | The farmer, always free |
| Hero problem | Shade-grown coffee on forest land is flagged as forest by global maps, so exporters cannot tell real risk from false alarms and may drop those farmers |
| Revenue model | Free plot mapping and checks. A dossier fee per kilogram in each EU lot, with a minimum fee per dossier. Institution-sponsored onboarding is phase 2. No subscription. |
| North Star Metric | Verified EU-ready kilograms: kilograms of green coffee in EU lots whose every delivery comes from a verified plot |
| Moat (potential) | Verify once, share with any buyer: plot evidence owned by the farmer and reused across exporters with consent. Presented as potential, not an existing advantage. |

## 2. Why Now

- EUDR (Regulation (EU) 2023/1115, amended by Regulation (EU) 2025/2650) applies from 30 December 2026 to large and medium operators, and from 30 June 2027 to micro and small operators not covered by the EU Timber Regulation (S1).
- Indonesia is classified as standard risk, so EU operators buying Indonesian coffee get no simplified due diligence (S2). The Commission planned a classification review in 2026. Pending: the team checks whether the review changed Indonesia's category before the video is recorded.
- A plot of 4 ha or less can be given as one coordinate point, and a larger plot needs a polygon, at six decimal places (S1, S3).
- Indonesian coffee exports to the EU were worth US$747 million in 2025 (S8). Belgium (60.17 thousand tonnes), Germany (53.71 thousand tonnes), and Italy (12.8 thousand tonnes) were among the top destinations in 2025 (S9).
- Fewer than 1% of independent smallholders meet EUDR traceability and legality requirements (S10).

Timing caveat for the pitch: EU buyers that are micro or small roasteries have until 30 June 2027. The pressure on an exporter starts on 30 December 2026 when the EU buyer is a large or medium importer. The video names the large importer case.

## 3. Customer

### 3.1 End-User Brainstorm and Market Matrix

Aulet's market segmentation, scored 1 to 5 by team judgment from public information. A higher competition score means weaker competition.

| End user | Use of Kawit | Buying power | Access | Reason to buy | Full solution possible | Competition | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Small specialty exporters, Kab. Bandung | Prove plots for EU lots | 3 | 4 | 5 | 4 | 4 | 20 |
| Farmer groups and LMDH selling direct | Prepare plot data for buyers | 2 | 3 | 4 | 3 | 4 | 16 |
| Large exporters (national) | Compliance at scale | 5 | 1 | 4 | 2 | 1 | 13 |
| EU roasteries buying Indonesian coffee | Due diligence on suppliers | 4 | 1 | 4 | 2 | 2 | 13 |
| Perhutani KPH and Dinas programs | Support farmer readiness | 4 | 2 | 3 | 2 | 3 | 14 |
| Cocoa exporters (other province) | Same job, other crop | 3 | 1 | 5 | 3 | 2 | 14 |

The beachhead is the first row. It meets Aulet's three conditions: exporters need the same solution for the same EU deadline, buy around the same harvest and shipping season, and meet each other through the Java Preanger geographical indication community, AEKI, and provincial export programs such as WIITEX 2026 (S17).

### 3.2 Persona

**Raka Pradipta, 27, hypothetical.** Founder of a four-person green-bean export business in Bandung. Buys from six farmer groups in Pangalengan, Kertasari, and Ibun, about 300 farmers. Sells to a roaster-importer in Belgium. Keeps supplier data in Google Sheets and WhatsApp groups.

- Decision Kawit supports: "Which lots are safe to ship to the EU this week, and what must be fixed first?"
- Fear: one unverified plot holds up a whole container.

**Pak Asep, 52, hypothetical.** Arabica farmer in Pangalengan with less than 1 ha, partly on Perhutani land through an LMDH agreement. Uses WhatsApp on an Android phone and rarely opens websites. Fear: "My garden is under Perhutani trees. Will my coffee be called forest destruction?"

### 3.3 Stakeholder Map

| Stakeholder | Role in Kawit | What they need |
| --- | --- | --- |
| Exporter (Raka) | Paying customer and main user | EU-ready lots and dossiers |
| Field officer or group leader | Maps plots, operates the farmer view on a farmer's behalf | A fast mapping flow on a phone |
| Farmer (Pak Asep) | Owns plot data, grants consent, sends evidence | A clear status and a simple request |
| LMDH and Perhutani KPH | Hold the cooperation agreement that proves legal use of forest land | Recognition of agroforestry |
| EU importer or roaster | Files the due diligence statement in TRACES | GeoJSON and evidence per lot |
| Bank (for example Bank BJB, which financed the Wanoja Coffee export in Kab. Bandung, S18) | Possible phase 2 partner | Verified plot data for credit decisions, with consent |

### 3.4 Next 10 Customers

Public prospects for the post-competition pilot. No contact has been made. They are not users of the demo, and the demo uses fictional names only.

| Prospect | Public fact | Source |
| --- | --- | --- |
| Wanoja Coffee, Korporasi Petani Kopi, Solokan Jeruk | Export release on 27 October 2026 with Bank BJB and Perhutani Divre Jawa Barat present | S18 |
| Kopi Puntang, Pangalengan | Exports green bean to Europe | S19 |
| Java Halu Coffee, Kab. Bandung Barat | Exported 10 tonnes to the UK (UK is outside the EU, so this is an adjacent case) | S20 |

Pending: the team fills the remaining seven rows from the WIITEX 2026 participant list and the Java Preanger geographical indication community before the final round.

## 4. Problem

### 4.1 Evidence

- **Satellite maps misread shade coffee.** The JRC GFC2020 map documentation reports overestimated forest cover in coffee areas and in shaded agroforestry systems (S4). Its accuracy assessment reports 91% overall accuracy and 18% commission error for the forest class (S5). The authors advise operators to complement GFC2020 with national or regional data (S4).
- **Agroforestry is not forest under EUDR.** The Commission states that FAO does not treat agroforestry systems as forest and that land under agricultural use is not forest for the Regulation (S6). A flag on a shade-coffee plot is therefore often a false alarm that needs evidence, not proof of deforestation.
- **Much Java coffee grows on forest land.** 23% of Perhutani-managed coffee in Java lies inside the forest estate (S7). Perhutani reports 43,143 ha of coffee in 32 KPH, with 518 LMDH and at least 75,872 forest farmers, including 7,124 ha in West Java and Banten (S11).
- **Kab. Bandung is the arabica center of West Java.** It produced 8,556 tonnes of arabica in 2025, more than twice the second-largest regency (S12).
- **Legal status on forest land is contested.** West Java forest farmers protested the 2026 reduction of the KHDPK social forestry allocation to 583,629 ha (S21). Exporters need to track each farmer's legal basis, not assume it.
- **Exporters may drop hard-to-trace farmers.** Trase analysis reported by Kompas warns of split supply chains, with poorly documented farmers routed to other markets (S13). In an IISD survey, 79% of coffee respondents believed stricter requirements could push farmers toward less-regulated markets (S14).
- **Farmers often lose control of their data.** An IIED study found nearly 30% of mapped smallholders did not own their geolocation data (S14).
- **Exporters plan to pass costs on.** AEKI expects exporters to charge traceability costs to buyers (S15).

### 4.2 Problem Statement

Small specialty coffee exporters in Kabupaten Bandung must give EU buyers geolocation and deforestation evidence for every supplier plot from 30 December 2026. Their suppliers are hundreds of smallholders, many farming shade coffee on Perhutani land that global maps read as forest. Exporters cannot separate false alarms from real clearing, so they risk holding up containers or dropping legal agroforestry farmers from higher-value EU trade.

### 4.3 Design Thinking Outputs

- **3K (Kebutuhan, Keinginan, Kemampuan):** The exporter needs EU-ready lots before shipping. The exporter wants to keep its existing farmers. The exporter has a small team, no GIS skills, and no budget for an enterprise platform.
- **Job to be done:** When an EU buyer asks for plot evidence for a lot, the exporter wants to know which deliveries are proven and what evidence is missing, so the lot ships on time without dropping legal farmers.
- **5 Whys:** Containers are at risk, because some plots cannot be proven. They cannot be proven, because satellite flags on shade coffee look like deforestation. Flags are not resolved, because the exporter has no way to collect and record agroforestry and legality evidence per plot. Evidence is not collected, because farmer data sits in spreadsheets and chat threads with no consent record. Root cause: no workflow connects satellite checks, farmer evidence, reviewer decisions, and lot assembly.
- **How might we** help small exporters resolve satellite flags on shade-grown coffee with farmer evidence, so legal agroforestry coffee stays in EU lots?

## 5. Competition

### 5.1 Alternatives

| Alternative | Who it serves | Fact | Source |
| --- | --- | --- | --- |
| Spreadsheet and WhatsApp | Most small exporters | The current workaround | Team judgment |
| Koltiva (KoltiTrace) | Companies and large exporters, with field staff | Modular platform, generates due diligence statements; pricing not published | S16 |
| Fairtrade Plot Insights | Fairtrade-certified producer organizations | Free, but only for certified organizations | S22 |
| TechnoServe TerraTrac | Coffee and cocoa farmers and cooperatives | Free, open-source Android app for geolocation | S23 |
| TraceX | Coffee exporters, including a page for Indonesian exporters | Geo-mapping for EUDR; pricing by quote | S24 |
| Dimitra with Surveyor Indonesia | Coffee and cocoa smallholders | AI, blockchain, and satellite platform | S25 |
| Global Forest Watch | Analysts and NGOs | Forest data, no supplier, lot, or dossier workflow | S26 |
| Dasbor Nasional | Government | Still in development in August 2026 | S27 |

Kawit does not claim to be the only traceability tool. The pitch claims one gap: none of the public descriptions above offer a review path for shade coffee on Indonesian forest land combined with lot segregation for a small exporter.

### 5.2 Strategy Canvas

Team judgment from public product pages. It is not a tested comparison.

| Factor | Spreadsheet and WA | Koltiva | Plot Insights | TerraTrac | Kawit |
| --- | --- | --- | --- | --- | --- |
| Cost for a small exporter | Low cost | Unknown | Free if certified | Free | Free until a dossier |
| Works without certification | Yes | Yes | No | Yes | Yes |
| Satellite forest check | None | Yes | Yes | Partial | Yes |
| Agroforestry and forest-land review path | None | Unknown | Unknown | None | Yes |
| Lot segregation for EU lots | Manual | Yes | None | None | Yes |
| GeoJSON dossier per lot | Manual | Yes | Partial | Partial | Yes |
| Farmer consent and data control | None | Unknown | Unknown | Partial | Yes |
| Field team required | Yes | Yes | Yes | Yes | Optional |

### 5.3 ERRC Grid

| Eliminate | Reduce | Raise | Create |
| --- | --- | --- | --- |
| Enterprise onboarding, mandatory field teams, GIS skills, certification as a precondition | Cost per lot, time to prepare a dossier, false alarms left unresolved | Explanation of every status, farmer control of data, review audit trail | BIRU evidence path for forest-land coffee, automatic EU lot blocking, verify-once plot evidence shared with consent |

Value innovation test: buyer value rises through fewer dropped farmers and faster dossiers, and Kawit's cost stays low because checks run on preprocessed data with no paid API per plot and no field staff.

### 5.4 Noncustomers and PMS Map

- **First tier:** exporters already using spreadsheets for supplier data who would switch to a tool that produces dossiers.
- **Second tier:** exporters who looked at enterprise platforms and refused because of cost or onboarding.
- **Third tier:** uncertified farmer groups and LMDH who never considered traceability software.
- **PMS:** generic traceability features are Settler or Migrator offerings. The BIRU path is a Pioneer candidate, not a proven one.

### 5.5 Buyer Utility Map

| Stage | Utility lever | Kawit response |
| --- | --- | --- |
| Purchase | Risk | No payment until the first EU dossier |
| Delivery | Simplicity | Import farmers and plots from a spreadsheet |
| Use | Customer productivity | Status per plot appears on save, with the reason |
| Supplements | Convenience | Evidence request to the farmer by WhatsApp link |
| Maintenance | Risk | Review log kept per plot for five years, the EUDR record period (S1) |
| Disposal | Environmental friendliness and fairness | Farmers can revoke consent, and plots outside EU lots stay in regular lots |

## 6. Value Proposition

### 6.1 Value Proposition Canvas

| Customer profile | Value map |
| --- | --- |
| Jobs: ship EU lots on time, keep current farmers, answer buyer evidence requests | Products: plot registry, satellite check, review workspace, lot builder, dossier export, farmer view |
| Pains: false forest flags on shade coffee, scattered data, one bad plot holding a container, no consent record | Pain relievers: BIRU path with evidence checklist, automatic EU lot blocking, consent per exporter, audit log |
| Gains: dossier in one click, buyers trust the data, farmers stay in EU trade | Gain creators: GeoJSON and PDF per lot, QR origin page for the buyer, plot evidence reusable across exporters |

### 6.2 Positioning Statement

For small coffee exporters in West Java who must prove EU lots are deforestation-free, Kawit is a plot verification and lot segregation app that resolves satellite flags on shade-grown coffee with farmer evidence. Unlike enterprise traceability platforms that assume a field team and certification, Kawit works for an exporter with four staff and uncertified farmer groups.

## 7. Business Model Canvas

| Block | Content |
| --- | --- |
| Customer segments | Small specialty exporters and aggregators in Kab. Bandung (beachhead). Farmers as free users. |
| Value propositions | EU-ready lots with plot evidence, including forest-land agroforestry coffee |
| Channels | Java Preanger geographical indication community, AEKI Jawa Barat, Disperindag Jabar export programs, coffee events |
| Customer relationships | Self-service with onboarding help for the first farmer group import |
| Revenue streams | Dossier fee per kilogram in EU lots, minimum fee per dossier. Phase 2: sponsored onboarding by Perhutani, Dinas, or banks. |
| Key resources | Preprocessed forest layers for the service area, status engine, review workflow, consented plot evidence |
| Key activities | Data preprocessing per region, product development, exporter onboarding |
| Key partners | LMDH and Perhutani KPH, AEKI Jawa Barat, data providers (JRC, UMD), hosting providers |
| Cost structure | Hosting and database, AI calls for explanations, data preprocessing per new region, onboarding support |

## 8. Pricing and Unit Economics

### 8.1 Pricing Hypothesis

| Item | Price | Rule |
| --- | --- | --- |
| Farmer view | Free | Always free |
| Plot mapping and satellite check | Free | Unlimited for the exporter |
| EU lot dossier | Rp200 per kg | Charged when a dossier is generated for an EU lot |
| Minimum per dossier | Rp250.000 | Covers small lots |

Basis: StoneX reported a premium of about US$50 per tonne for EUDR-compliant coffee in Vietnam (S28). At a proposed rate of Rp16.500 per US dollar, that premium is about Rp825 per kg, so Rp200 per kg is about a quarter of it. AEKI expects exporters to pass traceability costs to buyers (S15). Pending: the team replaces the exchange rate with the Bank Indonesia JISDOR rate on the day of the final presentation. All prices are hypotheses, not a final price list or evidence of willingness to pay.

### 8.2 Unit Economics (Simulation)

Assumptions, each proposed by the team:

- One EU lot is one standard 20-foot container of 320 bags of 60 kg, which is 19.2 tonnes.
- Variable cost per dossier is Rp100.000 (support time, hosting share, AI calls).
- Community-led acquisition cost is Rp1.500.000 per exporter (event attendance and one onboarding visit).

Results:

- Revenue per container lot: 19.200 kg × Rp200 = Rp3.840.000.
- Contribution per lot: Rp3.840.000 − Rp100.000 = Rp3.740.000.
- Acquisition payback: the first container lot covers the acquisition cost.

Limits: the model ignores fixed costs, preprocessing for new regions, and churn. Specialty lots are often smaller than a container, where the minimum fee applies.

### 8.3 Market Sizing (Bottom-Up)

| Level | Definition | Anchor | Revenue at Rp200 per kg (simulation) |
| --- | --- | --- | --- |
| TAM | Indonesian coffee shipped to Belgium, Germany, and Italy in 2025 | 126.68 thousand tonnes (S9) | Rp25,3 miliar per year |
| SAM | Kab. Bandung arabica if all of it were exported to the EU (upper bound) | 8,556 tonnes (S12) | Rp1,7 miliar per year |
| SOM | Exporters acquired in three years × their EU kilograms | Pending: the team sets the target after the first pilot | Pending |

The SAM upper bound shows the beachhead is small in revenue. Aulet's method accepts a small beachhead. The business case depends on the expansion path in section 9.

## 9. Go-to-Market

| Stage (Rogers and Moore) | Who | Strategy |
| --- | --- | --- |
| Innovators | One exporter willing to map one farmer group | Free concierge onboarding after the competition |
| Early adopters | Exporters whose EU buyers already ask for plot coordinates | Case study from the first pilot, AEKI and Java Preanger events |
| Early majority | Exporters across West Java (Garut, Kab. Bandung Barat, Cianjur) | References, spreadsheet import, support playbook |
| Late majority | Exporters in Central and East Java buying from Perhutani coffee areas | Partnerships with Perhutani KPH and Dinas programs |
| Expansion | Cocoa and other EUDR commodities from smallholders | Reuse the BIRU path and lot builder with new data layers |

Crossing the chasm needs a whole product for pragmatists: spreadsheet import, a printed onboarding guide for group leaders, and a dossier format accepted by named importers.

Appropriability and complementary assets: forest-land data is held by the forestry ministry and farmer access is held by LMDH and Perhutani. Kawit cannot control those assets, so the strategy is partnership with them, not competition.

## 10. Metrics

| Metric | Definition |
| --- | --- |
| North Star: verified EU-ready kilograms | Kilograms in EU lots where every delivery comes from a plot with status HIJAU or a reviewer decision of Lolos |
| Plots mapped | Plots with valid geometry |
| Verification rate | Verified plots divided by mapped plots |
| BIRU resolution time | Days from a BIRU status to a reviewer decision |
| Consent rate | Farmers with active consent divided by farmers invited |
| Paid dossiers | Dossiers generated for EU lots |
| Repeat lots | Exporters with a second paid dossier in the same season |

Pending: the team sets targets for these metrics after the first pilot.

## 11. Validation Plan

The competition build proves technical feasibility. It does not prove willingness to pay or product-market fit. These experiments run after submission.

| Hypothesis | Experiment | Success criterion (set before the test) |
| --- | --- | --- |
| Satellite flags on shade coffee are common in the service area | Desk measurement on preprocessed layers, published on `/metodologi` | Pending: the team sets the threshold before running the measurement |
| Exporters lack a workflow for flagged plots | Concierge onboarding of one exporter and one farmer group | The exporter resolves flagged plots in Kawit instead of a spreadsheet |
| Exporters pay at the dossier moment | Paid dossier offer to three exporters | Pending: the team sets the paid conversion target |
| Farmers accept consent and evidence requests | Evidence requests to one farmer group | Pending: the team sets the response rate target |
| Exporters return each season | Cohort tracking | Second paid dossier within the season |

The team does not change a target after seeing the result.

## 12. Risks, Ethics, and Regulation

| Risk | Level (team judgment) | Mitigation |
| --- | --- | --- |
| EUDR is delayed or simplified again | High | QR origin page and verified lots keep value for specialty buyers outside the EUDR |
| Satellite data errors | High | Thresholds shown in the app, human review for every status except HIJAU, limits of each dataset stated on screen |
| Exclusion of farmers through lot blocking | High | Blocked deliveries go to regular lots, the farmer sees what evidence is missing, and MERAH plots get a field verification path |
| Over-claiming compliance | High | Product copy says Kawit prepares evidence. The EU operator decides compliance. |
| Farmer data privacy under UU PDP | High | Consent per exporter, revocable, public pages show no names or exact coordinates |
| Exporters will not pay | High | Free until the dossier, fee passed to buyers |
| Forest-land layer access or accuracy | Medium | Fallback layer labeled "data contoh" in the demo |
| Competitors copy the BIRU path | Medium | Speed, LMDH relationships, and verified plot evidence |

Responsible scaling: each new region needs its own data preprocessing and a check of local legality documents before launch. Pending: the team checks UU PDP obligations for processing farmer coordinates with an official source before any real pilot.

## 13. Team

| Role | Responsibility |
| --- | --- |
| Geo and Backend Lead | Data preprocessing, PostGIS, status engine, API, lot builder, dossier export |
| Frontend and UI/UX Lead | Visual identity, maps, exporter screens, farmer view, responsiveness |
| AI, Product, and Video Lead | AI explanations, seed data, copy, video, registration files |

Pending: the team names the three members.

## 14. SDG 8 Fit

- **Market access:** legal agroforestry farmers stay in EU lots instead of being routed out (S13, S14).
- **Operational efficiency:** supplier data, checks, reviews, and dossiers move from spreadsheets and chat threads into one workflow.
- **Inclusive local growth:** farmers own their plot data and decide which exporters see it (S14).

## 15. Demo Story

About three minutes. Every on-screen name is fictional and labeled "Data contoh".

| Time | Scene |
| --- | --- |
| 0:00 to 0:20 | Hook: from 30 December 2026, coffee that cannot be traced to its plot cannot enter the EU through large importers. Figures: US$747 million of coffee to the EU in 2025 (S8), fewer than 1% of independent smallholders ready (S10). |
| 0:20 to 0:40 | Problem: Raka gets a buyer request for plot coordinates. His data sits in spreadsheets and WhatsApp. A satellite map marks Pak Asep's shade coffee as forest. |
| 0:40 to 1:10 | Command center, then the risk map. A drawn plot turns HIJAU. A second plot turns MERAH with loss in 2022 on the year slider. A third turns BIRU inside the forest estate. |
| 1:10 to 1:45 | Review workspace for the BIRU plot: before and after imagery, the AI summary with clickable numbers, and "Minta bukti ke petani". |
| 1:45 to 2:05 | Pak Asep's phone: one card, one request, a photo under the shade trees, sent. |
| 2:05 to 2:30 | Back on the exporter screen, the evidence appears without a reload. Raka records "Lolos dengan catatan". The lot builder refuses a delivery from the MERAH plot and routes it to a regular lot. |
| 2:30 to 2:50 | Dossier: GeoJSON and the print page. A buyer scans the QR code and sees the village and verification status. |
| 2:50 to 3:00 | Close: *Unggal siki aya kawitna.* Logo with aksara. |

## Pending Verification

- Pending: the team confirms the meaning and register of "Kawit" with a Sundanese speaker or lecturer and checks domain and Instagram availability.
- Pending: the team checks the outcome of the 2026 EUDR country classification review.
- Checked 2026-12-01: TRACES GeoJSON field names (`ProducerName`, `ProducerCountry`, `ProductionPlace`, `Area`) from the TRACES GeoJSON description updated 17 August 2026; details in `docs/ARCHITECTURE.md` section 6.1.
- Checked 2026-12-01: JRC GFC2020 V4 and Hansen GFC v1.13 are CC BY 4.0, geoBoundaries Indonesia ADM2 is CC BY 3.0 IGO (credits in `docs/ARCHITECTURE.md` section 5). Pending: the forestry ministry forest-estate layer; the demo uses sample polygons labeled "Data contoh". Pending: EOX Sentinel-2 cloudless 2018 to 2025 is non-commercial only.
- Pending: the team checks which documents prove legal coffee farming on Perhutani land (LMDH cooperation agreements, social forestry permits) for the BIRU checklist.

## Sources

| ID | Source |
| --- | --- |
| S1 | Regulation (EU) 2025/2650, https://eur-lex.europa.eu/eli/reg/2025/2650/oj ; Commission update on dates, https://environment.ec.europa.eu/news/commission-updates-product-scope-and-tools-support-eudr-2026-07-13_en |
| S2 | Linklaters, country risk classification, https://sustainablefutures.linklaters.com/post/102kcd4/eu-deforestation-regulation-country-risk-classification-adopted-by-the-commissio |
| S3 | EU Capacity4dev, point and polygon rules, https://capacity4dev.europa.eu/media/251444/download/b7776da1-9c71-41cc-8b46-fc0097dadc80_en |
| S4 | JRC GFC2020 documentation, https://forobs.jrc.ec.europa.eu/GFC/v1 ; ESSD 2026 paper, https://essd.copernicus.org/articles/18/1331/2026/ |
| S5 | JRC accuracy assessment of GFC2020, https://publications.jrc.ec.europa.eu/repository/handle/JRC141231 |
| S6 | EU Green Forum, EUDR myth buster, https://green-forum.ec.europa.eu/deforestation-regulation-implementation/eudr-myth-buster_pt |
| S7 | Bisnis, RI asks the EU to exclude coffee and cocoa, https://ekonomi.bisnis.com/read/20250703/12/1890199/ri-minta-uni-eropa-kecualikan-kopi-dan-kakao-dari-eudr-ini-alasannya |
| S8 | Kontan, EUDR commodity exports to the EU 2025, https://industri.kontan.co.id/news/jelang-penerapan-eudr-traaceability-sawit-pekebun-swadaya-jadi-kendala |
| S9 | GoodStats, Indonesian coffee export volume 2025, https://goodstats.id/article/volume-ekspor-kopi-indonesia-2025-tembus-508-juta-ton-jadi-yang-tertinggi-dalam-1-dekade-terakhir-Wlef4 |
| S10 | ERIA TradePAG policy brief 2026, https://www.eria.org/uploads/1781508057-policy-brief-tradepag-navigating-the-european-union-deforestation-regulation-eudr-challenges-and-opportunities-for-indonesias-trade-bahasa-version.pdf/ |
| S11 | JawaPos, Perhutani coffee business, https://www.jawapos.com/ekonomi/2606030077/perhutani-perkuat-bisnis-kopi-berbasis-kelestarian-hutan-libatkan-puluhan-ribu-petani |
| S12 | GoodStats, top arabica regencies in West Java 2025, https://goodstats.id/article/10-daerah-penghasil-kopi-arabika-terbesar-di-jawa-barat-V56X1 |
| S13 | Kompas, Trase analysis of EUDR and coffee, https://lestari.kompas.com/read/2026/09/04/161113686/aturan-baru-uni-eropa-soal-deforestasi-bakal-ubah-pasar-kopi-dunia |
| S14 | Daily Coffee News on the IISD report, https://dailycoffeenews.com/2026/10/07/eudr-compliance-gaps-persist-for-smallholders-new-report-finds/ ; IISD report, https://www.iisd.org/publications/report/smallholders-european-union-deforestation-regulation |
| S15 | Kontan, coffee exporters to charge EUDR costs to buyers, https://industri.kontan.co.id/news/aturan-eudr-berlaku-akhir-2027-eksportir-kopi-ri-bakal-kenakan-biaya-ke-pembeli |
| S16 | Koltiva EUDR solutions, https://www.koltiva.com/eudrcompliance |
| S17 | Jabar Province, WIITEX 2026, https://jabarprov.go.id/en/berita/perkuat-produk-teh-kopi-dan-kakao-jabar-di-pasar-global-disperindag-gelar-wiitex-2026-24320 |
| S18 | Bisnis, Bank BJB and the Wanoja Coffee export, https://finansial.bisnis.com/read/20261028/90/2016397/bank-bjb-perkuat-pembiayaan-petani-bawa-potensi-kopi-jawa-barat-mendunia |
| S19 | iNews, Kopi Puntang exports to Europe, https://www.inews.id/finance/bisnis/top-banget-umkm-asal-pangalengan-ini-ekspor-kopi-hingga-ke-eropa/all |
| S20 | Investortrust, Java Halu Coffee export to the UK, https://investortrust.id/business/113832/kemendag-dan-pemprov-jabar-lepas-ekspor-kopi-senilai-rp2-64-miliar-ke-inggris |
| S21 | detikJabar, KHDPK allocation cut, https://www.detik.com/jabar/berita/d-8500603/khdpk-dipangkas-petani-hutan-jabar-protes |
| S22 | Daily Coffee News, Fairtrade free EUDR tool, https://dailycoffeenews.com/2026/06/16/fairtrade-launches-free-eudr-geolocation-tool-for-coffee-cooperatives/ |
| S23 | TechnoServe TerraTrac, https://www.technoserve.org/tns-labs/terratrac-eudr-compliance/ |
| S24 | TraceX, geo-mapping for coffee exporters in Indonesia, https://tracextech.com/eudr-geo-mapping/eudr-coffee-exporters-indonesia |
| S25 | AgTechNavigator, digital tools for smallholders, https://www.agtechnavigator.com/Article/2025/08/25/eudr-compliance-digital-tools-empower-smallholders-at-risk-of-being-sidelined |
| S26 | Global Forest Watch, tree cover loss data, https://www.globalforestwatch.org/blog/data-and-tools/2024-tree-cover-loss-data-explained/ |
| S27 | Mongabay, opinion on EUDR and the national dashboard, https://mongabay.co.id/2026/08/13/opini-uu-anti-deforestasi-uni-eropa-ancaman-atau-peluang/ |
| S28 | StoneX, EUDR compliance premium in Vietnam, https://www.stonex.com/en/insights/eudr-compliance-begins-to-command-a-premium-in-vietnam-s-coffee-market/ |
