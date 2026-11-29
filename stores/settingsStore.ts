"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

export type ThemePref = "auto" | "light" | "dark";

interface SettingsState {
  /** Interface (glass chrome) tone. "auto" follows the board colour. */
  theme: ThemePref;
  /** Snap to other elements' edges/centres while dragging. */
  snap: boolean;
  setTheme(t: ThemePref): void;
  setSnap(v: boolean): void;
}

/** localStorage can throw (private mode, blocked storage) — fall back to memory. */
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      // ignore
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  },
};

/** Per-device preferences. Board content lives in IndexedDB, not here. */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: "auto",
      snap: true,
      setTheme: (theme) => set({ theme }),
      setSnap: (snap) => set({ snap }),
    }),
    { name: "mood-board-settings", storage: createJSONStorage(() => safeStorage) },
  ),
);
