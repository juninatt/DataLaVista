"""Application settings, read from DATALAVISTA_* environment variables."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="DATALAVISTA_")

    # Source configuration file; a relative path is resolved from the
    # directory the application is started in.
    sources: Path = Path("sources.yaml")

    # Where DataLaVista stores its own data, such as dashboards. A relative
    # SQLite path is resolved from the directory the application is started
    # in; any SQLAlchemy URL works, e.g. PostgreSQL later.
    database_url: str = "sqlite:///data/datalavista.db"

    # The built frontend. Without it, only the API is served.
    frontend: Path = Path("../frontend/dist")

    # Used by `python -m datalavista`.
    port: int = 8000
