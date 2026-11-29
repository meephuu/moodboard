"use client";

import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { memo, useEffect, useRef } from "react";
import { Text } from "react-konva";
import { useEditor } from "@/stores/editorStore";
import { konvaFontStyle, resolveFontFamily } from "@/lib/textFonts";
import type { TextElement } from "@/lib/types";
import { ElementGroup } from "./ElementGroup";
import { useFontReady } from "./useFontReady";

export const TextNode = memo(function TextNode({ el }: { el: TextElement }) {
  const ref = useRef<Konva.Text>(null);
  const editing = useEditor((s) => s.editingTextId === el.id);
  const fontKey = useFontReady(el.fontKey, el.fontWeight, el.italic);

  // Keep the stored height in sync with the rendered (wrapped) text.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const h = node.height();
    if (Math.abs(h - el.height) > 0.5) {
      useEditor.getState().updateElements([el.id], { height: h }, { record: false });
    }
  });

  /** Side handles re-wrap the text instead of stretching glyphs. */
  const onTransform = (e: KonvaEventObject<Event>) => {
    const group = e.currentTarget as Konva.Group;
    const tr = group.getStage()?.findOne<Konva.Transformer>("Transformer");
    const anchor = tr?.getActiveAnchor();
    if ((anchor === "middle-left" || anchor === "middle-right") && ref.current) {
      const w = Math.max(20, ref.current.width() * group.scaleX());
      group.scaleX(1);
      ref.current.width(w);
    }
  };

  const onDblClick = () => {
    if (!el.locked) useEditor.getState().setEditingText(el.id);
  };

  return (
    <ElementGroup el={el} onTransform={onTransform} onDblClick={onDblClick}>
      <Text
        key={fontKey}
        ref={ref}
        text={el.uppercase ? el.text.toUpperCase() : el.text}
        width={el.width}
        fontSize={el.fontSize}
        fontFamily={resolveFontFamily(el.fontKey)}
        fontStyle={konvaFontStyle(el.fontWeight, el.italic)}
        fill={el.color}
        align={el.align}
        letterSpacing={el.letterSpacing}
        lineHeight={el.lineHeight}
        wrap="word"
        visible={!editing}
        perfectDrawEnabled={false}
      />
    </ElementGroup>
  );
});
