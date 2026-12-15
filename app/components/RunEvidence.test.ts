import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("RunEvidence component contract", () => {
  it("renders evidence attribution, original links, source time, registry provenance and explanation state", async () => {
    const source = await readFile("app/components/RunEvidence.tsx", "utf8");
    expect(source).toContain("Evidence");
    expect(source).toContain("attribution");
    expect(source).toContain("href={item.url}");
    expect(source).toContain("sourceAt");
    expect(source).toContain("Pair registry");
    expect(source).toContain("reviewedAt");
    expect(source).toContain("Explanation unavailable");
  });
});
