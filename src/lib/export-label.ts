import { drawLabel } from "./draw-label";
import type { LabelData } from "./label-data";

const FONTS = [
  '400 60px "Noto Sans Sinhala"',
  '600 60px "Noto Sans Sinhala"',
  '800 60px "Noto Sans Sinhala"',
  '700 60px "Abhaya Libre"',
  '800 60px "Abhaya Libre"',
];

let assets: Promise<HTMLImageElement | null> | undefined;

async function loadLogo(): Promise<HTMLImageElement | null> {
  const logo = new Image();
  logo.src = "/logo.png";
  try {
    await logo.decode();
    return logo;
  } catch {
    return null;
  }
}

/** A canvas does not wait for web fonts, so load them and the logo before drawing */
export function loadAssets(): Promise<HTMLImageElement | null> {
  assets ??= (async () => {
    const fonts = Promise.all(FONTS.map((font) => document.fonts.load(font, "Aa1 සිංහල ශ්‍රී"))).catch(() => {});
    const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
    const [logo] = await Promise.all([loadLogo(), Promise.race([fonts, timeout])]);
    if (!logo) assets = undefined; // try again next time
    return logo;
  })();
  return assets;
}

/** The full sheet: A4 at 300 dpi */
export async function renderSheet(data: LabelData): Promise<HTMLCanvasElement> {
  const logo = await loadAssets();
  const canvas = document.createElement("canvas");
  canvas.width = 3508;
  canvas.height = 2480;
  drawLabel(canvas, data, logo);
  return canvas;
}

export function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the image"))), type, quality);
  });
}

/** One-page PDF holding the sheet as a JPEG, at true A4 landscape size */
export async function toPdf(canvas: HTMLCanvasElement): Promise<Blob> {
  const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.93)).arrayBuffer());
  const encoder = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;

  const add = (data: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (...body: (string | Uint8Array<ArrayBuffer>)[]) => {
    offsets.push(length);
    add(`${offsets.length} 0 obj\n`);
    body.forEach(add);
    add("\nendobj\n");
  };

  const content = "q 841.89 0 0 595.28 0 0 cm /I Do Q";
  add("%PDF-1.4\n");
  object("<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>");
  object("<</Type/Pages/Kids[3 0 R]/Count 1>>");
  object("<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>");
  object(
    `<</Type/XObject/Subtype/Image/Width ${canvas.width}/Height ${canvas.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`,
    jpeg,
    "\nendstream",
  );
  object(`<</Length ${content.length}>>\nstream\n${content}\nendstream`);

  const xref = length;
  const entries = offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  add(`xref\n0 6\n0000000000 65535 f \n${entries}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

export function fileName(receiver: string, extension: "pdf" | "png"): string {
  const name = receiver.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return `parcel-${name || "label"}.${extension}`;
}

export function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/**
 * Saves the file. Phones often ignore a download link, so where possible they get
 * the share sheet (Save image, Save to Files, WhatsApp). False if the person closed it.
 */
export async function saveFile(blob: Blob, name: string): Promise<boolean> {
  const files = [new File([blob], name, { type: blob.type })];
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return false;
      // Sharing was refused, so try an ordinary download
    }
  }
  download(blob, name);
  return true;
}

export async function printSheet(canvas: HTMLCanvasElement) {
  document.getElementById("print-sheet")?.remove();
  const image = new Image();
  image.id = "print-sheet";
  image.alt = "";
  image.style.display = "none";
  image.src = canvas.toDataURL("image/png");
  await image.decode();
  document.body.append(image);
  window.print();
}
