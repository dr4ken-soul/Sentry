import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("audited UI contracts", () => {
  it("keeps anonymous check state in sessionStorage with request guards", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).toContain("sessionStorage");
    expect(source).not.toContain("localStorage");
    expect(source).toContain("requestId");
    expect(source).toContain("pending");
  });

  it("renders the supplied hero without crop, gradient or recolor", async () => {
    const css = await readFile("app/styles/app.css", "utf8");
    expect(css).not.toContain("url('/assets/hero-image.jpg') center/cover");
    expect(css).not.toMatch(/hero-bg[^}]*linear-gradient/);
    expect(css).toContain("object-fit:contain");
    expect(css).toContain("aspect-ratio:16/9");
  });

  it("renders one Gate Trace with a reduced-motion static equivalent", async () => {
    const source = await readFile("app/routes/check.tsx", "utf8");
    expect(source).toContain("gate-trace");
    expect(source).toContain("matchMedia");
  });

  it("uses full-width, responsive structures for Integrate, run detail, evidence stacks and data rows", async () => {
    const integrate = await readFile("app/routes/integrate.tsx", "utf8");
    expect(integrate).toContain("workbench-single");

    const runDetail = await readFile("app/routes/runs.$runId.tsx", "utf8");
    expect(runDetail).toContain('className="container"');
    expect(runDetail).toContain('className="page-head"');
    expect(runDetail).toContain('className="table-scroll"');

    const evidence = await readFile("app/components/RunEvidence.tsx", "utf8");
    expect(evidence).toContain('className="evidence-stack"');

    const policies = await readFile("app/routes/policies.tsx", "utf8");
    expect(policies).toContain('className="saved-policy-card"');

    const runs = await readFile("app/routes/runs.tsx", "utf8");
    expect(runs).toContain('className="run-row"');

    const sources = await readFile("app/routes/sources.tsx", "utf8");
    expect(sources).toContain('className="source-row"');
  });


  it("uses plain user-facing punctuation and never an em dash", async () => {
    const files = ["app/routes/sources-view.ts", "app/routes/sources.tsx", "app/routes/integrate.tsx", "app/routes/policies.tsx", "app/routes/runs.tsx"];
    const emDash = String.fromCharCode(0x2014);
    for (const file of files) {
      const code = await readFile(file, "utf8");
      expect(code).not.toContain(emDash);
    }
  });

  it("shows one evidence scope control and keeps footer navigation focused", async () => {
    const sources = await readFile("app/routes/sources.tsx", "utf8");
    expect(sources.match(/Evidence scope/g)).toHaveLength(1);
    expect(sources).not.toContain("<li>Evidence scope:");

    const shell = await readFile("app/components/AppShell.tsx", "utf8");
    const footer = shell.slice(shell.indexOf("<footer"));
    expect(footer).not.toContain("Try the demo");
  });

});
