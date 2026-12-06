import { describe, expect, it } from "vitest";
import { createSeed, validateSeed } from "@/data/mock/seed";

describe("deterministic catalog", () => {
  it("resolves 36 posts, 30 products, 8 creators with every required field", () => {
    const seed = createSeed();
    expect(seed.content).toHaveLength(36);
    expect(seed.products).toHaveLength(30);
    expect(seed.creators).toHaveLength(8);
    expect(new Set(seed.products.map(p => p.category)).size).toBe(5);
    expect(new Set(seed.products.map(p => p.stockStatus)).size).toBe(3);
    for (const post of seed.content) {
      expect(post.creator.id).toBe(post.creatorId);
      expect(post.productIds.length).toBeGreaterThan(0);
      expect(Object.isFrozen(post)).toBe(true);
      expect(Object.isFrozen(post.productIds)).toBe(true);
      expect(Object.isFrozen(post.creator)).toBe(true);
      for (const id of post.productIds) expect(seed.products.some(p => p.id === id)).toBe(true);
    }
    expect(createSeed()).toEqual(seed);
    expect(createSeed().content).not.toBe(seed.content);
    expect(Object.isFrozen(seed.products[0])).toBe(true);
  });

  it.each([
    ["price", -1], ["price", Number.MAX_SAFE_INTEGER + 1], ["currency", "???"],
    ["stockStatus", "missing"], ["category", "missing"], ["image", "broken"],
    ["title", ""], ["brand", ""],
  ])("rejects invalid Product.%s", (field, value) => {
    const seed = createSeed();
    const products = seed.products.map((p, i) => i === 0 ? { ...p, [field]: value } : p);
    expect(() => validateSeed({ ...seed, products })).toThrow();
  });

  it.each([
    ["creatorId", "missing"], ["productIds", ["missing"]], ["productIds", []],
    ["productIds", ["product-001", "product-001"]], ["likeCount", -1],
    ["likeCount", 0], ["saveCount", -1], ["isLiked", "yes"],
    ["mediaType", "audio"], ["publishedAt", "yesterday"], ["mediaUrl", "broken"],
  ])("rejects invalid Content.%s", (field, value) => {
    const seed = createSeed();
    const content = seed.content.map((p, i) => i === 0 ? { ...p, [field]: value } : p);
    expect(() => validateSeed({ ...seed, content })).toThrow();
  });

  it("rejects duplicate IDs, broken resolved creators and invalid avatars", () => {
    const seed = createSeed();
    expect(() => validateSeed({ ...seed, creators: [...seed.creators, seed.creators[0]] })).toThrow();
    expect(() => validateSeed({ ...seed, content: seed.content.map((p,i) =>
      i === 0 ? { ...p, creator: seed.creators[1] } : p) })).toThrow();
    expect(() => validateSeed({ ...seed, creators: seed.creators.map((c,i) =>
      i === 0 ? { ...c, avatar: "broken" } : c) })).toThrow();
  });
});
