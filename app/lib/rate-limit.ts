type Bucket = { count: number; resetAt: number };

// In-memory, per-instance state is intentional. Serverless instances are not
// a globally coordinated quota; production-wide enforcement requires an edge
// or shared store. Each route still has a bounded per-instance abuse control.
const globalBuckets = globalThis as unknown as { __sentryRateBuckets?: Map<string, Bucket> };
const buckets = globalBuckets.__sentryRateBuckets ??= new Map<string, Bucket>();

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number; remaining: number };

function positiveInt(value: string | undefined, fallback: number, maximum = 1_000_000): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}

export function rateLimitConfig(env: NodeJS.ProcessEnv = process.env) {
  return {
    windowMs: positiveInt(env.SENTRY_RATE_LIMIT_WINDOW_MS, 60_000, 3_600_000),
    sampleMax: positiveInt(env.SENTRY_RATE_LIMIT_SAMPLE_MAX, 10),
    liveMax: positiveInt(env.SENTRY_RATE_LIMIT_LIVE_MAX, 5),
    agentMax: positiveInt(env.SENTRY_RATE_LIMIT_AGENT_MAX, 30),
  };
}

export function requestKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip") || "unknown";
  const cookie = request.headers.get("cookie")?.match(/(?:^|;\s*)sentry[^=]*=[^;]+/)?.[0];
  return `${ip}:${cookie || "no-session"}`;
}

export function consumeRateLimit(key: string, max: number, windowMs: number, now = Date.now()): RateLimitResult {
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1000), remaining: Math.max(0, max - 1) };
  }
  if (existing.count >= max) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)), remaining: 0 };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)), remaining: Math.max(0, max - existing.count) };
}

export function clearRateLimitsForTesting(): void { buckets.clear(); }
