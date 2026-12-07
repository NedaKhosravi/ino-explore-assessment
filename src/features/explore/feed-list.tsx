import { useRef, type CSSProperties } from "react";
import { FeedItem } from "./feed-item";
import type { ExploreDependencies } from "./types";
import type { FeedListProps } from "./feed-window-types";
import { useFeedGeometry } from "./use-feed-geometry";
import { useFeedWindow } from "./use-feed-window";
import { useFeedAnchor } from "./use-feed-anchor";
import { useFeedWindowFocus } from "./use-feed-window-focus";
import { columnPosition } from "./feed-window-layout";

export function FeedList({ rows, repository, coordinator, criteriaKey = "" }: FeedListProps & ExploreDependencies) {
  const list = useRef<HTMLDivElement>(null);
  const geometry = useFeedGeometry(list);
  const focus = useFeedWindowFocus(list, rows, criteriaKey);
  const windowing = useFeedWindow(rows, geometry, focus.pinnedId);
  useFeedAnchor(list, geometry.width, criteriaKey, geometry.ready);
  const renderRow = (index: number, style?: CSSProperties, localIndex = index, column = 0) => {
    const row = rows[index];
    return <div role="listitem" key={row.content.id} id={`feed-slot-${row.content.id}`}
      data-feed-id={row.content.id} data-feed-index={index} data-index={localIndex}
      aria-posinset={index + 1} aria-setsize={rows.length}
      ref={geometry.ready ? windowing.measure[column] : undefined}
      className="min-w-0" style={style ?? { order: index }}>
      <FeedItem {...row} repository={repository} coordinator={coordinator} />
    </div>;
  };
  return <div role="list" aria-label="Explore discoveries" data-testid="explore-list"
    data-windowed={geometry.ready} ref={list} tabIndex={-1} {...focus.events}
    aria-owns={!geometry.ready ? rows.map(row => `feed-slot-${row.content.id}`).join(" ") : undefined}
    className={geometry.ready ? "relative min-w-0" : "flex flex-col gap-5 md:flex-row md:items-start"}
    style={geometry.ready ? { height: windowing.height, overflowAnchor: "none" } : undefined}>
    {geometry.ready ? windowing.items.map(item => renderRow(item.globalIndex, {
      position: "absolute", top: 0, ...columnPosition(geometry.width, geometry.columns, item.column),
      transform: `translateY(${item.start - geometry.origin}px)`,
    }, item.localIndex, item.column)) : geometry.hydrated && geometry.columns === 1
      ? rows.map((_, index) => renderRow(index)) : [0, 1].map(column => <div key={column} role="presentation"
      className="contents md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-5">
      {rows.map((_, index) => index % 2 === column ? renderRow(index) : null)}
    </div>)}
  </div>;
}
