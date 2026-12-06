import { categories, type Content, type Creator, type Product } from "../types";
import { invalid } from "../errors";
import { createCreators } from "./creators";
import { createProducts } from "./products";
import { createContent } from "./content";

export interface Seed {
  readonly creators: readonly Creator[];
  readonly products: readonly Product[];
  readonly content: readonly Content[];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function validMoney(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
export function validTime(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value;
}
function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
function url(value: unknown): boolean {
  if (!text(value)) return false;
  try { return ["https:", "http:"].includes(new URL(value).protocol); }
  catch { return false; }
}
function records(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value) || !value.every(isRecord)) invalid("Expected entity records");
  const ids = value.map(v => v.id);
  if (!ids.every(text) || new Set(ids).size !== ids.length) invalid("Invalid or duplicate IDs");
  return value;
}

export function validateSeed(input: unknown): void {
  if (!isRecord(input)) invalid("Expected catalog");
  const creators = records(input.creators);
  const products = records(input.products);
  const content = records(input.content);
  if (creators.length < 8 || products.length < 30 || content.length !== 36) invalid("Catalog size");
  for (const c of creators) {
    if (!text(c.displayName) || !url(c.avatar)) invalid("Invalid creator");
  }
  for (const p of products) {
    if (!text(p.title) || !text(p.brand) || !url(p.image) || !validMoney(p.price) ||
      p.currency !== "USD" || !categories.some(c => c === p.category) ||
      !["in_stock", "low_stock", "out_of_stock"].some(status => status === p.stockStatus)) invalid("Invalid product");
  }
  for (const c of content) {
    const creator = creators.find(v => v.id === c.creatorId);
    if (!creator || !isRecord(c.creator) ||
      c.creator.id !== creator.id || c.creator.displayName !== creator.displayName ||
      c.creator.avatar !== creator.avatar || !text(c.caption) || !url(c.mediaUrl) ||
      !["image", "video"].some(type => type === c.mediaType) || !validTime(c.publishedAt) ||
      !validMoney(c.likeCount) || !validMoney(c.saveCount) ||
      typeof c.isLiked !== "boolean" || typeof c.isSaved !== "boolean" ||
      (c.isLiked && c.likeCount < 1) || (c.isSaved && c.saveCount < 1) ||
      !Array.isArray(c.productIds) || c.productIds.length === 0 ||
      new Set(c.productIds).size !== c.productIds.length ||
      !c.productIds.every(id => products.some(p => p.id === id))) invalid("Invalid content");
  }
}

export function createSeed(): Seed {
  const creators = Object.freeze(createCreators().map(c => Object.freeze(c)));
  const products = Object.freeze(createProducts().map(p => Object.freeze(p)));
  const content = Object.freeze(createContent().map(c => {
    const creator = creators.find(v => v.id === c.creatorId);
    if (!creator) invalid("Unresolved creator");
    return Object.freeze({ ...c, creator, productIds: Object.freeze(c.productIds) });
  }));
  const seed = Object.freeze({ creators, products, content });
  validateSeed(seed);
  return seed;
}
