from fastapi import APIRouter

from app.core.config import settings
from app.core.database import check_db_connection

router = APIRouter()


@router.get("/health", tags=["Health"])
def health_check():
    db_ok = check_db_connection()
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "database_configured": settings.is_db_configured,
        "database_connected": db_ok,
        "gemini_configured": settings.is_ai_configured,
        "features": {
            "serpapi_enabled": settings.SERPAPI_ENABLED,
            "image_gen_enabled": settings.IMAGE_GEN_ENABLED,
        },
        "mode": "database" if db_ok else "demo_preview",
    }
