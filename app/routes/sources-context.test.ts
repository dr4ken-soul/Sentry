import { afterEach, describe, expect, it, vi } from "vitest";
import { loader } from "./sources";

const envelope = (results: unknown[]) => ({
  success: true,
  data: { results, meta: { hasMore: false, nextCursor: null } },
});

describe("Sources pair-scoped evidence", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.CENTAUR_API_KEY;
    delete process.env.CENTAUR_LIVE_ENABLED;
    delete process.env.CENTAUR_ACCESS_TERMS_CONFIRMED;
    delete process.env.OPERATOR_LEGAL_NAME;
    delete process.env.PRIVACY_CONTACT_EMAIL;
    delete process.env.OPERATOR_LEGAL_ADDRESS;
  });

  it("scopes the Centaur read to the pair context that produced the evidence", async () => {
    process.env.CENTAUR_API_KEY = "key";
    process.env.CENTAUR_LIVE_ENABLED = "true";
    process.env.CENTAUR_ACCESS_TERMS_CONFIRMED = "true";
    process.env.OPERATOR_LEGAL_NAME = "Sentry Operator";
    process.env.PRIVACY_CONTACT_EMAIL = "privacy@example.test";
    process.env.OPERATOR_LEGAL_ADDRESS = "1 Test Street";

    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("/events")) return Response.json(envelope([{ id: "event-1", messageId: "message-1", timeOfEvent: "2026-12-15T10:00:00.000Z" }]));
      if (url.includes("/messages")) return Response.json(envelope([{ id: "message-1", source: { platform: "X", preview: { writtenAt: "2026-12-15T09:00:00.000Z" } } }]));
      return Response.json(envelope([]));
    }));

    const result = await loader({ request: new Request("https://sentry.test/sources?pair=BTC%2FUSD"), params: {}, context: {} } as never);

    expect(urls.some(url => url.includes("assetRefs=BTC"))).toBe(true);
    expect(result.scope).toEqual({ pair: "BTC/USD", asset: "BTC" });
  });

  it("never resolves an unscoped Centaur feed", async () => {
    const fetchMock = vi.fn(async (_url: string | URL | Request) => Response.json(envelope([])));
    vi.stubGlobal("fetch", fetchMock);

    const result = await loader({ request: new Request("https://sentry.test/sources"), params: {}, context: {} } as never);

    // The ledger defaults to a pair from the maintained approved registry, so
    // every read is scoped by asset. No read may go out unscoped.
    expect(result.scope.pair).toBeTruthy();
    expect(result.scope.asset).toBeTruthy();
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).toContain("assetRefs=");
    }
  });

  it("scopes the read to the requested pair", async () => {
    const fetchMock = vi.fn(async (_url: string | URL | Request) => Response.json(envelope([])));
    vi.stubGlobal("fetch", fetchMock);

    const result = await loader({ request: new Request("https://sentry.test/sources?pair=ETH%2FUSD"), params: {}, context: {} } as never);

    expect(result.scope).toEqual({ pair: "ETH/USD", asset: "ETH" });
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).toContain("assetRefs=ETH");
    }
  });
});
