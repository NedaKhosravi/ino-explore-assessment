import { afterEach, expect, it, vi } from "vitest";
import { bindPriceStream } from "@/features/explore/price-stream-binding";
import { createPriceStore } from "@/features/explore/price-store";
import { createMockPriceStream } from "@/data/mock/price-stream";
import { priceEvent, priceStreamDriver } from "../../helpers/price-stream-driver";
import { resetOnline, setOnline } from "../../helpers/connectivity";

afterEach(() => { resetOnline(); vi.useRealTimers(); });

it("keeps last prices, guards retry/events offline and removes connectivity listeners", () => {
  const driver = priceStreamDriver();
  const store = createPriceStore();
  const binding = bindPriceStream(driver.client, store);
  driver.emit(priceEvent());
  const prices = store.getState().prices;
  setOnline(false);
  expect(driver.client.disconnect).toHaveBeenCalledOnce();
  expect(store.getState().connectionStatus).toBe("disconnected");
  binding.retry();
  driver.capturedPrices[0](priceEvent("a", 5000, 2));
  expect(store.getState().prices).toBe(prices);
  expect(driver.client.retry).not.toHaveBeenCalled();
  setOnline(true);
  expect(driver.client.retry).toHaveBeenCalledOnce();
  expect(store.getState().connectionStatus).toBe("connected");
  binding.release();
  setOnline(false);
  setOnline(true);
  expect(driver.client.retry).toHaveBeenCalledOnce();
  expect(driver.listenerCount()).toBe(0);
});

it("does not connect on an offline mount and recovers on online", () => {
  setOnline(false);
  const driver = priceStreamDriver();
  const binding = bindPriceStream(driver.client, createPriceStore());
  expect(driver.client.connect).not.toHaveBeenCalled();
  setOnline(true);
  expect(driver.client.retry).toHaveBeenCalledOnce();
  binding.release();
});

it("cancels reconnect timers offline and preserves bounded recovery after online", () => {
  vi.useFakeTimers();
  const source = createMockPriceStream({ connectionOutcomes: [false, false, false, false, true],
    retryDelaysMs: [10, 20, 40] });
  const store = createPriceStore();
  const binding = bindPriceStream(source.client, store);
  expect(store.getState().connectionStatus).toBe("reconnecting");
  setOnline(false);
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(1000);
  expect(store.getState().connectionStatus).toBe("disconnected");
  setOnline(true);
  vi.advanceTimersByTime(70);
  expect(store.getState().connectionStatus).toBe("connected");
  binding.release();
  expect(vi.getTimerCount()).toBe(0);
  expect(source.controls.listenerCount()).toBe(0);
  source.client.dispose();
});
