CREATE TABLE IF NOT EXISTS pending_runs (id TEXT PRIMARY KEY, owner_id TEXT, session_token_hash TEXT, result JSONB NOT NULL, intent JSONB, policy_version INTEGER, fallback_applied TEXT, status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), expires_at TIMESTAMPTZ NOT NULL);
CREATE INDEX IF NOT EXISTS idx_pending_runs_owner ON pending_runs(owner_id);
CREATE INDEX IF NOT EXISTS idx_pending_runs_session ON pending_runs(session_token_hash);
CREATE INDEX IF NOT EXISTS idx_pending_runs_expiry ON pending_runs(expires_at);
