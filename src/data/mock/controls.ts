import { DataError, invalid, type Operation } from "../errors";

export interface FailureTarget {
  readonly operation: Operation;
  readonly contentId?: string;
}
export interface OrdinalFailure extends FailureTarget { readonly call: number }
export interface OperationToken {
  readonly latencyMs: number;
  readonly fail: boolean;
  readonly signal: AbortSignal;
}
interface Rule extends FailureTarget {
  readonly call?: number;
  consumed: boolean;
}

export function milliseconds(value: number, positive = false): number {
  if (!Number.isSafeInteger(value) || value < (positive ? 1 : 0)) invalid("Invalid timing value");
  return value;
}

export function createOperationControls(latencyMs = 300) {
  let latency = milliseconds(latencyMs);
  let latencyPlan: readonly number[] = [];
  let latencyIndex = 0;
  let controller = new AbortController();
  let disposed = false;
  const counts = new Map<string, number>();
  const rules: Rule[] = [];
  const key = (operation: Operation, contentId?: string) => JSON.stringify([operation, contentId ?? null]);
  const assertActive = () => { if (disposed) invalid("Mock controls are disposed"); };
  const validateTarget = (target: FailureTarget) => {
    assertActive();
    if (!["feed", "like", "save"].includes(target.operation) ||
      (target.contentId !== undefined && (target.operation === "feed" ||
        typeof target.contentId !== "string" || !target.contentId.trim()))) invalid("Invalid failure target");
  };
  return {
    assertActive,
    reserve(operation: Operation, contentId?: string): OperationToken {
      if (disposed) throw new DataError("cancelled", "Mock services disposed", operation, contentId);
      const globalKey = key(operation);
      counts.set(globalKey, (counts.get(globalKey) ?? 0) + 1);
      if (contentId !== undefined) {
        const scopedKey = key(operation, contentId);
        counts.set(scopedKey, (counts.get(scopedKey) ?? 0) + 1);
      }
      let fail = false;
      for (const rule of rules) {
        if (rule.consumed || rule.operation !== operation ||
          (rule.contentId !== undefined && rule.contentId !== contentId)) continue;
        if (rule.call !== undefined && counts.get(key(operation, rule.contentId)) !== rule.call) continue;
        rule.consumed = true;
        fail = true;
      }
      return Object.freeze({ latencyMs: latencyPlan[latencyIndex++] ?? latency, fail, signal: controller.signal });
    },
    setLatency(value: number) { assertActive(); latency = milliseconds(value); },
    setLatencySequence(values: readonly number[]) {
      assertActive();
      latencyPlan = values.map(value => milliseconds(value));
      latencyIndex = 0;
    },
    failNext(target: FailureTarget) {
      validateTarget(target);
      rules.push({ operation: target.operation, contentId: target.contentId, consumed: false });
    },
    failOnCall(target: OrdinalFailure) {
      validateTarget(target);
      if (!Number.isSafeInteger(target.call) || target.call < 1) invalid("Invalid failure ordinal");
      rules.push({ operation: target.operation, contentId: target.contentId, call: target.call, consumed: false });
    },
    reset() {
      assertActive();
      controller.abort();
      controller = new AbortController();
      counts.clear();
      latencyIndex = 0;
      for (const rule of rules) rule.consumed = false;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      controller.abort();
      counts.clear();
    },
  };
}
export type OperationControls = ReturnType<typeof createOperationControls>;
