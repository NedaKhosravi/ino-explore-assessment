import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { StrictMode } from "react";
import { ExploreFeed, PriceProvider, createPriceStore, createInteractionCoordinator } from "@/features/explore";
import { ProductCard } from "@/features/explore/product-card";
import { feedKey, defaultCriteria, type FeedData } from "@/features/explore/types";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { priceEvent, priceStreamDriver } from "../helpers/price-stream-driver";

it("keeps prices through independent optimistic success and rollback", async () => {
  const { first } = await pages();
  const driver = scriptedRepository();
  const stream = priceStreamDriver();
  const store = createPriceStore();
  const coordinator = createInteractionCoordinator();
  const { client, Wrapper } = queryWrapper();
  const view = render(<PriceProvider store={store} client={stream.client}>
    <ExploreFeed repository={driver.repository} coordinator={coordinator} />
  </PriceProvider>, { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads.length).toBeGreaterThan(0));
  await act(async () => driver.reads.forEach(read => read.result.resolve(first)));
  const item = first.items[0];
  const product = first.products[item.productIds[0]];
  const priceId = `price-${item.id}-${product.id}`;
  await screen.findByTestId(priceId);
  const requestCount = driver.reads.length;
  const before = client.getQueryData<FeedData>(feedKey(defaultCriteria))!;
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await waitFor(() => expect(driver.likes).toHaveLength(1));
  act(() => stream.emit(priceEvent(product.id, 12345)));
  await act(async () => driver.likes[0].result.resolve({ contentId: item.id,
    isLiked: !item.isLiked, likeCount: 123 }));
  expect(screen.getByTestId(priceId)).toHaveTextContent("$123.45");
  await waitFor(() => expect(screen.getByTestId(`like-${item.id}`)).toBeEnabled());
  fireEvent.click(screen.getByTestId(`save-${item.id}`));
  await waitFor(() => expect(driver.saves).toHaveLength(1));
  act(() => stream.emit(priceEvent(product.id, 23456, 2)));
  await act(async () => driver.saves[0].result.reject(new Error("offline")));
  await screen.findByTestId(`save-error-${item.id}`);
  expect(screen.getByTestId(priceId)).toHaveTextContent("$234.56");
  expect(screen.getByTestId(`save-${item.id}`)).toHaveAttribute("aria-pressed", String(item.isSaved));
  const after = client.getQueryData<FeedData>(feedKey(defaultCriteria))!;
  expect(after.pages[0].items[0].likeCount).toBe(123);
  expect(after.pages[0].products).toBe(before.pages[0].products);
  expect(after.pages[0].items[1]).toBe(before.pages[0].items[1]);
  expect(driver.reads).toHaveLength(requestCount);
  view.unmount();
  coordinator.dispose();
  client.clear();
});

it("retains hidden-product events and isolates simultaneous providers", async () => {
  const { first } = await pages();
  const product = Object.values(first.products)[0];
  const left = priceStreamDriver();
  const right = priceStreamDriver();
  const leftStore = createPriceStore();
  const rightStore = createPriceStore();
  const view = render(<PriceProvider store={leftStore} client={left.client}><div /></PriceProvider>);
  act(() => left.emit(priceEvent(product.id, 0)));
  view.rerender(<><PriceProvider store={leftStore} client={left.client}>
    <ProductCard product={product} contentId="left" />
    <ProductCard product={product} contentId="repeat" />
  </PriceProvider><PriceProvider store={rightStore} client={right.client}>
    <ProductCard product={product} contentId="right" />
  </PriceProvider></>);
  expect(screen.getByTestId(`price-left-${product.id}`)).toHaveTextContent("$0.00 USD");
  expect(screen.getByTestId(`price-repeat-${product.id}`)).toHaveTextContent("$0.00 USD");
  expect(screen.getByTestId(`price-change-left-${product.id}`)).toBeEmptyDOMElement();
  expect(screen.getByTestId(`price-right-${product.id}`)).not.toHaveTextContent("$0.00");
  expect(left.listenerCount()).toBe(2);
  expect(right.listenerCount()).toBe(2);
  view.unmount();
  expect(left.listenerCount() + right.listenerCount()).toBe(0);
});

it("keeps one shared stream through pagination, criteria changes and empty results", async () => {
  const { first, second } = await pages();
  const driver = scriptedRepository();
  const stream = priceStreamDriver();
  const store = createPriceStore();
  const coordinator = createInteractionCoordinator();
  const { client, Wrapper } = queryWrapper();
  const tree = (query = "", category: string | null = null) => <StrictMode>
    <PriceProvider store={store} client={stream.client}>
      <ExploreFeed repository={driver.repository} coordinator={coordinator} criteria={{ query, category }} />
    </PriceProvider>
  </StrictMode>;
  const view = render(tree(), { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads.length).toBeGreaterThan(0));
  await act(async () => driver.reads.forEach(read => read.result.resolve(first)));
  await screen.findByTestId("feed-load-more");
  const connects = vi.mocked(stream.client.connect).mock.calls.length;
  const subscriptions = vi.mocked(stream.client.subscribePrice).mock.calls.length;
  act(() => stream.emit(priceEvent("hidden-product", 100)));
  const retained = store.getState().prices;
  fireEvent.click(screen.getByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads.some(read => read.request.cursor)).toBe(true));
  await act(async () => driver.reads.filter(read => read.request.cursor).forEach(read => read.result.resolve(second)));
  await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(36));
  const readCount = driver.reads.length;
  view.rerender(tree("missing", "home"));
  await waitFor(() => expect(driver.reads.length).toBeGreaterThan(readCount));
  await act(async () => driver.reads.slice(readCount).forEach(read => read.result.resolve({ items: [], products: {}, nextCursor: null })));
  await screen.findByTestId("feed-empty");
  expect(store.getState().prices).toBe(retained);
  expect(stream.client.connect).toHaveBeenCalledTimes(connects);
  expect(stream.client.subscribePrice).toHaveBeenCalledTimes(subscriptions);
  expect(stream.listenerCount()).toBe(2);
  view.unmount();
  expect(stream.listenerCount()).toBe(0);
  coordinator.dispose();
  client.clear();
});
