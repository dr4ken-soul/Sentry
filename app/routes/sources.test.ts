import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("Sources provenance separation", () => {
  it("shows Sentry pair-registry provenance as configuration data with version and review status", async () => {
    const source = await readFile("app/routes/sources.tsx", "utf8");
    expect(source).toContain("CONFIGURATION");
    expect(source).toContain("Pair-registry version");
    expect(source).toContain("Review status");
    expect(source).not.toMatch(/Pair-registry version[\s\S]{0,120}Trade evidence/i);
  });

  it("separately labels and attributes CoinGecko candidate sources with a link and safety disclaimer", async () => {
    const source = await readFile("app/routes/sources.tsx", "utf8");
    expect(source).toContain("CANDIDATE SOURCE");
    expect(source).toContain("CoinGecko");
    expect(source).toContain("https://www.coingecko.com/");
    expect(source).toMatch(/not proof of venue availability or trade safety/i);
  });

  it("provides a selectable URL-addressable source list/detail with sanitized permitted content", async () => {
    const source = await readFile("app/routes/sources.tsx", "utf8");
    expect(source).toContain("useSearchParams");
    expect(source).toContain('searchParams.get("source")');
    expect(source).toContain("sanitizeCentaurText");
    expect(source).toContain("references");
    expect(source).toContain("Original source");
    expect(source).toContain("Back to list");
  });

  it("distinguishes the operator enablement switch from the full live access gate", async () => {
    const source = await readFile("app/routes/sources.tsx", "utf8");
    expect(source).toContain("Live mode:");
    expect(source).toContain("Live access:");
    expect(source).toContain("liveModeEnabled");
  });
});
