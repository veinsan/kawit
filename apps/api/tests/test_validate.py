import pytest
from shapely import LineString, Point, Polygon

from app.geo.validate import GeometryError, validate_plot

SQUARE = Polygon([(107.6, -7.2), (107.601, -7.2), (107.601, -7.201), (107.6, -7.201)])


def test_valid_point_and_polygon() -> None:
    validate_plot(Point(107.596, -7.272), "0.5")
    validate_plot(SQUARE, "1.2")
    validate_plot(SQUARE, "4.5")  # a polygon may be above 4 ha


@pytest.mark.parametrize(
    ("geom", "area", "message"),
    [
        (Point(107.596, -7.272), "4.0001", "Kebun di atas 4 ha harus digambar sebagai poligon"),
        (Polygon([(107.6, -7.2), (107.601, -7.201), (107.601, -7.2), (107.6, -7.201)]), "1", "Batas kebun saling berpotongan"),
        (Point(107.5961234, -7.272), "0.5", "Koordinat harus enam angka desimal"),
        (Point(207.5, -7.2), "0.5", "Koordinat harus bujur dan lintang WGS84"),
        (Point(107.596, -7.272), "0", "Luas kebun harus lebih dari 0 ha"),
        (LineString([(107.6, -7.2), (107.601, -7.2)]), "1", "Kebun harus berupa titik atau poligon"),
    ],
)
def test_invalid_plots(geom: object, area: str, message: str) -> None:
    with pytest.raises(GeometryError, match=message):
        validate_plot(geom, area)  # type: ignore[arg-type]
