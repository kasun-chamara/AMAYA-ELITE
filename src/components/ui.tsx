import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function TextButton({ className = "", ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`min-h-8 rounded-lg border-[1.5px] border-ink bg-page px-2.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-on-ink ${className}`}
      {...props}
    />
  );
}

export function ActionButton({ outline = false, ...props }: ButtonProps & { outline?: boolean }) {
  return (
    <button
      type="button"
      className={`min-h-[54px] flex-[1_1_96px] rounded-xl border-2 border-ink px-2.5 py-1.5 font-semibold disabled:opacity-60 ${
        outline ? "bg-page text-ink" : "bg-ink text-on-ink"
      }`}
      {...props}
    />
  );
}
