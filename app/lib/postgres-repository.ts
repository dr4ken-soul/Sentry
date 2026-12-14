import { Pool } from "pg";
import type { EvaluationResult, Policy, TradeIntent } from "./types";
import { verifyCredential } from "./credentials";
import { postgresMigrations } from "./migrations";
export { resolveAuthDatabaseTarget } from "./database-url";

export interface StoredRun { id: string; ownerId: string; createdAt: string; result: EvaluationResult; intent?: TradeIntent; policyVersion?: number; fallbackApplied?: string; }
export interface StoredPolicy { id: string; ownerId: string; createdAt: string; updatedAt: string; policy: Policy; }
export interface StoredAgent { id: string; ownerId: string; label: string; createdAt: string; revokedAt?: string; credentialHash?: string; }
export interface RunMetadata { intent?: TradeIntent; policyVersion?: number; fallbackApplied?: string; }

export interface PostgresPool {
  query(text: string, values?: unknown[]): Promise<{ rows: Array<Record<string, unknown>>; rowCount?: number | null }>;
  connect(): Promise<PostgresClient>;
}
export interface PostgresClient {
  query(text: string, values?: unknown[]): Promise<{ rows: Array<Record<string, unknown>>; rowCount?: number | null }>;
  release(): void;
}

const rowString = (row: Record<string, unknown>, key: string): string => String(row[key]);
const rowNumber = (row: Record<string, unknown>, key: string): number => Number(row[key]);
const rowJson = <T>(row: Record<string, unknown>, key: string): T => {
  const value = row[key];
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
};

export class PostgresRepository {
  private pool: PostgresPool | undefined;
  private readonly connectionString: string;
  constructor(connectionString: string, pool?: PostgresPool) {
    this.connectionString = connectionString;
    this.pool = pool;
  }

  private getPool(): PostgresPool {
    if (!this.pool) {
      // Lazy import keeps importing this module free of DB connections and works in bundled Node functions.
      this.pool = new Pool({ connectionString: this.connectionString, max: 1, ssl: { rejectUnauthorized: false } }) as unknown as PostgresPool;
    }
    return this.pool;
  }

  async createRun(ownerId: string, result: EvaluationResult, metadata: RunMetadata = {}): Promise<StoredRun> {
    const id = crypto.randomUUID(); const createdAt = new Date().toISOString();
    await this.getPool().query("INSERT INTO runs (id, owner_id, result, intent, policy_version, fallback_applied, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)", [id, ownerId, JSON.stringify(result), metadata.intent ? JSON.stringify(metadata.intent) : null, metadata.policyVersion ?? null, metadata.fallbackApplied ?? null, createdAt]);
    return { id, ownerId, createdAt, result, ...metadata };
  }
  async getRun(ownerId: string, id: string) { const result = await this.getPool().query("SELECT id, owner_id, created_at, result, intent, policy_version, fallback_applied FROM runs WHERE id = $1 AND owner_id = $2", [id, ownerId]); return result.rows[0] ? this.runFromRow(result.rows[0]) : null; }
  async listRuns(ownerId: string) { const result = await this.getPool().query("SELECT id, owner_id, created_at, result, intent, policy_version, fallback_applied FROM runs WHERE owner_id = $1 ORDER BY created_at DESC", [ownerId]); return result.rows.map((row) => this.runFromRow(row)); }
  async deleteRun(ownerId: string, id: string) { const result = await this.getPool().query("DELETE FROM runs WHERE id = $1 AND owner_id = $2", [id, ownerId]); return (result.rowCount ?? 0) > 0; }
  async createPolicy(ownerId: string, policy: Policy): Promise<StoredPolicy> { const id = policy.id || crypto.randomUUID(); const now = new Date().toISOString(); await this.getPool().query("INSERT INTO policies (id, owner_id, name, version, configuration, evidence_fallback, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)", [id, ownerId, policy.name, policy.version, JSON.stringify(policy), policy.evidenceFallback, now, now]); return { id, ownerId, createdAt: now, updatedAt: now, policy }; }
  async listPolicies(ownerId: string) { const result = await this.getPool().query("SELECT id, owner_id, created_at, updated_at, configuration FROM policies WHERE owner_id = $1 ORDER BY created_at DESC", [ownerId]); return result.rows.map((row) => this.policyFromRow(row)); }
  async getPolicy(ownerId: string, id: string) { const result = await this.getPool().query("SELECT id, owner_id, created_at, updated_at, configuration FROM policies WHERE id = $1 AND owner_id = $2", [id, ownerId]); return result.rows[0] && rowString(result.rows[0], "owner_id") === ownerId ? this.policyFromRow(result.rows[0]) : null; }
  async updatePolicy(ownerId: string, id: string, policy: Policy) { const current = await this.getPolicy(ownerId, id); if (!current) return null; const next = { ...policy, version: current.policy.version + 1 }; const updatedAt = new Date().toISOString(); const result = await this.getPool().query("UPDATE policies SET name = $1, version = $2, configuration = $3, evidence_fallback = $4, updated_at = $5 WHERE id = $6 AND owner_id = $7", [next.name, next.version, JSON.stringify(next), next.evidenceFallback, updatedAt, id, ownerId]); return (result.rowCount ?? 0) > 0 ? { ...current, updatedAt, policy: next } : null; }
  async deletePolicy(ownerId: string, id: string) { const result = await this.getPool().query("DELETE FROM policies WHERE id = $1 AND owner_id = $2", [id, ownerId]); return (result.rowCount ?? 0) > 0; }
  async createAgent(ownerId: string, label: string): Promise<StoredAgent> { const id = crypto.randomUUID(); const createdAt = new Date().toISOString(); await this.getPool().query("INSERT INTO agents (id, owner_id, label, created_at) VALUES ($1, $2, $3, $4)", [id, ownerId, label, createdAt]); return { id, ownerId, label, createdAt }; }
  async listAgents(ownerId: string) { const result = await this.getPool().query("SELECT id, owner_id, label, created_at, revoked_at FROM agents WHERE owner_id = $1 ORDER BY created_at DESC", [ownerId]); return result.rows.map((row) => ({ id: rowString(row, "id"), ownerId: rowString(row, "owner_id"), label: rowString(row, "label"), createdAt: rowString(row, "created_at"), revokedAt: row.revoked_at ? rowString(row, "revoked_at") : undefined })); }
  async issueCredential(ownerId: string, agentId: string, storedHash: string) { const result = await this.getPool().query("UPDATE agents SET credential_hash = $1 WHERE id = $2 AND owner_id = $3", [storedHash, agentId, ownerId]); if ((result.rowCount ?? 0) === 0) throw new Error("Agent not found"); return { plaintext: `sentry_live_${crypto.randomUUID().replace(/-/g, "")}`, storedHash }; }
  async revokeCredential(ownerId: string, agentId: string) { const result = await this.getPool().query("UPDATE agents SET credential_hash = NULL, revoked_at = $1 WHERE id = $2 AND owner_id = $3", [new Date().toISOString(), agentId, ownerId]); return (result.rowCount ?? 0) > 0; }
  async findAgentByCredential(ownerId: string, hash: string) { const result = await this.getPool().query("SELECT id, owner_id, label, created_at, revoked_at, credential_hash FROM agents WHERE owner_id = $1 AND credential_hash = $2 AND revoked_at IS NULL", [ownerId, hash]); const row = result.rows[0]; return row ? { id: rowString(row, "id"), ownerId: rowString(row, "owner_id"), label: rowString(row, "label"), createdAt: rowString(row, "created_at"), credentialHash: hash } : null; }
  async findOwnerByCredential(raw: string, pepper: string) { const result = await this.getPool().query("SELECT id, owner_id, credential_hash FROM agents WHERE credential_hash IS NOT NULL AND revoked_at IS NULL"); for (const row of result.rows) { const hash = rowString(row, "credential_hash"); if (await verifyCredential(raw, pepper, hash)) return { ownerId: rowString(row, "owner_id"), agentId: rowString(row, "id") }; } return null; }
  async findCredentialHash(raw: string, pepper: string) { const found = await this.findOwnerByCredential(raw, pepper); if (!found) return null; const result = await this.getPool().query("SELECT credential_hash FROM agents WHERE id = $1", [found.agentId]); return result.rows[0] ? rowString(result.rows[0], "credential_hash") : null; }
  async deleteAccount(ownerId: string) { const client = await this.getPool().connect(); try { await client.query("BEGIN"); await client.query("DELETE FROM runs WHERE owner_id = $1", [ownerId]); await client.query("DELETE FROM policies WHERE owner_id = $1", [ownerId]); await client.query("DELETE FROM agents WHERE owner_id = $1", [ownerId]); await client.query("COMMIT"); return true; } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); } }
  async close() { if (this.pool) { const pool = this.pool as unknown as { end?: () => Promise<void> }; await pool.end?.(); this.pool = undefined; } }
  private runFromRow(row: Record<string, unknown>): StoredRun { return { id: rowString(row, "id"), ownerId: rowString(row, "owner_id"), createdAt: rowString(row, "created_at"), result: rowJson<EvaluationResult>(row, "result"), intent: row.intent ? rowJson<TradeIntent>(row, "intent") : undefined, policyVersion: row.policy_version == null ? undefined : rowNumber(row, "policy_version"), fallbackApplied: row.fallback_applied == null ? undefined : rowString(row, "fallback_applied") }; }
  private policyFromRow(row: Record<string, unknown>): StoredPolicy { return { id: rowString(row, "id"), ownerId: rowString(row, "owner_id"), createdAt: rowString(row, "created_at"), updatedAt: rowString(row, "updated_at"), policy: rowJson<Policy>(row, "configuration") }; }
}

export function createPostgresRepository(connectionString: string): PostgresRepository { return new PostgresRepository(connectionString); }
export async function ensurePostgresSchema(pool: PostgresPool): Promise<void> {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  await pool.query(postgresMigrations[0].sql);
}
