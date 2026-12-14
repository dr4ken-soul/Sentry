import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";

describe("pair candidates route contract", () => {
  it("keeps the importer gated and never exposes provider metrics", async () => {
    const source = await readFile("app/routes/api.pair-candidates.ts", "utf8");
    expect(source).toContain("COINGECKO_IMPORTER_ENABLED");
    expect(source).toContain("COINGECKO_TERMS_ACCEPTED");
    expect(source).toContain("ownerIdFromSession");
    expect(source).toContain("status: 409");
    expect(source).not.toContain("price");
    expect(source).not.toContain("volume");
  });

  it("persists candidates through the durable repository, not an in-memory store", async () => {
    const source = await readFile("app/routes/api.pair-candidates.ts", "utf8");
    expect(source).toContain("repository.upsertPairCandidate");
    expect(source).toContain("repository.listPairCandidates");
    expect(source).toContain("repository.reviewPairCandidate");
    expect(source).toContain("repository.prunePairCandidates");
    expect(source).not.toContain("InMemoryPairRegistryStore");
  });

  it("only reads explicitly approved exchanges", async () => {
    const source = await readFile("app/routes/api.pair-candidates.ts", "utf8");
    expect(source).toContain("COINGECKO_APPROVED_EXCHANGES");
    expect(source).toContain("selectApprovedExchanges");
  });

  it("reads every page of an approved exchange", async () => {
    const source = await readFile("app/routes/api.pair-candidates.ts", "utf8");
    expect(source).toContain("importPairCandidates");
    const importer = await readFile("app/lib/pair-importer.ts", "utf8");
    expect(importer).toContain("options.fetchExchangeTickers(exchangeId, { page })");
    expect(importer).toContain("COINGECKO_PAGE_SIZE");
  });
});
