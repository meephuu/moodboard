"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { selectedElements, useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { boundsOf, worldToScreen } from "@/lib/geometry";
import type { BoardElement, ImageElement, PaletteElement, SwatchElement, TextElement } from "@/lib/types";
import { Divider } from "./primitives";
import { ToolbarSide } from "./toolbar/shared";
import { CommonControls } from "./toolbar/CommonControls";
import { TextControls } from "./toolbar/TextControls";
import { ImageControls } from "./toolbar/ImageControls";
import { SwatchControls } from "./toolbar/SwatchControls";
import { PaletteControls } from "./toolbar/PaletteControls";
import { cropController } from "@/components/canvas/ImageCropper";

/** Shown instead of the normal tools while an image is being cropped. */
function CropControls() {
  const btn = "h-8 rounded-full px-3 text-[12px] transition-colors";
  return (
    <>
      <span className="px-2 text-[12px] text-muted">Crop</span>
      <button type="button" className={`${btn} text-fg hover:bg-fg/[0.07]`} onClick={() => cropController.reset()}>
        Reset
      </button>
      <button type="button" className={`${btn} text-fg hover:bg-fg/[0.07]`} onClick={() => cropController.cancel()}>
        Cancel
      </button>
      <button type="button" className={`${btn} bg-fg text-bg hover:opacity-85`} onClick={() => cropController.apply()}>
        Done
      </button>
    </>
  );
}

const GAP = 44;
const HEIGHT = 42;

function TypeControls({ els }: { els: BoardElement[] }) {
  const type = els[0].type;
  if (!els.every((e) => e.type === type) || els.some((e) => e.locked)) return null;
  switch (type) {
    case "text":
      return <TextControls els={els as TextElement[]} />;
    case "image":
      return <ImageControls els={els as ImageElement[]} />;
    case "swatch":
      return <SwatchControls els={els as SwatchElement[]} />;
    case "palette":
      return <PaletteControls els={els as PaletteElement[]} />;
    default:
      return null;
  }
}

/** Contextual toolbar that floats above the current selection. */
export function FloatingToolbar() {
  const els = useEditor(useShallow(selectedElements));
  const camera = useEditor((s) => s.camera);
  const hidden = useEditor((s) => s.interacting || !!s.editingTextId);
  const cropping = useEditor((s) => !!s.croppingId);
  const drawing = useUI((s) => s.drawMode);
  const viewport = useUI((s) => s.viewport);
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);


  const bounds = boundsOf(els);
  let pos: { left: number; top: number; side: "top" | "bottom" } | null = null;
  if (bounds) {
    const a = worldToScreen(camera, { x: bounds.x, y: bounds.y });
    const b = worldToScreen(camera, { x: bounds.x + bounds.width, y: bounds.y + bounds.height });
    let top = a.y - GAP - HEIGHT;
    const below = top < 12;
    if (below) top = b.y + GAP - 8;
    top = Math.min(Math.max(12, top), viewport.height - HEIGHT - 96);
    const half = width / 2;
    const left = Math.min(Math.max(12 + half, (a.x + b.x) / 2), viewport.width - 12 - half);
    // Popovers open away from the selection; near the top of the screen they must open downward.
    pos = { left, top, side: below || top < 340 ? "bottom" : "top" };
  }

  const show = !!pos && els.length > 0 && !hidden && !drawing;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!show || !el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [show]);
  return (
    <AnimatePresence>
      {show && pos && (
        <motion.div
          key="toolbar"
          ref={ref}
          role="toolbar"
          aria-label="Selection tools"
          initial={{ "--glass-o": 0, y: 4 }}
          animate={{ "--glass-o": 1, y: 0 }}
          exit={{ "--glass-o": 0, transition: { duration: 0.1 } }}
          transition={{ duration: 0.16 }}
          onPointerDown={(e) => e.stopPropagation()}
          className="glass-strong fixed z-30 flex items-center gap-0.5 rounded-full px-1.5"
          style={{ left: pos.left, top: pos.top, height: HEIGHT, x: "-50%", visibility: width ? "visible" : "hidden" }}
        >
          <ToolbarSide.Provider value={pos.side}>
            {cropping ? (
              <CropControls />
            ) : (
              <>
                <TypeControls els={els} />
                {!els.some((e) => e.locked) && els.every((e) => e.type === els[0].type) && <Divider />}
                <CommonControls els={els} />
              </>
            )}
          </ToolbarSide.Provider>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
