import type { Content, Product } from "../types";

export interface ExploreFeedRequest {
  readonly cursor?: string | null;
  readonly limit?: number;
  readonly query?: string;
  readonly category?: string | null;
  readonly signal?: AbortSignal;
}
export interface ExploreFeedPage {
  readonly items: readonly Content[];
  readonly products: Readonly<Record<string, Product>>;
  readonly nextCursor: string | null;
}
export interface LikeResult {
  readonly contentId: string;
  readonly isLiked: boolean;
  readonly likeCount: number;
}
export interface SaveResult {
  readonly contentId: string;
  readonly isSaved: boolean;
  readonly saveCount: number;
}
export interface ExploreRepository {
  getExploreFeed(request: ExploreFeedRequest): Promise<ExploreFeedPage>;
  toggleLike(contentId: string): Promise<LikeResult>;
  toggleSave(contentId: string): Promise<SaveResult>;
}
