import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  "data-testid": string;
  variant?: "primary" | "secondary";
}

export function Button({ className = "", variant = "secondary", type = "button", ...props }: ButtonProps) {
  const tone = variant === "primary" ? "bg-accent text-white" : "border border-line bg-surface text-ink";
  return <button type={type} className={`min-h-11 cursor-pointer rounded-control px-4 py-2 text-sm font-semibold
    transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-4
    focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 ${tone} ${className}`} {...props} />;
}
