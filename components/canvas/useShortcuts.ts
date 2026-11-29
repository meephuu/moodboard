"use client";

import { useEffect } from "react";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { copySelection, handlePasteData } from "@/stores/actions";
import { zoomBy, zoomTo, zoomToFit } from "@/components/ui/CornerControls";
import { cropController } from "./ImageCropper";

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return !!target.closest("input, textarea, select, [contenteditable='true']");
}

/** Board-level keyboard shortcuts and clipboard handling. */
export function useShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const ui = useUI.getState();
      const ed = useEditor.getState();
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      // Zoom shortcuts work everywhere (and override the browser's page zoom).
      if (mod && (key === "=" || key === "+")) {
        e.preventDefault();
        zoomBy(1.25);
        return;
      }
      if (mod && (key === "-" || key === "_")) {
        e.preventDefault();
        zoomBy(0.8);
        return;
      }
      if (mod && key === "0") {
        e.preventDefault();
        zoomTo(1);
        return;
      }

      if (isTyping(e.target)) return;

      // While cropping, only Enter (apply) and Esc (cancel) apply.
      if (ed.croppingId) {
        if (e.key === "Enter") {
          e.preventDefault();
          cropController.apply();
        } else if (e.key === "Escape") {
          e.preventDefault();
          cropController.cancel();
        }
        if (!(e.code === "Space")) return;
      }

      // Draw mode: Esc / P leave it; undo, redo and pan still work.
      if (ui.drawMode) {
        if (e.key === "Escape" || (!mod && key === "p")) {
          e.preventDefault();
          ui.setDrawMode(false);
          return;
        }
        if (!mod && key === "e") ui.setDrawTool("eraser");
        if (!mod && key === "b") ui.setDrawTool("pen");
        if (!mod && key === "m") ui.setDrawTool("marker");
        if (!(mod && (key === "z" || key === "y")) && e.code !== "Space") return;
      } else if (!mod && key === "p" && !e.repeat) {
        e.preventDefault();
        ed.select([]);
        ui.setDrawMode(true);
        return;
      }

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        ui.setSpaceDown(true);
        return;
      }
      if (e.shiftKey && e.code === "Digit1") {
        e.preventDefault();
        zoomToFit();
        return;
      }

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) ed.redo();
        else ed.undo();
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        ed.redo();
        return;
      }
      if (mod && key === "a") {
        e.preventDefault();
        ed.select(ed.board?.elements.map((el) => el.id) ?? []);
        return;
      }

      const sel = ed.board?.elements.filter((el) => ed.selectedIds.includes(el.id)) ?? [];
      const unlocked = sel.filter((el) => !el.locked).map((el) => el.id);

      if (mod && key === "d") {
        e.preventDefault();
        if (sel.length) ed.duplicate(ed.selectedIds, 24 / ed.camera.scale);
        return;
      }
      if (mod && key === "c") {
        if (copySelection()) e.preventDefault();
        return;
      }
      if (mod && key === "x") {
        if (copySelection()) {
          e.preventDefault();
          ed.removeElements(unlocked);
        }
        return;
      }

      if (e.key === "Escape") {
        if (ui.barPanel) ui.setBarPanel(null);
        else if (ui.barOpen) ui.setBarOpen(false);
        else if (ed.selectedIds.length) ed.select([]);
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (unlocked.length) {
          e.preventDefault();
          ed.removeElements(unlocked);
        }
        return;
      }
      if (e.key === "Enter" && sel.length === 1 && sel[0].type === "text" && !sel[0].locked) {
        e.preventDefault();
        ed.setEditingText(sel[0].id);
        return;
      }
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (arrows[e.key] && unlocked.length) {
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) / ed.camera.scale;
        const [dx, dy] = arrows[e.key];
        ed.updateElements(unlocked, (el) => ({ x: el.x + dx * step, y: el.y + dy * step }), { coalesce: "nudge" });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") useUI.getState().setSpaceDown(false);
    };
    const onBlur = () => useUI.getState().setSpaceDown(false);

    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target) || !e.clipboardData) return;
      e.preventDefault();
      void handlePasteData(e.clipboardData);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("paste", onPaste);
    };
  }, []);
}
