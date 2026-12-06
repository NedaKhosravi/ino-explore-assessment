"use client";

import { useEffect, useState } from "react";
import { createMockExploreRepository } from "@/data/mock";
import { createInteractionCoordinator, ExploreFeed, type ExploreDependencies } from "@/features/explore";

function createSession() {
  const source = createMockExploreRepository();
  const coordinator = createInteractionCoordinator();
  return { repository: source.repository, coordinator, dispose() { coordinator.dispose(); source.dispose(); } };
}

export function ExploreClient({ create = createSession }: { create?: typeof createSession }) {
  const [session, setSession] = useState<ExploreDependencies | null>(null);
  useEffect(() => {
    const owned = create();
    let active = true;
    queueMicrotask(() => { if (active) setSession(owned); });
    return () => { active = false; owned.dispose(); };
  }, [create]);
  return session ? <ExploreFeed {...session} /> : <p role="status">Preparing your discoveries…</p>;
}
