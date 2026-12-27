import { zlibSync } from "fflate";
import type { Plot, Recipe } from "../types.js";
import { paths } from "./paths.js";

const encoder = new TextEncoder();
const scale = 72 / 25.4;

// PDF has no exponent notation. Round calculated values only, keeping the
// plot's original millimetre coordinates intact.
export function decimal(value: number): string {
  return String(Number(value.toFixed(7)));
}

export function rgb(hex: string): string {
  return [1, 3, 5].map(i => decimal(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");
}

// A small PDF 1.4 writer. Each independent stream starts in top-left mm
// coordinates and restores the graphics state before the next one. Sharing
// streams across pages avoids duplicating artwork in the proof.
export function pdf(paper: Recipe["paper"], pages: string[][], calibration = false): Uint8Array {
  const width = decimal(paper.width * scale), height = decimal(paper.height * scale);
  const transform = `q\n${decimal(scale)} 0 0 -${decimal(scale)} 0 ${height} cm\n1 J 1 j\n`;
  const pieces: Uint8Array[] = [];
  const offsets = [0];
  let length = 0;
  function write(data: string | Uint8Array) {
    const chunk = typeof data === "string" ? encoder.encode(data) : data;
    pieces.push(chunk);
    length += chunk.length;
  }
  function object(body: string, stream?: Uint8Array) {
    const id = offsets.length;
    offsets.push(length);
    write(`${id} 0 obj\n${body}\n`);
    if (stream) {
      write("stream\n");
      write(stream);
      write("\nendstream\n");
    }
    write("endobj\n");
  }

  write("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const labels = calibration ? "0 << /P (Calibration ) /S /D >>"
    : "0 << /P (Composite) >> 1 << /P (Pen ) /S /D >>";
  object(`<< /Type /Catalog /Pages 2 0 R /PageLabels << /Nums [${labels}] >> >>`);
  const kids = pages.map((_, i) => `${i + 3} 0 R`).join(" ");
  object(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
  const resources = calibration
    ? "/Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> >>"
    : "";
  const streams = new Map<string, string>();
  for (const page of pages) {
    const refs = page.map(content => {
      if (!streams.has(content)) streams.set(content, `${3 + pages.length + streams.size} 0 R`);
      return streams.get(content);
    });
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << ${resources} >> /Contents [${refs.join(" ")}] >>`);
  }
  for (const stream of streams.keys()) {
    const data = zlibSync(encoder.encode(transform + stream + "\nQ\n"), { level: 6 });
    object(`<< /Length ${data.length} /Filter /FlateDecode >>`, data);
  }
  const xref = length;
  write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const offset of offsets.slice(1)) write(`${String(offset).padStart(10, "0")} 00000 n \n`);
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const bytes = new Uint8Array(length);
  let position = 0;
  for (const piece of pieces) {
    bytes.set(piece, position);
    position += piece.length;
  }
  return bytes;
}

export function proof(plot: Plot): Uint8Array {
  const { paper, pens } = plot.recipe;
  const background = `${rgb(paper.color)} rg\n0 0 ${paper.width} ${paper.height} re f\n`;
  const inks = plot.layers.map(({ strokes }, i) =>
    `${rgb(pens[i].color)} RG\n${pens[i].width} w\n` + paths(strokes, "pdf"));
  return pdf(paper, [[background, ...inks], ...inks.map(ink => [background, ink])]);
}
