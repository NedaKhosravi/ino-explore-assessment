"use client";

import type { ReactNode } from "react";
import type { ExploreCriteria, ExploreDependencies } from "./types";
import { defaultCriteria } from "./types";
import { feedKey } from "./types";
import { useExploreFeed } from "./use-explore-feed";
import { FeedList } from "./feed-list";
import { FeedContinuation, FeedError, FeedLoading } from "./feed-status";
import { useLoadMore } from "./use-load-more";
import { useFeedFocus } from "./use-feed-focus";

export function ExploreFeedResults({ repository, coordinator, criteria = defaultCriteria, emptyState }: ExploreDependencies & { criteria?: ExploreCriteria; emptyState?: ReactNode }) {
  const { query, rows, cancelled, cursorError } = useExploreFeed({ repository, coordinator }, criteria);
  const { sentinel, load } = useLoadMore(query, JSON.stringify(feedKey(criteria)), cursorError);
  const { feed: feedRef, end: endRef, remember } = useFeedFocus({
    fetching: query.isFetching, successful: query.isSuccess && !cursorError, hasNext: query.hasNextPage,
  });
  return <section aria-label="Explore content" data-testid="explore-feed" tabIndex={-1}
    ref={feedRef}
    className="outline-focus focus-visible:outline-2 focus-visible:outline-offset-4">
    {query.isPending || (!query.data && cancelled) ? <FeedLoading /> : !query.data ? <FeedError onRetry={event => {
      remember("retry", event.currentTarget); void query.refetch();
    }} />
      : rows.length ? <FeedList key={JSON.stringify(feedKey(criteria))} criteriaKey={JSON.stringify(feedKey(criteria))}
        rows={rows} repository={repository} coordinator={coordinator} />
        : emptyState ?? <p role="status" data-testid="feed-empty">No discoveries yet. Try again later.</p>}
    {query.data && rows.length > 0 && <>
      <div ref={sentinel} data-testid="explore-sentinel" aria-hidden="true" />
      <FeedContinuation hasNext={query.hasNextPage} fetching={query.isFetching} error={(query.isError && !cancelled) || cursorError}
        endRef={endRef} onMore={event => { remember("more", event.currentTarget); void load(); }}
        onRetry={event => {
          remember("retry", event.currentTarget);
          if (cursorError) void query.refetch(); else void load(true);
        }} />
    </>}
  </section>;
}
