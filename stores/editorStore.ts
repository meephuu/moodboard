"use client";

import { create } from "zustand";
import type { Board, BoardBackground, BoardElement } from "@/lib/types";
import type { Camera } from "@/lib/geometry";
import { type ElementPatch, withPaletteSize } from "@/lib/elements";
import { newId } from "@/lib/id";

interface Snapshot {
  elements: BoardElement[];
  background: BoardBackground;
}

interface UpdateOpts {
  /** false = don't push an undo step (caller already did via `checkpoint`). */
  record?: boolean;
  /** Consecutive updates with the same key within a short window share one undo step. */
  coalesce?: string;
}

export type SaveState = "idle" | "saving" | "saved" | "error";

interface EditorState {
  board: Board | null;
  selectedIds: string[];
  editingTextId: string | null;
  /** Image currently in crop mode (see ImageCropper). */
  croppingId: string | null;
  camera: Camera;
  /** True while dragging / transforming / panning — hides the floating toolbar. */
  interacting: boolean;
  saveState: SaveState;
  past: Snapshot[];
  future: Snapshot[];
  lastCoalesce: { key: string; t: number } | null;

  load(board: Board): void;
  setCamera(cam: Camera): void;
  setInteracting(v: boolean): void;
  setSaveState(s: SaveState): void;

  select(ids: string[]): void;
  toggleSelect(id: string): void;
  setEditingText(id: string | null): void;
  setCropping(id: string | null): void;

  checkpoint(coalesce?: string): void;
  undo(): void;
  redo(): void;

  addElements(els: BoardElement[], opts?: { select?: boolean }): void;
  updateElements(
    ids: string[],
    patch: ElementPatch | ((el: BoardElement) => ElementPatch),
    opts?: UpdateOpts,
  ): void;
  removeElements(ids: string[], opts?: UpdateOpts): void;
  duplicate(ids: string[], offset: number): void;
  reorder(ids: string[], where: "forward" | "backward" | "front" | "back"): void;
  setBackground(patch: Partial<BoardBackground>, opts?: UpdateOpts): void;
  rename(name: string): void;
}

const HISTORY_LIMIT = 200;
const COALESCE_MS = 800;

const sorted = (els: BoardElement[]) => [...els].sort((a, b) => a.zIndex - b.zIndex);
const renumber = (els: BoardElement[]) =>
  els.map((el, i) => (el.zIndex === i ? el : ({ ...el, zIndex: i } as BoardElement)));

export const useEditor = create<EditorState>()((set, get) => {
  const snap = (): Snapshot | null => {
    const b = get().board;
    return b ? { elements: b.elements, background: b.background } : null;
  };

  /** Pushes an undo step unless we're coalescing with the previous one. */
  const record = (opts?: UpdateOpts) => {
    if (opts?.record === false) return;
    get().checkpoint(opts?.coalesce);
  };

  const patchBoard = (fn: (b: Board) => Partial<Board>) => {
    const b = get().board;
    if (!b) return;
    set({ board: { ...b, ...fn(b), updatedAt: Date.now() } });
  };

  return {
    board: null,
    selectedIds: [],
    editingTextId: null,
    croppingId: null,
    camera: { x: 0, y: 0, scale: 1 },
    interacting: false,
    saveState: "idle",
    past: [],
    future: [],
    lastCoalesce: null,

    load(board) {
      set({
        board: { ...board, elements: renumber(sorted(board.elements)) },
        selectedIds: [],
        editingTextId: null,
        croppingId: null,
        past: [],
        future: [],
        lastCoalesce: null,
        saveState: "saved",
      });
    },
    setCamera: (camera) => set({ camera }),
    setInteracting: (interacting) => set({ interacting }),
    setSaveState: (saveState) => set({ saveState }),

    select: (ids) => set({ selectedIds: ids }),
    toggleSelect(id) {
      const ids = get().selectedIds;
      set({ selectedIds: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
    },
    setEditingText: (editingTextId) => set({ editingTextId }),
    setCropping: (croppingId) => set(croppingId ? { croppingId, selectedIds: [croppingId], editingTextId: null } : { croppingId }),

    checkpoint(coalesce) {
      const s = snap();
      if (!s) return;
      const now = Date.now();
      const last = get().lastCoalesce;
      if (coalesce && last && last.key === coalesce && now - last.t < COALESCE_MS) {
        set({ lastCoalesce: { key: coalesce, t: now } });
        return;
      }
      set({
        past: [...get().past, s].slice(-HISTORY_LIMIT),
        future: [],
        lastCoalesce: coalesce ? { key: coalesce, t: now } : null,
      });
    },
    undo() {
      const { past, future, board } = get();
      const prev = past[past.length - 1];
      const cur = snap();
      if (!prev || !cur || !board) return;
      const ids = new Set(prev.elements.map((e) => e.id));
      set({
        past: past.slice(0, -1),
        future: [cur, ...future],
        board: { ...board, ...prev, updatedAt: Date.now() },
        selectedIds: get().selectedIds.filter((id) => ids.has(id)),
        editingTextId: null,
        croppingId: null,
        lastCoalesce: null,
      });
    },
    redo() {
      const { past, future, board } = get();
      const next = future[0];
      const cur = snap();
      if (!next || !cur || !board) return;
      const ids = new Set(next.elements.map((e) => e.id));
      set({
        past: [...past, cur],
        future: future.slice(1),
        board: { ...board, ...next, updatedAt: Date.now() },
        selectedIds: get().selectedIds.filter((id) => ids.has(id)),
        editingTextId: null,
        croppingId: null,
        lastCoalesce: null,
      });
    },

    addElements(els, opts) {
      if (!els.length) return;
      record();
      patchBoard((b) => {
        const top = b.elements.length;
        return { elements: [...b.elements, ...els.map((el, i) => ({ ...el, zIndex: top + i }) as BoardElement)] };
      });
      if (opts?.select !== false) set({ selectedIds: els.map((e) => e.id) });
    },
    updateElements(ids, patch, opts) {
      if (!ids.length) return;
      record(opts);
      const set_ = new Set(ids);
      patchBoard((b) => ({
        elements: b.elements.map((el) => {
          if (!set_.has(el.id)) return el;
          const p = typeof patch === "function" ? patch(el) : patch;
          const next = { ...el, ...p } as BoardElement;
          return next.type === "palette" ? withPaletteSize(next) : next;
        }),
      }));
    },
    removeElements(ids, opts) {
      if (!ids.length) return;
      record(opts);
      const set_ = new Set(ids);
      patchBoard((b) => ({ elements: renumber(b.elements.filter((el) => !set_.has(el.id))) }));
      set({
        selectedIds: get().selectedIds.filter((id) => !set_.has(id)),
        editingTextId: set_.has(get().editingTextId ?? "") ? null : get().editingTextId,
      });
    },
    duplicate(ids, offset) {
      const b = get().board;
      if (!b) return;
      const set_ = new Set(ids);
      const copies = b.elements
        .filter((el) => set_.has(el.id))
        .map((el) => ({ ...structuredClone(el), id: newId(), x: el.x + offset, y: el.y + offset, locked: false }));
      get().addElements(copies);
    },
    reorder(ids, where) {
      const b = get().board;
      if (!b || !ids.length) return;
      record();
      const set_ = new Set(ids);
      let els = [...b.elements];
      if (where === "front") els = [...els.filter((e) => !set_.has(e.id)), ...els.filter((e) => set_.has(e.id))];
      else if (where === "back") els = [...els.filter((e) => set_.has(e.id)), ...els.filter((e) => !set_.has(e.id))];
      else if (where === "forward") {
        for (let i = els.length - 2; i >= 0; i--) {
          if (set_.has(els[i].id) && !set_.has(els[i + 1].id)) [els[i], els[i + 1]] = [els[i + 1], els[i]];
        }
      } else {
        for (let i = 1; i < els.length; i++) {
          if (set_.has(els[i].id) && !set_.has(els[i - 1].id)) [els[i], els[i - 1]] = [els[i - 1], els[i]];
        }
      }
      patchBoard(() => ({ elements: renumber(els) }));
    },
    setBackground(patch, opts) {
      record(opts);
      patchBoard((b) => ({ background: { ...b.background, ...patch } }));
    },
    rename(name) {
      patchBoard(() => ({ name }));
    },
  };
});

export const selectedElements = (s: EditorState) => {
  if (!s.board || !s.selectedIds.length) return [];
  const ids = new Set(s.selectedIds);
  return s.board.elements.filter((el) => ids.has(el.id));
};
