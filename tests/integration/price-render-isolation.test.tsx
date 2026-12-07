import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@/shared/ui/theme-provider";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { StrictMode, type ComponentProps } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ExploreFeed, PriceProvider, LivePriceStatus, createPriceStore, createInteractionCoordinator } from "@/features/explore";
import { feedKey, defaultCriteria, type FeedData } from "@/features/explore/types";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { priceEvent, priceStreamDriver } from "../helpers/price-stream-driver";
import { createRenderProbe } from "../helpers/price-render-probes";
import { resetOnline, setOnline } from "../helpers/connectivity";

import { feedGeometry } from "../helpers/feed-geometry";
let geometry: ReturnType<typeof feedGeometry> | undefined;
const counts = vi.hoisted(() => new Map<string, number>());
afterEach(() => {
  geometry?.restore(); geometry = undefined;
  resetOnline();
  vi.useRealTimers();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});
vi.mock("@/features/explore/live-price-status", async importOriginal => {
  const actual = await importOriginal<typeof import("@/features/explore/live-price-status")>();
  return { LivePriceStatus: () => {
    counts.set("status", (counts.get("status") ?? 0) + 1);
    return actual.LivePriceStatus();
  } };
});
vi.mock("@/features/explore/feed-list", async importOriginal => {
  const actual = await importOriginal<typeof import("@/features/explore/feed-list")>();
  return { FeedList: (props: ComponentProps<typeof actual.FeedList>) => {
    counts.set("list", (counts.get("list") ?? 0) + 1);
    return actual.FeedList(props);
  } };
});
vi.mock("@/features/explore/feed-item", async importOriginal => {
  const actual = await importOriginal<typeof import("@/features/explore/feed-item")>();
  const { memo } = await import("react");
  type Props = ComponentProps<typeof actual.FeedItem>;
  const inner = actual.FeedItem as unknown as { type: (props: Props) => React.ReactNode };
  return { FeedItem: memo(function ItemProbe(props: Props) {
    const key = `item-${props.content.id}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return inner.type(props);
  }) };
});
vi.mock("@/features/explore/product-card", async importOriginal => {
  const actual = await importOriginal<typeof import("@/features/explore/product-card")>();
  return { ProductCard: (props: ComponentProps<typeof actual.ProductCard>) => {
    const key = `card-${props.contentId}-${props.product.id}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return actual.ProductCard(props);
  } };
});
vi.mock("@/features/explore/product-price", async importOriginal => {
  const actual = await importOriginal<typeof import("@/features/explore/product-price")>();
  return { ProductPrice: (props: ComponentProps<typeof actual.ProductPrice>) => {
    const key = `price-${props.contentId}-${props.productId}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return actual.ProductPrice(props);
  } };
});

it.each([false, true])("renders only matching price boundaries with measured windowing=%s", async measured => {
  if (measured) geometry = feedGeometry(1280, 800);
  counts.clear();
  const { first } = await pages();
  const [a, b] = Object.values(first.products);
  const fixture = { ...first, items: first.items.map((item, index) => index < 2
    ? { ...item, productIds: [a.id, b.id] as readonly [string, ...string[]] } : item) };
  const driver = scriptedRepository();
  const stream = priceStreamDriver();
  const store = createPriceStore();
  const coordinator = createInteractionCoordinator();
  const { client, Wrapper } = queryWrapper();
  const view = render(<StrictMode><ThemeProvider><ThemeToggle /><PriceProvider store={store} client={stream.client}>
    <LivePriceStatus />
    <ExploreFeed repository={driver.repository} coordinator={coordinator} />
  </PriceProvider></ThemeProvider></StrictMode>, { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads.length).toBeGreaterThan(0));
  await act(async () => driver.reads.forEach(read => read.result.resolve(fixture)));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  act(() => stream.emit(priceEvent(b.id, b.price)));
  const before = client.getQueryData<FeedData>(feedKey(defaultCriteria));
  const bEntry = store.getState().prices[b.id];
  const probe = createRenderProbe(counts);
  const baseline = probe.baseline();
  const requests = driver.reads.length;
  const themePriceState = store.getState();
  const offlinePrices = store.getState().prices;
  for (const online of [false, true]) {
    act(() => setOnline(online));
    for (const key of probe.keys()) if (key.startsWith("card-") || key.startsWith("item-")) {
      expect(probe.delta(key, baseline), key).toBe(0);
    }
    expect(store.getState().prices).toBe(offlinePrices);
    expect(client.getQueryData(feedKey(defaultCriteria))).toBe(before);
  }
  const afterConnectivity = store.getState();
  const themeBaseline = probe.baseline();
  for (const dark of [true, false]) {
    fireEvent.click(screen.getByTestId("theme-toggle"));
    expect(document.documentElement.classList.contains("dark")).toBe(dark);
    for (const key of probe.keys()) expect(probe.delta(key, themeBaseline), key).toBe(0);
    expect(client.getQueryData(feedKey(defaultCriteria))).toBe(before);
    expect(store.getState()).toBe(afterConnectivity);
    expect(driver.reads).toHaveLength(requests);
  }
  expect(themePriceState.prices).toBe(afterConnectivity.prices);
  const priceBaseline = probe.baseline();
  vi.useFakeTimers();
  act(() => stream.emit(priceEvent(a.id, 12345)));
  for (const item of fixture.items.slice(0, 2)) {
    const key = `price-${item.id}-${a.id}`;
    expect(screen.getByTestId(key)).toHaveTextContent("$123.45");
    expect(probe.delta(key, priceBaseline)).toBeGreaterThan(0);
  }
  for (const key of probe.keys()) if (!key.startsWith("price-") || !key.endsWith(`-${a.id}`)) {
    expect(probe.delta(key, priceBaseline), key).toBe(0);
  }
  expect(client.getQueryData(feedKey(defaultCriteria))).toBe(before);
  expect(store.getState().prices[b.id]).toBe(bEntry);
  expect(driver.reads).toHaveLength(requests);
  const eventDelta = probe.delta(`price-${fixture.items[0].id}-${a.id}`, baseline);
  const expiryBaseline = probe.baseline();
  act(() => vi.advanceTimersByTime(1000));
  for (const key of probe.keys()) if (!key.startsWith("price-") || !key.endsWith(`-${a.id}`)) {
    expect(probe.delta(key, expiryBaseline), key).toBe(0);
  }
  const expiryDelta = probe.delta(`price-${fixture.items[0].id}-${a.id}`, expiryBaseline);
  expect(expiryDelta).toBeGreaterThan(0);
  const statusBaseline = probe.baseline();
  const priceMap = store.getState().prices;
  act(() => stream.setStatus("reconnecting"));
  for (const key of probe.keys()) if (key !== "status") expect(probe.delta(key, statusBaseline), key).toBe(0);
  expect(probe.delta("status", statusBaseline)).toBeGreaterThan(0);
  expect(store.getState().prices).toBe(priceMap);
  console.info("Strict Mode price evidence", { matchingPriceEvent: eventDelta, matchingPriceExpiry: expiryDelta,
    statusTransition: probe.delta("status", statusBaseline), unrelated: 0, extraReads: driver.reads.length - requests });
  // Positive control: an explicit parent render must be visible to the same counters.
  view.rerender(<StrictMode><ThemeProvider><ThemeToggle /><PriceProvider store={store} client={stream.client}>
    <LivePriceStatus />
    <ExploreFeed repository={driver.repository} coordinator={coordinator} emptyState={<p>Positive control</p>} />
  </PriceProvider></ThemeProvider></StrictMode>);
  expect(probe.delta("list", statusBaseline)).toBeGreaterThan(0);
  view.unmount();
  coordinator.dispose();
  client.clear();
  vi.useRealTimers();
});
