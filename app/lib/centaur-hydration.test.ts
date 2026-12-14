import { describe, expect, it } from "vitest";
import { resolveCentaurEvidence } from "./centaur";

describe("Centaur source-message hydration", () => {
  it("hydrates source messages in batches instead of one oversized request", async () => {
    const idCalls: number[] = [];
    const events = Array.from({ length: 240 }, (_, index) => ({
      id: `evt-${index}`,
      messageId: `msg-${index}`,
      timeOfEvent: "2026-01-01T00:00:00.000Z",
    }));
    const evidence = await resolveCentaurEvidence({
      apiKey: "k",
      liveEnabled: true,
      fetchImpl: async url => {
        const u = String(url);
        if (u.includes("/events")) {
          return new Response(JSON.stringify({
            success: true,
            data: { results: events, meta: { hasMore: false, nextCursor: null } },
          }), { status: 200 });
        }
        if (u.includes("/messages")) {
          const ids = new URL(u).searchParams.get("ids") ?? "";
          const list = ids.split(",").filter(Boolean);
          idCalls.push(list.length);
          return new Response(JSON.stringify({
            success: true,
            data: {
              results: list.map(id => ({ id, source: { platform: "X", identity: { displayName: "A" }, preview: { writtenAt: "2026-01-01T00:00:00.000Z" } } })),
              meta: { hasMore: false, nextCursor: null },
            },
          }), { status: 200 });
        }
        return new Response(JSON.stringify({ success: true, data: { results: [], meta: { hasMore: false, nextCursor: null } } }), { status: 200 });
      },
    });
    expect(idCalls.length).toBeGreaterThan(1);
    expect(Math.max(...idCalls)).toBeLessThanOrEqual(100);
    expect(evidence.state).toBe("present");
    expect(evidence.references?.length).toBe(240);
  });
});
