import type { FeedRow } from "./feed-cache";
import { FeedItem } from "./feed-item";
import type { ExploreDependencies } from "./types";

export function FeedList({ rows, repository, coordinator }: { rows: readonly FeedRow[] } & ExploreDependencies) {
  return <ul data-testid="explore-list" className="grid items-start gap-6 lg:grid-cols-2">
    {rows.map(row => <li key={row.content.id} className="min-w-0">
      <FeedItem {...row} repository={repository} coordinator={coordinator} />
    </li>)}
  </ul>;
}
