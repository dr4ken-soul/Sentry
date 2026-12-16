import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function generateCredential(): string {
  return `sentry_live_${randomBytes(32).toString("base64url")}`;
}

export async function hashCredential(raw: string, pepper: string): Promise<string> {
  return createHash("sha256").update(`${pepper}:${raw}`, "utf8").digest("hex");
}

export async function verifyCredential(raw: string, pepper: string, expectedHash: string): Promise<boolean> {
  const actual = Buffer.from(await hashCredential(raw, pepper), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
