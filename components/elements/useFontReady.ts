"use client";

import { useEffect, useState } from "react";
import { ensureFont } from "@/lib/textFonts";

/**
 * Returns a key that changes once the font face is loaded. Use it as a React
 * `key` on Konva Text so the node re-measures with the real font.
 */
export function useFontReady(fontKey: string, weight: number, italic: boolean): string {
  const id = `${fontKey}|${weight}|${italic}`;
  const [loaded, setLoaded] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    ensureFont(fontKey, weight, italic).then(() => alive && setLoaded(id));
    return () => {
      alive = false;
    };
  }, [fontKey, weight, italic, id]);
  return loaded === id ? `${id}|ok` : `${id}|wait`;
}
