from decimal import Decimal

import pytest

from app.csv_import import parse_csv, normalize_phone

HEADER = "Kelompok ,desa,kecamatan,petani,telepon,dokumen,izin_kertas,kebun,luas_ha,bujur,lintang,batas_wkt\n"


def one(line: str) -> tuple[list, list]:
    return parse_csv(HEADER + line + "\n")


def test_point_plot_row_is_accepted_and_rounded() -> None:
    rows, errors = one("KT Margamulya,Margamulya,Pangalengan,Asep,0812-3456-7890,lmdh,ya,Kebun 1,\"0,5\",107.59600049,-7.272,")
    assert errors == []
    row = rows[0]
    assert (row.group, row.farmer, row.phone, row.doc_status, row.paper_consent) == (
        "KT Margamulya", "Asep", "6281234567890", "lmdh", True)
    assert row.declared_area_ha == Decimal("0.5000")
    assert row.geom_wkt == "POINT (107.596 -7.272)"


def test_farmer_only_row_needs_no_consent() -> None:
    rows, errors = one("KT Margamulya,Margamulya,Pangalengan,Euis,,,tidak,,,,,")
    assert errors == [] and rows[0].plot_label is None and rows[0].doc_status == "none"


def test_polygon_row() -> None:
    wkt = "POLYGON((107.6 -7.2,107.601 -7.2,107.601 -7.201,107.6 -7.201,107.6 -7.2))"
    rows, errors = one(f'KT A,Desa,Kertasari,Dadang,,stdb,ya,Kebun 2,5.2,,,"{wkt}"')
    assert errors == [] and rows[0].geom_wkt.startswith("POLYGON")


@pytest.mark.parametrize(
    ("line", "reason"),
    [
        (",Desa,Ibun,Asep,,,,,,,,", "Kolom kelompok wajib diisi"),
        ("KT,Desa,Ibun,Asep,,sertifikat,,,,,,", "dokumen harus salah satu"),
        ("KT,Desa,Ibun,Asep,12345,,,,,,,", "Nomor telepon tidak valid"),
        ("KT,Desa,Ibun,Asep,,,mungkin,,,,,", "izin_kertas harus ya atau tidak"),
        ("KT,Desa,Ibun,Asep,081234567890,,tidak,,,,,", "Nomor telepon hanya disimpan"),
        ("KT,Desa,Ibun,Asep,,,tidak,Kebun 1,0.5,107.6,-7.2,", "Kebun hanya bisa diimpor"),
        ("KT,Desa,Ibun,Asep,,,ya,Kebun 1,setengah,107.6,-7.2,", "luas_ha harus angka"),
        ("KT,Desa,Ibun,Asep,,,ya,Kebun 1,4.5,107.6,-7.2,", "Kebun di atas 4 ha harus digambar sebagai poligon"),
        ("KT,Desa,Ibun,Asep,,,ya,Kebun 1,0.5,,,", "Isi bujur dan lintang, atau batas_wkt"),
        ("KT,Desa,Ibun,Asep,,,ya,Kebun 1,1,,,\"POLYGON((107.6 -7.2,107.601 -7.201,107.601 -7.2,107.6 -7.201,107.6 -7.2))\"",
         "Batas kebun saling berpotongan"),
    ],
)
def test_rejected_rows_have_reasons(line: str, reason: str) -> None:
    rows, errors = one(line)
    assert rows == []
    assert errors[0].line == 2 and reason in errors[0].reason


def test_missing_required_column_rejects_file() -> None:
    rows, errors = parse_csv("petani,desa\nAsep,Desa\n")
    assert rows == [] and errors[0].line == 1 and "kelompok" in errors[0].reason


def test_blank_lines_are_skipped_and_lines_numbered() -> None:
    rows, errors = parse_csv(HEADER + "KT,D,K,A,,,,,,,,\n,,,,,,,,,,,\n,D,K,B,,,,,,,,\n")
    assert len(rows) == 1 and errors[0].line == 4


@pytest.mark.parametrize(("raw", "expected"), [
    ("081234567890", "6281234567890"), ("+62 812-3456-7890", "6281234567890"), ("0221234567", None), ("abc", None),
])
def test_normalize_phone(raw: str, expected: str | None) -> None:
    assert normalize_phone(raw) == expected
