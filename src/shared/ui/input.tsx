import type { InputHTMLAttributes, Ref } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  "data-testid": string;
  ref?: Ref<HTMLInputElement>;
}

export function Input({ id, label, className = "", ...props }: InputProps) {
  return <div className="space-y-2">
    <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
    <input id={id} className={`min-h-11 w-full cursor-pointer rounded-control border border-line bg-surface px-3
      focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus
      disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...props} />
  </div>;
}
