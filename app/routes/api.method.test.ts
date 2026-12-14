import { describe, expect, it } from "vitest";
import { loader as checksLoader } from "./api.checks";
import { loader as sampleLoader } from "./api.checks.sample";
import { loader as liveLoader } from "./api.checks.live";
import { loader as evaluateLoader } from "./api.v1.evaluate";
import { loader as accountLoader } from "./api.account";

const get = (path: string) => new Request(`http://localhost${path}`);

describe("method handling on action-only API routes", () => {
  it("answers GET with 405 and a JSON error instead of a router failure", async () => {
    const cases: Array<[loader: unknown, allow: string]> = [
      [checksLoader, "POST"],
      [sampleLoader, "POST"],
      [liveLoader, "POST"],
      [evaluateLoader, "POST"],
      [accountLoader, "DELETE"],
    ];
    for (const [loader, allow] of cases) {
      const response = await (loader as (args: unknown) => Promise<Response>)({ request: get("/api/checks"), params: {} });
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe(allow);
      await expect(response.json()).resolves.toMatchObject({ error: expect.any(String) });
    }
  });
});
