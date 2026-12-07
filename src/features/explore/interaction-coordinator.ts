import { createActionFeedbackStore } from "./action-feedback-store";

type Listener = () => void;

export function createInteractionCoordinator() {
  const feedback = createActionFeedbackStore();
  const locks = new Set<string>();
  const listeners = new Map<string, Set<Listener>>();
  const idleListeners = new Set<Listener>();
  const waiters = new Set<{ resolve: Listener; reject: Listener }>();
  let revision = 0;
  let disposed = false;
  const abortError = () => new DOMException("Request cancelled", "AbortError");
  const notify = (key: string) => listeners.get(key)?.forEach(listener => listener());

  return {
    feedback,
    get revision() { return revision; },
    get waiterCount() { return waiters.size; },
    get pending() { return locks.size > 0; },
    isPending(key: string) { return locks.has(key); },
    acquire(key: string): Listener | null {
      if (disposed || locks.has(key)) return null;
      locks.add(key);
      feedback.set(key, false);
      revision++;
      notify(key);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        locks.delete(key);
        revision++;
        notify(key);
        if (!locks.size && !disposed) {
          [...waiters].forEach(waiter => waiter.resolve());
          idleListeners.forEach(listener => listener());
        }
      };
    },
    subscribe(key: string, listener: Listener) {
      const group = listeners.get(key) ?? new Set<Listener>();
      listeners.set(key, group);
      group.add(listener);
      return () => {
        group.delete(listener);
        if (!group.size) listeners.delete(key);
      };
    },
    onIdle(listener: Listener) {
      idleListeners.add(listener);
      return () => { idleListeners.delete(listener); };
    },
    waitForIdle(signal: AbortSignal): Promise<void> {
      if (disposed || signal.aborted) return Promise.reject(abortError());
      if (!locks.size) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const cleanup = () => { waiters.delete(waiter); signal.removeEventListener("abort", waiter.reject); };
        const waiter = {
          resolve() { cleanup(); resolve(); },
          reject() { cleanup(); reject(abortError()); },
        };
        waiters.add(waiter);
        signal.addEventListener("abort", waiter.reject, { once: true });
      });
    },
    dispose() {
      disposed = true;
      feedback.dispose();
      [...waiters].forEach(waiter => waiter.reject());
      listeners.clear();
      idleListeners.clear();
      locks.clear();
    },
  };
}

export type InteractionCoordinator = ReturnType<typeof createInteractionCoordinator>;
