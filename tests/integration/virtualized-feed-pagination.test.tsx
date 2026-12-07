import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ExploreFeed, createInteractionCoordinator } from "@/features/explore";
import { feedKey, defaultCriteria, type FeedData } from "@/features/explore/types";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { ControlledObserver } from "../helpers/intersection-observer";
import { feedGeometry } from "../helpers/feed-geometry";
import { resetOnline, setOnline } from "../helpers/connectivity";

let geometry: ReturnType<typeof feedGeometry>;
afterEach(() => { resetOnline(); geometry?.restore(); });

it("preserves measured pagination guards, retry content, terminal focus and offline protection", async () => {
  geometry = feedGeometry();
  ControlledObserver.install();
  const driver = scriptedRepository();
  const { first, second } = await pages();
  const { Wrapper, client } = queryWrapper();
  render(<ExploreFeed repository={driver.repository} coordinator={createInteractionCoordinator()} />, { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  expect(driver.reads[0].request.limit).toBe(20);
  await act(async () => driver.reads[0].result.resolve(first));
  const more = await screen.findByTestId("feed-load-more");
  await waitFor(() => expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true"));
  act(() => setOnline(false));
  fireEvent.click(more);
  act(() => ControlledObserver.deliver());
  expect(driver.reads).toHaveLength(1);
  act(() => setOnline(true));
  act(() => { fireEvent.click(more); ControlledObserver.deliver(); ControlledObserver.deliver(); });
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  await act(async () => driver.reads[1].result.reject(new Error("Page failed")));
  const retry = await screen.findByTestId("feed-next-retry");
  const existing = screen.getByTestId(`content-${first.items[0].id}`);
  retry.focus();
  fireEvent.click(retry);
  await waitFor(() => expect(driver.reads).toHaveLength(3));
  await act(async () => driver.reads[2].result.resolve({ ...second, items: [first.items[0], ...second.items] }));
  await screen.findByTestId("feed-end");
  expect(screen.getByTestId("explore-feed")).toHaveFocus();
  expect(screen.getByTestId(`content-${first.items[0].id}`)).toBe(existing);
  const items = client.getQueryData<FeedData>(feedKey(defaultCriteria))!.pages.flatMap(page => page.items);
  expect(new Set(items.map(item => item.id)).size).toBe(36);
  expect(screen.getAllByRole("article").length).toBeLessThan(36);
  act(() => ControlledObserver.deliver());
  expect(driver.reads).toHaveLength(3);
});

it.each(["success", "failure"])("rejects obsolete continuation %s after deep-scroll criteria replacement", async outcome => {
  geometry = feedGeometry(390, 844);
  const driver = scriptedRepository();
  const { first, second } = await pages();
  const coordinator = createInteractionCoordinator();
  const markup = (query: string) => <ExploreFeed repository={driver.repository} coordinator={coordinator}
    criteria={{ query, category: null }} />;
  const view = render(markup("old"), { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  fireEvent.click(await screen.findByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads).toHaveLength(2));
  geometry.scroll(18000);
  view.rerender(markup("new"));
  await waitFor(() => expect(driver.reads).toHaveLength(3));
  expect(driver.reads[2].request).toMatchObject({ query: "new", cursor: null });
  await act(async () => driver.reads[2].result.resolve({ ...first, items: [first.items[1]], nextCursor: null }));
  await screen.findByTestId(`content-${first.items[1].id}`);
  await act(async () => outcome === "success" ? driver.reads[1].result.resolve(second)
    : driver.reads[1].result.reject(new Error("Obsolete failure")));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.queryByTestId(`content-${first.items[0].id}`)).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(driver.reads[1].request.signal?.aborted).toBe(true);
});
