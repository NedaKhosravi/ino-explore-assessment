"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { feedKey, type ExploreCriteria, type FeedData } from "./types";

export function useFeedCriteria(criteria: ExploreCriteria) {
  const client = useQueryClient();
  const key = feedKey(criteria);
  const identity = JSON.stringify(key);
  const [entry, setEntry] = useState({ identity, token: 0, ready: -1 });
  // React retries this component before committing children; no cache work occurs in render.
  if (entry.identity !== identity) {
    setEntry({ identity, token: entry.token + 1, ready: -1 });
  }
  useEffect(() => {
    let active = true;
    const target = JSON.parse(entry.identity) as ReturnType<typeof feedKey>;
    void client.cancelQueries({ queryKey: target, exact: true }, { revert: false }).then(() => {
      if (!active) return;
      client.setQueryData<FeedData>(target, data => !data || data.pages.length <= 1 ? data : {
        ...data, pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1),
      });
      setEntry(current => current.token === entry.token ? { ...current, ready: entry.token } : current);
    });
    return () => { active = false; };
  }, [client, entry.identity, entry.token]);
  return entry.identity === identity && entry.ready === entry.token;
}
