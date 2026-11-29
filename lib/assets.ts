"use client";

import { useEffect, useState } from "react";
import { getRepository } from "@/lib/storage";

/** Longest side we keep for imported images; bigger files are downscaled. */
const MAX_SIDE = 3000;

const images = new Map<string, Promise<HTMLImageElement>>();
const ready = new Map<string, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = src;
  });
}

/** Loads an asset blob from the repository as a decoded image (cached). */
export function loadAssetImage(assetId: string): Promise<HTMLImageElement> {
  let p = images.get(assetId);
  if (!p) {
    p = getRepository()
      .getAsset(assetId)
      .then((blob) => {
        if (!blob) throw new Error(`Missing asset ${assetId}`);
        return loadImage(URL.createObjectURL(blob));
      })
      .then((img) => {
        ready.set(assetId, img);
        return img;
      });
    p.catch(() => images.delete(assetId));
    images.set(assetId, p);
  }
  return p;
}

export function useAssetImage(assetId: string | undefined): HTMLImageElement | undefined {
  const [loaded, setLoaded] = useState<{ id: string; img: HTMLImageElement } | null>(null);
  useEffect(() => {
    if (!assetId || ready.has(assetId)) return;
    let alive = true;
    loadAssetImage(assetId)
      .then((img) => alive && setLoaded({ id: assetId, img }))
      .catch((e) => console.warn(e));
    return () => {
      alive = false;
    };
  }, [assetId]);
  if (!assetId) return undefined;
  return ready.get(assetId) ?? (loaded?.id === assetId ? loaded.img : undefined);
}

export interface ImportedImage {
  assetId: string;
  width: number;
  height: number;
}

/** Stores an image blob (downscaled if huge) and primes the cache. */
export async function importImageBlob(blob: Blob): Promise<ImportedImage> {
  const url = URL.createObjectURL(blob);
  let img = await loadImage(url);
  let stored: Blob = blob;
  const w = img.naturalWidth || 800;
  const h = img.naturalHeight || 600;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  if (scale < 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const type = blob.type === "image/png" ? "image/png" : "image/jpeg";
    stored = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), type, 0.92),
    );
    URL.revokeObjectURL(url);
    img = await loadImage(URL.createObjectURL(stored));
  }
  const assetId = await getRepository().putAsset(stored);
  ready.set(assetId, img);
  images.set(assetId, Promise.resolve(img));
  return { assetId, width: img.naturalWidth || w, height: img.naturalHeight || h };
}

export function isProbablyUrl(text: string) {
  return /^https?:\/\/\S+$/i.test(text.trim());
}

/** Fetches an image by URL: directly if CORS allows, otherwise via our proxy route. */
export async function fetchImageBlob(url: string): Promise<Blob> {
  try {
    const res = await fetch(url, { mode: "cors" });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith("image/")) return blob;
    }
  } catch {
    // fall through to proxy
  }
  const res = await fetch(`/api/image-proxy?url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error((await res.text()) || "Could not load that image URL");
  return res.blob();
}
