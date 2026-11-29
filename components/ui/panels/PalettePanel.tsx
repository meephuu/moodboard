"use client";

import { useEffect, useMemo, useState } from "react";
import { PALETTE_PRESETS, PALETTE_STYLES, toPaletteColors } from "@/lib/palettes";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { addPalette, extractFromImage } from "@/stores/actions";
import type { ImageElement, PaletteStyle } from "@/lib/types";
import { PaletteSvg } from "@/components/elements/PaletteSvg";
import { cx } from "../primitives";

type Source = { kind: "preset"; key: string } | { kind: "empty" } | { kind: "image"; count: number };

/** Choose where colors come from, then pick a display style from live previews. */
export function PalettePanel() {
  const selectedImage = useEditor((s) => {
    if (s.selectedIds.length !== 1) return null;
    const el = s.board?.elements.find((e) => e.id === s.selectedIds[0]);
    return el?.type === "image" ? (el as ImageElement) : null;
  });
  const [source, setSource] = useState<Source>(() =>
    selectedImage ? { kind: "image", count: 5 } : { kind: "preset", key: "sunset" },
  );
  const [extracted, setExtracted] = useState<{ key: string; colors: string[] } | null>(null);

  const imageKey = source.kind === "image" && selectedImage ? `${selectedImage.assetId}|${source.count}` : null;
  useEffect(() => {
    if (!imageKey || !selectedImage || source.kind !== "image") return;
    let alive = true;
    extractFromImage(selectedImage, source.count).then((colors) => alive && setExtracted({ key: imageKey, colors }));
    return () => {
      alive = false;
    };
  }, [imageKey, selectedImage, source]);

  const colors = useMemo(() => {
    if (source.kind === "empty") return [];
    if (source.kind === "image") return extracted?.key === imageKey ? extracted.colors : [];
    return PALETTE_PRESETS.find((p) => p.key === source.key)?.colors ?? [];
  }, [source, extracted, imageKey]);

  const insert = (style: PaletteStyle) => {
    addPalette(colors, style);
    useUI.getState().setBarPanel(null);
  };

  const chip = (active: boolean) =>
    cx(
      "flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] transition-colors",
      active ? "border-fg text-fg" : "border-line text-muted hover:border-fg/30 hover:text-fg",
    );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] text-muted">Colors</p>
      <div className="flex flex-wrap gap-1.5">
        {selectedImage && (
          <button type="button" className={chip(source.kind === "image")} onClick={() => setSource({ kind: "image", count: 5 })}>
            From selected image
          </button>
        )}
        {PALETTE_PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={chip(source.kind === "preset" && source.key === p.key)}
            onClick={() => setSource({ kind: "preset", key: p.key })}
          >
            <span className="flex">
              {p.colors.slice(0, 4).map((c) => (
                <span key={c} className="h-2.5 w-1.5 first:rounded-l-full last:rounded-r-full" style={{ background: c }} />
              ))}
            </span>
            {p.label}
          </button>
        ))}
        <button type="button" className={chip(source.kind === "empty")} onClick={() => setSource({ kind: "empty" })}>
          Empty
        </button>
      </div>

      {source.kind === "image" && (
        <label className="flex items-center justify-between text-[12px]">
          <span>Number of colors</span>
          <span className="flex items-center gap-1">
            {[3, 4, 5, 6, 7, 8].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSource({ kind: "image", count: n })}
                className={cx(
                  "h-6 w-6 rounded-full text-[11px] tabular-nums",
                  source.count === n ? "bg-fg text-bg" : "text-muted hover:bg-fg/[0.05] hover:text-fg",
                )}
              >
                {n}
              </button>
            ))}
          </span>
        </label>
      )}

      <p className="mt-1 text-[11px] text-muted">Style — click to add</p>
      <div className="grid grid-cols-3 gap-1.5">
        {PALETTE_STYLES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => insert(s.key)}
            className="group flex flex-col items-stretch gap-1 rounded-[8px] border border-line p-2 text-left transition-colors hover:border-fg/40"
          >
            <span className="flex h-[52px] items-center justify-center">
              <PaletteSvg
                className="max-h-full max-w-full"
                palette={{
                  colors: toPaletteColors(colors),
                  style: s.key,
                  direction: "horizontal",
                  swatchSize: 72,
                  gap: 6,
                  cornerRadius: 9,
                  showTitle: false,
                  showHex: s.key === "list" || s.key === "chips",
                  showRgb: false,
                  showName: false,
                  labelFontKey: "mono",
                  labelColor: "#0A0A0A",
                }}
              />
            </span>
            <span className="text-[11px] text-muted group-hover:text-fg">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
