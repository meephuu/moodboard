export type RGB = [number, number, number];

export function normalizeHex(input: string): string | null {
  let s = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, (c) => c + c);
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  return `#${s.toUpperCase()}`;
}

export function hexToRgb(hex: string): RGB {
  const s = (normalizeHex(hex) ?? "#000000").slice(1);
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]: RGB): string {
  const h = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

/** WCAG relative luminance, 0..1. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const isDark = (hex: string) => luminance(hex) < 0.35;

export function rgbLabel(hex: string): string {
  return hexToRgb(hex).join(" ");
}

/** Mix two hex colors; t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}

const dist2 = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/**
 * Pulls `k` representative colors out of an image with k-means++ on a
 * downsampled copy. Each result is snapped to the real pixel nearest its
 * cluster centre so colors stay vivid instead of averaged-out mud.
 * Sorted dark → light.
 */
export function extractPalette(source: CanvasImageSource, srcW: number, srcH: number, k: number): string[] {
  const max = 80;
  const scale = Math.min(1, max / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(source, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  const px: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    px.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (!px.length) return [];
  k = Math.min(k, px.length);

  // Deterministic PRNG so the same image always gives the same palette.
  let seed = 1234567;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const centers: RGB[] = [px[Math.floor(rand() * px.length)]];
  const d = new Float64Array(px.length);
  while (centers.length < k) {
    let sum = 0;
    for (let i = 0; i < px.length; i++) {
      let best = Infinity;
      for (const c of centers) best = Math.min(best, dist2(px[i], c));
      d[i] = best;
      sum += best;
    }
    let r = rand() * sum;
    let idx = 0;
    for (; idx < px.length - 1; idx++) {
      r -= d[idx];
      if (r <= 0) break;
    }
    centers.push(px[idx]);
  }

  const assign = new Int32Array(px.length);
  for (let iter = 0; iter < 12; iter++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i++) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const dd = dist2(px[i], centers[c]);
        if (dd < bestD) {
          bestD = dd;
          best = c;
        }
      }
      assign[i] = best;
      const s = sums[best];
      s[0] += px[i][0];
      s[1] += px[i][1];
      s[2] += px[i][2];
      s[3]++;
    }
    for (let c = 0; c < centers.length; c++) {
      const s = sums[c];
      if (s[3]) centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    }
  }

  // Snap to nearest real pixel per cluster.
  const snapped = centers.map((c, ci) => {
    let best = c;
    let bestD = Infinity;
    for (let i = 0; i < px.length; i++) {
      if (assign[i] !== ci) continue;
      const dd = dist2(px[i], c);
      if (dd < bestD) {
        bestD = dd;
        best = px[i];
      }
    }
    return rgbToHex(best);
  });

  return [...new Set(snapped)].sort((a, b) => luminance(a) - luminance(b));
}

/** HSV with h in 0..360, s and v in 0..1. */
export type HSV = { h: number; s: number; v: number };

export function hexToHsv(hex: string): HSV {
  const [r, g, b] = hexToRgb(hex).map((n) => n / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

export function hsvToHex({ h, s, v }: HSV): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return rgbToHex([f(5) * 255, f(3) * 255, f(1) * 255]);
}
