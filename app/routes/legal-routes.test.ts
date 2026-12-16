import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { legalLinksConfiguration } from "~/components/LegalLinks";

describe("unpublished legal documents", () => {
  it("registers the legal routes but keeps them unpublished until every fact is supplied", async () => {
    const routes = await readFile("app/routes.ts", "utf8");
    // The routes ARE registered, so the footer links never 404 once publication
    // is allowed. Their loaders return 404 until the legal facts exist.
    expect(routes).toContain('route("privacy"');
    expect(routes).toContain('route("terms"');

    const { loader: privacyLoader } = await import("./privacy");
    const { loader: termsLoader } = await import("./terms");

    const previous = { ...process.env };
    try {
      for (const key of ["OPERATOR_LEGAL_NAME", "OPERATOR_LEGAL_ADDRESS", "PRIVACY_CONTACT_EMAIL", "LEGAL_PROCESSORS", "LEGAL_TRANSFER_LOCATIONS", "LEGAL_EFFECTIVE_DATE", "TERMS_GOVERNING_LAW"]) {
        delete process.env[key];
      }
      const unpublishedPrivacy = privacyLoader({ request: new Request("https://sentry.test/privacy") });
      expect(unpublishedPrivacy).toBeInstanceOf(Response);
      expect((unpublishedPrivacy as Response).status).toBe(404);
      const unpublishedTerms = termsLoader({ request: new Request("https://sentry.test/terms") });
      expect(unpublishedTerms).toBeInstanceOf(Response);
      expect((unpublishedTerms as Response).status).toBe(404);

      process.env.OPERATOR_LEGAL_NAME = "Example Operator";
      process.env.OPERATOR_LEGAL_ADDRESS = "1 Example Street";
      process.env.PRIVACY_CONTACT_EMAIL = "privacy@example.com";
      process.env.LEGAL_PROCESSORS = "Example Processor";
      process.env.LEGAL_TRANSFER_LOCATIONS = "Example Region";
      process.env.LEGAL_EFFECTIVE_DATE = "2026-01-01";
      process.env.TERMS_GOVERNING_LAW = "Example Jurisdiction";

      // A published notice returns loader DATA so the route renders it rather
      // than emitting raw JSON.
      const publishedPrivacy = privacyLoader({ request: new Request("https://sentry.test/privacy") });
      expect(publishedPrivacy).not.toBeInstanceOf(Response);
      expect((publishedPrivacy as { facts?: { legalName?: string } }).facts?.legalName).toBe("Example Operator");
      const publishedTerms = termsLoader({ request: new Request("https://sentry.test/terms") });
      expect(publishedTerms).not.toBeInstanceOf(Response);
      expect((publishedTerms as { facts?: { governingLaw?: string } }).facts?.governingLaw).toBe("Example Jurisdiction");
    } finally {
      for (const key of Object.keys(previous)) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });

  it("renders footer legal links only when every required operator value exists", () => {
    expect(legalLinksConfiguration({ OPERATOR_LEGAL_NAME: "", PRIVACY_CONTACT_EMAIL: "", OPERATOR_LEGAL_ADDRESS: "" })).toBeNull();
    expect(legalLinksConfiguration({ OPERATOR_LEGAL_NAME: "Example Operator", PRIVACY_CONTACT_EMAIL: "", OPERATOR_LEGAL_ADDRESS: "Example Address" })).toBeNull();
    expect(legalLinksConfiguration({ OPERATOR_LEGAL_NAME: "Example Operator", PRIVACY_CONTACT_EMAIL: "privacy@example.com", OPERATOR_LEGAL_ADDRESS: "Example Address" })).toEqual({
      legalName: "Example Operator",
      privacyContactEmail: "privacy@example.com",
      legalAddress: "Example Address",
    });
  });

  it("keeps the legal links component self-contained and has no hard-coded legal facts", async () => {
    const source = await readFile("app/components/LegalLinks.tsx", "utf8");

    expect(source).toContain("Privacy");
    expect(source).toContain("Terms");
    expect(source).not.toMatch(/Example Operator|privacy@example\.com|Example Address/);
  });

  it("requires every legal fact before the privacy notice can be published", async () => {
    const privacy = await readFile("app/routes/privacy.tsx", "utf8");

    expect(privacy).toMatch(/not published/i);
    for (const fact of ["legal name", "address", "privacy contact", "processors", "transfer locations", "effective date"]) {
      expect(privacy.toLowerCase()).toContain(fact.toLowerCase());
    }
  });

  it("keeps terms as a working draft and does not claim an agreed binding agreement", async () => {
    const terms = await readFile("app/routes/terms.tsx", "utf8");

    expect(terms).toMatch(/working draft/i);
    expect(terms).toMatch(/not published|not a published/i);
    expect(terms).not.toMatch(/binding agreement|by using.*agree|you agree to/i);
    for (const fact of ["legal name", "address", "contact", "governing law", "effective date"]) {
      expect(terms.toLowerCase()).toContain(fact.toLowerCase());
    }
  });
});
