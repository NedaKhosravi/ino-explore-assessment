import type { PriceUpdateEvent } from "../types";

export type ConnectionStatus = "connected" | "disconnected" | "reconnecting";
export type Unsubscribe = () => void;
export interface PriceStreamClient {
  getStatus(): ConnectionStatus;
  subscribePrice(listener: (event: PriceUpdateEvent) => void): Unsubscribe;
  subscribeStatus(listener: (status: ConnectionStatus) => void): Unsubscribe;
  connect(): void;
  disconnect(): void;
  retry(): void;
  dispose(): void;
}
