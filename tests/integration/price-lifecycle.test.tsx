import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMockPriceStream } from "@/data/mock";
import type { Product } from "@/data";
import { PriceProvider, createPriceStore } from "@/features/explore";
import { LivePriceStatus } from "@/features/explore/live-price-status";
import { ProductCard } from "@/features/explore/product-card";
import { priceEvent, priceStreamDriver } from "../helpers/price-stream-driver";

const product: Product = { id: "a", title: "A", brand: "Studio", image: "https://example.com/a.jpg",
  price: 1000, currency: "USD", category: "home", stockStatus: "in_stock" };
beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("retains prices through exact bounded retries, exhaustion and manual recovery", () => {
  const stream = createMockPriceStream({ products: [product] });
  const store = createPriceStore();
  const view = render(<StrictMode><PriceProvider store={store} client={stream.client}>
    <LivePriceStatus /><ProductCard product={product} contentId="c" />
  </PriceProvider></StrictMode>);
  expect(stream.controls.listenerCount()).toBe(2);
  act(() => stream.controls.emitPrice(priceEvent("a", 1200)));
  const retained = store.getState().prices.a;
  stream.controls.setConnectionOutcomes([false, false, false]);
  act(() => stream.controls.simulateDisconnect());
  expect(screen.getByTestId("price-stream-status")).toHaveTextContent("Reconnecting prices");
  expect(store.getState().prices.a).toBe(retained);
  expect(vi.getTimerCount()).toBe(2); // One recovery timer and one local feedback timer.
  act(() => vi.advanceTimersByTime(999));
  expect(stream.client.getStatus()).toBe("reconnecting");
  act(() => vi.advanceTimersByTime(1)); // First failure at +1s.
  expect(vi.getTimerCount()).toBe(1);
  act(() => vi.advanceTimersByTime(2000)); // Second failure at +3s.
  expect(stream.client.getStatus()).toBe("reconnecting");
  act(() => vi.advanceTimersByTime(3999));
  expect(stream.client.getStatus()).toBe("reconnecting");
  act(() => vi.advanceTimersByTime(1)); // Third failure at +7s.
  expect(screen.getByTestId("price-stream-status")).toHaveTextContent("Prices disconnected");
  expect(vi.getTimerCount()).toBe(0);
  expect(screen.getByTestId("price-c-a")).toHaveTextContent("$12.00");
  act(() => vi.advanceTimersByTime(60000));
  expect(stream.client.getStatus()).toBe("disconnected");
  stream.controls.setConnectionOutcomes([true]);
  fireEvent.click(screen.getByRole("button", { name: "Retry live prices" }));
  expect(stream.client.getStatus()).toBe("connected");
  act(() => stream.controls.emitPrice(priceEvent("a", 1300, 2)));
  expect(screen.getByTestId("price-c-a")).toHaveTextContent("$13.00");
  view.unmount();
  expect(stream.controls.listenerCount()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
  stream.client.dispose();
});

it.each([false, true])("cancels producer/recovery work on unmount (reconnecting=%s)", reconnecting => {
  const stream = createMockPriceStream({ products: [product] });
  const store = createPriceStore();
  const view = render(<PriceProvider store={store} client={stream.client}><LivePriceStatus /></PriceProvider>);
  if (reconnecting) {
    stream.controls.setConnectionOutcomes([false, false, false]);
    act(() => stream.controls.simulateDisconnect());
  }
  view.unmount();
  const stopped = store.getState();
  expect(stream.controls.listenerCount()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
  act(() => vi.advanceTimersByTime(60000));
  expect(store.getState()).toBe(stopped);
  stream.client.dispose();
});

it("recovers initial failure and a subsequent drop before exhaustion", () => {
  const stream = createMockPriceStream({ products: [product], connectionOutcomes: [false, false, true] });
  const view = render(<PriceProvider store={createPriceStore()} client={stream.client}><LivePriceStatus /></PriceProvider>);
  expect(stream.client.getStatus()).toBe("reconnecting");
  act(() => vi.advanceTimersByTime(3000));
  expect(stream.client.getStatus()).toBe("connected");
  stream.controls.setConnectionOutcomes([false, true]);
  act(() => stream.controls.simulateDisconnect());
  fireEvent.click(screen.getByRole("button", { name: "Retry live prices" }));
  act(() => vi.advanceTimersByTime(3000));
  expect(stream.client.getStatus()).toBe("connected");
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
  stream.client.dispose();
});

it("ignores captured callbacks after provider replay, replacement and removal", () => {
  const driver = priceStreamDriver();
  const store = createPriceStore();
  const view = render(<StrictMode><PriceProvider store={store} client={driver.client}>
    <ProductCard product={product} contentId="c" />
  </PriceProvider></StrictMode>);
  const active = store.getState();
  act(() => driver.capturedPrices[0](priceEvent()));
  expect(store.getState()).toBe(active);
  view.unmount();
  const stopped = store.getState();
  act(() => {
    driver.capturedPrices.forEach(listener => listener(priceEvent("a", 9999, 3)));
    driver.capturedStatuses.forEach(listener => listener("reconnecting"));
  });
  expect(store.getState()).toBe(stopped);
  expect(driver.listenerCount()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});
