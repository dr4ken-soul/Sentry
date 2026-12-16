import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LegalLinks, resolveLegalPublication, type LegalConfiguration } from "../LegalLinks";
import { loader as privacyLoader } from "../../routes/privacy";
import { loader as termsLoader } from "../../routes/terms";

const completeLegalConfiguration: LegalConfiguration = {
  OPERATOR_LEGAL_NAME: "Example Operator Ltd",
  OPERATOR_LEGAL_ADDRESS: "1 Example Street, Example City",
  PRIVACY_CONTACT_EMAIL: "[REDACTED_EMAIL]",
  LEGAL_PROCESSORS: "Privy, Google via Privy, Vercel, Supabase, Centaur, CoinGecko",
  LEGAL_TRANSFER_LOCATIONS: "United States, European Economic Area",
  LEGAL_EFFECTIVE_DATE: "2026-01-01",
  TERMS_GOVERNING_LAW: "England and Wales",
};

function renderLegalLinks(configuration?: LegalConfiguration) {
  const router = createMemoryRouter([
    {
      id: "root",
      path: "/",
      element: <LegalLinks configuration={configuration} />,
    },
  ]);
  return renderToStaticMarkup(<RouterProvider router={router} />);
}

describe("legal publication", () => {
  it("keeps each legal link absent until the facts required by that notice are supplied", () => {
    const missingPrivacyFact = renderLegalLinks({ ...completeLegalConfiguration, LEGAL_PROCESSORS: undefined });
    expect(missingPrivacyFact).not.toContain("href=\"/privacy\"");
    expect(missingPrivacyFact).toContain("href=\"/terms\"");

    const missingTermsFact = renderLegalLinks({ ...completeLegalConfiguration, TERMS_GOVERNING_LAW: undefined });
    expect(missingTermsFact).toContain("href=\"/privacy\"");
    expect(missingTermsFact).not.toContain("href=\"/terms\"");
  });

  it("renders resolving privacy and terms links only in the published state", () => {
    const markup = renderLegalLinks(completeLegalConfiguration);

    expect(markup).toContain("href=\"/privacy\"");
    expect(markup).toContain("href=\"/terms\"");
  });

  it("returns a not-published 404 from each legal loader when any required fact is missing", async () => {
    const previous = { ...process.env };
    try {
      process.env.OPERATOR_LEGAL_NAME = "Example Operator Ltd";
      process.env.OPERATOR_LEGAL_ADDRESS = "1 Example Street";
      process.env.PRIVACY_CONTACT_EMAIL = "[REDACTED_EMAIL]";
      process.env.LEGAL_PROCESSORS = "Privy, Google via Privy, Vercel, Supabase, Centaur, CoinGecko";
      process.env.LEGAL_TRANSFER_LOCATIONS = "United States";
      process.env.LEGAL_EFFECTIVE_DATE = "2026-01-01";
      process.env.TERMS_GOVERNING_LAW = "England and Wales";
      delete process.env.LEGAL_PROCESSORS;

      const privacy = await privacyLoader();
      const terms = await termsLoader();
      // An unpublished notice is a 404 Response.
      expect(privacy).toBeInstanceOf(Response);
      expect((privacy as Response).status).toBe(404);
      expect(await (privacy as Response).text()).toMatch(/not published/i);
      // A published notice returns loader DATA so the route renders it.
      expect(terms).not.toBeInstanceOf(Response);
      expect((terms as { facts?: { governingLaw?: string } }).facts?.governingLaw).toBe("England and Wales");
    } finally {
      process.env = previous;
    }
  });

  it("publishes complete privacy and terms notices with every required fact", async () => {
    const previous = { ...process.env };
    try {
      Object.assign(process.env, completeLegalConfiguration);
      const privacy = await privacyLoader();
      const terms = await termsLoader();

      expect(privacy).not.toBeInstanceOf(Response);
      const privacyFacts = (privacy as { facts?: Record<string, string> }).facts;
      expect(privacyFacts?.legalName).toBe("Example Operator Ltd");
      expect(privacyFacts?.legalAddress).toContain("1 Example Street");
      expect(privacyFacts?.privacyContactEmail).toBeTruthy();
      expect(privacyFacts?.processors).toContain("Privy, Google via Privy, Vercel, Supabase, Centaur, CoinGecko");
      expect(privacyFacts?.transferLocations).toContain("United States");
      expect(privacyFacts?.effectiveDate).toBe("2026-01-01");
      expect(terms).not.toBeInstanceOf(Response);
      expect((terms as { facts?: { governingLaw?: string } }).facts?.governingLaw).toBe("England and Wales");
    } finally {
      process.env = previous;
    }
  });

  it("reports each missing publication fact", () => {
    const result = resolveLegalPublication({});
    expect(result.published).toBe(false);
    expect(result.missing).toEqual(expect.arrayContaining([
      "operator legal name",
      "operator legal address",
      "privacy contact",
      "processors",
      "transfer locations",
      "effective date",
      "governing law",
    ]));
  });
});
