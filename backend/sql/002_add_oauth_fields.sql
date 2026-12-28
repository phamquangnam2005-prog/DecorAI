-- =============================================================================
-- Migration 002: Bổ sung hỗ trợ đăng nhập nhanh OAuth (Google / Facebook)
-- An toàn khi chạy nhiều lần (IF NOT EXISTS).
-- =============================================================================

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(30) NOT NULL DEFAULT 'local';

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS provider_user_id VARCHAR(255);

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS avatar_url TEXT;

CREATE INDEX IF NOT EXISTS idx_users_provider_lookup
    ON users (auth_provider, provider_user_id);
