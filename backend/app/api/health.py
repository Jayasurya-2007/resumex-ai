from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.config import get_settings
from app.database import get_db

router = APIRouter(tags=["Health"])
settings = get_settings()


@router.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    db_status = "ok"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unavailable"

    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "service": settings.app_name,
        "environment": settings.environment,
        "database": db_status,
        "ai_configured": settings.ai_configured,
        "ai_provider": settings.active_ai_provider_label,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
