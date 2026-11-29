"use client";

import { useContext } from "react";
import { TEXT_FONTS, clampWeight, fontCss, getFont } from "@/lib/textFonts";
import type { TextElement } from "@/lib/types";
import { AlignIcon, CapsIcon, ItalicIcon, SpacingIcon } from "../icons";
import { ColorField, IconButton, Slider, cx } from "../primitives";
import { NumberInput, PopoverButton, TextPopoverButton, ToolbarSide, useUpdateSelected } from "./shared";

const WEIGHT_NAMES: Record<number, string> = {
  100: "Thin",
  200: "Extra light",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold",
  800: "Extra bold",
  900: "Black",
};

const NEXT_ALIGN = { left: "center", center: "right", right: "left" } as const;

export function TextControls({ els }: { els: TextElement[] }) {
  const update = useUpdateSelected();
  const side = useContext(ToolbarSide);
  const tip = side === "top" ? "bottom" : "top";
  const t = els[0];
  const font = getFont(t.fontKey);

  return (
    <>
      <TextPopoverButton label="Font" text={font.label} textStyle={{ fontFamily: fontCss(t.fontKey) }} width={210}>
        {(close) => (
          <div role="listbox" aria-label="Fonts" className="-m-1 flex flex-col">
            {TEXT_FONTS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="option"
                aria-selected={f.key === t.fontKey}
                onClick={() => {
                  update((el) => ({ fontKey: f.key, fontWeight: clampWeight(f.key, (el as TextElement).fontWeight) }));
                  close();
                }}
                className={cx(
                  "flex items-center justify-between rounded-[6px] px-2 py-1.5 text-left text-[16px] hover:bg-fg/[0.05]",
                  f.key === t.fontKey && "bg-fg/[0.05]",
                )}
                style={{ fontFamily: fontCss(f.key) }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </TextPopoverButton>

      <NumberInput label="Font size" value={t.fontSize} min={2} max={2000} onChange={(fontSize) => update({ fontSize })} />

      {font.weights.length > 1 && (
        <select
          aria-label="Font weight"
          value={t.fontWeight}
          onChange={(e) => update({ fontWeight: Number(e.target.value) })}
          className="h-7 rounded-[6px] bg-transparent px-1 text-[12px] text-fg outline-none hover:bg-fg/[0.05]"
        >
          {font.weights.map((w) => (
            <option key={w} value={w}>
              {WEIGHT_NAMES[w] ?? w}
            </option>
          ))}
        </select>
      )}

      <IconButton label="Italic" tooltipSide={tip} active={t.italic} onClick={() => update({ italic: !t.italic })}>
        <ItalicIcon />
      </IconButton>

      <span className="flex items-center px-1">
        <ColorField compact value={t.color} label="Text color" onChange={(color) => update({ color }, "text-color")} />
      </span>

      <IconButton label={`Align ${t.align}`} tooltipSide={tip} onClick={() => update({ align: NEXT_ALIGN[t.align] })}>
        <AlignIcon align={t.align} />
      </IconButton>

      <PopoverButton label="Spacing" icon={<SpacingIcon />} width={200}>
        <Slider
          label="Letter spacing"
          value={t.letterSpacing / t.fontSize}
          min={-0.1}
          max={0.6}
          step={0.005}
          format={(v) => `${(v * 100).toFixed(1)}%`}
          onChange={(v) => update((el) => ({ letterSpacing: v * (el as TextElement).fontSize }), "letter-spacing")}
        />
        <Slider
          label="Line height"
          value={t.lineHeight}
          min={0.6}
          max={2.5}
          step={0.05}
          format={(v) => v.toFixed(2)}
          onChange={(lineHeight) => update({ lineHeight }, "line-height")}
        />
      </PopoverButton>

      <IconButton label="Uppercase" tooltipSide={tip} active={t.uppercase} onClick={() => update({ uppercase: !t.uppercase })}>
        <CapsIcon />
      </IconButton>
    </>
  );
}
