import { describe, expect, it } from "vitest";
import { CentaurClient, CentaurError } from "./centaur-client";
import { resolveCentaurEvidence } from "./centaur";

describe("Centaur pagination resilience", () => {
  it("keeps the pages already read when a later page fails", async () => {
    let call = 0;
    const client = new CentaurClient({
      apiKey: "k",
      fetchImpl: async () => {
        call += 1;
        if (call === 1) {
          return new Response(JSON.stringify({
            success: true,
            data: { results: [{ id: "e1", messageId: "m1", timeOfEvent: "2026-01-01T00:00:00Z" }], meta: { hasMore: true, nextCursor: "c1" } },
          }), { status: 200 });
        }
        throw new Error("network dropped");
      },
    });
    const result = await client.listAllEvents({}, { maxPages: 5 });
    expect(result.items).toHaveLength(1);
    expect(result.truncated).toBe(true);
  });

  it("still surfaces an authentication failure instead of hiding it as truncation", async () => {
    let call = 0;
    const client = new CentaurClient({
      apiKey: "k",
      fetchImpl: async () => {
        call += 1;
        if (call === 1) {
          return new Response(JSON.stringify({
            success: true,
            data: { results: [{ id: "e1" }], meta: { hasMore: true, nextCursor: "c1" } },
          }), { status: 200 });
        }
        return new Response(JSON.stringify({ success: false, error: { code: "FORBIDDEN" } }), { status: 403 });
      },
    });
    await expect(client.listAllEvents({}, { maxPages: 5 })).rejects.toBeInstanceOf(CentaurError);
  });

  it("reports partial rather than unavailable when a later page fails mid-read", async () => {
    let call = 0;
    const evidence = await resolveCentaurEvidence({
      apiKey: "k",
      liveEnabled: true,
      fetchImpl: async url => {
        call += 1;
        if (String(url).includes("/events") && call === 1) {
          return new Response(JSON.stringify({
            success: true,
            data: { results: [{ id: "e1", messageId: "m1", timeOfEvent: "2026-01-01T00:00:00Z" }], meta: { hasMore: true, nextCursor: "c1" } },
          }), { status: 200 });
        }
        if (String(url).includes("/events")) throw new Error("network dropped");
        return new Response(JSON.stringify({
          success: true,
          data: { results: [{ id: "m1", source: { platform: "X", identity: { displayName: "A" }, preview: { writtenAt: "2026-01-01T00:00:00Z" } } }], meta: { hasMore: false, nextCursor: null } },
        }), { status: 200 });
      },
    });
    expect(evidence.state).toBe("partial");
    expect(evidence.references?.length).toBe(1);
  });
});
