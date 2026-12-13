import { describe, expect, it } from "vitest";
import { action as evaluateAction } from "./api.v1.evaluate";
import { loader as policiesLoader } from "./api.policies";
import { loader as runsLoader } from "./api.runs";
import { loader as agentsLoader } from "./api.agents";

const request = (path: string, init?: RequestInit) => new Request(`http://localhost${path}`, init);

describe("authenticated API boundaries", () => {
  it("rejects an invalid agent bearer credential", async () => {
    const response = await evaluateAction({ request: request("/api/v1/evaluate", { method:"POST", headers:{authorization:"Bearer invalid", "content-type":"application/json"}, body:JSON.stringify({}) }) } as never);
    expect(response.status).toBe(401);
  });

  it("ignores forged owner headers on account APIs", async () => {
    for (const loader of [policiesLoader, runsLoader, agentsLoader]) {
      const response = await loader({ request: request("/api/policies", { headers:{"x-sentry-owner":"fake"} }) } as never);
      expect(response.status).toBe(401);
    }
  });
});
