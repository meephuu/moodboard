"use client";

import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { useEffect, useRef, useState } from "react";
import { Circle, Layer, Rect, Shape, Stage, Transformer } from "react-konva";
import { useEditor } from "@/stores/editorStore";
import { useUI } from "@/stores/uiStore";
import { boundsOf, rectsIntersect, screenToWorld, zoomAt, type Rect as R } from "@/lib/geometry";
import type { BoardElement } from "@/lib/types";
import type { ElementPatch } from "@/lib/elements";
import { addImageBlobs, addImageFromUrl } from "@/stores/actions";
import { ImageNode } from "@/components/elements/ImageNode";
import { TextNode } from "@/components/elements/TextNode";
import { SwatchNode } from "@/components/elements/SwatchNode";
import { PaletteNode } from "@/components/elements/PaletteNode";
import { ImageCropper, cropController } from "./ImageCropper";
import { StrokeNode } from "@/components/elements/StrokeNode";
import { useDrawing } from "./useDrawing";
import { stageHandle } from "@/lib/export";
import { MARKER_OPACITY, strokeOutline, traceOutline } from "@/lib/strokes";

function ElementNode({ el }: { el: BoardElement }) {
  switch (el.type) {
    case "image":
      return <ImageNode el={el} />;
    case "text":
      return <TextNode el={el} />;
    case "swatch":
      return <SwatchNode el={el} />;
    case "palette":
      return <PaletteNode el={el} />;
    case "stroke":
      return <StrokeNode el={el} />;
    default:
      return null;
  }
}

const ROTATION_SNAPS = [0, 45, 90, 135, 180, 225, 270, 315];
const TEXT_ANCHORS = ["top-left", "top-right", "bottom-left", "bottom-right", "middle-left", "middle-right"];
const CORNER_ANCHORS = ["top-left", "top-right", "bottom-left", "bottom-right"];

/** Bakes a Transformer's scale into element width/height/fontSize so nothing stays scaled. */
function bakeTransform(node: Konva.Node, el: BoardElement): ElementPatch {
  const sx = node.scaleX();
  const sy = node.scaleY();
  node.scale({ x: 1, y: 1 });
  const base = { x: node.x(), y: node.y(), rotation: node.rotation() };
  switch (el.type) {
    case "text": {
      const textNode = (node as Konva.Group).findOne<Konva.Text>("Text");
      const w = (textNode?.width() ?? el.width) * sx;
      return { ...base, width: Math.max(20, w), fontSize: Math.max(2, el.fontSize * sy) };
    }
    case "palette": {
      const k = Math.abs(sx);
      return { ...base, swatchSize: el.swatchSize * k, gap: el.gap * k, cornerRadius: el.cornerRadius * k };
    }
    case "image": {
      // Corners keep the ratio (keepRatio), side handles stretch it.
      const content = (node as Konva.Group).findOne(".content");
      const w = (content?.width() ?? el.width) * sx;
      const h = (content?.height() ?? el.height) * sy;
      return { ...base, width: Math.max(8, w), height: Math.max(8, h) };
    }
    default:
      return { ...base, width: Math.max(4, el.width * sx), height: Math.max(4, el.height * sy) };
  }
}

export default function BoardCanvas() {
  const elements = useEditor((s) => s.board!.elements);
  const camera = useEditor((s) => s.camera);
  const selectedIds = useEditor((s) => s.selectedIds);
  const croppingId = useEditor((s) => s.croppingId);
  const viewport = useUI((s) => s.viewport);
  const spaceDown = useUI((s) => s.spaceDown);
  const drawMode = useUI((s) => s.drawMode);
  const drawTool = useUI((s) => s.drawTool);
  const eraserSize = useUI((s) => s.drawSizes.eraser);
  const guides = useUI((s) => s.guides);

  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [panning, setPanning] = useState(false);
  const draw = useDrawing(wrapRef);
  useEffect(() => {
    stageHandle.current = stageRef.current;
    return () => {
      stageHandle.current = null;
    };
  }, []);
  const { previewRef, eraserRef, live: liveStroke } = draw;
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  });
  const [marquee, setMarquee] = useState<{ start: { x: number; y: number }; rect: R } | null>(null);

  const selected = elements.filter((e) => selectedIds.includes(e.id));
  const movable = selected.filter((e) => !e.locked && e.id !== croppingId);
  const lockedSelected = selected.filter((e) => e.locked);

  // ── Transformer attachment ─────────────────────────────────────────────
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const nodes = movable.map((e) => stage.findOne(`#${e.id}`)).filter(Boolean) as Konva.Node[];
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  });

  const allText = movable.length > 0 && movable.every((e) => e.type === "text");
  const hasPalette = movable.some((e) => e.type === "palette");
  // Canva-style: corners keep an image's ratio, side handles stretch it.
  const hasImage = movable.some((e) => e.type === "image" || e.type === "stroke");

  // ── Wheel: pan, ctrl/cmd+wheel (and trackpad pinch): zoom ───────────────
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { camera: cam, setCamera } = useEditor.getState();
      const lineScale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const dx = e.deltaX * lineScale;
      const dy = e.deltaY * lineScale;
      const rect = wrap.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        // Trackpad pinch sends small deltas; a mouse wheel notch sends ~100. Clamp so a notch ≈ 1.2×.
        const d = Math.max(-18, Math.min(18, dy));
        setCamera(zoomAt(cam, { x: e.clientX - rect.left, y: e.clientY - rect.top }, cam.scale * Math.exp(-d * 0.01)));
      } else if (e.shiftKey && dx === 0) {
        setCamera({ ...cam, x: cam.x - dy });
      } else {
        setCamera({ ...cam, x: cam.x - dx, y: cam.y - dy });
      }
    };
    // Safari trackpad pinch
    let gestureStart = 1;
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gestureStart = useEditor.getState().camera.scale;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const ge = e as Event & { scale: number; clientX: number; clientY: number };
      const rect = wrap.getBoundingClientRect();
      const { camera: cam, setCamera } = useEditor.getState();
      setCamera(zoomAt(cam, { x: ge.clientX - rect.left, y: ge.clientY - rect.top }, gestureStart * ge.scale));
    };
    wrap.addEventListener("wheel", onWheel, { passive: false });
    wrap.addEventListener("gesturestart", onGestureStart);
    wrap.addEventListener("gesturechange", onGestureChange);
    return () => {
      wrap.removeEventListener("wheel", onWheel);
      wrap.removeEventListener("gesturestart", onGestureStart);
      wrap.removeEventListener("gesturechange", onGestureChange);
    };
  }, []);

  // ── Pointer panning: space+drag, middle mouse, one/two-finger touch ─────
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const touches = new Map<number, { x: number; y: number }>();
    let pan: { id: number; last: { x: number; y: number } } | null = null;
    let pinch: { dist: number; center: { x: number; y: number }; cam: ReturnType<typeof useEditor.getState>["camera"] } | null =
      null;

    const local = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const stopKonvaDrags = () => {
      stageRef.current?.find(".element").forEach((n) => n.isDragging() && n.stopDrag());
      trRef.current?.stopTransform();
    };
    const pinchState = () => {
      const [a, b] = [...touches.values()];
      return { dist: Math.hypot(a.x - b.x, a.y - b.y), center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    };
    const startPan = (e: PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      pan = { id: e.pointerId, last: local(e) };
      try {
        wrap.setPointerCapture(e.pointerId);
      } catch {
        // pointer already gone (e.g. synthetic events) — panning still works via move events
      }
      setPanning(true);
      useEditor.getState().setInteracting(true);
    };

    const onDown = (e: PointerEvent) => {
      const ui = useUI.getState();
      if (e.pointerType === "touch") {
        touches.set(e.pointerId, local(e));
        if (touches.size === 2) {
          e.stopPropagation();
          drawRef.current.cancel();
          stopKonvaDrags();
          pan = null;
          setMarquee(null);
          pinch = { ...pinchState(), cam: useEditor.getState().camera };
          setPanning(true);
          useEditor.getState().setInteracting(true);
          return;
        }
        // Draw mode: a finger draws until a stylus has been used, then fingers pan.
        if (ui.drawMode && !ui.penSeen && !ui.spaceDown) {
          e.stopPropagation();
          drawRef.current.begin(e);
          return;
        }
        // One finger on empty canvas pans; on an element it drags the element.
        const stage = stageRef.current;
        if (ui.drawMode) {
          startPan(e);
          return;
        }
        const p = local(e);
        if (stage && !stage.getIntersection(p)) startPan(e);
        return;
      }
      if (e.button === 1 || (e.button === 0 && ui.spaceDown)) startPan(e);
      else if (ui.drawMode && e.button === 0) {
        e.stopPropagation();
        e.preventDefault();
        drawRef.current.begin(e);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" && touches.has(e.pointerId)) touches.set(e.pointerId, local(e));
      const ui = useUI.getState();
      if (ui.drawMode && ui.drawTool === "eraser") drawRef.current.moveEraser(e);
      const { camera: cam, setCamera } = useEditor.getState();
      if (pinch && touches.size >= 2) {
        e.stopPropagation();
        const now = pinchState();
        const scale = pinch.cam.scale * (now.dist / Math.max(1, pinch.dist));
        // zoom around the original centre, then translate by the centre's movement
        const z = zoomAt(pinch.cam, pinch.center, scale);
        setCamera({ ...z, x: z.x + now.center.x - pinch.center.x, y: z.y + now.center.y - pinch.center.y });
        return;
      }
      if (pan && e.pointerId === pan.id) {
        e.stopPropagation();
        const p = local(e);
        setCamera({ ...cam, x: cam.x + p.x - pan.last.x, y: cam.y + p.y - pan.last.y });
        pan.last = p;
      }
    };

    const onUp = (e: PointerEvent) => {
      touches.delete(e.pointerId);
      if (pinch && touches.size < 2) {
        pinch = null;
        setPanning(false);
        useEditor.getState().setInteracting(false);
      }
      if (pan && e.pointerId === pan.id) {
        pan = null;
        setPanning(false);
        useEditor.getState().setInteracting(false);
      }
    };

    wrap.addEventListener("pointerdown", onDown, { capture: true });
    wrap.addEventListener("pointermove", onMove, { capture: true });
    wrap.addEventListener("pointerup", onUp, { capture: true });
    wrap.addEventListener("pointercancel", onUp, { capture: true });
    return () => {
      wrap.removeEventListener("pointerdown", onDown, { capture: true });
      wrap.removeEventListener("pointermove", onMove, { capture: true });
      wrap.removeEventListener("pointerup", onUp, { capture: true });
      wrap.removeEventListener("pointercancel", onUp, { capture: true });
    };
  }, []);

  // ── Marquee selection & empty-canvas clicks ────────────────────────────
  const worldPointer = () => {
    const p = stageRef.current?.getPointerPosition();
    return p ? screenToWorld(useEditor.getState().camera, p) : null;
  };

  const onStagePointerDown = (e: KonvaEventObject<PointerEvent>) => {
    if (e.target !== e.target.getStage()) return;
    const ui = useUI.getState();
    const ed = useEditor.getState();
    ui.setBarOpen(false);
    if (ed.croppingId) {
      cropController.apply();
      return;
    }
    if (ed.editingTextId) ed.setEditingText(null);
    if (e.evt.button !== 0) return;
    if (!e.evt.shiftKey) ed.select([]);
    const p = worldPointer();
    if (p) setMarquee({ start: p, rect: { x: p.x, y: p.y, width: 0, height: 0 } });
  };

  const onStagePointerMove = () => {
    if (!marquee) return;
    const p = worldPointer();
    if (!p) return;
    const { start } = marquee;
    setMarquee({
      start,
      rect: { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), width: Math.abs(p.x - start.x), height: Math.abs(p.y - start.y) },
    });
  };

  useEffect(() => {
    if (!marquee) return;
    const finish = () => {
      setMarquee((m) => {
        if (m && m.rect.width * camera.scale > 3 && m.rect.height * camera.scale > 3) {
          const ed = useEditor.getState();
          const hits = ed.board!.elements.filter((el) => {
            const b = boundsOf([el]);
            return b && rectsIntersect(b, m.rect);
          });
          ed.select([...new Set([...ed.selectedIds, ...hits.map((h) => h.id)])]);
        }
        return null;
      });
    };
    window.addEventListener("pointerup", finish);
    return () => window.removeEventListener("pointerup", finish);
  }, [marquee, camera.scale]);

  // ── Drag & drop from the desktop / other tabs ─────────────────────────
  const onDragOver = (e: React.DragEvent) => {
    if ([...e.dataTransfer.types].some((t) => t === "Files" || t === "text/uri-list")) e.preventDefault();
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const rect = wrapRef.current!.getBoundingClientRect();
    const at = screenToWorld(useEditor.getState().camera, { x: e.clientX - rect.left, y: e.clientY - rect.top });
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
    if (files.length) {
      void addImageBlobs(files, at);
      return;
    }
    const url = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
    if (url) void addImageFromUrl(url.split("\n")[0], at);
  };

  const cursor = panning
    ? "grabbing"
    : spaceDown
      ? "grab"
      : drawMode
        ? drawTool === "eraser"
          ? "none"
          : "crosshair"
        : undefined;
  const px = 1 / camera.scale;

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0"
      style={{ touchAction: "none", cursor }}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <Stage
        ref={stageRef}
        width={viewport.width}
        height={viewport.height}
        x={camera.x}
        y={camera.y}
        scaleX={camera.scale}
        scaleY={camera.scale}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
      >
        <Layer name="content" listening={!drawMode}>
          {elements.map((el) => (
            <ElementNode key={el.id} el={el} />
          ))}
        </Layer>
        <Layer>
          {lockedSelected.map((el) => (
            <Rect
              key={el.id}
              x={el.x}
              y={el.y}
              width={el.width}
              height={el.height}
              rotation={el.rotation}
              stroke="#0A0A0A"
              strokeWidth={px}
              dash={[4 * px, 4 * px]}
              listening={false}
            />
          ))}
          <ImageCropper />
          <Transformer
            ref={trRef}
            rotateAnchorOffset={22}
            anchorSize={9}
            anchorCornerRadius={2}
            anchorStroke="#0A0A0A"
            anchorFill="#FFFFFF"
            anchorStrokeWidth={1}
            borderStroke="#0A0A0A"
            borderStrokeWidth={1}
            rotationSnaps={ROTATION_SNAPS}
            rotationSnapTolerance={4}
            flipEnabled={false}
            ignoreStroke
            keepRatio={hasPalette || allText || hasImage}
            enabledAnchors={allText ? TEXT_ANCHORS : hasPalette ? CORNER_ANCHORS : undefined}
            boundBoxFunc={(oldBox, newBox) => (newBox.width < 6 || newBox.height < 6 ? oldBox : newBox)}
            onTransformStart={() => {
              const s = useEditor.getState();
              s.checkpoint();
              s.setInteracting(true);
            }}
            onTransformEnd={() => {
              const s = useEditor.getState();
              const byId = new Map(s.board!.elements.map((el) => [el.id, el]));
              const patches = new Map<string, ElementPatch>();
              for (const node of trRef.current?.nodes() ?? []) {
                const el = byId.get(node.id());
                if (el) patches.set(el.id, bakeTransform(node, el));
              }
              s.updateElements([...patches.keys()], (el) => patches.get(el.id) ?? {}, { record: false });
              s.setInteracting(false);
            }}
          />
          {/* snapping guides, spanning the visible area */}
          {guides &&
            (() => {
              const top = -camera.y / camera.scale;
              const left = -camera.x / camera.scale;
              const w = viewport.width / camera.scale;
              const h = viewport.height / camera.scale;
              return (
                <>
                  {guides.x.map((gx) => (
                    <Rect key={`gx${gx}`} x={gx - px / 2} y={top} width={px} height={h} fill="#E5407A" listening={false} />
                  ))}
                  {guides.y.map((gy) => (
                    <Rect key={`gy${gy}`} x={left} y={gy - px / 2} width={w} height={px} fill="#E5407A" listening={false} />
                  ))}
                </>
              );
            })()}
          {/* in-progress stroke */}
          <Shape
            ref={previewRef}
            listening={false}
            sceneFunc={(ctx) => {
              const s = liveStroke.current;
              if (!s) return;
              ctx.beginPath();
              traceOutline(ctx._context, strokeOutline(s, false));
              ctx._context.globalAlpha = s.tool === "marker" ? MARKER_OPACITY : 1;
              ctx._context.fillStyle = s.color;
              ctx._context.fill();
            }}
          />
          {drawMode && drawTool === "eraser" && (
            <Circle
              ref={eraserRef}
              radius={eraserSize / 2 / camera.scale}
              stroke="#0A0A0A"
              strokeWidth={px}
              fill="rgba(255,255,255,0.35)"
              listening={false}
            />
          )}
          {marquee && (
            <Rect
              {...marquee.rect}
              fill="rgba(10,10,10,0.04)"
              stroke="#0A0A0A"
              strokeWidth={px}
              dash={[3 * px, 3 * px]}
              listening={false}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}
