"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, type CSSProperties, type ReactNode } from "react";

const SUNSET = ["#C4306B", "#EB5532", "#F36A35", "#FDE5B3", "#FEF6E9"];

interface FragmentSpec {
  key: string;
  /** Position as CSS insets (percentages keep them clear of the centered title). */
  pos: CSSProperties;
  /** Parallax strength; higher = feels closer. */
  depth: number;
  /** Final opacity — fragments stay low-contrast. */
  opacity: number;
  rotate: number;
  delay: number;
  /** Seconds for one idle float cycle. */
  float: number;
  hideOnSmall?: boolean;
  node: ReactNode;
}

const FRAGMENTS: FragmentSpec[] = [
  {
    key: "poster",
    pos: { left: "12%", top: "14%" },
    depth: 1.2,
    opacity: 0.5,
    rotate: -3,
    delay: 0.9,
    float: 14,
    node: (
      <div
        className="h-[132px] w-[96px]"
        style={{
          background:
            "linear-gradient(180deg,#4a0f0c 0%,#c8170b 34%,#f36a35 62%,#fbb27a 80%,rgba(255,255,255,0) 100%)",
        }}
      />
    ),
  },
  {
    key: "ring",
    pos: { left: "31%", top: "19%" },
    depth: 0.6,
    opacity: 0.45,
    rotate: 0,
    delay: 1.6,
    float: 17,
    hideOnSmall: true,
    node: (
      <svg width="64" height="40" viewBox="0 0 64 40" aria-hidden>
        <defs>
          <linearGradient id="mb-ring" x1="0" x2="1">
            <stop offset="0" stopColor="#F36A35" />
            <stop offset="1" stopColor="#C4306B" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="20" rx="16" ry="18" fill="none" stroke="url(#mb-ring)" strokeWidth="1.3" />
        {/* lens-flare glint across the horizon line */}
        <path
          d="M0 20 C14 19.6 18 18.4 20 15 C22 18.4 26 19.6 32 20 C38 19.6 42 18.4 44 15 C46 18.4 50 19.6 64 20 C50 20.4 46 21.6 44 25 C42 21.6 38 20.4 32 20 C26 20.4 22 21.6 20 25 C18 21.6 14 20.4 0 20Z"
          fill="url(#mb-ring)"
        />
      </svg>
    ),
  },
  {
    key: "daylight",
    pos: { right: "13%", top: "23%" },
    depth: 0.8,
    opacity: 0.2,
    rotate: 0,
    delay: 1.3,
    float: 19,
    node: (
      <span className="font-[family-name:var(--font-unbounded)] text-[12px] font-black uppercase tracking-[0.06em] text-fg">
        Daylight
      </span>
    ),
  },
  {
    key: "horizon-photo",
    pos: { right: "11%", top: "43%" },
    depth: 1.5,
    opacity: 0.6,
    rotate: 2,
    delay: 2.1,
    float: 16,
    hideOnSmall: true,
    node: (
      <div
        className="h-[74px] w-[74px]"
        style={{
          background:
            "linear-gradient(180deg,#e9ecf3 0%,#c3cfe8 38%,#9fb3df 50%,#f6d79b 58%,#f08a5d 63%,#e7dcd3 70%,#f1ece6 100%)",
        }}
      />
    ),
  },
  {
    key: "swatches",
    pos: { right: "21%", bottom: "19%" },
    depth: 1,
    opacity: 0.6,
    rotate: 0,
    delay: 1.1,
    float: 15,
    node: (
      <div className="flex gap-[3px]">
        {SUNSET.map((c) => (
          <span key={c} className="block h-[11px] w-[26px]" style={{ background: c }} />
        ))}
      </div>
    ),
  },
  {
    key: "horizon-word",
    pos: { left: "16%", bottom: "23%" },
    depth: 0.7,
    opacity: 0.28,
    rotate: 0,
    delay: 1.9,
    float: 18,
    node: (
      <span className="font-[family-name:var(--font-cormorant)] text-[26px] italic leading-none text-fg">
        horizon
      </span>
    ),
  },
  {
    key: "chip",
    pos: { left: "33%", bottom: "12%" },
    depth: 1.3,
    opacity: 0.55,
    rotate: -2,
    delay: 2.5,
    float: 20,
    hideOnSmall: true,
    node: (
      <div className="w-[48px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06)]">
        <div className="h-[44px]" style={{ background: "#FDE5B3" }} />
        <div className="px-1 py-[3px] font-mono text-[6px] leading-tight text-black/60">
          DAWN
          <br />
          FDE5B3
        </div>
      </div>
    ),
  },
];

function Fragment({
  spec,
  mx,
  my,
  reduced,
}: {
  spec: FragmentSpec;
  mx: MotionValue<number>;
  my: MotionValue<number>;
  reduced: boolean;
}) {
  const x = useTransform(mx, (v) => v * spec.depth * -14);
  const y = useTransform(my, (v) => v * spec.depth * -10);

  return (
    <motion.div
      className={`absolute ${spec.hideOnSmall ? "hidden md:block" : ""}`}
      style={{ ...spec.pos, x: reduced ? 0 : x, y: reduced ? 0 : y }}
    >
      <motion.div
        initial={{ opacity: 0, y: reduced ? 0 : 18 }}
        animate={{ opacity: spec.opacity, y: 0 }}
        transition={{ duration: reduced ? 0.6 : 2.4, delay: reduced ? 0.2 : spec.delay, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          style={
            {
              "--r": `${spec.rotate}deg`,
              transform: `rotate(${spec.rotate}deg)`,
              animation: reduced ? undefined : `mb-float ${spec.float}s ease-in-out ${spec.delay}s infinite`,
            } as CSSProperties
          }
        >
          {spec.node}
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Small "mood fragments" that drift in around the title and respond gently to the pointer. */
export function MoodFragments() {
  const reduced = useReducedMotion() ?? false;
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mx = useSpring(rawX, { stiffness: 35, damping: 18, mass: 1 });
  const my = useSpring(rawY, { stiffness: 35, damping: 18, mass: 1 });

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth - 0.5) * 2);
      rawY.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced, rawX, rawY]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 select-none overflow-hidden">
      {FRAGMENTS.map((f) => (
        <Fragment key={f.key} spec={f} mx={mx} my={my} reduced={reduced} />
      ))}
    </div>
  );
}
