import { useUI } from "@/stores/uiStore";

/** How long the current board takes to fade out before navigating away. */
export const LEAVE_MS = 220;

/** Fades the open board's content out, then resolves so the caller can navigate. */
export function leaveBoard(): Promise<void> {
  useUI.getState().setLeaving(true);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return new Promise((resolve) => setTimeout(resolve, reduced ? 0 : LEAVE_MS));
}
