"use client";

import { memo, useMemo } from "react";
import { Group, Rect, Shape } from "react-konva";
import { MARKER_OPACITY, strokeOutline, traceOutline } from "@/lib/strokes";
import type { DrawStroke, StrokeElement } from "@/lib/types";
import { ElementGroup } from "./ElementGroup";

const StrokeShape = memo(function StrokeShape({ stroke }: { stroke: DrawStroke }) {
  const outline = useMemo(() => strokeOutline(stroke), [stroke]);
  return (
    <Shape
      fill={stroke.color}
      opacity={stroke.tool === "marker" ? MARKER_OPACITY : 1}
      perfectDrawEnabled={false}
      sceneFunc={(ctx, shape) => {
        ctx.beginPath();
        traceOutline(ctx._context, outline);
        ctx.fillShape(shape);
      }}
    />
  );
});

/** A group of freehand strokes; resizing scales the drawing. */
export const StrokeNode = memo(function StrokeNode({ el }: { el: StrokeElement }) {
  return (
    <ElementGroup el={el}>
      {/* invisible box so the whole drawing (not just the ink) can be grabbed */}
      <Rect width={el.width} height={el.height} fill="rgba(0,0,0,0.001)" />
      <Group scaleX={el.width / el.baseWidth} scaleY={el.height / el.baseHeight} listening={false}>
        {el.strokes.map((s, i) => (
          <StrokeShape key={i} stroke={s} />
        ))}
      </Group>
    </ElementGroup>
  );
});
