/**
 * Board document model. Everything here is plain JSON so it serializes cleanly
 * to IndexedDB now and to Supabase (jsonb) later. Binary data (image blobs)
 * lives in the asset store and is referenced by `assetId`.
 */

export type ElementType =
  | "image"
  | "text"
  | "swatch"
  | "palette"
  | "stroke"
  | "shape"
  | "gradient"
  | "sticky"
  | "link";

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  locked: boolean;
  opacity: number;
}

export interface ImageElement extends BaseElement {
  type: "image";
  assetId: string;
  cornerRadius: number;
  grayscale: boolean;
  blur: number;
  /** Crop rect in source-image pixels. */
  crop?: { x: number; y: number; width: number; height: number };
  naturalWidth: number;
  naturalHeight: number;
}

export type TextAlign = "left" | "center" | "right";

export interface TextElement extends BaseElement {
  type: "text";
  text: string;
  fontKey: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  color: string;
  align: TextAlign;
  letterSpacing: number;
  lineHeight: number;
  uppercase: boolean;
}

export interface SwatchElement extends BaseElement {
  type: "swatch";
  color: string;
  showLabel: boolean;
}

export type PaletteStyle =
  | "rectangles"
  | "rounded"
  | "circles"
  | "list"
  | "seamless"
  | "chips"
  | "overlap"
  | "grid"
  | "proportional";

export interface PaletteColor {
  id: string;
  hex: string;
  name?: string;
  /** Relative weight, used by the proportional style. */
  weight: number;
}

export interface PaletteElement extends BaseElement {
  type: "palette";
  colors: PaletteColor[];
  style: PaletteStyle;
  direction: "horizontal" | "vertical";
  swatchSize: number;
  gap: number;
  cornerRadius: number;
  title?: string;
  showTitle: boolean;
  showHex: boolean;
  showRgb: boolean;
  showName: boolean;
  labelFontKey: string;
  labelColor: string;
}

export type StrokeTool = "pen" | "marker" | "eraser";

export interface StrokeElement extends BaseElement {
  type: "stroke";
  /** Each stroke is a list of [x, y, pressure] points, relative to the element origin. */
  strokes: DrawStroke[];
  /** Size of the strokes' own coordinate box; width/height ÷ base = how much it was resized. */
  baseWidth: number;
  baseHeight: number;
}

export interface DrawStroke {
  points: number[][];
  color: string;
  size: number;
  tool: Exclude<StrokeTool, "eraser">;
  /** True when points carry real stylus pressure (Apple Pencil, Wacom…). */
  pressure: boolean;
}

export type GradientStop = { offset: number; color: string };

export interface Fill {
  kind: "solid" | "linear" | "radial";
  color: string;
  stops: GradientStop[];
  /** Degrees, for linear gradients. */
  angle: number;
}

export interface ShapeElement extends BaseElement {
  type: "shape";
  shape: "rect" | "ellipse" | "line" | "arrow";
  fill: Fill;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
}

export interface GradientElement extends BaseElement {
  type: "gradient";
  fill: Fill;
  cornerRadius: number;
}

export interface StickyElement extends BaseElement {
  type: "sticky";
  text: string;
  color: string;
}

export interface LinkElement extends BaseElement {
  type: "link";
  url: string;
  title: string;
  description?: string;
  thumbnailAssetId?: string;
}

export type BoardElement =
  | ImageElement
  | TextElement
  | SwatchElement
  | PaletteElement
  | StrokeElement
  | ShapeElement
  | GradientElement
  | StickyElement
  | LinkElement;

export interface BoardBackground {
  color: string;
  texture: "none" | "grain";
  dotGrid: boolean;
}

export interface Board {
  id: string;
  name: string;
  background: BoardBackground;
  elements: BoardElement[];
  createdAt: number;
  updatedAt: number;
  /** Small PNG data URL generated on save. */
  thumbnail?: string;
}

export type BoardSummary = Pick<Board, "id" | "name" | "updatedAt" | "thumbnail">;
