const DEMO_BASE_URL = "https://api.coingecko.com/api/v3";
const PRO_BASE_URL = "https://pro-api.coingecko.com/api/v3";

export interface CoinGeckoTicker {
  base: string;
  target: string;
  market: { identifier: string; type?: string };
  last_traded_at?: number | string | null;
  is_stale?: boolean;
  is_anomaly?: boolean;
  [key: string]: unknown;
}

export interface CoinGeckoClientOptions {
  apiKey: string;
  pro: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface CoinGeckoErrorDetails {
  status: number;
  code?: number;
  message?: string;
}

export class CoinGeckoError extends Error {
  readonly status: number;
  readonly code?: number;
  constructor(name: string, details: CoinGeckoErrorDetails) {
    super(details.message ?? `CoinGecko request failed (${details.status})`);
    this.name = name;
    this.status = details.status;
    this.code = details.code;
  }
}
export class CoinGeckoAuthError extends CoinGeckoError { constructor(details: CoinGeckoErrorDetails) { super("CoinGeckoAuthError", details); } }
export class CoinGeckoPlanError extends CoinGeckoError { constructor(details: CoinGeckoErrorDetails) { super("CoinGeckoPlanError", details); } }
export class CoinGeckoRequestError extends CoinGeckoError { constructor(details: CoinGeckoErrorDetails) { super("CoinGeckoRequestError", details); } }
export class CoinGeckoTransientError extends CoinGeckoError { constructor(details: CoinGeckoErrorDetails) { super("CoinGeckoTransientError", details); } }
export class CoinGeckoRateLimitError extends CoinGeckoError {
  readonly retryAfterSeconds?: number;
  constructor(details: CoinGeckoErrorDetails & { retryAfterSeconds?: number }) {
    super("CoinGeckoRateLimitError", details);
    this.retryAfterSeconds = details.retryAfterSeconds;
  }
}

function errorDetails(body: unknown, _status: number): { code?: number; message?: string } {
  if (!body || typeof body !== "object") return typeof body === "string" ? { message: body } : {};
  const root = body as Record<string, unknown>;
  const statusValue = root.status as Record<string, unknown> | undefined;
  const error = root.error;
  const errorStatus = error && typeof error === "object" ? (error as Record<string, unknown>).status as Record<string, unknown> | undefined : undefined;
  const detail = errorStatus ?? statusValue;
  const code = typeof detail?.error_code === "number" ? detail.error_code : undefined;
  const message = typeof detail?.error_message === "string" ? detail.error_message : typeof error === "string" ? error : undefined;
  return { ...(code === undefined ? {} : { code }), ...(message === undefined ? {} : { message }) };
}

function retryAfter(response: Response): number | undefined {
  const value = response.headers.get("retry-after");
  if (!value) return undefined;
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}

export class CoinGeckoClient {
  private readonly apiKey: string;
  private readonly pro: boolean;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: CoinGeckoClientOptions) {
    this.apiKey = options.apiKey;
    this.pro = options.pro;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  private get baseUrl(): string { return this.pro ? PRO_BASE_URL : DEMO_BASE_URL; }
  private get authHeader(): string { return this.pro ? "x-cg-pro-api-key" : "x-cg-demo-api-key"; }

  private async request(path: string, query: Record<string, string | number> = {}): Promise<unknown> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(query)) url.searchParams.set(key, String(value));
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const response = await this.fetchImpl(url, { headers: { [this.authHeader]: this.apiKey }, signal: controller.signal });
        const body = await response.json().catch(() => undefined);
        if (response.ok) return body;
        const details = errorDetails(body, response.status);
        const error = { ...details, status: response.status };
        if (response.status === 401 || details.code === 10002 || details.code === 10010 || details.code === 10011) throw new CoinGeckoAuthError(error);
        if (response.status === 403 || details.code === 10005) throw new CoinGeckoPlanError(error);
        if (response.status === 429) throw new CoinGeckoRateLimitError({ ...error, retryAfterSeconds: retryAfter(response) });
        if (response.status >= 400 && response.status < 500) throw new CoinGeckoRequestError(error);
        throw new CoinGeckoTransientError(error);
      } catch (error) {
        if (error instanceof CoinGeckoAuthError || error instanceof CoinGeckoPlanError || error instanceof CoinGeckoRateLimitError || error instanceof CoinGeckoRequestError) throw error;
        lastError = error;
        if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 100 * 2 ** attempt));
      } finally { clearTimeout(timer); }
    }
    throw lastError instanceof Error ? lastError : new CoinGeckoTransientError({ status: 503, message: "CoinGecko request failed" });
  }

  async ping(): Promise<unknown> { return this.request("/ping"); }
  async listExchangeIds(): Promise<unknown[]> { const body = await this.request("/exchanges/list"); return Array.isArray(body) ? body : []; }
  async listNewCoins(): Promise<unknown[]> {
    if (!this.pro) throw new CoinGeckoPlanError({ status: 403, code: 10005, message: "/coins/list/new requires Analyst or above" });
    const body = await this.request("/coins/list/new");
    return Array.isArray(body) ? body : [];
  }
  async listExchangeTickers(exchangeId: string, options: { page: number; maxPages?: number }): Promise<{ name: string; tickers: CoinGeckoTicker[] }> {
    const maxPages = Math.max(1, Math.min(options.maxPages ?? 50, 50));
    let page = options.page;
    let name = "";
    const tickers: CoinGeckoTicker[] = [];
    for (let count = 0; count < maxPages; count += 1) {
      const body = await this.request(`/exchanges/${encodeURIComponent(exchangeId)}/tickers`, { order: "base_target", page }) as { name?: string; tickers?: CoinGeckoTicker[] };
      name = body.name ?? name;
      const pageTickers = Array.isArray(body.tickers) ? body.tickers : [];
      tickers.push(...pageTickers);
      if (pageTickers.length < 100) break;
      page += 1;
    }
    return { name, tickers };
  }
}
