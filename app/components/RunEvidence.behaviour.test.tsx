import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { RunEvidence } from "./RunEvidence";

describe("RunEvidence originating-run navigation", () => {
  it("renders an in-app evidence-ledger link carrying both source and run ids", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <RunEvidence
          runId="run-42"
          pair="BTC/USD"
          result={{
            evidence: [{ sourceType: "CentaurMessage", sourceId: "message-7", url: "https://x.test/7" }],
          }}
        />
      </MemoryRouter>,
    );

    expect(html).toContain("Open evidence ledger");
    // The rendered HTML escapes the ampersands as entities; a browser parses them back.
    expect(html).toContain('href="/sources?source=message-7&amp;run=run-42&amp;pair=BTC%2FUSD"');
  });

  it("does not create an originating-run link when no run id is known", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <RunEvidence result={{ evidence: [{ sourceType: "CentaurMessage", sourceId: "message-7" }] }} />
      </MemoryRouter>,
    );

    expect(html).not.toContain("Open evidence ledger");
  });
});
