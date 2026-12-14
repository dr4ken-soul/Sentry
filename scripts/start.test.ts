import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvFile, resolveBuildEntry } from "./start.mjs";

describe("start script helpers", () => {
  it("finds the nested Vercel-preset server build entry", () => {
    const root = mkdtempSync(join(tmpdir(), "sentry-build-"));
    const nested = join(root, "build", "server", "nodejs_abc123");
    mkdirSync(nested, { recursive: true });
    writeFileSync(join(nested, "index.js"), "export default {};");
    expect(resolveBuildEntry(root)).toBe(join(nested, "index.js"));
  });

  it("falls back to a flat server build entry", () => {
    const root = mkdtempSync(join(tmpdir(), "sentry-build-"));
    mkdirSync(join(root, "build", "server"), { recursive: true });
    writeFileSync(join(root, "build", "server", "index.js"), "export default {};");
    expect(resolveBuildEntry(root)).toBe(join(root, "build", "server", "index.js"));
  });

  it("throws an actionable error when no build exists", () => {
    const root = mkdtempSync(join(tmpdir(), "sentry-build-"));
    expect(() => resolveBuildEntry(root)).toThrow(/npm run build/);
  });

  it("loads .env values without overriding real environment variables", () => {
    const root = mkdtempSync(join(tmpdir(), "sentry-env-"));
    const envPath = join(root, ".env");
    writeFileSync(envPath, "# comment\nFOO=from-file\nBAR=\nBAZ='quoted'\n");
    const target: Record<string, string | undefined> = { FOO: "from-shell" };
    loadEnvFile(envPath, target);
    expect(target.FOO).toBe("from-shell");
    expect(target.BAR).toBe("");
    expect(target.BAZ).toBe("quoted");
  });

  it("ignores a missing .env file", () => {
    const target: Record<string, string | undefined> = {};
    expect(() => loadEnvFile(join(tmpdir(), "definitely-missing.env"), target)).not.toThrow();
  });
});
