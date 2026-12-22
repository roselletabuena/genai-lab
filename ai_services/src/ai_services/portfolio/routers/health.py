"""Readiness health endpoint (`GET /health`)."""

from fastapi import APIRouter

from ai_services.portfolio.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Return service readiness status."""
    return HealthResponse(status="ok")
