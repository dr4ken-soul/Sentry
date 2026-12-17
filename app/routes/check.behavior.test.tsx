import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ExplanationPanel,
  RecoveryPanel,
  requestAssessment,
  requestExplanation,
  restoreStoredAssessment,
  invalidateAssessmentForContext,
  saveReviewedRun,
  sourceStatusMessage,
  policyOptionsForMode,
} from "./check";
import type { StoredCheck } from "./check";
import type { TradeIntent } from "~/lib/types";

const result = {
  runId: "run-1",
  verdict: "HOLD" as const,
  checks: [{ checkId: "CENTAUR_EVIDENCE_REQUIRED", outcome: "unknown" as const, reason: "Evidence unavailable" }],
  freshness: { state: "unavailable" as const, fallbackApplied: "HOLD" as const },
  evidence: [],
  explanation: { status: "not_requested" as const },
  pairRegistry: { version: "sample-fixture-v1", source: "sample fixture" as const, reviewedAt: "2026-01-01" },
};

describe("Check assessment behaviour", () => {
  it("uses a clearly named built-in policy for each assessment mode", () => {
    const accountPolicies = [{ id: "account-policy", name: "My policy", version: 2 }];
    expect(policyOptionsForMode("sample", accountPolicies)).toEqual([
      { id: "sample-demo-v1", name: "Public sample policy", version: 1 },
      { id: "account-policy", name: "My policy", version: 2 },
    ]);
    expect(policyOptionsForMode("live", accountPolicies)).toEqual([
      { id: "live-centaur-v1", name: "Public live Centaur policy", version: 1 },
      { id: "account-policy", name: "My policy", version: 2 },
    ]);
  });
  it("keeps the evaluated fallback and exact provider state from a non-2xx live response", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ...result,
      mode: "live",
      policyId: "policy-a",
      sourceStatus: "rate_limited",
      reason: "Provider rate limit reached",
    }), { status: 503, headers: { "content-type": "application/json" } }));

    const response = await requestAssessment(fetcher, "/api/checks/live", { intent: {}, policyId: "policy-a" });

    expect(response.ok).toBe(false);
    expect(response.data.verdict).toBe("HOLD");
    expect(response.data.checks).toHaveLength(1);
    expect(response.data.freshness.fallbackApplied).toBe("HOLD");
    expect(response.data.sourceStatus).toBe("rate_limited");
    const markup = renderToStaticMarkup(<RecoveryPanel status="rate_limited" reason="Provider rate limit reached" result={response.data} />);
    expect(markup).toContain("rate_limited");
    expect(markup).toContain("HOLD");
    expect(markup).toContain("CENTAUR_EVIDENCE_REQUIRED");
    expect(markup).toContain("fallback HOLD");
  });

  it("keeps denied, rate-limited, partial, incomplete and unavailable recovery states distinct", () => {
    expect(sourceStatusMessage("denied")).toMatch(/denied/i);
    expect(sourceStatusMessage("rate_limited")).toMatch(/rate limit/i);
    expect(sourceStatusMessage("partial")).toMatch(/partial/i);
    expect(sourceStatusMessage("incomplete")).toMatch(/incomplete/i);
    expect(sourceStatusMessage("unavailable")).toMatch(/unavailable/i);
    expect(new Set(["denied", "rate_limited", "partial", "incomplete", "unavailable"].map(sourceStatusMessage)).size).toBe(5);
  });

  it("restores a result only when its own mode provenance matches the stored mode", () => {
    const stored: StoredCheck = {
      mode: "live",
      assessment: {
        result: { ...result, mode: "live", policyId: "policy-a", pairRegistry: { ...result.pairRegistry, source: "Sentry approved registry" } },
        provenance: { mode: "live", policyId: "policy-a", policyVersion: 3 },
      },
    };

    expect(restoreStoredAssessment(stored)?.provenance.mode).toBe("live");
    expect(restoreStoredAssessment({
      ...stored,
      assessment: {
        result: { ...result, mode: "sample", policyId: "policy-a" },
        provenance: stored.assessment!.provenance,
      },
    })).toBeNull();
    expect(restoreStoredAssessment({ ...stored, mode: "sample" })).toBeNull();
  });

  it("invalidates a completed result when its evaluation mode or policy context changes", () => {
    const assessment: NonNullable<StoredCheck["assessment"]> = {
      result: { ...result, mode: "sample" as const, policyId: "policy-a" },
      provenance: { mode: "sample" as const, policyId: "policy-a", policyVersion: 3 },
    };
    expect(invalidateAssessmentForContext(assessment, { mode: "sample", policyId: "policy-a" })).toBe(assessment);
    expect(invalidateAssessmentForContext(assessment, { mode: "live", policyId: "policy-a" })).toBeNull();
    expect(invalidateAssessmentForContext(assessment, { mode: "sample", policyId: "policy-b" })).toBeNull();
  });
});

describe("Check explanation behaviour", () => {
  it("renders an unavailable explanation without removing the deterministic result", () => {
    const markup = renderToStaticMarkup(<ExplanationPanel status="unavailable" />);
    expect(markup).toContain("Explanation unavailable");
    expect(markup).not.toContain("Explanation not requested");
  });

  it("renders a disabled or not-requested explanation distinctly", () => {
    const markup = renderToStaticMarkup(<ExplanationPanel status="not_requested" />);
    expect(markup).toContain("Explanation not requested");
    expect(markup).not.toContain("Explanation unavailable");
  });

  it("reads only the independent explanation endpoint response", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "available", text: "Explained separately" }), { status: 200 }));
    const intent = {} as TradeIntent;
    const explanation = await requestExplanation(fetcher, { intent, result, policyId: "policy-a", mode: "sample" });
    expect(fetcher).toHaveBeenCalledWith("/api/explain", expect.objectContaining({ method: "POST" }));
    expect(explanation).toEqual({ status: "available", text: "Explained separately" });
  });
});

describe("Check save behaviour", () => {
  it("posts only the server-owned pending run id to the reviewed-run save endpoint", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ saved: true }), { status: 201 }));
    await saveReviewedRun(fetcher, "pending-42");
    expect(fetcher).toHaveBeenCalledWith("/api/runs/pending-42/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ runId: "pending-42" }),
    });
  });

  it("refuses to save without a server-owned pending run id", async () => {
    const fetcher = vi.fn();
    await expect(saveReviewedRun(fetcher, undefined)).rejects.toThrow(/pending run id/i);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
