import Dexie, { type EntityTable } from "dexie";
import type { Board, BoardSummary } from "@/lib/types";
import type { BoardRepository } from "./BoardRepository";
import { newId } from "@/lib/id";

interface AssetRow {
  id: string;
  blob: Blob;
  createdAt: number;
}

class MoodBoardDB extends Dexie {
  boards!: EntityTable<Board, "id">;
  assets!: EntityTable<AssetRow, "id">;

  constructor() {
    super("mood-board");
    this.version(1).stores({
      boards: "id, updatedAt, name",
      assets: "id, createdAt",
    });
  }
}

/** Collects every asset id a board references. */
export function assetIdsOf(board: Board): string[] {
  const ids: string[] = [];
  for (const el of board.elements) {
    if (el.type === "image") ids.push(el.assetId);
    if (el.type === "link" && el.thumbnailAssetId) ids.push(el.thumbnailAssetId);
  }
  return ids;
}

export class LocalBoardRepository implements BoardRepository {
  private db = new MoodBoardDB();

  async listBoards(): Promise<BoardSummary[]> {
    const boards = await this.db.boards.orderBy("updatedAt").reverse().toArray();
    return boards.map(({ id, name, updatedAt, thumbnail }) => ({ id, name, updatedAt, thumbnail }));
  }

  getBoard(id: string) {
    return this.db.boards.get(id);
  }

  async saveBoard(board: Board) {
    await this.db.boards.put(board);
  }

  async deleteBoard(id: string) {
    await this.db.transaction("rw", this.db.boards, this.db.assets, async () => {
      const board = await this.db.boards.get(id);
      await this.db.boards.delete(id);
      if (!board) return;
      // Assets can be shared between boards (duplicates), so only drop the
      // ones no other board still references.
      const stillUsed = new Set<string>();
      await this.db.boards.each((b) => assetIdsOf(b).forEach((a) => stillUsed.add(a)));
      const orphans = assetIdsOf(board).filter((a) => !stillUsed.has(a));
      await this.db.assets.bulkDelete(orphans);
    });
  }

  async putAsset(blob: Blob, id?: string) {
    const assetId = id ?? newId();
    await this.db.assets.put({ id: assetId, blob, createdAt: Date.now() });
    return assetId;
  }

  async getAsset(id: string) {
    return (await this.db.assets.get(id))?.blob;
  }
}
