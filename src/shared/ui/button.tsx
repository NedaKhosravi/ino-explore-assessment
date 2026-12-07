import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  "data-testid": string;
  variant?: "primary" | "secondary";
  size?: "default" | "icon";
}

export function Button({ className = "", variant = "secondary", size = "default", type = "button", ...props }: ButtonProps) {
  const tone = variant === "primary" ? "bg-accent text-on-accent" : "border border-line bg-surface text-ink";
  const dimensions = size === "icon" ? "size-11 p-0" : "px-4 py-2";
  return <button type={type} className={`min-h-11 cursor-pointer rounded-control text-sm font-semibold ${dimensions}
    transition-colors motion-reduce:transition-none hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-4
    focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 ${tone} ${className}`} {...props} />;
}
