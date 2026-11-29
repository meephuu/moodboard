"use client";

import { useEditor } from "./editorStore";
import { useUI } from "./uiStore";
import { screenToWorld } from "@/lib/geometry";
import { createImage, createPalette, createSwatch, createText } from "@/lib/elements";
import { fetchImageBlob, importImageBlob, isProbablyUrl, loadAssetImage } from "@/lib/assets";
import { extractPalette } from "@/lib/color";
import type { BoardElement, ImageElement, PaletteStyle } from "@/lib/types";
import { newId } from "@/lib/id";

/** World point at the centre of the screen, and world units per screen pixel. */
export function viewCenter() {
  const cam = useEditor.getState().camera;
  const { width, height } = useUI.getState().viewport;
  const c = screenToWorld(cam, { x: width / 2, y: height / 2 });
  return { ...c, unit: 1 / cam.scale };
}

const toast = (t: string) => useUI.getState().showToast(t);

export function addText(text?: string) {
  const { x, y, unit } = viewCenter();
  const el = createText(x, y, unit, text);
  useEditor.getState().addElements([el]);
  if (!text) useEditor.getState().setEditingText(el.id);
}

export function addSwatch() {
  const { x, y, unit } = viewCenter();
  useEditor.getState().addElements([createSwatch(x, y, unit)]);
}

export function addPalette(colors: string[], style: PaletteStyle, at?: { x: number; y: number }) {
  const { x, y, unit } = viewCenter();
  const p = createPalette(at?.x ?? x, at?.y ?? y, unit, colors, style);
  if (at) p.x = at.x;
  if (at) p.y = at.y;
  useEditor.getState().addElements([p]);
}

/** Imports image files; `at` is a world point (defaults to the view centre). */
export async function addImageBlobs(blobs: Blob[], at?: { x: number; y: number }) {
  const images = blobs.filter((b) => b.type.startsWith("image/"));
  if (!images.length) return;
  const { x, y, unit } = viewCenter();
  const els: BoardElement[] = [];
  for (const [i, blob] of images.entries()) {
    try {
      const asset = await importImageBlob(blob);
      const off = i * 24 * unit;
      els.push(createImage((at?.x ?? x) + off, (at?.y ?? y) + off, unit, asset));
    } catch (e) {
      console.error(e);
      toast("Couldn't read that image");
    }
  }
  useEditor.getState().addElements(els);
}

export async function addImageFromUrl(url: string, at?: { x: number; y: number }) {
  if (!isProbablyUrl(url)) {
    toast("That doesn't look like a link");
    return;
  }
  toast("Fetching image…");
  try {
    const blob = await fetchImageBlob(url.trim());
    await addImageBlobs([blob], at);
  } catch (e) {
    toast(e instanceof Error ? e.message : "Couldn't load that image");
  }
}

export async function extractFromImage(el: ImageElement, count: number): Promise<string[]> {
  const img = await loadAssetImage(el.assetId);
  return extractPalette(img, img.naturalWidth, img.naturalHeight, count);
}

/** Places a palette extracted from an image just to the right of it. */
export async function addPaletteFromImage(el: ImageElement, count: number, style: PaletteStyle = "rectangles") {
  const colors = await extractFromImage(el, count);
  if (!colors.length) return;
  const unit = 1 / useEditor.getState().camera.scale;
  const p = createPalette(0, 0, unit, colors, style);
  p.x = el.x + el.width + 32 * unit;
  p.y = el.y + el.height - p.height;
  useEditor.getState().addElements([p]);
}

// ── Clipboard ──────────────────────────────────────────────────────────────

const MARKER = "moodboard/elements:";
let internalClipboard: BoardElement[] = [];
let pasteCount = 0;

export function copySelection() {
  const s = useEditor.getState();
  const ids = new Set(s.selectedIds);
  internalClipboard = structuredClone(s.board?.elements.filter((e) => ids.has(e.id)) ?? []);
  pasteCount = 0;
  if (!internalClipboard.length) return false;
  const token = `${MARKER}${internalClipboard.map((e) => e.id).join(",")}`;
  navigator.clipboard?.writeText(token).catch(() => {});
  return true;
}

export function pasteInternal() {
  if (!internalClipboard.length) return;
  pasteCount++;
  const off = (24 * pasteCount) / useEditor.getState().camera.scale;
  const copies = internalClipboard.map((el) => ({ ...structuredClone(el), id: newId(), x: el.x + off, y: el.y + off }));
  useEditor.getState().addElements(copies);
}

/** Handles a paste event's data: our own elements, image files, image URLs, or plain text. */
export async function handlePasteData(data: DataTransfer) {
  const text = data.getData("text/plain");
  if (text.startsWith(MARKER)) {
    pasteInternal();
    return;
  }
  const files = [...data.files].filter((f) => f.type.startsWith("image/"));
  if (files.length) {
    await addImageBlobs(files);
    return;
  }
  if (text && isProbablyUrl(text)) {
    await addImageFromUrl(text);
    return;
  }
  if (text.trim()) addText(text.trim());
}
