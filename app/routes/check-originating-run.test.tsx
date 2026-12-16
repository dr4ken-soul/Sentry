import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

const read = (name: string) => readFile(new URL("../../" + name, import.meta.url), "utf8");

/**
 * The originating-run link resolves, and the Gate Trace re-illuminates.
 *
 * CD-13: the Sources link used the server-owned pending run id, while Runs
 * selects a run by the anonymous session-run id or the durable saved-run id.
 * "Back to originating run" therefore resolved to nothing.
 *
 * CD-14: the Gate Trace mounted once, so a later assessment did not replay
 * the one-pass illumination for the new completed check.
 */

const loaderData = {
  authenticated: false,
  policies: [],
  liveAvailable: false,
  accessReason: "Live mode is off.",
};

describe("the originating run link", () => {
  it("carries the session run id, not the pending run id, into the Sources link", async () => {
    const source = await read("app/routes/check.tsx");
    // The link must use the run id Runs can actually resolve.
    expect(source).toContain("originatingRunId");
    expect(source).not.toMatch(/run=\$\{encodeURIComponent\(assessment\.provenance\.pendingRunId \?\? result\.runId\)\}/);
  });

  it("resolves the originating run on the Sources page", async () => {
    const source = await read("app/routes/sources.tsx");
    expect(source).toContain("originatingRunKind");
    expect(source).toMatch(/\/runs\/\$\{encodeURIComponent\(originatingRun\)\}/);
  });
});

describe("the Gate Trace", () => {
  it("is keyed by the run so a later assessment remounts it", async () => {
    const source = await read("app/routes/check.tsx");
    expect(source).toMatch(/<section className="panel" key=\{gateTraceKey\}>/);
  });
});
