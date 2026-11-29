"use client";

import type Konva from "konva";
import { memo, useEffect, useRef } from "react";
import { Image as KImage, Rect } from "react-konva";
import { useAssetImage } from "@/lib/assets";
import { useEditor } from "@/stores/editorStore";
import type { ImageElement } from "@/lib/types";
import { ElementGroup } from "./ElementGroup";

/**
 * Images draw their saved crop (or the whole picture) stretched to the element box:
 * corner handles keep the ratio, side handles stretch it. Cropping happens in ImageCropper.
 */
export const ImageNode = memo(function ImageNode({ el }: { el: ImageElement }) {
  const img = useAssetImage(el.assetId);
  const ref = useRef<Konva.Image>(null);
  const cropping = useEditor((s) => s.croppingId === el.id);
  const filtered = el.grayscale || el.blur > 0;

  // Filters need a cached bitmap; re-cache whenever something visual changes.
  useEffect(() => {
    const node = ref.current;
    if (!node || !img) return;
    if (filtered) {
      const ratio = Math.min(2, Math.max(1, img.naturalWidth / Math.max(1, el.width)));
      node.cache({ pixelRatio: ratio });
    } else {
      node.clearCache();
    }
    node.getLayer()?.batchDraw();
  }, [img, filtered, el.grayscale, el.blur, el.width, el.height, el.cornerRadius, el.crop]);

  const filters: string[] = [];
  if (el.grayscale) filters.push("grayscale(1)");
  if (el.blur > 0) filters.push(`blur(${el.blur}px)`);

  const onDblClick = () => {
    if (!el.locked && img) useEditor.getState().setCropping(el.id);
  };

  return (
    <ElementGroup el={el} onDblClick={onDblClick}>
      {img ? (
        <KImage
          ref={ref}
          name="content"
          image={img}
          width={el.width}
          height={el.height}
          crop={el.crop}
          cornerRadius={el.cornerRadius}
          filters={filters}
          visible={!cropping}
          perfectDrawEnabled={false}
        />
      ) : (
        <Rect name="content" width={el.width} height={el.height} fill="#EFEFEF" cornerRadius={el.cornerRadius} />
      )}
    </ElementGroup>
  );
});
