import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Profiler } from "react";
import { expect, it, vi } from "vitest";
import { ExploreFeed, createInteractionCoordinator } from "@/features/explore";
import { defaultCriteria, feedKey, type FeedData } from "@/features/explore/types";
import { deferred, pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";

it("prepares cached page one before any render and resets on an immediate A-B-A revisit", async () => {
  const { first, second } = await pages();
  const driver = scriptedRepository();
  const { client, Wrapper } = queryWrapper();
  const coordinator = createInteractionCoordinator();
  const key = feedKey(defaultCriteria);
  client.setQueryData<FeedData>(key, { pages: [first, second], pageParams: [null, first.nextCursor] });
  const pageZero = client.getQueryData<FeedData>(key)!.pages[0];
  const renderedCounts: number[] = [];
  const feed = (query: string) => <Profiler id="feed" onRender={() => {
    renderedCounts.push(document.querySelectorAll("article").length);
  }}><ExploreFeed repository={driver.repository} coordinator={coordinator}
    criteria={{ query, category: null }} /></Profiler>;
  const view = render(feed(""), { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  expect(client.getQueryData<FeedData>(key)?.pages).toHaveLength(1);
  expect(client.getQueryData<FeedData>(key)?.pages[0]).toBe(pageZero);
  expect(renderedCounts).not.toContain(36);
  await act(async () => driver.reads[0].result.resolve(first));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  fireEvent.click(screen.getByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve(second));
  await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(36));
  view.rerender(feed("  "));
  expect(screen.getAllByRole("article")).toHaveLength(36);
  expect(driver.reads).toHaveLength(2);
  // Hold B preparation; returning to A cannot reuse A's old ready token.
  const held = deferred<void>();
  const cancel = client.cancelQueries.bind(client);
  vi.spyOn(client, "cancelQueries").mockImplementation((filters, options) =>
    filters?.queryKey?.[2] === "b" ? held.promise : cancel(filters, options));
  view.rerender(feed("b"));
  expect(screen.getByTestId("feed-loading")).toBeInTheDocument();
  renderedCounts.length = 0;
  view.rerender(feed(""));
  await waitFor(() => expect(driver.reads).toHaveLength(3));
  expect(driver.reads[2].request).toMatchObject({ query: "", cursor: null, limit: 20 });
  expect(client.getQueryData<FeedData>(key)?.pages).toHaveLength(1);
  expect(renderedCounts).not.toContain(36);
  await act(async () => { held.resolve(); driver.reads[2].result.resolve(first); });
  expect(driver.reads.some(read => read.request.query === "b")).toBe(false);
  expect(screen.getAllByRole("article")).toHaveLength(20);
  view.rerender(feed("  "));
  expect(driver.reads).toHaveLength(3);
});

it.each(["like", "save"] as const)("keeps page-zero optimism and discards a trimmed %s rollback", async action => {
  const { first, second } = await pages();
  const driver = scriptedRepository();
  const { client, Wrapper } = queryWrapper();
  const coordinator = createInteractionCoordinator();
  const feed = (query: string) => <ExploreFeed repository={driver.repository} coordinator={coordinator}
    criteria={{ query, category: null }} />;
  const view = render(feed(""), { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve(second));
  const retained = first.items[0];
  const discarded = second.items[0];
  const otherAction = action === "like" ? "save" : "like";
  fireEvent.click(await screen.findByTestId(`${otherAction}-${retained.id}`));
  fireEvent.click(screen.getByTestId(`${action}-${discarded.id}`));
  await waitFor(() => { expect(driver.likes).toHaveLength(1); expect(driver.saves).toHaveLength(1); });
  const key = feedKey(defaultCriteria);
  const optimisticPage = client.getQueryData<FeedData>(key)!.pages[0];
  view.rerender(feed("b"));
  await waitFor(() => expect(coordinator.waiterCount).toBe(1));
  view.rerender(feed(""));
  await waitFor(() => expect(client.getQueryData<FeedData>(key)?.pages).toHaveLength(1));
  expect(client.getQueryData<FeedData>(key)?.pages[0]).toBe(optimisticPage);
  await act(async () => {
    if (action === "like") {
      driver.saves[0].result.resolve({ contentId: retained.id, isSaved: !retained.isSaved, saveCount: 123 });
      driver.likes[0].result.reject(new Error("discarded page failure"));
    } else {
      driver.likes[0].result.resolve({ contentId: retained.id, isLiked: !retained.isLiked, likeCount: 123 });
      driver.saves[0].result.reject(new Error("discarded page failure"));
    }
  });
  await waitFor(() => expect(coordinator.pending).toBe(false));
  const current = client.getQueryData<FeedData>(key)!;
  expect(current.pages).toHaveLength(1);
  expect(otherAction === "like" ? current.pages[0].items[0].likeCount : current.pages[0].items[0].saveCount).toBe(123);
  expect(current.pages[0].items[1]).toBe(first.items[1]);
  view.unmount();
  coordinator.dispose();
  driver.dispose();
});

it("disposes pending preparation without mounting an observer or creating cache data", async () => {
  const { client, Wrapper } = queryWrapper();
  const driver = scriptedRepository();
  const coordinator = createInteractionCoordinator();
  const held = deferred<void>();
  vi.spyOn(client, "cancelQueries").mockReturnValue(held.promise);
  const view = render(<ExploreFeed repository={driver.repository} coordinator={coordinator} />,
    { wrapper: Wrapper });
  expect(screen.getByTestId("feed-loading")).toBeInTheDocument();
  view.unmount();
  await act(async () => held.resolve());
  expect(driver.reads).toHaveLength(0);
  expect(client.getQueryData(feedKey(defaultCriteria))).toBeUndefined();
  expect(coordinator.waiterCount).toBe(0);
});
