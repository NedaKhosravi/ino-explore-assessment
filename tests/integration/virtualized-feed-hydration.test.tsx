import { act, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { FeedList } from "@/features/explore/feed-list";
import { createInteractionCoordinator } from "@/features/explore";
import { queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { largeFeed } from "../helpers/large-feed";

afterEach(() => vi.unstubAllGlobals());

it("hydrates the responsive desktop fallback without measurements or warnings", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const rows = await largeFeed();
  const { Wrapper } = queryWrapper();
  const props = { rows, repository: scriptedRepository().repository, coordinator: createInteractionCoordinator() };
  const markup = <Wrapper><FeedList {...props} /></Wrapper>;
  const container = document.createElement("div");
  container.innerHTML = renderToString(markup);
  document.body.append(container);
  expect(container.querySelectorAll('[role="presentation"]')).toHaveLength(2);
  const errors = vi.fn();
  let root: ReturnType<typeof hydrateRoot>;
  await act(async () => { root = hydrateRoot(container, markup, { onRecoverableError: errors }); });
  const list = container.querySelector('[data-testid="explore-list"]')!;
  expect(list.getAttribute("data-windowed")).toBe("false");
  [...list.children].forEach((column, parity) => {
    expect([...column.querySelectorAll("article")].map(node => node.getAttribute("data-testid")))
      .toEqual(rows.filter((_, index) => index % 2 === parity).map(row => `content-${row.content.id}`));
  });
  expect(errors).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  container.remove();
});

it("keeps all discoveries readable in zero-layout mobile environments", async () => {
  const rows = await largeFeed(36);
  const { Wrapper } = queryWrapper();
  render(<FeedList rows={rows} repository={scriptedRepository().repository}
    coordinator={createInteractionCoordinator()} />, { wrapper: Wrapper });
  await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(36));
  expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "false");
  expect(screen.getAllByRole("article").map(node => node.dataset.testid))
    .toEqual(rows.map(row => `content-${row.content.id}`));
});
