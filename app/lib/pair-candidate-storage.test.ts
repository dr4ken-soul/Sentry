import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";
import type { PairCandidate } from "./pair-registry";

const candidate = (symbol: string, exchangeId: string, status: "pending" | "approved" | "rejected" = "pending"): PairCandidate => ({
  symbol,
  exchangeId,
  fetchedAt: new Date().toISOString(),
  status,
  source: "coingecko",
});

describe("durable pair candidate storage", () => {
  it("stores a pending candidate and reads it back", async () => {
    const repository = new InMemoryRepository();
    await repository.upsertPairCandidate("owner-a", candidate("BTC/USD", "binance"));
    const pending = await repository.listPairCandidates("owner-a", "pending");
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ symbol: "BTC/USD", exchangeId: "binance", status: "pending" });
  });

  it("keeps candidates owner-scoped so one reviewer cannot see another's queue", async () => {
    const repository = new InMemoryRepository();
    await repository.upsertPairCandidate("owner-a", candidate("BTC/USD", "binance"));
    expect(await repository.listPairCandidates("owner-a", "pending")).toHaveLength(1);
    expect(await repository.listPairCandidates("owner-b", "pending")).toHaveLength(0);
  });

  it("promotes a candidate to approved and records the reviewer", async () => {
    const repository = new InMemoryRepository();
    await repository.upsertPairCandidate("owner-a", candidate("BTC/USD", "binance"));
    await repository.reviewPairCandidate("owner-a", "BTC/USD", "binance", "approved");
    const approved = await repository.listPairCandidates("owner-a", "approved");
    expect(approved).toHaveLength(1);
    expect(approved[0]?.reviewedAt).toBeTruthy();
    expect(await repository.listPairCandidates("owner-a", "pending")).toHaveLength(0);
  });

  it("rejects a candidate without touching the approved list", async () => {
    const repository = new InMemoryRepository();
    await repository.upsertPairCandidate("owner-a", candidate("ETH/USD", "kraken"));
    await repository.reviewPairCandidate("owner-a", "ETH/USD", "kraken", "rejected");
    expect(await repository.listPairCandidates("owner-a", "rejected")).toHaveLength(1);
    expect(await repository.listPairCandidates("owner-a", "approved")).toHaveLength(0);
  });

  it("expires candidates older than the retention window", async () => {
    const repository = new InMemoryRepository();
    const old = { ...candidate("OLD/USD", "binance"), fetchedAt: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString() };
    await repository.upsertPairCandidate("owner-a", old);
    await repository.prunePairCandidates("owner-a", 24 * 60 * 60 * 1000);
    expect(await repository.listPairCandidates("owner-a", "pending")).toHaveLength(0);
  });

  it("removes a reviewer's candidates when the account is deleted", async () => {
    const repository = new InMemoryRepository();
    await repository.upsertPairCandidate("owner-a", candidate("BTC/USD", "binance"));
    await repository.deleteAccount("owner-a");
    expect(await repository.listPairCandidates("owner-a", "pending")).toHaveLength(0);
  });
});