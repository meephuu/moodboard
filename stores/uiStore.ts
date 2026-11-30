"use client";

import { create } from "zustand";

export type BarPanel = "image" | "palette" | "background" | null;
export type DrawTool = "pen" | "marker" | "eraser";

interface UIState {
  barOpen: boolean;
  barPanel: BarPanel;
  toast: { id: number; text: string } | null;
  spaceDown: boolean;
  viewport: { width: number; height: number };

  drawMode: boolean;
  drawTool: DrawTool;
  drawColor: string;
  /** Screen-pixel sizes per tool. */
  drawSizes: Record<DrawTool, number>;
  /** Once a stylus is seen, fingers pan instead of drawing (palm-friendly on iPad). */
  penSeen: boolean;
  /** Alignment guides shown while snapping (world coords). */
  guides: { x: number[]; y: number[] } | null;
  /** True while the open board fades out before navigating to another page. */
  leaving: boolean;
  setLeaving(v: boolean): void;
  setGuides(g: { x: number[]; y: number[] } | null): void;

  setDrawMode(v: boolean): void;
  setDrawTool(t: DrawTool): void;
  setDrawColor(c: string): void;
  setDrawSize(t: DrawTool, size: number): void;
  setPenSeen(): void;
  setBarOpen(v: boolean): void;
  setBarPanel(p: BarPanel): void;
  showToast(text: string): void;
  setSpaceDown(v: boolean): void;
  setViewport(v: { width: number; height: number }): void;
}

let toastId = 0;

export const useUI = create<UIState>()((set) => ({
  barOpen: false,
  barPanel: null,
  toast: null,
  spaceDown: false,
  viewport: { width: 1280, height: 800 },

  drawMode: false,
  drawTool: "pen",
  drawColor: "#0A0A0A",
  drawSizes: { pen: 5, marker: 22, eraser: 28 },
  penSeen: false,
  guides: null,
  leaving: false,
  setLeaving: (leaving) => set({ leaving }),
  setGuides: (guides) => set({ guides }),

  setDrawMode: (drawMode) => set(drawMode ? { drawMode, barOpen: false, barPanel: null } : { drawMode }),
  setDrawTool: (drawTool) => set({ drawTool }),
  setDrawColor: (drawColor) => set((s) => ({ drawColor, drawTool: s.drawTool === "eraser" ? "pen" : s.drawTool })),
  setDrawSize: (t, size) => set((s) => ({ drawSizes: { ...s.drawSizes, [t]: size } })),
  setPenSeen: () => set((s) => (s.penSeen ? s : { penSeen: true })),

  setBarOpen: (barOpen) => set(barOpen ? { barOpen } : { barOpen, barPanel: null }),
  setBarPanel: (barPanel) => set({ barPanel }),
  showToast: (text) => set({ toast: { id: ++toastId, text } }),
  setSpaceDown: (spaceDown) => set({ spaceDown }),
  setViewport: (viewport) => set({ viewport }),
}));
