import type { Content, Product } from "@/data";
import type { ActionPatch, ContentAction, FeedData } from "./types";

export interface FeedRow { content: Content; products: readonly Product[] }

export function createFeedProjection() {
  const previous = new WeakMap<Content, FeedRow>();
  return (data: FeedData | undefined): readonly FeedRow[] => {
    if (!data) return [];
    const seen = new Set<string>();
    const products = Object.assign({}, ...data.pages.map(page => page.products)) as Record<string, Product>;
    const result: FeedRow[] = [];
    for (const page of data.pages) for (const content of page.items) {
      if (seen.has(content.id)) continue;
      seen.add(content.id);
      const linked = content.productIds.map(id => products[id]);
      const old = previous.get(content);
      if (old && old.products.length === linked.length && old.products.every((product, index) => product === linked[index])) {
        result.push(old);
      } else {
        const row = { content, products: linked };
        previous.set(content, row);
        result.push(row);
      }
    }
    return result;
  };
}

export function priorPatch(item: Content, action: ContentAction): ActionPatch {
  return action === "like" ? { contentId: item.id, isLiked: item.isLiked, likeCount: item.likeCount }
    : { contentId: item.id, isSaved: item.isSaved, saveCount: item.saveCount };
}

export function optimisticPatch(item: Content, action: ContentAction): ActionPatch {
  return action === "like" ? { contentId: item.id, isLiked: !item.isLiked, likeCount: item.likeCount + (item.isLiked ? -1 : 1) }
    : { contentId: item.id, isSaved: !item.isSaved, saveCount: item.saveCount + (item.isSaved ? -1 : 1) };
}

function patchedItem(item: Content, patch: ActionPatch): Content {
  if (item.id !== patch.contentId) return item;
  if ("isLiked" in patch) {
    if (item.isLiked === patch.isLiked && item.likeCount === patch.likeCount) return item;
    return { ...item, isLiked: patch.isLiked, likeCount: patch.likeCount };
  }
  if (item.isSaved === patch.isSaved && item.saveCount === patch.saveCount) return item;
  return { ...item, isSaved: patch.isSaved, saveCount: patch.saveCount };
}

export function patchFeed(data: FeedData, patch: ActionPatch): FeedData {
  const count = "isLiked" in patch ? patch.likeCount : patch.saveCount;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid interaction count");
  let changed = false;
  const pages = data.pages.map(page => {
    let pageChanged = false;
    const items = page.items.map(item => {
      const next = patchedItem(item, patch);
      if (next !== item) pageChanged = true;
      return next;
    });
    if (!pageChanged) return page;
    changed = true;
    return { ...page, items };
  });
  return changed ? { ...data, pages } : data;
}

export interface PriorField { page: number; index: number; patch: ActionPatch }
export function captureFields(data: FeedData, id: string, action: ContentAction): PriorField[] {
  return data.pages.flatMap((page, pageIndex) => page.items.flatMap((item, index) =>
    item.id === id ? [{ page: pageIndex, index, patch: priorPatch(item, action) }] : []));
}

export function restoreFields(data: FeedData, fields: readonly PriorField[]): FeedData {
  let changed = false;
  const pages = data.pages.map((page, pageIndex) => {
    const relevant = fields.filter(field => field.page === pageIndex);
    if (!relevant.length) return page;
    let pageChanged = false;
    const items = page.items.map((item, index) => {
      const field = relevant.find(field => field.index === index && field.patch.contentId === item.id);
      const next = field ? patchedItem(item, field.patch) : item;
      if (next !== item) pageChanged = true;
      return next;
    });
    if (!pageChanged) return page;
    changed = true;
    return { ...page, items };
  });
  return changed ? { ...data, pages } : data;
}
