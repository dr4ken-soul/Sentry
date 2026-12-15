import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./Verdict.tsx", import.meta.url), "utf8");

describe("Verdict non-color cues", () => {
  it("renders a distinct decorative shape cue with each written verdict", () => {
    expect(source).toContain("verdict-cue");
    expect(source).toContain('aria-hidden="true"');
    for (const cue of ["allow", "hold", "block"]) {
      expect(source).toContain(`cue-${cue}`);
    }
  });

  it("keeps the written outcome label", () => {
    expect(source).toContain("{result.verdict}");
  });
});
