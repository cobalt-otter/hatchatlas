import { defaultRecipe, validateRecipe } from "../src/model.js";
import { sampleImage } from "../src/samples.js";
import type { Plot, Raster, Recipe, Sample } from "../src/types.js";
import { readFile } from "./intake.js";
import { Board, toCanvas } from "./board.js";
import type { Job, Output, Result } from "./messages.js";
import { Playback } from "./playback.js";
import {
  all, bindControls, button, chinese, explain, get, input, layers, paperFormat,
  pressed, syncControls, t, text, tip, translate,
} from "./ui.js";

declare const HATCH_WORKER_SOURCE: string;
const workerURL = URL.createObjectURL(new Blob([HATCH_WORKER_SOURCE], { type: "text/javascript" }));
const modal = (id: string) => get<HTMLDialogElement>(id);
function showZoom() {
  const percent = Math.round(board.zoom * 100) + "%";
  text("zoom", percent);
  tip(button("zoom"), percent + t(" · Fit paper (0)", " · 适合画布 (0)"));
}
const board = new Board(get<HTMLCanvasElement>("board"), showZoom);
const playback = new Playback(board, () => { if (board.view === "source") view("plot"); });

let recipe = defaultRecipe();
let raster: Raster | undefined;
let sample: Sample | undefined;
let plot: Plot | undefined;
let hidden = new Set<number>();
let solo = -1;
let travel = false;
let previousHidden = new Set<number>();
let saved = JSON.stringify(recipe);
let edited = false;
let state: "pending" | "ready" | "error" | "canceled" = "pending";
let reason = "";
let progress = 0;
const undo: Recipe[] = [], redo: Recipe[] = [];
let lastEdit = 0, lastField: string | undefined;

const controls = {
  recipe: () => recipe,
  hide(index: number, isolate: boolean) {
    if (isolate) {
      if (solo === index) {
        hidden = previousHidden;
        solo = -1;
      } else {
        if (solo === -1) previousHidden = new Set(hidden);
        solo = index;
        hidden = new Set(recipe.pens.map((_, i) => i).filter(i => i !== index));
      }
    } else {
      solo = -1;
      if (hidden.has(index)) hidden.delete(index);
      else hidden.add(index);
    }
    board.visibility(hidden, travel);
    syncControls(recipe, !raster, hidden, solo);
  },
  change(draft: Recipe, field?: string, expand?: number) {
    if (!raster || JSON.stringify(recipe) === JSON.stringify(draft)) return;
    const now = performance.now();
    if (!field || lastField !== field || now - lastEdit > 750) {
      undo.push(recipe);
      if (undo.length > 80) undo.shift();
    }
    redo.length = 0;
    lastEdit = now;
    lastField = field;
    apply(draft, field, expand);
  },
};

function apply(draft: Recipe, field?: string, expand?: number) {
  const changed = recipe.pens.length !== draft.pens.length || recipe.pens.some((pen, i) => pen.id !== draft.pens[i].id);
  recipe = draft;
  if (!field && (changed || expand !== undefined)) {
    resetLayers(expand);
  }
  update(field);
  schedule(160);
}

function resetLayers(expand?: number) {
  hidden = new Set();
  solo = -1;
  layers(controls, !raster, expand);
  board.visibility(hidden, travel);
}

function update(field?: string) {
  edited = JSON.stringify(recipe) !== saved;
  document.title = (edited ? "• " : "") + "HatchAtlas · " + t("Pen plotter studio", "绘图仪工作室");
  button("undo").disabled = !undo.length;
  button("redo").disabled = !redo.length;
  syncControls(recipe, !raster, hidden, solo, field);
  for (const el of all("[data-sample]")) pressed(el, el.dataset.sample === sample);
  for (const el of all<HTMLButtonElement>("[data-view]")) el.disabled = !raster && el.dataset.view !== "plot";
  get("locked").hidden = !!raster;
}

function historyStep(from: Recipe[], to: Recipe[]) {
  if (!from.length || !raster) return;
  lastField = undefined;
  to.push(recipe);
  apply(from.pop()!);
}
button("undo").onclick = () => historyStep(undo, redo);
button("redo").onclick = () => historyStep(redo, undo);
window.addEventListener("beforeunload", event => {
  if (!edited) return;
  event.preventDefault();
  event.returnValue = true;
});

// One worker owns each synchronous job. A queued message from a terminated
// worker can never be accepted by the worker that replaces it.
class Task {
  private current?: Worker;
  cancel() {
    this.current?.terminate();
    this.current = undefined;
  }
  run(job: Job, receive: (reply: Result) => void) {
    this.cancel();
    try {
      const worker = this.current = new Worker(workerURL);
      const finish = (reply: Result) => {
        if (this.current !== worker) return;
        if (reply.type !== "progress") this.cancel();
        receive(reply);
      };
      worker.onmessage = (event: MessageEvent<Result>) => finish(event.data);
      worker.onerror = event => {
        event.preventDefault();
        finish({ type: "error", message: event.message || t("Worker could not start.", "无法启动工作线程。") });
      };
      worker.onmessageerror = () => finish({ type: "error", message: t("Invalid worker reply.", "工作线程返回数据无效。") });
      worker.postMessage(job, job.task === "parse" ? [job.bytes] : []);
    } catch (error) {
      this.cancel();
      receive({ type: "error", message: String(error) });
    }
  }
}

const rendering = new Task(), fileTask = new Task();
let timer = 0;
function stop() {
  clearTimeout(timer);
  rendering.cancel();
}

function status() {
  const ready = state === "ready";
  get("work").dataset.state = state;
  get("status").classList.toggle("pending", !ready);
  const label = ready ? (raster ? t("Ready", "就绪") : t("Read-only plot", "只读绘图")) :
    state === "pending" ? t("Rendering", "绘制中") : state === "error" ? t("Needs attention", "请检查设置") : t("Canceled", "已取消");
  text("status", label + (edited ? t(" · Edited", " · 已编辑") : ""));
  const paper = plot?.recipe.paper;
  const format = paper && paperFormat(paper);
  text("dimensions", paper ? (format ? format + " · " : "") + paper.width + " × " + paper.height + " mm" : "");
  button("export").disabled = !ready;
  get("notice").hidden = ready;
  const active = state === "pending";
  const notice = active ? label + " " + progress + "%" : state === "error" ? explain(reason) : label;
  text("noticeText", notice + (!ready && plot ? t(" · Previous preview", " · 显示上次预览") : ""));
  text("noticeAction", active ? t("Cancel", "取消") : t("Retry", "重试"));
}

function fail(message: string) {
  state = "error";
  reason = message;
  status();
}

function acceptPlot(result: Plot) {
  plot = result;
  playback.load(result);
  state = "ready";
  status();
}

function schedule(delay: number) {
  stop();
  if (!raster) return;
  playback.enable(false);
  try {
    validateRecipe(recipe);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
    return;
  }
  state = "pending";
  progress = 0;
  status();
  timer = window.setTimeout(() => {
    if (!raster) return;
    rendering.run({ task: "render", raster, recipe }, reply => {
      if (reply.type === "progress") {
        progress = Math.round(reply.fraction * 100);
        status();
      } else if (reply.type === "plot") acceptPlot(reply.plot);
      else if (reply.type === "error") fail(reply.message);
    });
  }, delay);
}

button("noticeAction").onclick = () => {
  if (state === "pending") {
    stop();
    state = "canceled";
    status();
  } else schedule(0);
};

function thumbnail(canvas: HTMLCanvasElement, image: Raster) {
  const source = toCanvas(image);
  canvas.width = 180;
  canvas.height = Math.min(360, Math.max(90, Math.round(canvas.width * image.height / image.width)));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
}

function source(image: Raster, id?: Sample, reduced = false) {
  stop();
  const locked = !raster;
  raster = image;
  sample = id;
  plot = undefined;
  playback.load();
  board.setSource(image);
  view("plot");
  get("custom").hidden = !!id;
  get("samples").hidden = !id;
  const preview = document.querySelector<HTMLCanvasElement>("#custom canvas")!;
  preview.width = 0;
  if (!id) {
    button("examples").setAttribute("aria-expanded", "false");
    thumbnail(preview, image);
    text("size", image.width + " × " + image.height + " px" + (reduced ? " ↓" : ""));
  }
  if (locked) resetLayers();
  update();
  schedule(0);
}

function reopen(incoming: Plot) {
  if (edited && !confirm(t("Replace unsaved recipe changes with this plot?", "要用此绘图替换尚未保存的配方更改吗？"))) return;
  stop();
  raster = sample = undefined;
  recipe = incoming.recipe;
  lastField = undefined;
  saved = JSON.stringify(recipe);
  undo.length = redo.length = 0;
  get("custom").hidden = true;
  document.querySelector<HTMLCanvasElement>("#custom canvas")!.width = 0;
  get("samples").hidden = false;
  board.setSource();
  view("plot");
  resetLayers();
  update();
  acceptPlot(incoming);
}

function problem(message: string) {
  text("errorText", explain(message));
  modal("problem").showModal();
}
type FileAction = { task: "open"; file: File; imageOnly: boolean } | Extract<Job, { task: "export" }>;
let intake: AbortController | undefined;
function cancelFile() {
  intake?.abort();
  intake = undefined;
  fileTask.cancel();
}
function processFile(job: FileAction) {
  playback.pause();
  cancelFile();
  const signal = (intake = new AbortController()).signal;
  modal("busy").showModal();
  const receive = (reply: Result) => {
    if (signal.aborted) return;
    intake = undefined;
    modal("busy").close();
    switch (reply.type) {
      case "error": problem(reply.message); break;
      case "raster": source(reply.raster, undefined, reply.reduced); break;
      case "plot": reopen(reply.plot); break;
      case "recipe":
        if (raster) controls.change(reply.recipe);
        else problem(t("Choose an image before applying a recipe.", "应用配方前请先选择图像。"));
        break;
      case "download": {
        const url = URL.createObjectURL(reply.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = reply.name;
        document.body.append(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
        if (job.task === "export" && ["recipe", "kit", "plot"].includes(job.output)) {
          saved = JSON.stringify(job.plot.recipe);
          update();
          status();
        }
      }
    }
  };
  if (job.task === "export") fileTask.run(job, receive);
  else readFile(job.file, job.imageOnly, signal).then(input => {
    if (signal.aborted) return;
    if ("task" in input) fileTask.run(input, receive);
    else receive(input);
  }, error => receive({ type: "error", message: error instanceof Error ? error.message : String(error) }));
}
modal("busy").oncancel = cancelFile;
button("cancelJob").onclick = () => { cancelFile(); modal("busy").close(); };

for (const [trigger, id] of [["open", "file"], ["import", "rasterFile"]]) {
  const el = input(id);
  button(trigger).onclick = () => el.click();
  el.onchange = () => {
    const file = el.files?.[0];
    el.value = "";
    if (file) processFile({ task: "open", file, imageOnly: id === "rasterFile" });
  };
}
document.addEventListener("dragover", event => {
  event.preventDefault();
  if (!document.querySelector("dialog[open]") && event.dataTransfer?.types.includes("Files")) get("drop").hidden = false;
});
document.addEventListener("dragleave", event => {
  if (!event.relatedTarget) get("drop").hidden = true;
});
document.addEventListener("drop", event => {
  event.preventDefault();
  get("drop").hidden = true;
  if (document.querySelector("dialog[open]")) return;
  const file = event.dataTransfer?.files[0];
  if (file) processFile({ task: "open", file, imageOnly: false });
});
button("examples").onclick = () => {
  get("samples").hidden = !get("samples").hidden;
  button("examples").setAttribute("aria-expanded", String(!get("samples").hidden));
};
for (const el of all<HTMLButtonElement>("[data-sample]")) {
  const id = el.dataset.sample as Sample;
  thumbnail(el.querySelector("canvas")!, sampleImage(id, 180));
  el.onclick = () => source(sampleImage(id), id);
}

button("export").onclick = () => {
  if (!plot || state !== "ready") return;
  playback.pause();
  const list = get("penExports");
  list.replaceChildren();
  plot.recipe.pens.forEach((pen, index) => {
    const item = document.createElement("button");
    item.dataset.output = "pen";
    item.dataset.pen = String(index);
    const label = document.createElement("span");
    label.textContent = t("Pen ", "画笔 ") + (index + 1) + " · " + pen.name;
    const format = document.createElement("b");
    format.textContent = "SVG";
    item.append(label, format);
    list.append(item);
  });
  modal("downloads").showModal();
};
modal("downloads").addEventListener("click", event => {
  const el = (event.target as Element).closest<HTMLButtonElement>("[data-output]");
  if (!el || !plot || state !== "ready") return;
  modal("downloads").close();
  const output = el.dataset.output as Output;
  processFile({ task: "export", plot, output, pen: output === "pen" ? Number(el.dataset.pen) : undefined });
});

function view(mode: Board["view"]) {
  if (!raster && mode !== "plot") return;
  if (mode === "source") playback.pause();
  board.view = mode;
  for (const el of all("[data-view]")) pressed(el, mode === el.dataset.view);
  board.repaint();
}
for (const el of all<HTMLButtonElement>("[data-view]")) el.onclick = () => view(el.dataset.view as Board["view"]);
button("moves").onclick = () => {
  travel = !travel;
  pressed(button("moves"), travel);
  if (board.view === "source") view("plot");
  board.visibility(hidden, travel);
};
button("smaller").onclick = () => board.magnify(0.8);
button("larger").onclick = () => board.magnify(1.25);
button("zoom").onclick = button("reset").onclick = () => board.reset();
button("focus").onclick = () => pressed(button("focus"), document.body.classList.toggle("focus"));
for (const tab of all<HTMLButtonElement>("[data-panel]")) {
  tab.onclick = () => {
    const id = tab.dataset.panel;
    for (const el of all("[data-panel]")) pressed(el, el.dataset.panel === id);
    for (const el of all("aside")) el.classList.toggle("active", el.id === id);
  };
}
button("help").onclick = () => { playback.pause(); modal("guide").showModal(); };
button("lang").onclick = () => {
  document.documentElement.lang = chinese() ? "en" : "zh-CN";
  button("lang").lang = t("zh-CN", "en");
  text("lang", t("中文", "EN"));
  translate();
  showZoom();
  playback.refresh();
  update();
  status();
};

document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || document.querySelector("dialog[open]")) return;
  const el = event.target as HTMLElement;
  const key = event.key.toLowerCase();
  if (el.matches("input:not([type=range],[type=checkbox],[type=color]),textarea")) return;
  if (event.ctrlKey || event.metaKey) {
    if (key === "z" || key === "y") {
      event.preventDefault();
      button(key === "y" || event.shiftKey ? "redo" : "undo").click();
    }
    return;
  }
  if (el.matches("select, input:not([type=range])")) return;
  if (key === " " && el.matches("button, summary")) return;
  if (key === "c" && raster) {
    view(board.view === "split" ? "plot" : "split");
    get("board").focus();
    return;
  }
  const shortcuts: Record<string, string> = {
    " ": "playButton", o: "open", e: "export", t: "moves", f: "focus", "?": "help",
    "+": "larger", "=": "larger", "-": "smaller", "0": "reset",
  };
  if (Object.hasOwn(shortcuts, key)) {
    event.preventDefault();
    button(shortcuts[key]).click();
  }
});

get<HTMLDetailsElement>("sheet").open = window.innerHeight >= 990;
get("speed").closest("details")!.open = window.innerHeight >= 865 && window.innerWidth > 980;
bindControls(controls);
translate();
source(sampleImage("inlet"), "inlet");
