"use client";

import { useEffect, useRef } from "react";

export function useFeedFocus({ fetching, successful, hasNext }: {
  fetching: boolean; successful: boolean; hasNext: boolean;
}) {
  const feed = useRef<HTMLElement>(null);
  const end = useRef<HTMLParagraphElement>(null);
  const intent = useRef<"retry" | "more" | null>(null);
  useEffect(() => {
    if (fetching || !successful || !intent.current) return;
    if (intent.current === "retry") feed.current?.focus();
    else if (!hasNext) end.current?.focus();
    intent.current = null;
  }, [fetching, successful, hasNext]);
  function remember(kind: "retry" | "more", button: HTMLButtonElement) {
    intent.current = document.activeElement === button ? kind : null;
  }
  return { feed, end, remember };
}
