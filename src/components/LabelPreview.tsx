"use client";

import { useEffect, useRef, useState } from "react";

import { drawLabel } from "@/lib/draw-label";
import { download, fileName, loadAssets, printSheet, renderSheet, toBlob, toPdf } from "@/lib/export-label";
import { MARGIN_MAX, MARGIN_MIN, SIZES, TONES, type LabelData, type Tone } from "@/lib/label-data";
import { ActionButton, TextButton } from "./ui";

interface LabelPreviewProps {
  data: LabelData;
  onChange: (patch: Partial<LabelData>) => void;
  onBack: () => void;
  onNewParcel: () => void;
}

/** Small picture of the label's share of the A4 sheet */
function SizeIcon({ margin }: { margin: number }) {
  const inset = (margin / 297) * 44 + 2.5;
  return (
    <svg viewBox="0 0 44 31" aria-hidden="true" className="mx-auto mb-1 block w-11" fill="none" stroke="currentColor">
      <rect x="1" y="1" width="42" height="29" rx="2" opacity=".55" />
      <rect x={inset} y={inset} width={44 - 2 * inset} height={31 - 2 * inset} rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function LabelPreview({ data, onChange, onBack, onNewParcel }: LabelPreviewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    let current = true;
    loadAssets().then((logo) => {
      if (current && canvas.current) drawLabel(canvas.current, data, logo);
    });
    return () => {
      current = false;
    };
  }, [data]);

  const run = async (kind: "pdf" | "png" | "print") => {
    setBusy(true);
    setMessage("");
    try {
      const sheet = await renderSheet(data);
      if (kind === "print") {
        await printSheet(sheet);
      } else {
        const blob = kind === "pdf" ? await toPdf(sheet) : await toBlob(sheet, "image/png");
        download(blob, fileName(data.receiverName, kind));
        // Ready for the next parcel. The form offers Undo to bring these back.
        onNewParcel();
      }
    } catch (error) {
      console.error(error);
      setMessage("ලේබලය හදන්න බැරි වුණා. ආයේ උත්සාහ කරන්න.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-[860px] px-4 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h1 ref={title} tabIndex={-1} className="font-display text-[34px] leading-tight font-extrabold outline-none">
          Preview
        </h1>
        <TextButton onClick={onBack}>Edit Details</TextButton>
      </div>

      <div className="-mx-4 mt-3 bg-desk p-4">
        <canvas
          ref={canvas}
          width={1782}
          height={1260}
          role="img"
          aria-label="A4 කොළේ print වෙන විදිහ"
          className="block aspect-[297/210] h-auto w-full bg-white"
        />
      </div>

      <div role="group" aria-label="ලේබලේ size එක" className="mt-4 grid grid-cols-3 gap-2">
        {SIZES.map(({ name, margin }) => (
          <button
            key={name}
            type="button"
            aria-pressed={data.margin === margin}
            onClick={() => onChange({ margin })}
            className="min-h-19 rounded-[10px] border border-line px-1 py-2 leading-tight font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink"
          >
            <SizeIcon margin={margin} />
            {name}
          </button>
        ))}
      </div>

      <label htmlFor="margin" className="mt-3.5 flex flex-wrap justify-between gap-x-3 font-semibold">
        <span>වටේ margin එක</span>
        <output htmlFor="margin" className="font-normal">
          ලේබලය {(297 - 2 * data.margin) / 10} × {(210 - 2 * data.margin) / 10} cm
        </output>
      </label>
      <input
        id="margin"
        type="range"
        min={MARGIN_MIN}
        max={MARGIN_MAX}
        value={data.margin}
        onChange={(e) => onChange({ margin: Number(e.target.value) })}
        className="h-11 w-full cursor-pointer accent-ink"
      />

      <div role="group" aria-label="ලේබලේ පාට" className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <span className="w-full font-semibold sm:mr-auto sm:w-auto">ලේබලේ පාට</span>
        {(Object.keys(TONES) as Tone[]).map((tone) => (
          <button
            key={tone}
            type="button"
            aria-label={TONES[tone].name}
            aria-pressed={data.tone === tone}
            onClick={() => onChange({ tone })}
            style={{ background: TONES[tone].swatch }}
            className="size-11 rounded-full border-4 border-page ring-1 ring-line aria-pressed:ring-3 aria-pressed:ring-ink"
          />
        ))}
      </div>

      <div className="sticky bottom-0 mt-5 flex flex-wrap gap-2 bg-page pt-3 pb-3.5">
        <p role="status" className="w-full text-[15px] empty:hidden">
          {message}
        </p>
        <ActionButton disabled={busy} onClick={() => run("pdf")}>
          PDF download
        </ActionButton>
        <ActionButton outline disabled={busy} onClick={() => run("png")}>
          Photo download
        </ActionButton>
        <ActionButton outline disabled={busy} onClick={() => run("print")}>
          Print
        </ActionButton>
      </div>

      <p className="mt-2 text-[15px] text-soft">
        Print කරද්දී A4, landscape, “Actual size” (100%) තෝරන්න. ඊට පස්සේ කඩ ඉර දිගේ කපන්න.
      </p>
      <TextButton className="mt-1 mb-6" onClick={onNewParcel}>
        New Parcel
      </TextButton>
    </main>
  );
}
