import { describe, expect, it } from "vitest";

describe("pair candidates route contract", () => {
  it("keeps importer gated and never exposes provider metrics", async () => {
    const source = await import("node:fs/promises").then(fs => fs.readFile("app/routes/api.pair-candidates.ts", "utf8"));
    expect(source).toContain("COINGECKO_IMPORTER_ENABLED");
    expect(source).toContain("COINGECKO_TERMS_ACCEPTED");
    expect(source).toContain("ownerIdFromSession");
    expect(source).toContain("status: 409");
    expect(source).not.toContain("price");
    expect(source).not.toContain("volume");
  });
});
