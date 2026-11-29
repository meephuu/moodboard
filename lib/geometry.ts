import type { BoardElement } from "@/lib/types";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Camera {
  x: number;
  y: number;
  scale: number;
}

export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 8;

export const clampZoom = (s: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s));

export function screenToWorld(cam: Camera, p: { x: number; y: number }) {
  return { x: (p.x - cam.x) / cam.scale, y: (p.y - cam.y) / cam.scale };
}

export function worldToScreen(cam: Camera, p: { x: number; y: number }) {
  return { x: p.x * cam.scale + cam.x, y: p.y * cam.scale + cam.y };
}

/** Zoom so the world point under `screen` stays put. */
export function zoomAt(cam: Camera, screen: { x: number; y: number }, nextScale: number): Camera {
  const scale = clampZoom(nextScale);
  const world = screenToWorld(cam, screen);
  return { scale, x: screen.x - world.x * scale, y: screen.y - world.y * scale };
}

/** Corners of an element, rotated around its origin (Konva's default pivot). */
export function elementCorners(el: Pick<BoardElement, "x" | "y" | "width" | "height" | "rotation">) {
  const rad = (el.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [
    [0, 0],
    [el.width, 0],
    [el.width, el.height],
    [0, el.height],
  ].map(([px, py]) => ({ x: el.x + px * cos - py * sin, y: el.y + px * sin + py * cos }));
}

export function boundsOf(elements: Pick<BoardElement, "x" | "y" | "width" | "height" | "rotation">[]): Rect | null {
  if (!elements.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of elements) {
    for (const c of elementCorners(el)) {
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x);
      maxY = Math.max(maxY, c.y);
    }
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function fitCamera(bounds: Rect, viewport: { width: number; height: number }, padding = 80, maxScale = 1): Camera {
  const sx = (viewport.width - padding * 2) / Math.max(1, bounds.width);
  const sy = (viewport.height - padding * 2) / Math.max(1, bounds.height);
  const scale = clampZoom(Math.min(sx, sy, maxScale));
  return {
    scale,
    x: viewport.width / 2 - (bounds.x + bounds.width / 2) * scale,
    y: viewport.height / 2 - (bounds.y + bounds.height / 2) * scale,
  };
}

export function rectsIntersect(a: Rect, b: Rect) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
