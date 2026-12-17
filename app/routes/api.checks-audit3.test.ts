import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

const intent = {
  schema: "FIX.Latest:NewOrderSingle@JSONv1",
  header: { MsgType: "D" as const },
  ClOrdID: "audit-1",
  Symbol: "BTC/USD",
  Side: "1" as const,
  TransactTime: "2026-12-14T00:00:00.000Z",
  OrderQty: "0.5",
  OrdType: "2" as const,
  Price: "60000",
  TimeInForce: "0" as const,
};

describe("audit3 Check API contracts", () => {
  it("selects an explicitly requested sample or owner-scoped policy", async () => {
    const source = await readFile("app/routes/api.checks.sample.ts", "utf8");
    expect(source).toContain("policyId");
    expect(source).toContain("repository");
    expect(source).toContain("ownerIdFromSession");
    expect(source).toContain("samplePolicy.id");

    const { action } = await import("./api.checks.sample");
    const foreign = await action({ request: new Request("https://sentry.test/api/checks/sample", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intent, policyId: "another-owner-policy" }) }), params: {}, context: {} } as never);
    expect(foreign.status).toBe(403);

    const selected = await action({ request: new Request("https://sentry.test/api/checks/sample", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intent, policyId: "sample-demo-v1" }) }), params: {}, context: {} } as never);
    expect(selected.status).toBe(200);
    const body = await selected.json() as { policyId?: string };
    expect(body.policyId).toBe("sample-demo-v1");
  });

  it("server-gates live Centaur on the complete operator access configuration", async () => {
    const source = await readFile("app/routes/api.checks.live.ts", "utf8");
    // The gate lives in one shared module so the landing page, the Check live
    // endpoint and the Sources evidence ledger cannot disagree.
    expect(source).toContain("resolveCentaurAccess");
    const gate = await readFile("app/lib/centaur-access.ts", "utf8");
    for (const token of ["CENTAUR_API_KEY", "CENTAUR_LIVE_ENABLED", "CENTAUR_ACCESS_TERMS_CONFIRMED", "OPERATOR_LEGAL_NAME", "PRIVACY_CONTACT_EMAIL", "OPERATOR_LEGAL_ADDRESS"]) {
      expect(gate).toContain(token);
    }

    const { action } = await import("./api.checks.live");
    const previous = { ...process.env };
    try {
      process.env.CENTAUR_API_KEY = "key";
      process.env.CENTAUR_LIVE_ENABLED = "true";
      delete process.env.CENTAUR_ACCESS_TERMS_CONFIRMED;
      delete process.env.OPERATOR_LEGAL_NAME;
      delete process.env.PRIVACY_CONTACT_EMAIL;
      delete process.env.OPERATOR_LEGAL_ADDRESS;
      const response = await action({ request: new Request("https://sentry.test/api/checks/live", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intent, policyId: "live-centaur-v1" }) }), params: {}, context: {} } as never);
      expect(response.status).toBe(503);
      const body = await response.json() as { liveAvailable?: boolean; sourceStatus?: string };
      expect(body.liveAvailable).toBe(false);
      expect(body.sourceStatus).toBe("unavailable");
    } finally {
      process.env = previous;
    }
  });
});
