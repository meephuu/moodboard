import { getStroke } from "perfect-freehand";
import type { DrawStroke, StrokeElement } from "@/lib/types";

/** perfect-freehand outline polygon for one stroke, as [x, y][] in the stroke's own coords. */
export function strokeOutline(s: Pick<DrawStroke, "points" | "size" | "tool" | "pressure">, last = true): number[][] {
  const marker = s.tool === "marker";
  return getStroke(s.points, {
    size: s.size,
    thinning: marker ? 0 : s.pressure ? 0.6 : 0.5,
    smoothing: 0.5,
    streamline: marker ? 0.6 : 0.45,
    simulatePressure: !s.pressure && !marker,
    start: { cap: true, taper: marker ? 0 : s.pressure ? 0 : 8 },
    end: { cap: true, taper: marker ? 0 : s.pressure ? 0 : 12 },
    last,
  });
}

/** Draws an outline polygon as a smooth closed path (quadratic midpoints). */
export function traceOutline(ctx: CanvasRenderingContext2D, pts: number[][]) {
  if (pts.length < 2) return;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
  }
  ctx.closePath();
}

export const MARKER_OPACITY = 0.42;

/**
 * Re-fits a stroke element's box around its strokes. `strokes` are in coordinates
 * relative to (`originX`, `originY`) in world space at 1:1 scale.
 */
export function fitStrokes(
  strokes: DrawStroke[],
  originX: number,
  originY: number,
): Pick<StrokeElement, "x" | "y" | "width" | "height" | "baseWidth" | "baseHeight" | "strokes"> {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    const pad = s.size / 2 + 1;
    for (const [x, y] of s.points) {
      minX = Math.min(minX, x - pad);
      minY = Math.min(minY, y - pad);
      maxX = Math.max(maxX, x + pad);
      maxY = Math.max(maxY, y + pad);
    }
  }
  if (!Number.isFinite(minX)) return { x: originX, y: originY, width: 1, height: 1, baseWidth: 1, baseHeight: 1, strokes };
  const shifted = strokes.map((s) => ({ ...s, points: s.points.map(([x, y, p]) => [x - minX, y - minY, p]) }));
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return { x: originX + minX, y: originY + minY, width, height, baseWidth: width, baseHeight: height, strokes: shifted };
}

/** World point → a stroke element's own (unrotated, unscaled) coordinates. */
export function toStrokeLocal(el: StrokeElement, p: { x: number; y: number }) {
  const rad = (-el.rotation * Math.PI) / 180;
  const dx = p.x - el.x;
  const dy = p.y - el.y;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  const sx = el.width / el.baseWidth;
  const sy = el.height / el.baseHeight;
  return { x: lx / sx, y: ly / sy, scale: (sx + sy) / 2 };
}

/** Indexes of strokes within `radius` (world units) of a world point. */
export function strokesHitAt(el: StrokeElement, p: { x: number; y: number }, radius: number): number[] {
  const local = toStrokeLocal(el, p);
  const r = radius / local.scale;
  const hits: number[] = [];
  el.strokes.forEach((s, i) => {
    const reach = (r + s.size / 2) ** 2;
    const pts = s.points;
    for (let j = 0; j < pts.length; j++) {
      const a = pts[j];
      const b = pts[j + 1] ?? a;
      // distance from point to segment ab
      const vx = b[0] - a[0];
      const vy = b[1] - a[1];
      const len = vx * vx + vy * vy;
      const t = len ? Math.max(0, Math.min(1, ((local.x - a[0]) * vx + (local.y - a[1]) * vy) / len)) : 0;
      const dx = a[0] + t * vx - local.x;
      const dy = a[1] + t * vy - local.y;
      if (dx * dx + dy * dy <= reach) {
        hits.push(i);
        break;
      }
    }
  });
  return hits;
}
