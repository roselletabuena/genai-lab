"""Environment-backed settings for the portfolio AI FastAPI service."""

from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

DEFAULT_CORS_ORIGINS: list[str] = [
    "https://roselle.dev",
    "https://www.roselle.dev",
    "http://localhost:3000",
]


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables or `.env`."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    host: str = "0.0.0.0"
    port: int = 8000
    cors_origins: Annotated[list[str], NoDecode] = DEFAULT_CORS_ORIGINS.copy()
    stream_chunk_delay_seconds: float = 0.0
    bedrock_model_id: str = "us.anthropic.claude-haiku-5-5"
    llm_max_output_tokens: int = Field(default=1500, gt=0)
    aws_region: str = "us-east-1"
    rate_limit_table: str = ""
    rate_limit_per_visitor: int = Field(default=10, gt=0)
    rate_limit_window_seconds: int = Field(default=60, gt=0)
    daily_request_cap: int = Field(default=500, gt=0)
    trust_proxy_header: str = ""

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        if value is None:
            return DEFAULT_CORS_ORIGINS.copy()
        if isinstance(value, str):
            origins = [origin.strip() for origin in value.split(",") if origin.strip()]
            return origins
        if isinstance(value, list):
            return [str(origin).strip() for origin in value if str(origin).strip()]
        raise ValueError("CORS_ORIGINS must be a comma-separated string or list of origins.")

    @field_validator("cors_origins")
    @classmethod
    def disallow_wildcard_origin(cls, value: list[str]) -> list[str]:
        if "*" in value:
            raise ValueError("Wildcard '*' is not allowed in CORS_ORIGINS.")
        return value
