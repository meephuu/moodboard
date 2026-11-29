"use client";

import type Konva from "konva";
import { useEffect, useRef, type RefObject } from "react";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { screenToWorld } from "@/lib/geometry";
import { fitStrokes, strokesHitAt } from "@/lib/strokes";
import type { DrawStroke, StrokeElement } from "@/lib/types";
import { newId } from "@/lib/id";

/** Strokes drawn in one draw-mode session collect into a single movable element. */
const session = { elementId: null as string | null };

export interface LiveStroke {
  points: number[][];
  color: string;
  size: number;
  tool: "pen" | "marker";
  pressure: boolean;
}

/**
 * Freehand drawing on the board. Returns `begin`/`cancel` for the canvas pointer
 * handler, plus refs the canvas uses to render the in-progress stroke and eraser ring.
 */
export function useDrawing(wrapRef: RefObject<HTMLDivElement | null>) {
  const live = useRef<LiveStroke | null>(null);
  const previewRef = useRef<Konva.Shape>(null);
  const eraserRef = useRef<Konva.Circle>(null);
  const active = useRef<{ pointerId: number; erasing: boolean } | null>(null);

  // A new session starts every time draw mode is entered.
  useEffect(
    () =>
      useUI.subscribe((s, prev) => {
        if (s.drawMode !== prev.drawMode) session.elementId = null;
      }),
    [],
  );

  const toWorld = (e: PointerEvent) => {
    const r = wrapRef.current!.getBoundingClientRect();
    return screenToWorld(useEditor.getState().camera, { x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const redraw = () => previewRef.current?.getLayer()?.batchDraw();

  const eraseAt = (p: { x: number; y: number }) => {
    const ed = useEditor.getState();
    const radius = useUI.getState().drawSizes.eraser / 2 / ed.camera.scale;
    const removeIds: string[] = [];
    const patches = new Map<string, DrawStroke[]>();
    for (const el of ed.board?.elements ?? []) {
      if (el.type !== "stroke" || el.locked) continue;
      const hits = strokesHitAt(el, p, radius);
      if (!hits.length) continue;
      const left = el.strokes.filter((_, i) => !hits.includes(i));
      if (left.length) patches.set(el.id, left);
      else removeIds.push(el.id);
    }
    if (patches.size) ed.updateElements([...patches.keys()], (el) => ({ strokes: patches.get(el.id) }), { record: false });
    if (removeIds.length) ed.removeElements(removeIds, { record: false });
  };

  const commit = () => {
    const stroke = live.current;
    live.current = null;
    redraw();
    if (!stroke || stroke.points.length < 1) return;
    const ed = useEditor.getState();
    const newStroke: DrawStroke = { ...stroke };
    const existing = ed.board?.elements.find((e) => e.id === session.elementId) as StrokeElement | undefined;
    // Only extend the session element if it hasn't been moved/rotated/resized meanwhile.
    if (existing && existing.rotation === 0 && existing.width === existing.baseWidth && existing.height === existing.baseHeight) {
      const prevWorld = existing.strokes.map((s) => ({
        ...s,
        points: s.points.map(([x, y, pr]) => [x + existing.x, y + existing.y, pr]),
      }));
      ed.updateElements([existing.id], fitStrokes([...prevWorld, newStroke], 0, 0));
      return;
    }
    const el: StrokeElement = {
      id: newId(),
      type: "stroke",
      rotation: 0,
      zIndex: 0,
      locked: false,
      opacity: 1,
      ...fitStrokes([newStroke], 0, 0),
    };
    session.elementId = el.id;
    ed.addElements([el], { select: false });
  };

  const onMove = (e: PointerEvent) => {
    if (!active.current || e.pointerId !== active.current.pointerId) return;
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
    const list = events.length ? events : [e];
    if (active.current.erasing) {
      for (const ev of list) eraseAt(toWorld(ev));
      moveEraser(e);
      return;
    }
    if (!live.current) return;
    for (const ev of list) {
      const p = toWorld(ev);
      live.current.points.push([p.x, p.y, live.current.pressure ? ev.pressure || 0.5 : 0.5]);
    }
    redraw();
  };

  const onUp = (e: PointerEvent) => {
    if (!active.current || e.pointerId !== active.current.pointerId) return;
    const erasing = active.current.erasing;
    active.current = null;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancelEvt);
    if (!erasing) commit();
  };

  const onCancelEvt = (e: PointerEvent) => {
    if (active.current && e.pointerId === active.current.pointerId) cancel();
  };

  function cancel() {
    active.current = null;
    live.current = null;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancelEvt);
    redraw();
  }

  const begin = (e: PointerEvent) => {
    const ui = useUI.getState();
    const ed = useEditor.getState();
    if (e.pointerType === "pen") ui.setPenSeen();
    const p = toWorld(e);
    const erasing = ui.drawTool === "eraser";
    active.current = { pointerId: e.pointerId, erasing };
    if (erasing) {
      ed.checkpoint();
      eraseAt(p);
    } else {
      const tool = ui.drawTool as "pen" | "marker";
      const pressure = e.pointerType === "pen";
      live.current = {
        points: [[p.x, p.y, pressure ? e.pressure || 0.5 : 0.5]],
        color: ui.drawColor,
        size: ui.drawSizes[tool] / ed.camera.scale,
        tool,
        pressure,
      };
      redraw();
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancelEvt);
  };

  /** Keeps the eraser ring under the pointer. */
  function moveEraser(e: PointerEvent) {
    const ring = eraserRef.current;
    if (!ring) return;
    const p = toWorld(e);
    ring.position(p);
    ring.getLayer()?.batchDraw();
  }

  return { begin, cancel, live, previewRef, eraserRef, moveEraser, isDrawing: () => !!active.current };
}
