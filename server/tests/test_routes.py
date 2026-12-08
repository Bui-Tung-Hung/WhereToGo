"""Tests for the API routes: request/response wiring, auth, CORS, and error handling."""

from __future__ import annotations

import logging
from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from wheretogo_api.auth import AuthenticatedUser, get_current_user

_ALLOWED_ORIGIN = "https://allowed.example.com"


@pytest.fixture
def client(app: FastAPI, authenticated_user: AuthenticatedUser) -> Iterator[TestClient]:
    """A TestClient with authentication stubbed out (no network calls)."""
    app.dependency_overrides[get_current_user] = lambda: authenticated_user
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_health_ok(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_resolve_maps_link_ok(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    async def fake_resolve_short_link(http: object, url: str) -> str:
        return "https://www.google.com/maps/place/Resolved"

    monkeypatch.setattr("wheretogo_api.routes.maps.resolve_short_link", fake_resolve_short_link)

    response = client.post("/api/maps/resolve", json={"url": "https://maps.app.goo.gl/AbCd123"})

    assert response.status_code == 200
    assert response.json() == {"resolved_url": "https://www.google.com/maps/place/Resolved"}


def test_resolve_maps_link_unsupported_is_422(client: TestClient) -> None:
    response = client.post("/api/maps/resolve", json={"url": "https://example.com/not-maps"})

    assert response.status_code == 422
    assert response.json()["code"] == "unsupported_link"


def test_protected_endpoint_without_auth_is_401(app: FastAPI) -> None:
    # No override for get_current_user here: exercises the real auth dependency.
    with TestClient(app) as client:
        response = client.post("/api/maps/resolve", json={"url": "https://maps.app.goo.gl/x"})

    assert response.status_code == 401
    assert response.json()["code"] == "unauthorized"


def test_cors_preflight_from_allowed_origin_returns_200(app: FastAPI) -> None:
    with TestClient(app) as client:
        response = client.options(
            "/api/health",
            headers={
                "Origin": _ALLOWED_ORIGIN,
                "Access-Control-Request-Method": "GET",
            },
        )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == _ALLOWED_ORIGIN


def test_cors_does_not_expose_headers_for_unknown_origin(app: FastAPI) -> None:
    with TestClient(app) as client:
        response = client.get("/api/health", headers={"Origin": "https://not-allowed.example.com"})

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


class _RecordCollector(logging.Handler):
    """Collect log records in memory.

    `caplog` cannot see them because `configure_logging` replaces the root handlers.
    """

    def __init__(self) -> None:
        super().__init__(level=logging.DEBUG)
        self.records: list[logging.LogRecord] = []

    def emit(self, record: logging.LogRecord) -> None:
        self.records.append(record)


def test_unhandled_error_returns_json_500_with_cors_and_log(app: FastAPI) -> None:
    async def _boom() -> None:
        raise RuntimeError("boom")

    app.add_api_route("/api/test-boom", _boom)
    errors_logger = logging.getLogger("wheretogo_api.errors")
    collector = _RecordCollector()
    errors_logger.addHandler(collector)
    try:
        with TestClient(app, raise_server_exceptions=False) as client:
            response = client.get("/api/test-boom", headers={"Origin": _ALLOWED_ORIGIN})
    finally:
        errors_logger.removeHandler(collector)

    assert response.status_code == 500
    assert response.json() == {"code": "internal_error", "message": "Internal server error"}
    assert response.headers["access-control-allow-origin"] == _ALLOWED_ORIGIN
    unhandled = [record for record in collector.records if record.getMessage() == "unhandled_error"]
    assert len(unhandled) == 1
    assert unhandled[0].exc_info is not None
    assert unhandled[0].exc_info[0] is RuntimeError
