import type { FeedRow } from "@/features/explore/feed-cache";
import { pages } from "./explore-driver";

export async function largeFeed(count = 36): Promise<readonly FeedRow[]> {
  const { first, second } = await pages();
  const items = [...first.items, ...second.items];
  const products = { ...first.products, ...second.products };
  return Array.from({ length: count }, (_, index) => {
    const source = items[index % items.length];
    return { content: { ...source, id: `fixture-${index}` },
      products: source.productIds.map(id => products[id]) };
  });
}
