"""Public origin data for the QR page. No sign-in, so it returns only aggregate, non-personal
fields: never farmer names, phone numbers, coordinates, or geometry (docs/PRD.md US-16)."""

from datetime import date, datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.db import transaction

router = APIRouter()


class Village(BaseModel):
    village: str
    kecamatan: str


class PublicLot(BaseModel):
    code: str
    market: str
    exporter: str
    # The exporter's business contact, for a buyer who wants to order; never a farmer's.
    exporter_city: str | None
    exporter_email: str | None
    is_demo: bool
    variety: str | None
    process: str | None
    altitude_min_m: int | None
    altitude_max_m: int | None
    harvest_season: str | None
    villages: list[Village]
    plots: int
    plots_verified: int
    plots_clear: int
    plots_reviewed: int
    deliveries: int
    weight_g: int
    first_delivery: date | None
    last_delivery: date | None
    dossier_at: datetime | None


# Read as the table owner, because the caller is anonymous; the select list is the only
# thing that keeps personal data out, so add columns here with care.
LOT_SQL = """
select l.id, l.code, l.market, l.harvest_season, l.variety, l.process, l.altitude_min_m, l.altitude_max_m,
  e.name as exporter, e.city as exporter_city, e.contact_email as exporter_email, e.is_demo
from lots l join exporters e on e.id = l.exporter_id
where l.public_slug = %s
"""

ITEMS_SQL = """
with items as (
  select d.plot_id, d.weight_g, d.delivered_on, g.village, g.kecamatan
  from lot_items li
  join deliveries d on d.id = li.delivery_id
  join farmers f on f.id = d.farmer_id
  left join farmer_groups g on g.id = f.group_id
  where li.lot_id = %(lot)s
), plots as (
  select distinct i.plot_id,
    public.plot_is_verified(i.plot_id) as verified,
    (select c.status from plot_checks c where c.plot_id = i.plot_id order by c.computed_at desc, c.id desc limit 1) as status
  from items i where i.plot_id is not null
)
select
  (select count(*) from items) as deliveries,
  (select coalesce(sum(weight_g), 0) from items) as weight_g,
  (select min(delivered_on) from items) as first_delivery,
  (select max(delivered_on) from items) as last_delivery,
  (select count(*) from plots) as plots,
  (select count(*) from plots where verified) as plots_verified,
  (select count(*) from plots where verified and status = 'HIJAU') as plots_clear,
  (select count(*) from plots where verified and status <> 'HIJAU') as plots_reviewed,
  (select coalesce(json_agg(distinct jsonb_build_object('village', village, 'kecamatan', kecamatan)), '[]')
     from items where village is not null) as villages,
  (select max(created_at) from dossiers where lot_id = %(lot)s) as dossier_at
"""


@router.get("/public/lots/{public_slug}")
def public_lot(public_slug: str) -> PublicLot:
    with transaction() as conn:
        lot = conn.execute(LOT_SQL, (public_slug,)).fetchone()
        if lot is None:
            raise HTTPException(status_code=404, detail="Lot tidak ditemukan")
        row = conn.execute(ITEMS_SQL, {"lot": lot["id"]}).fetchone()
    assert row is not None
    villages = sorted((Village(**v) for v in row["villages"]), key=lambda v: (v.kecamatan, v.village))
    return PublicLot(
        code=lot["code"],
        market=lot["market"],
        exporter=lot["exporter"],
        exporter_city=lot["exporter_city"],
        exporter_email=lot["exporter_email"],
        is_demo=lot["is_demo"],
        variety=lot["variety"],
        process=lot["process"],
        altitude_min_m=lot["altitude_min_m"],
        altitude_max_m=lot["altitude_max_m"],
        harvest_season=lot["harvest_season"],
        villages=villages,
        plots=row["plots"],
        plots_verified=row["plots_verified"],
        plots_clear=row["plots_clear"],
        plots_reviewed=row["plots_reviewed"],
        deliveries=row["deliveries"],
        weight_g=row["weight_g"],
        first_delivery=row["first_delivery"],
        last_delivery=row["last_delivery"],
        dossier_at=row["dossier_at"],
    )
