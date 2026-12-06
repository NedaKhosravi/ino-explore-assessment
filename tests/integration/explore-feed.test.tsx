import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StrictMode } from "react";
import { ExploreFeed } from "@/features/explore";
import { createInteractionCoordinator } from "@/features/explore/interaction-coordinator";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { ControlledObserver } from "../helpers/intersection-observer";

afterEach(() => vi.unstubAllGlobals());

it("announces loading then displays 20 ordered items with all products and media", async () => {
  const { first } = await pages();
  const driver = scriptedRepository();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  expect(screen.getByTestId("feed-loading")).toBeVisible();
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  expect(driver.reads[0].request).toMatchObject({ limit: 20, cursor: null });
  await act(async () => driver.reads[0].result.resolve(first));
  const list = await screen.findByTestId("explore-list");
  expect(within(list).getAllByRole("article")).toHaveLength(20);
  for (const item of first.items) {
    const article = screen.getByTestId(`content-${item.id}`);
    expect(within(article).getByText(item.caption)).toBeVisible();
    expect(within(article).getByText(item.creator.displayName)).toBeVisible();
    for (const id of item.productIds) expect(screen.getByTestId(`product-${item.id}-${id}`)).toBeVisible();
  }
  expect(within(list).getAllByRole("article")[0]).toHaveAttribute("data-testid", `content-${first.items[0].id}`);
  const videoItem = first.items.find(item => item.mediaType === "video")!;
  expect(screen.getByTestId(`content-media-${videoItem.id}`)).toHaveAttribute("controls");
});

it("deduplicates observer/button triggers and hands terminal keyboard focus to status", async () => {
  ControlledObserver.install();
  const { first, second } = await pages();
  const driver = scriptedRepository();
  const view = render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  const more = await screen.findByTestId("feed-load-more");
  more.focus();
  act(() => { fireEvent.click(more); ControlledObserver.deliver(); ControlledObserver.deliver(); });
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve({ ...second, items: [first.items[0], ...second.items] }));
  await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(36));
  expect(screen.getByTestId("feed-end")).toHaveFocus();
  expect(screen.getByTestId("feed-end")).toHaveAttribute("role", "status");
  act(() => ControlledObserver.deliver());
  expect(driver.reads).toHaveLength(2);
  view.unmount();
  expect(ControlledObserver.instances.every(observer => observer.disconnected)).toBe(true);
});

it("keeps new criteria isolated when an older transport ignores cancellation", async () => {
  ControlledObserver.install();
  const { first } = await pages();
  const driver = scriptedRepository();
  const coordinator = createInteractionCoordinator();
  const view = render(<StrictMode><ExploreFeed repository={driver.repository} coordinator={coordinator}
    criteria={{ query: "old", category: null }} /></StrictMode>, { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads.length).toBeGreaterThan(0));
  const old = [...driver.reads];
  expect(old.filter(read => !read.request.signal?.aborted)).toHaveLength(1);
  view.rerender(<StrictMode><ExploreFeed repository={driver.repository} coordinator={coordinator}
    criteria={{ query: "new", category: "fashion" }} /></StrictMode>);
  await waitFor(() => expect(driver.reads.some(read => read.request.query === "new")).toBe(true));
  const current = driver.reads.find(read => read.request.query === "new" && !read.request.signal?.aborted)!;
  expect(current.request).toMatchObject({ cursor: null, category: "fashion" });
  await act(async () => current.result.resolve({ ...first, items: [first.items[1]], nextCursor: null }));
  await screen.findByTestId(`content-${first.items[1].id}`);
  await act(async () => old.forEach(read => read.result.resolve(first)));
  expect(screen.queryByTestId(`content-${first.items[0].id}`)).not.toBeInTheDocument();
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(old.every(read => read.request.signal?.aborted)).toBe(true);
  view.unmount();
  expect(ControlledObserver.instances.every(observer => observer.disconnected)).toBe(true);
});

it("shows a retriable continuation error for a non-advancing cursor", async () => {
  const { first, second } = await pages();
  const driver = scriptedRepository();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve({ ...second, nextCursor: first.nextCursor }));
  expect(await screen.findByTestId("feed-next-retry")).toBeEnabled();
  expect(screen.getAllByRole("article")).toHaveLength(20);
});

it("handles an empty terminal continuation without removing loaded content", async () => {
  const { first } = await pages();
  const driver = scriptedRepository();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve({ items: [], products: {}, nextCursor: null }));
  expect(await screen.findByTestId("feed-end")).toBeVisible();
  expect(screen.getAllByRole("article")).toHaveLength(20);
});

it("stops automatic loading on a cursor cycle without hiding loaded content", async () => {
  ControlledObserver.install();
  const { first } = await pages();
  const driver = scriptedRepository();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve({ ...first, nextCursor: "cycle" }));
  await waitFor(() => expect(screen.getByTestId("feed-load-more")).toBeEnabled());
  fireEvent.click(screen.getByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(3));
  await act(async () => driver.reads[2].result.resolve({ ...first, nextCursor: first.nextCursor }));
  expect(await screen.findByTestId("feed-next-retry")).toBeVisible();
  act(() => ControlledObserver.deliver());
  expect(driver.reads).toHaveLength(3);
  expect(screen.getAllByRole("article")).toHaveLength(20);
});

it("retains usable items on continuation error and focuses the feed after Retry succeeds", async () => {
  const { first, second } = await pages();
  const driver = scriptedRepository();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.reject(new Error("offline")));
  const retry = await screen.findByTestId("feed-next-retry");
  expect(screen.getAllByRole("article")).toHaveLength(20);
  retry.focus();
  fireEvent.click(retry);
  await waitFor(() => expect(driver.reads).toHaveLength(3));
  expect(driver.reads[2].request.cursor).toBe(first.nextCursor);
  await act(async () => driver.reads[2].result.resolve(second));
  await waitFor(() => expect(screen.getByTestId("explore-feed")).toHaveFocus());
  expect(screen.getAllByRole("article")).toHaveLength(36);
});

it("recovers initial error with focus handoff and distinguishes an empty feed", async () => {
  const driver = scriptedRepository();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.reject(new Error("offline")));
  const retry = await screen.findByTestId("feed-retry");
  retry.focus();
  fireEvent.click(retry);
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve({ items: [], products: {}, nextCursor: null }));
  expect(await screen.findByTestId("feed-empty")).toBeVisible();
  expect(screen.getByTestId("explore-feed")).toHaveFocus();
});

it("supports manual continuation without IntersectionObserver, including duplicate-only pages", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  const { first, second } = await pages();
  const driver = scriptedRepository();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.resolve({ ...first, nextCursor: "next-fixture-cursor" }));
  expect(screen.getAllByRole("article")).toHaveLength(20);
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(3));
  await act(async () => driver.reads[2].result.resolve(second));
  expect(await screen.findByTestId("feed-end")).toBeVisible();
  expect(screen.getAllByRole("article")).toHaveLength(36);
});
