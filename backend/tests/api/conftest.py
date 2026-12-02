import shutil
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from datalavista.config import Settings
from datalavista.main import create_app

FIXTURES = Path(__file__).parent.parent / "fixtures"


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    """Settings for an app with one readable, one broken and one missing source."""
    shutil.copy(FIXTURES / "measurements.json", tmp_path / "measurements.json")
    (tmp_path / "broken.json").write_text("[{", encoding="utf-8")
    config = tmp_path / "sources.yaml"
    config.write_text(
        """
sources:
  - name: Weather stations
    description: Hourly readings
    format: json
    path: measurements.json
  - name: Broken
    format: json
    path: broken.json
  - name: Missing
    format: json
    path: missing.json
""",
        encoding="utf-8",
    )

    return Settings(sources=config)


@pytest.fixture
def client(settings: Settings) -> Iterator[TestClient]:
    with TestClient(create_app(settings)) as client:
        yield client
