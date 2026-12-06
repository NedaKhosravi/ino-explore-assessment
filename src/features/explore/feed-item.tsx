import { memo } from "react";
import { Media } from "@/shared/ui";
import type { FeedRow } from "./feed-cache";
import { ProductCard } from "./product-card";
import { ContentMedia } from "./content-media";
import { ContentActions } from "./content-actions";
import type { ExploreDependencies } from "./types";

// Query patches replace the pages container; stable entity/product props skip unrelated articles.
export const FeedItem = memo(function FeedItem({ content, products, repository, coordinator }: FeedRow & ExploreDependencies) {
  return <article data-testid={`content-${content.id}`} className="min-w-0 overflow-hidden rounded-card border border-line bg-surface shadow-sm">
    <header className="flex items-center gap-3 p-4">
      <Media src={content.creator.avatar} alt={`${content.creator.displayName}'s avatar`}
        data-testid={`creator-${content.id}-${content.creator.id}`} className="size-10 rounded-full" />
      <div className="min-w-0">
        <h2 className="text-sm font-semibold">{content.creator.displayName}</h2>
        <time dateTime={content.publishedAt} className="text-xs text-muted">
          {new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(content.publishedAt))}
        </time>
      </div>
    </header>
    <ContentMedia content={content} />
    <div className="space-y-4 p-4">
      <p className="text-sm leading-6 [overflow-wrap:anywhere]">{content.caption}</p>
      <div className="space-y-2">{products.map(product => <ProductCard key={product.id} product={product} contentId={content.id} />)}</div>
      <ContentActions content={content} repository={repository} coordinator={coordinator} />
    </div>
  </article>;
});
