import { describe, expect, it, vi } from "vitest";
import {
  CoinGeckoAuthError,
  CoinGeckoClient,
  CoinGeckoPlanError,
  CoinGeckoRateLimitError,
  CoinGeckoRequestError,
  CoinGeckoTransientError,
} from "./coingecko-client";

const ok = (body: unknown, status = 200, headers: HeadersInit = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

describe("CoinGeckoClient", () => {
  it("selects base URL and auth header without putting the key in the URL", async () => {
    const fetchImpl = vi.fn(async (url: URL | RequestInfo, init?: RequestInit) => {
      expect(String(url)).toBe("https://api.coingecko.com/api/v3/ping");
      expect(new Headers(init?.headers).get("x-cg-demo-api-key")).toBe("demo-secret");
      expect(String(url)).not.toContain("demo-secret");
      return ok({ gecko_says_hello: true });
    });
    const client = new CoinGeckoClient({ apiKey: "demo-secret", pro: false, fetchImpl });
    await client.ping();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("uses the Pro base URL and Pro header", async () => {
    const fetchImpl = vi.fn(async (url: URL | RequestInfo, init?: RequestInit) => {
      expect(String(url)).toBe("https://pro-api.coingecko.com/api/v3/ping");
      expect(new Headers(init?.headers).get("x-cg-pro-api-key")).toBe("pro-secret");
      return ok({ gecko_says_hello: true });
    });
    await new CoinGeckoClient({ apiKey: "pro-secret", pro: true, fetchImpl }).ping();
  });

  it.each([
    [401, { status: { error_code: 10002, error_message: "missing" } }, CoinGeckoAuthError],
    [403, { status: { error_code: 10005, error_message: "plan" } }, CoinGeckoPlanError],
    [429, { error: "quota" }, CoinGeckoRateLimitError],
    [400, { error: { status: { error_code: 10014, error_message: "bad" } } }, CoinGeckoRequestError],
  ])("classifies HTTP %s", async (status, body, type) => {
    const client = new CoinGeckoClient({ apiKey: "key", pro: false, fetchImpl: async () => ok(body, status) });
    await expect(client.ping()).rejects.toBeInstanceOf(type);
  });

  it("retries transient errors but does not retry auth, plan, or rate limit errors", async () => {
    const transient = vi.fn(async () => ok({}, 500));
    await expect(new CoinGeckoClient({ apiKey: "key", pro: false, fetchImpl: transient }).ping()).rejects.toBeInstanceOf(CoinGeckoTransientError);
    expect(transient).toHaveBeenCalledTimes(3);
    const permanent = vi.fn(async () => ok({}, 401));
    await expect(new CoinGeckoClient({ apiKey: "key", pro: false, fetchImpl: permanent }).ping()).rejects.toBeInstanceOf(CoinGeckoAuthError);
    expect(permanent).toHaveBeenCalledTimes(1);
    const limited = vi.fn(async () => ok({}, 429));
    await expect(new CoinGeckoClient({ apiKey: "key", pro: false, fetchImpl: limited }).ping()).rejects.toBeInstanceOf(CoinGeckoRateLimitError);
    expect(limited).toHaveBeenCalledTimes(1);
  });

  it("paginates exchange tickers and stops on a short page", async () => {
    const calls: string[] = [];
    const fetchImpl = vi.fn(async (url: URL | RequestInfo) => {
      calls.push(String(url));
      const page = new URL(String(url)).searchParams.get("page");
      return page === "1" ? ok({ name: "Exchange", tickers: Array.from({ length: 100 }, () => ({ base: "BTC", target: "USD", market: { identifier: "binance", type: "spot" } })) }) : ok({ name: "Exchange", tickers: [] });
    });
    const result = await new CoinGeckoClient({ apiKey: "key", pro: false, fetchImpl }).listExchangeTickers("binance", { page: 1 });
    expect(result.tickers).toHaveLength(100);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toContain("order=base_target");
  });

  it("honors the maximum page cap", async () => {
    const fetchImpl = vi.fn(async () => ok({ name: "Exchange", tickers: Array.from({ length: 100 }, () => ({ base: "BTC", target: "USD", market: { identifier: "binance", type: "spot" } })) }));
    const result = await new CoinGeckoClient({ apiKey: "key", pro: false, fetchImpl }).listExchangeTickers("binance", { page: 1, maxPages: 2 });
    expect(result.tickers).toHaveLength(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
