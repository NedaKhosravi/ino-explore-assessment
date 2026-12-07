import { act, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it } from "vitest";
import { FeedList } from "@/features/explore/feed-list";
import { createInteractionCoordinator } from "@/features/explore";
import { queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { largeFeed } from "../helpers/large-feed";
import { feedGeometry } from "../helpers/feed-geometry";

let geometry: ReturnType<typeof feedGeometry>;
afterEach(() => geometry?.restore());

it.each([390, 1280])("preserves append identity, measures dynamic heights, and cleans Strict Mode observers at %i", async width => {
  geometry = feedGeometry(width, 844);
  const rows = await largeFeed();
  const dependencies = { repository: scriptedRepository().repository, coordinator: createInteractionCoordinator() };
  const markup = (count: number, key = "") => <StrictMode><FeedList rows={rows.slice(0, count)}
    criteriaKey={key} {...dependencies} /></StrictMode>;
  const view = render(markup(20), { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true"));
  const first = screen.getByTestId("content-fixture-0");
  view.rerender(markup(36));
  expect(screen.getByTestId("content-fixture-0")).toBe(first);
  geometry.scroll(3500);
  const slots = () => [...screen.getByTestId("explore-list").querySelectorAll<HTMLElement>("[data-feed-index]")];
  const anchor = slots().find(node => node.getBoundingClientRect().bottom > 0)!;
  const before = anchor.getBoundingClientRect().top;
  const anchorIndex = Number(anchor.dataset.feedIndex);
  const previous = anchorIndex - (width >= 768 ? 2 : 1);
  if (previous >= 0) geometry.measure(previous, 1500);
  expect(Math.abs(anchor.getBoundingClientRect().top - before)).toBeLessThanOrEqual(2);
  geometry.resize(width >= 768 ? 390 : 1280);
  await waitFor(() => expect(screen.getAllByRole("article").length).toBeLessThanOrEqual(24));
  act(() => view.rerender(markup(3, "new")));
  expect(screen.getAllByRole("article").length).toBeGreaterThan(0);
  expect(screen.getAllByRole("article").every(article => Number(article.dataset.testid?.split("-").at(-1)) < 3)).toBe(true);
  view.unmount();
  expect(geometry.observers.size).toBe(0);
  expect(geometry.mediaListeners.size).toBe(0);
});
