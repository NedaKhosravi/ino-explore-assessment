"use client";

import { useContext } from "react";
import { useStore } from "zustand";
import { Badge, Button } from "@/shared/ui";
import { PriceContext } from "./price-provider";

export function LivePriceStatus() {
  const context = useContext(PriceContext);
  if (!context) throw new Error("LivePriceStatus requires PriceProvider");
  const status = useStore(context.store, state => state.connectionStatus);
  const label = status === "connected" ? "Live prices"
    : status === "reconnecting" ? "Reconnecting prices" : "Prices disconnected";
  return <div className="flex min-h-11 flex-wrap items-center gap-2">
    <span role="status" aria-live="polite" data-testid="price-stream-status">
      <Badge data-testid="price-stream-badge"
        variant={status === "connected" ? "success" : status === "reconnecting" ? "warning" : "neutral"}>
        {label}
      </Badge>
    </span>
    <Button data-testid="price-stream-retry" aria-label="Retry live prices"
      disabled={status !== "disconnected"} onClick={context.retry}>Retry prices</Button>
  </div>;
}
