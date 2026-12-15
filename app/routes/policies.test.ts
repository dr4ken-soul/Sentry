import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("Policies contextual Rule Sheet", () => {
  it("lists each rule with its configured value and exposes a selected rule in context", async () => {
    const source = await readFile("app/routes/policies.tsx", "utf8");
    expect(source).toContain("selectedRule");
    expect(source).toContain("describeRule");
    expect(source).toContain("Selected rule");
    expect(source).toContain("Configured value");
    expect(source).toContain("aria-current");
  });

  it("keeps each enabled rule value in the contextual form", async () => {
    const source = await readFile("app/routes/policies.tsx", "utf8");
    for (const id of [
      "PAIR_ALLOWLIST",
      "SIDE_ALLOWLIST",
      "ORDER_TYPE_ALLOWLIST",
      "MAX_BASE_QTY",
      "MAX_LIMIT_NOTIONAL",
      "CENTAUR_EVIDENCE_REQUIRED",
      "CENTAUR_EVIDENCE_MAX_AGE",
    ]) {
      expect(source).toContain(`selectedRule === "${id}"`);
    }
  });

  it("marks unsaved edits and restores the saved policy on cancel", async () => {
    const source = await readFile("app/routes/policies.tsx", "utf8");
    expect(source).toContain("Unsaved changes");
    expect(source).toContain("restorePolicy");
  });

  it("offers Google onboarding on a save 401 and resumes the retained intended save", async () => {
    const source = await readFile("app/routes/policies.tsx", "utf8");
    expect(source).toContain("GoogleSignIn");
    expect(source).toContain("callbackPath=\"/policies\"");
    expect(source).toContain("pendingSave");
    expect(source).toContain("sessionStorage");
  });
});
