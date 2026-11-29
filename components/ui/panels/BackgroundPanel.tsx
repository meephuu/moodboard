"use client";

import { useEditor } from "@/stores/editorStore";
import { ColorField, Toggle, cx } from "../primitives";

const PRESETS = [
  { hex: "#FFFFFF", name: "White" },
  { hex: "#F7F5F0", name: "Paper" },
  { hex: "#EFEBE4", name: "Linen" },
  { hex: "#F6E8DC", name: "Peach" },
  { hex: "#E9EEF2", name: "Mist" },
  { hex: "#ECE9F3", name: "Lilac" },
  { hex: "#E6E6E3", name: "Stone" },
  { hex: "#1B1B1B", name: "Charcoal" },
  { hex: "#0A0A0A", name: "Ink" },
];

export function BackgroundPanel() {
  const bg = useEditor((s) => s.board!.background);
  const setBackground = useEditor((s) => s.setBackground);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] text-muted">Board background</p>
      <div className="grid grid-cols-9 gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.hex}
            type="button"
            title={p.name}
            aria-label={`${p.name} background`}
            aria-pressed={bg.color.toUpperCase() === p.hex}
            onClick={() => setBackground({ color: p.hex })}
            className={cx(
              "aspect-square rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)] transition-transform hover:scale-110",
              bg.color.toUpperCase() === p.hex && "ring-[1.5px] ring-fg ring-offset-2 ring-offset-surface",
            )}
            style={{ background: p.hex }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[12px]">Custom</span>
        <ColorField value={bg.color} onChange={(color) => setBackground({ color }, { coalesce: "bg-color" })} label="Background color" />
      </div>
      <div className="h-px bg-line" />
      <Toggle label="Paper grain" checked={bg.texture === "grain"} onChange={(v) => setBackground({ texture: v ? "grain" : "none" })} />
      <Toggle label="Dot grid" checked={bg.dotGrid} onChange={(dotGrid) => setBackground({ dotGrid })} />
    </div>
  );
}
