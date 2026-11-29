import type { PaletteColor, PaletteElement, PaletteStyle } from "@/lib/types";
import { rgbLabel } from "@/lib/color";
import { newId } from "@/lib/id";

export const PALETTE_PRESETS: { key: string; label: string; colors: string[] }[] = [
  { key: "sunset", label: "Sunset", colors: ["#C4306B", "#EB5532", "#F36A35", "#FDE5B3", "#FEF6E9"] },
  { key: "ocean", label: "Ocean", colors: ["#0B2545", "#13406B", "#1F7A8C", "#8FC6D6", "#EEF5F4"] },
  { key: "forest", label: "Forest", colors: ["#1C2A1D", "#2F4A2D", "#5B7B4A", "#A3B18A", "#E8ECDC"] },
  { key: "pastel", label: "Pastel", colors: ["#F6C6CF", "#F9E2B8", "#CFE8D4", "#C6DAF0", "#DCCEF0"] },
  { key: "mono", label: "Mono", colors: ["#0A0A0A", "#3B3B3B", "#787878", "#BDBDBD", "#F2F2F2"] },
  { key: "neon", label: "Neon", colors: ["#FF2E88", "#FFE600", "#00F5D4", "#3A86FF", "#8338EC"] },
  { key: "earth", label: "Earth", colors: ["#3D2A1E", "#7A4E2D", "#B7794B", "#D9B48F", "#EFE3D0"] },
  { key: "y2k", label: "Y2K", colors: ["#C9CCD6", "#7EC8F2", "#FF9ED8", "#C6F432", "#B79CFF"] },
];

export const PALETTE_STYLES: { key: PaletteStyle; label: string }[] = [
  { key: "rectangles", label: "Rectangles" },
  { key: "rounded", label: "Rounded" },
  { key: "circles", label: "Circles" },
  { key: "list", label: "List" },
  { key: "seamless", label: "Seamless bar" },
  { key: "chips", label: "Paint chips" },
  { key: "overlap", label: "Overlapping" },
  { key: "grid", label: "Grid" },
  { key: "proportional", label: "Proportional" },
];

export const toPaletteColors = (hexes: string[]): PaletteColor[] =>
  hexes.map((hex) => ({ id: newId(), hex, weight: 1 }));

export type Prim =
  | {
      kind: "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      fill: string;
      radius?: number;
      stroke?: string;
      strokeWidth?: number;
      dash?: number[];
    }
  | { kind: "circle"; cx: number; cy: number; r: number; fill: string; stroke?: string; strokeWidth?: number }
  | {
      kind: "text";
      x: number;
      y: number;
      w: number;
      text: string;
      size: number;
      fontKey: string;
      color: string;
      align: "left" | "center";
      weight?: number;
    };

export interface PaletteLayout {
  width: number;
  height: number;
  prims: Prim[];
  /** Divider positions (in local coords along the main axis) for the proportional style. */
  dividers: { index: number; pos: number }[];
  /** Start offset and length of the proportional bar along its main axis. */
  bar?: { start: number; length: number; cross: number; thickness: number };
}

type LayoutInput = Pick<
  PaletteElement,
  | "colors"
  | "style"
  | "direction"
  | "swatchSize"
  | "gap"
  | "cornerRadius"
  | "title"
  | "showTitle"
  | "showHex"
  | "showRgb"
  | "showName"
  | "labelFontKey"
  | "labelColor"
>;

const LINE = 1.35;

/** Pure layout: the same primitives feed both the canvas renderer and SVG previews. */
export function layoutPalette(p: LayoutInput): PaletteLayout {
  const s = p.swatchSize;
  const n = p.colors.length;
  const fs = Math.max(6, s * 0.15);
  const prims: Prim[] = [];
  const dividers: PaletteLayout["dividers"] = [];
  let bar: PaletteLayout["bar"];
  const vertical = p.direction === "vertical";

  const lines = (c: PaletteColor) => {
    const out: string[] = [];
    if (p.showName && c.name) out.push(c.name);
    if (p.showHex) out.push(c.hex.toUpperCase());
    if (p.showRgb) out.push(rgbLabel(c.hex));
    return out;
  };
  const maxLines = Math.max(0, ...p.colors.map((c) => lines(c).length));
  const labelBlock = maxLines ? maxLines * fs * LINE + fs * 0.6 : 0;
  const textW = (str: string) => str.length * fs * 0.62;
  const maxLabelW = Math.max(0, ...p.colors.flatMap((c) => lines(c).map(textW)));

  const label = (c: PaletteColor, x: number, y: number, w: number, align: "left" | "center" = "left") => {
    lines(c).forEach((text, i) =>
      prims.push({ kind: "text", x, y: y + i * fs * LINE, w, text, size: fs, fontKey: p.labelFontKey, color: p.labelColor, align }),
    );
  };

  const titleSize = s * 0.3;
  const top = p.showTitle && p.title ? titleSize * 1.5 : 0;
  let width = 0;
  let height = 0;

  if (n === 0) {
    width = s * 3;
    height = s * 0.6;
    prims.push({ kind: "rect", x: 0, y: top, w: width, h: height, fill: "transparent", stroke: "#BDBDBD", strokeWidth: Math.max(1, s / 64), dash: [s * 0.06, s * 0.06] });
    prims.push({ kind: "text", x: 0, y: top + height / 2 - fs / 2, w: width, text: "Empty palette", size: fs, fontKey: p.labelFontKey, color: "#9A9A9A", align: "center" });
    height += top;
  } else {
    switch (p.style) {
      case "rectangles":
      case "rounded":
      case "seamless": {
        const gap = p.style === "seamless" ? 0 : p.gap;
        const bw = s;
        const bh = s * 0.45;
        const radius = p.style === "rounded" ? Math.min(p.cornerRadius, bh / 2, bw / 2) : 0;
        p.colors.forEach((c, i) => {
          if (vertical) {
            const y = top + i * (bh + gap);
            prims.push({ kind: "rect", x: 0, y, w: bw, h: bh, fill: c.hex, radius });
            const ls = lines(c).length;
            label(c, bw + fs * 0.8, y + bh / 2 - (ls * fs * LINE) / 2 + fs * 0.15, maxLabelW + fs);
          } else {
            const x = i * (bw + gap);
            prims.push({ kind: "rect", x, y: top, w: bw, h: bh, fill: c.hex, radius });
            label(c, x, top + bh + fs * 0.6, bw);
          }
        });
        if (vertical) {
          width = bw + (maxLabelW ? fs * 0.8 + maxLabelW : 0);
          height = top + n * bh + (n - 1) * gap;
        } else {
          width = n * bw + (n - 1) * gap;
          height = top + bh + labelBlock;
        }
        break;
      }
      case "circles":
      case "overlap": {
        const d = p.style === "overlap" ? s * 0.7 : s * 0.6;
        const step = p.style === "overlap" ? d * 0.68 : d + p.gap;
        const ring = p.style === "overlap" ? Math.max(1, s * 0.03) : 0;
        p.colors.forEach((c, i) => {
          if (vertical) {
            const cy = top + d / 2 + i * step;
            prims.push({ kind: "circle", cx: d / 2, cy, r: d / 2, fill: c.hex, stroke: ring ? "#FFFFFF" : undefined, strokeWidth: ring });
            const ls = lines(c).length;
            label(c, d + fs * 0.8, cy - (ls * fs * LINE) / 2 + fs * 0.15, maxLabelW + fs);
          } else {
            const cx = d / 2 + i * step;
            prims.push({ kind: "circle", cx, cy: top + d / 2, r: d / 2, fill: c.hex, stroke: ring ? "#FFFFFF" : undefined, strokeWidth: ring });
            label(c, cx - Math.max(d, step) / 2, top + d + fs * 0.6, Math.max(d, step), "center");
          }
        });
        const span = d + (n - 1) * step;
        if (vertical) {
          width = d + (maxLabelW ? fs * 0.8 + maxLabelW : 0);
          height = top + span;
        } else {
          width = Math.max(span, span - d / 2 + Math.max(d, step) / 2);
          height = top + d + labelBlock;
        }
        break;
      }
      case "chips": {
        const cw = s;
        const ch = s * 1.05;
        const pad = s * 0.09;
        const chipFs = fs;
        const labelH = Math.max(s * 0.42, maxLines * chipFs * LINE + pad * 2);
        const gap = Math.max(p.gap, s * 0.08);
        p.colors.forEach((c, i) => {
          const x = vertical ? 0 : i * (cw + gap);
          const y = top + (vertical ? i * (ch + labelH + gap) : 0);
          prims.push({ kind: "rect", x, y, w: cw, h: ch + labelH, fill: "#FFFFFF", stroke: "#E4E4E4", strokeWidth: Math.max(0.5, s / 96) });
          prims.push({ kind: "rect", x, y, w: cw, h: ch, fill: c.hex });
          label(c, x + pad, y + ch + pad, cw - pad * 2);
        });
        width = vertical ? cw : n * cw + (n - 1) * gap;
        height = top + (vertical ? n * (ch + labelH) + (n - 1) * gap : ch + labelH);
        break;
      }
      case "grid": {
        const cols = n <= 4 ? 2 : 3;
        const cell = s * 0.6;
        const rows = Math.ceil(n / cols);
        const rowH = cell + labelBlock;
        p.colors.forEach((c, i) => {
          const x = (i % cols) * (cell + p.gap);
          const y = top + Math.floor(i / cols) * (rowH + p.gap);
          prims.push({ kind: "rect", x, y, w: cell, h: cell, fill: c.hex, radius: Math.min(p.cornerRadius, cell / 2) });
          label(c, x, y + cell + fs * 0.6, cell + p.gap);
        });
        width = cols * cell + (cols - 1) * p.gap;
        height = top + rows * rowH + (rows - 1) * p.gap;
        break;
      }
      case "list": {
        const row = s * 0.36;
        const gap = Math.max(p.gap * 0.6, s * 0.06);
        const listFs = Math.max(6, row * 0.42);
        let maxW = 0;
        p.colors.forEach((c, i) => {
          const y = top + i * (row + gap);
          prims.push({ kind: "rect", x: 0, y, w: row, h: row, fill: c.hex, radius: Math.min(p.cornerRadius, row / 2) });
          const parts = [p.showName && c.name ? c.name : "", p.showHex || (!p.showRgb && !c.name) ? c.hex.toUpperCase() : "", p.showRgb ? rgbLabel(c.hex) : ""].filter(Boolean);
          const text = parts.join("   ");
          maxW = Math.max(maxW, text.length * listFs * 0.62);
          prims.push({ kind: "text", x: row + listFs, y: y + row / 2 - listFs / 2, w: s * 4, text, size: listFs, fontKey: p.labelFontKey, color: p.labelColor, align: "left" });
        });
        width = row + listFs + maxW;
        height = top + n * row + (n - 1) * gap;
        break;
      }
      case "proportional": {
        const length = s * Math.max(n, 3);
        const thick = s * 0.45;
        const total = p.colors.reduce((a, c) => a + Math.max(0.01, c.weight), 0);
        let acc = 0;
        p.colors.forEach((c, i) => {
          const seg = (Math.max(0.01, c.weight) / total) * length;
          if (vertical) {
            prims.push({ kind: "rect", x: 0, y: top + acc, w: thick, h: seg, fill: c.hex });
            const ls = lines(c).length;
            label(c, thick + fs * 0.8, top + acc + seg / 2 - (ls * fs * LINE) / 2 + fs * 0.15, maxLabelW + fs);
          } else {
            prims.push({ kind: "rect", x: acc, y: top, w: seg, h: thick, fill: c.hex });
            label(c, acc, top + thick + fs * 0.6, Math.max(seg, fs * 4));
          }
          acc += seg;
          if (i < n - 1) dividers.push({ index: i, pos: acc });
        });
        bar = { start: vertical ? top : 0, length, cross: vertical ? 0 : top, thickness: thick };
        if (vertical) {
          width = thick + (maxLabelW ? fs * 0.8 + maxLabelW : 0);
          height = top + length;
        } else {
          width = length;
          height = top + thick + labelBlock;
        }
        break;
      }
    }
  }

  if (top) {
    prims.push({ kind: "text", x: 0, y: 0, w: Math.max(width, s * 4), text: p.title!, size: titleSize, fontKey: p.labelFontKey, color: p.labelColor, align: "left", weight: 500 });
    width = Math.max(width, p.title!.length * titleSize * 0.6);
  }

  return { width: Math.max(1, width), height: Math.max(1, height), prims, dividers, bar };
}
