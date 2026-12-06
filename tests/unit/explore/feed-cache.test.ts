import { expect, it } from "vitest";
import { createFeedProjection } from "@/features/explore/feed-cache";
import { optimisticPatch, patchFeed } from "@/features/explore/feed-cache";
import { pages } from "../../helpers/explore-driver";

it("deduplicates first-seen IDs, preserves all linked products and reuses untouched projections", async () => {
  const { first, second } = await pages();
  const project = createFeedProjection();
  const data = { pages: [first, { ...second, items: [first.items[0], ...second.items] }], pageParams: [null, first.nextCursor] };
  const rows = project(data);
  expect(rows).toHaveLength(36);
  expect(rows[0].products.map(product => product.id)).toEqual(first.items[0].productIds);
  expect(project({ ...data })[0]).toBe(rows[0]);
  expect(data.pages[1].items).toHaveLength(17);
});

it("patches one action immutably across pages and retains unrelated fields/references", async () => {
  const { first, second } = await pages();
  const data = { pages: [first, second], pageParams: [null, first.nextCursor] };
  const item = first.items[0];
  const liked = patchFeed(data, optimisticPatch(item, "like"));
  expect(liked).not.toBe(data);
  expect(liked.pages[0].items[1]).toBe(first.items[1]);
  expect(liked.pages[1]).toBe(second);
  expect(liked.pageParams).toBe(data.pageParams);
  expect(liked.pages[0].products).toBe(first.products);
  expect(liked.pages[0].items[0].creator).toBe(item.creator);
  const saved = patchFeed(liked, optimisticPatch(item, "save"));
  const rollbackLike = patchFeed(saved, { contentId: item.id, isLiked: item.isLiked, likeCount: item.likeCount });
  expect(rollbackLike.pages[0].items[0].isSaved).toBe(!item.isSaved);
  expect(rollbackLike.pages[0].items[0].isLiked).toBe(item.isLiked);
  expect(patchFeed(data, { contentId: "missing", isLiked: true, likeCount: 1 })).toBe(data);
  expect(patchFeed(data, { contentId: item.id, isLiked: item.isLiked, likeCount: item.likeCount })).toBe(data);
  expect(() => patchFeed(data, { contentId: item.id, isSaved: true, saveCount: -1 })).toThrow();
});
