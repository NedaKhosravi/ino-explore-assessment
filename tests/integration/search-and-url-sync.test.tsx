import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ExploreClient } from "@/app/explore-client";
import { createInteractionCoordinator, createPriceStore } from "@/features/explore";
import { priceStreamDriver } from "../helpers/price-stream-driver";
import { createMockExploreRepository } from "@/data/mock";
import { createNavigationDriver } from "../helpers/navigation-driver";
import { queryWrapper } from "../helpers/explore-driver";

const navigation = createNavigationDriver();
vi.mock("next/navigation", () => ({
  useRouter: () => navigation.useRouter(),
  useSearchParams: () => navigation.useSearchParams(),
  usePathname: () => navigation.usePathname(),
}));
beforeEach(() => navigation.reset());
afterEach(() => vi.useRealTimers());

function mount(options: { initialFailure?: boolean; continuationFailure?: boolean; empty?: boolean } = {}) {
  const source = createMockExploreRepository({ latencyMs: 0 });
  const reads = vi.spyOn(source.repository, "getExploreFeed");
  if (options.initialFailure) source.controls.failNext({ operation: "feed" });
  if (options.continuationFailure) source.controls.failOnCall({ operation: "feed", call: 2 });
  if (options.empty) reads.mockResolvedValue({ items: [], products: {}, nextCursor: null });
  const coordinator = createInteractionCoordinator();
  const stream = priceStreamDriver();
  const create = () => ({ repository: source.repository, coordinator, priceStream: stream.client, priceStore: createPriceStore(),
    dispose() { stream.client.dispose(); coordinator.dispose(); source.dispose(); } });
  const view = render(<ExploreClient create={create} />, { wrapper: queryWrapper().Wrapper });
  return { ...view, source, reads };
}

it("searches each supported field and combines category at content level", async () => {
  const view = mount();
  await screen.findAllByRole("article");
  const all = await view.source.repository.getExploreFeed({ limit: 100 });
  const item = all.items[0];
  for (const term of [item.caption, item.creator.displayName, all.products[item.productIds[0]].title]) {
    act(() => navigation.history(`/?q=${encodeURIComponent(` ${term.toUpperCase()} `)}`));
    await waitFor(() => expect(view.reads.mock.lastCall?.[0].query).toBe(term.toLowerCase()));
    await screen.findByTestId(`content-${item.id}`);
    const expected = await view.source.repository.getExploreFeed({ query: term, limit: 20 });
    await waitFor(() => expect(screen.getAllByRole("article").map(article => article.dataset.testid))
      .toEqual(expected.items.map(content => `content-${content.id}`)));
  }
  act(() => navigation.history("/"));
  await screen.findAllByRole("article");
  for (const category of ["fashion", "beauty", "home", "electronics", "fitness", ""]) {
    fireEvent.change(screen.getByTestId("search-category"), { target: { value: category } });
    const expected = await view.source.repository.getExploreFeed({ category: category || null, limit: 20 });
    await waitFor(() => expect(screen.getAllByRole("article").map(article => article.dataset.testid))
      .toEqual(expected.items.map(content => `content-${content.id}`)));
  }
});

it("requests replacement at 300 ms, then accepts URL and fetches separately", async () => {
  const view = mount();
  await screen.findAllByRole("article");
  navigation.delay();
  vi.useFakeTimers();
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "st" } });
  await act(async () => vi.advanceTimersByTimeAsync(200));
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "studio" } });
  await act(async () => vi.advanceTimersByTimeAsync(299));
  expect(navigation.requests).toHaveLength(0);
  const readsBefore = view.reads.mock.calls.length;
  await act(async () => vi.advanceTimersByTimeAsync(1));
  expect(navigation.requests).toEqual([{ href: "/?q=studio", options: { scroll: false } }]);
  expect(window.location.search).toBe("");
  expect(view.reads.mock.calls.length).toBe(readsBefore);
  await act(async () => { navigation.accept(); await vi.advanceTimersByTimeAsync(10); });
  expect(window.location.search).toBe("?q=studio");
  expect(view.reads.mock.lastCall?.[0]).toMatchObject({ query: "studio", cursor: null, limit: 20 });
  view.unmount();
});

it("hydrates a direct filtered URL immediately and restores it on remount", async () => {
  navigation.reset("/?q=linen&category=fashion");
  const first = mount();
  await screen.findAllByRole("article");
  expect(first.reads.mock.calls[0][0]).toMatchObject({ query: "linen", category: "fashion", cursor: null, limit: 20 });
  expect(screen.getByTestId("search-input")).toHaveValue("linen");
  expect(screen.getByTestId("search-category")).toHaveValue("fashion");
  first.unmount();
  const reloaded = mount();
  await screen.findAllByRole("article");
  expect(reloaded.reads.mock.calls[0][0]).toMatchObject({ query: "linen", category: "fashion" });
  expect(reloaded.reads.mock.calls.every(([request]) => request.query === "linen")).toBe(true);
});

it("clears filtered emptiness in one action and restores focus without scrolling", async () => {
  navigation.reset("/?q=absolutely-no-matches&category=home&keep=a#finds");
  mount();
  const clear = await screen.findByTestId("search-clear-filters");
  expect(screen.getByTestId("search-empty")).toHaveAttribute("role", "status");
  const input = screen.getByTestId("search-input");
  const focus = vi.spyOn(input, "focus");
  vi.useFakeTimers();
  fireEvent.change(input, { target: { value: "discard-this-draft" } });
  fireEvent.click(clear);
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  expect(input).toHaveFocus();
  expect(input).toHaveValue("");
  expect(screen.getByTestId("search-category")).toHaveValue("");
  expect(window.location.search).toBe("?keep=a");
  expect(window.location.hash).toBe("#finds");
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  // The newly mounted query schedules its mock delay after the preparation commit.
  await act(async () => vi.advanceTimersByTimeAsync(20));
  expect(navigation.requests).toHaveLength(1);
  vi.useRealTimers();
  expect(await screen.findAllByRole("article")).toHaveLength(20);
  expect(screen.queryByTestId("search-empty")).not.toBeInTheDocument();
});

it("combines search and category even when different linked products match", async () => {
  navigation.reset("/?q=Linen+Weekend+Shirt&category=beauty");
  mount();
  await screen.findByTestId("content-content-001");
  expect(screen.getByTestId("product-content-001-product-001")).toHaveTextContent("Linen Weekend Shirt");
  expect(screen.getByTestId("product-content-001-product-008")).toHaveTextContent("Hydrating Lip Balm");
  const readsBefore = navigation.requests.length;
  fireEvent.click(screen.getByTestId("search-clear"));
  expect(screen.getByTestId("search-category")).toHaveValue("beauty");
  expect(new URLSearchParams(window.location.search).has("q")).toBe(false);
  expect(navigation.requests).toHaveLength(readsBefore + 1);
});

it("distinguishes initial errors from filtered emptiness and retries current criteria", async () => {
  navigation.reset("/?q=no-matches&category=home");
  const view = mount({ initialFailure: true });
  fireEvent.click(await screen.findByTestId("feed-retry"));
  await screen.findByTestId("search-empty");
  expect(view.reads.mock.calls.every(([request]) => request.query === "no-matches" && request.category === "home"))
    .toBe(true);
  expect(screen.queryByTestId("feed-empty")).not.toBeInTheDocument();
});

it("retains content on continuation failure and exposes a working retry", async () => {
  mount({ continuationFailure: true });
  expect(await screen.findAllByRole("article")).toHaveLength(20);
  fireEvent.click(screen.getByTestId("feed-load-more"));
  const retry = await screen.findByTestId("feed-next-retry");
  expect(screen.getAllByRole("article")).toHaveLength(20);
  expect(screen.getByTestId("search-input")).toBeEnabled();
  fireEvent.click(retry);
  await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(36));
});

it("keeps unfiltered emptiness general rather than offering Clear filters", async () => {
  mount({ empty: true });
  await screen.findByTestId("feed-empty");
  expect(screen.queryByTestId("search-clear-filters")).not.toBeInTheDocument();
});

it("keeps the same focused input mounted through a criteria transition", async () => {
  mount();
  await screen.findAllByRole("article");
  const input = screen.getByTestId("search-input");
  input.focus();
  act(() => navigation.history("/?q=linen&category=fashion"));
  expect(screen.getByTestId("search-input")).toBe(input);
  expect(input).toHaveFocus();
  await screen.findAllByRole("article");
  expect(input).toHaveFocus();
});
