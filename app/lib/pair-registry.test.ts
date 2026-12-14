import { describe, expect, it } from "vitest";
import { projectTickersToCandidates, isExpired, InMemoryPairRegistryStore } from "./pair-registry";

describe("pair registry projection", () => {
  it("keeps only identity and observation fields", () => {
    const result = projectTickersToCandidates([{ base: "btc", target: "usd", market: { identifier: "binance", type: "spot" }, last_traded_at: 1700000000, last: 1, volume: 2, logo: "x", trust_score: "high" } as never]);
    expect(result).toEqual([{ symbol: "BTC/USD", exchangeId: "binance", observedAt: new Date(1700000000).toISOString(), fetchedAt: expect.any(String), status: "pending", source: "coingecko" }]);
    expect(result[0]).not.toHaveProperty("last");
    expect(result[0]).not.toHaveProperty("volume");
    expect(result[0]).not.toHaveProperty("logo");
  });

  it("filters stale, anomalous, and non-spot tickers", () => {
    const result = projectTickersToCandidates([
      { base: "BTC", target: "USD", market: { identifier: "a", type: "spot" }, is_stale: true },
      { base: "BTC", target: "USD", market: { identifier: "a", type: "spot" }, is_anomaly: true },
      { base: "BTC", target: "USD", market: { identifier: "a", type: "derivative" } },
    ]);
    expect(result).toHaveLength(0);
  });

  it("expires candidates after the default 24 hours", () => {
    const candidate = { symbol: "BTC/USD", exchangeId: "a", fetchedAt: new Date(0).toISOString(), status: "pending" as const, source: "coingecko" as const };
    expect(isExpired(candidate, 24 * 60 * 60 * 1000 - 1)).toBe(false);
    expect(isExpired(candidate, 24 * 60 * 60 * 1000 + 1)).toBe(true);
  });

  it("stores approvals and rejections", async () => {
    const store = new InMemoryPairRegistryStore();
    store.upsertPending({ symbol: "BTC/USD", exchangeId: "binance", fetchedAt: new Date().toISOString(), status: "pending", source: "coingecko" });
    await store.approve("BTC/USD", "binance");
    expect(await store.listPending()).toHaveLength(0);
    expect((await store.listApproved())[0].status).toBe("approved");
  });
});
