export const TONES = {
  noir: { color: "#1b1614", name: "කළු සහ රන්වන්", swatch: "linear-gradient(135deg,#1b1614 50%,#d9b367 50%)" },
  red: { color: "#6d1226", name: "තද රතු", swatch: "#6d1226" },
  teal: { color: "#0c4a41", name: "තද කොළ", swatch: "#0c4a41" },
  blue: { color: "#182f5c", name: "තද නිල්", swatch: "#182f5c" },
  plum: { color: "#54204f", name: "තද දම්", swatch: "#54204f" },
  pink: { color: "#9d174d", name: "තද රෝස", swatch: "#9d174d" },
  orange: { color: "#9a3f0a", name: "තද තැඹිලි", swatch: "#9a3f0a" },
  brown: { color: "#4a2c1a", name: "තද දුඹුරු", swatch: "#4a2c1a" },
  green: { color: "#1f5c2a", name: "තද පත්‍ර කොළ", swatch: "#1f5c2a" },
  purple: { color: "#3b1f6e", name: "තද වයලට්", swatch: "#3b1f6e" },
  slate: { color: "#33414f", name: "තද අළු", swatch: "#33414f" },
  /** Black and white: no filled header, so it uses little ink */
  ink: { color: "#17120f", name: "කළු සුදු, ink අඩු", swatch: "linear-gradient(135deg,#fff 50%,#17120f 50%)" },
} as const;

export type Tone = keyof typeof TONES;

/** Blank border around the label on the A4 sheet, in mm */
export const SIZES = [
  { name: "Size 1", margin: 10 },
  { name: "Size 2", margin: 35 },
  { name: "Size 3", margin: 60 },
] as const;

export const MARGIN_MIN = 8;
export const MARGIN_MAX = 70;

export interface LabelData {
  biz: string;
  senderName: string;
  senderAddress: string;
  senderTel: string;
  senderExtra: string;
  thanks: string;
  receiverName: string;
  receiverAddress: string;
  receiverTel: string;
  receiverExtra: string;
  margin: number;
  tone: Tone;
}

export type TextField = Exclude<keyof LabelData, "margin" | "tone">;

/** Values a new phone starts with. Change the business name here. */
export const DEFAULTS: LabelData = {
  biz: "AMAYA ELITE",
  senderName: "R.P.M. AMAYA",
  senderAddress: "CENTRAL\nATTAVILLUWA,\nPUTTALAM.",
  senderTel: "0772324491",
  senderExtra: "",
  thanks: "Thank you!",
  receiverName: "",
  receiverAddress: "",
  receiverTel: "",
  receiverExtra: "",
  margin: 10,
  tone: "noir",
};

/** "0711111111|0722222222" as shown to people, skipping empty boxes */
export function formatPhones(value: string) {
  return value
    .split("|")
    .map((number) => number.trim())
    .filter(Boolean)
    .join(" | ");
}

export const EMPTY_RECEIVER = {
  receiverName: "",
  receiverAddress: "",
  receiverTel: "",
  receiverExtra: "",
} satisfies Partial<LabelData>;

const STORAGE_KEY = "amaya-parcel-label-v2";

/** Reads what this browser saved, ignoring anything missing or malformed */
export function loadLabel(): LabelData {
  const data: LabelData = { ...DEFAULTS };
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return data;
    const s = saved as Record<string, unknown>;
    for (const key of Object.keys(DEFAULTS) as (keyof LabelData)[]) {
      const value = s[key];
      if (key === "margin") {
        if (typeof value === "number" && value >= MARGIN_MIN && value <= MARGIN_MAX) data.margin = value;
      } else if (key === "tone") {
        if (typeof value === "string" && Object.hasOwn(TONES, value)) data.tone = value as Tone;
      } else if (typeof value === "string") {
        data[key] = value;
      }
    }
    if (!data.biz.trim()) data.biz = DEFAULTS.biz;
    if (!formatPhones(data.senderTel)) data.senderTel = DEFAULTS.senderTel;
  } catch {
    // Storage blocked or corrupt: start from the defaults
  }
  return data;
}

export function saveLabel(data: LabelData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Private mode or full storage: the page still works, it just won't remember
  }
}
