import type { Route } from "./+types/api.coingecko-probe";

/**
 * Temporary deployment diagnostic for identifying the configured CoinGecko
 * key type. It returns only status codes and safe plan metadata; the key is
 * never returned or logged.
 */
export async function loader(_: Route.LoaderArgs) {
  const key = process.env.COINGECKO_API_KEY ?? "";
  if (!key) return Response.json({ error: "CoinGecko is not configured" }, { status: 503 });

  async function probe(root: string, header: string) {
    try {
      const response = await fetch(`${root}/ping`, { headers: { [header]: key } });
      const body = await response.json().catch(() => ({})) as { status?: { error_code?: number; error_message?: string } };
      return { status: response.status, ok: response.ok, errorCode: body.status?.error_code, errorMessage: body.status?.error_message };
    } catch (error) {
      return { status: 503, ok: false, errorCode: undefined, errorMessage: error instanceof Error ? error.name : "request_failed" };
    }
  }

  const [demo, pro] = await Promise.all([
    probe("https://api.coingecko.com/api/v3", "x-cg-demo-api-key"),
    probe("https://pro-api.coingecko.com/api/v3", "x-cg-pro-api-key"),
  ]);
  return Response.json({ demo, pro }, { headers: { "cache-control": "no-store" } });
}
