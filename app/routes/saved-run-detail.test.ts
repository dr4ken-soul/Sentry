import { beforeEach, describe, expect, it, vi } from "vitest";
import { InMemoryRepository, setRepositoryForTesting } from "~/lib/persistence";

const sessionState = vi.hoisted(() => ({ ownerId: "owner-a" as string | null }));
vi.mock("~/lib/session.server", () => ({
  ownerIdFromSession: async () => sessionState.ownerId,
}));

const result = {
  runId: "assessment-1",
  verdict: "HOLD" as const,
  checks: [{ checkId: "PAIR_ALLOWLIST", outcome: "unknown" as const, reason: "not configured" }],
  freshness: { state: "missing" as const },
  evidence: [],
  explanation: { status: "not_requested" as const },
  pairRegistry: { version: "v1", source: "sample fixture" as const, reviewedAt: "2026-12-16" },
};

describe("saved run detail loader", () => {
  beforeEach(() => {
    sessionState.ownerId = "owner-a";
    setRepositoryForTesting(new InMemoryRepository());
  });

  it("resolves an authenticated owner's durable run", async () => {
    const repository = new InMemoryRepository();
    const saved = await repository.createRun("owner-a", result, { intent: { schema: "FIX.Latest:NewOrderSingle@JSONv1", header: { MsgType: "D" }, ClOrdID: "x", Symbol: "BTC/USD", Side: "1", TransactTime: "2026-12-16T00:00:00.000Z", OrderQty: "1", OrdType: "1", TimeInForce: "0" } });
    setRepositoryForTesting(repository);
    const { loader } = await import("./runs.$runId");
    const loaded = await loader({ params: { runId: saved.id }, request: new Request("https://sentry.test/runs/saved-run-1") } as never) as { run: { id: string; intent?: { Symbol?: string } } };
    expect(loaded.run.id).toBe(saved.id);
    expect(loaded.run.intent?.Symbol).toBe("BTC/USD");
  });

  it("returns 404 for a run belonging to another owner", async () => {
    const { loader } = await import("./runs.$runId");
    await expect(loader({ params: { runId: "another-owner-run" }, request: new Request("https://sentry.test/runs/another-owner-run") } as never)).rejects.toMatchObject({ status: 404 });
  });
});
