import { describe, expect, it } from "vitest";
import { buildAgentRequestBody, buildIntegrationExample, buildIntegrationResponseExample } from "./integration-helpers";

describe("Integrate shared contract examples", () => {
  it("shows the ownerId returned by the agent evaluation endpoint", () => {
    const example = JSON.parse(buildIntegrationResponseExample()) as Record<string, unknown>;

    expect(example.ownerId).toBe("<OWNER_ID>");
  });

describe("Integrate request contract", () => {
  it("requires and includes a unique requestId for every non-executing UI test", () => {
    expect(buildAgentRequestBody("policy-1", "request-1").requestId).toBe("request-1");
    expect(() => buildAgentRequestBody("policy-1", "")).toThrow();
    const example = buildIntegrationExample("policy-1", "request-2");
    expect(example).toContain('"requestId":"request-2"');
  });
});

});
