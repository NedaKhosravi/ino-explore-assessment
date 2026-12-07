"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import type { ContentAction, ExploreDependencies } from "./types";
import { executeAction } from "./action-transaction";
import { isOnline, useOnlineStatus } from "@/shared/use-online-status";

export function useContentAction(dependencies: ExploreDependencies, contentId: string, action: ContentAction) {
  const { coordinator } = dependencies;
  const online = useOnlineStatus();
  const client = useQueryClient();
  const key = `${contentId}:${action}`;
  const mounted = useRef(false);
  const error = useStore(coordinator.feedback.store, state => Boolean(state[key]));
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  // Subscribe only to this action's lock; stable callbacks avoid resubscribing on each count update.
  const subscribe = useCallback((listener: () => void) => coordinator.subscribe(key, listener), [coordinator, key]);
  const snapshot = useCallback(() => coordinator.isPending(key), [coordinator, key]);
  const pending = useSyncExternalStore(subscribe, snapshot, () => false);
  const mutation = useMutation({
    mutationKey: ["explore", "action", contentId, action],
    mutationFn: (release: () => void) => executeAction(dependencies, client, contentId, action, release),
    retry: false,
  });

  function run(focusTarget: HTMLElement | null = null) {
    if (!isOnline()) return;
    const release = coordinator.acquire(key);
    if (!release) return;
    void mutation.mutateAsync(release).then(() => {
      if (mounted.current && focusTarget?.isConnected) focusTarget.focus();
    }, () => {});
  }
  return { pending, error, run, online };
}
