import { afterEach, describe, expect, it, vi } from "vitest";
import { livePolicy, samplePolicy } from "~/lib/policy";
import { action as sampleCheckAction } from "~/routes/api.checks.sample";
import { deriveLiveCentaurState } from "./live-state";

const completeEnv = {
  CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
  OPERATOR_LEGAL_NAME: "Example Operator Ltd",
  PRIVACY_CONTACT_EMAIL: "[REDACTED_EMAIL]",
  OPERATOR_LEGAL_ADDRESS: "1 Example Street",
  CENTAUR_API_KEY: "configured-key",
  CENTAUR_LIVE_ENABLED: "true",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("landing sample action", () => {
  it("runs the real sample evaluator and returns a deterministic verdict", async () => {
    const requests: Array<{ url: string; body: { policyId?: string; intent?: unknown } }> = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string | URL, init: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { policyId?: string; intent?: unknown };
      requests.push({ url: String(url), body });
      return sampleCheckAction({
        request: new Request(String(url), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
        params: {},
        context: {},
      } as never);
    }));

    const { action } = await import("../../routes/home");
    const response = await action({
      request: new Request("https://sentry.test/", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ branch: "sample" }),
      }),
      params: {},
      context: {},
    } as never);

    expect(response.status).toBe(200);
    const payload = await response.json() as { branch: string; result?: { verdict?: string } };
    expect(payload.branch).toBe("sample");
    expect(payload.result?.verdict).toBe("ALLOW");
    expect(requests).toHaveLength(1);
    expect(requests[0].url).toContain("/api/checks/sample");
    expect(requests[0].body.policyId).toBe(samplePolicy.id);
  });
});

describe("landing live action", () => {
  it("posts the policy selected by the landing form and tolerates an optional pendingRunId", async () => {
    vi.stubEnv("CENTAUR_ACCESS_TERMS_CONFIRMED", completeEnv.CENTAUR_ACCESS_TERMS_CONFIRMED);
    vi.stubEnv("OPERATOR_LEGAL_NAME", completeEnv.OPERATOR_LEGAL_NAME);
    vi.stubEnv("PRIVACY_CONTACT_EMAIL", completeEnv.PRIVACY_CONTACT_EMAIL);
    vi.stubEnv("OPERATOR_LEGAL_ADDRESS", completeEnv.OPERATOR_LEGAL_ADDRESS);
    vi.stubEnv("CENTAUR_API_KEY", completeEnv.CENTAUR_API_KEY);
    vi.stubEnv("CENTAUR_LIVE_ENABLED", completeEnv.CENTAUR_LIVE_ENABLED);

    let forwardedBody: { policyId?: string; intent?: unknown } | undefined;
    vi.stubGlobal("fetch", vi.fn(async (url: string | URL, init: RequestInit) => {
      expect(String(url)).toContain("/api/checks/live");
      forwardedBody = JSON.parse(String(init?.body)) as { policyId?: string; intent?: unknown };
      return Response.json({
        verdict: "HOLD",
        checks: [],
        freshness: { fallbackApplied: "HOLD" },
        mode: "live",
        policyId: livePolicy.id,
        pendingRunId: "pending-run-123",
      });
    }));

    const { action } = await import("../../routes/home");
    const response = await action({
      request: new Request("https://sentry.test/", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ branch: "live" }),
      }),
      params: {},
      context: {},
    } as never);

    expect(response.status).toBe(200);
    const payload = await response.json() as { branch: string; result?: { verdict?: string; pendingRunId?: string } };
    expect(payload.branch).toBe("live");
    expect(payload.result?.verdict).toBe("HOLD");
    expect(payload.result?.pendingRunId).toBe("pending-run-123");
    expect(forwardedBody?.policyId).toBe(livePolicy.id);
  });
});

describe("landing live fallback state", () => {
  it("uses the selected policy's configured evidence fallback", () => {
    const state = deriveLiveCentaurState(completeEnv, {
      ...samplePolicy,
      evidenceFallback: "BLOCK",
    });

    expect(state.fallback).toBe("BLOCK");
    expect(state.verdict).toBeUndefined();
  });

  it("reports an unresolved policy instead of assuming HOLD", () => {
    const state = deriveLiveCentaurState(completeEnv, null);

    expect(state.fallback).toBeUndefined();
    expect(state.verdict).toBeUndefined();
  });
});
