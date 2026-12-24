"""FastAPI application entrypoint for the portfolio AI Lambda."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from ai_services import __version__
from ai_services.portfolio.config import Settings
from ai_services.portfolio.routers.chat import router as chat_router
from ai_services.portfolio.routers.health import router as health_router
from ai_services.portfolio.services.llm import LLMUnavailable


def _llm_unavailable_handler(_request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=503, content={"error": "llm_unavailable"})


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the portfolio FastAPI application."""
    resolved_settings = settings or Settings()

    application = FastAPI(
        title="ai-services-portfolio",
        version=__version__,
    )
    application.state.settings = resolved_settings

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
        allow_credentials=False,
    )

    application.add_exception_handler(LLMUnavailable, _llm_unavailable_handler)
    application.include_router(health_router)
    application.include_router(chat_router)

    return application


app = create_app()
