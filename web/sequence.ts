import type { Plot, Point, Stroke } from "../src/types.js";

export interface Run {
  index: number;
  from: Point;
  stroke: Stroke;
  start: number;
  down: number;
  up: number;
  end: number;
}
export interface Band {
  index: number;
  start: number;
  ready: number;
  end: number;
  ink: number;
}

// Swap before a new active pen, travel from its origin, draw and then lift
// after each path. Empty layers consume no time and trigger no swaps.
export function sequence(plot: Plot) {
  const runs: Run[] = [];
  const bands: Band[] = [];
  const { draw, travel, swap, lift } = plot.recipe.speed;
  let seconds = 0;
  plot.layers.forEach(({ strokes }, index) => {
    if (!strokes.length) return;
    const start = seconds;
    if (runs.length) seconds += swap;
    const ready = seconds;
    let ink = 0;
    let from: Point = [0, 0];
    for (const stroke of strokes) {
      const down = seconds + distance(stroke[0], from) / travel;
      let length = 0;
      for (let i = 1; i < stroke.length; i++) length += distance(stroke[i], stroke[i - 1]);
      const up = down + length / draw;
      runs.push({ index, from, stroke, start: seconds, down, up, end: up + lift });
      seconds = up + lift;
      ink += length;
      from = stroke[stroke.length - 1];
    }
    bands.push({ index, start, ready, end: seconds, ink });
  });
  return { runs, bands, seconds };
}

export type Sequence = ReturnType<typeof sequence>;

export function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function along(a: Point, b: Point, fraction: number): Point {
  return [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
}

export function completed(runs: Run[], time: number): number {
  let lo = 0, hi = runs.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (runs[mid].end <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
