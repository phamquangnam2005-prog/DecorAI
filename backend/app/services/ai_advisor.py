import json
from typing import List, Optional

from app.core.config import settings
from app.schemas.schemas import (
    AdvisorChatResponse,
    ProductOut,
    RecommendationCard,
    RoomAnalysisResponse,
    RoomZone,
)


def _to_card(p: ProductOut, reason: str, zone_number: Optional[int] = None) -> RecommendationCard:
    return RecommendationCard(
        item_origin="internal",
        product_id=p.id,
        zone_number=zone_number,
        title=p.name,
        price=p.price,
        price_display=p.price_display,
        stock_qty=p.stock_qty,
        source_name=p.source_name,
        rating=p.rating,
        reviews_count=p.reviews_count,
        thumbnail=p.image_url,
        detail_url=f"/products/{p.id}",
        external_url=p.external_url,
        style_tags=p.style_slugs,
        dimensions=p.dimensions,
        reason=reason,
    )


def _build_default_reason(p: ProductOut, room_type: str, style: Optional[str]) -> str:
    style_text = ", ".join(p.style_slugs) if p.style_slugs else (style or "đa phong cách")
    color_text = p.color_name or "tông trung tính"
    return (
        f"Phù hợp phong cách **{style_text}** với tông **{color_text}**, "
        f"kích thước gọn ({p.dimensions or 'tiêu chuẩn'}). "
        f"Sản phẩm hiện **còn {p.stock_qty} chiếc** trong kho."
    )


def _demo_room_analysis(
    room_type: str,
    preferred_style: Optional[str],
    budget: Optional[int],
    candidates: List[ProductOut],
) -> RoomAnalysisResponse:
    in_stock = [p for p in candidates if p.stock_qty > 0]
    if budget is not None and budget > 0:
        in_stock = [p for p in in_stock if p.price <= budget]

    zones = [
        RoomZone(
            zone_number=1,
            position_label="Góc trống bên phải sofa / khu ngồi",
            bbox=[320, 700, 820, 940],
            recommended_category="den-trang-tri",
            recommended_item="Đèn sàn đứng thân gỗ chao vải",
            reason="Lấp khoảng trống thẳng đứng và bổ sung ánh sáng vàng ấm 3000K cho góc hơi tối.",
            specs_note="Cao 150–165cm, chao màu be/kem",
            budget_min=700000,
            budget_max=1500000,
            search_query="đèn sàn đứng thân gỗ chao vải màu be japandi",
        ),
        RoomZone(
            zone_number=2,
            position_label="Khu vực sàn trung tâm phía trước ghế",
            bbox=[620, 260, 920, 740],
            recommended_category="tham-trai-san",
            recommended_item="Thảm dệt phẳng trung tính màu kem xám",
            reason="Giúp gom các món nội thất thành một cụm hài hòa và làm nền sàn dịu mắt hơn.",
            specs_note="160cm x 230cm",
            budget_min=600000,
            budget_max=1400000,
            search_query="thảm trải sàn dệt phẳng màu kem tối giản 160x230",
        ),
        RoomZone(
            zone_number=3,
            position_label="Bệ cửa sổ hoặc góc gần nguồn sáng",
            bbox=[380, 100, 760, 280],
            recommended_category="cay-chau-canh",
            recommended_item="Cây xanh nội thất kèm chậu mây tre",
            reason="Tạo điểm nhấn 10% theo nguyên tắc 60–30–10 và mang lại cảm giác thoáng mát.",
            specs_note="Cao 80–110cm",
            budget_min=400000,
            budget_max=900000,
            search_query="chậu cây xanh nội thất đôn mây tre phong cách scandinavian",
        ),
    ]

    cards: List[RecommendationCard] = []
    for z in zones:
        matched = next((p for p in in_stock if p.category_slug == z.recommended_category), None)
        if matched:
            cards.append(_to_card(matched, _build_default_reason(matched, room_type, preferred_style), z.zone_number))

    if not cards:
        for p in in_stock[:3]:
            cards.append(_to_card(p, _build_default_reason(p, room_type, preferred_style), 1))

    return RoomAnalysisResponse(
        mode="demo",
        image_quality="ok",
        room_type=room_type,
        detected_style=preferred_style or "japandi",
        dominant_colors=["#F5F2EB", "#D8C7B2", "#6B5E51"],
        lighting="Chế độ xem trước (chưa gắn GEMINI_API_KEY) — điền khóa API trong backend/.env để phân tích ảnh thật.",
        existing_items=["sofa trung tính", "bàn trà gỗ sáng", "rèm cửa màu kem"],
        overall_summary=(
            "Đây là kết quả mẫu mô phỏng đúng cấu trúc JSON thật của hệ thống để bạn kiểm thử giao diện "
            "chấm vị trí ①②③ và thẻ sản phẩm."
        ),
        zones=zones,
        intro="Dưới đây là các sản phẩm còn hàng gợi ý theo từng vị trí trong phòng (lọc cứng từ kho dữ liệu).",
        source_badge="Kho sản phẩm Decor (Demo)",
        recommendations=cards,
        follow_up_suggestions=[
            "Đổi đèn ở vị trí 1 sang mẫu khác dưới 1 triệu",
            "Gợi ý thêm kệ góc cho phòng làm việc",
            "Tôi chỉ có ngân sách tối đa 1.5 triệu",
        ],
    )


def analyze_room_with_ai(
    image_bytes: bytes,
    mime_type: str,
    room_type: str,
    preferred_style: Optional[str],
    area_m2: Optional[float],
    budget: Optional[int],
    goal_note: Optional[str],
    candidates: List[ProductOut],
) -> RoomAnalysisResponse:
    """Phân tích ảnh phòng bằng Gemini Vision (Structured Output) nếu đã cấu hình GEMINI_API_KEY."""
    if not settings.is_ai_configured:
        return _demo_room_analysis(room_type, preferred_style, budget, candidates)

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        prompt = (
            "Bạn là chuyên gia tư vấn decor nội thất. Phân tích ảnh căn phòng này và trả về DUY NHẤT JSON hợp lệ "
            "theo cấu trúc: "
            "{image_quality: 'ok'|'too_dark'|'blurry'|'not_a_room', quality_message: string|null, "
            "room_type: 'phong_khach'|'phong_ngu'|'bep'|'goc_lam_viec', detected_style: string, "
            "dominant_colors: [hex], lighting: string, existing_items: [string], overall_summary: string, "
            "zones: [{zone_number: int, position_label: string, bbox: [ymin,xmin,ymax,xmax] (0..1000), "
            "recommended_category: string, recommended_item: string, reason: string, specs_note: string, "
            "budget_min: int, budget_max: int, search_query: string}]}. "
            f"Thông tin người dùng: loại phòng={room_type}, diện tích={area_m2}, ngân sách={budget}, "
            f"phong cách ưu tiên={preferred_style}, mong muốn={goal_note}. Trả lời bằng tiếng Việt."
        )

        resp = client.models.generate_content(
            model=settings.GEMINI_CHAT_MODEL,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type or "image/jpeg"),
                prompt,
            ],
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.3),
        )
        parsed = json.loads(resp.text)

        image_quality = parsed.get("image_quality", "ok")
        if image_quality != "ok":
            return RoomAnalysisResponse(
                mode="live_ai",
                image_quality=image_quality,
                quality_message=parsed.get("quality_message") or "Ảnh chưa đạt chất lượng. Vui lòng chụp lại rõ và sáng hơn.",
                room_type=room_type,
                detected_style=preferred_style or "minimalist",
                overall_summary="Chưa thể phân tích ảnh do chất lượng đầu vào chưa phù hợp.",
            )

        zones = [RoomZone(**z) for z in parsed.get("zones", [])][:4]
        in_stock = [p for p in candidates if p.stock_qty > 0]
        if budget is not None and budget > 0:
            in_stock = [p for p in in_stock if p.price <= budget]

        # Ghép sản phẩm thật từ kho (KHÔNG cho LLM bịa giá, rating hay URL!)
        cards: List[RecommendationCard] = []
        used_ids = set()
        for z in zones:
            matched = next(
                (p for p in in_stock if p.category_slug == z.recommended_category and p.id not in used_ids),
                None,
            )
            if matched is None:
                matched = next((p for p in in_stock if p.id not in used_ids), None)
            if matched:
                used_ids.add(matched.id)
                cards.append(
                    _to_card(
                        matched,
                        f"**{z.position_label}:** {z.reason} Mẫu này hiện **còn {matched.stock_qty} chiếc**.",
                        z.zone_number,
                    )
                )

        return RoomAnalysisResponse(
            mode="live_ai",
            image_quality="ok",
            room_type=parsed.get("room_type", room_type),
            detected_style=parsed.get("detected_style", preferred_style or "modern"),
            dominant_colors=parsed.get("dominant_colors", []),
            lighting=parsed.get("lighting", ""),
            existing_items=parsed.get("existing_items", []),
            overall_summary=parsed.get("overall_summary", ""),
            zones=zones,
            intro="Dưới đây là các sản phẩm còn hàng phù hợp với từng vị trí mình vừa nhận diện trong ảnh phòng.",
            source_badge="Kho sản phẩm Decor (Live AI)",
            recommendations=cards,
            follow_up_suggestions=[
                "Đổi món ở vị trí 1 sang lựa chọn tiết kiệm hơn",
                "Ưu tiên phong cách Japandi / tối giản hơn",
                "Gợi ý thêm đồ trang trí tường",
            ],
        )
    except Exception as exc:
        demo = _demo_room_analysis(room_type, preferred_style, budget, candidates)
        demo.lighting = f"Lỗi tạm thời khi gọi Gemini API ({type(exc).__name__}); đang hiển thị dữ liệu xem trước."
        return demo


def chat_recommend_products(
    message: str,
    candidates: List[ProductOut],
    room_type: Optional[str] = None,
    preferred_style: Optional[str] = None,
    max_budget: Optional[int] = None,
    zone_number: Optional[int] = None,
) -> AdvisorChatResponse:
    """Lọc cứng tồn kho/ngân sách trước khi xếp hạng — đảm bảo 0% gợi ý hàng hết kho."""
    msg_lower = message.lower()
    filtered = [p for p in candidates if p.stock_qty > 0]

    if room_type:
        room_matched = [p for p in filtered if room_type in p.room_types]
        if room_matched:
            filtered = room_matched

    if preferred_style:
        style_matched = [p for p in filtered if preferred_style in p.style_slugs]
        if style_matched:
            filtered = style_matched

    if max_budget is not None and max_budget > 0:
        filtered = [p for p in filtered if p.price <= max_budget]

    # Sắp xếp nhẹ theo từ khóa trùng khớp (placeholder trước khi cắm pgvector cosine)
    def score(p: ProductOut) -> int:
        haystack = f"{p.name} {p.description} {p.category_name} {' '.join(p.style_slugs)}".lower()
        return sum(1 for tok in msg_lower.split() if len(tok) > 1 and tok in haystack)

    ranked = sorted(filtered, key=score, reverse=True)[:4]

    if not ranked:
        return AdvisorChatResponse(
            mode="live_ai" if settings.is_ai_configured else "demo",
            intro=(
                "Hiện trong kho chưa có sản phẩm **còn hàng** khớp đủ điều kiện bạn yêu cầu "
                "(đặc biệt về mức ngân sách). Bạn có thể thử nới ngân sách hoặc bỏ bớt bộ lọc nhé."
            ),
            items=[],
            follow_up_suggestions=[
                "Tăng ngân sách lên thêm 500.000đ",
                "Xem tất cả sản phẩm còn hàng",
            ],
        )

    cards = [
        _to_card(p, _build_default_reason(p, room_type or "phong_khach", preferred_style), zone_number)
        for p in ranked
    ]

    return AdvisorChatResponse(
        mode="live_ai" if settings.is_ai_configured else "demo",
        intro=f"Dưới đây là {len(cards)} sản phẩm **còn hàng** phù hợp nhất với yêu cầu của bạn:",
        source_badge="Kho sản phẩm Decor",
        items=cards,
        follow_up_suggestions=[
            "Lọc xuống dưới 1 triệu",
            "Đổi sang phong cách Scandinavian",
            "Chỉ hiển thị đèn và cây decor",
        ],
    )
