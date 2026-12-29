from importlib.metadata import version
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from datalavista.__main__ import main
from datalavista.config import ConfigError, Settings
from datalavista.main import create_app


def test_app_version_matches_package_version() -> None:
    assert create_app().version == version("datalavista")


def test_startup_fails_without_configuration(tmp_path: Path) -> None:
    app = create_app(Settings(sources=tmp_path / "sources.yaml"))

    with pytest.raises(ConfigError, match="Copy sources.example.yaml"), TestClient(app):
        pass


def test_startup_fails_with_invalid_configuration(tmp_path: Path) -> None:
    config = tmp_path / "sources.yaml"
    config.write_text("sources: [{name: A, format: csv}]", encoding="utf-8")
    app = create_app(Settings(sources=config))

    with pytest.raises(ConfigError, match="source 1 \\('A'\\)"), TestClient(app):
        pass


def test_command_explains_a_missing_configuration(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DATALAVISTA_SOURCES", str(tmp_path / "sources.yaml"))

    with pytest.raises(SystemExit, match="could not start.\\n.*Copy sources.example"):
        main()
