import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { deriveLiveCentaurState } from "~/components/landing/live-state";

const completeEnv = {
  CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
  OPERATOR_LEGAL_NAME: "Example Operator Ltd",
  PRIVACY_CONTACT_EMAIL: "privacy@example.com",
  OPERATOR_LEGAL_ADDRESS: "1 Example Street",
  CENTAUR_API_KEY: "configured-key",
  CENTAUR_LIVE_ENABLED: "true",
};

describe("landing live Centaur branch", () => {
  it("keeps live mode unavailable with the configured HOLD fallback until every server gate is confirmed", () => {
    const state = deriveLiveCentaurState({});
    expect(state.available).toBe(false);
    expect(state.status).toBe("unavailable");
    expect(state.fallback).toBe("HOLD");
    expect(state.verdict).toBeUndefined();
    expect(state.missing).toEqual(
      expect.arrayContaining(["access and terms confirmation", "API credentials", "live enablement"]),
    );
  });

  it("reports each missing operator gate without claiming live access", () => {
    const state = deriveLiveCentaurState({
      CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
      PRIVACY_CONTACT_EMAIL: "privacy@example.com",
  OPERATOR_LEGAL_ADDRESS: "1 Example Street",
    });
    expect(state.available).toBe(false);
    expect(state.status).toBe("unavailable");
    expect(state.missing).toEqual(expect.arrayContaining(["API credentials", "live enablement"]));
    expect(state.verdict).toBeUndefined();
  });

  it("enables the live branch only after access, terms, credentials, and enablement are confirmed", () => {
    const state = deriveLiveCentaurState(completeEnv);
    expect(state.available).toBe(true);
    expect(state.status).toBe("available");
    expect(state.missing).toEqual([]);
    expect(state.verdict).toBeUndefined();
  });
});

describe("landing reading order and disclosure", () => {
  it("keeps sample and live branches separate and never labels a fallback as a live verdict", async () => {
    const source = await readFile("app/routes/home.tsx", "utf8");
    expect(source).toContain("SAMPLE DATA");
    expect(source).toContain("LIVE CENTAUR");
    expect(source).toContain("deriveLiveCentaurState");
    expect(source).toContain("Configured fallback");
  });

  it("renders the required distinct sections in the specified order with one h1", async () => {
    const source = await readFile("app/routes/home.tsx", "utf8");
    const headings = [
      "Check the trade before your agent does.",
      "Evidence and provenance",
      "How the gate works",
      "Advisory and security boundary",
      "Review the next trade",
    ];
    const positions = headings.map((heading) => source.indexOf(heading));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(source.match(/<h1\b/g)).toHaveLength(1);
  });

  it("includes the full approved advisory boundary disclosure", async () => {
    const source = await readFile("app/routes/home.tsx", "utf8");
    expect(source).toContain(
      "Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. Assessments depend on the submitted information, configured policy, available source data, and its freshness; results may be incomplete, delayed, or unavailable. The calling agent/operator independently decides whether to act and remains responsible for its decisions.",
    );
  });
});
