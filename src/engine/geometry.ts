import { MAX_PATHS, MAX_POINTS } from "../model.js";
import type { Point, Stroke } from "../types.js";

export function tooDense(limit: string): never {
  throw new Error("Dense plot exceeds " + limit + ". Increase spacing, use fewer pens or choose a smaller page.");
}

// Shared across layers. Bound work even when minStroke rejects all paths.
export class Budget {
  private paths = 0;
  private points = 0;
  private remaining = 64_000_000;

  work(n: number) {
    this.remaining -= n;
    if (this.remaining < 0) tooDense("64 million sampling and tracing steps");
  }

  add(stroke: Stroke) {
    this.points += stroke.length;
    if (++this.paths > MAX_PATHS) tooDense("120,000 strokes");
    if (this.points > MAX_POINTS) tooDense("480,000 points");
  }
}

export function point(x: number, y: number): Point {
  return [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
}

export type Emit = (s: Stroke) => void;
