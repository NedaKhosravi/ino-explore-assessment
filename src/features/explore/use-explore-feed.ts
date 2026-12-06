"use client";

import { isCancelledError, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ExploreFeedPage } from "@/data";
import type { ExploreCriteria, ExploreDependencies, FeedData } from "./types";
import { feedKey } from "./types";
import { createFeedProjection } from "./feed-cache";

export function useExploreFeed({ repository, coordinator }: ExploreDependencies, criteria: ExploreCriteria) {
  const client = useQueryClient();
  const queryText = criteria.query.trim().toLowerCase();
  const category = criteria.category || null;
  // Stable key identity binds idle-resumption subscription to exactly the current criteria.
  const key = useMemo(() => feedKey({ query: queryText, category }), [queryText, category]);
  const cancelledInitial = useRef<string | null>(null);
  useEffect(() => {
    let active = true;
    const unsubscribe = coordinator.onIdle(() => {
      const identity = JSON.stringify(key);
      if (cancelledInitial.current !== identity) return;
      queueMicrotask(() => {
        if (active && !coordinator.pending && cancelledInitial.current === identity) {
          cancelledInitial.current = null;
          void client.refetchQueries({ queryKey: key, exact: true, type: "active" }, { cancelRefetch: false });
        }
      });
    });
    return () => { active = false; unsubscribe(); };
  }, [client, coordinator, key]);
  const query = useInfiniteQuery<ExploreFeedPage, Error, FeedData, ReturnType<typeof feedKey>, string | null>({
    queryKey: key,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      const onAbort = () => {
        if (pageParam === null && coordinator.pending) cancelledInitial.current = JSON.stringify(key);
      };
      signal.addEventListener("abort", onAbort, { once: true });
      try {
        while (true) {
          await coordinator.waitForIdle(signal);
          const revision = coordinator.revision;
          const page = await repository.getExploreFeed({ cursor: pageParam, limit: 20, query: key[2], category: key[3], signal });
          signal.throwIfAborted();
          if (revision !== coordinator.revision) continue;
          if (page.nextCursor !== null && page.nextCursor === pageParam) throw new Error("Feed cursor did not advance");
          return page;
        }
      } finally { signal.removeEventListener("abort", onAbort); }
    },
    getNextPageParam: page => page.nextCursor,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const [project] = useState(createFeedProjection);
  // Rebuild only when Query data changes, retaining each unchanged item's linked-product props.
  const rows = useMemo(() => project(query.data), [project, query.data]);
  const cancelled = isCancelledError(query.error) || query.error?.name === "AbortError";
  const cursorError = query.data?.pages.some((page, index) => page.nextCursor !== null &&
    query.data!.pageParams.slice(0, index + 1).includes(page.nextCursor)) ?? false;
  return { query, rows, cancelled, cursorError };
}
