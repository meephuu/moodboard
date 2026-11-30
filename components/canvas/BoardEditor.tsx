"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { isDark } from "@/lib/color";
import BoardCanvas from "./BoardCanvas";
import { TextEditorOverlay } from "./TextEditorOverlay";
import { useShortcuts } from "./useShortcuts";
import { useAutosave } from "./useAutosave";
import { PlusBar } from "@/components/ui/PlusBar";
import { FloatingToolbar } from "@/components/ui/FloatingToolbar";
import { CornerControls } from "@/components/ui/CornerControls";
import { DrawToolbar } from "@/components/ui/DrawToolbar";
import { useSettings } from "@/stores/settingsStore";
import { exportBackup, importBackup, renderBoard } from "@/lib/export";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Board colour, optional dot grid (moves with the camera) and paper grain. */
function Backdrop() {
  const bg = useEditor((s) => s.board!.background);
  const camera = useEditor((s) => s.camera);
  const dark = isDark(bg.color);
  let step = 24 * camera.scale;
  while (step < 12) step *= 2;
  const dot = Math.max(0.8, Math.min(1.6, camera.scale * 1.2));
  return (
    <>
      <div className="absolute inset-0 transition-colors duration-300" style={{ background: bg.color }} />
      {bg.dotGrid && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle, ${dark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.18)"} ${dot}px, transparent ${dot + 0.6}px)`,
            backgroundSize: `${step}px ${step}px`,
            backgroundPosition: `${camera.x - step / 2}px ${camera.y - step / 2}px`,
          }}
        />
      )}
      {bg.texture === "grain" && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundImage: GRAIN, opacity: dark ? 0.08 : 0.1, mixBlendMode: dark ? "screen" : "multiply" }}
        />
      )}
    </>
  );
}

function EmptyHint() {
  const empty = useEditor((s) => s.board!.elements.length === 0);
  const dark = useEditor((s) => isDark(s.board!.background.color));
  return (
    <AnimatePresence>
      {empty && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.4, duration: 0.6 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center text-[13px] tracking-[-0.005em]"
          style={{ color: dark ? "rgba(255,255,255,0.35)" : "rgba(10,10,10,0.3)" }}
        >
          Click + to add something
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function Toast() {
  const toast = useUI((s) => s.toast);
  const id = toast?.id;
  useEffect(() => {
    if (!id) return;
    const t = setTimeout(() => {
      if (useUI.getState().toast?.id === id) useUI.setState({ toast: null });
    }, 2600);
    return () => clearTimeout(t);
  }, [id]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-6 z-50 flex justify-center">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-full bg-fg px-3 py-1.5 text-[12px] text-bg"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function BoardEditor() {
  useShortcuts();
  useAutosave();

  useEffect(() => {
    if (process.env.NODE_ENV === "development")
      Object.assign(window, { __editor: useEditor, __ui: useUI, __export: { renderBoard, exportBackup, importBackup } });
  }, []);

  useEffect(() => {
    const update = () => useUI.getState().setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // The glass chrome follows the board: dark board → dark glass, light board → light glass.
  const boardTone = useEditor((s) => (isDark(s.board!.background.color) ? "dark" : "light"));
  const themePref = useSettings((s) => s.theme);
  const boardName = useEditor((s) => s.board!.name);
  const boardId = useEditor((s) => s.board!.id);
  const leaving = useUI((s) => s.leaving);
  useEffect(() => {
    document.title = `${boardName} - moodboard`;
  }, [boardName]);
  const tone = themePref === "auto" ? boardTone : themePref;

  return (
    <main data-tone={tone} className="board-fade-in fixed inset-0 overflow-hidden select-none">
      <Backdrop />
      {/*
        Keyed by board: a new board's content settles in, and it fades out before leaving.
        CSS animations, not Motion: Next keeps visited routes mounted but hidden, and a CSS
        animation restarts reliably when the page is shown again.
      */}
      <div key={boardId} className="board-content absolute inset-0" data-leaving={leaving}>
        <EmptyHint />
        <BoardCanvas />
      </div>
      <TextEditorOverlay />
      <FloatingToolbar />
      <PlusBar />
      <DrawToolbar />
      <CornerControls />
      <Toast />
    </main>
  );
}
