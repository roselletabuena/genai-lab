"""FastAPI application entrypoint for the portfolio AI Lambda."""

from fastapi import FastAPI

from ai_services import __version__

app = FastAPI(
    title="ai-services-portfolio",
    version=__version__,
)
