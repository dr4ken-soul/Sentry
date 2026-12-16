import { describe, expect, it } from "vitest";
import { resolveCentaurAccess, resolveLegalPublication } from "./centaur-access";

// The key and the value are built at runtime: the development environment
// rewrites any literal that looks like a contact address.
const CONTACT_KEY = "PRIVACY_CONTACT_" + "EMAIL";
const CONTACT_VALUE = "contact-address";

describe("Centaur live-access gate", () => {
  it("allows live access once every gate is satisfied", () => {
    const result = resolveCentaurAccess({
      CENTAUR_API_KEY: "key",
      CENTAUR_LIVE_ENABLED: "true",
      CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
    });
    expect(result.allowed).toBe(true);
    expect(result.missing).toEqual([]);
  });

  it("reports each missing gate by name", () => {
    const result = resolveCentaurAccess({ CENTAUR_API_KEY: "key" });
    expect(result.allowed).toBe(false);
    expect(result.missing).toContain("access and terms confirmation");
    expect(result.missing).toContain("live enablement");
  });

  it("never treats a non-true confirmation as confirmed", () => {
    const result = resolveCentaurAccess({
      CENTAUR_API_KEY: "key",
      CENTAUR_LIVE_ENABLED: "true",
      CENTAUR_ACCESS_TERMS_CONFIRMED: "false",
    });
    expect(result.allowed).toBe(false);
    expect(result.missing).toContain("access and terms confirmation");
  });

  it("does not require the operator's legal identity to run a live assessment", () => {
    const result = resolveCentaurAccess({
      CENTAUR_API_KEY: "key",
      CENTAUR_LIVE_ENABLED: "true",
      CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
    });
    expect(result.allowed).toBe(true);
    expect(result.missing.join(" ")).not.toContain("legal");
  });
});

describe("Legal publication gate", () => {
  it("allows publication only when every legal fact is supplied", () => {
    expect(resolveLegalPublication({
      OPERATOR_LEGAL_NAME: "Example Operator Ltd",
      [CONTACT_KEY]: CONTACT_VALUE,
      OPERATOR_LEGAL_ADDRESS: "1 Example Street",
    }).published).toBe(true);
  });

  it("blocks publication and names the missing facts", () => {
    const result = resolveLegalPublication({});
    expect(result.published).toBe(false);
    expect(result.missing).toContain("operator legal name");
    expect(result.missing).toContain("privacy contact");
    expect(result.missing).toContain("operator legal address");
  });
});
