"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createMockDataServices } from "@/data/mock";
import type { PriceStreamClient } from "@/data";
import { createInteractionCoordinator, createPriceStore, PriceProvider, LivePriceStatus, ExploreFeed,
  type ExploreDependencies, type PriceStore } from "@/features/explore";
import { SearchControls, SearchEmptyState, useSearchCriteria } from "@/features/search";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { OfflineBanner } from "./offline-banner";

interface ExploreSession extends ExploreDependencies {
  priceStore: PriceStore;
  priceStream: PriceStreamClient;
  dispose(): void;
}

function createSession(): ExploreSession {
  const source = createMockDataServices();
  const coordinator = createInteractionCoordinator();
  return { repository: source.repository, coordinator, priceStore: createPriceStore(), priceStream: source.priceStream,
    dispose() { coordinator.dispose(); source.dispose(); } };
}

export function ExploreClient({ create = createSession, header }: { create?: typeof createSession; header?: ReactNode }) {
  const search = useSearchCriteria();
  const [session, setSession] = useState<ExploreSession | null>(null);
  useEffect(() => {
    const owned = create();
    let active = true;
    queueMicrotask(() => { if (active) setSession(owned); });
    return () => { active = false; owned.dispose(); };
  }, [create]);
  const content = <>
    {header && <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      {header}<div className="flex items-center gap-3">{session && <LivePriceStatus />}<ThemeToggle /></div>
    </header>}
    <OfflineBanner />
    <SearchControls {...search} category={search.criteria.category} />
    {session ? <ExploreFeed {...session} criteria={search.criteria}
      emptyState={search.criteria.query || search.criteria.category
        ? <SearchEmptyState onClearFilters={search.onClearFilters} /> : undefined} />
      : <p role="status">Preparing your discoveries…</p>}
  </>;
  return session ? <PriceProvider store={session.priceStore} client={session.priceStream}>{content}</PriceProvider> : content;
}
