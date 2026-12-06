import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { createMockExploreReader } from "@/data/mock";
import { assertReadContract, scriptedReader } from "../helpers/data-contract-suite";

describe("replaceable feed contract", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("works with the mock reader", async () => {
    const source = createMockExploreReader({ latencyMs: 0 });
    await assertReadContract(source.repository, Array.from({ length: 36 }, (_, i) =>
      `content-${String(i + 1).padStart(3, "0")}`));
    source.dispose();
  });
  it("works with an independent scripted substitute", async () => {
    await assertReadContract(scriptedReader(), ["a", "b"]);
  });
});


describe("replaceable price stream contract", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("works with the mock stream", async () => {
    const { createMockPriceStream } = await import("@/data/mock");
    const { assertStreamContract } = await import("../helpers/data-contract-suite");
    const stream = createMockPriceStream();
    await assertStreamContract(stream.client, () => stream.controls.emitPrice({ productId: "product-001",
      newPrice: 1299, timestamp: "2026-01-01T00:00:00.001Z" }));
  });
  it("works with an independent scripted stream", async () => {
    const { assertStreamContract, scriptedStream } = await import("../helpers/data-contract-suite");
    const stream = scriptedStream();
    await assertStreamContract(stream.client, stream.emit);
  });
});


describe("replaceable mutation contract", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("works with the mock repository", async () => {
    const { createMockExploreRepository } = await import("@/data/mock");
    const { assertMutationContract } = await import("../helpers/data-contract-suite");
    const source = createMockExploreRepository({ latencyMs: 0 });
    await assertMutationContract(source.repository, "content-001");
    source.dispose();
  });
  it("works with an independent scripted repository", async () => {
    const { assertMutationContract, scriptedRepository } = await import("../helpers/data-contract-suite");
    await assertMutationContract(scriptedRepository(), "a");
  });
});


describe("composed mock services", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("creates isolated instances and never writes stream prices into feed snapshots", async () => {
    const { expect } = await import("vitest");
    const { createMockDataServices } = await import("@/data/mock");
    const a = createMockDataServices({ latencyMs: 0 });
    const b = createMockDataServices({ latencyMs: 0 });
    expect(vi.getTimerCount()).toBe(0);
    const readA = a.repository.getExploreFeed({}); const readB = b.repository.getExploreFeed({});
    await vi.runAllTimersAsync();
    const originalA = await readA; const originalB = await readB;
    const like = a.repository.toggleLike("content-001"); await vi.runAllTimersAsync(); await like;
    const price = vi.fn(); a.priceStream.subscribePrice(price);
    a.priceStream.connect(); await vi.advanceTimersByTimeAsync(2000);
    expect(price).toHaveBeenCalledTimes(1);
    expect(price.mock.calls[0][0].newPrice).toBe(6900);
    expect(originalA.products["product-001"].price).toBe(6800);
    const afterA = a.repository.getExploreFeed({}); const afterB = b.repository.getExploreFeed({});
    await vi.advanceTimersByTimeAsync(0);
    const nextA = await afterA; const nextB = await afterB;
    expect(nextA.items[0].isLiked).toBe(false);
    expect(nextB.items[0]).toEqual(originalB.items[0]);
    for (let i=1;i<20;i++) expect(nextA.items[i]).toBe(originalA.items[i]);
    expect(nextA.products["product-001"]).toBe(originalA.products["product-001"]);
    a.dispose(); b.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
