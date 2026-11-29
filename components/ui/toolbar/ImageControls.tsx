"use client";

import { useContext, useEffect, useState } from "react";
import type { ImageElement } from "@/lib/types";
import { addPaletteFromImage, extractFromImage } from "@/stores/actions";
import { BlurIcon, CornerIcon, CropIcon, DropletIcon, GrayscaleIcon } from "../icons";
import { useEditor } from "@/stores/editorStore";
import { IconButton, Slider, cx } from "../primitives";
import { PopoverButton, ToolbarSide, useUpdateSelected } from "./shared";

function ExtractPalette({ el }: { el: ImageElement }) {
  const [count, setCount] = useState(5);
  const [result, setResult] = useState<{ key: string; colors: string[] } | null>(null);
  const key = `${el.assetId}|${count}`;
  useEffect(() => {
    let alive = true;
    extractFromImage(el, count).then((colors) => alive && setResult({ key, colors }));
    return () => {
      alive = false;
    };
  }, [el, count, key]);
  const colors = result?.key === key ? result.colors : null;

  return (
    <>
      <p className="text-[11px] text-muted">Extract a palette from this image</p>
      <div className="flex h-8 overflow-hidden rounded-[4px] bg-fg/[0.04]">
        {colors?.map((c) => <span key={c} className="flex-1" style={{ background: c }} title={c} />)}
      </div>
      <div className="flex items-center justify-between text-[12px]">
        <span>Colors</span>
        <span className="flex gap-0.5">
          {[3, 4, 5, 6, 7, 8].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setCount(n)}
              className={cx(
                "h-6 w-6 rounded-full text-[11px] tabular-nums",
                count === n ? "bg-fg text-bg" : "text-muted hover:bg-fg/[0.05] hover:text-fg",
              )}
            >
              {n}
            </button>
          ))}
        </span>
      </div>
      <button
        type="button"
        onClick={() => void addPaletteFromImage(el, count)}
        className="rounded-[7px] bg-fg px-3 py-2 text-[12px] text-bg transition-opacity hover:opacity-85"
      >
        Add palette to board
      </button>
    </>
  );
}

export function ImageControls({ els }: { els: ImageElement[] }) {
  const update = useUpdateSelected();
  const side = useContext(ToolbarSide);
  const im = els[0];
  const maxRadius = Math.round(Math.min(im.width, im.height) / 2);

  const tip = side === "top" ? "bottom" : "top";

  return (
    <>
      {els.length === 1 && (
        <IconButton label="Crop  (double-click)" tooltipSide={tip} onClick={() => useEditor.getState().setCropping(im.id)}>
          <CropIcon />
        </IconButton>
      )}
      <PopoverButton label="Corner radius" icon={<CornerIcon />} width={180}>
        <Slider
          label="Corner radius"
          value={Math.min(im.cornerRadius, maxRadius)}
          min={0}
          max={maxRadius}
          onChange={(cornerRadius) => update({ cornerRadius }, "radius")}
        />
      </PopoverButton>
      <IconButton
        label="Grayscale"
        tooltipSide={side === "top" ? "bottom" : "top"}
        active={im.grayscale}
        onClick={() => update({ grayscale: !im.grayscale })}
      >
        <GrayscaleIcon />
      </IconButton>
      <PopoverButton label="Blur" icon={<BlurIcon />} width={180}>
        <Slider label="Blur" value={im.blur} min={0} max={40} onChange={(blur) => update({ blur }, "blur")} />
      </PopoverButton>
      {els.length === 1 && (
        <PopoverButton label="Extract palette" icon={<DropletIcon />} width={240}>
          <ExtractPalette el={im} />
        </PopoverButton>
      )}
    </>
  );
}
