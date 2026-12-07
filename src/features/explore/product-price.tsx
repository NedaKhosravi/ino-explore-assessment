"use client";

import { useProductLivePrice } from "./use-product-live-price";
import { usePriceFeedback } from "./use-price-feedback";

export function ProductPrice({ productId, fallbackPrice, currency, contentId }: {
  productId: string; fallbackPrice: number; currency: "USD"; contentId: string;
}) {
  const live = useProductLivePrice(productId);
  const direction = usePriceFeedback(productId, live, fallbackPrice);
  const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency }).format((live?.price ?? fallbackPrice) / 100);
  return <p data-testid={`price-${contentId}-${productId}`} aria-live="polite" aria-atomic="true"
    className="font-semibold tabular-nums text-ink">
    <span>{formatted}</span> <span className="text-xs font-normal text-muted">{currency}</span>
    <span data-testid={`price-change-${contentId}-${productId}`}
      className="block min-h-5 text-xs font-normal">
      {direction !== 0 && <span className={`inline-flex rounded-full px-2 py-0.5 ${direction > 0
        ? "bg-[var(--warning-bg)] text-[var(--warning-ink)]" : "bg-[var(--success-bg)] text-[var(--success-ink)]"}`}>
        <span aria-hidden="true">{direction > 0 ? "↑ " : "↓ "}</span>
        {direction > 0 ? "Price increased" : "Price dropped"}</span>}
    </span>
  </p>;
}
