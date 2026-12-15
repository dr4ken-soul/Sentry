import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("reduced-motion pressed state", () => {
  it("neutralizes positional button transforms when reduced motion is requested", async () => {
    const css = await readFile("app/styles/app.css", "utf8");
    const reducedMotion = css.slice(css.indexOf("@media (prefers-reduced-motion:reduce)"));

    expect(reducedMotion).toMatch(/\.btn:active[^{]*\{[^}]*transform:none/);
  });
});
