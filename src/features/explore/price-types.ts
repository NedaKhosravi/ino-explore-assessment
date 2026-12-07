import type { StoreApi } from "zustand/vanilla";
import type { ConnectionStatus } from "@/data";

export interface LivePriceEntry {
  readonly price: number;
  readonly previousPrice?: number;
  readonly updatedAt: number;
}

export interface PriceState {
  readonly prices: Readonly<Record<string, LivePriceEntry | undefined>>;
  readonly connectionStatus: ConnectionStatus;
  applyEvent(input: unknown): void;
  setConnectionStatus(status: ConnectionStatus): void;
}

export type PriceStore = StoreApi<PriceState>;
export interface PriceBinding {
  retry(): void;
  release(): void;
}
