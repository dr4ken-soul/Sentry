import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolveCentaurAccess } from "./centaur-access";
import { resolveApprovedPairRegistry } from "./approved-pair-registry";

/**
 * The documentation must not claim a state the code does not have.
 *
 * These checks are deliberately narrow: they assert that the documents do not
 * assert something that is now false, and that the documented live gate is
 * the gate the code actually implements.
 */

const read = (name: string) => readFile(new URL("../../" + name, import.meta.url), "utf8");

describe("documentation and code agree", () => {
  it("does not describe the live gate with the operator legal facts", async () => {
    const guide = await read("BUILD_GUIDE.md");
    const gate = guide.slice(guide.indexOf("**Live evidence gate.**"));
    const line = gate.slice(0, gate.indexOf("\n\n"));
    expect(line).toContain("CENTAUR_ACCESS_TERMS_CONFIRMED=true");
    expect(line).not.toContain("OPERATOR_LEGAL_NAME");
    expect(line).not.toContain("PRIVACY_CONTACT_EMAIL");
  });

  it("keeps the shared gate implementation free of the legal facts", () => {
    const result = resolveCentaurAccess({
      CENTAUR_API_KEY: "key",
      CENTAUR_LIVE_ENABLED: "true",
      CENTAUR_ACCESS_TERMS_CONFIRMED: "true",
    });
    expect(result.allowed).toBe(true);
  });

  it("keeps the approved pair registry resolvable without extra configuration", () => {
    const registry = resolveApprovedPairRegistry({});
    expect(registry).toBeDefined();
    expect(registry?.source).toBe("Sentry approved registry");
  });

  it("does not claim in the README that live evidence is unavailable", async () => {
    const readme = await read("README.md");
    expect(readme).not.toMatch(/LIVE CENTAUR`? remains unavailable/i);
    expect(readme).toContain("Centaur live evidence");
    expect(readme).toContain("**Enabled**");
  });

  it("does not name Neon as the production database in any core document", async () => {
    for (const name of ["README.md", "APP_BLUEPRINT.md", "BUILD_GUIDE.md", "CLAUDE.md", "FRONTEND_SPEC.md"]) {
      const text = await read(name);
      // Neon may only be mentioned as a historical decision, never as the
      // database the deployment uses.
      const asProvider = text.match(/[^.]*\bNeon\b[^.]*\./g) ?? [];
      for (const sentence of asProvider) {
        expect(sentence).toMatch(/rather than Neon|was replaced|operator decision|previously|superseded/i);
      }
    }
  });

  it("does not tell the operator to run a manual migration for the deployed app", async () => {
    const guide = await read("BUILD_GUIDE.md");
    expect(guide).toMatch(/applies its own idempotent schema at boot/);
    const readme = await read("README.md");
    expect(readme).toMatch(/applies its own idempotent schema at boot/);
  });

  it("records the confirmed live-access date in every core document", async () => {
    for (const name of ["FRONTEND_SPEC.md", "APP_BLUEPRINT.md", "BUILD_GUIDE.md", "CLAUDE.md"]) {
      const text = await read(name);
      expect(text).toContain("Confirmed 2026-12-15");
    }
  });

  it("reports the schema bootstrap state through a getter, not a snapshotted binding", async () => {
    const source = await read("app/lib/schema-bootstrap.server.ts");
    expect(source).toContain("export function getBootstrapState()");
    expect(source).not.toContain("export let lastBootstrapState");
  });

  it("drives the schema bootstrap from the health route so a split serverless function reports it", async () => {
    const source = await read("app/routes/api.health.ts");
    expect(source).toContain("await ensureDatabaseSchema()");
  });
  it("documents the active Privy authentication and published legal notices", async () => {
    const readme = await read("README.md");
    expect(readme).toContain("Account authentication");
    expect(readme).toContain("**Enabled through Privy**");
    expect(readme).toContain("Privacy notice and terms");
    expect(readme).toContain("configured publication content not verified");
    for (const name of ["APP_BLUEPRINT.md", "BUILD_GUIDE.md", "CLAUDE.md", "FRONTEND_SPEC.md", "AUDIT.md", "SPEC_AUDIT.md"]) {
      const text = await read(name);
      expect(text).toMatch(/Privy/i);
    }
  });

  it("keeps CoinGecko activation behind its explicit operator gates", async () => {
    const readme = await read("README.md");
    expect(readme).toContain("COINGECKO_API_KEY");
    expect(readme).toContain("COINGECKO_TERMS_ACCEPTED");
    expect(readme).toContain("COINGECKO_IMPORTER_ENABLED");
    expect(readme).toContain("COINGECKO_APPROVED_EXCHANGES");
  });

  it("keeps current authentication, legal and deployment facts aligned", async () => {
    const core = ["README.md", "APP_BLUEPRINT.md", "BUILD_GUIDE.md", "CLAUDE.md", "FRONTEND_SPEC.md", "AUDIT.md", "SPEC_AUDIT.md"];
    for (const name of core) {
      const text = await read(name);
      expect(text).toMatch(/Privy/i);
      expect(text).toMatch(/Better Auth/i);
      expect(text).toMatch(/Vercel/i);
      expect(text).toMatch(/Supabase/i);
    }
    const blueprint = await read("APP_BLUEPRINT.md");
    for (const key of ["OPERATOR_LEGAL_NAME", "OPERATOR_LEGAL_ADDRESS", "PRIVACY_CONTACT_EMAIL", "LEGAL_PROCESSORS", "LEGAL_TRANSFER_LOCATIONS", "LEGAL_EFFECTIVE_DATE", "TERMS_GOVERNING_LAW"]) {
      expect(blueprint).toContain(key);
    }
    expect(blueprint).toMatch(/independently/i);
  });

  it("marks dated research records as historical", async () => {
    for (const name of [".research/frontend-audit.md", ".research/frontend-reaudit.md", ".research/persistence-contract.md", ".research/spec-conformance.md"]) {
      const text = await read(name);
      expect(text).toMatch(/Historical (audit snapshot|research)/i);
    }
  });

});
