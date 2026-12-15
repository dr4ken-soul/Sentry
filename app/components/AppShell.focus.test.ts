import { describe, expect, it } from "vitest";
import { focusTargetForNavigation } from "./AppShell";

describe("route focus management", () => {
  it("selects the selected detail heading for same-route query navigation", () => {
    expect(focusTargetForNavigation("/runs", "/runs?run=abc")).toBe("#main [aria-label='Run detail'] h2");
    expect(focusTargetForNavigation("/sources", "/sources?source=ref-1")).toBe("#main [aria-label='Source detail'] h2");
  });

  it("keeps focus on the route heading for filters that do not open a detail", () => {
    expect(focusTargetForNavigation("/runs", "/runs?q=BTC")).toBe("#main h1");
  });

  it("selects the route heading for pathname navigation", () => {
    expect(focusTargetForNavigation("/runs", "/check")).toBe("#main h1");
  });
});
