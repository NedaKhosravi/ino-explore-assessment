import { useSyncExternalStore } from "react";
import type { FeedRow } from "./feed-cache";
import { FeedItem } from "./feed-item";
import type { ExploreDependencies } from "./types";

const desktopQuery = "(min-width: 768px)";

function subscribeToDesktop(notify: () => void) {
  if (!window.matchMedia) return () => {};
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const isDesktop = () => window.matchMedia?.(desktopQuery).matches ?? false;
const serverDesktop = () => false;

export function FeedList({ rows, repository, coordinator }: { rows: readonly FeedRow[] } & ExploreDependencies) {
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop, serverDesktop);
  const renderRow = (row: FeedRow) => <div role="listitem" key={row.content.id} className="min-w-0">
      <FeedItem {...row} repository={repository} coordinator={coordinator} />
    </div>;
  return <div role="list" aria-label="Explore discoveries" data-testid="explore-list"
    className="flex flex-col gap-5 md:flex-row md:items-start">
    {desktop ? [0, 1].map(column => <div key={column} role="presentation"
      className="flex min-w-0 flex-1 flex-col gap-5">
      {rows.filter((_, index) => index % 2 === column).map(renderRow)}
    </div>) : rows.map(renderRow)}
  </div>;
}
