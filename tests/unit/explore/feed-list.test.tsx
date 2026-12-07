import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FeedList } from "@/features/explore/feed-list";
import { createFeedProjection } from "@/features/explore/feed-cache";
import { createInteractionCoordinator } from "@/features/explore";
import { pages, scriptedRepository, queryWrapper } from "../../helpers/explore-driver";

afterEach(() => vi.unstubAllGlobals());

function viewport(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", () => ({
    matches,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
  return {
    listeners,
    resize(next: boolean) { matches = next; act(() => listeners.forEach(listener => listener())); },
  };
}

it("keeps desktop parity, existing card nodes stable when pages append", async () => {
  viewport(true);
  const { first, second } = await pages();
  const driver = scriptedRepository();
  const coordinator = createInteractionCoordinator();
  const projectFeedRows = createFeedProjection();
  const rows = projectFeedRows({ pages: [first], pageParams: [null] });
  const props = { repository: driver.repository, coordinator };
  const view = render(<FeedList rows={rows} {...props} />, { wrapper: queryWrapper().Wrapper });
  const list = screen.getByTestId("explore-list");
  const columns = [...list.children];
  expect(columns).toHaveLength(2);
  for (const [index, column] of columns.entries()) {
    expect([...column.querySelectorAll("article")].map(node => node.getAttribute("data-testid")))
      .toEqual(rows.filter((_, position) => position % 2 === index).map(row => `content-${row.content.id}`));
  }
  const original = rows.map(row => screen.getByTestId(`content-${row.content.id}`));
  view.rerender(<FeedList rows={projectFeedRows({ pages: [first, second], pageParams: [null, first.nextCursor] })} {...props} />);
  expect(screen.getAllByRole("article")).toHaveLength(36);
  original.forEach((node, index) => {
    expect(screen.getByTestId(`content-${rows[index].content.id}`)).toBe(node);
    expect(node.parentElement?.parentElement).toBe(columns[index % 2]);
  });
});

it("uses sequential mobile order, mounts each card once and cleans up the breakpoint listener", async () => {
  const media = viewport(false);
  const { first } = await pages();
  const driver = scriptedRepository();
  const projectFeedRows = createFeedProjection();
  const rows = projectFeedRows({ pages: [first], pageParams: [null] });
  const view = render(<FeedList rows={rows} repository={driver.repository} coordinator={createInteractionCoordinator()} />,
    { wrapper: queryWrapper().Wrapper });
  expect(screen.getAllByRole("article").map(node => node.dataset.testid))
    .toEqual(first.items.map(item => `content-${item.id}`));
  expect(screen.getByTestId("explore-list").children).toHaveLength(20);
  media.resize(true);
  expect(screen.getByTestId("explore-list").children).toHaveLength(2);
  expect(screen.getAllByRole("article")).toHaveLength(20);
  media.resize(false);
  expect(screen.getAllByRole("article").map(node => node.dataset.testid))
    .toEqual(first.items.map(item => `content-${item.id}`));
  view.unmount();
  expect(media.listeners.size).toBe(0);
});
