export type CentaurEvidence = { state: "present" | "missing" | "unavailable" | "denied" | "partial" | "rate_limited" | "incomplete"; observedAt?: string; references?: Array<{ sourceType: string; sourceId?: string; url?: string; attribution?: string; sourceAt?: string }> };
export interface CentaurAdapterOptions { apiKey: string; liveEnabled: boolean; fetchImpl?: typeof fetch; }

export function sanitizeCentaurText(input: string): string {
  return input.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, "").replace(/on\w+\s*=\s*(["']).*?\1/gi, "").replace(/javascript:/gi, "").trim();
}

export async function resolveCentaurEvidence(options: CentaurAdapterOptions): Promise<CentaurEvidence> {
  if (!options.liveEnabled || !options.apiKey) return { state: "unavailable" };
  const fetchImpl = options.fetchImpl ?? fetch;
  const items: NonNullable<CentaurEvidence["references"]> = [];
  let cursor: string|undefined;
  let incomplete = false;
  try {
    do {
      const url = new URL("https://api.centaur.io/v1/evidence");
      if (cursor) url.searchParams.set("cursor", cursor);
      const response = await fetchImpl(url, { headers: { authorization: `Bearer ${options.apiKey}` } });
      if (response.status === 401 || response.status === 403) return { state: "denied", references: items };
      if (response.status === 429) return { state: "rate_limited", references: items };
      if (!response.ok) return { state: "unavailable", references: items };
      const body = await response.json() as { items?: Array<{ id?: string; observedAt?: string; sourceAt?: string; url?: string; attribution?: string }>; nextCursor?: string | null; complete?: boolean };
      items.push(...(body.items ?? []).map(item => ({ sourceType: "Centaur", sourceId: item.id, url: item.url, attribution: item.attribution, sourceAt: item.sourceAt })));
      cursor = body.nextCursor ?? undefined;
      if (body.complete === false) incomplete = true;
    } while (cursor);
  } catch { return { state: "unavailable", references: items }; }
  if (incomplete) return { state: "incomplete", observedAt: items[0]?.sourceAt, references: items };
  return { state: items.length ? "present" : "missing", observedAt: items[0]?.sourceAt, references: items };
}
