import type { PriceUpdateEvent, Product } from "../types";
import { invalid } from "../errors";
import { isRecord, validMoney, validTime } from "./seed";

export function createPriceEvents(products: readonly Product[]) {
  const ordered = [...products].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  if (!ordered.length) invalid("Price catalog cannot be empty");
  const ids = new Set(ordered.map(p => p.id));
  let sequence = 0;
  function validate(input: unknown): PriceUpdateEvent {
    if (!isRecord(input) || typeof input.productId !== "string" || !ids.has(input.productId) ||
      !validMoney(input.newPrice) || !validTime(input.timestamp)) invalid("Invalid price event");
    return Object.freeze({ productId: input.productId, newPrice: input.newPrice, timestamp: input.timestamp });
  }
  return {
    validate,
    next(): PriceUpdateEvent {
      const product = ordered[sequence % ordered.length];
      const direction = Math.floor(sequence / ordered.length) % 2 === 0 ? 1 : -1;
      sequence++;
      return validate({ productId: product.id, newPrice: Math.max(0, product.price + direction * 100),
        timestamp: new Date(Date.UTC(2026, 0, 1) + sequence).toISOString() });
    },
    reset() { sequence = 0; },
  };
}
