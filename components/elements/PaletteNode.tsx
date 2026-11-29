"use client";

import type { KonvaEventObject } from "konva/lib/Node";
import { memo, useMemo } from "react";
import { Circle, Rect, Text } from "react-konva";
import { useEditor } from "@/stores/editorStore";
import { layoutPalette, type Prim } from "@/lib/palettes";
import { resolveFontFamily } from "@/lib/textFonts";
import type { PaletteElement } from "@/lib/types";
import { ElementGroup } from "./ElementGroup";
import { useFontReady } from "./useFontReady";

function PrimNode({ p, fontKey }: { p: Prim; fontKey: string }) {
  if (p.kind === "rect")
    return (
      <Rect
        x={p.x}
        y={p.y}
        width={p.w}
        height={p.h}
        fill={p.fill === "transparent" ? undefined : p.fill}
        cornerRadius={p.radius}
        stroke={p.stroke}
        strokeWidth={p.strokeWidth}
        dash={p.dash}
        perfectDrawEnabled={false}
      />
    );
  if (p.kind === "circle")
    return (
      <Circle
        x={p.cx}
        y={p.cy}
        radius={p.r}
        fill={p.fill}
        stroke={p.stroke}
        strokeWidth={p.strokeWidth}
        perfectDrawEnabled={false}
      />
    );
  return (
    <Text
      key={fontKey}
      x={p.x}
      y={p.y}
      width={p.w}
      text={p.text}
      fontSize={p.size}
      fontFamily={resolveFontFamily(p.fontKey)}
      fontStyle={String(p.weight ?? 400)}
      fill={p.color}
      align={p.align}
      wrap="none"
      ellipsis
      listening={false}
    />
  );
}

/** Draggable dividers for the proportional style (e.g. 60/30/10). */
function Dividers({ el }: { el: PaletteElement }) {
  const scale = useEditor((s) => s.camera.scale);
  const layout = layoutPalette(el);
  if (!layout.bar) return null;
  const { bar } = layout;
  const vertical = el.direction === "vertical";
  const t = 6 / scale;
  const over = 6 / scale;
  const min = bar.length * 0.03;

  const onDragMove = (index: number) => (e: KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    const node = e.target;
    const prev = index === 0 ? 0 : layout.dividers[index - 1].pos;
    const next = index === layout.dividers.length - 1 ? bar.length : layout.dividers[index + 1].pos;
    const raw = (vertical ? node.y() + t / 2 : node.x() + t / 2) - bar.start;
    const pos = Math.min(next - min, Math.max(prev + min, raw));
    // pin to the axis
    if (vertical) node.position({ x: bar.cross - over, y: bar.start + pos - t / 2 });
    else node.position({ x: bar.start + pos - t / 2, y: bar.cross - over });

    const total = el.colors.reduce((a, c) => a + Math.max(0.01, c.weight), 0);
    const pairTotal = Math.max(0.01, el.colors[index].weight) + Math.max(0.01, el.colors[index + 1].weight);
    const a = ((pos - prev) / bar.length) * total;
    const colors = el.colors.map((c, i) =>
      i === index ? { ...c, weight: a } : i === index + 1 ? { ...c, weight: Math.max(0.01, pairTotal - a) } : c,
    );
    useEditor.getState().updateElements([el.id], { colors }, { record: false });
  };

  return (
    <>
      {layout.dividers.map((d) => (
        <Rect
          key={d.index}
          x={vertical ? bar.cross - over : bar.start + d.pos - t / 2}
          y={vertical ? bar.start + d.pos - t / 2 : bar.cross - over}
          width={vertical ? bar.thickness + over * 2 : t}
          height={vertical ? t : bar.thickness + over * 2}
          fill="#FFFFFF"
          stroke="#0A0A0A"
          strokeWidth={1 / scale}
          cornerRadius={t / 2}
          draggable
          onDragStart={(e) => {
            e.cancelBubble = true;
            useEditor.getState().checkpoint();
          }}
          onDragMove={onDragMove(d.index)}
          onDragEnd={(e) => {
            e.cancelBubble = true;
          }}
          onMouseEnter={(e) => {
            const c = e.target.getStage()?.container();
            if (c) c.style.cursor = vertical ? "ns-resize" : "ew-resize";
          }}
          onMouseLeave={(e) => {
            const c = e.target.getStage()?.container();
            if (c) c.style.cursor = "";
          }}
        />
      ))}
    </>
  );
}

export const PaletteNode = memo(function PaletteNode({ el }: { el: PaletteElement }) {
  const fontKey = useFontReady(el.labelFontKey, 400, false);
  const layout = useMemo(() => layoutPalette(el), [el]);
  const showDividers = useEditor(
    (s) => el.style === "proportional" && !el.locked && s.selectedIds.length === 1 && s.selectedIds[0] === el.id,
  );

  return (
    <ElementGroup el={el}>
      {/* transparent hit area so gaps between swatches are still grabbable */}
      <Rect width={layout.width} height={layout.height} fill="rgba(0,0,0,0.001)" perfectDrawEnabled={false} />
      {layout.prims.map((p, i) => (
        <PrimNode key={i} p={p} fontKey={fontKey} />
      ))}
      {showDividers && <Dividers el={el} />}
    </ElementGroup>
  );
});

