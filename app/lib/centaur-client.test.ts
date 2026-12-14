import { describe, expect, it } from "vitest";
import {
  CentaurClient,
  CentaurError,
  CENTAUR_BASE_URL,
  buildEvidenceQuery,
  parseCentaurEnvelope,
} from "./centaur-client";

const jsonResponse = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

describe("Centaur client", () => {
  it("uses the documented v2 base URL", () => {
    expect(CENTAUR_BASE_URL).toBe("https://api.centaur.io/v2");
  });

  it("authenticates with the documented x-api-key header", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const client = new CentaurClient({
      apiKey: "test-key",
      fetchImpl: async (input, init) => {
        calls.push({ url: String(input), init: init ?? {} });
        return jsonResponse({ success: true, data: { results: [], meta: { hasMore: false, nextCursor: null } } });
      },
    });
    await client.listEvents({ assetRefs: ["BTC"] });
    const headers = new Headers(calls[0].init.headers);
    expect(headers.get("x-api-key")).toBe("test-key");
    expect(headers.get("authorization")).toBeNull();
    expect(calls[0].url).toContain("https://api.centaur.io/v2/events");
  });

  it("maps documented error codes to typed states", async () => {
    const client = new CentaurClient({
      apiKey: "k",
      fetchImpl: async () => jsonResponse({ success: false, error: { code: "RATE_LIMITED", message: "slow down" } }, 429),
    });
    await expect(client.listEvents({})).rejects.toMatchObject({ state: "rate_limited" });
  });

  it("treats 401 as denied and 403 as denied", async () => {
    const unauthorized = new CentaurClient({ apiKey: "k", fetchImpl: async () => jsonResponse({ success: false, error: { code: "UNAUTHORIZED" } }, 401) });
    await expect(unauthorized.listEvents({})).rejects.toMatchObject({ state: "denied" });
    const forbidden = new CentaurClient({ apiKey: "k", fetchImpl: async () => jsonResponse({ success: false, error: { code: "FORBIDDEN" } }, 403) });
    await expect(forbidden.listEvents({})).rejects.toMatchObject({ state: "denied" });
  });

  it("classifies 5xx as unavailable and 422 as invalid", async () => {
    const down = new CentaurClient({ apiKey: "k", fetchImpl: async () => jsonResponse({ success: false, error: { code: "AUTHENTICATION_UNAVAILABLE" } }, 503) });
    await expect(down.listEvents({})).rejects.toMatchObject({ state: "unavailable" });
    const invalid = new CentaurClient({ apiKey: "k", fetchImpl: async () => jsonResponse({ success: false, error: { code: "VALIDATION_ERROR" } }, 422) });
    await expect(invalid.listEvents({})).rejects.toMatchObject({ state: "invalid_request" });
  });

  it("parses the documented success envelope", () => {
    const parsed = parseCentaurEnvelope({
      success: true,
      data: { results: [{ id: "e1" }], meta: { hasMore: true, nextCursor: "abc" } },
    });
    expect(parsed.results).toHaveLength(1);
    expect(parsed.meta?.hasMore).toBe(true);
    expect(parsed.meta?.nextCursor).toBe("abc");
  });

  it("paginates with the documented cursor until hasMore is false", async () => {
    const pages = [
      jsonResponse({ success: true, data: { results: [{ id: "1" }], meta: { hasMore: true, nextCursor: "c1" } } }),
      jsonResponse({ success: true, data: { results: [{ id: "2" }], meta: { hasMore: false, nextCursor: null } } }),
    ];
    let index = 0;
    const urls: string[] = [];
    const client = new CentaurClient({
      apiKey: "k",
      fetchImpl: async input => {
        urls.push(String(input));
        return pages[index++] ?? pages[1];
      },
    });
    const result = await client.listAllEvents({ assetRefs: ["BTC"] }, { maxPages: 5 });
    expect(result.items).toHaveLength(2);
    expect(urls[0]).not.toContain("cursor=");
    expect(urls[1]).toContain("cursor=c1");
  });

  it("stops pagination at the configured page cap", async () => {
    let call = 0;
    const client = new CentaurClient({
      apiKey: "k",
      fetchImpl: async () => {
        call += 1;
        return jsonResponse({ success: true, data: { results: [{ id: `e${call}` }], meta: { hasMore: true, nextCursor: `c${call}` } } });
      },
    });
    const result = await client.listAllEvents({}, { maxPages: 3 });
    expect(call).toBe(3);
    expect(result.truncated).toBe(true);
  });

  it("builds the documented query parameters", () => {
    const url = buildEvidenceQuery("/events", { assetRefs: ["BTC", "ETH"], directions: ["long"], types: ["open"], limit: 50 });
    expect(url.searchParams.get("assetRefs")).toBe("BTC,ETH");
    expect(url.searchParams.get("directions")).toBe("long");
    expect(url.searchParams.get("types")).toBe("open");
    expect(url.searchParams.get("limit")).toBe("50");
  });

  it("exposes a typed error carrying the request id", async () => {
    const client = new CentaurClient({
      apiKey: "k",
      fetchImpl: async () => jsonResponse({ success: false, error: { code: "RATE_LIMITED", message: "x" }, requestId: "req-1" }, 429),
    });
    const error = await client.listEvents({}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CentaurError);
    expect((error as CentaurError).requestId).toBe("req-1");
    expect((error as CentaurError).state).toBe("rate_limited");
  });
});
