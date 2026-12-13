export type CentaurEvidence = { state: "present" | "missing" | "unavailable" | "denied" | "partial"; observedAt?: string; references?: Array<{ sourceType: string; sourceId?: string; url?: string; attribution?: string; sourceAt?: string }> };

export interface CentaurAdapterOptions { apiKey: string; liveEnabled: boolean; fetchImpl?: typeof fetch; }

export function sanitizeCentaurText(input: string): string {
  return input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*(["']).*?\1/gi, "")
    .replace(/javascript:/gi, "")
    .trim();
}

export async function resolveCentaurEvidence(options: CentaurAdapterOptions): Promise<CentaurEvidence> {
  if (!options.liveEnabled || !options.apiKey) return { state: "unavailable" };
  // The partner contract is intentionally permission-gated. No public sample endpoint is used as live data.
  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)("https://api.centaur.io/v1/evidence", { headers: { authorization: `Bearer ${options.apiKey}` } });
  } catch {
    return { state: "unavailable" };
  }
  if (response.status === 401 || response.status === 403) return { state: "denied" };
  if (!response.ok) return { state: "unavailable" };
  const body = await response.json() as { items?: Array<{ id?: string; observedAt?: string; sourceAt?: string; url?: string; attribution?: string }>; nextCursor?: string | null };
  const items = body.items ?? [];
  return { state: items.length ? "present" : "missing", observedAt: items[0]?.observedAt, references: items.map(item => ({ sourceType: "Centaur", sourceId: item.id, url: item.url, attribution: item.attribution, sourceAt: item.sourceAt })) };
}
