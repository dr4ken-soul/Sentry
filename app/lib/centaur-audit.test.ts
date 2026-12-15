import { describe, expect, it } from "vitest";
import { resolveCentaurEvidence } from "./centaur";

/**
 * The adapter speaks the documented Centaur v2 contract:
 *   GET /v2/events   -> { success, data: { results, meta: { hasMore, nextCursor } } }
 *   GET /v2/messages -> source messages that carry attribution
 */
const envelope = (results: unknown[], meta: Record<string, unknown> = {}) => ({
  success: true,
  data: { results, meta: { hasMore: false, nextCursor: null, ...meta } },
});

describe("Centaur adapter live states", () => {
  it("follows the documented cursor and reports attributed live references", async () => {
    const fetchImpl = async (url: string | URL | Request) => {
      const u = String(url);
      if (u.includes("/messages")) {
        return Response.json(envelope([
          { id: "msg-1", traderId: 3, source: { platform: "X", identity: { displayName: "Trader A" }, preview: { writtenAt: "2026-01-01T00:00:00Z", url: "https://x.com/a/1" } } },
          { id: "msg-2", traderId: 3, source: { platform: "TELEGRAM", identity: { displayName: "Trader A" }, preview: { writtenAt: "2026-01-01T00:00:01Z", url: "https://t.me/a/2" } } },
        ]));
      }
      // The adapter also reads the documented open-positions and feed endpoints
      // so it can distinguish events, messages, positions and trade views.
      if (u.includes("/positions") || u.includes("/feed")) {
        return Response.json(envelope([]));
      }
      if (u.includes("cursor=2")) {
        return Response.json(envelope([{ id: "evt-2", messageId: "msg-2", timeOfEvent: "2026-01-01T00:00:01Z" }]));
      }
      return Response.json(envelope(
        [{ id: "evt-1", messageId: "msg-1", timeOfEvent: "2026-01-01T00:00:00Z" }],
        { hasMore: true, nextCursor: "2" },
      ));
    };
    const result = await resolveCentaurEvidence({ apiKey: "key", liveEnabled: true, fetchImpl });
    expect(result.state).toBe("present");
    expect(result.references).toHaveLength(2);
    expect(result.references?.[0]).toMatchObject({ sourceType: "Centaur", sourceId: "msg-1", url: "https://x.com/a/1" });
    expect(result.observedAt).toBe("2026-01-01T00:00:01Z");
  });

  it("distinguishes rate limit and denied permission", async () => {
    const denied = await resolveCentaurEvidence({ apiKey: "key", liveEnabled: true, fetchImpl: async () => new Response(null, { status: 403 }) });
    const limited = await resolveCentaurEvidence({ apiKey: "key", liveEnabled: true, fetchImpl: async () => new Response(null, { status: 429 }) });
    expect(denied.state).toBe("denied");
    expect(limited.state).toBe("rate_limited");
  });
});
