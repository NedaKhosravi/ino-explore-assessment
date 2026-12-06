import { DataError } from "../errors";

export function delay(ms: number, signals: readonly AbortSignal[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signals.some(signal => signal.aborted)) {
      reject(new DataError("cancelled", "Operation cancelled"));
      return;
    }
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      for (const signal of signals) signal.removeEventListener("abort", abort);
    };
    const finish = (cancelled: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (cancelled) reject(new DataError("cancelled", "Operation cancelled"));
      else resolve();
    };
    const abort = () => finish(true);
    const timer = setTimeout(() => finish(false), ms);
    for (const signal of signals) signal.addEventListener("abort", abort, { once: true });
  });
}
