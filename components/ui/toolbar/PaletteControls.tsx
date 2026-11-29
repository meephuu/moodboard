"use client";

import { Reorder, useDragControls } from "motion/react";
import { useState } from "react";
import { PALETTE_PRESETS, PALETTE_STYLES, toPaletteColors } from "@/lib/palettes";
import { TEXT_FONTS } from "@/lib/textFonts";
import { mix, normalizeHex } from "@/lib/color";
import { newId } from "@/lib/id";
import type { PaletteColor, PaletteElement } from "@/lib/types";
import { PaletteSvg } from "@/components/elements/PaletteSvg";
import { CloseIcon, GripIcon, LabelIcon, LayoutIcon, PaletteIcon, StyleIcon } from "../icons";
import { ColorField, Segmented, Slider, Toggle, cx } from "../primitives";
import { PopoverButton, useUpdateSelected } from "./shared";

function ColorRow({
  color,
  onChange,
  onRemove,
}: {
  color: PaletteColor;
  onChange: (c: PaletteColor) => void;
  onRemove: () => void;
}) {
  const controls = useDragControls();
  const [hex, setHex] = useState<string | null>(null);
  return (
    <Reorder.Item
      value={color}
      dragListener={false}
      dragControls={controls}
      className="flex items-center gap-1.5 rounded-[6px] py-0.5"
    >
      <button
        type="button"
        aria-label="Drag to reorder"
        onPointerDown={(e) => controls.start(e)}
        className="cursor-grab touch-none text-muted hover:text-fg active:cursor-grabbing"
      >
        <GripIcon size={14} />
      </button>
      <ColorField compact value={color.hex} label="Color" onChange={(h) => onChange({ ...color, hex: h })} />
      <input
        aria-label="Hex"
        value={hex ?? color.hex}
        spellCheck={false}
        onChange={(e) => setHex(e.target.value)}
        onBlur={() => {
          const h = hex !== null ? normalizeHex(hex) : null;
          if (h) onChange({ ...color, hex: h });
          setHex(null);
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className="w-[66px] rounded-[5px] bg-transparent px-1 py-0.5 font-mono text-[11px] uppercase outline-none hover:bg-fg/[0.05] focus:bg-fg/[0.05]"
      />
      <input
        aria-label="Color name"
        placeholder="Name"
        value={color.name ?? ""}
        onChange={(e) => onChange({ ...color, name: e.target.value || undefined })}
        className="min-w-0 flex-1 rounded-[5px] bg-transparent px-1 py-0.5 text-[12px] outline-none placeholder:text-muted/70 hover:bg-fg/[0.05] focus:bg-fg/[0.05]"
      />
      <button type="button" aria-label="Remove color" onClick={onRemove} className="text-muted hover:text-fg">
        <CloseIcon size={14} />
      </button>
    </Reorder.Item>
  );
}

function ColorsEditor({ p }: { p: PaletteElement }) {
  const update = useUpdateSelected();
  const setColors = (colors: PaletteColor[], coalesce?: string) => update({ colors }, coalesce);

  return (
    <>
      <Reorder.Group axis="y" values={p.colors} onReorder={(c) => setColors(c, "reorder")} className="flex flex-col gap-0.5">
        {p.colors.map((c) => (
          <ColorRow
            key={c.id}
            color={c}
            onChange={(next) => setColors(p.colors.map((x) => (x.id === c.id ? next : x)), `color-${c.id}`)}
            onRemove={() => setColors(p.colors.filter((x) => x.id !== c.id))}
          />
        ))}
      </Reorder.Group>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            const last = p.colors[p.colors.length - 1]?.hex ?? "#F36A35";
            setColors([...p.colors, { id: newId(), hex: mix(last, "#FFFFFF", 0.35), weight: 1 }]);
          }}
          className="rounded-[6px] px-2 py-1 text-[12px] hover:bg-fg/[0.05]"
        >
          + Add color
        </button>
        <select
          aria-label="Replace with preset"
          value=""
          onChange={(e) => {
            const preset = PALETTE_PRESETS.find((x) => x.key === e.target.value);
            if (preset) update({ colors: toPaletteColors(preset.colors), title: p.title ?? preset.label });
          }}
          className="rounded-[6px] bg-transparent px-1 py-1 text-[12px] text-muted outline-none hover:bg-fg/[0.05] hover:text-fg"
        >
          <option value="">Use preset…</option>
          {PALETTE_PRESETS.map((x) => (
            <option key={x.key} value={x.key}>
              {x.label}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

export function PaletteControls({ els }: { els: PaletteElement[] }) {
  const update = useUpdateSelected();
  const p = els[0];
  const k = 72 / p.swatchSize; // normalise previews to a 72px swatch

  return (
    <>
      <PopoverButton label="Colors" icon={<PaletteIcon />} width={290} align="start">
        <ColorsEditor p={p} />
      </PopoverButton>

      <PopoverButton label="Style" icon={<StyleIcon />} width={330}>
        <div className="grid grid-cols-3 gap-1.5">
          {PALETTE_STYLES.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={p.style === s.key}
              onClick={() => update({ style: s.key })}
              className={cx(
                "flex flex-col gap-1 rounded-[8px] border p-1.5 text-left transition-colors",
                p.style === s.key ? "border-fg" : "border-line hover:border-fg/40",
              )}
            >
              <span className="flex h-[44px] items-center justify-center">
                <PaletteSvg
                  className="max-h-full max-w-full"
                  palette={{ ...p, style: s.key, swatchSize: 72, gap: p.gap * k, cornerRadius: p.cornerRadius * k, showTitle: false }}
                />
              </span>
              <span className="text-[11px] text-muted">{s.label}</span>
            </button>
          ))}
        </div>
      </PopoverButton>

      <PopoverButton label="Labels" icon={<LabelIcon />} width={230}>
        <Toggle label="Hex" checked={p.showHex} onChange={(showHex) => update({ showHex })} />
        <Toggle label="RGB" checked={p.showRgb} onChange={(showRgb) => update({ showRgb })} />
        <Toggle label="Color names" checked={p.showName} onChange={(showName) => update({ showName })} />
        <div className="h-px bg-line" />
        <Toggle label="Title" checked={p.showTitle} onChange={(showTitle) => update({ showTitle, title: p.title || "Palette" })} />
        {p.showTitle && (
          <input
            aria-label="Palette title"
            value={p.title ?? ""}
            onChange={(e) => update({ title: e.target.value }, "palette-title")}
            className="rounded-[6px] border border-line bg-transparent px-2 py-1.5 text-[12px] outline-none focus:border-fg/40"
          />
        )}
        <div className="h-px bg-line" />
        <label className="flex items-center justify-between text-[12px]">
          <span>Label font</span>
          <select
            value={p.labelFontKey}
            onChange={(e) => update({ labelFontKey: e.target.value })}
            className="rounded-[6px] bg-transparent px-1 py-1 text-[12px] outline-none hover:bg-fg/[0.05]"
          >
            {TEXT_FONTS.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center justify-between text-[12px]">
          <span>Label color</span>
          <ColorField value={p.labelColor} label="Label color" onChange={(labelColor) => update({ labelColor }, "label-color")} />
        </div>
      </PopoverButton>

      <PopoverButton label="Layout" icon={<LayoutIcon />} width={220}>
        <Segmented
          label="Direction"
          value={p.direction}
          onChange={(direction) => update({ direction })}
          options={[
            { value: "horizontal", label: "Horizontal" },
            { value: "vertical", label: "Vertical" },
          ]}
        />
        <Slider
          label="Swatch size"
          value={p.swatchSize}
          min={16}
          max={Math.max(400, p.swatchSize)}
          onChange={(swatchSize) => update({ swatchSize }, "swatch-size")}
        />
        <Slider
          label="Gap"
          value={p.gap}
          min={0}
          max={Math.max(4, p.swatchSize * 0.6)}
          onChange={(gap) => update({ gap }, "gap")}
        />
        <Slider
          label="Corner radius"
          value={p.cornerRadius}
          min={0}
          max={Math.max(2, p.swatchSize / 2)}
          onChange={(cornerRadius) => update({ cornerRadius }, "palette-radius")}
        />
      </PopoverButton>
    </>
  );
}
