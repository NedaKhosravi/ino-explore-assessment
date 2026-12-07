import type { LivePriceEntry } from "./price-types";

export function parsePriceEvent(input: unknown): { productId: string; entry: LivePriceEntry } | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  if (!("productId" in input) || typeof input.productId !== "string" || !input.productId.trim() ||
    !("newPrice" in input) || typeof input.newPrice !== "number" ||
    !Number.isSafeInteger(input.newPrice) || input.newPrice < 0 ||
    !("timestamp" in input) || typeof input.timestamp !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(input.timestamp)) return null;
  const updatedAt = Date.parse(input.timestamp);
  if (!Number.isFinite(updatedAt) || new Date(updatedAt).toISOString() !== input.timestamp) return null;
  return { productId: input.productId, entry: { price: input.newPrice, updatedAt } };
}
