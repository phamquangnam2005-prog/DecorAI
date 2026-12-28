-- =============================================================================
-- Decor AI System - PostgreSQL + pgvector Schema (Supabase Ready)
-- Đề tài: Xây dựng hệ thống quản lý sản phẩm decor nhà cửa tích hợp trợ lý AI
--         tư vấn và thiết kế không gian sống
-- Lưu ý: Chỉnh số chiều vector(768) cho khớp EMBEDDING_DIM của model embedding bạn dùng
-- =============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- Helper trigger function tự cập nhật updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 2. Người dùng & Phân quyền
-- =============================================================================
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name       VARCHAR(150) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    role            VARCHAR(20) NOT NULL DEFAULT 'customer'
                    CHECK (role IN ('admin', 'staff', 'customer')),
    auth_provider   VARCHAR(30) NOT NULL DEFAULT 'local',
    provider_user_id VARCHAR(255),
    avatar_url      TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- 3. Bộ thuộc tính chuẩn hóa (Taxonomy)
-- =============================================================================
CREATE TABLE IF NOT EXISTS categories (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(80) NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    description TEXT,
    sort_order  INT NOT NULL DEFAULT 0,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS styles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            VARCHAR(80) NOT NULL UNIQUE,
    name            VARCHAR(120) NOT NULL,
    description     TEXT,
    color_palette   JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS colors (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(80) NOT NULL UNIQUE,
    name        VARCHAR(80) NOT NULL,
    hex_code    VARCHAR(7)
);

CREATE TABLE IF NOT EXISTS materials (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(80) NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL
);

-- =============================================================================
-- 4. Sản phẩm, Biến thể, Hình ảnh & Tồn kho
-- =============================================================================
CREATE TABLE IF NOT EXISTS products (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(60) UNIQUE,
    name            VARCHAR(255) NOT NULL,
    category_id     UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    description     TEXT NOT NULL DEFAULT '',
    dimensions      VARCHAR(120), -- VD: "Cao 155cm x Rộng 35cm"
    room_types      TEXT[] NOT NULL DEFAULT '{}', -- ['phong_khach', 'phong_ngu', 'bep', 'goc_lam_viec']
    color_id        UUID REFERENCES colors(id) ON DELETE SET NULL,
    material_id     UUID REFERENCES materials(id) ON DELETE SET NULL,
    -- Liên kết tham khảo nơi bán gốc trên mạng (tùy chọn)
    source_name     VARCHAR(120),
    external_url    TEXT,
    rating          NUMERIC(2,1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5)),
    reviews_count   INT CHECK (reviews_count IS NULL OR reviews_count >= 0),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_room_types ON products USING GIN(room_types);

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Bảng N-N sản phẩm <-> phong cách decor
CREATE TABLE IF NOT EXISTS product_styles (
    product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    style_id    UUID NOT NULL REFERENCES styles(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, style_id)
);

CREATE TABLE IF NOT EXISTS product_images (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url   TEXT NOT NULL,
    is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);

CREATE TABLE IF NOT EXISTS product_variants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku             VARCHAR(80) NOT NULL UNIQUE,
    variant_label   VARCHAR(120) NOT NULL DEFAULT 'Mặc định', -- VD: "Màu be / Size M"
    color_name      VARCHAR(80),
    size_label      VARCHAR(80),
    price           NUMERIC(14,0) NOT NULL CHECK (price >= 0),
    stock_qty       INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_price ON product_variants(price);
CREATE INDEX IF NOT EXISTS idx_variants_stock ON product_variants(stock_qty);

DROP TRIGGER IF EXISTS trg_variants_updated_at ON product_variants;
CREATE TRIGGER trg_variants_updated_at
    BEFORE UPDATE ON product_variants
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Lịch sử nhập / xuất / điều chỉnh kiểm kê tồn kho
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id      UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    tx_type         VARCHAR(20) NOT NULL CHECK (tx_type IN ('IN', 'OUT', 'ADJUST')),
    quantity_change INT NOT NULL, -- dương khi nhập, âm khi xuất, +/- khi điều chỉnh
    balance_after   INT NOT NULL CHECK (balance_after >= 0),
    note            TEXT,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inv_tx_variant ON inventory_transactions(variant_id);
CREATE INDEX IF NOT EXISTS idx_inv_tx_created ON inventory_transactions(created_at DESC);

-- =============================================================================
-- 5. Vector Embeddings & Cơ sở Tri thức Decor (RAG)
-- =============================================================================
CREATE TABLE IF NOT EXISTS product_embeddings (
    product_id      UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    content_text    TEXT NOT NULL,
    embedding       vector(768) NOT NULL,
    model_name      VARCHAR(120),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_embeddings_hnsw
    ON product_embeddings USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS knowledge_documents (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(120) NOT NULL UNIQUE,
    title       VARCHAR(255) NOT NULL,
    topic       VARCHAR(80) NOT NULL, -- 'style', 'room', 'color_rule', 'lighting', 'layout'
    content_md  TEXT NOT NULL,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_kb_docs_updated_at ON knowledge_documents;
CREATE TRIGGER trg_kb_docs_updated_at
    BEFORE UPDATE ON knowledge_documents
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS knowledge_chunks (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
    chunk_index INT NOT NULL,
    chunk_text  TEXT NOT NULL,
    embedding   vector(768) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_kb_chunks_hnsw
    ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);

-- Cache tìm kiếm ngoài (SerpAPI Google Shopping) để tiết kiệm quota
CREATE TABLE IF NOT EXISTS external_search_cache (
    query_hash      VARCHAR(64) PRIMARY KEY,
    search_query    TEXT NOT NULL,
    provider        VARCHAR(40) NOT NULL DEFAULT 'serpapi_google_shopping',
    results_json    JSONB NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ext_cache_expires ON external_search_cache(expires_at);

-- =============================================================================
-- 6. Hồ sơ Phòng, Vùng Gợi ý (①②③), Chat AI & Moodboard
-- =============================================================================
CREATE TABLE IF NOT EXISTS room_profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    session_token   VARCHAR(120), -- hỗ trợ khách chưa đăng nhập nếu cần
    room_type       VARCHAR(40) NOT NULL
                    CHECK (room_type IN ('phong_khach', 'phong_ngu', 'bep', 'goc_lam_viec')),
    area_m2         NUMERIC(6,2) CHECK (area_m2 IS NULL OR area_m2 > 0),
    budget          NUMERIC(14,0) CHECK (budget IS NULL OR budget >= 0),
    preferred_style VARCHAR(80),
    preferred_color VARCHAR(80),
    goal_note       TEXT,
    image_path      TEXT, -- đường dẫn trong bucket private room-uploads
    image_quality   VARCHAR(30) DEFAULT 'ok'
                    CHECK (image_quality IN ('ok', 'too_dark', 'blurry', 'not_a_room')),
    analysis_json   JSONB, -- detected_style, dominant_colors, lighting, existing_items...
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ -- hỗ trợ xóa ảnh/hồ sơ theo yêu cầu quyền riêng tư
);

CREATE INDEX IF NOT EXISTS idx_room_profiles_user ON room_profiles(user_id);

CREATE TABLE IF NOT EXISTS room_zones (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_profile_id     UUID NOT NULL REFERENCES room_profiles(id) ON DELETE CASCADE,
    zone_number         INT NOT NULL, -- 1, 2, 3 hiển thị trên ảnh phòng
    position_label      VARCHAR(200) NOT NULL, -- VD: "Góc trống bên phải sofa"
    bbox_json           JSONB, -- [ymin, xmin, ymax, xmax] thang 0..1000
    recommended_item    VARCHAR(200) NOT NULL,
    reason              TEXT NOT NULL,
    specs_note          TEXT,
    budget_min          NUMERIC(14,0),
    budget_max          NUMERIC(14,0),
    search_query        TEXT NOT NULL,
    UNIQUE (room_profile_id, zone_number)
);

CREATE TABLE IF NOT EXISTS chat_sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    room_profile_id UUID REFERENCES room_profiles(id) ON DELETE SET NULL,
    title           VARCHAR(255) NOT NULL DEFAULT 'Phiên tư vấn mới',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_chat_sessions_updated_at ON chat_sessions;
CREATE TRIGGER trg_chat_sessions_updated_at
    BEFORE UPDATE ON chat_sessions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS chat_messages (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id              UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role                    VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content                 TEXT NOT NULL,
    structured_payload_json JSONB, -- lưu danh sách thẻ SP + lý do AI + tool calls
    tool_used               VARCHAR(100),
    latency_ms              INT,
    tokens_used             INT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id, created_at);

CREATE TABLE IF NOT EXISTS design_boards (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES users(id) ON DELETE SET NULL,
    room_profile_id     UUID REFERENCES room_profiles(id) ON DELETE SET NULL,
    title               VARCHAR(200) NOT NULL,
    notes               TEXT,
    preview_image_url   TEXT, -- ảnh minh họa phối cảnh AI (nếu bật)
    total_estimated     NUMERIC(14,0) NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_design_boards_updated_at ON design_boards;
CREATE TRIGGER trg_design_boards_updated_at
    BEFORE UPDATE ON design_boards
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS design_board_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id        UUID NOT NULL REFERENCES design_boards(id) ON DELETE CASCADE,
    product_id      UUID REFERENCES products(id) ON DELETE SET NULL,
    variant_id      UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    zone_id         UUID REFERENCES room_zones(id) ON DELETE SET NULL,
    -- Snapshot dự phòng nếu item đến từ tìm kiếm ngoài (SerpAPI)
    external_title  VARCHAR(255),
    external_url    TEXT,
    external_image  TEXT,
    source_name     VARCHAR(120),
    unit_price      NUMERIC(14,0) NOT NULL DEFAULT 0,
    quantity        INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    ai_reason       TEXT,
    pos_x           NUMERIC(6,2),
    pos_y           NUMERIC(6,2),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 7. Log tương tác & Đánh giá (Feedback Loop cho Dashboard & Chương 4)
-- =============================================================================
CREATE TABLE IF NOT EXISTS interaction_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    session_id  UUID REFERENCES chat_sessions(id) ON DELETE SET NULL,
    product_id  UUID REFERENCES products(id) ON DELETE SET NULL,
    event_type  VARCHAR(40) NOT NULL CHECK (event_type IN (
                    'SEARCH_KEYWORD',
                    'FILTER_BROWSE',
                    'AI_RECOMMENDED',
                    'VIEW_DETAIL',
                    'CLICK_EXTERNAL',
                    'ADD_BOARD'
                )),
    meta_json   JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_interaction_logs_event ON interaction_logs(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_interaction_logs_product ON interaction_logs(product_id);

CREATE TABLE IF NOT EXISTS feedback_ratings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    chat_message_id UUID REFERENCES chat_messages(id) ON DELETE SET NULL,
    room_profile_id UUID REFERENCES room_profiles(id) ON DELETE SET NULL,
    score           INT NOT NULL CHECK (score BETWEEN 1 AND 5),
    is_helpful      BOOLEAN,
    comment         TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 8. Seed dữ liệu Taxonomy chuẩn (chạy lặp an toàn với ON CONFLICT DO NOTHING)
-- =============================================================================
INSERT INTO categories (slug, name, sort_order) VALUES
    ('den-trang-tri', 'Đèn trang trí', 1),
    ('tranh-treo-tuong', 'Tranh treo tường', 2),
    ('tham-trai-san', 'Thảm trải sàn', 3),
    ('goi-tua', 'Gối tựa & Vải decor', 4),
    ('binh-hoa', 'Bình hoa & Đồ gốm', 5),
    ('ke-trang-tri', 'Kệ trang trí', 6),
    ('guong-decor', 'Gương decor', 7),
    ('cay-chau-canh', 'Cây & Chậu decor', 8),
    ('ban-phu', 'Bàn phụ / Đôn decor', 9),
    ('phu-kien-khac', 'Phụ kiện decor khác', 10)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO styles (slug, name, description, color_palette) VALUES
    ('minimalist', 'Tối giản (Minimalist)', 'Ít chi tiết, đường nét gọn gàng, ưu tiên khoảng trống và công năng.', '["#FFFFFF", "#E5E5E5", "#2B2B2B"]'::jsonb),
    ('scandinavian', 'Scandinavian', 'Sáng thoáng, gỗ tự nhiên sáng màu, vải dệt mềm mại và ánh sáng tự nhiên.', '["#FAFAFA", "#EAE2D6", "#B89F82"]'::jsonb),
    ('japandi', 'Japandi', 'Giao thoa giữa tối giản Nhật Bản và ấm áp Bắc Âu, vật liệu thô mộc tự nhiên.', '["#F2EFE9", "#C8B8A6", "#6B5E51"]'::jsonb),
    ('indochine', 'Indochine', 'Kết hợp Á Đông và kiến trúc Pháp cổ: gỗ sẫm, mây tre, họa tiết truyền thống.', '["#F4EEDB", "#5C4033", "#2F4F3E"]'::jsonb),
    ('modern', 'Hiện đại (Modern)', 'Hình khối sắc nét, bề mặt kim loại/kính, tương phản rõ ràng.', '["#F3F4F6", "#6B7280", "#111827"]'::jsonb),
    ('vintage', 'Vintage', 'Hoài cổ ấm áp, đồ gốm/kim loại đồng cũ, sắc nâu và xanh rêu dịu.', '["#EFE5D1", "#9C6B43", "#4F624D"]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO colors (slug, name, hex_code) VALUES
    ('trang-kem', 'Trắng / Kem', '#F5F2EB'),
    ('be-cat', 'Be / Cát', '#D8C7B2'),
    ('go-sang', 'Gỗ sáng', '#C9A97E'),
    ('go-toi', 'Gỗ tối / Nâu', '#5D4037'),
    ('xam', 'Xám', '#8C9196'),
    ('den', 'Đen', '#222222'),
    ('xanh-sage', 'Xanh rêu / Sage', '#7C8E74'),
    ('terracotta', 'Nâu đất / Terracotta', '#C06C52'),
    ('xanh-navy', 'Xanh dương / Navy', '#2C3E50'),
    ('vang-dong', 'Vàng / Đồng', '#C8A45D')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO materials (slug, name) VALUES
    ('go-tu-nhien', 'Gỗ tự nhiên'),
    ('go-cong-nghiep', 'Gỗ công nghiệp'),
    ('kim-loai', 'Kim loại'),
    ('gom-su', 'Gốm / Sứ'),
    ('vai-lanh', 'Vải lanh / Cotton'),
    ('may-tre', 'Mây tre / Cói'),
    ('kinh-thuy-tinh', 'Kính / Thủy tinh'),
    ('da-xi-mang', 'Đá / Xi măng')
ON CONFLICT (slug) DO NOTHING;
