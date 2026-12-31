from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    supabase_url: str = ""
    supabase_key: str = ""

    jwt_secret_key: str = "dev-only-change-me-in-production-env"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 720

    frontend_url: str = "http://localhost:4200"
    cors_origins: str = "http://localhost:4200,http://127.0.0.1:4200"

    face_match_threshold: float = 0.6
    voice_match_threshold: float = 0.65
    voice_split_top_db: int = 30
    voice_min_segment_sec: float = 0.5

    max_image_upload_mb: int = 10
    max_audio_upload_mb: int = 25
    max_images_per_scan: int = 20

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [o.strip().rstrip("/") for o in self.cors_origins.split(",") if o.strip()]
        frontend = self.frontend_url.strip().rstrip("/")
        if frontend and frontend not in origins:
            origins.append(frontend)
        return origins

    @property
    def is_supabase_configured(self) -> bool:
        return bool(
            self.supabase_url
            and self.supabase_key
            and "your-project-ref" not in self.supabase_url
            and "your-supabase" not in self.supabase_key
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
