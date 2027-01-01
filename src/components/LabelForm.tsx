"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";

import type { LabelData, TextField } from "@/lib/label-data";
import Field from "./Field";
import { ActionButton, TextButton } from "./ui";

interface LabelFormProps {
  data: LabelData;
  onChange: (patch: Partial<LabelData>) => void;
  onSubmit: () => void;
  onNewParcel: () => void;
  onUndoClear?: () => void;
}

const REQUIRED: TextField[] = ["receiverName", "receiverAddress"];

export default function LabelForm({ data, onChange, onSubmit, onNewParcel, onUndoClear }: LabelFormProps) {
  const [checked, setChecked] = useState(false);
  // Open until the sender's details are filled in once
  const [mineOpen, setMineOpen] = useState(() => !(data.biz && data.senderName && data.senderAddress));

  const missing = REQUIRED.filter((key) => !data[key].trim());
  const summary = [data.biz, data.senderName, data.senderTel].map((t) => t.trim()).filter(Boolean).join(", ");

  const bind = (key: TextField) => ({
    id: key,
    value: data[key],
    onChange: (value: string) => onChange({ [key]: value }),
    invalid: checked && missing.includes(key),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (missing.length) {
      setChecked(true);
      document.getElementById(missing[0])?.focus();
      return;
    }
    onSubmit();
  };

  return (
    <main className="mx-auto max-w-[640px] px-4 pt-6">
      <form onSubmit={submit} noValidate>
        <header className="flex items-center gap-4 rounded-2xl bg-ink px-4 py-4 shadow-[0_6px_20px_rgb(27_22_20/0.18)] sm:px-5">
          <Image
            src="/logo.png"
            alt=""
            width={64}
            height={64}
            unoptimized
            className="size-16 shrink-0 rounded-full bg-black ring-2 ring-gold ring-offset-2 ring-offset-ink"
          />
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">{data.biz}</p>
            <h1 className="font-display text-[32px] leading-tight font-extrabold text-on-ink">Parcel Label</h1>
          </div>
        </header>

        <section className="mt-5 rounded-2xl border border-line bg-card p-4 shadow-[0_2px_14px_rgb(27_22_20/0.06)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 className="font-display text-[25px] leading-tight font-extrabold">Receiver</h2>
            <TextButton
              onClick={() => {
                setChecked(false);
                if (onUndoClear) onUndoClear();
                else {
                  onNewParcel();
                  document.getElementById("receiverName")?.focus();
                }
              }}
            >
              {onUndoClear ? "Undo" : "New Parcel"}
            </TextButton>
          </div>
          <Field {...bind("receiverName")} label="නම" placeholder="ලබන කෙනාගේ නම" />
          <Field {...bind("receiverAddress")} label="ලිපිනය" rows={3} placeholder="ගෙදර අංකය, පාර, නගරය" />
          <Field {...bind("receiverTel")} label="දුරකථන අංකය (දෙකක් වුණත් පුළුවන්)" type="tel" placeholder="0710000000 | 0710000000" />
          <Field {...bind("receiverExtra")} label="තව විස්තර (ඕන නම් විතරක්)" rows={2} placeholder="උදා: COD Rs. 3,500" />
        </section>

        <details
          className="mt-4 rounded-2xl border border-line bg-card p-4 shadow-[0_2px_14px_rgb(27_22_20/0.06)] sm:p-5"
          open={mineOpen}
          onToggle={(e) => setMineOpen(e.currentTarget.open)}
        >
          <summary className="min-h-11 py-1.5">
            <h2 className="inline font-display text-[25px] leading-tight font-extrabold">My Details</h2>
            <span className="block text-[15px] wrap-anywhere text-soft">
              {summary || "එක පාරක් දාන්න. ඊළඟ වතාවේ ඉබේම එනවා."}
            </span>
          </summary>
          <Field {...bind("biz")} label="Business නම" placeholder="ලේබලේ උඩ දකුණු පැත්තට" />
          <Field {...bind("senderName")} label="යවන කෙනාගේ නම" />
          <Field {...bind("senderAddress")} label="යවන ලිපිනය" rows={3} />
          <Field {...bind("senderTel")} label="යවන කෙනාගේ දුරකථන අංකය (දෙකක් වුණත් පුළුවන්)" type="tel" placeholder="0710000000 | 0710000000" />
          <Field
            {...bind("senderExtra")}
            label="තව විස්තර (ඕන නම් විතරක්)"
            rows={2}
            placeholder="උදා: WhatsApp, Facebook page නම"
          />
          <Field {...bind("thanks")} label="පහළින් වැටෙන Note එක" />
        </details>

        <div className="sticky bottom-0 mt-5 flex flex-wrap gap-2 bg-page pt-3 pb-3.5">
          <p role="alert" className="w-full text-[15px] empty:hidden">
            {checked && missing.length > 0 && "ලබන කෙනාගේ නමයි ලිපිනයයි දාන්න."}
          </p>
          <ActionButton type="submit">Preview බලන්න</ActionButton>
        </div>
      </form>
      <p className="mt-2 mb-6 text-[15px] text-soft">ටයිප් කරන විස්තර මේ phone එකේ විතරයි save වෙන්නේ.</p>
    </main>
  );
}
