import type { HTMLInputTypeAttribute } from "react";

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** More than one row gives a textarea */
  rows?: number;
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
  invalid?: boolean;
}

export const inputClass =
  "min-h-12 rounded-xl bg-field px-3.5 py-2.5 text-base transition-colors focus:border-gold focus:outline-3 focus:outline-offset-0 focus:outline-gold/25 placeholder:text-soft placeholder:opacity-100";

export default function Field({ id, label, value, onChange, rows = 1, type = "text", placeholder, invalid }: FieldProps) {
  const shared = {
    id,
    value,
    placeholder,
    autoComplete: "off",
    "aria-invalid": invalid || undefined,
    className: `mt-1 block w-full ${inputClass} ${
      invalid ? "border-[2.5px] border-error" : "border-[1.5px] border-line"
    }`,
  };

  return (
    <div className="mt-3.5">
      <label htmlFor={id} className="block text-[15px] font-semibold">
        {label}
      </label>
      {rows > 1 ? (
        <textarea {...shared} rows={rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...shared} type={type} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}
