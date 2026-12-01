"""Plot geometry rules from docs/ARCHITECTURE.md section 6. Pure: no database access.

Messages are Indonesian because the web shows them to the exporter as they are.
The demo-area rule needs PostGIS and lives in app/geo/measure.py.
"""

from decimal import Decimal

from shapely import Point, Polygon
from shapely.geometry.base import BaseGeometry
from shapely.validation import explain_validity

from app.engine.status import MAX_POINT_AREA_HA, to_area


class GeometryError(ValueError):
    pass


def _six_decimals(value: float) -> bool:
    return abs(value - round(value, 6)) < 1e-9


def validate_plot(geom: BaseGeometry, declared_area_ha: Decimal | float | str) -> None:
    """Raise GeometryError with the message to show, or return when the plot is valid."""
    if not isinstance(geom, (Point, Polygon)):
        raise GeometryError("Kebun harus berupa titik atau poligon")
    if geom.is_empty:
        raise GeometryError("Lokasi kebun kosong")
    if to_area(declared_area_ha) <= 0:
        raise GeometryError("Luas kebun harus lebih dari 0 ha")

    coords = list(geom.exterior.coords) if isinstance(geom, Polygon) else list(geom.coords)
    for lon, lat, *_ in coords:
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise GeometryError("Koordinat harus bujur dan lintang WGS84")
        if not (_six_decimals(lon) and _six_decimals(lat)):
            raise GeometryError("Koordinat harus enam angka desimal")

    if isinstance(geom, Point):
        if to_area(declared_area_ha) > MAX_POINT_AREA_HA:
            raise GeometryError("Kebun di atas 4 ha harus digambar sebagai poligon")
        return

    if len(geom.interiors) > 0:
        raise GeometryError("Batas kebun tidak boleh berlubang")
    if not geom.is_valid:
        reason = explain_validity(geom)
        if "Self-intersection" in reason or "Ring Self-intersection" in reason:
            raise GeometryError("Batas kebun saling berpotongan")
        raise GeometryError("Batas kebun tidak valid")
