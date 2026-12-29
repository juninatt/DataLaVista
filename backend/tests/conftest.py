from pathlib import Path

import pytest


@pytest.fixture(autouse=True)
def isolated_database(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> str:
    """Give every test its own empty database, never the real one."""
    url = f"sqlite:///{(tmp_path / 'datalavista.db').as_posix()}"
    monkeypatch.setenv("DATALAVISTA_DATABASE_URL", url)
    return url


@pytest.fixture(autouse=True)
def no_frontend(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Make tests independent of whether the frontend happens to be built."""
    monkeypatch.setenv("DATALAVISTA_FRONTEND", str(tmp_path / "no-frontend"))
