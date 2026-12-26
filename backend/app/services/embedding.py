from typing import List, Optional

from app.core.config import settings


def create_text_embedding(text: str) -> Optional[List[float]]:
    """Tạo vector embedding bằng Gemini API (trả None nếu chưa cấu hình key/model)."""
    if not (settings.GEMINI_API_KEY and settings.GEMINI_EMBEDDING_MODEL):
        return None
    try:
        from google import genai

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        resp = client.models.embed_content(
            model=settings.GEMINI_EMBEDDING_MODEL,
            contents=text,
        )
        values = resp.embeddings[0].values
        return list(values)
    except Exception:
        return None
