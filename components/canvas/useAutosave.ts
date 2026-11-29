"use client";

import { useEffect } from "react";
import { useEditor } from "@/stores/editorStore";
import { getRepository } from "@/lib/storage";
import { makeThumbnail } from "@/lib/export";

const DEBOUNCE_MS = 600;

let flushImpl: () => Promise<void> = async () => {};

/** Saves any pending change right now (call before leaving/switching boards). */
export const flushAutosave = () => flushImpl();

/** Saves the board (with a fresh thumbnail) through the repository shortly after every change. */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pending = false;
    let inflight: Promise<void> = Promise.resolve();

    const save = () => {
      timer = null;
      const board = useEditor.getState().board;
      if (!board || !pending) return inflight;
      pending = false;
      const thumbnail = makeThumbnail();
      inflight = getRepository()
        .saveBoard({ ...board, thumbnail })
        .then(() => {
          if (!pending) useEditor.getState().setSaveState("saved");
        })
        .catch((e) => {
          console.error(e);
          useEditor.getState().setSaveState("error");
        });
      return inflight;
    };

    const unsub = useEditor.subscribe((s, prev) => {
      if (!s.board || !prev.board || s.board.id !== prev.board.id) return;
      if (s.board.elements === prev.board.elements && s.board.background === prev.board.background && s.board.name === prev.board.name)
        return;
      pending = true;
      if (s.saveState !== "saving") s.setSaveState("saving");
      if (timer) clearTimeout(timer);
      timer = setTimeout(save, DEBOUNCE_MS);
    });

    const flush = () => {
      if (timer) clearTimeout(timer);
      return save();
    };
    flushImpl = flush;
    const onVisibility = () => document.visibilityState === "hidden" && void flush();
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      void flush();
      flushImpl = async () => {};
      unsub();
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
}
