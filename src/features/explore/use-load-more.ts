"use client";

import { useCallback, useEffect, useRef } from "react";
import type { InfiniteQueryObserverResult } from "@tanstack/react-query";
import type { FeedData } from "./types";
import { isOnline, useOnlineStatus } from "@/shared/use-online-status";

export function useLoadMore(query: InfiniteQueryObserverResult<FeedData, Error>, criteriaKey: string, cursorError = false) {
  const online = useOnlineStatus();
  const sentinel = useRef<HTMLDivElement>(null);
  const reserved = useRef<string | null>(null);
  const last = query.data?.pages.at(-1)?.nextCursor;
  const { isFetching, isError, hasNextPage, fetchNextPage } = query;
  // Both entry points share this synchronous guard; stable identity is required by the observer effect.
  const load = useCallback(async (retry = false) => {
    if (!isOnline() || !hasNextPage || isFetching || cursorError || (!retry && isError) || !last) return;
    const requestKey = JSON.stringify([criteriaKey, last]);
    if (reserved.current === requestKey) return;
    reserved.current = requestKey;
    try { await fetchNextPage({ cancelRefetch: false }); }
    finally { if (reserved.current === requestKey) reserved.current = null; }
  }, [criteriaKey, last, hasNextPage, isFetching, isError, cursorError, fetchNextPage]);

  useEffect(() => {
    if (!online || !sentinel.current || !hasNextPage || isError || cursorError || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void load();
    }, { rootMargin: "200px" });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [online, load, hasNextPage, isError, cursorError]);
  return { sentinel, load };
}
