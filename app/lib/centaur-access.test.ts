import { describe, expect, it } from "vitest";
import { resolveCentaurAccess, resolveLegalPublication } from "./centaur-access";

const complete = {
  CENTAUR_API_KEY: "key",
  CENTAUR_LIVE_ENABLED: "true",
  CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
  OPERATOR_LEGAL_NAME: "Example Operator Ltd",
  PRIVACY_CONTACT_EMAIL: "privacy@example.com",
  OPERATOR_LEGAL_ADDRESS: "1 Example Street",
};

describe("Centaur live-access gate", () => {
  it("allows live access only when every gate is satisfied", () => {
    const result = resolveCentaurAccess(complete);
    expect(result.allowed).toBe(true);
    expect(result.missing).toEqual([]);
  });

  it("reports each missing gate by name", () => {
    const result = resolveCentaurAccess({ CENTAUR_API_KEY: "key" });
    expect(result.allowed).toBe(false);
    expect(result.missing).toContain("access and terms confirmation");
    expect(result.missing).toContain("live enablement");
    expect(result.missing).toContain("operator legal name");
    expect(result.missing).toContain("privacy contact");
    expect(result.missing).toContain("operator legal address");
  });

  it("never treats a non-true confirmation as confirmed", () => {
    const result = resolveCentaurAccess({ ...complete, CENTAUR_ACCESS_TERMS_CONFIRMED: "false" });
    expect(result.allowed).toBe(false);
    expect(result.missing).toContain("access and terms confirmation");
  });

  it("is the single gate used by every surface, so the landing, the check API and the sources page cannot disagree", () => {
    // The legacy per-surface flag names must not silently enable anything.
    const legacy = resolveCentaurAccess({ ...complete, CENTAUR_ACCESS_TERMS_CONFIRMED: undefined, CENTAUR_ACCESS_CONFIRMED: "true", CENTAUR_LICENCE_CONFIRMED: "true", CENTAUR_TERMS_CONFIRMED: "true" });
    expect(legacy.allowed).toBe(false);
  });
});

describe("Legal publication gate", () => {
  it("allows publication only when every legal fact is supplied", () => {
    expect(resolveLegalPublication(complete).published).toBe(true);
  });

  it("blocks publication and names the missing facts", () => {
    const result = resolveLegalPublication({});
    expect(result.published).toBe(false);
    expect(result.missing).toContain("operator legal name");
    expect(result.missing).toContain("privacy contact");
    expect(result.missing).toContain("operator legal address");
  });
});
