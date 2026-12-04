"""Build the EU lot dossier: a TRACES GeoJSON file and the snapshot behind the print page.

Pure: takes rows already read from the database and returns plain values.

GeoJSON follows the TRACES description (updated 17 August 2026):
https://eudr.webcloud.ec.europa.eu/tracesnt/help/eudr-documentation/operator/geojson-description.html
TRACES processes only ProducerName, ProducerCountry, ProductionPlace, and Area (a number in
hectares, case-sensitive names) and ignores other properties. A lot holds many producers, so
every feature carries ProducerCountry, as the multiple-producer variant requires.
"""

from decimal import Decimal
from typing import Any

TRACES_PROPERTIES = ("ProducerName", "ProducerCountry", "ProductionPlace", "Area")
PRODUCER_COUNTRY = "ID"

# Shown on the print page. Indonesian because the exporter reads it as it is.
DATA_LIMITS = [
    "Peta hutan 2020 (JRC GFC2020 V4, resolusi 10 m) cenderung menandai kopi bernaungan dan agroforestri sebagai hutan. "
    "Akurasi keseluruhannya 91% dengan galat komisi kelas hutan 18%.",
    "Data kehilangan tutupan pohon (Hansen/UMD v1.13, resolusi 30 m) mencakup 2021 sampai 2025. "
    "UMD memproses ulang 2011 sampai 2025, jadi perbandingan antartahun perlu hati-hati.",
    "Kawasan hutan di demo ini adalah poligon contoh buatan tim (Data contoh), bukan batas resmi kementerian kehutanan.",
    "Kebun titik dianalisis sebagai lingkaran seluas luas yang dideklarasikan. Ini metode Kawit, bukan aturan EUDR.",
    "Status dihitung otomatis dari data satelit. Status selain Lolos cek diputuskan reviewer manusia berdasarkan bukti.",
    "Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.",
]


def production_place(label: str, village: str | None) -> str:
    return f"{label}, Desa {village}" if village else label


def trace_area(geometry_type: str, declared_area_ha: Decimal, area_ha: Decimal | None) -> float:
    """Hectares as a JSON number (TRACES reads the string "3" as 0). Polygons use the measured area."""
    value = area_ha if geometry_type == "Polygon" and area_ha is not None else declared_area_ha
    return float(round(Decimal(value), 4))


def build_geojson(plots: list[dict[str, Any]]) -> dict[str, Any]:
    """One feature per plot. Each plot dict has farmer, label, village, geometry (GeoJSON
    with six-decimal coordinates from PostGIS), declared_area_ha, and area_ha."""
    features = []
    for p in plots:
        geometry = p["geometry"]
        features.append({
            "type": "Feature",
            "properties": {
                "ProducerName": p["farmer"],
                "ProducerCountry": PRODUCER_COUNTRY,
                "ProductionPlace": production_place(p["label"], p.get("village")),
                "Area": trace_area(geometry["type"], p["declared_area_ha"], p.get("area_ha")),
            },
            "geometry": geometry,
        })
    return {"type": "FeatureCollection", "features": features}


def distinct(values: list[Any]) -> list[Any]:
    """Distinct JSON-like values in first-seen order."""
    out: list[Any] = []
    for v in values:
        if v not in out:
            out.append(v)
    return out
