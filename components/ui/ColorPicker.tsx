"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { floatingLayers } from "@/lib/floatingLayers";
import { hexToHsv, hsvToHex, normalizeHex, type HSV } from "@/lib/color";
import { EyedropperIcon } from "./icons";
import { IconButton } from "./primitives";

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
const getEyeDropper = () =>
  typeof window !== "undefined" ? (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper : undefined;

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const PANEL_W = 232;
const GAP = 8;
const EDGE = 8;

/** Drag handler for a 2D or 1D pad: reports the pointer position as 0..1 fractions. */
function usePad(onMove: (x: number, y: number) => void) {
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onMove(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height));
  };
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.focus({ preventScroll: true });
      move(e);
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
    },
  };
}

const thumb =
  "pointer-events-none absolute h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.18),0_1px_3px_rgba(0,0,0,0.25)]";
const padFocus = "outline-none focus-visible:ring-[1.5px] focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";

/**
 * Glass color picker: saturation/value pad, hue strip, eyedropper and hex field.
 * Portaled next to the board UI so it escapes clipping parents but keeps the chrome tone.
 */
export function ColorPicker({
  open,
  anchorRef,
  value,
  onChange,
  onClose,
  label,
}: {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  value: string;
  onChange: (hex: string) => void;
  onClose: () => void;
  label: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);

  // Keep hue/saturation stable while the color is grey or black (where hex can't encode them).
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value));
  const lastEmitted = useRef(value);
  useEffect(() => {
    if (value.toUpperCase() !== lastEmitted.current.toUpperCase()) {
      setHsv(hexToHsv(value));
      lastEmitted.current = value;
    }
  }, [value]);

  const emit = useCallback(
    (next: HSV) => {
      setHsv(next);
      const hex = hsvToHex(next);
      if (hex !== lastEmitted.current.toUpperCase()) {
        lastEmitted.current = hex;
        onChange(hex);
      }
    },
    [onChange],
  );

  const [draft, setDraft] = useState<string | null>(null);
  const commitDraft = () => {
    if (draft === null) return;
    const hex = normalizeHex(draft);
    if (hex) {
      setHsv(hexToHsv(hex));
      lastEmitted.current = hex;
      onChange(hex);
    }
    setDraft(null);
  };

  // Placement: centred under the anchor, flipped above when there's no room, clamped to the viewport.
  useLayoutEffect(() => {
    // Stale position is kept on close so the exit animation stays put.
    const anchor = anchorRef.current;
    if (!open || !anchor) return;
    const place = () => {
      setHost((anchor.closest("[data-tone]") as HTMLElement | null) ?? document.body);
      const a = anchor.getBoundingClientRect();
      const h = panelRef.current?.offsetHeight ?? 250;
      const below = a.bottom + GAP + h <= window.innerHeight - EDGE || a.top - GAP - h < EDGE;
      const left = clamp(a.left + a.width / 2 - PANEL_W / 2, EDGE, window.innerWidth - PANEL_W - EDGE);
      setPos({ left, top: below ? a.bottom + GAP : a.top - GAP - h, below });
    };
    place();
    const raf = requestAnimationFrame(place); // re-measure once the panel has rendered
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", place);
    };
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return;
    floatingLayers.push();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        anchorRef.current?.focus();
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      floatingLayers.pop();
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open, onClose, anchorRef]);

  const sv = usePad((x, y) => emit({ ...hsv, s: x, v: 1 - y }));
  const hue = usePad((x) => emit({ ...hsv, h: x * 360 }));

  const svKeys = (e: ReactKeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d) return;
    e.preventDefault();
    emit({ ...hsv, s: clamp(hsv.s + d[0]), v: clamp(hsv.v + d[1]) });
  };
  const hueKeys = (e: ReactKeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    emit({ ...hsv, h: clamp(hsv.h + d, 0, 360) });
  };

  const EyeDropper = getEyeDropper();
  const pick = async () => {
    if (!EyeDropper) return;
    try {
      const { sRGBHex } = await new EyeDropper().open();
      const hex = normalizeHex(sRGBHex);
      if (hex) {
        setHsv(hexToHsv(hex));
        lastEmitted.current = hex;
        onChange(hex);
      }
    } catch {
      /* cancelled */
    }
  };

  const current = hsvToHex(hsv);
  const pureHue = hsvToHex({ h: hsv.h, s: 1, v: 1 });

  if (!host) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-label={label}
          data-floating-layer=""
          initial={{ "--glass-o": 0, y: pos?.below === false ? 6 : -6, scale: 0.98 }}
          animate={{ "--glass-o": 1, y: 0, scale: 1 }}
          exit={{ "--glass-o": 0, scale: 0.98, transition: { duration: 0.12 } }}
          transition={{ type: "spring", stiffness: 520, damping: 34 }}
          className="glass-strong fixed z-50 flex flex-col gap-3 rounded-[14px] p-2.5 text-[12px] text-fg"
          style={{ width: PANEL_W, left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Saturation / value */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Saturation and brightness"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(hsv.s * 100)}
            aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
            onKeyDown={svKeys}
            {...sv}
            className={`relative h-[140px] w-full cursor-crosshair touch-none rounded-[9px] ${padFocus}`}
            style={{
              background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pureHue})`,
              boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
            }}
          >
            <span className={thumb} style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: current }} />
          </div>

          {/* Hue */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Hue"
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(hsv.h)}
            onKeyDown={hueKeys}
            {...hue}
            className={`relative mx-[7px] h-[10px] cursor-pointer touch-none rounded-full ${padFocus}`}
            style={{
              background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
              boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
            }}
          >
            <span className={`${thumb} top-1/2`} style={{ left: `${(hsv.h / 360) * 100}%`, background: pureHue }} />
          </div>

          {/* Eyedropper, preview, hex */}
          <div className="flex items-center gap-1.5">
            {EyeDropper && (
              <IconButton label="Pick from screen" size="sm" onClick={pick}>
                <EyedropperIcon size={16} />
              </IconButton>
            )}
            <span
              aria-hidden
              className="h-[22px] w-[22px] shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]"
              style={{ background: current }}
            />
            <label className="flex h-7 min-w-0 flex-1 items-center gap-0.5 rounded-[7px] bg-fg/[0.05] px-2 transition-colors focus-within:bg-fg/[0.08] hover:bg-fg/[0.07]">
              <span className="font-mono text-[11px] text-muted">#</span>
              <input
                aria-label={`${label} hex`}
                value={draft ?? current.slice(1)}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitDraft}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
                maxLength={7}
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent font-mono text-[11px] uppercase tracking-wide text-fg outline-none"
              />
            </label>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}
