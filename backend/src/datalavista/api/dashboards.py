"""Creates, reads, replaces and deletes dashboards."""

from typing import Any

from fastapi import APIRouter, HTTPException, Response, status

from datalavista.api.dependencies import CatalogDep, DashboardStoreDep
from datalavista.catalog import Catalog, UnknownSourceError
from datalavista.dashboards import (
    Dashboard,
    DashboardInput,
    DashboardNotFound,
    DashboardSummary,
)

router = APIRouter(prefix="/dashboards", tags=["dashboards"])

type Responses = dict[int | str, dict[str, Any]]

NOT_FOUND: Responses = {
    status.HTTP_404_NOT_FOUND: {"description": "No dashboard with this id"}
}
INVALID: Responses = {
    status.HTTP_422_UNPROCESSABLE_CONTENT: {
        "description": "Invalid dashboard, e.g. a panel refers to an unknown source"
    }
}


@router.get("")
def list_dashboards(store: DashboardStoreDep) -> list[DashboardSummary]:
    """List all dashboards, sorted by name."""
    return store.summaries()


@router.post("", status_code=status.HTTP_201_CREATED, responses=INVALID)
def create_dashboard(
    data: DashboardInput, store: DashboardStoreDep, catalog: CatalogDep
) -> Dashboard:
    _check_sources(data, catalog)
    return store.create(data)


@router.get("/{dashboard_id}", responses=NOT_FOUND)
def get_dashboard(dashboard_id: int, store: DashboardStoreDep) -> Dashboard:
    """Return a dashboard with its panels, in order."""
    try:
        return store.get(dashboard_id)
    except DashboardNotFound:
        raise _not_found(dashboard_id) from None


@router.put("/{dashboard_id}", responses={**NOT_FOUND, **INVALID})
def replace_dashboard(
    dashboard_id: int,
    data: DashboardInput,
    store: DashboardStoreDep,
    catalog: CatalogDep,
) -> Dashboard:
    """Replace a dashboard's name and all of its panels."""
    _check_sources(data, catalog)
    try:
        return store.replace(dashboard_id, data)
    except DashboardNotFound:
        raise _not_found(dashboard_id) from None


@router.delete(
    "/{dashboard_id}", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND
)
def delete_dashboard(dashboard_id: int, store: DashboardStoreDep) -> Response:
    try:
        store.delete(dashboard_id)
    except DashboardNotFound:
        raise _not_found(dashboard_id) from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _check_sources(data: DashboardInput, catalog: Catalog) -> None:
    """Panels may only be saved for sources that exist now.

    A source renamed later still breaks its panels; they then show an error
    of their own instead of failing the whole dashboard.
    """
    for number, panel in enumerate(data.panels, start=1):
        try:
            catalog.source(panel.source_id)
        except UnknownSourceError:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                f"Panel {number}: no source with id '{panel.source_id}'",
            ) from None


def _not_found(dashboard_id: int) -> HTTPException:
    return HTTPException(
        status.HTTP_404_NOT_FOUND, f"No dashboard with id {dashboard_id}"
    )
