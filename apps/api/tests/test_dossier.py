"""TRACES GeoJSON shape. Property names copied from the TRACES GeoJSON description
(updated 17 August 2026); TRACES matches them case-sensitively and ignores any others."""

from decimal import Decimal

from app.dossier import build_geojson, distinct, trace_area

POINT = {"type": "Point", "coordinates": [107.601234, -7.201234]}
POLYGON = {
    "type": "Polygon",
    "coordinates": [[[107.6, -7.2], [107.601, -7.2], [107.601, -7.201], [107.6, -7.2]]],
}


def plot(geometry: dict, **extra: object) -> dict:
    return {"farmer": "Pak Asep", "label": "Kebun Cibeureum", "village": "Margamulya",
            "geometry": geometry, "declared_area_ha": Decimal("0.8500"), "area_ha": None, **extra}


def test_feature_collection_with_exact_traces_properties() -> None:
    doc = build_geojson([plot(POINT), plot(POLYGON, area_ha=Decimal("1.2345"))])
    assert doc["type"] == "FeatureCollection"
    assert len(doc["features"]) == 2
    for feature in doc["features"]:
        assert feature["type"] == "Feature"
        assert list(feature["properties"]) == ["ProducerName", "ProducerCountry", "ProductionPlace", "Area"]
        assert feature["properties"]["ProducerCountry"] == "ID"
        # A string Area is read as 0 by TRACES.
        assert isinstance(feature["properties"]["Area"], float)
    point, polygon = doc["features"]
    assert point["geometry"] == POINT  # [longitude, latitude], not nested
    assert point["properties"]["Area"] == 0.85
    assert point["properties"]["ProductionPlace"] == "Kebun Cibeureum, Desa Margamulya"
    ring = polygon["geometry"]["coordinates"][0]
    assert ring[0] == ring[-1]
    assert polygon["properties"]["Area"] == 1.2345  # polygons carry the measured area


def test_area_falls_back_to_declared_for_unmeasured_polygon() -> None:
    assert trace_area("Polygon", Decimal("2.0000"), None) == 2.0
    assert trace_area("Point", Decimal("0.5000"), Decimal("9.9999")) == 0.5


def test_production_place_without_village() -> None:
    doc = build_geojson([plot(POINT, village=None)])
    assert doc["features"][0]["properties"]["ProductionPlace"] == "Kebun Cibeureum"


def test_distinct_keeps_first_seen_order() -> None:
    assert distinct([{"a": 1}, {"b": 2}, {"a": 1}]) == [{"a": 1}, {"b": 2}]
