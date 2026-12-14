import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("audited UI contracts", () => {
  it("keeps anonymous check state in sessionStorage with request guards", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).toContain("sessionStorage");
    expect(source).not.toContain("localStorage");
    expect(source).toContain("requestId");
    expect(source).toContain("pending");
  });

  it("renders the supplied hero without crop, gradient or recolor", async () => {
    const css = await readFile("app/styles/app.css", "utf8");
    expect(css).not.toContain("url('/assets/hero-image.jpg') center/cover");
    expect(css).not.toMatch(/hero-bg[^}]*linear-gradient/);
    expect(css).toContain("object-fit:contain");
    expect(css).toContain("aspect-ratio:16/9");
  });

  it("renders one Gate Trace with a reduced-motion static equivalent", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).toContain("gate-trace");
    expect(source).toContain("matchMedia");
  });
});
