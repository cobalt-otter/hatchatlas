import { drawingArea } from "../model.js";
import type { Pen, Raster, Recipe } from "../types.js";

export type Field = {
  left: number; right: number; top: number; bottom: number;
  at: (x: number, y: number) => number;
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));
function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// Treat each ink as a vector away from unmarked paper in display RGB.
// Fit bounded coefficients, penalizing inks whose hue would muddy a match.
export function separate(image: Raster, recipe: Recipe) {
  const paper = rgb(recipe.paper.color);
  const inks = recipe.pens.map(pen => {
    const [r, g, b] = rgb(pen.color).map((v, i) => paper[i] - v);
    const norm = r * r + g * g + b * b;
    return { r, g, b, norm, inverse: 0, amount: 0, plane: new Uint8Array(image.width * image.height) };
  });
  const curve = Float64Array.from({ length: 256 }, (_, v) =>
    clamp((v / 255 - 0.5) * (recipe.invert ? -recipe.contrast : recipe.contrast) + 0.5 + recipe.brightness));
  const { data } = image;
  for (let p = 0, i = 0; p < data.length; p += 4, i++) {
    const alpha = data[p + 3];
    if (!alpha) continue;
    let r = paper[0] - curve[data[p]];
    let g = paper[1] - curve[data[p + 1]];
    let b = paper[2] - curve[data[p + 2]];
    const target = r * r + g * g + b * b;
    if (target < 1e-12) continue;
    if (inks.length === 1) {
      const ink = inks[0];
      if (ink.norm) ink.plane[i] = Math.round(alpha * clamp((ink.r * r + ink.g * g + ink.b * b) / ink.norm));
      continue;
    }
    // Start with the best single swatch. A matching color needs no mixing.
    let best = 0, first = inks[0], initial = 0;
    for (const ink of inks) {
      const dot = ink.r * r + ink.g * g + ink.b * b;
      ink.amount = 0;
      ink.inverse = 0;
      if (dot <= 0) continue;
      const match = dot * dot / (target * ink.norm);
      ink.inverse = 1 / (ink.norm * (1 + 0.55 * (1 - match)));
      const amount = clamp(dot * ink.inverse);
      const gain = amount * (2 * dot - amount * ink.norm);
      if (gain > best) {
        best = gain;
        first = ink;
        initial = amount;
      }
    }
    if (!best) continue;
    first.amount = initial;
    r -= initial * first.r;
    g -= initial * first.g;
    b -= initial * first.b;
    // Coordinate descent updates the three residuals in place. Cap the
    // work even for very similar inks, where convergence can be slow.
    for (let pass = 0; pass < 8 && target - best > 1e-9; pass++) {
      let maxDelta = 0;
      for (const ink of inks) {
        if (!ink.inverse) continue;
        const next = clamp((r * ink.r + g * ink.g + b * ink.b + ink.norm * ink.amount) * ink.inverse);
        const delta = next - ink.amount;
        maxDelta = Math.max(maxDelta, Math.abs(delta));
        ink.amount = next;
        r -= delta * ink.r;
        g -= delta * ink.g;
        b -= delta * ink.b;
      }
      if (maxDelta < 0.001) break;
    }
    // A small residual after tone adjustment can outline an otherwise
    // single-ink shape in a second color. Feather weak *relative* amounts
    // so that a genuinely pale wash on its own keeps its full coverage.
    let peak = 0;
    for (const ink of inks) peak = Math.max(peak, ink.amount);
    for (const ink of inks) {
      const strength = peak ? clamp((ink.amount / peak - 0.035) / 0.055) : 0;
      ink.plane[i] = Math.round(alpha * ink.amount * strength);
    }
  }
  return inks.map(ink => ink.plane);
}

// Inverse map a point on paper to pixel centers. Rotated strides avoid a
// second image buffer. Interpolate *after* separation and alpha weighting.
export function field(image: Raster, plane: Uint8Array, recipe: Recipe, pen: Pen): Field | undefined {
  const { width: w, height: h } = image;
  const { rotation } = recipe;
  const [width, height] = rotation % 180 ? [h, w] : [w, h];
  const [base, sx, sy] = rotation === 90 ? [w * (h - 1), -w, 1]
    : rotation === 180 ? [w * h - 1, -1, -w]
    : rotation === 270 ? [w - 1, w, -1] : [0, 1, w];
  const area = drawingArea(recipe);
  const fit = recipe.fit === "cover" ? Math.max : Math.min;
  const scale = fit(area.width / width, area.height / height);
  const x0 = (recipe.paper.width - scale * width) / 2;
  const y0 = (recipe.paper.height - scale * height) / 2;
  const left = Math.ceil((Math.max(area.x, x0) + pen.width / 2) * 1000) / 1000;
  const top = Math.ceil((Math.max(area.y, y0) + pen.width / 2) * 1000) / 1000;
  const right = Math.floor((recipe.paper.width - left) * 1000) / 1000;
  const bottom = Math.floor((recipe.paper.height - top) * 1000) / 1000;
  if (left >= right || top >= bottom || !plane.some(Boolean)) return;
  return {
    left, top, right, bottom,
    at(x, y) {
      const u = Math.max(0, Math.min(width - 1, (x - x0) / scale - 0.5));
      const v = Math.max(0, Math.min(height - 1, (y - y0) / scale - 0.5));
      const i = Math.floor(u), j = Math.floor(v);
      const a = base + i * sx + j * sy;
      const dx = i + 1 < width ? sx : 0, dy = j + 1 < height ? sy : 0;
      const upper = plane[a] + (u - i) * (plane[a + dx] - plane[a]);
      const lower = plane[a + dy] + (u - i) * (plane[a + dy + dx] - plane[a + dy]);
      return (upper + (v - j) * (lower - upper)) / 255;
    },
  };
}
