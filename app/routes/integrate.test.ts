import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { parseIntent } from "~/lib/validation";
import { buildAgentRequestBody, buildIntegrationExample, copyCredential } from "~/components/integrate/integration-helpers";

describe("Integrate protocol bench", () => {
  it("builds the request example from the accepted agent request schema with inert data", () => {
    const body = buildAgentRequestBody("<YOUR_POLICY_ID>", "request-1");

    expect(body.mode).toBe("agent");
    expect(body.policyId).toBe("<YOUR_POLICY_ID>");
    expect(() => parseIntent(body.intent)).not.toThrow();
    expect(body.intent.ClOrdID).toContain("protocol-example");
    expect(body.intent).not.toHaveProperty("venue");
  });

  it("shows the real endpoint and an unmistakable deployment-origin placeholder", () => {
    const example = buildIntegrationExample();

    expect(example).toContain("/api/v1/evaluate");
    expect(example).toContain("<SENTRY_DEPLOYMENT_ORIGIN>");
    expect(example).not.toContain("your-host");
    expect(example).not.toContain("your-policy-id");
    expect(example).not.toContain("intent:{...}");
  });

  it("copies a credential and reports success", async () => {
    const writes: string[] = [];
    const result = await copyCredential("secret-value", { writeText: async value => { writes.push(value); } });

    expect(result).toEqual({ ok: true });
    expect(writes).toEqual(["secret-value"]);
  });

  it("reports an accessible fallback when clipboard is unavailable or blocked", async () => {
    await expect(copyCredential("secret-value", undefined)).resolves.toEqual({ ok: false, reason: "unavailable" });
    await expect(copyCredential("secret-value", { writeText: async () => { throw new Error("blocked"); } })).resolves.toEqual({ ok: false, reason: "blocked" });
  });

  it("renders the specified seven-step order with copy, secure-storage warning, and never-persisted credential input", async () => {
    const source = await readFile("app/routes/integrate.tsx", "utf8");
    const headings = [...source.matchAll(/<h2(?: [^>]*)?>([^<]+)<\/h2>/g)].map(match => match[1]);

    expect(headings).toEqual([
      "1 · Explain the advisory boundary",
      "2 · Onboard an account",
      "3 · Create a named agent",
      "4 · Issue the credential once",
      "5 · Review the example request and response",
      "6 · Run a non-executing test",
      "7 · Manage or revoke credentials",
    ]);
    expect(source).toContain("Copy credential");
    expect(source).toContain("Copy example request");
    expect(source).toContain("Copy example response");
    expect(source).toContain("Credential copied");
    expect(source).toContain("Clipboard unavailable");
    expect(source).toContain("Store this credential securely");
    expect(source).toContain("type=\"password\"");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).not.toContain("document.cookie");
  });

  it("links both missing-credential and missing-policy guidance to the setup steps", async () => {
    const source = await readFile("app/routes/integrate.tsx", "utf8");

    expect(source).toContain('to="/policies"');
    expect(source).toContain('href="#create-agent"');
    expect(source).toMatch(/Create or paste a credential[\s\S]*to="\/policies"[\s\S]*href="#create-agent"/);
    expect(source).toMatch(/Create or select a policy[\s\S]*to="\/policies"[\s\S]*href="#create-agent"/);
  });
});
