"""Builds the application: the API and, when built, the frontend."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from importlib.metadata import version

from fastapi import APIRouter, FastAPI

from datalavista.api import dashboards, datasets, health, sources
from datalavista.catalog import Catalog
from datalavista.config import ConfigError, Settings, Source, load_sources
from datalavista.db import create_session_factory, upgrade_database
from datalavista.frontend import Frontend, is_built

logger = logging.getLogger(__name__)


def read_configuration(settings: Settings) -> list[Source]:
    """Load the configured sources, with advice if there is no configuration."""
    path = settings.sources
    if not path.is_file():
        raise ConfigError(
            f"Source configuration not found: {path}. Copy "
            "sources.example.yaml to sources.yaml or set DATALAVISTA_SOURCES."
        )
    return load_sources(path)


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the FastAPI application with everything it serves.

    Sources are loaded when the application starts, so an invalid
    configuration stops it with an error instead of failing later.
    """
    resolved = settings or Settings()
    has_frontend = is_built(resolved.frontend)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.catalog = Catalog(read_configuration(resolved))
        # Brings the database up to date – created on first start, migrated
        # after upgrades – before any request can use it.
        upgrade_database(resolved.database_url)
        app.state.sessions = create_session_factory(resolved.database_url)
        if not has_frontend:
            logger.warning(
                "No built frontend in %s, so only the API is served. Run "
                "'npm run build' in frontend/ and restart to include it.",
                resolved.frontend,
            )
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
    # Last, since it answers every address the API does not.
    if has_frontend:
        app.mount("/", Frontend(resolved.frontend))
    return app


app = create_app()
