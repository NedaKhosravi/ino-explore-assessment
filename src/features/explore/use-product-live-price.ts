import { useContext } from "react";
import { useStore } from "zustand";
import { PriceContext } from "./price-provider";
import type { LivePriceEntry } from "./price-types";

// Read-only absence snapshot supports standalone cards; it never owns live session state.
const emptySnapshot = { prices: Object.freeze({}) as Readonly<Record<string, LivePriceEntry | undefined>> };
const emptyStore = {
  getState: () => emptySnapshot,
  getInitialState: () => emptySnapshot,
  subscribe: () => () => {},
};

export function useProductLivePrice(productId: string) {
  const context = useContext(PriceContext);
  return useStore(context?.store ?? emptyStore, state =>
    Object.prototype.hasOwnProperty.call(state.prices, productId) ? state.prices[productId] : undefined);
}
