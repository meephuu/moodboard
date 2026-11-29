"use client";

import type Konva from "konva";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { boundsOf, screenToWorld, type Rect } from "@/lib/geometry";
import { getRepository } from "@/lib/storage";
import { assetIdsOf } from "@/lib/storage/LocalBoardRepository";
import type { Board } from "@/lib/types";
import { newId } from "@/lib/id";

/** The live Konva stage, registered by BoardCanvas. */
export const stageHandle: { current: Konva.Stage | null } = { current: null };

const MAX_EXPORT_SIDE = 8000;

/**
 * Renders the board's content layer (no selection UI) onto a canvas with the board
 * colour behind it. `region: "all"` = every element, `"visible"` = what's on screen.
 */
export function renderBoard(opts: { region: "all" | "visible"; maxSide?: number; scale?: number }): HTMLCanvasElement | null {
  const stage = stageHandle.current;
  const { board, camera } = useEditor.getState();
  const layer = stage?.findOne<Konva.Layer>(".content");
  if (!stage || !board || !layer) return null;

  let world: Rect | null;
  if (opts.region === "visible") {
    const vp = useUI.getState().viewport;
    const a = screenToWorld(camera, { x: 0, y: 0 });
    const b = screenToWorld(camera, { x: vp.width, y: vp.height });
    world = { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
  } else {
    const b = boundsOf(board.elements);
    if (!b) return null;
    const pad = Math.max(b.width, b.height) * 0.06;
    world = { x: b.x - pad, y: b.y - pad, width: b.width + pad * 2, height: b.height + pad * 2 };
  }

  // Output pixels per world unit.
  let k = opts.scale ?? (opts.region === "visible" ? camera.scale * 2 : 2);
  if (opts.maxSide) k = Math.min(k, opts.maxSide / Math.max(world.width, world.height));
  k = Math.min(k, MAX_EXPORT_SIDE / Math.max(world.width, world.height));

  const layerCanvas = layer.toCanvas({
    x: world.x * camera.scale + camera.x,
    y: world.y * camera.scale + camera.y,
    width: world.width * camera.scale,
    height: world.height * camera.scale,
    pixelRatio: k / camera.scale,
  });
  const out = document.createElement("canvas");
  out.width = layerCanvas.width;
  out.height = layerCanvas.height;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = board.background.color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(layerCanvas, 0, 0);
  return out;
}

/** Small JPEG preview for the boards list (undefined for an empty board). */
export function makeThumbnail(): string | undefined {
  try {
    return renderBoard({ region: "all", maxSide: 320 })?.toDataURL("image/jpeg", 0.82);
  } catch (e) {
    console.warn("thumbnail failed", e);
    return undefined;
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "board";

export async function exportPng(region: "all" | "visible") {
  const canvas = renderBoard({ region });
  if (!canvas) throw new Error("Nothing to export yet");
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) throw new Error("Export failed");
  const name = useEditor.getState().board?.name ?? "board";
  downloadBlob(blob, `${slug(name)}${region === "visible" ? "-view" : ""}.png`);
}

// ── Backup ────────────────────────────────────────────────────────────────

interface BackupFile {
  app: "mood-board";
  version: 1;
  exportedAt: string;
  boards: Board[];
  /** assetId → data URL */
  assets: Record<string, string>;
}

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** Every board plus every image they use, as one JSON blob. */
export async function exportBackup(): Promise<{ blob: Blob; boards: number }> {
  const repo = getRepository();
  const summaries = await repo.listBoards();
  const boards = (await Promise.all(summaries.map((s) => repo.getBoard(s.id)))).filter(Boolean) as Board[];
  const assets: Record<string, string> = {};
  for (const id of new Set(boards.flatMap(assetIdsOf))) {
    const blob = await repo.getAsset(id);
    if (blob) assets[id] = await blobToDataUrl(blob);
  }
  const file: BackupFile = { app: "mood-board", version: 1, exportedAt: new Date().toISOString(), boards, assets };
  return { blob: new Blob([JSON.stringify(file)], { type: "application/json" }), boards: boards.length };
}

/** Restores a backup. Boards whose id already exists are imported as copies. */
export async function importBackup(file: File): Promise<number> {
  let data: BackupFile;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("That file isn't valid JSON");
  }
  if (data?.app !== "mood-board" || !Array.isArray(data.boards) || typeof data.assets !== "object") {
    throw new Error("That isn't a Mood Board backup");
  }
  const repo = getRepository();
  for (const [id, url] of Object.entries(data.assets)) {
    if (await repo.getAsset(id)) continue;
    const blob = await (await fetch(url)).blob();
    await repo.putAsset(blob, id);
  }
  for (const b of data.boards) {
    if (!b?.id || !Array.isArray(b.elements)) continue;
    const clash = await repo.getBoard(b.id);
    await repo.saveBoard(clash ? { ...b, id: newId(), name: `${b.name} (imported)` } : b);
  }
  return data.boards.length;
}
