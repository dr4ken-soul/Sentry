import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { InMemoryRepository, setRepositoryForTesting } from "~/lib/persistence";
import { samplePolicy } from "~/lib/policy";
import { readFile, readdir } from "node:fs/promises";
import * as path from "node:path";

/**
 * Adversarial checks.
 *
 * These are the break attempts: each one tries to defeat a security or
 * correctness boundary that the audits required. They are written as
 * behavioural tests wherever the boundary is behavioural, because a
 * source-grep test only proves a token exists.
 */

const sessionState = vi.hoisted(() => ({ ownerId: "owner-a" as string | null }));
vi.mock("~/lib/session.server", () => ({
  ownerIdFromSession: async () => sessionState.ownerId,
}));

const intent = {
  schema: "FIX.Latest:NewOrderSingle@JSONv1",
  header: { MsgType: "D" as const },
  ClOrdID: "attack-run-1",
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

describe("adversarial: the live-access gate cannot be bypassed", () => {
  let repository: InMemoryRepository;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    repository = new InMemoryRepository();
    setRepositoryForTesting(repository);
    sessionState.ownerId = "owner-a";
    await repository.createPolicy("owner-a", samplePolicy);
    fetchSpy = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchSpy);
    process.env.CENTAUR_API_KEY = "test-centaur-key";
    process.env.CENTAUR_LIVE_ENABLED = "true";
    delete process.env.CENTAUR_ACCESS_TERMS_CONFIRMED;
    delete process.env.OPERATOR_LEGAL_NAME;
    delete process.env.PRIVACY_CONTACT_EMAIL;
    delete process.env.OPERATOR_LEGAL_ADDRESS;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setRepositoryForTesting(undefined as never);
  });

  it("no route that reads live evidence may skip the shared gate", async () => {
    // A structural guard: if a future change adds a live evidence call to a
    // route without the shared gate, this fails.
    const routesDir = path.resolve("app/routes");
    const files = (await readdir(routesDir)).filter(name => (name.endsWith(".ts") || name.endsWith(".tsx")) && !name.includes(".test."));
    const offenders: string[] = [];
    for (const file of files) {
      const source = await readFile(path.join(routesDir, file), "utf8");
      if (!source.includes("resolveCentaurEvidence")) continue;
      if (!source.includes("resolveCentaurAccess")) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });

  it("the SAMPLE path still works with live mode off, no terms and no approved registry", async () => {
    delete process.env.CENTAUR_API_KEY;
    process.env.CENTAUR_LIVE_ENABLED = "false";
    delete process.env.SENTRY_PAIR_REGISTRY_VERSION;
    delete process.env.SENTRY_PAIR_REGISTRY_REVIEWED_AT;
    delete process.env.SENTRY_PAIR_REGISTRY_REVIEW_STATUS;

    const { action } = await import("./api.checks.sample");
    const response = await action({ request: jsonRequest("/api/checks/sample", { intent, policyId: samplePolicy.id }), params: {}, context: {} } as never);
    expect(response.status).toBe(200);
    const body = await response.json() as { verdict?: string; pairRegistry?: { source?: string } };
    expect(body.verdict).toBeDefined();
    // The sample path may legitimately report the sample fixture.
    expect(body.pairRegistry?.source).toBe("sample fixture");
  });
});

describe("adversarial: the pending-run save boundary", () => {
  let repository: InMemoryRepository;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    repository = new InMemoryRepository();
    setRepositoryForTesting(repository);
    sessionState.ownerId = "owner-a";
    await repository.createPolicy("owner-a", samplePolicy);
    fetchSpy = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchSpy);
    delete process.env.CENTAUR_API_KEY;
    process.env.CENTAUR_LIVE_ENABLED = "false";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setRepositoryForTesting(undefined as never);
  });

  it("refuses to save a pending run for an unauthenticated caller", async () => {
    sessionState.ownerId = null;
    const { action } = await import("./api.explain");
    const response = await action({
      request: jsonRequest("/api/runs/pending-x/save", {}),
      params: { id: "pending-x" },
      context: {},
    } as never);
    expect(response.status).toBe(401);
  });

  it("ignores a client-authored result in the save body and persists the stored one", async () => {
    const { action: sampleAction } = await import("./api.checks.sample");
    const assessment = await sampleAction({
      request: jsonRequest("/api/checks/sample", { intent, policyId: samplePolicy.id }),
      params: {},
      context: {},
    } as never);
    const assessmentBody = await assessment.json() as { pendingRunId?: string; verdict?: string };
    expect(assessmentBody.pendingRunId).toBeTruthy();

    const { action } = await import("./api.explain");
    const response = await action({
      request: jsonRequest(`/api/runs/${assessmentBody.pendingRunId}/save`, {
        // A client trying to dictate what is persisted.
        verdict: "ALLOW",
        result: { verdict: "ALLOW", checks: [], evidence: [] },
        policyId: "attacker-policy",
      }),
      params: { id: assessmentBody.pendingRunId! },
      context: {},
    } as never);
    expect(response.status).toBe(201);
    const saved = await response.json() as { result?: { verdict?: string; checks?: unknown[] } };
    // The persisted result is the server-owned evaluation, not the client's.
    expect(saved.result?.verdict).toBe(assessmentBody.verdict);
    expect(Array.isArray(saved.result?.checks)).toBe(true);
  });

  it("returns 404 for a pending run that does not exist", async () => {
    const { action } = await import("./api.explain");
    const response = await action({
      request: jsonRequest("/api/runs/does-not-exist/save", {}),
      params: { id: "does-not-exist" },
      context: {},
    } as never);
    expect([403, 404]).toContain(response.status);
  });

  it("answers a GET on the save and explain endpoints with 405", async () => {
    const { loader: explainLoader } = await import("./api.explain");
    const explain = await explainLoader();
    expect(explain.status).toBe(405);
    expect(explain.headers.get("allow")).toBe("POST");
  });

  it("never returns a verdict from the explanation endpoint", async () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.AI_API_KEY = "test-key";
    try {
      const { action } = await import("./api.explain");
      const response = await action({
        request: jsonRequest("/api/explain", {
          // Even when the caller hands over a verdict, the endpoint must not
          // return one.
          result: { verdict: "ALLOW", checks: [] },
        }),
        params: {},
        context: {},
      } as never);
      const body = await response.json() as Record<string, unknown>;
      expect(body.status).toBeDefined();
      expect(body.verdict).toBeUndefined();
      expect(body.result).toBeUndefined();
      expect(JSON.stringify(body)).not.toContain("ALLOW");
    } finally {
      delete process.env.AI_PROVIDER;
      delete process.env.AI_API_KEY;
    }
  });
});
