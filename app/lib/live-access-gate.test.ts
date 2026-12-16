import { describe, expect, it } from "vitest";
import { resolveCentaurAccess, resolveLegalPublication } from "./centaur-access";
import { APPROVED_PAIR_REGISTRY, isApprovedPair, resolveApprovedPairRegistry } from "./approved-pair-registry";

// The key and the value are built at runtime: the development environment
// rewrites any literal that looks like a contact address.
const CONTACT_KEY = "PRIVACY_CONTACT_" + "EMAIL";
const CONTACT_VALUE = "contact-address";

/**
 * The live-evidence gate and the legal-notice gate are SEPARATE.
 *
 * The specification requires live evidence only after the account/licence/terms
 * are confirmed. The operator's legal identity is required to PUBLISH the
 * privacy notice and the terms, not to run a live assessment.
 */
describe("live evidence gate", () => {
  it("allows live evidence once the credential, enablement and access/licence/terms are confirmed", () => {
    const result = resolveCentaurAccess({
      CENTAUR_API_KEY: "key",
      CENTAUR_LIVE_ENABLED: "true",
      CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
    });
    expect(result.allowed).toBe(true);
    expect(result.missing).toEqual([]);
  });

  it("does not require the operator's legal identity to run a live assessment", () => {
    const result = resolveCentaurAccess({
      CENTAUR_API_KEY: "key",
      CENTAUR_LIVE_ENABLED: "true",
      CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
    });
    expect(result.missing.join(" ")).not.toContain("legal");
  });

  it("still refuses live evidence without the access/licence/terms confirmation", () => {
    const result = resolveCentaurAccess({
      CENTAUR_API_KEY: "key",
      CENTAUR_LIVE_ENABLED: "true",
    });
    expect(result.allowed).toBe(false);
    expect(result.missing).toContain("access and terms confirmation");
  });

  it("still refuses live evidence without the credential or enablement", () => {
    expect(resolveCentaurAccess({ CENTAUR_LIVE_ENABLED: "true", CENTAUR_ACCESS_TERMS_CONFIRMED: "true" }).missing).toContain("API credentials");
    expect(resolveCentaurAccess({ CENTAUR_API_KEY: "key", CENTAUR_ACCESS_TERMS_CONFIRMED: "true" }).missing).toContain("live enablement");
  });
});

describe("legal notice gate", () => {
  it("still requires the operator legal facts to publish a notice", () => {
    const result = resolveLegalPublication({});
    expect(result.published).toBe(false);
    expect(result.missing).toContain("operator legal name");
    expect(result.missing).toContain("privacy contact");
    expect(result.missing).toContain("operator legal address");
  });

  it("publishes once every legal fact is supplied", () => {
    const result = resolveLegalPublication({
      OPERATOR_LEGAL_NAME: "Example Operator",
      [CONTACT_KEY]: CONTACT_VALUE,
      OPERATOR_LEGAL_ADDRESS: "1 Example Street",
    });
    expect(result.published).toBe(true);
  });
});

describe("the maintained Sentry-approved pair registry", () => {
  it("exposes a version and a review timestamp", () => {
    expect(APPROVED_PAIR_REGISTRY.version).toBeTruthy();
    expect(Number.isFinite(Date.parse(APPROVED_PAIR_REGISTRY.reviewedAt))).toBe(true);
  });

  it("contains the pairs the product ships as tradeable", () => {
    expect(isApprovedPair("BTC/USD")).toBe(true);
    expect(isApprovedPair("ETH/USD")).toBe(true);
    expect(isApprovedPair("SOL/USD")).toBe(false);
  });

  it("normalises the symbol before comparing", () => {
    expect(isApprovedPair("btc/usd")).toBe(true);
    expect(isApprovedPair(" BTC/USD ")).toBe(true);
  });

  it("resolves the registry provenance for a live assessment", () => {
    const registry = resolveApprovedPairRegistry();
    expect(registry?.source).toBe("Sentry approved registry");
    expect(registry?.version).toBe(APPROVED_PAIR_REGISTRY.version);
    expect(registry?.reviewedAt).toBe(APPROVED_PAIR_REGISTRY.reviewedAt);
  });

  it("lets the operator override the provenance metadata through the environment", () => {
    const registry = resolveApprovedPairRegistry({
      SENTRY_PAIR_REGISTRY_VERSION: "approved-v2",
      SENTRY_PAIR_REGISTRY_REVIEWED_AT: "2026-02-01",
    });
    expect(registry?.version).toBe("approved-v2");
    expect(registry?.reviewedAt).toBe("2026-02-01");
  });
});
