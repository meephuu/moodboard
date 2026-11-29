"use client";

import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { useEffect, useRef, useState } from "react";
import { Group, Image as KImage, Rect, Transformer } from "react-konva";
import { useEditor } from "@/stores/editorStore";
import { useAssetImage } from "@/lib/assets";
import type { ImageElement } from "@/lib/types";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Lets the toolbar and keyboard shortcuts finish or cancel the active crop. */
export const cropController = {
  apply: () => {},
  cancel: () => {},
  reset: () => {},
};

const MIN = 8;

/**
 * Canva-style crop. Everything is in the element's local (rotated) space:
 * the full image is drawn dimmed, the kept area bright, and the crop frame
 * can be resized/moved while the image can be dragged underneath it.
 */
export function ImageCropper() {
  const el = useEditor((s) => {
    const found = s.croppingId ? s.board?.elements.find((e) => e.id === s.croppingId) : undefined;
    return found?.type === "image" ? (found as ImageElement) : null;
  });
  if (!el) return null;
  return <Cropper key={el.id} el={el} />;
}

function Cropper({ el }: { el: ImageElement }) {
  const img = useAssetImage(el.assetId);
  const scale = useEditor((s) => s.camera.scale);
  const natW = img?.naturalWidth || el.naturalWidth;
  const natH = img?.naturalHeight || el.naturalHeight;
  const c = el.crop ?? { x: 0, y: 0, width: natW, height: natH };
  // Display scale of source pixels (kept constant while cropping).
  const sx = el.width / c.width;
  const sy = el.height / c.height;

  const [image, setImage] = useState<Box>({ x: -c.x * sx, y: -c.y * sy, width: natW * sx, height: natH * sy });
  const [frame, setFrame] = useState<Box>({ x: 0, y: 0, width: el.width, height: el.height });
  const frameRef = useRef<Konva.Rect>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const state = useRef({ image, frame });
  useEffect(() => {
    state.current = { image, frame };
  });

  useEffect(() => {
    if (trRef.current && frameRef.current) trRef.current.nodes([frameRef.current]);
  }, []);

  useEffect(() => {
    const finish = () => useEditor.getState().setCropping(null);
    cropController.apply = () => {
      const { image: im, frame: f } = state.current;
      const k = { x: im.width / natW, y: im.height / natH };
      const rad = (el.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      useEditor.getState().updateElements([el.id], {
        x: el.x + f.x * cos - f.y * sin,
        y: el.y + f.x * sin + f.y * cos,
        width: f.width,
        height: f.height,
        crop: { x: (f.x - im.x) / k.x, y: (f.y - im.y) / k.y, width: f.width / k.x, height: f.height / k.y },
      });
      finish();
    };
    cropController.cancel = finish;
    cropController.reset = () => setFrame({ ...state.current.image });
    return () => {
      cropController.apply = () => {};
      cropController.cancel = () => {};
      cropController.reset = () => {};
    };
  }, [el, natW, natH]);

  /** Keep the frame inside the image. */
  const clampFrame = (f: Box, im: Box): Box => {
    const width = Math.min(Math.max(MIN, f.width), im.width);
    const height = Math.min(Math.max(MIN, f.height), im.height);
    return {
      width,
      height,
      x: Math.min(Math.max(f.x, im.x), im.x + im.width - width),
      y: Math.min(Math.max(f.y, im.y), im.y + im.height - height),
    };
  };

  const onFrameDrag = (e: KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    const n = e.target;
    const next = clampFrame({ ...frame, x: n.x(), y: n.y() }, image);
    n.position({ x: next.x, y: next.y });
    setFrame(next);
  };

  const onFrameTransform = () => {
    const n = frameRef.current;
    if (!n) return;
    const raw = { x: n.x(), y: n.y(), width: n.width() * n.scaleX(), height: n.height() * n.scaleY() };
    n.scale({ x: 1, y: 1 });
    // Clip each edge to the image rather than sliding the box.
    const left = Math.max(raw.x, image.x);
    const top = Math.max(raw.y, image.y);
    const right = Math.min(raw.x + raw.width, image.x + image.width);
    const bottom = Math.min(raw.y + raw.height, image.y + image.height);
    const next = { x: left, y: top, width: Math.max(MIN, right - left), height: Math.max(MIN, bottom - top) };
    n.setAttrs(next);
    setFrame(next);
  };

  /** Dragging the photo slides it under the frame (it must keep covering the frame). */
  const onImageDrag = (e: KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    const n = e.target;
    const x = Math.min(frame.x, Math.max(frame.x + frame.width - image.width, n.x()));
    const y = Math.min(frame.y, Math.max(frame.y + frame.height - image.height, n.y()));
    n.position({ x, y });
    setImage({ ...image, x, y });
  };

  if (!img) return null;
  const px = 1 / scale;

  return (
    <>
      <Group x={el.x} y={el.y} rotation={el.rotation}>
        {/* full image under a dark wash — drag to reposition under the frame */}
        <KImage
          image={img}
          {...image}
          draggable
          onDragMove={onImageDrag}
          onDragStart={(e) => (e.cancelBubble = true)}
          onDragEnd={(e) => (e.cancelBubble = true)}
          onMouseEnter={(e) => {
            const ct = e.target.getStage()?.container();
            if (ct) ct.style.cursor = "grab";
          }}
          onMouseLeave={(e) => {
            const ct = e.target.getStage()?.container();
            if (ct) ct.style.cursor = "";
          }}
        />
        <Rect {...image} fill="#000" opacity={0.5} listening={false} />
        {/* kept area at full strength */}
        <Group clipX={frame.x} clipY={frame.y} clipWidth={frame.width} clipHeight={frame.height} listening={false}>
          <KImage image={img} {...image} />
        </Group>
        {/* rule-of-thirds guides */}
        {[1, 2].map((i) => (
          <Group key={i} listening={false} opacity={0.5}>
            <Rect x={frame.x + (frame.width * i) / 3} y={frame.y} width={px} height={frame.height} fill="#fff" />
            <Rect x={frame.x} y={frame.y + (frame.height * i) / 3} width={frame.width} height={px} fill="#fff" />
          </Group>
        ))}
        <Rect
          ref={frameRef}
          {...frame}
          fill="rgba(0,0,0,0.001)"
          stroke="#FFFFFF"
          strokeWidth={1.5 * px}
          shadowColor="#000"
          shadowBlur={4 * px}
          shadowOpacity={0.4}
          draggable
          onDragMove={onFrameDrag}
          onDragStart={(e) => (e.cancelBubble = true)}
          onDragEnd={(e) => (e.cancelBubble = true)}
          onTransform={onFrameTransform}
          onDblClick={() => cropController.apply()}
          onDblTap={() => cropController.apply()}
          onMouseEnter={(e) => {
            const ct = e.target.getStage()?.container();
            if (ct) ct.style.cursor = "move";
          }}
          onMouseLeave={(e) => {
            const ct = e.target.getStage()?.container();
            if (ct) ct.style.cursor = "";
          }}
        />
      </Group>
      <Transformer
        ref={trRef}
        rotateEnabled={false}
        keepRatio={false}
        flipEnabled={false}
        ignoreStroke
        anchorSize={10}
        anchorCornerRadius={2}
        anchorStroke="#0A0A0A"
        anchorFill="#FFFFFF"
        borderEnabled={false}
        boundBoxFunc={(o, n) => (n.width < MIN || n.height < MIN ? o : n)}
      />
    </>
  );
}
