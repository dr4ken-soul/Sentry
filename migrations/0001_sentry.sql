CREATE TABLE IF NOT EXISTS policies (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, name TEXT NOT NULL, version INTEGER NOT NULL, configuration TEXT NOT NULL, evidence_fallback TEXT NOT NULL DEFAULT 'HOLD', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, policy_id TEXT, policy_version INTEGER, intent TEXT, result TEXT NOT NULL, fallback_applied TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, label TEXT NOT NULL, credential_hash TEXT, created_at TEXT NOT NULL, revoked_at TEXT);
CREATE TABLE IF NOT EXISTS pair_registry (symbol TEXT PRIMARY KEY, source TEXT NOT NULL, exchange_id TEXT, observed_at TEXT, reviewed_at TEXT NOT NULL, reviewer_id TEXT, registry_version TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_policies_owner ON policies(owner_id);
CREATE INDEX IF NOT EXISTS idx_runs_owner ON runs(owner_id);
CREATE INDEX IF NOT EXISTS idx_agents_owner ON agents(owner_id);
