#!/usr/bin/env node
import { closeSync, constants, fstatSync, openSync, readSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import pngjs from "pngjs";
import {
  MAX_PIXELS, calibrationPDF, defaultRecipe, metrics, parsePlot, parseRecipe,
  plotKit, proofPDF, renderPlot, renderSVG, sampleImage,
} from "./index.js";
import type { Plot, Raster, Recipe, Sample, Style } from "./types.js";

const usage = `HatchAtlas 0.1.0 · Draw a page with real pen paths

  hatchatlas init --out recipe.json
  hatchatlas sample --sample inlet --out inlet.png
  hatchatlas render --sample fern --style contour --out fern.zip
  hatchatlas render --png coast.png --recipe recipe.json --out coast.zip
  hatchatlas render --plot plot.json --format svg --pen ember --out layer.svg
  hatchatlas inspect --plot plot.json
  hatchatlas calibrate --recipe recipe.json --out calibration.pdf

render takes one of --sample inlet|fern|orbit, --png FILE or --plot FILE.
  --format kit|svg|proof|plot       ZIP by default
  --pen ID                         A single layer of SVG
  --style hatch|crosshatch|contour|stipple
  --recipe FILE                    Overrides the default recipe

A saved plot already defines every path. Do not add --recipe or --style to it.
PNG input is a static non-interlaced PNG up to 4,194,304 pixels and 32 MiB.
Use the browser for larger photos, JPEG or WebP. Files stay local.
The command creates new files only. Inspect prints JSON to stdout.`;

function requireValue(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
const commands = new Map([
  ["init", ["out"]],
  ["sample", ["sample", "out"]],
  ["inspect", ["plot"]],
  ["calibrate", ["out", "recipe"]],
  ["render", ["sample", "png", "plot", "recipe", "style", "pen", "format", "out"]],
]);
function options(command: string, args: string[]): Map<string, string> {
  const fields = commands.get(command);
  requireValue(fields, "Choose an action. See hatchatlas --help.");
  const available = Object.fromEntries(fields.map(field => [field, { type: "string" as const, multiple: true as const }]));
  const { values } = parseArgs({ options: available, args, strict: true, allowPositionals: false });
  const result = new Map<string, string>();
  for (const [field, list] of Object.entries(values)) {
    requireValue(list && list.length === 1 && list[0], "Use --" + field + " once with a value.");
    result.set(field, list[0]);
  }
  return result;
}

function read(path: string, maxBytes: number) {
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const info = fstatSync(fd);
    requireValue(info.isFile() && info.size > 0 && info.size <= maxBytes, "Expected a nonempty regular file within the size limit.");
    const bytes = Buffer.alloc(info.size + 1);
    let pos = 0;
    while (pos < bytes.length) {
      const n = readSync(fd, bytes, pos, bytes.length - pos, null);
      if (!n) break;
      pos += n;
    }
    requireValue(pos === info.size && fstatSync(fd).mtimeMs === info.mtimeMs, "File changed while reading.");
    return bytes.subarray(0, pos);
  } finally {
    closeSync(fd);
  }
}
function jsonFile(path: string, max: number) {
  return new TextDecoder("utf-8", {fatal:true}).decode(read(path, max));
}
function inputPNG(file: string): Raster {
  const buffer = read(file, 32 * 1024 * 1024);
  const error = "Choose a complete static, non-interlaced PNG.";
  requireValue(buffer.length >= 45 && buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])), error);
  const width = buffer.readUInt32BE(16), height = buffer.readUInt32BE(20);
  requireValue(width > 0 && height > 0 && width*height <= MAX_PIXELS, "PNG dimensions exceed the pixel budget or are empty.");
  // Check structure and dimensions before decompressing. The non-interlaced
  // reader constrains output to the pixel rows described by a single IHDR.
  let count = 0, offset = 8, data = false, finished = false;
  while (offset < buffer.length) {
    requireValue(++count <= 8192 && offset + 12 <= buffer.length && !finished, error);
    const length = buffer.readUInt32BE(offset);
    const kind = buffer.toString("latin1",offset+4,offset+8);
    requireValue(offset + length + 12 <= buffer.length && /^[a-zA-Z]{4}$/.test(kind), error);
    if (offset === 8) {
      requireValue(kind === "IHDR" && length === 13 && buffer[26] === 0 && buffer[27] === 0 && buffer[28] === 0, error);
      const allowed = new Map([[0,[1,2,4,8,16]],[2,[8,16]],[3,[1,2,4,8]],[4,[8,16]],[6,[8,16]]]);
      requireValue(allowed.get(buffer[25])?.includes(buffer[24]), "Unsupported PNG depth or color type.");
    } else {
      requireValue(!["IHDR","acTL","fcTL","fdAT"].includes(kind), error);
      if (kind === "IDAT") data = true;
      if (kind === "IEND") {
        requireValue(data && length === 0, error);
        finished = true;
      }
    }
    offset += length + 12;
  }
  requireValue(finished, error);
  let decoded;
  try {
    decoded = pngjs.PNG.sync.read(buffer, {checkCRC:true});
  } catch {
    throw new Error("Unable to decode this PNG. Re-export a static copy.");
  }
  requireValue(width === decoded.width && height === decoded.height && decoded.data.length === width*height*4, error);
  return { width, height, data: new Uint8ClampedArray(decoded.data) };
}

function main(args: string[]) {
  if(args.length === 1 && args[0] === "--version") return console.log("0.1.0");
  if(args.length === 1 && ["-h","--help"].includes(args[0])) return process.stdout.write(usage + "\n");
  const [command, ...tail] = args;
  const opt = options(command, tail);
  const get = (key: string) => {
    const value = opt.get(key);
    requireValue(value, "Missing --" + key + ".");
    return value;
  };
  const recipe = (): Recipe => opt.has("recipe") ? parseRecipe(jsonFile(get("recipe"), 65536)) : defaultRecipe();
  const saved = (): Plot => parsePlot(jsonFile(get("plot"), 24*1024*1024));
  if(command === "inspect") {
    const plot = saved();
    const pens = plot.layers.map((layer,i) => ({id:layer.penId, ...metrics(plot,i)}));
    return console.log(JSON.stringify({total:metrics(plot),pens},null,2));
  }
  const out = get("out");
  const save = (content: string | Uint8Array) => writeFileSync(out, content, {flag:"wx", mode:0o600, flush:true});
  if(command === "init") return save(JSON.stringify(defaultRecipe(),null,2)+"\n");
  if(command === "calibrate") return save(calibrationPDF(recipe()));
  const sample = () => sampleImage(get("sample") as Sample);
  if(command === "sample") {
    const { width,height,data } = sample();
    const image = new pngjs.PNG({width,height});
    image.data.set(data);
    return save(pngjs.PNG.sync.write(image));
  }
  const format = opt.get("format") ?? "kit";
  requireValue(["svg","kit","proof","plot"].includes(format), "Use --format svg, kit, proof or plot.");
  requireValue(!opt.has("pen") || format==="svg", "--pen requires --format svg.");
  requireValue(["sample","png","plot"].filter(k=>opt.has(k)).length===1, "Select exactly one of --sample, --png and --plot.");
  let plot: Plot;
  if(opt.has("plot")) {
    requireValue(!opt.has("recipe") && !opt.has("style"), "A plot contains the finished geometry. Render the source image to change the recipe.");
    plot=saved();
  } else {
    const r=recipe();
    if(opt.has("style")) r.style=get("style") as Style;
    const image=opt.has("png") ? inputPNG(get("png")) : sample();
    plot=renderPlot(image,r);
  }
  if(format==="svg"){
    const layer = opt.has("pen") ? plot.layers.findIndex(x=>x.penId===get("pen")) : undefined;
    requireValue(layer!==-1, "No matching pen ID.");
    return save(renderSVG(plot,layer));
  }
  if(format==="proof") return save(proofPDF(plot));
  if(format==="plot") return save(JSON.stringify(plot)+"\n");
  return save(plotKit(plot));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof Error ? error.message : "Unable to process this input.";
  const clean = JSON.stringify(message.slice(0,420)).slice(1,-1).replace(/[\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g,"?");
  process.stderr.write("hatchatlas: " + clean + "\n");
  process.exitCode = 2;
}
