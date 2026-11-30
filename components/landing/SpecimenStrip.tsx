"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { SCRIBBLE_PATH, SPECIMEN_PALETTE, SPECIMENS, type SpecimenKey } from "./specimens";

const PRINT = [0.65, 0, 0.35, 1] as const;

function Sample({ k }: { k: SpecimenKey }): ReactNode {
  switch (k) {
    case "cormorant":
      return (
        <span className="block font-[family-name:var(--font-cormorant)] text-[30cqw] font-medium italic leading-[0.9]">
          quiet
        </span>
      );
    case "unbounded":
      return (
        <span className="block font-[family-name:var(--font-unbounded)] text-[20cqw] font-black uppercase leading-none tracking-[-0.02em]">
          Loud
        </span>
      );
    case "caveat":
      return (
        <span className="block font-[family-name:var(--font-caveat)] text-[19cqw] font-semibold leading-[0.9]">
          note to self
        </span>
      );
    case "palette":
      return (
        <div className="grid grid-cols-5 gap-[3px]">
          {SPECIMEN_PALETTE.map((c) => (
            <div key={c.hex} className="min-w-0">
              <div className="h-[clamp(36px,22cqw,64px)] w-full rounded-[7px]" style={{ background: c.hex }} />
              <div className="mt-1.5 hidden truncate text-[10px] uppercase leading-none tracking-[0.02em] tabular-nums text-[var(--ink-2)] @[220px]:block">
                {c.hex.slice(1)}
              </div>
            </div>
          ))}
        </div>
      );
    case "pen":
      return (
        <svg viewBox="0 0 240 88" className="block w-[88%] text-[var(--ink)]" aria-hidden>
          <path d={SCRIBBLE_PATH} fill="currentColor" />
        </svg>
      );
  }
}

interface StripProps {
  active: SpecimenKey | null;
  pinned: SpecimenKey | null;
  onPreview: (k: SpecimenKey | null) => void;
  onPin: (k: SpecimenKey) => void;
  /** Seconds before the first cell prints. */
  delay: number;
}

/** The specimen showings: the app's own faces, palette and pen, each a control that restyles the title. */
export function SpecimenStrip({ active, pinned, onPreview, onPin, delay }: StripProps) {
  const reduced = useReducedMotion() ?? false;

  return (
    <ul className="grid grid-cols-2 gap-[clamp(8px,0.8vw,12px)] sm:grid-cols-3 lg:grid-cols-5">
      {SPECIMENS.map((s, i) => {
        const on = active === s.key;
        return (
          <motion.li
            key={s.key}
            className={`rounded-[18px] ${s.key === "palette" ? "order-last col-span-2 sm:order-none lg:col-span-1" : ""}`}
            // The wipe ends outside the card so its glass shadow is never clipped.
            initial={reduced ? { opacity: 0 } : { clipPath: "inset(-30% 100% -40% -10%)" }}
            animate={reduced ? { opacity: 1 } : { clipPath: "inset(-30% -10% -40% -10%)" }}
            transition={{ duration: reduced ? 0.3 : 0.75, delay: reduced ? 0 : delay + i * 0.09, ease: PRINT }}
          >
            <button
              type="button"
              aria-label={s.action}
              aria-pressed={pinned === s.key}
              onClick={() => {
                // Unpinning returns the title to its own face at once.
                if (pinned === s.key) onPreview(null);
                onPin(s.key);
              }}
              onPointerEnter={(e) => e.pointerType === "mouse" && onPreview(s.key)}
              onPointerLeave={(e) => e.pointerType === "mouse" && onPreview(null)}
              // Keyboard focus previews; a tap or click only pins.
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && onPreview(s.key)}
              onBlur={() => onPreview(null)}
              className={`glass group @container relative flex h-[clamp(104px,15svh,150px)] sm:h-[clamp(116px,20svh,240px)] lg:h-[clamp(116px,22svh,212px)] w-full cursor-pointer flex-col justify-between rounded-[inherit] p-[clamp(12px,1.4vw,20px)] text-left outline-offset-2 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:scale-[0.985] ${
                on ? "[--glass-bg:var(--glass-pressed)]" : "hover:[--glass-bg:var(--glass-hover)]"
              }`}
            >
              <span className="flex items-baseline justify-between gap-2 text-[11px] leading-none tracking-[0.01em] sm:text-[12px]">
                <span className="flex items-center gap-1.5 font-medium text-[var(--ink)]">
                  <span
                    aria-hidden
                    className={`size-[5px] rounded-full bg-[var(--accent)] transition-[opacity,transform] duration-300 ${
                      pinned === s.key ? "scale-100 opacity-100" : "scale-0 opacity-0"
                    }`}
                  />
                  {s.name}
                </span>
                <span className="truncate text-[var(--ink-2)]">{s.detail}</span>
              </span>
              <span className="block">
                <Sample k={s.key} />
              </span>
            </button>
          </motion.li>
        );
      })}
    </ul>
  );
}
