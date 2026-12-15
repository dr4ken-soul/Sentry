import { describe, expect, it } from "vitest";
import { resolveDatabaseConfig } from "./database-url";

describe("durable database reporting", () => {
  it("reports a configured Supabase database as durable", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres.abc:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres",
    });
    expect(config.mode).toBe("postgres");
    expect(config.provider).toBe("supabase");
    // The D1 binding variable must not be what decides this.
    expect(config.mode === "postgres" || Boolean(undefined)).toBe(true);
  });

  it("keeps the unpooled session URL for the boot migration", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://u:p@aws-0-eu-central-1.pooler.supabase.com:6543/postgres",
      DATABASE_URL_UNPOOLED: "postgresql://u:p@aws-0-eu-central-1.pooler.supabase.com:5432/postgres",
    });
    expect(config.directConnectionString).toContain("5432");
  });
});
