"use client";

import { useContext } from "react";
import { useEditor } from "@/stores/editorStore";
import type { BoardElement } from "@/lib/types";
import { DuplicateIcon, LayersIcon, LockIcon, OpacityIcon, TrashIcon, UnlockIcon } from "../icons";
import { IconButton, Slider } from "../primitives";
import { PopoverButton, ToolbarSide, useUpdateSelected } from "./shared";

export function CommonControls({ els }: { els: BoardElement[] }) {
  const update = useUpdateSelected();
  const side = useContext(ToolbarSide);
  const tip = side === "top" ? "bottom" : "top";
  const ids = els.map((e) => e.id);
  const allLocked = els.every((e) => e.locked);
  const opacity = els[0].opacity;
  const s = useEditor.getState;

  const layerBtn = (label: string, where: "forward" | "backward" | "front" | "back") => (
    <button
      type="button"
      onClick={() => s().reorder(ids, where)}
      className="rounded-[6px] px-2 py-1.5 text-left text-[12px] hover:bg-fg/[0.05]"
    >
      {label}
    </button>
  );

  return (
    <>
      <PopoverButton label="Opacity" icon={<OpacityIcon />} width={180}>
        <Slider
          label="Opacity"
          value={Math.round(opacity * 100)}
          min={0}
          max={100}
          format={(v) => `${v}%`}
          onChange={(v) => update({ opacity: v / 100 }, "opacity")}
        />
      </PopoverButton>
      <PopoverButton label="Arrange" icon={<LayersIcon />} width={150}>
        <div className="-m-1 flex flex-col">
          {layerBtn("Bring to front", "front")}
          {layerBtn("Bring forward", "forward")}
          {layerBtn("Send backward", "backward")}
          {layerBtn("Send to back", "back")}
        </div>
      </PopoverButton>
      <IconButton label="Duplicate  ⌘D" tooltipSide={tip} onClick={() => s().duplicate(ids, 24 / s().camera.scale)}>
        <DuplicateIcon />
      </IconButton>
      <IconButton
        label={allLocked ? "Unlock" : "Lock"}
        tooltipSide={tip}
        active={allLocked}
        onClick={() => update({ locked: !allLocked })}
      >
        {allLocked ? <LockIcon /> : <UnlockIcon />}
      </IconButton>
      <IconButton
        label="Delete"
        tooltipSide={tip}
        disabled={allLocked}
        onClick={() => s().removeElements(els.filter((e) => !e.locked).map((e) => e.id))}
      >
        <TrashIcon />
      </IconButton>
    </>
  );
}
