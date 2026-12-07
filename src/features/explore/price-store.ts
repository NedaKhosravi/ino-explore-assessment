import { createStore } from "zustand/vanilla";
import { parsePriceEvent } from "./price-event";
import type { PriceState } from "./price-types";

export function createPriceStore() {
  return createStore<PriceState>()(set => ({
    prices: {},
    connectionStatus: "disconnected",
    applyEvent(input) {
      const event = parsePriceEvent(input);
      if (!event) return;
      set(state => {
        const previous = Object.prototype.hasOwnProperty.call(state.prices, event.productId)
          ? state.prices[event.productId] : undefined;
        if (previous && event.entry.updatedAt <= previous.updatedAt) return state;
        return { prices: { ...state.prices, [event.productId]: {
          ...event.entry, ...(previous ? { previousPrice: previous.price } : {}),
        } } };
      });
    },
    setConnectionStatus(connectionStatus) {
      set(state => state.connectionStatus === connectionStatus ? state : { connectionStatus });
    },
  }));
}
