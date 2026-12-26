from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent
DATA_DIR = PROJECT_ROOT / "data"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_ENV: str = "development"
    APP_NAME: str = "Decor AI System"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Database (để trống khi chạy thử UI/Swagger ở chế độ demo preview)
    DATABASE_URL: str = ""

    # JWT
    JWT_SECRET_KEY: str = "dev-only-change-this-secret-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Supabase Storage
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_PRODUCT_BUCKET: str = "product-images"
    SUPABASE_ROOM_BUCKET: str = "room-uploads"

    # Gemini AI
    GEMINI_API_KEY: str = ""
    GEMINI_CHAT_MODEL: str = ""
    GEMINI_EMBEDDING_MODEL: str = ""
    EMBEDDING_DIM: int = 768

    # Feature flags (tắt mặc định để kiểm soát chi phí)
    SERPAPI_ENABLED: bool = False
    SERPAPI_API_KEY: str = ""
    SERPAPI_CACHE_TTL_HOURS: int = 48
    IMAGE_GEN_ENABLED: bool = False

    # Rate limits
    MAX_ROOM_ANALYSES_PER_DAY: int = 10
    MAX_EXTERNAL_SEARCHES_PER_DAY: int = 10
    MAX_IMAGE_GENERATIONS_PER_DAY: int = 3

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_db_configured(self) -> bool:
        return bool(self.DATABASE_URL and self.DATABASE_URL.strip())

    @property
    def is_ai_configured(self) -> bool:
        return bool(self.GEMINI_API_KEY and self.GEMINI_CHAT_MODEL)


settings = Settings()
