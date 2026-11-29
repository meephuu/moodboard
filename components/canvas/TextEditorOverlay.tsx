"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditor } from "@/stores/editorStore";
import { worldToScreen } from "@/lib/geometry";
import { fontCss } from "@/lib/textFonts";
import type { TextElement } from "@/lib/types";

/** Inline textarea laid exactly over a text element while it's being edited. */
export function TextEditorOverlay() {
  const el = useEditor((s) => {
    const id = s.editingTextId;
    const found = id ? s.board?.elements.find((e) => e.id === id) : undefined;
    return found?.type === "text" ? (found as TextElement) : null;
  });
  if (!el) return null;
  return <Editor key={el.id} el={el} />;
}

function Editor({ el }: { el: TextElement }) {
  const camera = useEditor((s) => s.camera);
  const ref = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(el.text);
  const done = useRef(false);
  const latest = useRef({ value, el });
  useEffect(() => {
    latest.current = { value, el };
  });

  const save = () => {
    if (done.current) return;
    done.current = true;
    const s = useEditor.getState();
    const { value: raw, el: cur } = latest.current;
    if (!s.board?.elements.some((e) => e.id === cur.id)) return; // deleted, or the board changed
    const text = raw.replace(/\s+$/, "");
    if (!text.trim()) s.removeElements([cur.id]);
    else if (text !== cur.text) s.updateElements([cur.id], { text });
    if (s.editingTextId === cur.id) s.setEditingText(null);
  };
  const commit = () => {
    latest.current = { value, el };
    save();
  };

  // Clicking the board or another element ends editing by clearing editingTextId, which
  // unmounts this textarea before it can blur. Save what was typed on the way out.
  // (Skipped when editing is still on: that's StrictMode's simulated unmount, not a real one.)
  useEffect(
    () => () => {
      if (useEditor.getState().editingTextId !== latest.current.el.id) save();
    },
    [],
  );

  useEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.focus();
    ta.select();
  }, []);

  useLayoutEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.style.height = "0px";
    ta.style.height = `${ta.scrollHeight}px`;
  }, [value, camera.scale, el.fontSize, el.width]);

  const p = worldToScreen(camera, el);
  const s = camera.scale;

  return (
    <textarea
      ref={ref}
      value={value}
      aria-label="Edit text"
      spellCheck={false}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
          e.preventDefault();
          ref.current?.blur();
        }
      }}
      className="fixed z-20 m-0 resize-none overflow-hidden border-0 bg-transparent p-0 outline-none"
      style={{
        left: p.x,
        top: p.y,
        width: el.width * s,
        transform: `rotate(${el.rotation}deg)`,
        transformOrigin: "top left",
        fontFamily: fontCss(el.fontKey),
        fontSize: el.fontSize * s,
        fontWeight: el.fontWeight,
        fontStyle: el.italic ? "italic" : "normal",
        letterSpacing: el.letterSpacing * s,
        lineHeight: el.lineHeight,
        color: el.color,
        opacity: el.opacity,
        textAlign: el.align,
        textTransform: el.uppercase ? "uppercase" : "none",
        whiteSpace: "pre-wrap",
        overflowWrap: "break-word",
        caretColor: el.color,
      }}
    />
  );
}
