import type { BoardRepository } from "./BoardRepository";
import { LocalBoardRepository } from "./LocalBoardRepository";
import type { Board } from "@/lib/types";
import { newId } from "@/lib/id";

export type { BoardRepository };

let repo: BoardRepository | null = null;

/** Client-only. Swap the implementation here to move to Supabase. */
export function getRepository(): BoardRepository {
  if (typeof window === "undefined") throw new Error("BoardRepository is client-only");
  repo ??= new LocalBoardRepository();
  return repo;
}

export function createEmptyBoard(name = "Untitled board"): Board {
  const now = Date.now();
  return {
    id: newId(),
    name,
    background: { color: "#FFFFFF", texture: "none", dotGrid: false },
    elements: [],
    createdAt: now,
    updatedAt: now,
  };
}
