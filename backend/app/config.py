from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "RESUMEX AI"
    app_tagline: str = "Smarter Resumes. Better Careers."
    environment: str = "development"
    debug: bool = False

    # Database
    database_url: str = "sqlite:///./resumex.db"

    # Security / JWT
    jwt_secret_key: str = "dev-insecure-secret-change-in-production-32chars"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Upload limits
    max_upload_size_mb: int = 10
    allowed_extensions: str = ".pdf,.docx,.txt"

    # Rate limits
    guest_rate_limit_per_minute: int = 10

    # NLP / ML
    enable_sentence_transformers: bool = False
    sentence_transformer_model: str = "all-MiniLM-L6-v2"
    tesseract_cmd: str = ""

    # AI Provider Abstraction
    ai_provider: str = "none"  # none | openai | gemini
    openai_api_key: str = ""
    ai_base_url: str = "https://api.openai.com/v1"
    ai_model: str = "gpt-4o-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    ai_timeout_seconds: int = 30

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        return origins or ["http://localhost:5173"]

    @property
    def allowed_extension_list(self) -> List[str]:
        return [e.strip().lower() for e in self.allowed_extensions.split(",") if e.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def ai_configured(self) -> bool:
        provider = (self.ai_provider or "none").lower().strip()
        if provider == "openai":
            return bool(self.openai_api_key.strip())
        if provider == "gemini":
            return bool(self.gemini_api_key.strip())
        return False

    @property
    def active_ai_provider_label(self) -> str:
        provider = (self.ai_provider or "none").lower().strip()
        if provider == "openai" and self.openai_api_key.strip():
            return f"OpenAI-compatible ({self.ai_model})"
        if provider == "gemini" and self.gemini_api_key.strip():
            return f"Google Gemini ({self.gemini_model})"
        return "None (local rule-based engine only)"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
