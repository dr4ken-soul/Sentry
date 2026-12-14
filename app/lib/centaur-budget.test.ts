import { describe, expect, it } from "vitest";
import { DEFAULT_MAX_PAGES } from "./centaur";
import { CentaurClient } from "./centaur-client";

describe("Centaur page budget", () => {
  it("defaults to a budget that stays inside the documented hourly allowance", () => {
    // Centaur allows 1000 requests per key per rolling hour.
    expect(DEFAULT_MAX_PAGES).toBeGreaterThan(5);
    expect(DEFAULT_MAX_PAGES).toBeLessThanOrEqual(100);
  });

  it("reads many pages before reporting the read as truncated", async () => {
    let pages = 0;
    const client = new CentaurClient({
      apiKey: "k",
      fetchImpl: async () => {
        pages += 1;
        return new Response(JSON.stringify({
          success: true,
          data: { results: [{ id: `e${pages}` }], meta: { hasMore: true, nextCursor: `c${pages}` } },
        }), { status: 200 });
      },
    });
    const result = await client.listAllEvents({}, { maxPages: DEFAULT_MAX_PAGES });
    expect(pages).toBe(DEFAULT_MAX_PAGES);
    expect(result.truncated).toBe(true);
  });
});
