import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { FeedList } from "@/features/explore/feed-list";
import { createInteractionCoordinator } from "@/features/explore";
import { queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { largeFeed } from "../helpers/large-feed";
import { feedGeometry } from "../helpers/feed-geometry";

let geometry: ReturnType<typeof feedGeometry>;
afterEach(() => geometry?.restore());

it("pins one focused card and transfers Tab/Shift+Tab across an unmounted logical boundary", async () => {
  geometry = feedGeometry(390, 844);
  const rows = await largeFeed(36);
  const view = render(<FeedList rows={rows} {...scriptedRepository()}
    coordinator={createInteractionCoordinator()} />, { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true"));
  const save = screen.getByTestId("save-fixture-0");
  fireEvent.focus(save);
  save.focus();
  geometry.scroll(20000);
  expect(save).toHaveFocus();
  expect(screen.queryByTestId("content-fixture-1")).not.toBeInTheDocument();
  fireEvent.keyDown(save, { key: "Tab" });
  expect(screen.getByTestId("like-fixture-1")).toHaveFocus();
  fireEvent.keyDown(screen.getByTestId("like-fixture-1"), { key: "Tab", shiftKey: true });
  expect(screen.getByTestId("save-fixture-0")).toHaveFocus();
  expect(screen.getAllByRole("article").length).toBeLessThanOrEqual(25);
  view.unmount();
  expect(geometry.observers.size).toBe(0);
});

it("skips a card without enabled controls and allows exit at true boundaries", async () => {
  geometry = feedGeometry(390, 844);
  const rows = await largeFeed(3);
  render(<FeedList rows={rows} {...scriptedRepository()} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true"));
  screen.getByTestId("content-fixture-1").querySelectorAll("button")
    .forEach(button => { button.disabled = true; });
  fireEvent.keyDown(screen.getByTestId("save-fixture-0"), { key: "Tab" });
  await waitFor(() => expect(screen.getByTestId("like-fixture-2")).toHaveFocus());
  expect(fireEvent.keyDown(screen.getByTestId("save-fixture-2"), { key: "Tab" })).toBe(true);
  expect(fireEvent.keyDown(screen.getByTestId("like-fixture-0"), { key: "Tab", shiftKey: true })).toBe(true);
});

it("does not replay completed keyboard focus transfers when rows update", async () => {
  geometry = feedGeometry(390, 844);
  const rows = await largeFeed(3);
  const dependencies = { repository: scriptedRepository().repository, coordinator: createInteractionCoordinator() };
  const view = render(<FeedList rows={rows} {...dependencies} />, { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true"));
  fireEvent.keyDown(screen.getByTestId("save-fixture-0"), { key: "Tab" });
  expect(screen.getByTestId("like-fixture-1")).toHaveFocus();
  screen.getByTestId("like-fixture-2").focus();
  view.rerender(<FeedList rows={[...rows]} {...dependencies} />);
  expect(screen.getByTestId("like-fixture-2")).toHaveFocus();
});
