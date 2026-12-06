import { act, render, screen, waitFor, fireEvent } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ExploreFeed, createInteractionCoordinator } from "@/features/explore";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";

afterEach(() => vi.useRealTimers());

it.each(["initial success", "initial failure", "continuation success", "continuation failure"])(
  "rejects obsolete %s when a source ignores cancellation", async scenario => {
    const { first, second } = await pages();
    const driver = scriptedRepository();
    const coordinator = createInteractionCoordinator();
    const feed = (query: string) => <StrictMode><ExploreFeed repository={driver.repository} coordinator={coordinator}
      criteria={{ query, category: null }} /></StrictMode>;
    const view = render(feed("old"), { wrapper: queryWrapper().Wrapper });
    await waitFor(() => expect(driver.reads.length).toBeGreaterThan(0));
    if (scenario.startsWith("continuation")) {
      await act(async () => driver.reads.forEach(read => read.result.resolve(first)));
      fireEvent.click(await screen.findByTestId("feed-load-more"));
      await waitFor(() => expect(driver.reads.some(read => read.request.cursor)).toBe(true));
    }
    const obsolete = [...driver.reads];
    view.rerender(feed("new"));
    await waitFor(() => expect(driver.reads.some(read => read.request.query === "new")).toBe(true));
    const current = driver.reads.find(read => read.request.query === "new" && !read.request.signal?.aborted)!;
    await act(async () => current.result.resolve({ ...first, items: [first.items[1]], nextCursor: null }));
    await screen.findByTestId(`content-${first.items[1].id}`);
    await act(async () => obsolete.forEach(read => scenario.endsWith("failure")
      ? read.result.reject(new Error("late obsolete error")) : read.result.resolve(second)));
    const pending = scenario.startsWith("continuation") ? obsolete.filter(read => read.request.cursor) : obsolete;
    expect(pending.every(read => read.request.signal?.aborted)).toBe(true);
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByTestId(`content-${second.items[0].id}`)).not.toBeInTheDocument();
    view.unmount();
    expect(current.request.signal?.aborted).toBe(false); // Completed requests need no cancellation.
    expect(coordinator.waiterCount).toBe(0);
  });
