"use client";

import { memo } from "react";
import { Rect, Text } from "react-konva";
import { resolveFontFamily } from "@/lib/textFonts";
import { isDark } from "@/lib/color";
import { useEditor } from "@/stores/editorStore";
import type { SwatchElement } from "@/lib/types";
import { ElementGroup } from "./ElementGroup";
import { useFontReady } from "./useFontReady";

export const SwatchNode = memo(function SwatchNode({ el }: { el: SwatchElement }) {
  const fontKey = useFontReady("mono", 400, false);
  const darkBoard = useEditor((s) => isDark(s.board?.background.color ?? "#FFFFFF"));
  const fs = Math.max(6, Math.min(el.width, el.height) * 0.09);
  return (
    <ElementGroup el={el}>
      <Rect width={el.width} height={el.height} fill={el.color} perfectDrawEnabled={false} />
      {el.showLabel && (
        <Text
          key={fontKey}
          y={el.height + fs * 0.7}
          text={el.color.toUpperCase()}
          fontSize={fs}
          fontFamily={resolveFontFamily("mono")}
          fill={darkBoard ? "#F2F2F2" : "#0A0A0A"}
          opacity={0.75}
          listening={false}
        />
      )}
    </ElementGroup>
  );
});
