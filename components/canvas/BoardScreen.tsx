"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getRepository } from "@/lib/storage";
import { boundsOf, fitCamera } from "@/lib/geometry";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";

// Konva touches `window`, so the editor is client-only.
const BoardEditor = dynamic(() => import("./BoardEditor"), { ssr: false });

export function BoardScreen({ id }: { id: string }) {
  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    let alive = true;
    getRepository()
      .getBoard(id)
      .then((board) => {
        if (!alive) return;
        if (!board) {
          setStatus("missing");
          return;
        }
        const vp = { width: window.innerWidth, height: window.innerHeight };
        useUI.getState().setViewport(vp);
        useUI.getState().setBarOpen(false);
        useUI.getState().setLeaving(false);
        const b = boundsOf(board.elements);
        useEditor.getState().load(board);
        useEditor.getState().setCamera(b ? fitCamera(b, vp, 96, 1) : { x: vp.width / 2, y: vp.height / 2, scale: 1 });
        document.title = `${board.name} - moodboard`;
        setStatus("ready");
      })
      .catch(() => alive && setStatus("missing"));
    return () => {
      alive = false;
    };
  }, [id]);

  if (status === "missing") {
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-3 text-[14px] text-black/50">
        <p className="font-display text-[40px] text-black">Board not found</p>
        <Link href="/" className="hover:text-black">
          ← Back home
        </Link>
      </main>
    );
  }
  if (status === "loading") return <main className="h-dvh bg-white" />;
  return <BoardEditor />;
}
