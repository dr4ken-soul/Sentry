import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import RunDetail, { RunDetailView } from "./runs.$runId";

const run = {
  id: "run-9",
  createdAt: "2026-12-15T10:00:00.000Z",
  result: {
    verdict: "HOLD",
    checks: [{ checkId: "PAIR_ALLOWLIST", outcome: "unknown", reason: "not allowlisted" }],
    evidence: [{ sourceType: "CentaurMessage", sourceId: "message-2" }],
  },
};

describe("Runs distinct detail route", () => {
  it("renders the verdict, evidence and a back-to-list link", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/runs/run-9?q=btc&verdict=HOLD"]}>
        <RunDetailView run={run} listSearch="q=btc&verdict=HOLD" />
      </MemoryRouter>,
    );

    expect(html).toContain("HOLD");
    expect(html).toContain("message-2");
    expect(html).toContain("Back to list");
    // The rendered HTML escapes the ampersand as an HTML entity; a browser parses it back.
    expect(html).toContain('href="/runs?q=btc&amp;verdict=HOLD"');
  });

  it("exports the route component used for /runs/:runId", () => {
    expect(typeof RunDetail).toBe("function");
  });
});
