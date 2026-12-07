"use client";

import { useSyncExternalStore } from "react";

export function isOnline() {
  return typeof navigator === "undefined" || navigator.onLine;
}

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

// The server snapshot also supplies the first hydration render; React then syncs.
export function useOnlineStatus() {
  return useSyncExternalStore(subscribe, isOnline, () => true);
}
