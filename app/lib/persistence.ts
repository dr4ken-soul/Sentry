import type { EvaluationResult, Policy } from "./types";
import { verifyCredential } from "./credentials";

export interface StoredRun { id: string; ownerId: string; createdAt: string; result: EvaluationResult; }
export interface StoredPolicy { id: string; ownerId: string; createdAt: string; updatedAt: string; policy: Policy; }
export interface StoredAgent { id: string; ownerId: string; label: string; createdAt: string; revokedAt?: string; credentialHash?: string; }

export class InMemoryRepository {
  private runs = new Map<string, StoredRun>();
  private policies = new Map<string, StoredPolicy>();
  private agents = new Map<string, StoredAgent>();

  async createRun(ownerId: string, result: EvaluationResult): Promise<StoredRun> {
    const record = { id: crypto.randomUUID(), ownerId, createdAt: new Date().toISOString(), result };
    this.runs.set(record.id, record); return record;
  }
  async getRun(ownerId: string, id: string) { const row = this.runs.get(id); return row?.ownerId === ownerId ? row : null; }
  async listRuns(ownerId: string) { return [...this.runs.values()].filter(r => r.ownerId === ownerId); }
  async deleteRun(ownerId: string, id: string) { const row = this.runs.get(id); if (!row || row.ownerId !== ownerId) return false; this.runs.delete(id); return true; }

  async createPolicy(ownerId: string, policy: Policy): Promise<StoredPolicy> {
    const now = new Date().toISOString(); const record = { id: crypto.randomUUID(), ownerId, createdAt: now, updatedAt: now, policy };
    this.policies.set(record.id, record); return record;
  }
  async listPolicies(ownerId: string) { return [...this.policies.values()].filter(p => p.ownerId === ownerId); }
  async getPolicy(ownerId: string, id: string) { const row = this.policies.get(id); return row?.ownerId === ownerId ? row : null; }
  async deletePolicy(ownerId: string, id: string) { const row = this.policies.get(id); if (!row || row.ownerId !== ownerId) return false; this.policies.delete(id); return true; }

  async createAgent(ownerId: string, label: string): Promise<StoredAgent> {
    const record = { id: crypto.randomUUID(), ownerId, label, createdAt: new Date().toISOString() }; this.agents.set(record.id, record); return record;
  }
  async listAgents(ownerId: string) { return [...this.agents.values()].filter(a => a.ownerId === ownerId); }
  async issueCredential(ownerId: string, agentId: string, storedHash: string) {
    const row = this.agents.get(agentId); if (!row || row.ownerId !== ownerId) throw new Error("Agent not found");
    row.credentialHash = storedHash; return { plaintext: `sentry_live_${crypto.randomUUID().replaceAll("-", "")}`, storedHash };
  }
  async revokeCredential(ownerId: string, agentId: string) { const row = this.agents.get(agentId); if (!row || row.ownerId !== ownerId) return false; row.credentialHash = undefined; row.revokedAt = new Date().toISOString(); return true; }
  async findAgentByCredential(ownerId: string, hash: string) { return [...this.agents.values()].find(a => a.ownerId === ownerId && !a.revokedAt && a.credentialHash === hash) ?? null; }
  async findOwnerByCredential(raw: string, pepper: string) { for (const agent of this.agents.values()) { if (!agent.credentialHash || agent.revokedAt) continue; if (await verifyCredential(raw, pepper, agent.credentialHash)) return { ownerId: agent.ownerId, agentId: agent.id }; } return null; }
  async findCredentialHash(raw: string, pepper: string) { for (const agent of this.agents.values()) { if (!agent.credentialHash || agent.revokedAt) continue; if (await verifyCredential(raw, pepper, agent.credentialHash)) return agent.credentialHash; } return null; }
}

const globalRepo = globalThis as unknown as { __sentryRepository?: InMemoryRepository };
export const repository = globalRepo.__sentryRepository ??= new InMemoryRepository();


export interface D1DatabaseLike {
  prepare(query: string): { bind(...values: unknown[]): D1StatementLike };
}
export interface D1StatementLike { first<T=unknown>(): Promise<T|null>; all<T=unknown>(): Promise<{results:T[]}>; run(): Promise<{success:boolean}>; }

/** Cloudflare D1 implementation of the same owner-scoped persistence contract. */
export class D1Repository {
  constructor(private db: D1DatabaseLike) {}
  async createRun(ownerId: string, result: EvaluationResult) { const id=crypto.randomUUID(); const createdAt=new Date().toISOString(); await this.db.prepare("INSERT INTO runs (id,owner_id,result,created_at) VALUES (?,?,?,?)").bind(id,ownerId,JSON.stringify(result),createdAt).run(); return {id,ownerId,createdAt,result}; }
  async getRun(ownerId: string,id:string){const row=await this.db.prepare("SELECT id,owner_id,created_at,result FROM runs WHERE id=? AND owner_id=?").bind(id,ownerId).first<any>();return row?{id:row.id,ownerId:row.owner_id,createdAt:row.created_at,result:JSON.parse(row.result)}:null;}
  async listRuns(ownerId:string){const rows=await this.db.prepare("SELECT id,owner_id,created_at,result FROM runs WHERE owner_id=? ORDER BY created_at DESC").bind(ownerId).all<any>();return rows.results.map(r=>({id:r.id,ownerId:r.owner_id,createdAt:r.created_at,result:JSON.parse(r.result)}));}
  async deleteRun(ownerId:string,id:string){const r=await this.db.prepare("DELETE FROM runs WHERE id=? AND owner_id=?").bind(id,ownerId).run();return r.success;}
  async createPolicy(ownerId:string,policy:Policy){const id=policy.id||crypto.randomUUID();const now=new Date().toISOString();await this.db.prepare("INSERT INTO policies (id,owner_id,name,version,configuration,evidence_fallback,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)").bind(id,ownerId,policy.name,policy.version,JSON.stringify(policy),policy.evidenceFallback,now,now).run();return{id,ownerId,createdAt:now,updatedAt:now,policy};}
  async listPolicies(ownerId:string){const rows=await this.db.prepare("SELECT id,owner_id,created_at,updated_at,configuration FROM policies WHERE owner_id=? ORDER BY created_at DESC").bind(ownerId).all<any>();return rows.results.map(r=>({id:r.id,ownerId:r.owner_id,createdAt:r.created_at,updatedAt:r.updated_at,policy:JSON.parse(r.configuration)}));}
  async getPolicy(ownerId:string,id:string){const r=await this.db.prepare("SELECT id,owner_id,created_at,updated_at,configuration FROM policies WHERE id=? AND owner_id=?").bind(id,ownerId).first<any>();return r?{id:r.id,ownerId:r.owner_id,createdAt:r.created_at,updatedAt:r.updated_at,policy:JSON.parse(r.configuration)}:null;}
  async deletePolicy(ownerId:string,id:string){const r=await this.db.prepare("DELETE FROM policies WHERE id=? AND owner_id=?").bind(id,ownerId).run();return r.success;}
  async createAgent(ownerId:string,label:string){const id=crypto.randomUUID();const createdAt=new Date().toISOString();await this.db.prepare("INSERT INTO agents (id,owner_id,label,created_at) VALUES (?,?,?,?)").bind(id,ownerId,label,createdAt).run();return{id,ownerId,label,createdAt};}
  async listAgents(ownerId:string){const rows=await this.db.prepare("SELECT id,owner_id,label,created_at,revoked_at FROM agents WHERE owner_id=? ORDER BY created_at DESC").bind(ownerId).all<any>();return rows.results.map(r=>({id:r.id,ownerId:r.owner_id,label:r.label,createdAt:r.created_at,revokedAt:r.revoked_at??undefined}));}
  async issueCredential(ownerId:string,agentId:string,storedHash:string){await this.db.prepare("UPDATE agents SET credential_hash=? WHERE id=? AND owner_id=?").bind(storedHash,agentId,ownerId).run();return{plaintext:"",storedHash};}
  async revokeCredential(ownerId:string,agentId:string){const r=await this.db.prepare("UPDATE agents SET credential_hash=NULL,revoked_at=? WHERE id=? AND owner_id=?").bind(new Date().toISOString(),agentId,ownerId).run();return r.success;}
  async findOwnerByCredential(raw:string,pepper:string){const rows=await this.db.prepare("SELECT owner_id,credential_hash FROM agents WHERE credential_hash IS NOT NULL AND revoked_at IS NULL").bind().all<any>();for(const r of rows.results){if(await verifyCredential(raw,pepper,r.credential_hash))return{ownerId:r.owner_id};}return null;}
}
