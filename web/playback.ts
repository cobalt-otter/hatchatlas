import { metrics } from "../src/model.js";
import type { Metrics, Plot } from "../src/types.js";
import type { Board } from "./board.js";
import { completed } from "./sequence.js";
import { all, button, get, input, select, t, text, tip } from "./ui.js";

function clock(seconds: number) {
  const n = Math.round(seconds);
  const hours = Math.floor(n / 3600);
  const two = (v: number) => String(v).padStart(2, "0");
  return (hours ? hours + ":" : "") + two(Math.floor(n / 60) % 60) + ":" + two(n % 60);
}

function duration(seconds: number) {
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds) % 60];
  return (h ? h + t("h ", "时 ") : "") + (m || h ? m + t("m ", "分 ") : "") + s + t("s", "秒");
}

function length(mm: number) {
  return mm < 1000 ? +mm.toFixed(1) + " mm" : (mm / 1000).toFixed(2) + " m";
}

function drawBar(id: string, renderer: (fill: (from: number, to: number, color: string) => void) => void) {
  const canvas = get<HTMLCanvasElement>(id);
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderer((from, to, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(from * canvas.width, 0, Math.max(1, (to - from) * canvas.width - 2), canvas.height);
  });
}

export class Playback {
  private frame = 0;
  private activePlot = false;
  private plot?: Plot;
  private summary?: Metrics;
  private scrub = input("scrub");
  private play = button("playButton");

  constructor(private board: Board, private showPlot: () => void) {
    this.play.onclick = () => this.toggle();
    this.scrub.oninput = () => {
      this.pause();
      this.showPlot();
      this.seek(this.scrub.valueAsNumber / Number(this.scrub.max) * (board.plan?.seconds || 0));
    };
    this.scrub.onkeydown = event => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      this.pause();
      this.showPlot();
      const seconds = board.plan?.seconds || 0;
      const sign = ["ArrowLeft", "ArrowDown"].includes(event.key) ? -1 : 1;
      this.seek(Math.max(0, Math.min(seconds, board.time + sign * (event.shiftKey ? 1 : seconds / 100))));
    };
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.pause(); });
  }

  load(plot?: Plot) {
    this.pause();
    this.plot = plot;
    this.summary = plot && metrics(plot);
    this.board.setPlot(plot);
    this.enable(Boolean(plot));
  }

  enable(on: boolean) {
    this.pause();
    // A previous drawing can remain visible while the recipe is invalid.
    // Never attach the prior layer counts to the new pen order.
    this.activePlot = on;
    this.refresh();
    this.scrub.disabled = this.play.disabled = !on || !this.board.plan?.seconds;
  }

  refresh() {
    const m = this.activePlot ? this.summary : undefined;
    const plot = this.activePlot ? this.plot : undefined;
    const plan = this.activePlot ? this.board.plan : undefined;
    this.titles();
    this.readout();
    text("duration", m ? duration(Math.round(m.seconds)) : "—");
    text("ink", m ? length(m.inkMm) : "—");
    text("paths", m ? m.paths.toLocaleString("en-US") : "—");
    text("swaps", m ? String(m.swaps) : "—");
    text("air", m ? length(m.travelMm) : "—");
    const saved = m ? Math.max(0, m.beforeMm - m.travelMm) : 0;
    const amount = length(saved) + " (" + (m?.beforeMm ? (100 * saved / m.beforeMm).toFixed(1) : "0") + "%)";
    text("saved", !plot ? "—" : plot.recipe.optimize ? t("Travel saved · ", "节省空移 · ") + amount : t("Routing off", "路径优化已关闭"));
    const warnings = [];
    if (m && plot) {
      if (!m.paths) warnings.push(t("No ink. Check the image, contrast and minimum stroke.", "无绘制路径，请检查图像、对比度和最短线段。"));
      else if (plot.layers.some(layer => !layer.strokes.length)) warnings.push(t("An empty pen can be skipped.", "可跳过没有路径的画笔。"));
      if (plot.recipe.pens.some(p => p.width > plot.recipe.spacing)) warnings.push(t("A nib exceeds spacing. Test for ink overlap.", "笔宽超过间距。请测试墨线是否重叠。"));
      if (m.paths > 30_000) warnings.push(t("Many lifts. Try a larger spacing.", "抬笔次数多，可增大间距。"));
    }
    get("warning").hidden = !warnings.length;
    text("warning", warnings.join(" "));
    all(".pen-stats").forEach((el, i) => {
      const band = plan?.bands.find(b => b.index === i);
      const count = plot?.layers[i]?.strokes.length ?? 0;
      el.textContent = !plot ? "" : count.toLocaleString("en-US") + t(" paths · ", " 条路径 · ") + length(band?.ink ?? 0);
    });
    drawBar("inkBar", fill => {
      let x = 0;
      if (!m?.inkMm || !plan || !plot) return;
      for (const band of plan.bands) {
        fill(x, x + band.ink / m.inkMm, plot.recipe.pens[band.index].color);
        x += band.ink / m.inkMm;
      }
    });
    get("inkBar").title = plan?.bands.map(b => plot?.recipe.pens[b.index].name + " · " + length(b.ink)).join("\n") ?? "";
    drawBar("bands", fill => {
      if (!plan || !plot) return;
      for (const band of plan.bands) {
        fill(band.ready / plan.seconds, band.end / plan.seconds, plot.recipe.pens[band.index].color);
      }
    });
  }

  pause() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.titles();
  }

  private titles() {
    tip(this.play, this.frame ? t("Pause (Space)", "暂停 (空格)") : t("Play (Space)", "播放 (空格)"));
    this.play.querySelector("use")!.setAttribute("href", this.frame ? "#pause" : "#play");
  }

  private toggle() {
    if (this.frame) return this.pause();
    this.showPlot();
    const end = this.board.plan!.seconds;
    if (this.board.time >= end) this.seek(0);
    let last = performance.now();
    const step = (timestamp: number) => {
      const delta = Math.max(0, timestamp - last) / 1000;
      last = timestamp;
      this.seek(Math.min(end, this.board.time + delta * Number(select("rate").value)));
      if (this.board.time >= end) this.pause();
      else this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
    this.titles();
  }

  private seek(time: number) {
    this.board.time = time;
    this.board.repaint();
    this.readout();
  }

  private readout() {
    const { plan, time } = this.board;
    const total = plan?.seconds || 0;
    const current = plan?.runs[completed(plan.runs, time)];
    const label = current && this.plot ? this.plot.recipe.pens[current.index].name + " · " +
      (time < current.start ? t("Swap", "换笔") : time < current.down ? t("Travel", "空移") :
        time < current.up ? t("Draw", "绘制") : t("Lift", "抬笔")) : t("Playback", "路径回放");
    text("time", clock(time) + " / " + clock(total));
    text("now", label);
    this.scrub.value = String(total ? time / total * Number(this.scrub.max) : 0);
    this.scrub.setAttribute("aria-valuetext", label + " " + get("time").textContent);
  }
}
