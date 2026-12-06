import type { InfiniteData } from "@tanstack/react-query";
import type { ExploreFeedPage, ExploreRepository, LikeResult, SaveResult } from "@/data";
import type { InteractionCoordinator } from "./interaction-coordinator";

export interface ExploreCriteria { readonly query: string; readonly category: string | null }
export interface ExploreDependencies {
  readonly repository: ExploreRepository;
  readonly coordinator: InteractionCoordinator;
}
export type FeedData = InfiniteData<ExploreFeedPage, string | null>;
export type ContentAction = "like" | "save";
export type ActionPatch = LikeResult | SaveResult;
export const feedPrefix = ["explore", "feed"] as const;
export const defaultCriteria: ExploreCriteria = { query: "", category: null };
export function feedKey(criteria: ExploreCriteria) {
  return [...feedPrefix, criteria.query.trim().toLowerCase(), criteria.category || null] as const;
}
