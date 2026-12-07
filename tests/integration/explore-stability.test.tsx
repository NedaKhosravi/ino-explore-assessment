import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ExploreFeed, createInteractionCoordinator } from "@/features/explore";
import { defaultCriteria, feedKey, type FeedData } from "@/features/explore/types";
import type { Content } from "@/data";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";

import { feedGeometry } from "../helpers/feed-geometry";
let geometry: ReturnType<typeof feedGeometry> | undefined;
afterEach(() => { geometry?.restore(); geometry = undefined; });
const renderCounts = vi.hoisted(() => new Map<string, number>());
vi.mock("@/features/explore/content-media", () => ({
  ContentMedia: ({ content }: { content: Content }) => {
    renderCounts.set(content.id, (renderCounts.get(content.id) ?? 0) + 1);
    return <div data-testid={`media-probe-${content.id}`} />;
  },
}));

it.each([false, true])("keeps unrelated action renders zero with measured windowing=%s", async measured => {
  if (measured) geometry = feedGeometry(1280, 800);
  const { first, second } = await pages();
  const driver = scriptedRepository();
  const { client, Wrapper } = queryWrapper();
  const coordinator = createInteractionCoordinator();
  client.setQueryData<FeedData>(feedKey(defaultCriteria), { pages: [first, second], pageParams: [null, first.nextCursor] });
  render(<StrictMode><ExploreFeed repository={driver.repository} coordinator={coordinator} /></StrictMode>, { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads.length).toBeGreaterThan(0));
  // Entry preparation retains page zero; explicitly load the second page for 36-item evidence.
  await act(async () => driver.reads.forEach(read => read.result.resolve(first)));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads.some(read => read.request.cursor === first.nextCursor)).toBe(true));
  await act(async () => driver.reads.filter(read => read.request.cursor).forEach(read => read.result.resolve(second)));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  const affected = first.items[0];
  const other = first.items[1];
  const base = new Map(renderCounts);
  const before = client.getQueryData<FeedData>(feedKey(defaultCriteria))!;
  fireEvent.click(screen.getByTestId(`like-${affected.id}`));
  await waitFor(() => expect(driver.likes).toHaveLength(1));
  const optimistic = client.getQueryData<FeedData>(feedKey(defaultCriteria))!;
  expect(optimistic.pages[0].items[1]).toBe(before.pages[0].items[1]);
  expect(optimistic.pages[1]).toBe(before.pages[1]);
  expect(optimistic.pages[0].products).toBe(before.pages[0].products);
  expect(optimistic.pages[0].items[0].creator).toBe(before.pages[0].items[0].creator);
  await waitFor(() => expect(screen.getByTestId(`like-${affected.id}`)).toHaveAttribute("aria-pressed", String(!affected.isLiked)));
  expect(renderCounts.get(other.id)).toBe(base.get(other.id));
  await act(async () => driver.likes[0].result.resolve({ contentId: affected.id, isLiked: !affected.isLiked, likeCount: 123 }));
  await waitFor(() => expect(screen.getByTestId(`like-${affected.id}`)).toBeEnabled());
  expect(renderCounts.get(other.id)).toBe(base.get(other.id));
  fireEvent.click(screen.getByTestId(`save-${affected.id}`));
  await waitFor(() => expect(driver.saves).toHaveLength(1));
  await act(async () => driver.saves[0].result.reject(new Error("offline")));
  await screen.findByTestId(`save-error-${affected.id}`);
  for (const [id, count] of base) if (id !== affected.id) expect(renderCounts.get(id)).toBe(count);
  expect(renderCounts.get(affected.id)! - base.get(affected.id)!).toBe(8);
  const after = client.getQueryData<FeedData>(feedKey(defaultCriteria))!;
  expect(after.pages[1]).toBe(before.pages[1]);
  expect(after.pages[0].items[1]).toBe(before.pages[0].items[1]);
});
