"use client";

import { useState } from "react";
import type { Content } from "@/data";
import { Media } from "@/shared/ui";

export function ContentMedia({ content }: { content: Content }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const testId = `content-media-${content.id}`;
  const alternative = `${content.creator.displayName}: ${content.caption}`;
  if (content.mediaType === "image") return <Media src={content.mediaUrl} alt={alternative}
    data-testid={testId} className="aspect-[4/3] w-full bg-canvas" />;
  if (failedSource === content.mediaUrl) return <p role="img" aria-label={`${alternative} — video unavailable`}
    data-testid={testId} className="bg-canvas p-8 text-muted">Video unavailable</p>;
  return <video src={content.mediaUrl} controls preload="none" aria-label={alternative} data-testid={testId}
    onError={() => setFailedSource(content.mediaUrl)}
    className="aspect-[4/3] w-full cursor-pointer bg-canvas focus-visible:outline-2 focus-visible:outline-focus">
    Your browser cannot play this video.
  </video>;
}
