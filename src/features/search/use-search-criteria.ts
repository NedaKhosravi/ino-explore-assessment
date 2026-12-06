"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Category } from "@/data";
import { parseSearchParams, searchHref } from "./search-params";
import { useSearchDraft } from "./use-search-draft";
import type { SearchCriteria } from "./types";

export function useSearchCriteria() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const signature = params.toString();
  const criteria = parseSearchParams(params);
  const { draft, change, restore } = useSearchDraft(criteria.query);
  const inputRef = useRef<HTMLInputElement>(null);
  const intendedCategory = useRef(criteria.category);
  const pending = useRef<string[]>([]);
  const previous = useRef(`${pathname}?${signature}`);

  const replace = (next: SearchCriteria) => {
    const url = new URL(window.location.href);
    const href = searchHref(url, next);
    // A clear must supersede a pending navigation even if the current URL is already clear.
    if (href === `${url.pathname}${url.search}${url.hash}` && !pending.current.length) return;
    if (pending.current.at(-1) === href) return;
    pending.current.push(href);
    router.replace(href, { scroll: false });
  };

  useEffect(() => {
    const onHistory = () => {
      const restored = parseSearchParams(new URLSearchParams(window.location.search));
      pending.current = [];
      intendedCategory.current = restored.category;
      // Always restore, including a different history entry with identical parameters.
      restore(restored.query);
    };
    window.addEventListener("popstate", onHistory);
    return () => { window.removeEventListener("popstate", onHistory); pending.current = []; };
  }, [restore]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const href = `${url.pathname}${url.search}${url.hash}`;
    const ownIndex = pending.current.indexOf(href);
    if (ownIndex >= 0) {
      pending.current.splice(0, ownIndex + 1);
    } else if (previous.current !== `${pathname}?${signature}`) {
      pending.current = [];
      restore(parseSearchParams(url.searchParams).query);
    }
    previous.current = `${pathname}?${signature}`;
    const current = parseSearchParams(url.searchParams);
    if (!pending.current.length) intendedCategory.current = current.category;
    const canonical = searchHref(url, current);
    if (canonical !== href) {
      pending.current.push(canonical);
      router.replace(canonical, { scroll: false });
    }
  }, [pathname, signature, restore, router]);

  const onDraft = (value: string) => change(value, query => {
    replace({ query, category: intendedCategory.current });
  });
  const onCategory = (category: Category | null) => {
    intendedCategory.current = category;
    replace({ query: parseSearchParams(new URLSearchParams(window.location.search)).query, category });
  };
  const onClearSearch = () => { restore(""); replace({ query: "", category: intendedCategory.current }); };
  const onClearFilters = () => {
    restore("");
    intendedCategory.current = null;
    replace({ query: "", category: null });
    inputRef.current?.focus({ preventScroll: true });
  };
  return { criteria, draft, inputRef, canClear: Boolean(draft || criteria.query),
    onDraft, onCategory, onClearSearch, onClearFilters };
}
