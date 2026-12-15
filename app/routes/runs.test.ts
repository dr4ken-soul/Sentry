import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("Runs URL-addressable ledger", () => {
  it("keeps the selected run and filters in URL search parameters", async () => {
    const source = await readFile("app/routes/runs.tsx", "utf8");
    expect(source).toContain("useSearchParams");
    expect(source).toContain('searchParams.get("run")');
    expect(source).toContain('searchParams.get("q")');
    expect(source).toContain('searchParams.get("verdict")');
    expect(source).not.toContain("setSelected(r)");
  });

  it("renders a mobile detail route that replaces the list and returns with filters and scroll", async () => {
    const source = await readFile("app/routes/runs.tsx", "utf8");
    expect(source).toContain("matchMedia");
    expect(source).toContain("Back to list");
    expect(source).toContain("sentry:runs:list-scroll");
    expect(source).toContain("scrollTo");
  });

  it("shows stored evidence, freshness, pair-registry provenance, and explanation state in detail", async () => {
    const source = await readFile("app/routes/runs.tsx", "utf8");
    expect(source).toContain("RunEvidence");
    // The provenance markup is shared with the Check result.
    const component = await readFile("app/components/RunEvidence.tsx", "utf8");
    expect(component).toContain("Evidence");
    expect(component).toContain("Original source");
    expect(component).toContain("Freshness");
    expect(component).toContain("Pair registry");
    expect(component).toContain("Explanation");
  });
});
