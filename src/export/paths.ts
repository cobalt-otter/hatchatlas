import type { Stroke } from "../types.js";

// Flatten the coordinate text in batches. Even a single path can contain
// hundreds of thousands of vertices. Avoid retaining a string per point.
export function paths(strokes: Stroke[], format: "svg" | "pdf"): string {
  const svg = format === "svg";
  const chunks: string[] = [];
  const batch: (string | number)[] = [];
  for (const stroke of strokes) {
    if (svg) batch.push('    <path d="');
    for (let i = 0; i < stroke.length; i++) {
      const [x, y] = stroke[i];
      if (svg) batch.push(i ? "L" : "M", x, " ", y);
      else batch.push(x, " ", y, i ? " l\n" : " m\n");
      if (batch.length >= 16384) {
        chunks.push(batch.join(""));
        batch.length = 0;
      }
    }
    batch.push(svg ? '"/>\n' : "S\n");
  }
  chunks.push(batch.join(""));
  return chunks.join("");
}
