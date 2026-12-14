CREATE TABLE IF NOT EXISTS pair_candidate_imports (symbol TEXT NOT NULL, exchange_id TEXT NOT NULL, owner_id TEXT NOT NULL, observed_at TEXT, fetched_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', reviewed_at TEXT, PRIMARY KEY (symbol, exchange_id, owner_id));
CREATE INDEX IF NOT EXISTS idx_pair_candidate_imports_status ON pair_candidate_imports(status);
CREATE INDEX IF NOT EXISTS idx_pair_candidate_imports_owner ON pair_candidate_imports(owner_id);
CREATE TABLE IF NOT EXISTS pair_registry (symbol TEXT PRIMARY KEY, exchange_id TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'coingecko', observed_at TEXT, fetched_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'approved', reviewer_id TEXT, reviewed_at TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_pair_registry_exchange_id ON pair_registry(exchange_id);
