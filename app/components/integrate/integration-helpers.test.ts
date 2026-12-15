import { describe, expect, it } from "vitest";
import { buildIntegrationResponseExample } from "./integration-helpers";

describe("Integrate shared contract examples", () => {
  it("shows the ownerId returned by the agent evaluation endpoint", () => {
    const example = JSON.parse(buildIntegrationResponseExample()) as Record<string, unknown>;

    expect(example.ownerId).toBe("<OWNER_ID>");
  });
});
