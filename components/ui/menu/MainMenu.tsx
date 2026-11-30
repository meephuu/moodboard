"use client";

import Link from "next/link";
import { useState } from "react";
import { BoardsView } from "./BoardsView";
import { SettingsView } from "./SettingsView";
import { Segmented } from "../primitives";

const SHORTCUTS: { group: string; items: [string, string][] }[] = [
  {
    group: "Canvas",
    items: [
      ["Pan", "Space + drag · scroll · two fingers"],
      ["Zoom", "⌘/Ctrl + scroll · pinch"],
      ["Zoom in / out", "⌘/Ctrl + / −"],
      ["Zoom to 100%", "⌘/Ctrl 0"],
      ["Zoom to fit", "⇧ 1"],
    ],
  },
  {
    group: "Editing",
    items: [
      ["Undo / Redo", "⌘/Ctrl Z · ⇧⌘/Ctrl Z"],
      ["Copy / Cut / Paste", "⌘/Ctrl C · X · V"],
      ["Duplicate", "⌘/Ctrl D"],
      ["Select all", "⌘/Ctrl A"],
      ["Delete", "Delete · Backspace"],
      ["Nudge", "Arrows (⇧ = 10px)"],
      ["Deselect / close", "Esc"],
      ["Keep ratio while resizing", "Hold ⇧"],
      ["Drag without snapping", "Hold Alt"],
    ],
  },
  {
    group: "Elements",
    items: [
      ["Edit text", "Double-click · Enter"],
      ["Finish text", "Esc · ⌘/Ctrl Enter"],
      ["Crop image", "Double-click image"],
      ["Apply / cancel crop", "Enter · Esc"],
    ],
  },
  {
    group: "Draw",
    items: [
      ["Draw mode on / off", "P"],
      ["Pen · Marker · Eraser", "B · M · E"],
      ["Leave draw mode", "Esc"],
    ],
  },
];

type View = "boards" | "settings" | "shortcuts" | "about";

/** The bottom-right menu: boards, settings, shortcuts, about. */
export function MainMenu({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<View>("boards");
  const sub = view === "shortcuts" || view === "about";

  return (
    <div className="flex w-[320px] flex-col gap-3">
      {sub ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setView("settings")}
            className="rounded-[6px] px-1.5 py-1 text-[12px] text-muted hover:bg-fg/[0.06] hover:text-fg"
          >
            ← Settings
          </button>
        </div>
      ) : (
        <Segmented<View>
          label="Menu section"
          value={view}
          onChange={setView}
          options={[
            { value: "boards", label: "Boards" },
            { value: "settings", label: "Settings" },
          ]}
        />
      )}

      {view === "boards" && <BoardsView onNavigate={onClose} />}
      {view === "settings" && <SettingsView onOpen={setView} />}

      {view === "shortcuts" && (
        <div className="flex max-h-[min(60vh,520px)] flex-col gap-3 overflow-y-auto">
          {SHORTCUTS.map((g) => (
            <section key={g.group}>
              <h3 className="mb-1 text-[11px] text-muted">{g.group}</h3>
              <dl className="flex flex-col">
                {g.items.map(([what, keys]) => (
                  <div key={what} className="flex items-baseline justify-between gap-3 py-[3px] text-[12px]">
                    <dt>{what}</dt>
                    <dd className="text-right text-muted">{keys}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}

      {view === "about" && (
        <div className="flex flex-col gap-3 px-1 pb-1">
          <div>
            <p className="font-[family-name:var(--font-quicksand)] text-[36px] font-bold leading-[0.9] tracking-[-0.03em]">moodboard</p>
            <p className="mt-1 text-[13px]">by meephuu</p>
          </div>
          <p className="text-[12px] leading-relaxed text-muted">
            Collect what moves you. Boards and images are saved in this browser — export a backup from Settings to keep
            them safe or move them to another device.
          </p>
          <p className="text-[11px] text-muted">Version 0.1</p>
          <Link href="/" onClick={onClose} className="text-[12px] underline-offset-2 hover:underline">
            ← Back to the start page
          </Link>
        </div>
      )}
    </div>
  );
}
