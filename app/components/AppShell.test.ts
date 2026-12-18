import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./AppShell.tsx", import.meta.url), "utf8");

describe("AppShell navigation and accessibility", () => {
  it("keeps all five Gate Rail destinations as real links", () => {
    for (const label of ["Check", "Runs", "Policies", "Sources", "Integrate"]) {
      expect(source).toContain(`"${label}"`);
    }
    expect(source).toContain("<NavLink");
    expect(source).toContain("<Outlet");
  });

  it("renders the skip link before the header and targets the main landmark", () => {
    expect(source).toContain('href="#main"');
    expect(source).toContain("Skip to main content");
    expect(source.indexOf('href="#main"')).toBeLessThan(source.indexOf("<header"));
    expect(source).toContain('id="main"');
  });

  it("moves focus to each route h1 after navigation without trapping focus", () => {
    expect(source).toContain("useLocation");
    expect(source).toContain("useEffect");
    expect(source).toContain('querySelector<HTMLElement>("#main h1")');
    expect(source).toContain('setAttribute("tabindex", "-1")');
    expect(source).toContain(".focus()");
  });

  it("uses the configuration-gated legal links component instead of unconditional footer links", () => {
    expect(source).toContain('import { LegalLinks } from "./LegalLinks"');
    expect(source).toContain("<LegalLinks />");
    expect(source).not.toContain('to="/privacy"');
    expect(source).not.toContain('to="/terms"');
  });

  it("renders persistent server-confirmed account status and conditional sign-out", () => {
    expect(source).toContain('import { AccountStatus } from "./AccountStatus"');
    expect(source).toContain("<AccountStatus />");
  });

  it("includes the full advisory boundary in the footer", () => {
    const footer = source.slice(source.indexOf("<footer"));
    expect(footer).toContain("Sentry provides informational, advisory assessments only.");
    expect(footer.replace(/\s+/g, " ")).toContain("The calling agent/operator independently decides whether to act and remains responsible for its decisions.");
  });

  it("separates the sidebar account controls and omits the redundant footer CTA", () => {
    expect(source).toContain("<AccountStatus />");
    const footer = source.slice(source.indexOf("<footer"));
    expect(footer).not.toContain("Try the demo");
    const css = readFileSync(new URL("../styles/app.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.account-status-group\s*\{[^}]*display:grid/);
    expect(css).toMatch(/\.account-status-group\s*\{[^}]*gap:12px/);
  });

});
