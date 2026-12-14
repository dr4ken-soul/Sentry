import { describe, expect, it } from "vitest";
import { resolveCentaurEvidence } from "./centaur";

describe("Centaur adapter live states", () => {
  it("follows pagination and reports complete live references", async () => {
    const fetchImpl = async (url: string | URL | Request) => {
      const u = String(url);
      return Response.json(u.includes("cursor=2") ? { items: [{ id: "2", observedAt: "2026-01-01T00:00:01Z" }] } : { items: [{ id: "1", observedAt: "2026-01-01T00:00:00Z" }], nextCursor: "2" });
    };
    const result = await resolveCentaurEvidence({ apiKey: "key", liveEnabled: true, fetchImpl });
    expect(result.state).toBe("present");
    expect(result.references).toHaveLength(2);
  });

  it("distinguishes rate limit and denied permission", async () => {
    const denied = await resolveCentaurEvidence({ apiKey: "key", liveEnabled: true, fetchImpl: async () => new Response(null, { status: 403 }) });
    const limited = await resolveCentaurEvidence({ apiKey: "key", liveEnabled: true, fetchImpl: async () => new Response(null, { status: 429 }) });
    expect(denied.state).toBe("denied");
    expect(limited.state).toBe("rate_limited");
  });
});
