import { useEffect, useState } from "react";
import type { LivePriceEntry } from "./price-types";

export function usePriceFeedback(productId: string, entry: LivePriceEntry | undefined, fallback: number) {
  const price = entry?.price ?? fallback;
  const [feedback, setFeedback] = useState({ productId, price, direction: 0, revision: 0 });
  // Adjust only this display's derived state when its numeric value/identity changes.
  // Same-price freshness changes deliberately leave both the cue and timer untouched.
  if (feedback.productId !== productId || feedback.price !== price) {
    setFeedback({ productId, price, revision: feedback.revision + 1,
      direction: feedback.productId === productId && entry ? Math.sign(price - feedback.price) : 0 });
  }
  const { direction, revision } = feedback;
  useEffect(() => {
    if (!direction) return;
    let active = true;
    const timer = setTimeout(() => {
      if (active) setFeedback(current => current.revision === revision ? { ...current, direction: 0 } : current);
    }, 1000);
    return () => { active = false; clearTimeout(timer); };
  }, [direction, revision]);
  return feedback.productId === productId ? direction : 0;
}
