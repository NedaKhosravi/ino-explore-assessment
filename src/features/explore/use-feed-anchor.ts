import { useLayoutEffect, useRef, type RefObject } from "react";

interface Anchor { id: string; top: number; scroll: number; width: number; criteria: string }

export function useFeedAnchor(ref: RefObject<HTMLDivElement | null>, width: number, criteria: string, ready: boolean) {
  const anchor = useRef<Anchor | null>(null);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list || !ready) { anchor.current = null; return; }
    const previous = anchor.current;
    if (previous && previous.width === width && previous.criteria === criteria && previous.scroll === window.scrollY) {
      const element = [...list.querySelectorAll<HTMLElement>("[data-feed-index]")]
        .find(node => node.dataset.feedId === previous.id);
      if (element) {
        const delta = element.getBoundingClientRect().top - previous.top;
        if (Math.abs(delta) > 0.5) window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
      }
    }
    const visible = [...list.querySelectorAll<HTMLElement>("[data-feed-index]")]
      .find(node => { const rect = node.getBoundingClientRect(); return rect.bottom > 0 && rect.top < window.innerHeight; });
    anchor.current = visible ? { id: visible.dataset.feedId!, top: visible.getBoundingClientRect().top,
      scroll: window.scrollY, width, criteria } : null;
  });
}
