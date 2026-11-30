"use client";

import { leaveBoard } from "@/lib/pageTransition";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { createEmptyBoard, getRepository } from "@/lib/storage";
import { flushAutosave } from "@/components/canvas/useAutosave";
import { newId } from "@/lib/id";
import type { BoardSummary } from "@/lib/types";
import { DuplicateIcon, PenIcon, TrashIcon } from "../icons";
import { cx } from "../primitives";

function ago(t: number) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Boards tab: list with thumbnails, open, new, rename, duplicate, delete, search. */
export function BoardsView({ onNavigate }: { onNavigate: () => void }) {
  const router = useRouter();
  const currentId = useEditor((s) => s.board?.id);
  const currentName = useEditor((s) => s.board?.name);
  const bg = useEditor((s) => s.board?.background.color);
  const [boards, setBoards] = useState<BoardSummary[] | null>(null);
  const [query, setQuery] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const toast = (t: string) => useUI.getState().showToast(t);

  const refresh = useCallback(async () => {
    await flushAutosave();
    setBoards(await getRepository().listBoards());
  }, []);

  useEffect(() => {
    let alive = true;
    flushAutosave()
      .then(() => getRepository().listBoards())
      .then((list) => alive && setBoards(list));
    return () => {
      alive = false;
    };
  }, []);

  const shown = useMemo(() => {
    const list = (boards ?? []).map((b) => (b.id === currentId && currentName ? { ...b, name: currentName } : b));
    const q = query.trim().toLowerCase();
    return q ? list.filter((b) => b.name.toLowerCase().includes(q)) : list;
  }, [boards, query, currentId, currentName]);

  const open = async (id: string) => {
    if (id === currentId) return onNavigate();
    await flushAutosave();
    onNavigate();
    await leaveBoard();
    router.push(`/board/${id}`);
  };

  const create = async () => {
    const board = createEmptyBoard(`Board ${(boards?.length ?? 0) + 1}`);
    await getRepository().saveBoard(board);
    await open(board.id);
  };

  const rename = async (id: string, name: string) => {
    setRenaming(null);
    const clean = name.trim();
    if (!clean) return;
    if (id === currentId) {
      useEditor.getState().rename(clean);
    } else {
      const b = await getRepository().getBoard(id);
      if (b) await getRepository().saveBoard({ ...b, name: clean });
    }
    await refresh();
  };

  const duplicate = async (id: string) => {
    await flushAutosave();
    const b = await getRepository().getBoard(id);
    if (!b) return;
    const now = Date.now();
    await getRepository().saveBoard({ ...structuredClone(b), id: newId(), name: `${b.name} copy`, createdAt: now, updatedAt: now });
    await refresh();
    toast(`Duplicated “${b.name}”`);
  };

  const remove = async (id: string) => {
    setConfirmDelete(null);
    const name = shown.find((b) => b.id === id)?.name ?? "Board";
    await getRepository().deleteBoard(id);
    toast(`Deleted “${name}”`);
    if (id === currentId) {
      const rest = (boards ?? []).filter((b) => b.id !== id);
      onNavigate();
      await leaveBoard();
      router.push(rest.length ? `/board/${rest[0].id}` : "/");
      return;
    }
    await refresh();
  };

  return (
    <div className="flex flex-col gap-2">
      {(boards?.length ?? 0) > 6 && (
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search boards"
          aria-label="Search boards"
          className="rounded-[8px] border border-line bg-transparent px-2.5 py-1.5 text-[12px] outline-none placeholder:text-muted focus:border-fg/40"
        />
      )}

      <ul className="-mx-1 flex max-h-[min(52vh,420px)] flex-col gap-0.5 overflow-y-auto overflow-x-hidden" aria-label="Boards">
        {boards === null && <li className="px-2 py-3 text-[12px] text-muted">Loading…</li>}
        {boards !== null && !shown.length && <li className="px-2 py-3 text-[12px] text-muted">No boards match.</li>}
        {shown.map((b) => {
          const current = b.id === currentId;
          if (confirmDelete === b.id) {
            return (
              <li key={b.id} className="flex items-center gap-2 rounded-[8px] bg-fg/[0.05] px-2 py-2 text-[12px]">
                <span className="min-w-0 flex-1 truncate">Delete “{b.name}”? This can’t be undone.</span>
                <button type="button" className="rounded-[6px] px-2 py-1 hover:bg-fg/[0.07]" onClick={() => setConfirmDelete(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="rounded-[6px] bg-red-600 px-2 py-1 text-white hover:bg-red-700"
                  onClick={() => void remove(b.id)}
                >
                  Delete
                </button>
              </li>
            );
          }
          return (
            <li key={b.id} className="group/row relative flex items-center rounded-[8px] hover:bg-fg/[0.05] focus-within:bg-fg/[0.05]">
              <button
                type="button"
                onClick={() => void open(b.id)}
                aria-current={current ? "page" : undefined}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[8px] p-1.5 text-left"
              >
                <span
                  className="relative h-[34px] w-[50px] shrink-0 overflow-hidden rounded-[4px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]"
                  style={{ background: current ? bg : "#F2F2F2" }}
                >
                  {b.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.thumbnail} alt="" className="h-full w-full object-cover" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  {renaming?.id === b.id ? (
                    <input
                      autoFocus
                      value={renaming.value}
                      aria-label="Board name"
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setRenaming({ id: b.id, value: e.target.value })}
                      onBlur={() => void rename(b.id, renaming.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        if (e.key === "Escape") setRenaming(null);
                      }}
                      className="w-full rounded-[5px] border border-line bg-transparent px-1 py-0.5 text-[13px] outline-none focus:border-fg/40"
                    />
                  ) : (
                    <span className="block truncate text-[13px]">{b.name}</span>
                  )}
                  <span className="flex items-center gap-1.5 text-[11px] text-muted">
                    {current && <span className="h-1.5 w-1.5 rounded-full bg-fg" aria-hidden />}
                    {current ? "Current · " : ""}
                    {ago(b.updatedAt)}
                  </span>
                </span>
              </button>
              <span
                className={cx(
                  "flex shrink-0 items-center pr-1 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100",
                  renaming?.id === b.id && "hidden",
                )}
              >
                {(
                  [
                    ["Rename", <PenIcon key="r" size={15} />, () => setRenaming({ id: b.id, value: b.name })],
                    ["Duplicate", <DuplicateIcon key="d" size={15} />, () => void duplicate(b.id)],
                    ["Delete", <TrashIcon key="t" size={15} />, () => setConfirmDelete(b.id)],
                  ] as const
                ).map(([label, icon, fn]) => (
                  // Native titles here: custom tooltips would be clipped by the scrolling list.
                  <button
                    key={label}
                    type="button"
                    aria-label={`${label} ${b.name}`}
                    title={label}
                    onClick={fn}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-chrome-fg hover:bg-fg/[0.08] hover:text-fg"
                  >
                    {icon}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => void create()}
        className="flex items-center justify-center gap-1.5 rounded-[8px] bg-fg px-3 py-2 text-[12px] text-bg transition-opacity hover:opacity-85"
      >
        + New board
      </button>
    </div>
  );
}
