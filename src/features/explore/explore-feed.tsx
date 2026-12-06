"use client";

import type { ReactNode } from "react";
import type { ExploreCriteria, ExploreDependencies } from "./types";
import { defaultCriteria } from "./types";
import { ExploreFeedResults } from "./explore-feed-results";
import { useFeedCriteria } from "./use-feed-criteria";
import { FeedLoading } from "./feed-status";

export function ExploreFeed({ criteria = defaultCriteria, ...props }: ExploreDependencies & {
  criteria?: ExploreCriteria; emptyState?: ReactNode;
}) {
  const ready = useFeedCriteria(criteria);
  return <div className="min-h-96">
    {ready ? <ExploreFeedResults {...props} criteria={criteria} />
      : <section aria-label="Explore content" data-testid="explore-feed"><FeedLoading /></section>}
  </div>;
}
