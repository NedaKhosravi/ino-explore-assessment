import type { FeedRow } from "./feed-cache";

export interface FeedGeometry {
  readonly hydrated: boolean;
  readonly width: number;
  readonly columns: 1 | 2;
  readonly origin: number;
  readonly ready: boolean;
}
export interface WindowItem {
  readonly globalIndex: number;
  readonly localIndex: number;
  readonly column: number;
  readonly start: number;
  readonly size: number;
}
export interface FeedListProps {
  readonly rows: readonly FeedRow[];
  readonly criteriaKey?: string;
}
