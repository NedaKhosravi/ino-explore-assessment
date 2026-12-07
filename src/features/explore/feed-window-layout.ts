import type { VirtualItem } from "@tanstack/react-virtual";
import type { FeedRow } from "./feed-cache";
import type { WindowItem } from "./feed-window-types";

export function columnRows(rows: readonly FeedRow[], columns: number, column: number) {
  return columns === 1 ? column === 0 ? rows : [] : rows.filter((_, index) => index % 2 === column);
}

export function columnPosition(width: number, columns: number, column: number) {
  if (!Number.isFinite(width) || width < 0) throw new Error("Invalid feed width");
  const columnWidth = columns === 2 ? Math.max(0, (width - 20) / 2) : width;
  return { width: columnWidth, left: column * (columnWidth + 20) };
}

export function mergeWindowItems(ranges: readonly (readonly VirtualItem[])[], columns: number): WindowItem[] {
  const seen = new Set<number>();
  return ranges.flatMap((range, column) => range.map(item => {
    if (!Number.isInteger(item.index) || item.index < 0 || !Number.isFinite(item.start)
      || item.start < 0 || !Number.isFinite(item.size) || item.size <= 0) {
      throw new Error("Invalid virtual item measurement");
    }
    return {
    globalIndex: item.index * columns + column, localIndex: item.index,
    column, start: item.start, size: item.size,
    };
  })).filter(item => {
    if (seen.has(item.globalIndex)) return false;
    seen.add(item.globalIndex);
    return true;
  }).sort((a, b) => a.globalIndex - b.globalIndex);
}
