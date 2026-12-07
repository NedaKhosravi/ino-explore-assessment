import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PriceProvider, createPriceStore } from "@/features/explore";
import { ProductCard } from "@/features/explore/product-card";
import type { Product } from "@/data";
import { priceEvent, priceStreamDriver } from "../../helpers/price-stream-driver";

const product: Product = { id: "a", title: "A", brand: "Studio", image: "https://example.com/a.jpg",
  price: 1000, currency: "USD", category: "home", stockStatus: "in_stock" };
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup(cached = false) {
  const driver = priceStreamDriver();
  const store = createPriceStore();
  if (cached) store.getState().applyEvent(priceEvent());
  const view = render(<PriceProvider store={store} client={driver.client}>
    <ProductCard product={product} contentId="c" />
  </PriceProvider>);
  return { ...view, driver, store };
}
const cue = () => screen.getByTestId("price-change-c-a");

it("preserves a cue at 500ms through newer same-price events to the original expiry", () => {
  const { driver } = setup();
  act(() => driver.emit(priceEvent()));
  expect(cue()).toHaveTextContent("Price increased");
  act(() => vi.advanceTimersByTime(500));
  act(() => driver.emit(priceEvent("a", 1200, 2)));
  expect(cue()).toHaveTextContent("Price increased");
  act(() => vi.advanceTimersByTime(499));
  expect(cue()).toHaveTextContent("Price increased");
  act(() => vi.advanceTimersByTime(1));
  expect(cue()).toBeEmptyDOMElement();
  act(() => driver.emit(priceEvent("a", 1200, 3)));
  expect(cue()).toBeEmptyDOMElement();
  expect(vi.getTimerCount()).toBe(0);
});

it("restarts only on changed prices and compares the first update with fallback", () => {
  const { driver } = setup();
  act(() => driver.emit(priceEvent("a", 900)));
  expect(cue()).toHaveTextContent("Price decreased");
  act(() => vi.advanceTimersByTime(500));
  act(() => driver.emit(priceEvent("a", 1100, 2)));
  expect(cue()).toHaveTextContent("Price increased");
  act(() => vi.advanceTimersByTime(999));
  expect(cue()).toHaveTextContent("Price increased");
  act(() => vi.advanceTimersByTime(1));
  expect(cue()).toBeEmptyDOMElement();
});

it("does not flash historical cached prices or create a cue for an unchanged first event", () => {
  const view = setup(true);
  expect(screen.getByText("$12.00")).toBeVisible();
  expect(cue()).toBeEmptyDOMElement();
  view.unmount();
  const fresh = setup();
  act(() => fresh.driver.emit(priceEvent("a", 1000)));
  expect(cue()).toBeEmptyDOMElement();
});

it("clears feedback work on unmount and product identity change", () => {
  const { driver, store, rerender, unmount } = setup();
  act(() => driver.emit(priceEvent()));
  expect(vi.getTimerCount()).toBe(1);
  rerender(<PriceProvider store={store} client={driver.client}>
    <ProductCard product={{ ...product, id: "b" }} contentId="c" />
  </PriceProvider>);
  expect(screen.getByTestId("price-change-c-b")).toBeEmptyDOMElement();
  expect(vi.getTimerCount()).toBe(0);
  act(() => driver.emit(priceEvent("b", 0, 2)));
  expect(screen.getByText("$0.00")).toBeVisible();
  unmount();
  expect(vi.getTimerCount()).toBe(0);
  expect(driver.listenerCount()).toBe(0);
});
