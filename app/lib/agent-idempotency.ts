import { Pool } from "pg";
import { resolvePostgresPoolOptions } from "./database-url";

type IdempotencyRecord = { fingerprint: string; response: unknown; createdAt: number };
type Prior = { conflict: true } | { conflict: false; response?: unknown } | null;
const globalState = globalThis as unknown as { __sentryIdempotency?: Map<string, IdempotencyRecord>; __sentryIdempotencyPool?: Pool };
const records = globalState.__sentryIdempotency ??= new Map<string, IdempotencyRecord>();

export function idempotencyKey(ownerId: string, agentId: string, policyId: string, requestId: string): string { return `${ownerId}\u0000${agentId}\u0000${policyId}\u0000${requestId}`; }
export function stableFingerprint(input: unknown): string { if (input === null || typeof input !== "object") return JSON.stringify(input); if (Array.isArray(input)) return `[${input.map(stableFingerprint).join(",")}]`; const object = input as Record<string, unknown>; return `{${Object.keys(object).sort().map(key => `${JSON.stringify(key)}:${stableFingerprint(object[key])}`).join(",")}}`; }
function databaseKey(key: string): string { return Buffer.from(key, "utf8").toString("base64url"); }

async function databasePool(): Promise<Pool | null> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  if (!globalState.__sentryIdempotencyPool) {
    const options = resolvePostgresPoolOptions(connectionString);
    globalState.__sentryIdempotencyPool = new Pool({ connectionString, max: options.max, ...(options.ssl ? { ssl: options.ssl } : {}), ...(options.poolMode === "transaction" ? { options: "-c statement_cache_mode=never" } : {}) } as never);
  }
  const db = globalState.__sentryIdempotencyPool;
  await db.query("CREATE TABLE IF NOT EXISTS agent_idempotency (key TEXT PRIMARY KEY, owner_id TEXT NOT NULL, agent_id TEXT NOT NULL, policy_id TEXT NOT NULL, request_id TEXT NOT NULL, fingerprint TEXT NOT NULL, response JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  return db;
}

export async function acquireIdempotency(key: string, fingerprint: string): Promise<{ prior: Prior; complete: (response: unknown) => Promise<void>; abandon: () => Promise<void> }> {
  const db = await databasePool();
  if (db) {
    const client = await db.connect();
    await client.query("SELECT pg_advisory_lock(hashtext($1))", [key]);
    const result = await client.query("SELECT fingerprint, response FROM agent_idempotency WHERE key = $1", [databaseKey(key)]);
    const row = result.rows[0];
    const prior: Prior = !row ? null : row.fingerprint !== fingerprint ? { conflict: true } : { conflict: false, response: row.response };
    let closed = false;
    const close = async () => { if (closed) return; closed = true; await client.query("SELECT pg_advisory_unlock(hashtext($1))", [key]); client.release(); };
    const complete = async (response: unknown) => { if (closed) return; const [ownerId, agentId, policyId, requestId] = key.split("\u0000"); await client.query("INSERT INTO agent_idempotency (key, owner_id, agent_id, policy_id, request_id, fingerprint, response) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (key) DO NOTHING", [databaseKey(key), ownerId, agentId, policyId, requestId, fingerprint, JSON.stringify(response)]); await close(); };
    if (prior) await close();
    return { prior, complete, abandon: close };
  }
  const record = records.get(key);
  const prior: Prior = !record ? null : record.fingerprint !== fingerprint ? { conflict: true } : { conflict: false, response: record.response };
  return { prior, complete: async (response: unknown) => { records.set(key, { fingerprint, response, createdAt: Date.now() }); }, abandon: async () => {} };
}
export function clearIdempotencyForTesting(): void { records.clear(); }
