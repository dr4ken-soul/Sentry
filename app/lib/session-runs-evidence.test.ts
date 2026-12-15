import { describe, expect, it } from "vitest";
import { appendSessionRun, readSessionRuns, type SessionRun } from "./session-runs";

const withEvidence: SessionRun = {
  id: "run-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  verdict: "HOLD",
  symbol: "BTC/USD",
  checks: [{ checkId: "PAIR_ALLOWLIST", outcome: "HOLD", reason: "not allowlisted" }],
  evidence: [
    {
      sourceType: "centaur",
      sourceId: "msg-1",
      url: "https://example.org/source/1",
      attribution: "Example Trader",
      sourceAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  explanation: { status: "unavailable" },
  pairRegistry: { version: "v1", source: "sample fixture", reviewedAt: "2026-01-01T00:00:00.000Z" },
  freshness: { state: "fresh", ageSeconds: 12, fallbackApplied: "none" },
};

describe("anonymous run ledger evidence retention", () => {
  it("keeps the evidence references, provenance and explanation with the run", () => {
    appendSessionRun(withEvidence);
    const [stored] = readSessionRuns();
    expect(stored.evidence).toHaveLength(1);
    expect(stored.evidence?.[0]?.attribution).toBe("Example Trader");
    expect(stored.evidence?.[0]?.url).toBe("https://example.org/source/1");
    expect(stored.evidence?.[0]?.sourceAt).toBe("2026-01-01T00:00:00.000Z");
    expect(stored.pairRegistry?.version).toBe("v1");
    expect(stored.freshness?.state).toBe("fresh");
    expect(stored.explanation?.status).toBe("unavailable");
  });

  it("keeps runs without evidence working", () => {
    appendSessionRun({ id: "run-2", createdAt: "2026-01-01T00:00:00.000Z", verdict: "ALLOW" });
    const runs = readSessionRuns();
    expect(runs.length).toBeGreaterThanOrEqual(2);
    expect(runs.some(run => run.id === "run-2")).toBe(true);
  });
});
