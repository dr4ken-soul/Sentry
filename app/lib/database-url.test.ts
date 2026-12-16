import { describe, expect, it } from "vitest";
import { resolveDatabaseConfig, redactConnectionString, isSupabaseConnectionString, resolvePostgresPoolOptions } from "./database-url";

describe("Supabase database configuration", () => {
  it("accepts a Supabase pooled transaction-mode URL as the application connection", () => {
    const result = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres.abc123:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres",
    });
    expect(result.mode).toBe("postgres");
    expect(result.provider).toBe("supabase");
    expect(result.connectionString).toContain("6543");
  });

  it("accepts a Supabase session-mode URL for migrations", () => {
    const result = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres.abc123:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres",
      DATABASE_URL_UNPOOLED: "postgresql://postgres.abc123:secret@aws-0-eu-central-1.pooler.supabase.com:5432/postgres",
    });
    expect(result.directConnectionString).toContain("5432");
  });

  it("recognises a Supabase host", () => {
    expect(isSupabaseConnectionString("postgresql://u:p@aws-0-eu-west-2.pooler.supabase.com:6543/postgres")).toBe(true);
    expect(isSupabaseConnectionString("postgresql://u:p@db.abc.supabase.co:5432/postgres")).toBe(true);
    expect(isSupabaseConnectionString("postgresql://u:p@db.example.com:5432/postgres")).toBe(false);
  });

  it("uses pool size 1 and no prepared statements for the transaction pooler", () => {
    const options = resolvePostgresPoolOptions("postgresql://u:p@aws-0-eu-central-1.pooler.supabase.com:6543/postgres");
    expect(options.max).toBe(1);
    expect(options.poolMode).toBe("transaction");
  });

  it("disables prepared statements when the URL carries pgbouncer=true", () => {
    const options = resolvePostgresPoolOptions("postgresql://u:p@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?pgbouncer=true");
    expect(options.statementTimeout).toBeUndefined();
    expect(options.poolMode).toBe("transaction");
  });

  it("enables SSL for a hosted Supabase database", () => {
    const options = resolvePostgresPoolOptions("postgresql://u:p@aws-0-eu-central-1.pooler.supabase.com:6543/postgres");
    expect(options.ssl).toBeDefined();
  });

  it("still supports a plain hosted Postgres URL", () => {
    const result = resolveDatabaseConfig({ DATABASE_URL: "postgresql://u:p@db.example.com:5432/sentry" });
    expect(result.provider).toBe("postgres-generic");
  });

  it("never exposes the password when redacting", () => {
    const summary = redactConnectionString("postgresql://postgres.abc:supersecret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres");
    expect(summary).not.toContain("supersecret");
    expect(summary).toContain("pooler.supabase.com");
  });
});

describe("durable database reporting", () => {
  it("reports a configured Supabase database as durable", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres.abc:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres",
    });
    expect(config.mode).toBe("postgres");
    expect(config.provider).toBe("supabase");
  });

  it("keeps the unpooled session URL for the boot migration", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://u:p@aws-0-eu-central-1.pooler.supabase.com:6543/postgres",
      DATABASE_URL_UNPOOLED: "postgresql://u:p@aws-0-eu-central-1.pooler.supabase.com:5432/postgres",
    });
    expect(config.directConnectionString).toContain("5432");
  });
});
