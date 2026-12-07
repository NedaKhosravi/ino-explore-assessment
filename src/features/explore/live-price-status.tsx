"use client";

import { useContext } from "react";
import { useStore } from "zustand";
import { Badge, Button } from "@/shared/ui";
import { PriceContext } from "./price-provider";
import { useOnlineStatus } from "@/shared/use-online-status";

export function LivePriceStatus() {
  const online = useOnlineStatus();
  const context = useContext(PriceContext);
  if (!context) throw new Error("LivePriceStatus requires PriceProvider");
  const status = useStore(context.store, state => state.connectionStatus);
  const label = status === "connected" ? "Live prices"
    : status === "reconnecting" ? "Reconnecting prices" : "Prices disconnected";
  return <div className="flex min-h-11 flex-wrap items-center gap-2">
    <span role="status" aria-live="polite" data-testid="price-stream-status">
      <Badge data-testid="price-stream-badge"
        className="items-center"
        variant={status === "connected" ? "success" : status === "reconnecting" ? "warning" : "neutral"}>
        {status === "connected" && <span aria-hidden="true"
          className="mr-1.5 size-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" />}{label}
      </Badge>
    </span>
    <Button data-testid="price-stream-retry" aria-label="Retry live prices"
      className={status === "connected" ? "sr-only" : "rounded-full"}
      disabled={!online || status !== "disconnected"} onClick={context.retry}>Retry prices</Button>
  </div>;
}
