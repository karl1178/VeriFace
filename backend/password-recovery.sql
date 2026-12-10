CREATE TABLE IF NOT EXISTS password_recovery (
    admin_id BIGINT PRIMARY KEY REFERENCES admin(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    sends INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
);
