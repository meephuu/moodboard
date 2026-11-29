import type { Rect } from "@/lib/geometry";

export interface SnapResult {
  dx: number;
  dy: number;
  /** World x positions of vertical guides / y positions of horizontal guides. */
  guidesX: number[];
  guidesY: number[];
}

const xs = (r: Rect) => [r.x, r.x + r.width / 2, r.x + r.width];
const ys = (r: Rect) => [r.y, r.y + r.height / 2, r.y + r.height];

function best(moving: number[], targets: number[], threshold: number) {
  let delta = Infinity;
  for (const m of moving) for (const t of targets) if (Math.abs(t - m) < Math.abs(delta)) delta = t - m;
  if (Math.abs(delta) > threshold) return { delta: 0, lines: [] as number[] };
  // every target the snapped edges now line up with
  const lines = targets.filter((t) => moving.some((m) => Math.abs(m + delta - t) < 0.5));
  return { delta, lines: [...new Set(lines)] };
}

/** Snaps a moving box's edges/centre to other boxes' edges/centres. */
export function computeSnap(moving: Rect, others: Rect[], threshold: number): SnapResult {
  if (!others.length) return { dx: 0, dy: 0, guidesX: [], guidesY: [] };
  const sx = best(xs(moving), others.flatMap(xs), threshold);
  const sy = best(ys(moving), others.flatMap(ys), threshold);
  return { dx: sx.delta, dy: sy.delta, guidesX: sx.lines, guidesY: sy.lines };
}
