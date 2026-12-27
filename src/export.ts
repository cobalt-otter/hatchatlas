import { zipSync, type Zippable } from "fflate";
import { MAX_PATHS, MAX_POINTS, metrics, validatePlot, validateRecipe } from "./model.js";
import type { Metrics, Pen, Plot, Recipe } from "./types.js";
import { calibration } from "./export/calibration.js";
import { paths } from "./export/paths.js";
import { proof } from "./export/pdf.js";

function penNumber(i: number): string {
  return String(i + 1).padStart(2, "0");
}

function layerName(pen: Pen, i: number): string {
  return `pen-${penNumber(i)}-${pen.id}`;
}

function xml(name: string): string {
  return name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function group(plot: Plot, i: number): string {
  const pen = plot.recipe.pens[i];
  const label = `${penNumber(i)} ${xml(pen.name)}`;
  return `  <g id="${layerName(pen, i)}" inkscape:groupmode="layer" inkscape:label="${label}" ` +
    `stroke="${pen.color}" stroke-width="${pen.width}">\n` +
    paths(plot.layers[i].strokes, "svg") + "  </g>\n";
}

function svg({ width, height }: Recipe["paper"], groups: string): string {
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" ' +
    `width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}" ` +
    'fill="none" stroke-linecap="round" stroke-linejoin="round">\n' + groups + "</svg>\n";
}

/** A plotter-ready SVG, either all pens or one zero-based layer. */
export function renderSVG(plot: Plot, layer?: number): string {
  validatePlot(plot);
  if (layer !== undefined && (!Number.isInteger(layer) || layer < 0 || layer >= plot.layers.length))
    throw new Error("Unknown pen layer.");
  const groups = layer === undefined ? plot.layers.map((_, i) => group(plot, i)).join("") : group(plot, layer);
  return svg(plot.recipe.paper, groups);
}

/** Page one is the composite. Subsequent pages isolate each pen on the same paper. */
export function proofPDF(plot: Plot): Uint8Array {
  return proof(validatePlot(plot));
}

/** Printable nib and pitch comparisons at the selected physical size. */
export function calibrationPDF(recipe: Recipe): Uint8Array {
  return calibration(validateRecipe(recipe));
}

function stats(m: Metrics): string {
  return `${m.paths} ${m.paths === 1 ? "path" : "paths"}, ${m.points} points, ${m.inkMm.toFixed(2)} mm ink, ` +
    `${m.travelMm.toFixed(2)} mm travel (was ${m.beforeMm.toFixed(2)} mm), ~${m.seconds.toFixed(1)} s`;
}

function guide(plot: Plot, total: Metrics): string {
  const { paper, pens, speed } = plot.recipe;
  const layers = pens.map((pen, i) => [
    `P${penNumber(i)}  ${JSON.stringify(pen.name)}  ${pen.color}  ${pen.width} mm nib`,
    `    ${layerName(pen, i)}.svg  /  proof page ${i + 2}`,
    `    ${stats(metrics(plot, i))}`,
  ].join("\n"));
  return `HatchAtlas  /  Plot kit
${paper.width} x ${paper.height} mm  /  paper ${paper.color}  /  margin ${paper.margin} mm
Registration crosses ${paper.marks ? "on each nonempty layer" : "off in the artwork"}.

1. Print calibration.pdf at 100% (actual size). Disable fit to page.
   Measure the ruler. Align the crosses and compare the samples with
   real ink on your paper. Bold marks the recipe spacing. Join matching
   ticks across the blank strips on taller sheets to test your nib.
2. Check proof.pdf. Page 1 shows the composite. Each following page
   shows one pen. Paper color is simulated. Ink, bleed and overprint
   can look different on your machine.
3. Import master.svg once OR use the separate SVGs in order below.
   Keep the page size, origin and orientation. Skip empty pens.
   Use centerline paths without fill or stroke expansion.
   Check machine limits, travel, clearance, pen order and registration
   in your plotting software. These files send no device commands.

Pen order
${layers.join("\n\n")}

Total  /  ${stats(total)}, ${total.swaps} ${total.swaps === 1 ? "swap" : "swaps"}
Estimates use ${speed.draw} mm/s drawing, ${speed.travel} mm/s travel, ${speed.lift} s per lift
and ${speed.swap} s per swap. Acceleration and drying time are excluded.
HatchAtlas accepts 1-5 pens, up to ${MAX_PATHS} paths and ${MAX_POINTS} points.
Your plotting software and machine may have lower limits.

recipe.json stores settings. plot.json includes settings and ordered
paths in millimetres from the top left. Neither stores source pixels
or photo metadata. Paths and pen names can still identify the subject.
Review the kit before sharing.
`;
}

/** A deterministic UTF-8 kit. Only validated ASCII identifiers enter file names. */
export function plotKit(plot: Plot): Uint8Array {
  const total = metrics(plot); // Validates the complete plot before writing any file.
  const encoder = new TextEncoder();
  const { paper, pens } = plot.recipe;
  const groups = pens.map((_, i) => group(plot, i));
  const master = encoder.encode(svg(paper, groups.join("")));
  const files: Zippable = { "master.svg": master };
  for (const [i, pen] of pens.entries())
    files[layerName(pen, i) + ".svg"] = pens.length === 1 ? master : encoder.encode(svg(paper, groups[i]));
  files["proof.pdf"] = [proof(plot), { level: 0 }]; // Artwork is already Flate-compressed.
  files["calibration.pdf"] = calibration(plot.recipe);
  files["recipe.json"] = encoder.encode(JSON.stringify(plot.recipe, null, 2) + "\n");
  files["plot.json"] = encoder.encode(JSON.stringify(plot) + "\n");
  files["README.txt"] = encoder.encode(guide(plot, total));
  // ZIP stores local calendar fields. A fixed local time yields the same
  // bytes in every time zone, unlike a fixed UTC timestamp.
  return zipSync(files, { mtime: new Date(2000, 0, 1, 12), level: 6 });
}
