import type { Board, BoardSummary } from "@/lib/types";

/**
 * All persistence goes through this interface. UI code never talks to Dexie
 * directly, so a `SupabaseBoardRepository` can replace the local one later.
 */
export interface BoardRepository {
  /** Lightweight list, most recently updated first. */
  listBoards(): Promise<BoardSummary[]>;
  getBoard(id: string): Promise<Board | undefined>;
  saveBoard(board: Board): Promise<void>;
  deleteBoard(id: string): Promise<void>;
  /** Stores a binary asset and returns its id. Pass `id` to overwrite / restore. */
  putAsset(blob: Blob, id?: string): Promise<string>;
  getAsset(id: string): Promise<Blob | undefined>;
}
