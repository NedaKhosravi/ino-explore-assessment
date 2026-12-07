"use client";

import { useEffect, useRef, useState } from "react";
import { useOnlineStatus } from "@/shared/use-online-status";

export function OfflineBanner() {
  const online = useOnlineStatus();
  const wasOffline = useRef(false);
  const [recovered, setRecovered] = useState(false);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!online) {
      wasOffline.current = true;
      queueMicrotask(() => { if (active) setRecovered(false); });
    } else if (wasOffline.current) {
      wasOffline.current = false;
      queueMicrotask(() => { if (active) setRecovered(true); });
      timer = setTimeout(() => setRecovered(false), 3000);
    }
    return () => { active = false; clearTimeout(timer); };
  }, [online]);

  return <div role="status" aria-live="polite" aria-atomic="true"
    data-testid={!online ? "offline-banner" : recovered ? "online-banner" : undefined}>
    {(!online || recovered) && <p
      className="mb-4 rounded-control border border-line bg-surface px-4 py-3 text-sm text-muted">
      {online ? "Back online. Actions are available and live prices are reconnecting."
        : "You're offline. Viewing cached or already loaded content. Live price updates and new actions will resume once reconnected."}
    </p>}
  </div>;
}
