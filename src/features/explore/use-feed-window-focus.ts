import { useLayoutEffect, useRef, useState, type RefObject, type FocusEvent, type KeyboardEvent } from "react";
import type { FeedRow } from "./feed-cache";

const controls = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),video[controls],[tabindex="0"]';

export function useFeedWindowFocus(ref: RefObject<HTMLDivElement | null>, rows: readonly FeedRow[], criteria: string) {
  const [pinnedId, pin] = useState<string | null>(null);
  const [transfer, request] = useState<{ id: string; reverse: boolean; criteria: string } | null>(null);
  const completed = useRef<typeof transfer>(null);
  useLayoutEffect(() => {
    if (!transfer || transfer === completed.current || transfer.criteria !== criteria) return;
    const slot = [...ref.current?.querySelectorAll<HTMLElement>("[data-feed-id]") ?? []]
      .find(node => node.dataset.feedId === transfer.id);
    const targets = slot?.querySelectorAll<HTMLElement>(controls);
    const target = transfer.reverse ? targets?.[targets.length - 1] : targets?.[0];
    if (target) { completed.current = transfer; target.focus(); return; }
    if (!slot) return;
    let active = true;
    const index = rows.findIndex(row => row.content.id === transfer.id);
    const next = rows[index + (transfer.reverse ? -1 : 1)];
    queueMicrotask(() => {
      if (!active) return;
      if (next) {
        pin(next.content.id);
        request({ ...transfer, id: next.content.id });
      } else {
        completed.current = transfer;
        const boundary = ref.current?.closest("section")?.querySelector<HTMLElement>(
          '[data-testid="feed-load-more"]:not(:disabled),[data-testid="feed-end"]');
        (boundary ?? ref.current)?.focus();
      }
    });
    return () => { active = false; };
  }, [transfer, ref, criteria, rows]);
  return {
    pinnedId,
    events: {
      onFocusCapture(event: FocusEvent<HTMLDivElement>) {
        const node = (event.target as HTMLElement).closest<HTMLElement>("[data-feed-id]");
        if (node) pin(node.dataset.feedId ?? null);
      },
      onBlurCapture(event: FocusEvent<HTMLDivElement>) {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) pin(null);
      },
      onKeyDownCapture(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
        const slot = (event.target as HTMLElement).closest<HTMLElement>("[data-feed-id]");
        if (!slot) return;
        const tabbable = [...slot.querySelectorAll<HTMLElement>(controls)];
        const boundary = event.shiftKey ? tabbable[0] : tabbable.at(-1);
        if (event.target !== boundary) return;
        const index = rows.findIndex(row => row.content.id === slot.dataset.feedId);
        const next = index + (event.shiftKey ? -1 : 1);
        if (next < 0 || next >= rows.length) return;
        event.preventDefault();
        const id = rows[next].content.id;
        pin(id);
        request({ id, reverse: event.shiftKey, criteria });
      },
    },
  };
}
