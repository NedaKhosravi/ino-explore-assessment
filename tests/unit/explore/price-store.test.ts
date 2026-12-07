import { describe, expect, it, vi } from "vitest";
import { createPriceStore } from "@/features/explore/price-store";
import { priceEvent } from "../../helpers/price-stream-driver";

describe("atomic live price state", () => {
  it("orders per product, preserves unrelated entries and accepts same-price freshness", () => {
    const store = createPriceStore();
    const { applyEvent } = store.getState();
    applyEvent(priceEvent("a", 100));
    applyEvent(priceEvent("b", 200));
    const before = store.getState();
    applyEvent(priceEvent("a", 150, 2));
    const after = store.getState();
    expect(after.prices.b).toBe(before.prices.b);
    expect(after.prices.a).toEqual({ price: 150, previousPrice: 100,
      updatedAt: Date.UTC(2026, 0, 1) + 2 });
    const notify = vi.fn();
    store.subscribe(notify);
    applyEvent(priceEvent("a", 999, 2));
    applyEvent(priceEvent("a", 999, 1));
    expect(store.getState()).toBe(after);
    expect(notify).not.toHaveBeenCalled();
    applyEvent(priceEvent("a", 150, 3));
    expect(store.getState().prices.a).toEqual({ price: 150, previousPrice: 150,
      updatedAt: Date.UTC(2026, 0, 1) + 3 });
    expect(notify).toHaveBeenCalledOnce();
  });

  it.each([null, [], {}, priceEvent("", 1), priceEvent("a", -1), priceEvent("a", 1.5),
    priceEvent("a", Infinity), priceEvent("a", NaN), priceEvent("a", Number.MAX_SAFE_INTEGER + 1),
    { ...priceEvent(), timestamp: "2026-02-30T00:00:00.000Z" },
    { ...priceEvent(), timestamp: "2026-01-01" }])("rejects malformed input without notification: %j", input => {
    const store = createPriceStore();
    const before = store.getState();
    const notify = vi.fn();
    store.subscribe(notify);
    store.getState().applyEvent(input);
    expect(store.getState()).toBe(before);
    expect(notify).not.toHaveBeenCalled();
  });

  it("separates status and price identities and supports hidden/own-key IDs and zero", () => {
    const store = createPriceStore();
    store.getState().applyEvent(priceEvent("__proto__", 0));
    expect(store.getState().prices["__proto__"]?.price).toBe(0);
    const prices = store.getState().prices;
    store.getState().setConnectionStatus("connected");
    expect(store.getState().prices).toBe(prices);
    const state = store.getState();
    const notify = vi.fn();
    store.subscribe(notify);
    state.setConnectionStatus("connected");
    expect(store.getState()).toBe(state);
    expect(notify).not.toHaveBeenCalled();
    expect(createPriceStore().getState().prices).toEqual({});
  });
});
