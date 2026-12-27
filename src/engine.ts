import { registration, validatePlot, validateRaster, validateRecipe } from "./model.js";
import type { Layer, Plot, Progress, Raster, Recipe, Stroke } from "./types.js";
import { contour } from "./engine/contour.js";
import { Budget } from "./engine/geometry.js";
import { field, separate } from "./engine/ink.js";
import { hatch, stipple } from "./engine/marks.js";
import { route } from "./engine/route.js";

/** Turn unpremultiplied RGBA into millimetre paths without retaining the source. */
export function renderPlot(image: Raster, recipe: Recipe, progress?: Progress): Plot {
  image = validateRaster(image);
  recipe = structuredClone(validateRecipe(recipe));
  progress?.(0);
  const planes = separate(image, recipe);
  const budget = new Budget();
  const layers: Layer[] = [];
  progress?.(0.2);

  for (const [index, pen] of recipe.pens.entries()) {
    const art: Stroke[] = [];
    const emit = (stroke: Stroke) => {
      let length = 0;
      for (let i = 1; i < stroke.length; i++) {
        length += Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]);
      }
      if (length < recipe.minStroke) return;
      budget.add(stroke);
      art.push(stroke);
    };
    const f = field(image, planes[index], recipe, pen);
    if (f) {
      switch (recipe.style) {
        case "contour": contour(f, recipe, pen, budget, emit); break;
        case "stipple": stipple(f, recipe, pen, index, budget, emit); break;
        default: hatch(f, recipe, pen, index, budget, emit);
      }
    }
    progress?.(0.2 + 0.76 * (index + 0.75) / recipe.pens.length);
    const marks = art.length ? registration(recipe) : [];
    for (const mark of marks) budget.add(mark);
    const plan = route(marks, art, recipe.optimize, recipe.paper.width, recipe.paper.height);
    layers.push({ penId: pen.id, ...plan });
    progress?.(0.2 + 0.76 * (index + 1) / recipe.pens.length);
  }
  const result = validatePlot({ format: "hatchatlas.plot/1", recipe, layers });
  progress?.(1);
  return result;
}
