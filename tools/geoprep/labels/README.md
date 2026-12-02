# Labelling protocol for the coffee signal (G-04)

These 360 points test whether the Forest Data Partnership coffee model can be trusted in the Kawit demo area (Pangalengan, Kertasari, Ibun) before reviewers see it (`docs/ARCHITECTURE.md` section 5.2). The labels are the ground truth, so they come from people, never from a model.

## Files

| File | Use |
| --- | --- |
| `sample_points.kml` | Open in Google Earth Pro. One placemark per point, named by id. |
| `labels_template.csv` | Fill in one row per point. Save it as `labels.csv` in this folder. |
| `sample_points.csv`, `sample_meta.json` | For the evaluation only. They contain the stratum, which reveals the model's answer, so **do not open them while labelling**. |

The points were drawn at random in four strata (FDP coffee probability at or above 0.33 or not, crossed with JRC forest 2020 or not), 90 each, at least 640 m apart, then shuffled and numbered, so the id says nothing about the stratum.

## How to label a point

1. In Google Earth Pro, open `sample_points.kml`, fly to the point, and open historical imagery (the clock icon). Use the clearest image closest to **2020**; check one later image as well.
2. Look at the 10 m around the point and its surroundings. Decide what the land was in 2020.
3. Write the label, your confidence, and what you saw.

## Labels

| Label | Use when |
| --- | --- |
| `kopi_naungan` | Coffee rows or bushes under a scattered or partial canopy of shade trees (agroforestry). |
| `kopi_terbuka` | Coffee in the open, without a tree canopy over it. |
| `teh` | Tea: dense, low, evenly clipped hedgerows, usually in large estate blocks with paths. |
| `hutan_alam` | Natural or near-natural forest: closed, uneven canopy with no visible crop rows. |
| `pertanian_lain` | Other farming: vegetables, rice, potato, horticulture, fallow fields, other tree crops. |
| `lainnya` | Settlement, road, water, bare land, or anything else. |
| `tidak_yakin` | You cannot tell. Points with this label are left out of the evaluation, so use it rather than guessing. |

Dense shade coffee can look like forest from above. Only label `kopi_naungan` when you can see coffee or have corroborating evidence (for example a known farm, StreetView, or a clear transition from visible coffee rows). Otherwise use `tidak_yakin`.

## Columns

| Column | Content |
| --- | --- |
| `label` | One label from the table above. |
| `confidence` | `tinggi`, `sedang`, or `rendah`. |
| `evidence` | A short note: what you saw, the image date, any other evidence. |
| `labeller` | Your name or initials. |
| `labelled_on` | The date you labelled, YYYY-MM-DD. |

If two people label, each fills their own copy (`labels_<initials>.csv`), and the evaluation reports their agreement before the disagreements are settled.

## Before the labels are opened

The bar a signal must pass is fixed before anyone sees the results: coffee precision of at least 0.80 inside JRC forest 2020, with recall reported beside it (`docs/ARCHITECTURE.md` section 5.2). Change it, if at all, before the labels are done.
