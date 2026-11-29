import type {
  BoardElement,
  ImageElement,
  PaletteElement,
  PaletteStyle,
  SwatchElement,
  TextElement,
} from "@/lib/types";
import { newId } from "@/lib/id";
import { layoutPalette, toPaletteColors } from "@/lib/palettes";

type AllKeys = BoardElement extends infer U ? (U extends unknown ? keyof U : never) : never;
type ValueOf<K extends PropertyKey> = BoardElement extends infer U
  ? U extends unknown
    ? K extends keyof U
      ? U[K]
      : never
    : never
  : never;

/** Any field of any element type (minus identity), for generic updates. */
export type ElementPatch = { [K in Exclude<AllKeys, "type" | "id">]?: ValueOf<K> };

const base = (x: number, y: number, width: number, height: number) => ({
  id: newId(),
  x,
  y,
  width,
  height,
  rotation: 0,
  zIndex: 0,
  locked: false,
  opacity: 1,
});

/** `unit` = world units per screen pixel, so new elements look the same size at any zoom. */
export function createText(cx: number, cy: number, unit: number, text = "Text"): TextElement {
  const fontSize = 56 * unit;
  const width = 320 * unit;
  return {
    ...base(cx - width / 2, cy - fontSize * 0.6, width, fontSize * 1.2),
    type: "text",
    text,
    fontKey: "instrument",
    fontSize,
    fontWeight: 400,
    italic: false,
    color: "#0A0A0A",
    align: "left",
    letterSpacing: 0,
    lineHeight: 1.1,
    uppercase: false,
  };
}

export function createImage(
  cx: number,
  cy: number,
  unit: number,
  asset: { assetId: string; width: number; height: number },
): ImageElement {
  // Fit inside ~380 screen px, but never show bigger than the image's own pixels.
  const s = Math.min((380 * unit) / Math.max(asset.width, asset.height), unit);
  const w = asset.width * s;
  const h = asset.height * s;
  return {
    ...base(cx - w / 2, cy - h / 2, w, h),
    type: "image",
    assetId: asset.assetId,
    cornerRadius: 0,
    grayscale: false,
    blur: 0,
    naturalWidth: asset.width,
    naturalHeight: asset.height,
  };
}

export function createSwatch(cx: number, cy: number, unit: number, color = "#F36A35"): SwatchElement {
  const size = 140 * unit;
  return { ...base(cx - size / 2, cy - size / 2, size, size), type: "swatch", color, showLabel: true };
}

export function createPalette(
  cx: number,
  cy: number,
  unit: number,
  colors: string[],
  style: PaletteStyle,
  title?: string,
): PaletteElement {
  const swatchSize = 72 * unit;
  const props = {
    colors: toPaletteColors(colors),
    style,
    direction: "horizontal" as const,
    swatchSize,
    gap: 6 * unit,
    cornerRadius: 8 * unit,
    title,
    showTitle: false,
    showHex: style === "list" || style === "chips",
    showRgb: false,
    showName: true,
    labelFontKey: "mono",
    labelColor: "#0A0A0A",
  };
  const { width, height } = layoutPalette(props);
  return { ...base(cx - width / 2, cy - height / 2, width, height), type: "palette", ...props };
}

/** Recomputes a palette's bounding box after any layout-affecting change. */
export function withPaletteSize<T extends PaletteElement>(p: T): T {
  const { width, height } = layoutPalette(p);
  return width === p.width && height === p.height ? p : { ...p, width, height };
}
