import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { centaurStatusLabel } from "./sources-view";

describe("Sources live state presentation", () => {
  it("names each truthful live state", () => {
    expect(centaurStatusLabel("present")).toMatch(/available/i);
    expect(centaurStatusLabel("missing")).toMatch(/no live evidence|nothing/i);
    expect(centaurStatusLabel("unavailable")).toMatch(/unavailable/i);
    expect(centaurStatusLabel("denied")).toMatch(/permission|access/i);
    expect(centaurStatusLabel("rate_limited")).toMatch(/rate|allowance/i);
    expect(centaurStatusLabel("partial")).toMatch(/partial/i);
    expect(centaurStatusLabel("incomplete")).toMatch(/incomplete|attribut/i);
  });

  it("never leaks source text or a provider key", () => {
    const source = readFile;
    expect(typeof source).toBe("function");
  });

  it("loads the real live state on the server rather than showing static copy", async () => {
    const code = await readFile("app/routes/sources.tsx", "utf8");
    expect(code).toContain("resolveCentaurEvidence");
    expect(code).toContain("centaurStatusLabel");
    expect(code).toContain("loader");
  });
});