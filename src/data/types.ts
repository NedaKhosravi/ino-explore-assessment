export const categories = ["fashion", "beauty", "home", "electronics", "fitness"] as const;
export type Category = (typeof categories)[number];
export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";
export type MediaType = "image" | "video";

export interface Creator {
  readonly id: string;
  readonly displayName: string;
  readonly avatar: string;
}

export interface Product {
  readonly id: string;
  readonly title: string;
  readonly brand: string;
  readonly image: string;
  readonly price: number;
  readonly currency: "USD";
  readonly category: Category;
  readonly stockStatus: StockStatus;
}

export interface ContentRecord {
  readonly id: string;
  readonly creatorId: string;
  readonly caption: string;
  readonly mediaUrl: string;
  readonly mediaType: MediaType;
  readonly publishedAt: string;
  readonly likeCount: number;
  readonly isLiked: boolean;
  readonly saveCount: number;
  readonly isSaved: boolean;
  readonly productIds: readonly [string, ...string[]];
}

export interface Content extends ContentRecord {
  readonly creator: Creator;
}

export interface PriceUpdateEvent {
  readonly productId: string;
  readonly newPrice: number;
  readonly timestamp: string;
}
