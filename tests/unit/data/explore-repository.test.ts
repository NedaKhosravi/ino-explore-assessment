import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockExploreReader } from "@/data/mock";
import type { ExploreFeedRequest } from "@/data";

describe("Explore feed reader", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  const setup = () => createMockExploreReader({ latencyMs: 0 });
  async function read(request: ExploreFeedRequest = {}) {
    const source = setup();
    const result = source.repository.getExploreFeed(request);
    await vi.runAllTimersAsync();
    return result;
  }
  it("returns 20+16 ordered, unique posts and resolved products", async () => {
    const source = setup();
    const firstCall = source.repository.getExploreFeed({});
    await vi.runAllTimersAsync();
    const first = await firstCall;
    expect(first.items).toHaveLength(20);
    expect(first.items[0].id).toBe("content-001");
    expect(first.items[1].id).toBe("content-002");
    const secondCall = source.repository.getExploreFeed({ cursor: first.nextCursor });
    await vi.runAllTimersAsync();
    const second = await secondCall;
    expect(second.items).toHaveLength(16);
    expect(second.nextCursor).toBeNull();
    expect(new Set([...first.items, ...second.items].map(p => p.id)).size).toBe(36);
    for (const p of first.items) for (const id of p.productIds) expect(first.products[id].id).toBe(id);
    expect(Object.isFrozen(first.items)).toBe(true);
    expect(Object.isFrozen(first.products)).toBe(true);
  });
  it.each([
    ["  LINEN MAKES  ", "content-001"], ["Maya Chen", "content-001"],
    ["Linen Weekend Shirt", "content-001"],
  ])("matches caption, creator or product: %s", async (query, expected) => {
    const page = await read({ query });
    expect(page.items.map(p => p.id)).toContain(expected);
  });
  it("combines category using AND and retains all linked products", async () => {
    const page = await read({ query: "linen makes", category: "beauty" });
    expect(page.items.map(p => p.id)).toEqual(["content-001"]);
    expect(page.items[0].productIds).toEqual(["product-001", "product-008"]);
    expect(Object.keys(page.products)).toEqual(["product-001", "product-008"]);
    expect((await read({ query: "linen makes", category: "fitness" })).items).toEqual([]);
    expect(await read({ query: "no-such-caption" })).toEqual({ items: [], products: {}, nextCursor: null });
    expect((await read({ category: "unknown" })).items).toEqual([]);
    expect((await read({ query: "   ", category: "" })).items).toHaveLength(20);
  });
  it.each([0, -1, 101, 1.5, NaN, Infinity])("rejects invalid limit %s", async limit => {
    await expect(setup().repository.getExploreFeed({ limit })).rejects.toMatchObject({ code: "validation" });
    expect(vi.getTimerCount()).toBe(0);
  });
  it.each(["broken", "%", ...[
    { version: 2, query: "", category: null, offset: 1 },
    { version: 1, query: "", category: null, offset: -1 },
    { version: 1, query: "", category: null, offset: 37 },
    { version: 1, query: "", category: null, offset: 1.5 },
    { version: 1, query: "", category: null, offset: "1" },
  ].map(v => encodeURIComponent(JSON.stringify(v)))])("rejects invalid cursor %s", async cursor => {
    await expect(setup().repository.getExploreFeed({ cursor })).rejects.toMatchObject({ code: "validation" });
  });
  it("binds cursors to normalized criteria while allowing page-size changes", async () => {
    const source = setup();
    const firstCall = source.repository.getExploreFeed({ limit: 1 });
    await vi.runAllTimersAsync();
    const first = await firstCall;
    await expect(source.repository.getExploreFeed({ cursor: first.nextCursor, query: "new" }))
      .rejects.toMatchObject({ code: "validation" });
    await expect(source.repository.getExploreFeed({ cursor: first.nextCursor, category: "fashion" }))
      .rejects.toMatchObject({ code: "validation" });
    const nextCall = source.repository.getExploreFeed({ cursor: first.nextCursor, limit: 100 });
    await vi.runAllTimersAsync();
    expect((await nextCall).items).toHaveLength(35);
  });
});
