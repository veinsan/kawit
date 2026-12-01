"""Parse and validate an import CSV. Pure: no database access.

One row is one plot, or one farmer when the plot columns are empty. Columns are documented
in docs/ARCHITECTURE.md section 6.2. Messages are Indonesian; the web shows them as they are.
"""

import csv
import io
import re
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation

from shapely import Point, Polygon, from_wkt
from shapely.errors import ShapelyError

from app.engine.status import to_area
from app.geo.validate import GeometryError, validate_plot

COLUMNS = [
    "kelompok", "desa", "kecamatan", "petani", "telepon", "dokumen",
    "izin_kertas", "kebun", "luas_ha", "bujur", "lintang", "batas_wkt",
]
REQUIRED = ["kelompok", "desa", "kecamatan", "petani"]
DOC_STATUS = {"shm", "stdb", "lmdh", "ps_permit", "none"}
MAX_ROWS = 2000


@dataclass(frozen=True)
class ImportRow:
    line: int
    group: str
    village: str
    kecamatan: str
    farmer: str
    phone: str | None
    doc_status: str
    paper_consent: bool
    plot_label: str | None
    declared_area_ha: Decimal | None
    geom_wkt: str | None


@dataclass(frozen=True)
class RowError:
    line: int
    reason: str


def normalize_phone(raw: str) -> str | None:
    """Indonesian mobile numbers as 62..., ready for wa.me links. None when invalid."""
    digits = re.sub(r"[\s\-().]", "", raw)
    if digits.startswith("+"):
        digits = digits[1:]
    if digits.startswith("0"):
        digits = "62" + digits[1:]
    return digits if re.fullmatch(r"628\d{7,12}", digits) else None


def _round6(geom: Point | Polygon) -> Point | Polygon:
    """Coordinates are stored with six decimals, so longer spreadsheet values are rounded."""
    if isinstance(geom, Point):
        return Point(round(geom.x, 6), round(geom.y, 6))
    return Polygon([(round(x, 6), round(y, 6)) for x, y, *_ in geom.exterior.coords])


def _plot_geometry(cells: dict[str, str]) -> Point | Polygon:
    if cells["batas_wkt"]:
        try:
            geom = from_wkt(cells["batas_wkt"])
        except ShapelyError as error:
            raise GeometryError("batas_wkt bukan WKT yang valid") from error
        if not isinstance(geom, Polygon):
            raise GeometryError("batas_wkt harus POLYGON")
        return _round6(geom)
    try:
        return _round6(Point(float(cells["bujur"]), float(cells["lintang"])))
    except ValueError as error:
        raise GeometryError("Isi bujur dan lintang, atau batas_wkt") from error


def parse_row(line: int, cells: dict[str, str]) -> ImportRow | RowError:
    for column in REQUIRED:
        if not cells[column]:
            return RowError(line, f"Kolom {column} wajib diisi")

    doc_status = cells["dokumen"].lower() or "none"
    if doc_status not in DOC_STATUS:
        return RowError(line, "dokumen harus salah satu dari shm, stdb, lmdh, ps_permit, none")

    phone = None
    if cells["telepon"]:
        phone = normalize_phone(cells["telepon"])
        if phone is None:
            return RowError(line, "Nomor telepon tidak valid")

    consent = cells["izin_kertas"].lower()
    if consent not in ("ya", "tidak", ""):
        return RowError(line, "izin_kertas harus ya atau tidak")
    paper_consent = consent == "ya"
    if phone and not paper_consent:
        # farmer_private sits behind consent (RLS), so the number would be lost silently.
        return RowError(line, "Nomor telepon hanya disimpan untuk petani yang sudah memberi izin (izin_kertas = ya)")

    has_plot = any(cells[c] for c in ("kebun", "luas_ha", "bujur", "lintang", "batas_wkt"))
    if not has_plot:
        return ImportRow(line, cells["kelompok"], cells["desa"], cells["kecamatan"], cells["petani"],
                         phone, doc_status, paper_consent, None, None, None)

    if not paper_consent:
        return RowError(line, "Kebun hanya bisa diimpor untuk petani yang sudah memberi izin (izin_kertas = ya)")
    if not cells["kebun"]:
        return RowError(line, "Kolom kebun wajib diisi untuk baris kebun")
    try:
        area = to_area(cells["luas_ha"].replace(",", "."))
    except InvalidOperation:
        return RowError(line, "luas_ha harus angka, contoh 0.5")
    try:
        geom = _plot_geometry(cells)
        validate_plot(geom, area)
    except GeometryError as error:
        return RowError(line, str(error))

    return ImportRow(line, cells["kelompok"], cells["desa"], cells["kecamatan"], cells["petani"],
                     phone, doc_status, paper_consent, cells["kebun"], area, geom.wkt)


def parse_csv(text: str) -> tuple[list[ImportRow], list[RowError]]:
    """Rows that passed validation, and rejected rows with reasons. Line 1 is the header."""
    reader = csv.DictReader(io.StringIO(text.lstrip("﻿")))
    header = [h.strip().lower() for h in reader.fieldnames or []]
    reader.fieldnames = header  # spreadsheet headers like "Kelompok " still match
    missing = [c for c in REQUIRED if c not in header]
    if missing:
        return [], [RowError(1, f"Kolom wajib tidak ada: {', '.join(missing)}")]

    rows: list[ImportRow] = []
    errors: list[RowError] = []
    for index, raw in enumerate(reader, start=2):
        if index - 1 > MAX_ROWS:
            errors.append(RowError(index, f"Maksimal {MAX_ROWS} baris per impor"))
            break
        cells = {c: (raw.get(c) or "").strip() for c in COLUMNS}
        if not any(cells.values()):
            continue
        result = parse_row(index, cells)
        (errors if isinstance(result, RowError) else rows).append(result)
    return rows, errors
