import { describe, expect, it } from "vitest";
import { parseApprovedExchanges, selectApprovedExchanges, importPairCandidates } from "./pair-importer";

describe("approved exchange allowlist", () => {
  it("parses a comma-separated allowlist", () => {
    expect(parseApprovedExchanges("binance, kraken , coinbase")).toEqual(["binance", "kraken", "coinbase"]);
  });

  it("returns an empty list when the allowlist is not configured", () => {
    expect(parseApprovedExchanges(undefined)).toEqual([]);
    expect(parseApprovedExchanges("")).toEqual([]);
  });

  it("keeps only exchanges that exist in the provider list", () => {
    const result = selectApprovedExchanges(["binance", "kraken"], [{ id: "binance" }, { id: "unknown" }]);
    expect(result).toEqual(["binance"]);
  });

  it("never treats an empty allowlist as permission to scan every exchange", () => {
    expect(selectApprovedExchanges([], [{ id: "binance" }, { id: "kraken" }])).toEqual([]);
  });
});

describe("importer run", () => {
  it("reads every page of an approved exchange and stores the candidates durably", async () => {
    const calls: Array<{ exchangeId: string; page: number }> = [];
    const stored: Array<{ symbol: string; exchangeId: string }> = [];
    const result = await importPairCandidates({
      approvedExchanges: ["binance"],
      fetchExchangeTickers: async (exchangeId, options) => {
        calls.push({ exchangeId, page: options.page });
        if (options.page === 1) {
          return Array.from({ length: 100 }, (_, index) => ({
            base: "A" + index, target: "USD", market: { identifier: exchangeId, type: "spot" },
          }));
        }
        return [{ base: "ZZZ", target: "USD", market: { identifier: exchangeId, type: "spot" } }];
      },
      store: {
        upsert: async candidate => { stored.push({ symbol: candidate.symbol, exchangeId: candidate.exchangeId }); },
      },
    });
    expect(calls.map(call => call.page)).toEqual([1, 2]);
    expect(result.pagesRead).toBe(2);
    expect(result.stored).toBe(101);
    expect(stored).toHaveLength(101);
  });

  it("stops at the page cap instead of reading forever", async () => {
    let pages = 0;
    const result = await importPairCandidates({
      approvedExchanges: ["binance"],
      maxPages: 3,
      fetchExchangeTickers: async () => {
        pages += 1;
        return Array.from({ length: 100 }, (_, index) => ({ base: "B" + index, target: "USD", market: { identifier: "binance", type: "spot" } }));
      },
      store: { upsert: async () => {} },
    });
    expect(pages).toBe(3);
    expect(result.truncated).toBe(true);
  });

  it("keeps only spot, non-stale, non-anomalous pairs", async () => {
    const stored: string[] = [];
    await importPairCandidates({
      approvedExchanges: ["binance"],
      fetchExchangeTickers: async () => [
        { base: "BTC", target: "USD", market: { identifier: "binance", type: "spot" } },
        { base: "STALE", target: "USD", market: { identifier: "binance", type: "spot" }, is_stale: true },
        { base: "DERIV", target: "USD", market: { identifier: "binance", type: "derivative" } },
      ],
      store: { upsert: async candidate => { stored.push(candidate.symbol); } },
    });
    expect(stored).toEqual(["BTC/USD"]);
  });
});
