import { getStroke } from "perfect-freehand";

/** The landing palette, shown as a specimen. Colour lives only in showings like this one. */
export const SPECIMEN_PALETTE = [
  { name: "Raspberry", hex: "#E2445C" },
  { name: "Apricot", hex: "#FF9B71" },
  { name: "Sun", hex: "#FFD166" },
  { name: "Jade", hex: "#06A77D" },
  { name: "Navy", hex: "#1B3B6F" },
] as const;

export type SpecimenKey = "cormorant" | "unbounded" | "caveat" | "palette" | "pen";

export interface Specimen {
  key: SpecimenKey;
  /** What the specimen is, e.g. the face name. */
  name: string;
  /** Style or detail shown opposite the name. */
  detail: string;
  /** Accessible name for the control that previews it on the title. */
  action: string;
}

export const SPECIMENS: Specimen[] = [
  { key: "cormorant", name: "Cormorant", detail: "Italic", action: "Set the title in Cormorant italic" },
  { key: "unbounded", name: "Unbounded", detail: "Black", action: "Set the title in Unbounded black" },
  { key: "caveat", name: "Caveat", detail: "Handwritten", action: "Set the title in Caveat" },
  { key: "palette", name: "Palette", detail: "5 colours", action: "Colour the title with the palette" },
  { key: "pen", name: "Pen", detail: "Pressure", action: "Underline the title with the pen" },
];

/** SVG path for a perfect-freehand outline (same engine the board's pen uses). */
function outlineToPath(pts: number[][]): string {
  if (pts.length < 2) return "";
  const r = (n: number) => Math.round(n * 10) / 10;
  let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    d += `Q${r(x0)} ${r(y0)} ${r((x0 + x1) / 2)} ${r((y0 + y1) / 2)}`;
  }
  return d + "Z";
}

/** A quick, uneven looping scribble with a long exit tail, 240 x 88. */
function scribblePoints(): number[][] {
  const pts: number[][] = [];
  const n = 220;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // Loops tighten and lean as the hand speeds up, then release into a tail.
    const loops = t < 0.78 ? t / 0.78 : 1;
    const ang = loops * Math.PI * 2 * 3.4;
    const r = (1 - loops) * 7 + 16 + Math.sin(t * 9) * 4;
    const tail = t < 0.78 ? 0 : (t - 0.78) / 0.22;
    const x = 18 + t * 150 + Math.sin(ang) * r * (1 - tail) + tail * tail * 60;
    const y = 50 - Math.cos(ang) * r * 1.15 * (1 - tail) - tail * 22 + Math.sin(t * 4) * 3;
    // Pressure swells mid-gesture and lifts at the ends.
    const p = 0.2 + 0.75 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
    pts.push([x, y, p]);
  }
  return pts;
}

/** A long, slightly uneven underline, 1000 x 60. */
function underlinePoints(): number[][] {
  const pts: number[][] = [];
  const n = 90;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = 8 + t * 984;
    const y = 34 + Math.sin(t * Math.PI * 1.6 + 0.4) * 9 - t * 10;
    pts.push([x, y, 0.35 + 0.6 * Math.sin(t * Math.PI)]);
  }
  return pts;
}

const opts = { thinning: 0.62, smoothing: 0.5, streamline: 0.4, simulatePressure: false } as const;

export const SCRIBBLE_PATH = outlineToPath(
  getStroke(scribblePoints(), { ...opts, size: 7, start: { taper: 10 }, end: { taper: 22 } }),
);

export const UNDERLINE_PATH = outlineToPath(
  getStroke(underlinePoints(), { ...opts, size: 14, start: { taper: 40 }, end: { taper: 120 } }),
);
