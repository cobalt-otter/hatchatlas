import type { Pen, Recipe, Stroke } from "../types.js";
import { point, tooDense, type Budget, type Emit } from "./geometry.js";
import type { Field } from "./ink.js";

// Iterative Douglas–Peucker. The first chord of a closed path has length
// zero, so the first split selects the point farthest from the seam.
function simplify(path: Stroke, tolerance: number, budget: Budget) {
  const last = path.length - 1;
  const pending = [0, last];
  const keep = new Uint8Array(path.length);
  keep[0] = keep[last] = 1;
  while (pending.length) {
    const end = pending.pop()!, start = pending.pop()!;
    const [x, y] = path[start];
    const dx = path[end][0] - x, dy = path[end][1] - y;
    const norm = dx * dx + dy * dy;
    let at = 0, farthest = tolerance * tolerance;
    budget.work(end - start);
    for (let i = start + 1; i < end; i++) {
      const u = path[i][0] - x, v = path[i][1] - y;
      const t = norm ? Math.max(0, Math.min(1, (u * dx + v * dy) / norm)) : 0;
      const d = (u - t * dx) ** 2 + (v - t * dy) ** 2;
      if (d > farthest) {
        farthest = d;
        at = i;
      }
    }
    if (at) {
      keep[at] = 1;
      pending.push(start, at, at, end);
    }
  }
  return path.filter((_, i) => keep[i]);
}

// Limit the slope with two chamfer passes. A sharp ink boundary becomes
// nested curves on the dark side instead of many passes on the same edge.
function limitSlope(v: Float32Array, stride: number, sx: number, sy: number) {
  const diagonal = Math.hypot(sx, sy);
  for (const dir of [1, -1]) {
    const begin = dir === 1 ? stride + 1 : v.length - stride - 2;
    const end = v.length - 1 - begin;
    for (let i = begin; i !== end; i += dir) {
      const j = i - dir * stride;
      v[i] = Math.min(v[i], v[i - dir] + sx, v[j] + sy,
        v[j - 1] + diagonal, v[j + 1] + diagonal);
    }
  }
}

export function contour(f: Field, recipe: Recipe, pen: Pen, budget: Budget, emit: Emit) {
  const step = Math.max(0.12, Math.min(0.4, recipe.spacing / 4));
  const nx = Math.ceil((f.right - f.left) / step), ny = Math.ceil((f.bottom - f.top) / step);
  const dx = (f.right - f.left) / nx, dy = (f.bottom - f.top) / ny;
  // A zero-valued halo closes contours at the crop boundary. Node (1,1)
  // is the upper-left safe center of the nib.
  const stride = nx + 3, size = stride * (ny + 3);
  if (size > 2_500_000) tooDense("2.5 million contour grid nodes per pen");
  budget.work(size * 3);
  const values = new Float32Array(size);
  for (let y = 0; y <= ny; y++) {
    for (let x = 0; x <= nx; x++) {
      values[(y + 1) * stride + x + 1] = f.at(f.left + x * dx, f.top + y * dy);
    }
  }
  const levels = Math.min(32, Math.max(3, Math.round(14 / recipe.spacing)));
  const ramp = levels * Math.max(recipe.spacing * 0.82, pen.width * 1.15);
  limitSlope(values, stride, dx / ramp, dy / ramp);
  let peak = 0;
  for (let i = 0; i < size; i++) peak = Math.max(peak, values[i]);
  const tolerance = Math.min(0.18, step * 0.4, pen.width * 0.28 + 0.04);
  const next = new Uint32Array(2 * size);
  for (let k = 0; k < levels; k++) {
    const level = (k + 0.2) / levels;
    if (level > peak) break;
    budget.work(size);
    // Each grid edge has a unique integer key. Even keys run right from
    // a node and odd keys run down. Orient each arc consistently, so
    // every crossing has exactly one successor including at saddles.
    for (let y = 0; y < ny + 2; y++) {
      for (let i = y * stride, end = i + nx + 2; i < end; i++) {
        const a = values[i], b = values[i + 1], c = values[i + stride + 1], d = values[i + stride];
        const mask = +(a >= level) | (+(b >= level) << 1) | (+(c >= level) << 2) | (+(d >= level) << 3);
        if (mask === 0 || mask === 15) continue;
        const top = 2 * i, left = top + 1, right = top + 3, bottom = top + 2 * stride;
        switch (mask) {
          case 1: next[top] = left; break;
          case 2: next[right] = top; break;
          case 3: next[right] = left; break;
          case 4: next[bottom] = right; break;
          case 5:
            if ((a - level) * (c - level) > (b - level) * (d - level)) {
              next[top] = right; next[bottom] = left;
            } else {
              next[top] = left; next[bottom] = right;
            }
            break;
          case 6: next[bottom] = top; break;
          case 7: next[bottom] = left; break;
          case 8: next[left] = bottom; break;
          case 9: next[top] = bottom; break;
          case 10:
            if ((b - level) * (d - level) > (a - level) * (c - level)) {
              next[right] = bottom; next[left] = top;
            } else {
              next[right] = top; next[left] = bottom;
            }
            break;
          case 11: next[right] = bottom; break;
          case 12: next[left] = right; break;
          case 13: next[top] = right; break;
          case 14: next[left] = top; break;
        }
      }
    }

    // Every closed loop crosses a horizontal grid edge. Consume each
    // successor as it is visited, leaving the buffer clear for next time.
    for (let start = 2; start < next.length; start += 2) {
      if (!next[start]) continue;
      const path: Stroke = [];
      let edge = start;
      do {
        const i = edge >> 1, vertical = edge & 1;
        const t = (level - values[i]) / (values[i + (vertical ? stride : 1)] - values[i]);
        const x = i % stride - 1 + (vertical ? 0 : t);
        const y = Math.floor(i / stride) - 1 + (vertical ? t : 0);
        const p = point(f.left + dx * Math.max(0, Math.min(nx, x)), f.top + dy * Math.max(0, Math.min(ny, y)));
        const prev = path.at(-1);
        if (!prev || prev[0] !== p[0] || prev[1] !== p[1]) path.push(p);
        if (path.length > 200_000) tooDense("200,000 vertices in one unsimplified contour");
        const successor = next[edge];
        next[edge] = 0;
        edge = successor;
      } while (edge !== start);
      if (path.length < 3) continue;
      if (path[0][0] !== path.at(-1)![0] || path[0][1] !== path.at(-1)![1]) path.push(path[0]);
      const clean = simplify(path, tolerance, budget);
      if (clean.length >= 4) emit(clean);
    }
  }
}
