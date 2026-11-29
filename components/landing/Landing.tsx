"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createEmptyBoard, getRepository } from "@/lib/storage";
import type { BoardSummary } from "@/lib/types";
import { MoodFragments } from "./MoodFragments";

const EASE = [0.22, 1, 0.36, 1] as const;

const noopSubscribe = () => () => {};

function isInteractive(target: EventTarget | null) {
  return target instanceof HTMLElement && !!target.closest("button, a, input, textarea, select, [contenteditable]");
}

export function Landing() {
  const router = useRouter();
  const reduced = useReducedMotion() ?? false;
  const [boards, setBoards] = useState<BoardSummary[] | null>(null);
  const busy = useRef(false);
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
      if (boards.length) {
        router.push(`/board/${boards[0].id}`);
        return;
      }
      const board = createEmptyBoard("My first board");
      await getRepository().saveBoard(board);
      router.push(`/board/${board.id}`);
    } catch (err) {
      console.error(err);
      busy.current = false;
    }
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

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0.4 : 1.1, delay: reduced ? 0 : delay, ease: EASE },
  });

  return (
    <main className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-white text-[#0A0A0A]">
      <MoodFragments />

      <div className="relative z-10 inline-flex flex-col items-start px-6">
        <motion.h1
          {...rise(0.1)}
          className="font-display text-[clamp(64px,8vw,132px)] leading-[0.86] tracking-[-0.012em]"
        >
          Mood Board
        </motion.h1>
        <motion.p {...rise(0.3)} className="mt-[0.4em] text-[clamp(16px,1.65vw,24px)] leading-none tracking-[-0.01em]">
          by meephuu
        </motion.p>

        <motion.button
          type="button"
          onClick={() => void open()}
          disabled={boards === null}
          initial={{ opacity: 0 }}
          animate={{ opacity: boards === null ? 0 : 1 }}
          transition={{ duration: 0.8, delay: reduced ? 0 : 0.75, ease: EASE }}
          className="group mt-12 inline-flex items-center gap-2 py-1 text-[14px] tracking-[-0.005em] text-black/55 transition-colors hover:text-black focus-visible:text-black"
        >
          <span>{hasBoards ? "Open your boards" : "Start a board"}</span>
          <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </motion.button>
      </div>

      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: reduced ? 0 : 1.2 }}
        className="absolute inset-x-0 bottom-0 flex justify-between px-6 pb-5 text-[12px] text-black/40 md:px-8"
      >
        <span>{year ? `© ${year}` : " "}</span>
        <span>Collect what moves you.</span>
      </motion.footer>
    </main>
  );
}
