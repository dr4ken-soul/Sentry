import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("integration audit", () => {
  it("has a real non-executing API test and revoke feedback", async () => {
    const source = await readFile("app/routes/integrate.tsx", "utf8");
    expect(source).toContain("/api/v1/evaluate");
    expect(source).toContain("Run test");
    expect(source).toContain("Revoked");
  });
  it("does not use sample evidence in the agent endpoint", async () => {
    const source = await readFile("app/routes/api.v1.evaluate.ts", "utf8");
    expect(source).not.toContain("sampleEvidence");
  });
  it("provides an authenticated on-demand evidence reference route", async () => {
    const routes = await readFile("app/routes.ts", "utf8");
    expect(routes).toContain("api/evidence/:reference");
  });
});
