"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mark } from "@/components/brand/Mark";
import { createEmptyBoard, getRepository } from "@/lib/storage";
import type { BoardSummary } from "@/lib/types";
import { SpecimenStrip } from "./SpecimenStrip";
import type { SpecimenKey } from "./specimens";
import { Wordmark } from "./Wordmark";

const EASE = [0.16, 1, 0.3, 1] as const;

const noopSubscribe = () => () => {};

function isInteractive(target: EventTarget | null) {
  return target instanceof HTMLElement && !!target.closest("button, a, input, textarea, select, [contenteditable]");
}

function boardCount(n: number) {
  if (n === 0) return "No boards yet";
  return `${n} ${n === 1 ? "board" : "boards"} on this device`;
}

export function Landing() {
  const router = useRouter();
  const reduced = useReducedMotion() ?? false;
  const [boards, setBoards] = useState<BoardSummary[] | null>(null);
  const [pinned, setPinned] = useState<SpecimenKey | null>(null);
  const [preview, setPreview] = useState<SpecimenKey | null>(null);
  const busy = useRef(false);
  // Fades the sheet out to the board's white before navigating.
  const [leaving, setLeaving] = useState(false);
  const year = useSyncExternalStore(noopSubscribe, () => new Date().getFullYear(), () => null);

  useEffect(() => {
    let alive = true;
    getRepository()
      .listBoards()
      .then((list) => alive && setBoards(list))
      .catch(() => alive && setBoards([]));
    return () => {
      alive = false;
    };
  }, []);

  const hasBoards = !!boards?.length;

  const open = useCallback(async () => {
    if (busy.current || boards === null) return;
    busy.current = true;
    try {
      let id = boards[0]?.id;
      if (!id) {
        const board = createEmptyBoard("My first board");
        await getRepository().saveBoard(board);
        id = board.id;
      }
      setLeaving(true);
      await Promise.all([
        new Promise((r) => setTimeout(r, reduced ? 0 : 320)),
        import("@/components/canvas/BoardEditor"),
      ]);
      router.push(`/board/${id}`);
    } catch (err) {
      console.error(err);
      busy.current = false;
      setLeaving(false);
    }
  }, [boards, router, reduced]);

  // Next keeps this page mounted (hidden) after navigating away; when it's hidden,
  // reset so coming back shows the sheet again instead of the faded-out state.
  useEffect(
    () => () => {
      busy.current = false;
      setLeaving(false);
    },
    [],
  );

  // Warm the route and the editor bundle so the board appears right after the fade.
  useEffect(() => {
    if (boards?.[0]) router.prefetch(`/board/${boards[0].id}`);
    void import("@/components/canvas/BoardEditor");
  }, [boards, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || isInteractive(e.target)) return;
      e.preventDefault();
      void open();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const enter = (delay: number, y = 16) => ({
    initial: { opacity: 0, y: reduced ? 0 : y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0.3 : 0.9, delay: reduced ? 0 : delay, ease: EASE },
  });

  return (
    <motion.main
      className="landing flex min-h-svh w-full flex-col px-[var(--gutter)] font-[family-name:var(--font-bricolage)]"
      initial={false}
      animate={leaving ? { opacity: 0, scale: 0.99 } : { opacity: 1, scale: 1 }}
      transition={{ duration: reduced ? 0.15 : 0.32, ease: [0.4, 0, 0.2, 1] }}
    >
      <motion.header
        {...enter(0, 0)}
        className="flex h-[clamp(56px,8svh,72px)] shrink-0 items-center justify-between gap-4 border-b border-[var(--rule)]"
      >
        <Mark size={32} draw delay={0.15} className="text-[var(--ink)]" />
        <span
          className={`text-[12px] tabular-nums text-[var(--ink-2)] transition-opacity duration-500 sm:text-[13px] ${
            boards === null ? "opacity-0" : "opacity-100"
          }`}
        >
          {boards === null ? " " : boardCount(boards.length)}
        </span>
      </motion.header>

      <section className="grid flex-1 grid-cols-12 content-end gap-x-6 gap-y-6 pb-[clamp(20px,4svh,40px)] pt-[clamp(28px,6svh,56px)] lg:gap-y-[clamp(20px,3svh,36px)]">
        <motion.div
          className="col-span-12"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: "18%", clipPath: "inset(0 0 100% 0)" }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: "0%", clipPath: "inset(-120% -10% -60% -10%)" }}
          transition={{ duration: reduced ? 0.3 : 1.1, delay: reduced ? 0 : 0.25, ease: EASE }}
        >
          <Wordmark active={preview ?? pinned} />
        </motion.div>

        <motion.p
          {...enter(0.55, 8)}
          className="col-span-12 self-start text-[clamp(16px,1.4vw,20px)] leading-none lg:col-span-4"
        >
          by meephuu
        </motion.p>

        <motion.div
          {...enter(0.7)}
          className="col-span-12 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between lg:col-span-8"
        >
          <p className="max-w-[34ch] text-[15px] leading-[1.45] text-[var(--ink-2)]">
            Collect images, type, colour and drawings on boards that stay on this device.
          </p>
          <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-end">
            <button
              type="button"
              onClick={() => void open()}
              disabled={boards === null}
              className="glass group relative inline-flex h-[52px] items-center justify-between gap-6 rounded-full pl-6 pr-[7px] text-[15px] font-medium transition-transform duration-200 hover:-translate-y-px hover:[--glass-bg:var(--glass-hover)] active:translate-y-0 active:scale-[0.98] disabled:opacity-40 sm:min-w-[230px]"
            >
              <span>{hasBoards ? "Open your boards" : "Start a board"}</span>
              <span className="grid size-[38px] place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)] transition-colors duration-200 group-hover:bg-[var(--accent)]">
              <svg
                viewBox="0 0 16 16"
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              >
                <path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              </span>
            </button>
            <p className="text-[12px] text-[var(--ink-2)] [@media(pointer:coarse)]:hidden">
              or press{" "}
              <kbd className="ml-0.5 rounded-[6px] border border-[var(--rule)] px-1.5 py-0.5 font-[inherit] text-[11px] text-[var(--ink)]">Enter</kbd>
            </p>
          </div>
        </motion.div>
      </section>

      <SpecimenStrip
        active={preview ?? pinned}
        pinned={pinned}
        onPreview={setPreview}
        onPin={(k) => setPinned((p) => (p === k ? null : k))}
        delay={0.85}
      />

      <motion.footer
        {...enter(1.3, 0)}
        className="flex h-[clamp(44px,6svh,56px)] shrink-0 items-center justify-between text-[12px] text-[var(--ink-2)]"
      >
        <span className="tabular-nums">{year ? `© ${year}` : " "}</span>
        <span>Collect what moves you.</span>
      </motion.footer>
    </motion.main>
  );
}
