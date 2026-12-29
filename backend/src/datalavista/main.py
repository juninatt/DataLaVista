"""Application entry point."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from importlib.metadata import version

from fastapi import APIRouter, FastAPI

from datalavista.api import dashboards, datasets, health, sources
from datalavista.catalog import Catalog
from datalavista.config import ConfigError, Settings, load_sources
from datalavista.db import create_session_factory, upgrade_database


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the FastAPI application with all routers registered.

    Sources are loaded when the application starts, so an invalid
    configuration stops it with an error instead of failing later.
    """

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        resolved = settings or Settings()
        config_path = resolved.sources
        if not config_path.is_file():
            raise ConfigError(
                f"Source configuration not found: {config_path}. Copy "
                "sources.example.yaml to sources.yaml or set DATALAVISTA_SOURCES."
            )
        app.state.catalog = Catalog(load_sources(config_path))
        # Brings the database up to date – created on first start, migrated
        # after upgrades – before any request can use it.
        upgrade_database(resolved.database_url)
        app.state.sessions = create_session_factory(resolved.database_url)
        yield

    app = FastAPI(
        title="DataLaVista",
        summary="Tabular data from configurable sources, served over HTTP.",
        version=version("datalavista"),
        lifespan=lifespan,
        # Everything the backend answers itself is under /api, documentation
        # included, so its addresses never clash with the frontend's pages.
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
    )
    api = APIRouter(prefix="/api")
    api.include_router(health.router)
    api.include_router(sources.router)
    api.include_router(datasets.router)
    api.include_router(dashboards.router)
    app.include_router(api)
    return app


app = create_app()
