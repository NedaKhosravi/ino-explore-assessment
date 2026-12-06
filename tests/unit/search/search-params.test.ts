import { describe, expect, it } from "vitest";
import { parseSearchParams, searchHref } from "@/features/search/search-params";
import { categories } from "@/data/types";

describe("search URL contract", () => {
  it("reads first values, trims q and validates categories", () => {
    expect(parseSearchParams(new URLSearchParams("q=+Studio+&q=other&category=home&category=beauty")))
      .toEqual({ query: "Studio", category: "home" });
    for (const category of categories) {
      expect(parseSearchParams(new URLSearchParams({ category })).category).toBe(category);
    }
    for (const category of ["", "unknown", "HOME"]) {
      expect(parseSearchParams(new URLSearchParams({ q: "  ", category })))
        .toEqual({ query: "", category: null });
    }
  });

  it("canonicalizes owned parameters while preserving unrelated values and hash", () => {
    const url = new URL("https://example.test/?q=old&q=second&category=bad&tag=a&tag=b#finds");
    const criteria = { query: "  café & نور?  ", category: "home" as const };
    const href = searchHref(url, criteria);
    const canonical = new URL(href, url);
    expect(canonical.searchParams.getAll("tag")).toEqual(["a", "b"]);
    expect(canonical.hash).toBe("#finds");
    expect(canonical.searchParams.getAll("q")).toEqual(["café & نور?"]);
    expect(canonical.searchParams.getAll("category")).toEqual(["home"]);
    expect(searchHref(canonical, criteria)).toBe(href);
    expect(searchHref(new URL("https://example.test/?q=x&category=home#finds"),
      { query: " ", category: null })).toBe("/#finds");
  });
});
