"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useSearchDraft(initial: string) {
  const [draft, setDraft] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  // Stable cancellation/restoration identities keep the popstate subscription intact during typing.
  const cancel = useCallback(() => {
    generation.current++;
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const restore = useCallback((value: string) => { cancel(); setDraft(value); }, [cancel]);
  const change = (value: string, commit: (value: string) => void) => {
    cancel();
    setDraft(value);
    const revision = generation.current;
    timer.current = setTimeout(() => {
      timer.current = null;
      if (revision === generation.current) commit(value);
    }, 300);
  };
  useEffect(() => cancel, [cancel]);
  return { draft, change, restore };
}
