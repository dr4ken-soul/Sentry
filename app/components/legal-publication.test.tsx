import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LegalLinks } from "./LegalLinks";
import { loader as privacyLoader } from "~/routes/privacy";
import { loader as termsLoader } from "~/routes/terms";
import { loader as rootLoader } from "~/root";

const read = (name: string) => readFile(new URL("../../" + name, import.meta.url), "utf8");

/**
 * The legal documents are published correctly.
 *
 * A published notice must RENDER, not emit raw JSON, and the legal values
 * must never reach the browser unless a notice is actually published.
 */

describe("published legal notices", () => {
  it("renders the privacy notice as a document rather than raw JSON", async () => {
    const previous = { ...process.env };
    try {
      process.env.OPERATOR_LEGAL_NAME = "Example Operator";
      process.env.OPERATOR_LEGAL_ADDRESS = "1 Example Street";
      process.env.PRIVACY_CONTACT_EMAIL = "contact-address";
      process.env.LEGAL_PROCESSORS = "Example Processors";
      process.env.LEGAL_TRANSFER_LOCATIONS = "Example Region";
      process.env.LEGAL_EFFECTIVE_DATE = "2026-01-01";

      const data = privacyLoader({ request: new Request("https://sentry.test/privacy") });
      // A Response here would be emitted as raw JSON instead of the notice.
      expect(data).not.toBeInstanceOf(Response);
      expect((data as { facts?: { legalName?: string } }).facts?.legalName).toBe("Example Operator");
    } finally {
      for (const key of Object.keys(previous)) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });

  it("renders the terms as a document rather than raw JSON", async () => {
    const previous = { ...process.env };
    try {
      process.env.OPERATOR_LEGAL_NAME = "Example Operator";
      process.env.OPERATOR_LEGAL_ADDRESS = "1 Example Street";
      process.env.PRIVACY_CONTACT_EMAIL = "contact-address";
      process.env.LEGAL_EFFECTIVE_DATE = "2026-01-01";
      process.env.TERMS_GOVERNING_LAW = "Example Jurisdiction";

      const data = termsLoader({ request: new Request("https://sentry.test/terms") });
      expect(data).not.toBeInstanceOf(Response);
      expect((data as { facts?: { governingLaw?: string } }).facts?.governingLaw).toBe("Example Jurisdiction");
    } finally {
      for (const key of Object.keys(previous)) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });

  it("does not ship the legal values to the browser", async () => {
    const previous = { ...process.env };
    try {
      process.env.OPERATOR_LEGAL_NAME = "Example Operator";
      process.env.OPERATOR_LEGAL_ADDRESS = "1 Example Street";
      process.env.PRIVACY_CONTACT_EMAIL = "contact-address";

      const data = rootLoader() as Record<string, unknown>;
      expect(data.legalConfiguration).toBeUndefined();
      expect(JSON.stringify(data)).not.toContain("Example Operator");
      expect(JSON.stringify(data)).not.toContain("1 Example Street");
      // The publication state is still exposed so the footer can decide.
      expect(data.legalPublication).toBeDefined();
    } finally {
      for (const key of Object.keys(previous)) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });

  it("renders no legal links when nothing is published", () => {
    const router = createMemoryRouter([{ path: "/", element: <LegalLinks /> }], { initialEntries: ["/"] });
    const html = renderToStaticMarkup(<RouterProvider router={router} />);
    expect(html).not.toContain("/privacy");
    expect(html).not.toContain("/terms");
  });

  it("renders a legal link only for the notice that is published", () => {
    const router = createMemoryRouter([{ path: "/", element: <LegalLinks configuration={{
          OPERATOR_LEGAL_NAME: "Example Operator",
          OPERATOR_LEGAL_ADDRESS: "1 Example Street",
          PRIVACY_CONTACT_EMAIL: "contact-address",
          LEGAL_PROCESSORS: "Example Processors",
          LEGAL_TRANSFER_LOCATIONS: "Example Region",
          LEGAL_EFFECTIVE_DATE: "2026-01-01",
        }} /> }], { initialEntries: ["/"] });
    const html = renderToStaticMarkup(<RouterProvider router={router} />);
    expect(html).toContain("/privacy");
    expect(html).not.toContain("/terms");
  });
});
