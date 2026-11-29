"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, type ReactNode } from "react";
import { useUI, type BarPanel } from "@/stores/uiStore";
import { addSwatch, addText } from "@/stores/actions";
import { BucketIcon, ImageIcon, PaletteIcon, PenIcon, PlusIcon, SwatchIcon, TextIcon } from "./icons";
import { useEditor } from "@/stores/editorStore";
import { Popover, Tooltip, cx } from "./primitives";
import { ImagePanel } from "./panels/ImagePanel";
import { PalettePanel } from "./panels/PalettePanel";
import { BackgroundPanel } from "./panels/BackgroundPanel";

interface Item {
  key: string;
  label: string;
  icon: ReactNode;
  panel?: Exclude<BarPanel, null>;
  run?: () => void;
}

const ITEMS: Item[] = [
  { key: "image", label: "Image", icon: <ImageIcon />, panel: "image" },
  { key: "text", label: "Text", icon: <TextIcon />, run: () => addText() },
  { key: "swatch", label: "Color swatch", icon: <SwatchIcon />, run: addSwatch },
  { key: "palette", label: "Color palette", icon: <PaletteIcon />, panel: "palette" },
  {
    key: "draw",
    label: "Draw  (P)",
    icon: <PenIcon />,
    run: () => {
      useEditor.getState().select([]);
      useUI.getState().setDrawMode(true);
    },
  },
  { key: "background", label: "Background", icon: <BucketIcon />, panel: "background" },
];

const SIZE = 40;
const ITEM = 36;
const OPEN_WIDTH = 10 + ITEMS.length * ITEM + 14 + SIZE;

export function PlusBar() {
  const open = useUI((s) => s.barOpen);
  const panel = useUI((s) => s.barPanel);
  const setOpen = useUI((s) => s.setBarOpen);
  const setPanel = useUI((s) => s.setBarPanel);
  const reduced = useReducedMotion();
  const drawing = useUI((s) => s.drawMode);
  const closePanel = useCallback(() => setPanel(null), [setPanel]);

  if (drawing) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-8 z-30 flex justify-center">
      <motion.div
        className="glass pointer-events-auto relative rounded-full"
        style={{ height: SIZE }}
        initial={false}
        animate={{ width: open ? OPEN_WIDTH : SIZE }}
        transition={
          reduced
            ? { duration: 0 }
            : open
              ? { type: "spring", stiffness: 420, damping: 34 }
              : { type: "spring", stiffness: 480, damping: 38, delay: 0.06 }
        }
      >
        <div className="absolute inset-y-0 left-0 flex items-center gap-0 pl-[10px]" style={{ right: SIZE }}>
          <AnimatePresence>
            {open &&
              ITEMS.map((item, i) => (
                <motion.div
                  key={item.key}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1, transition: { delay: reduced ? 0 : 0.08 + i * 0.03, duration: 0.18 } }}
                  exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.08 } }}
                >
                  <Tooltip label={item.label}>
                    <button
                      type="button"
                      aria-label={item.label}
                      aria-expanded={item.panel ? panel === item.panel : undefined}
                      onClick={() => {
                        if (item.panel) setPanel(panel === item.panel ? null : item.panel);
                        else {
                          setPanel(null);
                          item.run?.();
                        }
                      }}
                      className={cx(
                        "flex h-[32px] w-[36px] items-center justify-center rounded-full text-chrome-fg transition-colors hover:bg-fg/[0.07] hover:text-fg",
                        panel === item.panel && item.panel && "bg-fg/[0.08] text-fg",
                      )}
                    >
                      {item.icon}
                    </button>
                  </Tooltip>
                </motion.div>
              ))}
          </AnimatePresence>
        </div>

        <button
          type="button"
          aria-label={open ? "Close components" : "Add a component"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="absolute right-0 top-0 flex items-center justify-center rounded-full text-chrome-fg transition-colors hover:bg-fg/[0.07] hover:text-fg"
          style={{ width: SIZE, height: SIZE }}
        >
          <motion.span
            className="flex"
            animate={{ rotate: open ? 45 : 0 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 26 }}
          >
            <PlusIcon size={20} strokeWidth={1.6} />
          </motion.span>
        </button>

        <Popover open={open && panel === "image"} onClose={closePanel} label="Add image" className="w-[300px]">
          <ImagePanel />
        </Popover>
        <Popover open={open && panel === "palette"} onClose={closePanel} label="Add palette" className="w-[440px]">
          <PalettePanel />
        </Popover>
        <Popover open={open && panel === "background"} onClose={closePanel} label="Background" className="w-[268px]">
          <BackgroundPanel />
        </Popover>
      </motion.div>
    </div>
  );
}
