from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Pahuncho API"
    app_env: str = "development"
    api_v1_prefix: str = "/v1"
    database_url: str | None = None
    cors_origins: str = "http://localhost:8081"
    jwt_secret: str = "development-only-change-me"
    access_token_minutes: int = 20
    refresh_token_days: int = 30
    otp_ttl_seconds: int = 300
    otp_max_attempts: int = 5
    otp_provider: str = "console"
    google_maps_server_api_key: str | None = None

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
