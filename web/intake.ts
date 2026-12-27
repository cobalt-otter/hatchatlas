import { MAX_PIXELS, parseStudioFile } from "../src/model.js";
import type { Job, Result } from "./messages.js";

// Bound the encoded and decoded sizes *before* handing untrusted data to a codec.
// File extensions and MIME types alone are insufficient (notably for SVG).
const MiB = 1024 * 1024;
const rasterError = "Choose a static PNG, JPEG or WebP image.";
const code = (view: DataView, at: number) => view.getUint32(at);
function dimensions(view: DataView) {
  if (view.byteLength < 24) throw Error(rasterError);
  const byte = (at: number) => view.getUint8(at);
  const word = (at: number) => view.getUint16(at);
  if (code(view, 0) === 0x89504e47 && code(view, 4) === 0x0d0a1a0a &&
      code(view, 8) === 13 && code(view, 12) === 0x49484452) {
    for (let at = 8; at + 12 <= view.byteLength; at += 12 + code(view, at)) {
      const tag = code(view, at + 4);
      if (tag === 0x6163544c) throw Error(rasterError); // acTL
      if (tag === 0x49444154) break;
    }
    return { type: "image/png", width: code(view, 16), height: code(view, 20) };
  }
  if (word(0) === 0xffd8) {
    let at = 2;
    while (at + 9 < view.byteLength && byte(at) === 0xff) {
      while (at < view.byteLength && byte(at) === 0xff) at++;
      if (at + 8 > view.byteLength) break;
      const marker = byte(at++);
      const size = word(at);
      if (size < 2 || marker === 0xda || marker === 0xd9) break;
      if ([0xc0, 0xc1, 0xc2].includes(marker) && size >= 8) {
        return { type: "image/jpeg", width: word(at + 5), height: word(at + 3) };
      }
      at += size;
    }
  }
  if (code(view, 0) === 0x52494646 && code(view, 8) === 0x57454250 && view.byteLength >= 30) {
    const type = "image/webp";
    const chunk = code(view, 12);
    if (chunk === 0x56503820 && byte(23) === 0x9d && word(24) === 0x012a) {
      return { type, width: view.getUint16(26, true) & 16383, height: view.getUint16(28, true) & 16383 };
    }
    if (chunk === 0x5650384c && byte(20) === 0x2f) {
      const size = view.getUint32(21, true);
      return { type, width: 1 + (size & 16383), height: 1 + ((size >>> 14) & 16383) };
    }
    if (chunk === 0x56503858 && !(byte(20) & 2)) {
      const size = (at: number) => 1 + view.getUint16(at, true) + byte(at + 2) * 65536;
      return { type, width: size(24), height: size(27) };
    }
  }
  throw Error(rasterError);
}

export function parseDocument(bytes: ArrayBuffer): Result {
  const doc = parseStudioFile(bytes);
  return doc.format === "hatchatlas.plot/1" ? { type: "plot", plot: doc } : { type: "recipe", recipe: doc };
}

type Input = Extract<Job, { task: "parse" }> | Extract<Result, { type: "raster" }>;

// In a local file tab WebKit gives the document and a blob worker distinct
// opaque origins. Read the File where it was selected. Parsing and path
// planning still run in workers, without crossing that boundary with a Blob.
export async function readFile(file: File, imageOnly: boolean, signal: AbortSignal): Promise<Input> {
  if (!imageOnly && /\.json$/i.test(file.name)) {
    if (file.size > 24 * MiB) throw Error("JSON exceeds 24 MiB.");
    return { task: "parse", bytes: await file.arrayBuffer() };
  }
  if (file.size > 32 * MiB) throw Error("Image exceeds 32 MiB.");
  const bytes = await file.arrayBuffer();
  signal.throwIfAborted();
  const info = dimensions(new DataView(bytes));
  const pixels = info.width * info.height;
  if (!pixels || pixels > 32 * 1024 * 1024 || Math.max(info.width, info.height) > 16384) {
    throw Error("Image dimensions exceed 33,554,432 pixels or 16,384 px per side.");
  }
  const image = await createImageBitmap(new Blob([bytes], { type: info.type }), { imageOrientation: "from-image" });
  try {
    signal.throwIfAborted();
    if (image.width * image.height !== pixels) throw Error(rasterError);
    const ratio = Math.min(1, Math.sqrt(MAX_PIXELS / pixels));
    const width = Math.max(1, Math.floor(image.width * ratio));
    const height = Math.max(1, Math.floor(image.height * ratio));
    const ctx = new OffscreenCanvas(width, height).getContext("2d");
    if (!ctx) throw Error("Unable to allocate the image buffer.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);
    return { type: "raster", raster: { width, height, data }, reduced: ratio < 1 };
  } finally {
    image.close();
  }
}
