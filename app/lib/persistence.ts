import type { EvaluationResult, Policy, TradeIntent } from "./types";
import { verifyCredential } from "./credentials";
import type { PairCandidate, PairCandidateStatus } from "./pair-registry";
import { resolveDatabaseConfig } from "./database-url";
import { PostgresRepository } from "./postgres-repository";
import type { CreatePendingRunInput, PendingRunRecord } from "./pending-run";

export interface StoredRun { id: string; ownerId: string; createdAt: string; result: EvaluationResult; intent?: TradeIntent; policyVersion?: number; fallbackApplied?: string; }
export interface StoredPolicy { id: string; ownerId: string; createdAt: string; updatedAt: string; policy: Policy; }
export interface StoredAgent { id: string; ownerId: string; label: string; createdAt: string; revokedAt?: string; credentialHash?: string; }
export interface RunMetadata { intent?: TradeIntent; policyVersion?: number; fallbackApplied?: string; }
export interface StoredPairCandidate extends PairCandidate { ownerId: string; reviewedAt?: string; }
export type { CreatePendingRunInput, PendingRunRecord } from "./pending-run";

export class InMemoryRepository {
  private runs = new Map<string, StoredRun>();
  private policies = new Map<string, StoredPolicy>();
  private agents = new Map<string, StoredAgent>();
  private pairCandidates = new Map<string, StoredPairCandidate>();
  private pendingRuns = new Map<string, PendingRunRecord>();

  async createRun(ownerId: string, result: EvaluationResult, metadata: RunMetadata = {}): Promise<StoredRun> {
    const record = { id: crypto.randomUUID(), ownerId, createdAt: new Date().toISOString(), result, ...metadata };
    this.runs.set(record.id, record); return record;
  }
  async getRun(ownerId: string, id: string) { const row = this.runs.get(id); return row?.ownerId === ownerId ? row : null; }
  async listRuns(ownerId: string) { return [...this.runs.values()].filter(r => r.ownerId === ownerId); }
  async deleteRun(ownerId: string, id: string) { const row = this.runs.get(id); if (!row || row.ownerId !== ownerId) return false; this.runs.delete(id); return true; }

  async createPendingRun(input: CreatePendingRunInput): Promise<PendingRunRecord> {
    const record: PendingRunRecord = { id: crypto.randomUUID(), ownerId: input.ownerId, sessionTokenHash: input.sessionTokenHash, result: input.result, intent: input.intent, policyVersion: input.policyVersion, fallbackApplied: input.fallbackApplied, status: "pending", createdAt: new Date().toISOString(), expiresAt: input.expiresAt };
    this.pendingRuns.set(record.id, record);
    return record;
  }
  async getPendingRun(ownerId: string, id: string): Promise<PendingRunRecord | null> {
    const row = this.pendingRuns.get(id);
    if (!row || row.ownerId !== ownerId || row.status !== "pending") return null;
    if (Date.parse(row.expiresAt) <= Date.now()) { this.pendingRuns.delete(id); return null; }
    return row;
  }
  async deletePendingRun(ownerId: string, id: string): Promise<boolean> {
    const row = this.pendingRuns.get(id);
    if (!row || row.ownerId !== ownerId) return false;
    this.pendingRuns.delete(id);
    return true;
  }
  pendingRunCountForTesting(): number { return this.pendingRuns.size; }

  async createPolicy(ownerId: string, policy: Policy): Promise<StoredPolicy> {
    const now = new Date().toISOString(); const record = { id: policy.id || crypto.randomUUID(), ownerId, createdAt: now, updatedAt: now, policy }; this.policies.set(record.id, record); return record;
  }
  async listPolicies(ownerId: string) { return [...this.policies.values()].filter(p => p.ownerId === ownerId); }
  async getPolicy(ownerId: string, id: string) { const row = this.policies.get(id); return row?.ownerId === ownerId ? row : null; }
  async updatePolicy(ownerId: string, id: string, policy: Policy) { const row = this.policies.get(id); if (!row || row.ownerId !== ownerId) return null; const updated = { ...row, updatedAt: new Date().toISOString(), policy: { ...policy, version: row.policy.version + 1 } }; this.policies.set(id, updated); return updated; }
  async deletePolicy(ownerId: string, id: string) { const row = this.policies.get(id); if (!row || row.ownerId !== ownerId) return false; this.policies.delete(id); return true; }

  async createAgent(ownerId: string, label: string): Promise<StoredAgent> { const record = { id: crypto.randomUUID(), ownerId, label, createdAt: new Date().toISOString() }; this.agents.set(record.id, record); return record; }
  async listAgents(ownerId: string) { return [...this.agents.values()].filter(a => a.ownerId === ownerId); }
  async issueCredential(ownerId: string, agentId: string, storedHash: string) { const row = this.agents.get(agentId); if (!row || row.ownerId !== ownerId) throw new Error("Agent not found"); row.credentialHash = storedHash; return { plaintext: `sentry_live_${crypto.randomUUID().replaceAll("-", "")}`, storedHash }; }
  async revokeCredential(ownerId: string, agentId: string) { const row = this.agents.get(agentId); if (!row || row.ownerId !== ownerId) return false; row.credentialHash = undefined; row.revokedAt = new Date().toISOString(); return true; }
  async findAgentByCredential(ownerId: string, hash: string) { return [...this.agents.values()].find(a => a.ownerId === ownerId && !a.revokedAt && a.credentialHash === hash) ?? null; }
  async findOwnerByCredential(raw: string, pepper: string) { for (const agent of this.agents.values()) { if (!agent.credentialHash || agent.revokedAt) continue; if (await verifyCredential(raw, pepper, agent.credentialHash)) return { ownerId: agent.ownerId, agentId: agent.id }; } return null; }
  async findCredentialHash(raw: string, pepper: string) { for (const agent of this.agents.values()) { if (!agent.credentialHash || agent.revokedAt) continue; if (await verifyCredential(raw, pepper, agent.credentialHash)) return agent.credentialHash; } return null; }
  async deleteAccount(ownerId: string) { const owned = (rows: Map<string, {ownerId:string}>) => { for (const [id,row] of rows) if (row.ownerId === ownerId) rows.delete(id); }; owned(this.runs); owned(this.policies); owned(this.agents); owned(this.pairCandidates); for (const [id,row] of this.pendingRuns) if (row.ownerId === ownerId) this.pendingRuns.delete(id); return true; }
  private pairKey(ownerId: string, symbol: string, exchangeId: string): string { return `${ownerId}::${symbol}::${exchangeId}`; }

  /** Stores a reviewed-or-pending pair candidate for one reviewer. */
  async upsertPairCandidate(ownerId: string, candidate: PairCandidate): Promise<void> {
    const key = this.pairKey(ownerId, candidate.symbol, candidate.exchangeId);
    const existing = this.pairCandidates.get(key);
    this.pairCandidates.set(key, { ...existing, ...candidate, ownerId });
  }

  /** Lists one reviewer's candidates with the requested status. */
  async listPairCandidates(ownerId: string, status?: PairCandidateStatus): Promise<StoredPairCandidate[]> {
    return [...this.pairCandidates.values()].filter(candidate => candidate.ownerId === ownerId && (!status || candidate.status === status));
  }

  /** Moves a candidate to approved or rejected and stamps the review time. */
  async reviewPairCandidate(ownerId: string, symbol: string, exchangeId: string, status: "approved" | "rejected"): Promise<boolean> {
    const key = this.pairKey(ownerId, symbol, exchangeId);
    const candidate = this.pairCandidates.get(key);
    if (!candidate) return false;
    this.pairCandidates.set(key, { ...candidate, status, reviewedAt: new Date().toISOString() });
    return true;
  }

  /** Removes candidates older than the retention window. */
  async prunePairCandidates(ownerId: string, ttlMs: number): Promise<number> {
    const cutoff = Date.now() - ttlMs;
    let removed = 0;
    for (const [key, candidate] of [...this.pairCandidates.entries()]) {
      if (candidate.ownerId !== ownerId) continue;
      if (Date.parse(candidate.fetchedAt) < cutoff) { this.pairCandidates.delete(key); removed += 1; }
    }
    return removed;
  }
}

const globalRepo = globalThis as unknown as { __sentryRepository?: InMemoryRepository; __sentryRepositoryOverride?: Repository };
export type Repository = InMemoryRepository | PostgresRepository;

function selectRepository(): Repository {
  if (globalRepo.__sentryRepositoryOverride) return globalRepo.__sentryRepositoryOverride;
  const config = resolveDatabaseConfig(process.env);
  if (config.mode === "postgres" && config.connectionString) return new PostgresRepository(config.connectionString);
  return globalRepo.__sentryRepository ??= new InMemoryRepository();
}

/** The active repository; selection is lazy so importing this module never connects to a DB. */
export const repository = new Proxy({} as Repository, {
  get(_target, property) {
    const active = selectRepository();
    const value = active[property as keyof Repository];
    return typeof value === "function" ? value.bind(active) : value;
  },
});

export function setRepositoryForTesting(repo: Repository): void {
  globalRepo.__sentryRepositoryOverride = repo;
}

export interface D1DatabaseLike {
  prepare(query: string): { bind(...values: unknown[]): D1StatementLike };
  batch?(statements: D1StatementLike[]): Promise<unknown[]>;
}
export interface D1StatementLike { first<T=unknown>(): Promise<T|null>; all<T=unknown>(): Promise<{results:T[]}>; run(): Promise<{success:boolean}>; }
export class D1Repository {
  constructor(private db: D1DatabaseLike) {}
  async createRun(ownerId: string, result: EvaluationResult, metadata: RunMetadata = {}) { const id=crypto.randomUUID(); const createdAt=new Date().toISOString(); await this.db.prepare("INSERT INTO runs (id,owner_id,result,intent,policy_version,fallback_applied,created_at) VALUES (?,?,?,?,?,?,?)").bind(id,ownerId,JSON.stringify(result),metadata.intent?JSON.stringify(metadata.intent):null,metadata.policyVersion??null,metadata.fallbackApplied??null,createdAt).run(); return {id,ownerId,createdAt,result,...metadata}; }
  async getRun(ownerId:string,id:string){const row=await this.db.prepare("SELECT id,owner_id,created_at,result,intent,policy_version,fallback_applied FROM runs WHERE id=? AND owner_id=?").bind(id,ownerId).first<any>();return row?{id:row.id,ownerId:row.owner_id,createdAt:row.created_at,result:JSON.parse(row.result),intent:row.intent?JSON.parse(row.intent):undefined,policyVersion:row.policy_version??undefined,fallbackApplied:row.fallback_applied??undefined}:null;}
  async listRuns(ownerId:string){const rows=await this.db.prepare("SELECT id,owner_id,created_at,result,intent,policy_version,fallback_applied FROM runs WHERE owner_id=? ORDER BY created_at DESC").bind(ownerId).all<any>();return rows.results.map(r=>({id:r.id,ownerId:r.owner_id,createdAt:r.created_at,result:JSON.parse(r.result),intent:r.intent?JSON.parse(r.intent):undefined,policyVersion:r.policy_version??undefined,fallbackApplied:r.fallback_applied??undefined}));}
  async deleteRun(ownerId:string,id:string){const r=await this.db.prepare("DELETE FROM runs WHERE id=? AND owner_id=?").bind(id,ownerId).run();return r.success;}
  async createPendingRun(input: CreatePendingRunInput): Promise<PendingRunRecord> { const id=crypto.randomUUID(); const createdAt=new Date().toISOString(); await this.db.prepare("INSERT INTO pending_runs (id,owner_id,session_token_hash,result,intent,policy_version,fallback_applied,status,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(id,input.ownerId??null,input.sessionTokenHash??null,JSON.stringify(input.result),input.intent?JSON.stringify(input.intent):null,input.policyVersion??null,input.fallbackApplied??null,"pending",createdAt,input.expiresAt).run(); return {id,ownerId:input.ownerId,sessionTokenHash:input.sessionTokenHash,result:input.result,intent:input.intent,policyVersion:input.policyVersion,fallbackApplied:input.fallbackApplied,status:"pending",createdAt,expiresAt:input.expiresAt}; }
  async getPendingRun(ownerId:string,id:string): Promise<PendingRunRecord|null> { const row=await this.db.prepare("SELECT id,owner_id,session_token_hash,result,intent,policy_version,fallback_applied,status,created_at,expires_at FROM pending_runs WHERE id=? AND owner_id=? AND status='pending'").bind(id,ownerId).first<any>(); if(!row)return null; if(Date.parse(String(row.expires_at))<=Date.now()){await this.db.prepare("DELETE FROM pending_runs WHERE id=? AND owner_id=?").bind(id,ownerId).run();return null;} return {id:row.id,ownerId:row.owner_id,sessionTokenHash:row.session_token_hash??undefined,result:JSON.parse(row.result),intent:row.intent?JSON.parse(row.intent):undefined,policyVersion:row.policy_version??undefined,fallbackApplied:row.fallback_applied??undefined,status:"pending",createdAt:row.created_at,expiresAt:row.expires_at}; }
  async deletePendingRun(ownerId:string,id:string){const r=await this.db.prepare("DELETE FROM pending_runs WHERE id=? AND owner_id=?").bind(id,ownerId).run();return r.success;}
  async createPolicy(ownerId:string,policy:Policy){const id=policy.id||crypto.randomUUID();const now=new Date().toISOString();await this.db.prepare("INSERT INTO policies (id,owner_id,name,version,configuration,evidence_fallback,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)").bind(id,ownerId,policy.name,policy.version,JSON.stringify(policy),policy.evidenceFallback,now,now).run();return{id,ownerId,createdAt:now,updatedAt:now,policy};}
  async listPolicies(ownerId:string){const rows=await this.db.prepare("SELECT id,owner_id,created_at,updated_at,configuration FROM policies WHERE owner_id=? ORDER BY created_at DESC").bind(ownerId).all<any>();return rows.results.map(r=>({id:r.id,ownerId:r.owner_id,createdAt:r.created_at,updatedAt:r.updated_at,policy:JSON.parse(r.configuration)}));}
  async getPolicy(ownerId:string,id:string){const r=await this.db.prepare("SELECT id,owner_id,created_at,updated_at,configuration FROM policies WHERE id=? AND owner_id=?").bind(id,ownerId).first<any>();return r?{id:r.id,ownerId:r.owner_id,createdAt:r.created_at,updatedAt:r.updated_at,policy:JSON.parse(r.configuration)}:null;}
  async updatePolicy(ownerId:string,id:string,policy:Policy){const current=await this.getPolicy(ownerId,id);if(!current)return null;const next={...policy,version:current.policy.version+1};const r=await this.db.prepare("UPDATE policies SET name=?,version=?,configuration=?,evidence_fallback=?,updated_at=? WHERE id=? AND owner_id=?").bind(next.name,next.version,JSON.stringify(next),next.evidenceFallback,new Date().toISOString(),id,ownerId).run();return r.success?{...current,updatedAt:new Date().toISOString(),policy:next}:null;}
  async deletePolicy(ownerId:string,id:string){const r=await this.db.prepare("DELETE FROM policies WHERE id=? AND owner_id=?").bind(id,ownerId).run();return r.success;}
  async createAgent(ownerId:string,label:string){const id=crypto.randomUUID();const createdAt=new Date().toISOString();await this.db.prepare("INSERT INTO agents (id,owner_id,label,created_at) VALUES (?,?,?,?)").bind(id,ownerId,label,createdAt).run();return{id,ownerId,label,createdAt};}
  async listAgents(ownerId:string){const rows=await this.db.prepare("SELECT id,owner_id,label,created_at,revoked_at FROM agents WHERE owner_id=? ORDER BY created_at DESC").bind(ownerId).all<any>();return rows.results.map(r=>({id:r.id,ownerId:r.owner_id,label:r.label,createdAt:r.created_at,revokedAt:r.revoked_at??undefined}));}
  async issueCredential(ownerId:string,agentId:string,storedHash:string){await this.db.prepare("UPDATE agents SET credential_hash=? WHERE id=? AND owner_id=?").bind(storedHash,agentId,ownerId).run();return{plaintext:"",storedHash};}
  async revokeCredential(ownerId:string,agentId:string){const r=await this.db.prepare("UPDATE agents SET credential_hash=NULL, revoked_at=? WHERE id=? AND owner_id=?").bind(new Date().toISOString(),agentId,ownerId).run();return r.success;}
  async findOwnerByCredential(raw:string,pepper:string){const rows=await this.db.prepare("SELECT owner_id,credential_hash FROM agents WHERE credential_hash IS NOT NULL AND revoked_at IS NULL").bind().all<any>();for(const r of rows.results){if(await verifyCredential(raw,pepper,r.credential_hash))return{ownerId:r.owner_id};}return null;}
  async deleteAccount(ownerId:string){
    const queries = [
      "DELETE FROM runs WHERE owner_id=?", "DELETE FROM policies WHERE owner_id=?", "DELETE FROM agents WHERE owner_id=?", "DELETE FROM pair_candidate_imports WHERE owner_id=?", "DELETE FROM pending_runs WHERE owner_id=?",
      "DELETE FROM session WHERE userId=?", "DELETE FROM account WHERE userId=?", "DELETE FROM verification WHERE identifier=?", "DELETE FROM \"user\" WHERE id=?",
    ];
    const statements = queries.map(query => this.db.prepare(query).bind(ownerId));
    if (this.db.batch) await this.db.batch(statements); else for (const statement of statements) await statement.run();
    return true;
  }
}
