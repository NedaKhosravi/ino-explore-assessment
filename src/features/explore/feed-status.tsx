import { Button, Skeleton } from "@/shared/ui";
import type { MouseEventHandler, Ref } from "react";
import { Spinner } from "@/shared/ui";
import { isOnline, useOnlineStatus } from "@/shared/use-online-status";

export function FeedLoading() {
  return <div role="status" aria-label="Loading Explore" data-testid="feed-loading" className="grid gap-6 lg:grid-cols-2">
    {["first", "second"].map(id => <div key={id} className="space-y-4 rounded-card bg-surface p-4">
      <Skeleton className="h-10 w-40" /><Skeleton className="aspect-[4/3] w-full" /><Skeleton className="h-8 w-full" />
    </div>)}
  </div>;
}

export function FeedError({ onRetry }: { onRetry: MouseEventHandler<HTMLButtonElement> }) {
  const online = useOnlineStatus();
  return <div className="space-y-4 rounded-card border border-line bg-surface p-6">
    <p role="alert">Couldn’t load your feed. Please try again.</p>
    <Button data-testid="feed-retry" disabled={!online} onClick={event => { if (isOnline()) onRetry(event); }}>Retry</Button>
  </div>;
}

export function FeedContinuation({ hasNext, fetching, error, onMore, onRetry, endRef }: {
  hasNext: boolean; fetching: boolean; error: boolean;
  onMore: MouseEventHandler<HTMLButtonElement>; onRetry: MouseEventHandler<HTMLButtonElement>;
  endRef: Ref<HTMLParagraphElement>;
}) {
  const online = useOnlineStatus();
  return <div className="space-y-4 py-8 text-center">
    {!online && hasNext && <p data-testid="feed-offline-hint" className="text-sm text-muted">Connect to load more discoveries.</p>}
    {fetching && <Spinner label="Loading more discoveries" />}
    {error && <div className="space-y-3"><p role="alert">Couldn’t load more. Your discoveries are still here.</p>
      <Button data-testid="feed-next-retry" onClick={event => { if (isOnline()) onRetry(event); }} disabled={fetching || !online}>Retry</Button></div>}
    {hasNext && !error && <Button data-testid="feed-load-more" onClick={onMore} disabled={fetching || !online}>Load more</Button>}
    {!hasNext && !error && <p role="status" tabIndex={-1} ref={endRef} data-testid="feed-end"
      className="rounded-control p-3 text-sm text-muted focus-visible:outline-2 focus-visible:outline-focus">
      You’re all caught up. More good finds soon.
    </p>}
  </div>;
}
