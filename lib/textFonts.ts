/**
 * Curated text fonts. Each maps to a CSS variable set by next/font in the root
 * layout; the canvas resolves the variable to the real family name at runtime.
 */
export interface TextFont {
  key: string;
  label: string;
  cssVar: string;
  fallback: string;
  weights: number[];
}

const range = (from: number, to: number) => {
  const out: number[] = [];
  for (let w = from; w <= to; w += 100) out.push(w);
  return out;
};

export const TEXT_FONTS: TextFont[] = [
  { key: "instrument", label: "Instrument Serif", cssVar: "--font-instrument-serif", fallback: "serif", weights: [400] },
  { key: "cormorant", label: "Cormorant", cssVar: "--font-cormorant", fallback: "serif", weights: range(300, 700) },
  { key: "unbounded", label: "Unbounded", cssVar: "--font-unbounded", fallback: "sans-serif", weights: range(200, 900) },
  { key: "geist", label: "Geist", cssVar: "--font-geist", fallback: "sans-serif", weights: range(100, 900) },
  { key: "fraunces", label: "Fraunces", cssVar: "--font-fraunces", fallback: "serif", weights: range(100, 900) },
  { key: "syne", label: "Syne", cssVar: "--font-syne", fallback: "sans-serif", weights: range(400, 800) },
  { key: "mono", label: "Geist Mono", cssVar: "--font-geist-mono", fallback: "monospace", weights: range(100, 900) },
  { key: "caveat", label: "Caveat", cssVar: "--font-caveat", fallback: "cursive", weights: range(400, 700) },
];

const byKey = new Map(TEXT_FONTS.map((f) => [f.key, f]));

export function getFont(key: string): TextFont {
  return byKey.get(key) ?? TEXT_FONTS[3];
}

/** CSS `font-family` value for HTML elements. */
export function fontCss(key: string): string {
  const f = getFont(key);
  return `var(${f.cssVar}), ${f.fallback}`;
}

const familyCache = new Map<string, string>();

/** Real font-family list for canvas rendering (client only). */
export function resolveFontFamily(key: string): string {
  const cached = familyCache.get(key);
  if (cached) return cached;
  const f = getFont(key);
  const value = getComputedStyle(document.documentElement).getPropertyValue(f.cssVar).trim();
  const family = value ? `${value}, ${f.fallback}` : f.fallback;
  if (value) familyCache.set(key, family);
  return family;
}

/** Snap a requested weight to one the font actually has. */
export function clampWeight(key: string, weight: number): number {
  const ws = getFont(key).weights;
  return ws.reduce((best, w) => (Math.abs(w - weight) < Math.abs(best - weight) ? w : best), ws[0]);
}

/** Konva `fontStyle` string, e.g. "italic 700". */
export function konvaFontStyle(weight: number, italic: boolean): string {
  return `${italic ? "italic " : ""}${weight}`;
}

const loading = new Map<string, Promise<void>>();

/** Makes sure a font face is downloaded before the canvas measures text with it. */
export function ensureFont(key: string, weight: number, italic: boolean): Promise<void> {
  const id = `${key}|${weight}|${italic}`;
  let p = loading.get(id);
  if (!p) {
    const spec = `${italic ? "italic " : ""}${weight} 32px ${resolveFontFamily(key)}`;
    p = document.fonts
      .load(spec)
      .then(() => undefined)
      .catch(() => undefined);
    loading.set(id, p);
  }
  return p;
}
