import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { InMemoryRepository, setRepositoryForTesting } from "./persistence";
import { hashCredential } from "./credentials";
import { livePolicy, samplePolicy } from "./policy";
import { clearRateLimitsForTesting } from "./rate-limit";

const sessionState = vi.hoisted(() => ({ ownerId: "owner-a" as string | null }));
vi.mock("./session.server", () => ({ ownerIdFromSession: async () => sessionState.ownerId }));
vi.mock("./centaur", () => ({ resolveCentaurEvidence: async () => ({ state: "present", observedAt: "2026-12-16T00:00:00.000Z", sourceType: "centaur", sources: [], events: [], messages: [] }) }));

const intent = { schema: "FIX.Latest:NewOrderSingle@JSONv1", header: { MsgType: "D" as const }, ClOrdID: "security-run-1", Symbol: "BTC/USD", Side: "1" as const, TransactTime: "2026-12-16T00:00:00.000Z", OrderQty: "0.5", OrdType: "2" as const, Price: "60000", TimeInForce: "0" as const };
const req = (path: string, body: unknown, init: RequestInit & { headers?: Record<string, string> } = {}) => { const headers = new Headers(init.headers); if (body !== undefined && !headers.has("content-type")) headers.set("content-type", "application/json"); return new Request(`https://sentry.test${path}`, { method: "POST", ...init, headers, body: body === undefined ? undefined : JSON.stringify(body) }); };

describe("CD-05", () => {
  beforeEach(() => { sessionState.ownerId = "owner-a"; process.env.BETTER_AUTH_TRUSTED_ORIGINS = "https://sentry.test";
    process.env.BETTER_AUTH_URL = "https://sentry.test"; });
  it("rejects foreign and accepts trusted policy mutation", async () => { const { action } = await import("../routes/api.policies"); const bad = await action({ request: req("/api/policies", { policy: samplePolicy }, { headers: { origin: "https://evil.test" } }), params: {}, context: {} } as never); const good = await action({ request: req("/api/policies", { policy: samplePolicy }, { headers: { origin: "https://sentry.test" } }), params: {}, context: {} } as never); expect(bad.status).toBe(403); expect(good.status).toBe(201); });
  it("rejects missing origin on all cookie mutation surfaces", async () => {
    const policy = await import("../routes/api.policies"); const policyId = await import("../routes/api.policies.$id"); const agents = await import("../routes/api.agents"); const runs = await import("../routes/api.runs.$id"); const account = await import("../routes/api.account");
    const specs = [
      { action: policy.action, path: "/api/policies", body: { policy: { ...samplePolicy, id: "origin-policy" } }, method: "POST", params: {} },
      { action: policyId.action, path: "/api/policies/origin-policy", body: { policy: samplePolicy }, method: "PUT", params: { id: "origin-policy" } },
      { action: agents.action, path: "/api/agents", body: { label: "x" }, method: "POST", params: {} },
      { action: runs.action, path: "/api/runs/x", body: undefined, method: "DELETE", params: { id: "x" } },
      { action: account.action, path: "/api/account", body: undefined, method: "DELETE", params: {} },
    ];
    for (const spec of specs) { const response = await spec.action({ request: req(spec.path, spec.body, { method: spec.method }), params: spec.params, context: {} } as never); expect(response.status, spec.path).toBe(403); }
  });
});

describe("CD-06", () => {
  beforeEach(() => { sessionState.ownerId = "owner-a"; process.env.SENTRY_RATE_LIMIT_SAMPLE_MAX = "2";
    delete process.env.SENTRY_RATE_LIMIT_LIVE_MAX; process.env.SENTRY_RATE_LIMIT_WINDOW_MS = "60000"; });
  it("returns 429 and fresh key starts fresh", async () => { const { action } = await import("../routes/api.checks.sample"); const one = await action({ request: req("/api/checks/sample", { intent, policyId: samplePolicy.id }, { headers: { "x-forwarded-for": "192.0.2.1" } }), params: {}, context: {} } as never); const two = await action({ request: req("/api/checks/sample", { intent, policyId: samplePolicy.id }, { headers: { "x-forwarded-for": "192.0.2.1" } }), params: {}, context: {} } as never); const three = await action({ request: req("/api/checks/sample", { intent, policyId: samplePolicy.id }, { headers: { "x-forwarded-for": "192.0.2.1" } }), params: {}, context: {} } as never); const fresh = await action({ request: req("/api/checks/sample", { intent, policyId: samplePolicy.id }, { headers: { "x-forwarded-for": "192.0.2.2" } }), params: {}, context: {} } as never); expect(one.status, await one.clone().text()).toBe(200); expect(two.status).toBe(200); expect(three.status).toBe(429); expect(Number(three.headers.get("retry-after"))).toBeGreaterThan(0); expect(fresh.status).toBe(200); }); it("rate limits the live route before provider work", async()=>{ clearRateLimitsForTesting(); process.env.SENTRY_RATE_LIMIT_LIVE_MAX="1";
    delete process.env.SENTRY_RATE_LIMIT_SAMPLE_MAX; const {action}=await import("../routes/api.checks.live"); const first=await action({request:req("/api/checks/live",{intent,policyId:livePolicy.id},{headers:{"x-forwarded-for":"198.51.100.1"}}),params:{},context:{}} as never); const second=await action({request:req("/api/checks/live",{intent,policyId:livePolicy.id},{headers:{"x-forwarded-for":"198.51.100.1"}}),params:{},context:{}} as never); expect(first.status).not.toBe(429); expect(second.status).toBe(429); expect(Number(second.headers.get("retry-after"))).toBeGreaterThan(0); });
});

describe("CD-07", () => {
  beforeEach(() => clearRateLimitsForTesting());
  it("rejects malformed and oversized bodies", async () => { const sample = await import("../routes/api.checks.sample"); const live = await import("../routes/api.checks.live"); for (const [path, mod] of [["/api/checks/sample", sample], ["/api/checks/live", live]] as const) { const bad = await mod.action({ request: new Request(`https://sentry.test${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" }), params: {}, context: {} } as never); const big = await mod.action({ request: new Request(`https://sentry.test${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ x: "x".repeat(33000) }) }), params: {}, context: {} } as never); expect(bad.status).toBe(400); expect(big.status).toBe(413); } });
});

describe("CD-15", () => {
  beforeEach(() => { clearRateLimitsForTesting(); process.env.CENTAUR_API_KEY = "k"; process.env.CENTAUR_LIVE_ENABLED = "true"; process.env.CENTAUR_ACCESS_TERMS_CONFIRMED = "true"; });
  it("includes policyVersion", async () => { const s = await import("../routes/api.checks.sample"); const sr = await s.action({ request: req("/api/checks/sample", { intent, policyId: samplePolicy.id }), params: {}, context: {} } as never); expect(sr.status, await sr.clone().text()).toBe(200); expect((await sr.json() as { policyVersion?: number }).policyVersion).toBe(samplePolicy.version); const l = await import("../routes/api.checks.live"); const lr = await l.action({ request: req("/api/checks/live", { intent, policyId: livePolicy.id }), params: {}, context: {} } as never); expect((await lr.clone().json() as { policyVersion?: number }).policyVersion).toBe(livePolicy.version); });
});

describe("CD-03/CD-04", () => {
  const raw = "sentry_live_security_test~owned-policies";
  beforeEach(async () => { const repo = new InMemoryRepository(); setRepositoryForTesting(repo); sessionState.ownerId = "owner-a"; process.env.AGENT_CREDENTIAL_PEPPER = "p"; process.env.CENTAUR_API_KEY = "k"; process.env.CENTAUR_LIVE_ENABLED = "true"; process.env.CENTAUR_ACCESS_TERMS_CONFIRMED = "true"; const agent = await repo.createAgent("owner-a", "a"); await repo.issueCredential("owner-a", agent.id, await hashCredential(raw, "p")); await repo.createPolicy("owner-a", { ...samplePolicy, id: "allowed-policy" }); await repo.createPolicy("owner-b", { ...samplePolicy, id: "foreign-policy" }); });
  afterEach(() => setRepositoryForTesting(undefined as never));
  it("deduplicates replay and rejects conflicting reuse", async () => { const { action } = await import("../routes/api.v1.evaluate"); const headers = { authorization: `Bearer ${raw}` }; const body = { mode: "agent", requestId: "req-1", policyId: "allowed-policy", intent }; const a = await action({ request: req("/api/v1/evaluate", body, { headers }), params: {}, context: {} } as never); const b = await action({ request: req("/api/v1/evaluate", body, { headers }), params: {}, context: {} } as never); const c = await action({ request: req("/api/v1/evaluate", { ...body, intent: { ...intent, ClOrdID: "different" } }, { headers }), params: {}, context: {} } as never); expect(a.status).toBe(200); expect(b.status).toBe(200); expect((await b.clone().json() as { runId?: string }).runId).toBe((await a.clone().json() as { runId?: string }).runId); expect(c.status).toBe(409); });
  it("requires requestId and denies foreign policy", async () => { const { action } = await import("../routes/api.v1.evaluate"); const headers = { authorization: `Bearer ${raw}` }; const missing = await action({ request: req("/api/v1/evaluate", { mode: "agent", policyId: "allowed-policy", intent }, { headers }), params: {}, context: {} } as never); const foreign = await action({ request: req("/api/v1/evaluate", { mode: "agent", requestId: "req-2", policyId: "foreign-policy", intent }, { headers }), params: {}, context: {} } as never); expect(missing.status).toBe(400); expect(foreign.status).toBe(403); });
  it("rejects oversized agent bodies with 413", async () => { const { action } = await import("../routes/api.v1.evaluate"); const response = await action({ request: new Request("https://sentry.test/api/v1/evaluate", { method: "POST", headers: { authorization: `Bearer ${raw}`, "content-type": "application/json" }, body: JSON.stringify({ x: "x".repeat(33000) }) }), params: {}, context: {} } as never); expect(response.status).toBe(413); });
});
