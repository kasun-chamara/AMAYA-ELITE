import { formatPhones, TONES, type LabelData, type TextField } from "./label-data";

/** Drawing units are 1/10 mm, so an A4 landscape sheet is 2970 x 2100 */
const SHEET_W = 2970;
const SHEET_H = 2100;

const INK = "#17120f";
const GOLD = "#b08a3e";
const BODY = '"Noto Sans Sinhala",system-ui,sans-serif';
const DISPLAY = '"Abhaya Libre","Noto Sans Sinhala",serif';

type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;

interface TextItem {
  text: string;
  weight: number;
  /** Size relative to the block's base size */
  scale: number;
  color: Paint;
  /** Shrink the text rather than break this item onto a second line */
  oneLine?: boolean;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BlockOptions {
  maxSize: number;
  family: string;
  align?: "left" | "center" | "right";
  /** Centre the text vertically in the box (default) or start at its top */
  middle?: boolean;
}

interface Row {
  text: string;
  font: string;
  color: Paint;
  baseline: number;
}

/** Sinhala letters are made of several code points, so long words are split by grapheme */
function graphemes(word: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return [...new Intl.Segmenter("si").segment(word)].map((s) => s.segment);
  }
  return Array.from(word);
}

function wrap(ctx: Ctx, text: string, width: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const joined = line ? `${line} ${word}` : word;
      if (ctx.measureText(joined).width <= width) {
        line = joined;
        continue;
      }
      if (line) out.push(line);
      line = "";
      for (const g of graphemes(word)) {
        if (line && ctx.measureText(line + g).width > width) {
          out.push(line);
          line = "";
        }
        line += g;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

/** Finds the largest size, up to maxSize, at which all items fit the box */
function layout(ctx: Ctx, items: TextItem[], box: Box, { maxSize, family }: BlockOptions) {
  const filled = items.filter((i) => i.text.trim());
  let rows: Row[] = [];
  let height = 0;
  let size = maxSize;
  for (; filled.length; size *= 0.95) {
    rows = [];
    height = 0;
    let broken = false;
    filled.forEach((item, n) => {
      const s = size * item.scale;
      const font = `${item.weight} ${s}px ${family}`;
      ctx.font = font;
      if (n) height += size * 0.28;
      const lines = wrap(ctx, item.text, box.w);
      if (item.oneLine && lines.length > 1) broken = true;
      for (const text of lines) {
        rows.push({ text, font, color: item.color, baseline: height + s * 1.05 });
        height += s * 1.42;
      }
    });
    if ((height <= box.h && !broken) || size < 12) break;
  }
  return { rows, height, size };
}

function drawBlock(ctx: Ctx, items: TextItem[], box: Box, options: BlockOptions) {
  const { rows, height } = layout(ctx, items, box, options);
  const { align = "left", middle = true } = options;
  const top = box.y + (middle ? Math.max(0, (box.h - height) / 2) : 0);
  const x = align === "right" ? box.x + box.w : align === "center" ? box.x + box.w / 2 : box.x;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  for (const row of rows) {
    ctx.font = row.font;
    ctx.fillStyle = row.color;
    ctx.fillText(row.text, x, top + row.baseline);
  }
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function drawCutLine(ctx: Ctx, m: number, w: number, h: number) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.setLineDash([42, 26]);
  ctx.strokeRect(m, m, w, h);
  ctx.setLineDash([]);

  // Scissors sitting on the line
  ctx.save();
  ctx.translate(m + w * 0.2, m);
  ctx.fillStyle = "#fff";
  ctx.fillRect(-62, -34, 136, 68);
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    circle(ctx, -38, side * 17, 13);
    ctx.stroke();
    line(ctx, -27, side * 10, 62, -side * 17);
  }
  ctx.restore();
}

/** Draws the whole A4 sheet. The preview, PDF, photo and print all use this. */
export function drawLabel(canvas: HTMLCanvasElement, data: LabelData, logo: HTMLImageElement | null) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  ctx.setTransform(canvas.width / SHEET_W, 0, 0, canvas.height / SHEET_H, 0, 0);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);

  const m = data.margin * 10;
  const W = SHEET_W - 2 * m;
  const H = SHEET_H - 2 * m;
  const f = Math.min(W / 2770, H / 1900); // scale against the largest label
  const x = m + 143 * f;
  const w = W - 286 * f;

  drawCutLine(ctx, m, W, H);

  const color = TONES[data.tone].color;
  const filled = data.tone !== "ink";
  const accent = filled ? GOLD : INK;
  let foil: Paint = INK;
  if (filled) {
    const gradient = ctx.createLinearGradient(0, m, W * 0.9, m + H * 0.3);
    ["#e3c27a", "#fbeec4", "#d9b367", "#f8e6b4", "#dcb96f"].forEach((c, i) => gradient.addColorStop(i / 4, c));
    foil = gradient;
  }

  // Border inside the cut line
  const inset = 80 * f;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6 * f;
  roundRect(ctx, m + inset, m + inset, W - 2 * inset, H - 2 * inset, 75 * f);
  ctx.stroke();

  // Header: logo left, business name right
  const edge = 110 * f;
  const header: Box = { x: m + edge, y: m + edge, w: W - 2 * edge, h: H * 0.2 };
  if (filled) {
    roundRect(ctx, header.x, header.y, header.w, header.h, 48 * f);
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = 6 * f;
    line(ctx, x, header.y + header.h, x + w, header.y + header.h);
  }

  const r = header.h * 0.4;
  const logoX = header.x + header.h * 0.1 + 20 * f + r;
  const logoY = header.y + header.h / 2;
  ctx.save();
  circle(ctx, logoX, logoY, r);
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.clip();
  if (logo) ctx.drawImage(logo, logoX - r, logoY - r, 2 * r, 2 * r);
  ctx.restore();
  circle(ctx, logoX, logoY, r);
  ctx.strokeStyle = filled ? foil : "#fff";
  ctx.lineWidth = 6 * f;
  ctx.stroke();

  const nameX = logoX + r + 70 * f;
  drawBlock(
    ctx,
    [{ text: data.biz.trim(), weight: 800, scale: 1, color: foil }],
    { x: nameX, y: header.y + 14 * f, w: header.x + header.w - 70 * f - nameX, h: header.h - 28 * f },
    { maxSize: 180 * f, family: DISPLAY, align: "right" },
  );

  // Sender and receiver columns
  const footerH = H * 0.11;
  const footerY = m + H - edge - footerH;
  const areaY = header.y + header.h + 150 * f;
  const gap = 90 * f;
  const senderW = (w - gap) / 2; // both columns are the same width
  const receiverX = x + senderW + gap;
  const tagH = 72 * f;
  const textTop = tagH / 2 + 36 * f;
  const columnH = footerY - areaY - textTop - 14 * f;
  const textScale = f ** 0.75; // text shrinks less than the label, so Size 3 stays readable

  const item = (key: TextField, weight: number, scale: number, prefix = ""): TextItem => {
    const text = key.endsWith("Tel") ? formatPhones(data[key]) : data[key].trim();
    return { text: text && prefix + text, weight, scale, color: INK, oneLine: key.endsWith("Tel") };
  };
  // Sender and receiver share one style, so matching lines look the same
  const details = (who: "sender" | "receiver") => [
    item(`${who}Name`, 800, 1.3),
    item(`${who}Address`, 400, 1),
    item(`${who}Tel`, 800, 1.08, "Tel: "),
    item(`${who}Extra`, 600, 1),
  ];
  const options: BlockOptions = { maxSize: 63 * textScale, family: BODY, middle: false };
  const shift = 100 * f; // details start a little right of their From / To tag
  const sender = { items: details("sender"), box: { x: x + shift, y: 0, w: senderW - shift, h: columnH } };
  const receiver = { items: details("receiver"), box: { x: receiverX + shift, y: 0, w: w - senderW - gap - shift, h: columnH } };
  const columns = [sender, receiver];

  // The column that has to shrink the most sets the text size for both
  options.maxSize = Math.min(...columns.map((c) => layout(ctx, c.items, c.box, options).size));

  // Both columns start level and sit low; the longer one decides how high they start
  const tallest = Math.max(...columns.map((c) => layout(ctx, c.items, c.box, options).height));
  const columnY = areaY + Math.max(0, columnH - tallest) * 0.85;

  const tag = (text: string, tagX: number, solid: boolean) => {
    ctx.font = `600 ${41 * f}px ${BODY}`;
    const tagW = ctx.measureText(text).width + 72 * f;
    roundRect(ctx, tagX, columnY - tagH / 2, tagW, tagH, tagH / 2);
    ctx.fillStyle = solid ? color : "#fff";
    ctx.fill();
    ctx.strokeStyle = solid ? color : accent;
    ctx.lineWidth = 5 * f;
    ctx.stroke();
    drawBlock(
      ctx,
      [{ text, weight: 600, scale: 1, color: solid ? (filled ? "#fbeec4" : "#fff") : color }],
      { x: tagX + 32 * f, y: columnY - tagH / 2, w: tagW - 50 * f, h: tagH },
      { maxSize: 41 * f, family: BODY },
    );
  };
  tag("From", x - 6 * f, false);
  tag("To", receiverX - 6 * f, true);
  for (const c of columns) {
    drawBlock(ctx, c.items, { ...c.box, y: columnY + textTop }, options);
  }

  // Divider, finer than the cut line
  const dividerX = receiverX - gap / 2 - 6 * f;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5 * f;
  ctx.setLineDash([22 * f, 16 * f]);
  line(ctx, dividerX, columnY - tagH / 2, dividerX, columnY + textTop + tallest);
  ctx.setLineDash([]);

  // Thank-you line between two rules
  const thanks = data.thanks.trim();
  if (thanks) {
    const maxW = header.w * 0.68;
    drawBlock(
      ctx,
      [{ text: thanks, weight: 700, scale: 1, color }],
      { x: header.x + header.w * 0.16, y: footerY, w: maxW, h: footerH },
      { maxSize: 76 * f, family: DISPLAY, align: "center" },
    );
    const textW = Math.min(maxW, ctx.measureText(thanks).width);
    const centerX = header.x + header.w / 2;
    const midY = footerY + footerH / 2;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4 * f;
    for (const side of [-1, 1]) {
      line(ctx, centerX + side * (textW / 2 + 60 * f), midY, centerX + (side * w) / 2, midY);
    }
  }
}
