import type { Metrics, Plot, Point, Raster, Recipe, Rect, Stroke } from "./types.js";

export const MAX_PATHS = 120_000;
export const MAX_POINTS = 480_000;
export const MAX_PIXELS = 4_194_304;
const RECIPE_LIMIT = 64 * 1024;
const PLOT_LIMIT = 24 * 1024 * 1024;

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(reason);
}
function object(x: unknown, names: string, label: string): asserts x is Record<string, unknown> {
  check(x !== null && typeof x === "object" && !Array.isArray(x), "Expected a " + label + " object.");
  const fields = names.split(" ");
  check(Object.keys(x).length === fields.length && fields.every(k => Object.hasOwn(x, k)),
    "Missing or unknown field in " + label + ".");
}
function numeric(x: unknown, min: number, max: number, field: string): asserts x is number {
  check(typeof x === "number" && Number.isFinite(x) && x >= min && x <= max,
    field + " must be between " + min + " and " + max + ".");
}
function flag(value: unknown, field: string) {
  check(typeof value === "boolean", "Expected a boolean for " + field + ".");
}
function color(value: unknown) {
  check(typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value), "Use a six-digit hex color.");
}
function validName(value: unknown) {
  return typeof value === "string" && value === value.trim() && value.length > 0 &&
    value.length <= 80 && [...value].length <= 40 &&
    !/[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff\ufffe\uffff]/u.test(value);
}

export function defaultRecipe(): Recipe {
  return {
    format: "hatchatlas.recipe/1",
    paper: { width: 148, height: 210, margin: 14, color: "#fff9e9", marks: true },
    pens: [
      { id: "fjord", name: "Fjord", color: "#124756", width: 0.38, angle: 27 },
      { id: "ember", name: "Ember", color: "#e65532", width: 0.38, angle: -34 },
    ],
    style: "crosshatch", spacing: 0.85, minStroke: 0.45, contrast: 1.1, brightness: 0,
    invert: false, fit: "contain", rotation: 0, seed: 2408, optimize: true,
    speed: { draw: 35, travel: 90, lift: 0.24, swap: 30 },
  };
}

export function validateRecipe(input: unknown): Recipe {
  object(input, "format paper pens style spacing minStroke contrast brightness invert fit rotation seed optimize speed", "recipe");
  check(input.format === "hatchatlas.recipe/1", "Unsupported recipe format.");
  const { paper, pens, speed } = input;
  object(paper, "width height margin color marks", "paper");
  numeric(paper.width, 60, 600, "Paper width");
  numeric(paper.height, 60, 600, "Paper height");
  flag(paper.marks, "marks");
  numeric(paper.margin, paper.marks ? 12 : 4, 80, "Margin");
  check(Math.min(paper.width, paper.height) - paper.margin * 2 >= 20,
    "Leave at least 20 mm for the drawing after margins.");
  color(paper.color);
  check(Array.isArray(pens) && pens.length >= 1 && pens.length <= 5, "Use one to five pens.");
  const ids = new Set<string>();
  for (const pen of pens) {
    object(pen, "id name color width angle", "pen");
    check(typeof pen.id === "string" && /^[a-z][a-z0-9-]{0,23}$/.test(pen.id) && !ids.has(pen.id),
      "Each pen needs a unique lowercase ID of up to 24 letters, digits or hyphens, starting with a letter.");
    ids.add(pen.id);
    check(validName(pen.name), "Use a trimmed pen name of 1–40 characters without control characters.");
    color(pen.color);
    numeric(pen.width, 0.05, 3, "Pen width");
    numeric(pen.angle, -180, 180, "Hatch angle");
  }
  check(["hatch", "crosshatch", "contour", "stipple"].some(s => input.style === s), "Unknown plot style.");
  numeric(input.spacing, 0.25, 12, "Spacing");
  numeric(input.minStroke, 0.1, 20, "Minimum stroke");
  numeric(input.contrast, 0.25, 3, "Contrast");
  numeric(input.brightness, -0.75, 0.75, "Brightness");
  flag(input.invert, "invert");
  check(input.fit === "cover" || input.fit === "contain", "Choose cover or contain.");
  check([0, 90, 180, 270].some(n => n === input.rotation), "Use a clockwise quarter turn.");
  numeric(input.seed, 0, 4294967295, "Seed");
  check(Number.isInteger(input.seed), "Use an integer seed.");
  flag(input.optimize, "optimize");
  object(speed, "draw travel lift swap", "speed");
  numeric(speed.draw, 1, 500, "Drawing speed");
  numeric(speed.travel, 1, 500, "Travel speed");
  numeric(speed.lift, 0, 10, "Lift time");
  numeric(speed.swap, 0, 600, "Pen change time");
  return input as unknown as Recipe;
}

export function validateRaster(input: unknown): Raster {
  check(input !== null && typeof input === "object", "Expected a raster.");
  const { width, height, data } = input as Raster;
  check(Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 &&
    width * height <= MAX_PIXELS, "Resize to at most 4,194,304 pixels before plotting.");
  check(data instanceof Uint8ClampedArray && data.length === width * height * 4,
    "Expected one RGBA tuple per pixel.");
  return { width, height, data };
}

export function drawingArea(recipe: Recipe): Rect {
  const { margin, width, height } = recipe.paper;
  return { x: margin, y: margin, width: width - 2 * margin, height: height - 2 * margin };
}

const mm = (n: number) => Math.round(n * 1000) / 1000;
export function registration(recipe: Recipe): Stroke[] {
  const { paper } = recipe;
  if (!paper.marks) return [];
  const strokes: Stroke[] = [];
  for (const y of [6, mm(paper.height - 6)]) {
    for (const x of [6, mm(paper.width - 6)]) {
      strokes.push([[mm(x - 2), y], [mm(x + 2), y]], [[x, mm(y - 2)], [x, mm(y + 2)]]);
    }
  }
  return strokes;
}

export function distances(strokes: Stroke[]) {
  let x = 0, y = 0, inkMm = 0, travelMm = 0;
  for (const stroke of strokes) {
    if (stroke.length < 2) throw new Error("Each stroke must have at least two points.");
    for (let i = 0; i < stroke.length; i++) {
      const [a, b] = stroke[i];
      const d = Math.hypot(x - a, y - b);
      if (i) inkMm += d;
      else travelMm += d;
      x = a;
      y = b;
    }
  }
  return { inkMm, travelMm };
}

function validCoordinate(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x) && Math.abs(x - mm(x)) < 1e-9;
}

function inspect(input: unknown) {
  object(input, "format recipe layers", "plot");
  check(input.format === "hatchatlas.plot/1", "Unsupported plot format.");
  const recipe = validateRecipe(input.recipe);
  check(Array.isArray(input.layers) && input.layers.length === recipe.pens.length,
    "Use exactly one layer for each pen.");
  const marks = registration(recipe);
  const diagonal = Math.hypot(recipe.paper.width, recipe.paper.height);
  const summaries: Metrics[] = [];
  let paths = 0, totalPoints = 0;
  for (let layerIndex = 0; layerIndex < input.layers.length; layerIndex++) {
    const layer = input.layers[layerIndex];
    const pen = recipe.pens[layerIndex];
    object(layer, "penId strokes beforeMm", "layer");
    check(layer.penId === pen.id, "Layer and pen IDs must match in order.");
    check(Array.isArray(layer.strokes), "Expected a list of strokes.");
    const count = layer.strokes.length;
    paths += count;
    check(paths <= MAX_PATHS, "Plot exceeds the 120,000 stroke limit.");
    check(!count || count > marks.length, "Empty layers must have no registration marks.");
    const inset = recipe.paper.margin + pen.width / 2 - 0.00050001;
    let points = 0;
    for (let j = 0; j < count; j++) {
      const stroke = layer.strokes[j];
      const mark = marks[j];
      check(Array.isArray(stroke) && stroke.length >= 2, "Each stroke needs at least two points.");
      if (mark) check(stroke.length === mark.length, "Altered registration mark.");
      totalPoints += stroke.length;
      points += stroke.length;
      check(totalPoints <= MAX_POINTS, "Plot exceeds the 480,000 point limit.");
      let prior: Point | undefined;
      for (let k = 0; k < stroke.length; k++) {
        const p = stroke[k];
        check(Array.isArray(p) && p.length === 2 && validCoordinate(p[0]) && validCoordinate(p[1]),
          "Use finite [x,y] pairs with at most three decimal places.");
        const [a, b] = p;
        if (mark) {
          check(a === mark[k][0] && b === mark[k][1], "Registration marks must match the paper.");
        } else {
          check(a >= inset && b >= inset && a <= recipe.paper.width - inset && b <= recipe.paper.height - inset,
            "A path extends outside the drawing area.");
        }
        check(!prior || prior[0] !== a || prior[1] !== b, "Remove repeated consecutive points.");
        prior = p as Point;
      }
    }
    const { inkMm, travelMm } = distances(layer.strokes);
    numeric(layer.beforeMm, 0, count ? count * diagonal + 1e-6 : 0, "Original travel");
    check(layer.beforeMm + 1e-6 >= travelMm && (recipe.optimize || Math.abs(layer.beforeMm - travelMm) <= 1e-6),
      "Original travel is inconsistent with the plotted route.");
    const { draw, travel, lift } = recipe.speed;
    summaries.push({ paths: count, points, inkMm, travelMm, beforeMm: layer.beforeMm,
      seconds: inkMm / draw + travelMm / travel + count * lift, swaps: 0 });
  }
  return { plot: input as unknown as Plot, summaries };
}

export function validatePlot(input: unknown): Plot { return inspect(input).plot; }

export function metrics(plot: Plot, layer?: number): Metrics {
  const { summaries } = inspect(plot);
  if (layer !== undefined) {
    check(Number.isInteger(layer) && layer >= 0 && layer < summaries.length, "Unknown pen layer.");
    return summaries[layer];
  }
  const result: Metrics = { paths: 0, points: 0, inkMm: 0, travelMm: 0, beforeMm: 0, seconds: 0, swaps: 0 };
  for (const row of summaries) {
    if (row.paths && result.paths) result.swaps++;
    result.paths += row.paths;
    result.points += row.points;
    result.inkMm += row.inkMm;
    result.travelMm += row.travelMm;
    result.beforeMm += row.beforeMm;
    result.seconds += row.seconds;
  }
  result.seconds += result.swaps * plot.recipe.speed.swap;
  return result;
}

// Limit the nesting and number of containers before allocating a parse tree.
// A JSON parser alone would lose the first occurrence of a duplicate key.
function readFileText(text: string, limit: number): unknown {
  check(typeof text === "string" && text.length <= limit && new TextEncoder().encode(text).length <= limit,
    "File is too large. Recipes are limited to 64 KiB and plots to 24 MiB.");
  if (text.startsWith("\uFEFF")) text = text.slice(1);
  const stack: (Set<string> | null)[] = [];
  let containers = 0, fields = 0;
  try {
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === "{" || c === "[") {
        check(++containers < MAX_POINTS + MAX_PATHS + 128 && stack.length < 12,
          "Invalid plot size or nesting.");
        stack.push(c === "{" ? new Set<string>() : null);
      } else if (c === "]" || c === "}") {
        stack.pop();
      } else if (c === ",") {
        check(++fields <= MAX_POINTS * 2 + MAX_PATHS + 512, "Too many values in the document.");
      } else if (c === '"') {
        const first = i;
        while (++i < text.length && text[i] !== '"') if (text[i] === "\\") i++;
        const keys = stack.at(-1);
        if (keys) {
          let next = i + 1;
          while (next < text.length && /[\t\n\r ]/.test(text[next])) next++;
          if (text[next] === ":") {
            const key = JSON.parse(text.slice(first, i + 1));
            check(!keys.has(key), "Duplicate property in the file.");
            keys.add(key);
          }
        }
      }
    }
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("Invalid JSON. Check the document format.");
    throw error;
  }
}
export function parseRecipe(text: string): Recipe { return validateRecipe(readFileText(text, RECIPE_LIMIT)); }
export function parsePlot(text: string): Plot { return validatePlot(readFileText(text, PLOT_LIMIT)); }

// The studio accepts both formats through the same picker. Read the parsed
// discriminator once, so valid JSON escapes cannot change the error shown.
export function parseStudioFile(bytes: ArrayBuffer): Plot | Recipe {
  check(bytes.byteLength <= PLOT_LIMIT, "JSON exceeds 24 MiB.");
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const value = readFileText(source, PLOT_LIMIT);
  if (value && typeof value === "object" && Object.hasOwn(value, "format") &&
      (value as {format?: unknown}).format === "hatchatlas.plot/1") return validatePlot(value);
  check(bytes.byteLength <= RECIPE_LIMIT, "File is too large for a recipe (64 KiB).");
  return validateRecipe(value);
}
