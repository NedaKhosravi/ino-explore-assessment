import type { HTMLAttributes } from "react";

const variants = {
  success: "bg-[var(--success-bg)] text-[var(--success-ink)]",
  warning: "bg-[var(--warning-bg)] text-[var(--warning-ink)]",
  neutral: "bg-[var(--neutral-bg)] text-[var(--neutral-ink)]",
};

export function Badge({ variant = "neutral", className = "", ...props }:
  HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof variants }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${variants[variant]} ${className}`} {...props} />;
}
