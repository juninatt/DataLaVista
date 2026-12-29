"""Creates the right reader for a configured source."""

from typing import assert_never

from datalavista.config import CsvSource, JsonSource, Source, SqliteSource
from datalavista.readers.base import Reader
from datalavista.readers.csv_reader import CsvReader
from datalavista.readers.json_reader import JsonReader
from datalavista.readers.sqlite_reader import SqliteReader


def create_reader(source: Source) -> Reader:
    match source:
        case JsonSource():
            return JsonReader(source.path, source.columns)
        case SqliteSource():
            return SqliteReader(
                source.path,
                table=source.table,
                query=source.query,
                column_types=source.columns,
            )
        case CsvSource():
            return CsvReader(
                source.path,
                source.columns,
                delimiter=source.delimiter,
                decimal=source.decimal,
            )
        case _:
            assert_never(source)
