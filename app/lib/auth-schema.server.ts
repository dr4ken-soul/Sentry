import type { DatabaseSync } from "node:sqlite";

/**
 * Better Auth core tables (user, session, account, verification).
 *
 * The D1 migration in `migrations/0000_better_auth.sql` is the canonical copy for
 * Cloudflare D1. This module mirrors it for the Node/SQLite fallback so a fresh
 * serverless instance (for example `/tmp/sentry/sentry.sqlite` on Vercel) always
 * boots with a usable schema instead of failing every auth-backed request with
 * `SchemaMismatchError`.
 */
export const AUTH_SCHEMA_SQL = `
create table if not exists "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);
create table if not exists "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
create table if not exists "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);
create table if not exists "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);
create index if not exists "session_userId_idx" on "session" ("userId");
create index if not exists "account_userId_idx" on "account" ("userId");
create index if not exists "verification_identifier_idx" on "verification" ("identifier");
`;

/** Creates any missing Better Auth table/index. Safe to call on every boot. */
export function ensureAuthSchema(database: DatabaseSync): void {
  database.exec(AUTH_SCHEMA_SQL);
}
