"use client";

import { motion, useReducedMotion } from "motion/react";

/** One continuous pen stroke: a handwritten "m" whose last leg flicks out. */
export const MARK_PATH = "M15 47V31c0-10 15-10 15 0v16V31c0-10 15-10 15 0v9c0 6 3 8 7 6";

export const BRAND = {
  paper: "#F5F3EE",
  ink: "#15151A",
  raspberry: "#E2445C",
  navy: "#1B3B6F",
} as const;

interface MarkProps {
  size?: number;
  /** Draw the stroke in on mount, the way the app's pen draws. */
  draw?: boolean;
  delay?: number;
  className?: string;
}

/** The moodboard mark: an ink "m" drawn in one stroke, with a raspberry colour dot. */
export function Mark({ size = 28, draw = false, delay = 0, className }: MarkProps) {
  const reduced = useReducedMotion() ?? false;
  const animate = draw && !reduced;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden
      focusable="false"
    >
      <motion.path
        d={MARK_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={animate ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, delay, ease: [0.65, 0, 0.35, 1] }}
      />
      <motion.circle
        cx={48.5}
        cy={17.5}
        r={5.5}
        initial={animate ? { scale: 0 } : false}
        animate={{ scale: 1 }}
        style={{
          fill: `var(--accent, ${BRAND.raspberry})`,
          transformOrigin: "48.5px 17.5px",
          transformBox: "view-box",
        }}
        transition={{ type: "spring", stiffness: 420, damping: 18, delay: delay + 1 }}
      />
    </svg>
  );
}
