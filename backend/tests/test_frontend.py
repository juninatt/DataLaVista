from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from datalavista.config import Settings
from datalavista.main import create_app


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    """Settings for an app with no sources and a small stand-in frontend."""
    config = tmp_path / "sources.yaml"
    config.write_text("sources: []", encoding="utf-8")
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<title>App</title>", encoding="utf-8")
    (dist / "favicon.svg").write_text("<svg/>", encoding="utf-8")
    (dist / "assets" / "index-abc.js").write_text("run()", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("secret", encoding="utf-8")
    return Settings(sources=config, frontend=dist)


@pytest.fixture
def client(settings: Settings) -> Iterator[TestClient]:
    with TestClient(create_app(settings)) as client:
        yield client


@pytest.mark.parametrize("path", ["/", "/dashboards/3", "/datasets/a?view=chart"])
def test_serves_the_frontend_for_every_page(client: TestClient, path: str) -> None:
    response = client.get(path)

    assert response.status_code == 200
    assert response.text == "<title>App</title>"
    assert response.headers["content-type"].startswith("text/html")
    assert response.headers["cache-control"] == "no-cache"


def test_serves_files_with_their_type(client: TestClient) -> None:
    script = client.get("/assets/index-abc.js")

    assert script.text == "run()"
    assert script.headers["content-type"].startswith("text/javascript")
    assert "immutable" in script.headers["cache-control"]
    assert client.get("/favicon.svg").text == "<svg/>"


def test_api_comes_before_the_frontend(client: TestClient) -> None:
    assert client.get("/api/sources").json() == []
    assert "swagger" in client.get("/api/docs").text


@pytest.mark.parametrize("path", ["/api", "/api/nope", "/assets/old.js"])
def test_missing_endpoints_and_files_are_not_pages(
    client: TestClient, path: str
) -> None:
    response = client.get(path)

    assert response.status_code == 404
    assert response.json() == {"detail": "Not Found"}


def test_files_outside_the_frontend_are_never_served(client: TestClient) -> None:
    assert "secret" not in client.get("/%2e%2e/secret.txt").text


def test_runs_without_a_built_frontend(
    settings: Settings, tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    unbuilt = settings.model_copy(update={"frontend": tmp_path / "missing"})

    with TestClient(create_app(unbuilt)) as client:
        assert client.get("/").status_code == 404
        assert client.get("/api/health").status_code == 200

    assert "npm run build" in caplog.text
