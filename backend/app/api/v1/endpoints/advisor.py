from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.schemas import AdvisorChatRequest, AdvisorChatResponse, RoomAnalysisResponse
from app.services.ai_advisor import analyze_room_with_ai, chat_recommend_products
from app.services.products_repo import list_products_unified

router = APIRouter()

ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB


@router.post("/advisor/analyze-room", response_model=RoomAnalysisResponse, tags=["AI Advisor"])
async def analyze_room(
    image: UploadFile = File(...),
    room_type: str = Form(default="phong_khach"),
    preferred_style: Optional[str] = Form(default=None),
    area_m2: Optional[float] = Form(default=None),
    budget: Optional[int] = Form(default=None),
    goal_note: Optional[str] = Form(default=None),
    db: Optional[Session] = Depends(get_db),
):
    if image.content_type not in ALLOWED_MIME:
        raise HTTPException(status_code=400, detail="Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.")

    image_bytes = await image.read()
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Dung lượng ảnh tối đa 8 MB.")

    _, candidates = list_products_unified(db=db, in_stock_only=False)
    return analyze_room_with_ai(
        image_bytes=image_bytes,
        mime_type=image.content_type or "image/jpeg",
        room_type=room_type,
        preferred_style=preferred_style or None,
        area_m2=area_m2,
        budget=budget,
        goal_note=goal_note,
        candidates=candidates,
    )


@router.post("/advisor/chat", response_model=AdvisorChatResponse, tags=["AI Advisor"])
def advisor_chat(payload: AdvisorChatRequest, db: Optional[Session] = Depends(get_db)):
    _, candidates = list_products_unified(db=db, in_stock_only=False)
    return chat_recommend_products(
        message=payload.message,
        candidates=candidates,
        room_type=payload.room_type,
        preferred_style=payload.preferred_style,
        max_budget=payload.max_budget,
        zone_number=payload.zone_number,
    )
