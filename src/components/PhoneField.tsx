import { useState } from "react";

import { inputClass } from "./Field";

interface PhoneFieldProps {
  id: string;
  label: string;
  /** Several numbers are kept in one string, separated by "|" */
  value: string;
  onChange: (value: string) => void;
}

const SIDE_BUTTON = "size-12 shrink-0 rounded-xl border-[1.5px] border-line bg-page text-2xl leading-none font-semibold";

export default function PhoneField({ id, label, value, onChange }: PhoneFieldProps) {
  // Focus a new box only when the + button made it
  const [added, setAdded] = useState(false);
  const numbers = value.split("|");

  return (
    <div className="mt-3.5">
      <label htmlFor={id} className="block text-[15px] font-semibold">
        {label}
      </label>
      {numbers.map((number, i) => (
        <div key={i} className="mt-1 flex gap-2">
          <input
            id={i ? `${id}-${i}` : id}
            aria-label={i ? `${label} ${i + 1}` : undefined}
            type="tel"
            autoComplete="off"
            autoFocus={added && i > 0 && i === numbers.length - 1}
            placeholder="0710000000"
            value={number}
            onChange={(e) => onChange(numbers.with(i, e.target.value.replaceAll("|", "")).join("|"))}
            className={`${inputClass} min-w-0 flex-1 border-[1.5px] border-line`}
          />
          {i > 0 && (
            <button
              type="button"
              aria-label="මේ අංකය අයින් කරන්න"
              onClick={() => onChange(numbers.toSpliced(i, 1).join("|"))}
              className={SIDE_BUTTON}
            >
              ×
            </button>
          )}
          {i === numbers.length - 1 && (
            <button
              type="button"
              aria-label="තව අංකයක් දාන්න"
              onClick={() => {
                setAdded(true);
                onChange(`${value}|`);
              }}
              className={SIDE_BUTTON}
            >
              +
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
