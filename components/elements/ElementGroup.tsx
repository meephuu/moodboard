"use client";

import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { ReactNode } from "react";
import { Group } from "react-konva";
import { useEditor } from "@/stores/editorStore";
import type { BoardElement } from "@/lib/types";
import { cropController } from "@/components/canvas/ImageCropper";
import { useSettings } from "@/stores/settingsStore";
import { useUI } from "@/stores/uiStore";
import { boundsOf } from "@/lib/geometry";
import { computeSnap } from "@/lib/snap";

/** Shift-click on an already-selected element removes it, but only on click (not drag). */
let pendingToggle: string | null = null;

/** Shared wrapper: selection, dragging and the Konva node the Transformer attaches to. */
export function ElementGroup({
  el,
  children,
  onTransform,
  onDblClick,
}: {
  el: BoardElement;
  children: ReactNode;
  onTransform?: (e: KonvaEventObject<Event>) => void;
  onDblClick?: () => void;
}) {
  const onPointerDown = (e: KonvaEventObject<PointerEvent>) => {
    if (e.evt.button !== 0) return;
    const s = useEditor.getState();
    if (s.croppingId && s.croppingId !== el.id) cropController.apply();
    if (s.editingTextId && s.editingTextId !== el.id) s.setEditingText(null);
    const selected = s.selectedIds.includes(el.id);
    if (e.evt.shiftKey) {
      if (selected) pendingToggle = el.id;
      else s.select([...s.selectedIds, el.id]);
    } else if (!selected) {
      s.select([el.id]);
    }
  };

  const onClick = (e: KonvaEventObject<MouseEvent | TouchEvent | PointerEvent>) => {
    if (pendingToggle === el.id && "shiftKey" in e.evt && e.evt.shiftKey) {
      useEditor.getState().toggleSelect(el.id);
    }
    pendingToggle = null;
  };

  const onDragStart = (e: KonvaEventObject<DragEvent>) => {
    if (e.target !== e.currentTarget) return;
    pendingToggle = null;
    const s = useEditor.getState();
    s.checkpoint();
    s.setInteracting(true);
  };

  /** Snap a single dragged element to the others' edges and centres. */
  const onDragMove = (e: KonvaEventObject<DragEvent>) => {
    if (e.target !== e.currentTarget) return;
    const s = useEditor.getState();
    if (!useSettings.getState().snap || s.selectedIds.length > 1 || e.evt.altKey) {
      if (useUI.getState().guides) useUI.getState().setGuides(null);
      return;
    }
    const node = e.target;
    const moving = boundsOf([{ ...el, x: node.x(), y: node.y() }]);
    if (!moving) return;
    const others = (s.board?.elements ?? [])
      .filter((o) => o.id !== el.id)
      .map((o) => boundsOf([o])!)
      .filter(Boolean);
    const snap = computeSnap(moving, others, 6 / s.camera.scale);
    if (snap.dx || snap.dy) node.position({ x: node.x() + snap.dx, y: node.y() + snap.dy });
    const has = snap.guidesX.length || snap.guidesY.length;
    useUI.getState().setGuides(has ? { x: snap.guidesX, y: snap.guidesY } : null);
  };

  const onDragEnd = (e: KonvaEventObject<DragEvent>) => {
    if (e.target !== e.currentTarget) return;
    useUI.getState().setGuides(null);
    const s = useEditor.getState();
    const stage = e.target.getStage();
    const ids = [...new Set([...s.selectedIds, el.id])];
    const pos = new Map<string, { x: number; y: number }>();
    for (const id of ids) {
      const node = stage?.findOne<Konva.Node>(`#${id}`);
      if (node) pos.set(id, { x: node.x(), y: node.y() });
    }
    s.updateElements(ids, (item) => pos.get(item.id) ?? {}, { record: false });
    s.setInteracting(false);
  };

  return (
    <Group
      id={el.id}
      name="element"
      x={el.x}
      y={el.y}
      rotation={el.rotation}
      opacity={el.opacity}
      draggable={!el.locked}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onTap={onClick}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onTransform={onTransform}
      onDblClick={onDblClick}
      onDblTap={onDblClick}
    >
      {children}
    </Group>
  );
}
