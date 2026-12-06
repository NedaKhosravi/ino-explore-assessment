import { expect, vi } from "vitest";
import type { Content, ExploreFeedPage, ExploreRepository, Product } from "@/data";
import { DataError } from "@/data/errors";

type Reader = Pick<ExploreRepository, "getExploreFeed">;
export async function assertReadContract(repository: Reader, expectedIds: readonly string[]) {
  const firstCall = repository.getExploreFeed({ limit: 1 });
  await vi.runAllTimersAsync();
  const first = await firstCall;
  expect(first.items.map(item => item.id)).toEqual(expectedIds.slice(0, 1));
  expect(first.items[0].creator.id).toBe(first.items[0].creatorId);
  for (const id of first.items[0].productIds) expect(first.products[id].id).toBe(id);
  const secondCall = repository.getExploreFeed({ cursor: first.nextCursor, limit: 100 });
  await vi.runAllTimersAsync();
  const second = await secondCall;
  expect(second.items.map(item => item.id)).toEqual(expectedIds.slice(1));
  expect(second.nextCursor).toBeNull();
  const emptyCall = repository.getExploreFeed({ query: "no-such-caption" });
  await vi.runAllTimersAsync();
  expect((await emptyCall).items).toEqual([]);
  const abort = new AbortController();
  abort.abort();
  await expect(repository.getExploreFeed({ signal: abort.signal })).rejects.toMatchObject({ code: "cancelled" });
}

// Deliberately scripted responses, independent of production seed/filter/cursor code.
export function scriptedRepository(): ExploreRepository {
  const creator = { id: "author", displayName: "Scripted Author", avatar: "https://example.com/avatar.jpg" };
  const product: Product = { id: "sku", title: "Scripted product", brand: "Studio", image: "https://example.com/item.jpg",
    price: 1299, currency: "USD", category: "home", stockStatus: "in_stock" };
  let posts: readonly Content[] = ["a", "b"].map(id => ({ id, creatorId: creator.id, creator,
    caption: "Scripted caption", mediaUrl: "https://example.com/post.jpg", mediaType: "image",
    publishedAt: "2026-01-01T00:00:00.000Z", likeCount: 1, isLiked: false,
    saveCount: 1, isSaved: false, productIds: [product.id] }));
  return {
    async getExploreFeed(request): Promise<ExploreFeedPage> {
      if (request.signal?.aborted) throw new DataError("cancelled", "Scripted cancellation");
      if (request.query === "no-such-caption") return { items: [], products: {}, nextCursor: null };
      if (request.cursor) return { items: [posts[1]], products: { sku: product }, nextCursor: null };
      return { items: [posts[0]], products: { sku: product }, nextCursor: "script-next" };
    },
    async toggleLike(id) {
      const item = posts.find(p => p.id === id);
      if (!item) throw new DataError("not_found", "Missing scripted post");
      const next = { ...item, isLiked: !item.isLiked, likeCount: item.likeCount + (item.isLiked ? -1 : 1) };
      posts = posts.map(p => p.id === id ? next : p);
      return { contentId: id, isLiked: next.isLiked, likeCount: next.likeCount };
    },
    async toggleSave(id) {
      const item = posts.find(p => p.id === id);
      if (!item) throw new DataError("not_found", "Missing scripted post");
      const next = { ...item, isSaved: !item.isSaved, saveCount: item.saveCount + (item.isSaved ? -1 : 1) };
      posts = posts.map(p => p.id === id ? next : p);
      return { contentId: id, isSaved: next.isSaved, saveCount: next.saveCount };
    },
  };
}
export const scriptedReader = scriptedRepository;


export async function assertStreamContract(
  client: import("@/data").PriceStreamClient,
  emit: () => void,
) {
  const first = vi.fn();
  const second = vi.fn();
  const status = vi.fn();
  const off = client.subscribePrice(first);
  client.subscribePrice(second);
  client.subscribeStatus(status);
  expect(client.getStatus()).toBe("disconnected");
  client.connect();
  expect(client.getStatus()).toBe("connected");
  emit();
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(1);
  off(); off();
  emit();
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(2);
  client.disconnect();
  expect(client.getStatus()).toBe("disconnected");
  client.connect();
  client.dispose(); client.dispose();
  const count = status.mock.calls.length;
  client.connect(); client.retry();
  await vi.advanceTimersByTimeAsync(10000);
  expect(status).toHaveBeenCalledTimes(count);
  expect(client.getStatus()).toBe("disconnected");
  expect(vi.getTimerCount()).toBe(0);
}

export function scriptedStream() {
  type Status = import("@/data").ConnectionStatus;
  type Event = import("@/data").PriceUpdateEvent;
  let status: Status = "disconnected";
  let disposed = false;
  const prices = new Set<(event: Event) => void>();
  const statuses = new Set<(status: Status) => void>();
  const setStatus = (next: Status) => {
    if (disposed || status === next) return;
    status = next;
    statuses.forEach(listener => listener(next));
  };
  const client: import("@/data").PriceStreamClient = {
    getStatus: () => status,
    subscribePrice(listener) { if (!disposed) prices.add(listener); return () => { prices.delete(listener); }; },
    subscribeStatus(listener) { if (!disposed) statuses.add(listener); return () => { statuses.delete(listener); }; },
    connect() { setStatus("connected"); },
    disconnect() { setStatus("disconnected"); },
    retry() { setStatus("connected"); },
    dispose() { disposed = true; status = "disconnected"; prices.clear(); statuses.clear(); },
  };
  return { client, emit() {
    if (!disposed && status === "connected") prices.forEach(listener => listener({ productId: "sku",
      newPrice: 1399, timestamp: "2026-01-01T00:00:00.001Z" }));
  } };
}


export async function assertMutationContract(repository: ExploreRepository, id: string) {
  const initialRead = repository.getExploreFeed({ limit: 1 });
  await vi.runAllTimersAsync();
  const initial = (await initialRead).items[0];
  const like = repository.toggleLike(id);
  const save = repository.toggleSave(id);
  await vi.runAllTimersAsync();
  expect(await like).toEqual({ contentId: id, isLiked: !initial.isLiked,
    likeCount: initial.likeCount + (initial.isLiked ? -1 : 1) });
  expect(await save).toEqual({ contentId: id, isSaved: !initial.isSaved,
    saveCount: initial.saveCount + (initial.isSaved ? -1 : 1) });
  const undoLike = repository.toggleLike(id);
  const undoSave = repository.toggleSave(id);
  await vi.runAllTimersAsync();
  await Promise.all([undoLike, undoSave]);
  const finalRead = repository.getExploreFeed({ limit: 1 });
  await vi.runAllTimersAsync();
  expect((await finalRead).items[0]).toEqual(initial);
}
