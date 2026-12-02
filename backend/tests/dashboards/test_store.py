from datetime import UTC

import pytest
from pydantic import ValidationError

from datalavista.dashboards import (
    DashboardInput,
    DashboardNotFound,
    DashboardStore,
    Panel,
)
from datalavista.db import create_session_factory, upgrade_database


@pytest.fixture
def store(isolated_database: str) -> DashboardStore:
    upgrade_database(isolated_database)
    return DashboardStore(create_session_factory(isolated_database))


chart = Panel(
    source_id="readings",
    view="chart",
    title="Temperature",
    width="half",
    chart={"type": "line", "x": "recorded", "y": ["temperature"], "group": None},
)
table = Panel(source_id="readings", view="table")


def test_creates_and_reads_back_a_dashboard(store: DashboardStore) -> None:
    created = store.create(DashboardInput(name="Overview", panels=[chart, table]))

    loaded = store.get(created.id)

    assert loaded.name == "Overview"
    assert loaded.panels == [chart, table]
    assert loaded.created_at.tzinfo == UTC


def test_lists_dashboards_by_name_with_panel_counts(store: DashboardStore) -> None:
    store.create(DashboardInput(name="Weather", panels=[chart]))
    store.create(DashboardInput(name="Builds", panels=[]))

    summaries = store.summaries()

    assert [(item.name, item.panel_count) for item in summaries] == [
        ("Builds", 0),
        ("Weather", 1),
    ]


def test_replaces_name_and_panels(store: DashboardStore) -> None:
    created = store.create(DashboardInput(name="Draft", panels=[chart, table]))

    replaced = store.replace(created.id, DashboardInput(name="Final", panels=[table]))

    assert replaced.name == "Final"
    assert store.get(created.id).panels == [table]
    assert replaced.updated_at >= created.updated_at


def test_keeps_panel_order(store: DashboardStore) -> None:
    panels = [Panel(source_id=f"s{index}", view="table") for index in range(5)]

    created = store.create(DashboardInput(name="Order", panels=panels))

    assert [panel.source_id for panel in store.get(created.id).panels] == [
        "s0",
        "s1",
        "s2",
        "s3",
        "s4",
    ]


def test_deletes_a_dashboard(store: DashboardStore) -> None:
    created = store.create(DashboardInput(name="Gone", panels=[chart]))

    store.delete(created.id)

    with pytest.raises(DashboardNotFound):
        store.get(created.id)


@pytest.mark.parametrize("action", ["get", "replace", "delete"])
def test_reports_unknown_dashboards(store: DashboardStore, action: str) -> None:
    with pytest.raises(DashboardNotFound) as error:
        if action == "get":
            store.get(42)
        elif action == "replace":
            store.replace(42, DashboardInput(name="X"))
        else:
            store.delete(42)

    assert error.value.dashboard_id == 42


def test_drops_chart_settings_from_table_panels() -> None:
    panel = Panel(source_id="a", view="table", chart={"type": "line"})

    assert panel.chart is None


@pytest.mark.parametrize(
    "data",
    [
        {"name": "  "},
        {"name": "x" * 201},
        {"name": "A", "panels": [{"source_id": "a", "view": "pie"}]},
        {"name": "A", "panels": [{"source_id": "a", "view": "table", "size": 2}]},
        {"name": "A", "panels": [{"source_id": "a", "view": "table"}] * 51},
    ],
    ids=["blank name", "long name", "unknown view", "unknown field", "too many"],
)
def test_rejects_invalid_dashboards(data: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        DashboardInput.model_validate(data)
