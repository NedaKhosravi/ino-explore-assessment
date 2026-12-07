import { useCallback, useMemo, useEffect } from "react";
import { defaultRangeExtractor, useWindowVirtualizer, type Range, type Virtualizer } from "@tanstack/react-virtual";
import type { FeedRow } from "./feed-cache";
import { columnRows, mergeWindowItems } from "./feed-window-layout";
import type { FeedGeometry } from "./feed-window-types";

function measure(element: HTMLDivElement, _entry: ResizeObserverEntry | undefined,
  instance: Virtualizer<Window, HTMLDivElement>) {
  // TanStack exposes adjustment policy as an imperative instance property.
  instance.shouldAdjustScrollPositionOnItemSizeChange = () => false;
  return element.getBoundingClientRect().height;
}

export function useFeedWindow(rows: readonly FeedRow[], geometry: FeedGeometry, pinnedId: string | null) {
  const { columns, origin, ready, width } = geometry;
  // Stable partition identities bind each library key/measurement cache to its sequence.
  const first = useMemo(() => columnRows(rows, columns, 0), [rows, columns]);
  const second = useMemo(() => columnRows(rows, columns, 1), [rows, columns]);
  const keyA = useCallback((index: number) => first[index].content.id, [first]);
  const keyB = useCallback((index: number) => second[index].content.id, [second]);
  const range = (column: readonly FeedRow[]) => (value: Range) => {
    const indexes = defaultRangeExtractor(value);
    const pin = column.findIndex(row => row.content.id === pinnedId);
    if (pin >= 0 && !indexes.includes(pin)) indexes.push(pin);
    return indexes.sort((a, b) => a - b);
  };
  const shared = { estimateSize: () => 1100, overscan: 3, gap: 20,
    scrollMargin: origin, enabled: ready, useFlushSync: false,
    measureElement: measure };
  const a = useWindowVirtualizer<HTMLDivElement>({ ...shared, count: first.length, getItemKey: keyA,
    rangeExtractor: range(first) });
  const b = useWindowVirtualizer<HTMLDivElement>({ ...shared, count: second.length, getItemKey: keyB,
    rangeExtractor: range(second), enabled: ready && columns === 2 });
  useEffect(() => {
    a.measure(); b.measure();
  }, [a, b, width, columns]);
  const items = mergeWindowItems([a.getVirtualItems(), b.getVirtualItems()], columns);
  // A shorter criteria result can lie above the current window before browser height clamping.
  if (ready && !items.length && rows.length) {
    const last = rows.length - 1;
    items.push({ globalIndex: last, localIndex: Math.floor(last / columns),
      column: last % columns, start: origin, size: 1100 });
  }
  return { items, height: Math.max(a.getTotalSize(), b.getTotalSize()),
    measure: [a.measureElement, b.measureElement] };
}
