import { describe, expect, it } from "vitest";

describe("account evaluation route contract", () => {
  it("has a server route that evaluates intent and never accepts a caller result", async () => {
    const source = await import("node:fs/promises").then(fs => fs.readFile("app/routes/api.checks.ts", "utf8"));
    expect(source).toContain("evaluate(");
    expect(source).toContain("createPendingRun(");
    expect(source).not.toContain("body.result");
    expect(source).toContain("parseIntent");
  });
});
