"use client";

import { useRef, useState } from "react";
import type { Content } from "@/data";
import { Media } from "@/shared/ui";
import { Icon } from "@/shared/ui/icon";

const videoPoster = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
  <defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#dce8df"/><stop offset="1" stop-color="#799a88"/></linearGradient></defs>
  <path fill="url(#g)" d="M0 0h800v600H0z"/><circle cx="670" cy="100" r="220" fill="#fff" opacity=".15"/>
  <circle cx="100" cy="600" r="280" fill="#224d3b" opacity=".13"/></svg>`)}`;

export function ContentMedia({ content }: { content: Content }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [startedSource, setStartedSource] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const testId = `content-media-${content.id}`;
  const alternative = `${content.creator.displayName}: ${content.caption}`;
  if (content.mediaType === "image") return <Media src={content.mediaUrl} alt={alternative}
    data-testid={testId} className="aspect-[4/3] w-full bg-canvas" />;
  if (failedSource === content.mediaUrl) return <p role="img" aria-label={`${alternative} — video unavailable`}
    data-testid={testId} className="bg-canvas p-8 text-muted">Video unavailable</p>;
  return <div className="relative aspect-[4/3] bg-canvas">
    <video ref={video} src={content.mediaUrl} poster={videoPoster} controls preload="none" playsInline
    aria-label={alternative} data-testid={testId} onPlay={() => setStartedSource(content.mediaUrl)}
    onError={() => setFailedSource(content.mediaUrl)}
    className="aspect-[4/3] w-full cursor-pointer bg-canvas focus-visible:outline-2 focus-visible:outline-focus">
    Your browser cannot play this video.
    </video>
    {startedSource !== content.mediaUrl && <button type="button" data-testid={`video-play-${content.id}`}
      aria-label={`Play video by ${content.creator.displayName}`}
      onClick={() => { void video.current?.play().catch(() => setStartedSource(null)); }}
      className="absolute inset-x-0 top-0 bottom-14 flex cursor-pointer flex-col items-center justify-center gap-3
        text-white focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed">
      <span className="rounded-full border border-white/60 bg-zinc-900/70 p-5 shadow-lg backdrop-blur-md">
        <Icon name="play" className="size-7 fill-current" />
      </span>
      <span className="rounded-full bg-zinc-900/70 px-3 py-1 text-xs font-semibold">Watch creator video</span>
    </button>}
  </div>;
}
