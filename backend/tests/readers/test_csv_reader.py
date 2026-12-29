from datetime import date, datetime
from pathlib import Path

import pytest

from datalavista.models import Column, ColumnType
from datalavista.readers import CsvReader, Reader, ReaderError


def write_csv(tmp_path: Path, content: str, encoding: str = "utf-8") -> Path:
    path = tmp_path / "data.csv"
    path.write_bytes(content.encode(encoding))
    return path


def test_reads_typed_columns(tmp_path: Path) -> None:
    path = write_csv(
        tmp_path,
        "recorded,day,station,temperature,samples,active\n"
        "2026-10-01T08:00:00,2026-10-01,north,12.5,42,true\n"
        "2026-10-01T09:00:00,2026-10-01,south,,40,FALSE\n",
    )
    reader: Reader = CsvReader(path)

    dataset = reader.read()

    assert dataset.columns == [
        Column(name="recorded", type=ColumnType.DATETIME, nullable=False),
        Column(name="day", type=ColumnType.DATE, nullable=False),
        Column(name="station", type=ColumnType.STRING, nullable=False),
        Column(name="temperature", type=ColumnType.NUMBER, nullable=True),
        Column(name="samples", type=ColumnType.INTEGER, nullable=False),
        Column(name="active", type=ColumnType.BOOLEAN, nullable=False),
    ]
    assert dataset.rows == [
        {
            "recorded": datetime(2026, 10, 1, 8, 0),
            "day": date(2026, 10, 1),
            "station": "north",
            "temperature": 12.5,
            "samples": 42,
            "active": True,
        },
        {
            "recorded": datetime(2026, 10, 1, 9, 0),
            "day": date(2026, 10, 1),
            "station": "south",
            "temperature": None,
            "samples": 40,
            "active": False,
        },
    ]


@pytest.mark.parametrize(
    ("values", "expected"),
    [
        (["01234", "56789"], ["01234", "56789"]),
        (["1.50", "n/a"], ["1.50", "n/a"]),
        (["true", "1"], ["true", "1"]),
        (["1234567890123456", "1"], ["1234567890123456", "1"]),
        (["+4670123", "1"], ["+4670123", "1"]),
        (["1e999", "1"], ["1e999", "1"]),
        (["nan", "1"], ["nan", "1"]),
        (["1", "2.5"], [1.0, 2.5]),
        (["1e-05", "-2"], [0.00001, -2.0]),
    ],
    ids=[
        "leading zero",
        "text among numbers",
        "number among booleans",
        "long id",
        "plus sign",
        "too large",
        "NaN",
        "integers and decimals",
        "exponent",
    ],
)
def test_converts_a_column_only_when_every_value_fits(
    tmp_path: Path, values: list[str], expected: list[object]
) -> None:
    path = write_csv(tmp_path, "\n".join(["value", *values]))

    dataset = CsvReader(path).read()

    assert [row["value"] for row in dataset.rows] == expected


def test_reads_semicolons_and_decimal_commas(tmp_path: Path) -> None:
    path = write_csv(tmp_path, "station;mm;version\nnorth;4,2;1.5\nsouth;0;1.6\n")

    dataset = CsvReader(path, delimiter=";", decimal=",").read()

    assert dataset.rows == [
        {"station": "north", "mm": 4.2, "version": "1.5"},
        {"station": "south", "mm": 0.0, "version": "1.6"},
    ]


def test_reads_quoted_values(tmp_path: Path) -> None:
    path = write_csv(tmp_path, 'name,note\r\n"Berg, Anna","said ""hi""\non two lines"')

    dataset = CsvReader(path).read()

    assert dataset.rows == [{"name": "Berg, Anna", "note": 'said "hi"\non two lines'}]


def test_ignores_byte_order_mark_blank_lines_and_outer_spaces(tmp_path: Path) -> None:
    path = write_csv(tmp_path, "å, b\n\n 1 , \n\n", encoding="utf-8-sig")

    dataset = CsvReader(path).read()

    assert dataset.rows == [{"å": 1, "b": None}]


def test_reads_empty_file_as_empty_dataset(tmp_path: Path) -> None:
    dataset = CsvReader(write_csv(tmp_path, "")).read()

    assert dataset.columns == []
    assert dataset.rows == []


def test_keeps_columns_of_a_file_with_only_a_header(tmp_path: Path) -> None:
    dataset = CsvReader(write_csv(tmp_path, "a,b\n")).read()

    assert [column.name for column in dataset.columns] == ["a", "b"]
    assert dataset.rows == []


def test_rejects_missing_file(tmp_path: Path) -> None:
    with pytest.raises(ReaderError, match="Cannot read"):
        CsvReader(tmp_path / "missing.csv").read()


def test_rejects_other_encodings(tmp_path: Path) -> None:
    path = write_csv(tmp_path, "name\nÅsa\n", encoding="latin-1")

    with pytest.raises(ReaderError, match="not UTF-8 encoded"):
        CsvReader(path).read()


@pytest.mark.parametrize(
    ("content", "message"),
    [
        ("a,b\n1,2\n3\n", "line 3: expected 2 values, got 1"),
        ("a,b\n1,2,3\n", "line 2: expected 2 values, got 3"),
        ("a,b,a\n", "duplicate column 'a'"),
        ("a,,b\n", "column 2 has no name"),
        ('a\n"open\n', "Invalid CSV .* at line 2"),
    ],
    ids=["short row", "long row", "duplicate name", "missing name", "open quote"],
)
def test_rejects_malformed_content(tmp_path: Path, content: str, message: str) -> None:
    with pytest.raises(ReaderError, match=message):
        CsvReader(write_csv(tmp_path, content)).read()


def test_applies_column_type_overrides(tmp_path: Path) -> None:
    path = write_csv(tmp_path, "code,level,active\n1.50,2,1\n2.50,3,0\n")

    dataset = CsvReader(
        path,
        {
            "code": ColumnType.STRING,
            "level": ColumnType.NUMBER,
            "active": ColumnType.BOOLEAN,
        },
    ).read()

    assert dataset.rows == [
        {"code": "1.50", "level": 2.0, "active": True},
        {"code": "2.50", "level": 3.0, "active": False},
    ]


def test_names_the_row_not_fitting_an_override(tmp_path: Path) -> None:
    path = write_csv(tmp_path, "level\n1.5\nhigh\n")

    with pytest.raises(
        ReaderError, match="row 2, column 'level': 'high' is not a valid number"
    ):
        CsvReader(path, {"level": ColumnType.NUMBER}).read()
