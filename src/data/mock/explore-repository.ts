import type { Content, ExploreFeedPage, ExploreFeedRequest, ExploreRepository } from "../index";
import { DataError, invalid } from "../errors";
import { createOperationControls, type OperationControls } from "./controls";
import { createSeed, type Seed } from "./seed";
import { decodeCursor, encodeCursor } from "./cursor";
import { delay } from "./delay";
import { createMutations } from "./mutations";

export interface ReaderOptions {
  readonly latencyMs?: number;
  readonly seed?: Seed;
  readonly controls?: OperationControls;
}
export function createMockExploreReader(options: ReaderOptions = {}) {
  const seed = options.seed ?? createSeed();
  const controls = options.controls ?? createOperationControls(options.latencyMs);
  let items = seed.content;
  const state = {
    getItems: () => items,
    setItems: (next: readonly Content[]) => { items = Object.freeze([...next]); },
    reset: () => { items = seed.content; },
  };
  const repository: Pick<ExploreRepository, "getExploreFeed"> = {
    async getExploreFeed(request: ExploreFeedRequest): Promise<ExploreFeedPage> {
      if (request.signal?.aborted) throw new DataError("cancelled", "Read cancelled", "feed");
      const limit = request.limit ?? 20;
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) invalid("Limit must be an integer from 1 to 100");
      if (request.query !== undefined && typeof request.query !== "string") invalid("Invalid query");
      if (request.category !== undefined && request.category !== null && typeof request.category !== "string") invalid("Invalid category");
      const query = (request.query ?? "").trim().toLowerCase();
      const category = request.category || null;
      const filtered = items.filter(item => {
        const linked = seed.products.filter(p => item.productIds.includes(p.id));
        const matchesQuery = !query || [item.caption, item.creator.displayName, ...linked.map(p => p.title)]
          .some(text => text.toLowerCase().includes(query));
        return matchesQuery && (!category || linked.some(p => p.category === category));
      }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      if (request.cursor !== undefined && request.cursor !== null && typeof request.cursor !== "string") invalid("Invalid cursor");
      const offset = request.cursor == null ? 0 : decodeCursor(request.cursor, query, category, filtered.length);
      const pageItems = Object.freeze(filtered.slice(offset, offset + limit));
      const ids = new Set(pageItems.flatMap(item => item.productIds));
      const products = Object.freeze(Object.fromEntries(seed.products.filter(p => ids.has(p.id)).map(p => [p.id, p])));
      const next = offset + pageItems.length;
      const page = Object.freeze({ items: pageItems, products,
        nextCursor: next < filtered.length ? encodeCursor(query, category, next) : null });
      const token = controls.reserve("feed");
      await delay(token.latencyMs, request.signal ? [token.signal, request.signal] : [token.signal]);
      if (token.signal.aborted || request.signal?.aborted) throw new DataError("cancelled", "Read cancelled", "feed");
      if (token.fail) throw new DataError("simulated_failure", "Feed failed; retry the request", "feed");
      return page;
    },
  };
  return { repository, controls, state,
    reset() { controls.reset(); state.reset(); },
    dispose: () => controls.dispose(),
  };
}
export type FeedState = ReturnType<typeof createMockExploreReader>["state"];


export function createMockExploreRepository(options: ReaderOptions = {}) {
  const source = createMockExploreReader(options);
  const repository: ExploreRepository = { ...source.repository, ...createMutations(source.state, source.controls) };
  return { ...source, repository };
}
