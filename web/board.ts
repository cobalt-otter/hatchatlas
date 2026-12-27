import { drawingArea } from "../src/model.js";
import type { Plot, Point, Raster, Recipe } from "../src/types.js";
import { along, completed, distance, sequence } from "./sequence.js";
import type { Run, Sequence } from "./sequence.js";

export function toCanvas(image: Raster) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0);
  return canvas;
}

type Context = CanvasRenderingContext2D;
type View = "source" | "split" | "plot";

function source(ctx: Context, art: HTMLCanvasElement, recipe: Recipe) {
  const { x, y, width, height } = drawingArea(recipe);
  const rotated = recipe.rotation % 180 === 90;
  const fit = recipe.fit === "contain" ? Math.min : Math.max;
  const scale = fit(width / (rotated ? art.height : art.width), height / (rotated ? art.width : art.height));
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate(recipe.rotation * Math.PI / 180);
  ctx.scale(scale, scale);
  ctx.drawImage(art, -art.width / 2, -art.height / 2);
  ctx.restore();
}

function travel(ctx: Context, from: Point, to: Point, unit: number) {
  ctx.save();
  ctx.strokeStyle = "#0369d7a6";
  ctx.lineWidth = unit;
  ctx.setLineDash([unit * 3, unit * 2]);
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
  ctx.restore();
}

function ink(ctx: Context, run: Run, plot: Plot, time: number, showTravel: boolean, unit: number): Point {
  const { from, stroke, index, start, down, up } = run;
  const pen = plot.recipe.pens[index];
  if (time < down) {
    const position = along(from, stroke[0], (time - start) / (down - start));
    if (showTravel) travel(ctx, from, position, unit);
    return position;
  }
  if (showTravel) travel(ctx, from, stroke[0], unit);
  ctx.strokeStyle = pen.color;
  ctx.lineWidth = pen.width;
  ctx.beginPath();
  ctx.moveTo(...stroke[0]);
  let remaining = (time - down) * plot.recipe.speed.draw;
  let point = stroke[0];
  for (let i = 1; i < stroke.length; i++) {
    if (time < up) {
      const length = distance(point, stroke[i]);
      if (length > remaining) {
        point = along(point, stroke[i], remaining / length);
        ctx.lineTo(...point);
        break;
      }
      remaining -= length;
    }
    point = stroke[i];
    ctx.lineTo(...point);
  }
  ctx.stroke();
  return point;
}

function configure(ctx: Context, scale: number, x: number, y: number) {
  ctx.setTransform(scale, 0, 0, scale, x, y);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

export class Board {
  plan?: Sequence;
  view: View = "plot";
  time = 0;
  zoom = 1;
  split = 0.5;
  private plot?: Plot;
  private art?: HTMLCanvasElement;
  private hidden = new Set<number>();
  private showTravel = false;
  private panX = 0;
  private panY = 0;
  private frame = 0;
  private cache = document.createElement("canvas");
  private painted = 0;
  private pointers = new Map<number, Point>();
  private splitting = false;

  constructor(private canvas: HTMLCanvasElement, private onZoom: () => void) {
    new ResizeObserver(() => this.invalidate()).observe(canvas);
    canvas.addEventListener("wheel", event => {
      event.preventDefault();
      const amount = event.deltaY * (event.deltaMode === 0 ? 1 : 16);
      this.magnify(Math.exp(-amount * (event.ctrlKey ? 0.01 : 0.002)), event.offsetX, event.offsetY);
    }, { passive: false });
    canvas.onpointerdown = event => {
      if (event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      this.pointers.set(event.pointerId, [event.offsetX, event.offsetY]);
      this.splitting = this.pointers.size === 1 && this.view === "split" && Math.abs(event.offsetX - canvas.clientWidth * this.split) < 25;
      canvas.classList.add("dragging");
    };
    canvas.onpointermove = event => {
      const x = event.offsetX, y = event.offsetY;
      const last = this.pointers.get(event.pointerId);
      canvas.classList.toggle("resizing", this.view === "split" && Math.abs(x - canvas.clientWidth * this.split) < 25);
      if (!last) return;
      const next: Point = [x, y];
      this.pointers.set(event.pointerId, next);
      const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1];
      if (other) this.magnify(distance(next, other) / Math.max(1, distance(last, other)), other[0], other[1]);
      else if (this.splitting) this.compare(x / canvas.clientWidth);
      else this.pan(x - last[0], y - last[1]);
    };
    canvas.onlostpointercapture = event => {
      this.pointers.delete(event.pointerId);
      if (!this.pointers.size) canvas.classList.remove("dragging");
    };
    canvas.ondblclick = () => this.reset();
    canvas.onkeydown = event => {
      const keys: Record<string, Point> = { ArrowLeft: [-35, 0], ArrowRight: [35, 0], ArrowUp: [0, -35], ArrowDown: [0, 35] };
      const direction = keys[event.key];
      if (!direction) return;
      event.preventDefault();
      if (this.view === "split" && direction[0] && !event.shiftKey) this.compare(this.split + direction[0] / 700);
      else this.pan(...direction);
    };
  }

  setSource(raster?: Raster) {
    this.art = raster ? toCanvas(raster) : undefined;
    this.reset();
  }

  setPlot(plot?: Plot) {
    this.plot = plot;
    this.plan = plot ? sequence(plot) : undefined;
    this.time = this.plan?.seconds ?? 0;
    this.invalidate();
  }

  visibility(hidden: Set<number>, showTravel: boolean) {
    this.hidden = hidden;
    this.showTravel = showTravel;
    this.invalidate();
  }

  reset() {
    this.panX = this.panY = 0;
    this.zoom = 1;
    this.split = 0.5;
    this.onZoom();
    this.invalidate();
  }

  magnify(factor: number, x = this.canvas.clientWidth / 2, y = this.canvas.clientHeight / 2) {
    const zoom = Math.max(0.25, Math.min(24, this.zoom * factor));
    const change = zoom / this.zoom - 1;
    this.zoom = zoom;
    this.onZoom();
    this.pan((this.canvas.clientWidth / 2 + this.panX - x) * change, (this.canvas.clientHeight / 2 + this.panY - y) * change);
  }

  private pan(dx: number, dy: number) {
    this.panX += dx;
    this.panY += dy;
    this.invalidate();
  }

  private compare(split: number) {
    this.split = Math.max(0.03, Math.min(0.97, split));
    this.repaint();
  }

  private invalidate() {
    this.painted = 0;
    this.repaint();
  }

  repaint() {
    if (!this.frame) this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  private draw() {
    const { canvas, plot, plan, cache, view, art } = this;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 3, Math.sqrt(8e6 / (w * h)));
    const ctx = canvas.getContext("2d")!;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = cache.width = Math.round(w * ratio);
      canvas.height = cache.height = Math.round(h * ratio);
      this.painted = 0;
    }
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!plot || !plan) return;
    const { paper } = plot.recipe;
    const scale = this.zoom * Math.min((w - 36) / paper.width, (h - 32) / paper.height);
    if (scale <= 0) return;
    const width = paper.width * scale, height = paper.height * scale;
    const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(n, limit));
    this.panX = clamp(this.panX, Math.max(0, (w + width) / 2 - 60));
    this.panY = clamp(this.panY, Math.max(0, (h + height) / 2 - 60));
    const x = (w - width) / 2 + this.panX, y = (h - height) / 2 + this.panY;
    const unit = 1 / scale;
    ctx.save();
    configure(ctx, ratio * scale, x * ratio, y * ratio);
    ctx.shadowColor = "#14211b35";
    ctx.shadowOffsetY = 5 * ratio;
    ctx.shadowBlur = 15 * ratio;
    ctx.fillStyle = paper.color;
    ctx.fillRect(0, 0, paper.width, paper.height);
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "#2b352914";
    ctx.lineWidth = unit;
    ctx.strokeRect(0, 0, paper.width, paper.height);
    if (view !== "plot" && art) source(ctx, art, plot.recipe);
    const cut = this.split * w;
    if (view === "split") {
      ctx.beginPath();
      ctx.rect((cut - x) * unit, -y * unit, w * unit, h * unit);
      ctx.clip();
      ctx.fillStyle = paper.color;
      ctx.fillRect(0, 0, paper.width, paper.height);
    }
    if (view !== "source") {
      const count = completed(plan.runs, this.time);
      // Cache only completed paths. The moving nib and partial path are redrawn
      // independently, so playback cost scales with newly completed work.
      const layer = cache.getContext("2d")!;
      if (count < this.painted) this.painted = 0;
      if (this.painted === 0) {
        layer.resetTransform();
        layer.clearRect(0, 0, cache.width, cache.height);
        configure(layer, ratio * scale, x * ratio, y * ratio);
      }
      while (this.painted < count) {
        const run = plan.runs[this.painted++];
        if (!this.hidden.has(run.index)) ink(layer, run, plot, Infinity, this.showTravel, unit);
      }
      ctx.save();
      ctx.resetTransform();
      ctx.drawImage(cache, 0, 0);
      ctx.restore();
      const active = plan.runs[count];
      if (active && this.time >= active.start && !this.hidden.has(active.index)) {
        const point = ink(ctx, active, plot, this.time, this.showTravel, unit);
        ctx.fillStyle = this.time < active.down ? "#0369d7" : plot.recipe.pens[active.index].color;
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2 * unit;
        ctx.beginPath();
        ctx.arc(...point, 5 * unit, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
    if (view === "split") {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = "#172b29";
      ctx.fillRect(cut - 1, 0, 2, h);
      ctx.beginPath();
      ctx.arc(cut, h / 2, 16, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#fff";
      for (const offset of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cut + offset * 9, h / 2);
        ctx.lineTo(cut + offset * 3, h / 2 - 5);
        ctx.lineTo(cut + offset * 3, h / 2 + 5);
        ctx.fill();
      }
    }
  }
}
