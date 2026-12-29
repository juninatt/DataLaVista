"""Reader for CSV files with a header row.

CSV only holds text, so numbers and booleans are recognised here before the
shared type inference runs. A column is converted only when every value fits.
Otherwise it keeps its original text, so nothing is lost: numbers with
leading zeros, such as postal codes, stay text.
"""

import csv
import math
import re
from pathlib import Path

from datalavista.models import ColumnType, Dataset
from datalavista.readers.base import ReaderError
from datalavista.readers.builder import build_dataset
from datalavista.readers.inference import Scalar

# At most 15 digits: longer ones are usually ids, and lose precision in browsers.
_INTEGER = re.compile(r"-?(0|[1-9][0-9]{0,14})")
_NUMBER = re.compile(r"-?(0|[1-9][0-9]{0,14})(\.[0-9]+)?([eE][+-]?[0-9]+)?")
_BOOLEANS = {"true": True, "false": False}


class CsvReader:
    def __init__(
        self,
        path: Path,
        column_types: dict[str, ColumnType] | None = None,
        *,
        delimiter: str = ",",
        decimal: str = ".",
    ) -> None:
        """Read `path`; `column_types` overrides the inferred type per column."""
        self._path = path
        self._column_types = column_types or {}
        self._delimiter = delimiter
        self._decimal = decimal

    def watched_paths(self) -> list[Path]:
        return [self._path]

    def read(self) -> Dataset:
        names, rows = self._load()
        values_by_name = {
            name: self._parse_column(
                [row[index] or None for row in rows], self._column_types.get(name)
            )
            for index, name in enumerate(names)
        }
        return build_dataset(self._path, values_by_name, self._column_types)

    def _load(self) -> tuple[list[str], list[list[str]]]:
        """Return the column names and the rows; an empty file has neither."""
        names: list[str] = []
        rows: list[list[str]] = []
        try:
            # utf-8-sig also accepts the byte order mark that Excel writes.
            with self._path.open(encoding="utf-8-sig", newline="") as file:
                lines = csv.reader(file, delimiter=self._delimiter, strict=True)
                for line in lines:
                    cells = [cell.strip() for cell in line]
                    if not cells:  # a blank line
                        continue
                    if not names:
                        self._check_header(cells)
                        names = cells
                    elif len(cells) != len(names):
                        raise ReaderError(
                            f"{self._path}, line {lines.line_num}: expected "
                            f"{len(names)} values, got {len(cells)}"
                        )
                    else:
                        rows.append(cells)
        except OSError as error:
            raise ReaderError(f"Cannot read {self._path}: {error.strerror}") from error
        except UnicodeDecodeError as error:
            raise ReaderError(f"{self._path}: the file is not UTF-8 encoded") from error
        except csv.Error as error:
            raise ReaderError(
                f"Invalid CSV in {self._path} at line {lines.line_num}: {error}"
            ) from error
        return names, rows

    def _check_header(self, names: list[str]) -> None:
        for number, name in enumerate(names, start=1):
            if not name:
                raise ReaderError(f"{self._path}: column {number} has no name")
            if name in names[: number - 1]:
                raise ReaderError(f"{self._path}: duplicate column '{name}'")

    def _parse_column(
        self, texts: list[str | None], override: ColumnType | None
    ) -> list[Scalar]:
        if override is ColumnType.STRING:
            return list(texts)

        parsed = [None if text is None else self._parse(text) for text in texts]
        # With a type set, values that do not fit are left as text, so the
        # error can name the first of them.
        if override is not None:
            return parsed

        types = {type(value) for value in parsed if value is not None}
        fits = types == {bool} or types <= {int, float}
        return parsed if fits else list(texts)

    def _parse(self, text: str) -> Scalar:
        """Return the boolean or number `text` stands for, or `text` itself."""
        if (boolean := _BOOLEANS.get(text.lower())) is not None:
            return boolean
        if _INTEGER.fullmatch(text):
            return int(text)
        if self._decimal != ".":
            if "." in text:
                return text
            number = text.replace(self._decimal, ".")
        else:
            number = text
        if _NUMBER.fullmatch(number) and math.isfinite(value := float(number)):
            return value
        return text
