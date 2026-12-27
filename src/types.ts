/** Continuous physical coordinates in millimetres. Top-left origin, Y down. */
export type Point = [number, number];
export type Stroke = Point[];
export type Style = "hatch" | "crosshatch" | "contour" | "stipple";
export type Sample = "inlet" | "fern" | "orbit";
export interface Pen {
  id: string;
  name: string;
  color: string;
  width: number;
  angle: number;
}
export interface Recipe {
  format: "hatchatlas.recipe/1";
  paper: { width: number; height: number; margin: number; color: string; marks: boolean };
  /** Pens are drawn in array order. A recipe contains 1–5 pens. */
  pens: Pen[];
  style: Style;
  spacing: number;
  minStroke: number;
  contrast: number;
  brightness: number;
  invert: boolean;
  fit: "contain" | "cover";
  rotation: 0 | 90 | 180 | 270;
  seed: number;
  optimize: boolean;
  speed: { draw: number; travel: number; lift: number; swap: number };
}
export interface Raster {
  width: number;
  height: number;
  /** Row-major RGBA, unpremultiplied, sRGB, top-left origin. */
  data: Uint8ClampedArray;
}
export interface Rect { x: number; y: number; width: number; height: number }
export interface Layer {
  penId: string;
  /** Actual plot sequence. Registration strokes come first on nonempty marked layers. */
  strokes: Stroke[];
  /** Estimated pen-up distance before reordering, including registration strokes. */
  beforeMm: number;
}
export interface Plot {
  format: "hatchatlas.plot/1";
  recipe: Recipe;
  /** One layer per pen in the same order. No raster, title, filename or source metadata. */
  layers: Layer[];
}
export interface Metrics {
  paths: number;
  points: number;
  inkMm: number;
  travelMm: number;
  beforeMm: number;
  seconds: number;
  swaps: number;
}
export type Progress = (fraction: number) => void;
export type KitEntry = { name: string; bytes: Uint8Array };
