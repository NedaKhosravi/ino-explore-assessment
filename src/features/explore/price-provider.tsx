"use client";

import { createContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import type { PriceStreamClient } from "@/data";
import { bindPriceStream } from "./price-stream-binding";
import type { PriceBinding, PriceStore } from "./price-types";

export const PriceContext = createContext<{ store: PriceStore; retry(): void } | null>(null);

export function PriceProvider({ store, client, children }: {
  store: PriceStore; client: PriceStreamClient; children: ReactNode;
}) {
  const binding = useRef<PriceBinding | null>(null);
  // Context identity must not notify every descendant when the composing parent renders.
  const value = useMemo(() => ({ store, retry: () => binding.current?.retry() }), [store]);
  useEffect(() => {
    const owned = bindPriceStream(client, store);
    binding.current = owned;
    return () => {
      binding.current = null;
      owned.release();
    };
  }, [client, store]);
  return <PriceContext value={value}>{children}</PriceContext>;
}
