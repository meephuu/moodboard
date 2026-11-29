"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useEditor } from "@/stores/editorStore";
import type { ElementPatch } from "@/lib/elements";
import type { BoardElement } from "@/lib/types";
import { IconButton, Popover } from "../primitives";

/** Which way toolbar popovers open (flips when the toolbar sits near the top). */
export const ToolbarSide = createContext<"top" | "bottom">("top");

/** Applies a patch to every selected element. */
export function useUpdateSelected() {
  return useCallback((patch: ElementPatch | ((el: BoardElement) => ElementPatch), coalesce?: string) => {
    const s = useEditor.getState();
    s.updateElements(s.selectedIds, patch, { coalesce });
  }, []);
}

/** Icon button that toggles a popover anchored to it. */
export function PopoverButton({
  label,
  icon,
  children,
  width = 240,
  align = "center",
  buttonClassName,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
  width?: number;
  align?: "center" | "start" | "end";
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const side = useContext(ToolbarSide);
  const close = useCallback(() => setOpen(false), []);
  return (
    <span className="relative inline-flex">
      <IconButton
        label={label}
        active={open}
        tooltipSide={side === "top" ? "bottom" : "top"}
        onClick={() => setOpen((o) => !o)}
        className={buttonClassName}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {icon}
      </IconButton>
      <Popover open={open} onClose={close} side={side} align={align} label={label} className="flex flex-col gap-3">
        <div style={{ width }} className="flex flex-col gap-3">
          {children}
        </div>
      </Popover>
    </span>
  );
}

/** A popover trigger with a text label instead of an icon (e.g. the font picker). */
export function TextPopoverButton({
  label,
  text,
  children,
  width = 220,
  textStyle,
}: {
  label: string;
  text: ReactNode;
  children: (close: () => void) => ReactNode;
  width?: number;
  textStyle?: React.CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const side = useContext(ToolbarSide);
  const close = useCallback(() => setOpen(false), []);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 max-w-[132px] items-center gap-1 truncate rounded-full px-2.5 text-[13px] text-fg transition-colors hover:bg-fg/[0.07]"
        style={textStyle}
      >
        <span className="truncate">{text}</span>
        <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden className="shrink-0 opacity-50">
          <path d="M1 2.5 4 5.5 7 2.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
      <Popover open={open} onClose={close} side={side} align="start" label={label}>
        <div style={{ width }}>{children(close)}</div>
      </Popover>
    </span>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  min = 1,
  max = 2000,
  width = 44,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  width?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft);
    if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    setDraft(null);
  };
  return (
    <input
      aria-label={label}
      title={label}
      inputMode="decimal"
      value={draft ?? String(Math.round(value))}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") setDraft(null);
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          onChange(Math.min(max, Math.max(min, Math.round(value) + (e.key === "ArrowUp" ? step : -step))));
        }
      }}
      style={{ width }}
      className="h-7 rounded-[6px] bg-transparent px-1.5 text-center text-[12px] tabular-nums text-fg outline-none hover:bg-fg/[0.05] focus:bg-fg/[0.06]"
    />
  );
}
