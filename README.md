# Decor AI System — Quản lý Sản phẩm Decor & Trợ lý AI Tư vấn Không gian

Khóa luận tốt nghiệp: **“Xây dựng hệ thống quản lý sản phẩm decor nhà cửa tích hợp trợ lý AI tư vấn và thiết kế không gian sống”**.

## Cấu trúc thư mục

```text
decor-ai-system/
├── frontend/                  # ReactJS + TypeScript (Vite) + Tailwind CSS
├── backend/                   # Python 3.11+ + FastAPI + SQLAlchemy 2.0 + pgvector
│   ├── app/
│   │   ├── core/              # Config, DB session, JWT security
│   │   ├── models/            # SQLAlchemy ORM models (khớp 1:1 file SQL)
│   │   ├── schemas/           # Pydantic v2 schemas (bao gồm JSON AI Advisor)
│   │   ├── services/          # AI Vision/Advisor, Hybrid Search, Embedding
│   │   └── api/v1/endpoints/  # Health, Taxonomy, Products, Advisor, Admin
│   ├── scripts/
│   │   └── seed_from_csv.py   # Import data/products_template.csv + tài khoản mẫu
│   └── sql/
│       └── 001_init_supabase_pgvector.sql
├── data/                      # Taxonomy, CSV mẫu, KB RAG, ảnh test, eval scenarios
├── docs/                      # Hợp đồng dữ liệu JSON AI Advisor
├── docker-compose.yml         # Chạy toàn bộ bằng 1 lệnh (có Postgres + pgvector local)
├── setup.bat                  # Cài tự động môi trường Windows (bàn giao máy khác)
└── start.bat                  # Khởi động cả Backend & Frontend 1 click
```

## Cách 1: Chạy trực tiếp trên Windows (Khuyên dùng khi code)

### Lần đầu tiên
1. Chạy file **`setup.bat`** (bấm đúp hoặc gõ `.\setup.bat` trong terminal).
   - Script tự tạo `backend\.venv`, cài `requirements.txt`, chạy `npm install` ở `frontend/`, và copy `.env.example` → `.env` nếu chưa có.
2. Mở file **`backend\.env`** và điền thông tin thật của bạn:
   - `DATABASE_URL`: chuỗi kết nối **Supabase PostgreSQL** (hoặc Postgres local trong Docker).
   - `GEMINI_API_KEY`: lấy tại Google AI Studio *(để trống nếu chỉ muốn chạy thử ở chế độ Demo Preview)*.
   - `SERPAPI_ENABLED=false` và `IMAGE_GEN_ENABLED=false` mặc định tắt sẵn để tiết kiệm chi phí.
3. Chạy file **`backend\sql\001_init_supabase_pgvector.sql`** trong Supabase SQL Editor (nếu dùng Supabase).
4. *(Tùy chọn)* Nạp dữ liệu mẫu & tài khoản demo:
   ```powershell
   backend\.venv\Scripts\python.exe backend\scripts\seed_from_csv.py
   ```
   Tài khoản demo mặc định:
   - **Admin:** `admin@decorai.local` / `Admin@123` *(đổi ngay khi deploy thật!)*
   - **Khách hàng:** `customer@decorai.local` / `Customer@123`

### Những lần sau
- Bấm đúp **`start.bat`** → tự bật:
  - Frontend: `http://localhost:5173`
  - Backend API Docs (Swagger): `http://localhost:8000/docs`

## Cách 2: Chạy bằng Docker Compose (Bàn giao máy khác / Bảo vệ offline)

1. Cài **Docker Desktop** và mở lên.
2. Tạo file `backend\.env` (có thể copy từ `backend\.env.example`, giữ mặc định `DATABASE_URL` sẽ được `docker-compose.yml` ghi đè để trỏ sang container `db` pgvector nội bộ!).
3. Chạy lệnh:
   ```powershell
   docker compose up --build
   ```
4. Mở trình duyệt:
   - Frontend: `http://localhost:5173`
   - Backend Swagger: `http://localhost:8000/docs`

## Lưu ý khi bàn giao sang máy bạn
- **Qua GitHub:** Đẩy toàn bộ repo (KHÔNG đẩy `.env`, `.venv/`, `node_modules/`).
- **Qua file `.zip`:** Xóa `backend\.venv\` và `frontend\node_modules\` trước khi nén; gửi riêng file `.env` (hoặc hướng dẫn bạn ấy tự tạo `GEMINI_API_KEY` riêng).
- **Chưa cần Key vẫn mở xem UI được:** Backend có chế độ `DEMO FALLBACK` an toàn để kiểm thử giao diện thẻ sản phẩm + chấm `① ② ③` trên ảnh phòng ngay cả khi chưa cấu hình DB hay Gemini Key.
