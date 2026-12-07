import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import type { FeedGeometry } from "./feed-window-types";

const initial: FeedGeometry = { hydrated: false, width: 0, origin: 0, columns: 1, ready: false };

function geometryStore() {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  return {
    snapshot: () => snapshot,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    update(next: FeedGeometry) {
      if (Object.keys(next).every(key => next[key as keyof FeedGeometry] === snapshot[key as keyof FeedGeometry])) return;
      snapshot = next;
      listeners.forEach(listener => listener());
    },
  };
}

export function useFeedGeometry(ref: RefObject<HTMLDivElement | null>) {
  const [store] = useState(geometryStore);
  const geometry = useSyncExternalStore(store.subscribe, store.snapshot, () => initial);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let active = true;
    const update = () => {
      if (!active) return;
      const rect = element.getBoundingClientRect();
      const item = element.querySelector<HTMLElement>("[data-feed-index]");
      const origin = rect.top + window.scrollY;
      store.update({
        hydrated: true,
        width: rect.width, origin: Number.isFinite(origin) ? origin : 0,
        columns: window.matchMedia?.("(min-width: 768px)").matches ? 2 : 1,
        ready: rect.width > 0 && window.innerHeight > 0 && Number.isFinite(origin)
          && typeof ResizeObserver !== "undefined" && Boolean(item && item.getBoundingClientRect().height > 0),
      });
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(element);
    observer?.observe(document.documentElement);
    if (element.parentElement) observer?.observe(element.parentElement);
    const media = window.matchMedia?.("(min-width: 768px)");
    media?.addEventListener("change", update);
    window.addEventListener("resize", update);
    update();
    return () => {
      active = false;
      observer?.disconnect();
      media?.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, [ref, store]);
  return geometry;
}
