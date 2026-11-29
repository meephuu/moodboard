"use client";

import { AnimatePresence, motion } from "motion/react";
import { useUI, type DrawTool } from "@/stores/uiStore";
import { EraserIcon, MarkerIcon, PenIcon } from "./icons";
import { ColorField, Divider, IconButton, cx } from "./primitives";

const COLORS = ["#0A0A0A", "#FFFFFF", "#C4306B", "#EB5532", "#F36A35", "#FDE5B3", "#1F7A8C", "#5B7B4A"];

const TOOLS: { key: DrawTool; label: string; icon: React.ReactNode }[] = [
  { key: "pen", label: "Pen", icon: <PenIcon /> },
  { key: "marker", label: "Marker", icon: <MarkerIcon /> },
  { key: "eraser", label: "Eraser", icon: <EraserIcon /> },
];

const SIZE_RANGE: Record<DrawTool, [number, number]> = { pen: [1, 24], marker: [6, 60], eraser: [8, 80] };

/** Glass pill at the top while drawing: tool, colour, size, Done. */
export function DrawToolbar() {
  const on = useUI((s) => s.drawMode);
  const tool = useUI((s) => s.drawTool);
  const color = useUI((s) => s.drawColor);
  const size = useUI((s) => s.drawSizes[s.drawTool]);
  const ui = useUI.getState;
  const [min, max] = SIZE_RANGE[tool];

  return (
    <AnimatePresence>
      {on && (
        <motion.div
          role="toolbar"
          aria-label="Drawing tools"
          initial={{ "--glass-o": 0, y: -8 }}
          animate={{ "--glass-o": 1, y: 0 }}
          exit={{ "--glass-o": 0, y: -8, transition: { duration: 0.12 } }}
          className="glass-strong fixed left-1/2 top-6 z-30 flex h-11 items-center gap-0.5 rounded-full px-1.5"
          style={{ x: "-50%" }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {TOOLS.map((t) => (
            <IconButton key={t.key} label={t.label} tooltipSide="bottom" active={tool === t.key} onClick={() => ui().setDrawTool(t.key)}>
              {t.icon}
            </IconButton>
          ))}
          <Divider />
          <div className="flex items-center gap-1 px-1" role="radiogroup" aria-label="Ink color">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c && tool !== "eraser"}
                aria-label={`Ink ${c}`}
                onClick={() => ui().setDrawColor(c)}
                className={cx(
                  "h-[18px] w-[18px] rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)] transition-transform hover:scale-110",
                  color === c && tool !== "eraser" && "ring-[1.5px] ring-fg ring-offset-2 ring-offset-transparent",
                )}
                style={{ background: c }}
              />
            ))}
            <span className="ml-0.5 flex items-center">
              <ColorField compact value={color} label="Custom ink color" onChange={(c) => ui().setDrawColor(c)} />
            </span>
          </div>
          <Divider />
          <label className="flex items-center gap-2 px-2" title="Size">
            <span className="sr-only">Size</span>
            <input
              type="range"
              min={min}
              max={max}
              value={size}
              onChange={(e) => ui().setDrawSize(tool, Number(e.target.value))}
              className="mb-range w-24"
            />
            <span className="flex h-6 w-6 items-center justify-center">
              <span
                className="block rounded-full"
                style={{
                  width: Math.min(24, Math.max(2, size * 0.5)),
                  height: Math.min(24, Math.max(2, size * 0.5)),
                  background: tool === "eraser" ? "transparent" : color,
                  boxShadow: tool === "eraser" ? "inset 0 0 0 1px currentColor" : "inset 0 0 0 1px rgba(0,0,0,0.15)",
                  opacity: tool === "marker" ? 0.5 : 1,
                }}
              />
            </span>
          </label>
          <Divider />
          <button
            type="button"
            onClick={() => ui().setDrawMode(false)}
            className="h-8 rounded-full bg-fg px-3.5 text-[12px] text-bg transition-opacity hover:opacity-85"
          >
            Done
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
