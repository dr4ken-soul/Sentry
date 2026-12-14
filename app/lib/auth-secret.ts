export function resolveAuthSecret(env: Record<string, string | undefined> = process.env): string {
  const secret = env.BETTER_AUTH_SECRET?.trim();
  if (secret) return secret;
  if (env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET is required in production");
  return "development-only-secret-change-before-production-000000";
}
