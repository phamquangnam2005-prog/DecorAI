import re
import uuid
from typing import Tuple

import httpx
from fastapi import HTTPException, status

from app.core.config import settings

MIME_EXT = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def _safe_filename(original_name: str, content_type: str) -> str:
    ext = MIME_EXT.get(content_type, ".jpg")
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "-", (original_name or "image").rsplit(".", 1)[0]).strip("-")
    stem = stem[:40] or "image"
    return f"{stem}-{uuid.uuid4().hex[:10]}{ext}"


async def upload_to_supabase_storage(
    file_bytes: bytes,
    original_name: str,
    content_type: str,
    bucket: str,
    folder: str = "uploads",
) -> Tuple[str, str]:
    """Upload bytes lên Supabase Storage qua REST API bằng service_role key.
    Trả về (object_path, public_url).
    """
    if not (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Chưa điền SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY trong backend/.env. "
                "Bạn vẫn có thể dán URL ảnh trực tiếp trong lúc chờ cấu hình Storage."
            ),
        )

    base_url = settings.SUPABASE_URL.rstrip("/")
    object_path = f"{folder}/{_safe_filename(original_name, content_type)}"
    upload_url = f"{base_url}/storage/v1/object/{bucket}/{object_path}"

    headers = {
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Content-Type": content_type,
        "x-upsert": "true",
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(upload_url, content=file_bytes, headers=headers)

    if resp.status_code not in (200, 201):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Upload ảnh lên Supabase Storage thất bại ({resp.status_code}).",
        )

    public_url = f"{base_url}/storage/v1/object/public/{bucket}/{object_path}"
    return object_path, public_url
