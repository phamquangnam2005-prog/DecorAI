# Hợp đồng dữ liệu AI Tư vấn & Render Thẻ Sản phẩm

Tài liệu này định nghĩa **2 hợp đồng JSON bắt buộc** giữa Backend (FastAPI + Gemini) và Frontend (React), nhằm đảm bảo:
1. Hiển thị đúng trải nghiệm **chấm vị trí `① ② ③` trên ảnh phòng**.
2. Hiển thị đúng kiểu **thẻ sản phẩm giàu thông tin + đoạn AI giải thích bên dưới**.
3. **Không bao giờ để LLM bịa giá, tên shop, sao đánh giá hoặc đường link.**

---

## 1. Đầu ra Bước Phân tích Ảnh phòng (Vision LLM → Backend)

```json
{
  "image_quality": "ok",
  "quality_message": null,
  "room_type": "phong_khach",
  "detected_style": "minimalist",
  "dominant_colors": ["#F2EFE9", "#8C7A6B", "#3E3A36"],
  "lighting": "Ánh sáng tự nhiên trung bình, góc phải hơi tối",
  "existing_items": ["sofa màu xám nhạt", "bàn trà gỗ sáng", "rèm vải kem"],
  "overall_summary": "Phòng khách có nền màu sáng gọn gàng nhưng thiếu điểm nhấn ấm và chiều cao ở góc phải.",
  "zones": [
    {
      "zone_number": 1,
      "position_label": "Góc trống bên phải sofa",
      "bbox": [380, 720, 880, 960],
      "recommended_category": "den-trang-tri",
      "recommended_item": "Đèn sàn đứng thân gỗ chao vải",
      "reason": "Lấp khoảng trống thẳng đứng và bổ sung ánh sáng vàng ấm 3000K cho góc tường tối.",
      "specs_note": "Cao 150–165cm, chao màu be/kem",
      "budget_min": 700000,
      "budget_max": 1500000,
      "search_query": "đèn sàn đứng thân gỗ chao vải màu be japandi"
    }
  ]
}
```

### Quy ước `image_quality` & `bbox`
- `image_quality`: `ok` | `too_dark` | `blurry` | `not_a_room`. Nếu khác `ok`, Backend trả thẳng `quality_message` nhắc người dùng chụp lại ảnh và **dừng pipeline** để tiết kiệm token.
- `bbox`: `[ymin, xmin, ymax, xmax]` theo thang chuẩn hóa `0..1000` để Frontend dễ chuyển thành `%` hiển thị chấm `① ② ③` đúng vị trí bất kể kích thước màn hình.

---

## 2. Đầu ra Tư vấn & Danh sách Thẻ Sản phẩm (Backend → Frontend)

> **Quy tắc bất biến:** Tất cả trường `title`, `price`, `price_display`, `source_name`, `rating`, `reviews_count`, `thumbnail`, `detail_url`, `external_url`, `stock_qty` **phải lấy nguyên từ PostgreSQL hoặc SerpAPI**. LLM **chỉ được sinh** `intro`, `summary`, và `reason` cho từng `product_id` có thật.

```json
{
  "session_id": "uuid",
  "message_id": "uuid",
  "intro": "Dưới đây là các mẫu đèn sàn còn hàng phù hợp nhất với góc trống bên phải sofa nhà bạn.",
  "source_badge": "Kho sản phẩm Decor",
  "items": [
    {
      "item_origin": "internal",
      "product_id": "uuid",
      "variant_id": "uuid",
      "zone_number": 1,
      "title": "Đèn sàn đứng thân gỗ chao vải màu be",
      "price": 1190000,
      "price_display": "₫1,190,000",
      "stock_qty": 12,
      "source_name": "Tên shop thực tế",
      "rating": 4.8,
      "reviews_count": 124,
      "thumbnail": "https://...",
      "detail_url": "/products/uuid",
      "external_url": "https://...",
      "style_tags": ["japandi", "scandinavian"],
      "dimensions": "Cao 155cm x Đường kính chao 32cm",
      "reason": "**Chao vải màu be** tiệp với rèm cửa sẵn có, còn **ánh sáng vàng ấm 3000K** giúp góc tường tối cạnh sofa trông ấm áp hơn. Sản phẩm hiện **còn 12 chiếc** và nằm gọn trong ngân sách bạn đặt."
    }
  ],
  "follow_up_suggestions": [
    "Đổi đèn sang mẫu tối giản màu đen",
    "Tìm thêm sản phẩm tương tự trên mạng",
    "Gợi ý thêm thảm và gối tựa đồng bộ"
  ]
}
```

### Lưu ý hiển thị phía Frontend (`<ProductRecommendationCard />`)
- Nếu `rating` hoặc `reviews_count` là `null` → ẩn dòng sao, thay bằng `style_tags` hoặc `dimensions`.
- Checkbox góc phải trên ảnh → thêm/bỏ sản phẩm khỏi **Moodboard tạm** để so sánh hoặc cộng tổng ngân sách.
- Mọi link ngoài (`external_url`) mở tab mới với `target="_blank" rel="noopener noreferrer"` kèm chú thích nhỏ *"Giá và tình trạng còn hàng có thể thay đổi tại trang bán"*.
