import type { ConnectionStatus, PriceStreamClient, Unsubscribe } from "../contracts/price-stream-client";
import type { PriceUpdateEvent, Product } from "../types";
import { invalid } from "../errors";
import { milliseconds } from "./controls";
import { createSeed } from "./seed";
import { createPriceEvents } from "./price-events";
import { createReconnect } from "./reconnect";

export interface StreamOptions {
  readonly products?: readonly Product[];
  readonly intervalMs?: number;
  readonly retryDelaysMs?: readonly [number, number, number];
  readonly connectionOutcomes?: readonly boolean[];
}
type Registration<T> = { readonly listener: (value: T) => void };

export function createMockPriceStream(options: StreamOptions = {}) {
  const interval = milliseconds(options.intervalMs ?? 2000, true);
  const events = createPriceEvents(options.products ?? createSeed().products);
  const priceListeners = new Set<Registration<PriceUpdateEvent>>();
  const statusListeners = new Set<Registration<ConnectionStatus>>();
  let status: ConnectionStatus = "disconnected";
  let disposed = false;
  let generation = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let outcomes: readonly boolean[] = [];
  let outcomeIndex = 0;
  function assertActive() { if (disposed) invalid("Stream controls disposed"); }
  function setConnectionOutcomes(values: readonly boolean[]) {
    assertActive();
    if (!values.every(value => typeof value === "boolean")) invalid("Invalid connection outcomes");
    outcomes = [...values];
    outcomeIndex = 0;
  }
  setConnectionOutcomes(options.connectionOutcomes ?? []);
  function notify<T>(listeners: Set<Registration<T>>, value: T, current = generation) {
    for (const registration of [...listeners]) {
      if (disposed || generation !== current) break;
      if (listeners.has(registration)) registration.listener(value);
    }
  }
  function setStatus(next: ConnectionStatus) {
    if (disposed || status === next) return;
    status = next;
    notify(statusListeners, status);
  }
  function subscribe<T>(listeners: Set<Registration<T>>, listener: (value: T) => void): Unsubscribe {
    if (disposed) return () => {};
    const registration = { listener };
    listeners.add(registration);
    return () => { listeners.delete(registration); };
  }
  function attempt(): boolean {
    if (disposed) return true;
    if (!(outcomes[outcomeIndex++] ?? true)) return false;
    const current = generation;
    setStatus("connected");
    if (!disposed && current === generation && status === "connected") {
      clearInterval(timer);
      timer = setInterval(() => {
        if (!disposed && current === generation && status === "connected") notify(priceListeners, events.next(), current);
      }, interval);
    }
    return true;
  }
  const reconnect = createReconnect(options.retryDelaysMs ?? [1000, 2000, 4000], attempt,
    () => setStatus("disconnected"));
  function stop() {
    generation++;
    clearInterval(timer);
    timer = undefined;
    reconnect.cancel();
  }
  function recover() {
    const current = generation;
    setStatus("reconnecting");
    if (!disposed && current === generation && status === "reconnecting") reconnect.start();
  }
  function connect() {
    if (disposed || status === "connected" || status === "reconnecting") return;
    if (!attempt()) recover();
  }
  function disconnect() {
    if (disposed) return;
    stop();
    setStatus("disconnected");
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    status = "disconnected";
    priceListeners.clear();
    statusListeners.clear();
  }
  const client: PriceStreamClient = {
    getStatus: () => status,
    subscribePrice: listener => subscribe(priceListeners, listener),
    subscribeStatus: listener => subscribe(statusListeners, listener),
    connect, disconnect, retry: connect, dispose,
  };
  const controls = {
    setConnectionOutcomes,
    simulateDisconnect() {
      assertActive();
      if (status !== "connected") return;
      stop();
      const current = generation;
      setStatus("disconnected");
      if (!disposed && generation === current && client.getStatus() === "disconnected") recover();
    },
    emitPrice(event: PriceUpdateEvent) {
      assertActive();
      if (status !== "connected") invalid("Cannot emit while disconnected");
      notify(priceListeners, events.validate(event));
    },
    reset() {
      assertActive();
      stop();
      events.reset();
      outcomeIndex = 0;
      setStatus("disconnected");
    },
    listenerCount: () => priceListeners.size + statusListeners.size,
  };
  return { client, controls };
}
