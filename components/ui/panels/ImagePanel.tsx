"use client";

import { useRef, useState } from "react";
import { addImageBlobs, addImageFromUrl } from "@/stores/actions";
import { useUI } from "@/stores/uiStore";
import { UploadIcon } from "../icons";

export function ImagePanel() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const close = () => useUI.getState().setBarPanel(null);

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="flex items-center justify-center gap-2 rounded-[7px] bg-fg/[0.05] px-3 py-2.5 text-[12px] transition-colors hover:bg-fg/[0.08]"
      >
        <UploadIcon size={16} /> Upload from device
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) {
            close();
            void addImageBlobs(files);
          }
        }}
      />
      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!url.trim()) return;
          close();
          void addImageFromUrl(url);
          setUrl("");
        }}
      >
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste an image link"
          aria-label="Image URL"
          className="min-w-0 flex-1 rounded-[7px] border border-line bg-transparent px-2.5 py-2 text-[12px] outline-none placeholder:text-muted focus:border-fg/40"
        />
        <button type="submit" className="rounded-[7px] px-3 text-[12px] text-fg hover:bg-fg/[0.05]">
          Add
        </button>
      </form>
      <p className="text-[11px] leading-snug text-muted">You can also drop images onto the board or paste them with ⌘/Ctrl V.</p>
    </div>
  );
}
