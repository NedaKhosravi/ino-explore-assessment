import { invalid } from "../errors";
import { isRecord } from "./seed";

interface Cursor {
  readonly version: 1;
  readonly query: string;
  readonly category: string | null;
  readonly offset: number;
}
export function encodeCursor(query: string, category: string | null, offset: number): string {
  const cursor: Cursor = { version: 1, query, category, offset };
  return encodeURIComponent(JSON.stringify(cursor));
}
export function decodeCursor(value: string, query: string, category: string | null, length: number): number {
  let parsed: unknown;
  try { parsed = JSON.parse(decodeURIComponent(value)); }
  catch { invalid("Malformed cursor"); }
  if (!isRecord(parsed) || parsed.version !== 1 || parsed.query !== query ||
    parsed.category !== category || typeof parsed.offset !== "number" ||
    !Number.isSafeInteger(parsed.offset) || parsed.offset < 0 || parsed.offset > length) {
    invalid("Invalid cursor or mismatched criteria");
  }
  return parsed.offset;
}
