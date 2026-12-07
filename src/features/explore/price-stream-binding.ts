import type { PriceStreamClient } from "@/data";
import type { PriceBinding, PriceStore } from "./price-types";

export function bindPriceStream(client: PriceStreamClient, store: PriceStore): PriceBinding {
  let active = true;
  const offPrice = client.subscribePrice(event => {
    if (active) store.getState().applyEvent(event);
  });
  const offStatus = client.subscribeStatus(status => {
    if (active) store.getState().setConnectionStatus(status);
  });
  store.getState().setConnectionStatus(client.getStatus());
  client.connect();
  store.getState().setConnectionStatus(client.getStatus());
  return {
    retry() {
      if (active && client.getStatus() === "disconnected") client.retry();
    },
    release() {
      if (!active) return;
      active = false;
      offPrice();
      offStatus();
      client.disconnect();
    },
  };
}
