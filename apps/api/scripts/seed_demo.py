"""Generate the demo data set on top of supabase/seed.sql and check every plot with the engine.

Run from apps/api after `supabase db reset` and `tools/geoprep/load.py`:
    uv run python -m scripts.seed_demo            # refuses if already seeded
    uv run python -m scripts.seed_demo --reset    # demo reset: back to the seed state, then seed again
Env: DATABASE_URL. The hosted demo is reset the same way with --env-file .env.hosted before a recording
or judging, so every juror starts from the same story; run scripts.warm_ai afterwards when OpenAI is set.

Every name is fictional and flagged is_demo ("Data contoh"). No phone numbers are generated:
an invented Indonesian number may belong to a real person, and R-02 builds wa.me links from them.
Plot status comes only from app.checks.run_check, never from this script.
"""

import argparse
import math
import os
import random
from collections import Counter
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal

import psycopg
from psycopg.rows import dict_row
from shapely import Point, Polygon, wkb

from app.checks import run_check
from app.geo.validate import round6, validate_plot

EXPORTER = "d0000000-0000-0000-0000-0000000000e1"
# Rows from supabase/seed.sql; tests and the demo script rely on them, so they are never removed.
FIXED_FARMERS = ["d0000000-0000-0000-0000-0000000000f1", "d0000000-0000-0000-0000-0000000000f2",
                 "d0000000-0000-0000-0000-0000000000f3"]
FIXED_GROUP = "d0000000-0000-0000-0000-0000000000a1"
# The seed.sql values of the fixed rows, so a reset undoes edits made through the app.
# tests/test_seed_demo.py checks that they still match seed.sql.
FIXED_GROUP_ROW = ("Kelompok Tani Margamulya", "Margamulya", "Pangalengan")
FIXED_FARMER_ROWS = {  # id: name, doc_status, consent method
    FIXED_FARMERS[0]: ("Pak Asep", "lmdh", "app"),
    FIXED_FARMERS[1]: ("Ibu Euis", "stdb", "paper_form"),
    FIXED_FARMERS[2]: ("Pak Dadang", "none", "paper_form"),
}
FIXED_PLOTS = {  # id: farmer, label, geometry; every fixed plot is 0.5 ha
    "d0000000-0000-0000-0000-0000000000c1": (FIXED_FARMERS[0], "Kebun Cibeureum", "POINT(107.500000 -7.148000)"),
    "d0000000-0000-0000-0000-0000000000c2": (FIXED_FARMERS[0], "Kebun Leuweung Malabar", "POINT(107.596000 -7.272000)"),
    "d0000000-0000-0000-0000-0000000000c3": (FIXED_FARMERS[1], "Kebun Pasir Jambu", "POINT(107.604000 -7.300000)"),
    "d0000000-0000-0000-0000-0000000000c4": (FIXED_FARMERS[2], "Kebun Cikembang", "POINT(107.568000 -7.214000)"),
}
SEASON = (date(2026, 5, 1), date(2026, 9, 30))
RANDOM_SEED = 2026


@dataclass(frozen=True)
class Group:
    name: str
    village: str
    kecamatan: str
    center: tuple[float, float]  # lon, lat
    forest_land: bool  # farms on Perhutani land through an LMDH agreement
    farmers: int


# Three forest-land groups sit at the edge of the sample forest estate polygons from tools/geoprep,
# so part of their plots fall inside it (BIRU), close to the 23% of Perhutani coffee in the forest estate (S7).
GROUPS = [
    Group("Kelompok Tani Margamulya", "Margamulya", "Pangalengan", (107.585, -7.223), True, 47),
    Group("Kelompok Tani Pulosari", "Pulosari", "Pangalengan", (107.545, -7.170), False, 50),
    Group("Kelompok Tani Lamajang", "Lamajang", "Pangalengan", (107.600, -7.150), False, 50),
    Group("Kelompok Tani Cibeureum", "Cibeureum", "Kertasari", (107.680, -7.224), True, 50),
    Group("Kelompok Tani Tarumajaya", "Tarumajaya", "Kertasari", (107.715, -7.245), False, 50),
    Group("Kelompok Tani Laksana", "Laksana", "Ibun", (107.770, -7.066), True, 50),
]

FIRST = ["Asep", "Dadang", "Ujang", "Encep", "Cecep", "Dede", "Yayan", "Iwan", "Engkos", "Odih", "Usep", "Wawan",
         "Jajang", "Agus", "Atep", "Endang", "Hendi", "Kusnadi", "Mamat", "Nana", "Ade", "Rohman", "Tatang", "Yudi",
         "Euis", "Iis", "Neneng", "Imas", "Enok", "Cucu", "Lilis", "Yati", "Popon", "Entin", "Ai", "Titin"]
LAST = ["Saepudin", "Sutisna", "Hidayat", "Supriatna", "Rahmat", "Suherman", "Kurniawan", "Sopandi", "Mulyana",
        "Komarudin", "Setiawan", "Hermawan", "Ruhiyat", "Gunawan", "Sukmana", "Wahyudin", "Rustandi", "Juhana"]


def demo_area(conn: psycopg.Connection) -> Polygon:
    row = conn.execute("select st_asbinary(st_union(geom)) as g from ref_admin where level = 'demo_area'").fetchone()
    if row is None or row["g"] is None:
        raise SystemExit("Load the reference layers first: tools/geoprep/load.py")
    return wkb.loads(bytes(row["g"]))


def offset(center: tuple[float, float], rng: random.Random, radius_km: float) -> tuple[float, float]:
    """A point within radius_km of center; uniform over the disc."""
    distance = radius_km * math.sqrt(rng.random())
    angle = rng.random() * 2 * math.pi
    lon = center[0] + distance * math.cos(angle) / (111.32 * math.cos(math.radians(center[1])))
    lat = center[1] + distance * math.sin(angle) / 110.57
    return lon, lat


def polygon_around(center: tuple[float, float], area_ha: float, rng: random.Random) -> Polygon:
    """An irregular five- or six-sided field of roughly area_ha."""
    corners = rng.choice([5, 6])
    radius_m = math.sqrt(area_ha * 10000 / (0.5 * corners * math.sin(2 * math.pi / corners)))
    ring = []
    for i in range(corners):
        angle = 2 * math.pi * i / corners + rng.uniform(-0.2, 0.2)
        r = radius_m * rng.uniform(0.85, 1.1)
        ring.append((center[0] + r * math.cos(angle) / (111320 * math.cos(math.radians(center[1]))),
                     center[1] + r * math.sin(angle) / 110570))
    return Polygon(ring)


def plot_shape(group: Group, area: Polygon, rng: random.Random) -> tuple[Point | Polygon, Decimal]:
    """A valid plot inside the demo area: mostly points up to 2 ha, about 1 in 20 a polygon."""
    while True:
        center = offset(group.center, rng, radius_km=3.0)
        if rng.random() < 0.05:
            declared = round(rng.uniform(1.5, 6.0), 2)
            geom = round6(polygon_around(center, declared, rng))
        else:
            declared = round(rng.choice([0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1.0, 1.2, 1.5, 2.0]), 2)
            geom = round6(Point(center))
        if area.covers(geom):
            validate_plot(geom, Decimal(str(declared)))
            return geom, Decimal(str(declared))


def seed_lots(conn: psycopg.Connection) -> dict[str, int]:
    """One EU container lot from verified plots and one regular lot. The EU lot guard still runs.

    Deliveries from the four core plots stay unassigned: the demo story adds them live.
    """
    eu = conn.execute(
        "insert into lots (exporter_id, code, market, harvest_season, public_slug, variety, process, altitude_min_m, altitude_max_m) "
        "values (%s, 'EU-2026-01', 'eu', '2026', 'contoh', 'Sigarar Utang, Lini S 795', 'Full washed', 1300, 1600) returning id",
        (EXPORTER,),
    ).fetchone()["id"]
    regular = conn.execute(
        "insert into lots (exporter_id, code, market, harvest_season, public_slug, variety, process, altitude_min_m, altitude_max_m) "
        "values (%s, 'REG-2026-01', 'reguler', '2026', 'reguler-2026-01', 'Sigarar Utang', 'Natural', 1200, 1500) returning id",
        (EXPORTER,),
    ).fetchone()["id"]
    candidates = conn.execute(
        "select d.id, d.weight_g, public.plot_is_verified(d.plot_id) as verified from deliveries d "
        "where d.exporter_id = %s and not (d.farmer_id = any(%s::uuid[])) order by d.delivered_on, d.id",
        (EXPORTER, FIXED_FARMERS),
    ).fetchall()
    # One 20-foot container: 320 bags of 60 kg (docs/BUSINESS.md section 8.2).
    eu_grams = regular_grams = 0
    for row in candidates:
        if row["verified"] and eu_grams + row["weight_g"] <= 19_200_000:
            conn.execute("insert into lot_items (lot_id, delivery_id) values (%s, %s)", (eu, row["id"]))
            eu_grams += row["weight_g"]
        elif not row["verified"] and regular_grams < 6_000_000:
            conn.execute("insert into lot_items (lot_id, delivery_id) values (%s, %s)", (regular, row["id"]))
            regular_grams += row["weight_g"]
    return {"eu_kg": eu_grams // 1000, "regular_kg": regular_grams // 1000}


def reset(conn: psycopg.Connection) -> None:
    """Remove everything the demo exporter gained through the app and restore the seed.sql rows.

    Audit logs stay. shortcut: evidence photos and dossier files stay in their private buckets with no
    row pointing at them; remove them through the Storage API if the buckets grow.
    """
    fixed_plots = list(FIXED_PLOTS)
    exporter_plots = "select p.id from plots p join farmers f on f.id = p.farmer_id where f.created_by_exporter = %s"
    conn.execute("delete from lots where exporter_id = %s", (EXPORTER,))  # lot_items and dossiers cascade
    conn.execute("delete from deliveries where exporter_id = %s", (EXPORTER,))
    conn.execute("delete from evidence_requests where exporter_id = %s", (EXPORTER,))  # their evidence cascades
    conn.execute(f"delete from evidence where plot_id in ({exporter_plots})", (EXPORTER,))
    # Plots, checks, reviews, consents, and phone numbers of these farmers cascade.
    conn.execute("delete from farmers where created_by_exporter = %s and not (id = any(%s::uuid[]))",
                 (EXPORTER, FIXED_FARMERS))
    conn.execute("delete from plots where farmer_id = any(%s::uuid[]) and not (id = any(%s::uuid[]))",
                 (FIXED_FARMERS, fixed_plots))
    # The fixed plots are checked again by seed(); old checks and their reviews would only pile up.
    conn.execute("delete from plot_checks where plot_id = any(%s::uuid[])", (fixed_plots,))
    conn.execute(
        "delete from ai_texts a where not exists (select 1 from plot_checks c where c.id = a.source_id) "
        "and not exists (select 1 from evidence_requests r where r.id = a.source_id)"
    )
    for plot_id, (farmer_id, label, wkt) in FIXED_PLOTS.items():
        conn.execute(
            "insert into plots (id, farmer_id, label, geom, declared_area_ha) "
            "values (%s, %s, %s, st_geomfromtext(%s, 4326), 0.5) "
            "on conflict (id) do update set label = excluded.label, geom = excluded.geom, "
            "declared_area_ha = excluded.declared_area_ha, area_ha = null, updated_at = now()",
            (plot_id, farmer_id, label, wkt),
        )
    conn.execute("update farmer_groups set name = %s, village = %s, kecamatan = %s where id = %s",
                 (*FIXED_GROUP_ROW, FIXED_GROUP))
    conn.execute("delete from consents where farmer_id = any(%s::uuid[])", (FIXED_FARMERS,))
    conn.execute("delete from farmer_private where farmer_id = any(%s::uuid[])", (FIXED_FARMERS,))
    for farmer_id, (name, doc, method) in FIXED_FARMER_ROWS.items():
        # Deliveries and Pak Asep's account keep the app from deleting these farmers, so an update is enough.
        restored = conn.execute(
            "update farmers set name = %s, doc_status = %s, group_id = %s where id = %s", (name, doc, FIXED_GROUP, farmer_id)
        ).rowcount
        if restored != 1:
            raise SystemExit(f"Fixed farmer {farmer_id} is missing; run supabase db reset (local) or restore seed.sql rows.")
        conn.execute(
            "insert into consents (farmer_id, exporter_id, method, granted_at) values (%s, %s, %s, now())",
            (farmer_id, EXPORTER, method),
        )
    conn.execute("delete from farmer_groups where exporter_id = %s and id <> %s", (EXPORTER, FIXED_GROUP))


def seed(conn: psycopg.Connection) -> dict:
    rng = random.Random(RANDOM_SEED)
    area = demo_area(conn)
    used_names: set[str] = {"Pak Asep", "Ibu Euis", "Pak Dadang"}
    plot_ids: list[str] = [r["id"] for r in conn.execute(
        "select id::text from plots where farmer_id = any(%s::uuid[])", (FIXED_FARMERS,)).fetchall()]
    deliverers: list[tuple[str, str]] = [(r["farmer_id"], r["id"]) for r in conn.execute(
        "select farmer_id::text, id::text from plots where farmer_id = any(%s::uuid[])", (FIXED_FARMERS,)).fetchall()]
    consent_counts: Counter[str] = Counter()

    for group in GROUPS:
        if group.name == "Kelompok Tani Margamulya":
            group_id = FIXED_GROUP
        else:
            group_id = conn.execute(
                "insert into farmer_groups (exporter_id, name, village, kecamatan) values (%s, %s, %s, %s) returning id",
                (EXPORTER, group.name, group.village, group.kecamatan),
            ).fetchone()["id"]

        for _ in range(group.farmers):
            name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
            while name in used_names:
                name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
            used_names.add(name)
            doc = (rng.choices(["lmdh", "ps_permit", "none"], [70, 20, 10])[0] if group.forest_land
                   else rng.choices(["shm", "stdb", "none"], [45, 35, 20])[0])
            farmer_id = conn.execute(
                "insert into farmers (group_id, created_by_exporter, name, doc_status, is_demo) "
                "values (%s, %s, %s, %s, true) returning id::text",
                (group_id, EXPORTER, name, doc),
            ).fetchone()["id"]

            # Most farmers signed the paper form; a few have not yet, a few revoked.
            consent = rng.choices(["active", "none", "revoked"], [92, 5, 3])[0]
            consent_counts[consent] += 1
            if consent == "none":
                continue
            granted = date(2026, 3, 1) + timedelta(days=rng.randrange(60))
            conn.execute(
                "insert into consents (farmer_id, exporter_id, method, granted_at, revoked_at) values (%s, %s, %s, %s, %s)",
                (farmer_id, EXPORTER, rng.choice(["paper_form", "paper_form", "app"]), granted,
                 granted + timedelta(days=120) if consent == "revoked" else None),
            )
            if consent == "revoked":
                continue
            for n in range(1 if rng.random() < 0.75 else 2):
                geom, declared = plot_shape(group, area, rng)
                plot_id = conn.execute(
                    "insert into plots (farmer_id, label, geom, declared_area_ha) "
                    "values (%s, %s, st_geomfromtext(%s, 4326), %s) returning id::text",
                    (farmer_id, f"Kebun {name.split()[0]} {n + 1}", geom.wkt, declared),
                ).fetchone()["id"]
                plot_ids.append(plot_id)
                deliverers.append((farmer_id, plot_id))

    # One harvest season of green-bean deliveries for every mapped plot.
    deliveries = 0
    days = (SEASON[1] - SEASON[0]).days
    for farmer_id, plot_id in deliverers:
        for _ in range(rng.randint(1, 3)):
            conn.execute(
                "insert into deliveries (exporter_id, farmer_id, plot_id, weight_g, price_per_kg_rp, delivered_on) "
                "values (%s, %s, %s, %s, %s, %s)",
                (EXPORTER, farmer_id, plot_id, rng.randrange(25, 301, 5) * 1000,
                 rng.randrange(95_000, 125_001, 500), SEASON[0] + timedelta(days=rng.randrange(days + 1))),
            )
            deliveries += 1

    statuses = Counter(run_check(conn, plot_id).status for plot_id in plot_ids)
    lots = seed_lots(conn)
    return {
        "groups": len(GROUPS),
        "farmers": sum(g.farmers for g in GROUPS) + len(FIXED_FARMERS),
        "consent": dict(consent_counts),
        "plots": len(plot_ids),
        "deliveries": deliveries,
        "statuses": dict(statuses),
        "lots": lots,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--reset", action="store_true", help="remove generated rows before seeding")
    args = parser.parse_args()
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        conn.execute("set search_path = public, extensions")
        if args.reset:
            reset(conn)
        elif conn.execute("select count(*) as n from farmers where is_demo").fetchone()["n"] > len(FIXED_FARMERS):
            raise SystemExit("Demo data already present. Run with --reset to rebuild it.")
        summary = seed(conn)
    print(summary)


if __name__ == "__main__":
    main()
