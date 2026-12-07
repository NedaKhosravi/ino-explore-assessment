import type { PriceStreamClient } from "@/data";
import type { PriceBinding, PriceStore } from "./price-types";
import { isOnline } from "@/shared/use-online-status";

export function bindPriceStream(client: PriceStreamClient, store: PriceStore): PriceBinding {
  let active = true;
  const offPrice = client.subscribePrice(event => {
    if (active && isOnline()) store.getState().applyEvent(event);
  });
  const offStatus = client.subscribeStatus(status => {
    if (active) store.getState().setConnectionStatus(status);
  });
  store.getState().setConnectionStatus(client.getStatus());
  const offline = () => { if (active) client.disconnect(); };
  const online = () => { if (active && isOnline()) client.retry(); };
  if (typeof window !== "undefined") {
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
  }
  if (isOnline()) client.connect(); else client.disconnect();
  store.getState().setConnectionStatus(client.getStatus());
  return {
    retry() {
      if (active && isOnline() && client.getStatus() === "disconnected") client.retry();
    },
    release() {
      if (!active) return;
      active = false;
      if (typeof window !== "undefined") {
        window.removeEventListener("offline", offline);
        window.removeEventListener("online", online);
      }
      offPrice();
      offStatus();
      client.disconnect();
    },
  };
}
