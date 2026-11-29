"use client";

import { useRef, useState, type ReactNode } from "react";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { useSettings, type ThemePref } from "@/stores/settingsStore";
import { useAuth } from "@/lib/auth";
import { downloadBlob, exportBackup, exportPng, importBackup } from "@/lib/export";
import { Segmented, Toggle } from "../primitives";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-[11px] text-muted">{title}</h3>
      {children}
    </section>
  );
}

const rowBtn =
  "flex w-full items-center justify-between rounded-[7px] px-2 py-1.5 text-left text-[12px] transition-colors hover:bg-fg/[0.06] disabled:opacity-40";

export function SettingsView({ onOpen }: { onOpen: (view: "shortcuts" | "about") => void }) {
  const auth = useAuth();
  const dotGrid = useEditor((s) => s.board?.background.dotGrid ?? false);
  const theme = useSettings((s) => s.theme);
  const snap = useSettings((s) => s.snap);
  const [busy, setBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = (t: string) => useUI.getState().showToast(t);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex max-h-[min(60vh,520px)] flex-col gap-4 overflow-y-auto pr-0.5">
      <Section title="Account">
        <div className="flex items-center gap-2.5 px-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fg/[0.08] text-[12px] text-muted">
            {auth.user?.name?.[0]?.toUpperCase() ?? "·"}
          </span>
          <span className="min-w-0 flex-1 text-[12px]">
            {auth.user ? auth.user.name : <span className="text-muted">Saved on this device only</span>}
          </span>
          <button
            type="button"
            disabled={auth.status === "unavailable"}
            onClick={() => void (auth.user ? auth.signOut?.() : auth.signIn?.())}
            className="rounded-full border border-line px-2.5 py-1 text-[11px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {auth.status === "unavailable" ? "Log in (coming soon)" : auth.user ? "Log out" : "Log in"}
          </button>
        </div>
      </Section>

      <Section title="Export">
        <button type="button" className={rowBtn} disabled={!!busy} onClick={() => void run("png-all", () => exportPng("all"))}>
          <span>PNG — whole board</span>
          <span className="text-muted">{busy === "png-all" ? "…" : ".png"}</span>
        </button>
        <button type="button" className={rowBtn} disabled={!!busy} onClick={() => void run("png-view", () => exportPng("visible"))}>
          <span>PNG — visible area</span>
          <span className="text-muted">{busy === "png-view" ? "…" : ".png"}</span>
        </button>
      </Section>

      <Section title="Backup">
        <button
          type="button"
          className={rowBtn}
          disabled={!!busy}
          onClick={() =>
            void run("backup", async () => {
              const { blob, boards } = await exportBackup();
              const date = new Date().toISOString().slice(0, 10);
              downloadBlob(blob, `mood-board-backup-${date}.json`);
              toast(`Exported ${boards} board${boards === 1 ? "" : "s"}`);
            })
          }
        >
          <span>Export all boards</span>
          <span className="text-muted">{busy === "backup" ? "…" : ".json"}</span>
        </button>
        <button type="button" className={rowBtn} disabled={!!busy} onClick={() => fileRef.current?.click()}>
          <span>Import backup…</span>
          <span className="text-muted">{busy === "import" ? "…" : ".json"}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file)
              void run("import", async () => {
                const n = await importBackup(file);
                toast(`Imported ${n} board${n === 1 ? "" : "s"} — find them under Boards`);
              });
          }}
        />
      </Section>

      <Section title="Canvas">
        <div className="px-2">
          <Toggle label="Dot grid" checked={dotGrid} onChange={(v) => useEditor.getState().setBackground({ dotGrid: v })} />
          <Toggle label="Snap to other elements" checked={snap} onChange={(v) => useSettings.getState().setSnap(v)} />
        </div>
      </Section>

      <Section title="Interface">
        <Segmented<ThemePref>
          label="Interface theme"
          value={theme}
          onChange={(t) => useSettings.getState().setTheme(t)}
          options={[
            { value: "auto", label: "Auto", title: "Follow the board colour" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
      </Section>

      <div className="-mx-0.5 flex flex-col border-t border-line pt-2">
        <button type="button" className={rowBtn} onClick={() => onOpen("shortcuts")}>
          <span>Keyboard shortcuts</span>
          <span className="text-muted">→</span>
        </button>
        <button type="button" className={rowBtn} onClick={() => onOpen("about")}>
          <span>About</span>
          <span className="text-muted">→</span>
        </button>
      </div>
    </div>
  );
}
