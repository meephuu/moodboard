"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { SPECIMEN_PALETTE, UNDERLINE_PATH, type SpecimenKey } from "./specimens";

const TITLE = "moodboard";
const EASE = [0.16, 1, 0.3, 1] as const;

interface Face {
  family: string;
  weight: number;
  italic?: boolean;
  /** font-stretch, for faces with a width axis. */
  stretch?: string;
  /** Width of the title in em, measured; used to fit every face to the same measure. */
  widthEm: number;
  tracking: string;
}

/** The wordmark: Quicksand bold, rounded like the logo's pen stroke. */
const DEFAULT_FACE: Face = { family: "var(--font-quicksand)", weight: 700, widthEm: 5.448, tracking: "-0.03em" };

const FACES: Partial<Record<SpecimenKey, Face>> = {
  cormorant: { family: "var(--font-cormorant)", weight: 500, italic: true, widthEm: 3.888, tracking: "-0.01em" },
  unbounded: { family: "var(--font-unbounded)", weight: 900, widthEm: 7.376, tracking: "-0.03em" },
  caveat: { family: "var(--font-caveat)", weight: 600, widthEm: 3.615, tracking: "-0.01em" },
};

/**
 * The sheet's main showing. Its size is set from the column width (container units),
 * capped by the viewport height, and every face is scaled to the same measure so a
 * swap never moves the layout.
 */
export function Wordmark({ active }: { active: SpecimenKey | null }) {
  const reduced = useReducedMotion() ?? false;
  const face = (active && FACES[active]) || DEFAULT_FACE;
  // Every face is scaled to the width the default face fills at size S.
  // Capped so tall narrow faces (Cormorant, Caveat) keep their ascenders on screen.
  const scale = Math.min(1.15, DEFAULT_FACE.widthEm / face.widthEm);

  return (
    <div className="@container relative w-full">
      {/* Base size S: fits the column, capped by height on short screens. */}
      <div
        className="relative flex items-end"
        style={{ "--S": "min(calc(100cqw / 6), 30svh)", height: "calc(var(--S) * 0.9)" } as CSSProperties}
      >
        <h1 className="sr-only">{TITLE}</h1>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={active ?? "default"}
            aria-hidden
            className="absolute bottom-0 left-0 whitespace-nowrap leading-[0.86]"
            style={{
              fontFamily: face.family,
              fontWeight: face.weight,
              fontStyle: face.italic ? "italic" : "normal",
              fontStretch: face.stretch ?? "100%",
              letterSpacing: face.tracking,
              fontSize: `calc(var(--S) * ${scale})`,
            }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: "0.06em", filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: reduced ? 0.2 : 0.45, ease: EASE }}
          >
            {active === "palette"
              ? Array.from(TITLE).map((ch, i) => (
                  <span key={i} style={{ color: ch === " " ? undefined : SPECIMEN_PALETTE[i % SPECIMEN_PALETTE.length].hex }}>
                    {ch}
                  </span>
                ))
              : TITLE}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {active === "pen" && (
            <motion.svg
              key="underline"
              aria-hidden
              viewBox="0 0 1000 60"
              preserveAspectRatio="none"
              className="pointer-events-none absolute left-0 w-full"
              style={{ bottom: "calc(var(--S) * -0.05)", height: "calc(var(--S) * 0.13)", color: "var(--accent)" }}
              initial={reduced ? { opacity: 0 } : { clipPath: "inset(0 100% 0 0)" }}
              animate={reduced ? { opacity: 1 } : { clipPath: "inset(0 0% 0 0)" }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: reduced ? 0.2 : 0.7, ease: [0.65, 0, 0.35, 1] }}
            >
              <path d={UNDERLINE_PATH} fill="currentColor" />
            </motion.svg>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
