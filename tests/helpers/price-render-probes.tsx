// Test-only counters are called by wrappers around the real component implementations.
export function createRenderProbe(counts = new Map<string, number>()) {
  return {
    count(key: string) { counts.set(key, (counts.get(key) ?? 0) + 1); },
    baseline: () => new Map(counts),
    delta(key: string, before: ReadonlyMap<string, number>) {
      return (counts.get(key) ?? 0) - (before.get(key) ?? 0);
    },
    keys: () => [...counts.keys()],
  };
}
