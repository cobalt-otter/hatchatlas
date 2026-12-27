import type { Pen, Recipe } from "../types.js";
import { point, type Budget, type Emit } from "./geometry.js";
import type { Field } from "./ink.js";

// A local stream, including for seed zero. Rendering a pen never consumes
// another pen's random values and routing never consumes any.
function randomStream(seed: number) {
  return () => {
    seed = (seed + 0x9e3779b9) >>> 0;
    let x = seed;
    x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
  };
}

export function hatch(f: Field, recipe: Recipe, pen: Pen, index: number, budget: Budget, emit: Emit) {
  const random = randomStream(recipe.seed + index * 997);
  const cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2;
  const w = f.right - f.left, h = f.bottom - f.top;
  const pitch = Math.max(recipe.spacing, pen.width * 1.05);
  const step = Math.max(0.09, Math.min(0.28, pitch * 0.25, recipe.minStroke * 0.45));

  function sweep(angle: number, gap: number, low: number, high: number) {
    const theta = angle * Math.PI / 180;
    const dx = Math.cos(theta), dy = Math.sin(theta);
    const span = w * Math.abs(dy) + h * Math.abs(dx);
    const rows = Math.max(1, Math.floor(span / gap));
    const phase = random();
    for (let row = 0; row < rows; row++) {
      // A low discrepancy threshold interleaves long lines at different
      // tone levels, leaving smooth areas continuous along the grain.
      const rank = (phase + row * 0.61803398875) % 1;
      const level = low + (high - low) * (0.005 + 0.99 * rank);
      const offset = (row - (rows - 1) / 2) * gap;
      const x = cx - dy * offset, y = cy + dx * offset;
      // Clip the infinite line against both axis-aligned slabs.
      let start = -Infinity, end = Infinity;
      if (Math.abs(dx) > 1e-10) {
        const a = (f.left - x) / dx, b = (f.right - x) / dx;
        start = Math.min(a, b);
        end = Math.max(a, b);
      }
      if (Math.abs(dy) > 1e-10) {
        const a = (f.top - y) / dy, b = (f.bottom - y) / dy;
        start = Math.max(start, Math.min(a, b));
        end = Math.min(end, Math.max(a, b));
      }
      if (end - start < recipe.minStroke) continue;
      const n = Math.ceil((end - start) / step);
      const dt = (end - start) / n;
      budget.work(n + 1);
      let prev = f.at(x + start * dx, y + start * dy);
      let from = start;
      for (let j = 1; j <= n; j++) {
        const t = start + dt * j;
        const value = f.at(x + t * dx, y + t * dy);
        if ((value >= level) !== (prev >= level)) {
          const cut = t - dt * (value - level) / (value - prev);
          if (value >= level) from = cut;
          else emit([point(x + from * dx, y + from * dy), point(x + cut * dx, y + cut * dy)]);
        }
        prev = value;
      }
      if (prev >= level) emit([point(x + from * dx, y + from * dy), point(x + end * dx, y + end * dy)]);
    }
  }

  if (recipe.style === "hatch") sweep(pen.angle, pitch, 0, 1);
  else {
    sweep(pen.angle, pitch, 0, 0.83);
    sweep(pen.angle + 90, pitch, 0.22, 1);
    sweep(pen.angle + 45, pitch * 1.65, 0.68, 1);
  }
}

export function stipple(f: Field, recipe: Recipe, pen: Pen, index: number, budget: Budget, emit: Emit) {
  const random = randomStream(recipe.seed + index * 997);
  const dash = Math.max(recipe.minStroke, 0.55 * pen.width) + 0.002;
  const pitch = Math.max(recipe.spacing, 1.25 * pen.width, 1.2 * dash);
  const dy = pitch * Math.sqrt(3) / 2;
  const theta = pen.angle * Math.PI / 180;
  const dxPen = Math.cos(theta) * dash / 2, dyPen = Math.sin(theta) * dash / 2;
  const intervals = Math.ceil(dash / 0.25);
  // Limit the disk of jitter to 20% of the triangular lattice pitch.
  // Even adjacent sites displaced toward each other keep 60% separation.
  const phase = random(), offset = random();
  for (let row = 0; row * dy < f.bottom - f.top + dy; row++) {
    const y = f.top + (row + offset) * dy;
    budget.work(Math.ceil((f.right - f.left) / pitch) + 2);
    site: for (let x = f.left + ((row % 2) * 0.5 + phase - 1) * pitch; x <= f.right + pitch * 0.2; x += pitch) {
      const a = random() * 2 * Math.PI;
      const r = 0.2 * pitch * Math.sqrt(random());
      const u = x + r * Math.cos(a), v = y + r * Math.sin(a);
      if (u < f.left + Math.abs(dxPen) || u > f.right - Math.abs(dxPen) ||
          v < f.top + Math.abs(dyPen) || v > f.bottom - Math.abs(dyPen)) continue;
      if (random() >= f.at(u, v)) continue;
      // A long minimum stroke can span several transparent gaps even
      // when both endpoints land on ink. Check the full centerline.
      budget.work(intervals + 1);
      for (let i = 0; i <= intervals; i++) {
        const t = 2 * i / intervals - 1;
        if (!f.at(u + t * dxPen, v + t * dyPen)) continue site;
      }
      emit([point(u - dxPen, v - dyPen), point(u + dxPen, v + dyPen)]);
    }
  }
}
