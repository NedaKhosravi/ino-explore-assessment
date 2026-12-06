import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createOperationControls } from "@/data/mock/controls";
import { delay } from "@/data/mock/delay";

describe("operation lifecycle controls", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

  it("cleans delay work on success, abort and already-aborted signals", async () => {
    const abort = new AbortController();
    const cleanup = vi.spyOn(abort.signal, "removeEventListener");
    const pending = delay(100, [abort.signal]);
    await vi.advanceTimersByTimeAsync(100);
    await pending;
    expect(cleanup).toHaveBeenCalled();
    const cancelled = delay(100, [abort.signal]);
    const rejected = expect(cancelled).rejects.toMatchObject({ code: "cancelled" });
    abort.abort();
    await rejected;
    await expect(delay(100, [abort.signal])).rejects.toMatchObject({ code: "cancelled" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("reserves latency and scoped faults at invocation, then replays on reset", () => {
    const controls = createOperationControls();
    controls.setLatencySequence([1000, 10]);
    controls.failNext({ operation: "like", contentId: "content-001" });
    expect(controls.reserve("save", "content-001")).toMatchObject({ latencyMs: 1000, fail: false });
    expect(controls.reserve("like", "content-002")).toMatchObject({ latencyMs: 10, fail: false });
    expect(controls.reserve("like", "content-001").fail).toBe(true);
    expect(controls.reserve("like", "content-001").fail).toBe(false);
    controls.reset();
    expect(controls.reserve("like", "content-001")).toMatchObject({ latencyMs: 1000, fail: true });
  });

  it("keeps a past or in-flight ordinal inactive until the next reset", async () => {
    const controls = createOperationControls();
    const first = controls.reserve("like", "content-001");
    const pending = delay(first.latencyMs, [first.signal]);
    controls.reserve("like", "content-001");
    expect(() => controls.failOnCall({ operation: "like", contentId: "content-001", call: 1 })).not.toThrow();
    expect(first.fail).toBe(false);
    expect(controls.reserve("like", "content-001").fail).toBe(false);
    const rejected = expect(pending).rejects.toMatchObject({ code: "cancelled" });
    controls.reset();
    await rejected;
    expect(controls.reserve("like", "content-002").fail).toBe(false);
    expect(controls.reserve("like", "content-001").fail).toBe(true);
    expect(controls.reserve("like", "content-001").fail).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels work on dispose and rejects invalid controls", async () => {
    const controls = createOperationControls();
    for (const value of [-1, NaN, 0.1, Infinity]) expect(() => controls.setLatency(value)).toThrow();
    expect(() => controls.failOnCall({ operation: "feed", call: 0 })).toThrow();
    expect(() => controls.failNext({ operation: "feed", contentId: "x" })).toThrow();
    const token = controls.reserve("feed");
    const rejected = expect(delay(token.latencyMs, [token.signal])).rejects.toMatchObject({ code: "cancelled" });
    controls.dispose();
    controls.dispose();
    await rejected;
    expect(() => controls.reset()).toThrow();
    expect(() => controls.reserve("feed")).toThrow();
    expect(vi.getTimerCount()).toBe(0);
  });
});


describe("feed request lifecycle", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("aborts independently without consuming pre-aborted fault slots", async () => {
    const { createMockExploreReader } = await import("@/data/mock");
    const source = createMockExploreReader();
    const abort = new AbortController();
    abort.abort();
    source.controls.failNext({ operation: "feed" });
    await expect(source.repository.getExploreFeed({ signal: abort.signal })).rejects.toMatchObject({ code: "cancelled" });
    const failing = expect(source.repository.getExploreFeed({})).rejects.toMatchObject({ code: "simulated_failure" });
    await vi.advanceTimersByTimeAsync(300);
    await failing;
    const mid = new AbortController();
    const cancelled = expect(source.repository.getExploreFeed({ signal: mid.signal })).rejects.toMatchObject({ code: "cancelled" });
    const other = source.repository.getExploreFeed({ query: "linen makes" });
    mid.abort();
    await cancelled;
    await vi.advanceTimersByTimeAsync(300);
    expect((await other).items.map(p => p.id)).toEqual(["content-001"]);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("allows an older read to finish last without mixing criteria or snapshots", async () => {
    const { createMockExploreReader } = await import("@/data/mock");
    const source = createMockExploreReader();
    source.controls.setLatencySequence([1000, 10]);
    const old = source.repository.getExploreFeed({ query: "linen makes" });
    const original = source.state.getItems()[0];
    source.state.setItems(source.state.getItems().map(p => p.id === original.id
      ? Object.freeze({ ...p, likeCount: p.likeCount + 1 }) : p));
    const latest = source.repository.getExploreFeed({ query: "sunscreen" });
    await vi.advanceTimersByTimeAsync(10);
    expect((await latest).items.map(p => p.id)).toEqual(["content-007"]);
    await vi.advanceTimersByTimeAsync(990);
    const result = await old;
    expect(result.items.map(p => p.id)).toEqual(["content-001"]);
    expect(result.items[0]).toBe(original);
    expect(vi.getTimerCount()).toBe(0);
  });
});


describe("stream recovery lifecycle", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("exhausts three attempts at 1/3/7 seconds and recovers only on explicit retry", async () => {
    const { createMockPriceStream } = await import("@/data/mock");
    const stream = createMockPriceStream();
    const status = vi.fn();
    const prices = vi.fn();
    stream.client.subscribeStatus(status);
    stream.client.subscribePrice(prices);
    stream.client.connect();
    stream.controls.setConnectionOutcomes([false, false, false, true]);
    stream.controls.simulateDisconnect();
    stream.controls.simulateDisconnect();
    expect(stream.client.getStatus()).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(1000);
    expect(stream.client.getStatus()).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(2000);
    expect(stream.client.getStatus()).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(4000);
    expect(stream.client.getStatus()).toBe("disconnected");
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(60000);
    expect(prices).not.toHaveBeenCalled();
    stream.client.retry();
    expect(stream.client.getStatus()).toBe("connected");
    expect(status.mock.calls.map(c => c[0])).toEqual(["connected", "disconnected", "reconnecting", "disconnected", "connected"]);
    stream.client.dispose();
  });
  it("recovers initial failure and cancels recovery on intentional disconnect/disposal", async () => {
    const { createMockPriceStream } = await import("@/data/mock");
    const stream = createMockPriceStream({ connectionOutcomes: [false, true] });
    const status = vi.fn();
    stream.client.subscribeStatus(status);
    stream.client.connect();
    expect(stream.client.getStatus()).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(1000);
    expect(stream.client.getStatus()).toBe("connected");
    stream.controls.simulateDisconnect();
    stream.client.disconnect();
    await vi.advanceTimersByTimeAsync(10000);
    expect(stream.client.getStatus()).toBe("disconnected");
    expect(vi.getTimerCount()).toBe(0);
    stream.client.connect();
    stream.controls.simulateDisconnect();
    stream.client.dispose(); stream.client.dispose();
    const calls = status.mock.calls.length;
    stream.client.connect(); stream.client.retry(); stream.client.disconnect();
    stream.client.subscribeStatus(status)();
    await vi.advanceTimersByTimeAsync(10000);
    expect(status).toHaveBeenCalledTimes(calls);
    expect(stream.controls.listenerCount()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    const fresh = createMockPriceStream();
    fresh.client.connect();
    expect(vi.getTimerCount()).toBe(1);
    fresh.client.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});


describe("repository reset and disposal", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it.each(["reset", "dispose"] as const)("settles running and queued calls on %s", async method => {
    const { createMockExploreRepository } = await import("@/data/mock");
    const source = createMockExploreRepository();
    const initial = source.state.getItems();
    const calls = [source.repository.toggleLike("content-001"), source.repository.toggleLike("content-001"),
      source.repository.toggleSave("content-001"), source.repository.getExploreFeed({})];
    const all = Promise.allSettled(calls);
    await vi.advanceTimersByTimeAsync(10);
    source[method]();
    const results = await all;
    for (const result of results) {
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") expect(result.reason).toMatchObject({ code: "cancelled" });
    }
    await vi.advanceTimersByTimeAsync(10000);
    expect(source.state.getItems()).toEqual(initial);
    expect(vi.getTimerCount()).toBe(0);
    if (method === "reset") {
      const next = source.repository.toggleLike("content-001");
      await vi.advanceTimersByTimeAsync(300);
      expect(await next).toMatchObject({ isLiked: false, likeCount: 39 });
    }
    source.dispose();
  });
});


describe("bundle lifecycle", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("preserves registrations on reset, rewinds plans/events, then fully disposes", async () => {
    const { createMockDataServices } = await import("@/data/mock");
    const source = createMockDataServices({ latencyMs: 0 });
    const prices = vi.fn(); const status = vi.fn();
    source.priceStream.subscribePrice(prices);
    source.priceStream.subscribeStatus(status);
    source.priceStream.connect();
    await vi.advanceTimersByTimeAsync(2000);
    const first = prices.mock.calls[0][0];
    source.controls.setLatencySequence([100, 10]);
    source.controls.failNext({ operation: "like", contentId: "content-001" });
    const calls = Promise.allSettled([source.repository.toggleLike("content-001"),
      source.repository.toggleLike("content-001"), source.repository.getExploreFeed({})]);
    source.controls.setConnectionOutcomes([false, false, false, true]);
    source.controls.simulateDisconnect();
    source.controls.reset();
    for (const result of await calls) expect(result.status).toBe("rejected");
    expect(source.priceStream.getStatus()).toBe("disconnected");
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(20000);
    expect(prices).toHaveBeenCalledTimes(1);
    const failed = expect(source.repository.toggleLike("content-001")).rejects.toMatchObject({ code: "simulated_failure" });
    await vi.advanceTimersByTimeAsync(100); await failed;
    const page = source.repository.getExploreFeed({}); await vi.advanceTimersByTimeAsync(10);
    expect((await page).items[0]).toMatchObject({ isLiked: true, likeCount: 40 });
    source.priceStream.connect();
    await vi.advanceTimersByTimeAsync(7000);
    expect(source.priceStream.getStatus()).toBe("connected");
    await vi.advanceTimersByTimeAsync(2000);
    expect(prices.mock.calls[1][0]).toEqual(first);
    source.dispose(); source.dispose();
    const statusCalls = status.mock.calls.length;
    await vi.advanceTimersByTimeAsync(20000);
    expect(prices).toHaveBeenCalledTimes(2);
    expect(status).toHaveBeenCalledTimes(statusCalls);
    expect(() => source.controls.reset()).toThrow();
    expect(() => source.controls.setLatency(1)).toThrow();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("replays a late ordinal rule after reset through the public bundle", async () => {
    const { createMockDataServices } = await import("@/data/mock");
    const source = createMockDataServices({ latencyMs: 0 });
    const first = source.repository.toggleLike("content-001");
    source.controls.failOnCall({ operation: "like", contentId: "content-001", call: 1 });
    await vi.runAllTimersAsync(); await first;
    const second = source.repository.toggleLike("content-001");
    await vi.runAllTimersAsync(); await second;
    source.controls.reset();
    const failure = expect(source.repository.toggleLike("content-001")).rejects.toMatchObject({ code: "simulated_failure" });
    await vi.runAllTimersAsync(); await failure;
    source.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
