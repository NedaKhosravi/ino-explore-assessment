import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockPriceStream } from "@/data/mock";
import type { PriceUpdateEvent } from "@/data";

describe("shared price events", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it("is inert, shares one producer, rotates valid products and keeps seed prices", async () => {
    const stream = createMockPriceStream();
    const first = vi.fn();
    const second = vi.fn();
    const status = vi.fn();
    const off = stream.client.subscribePrice(first);
    stream.client.subscribePrice(second);
    stream.client.subscribeStatus(status);
    expect(status).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    stream.client.connect();
    stream.client.connect();
    expect(first).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(first).toHaveBeenCalledTimes(1);
    expect(first.mock.calls[0][0]).toEqual({ productId: "product-001", newPrice: 6900, timestamp: "2026-01-01T00:00:00.001Z" });
    expect(second).toHaveBeenCalledTimes(1);
    off(); off();
    await vi.advanceTimersByTimeAsync(60000);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(31);
    expect(second.mock.calls[30][0]).toEqual({ productId: "product-001", newPrice: 6700, timestamp: "2026-01-01T00:00:00.031Z" });
    stream.client.dispose();
    expect(stream.controls.listenerCount()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("allows equal/older injection without changing default sequence", async () => {
    const stream = createMockPriceStream();
    const events: PriceUpdateEvent[] = [];
    stream.client.subscribePrice(e => events.push(e));
    stream.client.connect();
    const event = { productId: "product-001", newPrice: 100, timestamp: "2025-01-01T00:00:00.000Z" };
    stream.controls.emitPrice(event);
    stream.controls.emitPrice({ ...event, newPrice: 200 });
    stream.controls.emitPrice({ ...event, timestamp: "2024-01-01T00:00:00.000Z" });
    await vi.advanceTimersByTimeAsync(2000);
    expect(events).toHaveLength(4);
    expect(events[3].timestamp).toBe("2026-01-01T00:00:00.001Z");
    expect(Object.isFrozen(events[0])).toBe(true);
    stream.client.dispose();
  });
  it.each([
    { productId: "unknown" }, { newPrice: -1 }, { newPrice: NaN },
    { newPrice: 1.1 }, { newPrice: Number.MAX_SAFE_INTEGER + 1 },
    { timestamp: "yesterday" }, { timestamp: "2026-01-01" },
    { timestamp: "+010000-01-01T00:00:00.000Z" },
  ])("rejects invalid injected event %j", patch => {
    const stream = createMockPriceStream();
    const listener = vi.fn();
    stream.client.subscribePrice(listener);
    stream.client.connect();
    expect(() => stream.controls.emitPrice({ productId: "product-001", newPrice: 100,
      timestamp: "2026-01-01T00:00:00.000Z", ...patch })).toThrow();
    expect(listener).not.toHaveBeenCalled();
    stream.client.dispose();
  });
  it("honors removal/disposal during emission and independent registrations", async () => {
    const stream = createMockPriceStream();
    const second = vi.fn();
    let off = () => {};
    stream.client.subscribePrice(() => off());
    off = stream.client.subscribePrice(second);
    stream.client.connect();
    await vi.advanceTimersByTimeAsync(2000);
    expect(second).not.toHaveBeenCalled();
    stream.client.subscribePrice(() => stream.client.dispose());
    stream.client.subscribePrice(second);
    await vi.advanceTimersByTimeAsync(2000);
    expect(second).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("does not start a producer when a status listener disconnects during connect", async () => {
    const stream = createMockPriceStream();
    const listener = vi.fn();
    stream.client.subscribePrice(listener);
    stream.client.subscribeStatus(status => { if (status === "connected") stream.client.disconnect(); });
    stream.client.connect();
    await vi.advanceTimersByTimeAsync(5000);
    expect(listener).not.toHaveBeenCalled();
    expect(stream.client.getStatus()).toBe("disconnected");
    expect(vi.getTimerCount()).toBe(0);
    stream.client.dispose();
  });
  it("treats duplicate listener functions as independent registrations", async () => {
    const stream = createMockPriceStream();
    const listener = vi.fn();
    const off = stream.client.subscribePrice(listener);
    stream.client.subscribePrice(listener);
    off();
    stream.client.connect();
    await vi.advanceTimersByTimeAsync(2000);
    expect(listener).toHaveBeenCalledTimes(1);
    stream.client.dispose();
  });
  it("rejects invalid timing/outcomes and injection while disconnected", () => {
    expect(() => createMockPriceStream({ intervalMs: 0 })).toThrow();
    expect(() => createMockPriceStream({ retryDelaysMs: [1, -1, 3] })).toThrow();
    const stream = createMockPriceStream();
    expect(() => stream.controls.emitPrice({ productId: "product-001", newPrice: 100,
      timestamp: "2026-01-01T00:00:00.000Z" })).toThrow();
    stream.client.dispose();
  });
});
