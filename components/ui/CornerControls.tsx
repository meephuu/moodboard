"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { boundsOf, fitCamera, zoomAt } from "@/lib/geometry";
import { MenuIcon } from "./icons";
import { Popover, Tooltip } from "./primitives";
import { MainMenu } from "./menu/MainMenu";

export function zoomToFit() {
  const { board, setCamera } = useEditor.getState();
  const vp = useUI.getState().viewport;
  const b = board && boundsOf(board.elements);
  if (!b) {
    setCamera({ x: vp.width / 2, y: vp.height / 2, scale: 1 });
    return;
  }
  setCamera(fitCamera(b, vp, 96, 1));
}

export function zoomBy(factor: number) {
  const { camera, setCamera } = useEditor.getState();
  const vp = useUI.getState().viewport;
  setCamera(zoomAt(camera, { x: vp.width / 2, y: vp.height / 2 }, camera.scale * factor));
}

export function zoomTo(scale: number) {
  const { camera, setCamera } = useEditor.getState();
  const vp = useUI.getState().viewport;
  setCamera(zoomAt(camera, { x: vp.width / 2, y: vp.height / 2 }, scale));
}

function SaveIndicator() {
  const state = useEditor((s) => s.saveState);
  const label = state === "saving" ? "Saving…" : state === "error" ? "Not saved" : state === "saved" ? "Saved" : "";
  return (
    <span aria-live="polite" className="text-right text-[11px] text-muted">
      <AnimatePresence mode="wait">
        <motion.span
          key={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: state === "error" ? 1 : 0.85 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={state === "error" ? "text-red-600" : undefined}
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function ZoomMenu() {
  const scale = useEditor((s) => s.camera.scale);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const item = (label: string, kbd: string, fn: () => void) => (
    <button
      type="button"
      onClick={() => {
        fn();
        close();
      }}
      className="flex items-center justify-between gap-6 rounded-[6px] px-2 py-1.5 text-left text-[12px] hover:bg-fg/[0.05]"
    >
      <span>{label}</span>
      <kbd className="font-sans text-[11px] text-muted">{kbd}</kbd>
    </button>
  );
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="Zoom options"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="h-7 min-w-[52px] rounded-full px-2 text-[12px] tabular-nums text-chrome-fg transition-colors hover:bg-fg/[0.05] hover:text-fg"
      >
        {Math.round(scale * 100)}%
      </button>
      <Popover open={open} onClose={close} side="top" align="end" label="Zoom">
        <div className="-m-1 flex w-[180px] flex-col">
          {item("Zoom in", "⌘ +", () => zoomBy(1.25))}
          {item("Zoom out", "⌘ −", () => zoomBy(0.8))}
          {item("Zoom to 100%", "⌘ 0", () => zoomTo(1))}
          {item("Zoom to fit", "⇧ 1", zoomToFit)}
        </div>
      </Popover>
    </span>
  );
}

/** Bottom-right: save state, zoom %, and the menu circle (boards + settings). */
export function CornerControls() {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = useCallback(() => setMenuOpen(false), []);
  useEffect(() => {
    if (!menuOpen) return;
    useUI.getState().setBarOpen(false);
  }, [menuOpen]);

  return (
    <div className="fixed bottom-8 right-6 z-30 flex items-center gap-2">
      <span className="glass relative flex h-10 items-center gap-0.5 rounded-full pl-3 pr-1.5">
        <SaveIndicator />
        <ZoomMenu />
      </span>
      <span className="relative inline-flex">
        <Tooltip label="Menu">
          <button
            type="button"
            aria-label="Menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="glass relative flex h-10 w-10 items-center justify-center rounded-full text-chrome-fg transition-colors hover:text-fg"
          >
            <MenuIcon size={20} strokeWidth={1.6} />
          </button>
        </Tooltip>
        <Popover open={menuOpen} onClose={close} side="top" align="end" label="Menu">
          <MainMenu onClose={close} />
        </Popover>
      </span>
    </div>
  );
}
