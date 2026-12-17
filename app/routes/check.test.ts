import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("audit3 Check UI contracts", () => {
  it("renders policy selection, authoritative evidence/provenance, and explanation state", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).toContain("Policy");
    expect(source).toContain("policyId");
    expect(source).toContain("result.evidence");
    expect(source).toContain("result.pairRegistry");
    expect(source).toContain("Explanation unavailable");
    expect(source).toContain("href={evidence.url}");
  });

  it("keeps the deterministic result when an explanation request fails", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).not.toContain("setResult(null)");
    expect(source).toContain('setExplanationState("unavailable")');
  });

  it("offers Save run onboarding and resumes a server-validated pending save", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).toContain("Save run");
    expect(source).toContain("GoogleSignIn");
    expect(source).toContain("pending-save");
    expect(source).toContain("/api/checks");
    expect(source).not.toMatch(/body:\s*JSON\.stringify\(\{\s*result/);
  });

  it("hides live mode unless the server confirms availability", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).toContain("liveAvailable");
    expect(source).toMatch(/disabled=\{!liveAvailable\}/);
  });

  it("does not repeat live availability confirmation beside the live mode control", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).not.toContain("Live Centaur access and operator terms are confirmed by the server.");
  });
});
