import { describe, expect, it } from "vitest";
import { resolveCentaurEvidence } from "./centaur";

const envelope = (results: unknown[]) => ({
  success: true,
  data: { results, meta: { hasMore: false, nextCursor: null } },
});

describe("Centaur typed evidence references", () => {
  it("preserves event, message, position and trade-view identities with distinct timestamp semantics", async () => {
    const fetchImpl = async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("/events")) {
        return Response.json(envelope([
          { id: "event-9", messageId: "message-8", positionId: "position-3", timeOfEvent: "2026-12-15T10:00:00.000Z" },
        ]));
      }
      if (url.includes("/messages")) {
        return Response.json(envelope([
          { id: "message-8", source: { platform: "X", identity: { displayName: "Trader" }, preview: { writtenAt: "2026-12-15T09:59:00.000Z", url: "https://x.test/8" } } },
        ]));
      }
      if (url.includes("/positions/open")) {
        return Response.json(envelope([
          { id: "position-3", direction: "long", openAt: "2026-12-15T09:00:00.000Z" },
        ]));
      }
      if (url.includes("/feed")) {
        return Response.json(envelope([
          { id: "message-8", writtenAt: "2026-12-15T09:59:00.000Z", views: [{ id: "view-4", direction: "long" }] },
        ]));
      }
      return Response.json(envelope([]));
    };

    const evidence = await resolveCentaurEvidence({ apiKey: "key", liveEnabled: true, assetRef: "BTC", fetchImpl });

    expect(evidence.typedReferences).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "event", id: "event-9", timestamp: "2026-12-15T10:00:00.000Z", timestampSemantics: "event_time" }),
      expect.objectContaining({ kind: "message", id: "message-8", timestamp: "2026-12-15T09:59:00.000Z", timestampSemantics: "source_post_time" }),
      expect.objectContaining({ kind: "position", id: "position-3", timestamp: "2026-12-15T09:00:00.000Z", timestampSemantics: "position_open_time" }),
      expect.objectContaining({ kind: "trade_view", id: "view-4", timestampSemantics: "none" }),
    ]));
  });
});
