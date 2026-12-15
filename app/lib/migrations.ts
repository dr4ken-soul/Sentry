export interface Migration {
  id: string;
  file: string;
  sql: string;
}

export const postgresMigrations: Migration[] = [
  {
    id: "0003_postgres",
    file: "0003_postgres.sql",
    sql: `CREATE TABLE IF NOT EXISTS "user" (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, "emailVerified" INTEGER NOT NULL DEFAULT 0, image TEXT, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(), "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS session (id TEXT PRIMARY KEY, "expiresAt" TIMESTAMPTZ NOT NULL, token TEXT NOT NULL UNIQUE, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(), "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(), "ipAddress" TEXT, "userAgent" TEXT, "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS account (id TEXT PRIMARY KEY, "accountId" TEXT NOT NULL, "providerId" TEXT NOT NULL, "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, "accessToken" TEXT, "refreshToken" TEXT, "idToken" TEXT, "accessTokenExpiresAt" TIMESTAMPTZ, "refreshTokenExpiresAt" TIMESTAMPTZ, scope TEXT, password TEXT, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(), "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS verification (id TEXT PRIMARY KEY, identifier TEXT NOT NULL, value TEXT NOT NULL, "expiresAt" TIMESTAMPTZ NOT NULL, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(), "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS policies (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, name TEXT NOT NULL, version INTEGER NOT NULL, configuration JSONB NOT NULL, evidence_fallback TEXT NOT NULL DEFAULT 'HOLD', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, policy_id TEXT, policy_version INTEGER, intent JSONB, result JSONB NOT NULL, fallback_applied TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, label TEXT NOT NULL, credential_hash TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), revoked_at TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS pair_registry (symbol TEXT PRIMARY KEY, source TEXT NOT NULL, exchange_id TEXT, observed_at TIMESTAMPTZ, reviewed_at TIMESTAMPTZ NOT NULL, reviewer_id TEXT, registry_version TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_policies_owner ON policies(owner_id);
CREATE INDEX IF NOT EXISTS idx_runs_owner ON runs(owner_id);
CREATE INDEX IF NOT EXISTS idx_agents_owner ON agents(owner_id);
CREATE INDEX IF NOT EXISTS session_userId_idx ON session("userId");
CREATE INDEX IF NOT EXISTS account_userId_idx ON account("userId");
CREATE INDEX IF NOT EXISTS verification_identifier_idx ON verification(identifier);
CREATE TABLE IF NOT EXISTS pair_candidate_imports (symbol TEXT NOT NULL, exchange_id TEXT NOT NULL, owner_id TEXT NOT NULL, observed_at TEXT, fetched_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', reviewed_at TEXT, PRIMARY KEY (symbol, exchange_id, owner_id));
CREATE INDEX IF NOT EXISTS idx_pair_candidate_imports_status ON pair_candidate_imports(status);
CREATE INDEX IF NOT EXISTS idx_pair_candidate_imports_owner ON pair_candidate_imports(owner_id);`,
  },
];

/**
 * Applies migrations without an explicit transaction.
 *
 * Supabase's transaction pooler (port 6543) is PgBouncer in transaction mode,
 * which rejects a multi-statement transaction. Each migration is a single
 * simple query and every statement is `IF NOT EXISTS`, so applying it in
 * autocommit is safe and re-running it is harmless.
 */
export async function runMigrationsInAutocommit(pool: MigrationPool, migrations: Migration[] = postgresMigrations): Promise<void> {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  const result = await pool.query("SELECT id FROM schema_migrations");
  const applied = result.rows.map((row) => String(row.id));
  for (const migration of pendingMigrations(applied, migrations)) {
    await pool.query(migration.sql);
    await pool.query("INSERT INTO schema_migrations (id) VALUES ($1)", [migration.id]);
  }
}

export function pendingMigrations(applied: string[], migrations: Migration[]): Migration[] {
  const appliedSet = new Set(applied);
  return migrations.filter((migration) => !appliedSet.has(migration.id));
}

export interface MigrationPool {
  query(text: string, values?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
  connect(): Promise<MigrationClient>;
}
export interface MigrationClient {
  query(text: string, values?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
  release(): void;
}

export async function runMigrations(pool: MigrationPool, migrations: Migration[] = postgresMigrations): Promise<void> {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  const result = await pool.query("SELECT id FROM schema_migrations");
  const applied = result.rows.map((row) => String(row.id));
  for (const migration of pendingMigrations(applied, migrations)) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(migration.sql);
      await client.query("INSERT INTO schema_migrations (id) VALUES ($1)", [migration.id]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
