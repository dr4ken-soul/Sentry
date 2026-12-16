import { describe, expect, it } from "vitest";
import { loader as rootLoader } from "../../root";

const complete = {
  OPERATOR_LEGAL_NAME: "Example Operator Ltd",
  OPERATOR_LEGAL_ADDRESS: "1 Example Street",
  PRIVACY_CONTACT_EMAIL: "[REDACTED_EMAIL]",
  LEGAL_PROCESSORS: "Privy, Google via Privy, Vercel, Supabase, Centaur, CoinGecko",
  LEGAL_TRANSFER_LOCATIONS: "United States",
  LEGAL_EFFECTIVE_DATE: "2026-01-01",
  TERMS_GOVERNING_LAW: "England and Wales",
};

describe("root legal publication state", () => {
  it("reports each notice as unpublished when its facts are missing", () => {
    const previous = { ...process.env };
    try {
      process.env.OPERATOR_LEGAL_NAME = "Example Operator Ltd";
      delete process.env.LEGAL_PROCESSORS;
      delete process.env.TERMS_GOVERNING_LAW;
      const data = rootLoader();
      expect(data.legalPublication.published).toBe(false);
      expect(data.legalPublication.privacy.published).toBe(false);
      expect(data.legalPublication.terms.published).toBe(false);
    } finally {
      process.env = previous;
    }
  });

  it("reports published without shipping the legal values to the browser", () => {
    const previous = { ...process.env };
    try {
      Object.assign(process.env, complete);
      const data = rootLoader();
      expect(data.legalPublication.published).toBe(true);
      expect(data.legalPublication.privacy.published).toBe(true);
      expect(data.legalPublication.terms.published).toBe(true);
      // The raw values stay on the server; only the publication states ship.
      expect((data as Record<string, unknown>).legalConfiguration).toBeUndefined();
      expect(JSON.stringify(data)).not.toContain("Example Operator Ltd");
    } finally {
      process.env = previous;
    }
  });
});
