"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { normalizeHex } from "@/lib/color";
import { floatingLayers } from "@/lib/floatingLayers";
import { ColorPicker } from "./ColorPicker";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Hover/focus label shown above (or below) a control. */
export function Tooltip({ label, side = "top", children }: { label: string; side?: "top" | "bottom"; children: ReactNode }) {
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={cx(
          "pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-fg px-1.5 py-[3px] text-[11px] leading-none text-bg opacity-0 transition-opacity delay-0 duration-150",
          "group-hover/tt:opacity-100 group-hover/tt:delay-300 group-has-[:focus-visible]/tt:opacity-100",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {label}
      </span>
    </span>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  active?: boolean;
  tooltipSide?: "top" | "bottom";
  size?: "sm" | "md";
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active, tooltipSide = "top", size = "md", className, children, ...rest },
  ref,
) {
  return (
    <Tooltip label={label} side={tooltipSide}>
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-pressed={active}
        className={cx(
          "inline-flex shrink-0 items-center justify-center rounded-full text-chrome-fg transition-colors hover:bg-fg/[0.07] hover:text-fg disabled:pointer-events-none disabled:opacity-35",
          size === "md" ? "h-8 w-8" : "h-7 w-7",
          active && "bg-fg/[0.09] text-fg",
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    </Tooltip>
  );
});

/**
 * Small floating panel. Closes on outside pointerdown and Esc.
 * Rendered inline, positioned relative to its nearest positioned ancestor.
 */
export function Popover({
  open,
  onClose,
  side = "top",
  align = "center",
  className,
  children,
  label,
}: {
  open: boolean;
  onClose: () => void;
  side?: "top" | "bottom";
  align?: "center" | "start" | "end";
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      // Ignore clicks inside a nested floating layer (e.g. a color picker opened from this popover).
      if ((e.target as Element).closest?.("[data-floating-layer]")) return;
      // Ignore clicks on the popover itself and on its trigger (the parent).
      if (el.contains(e.target as Node) || el.parentElement?.contains(e.target as Node)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // A nested floating layer closes first; this popover waits for the next Esc.
        if (floatingLayers.anyOpen) return;
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-label={label}
          initial={{ "--glass-o": 0, y: side === "top" ? 6 : -6, scale: 0.98 }}
          animate={{ "--glass-o": 1, y: 0, scale: 1 }}
          exit={{ "--glass-o": 0, y: side === "top" ? 4 : -4, scale: 0.98, transition: { duration: 0.12 } }}
          transition={{ type: "spring", stiffness: 520, damping: 34 }}
          className={cx(
            "glass-strong absolute z-40 rounded-[12px] p-3 text-[12px] text-fg",
            side === "top" ? "bottom-full mb-2" : "top-full mt-2",
            align === "center" && "left-1/2",
            align === "start" && "left-0",
            align === "end" && "right-0",
            className,
          )}
          style={align === "center" ? { x: "-50%" } : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => String(Math.round(v)),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex justify-between text-[11px] text-muted">
        <span>{label}</span>
        <span className="tabular-nums text-fg">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mb-range w-full"
      />
    </label>
  );
}

/** Color swatch (opens the glass color picker) + hex input. */
export function ColorField({
  value,
  onChange,
  label = "Color",
  compact,
}: {
  value: string;
  onChange: (hex: string) => void;
  label?: string;
  compact?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const swatchRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const commit = () => {
    if (draft === null) return;
    const hex = normalizeHex(draft);
    if (hex) onChange(hex);
    setDraft(null);
  };
  return (
    <span className="inline-flex items-center gap-1.5">
      <Tooltip label={label}>
        <button
          ref={swatchRef}
          type="button"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={cx(
            "relative inline-block h-[22px] w-[22px] shrink-0 cursor-pointer rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)] transition-transform hover:scale-110",
            open && "ring-[1.5px] ring-fg ring-offset-2 ring-offset-transparent",
          )}
          style={{ background: value }}
        />
      </Tooltip>
      <ColorPicker open={open} anchorRef={swatchRef} value={value} onChange={onChange} onClose={close} label={label} />
      {!compact && (
        <input
          aria-label={`${label} hex`}
          value={draft ?? value.toUpperCase()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") setDraft(null);
          }}
          spellCheck={false}
          className="w-[68px] rounded-[5px] bg-transparent px-1 py-0.5 font-mono text-[11px] uppercase text-fg outline-none hover:bg-fg/[0.05] focus:bg-fg/[0.05]"
        />
      )}
    </span>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-0.5 text-[12px]">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx("relative h-[18px] w-[30px] rounded-full transition-colors", checked ? "bg-fg" : "bg-chrome")}
      >
        <span
          className={cx(
            "absolute left-0 top-[2px] h-[14px] w-[14px] rounded-full bg-bg transition-transform",
            checked ? "translate-x-[14px]" : "translate-x-[2px]",
          )}
        />
      </button>
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[7px] bg-fg/[0.05] p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          aria-label={o.title}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cx(
            "flex flex-1 items-center justify-center rounded-[5px] px-2 py-1 text-[11px] transition-colors",
            value === o.value ? "bg-surface text-fg shadow-[0_0_0_1px_rgba(0,0,0,0.06)]" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Divider = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-fg/10" />;

export { cx };
