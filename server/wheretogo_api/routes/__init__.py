"""Route aggregation for the WhereToGo API."""

from __future__ import annotations

from fastapi import APIRouter

from . import health, maps

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(maps.router)

__all__ = ["api_router"]
