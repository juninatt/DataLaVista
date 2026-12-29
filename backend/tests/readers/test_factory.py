from pathlib import Path

from datalavista.config import load_sources
from datalavista.models import ColumnType
from datalavista.readers import CsvReader, JsonReader, create_reader

BACKEND = Path(__file__).parent.parent.parent


def test_creates_json_reader_with_type_overrides(tmp_path: Path) -> None:
    (tmp_path / "a.json").write_text('[{"n": 1}]', encoding="utf-8")
    config = tmp_path / "sources.yaml"
    config.write_text(
        "sources: [{name: A, format: json, path: a.json, columns: {n: number}}]",
        encoding="utf-8",
    )
    [source] = load_sources(config)

    reader = create_reader(source)

    assert isinstance(reader, JsonReader)
    assert reader.read().columns[0].type == ColumnType.NUMBER


def test_creates_csv_reader_with_its_settings(tmp_path: Path) -> None:
    (tmp_path / "a.csv").write_text("n;m\n1,5;2\n", encoding="utf-8")
    config = tmp_path / "sources.yaml"
    config.write_text(
        "sources: [{name: A, format: csv, path: a.csv, delimiter: ;, decimal: ','}]",
        encoding="utf-8",
    )
    [source] = load_sources(config)

    reader = create_reader(source)

    assert isinstance(reader, CsvReader)
    assert reader.read().rows == [{"n": 1.5, "m": 2}]


def test_example_configuration_is_valid_and_readable() -> None:
    sources = load_sources(BACKEND / "sources.example.yaml")

    for source in sources:
        assert create_reader(source).read().rows
