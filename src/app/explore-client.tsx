"use client";

import { useEffect, useState } from "react";
import { createMockExploreRepository } from "@/data/mock";
import { createInteractionCoordinator, ExploreFeed, type ExploreDependencies } from "@/features/explore";
import { SearchControls, SearchEmptyState, useSearchCriteria } from "@/features/search";

function createSession() {
  const source = createMockExploreRepository();
  const coordinator = createInteractionCoordinator();
  return { repository: source.repository, coordinator, dispose() { coordinator.dispose(); source.dispose(); } };
}

export function ExploreClient({ create = createSession }: { create?: typeof createSession }) {
  const search = useSearchCriteria();
  const [session, setSession] = useState<ExploreDependencies | null>(null);
  useEffect(() => {
    const owned = create();
    let active = true;
    queueMicrotask(() => { if (active) setSession(owned); });
    return () => { active = false; owned.dispose(); };
  }, [create]);
  return <>
    <SearchControls {...search} category={search.criteria.category} />
    {session ? <ExploreFeed {...session} criteria={search.criteria}
      emptyState={search.criteria.query || search.criteria.category
        ? <SearchEmptyState onClearFilters={search.onClearFilters} /> : undefined} />
      : <p role="status">Preparing your discoveries…</p>}
  </>;
}
