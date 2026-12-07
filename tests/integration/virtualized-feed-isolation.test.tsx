import { act, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it } from "vitest";
import { FeedList } from "@/features/explore/feed-list";
import { createInteractionCoordinator, PriceProvider, createPriceStore } from "@/features/explore";
import { priceStreamDriver, priceEvent } from "../helpers/price-stream-driver";
import { largeFeed } from "../helpers/large-feed";
import { feedGeometry } from "../helpers/feed-geometry";
import { queryWrapper, scriptedRepository } from "../helpers/explore-driver";

let geometry: ReturnType<typeof feedGeometry>;
afterEach(() => geometry?.restore());

it("retains hidden prices and one shared session while windows mount/unmount", async () => {
  geometry = feedGeometry(390, 844);
  const rows = await largeFeed();
  const stream = priceStreamDriver();
  const store = createPriceStore();
  const view = render(<StrictMode><PriceProvider store={store} client={stream.client}>
    <FeedList rows={rows} {...scriptedRepository()} coordinator={createInteractionCoordinator()} />
  </PriceProvider></StrictMode>, { wrapper: queryWrapper().Wrapper });
  await waitFor(() => expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true"));
  const subscriptions = stream.capturedPrices.length;
  expect(stream.listenerCount()).toBe(2);
  geometry.scroll(18000);
  expect(screen.queryByTestId("content-fixture-0")).not.toBeInTheDocument();
  const product = rows[0].products[0];
  act(() => stream.emit(priceEvent(product.id, 12345)));
  geometry.scroll(0);
  expect(screen.getByTestId(`price-fixture-0-${product.id}`)).toHaveTextContent("$123.45");
  expect(stream.capturedPrices.length).toBe(subscriptions);
  expect(stream.listenerCount()).toBe(2);
  view.unmount();
  expect(stream.listenerCount()).toBe(0);
  const finalState = store.getState();
  act(() => stream.capturedPrices.forEach(callback => callback(priceEvent(product.id, 99999, 2))));
  expect(store.getState()).toBe(finalState);
  expect(geometry.observers.size).toBe(0);
});
