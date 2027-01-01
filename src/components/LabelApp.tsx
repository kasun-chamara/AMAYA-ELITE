"use client";

import { useEffect, useRef, useState } from "react";

import { DEFAULTS, EMPTY_RECEIVER, loadLabel, saveLabel, type LabelData } from "@/lib/label-data";
import LabelForm from "./LabelForm";
import LabelPreview from "./LabelPreview";

const PREVIEW_HASH = "#preview";

export default function LabelApp() {
  const [data, setData] = useState<LabelData>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [onPreview, setOnPreview] = useState(false);
  const [cleared, setCleared] = useState<Partial<LabelData> | null>(null);
  const latest = useRef(data);

  const apply = (next: LabelData) => {
    latest.current = next;
    setData(next);
  };

  // Saved values exist only in the browser, so read them after the first render.
  // The preview is a #hash, so the phone's back button returns to the form.
  useEffect(() => {
    apply(loadLabel());
    const route = () => {
      const { receiverName, receiverAddress } = latest.current;
      setOnPreview(location.hash === PREVIEW_HASH && !!receiverName.trim() && !!receiverAddress.trim());
      scrollTo(0, 0);
    };
    route();
    setReady(true);
    addEventListener("hashchange", route);
    return () => removeEventListener("hashchange", route);
  }, []);

  const update = (patch: Partial<LabelData>) => {
    const next = { ...latest.current, ...patch };
    apply(next);
    saveLabel(next);
    if (Object.keys(patch).some((key) => key in EMPTY_RECEIVER)) setCleared(null);
  };

  const newParcel = () => {
    const { receiverName, receiverAddress, receiverTel, receiverExtra } = latest.current;
    const previous = { receiverName, receiverAddress, receiverTel, receiverExtra };
    update(EMPTY_RECEIVER);
    if (Object.values(previous).some(Boolean)) setCleared(previous);
  };

  const openPreview = () => {
    if (location.hash === PREVIEW_HASH) setOnPreview(true);
    else location.hash = PREVIEW_HASH;
  };

  const closePreview = () => {
    location.hash = "form";
  };

  if (!ready) return <main className="min-h-dvh" aria-busy="true" />;

  return onPreview ? (
    <LabelPreview
      data={data}
      onChange={update}
      onBack={closePreview}
      onNewParcel={() => {
        newParcel();
        closePreview();
      }}
    />
  ) : (
    <LabelForm
      data={data}
      onChange={update}
      onSubmit={openPreview}
      onNewParcel={newParcel}
      onUndoClear={cleared ? () => update(cleared) : undefined}
    />
  );
}
