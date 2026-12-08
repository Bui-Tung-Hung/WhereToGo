"""FastAPI dependency wiring for the WhereToGo API."""

from __future__ import annotations

import httpx
from fastapi import Request

from .auth import get_verifier
from .config import get_settings

__all__ = ["get_settings", "get_http", "get_verifier"]


def get_http(request: Request) -> httpx.AsyncClient:
    """Return the shared `httpx.AsyncClient` created in the app lifespan."""
    return request.app.state.http
