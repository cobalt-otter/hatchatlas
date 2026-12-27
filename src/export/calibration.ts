import { registration } from "../model.js";
import type { Pen, Recipe } from "../types.js";
import { decimal as n, pdf, rgb } from "./pdf.js";
import { paths } from "./paths.js";

const dark = "#182e34", accent = "#007064", muted = "#435960", hairline = "#bccbc9";
const clamp = (lo: number, v: number, hi: number) => Math.max(lo, Math.min(v, hi));
const mm = (v: number) => Math.round(v * 1000) / 1000 + " mm";

// At either end of the allowed range, put both alternatives on the
// available side instead of showing the same pitch twice.
function samples(spacing: number, pens: Pen[]): number[] {
  const ratios = spacing * 0.75 < 0.25 ? [1, 1.25, 1.5]
    : spacing * 1.25 > 12 ? [0.5, 0.75, 1] : [0.75, 1, 1.25];
  const values = ratios.map(r => r === 1 ? spacing : Math.round(spacing * r * 1000) / 1000);
  // Keep one comparison with clear space between even the broadest strokes.
  const widest = Math.max(...pens.map(pen => pen.width));
  if (values[2] <= widest) values[2] = Math.round(widest * 1250) / 1000;
  return values;
}

class Sheet {
  content = "";
  guides = false;

  // Only fixed ASCII copy and formatted numbers enter the PDF.
  text(x: number, y: number, size: number, label: string, bold = false, color = dark) {
    const value = label.replace(/[()\\]/g, "\\$&");
    this.content += `${rgb(color)} rg BT /${bold ? "F2" : "F1"} ${n(size)} Tf 1 0 0 -1 ${n(x)} ${n(y)} Tm (${value}) Tj ET\n`;
  }

  line(x: number, y: number, a: number, b: number, weight: number, color: string) {
    this.content += `${rgb(color)} RG ${n(weight)} w ${n(x)} ${n(y)} m ${n(a)} ${n(b)} l S\n`;
  }

  ruler(x: number, y: number, width: number, scale: number) {
    const length = Math.floor((width - 10 * scale) / 10) * 10;
    const size = Math.min(4, scale * 2.55);
    this.line(x, y, x + length, y, 0.22, dark);
    for (let i = 0; i <= length; i++) {
      const major = i % 10 === 0;
      this.line(x + i, y, x + i, y + (major ? 3 : i % 5 === 0 ? 2 : 1.25) * scale, major ? 0.24 : 0.14, dark);
      if (major) {
        const label = String(i);
        this.text(x + i - label.length * size * 0.278, y + 6.1 * scale, size, label, false, muted);
      }
    }
    this.text(x + length + 3.8 * scale, y + 6.1 * scale, size, "mm", true, muted);
  }

  // Keep light inks visible. These are line-width references, not a
  // simulation of ink on paper (the proof uses the recipe background).
  field(x: number, y: number, w: number, h: number, pen: Pen, pitch?: number) {
    // Tall swatches double as guides for real ink. Leave a clear strip
    // between matching sets of strokes so the user can join them by hand.
    if (pitch !== undefined && h >= 24) {
      this.guides = true;
      this.field(x, y, w, Math.min(14, h * 0.4), pen, pitch);
      this.field(x, y + h - 5, w, 5, pen, pitch);
      return;
    }
    const [r, g, b] = [1, 3, 5].map(i => parseInt(pen.color.slice(i, i + 2), 16));
    if (0.299 * r + 0.587 * g + 0.114 * b > 165)
      this.content += `${rgb(dark)} rg ${n(x)} ${n(y)} ${n(w)} ${n(h)} re f\n`;
    this.content += `${rgb(pen.color)} RG ${pen.width} w\n`;
    const inset = pen.width / 2 + 0.4;
    if (pitch === undefined) {
      const mid = n(y + h / 2);
      this.content += `${n(x + inset)} ${mid} m ${n(x + w - inset)} ${mid} l S\n`;
    } else {
      const intervals = Math.floor((w - 2 * inset) / pitch);
      for (let i = 0; i <= intervals; i++) {
        const at = n(x + w / 2 + (i - intervals / 2) * pitch);
        this.content += `${at} ${n(y + inset)} m ${at} ${n(y + h - inset)} l S\n`;
      }
    }
  }
}

export function calibration(recipe: Recipe): Uint8Array {
  const { paper, pens, spacing } = recipe;
  const pitches = samples(spacing, pens);
  const { width, height } = paper;
  const narrow = width < 104;
  // Typography and whitespace scale, but the ruler, nibs, marks and pitch
  // always stay in physical mm. On narrow stock stack the three swatches.
  const margin = Math.max(9, Math.min(width, height) * 0.083);
  const w = width - 2 * margin, h = height - 2 * margin;
  const rowUnits = narrow ? 26 : 19;
  const required = (narrow ? 39 : 48) + rowUnits * pens.length;
  const s = clamp(0.82, Math.min(width / (narrow ? 78 : 128), h / required), 2.6);
  const header = clamp(11 * s, h * 0.13, 17 * s);
  const ruler = clamp(8 * s, h * 0.08, 11 * s);
  const footer = clamp(7 * s, h * 0.09, 11 * s);
  const legend = narrow ? 0 : clamp(6 * s, h * 0.055, 9 * s);
  const area = h - header - ruler - footer - legend;
  const rows = Math.max(1, Math.floor(area / (rowUnits * s) + 1e-9));
  const gutter = 6 * s;
  const columns = narrow ? 1 : Math.min(Math.ceil(pens.length / rows),
    Math.max(1, Math.floor((w + gutter) / (Math.max(86, 88 * s) + gutter))));
  const capacity = rows * columns;
  const columnWidth = (w - gutter * (columns - 1)) / columns;
  const count = Math.ceil(pens.length / capacity);
  const crosses = registration({ ...recipe, paper: { ...paper, marks: true } });
  const pages: string[][] = [];

  for (let page = 0; page < count; page++) {
    const sheet = new Sheet();
    sheet.content = `${rgb(dark)} RG 0.2 w\n` + paths(crosses, "pdf");
    const first = page * capacity;
    const batch = pens.slice(first, first + capacity);
    const rowHeight = area / Math.ceil(batch.length / columns);
    const title = Math.min(7.2 * s, header * 0.43);
    const baseline = margin + title * 0.8;
    for (let i = 0; i < 4; i++) {
      const x = margin + i * title * 0.29;
      sheet.line(x, baseline, x + title * 0.35, baseline - title * 0.71, title * 0.14, accent);
    }
    sheet.text(margin + 1.55 * title, baseline, title, narrow ? "Pen test" : "Pen calibration", true);
    sheet.text(margin + w - 8 * s, baseline, 2.9 * s, `${page + 1} / ${count}`, true, muted);
    sheet.text(margin, margin + header * 0.74, 2.85 * s, narrow
      ? "Print at 100%. Align crosses." : "Print at 100%. Check the ruler and align the crosses.", false, muted);
    sheet.ruler(margin, margin + header, w, s);

    const top = margin + header + ruler;
    const labelWidth = (narrow ? 15 : 21) * s;
    const gap = 3 * s;
    const swatch = (columnWidth - labelWidth - 2 * gap) / 3;
    function pitchLabel(x: number, y: number, pitch: number) {
      const current = pitch === spacing;
      sheet.text(x, y, 2.8 * s, mm(pitch), current, current ? accent : muted);
    }
    for (const [index, pen] of batch.entries()) {
      const x = margin + (index % columns) * (columnWidth + gutter);
      const y = top + legend + Math.floor(index / columns) * rowHeight;
      const number = "P" + String(first + index + 1).padStart(2, "0");
      sheet.line(x, y, x + columnWidth, y, 0.2, hairline);
      if (narrow) {
        const band = Math.max(5.6 * s, 4.6);
        sheet.text(x, y + band * 0.69, 3 * s, number, true);
        sheet.text(x + 8 * s, y + band * 0.69, 2.8 * s, mm(pen.width));
        sheet.field(x + 24 * s, y + 0.3, columnWidth - 24 * s, band - 0.6, pen);
        const row = (rowHeight - band) / 3;
        pitches.forEach((pitch, k) => {
          const start = y + band + k * row;
          pitchLabel(x, start + row / 2 + s, pitch);
          sheet.field(x + labelWidth, start + s * 0.6, columnWidth - labelWidth, row - 1.2 * s, pen, pitch);
        });
      } else {
        const pad = Math.min(4 * s, rowHeight * 0.15);
        if (index < columns) sheet.text(x, y - 2 * s, 2.7 * s, "PEN / NIB", true, muted);
        sheet.text(x, y + pad + 3 * s, 3.8 * s, number, true);
        sheet.text(x, y + pad + 7 * s, 2.8 * s, mm(pen.width));
        sheet.field(x, y + rowHeight - pad - 4.5 * s, labelWidth - gap, 4.5 * s, pen);
        pitches.forEach((pitch, k) => {
          const left = x + labelWidth + k * (swatch + gap);
          if (index < columns) pitchLabel(left, y - 2 * s, pitch);
          sheet.field(left, y + pad, swatch, rowHeight - 2 * pad, pen, pitch);
        });
      }
    }

    const bottom = height - margin;
    sheet.line(margin, bottom - footer, margin + w, bottom - footer, 0.2, hairline);
    sheet.text(margin, bottom - footer * 0.48, 2.7 * s,
      narrow ? "Bold = set spacing." : "Bold shows the set spacing, measured center to center.", true, accent);
    const tip = sheet.guides
      ? (narrow ? "Join the ticks. Check dry lines." : "Join the ticks with your pen. Pick the closest lines still separate when dry.")
      : (narrow ? "Pick the closest distinct lines." : "Try real ink. Pick the closest lines that stay separate when dry.");
    sheet.text(margin, bottom, 2.7 * s, tip, false, muted);
    pages.push([sheet.content]);
  }
  return pdf(paper, pages, true);
}
