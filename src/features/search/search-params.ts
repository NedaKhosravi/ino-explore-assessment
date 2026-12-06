import { categories } from "@/data/types";
import type { SearchCriteria } from "./types";

export function parseSearchParams(params: Pick<URLSearchParams, "get">): SearchCriteria {
  const category = categories.find(value => value === params.get("category")) ?? null;
  return { query: (params.get("q") ?? "").trim(), category };
}

export function searchHref(url: URL, criteria: SearchCriteria): string {
  const params = new URLSearchParams(url.search);
  const query = criteria.query.trim();
  if (query) params.set("q", query); else params.delete("q");
  if (criteria.category) params.set("category", criteria.category); else params.delete("category");
  const search = params.toString();
  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
}
