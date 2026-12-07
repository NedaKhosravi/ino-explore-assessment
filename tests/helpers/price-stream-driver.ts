import { vi } from "vitest";
import type { ConnectionStatus, PriceStreamClient, PriceUpdateEvent } from "@/data";

export function priceStreamDriver() {
  let status: ConnectionStatus = "disconnected";
  const prices = new Set<(event: PriceUpdateEvent) => void>();
  const statuses = new Set<(value: ConnectionStatus) => void>();
  const capturedPrices: ((event: PriceUpdateEvent) => void)[] = [];
  const capturedStatuses: ((value: ConnectionStatus) => void)[] = [];
  function setStatus(value: ConnectionStatus) {
    status = value;
    statuses.forEach(listener => listener(value));
  }
  const client: PriceStreamClient = {
    getStatus: () => status,
    subscribePrice: vi.fn(listener => {
      prices.add(listener);
      capturedPrices.push(listener);
      return () => { prices.delete(listener); };
    }),
    subscribeStatus: vi.fn(listener => {
      statuses.add(listener);
      capturedStatuses.push(listener);
      return () => { statuses.delete(listener); };
    }),
    connect: vi.fn(() => setStatus("connected")),
    disconnect: vi.fn(() => setStatus("disconnected")),
    retry: vi.fn(() => setStatus("connected")),
    dispose: vi.fn(() => { prices.clear(); statuses.clear(); status = "disconnected"; }),
  };
  return { client, setStatus, capturedPrices, capturedStatuses,
    emit: (event: PriceUpdateEvent) => prices.forEach(listener => listener(event)),
    listenerCount: () => prices.size + statuses.size };
}

export function priceEvent(productId = "a", newPrice = 1200, tick = 1): PriceUpdateEvent {
  return { productId, newPrice, timestamp: new Date(Date.UTC(2026, 0, 1) + tick).toISOString() };
}
