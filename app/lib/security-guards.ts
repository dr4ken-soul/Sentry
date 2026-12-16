const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function configuredOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const values = [
    ...(env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(","),
    ...(env.BETTER_AUTH_URL ?? "").split(","),
  ].map(value => value.trim()).filter(Boolean);
  return Array.from(new Set(values));
}

/**
 * Rejects browser cookie mutations that do not originate from the app or an
 * explicitly trusted deployment origin. Bearer-authenticated agent calls do
 * not use this guard because they are not cookie-authenticated.
 */
export function requireSameOrigin(request: Request, env: NodeJS.ProcessEnv = process.env): Response | null {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) return null;
  const origin = request.headers.get("origin");
  if (!origin || !configuredOrigins(env).includes(origin)) {
    return Response.json({ error: "Origin not allowed" }, { status: 403 });
  }
  return null;
}
