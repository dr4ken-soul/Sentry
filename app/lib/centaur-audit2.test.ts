import { describe, expect, it } from "vitest";
import { resolveCentaurEvidence, sanitizeCentaurText } from "./centaur";

const envelope = (results: unknown[], meta: Record<string, unknown> = {}) => ({
  success: true,
  data: { results, meta: { hasMore: false, nextCursor: null, ...meta } },
});

describe("Centaur evidence adapter", () => {
  it("reports unavailable when live mode is disabled", async () => {
    const evidence = await resolveCentaurEvidence({ apiKey: "k", liveEnabled: false });
    expect(evidence.state).toBe("unavailable");
  });

  it("reports unavailable when no key is configured", async () => {
    const evidence = await resolveCentaurEvidence({ apiKey: "", liveEnabled: true });
    expect(evidence.state).toBe("unavailable");
  });

  it("maps a denied response to the denied state", async () => {
    const evidence = await resolveCentaurEvidence({
      apiKey: "k",
      liveEnabled: true,
      fetchImpl: async () => new Response(JSON.stringify({ success: false, error: { code: "FORBIDDEN" } }), { status: 403 }),
    });
    expect(evidence.state).toBe("denied");
  });

  it("maps a rate limit to the rate_limited state", async () => {
    const evidence = await resolveCentaurEvidence({
      apiKey: "k",
      liveEnabled: true,
      fetchImpl: async () => new Response(JSON.stringify({ success: false, error: { code: "RATE_LIMITED" } }), { status: 429 }),
    });
    expect(evidence.state).toBe("rate_limited");
  });

  it("returns present evidence with source attribution from real events and messages", async () => {
    const calls: string[] = [];
    const evidence = await resolveCentaurEvidence({
      apiKey: "k",
      liveEnabled: true,
      assetRef: "BTC",
      fetchImpl: async input => {
        const url = String(input);
        calls.push(url);
        if (url.includes("/events")) {
          return new Response(JSON.stringify(envelope([
            { id: "evt-1", type: "open", direction: "long", timeOfEvent: "2026-12-14T00:00:00.000Z", messageId: "msg-1", price: 100 },
          ])), { status: 200 });
        }
        if (url.includes("/messages")) {
          return new Response(JSON.stringify(envelope([
            {
              id: "msg-1",
              traderId: 7,
              source: {
                platform: "X",
                identity: { displayName: "Crypto Capo", handle: "capo" },
                preview: { platform: "X", writtenAt: "2026-12-13T23:59:00.000Z", url: "https://x.com/capo/status/1", text: "<script>bad()</script>long BTC" },
              },
            },
          ])), { status: 200 });
        }
        return new Response(JSON.stringify(envelope([])), { status: 200 });
      },
    });
    expect(evidence.state).toBe("present");
    expect(evidence.references?.[0]).toMatchObject({
      sourceType: "Centaur",
      sourceId: "msg-1",
      url: "https://x.com/capo/status/1",
    });
    expect(evidence.references?.[0]?.attribution).toContain("Crypto Capo");
    expect(evidence.references?.[0]?.attribution).toContain("X");
    expect(evidence.observedAt).toBe("2026-12-13T23:59:00.000Z");
    expect(calls.some(url => url.includes("/events"))).toBe(true);
    expect(calls.some(url => url.includes("/messages"))).toBe(true);
  });

  it("reports missing when there are no events", async () => {
    const evidence = await resolveCentaurEvidence({
      apiKey: "k",
      liveEnabled: true,
      fetchImpl: async () => new Response(JSON.stringify(envelope([])), { status: 200 }),
    });
    expect(evidence.state).toBe("missing");
  });

  it("never includes raw source text in the evidence reference", async () => {
    const evidence = await resolveCentaurEvidence({
      apiKey: "k",
      liveEnabled: true,
      fetchImpl: async input => String(input).includes("/events")
        ? new Response(JSON.stringify(envelope([{ id: "e1", messageId: "m1", timeOfEvent: "2026-12-14T00:00:00.000Z" }])), { status: 200 })
        : new Response(JSON.stringify(envelope([{ id: "m1", source: { platform: "X", identity: { displayName: "A" }, preview: { text: "secret content", writtenAt: "2026-12-13T00:00:00.000Z" } } }])), { status: 200 }),
    });
    expect(JSON.stringify(evidence)).not.toContain("secret content");
  });

  it("sanitizes source text before display", () => {
    expect(sanitizeCentaurText("<script>alert(1)</script>hello")).toBe("hello");
    expect(sanitizeCentaurText("<img src=x onerror=alert(1)>ok")).not.toContain("onerror");
  });
});
