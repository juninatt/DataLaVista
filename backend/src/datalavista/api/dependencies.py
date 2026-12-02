"""Shared request dependencies."""

from typing import Annotated, cast

from fastapi import Depends, Request
from sqlalchemy.orm import Session, sessionmaker

from datalavista.catalog import Catalog
from datalavista.dashboards import DashboardStore


def get_catalog(request: Request) -> Catalog:
    return cast(Catalog, request.app.state.catalog)


def get_dashboard_store(request: Request) -> DashboardStore:
    sessions = cast(sessionmaker[Session], request.app.state.sessions)
    return DashboardStore(sessions)


CatalogDep = Annotated[Catalog, Depends(get_catalog)]
DashboardStoreDep = Annotated[DashboardStore, Depends(get_dashboard_store)]
