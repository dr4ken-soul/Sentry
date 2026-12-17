import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { InMemoryRepository, setRepositoryForTesting } from "~/lib/persistence";
import { hashCredential } from "~/lib/credentials";
import { livePolicy, samplePolicy } from "~/lib/policy";

const sessionState = vi.hoisted(() => ({ ownerId: "owner-a" as string | null }));
vi.mock("~/lib/session.server", () => ({
  ownerIdFromSession: async () => sessionState.ownerId,
}));

const intent = {
  schema: "FIX.Latest:NewOrderSingle@JSONv1",
  header: { MsgType: "D" as const },
  ClOrdID: "audit-run-1",
  Symbol: "BTC/USD",
  Side: "1" as const,
  TransactTime: "2026-12-15T00:00:00.000Z",
  OrderQty: "0.5",
  OrdType: "2" as const,
  Price: "60000",
  TimeInForce: "0" as const,
};

const jsonRequest = (path: string, body: unknown, headers: Record<string, string> = {}) => new Request(`https://sentry.test${path}`, {
  method: "POST",
  headers: { "content-type": "application/json", ...headers },
  body: JSON.stringify(body),
});

const liveEnvironment = () => {
  process.env.CENTAUR_API_KEY = "test-centaur-key";
  process.env.CENTAUR_LIVE_ENABLED = "true";
  delete process.env.CENTAUR_ACCESS_TERMS_CONFIRMED;
  delete process.env.OPERATOR_LEGAL_NAME;
  delete process.env.PRIVACY_CONTACT_EMAIL;
  delete process.env.OPERATOR_LEGAL_ADDRESS;
};

describe("server audit gaps: live access gate", () => {
  let repository: InMemoryRepository;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    repository = new InMemoryRepository();
    setRepositoryForTesting(repository);
    sessionState.ownerId = "owner-a";
    await repository.createPolicy("owner-a", samplePolicy);
    fetchSpy = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchSpy);
    liveEnvironment();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setRepositoryForTesting(undefined as never);
  });

  it("does not call Centaur from the authenticated account assessment when terms and legal facts are missing", async () => {
    const { action } = await import("./api.checks");
    const response = await action({ request: jsonRequest("/api/checks", { intent, policyId: samplePolicy.id }), params: {}, context: {} } as never);

    expect(response.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("does not call Centaur from the agent assessment when terms and legal facts are missing", async () => {
    const rawCredential = "agent-test-credential~owned-policies";
    const agent = await repository.createAgent("owner-a", "Test agent");
    await repository.issueCredential("owner-a", agent.id, await hashCredential(rawCredential, "test-pepper"));
    process.env.AGENT_CREDENTIAL_PEPPER = "test-pepper";

    const { action } = await import("./api.v1.evaluate");
    const response = await action({ request: jsonRequest("/api/v1/evaluate", { intent, policyId: samplePolicy.id, mode: "agent", requestId: "req-audit-gaps" }, { authorization: `Bearer ${rawCredential}` }), params: {}, context: {} } as never);

    expect(response.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("does not call Centaur from the evidence reference route when terms and legal facts are missing", async () => {
    const { loader } = await import("./api.evidence.$reference");
    const response = await loader({ request: new Request("https://sentry.test/api/evidence/message-1"), params: { reference: "message-1" }, context: {} } as never);

    expect(response.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("server audit gaps: truthful registry and freshness", () => {
  beforeEach(() => {
    setRepositoryForTesting(undefined as never);
    delete process.env.SENTRY_PAIR_REGISTRY_VERSION;
    delete process.env.SENTRY_PAIR_REGISTRY_REVIEWED_AT;
    delete process.env.SENTRY_PAIR_REGISTRY_REVIEW_STATUS;
  });

  it("reports present sample evidence as present rather than missing when max age is not configured", async () => {
    const { action } = await import("./api.checks.sample");
    const response = await action({ request: jsonRequest("/api/checks/sample", { intent, policyId: samplePolicy.id }), params: {}, context: {} } as never);
    const body = await response.json() as { freshness: { state: string } };

    expect(response.status).toBe(200);
    expect(body.freshness.state).toBe("present");
  });

  it("fails a live assessment when the approved registry context is unavailable instead of labelling it sample", async () => {
    process.env.CENTAUR_API_KEY = "test-centaur-key";
    process.env.CENTAUR_LIVE_ENABLED = "true";
    process.env.CENTAUR_ACCESS_TERMS_CONFIRMED = "true";
    // The maintained registry is explicitly unapproved, so no live assessment
    // may run and the sample fixture must not be substituted.
    process.env.SENTRY_PAIR_REGISTRY_REVIEW_STATUS = "rejected";
    const fetchSpy = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchSpy);

    const { action } = await import("./api.checks.live");
    const response = await action({ request: jsonRequest("/api/checks/live", { intent, policyId: livePolicy.id }), params: {}, context: {} } as never);

    expect(response.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
    const body = await response.json() as { pairRegistry?: { source?: string } };
    expect(body.pairRegistry?.source).not.toBe("sample fixture");
    delete process.env.SENTRY_PAIR_REGISTRY_REVIEW_STATUS;
  });

  it("runs a live assessment without needing the operator legal identity", async () => {
    process.env.CENTAUR_API_KEY = "test-centaur-key";
    process.env.CENTAUR_LIVE_ENABLED = "true";
    process.env.CENTAUR_ACCESS_TERMS_CONFIRMED = "true";
    delete process.env.OPERATOR_LEGAL_NAME;
    delete process.env.OPERATOR_LEGAL_ADDRESS;
    const fetchSpy = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.includes("/messages")) {
        return Response.json({
          success: true,
          data: {
            results: [{ id: "msg-1", source: { platform: "X", identity: { displayName: "Trader A" }, preview: { writtenAt: "2026-01-01T00:00:00.000Z", url: "https://x.test/a/1" } } }],
            meta: { hasMore: false, nextCursor: null },
          },
        });
      }
      if (u.includes("/positions") || u.includes("/feed")) {
        return Response.json({ success: true, data: { results: [], meta: { hasMore: false, nextCursor: null } } });
      }
      return Response.json({
        success: true,
        data: {
          results: [{ id: "evt-1", messageId: "msg-1", timeOfEvent: "2026-01-01T00:00:00.000Z" }],
          meta: { hasMore: false, nextCursor: null },
        },
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const { action } = await import("./api.checks.live");
    const response = await action({ request: jsonRequest("/api/checks/live", { intent, policyId: livePolicy.id }), params: {}, context: {} } as never);

    expect(response.status).toBe(200);
    const body = await response.json() as { pairRegistry?: { source?: string } };
    expect(body.pairRegistry?.source).toBe("Sentry approved registry");
    expect(fetchSpy).toHaveBeenCalled();
  });
});

describe("server audit gaps: pending run persistence", () => {
  let repository: InMemoryRepository;

  beforeEach(() => {
    repository = new InMemoryRepository();
    setRepositoryForTesting(repository);
    sessionState.ownerId = null;
  });

  afterEach(() => {
    setRepositoryForTesting(undefined as never);
  });

  it("returns a pending run and saves exactly that evaluated result without re-evaluating", async () => {
    const { action } = await import("./api.checks.sample");
    const assessment = await action({ request: jsonRequest("/api/checks/sample", { intent, policyId: samplePolicy.id }), params: {}, context: {} } as never);
    const assessmentBody = await assessment.json() as { pendingRunId?: string; verdict?: string; checks?: unknown[]; evidence?: unknown[] };
    const cookie = assessment.headers.get("set-cookie")?.split(";")[0];

    expect(assessment.status).toBe(200);
    expect(assessmentBody.pendingRunId).toBeTruthy();
    expect(cookie).toBeTruthy();

    sessionState.ownerId = "owner-a";
    const { action: checksAction } = await import("./api.explain");
    const saved = await checksAction({ request: new Request(`https://sentry.test/api/runs/${assessmentBody.pendingRunId}/save`, { method: "POST", headers: { cookie: cookie! } }), params: { id: assessmentBody.pendingRunId! }, context: {} } as never);
    const savedBody = await saved.json() as { id?: string; result?: { verdict?: string; checks?: unknown[]; evidence?: unknown[]; pairRegistry?: unknown } };

    expect(saved.status).toBe(201);
    expect(savedBody.result?.verdict).toBe(assessmentBody.verdict);
    expect(savedBody.result?.checks).toEqual(assessmentBody.checks);
    expect(savedBody.result?.evidence).toEqual(assessmentBody.evidence);
    expect(savedBody.result?.pairRegistry).toEqual({ version: "sample-fixture-v1", source: "sample fixture", reviewedAt: expect.any(String) });
    expect(await repository.listRuns("owner-a")).toHaveLength(1);
  });

  it("does not allow an unrelated authenticated owner to save a pending run", async () => {
    sessionState.ownerId = "owner-a";
    const { action } = await import("./api.checks.sample");
    const assessment = await action({ request: jsonRequest("/api/checks/sample", { intent, policyId: samplePolicy.id }), params: {}, context: {} } as never);
    const assessmentBody = await assessment.json() as { pendingRunId?: string };

    sessionState.ownerId = "owner-b";
    const { action: checksAction } = await import("./api.explain");
    const saved = await checksAction({ request: new Request(`https://sentry.test/api/runs/${assessmentBody.pendingRunId}/save`, { method: "POST" }), params: { id: assessmentBody.pendingRunId! }, context: {} } as never);

    expect([403, 404]).toContain(saved.status);
    expect(await repository.listRuns("owner-b")).toHaveLength(0);
  });
});

describe("server audit gaps: independent explanation", () => {
  const originalProvider = process.env.AI_PROVIDER;
  const originalKey = process.env.AI_API_KEY;

  afterEach(() => {
    vi.unstubAllGlobals();
    process.env.AI_PROVIDER = originalProvider;
    process.env.AI_API_KEY = originalKey;
  });

  it("returns not_requested when no AI provider is configured", async () => {
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;
    const { action } = await import("./api.explain");
    const response = await action({ request: jsonRequest("/api/explain", { result: { verdict: "ALLOW", checks: [] } }), params: {}, context: {} } as never);
    const body = await response.json() as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(body).toEqual({ status: "not_requested" });
    expect(body).not.toHaveProperty("verdict");
  });

  it("returns unavailable when the configured AI provider fails, without returning a verdict", async () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.AI_API_KEY = "test-ai-key";
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("provider unavailable"); }));

    const { action } = await import("./api.explain");
    const response = await action({ request: jsonRequest("/api/explain", { result: { verdict: "ALLOW", checks: [] } }), params: {}, context: {} } as never);
    const body = await response.json() as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(body).toEqual({ status: "unavailable" });
    expect(body).not.toHaveProperty("verdict");
  });
});
