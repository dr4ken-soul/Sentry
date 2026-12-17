import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { PoliciesView, policyWizardReducer } from "./policies";

/**
 * Policies is a route component, so it is rendered inside a data router.
 */
function renderPolicies(initialBuilderStep?: number): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <PoliciesView initialBuilderStep={initialBuilderStep} />
    </MemoryRouter>,
  );
}

describe("Policies guided builder", () => {
  it("starts creation at step one and only shows the policy identity fields", () => {
    const html = renderPolicies();

    expect(html).toContain("Guided builder · Step 1 of 3");
    expect(html).toContain("Next: select rules");
    expect(html.match(/Next: select rules/g)).toHaveLength(1);
    expect(html).not.toContain("Selected rule");
    expect(html).not.toContain("Create policy");
  });

  it("moves forward and backward through the real wizard steps", () => {
    const step1 = policyWizardReducer(1, { type: "next" });
    expect(step1).toBe(2);
    expect(policyWizardReducer(step1, { type: "next" })).toBe(3);
    expect(policyWizardReducer(3, { type: "back" })).toBe(2);
    expect(policyWizardReducer(1, { type: "back" })).toBe(1);
  });

  it("renders review and save controls at the final creation step", () => {
    const html = renderPolicies(3);

    expect(html).toContain("Guided builder · Step 3 of 3");
    expect(html).toContain("Create policy");
    expect(html).toContain("Back: configure rules");
  });
});
