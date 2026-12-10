from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"
    database_url: str = "postgresql+psycopg://openvetting:openvetting@localhost:5432/openvetting"

    jwt_secret: str = Field(default="dev-only-change-me-please-32-bytes-min", min_length=32)
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60 * 24

    cookie_name: str = "ov_session"
    cookie_secure: bool = False

    cors_origins: list[str] = ["http://localhost:3000"]

    # LLM. With no key the app uses a deterministic offline generator (dev/tests).
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-3.8-flash"
    llm_provider: str = "auto"  # auto | gemini | fake

    # Seeds a sample workspace on startup and enables one-click demo sign-in.
    demo_mode: bool = False

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.is_production and settings.jwt_secret.startswith("dev-only"):
        raise RuntimeError("JWT_SECRET must be set in production")
    return settings
