import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { legalLinksConfiguration } from "~/components/LegalLinks";

describe("unpublished legal documents", () => {
  it("does not publicly register privacy or terms routes", async () => {
    const routes = await readFile("app/routes.ts", "utf8");

    expect(routes).not.toContain('route("privacy"');
    expect(routes).not.toContain('route("terms"');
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

  it("keeps privacy as an explicit unpublished working draft and lists missing facts", async () => {
    const privacy = await readFile("app/routes/privacy.tsx", "utf8");

    expect(privacy).toMatch(/working draft/i);
    expect(privacy).toMatch(/not published|not a published/i);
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
