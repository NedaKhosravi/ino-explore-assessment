"use client";

import type { Content } from "@/data";
import { Button } from "@/shared/ui";
import { Icon } from "@/shared/ui/icon";
import type { ContentAction, ExploreDependencies } from "./types";
import { useContentAction } from "./use-content-action";

function ActionControl({ content, action, repository, coordinator }: ExploreDependencies & { content: Content; action: ContentAction }) {
  const { pending, error, run, online } = useContentAction({ repository, coordinator }, content.id, action);
  const pressed = action === "like" ? content.isLiked : content.isSaved;
  const count = action === "like" ? content.likeCount : content.saveCount;
  const label = action === "like" ? "Like" : "Save";
  return <div className="min-w-0 flex-1 space-y-2">
    <Button data-testid={`${action}-${content.id}`} aria-label={`${label} content by ${content.creator.displayName}`}
      aria-pressed={pressed} disabled={pending || !online} onClick={() => run()}
      title={!online ? "Connect to the internet to like or save content" : undefined}
      className={`flex w-full items-center justify-center gap-2 rounded-full ${pressed
        ? action === "like" ? "aria-pressed:border-like-line aria-pressed:bg-like aria-pressed:text-on-like"
          : "aria-pressed:border-selected aria-pressed:bg-selected aria-pressed:text-on-selected" : ""}`}>
      <Icon name={action === "like" ? "heart" : "bookmark"}
        className={`size-4 ${pressed ? "fill-current" : ""}`} />
      {" "}{label} <span className="tabular-nums">{count}</span>
    </Button>
    {error && <div className="space-y-2 text-xs text-danger">
      <p role="alert" data-testid={`${action}-error-${content.id}`}>Couldn’t {action} this content. Please retry.</p>
      <Button data-testid={`${action}-retry-${content.id}`} disabled={pending || !online} onClick={event => {
        run(document.activeElement === event.currentTarget
          ? event.currentTarget.closest<HTMLElement>('[data-testid="explore-feed"]') : null);
      }}>Retry {label}</Button>
    </div>}
  </div>;
}

export function ContentActions(props: ExploreDependencies & { content: Content }) {
  return <div className="flex items-start gap-3 border-t border-line pt-4">
    <ActionControl {...props} action="like" /><ActionControl {...props} action="save" />
  </div>;
}
