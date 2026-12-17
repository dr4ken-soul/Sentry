import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./app.css", import.meta.url), "utf8");
const compact = css.replace(/\s+/g, "");

describe("Clearance CSS", () => {
  it("contains the exact spec tokens and keeps legacy spacing aliases", () => {
    const tokens = [
      "--canvas:#F4F6F8", "--surface:#FFFFFF", "--surface-secondary:#EAF0F4",
      "--text-primary:#14202B", "--text-secondary:#4B5A68", "--border:#D4DDE5",
      "--action-primary:#315BEA", "--verdict-allow:#166534", "--verdict-hold:#8A5200",
      "--verdict-block:#B42318", "--radius-small:6px", "--space-1:4px", "--space-2:8px",
      "--space-3:12px", "--space-4:16px", "--space-5:24px", "--space-6:32px",
      "--content-max:1280px", '--font-sans:system-ui,-apple-system,BlinkMacSystemFont,"SegoeUI",sans-serif',
      "--font-data:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
      "--duration-fast:120ms", "--duration-base:160ms", "--duration-page:120ms",
      "--ease-out:cubic-bezier(.16,1,.3,1)", "--layer-content:0", "--layer-navigation:20",
      "--layer-popover:40", "--layer-modal-backdrop:60", "--layer-dialog:70", "--layer-status:80",
    ];
    for (const token of tokens) expect(compact).toContain(token);
    for (let i = 1; i <= 6; i += 1) expect(compact).toContain(`--s${i}:var(--space-${i})`);
  });

  it("implements the exact button, status, and data-value recipes", () => {
    expect(compact).toContain("font:60014px/1.2var(--font-sans)");
    expect(compact).toMatch(/\.status\{[^}]*display:inline-flex;[^}]*align-items:center;[^}]*gap:8px;[^}]*min-height:28px;[^}]*padding:4px8px;[^}]*border:1pxsolidcurrentColor;[^}]*border-radius:4px;[^}]*font:60012px\/1\.2var\(--font-data\);[^}]*letter-spacing:\.04em/);
    expect(compact).toMatch(/\.mono\{[^}]*font-family:var\(--font-data\);[^}]*font-variant-numeric:tabular-nums;[^}]*overflow-wrap:anywhere/);
  });

  it("uses explicit 480px and 768px responsive gutters", () => {
    expect(compact).toContain("@media(min-width:480px)");
    expect(compact).toContain("@media(min-width:768px)");
    expect(compact).toContain("calc(100%-40px)");
    expect(compact).toContain("calc(100%-48px)");
    expect(compact).toContain("calc(100%-64px)");
  });

  it("provides a desktop vertical spine and a compact mobile strip", () => {
    expect(compact).toContain("@media(min-width:1024px)");
    expect(compact).toMatch(/@media\(min-width:1024px\)\{.*\.rail-inner\{[^}]*flex-direction:column/);
    expect(compact).toMatch(/@media\(min-width:1024px\)\{.*\.nav\{[^}]*flex-direction:column/);
    expect(compact).toMatch(/\.nava\.active\{[^}]*font-weight:800/);
  });

  it("provides the required restrained transition and route motion system", () => {
    expect(compact).toContain("transition:opacityvar(--duration-page)var(--ease-out)");
    expect(compact).toContain("var(--duration-fast)");
    expect(compact).toContain("var(--duration-base)");
    expect(compact).toContain("@media(prefers-reduced-motion:reduce)");
  });

  it("visually hides the skip link until it is focused", () => {
    expect(compact).toMatch(/\.skip-link\{[^}]*position:absolute/);
    expect(compact).toMatch(/\.skip-link\{[^}]*clip/);
    expect(compact).toMatch(/\.skip-link:focus\{[^}]*clip:auto/);
  });

  it("uses the supplied hero asset as-is", () => {
    expect(css).toContain("/assets/hero-image.jpg");
    expect(css).toContain("object-fit:contain");
    expect(css).not.toContain("background-size:cover");
  });
  it("defines a shared vertical rhythm for panels, forms, fields, actions, notices, and workflow steps", () => {
    expect(compact).toMatch(/\.panel\{[^}]*padding:var\(--space-5\)/);
    expect(compact).toMatch(/\.panel\{[^}]*gap:var\(--space-5\)/);
    expect(compact).toMatch(/\.form-grid\{[^}]*gap:var\(--space-4\)/);
    expect(compact).toMatch(/\.field\{[^}]*gap:var\(--space-2\)/);
    expect(compact).toMatch(/\.form-stack\{[^}]*gap:var\(--space-5\)/);
    expect(compact).toMatch(/\.action-row\{[^}]*gap:var\(--space-3\)/);
    expect(compact).toMatch(/\.workflow-step\{[^}]*gap:var\(--space-4\)/);
    expect(compact).toMatch(/\.notice\{[^}]*padding:var\(--space-4\)/);
    expect(compact).toMatch(/\.page-head\{[^}]*gap:var\(--space-4\)/);
  });

});
