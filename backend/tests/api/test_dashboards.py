from typing import Any

import pytest
from fastapi.testclient import TestClient

from datalavista.config import Settings
from datalavista.main import create_app

chart_panel: dict[str, Any] = {
    "source_id": "weather-stations",
    "view": "chart",
    "title": "Temperature",
    "width": "half",
    "chart": {"type": "line", "x": "timestamp", "y": ["temperature"]},
}
table_panel: dict[str, Any] = {
    "source_id": "weather-stations",
    "view": "table",
    "title": None,
    "width": "full",
    "chart": None,
}


def create(client: TestClient, **body: Any) -> dict[str, Any]:
    response = client.post("/api/dashboards", json={"name": "Overview", **body})
    assert response.status_code == 201, response.text
    result: dict[str, Any] = response.json()
    return result


def test_creates_and_reads_a_dashboard(client: TestClient) -> None:
    created = create(client, panels=[chart_panel, table_panel])

    response = client.get(f"/api/dashboards/{created['id']}")

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Overview"
    assert body["panels"] == [chart_panel, table_panel]
    assert body["created_at"].endswith("Z") or "+00:00" in body["created_at"]


def test_lists_dashboards(client: TestClient) -> None:
    create(client, panels=[chart_panel])

    response = client.get("/api/dashboards")

    assert response.status_code == 200
    [summary] = response.json()
    assert summary["name"] == "Overview"
    assert summary["panel_count"] == 1


def test_replaces_a_dashboard(client: TestClient) -> None:
    created = create(client, panels=[chart_panel])

    response = client.put(
        f"/api/dashboards/{created['id']}",
        json={"name": "Renamed", "panels": [table_panel]},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Renamed"
    assert client.get(f"/api/dashboards/{created['id']}").json()["panels"] == [
        table_panel
    ]


def test_deletes_a_dashboard(client: TestClient) -> None:
    created = create(client)

    response = client.delete(f"/api/dashboards/{created['id']}")

    assert response.status_code == 204
    assert client.get(f"/api/dashboards/{created['id']}").status_code == 404


@pytest.mark.parametrize(
    ("method", "body"),
    [("get", None), ("put", {"name": "X"}), ("delete", None)],
)
def test_unknown_dashboard_is_not_found(
    client: TestClient, method: str, body: dict[str, Any] | None
) -> None:
    response = client.request(method, "/api/dashboards/999", json=body)

    assert response.status_code == 404
    assert response.json()["detail"] == "No dashboard with id 999"


@pytest.mark.parametrize("method", ["post", "put"])
def test_rejects_panels_for_unknown_sources(client: TestClient, method: str) -> None:
    url = (
        "/api/dashboards"
        if method == "post"
        else f"/api/dashboards/{create(client)['id']}"
    )
    panels = [table_panel, {"source_id": "renamed", "view": "table"}]

    response = client.request(method, url, json={"name": "X", "panels": panels})

    assert response.status_code == 422
    assert response.json()["detail"] == "Panel 2: no source with id 'renamed'"


def test_rejects_invalid_input(client: TestClient) -> None:
    response = client.post("/api/dashboards", json={"name": "", "panels": []})

    assert response.status_code == 422


def test_keeps_dashboards_across_restarts(
    client: TestClient, settings: Settings
) -> None:
    created = create(client)

    with TestClient(create_app(settings)) as restarted:
        assert restarted.get(f"/api/dashboards/{created['id']}").status_code == 200
