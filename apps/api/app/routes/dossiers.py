import json
import urllib.error
from datetime import UTC, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from psycopg.types.json import Jsonb
from pydantic import BaseModel

from app import storage
from app.limits import per_minute
from app.db import acting_as, transaction
from app.dossier import DATA_LIMITS, build_geojson, distinct

router = APIRouter()

BUCKET = "dossiers"


class Dossier(BaseModel):
    id: str
    lot_id: str
    geojson_path: str
    plots: int
    deliveries: int
    weight_g: int
    created_at: datetime


# Every delivery in the lot, read as the caller: plots RLS hides a plot whose farmer revoked
# consent, so such a delivery comes back without plot data and fails the re-check below.
ITEMS_SQL = """
select d.id, d.weight_g, d.delivered_on, d.plot_id, f.name as farmer, g.name as farmer_group,
       g.village, g.kecamatan, p.label, p.declared_area_ha, p.area_ha,
       st_asgeojson(p.geom, 6) as geometry,
       p.id is not null and public.plot_is_verified(p.id) as verified,
       public.has_active_consent(d.farmer_id, %(exporter)s) as consent
from lot_items li
join deliveries d on d.id = li.delivery_id
join farmers f on f.id = d.farmer_id
left join farmer_groups g on g.id = f.group_id
left join plots p on p.id = d.plot_id
where li.lot_id = %(lot)s
order by d.delivered_on, d.id
"""

CHECKS_SQL = """
select distinct on (plot_id) id, plot_id, status, reason_codes, analysis_area_ha, forest2020_ha,
       loss_total_ha, estate_overlap_ha, thresholds, data_version, computed_at
from plot_checks where plot_id = any(%s) order by plot_id, computed_at desc
"""

REVIEWS_SQL = """
select distinct on (check_id) check_id, decision, reason, created_at
from reviews where check_id = any(%s) order by check_id, created_at desc
"""


def _ineligible(items: list[dict[str, Any]]) -> list[str]:
    """The dossier step re-checks the EU rule: consent can be revoked after a delivery entered the lot."""
    names = []
    for item in items:
        if item["label"] is None or not item["verified"] or not item["consent"]:
            names.append(f"{item['farmer']} ({item['label'] or 'tanpa kebun'})")
    return names


@router.post("/lots/{lot_uuid}/dossier")
def create_dossier(lot_uuid: UUID, user_id: str = Depends(per_minute(10))) -> Dossier:
    lot_id = str(lot_uuid)
    with transaction() as conn:
        with acting_as(conn, user_id):
            lot = conn.execute(
                "select l.id, l.code, l.market, l.harvest_season, l.exporter_id, e.name as exporter, e.is_demo "
                "from lots l join exporters e on e.id = l.exporter_id "
                "where l.id = %s and l.exporter_id = public.current_exporter_id()",
                (lot_id,),
            ).fetchone()
            if lot is None:
                raise HTTPException(status_code=404, detail="Lot tidak ditemukan")
            if lot["market"] != "eu":
                raise HTTPException(status_code=422, detail="Dossier hanya untuk lot Eropa")
            items = conn.execute(ITEMS_SQL, {"lot": lot_id, "exporter": lot["exporter_id"]}).fetchall()
            if not items:
                raise HTTPException(status_code=422, detail="Lot belum berisi setoran")
            blocked = _ineligible(items)
            if blocked:
                shown = ", ".join(blocked[:3]) + (f", dan {len(blocked) - 3} lainnya" if len(blocked) > 3 else "")
                raise HTTPException(
                    status_code=409,
                    detail=f"{len(blocked)} setoran tidak lagi memenuhi syarat lot Eropa: {shown}. "
                    "Keluarkan dari lot dulu, lalu buat dossier lagi.",
                )
            plot_ids = distinct([str(i["plot_id"]) for i in items])
            checks = {str(c["plot_id"]): c for c in conn.execute(CHECKS_SQL, (plot_ids,)).fetchall()}
            reviews = {
                str(r["check_id"]): r
                for r in conn.execute(REVIEWS_SQL, ([str(c["id"]) for c in checks.values()],)).fetchall()
            }

        meta = conn.execute("select value from ref_meta where key = 'sources'").fetchone()
        # Approved legal-basis texts for the reasons behind these plots' statuses (A-02); drafts never ship.
        reason_codes = distinct([code for c in checks.values() for code in c["reason_codes"]])
        legal_basis = conn.execute(
            "select reason_code, claims from legal_basis where approved_at is not null and reason_code = any(%s) "
            "order by reason_code", (reason_codes,)).fetchall()
        dossier_id = str(uuid4())
        generated_at = datetime.now(UTC)
        plots = _plots(items, plot_ids, checks, reviews)
        geojson = build_geojson(plots)
        path = f"{lot['exporter_id']}/{lot_id}/{dossier_id}.geojson"
        weight_g = sum(int(i["weight_g"]) for i in items)
        snapshot = {
            "lot": {"code": lot["code"], "market": lot["market"], "harvest_season": lot["harvest_season"]},
            "exporter": {"name": lot["exporter"], "is_demo": lot["is_demo"]},
            "generated_at": generated_at.isoformat(),
            "totals": {
                "plots": len(plots),
                "farmers": len({p["farmer"] for p in plots}),
                "deliveries": len(items),
                "weight_g": weight_g,
            },
            "plots": [{k: v for k, v in p.items() if k != "geometry"} for p in plots],
            "deliveries": [
                {"id": str(i["id"]), "plot_id": str(i["plot_id"]), "delivered_on": i["delivered_on"].isoformat(),
                 "weight_g": int(i["weight_g"])}
                for i in items
            ],
            "thresholds": distinct([c["thresholds"] for c in checks.values()]),
            "data_versions": distinct([c["data_version"] for c in checks.values()]),
            "sources": meta["value"] if meta else {},
            "limits": DATA_LIMITS,
            "legal_basis": [{"reason_code": r["reason_code"], "claims": r["claims"]} for r in legal_basis],
            "geojson": {"path": path, "features": len(geojson["features"])},
        }

        row = conn.execute(
            "insert into dossiers (id, lot_id, snapshot, geojson_path, created_at) values (%s, %s, %s, %s, %s) "
            "returning created_at",
            (dossier_id, lot_id, Jsonb(_jsonable(snapshot)), path, generated_at),
        ).fetchone()
        conn.execute(
            "insert into audit_logs (actor_id, exporter_id, action, entity, entity_id, detail) "
            "values (%s, %s, 'dossier.created', 'lot', %s, %s)",
            (user_id, lot["exporter_id"], lot_id,
             Jsonb({"dossier_id": dossier_id, "plots": len(plots), "weight_g": weight_g})),
        )
        # Uploaded last: if it fails, the transaction rolls back and no dossier row points at a missing file.
        try:
            storage.upload(BUCKET, path, json.dumps(geojson, ensure_ascii=False).encode(), "application/geo+json")
        except (urllib.error.URLError, OSError) as error:
            raise HTTPException(status_code=503, detail="File GeoJSON gagal disimpan. Coba lagi.") from error
        assert row is not None
        return Dossier(id=dossier_id, lot_id=lot_id, geojson_path=path, plots=len(plots),
                       deliveries=len(items), weight_g=weight_g, created_at=row["created_at"])


def _plots(items: list[dict[str, Any]], plot_ids: list[str], checks: dict[str, Any],
           reviews: dict[str, Any]) -> list[dict[str, Any]]:
    by_plot: dict[str, dict[str, Any]] = {}
    for item in items:
        pid = str(item["plot_id"])
        entry = by_plot.setdefault(pid, {"item": item, "deliveries": 0, "weight_g": 0})
        entry["deliveries"] += 1
        entry["weight_g"] += int(item["weight_g"])
    plots = []
    for pid in plot_ids:
        item, check = by_plot[pid]["item"], checks[pid]
        review = reviews.get(str(check["id"]))
        geometry = json.loads(item["geometry"])
        plots.append({
            "id": pid,
            "label": item["label"],
            "farmer": item["farmer"],
            "group": item["farmer_group"],
            "village": item["village"],
            "kecamatan": item["kecamatan"],
            "geometry_type": geometry["type"],
            "geometry": geometry,
            "declared_area_ha": item["declared_area_ha"],
            "area_ha": item["area_ha"],
            "status": check["status"],
            "reason_codes": list(check["reason_codes"]),
            "check": {
                "id": str(check["id"]),
                "analysis_area_ha": check["analysis_area_ha"],
                "forest2020_ha": check["forest2020_ha"],
                "loss_total_ha": check["loss_total_ha"],
                "estate_overlap_ha": check["estate_overlap_ha"],
                "computed_at": check["computed_at"],
            },
            "review": None if review is None else {
                "decision": review["decision"], "reason": review["reason"], "created_at": review["created_at"],
            },
            "deliveries": by_plot[pid]["deliveries"],
            "weight_g": by_plot[pid]["weight_g"],
        })
    plots.sort(key=lambda p: (p["farmer"], p["label"]))
    return plots


def _jsonable(value: Any) -> Any:
    """Decimals stay exact as strings (areas keep four decimals); datetimes become ISO strings."""
    if isinstance(value, dict):
        return {k: _jsonable(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_jsonable(v) for v in value]
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, Decimal):
        return str(value)
    return value
