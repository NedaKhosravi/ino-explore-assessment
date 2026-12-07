import { expect, it } from "vitest";
import { columnRows, columnPosition, mergeWindowItems } from "@/features/explore/feed-window-layout";
import { largeFeed } from "../../helpers/large-feed";

it("preserves parity and exact gutter widths across appends", async () => {
  const rows = await largeFeed();
  expect(columnRows(rows, 2, 0).map(row => row.content.id)).toEqual(rows.filter((_, i) => i % 2 === 0).map(row => row.content.id));
  expect(columnRows(rows, 1, 0)).toBe(rows);
  expect(columnPosition(1280, 2, 0)).toEqual({ width: 630, left: 0 });
  expect(columnPosition(1280, 2, 1)).toEqual({ width: 630, left: 650 });
  expect(columnPosition(390, 1, 0)).toEqual({ width: 390, left: 0 });
});

it("merges unique virtual descriptors in global order, rejecting invalid coordinates", () => {
  const item = (index: number) => ({ index, key: index, start: index * 420, end: index * 420 + 400, size: 400, lane: 0 });
  expect(mergeWindowItems([[item(0), item(1)], [item(0)]], 2).map(row => row.globalIndex)).toEqual([0, 1, 2]);
  expect(() => columnPosition(Number.NaN, 2, 0)).toThrow();
  expect(() => mergeWindowItems([[{ ...item(0), size: Number.NaN }]], 1)).toThrow();
  expect(mergeWindowItems([[item(0), item(0)]], 1)).toHaveLength(1);
});
