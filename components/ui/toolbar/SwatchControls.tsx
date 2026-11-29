"use client";

import { useContext } from "react";
import type { SwatchElement } from "@/lib/types";
import { LabelIcon } from "../icons";
import { ColorField, IconButton } from "../primitives";
import { ToolbarSide, useUpdateSelected } from "./shared";

export function SwatchControls({ els }: { els: SwatchElement[] }) {
  const update = useUpdateSelected();
  const side = useContext(ToolbarSide);
  const sw = els[0];
  return (
    <>
      <span className="flex items-center px-1.5">
        <ColorField value={sw.color} label="Swatch color" onChange={(color) => update({ color }, "swatch-color")} />
      </span>
      <IconButton
        label={sw.showLabel ? "Hide hex label" : "Show hex label"}
        tooltipSide={side === "top" ? "bottom" : "top"}
        active={sw.showLabel}
        onClick={() => update({ showLabel: !sw.showLabel })}
      >
        <LabelIcon />
      </IconButton>
    </>
  );
}
