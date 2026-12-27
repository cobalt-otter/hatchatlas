import type { Recipe, Pen } from "../src/types.js";
import { defaultRecipe } from "../src/model.js";

export const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const button = (id: string) => get<HTMLButtonElement>(id);
export const input = (id: string) => get<HTMLInputElement>(id);
export const select = (id: string) => get<HTMLSelectElement>(id);
export const all = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  [...root.querySelectorAll<T>(selector)];
export const pressed = (el: Element, active: boolean) => el.setAttribute("aria-pressed", String(active));
export const text = (id: string, value: string) => { get(id).textContent = value; };
export function tip(el: HTMLElement, title: string) {
  el.title = title;
  el.setAttribute("aria-label", title);
}

export const chinese = () => document.documentElement.lang === "zh-CN";
export const t = (en: string, zh: string) => chinese() ? zh : en;
const english = new WeakMap<HTMLElement, string>();
export function translate(root: ParentNode = document) {
  for (const el of all("[data-zh], [data-zh-aria], [data-zh-title]", root)) {
    const { zh, zhAria, zhTitle } = el.dataset;
    if (!english.has(el)) english.set(el, zh ? el.textContent! : zhTitle ? el.title : el.getAttribute("aria-label")!);
    const en = english.get(el)!;
    if (zh) el.textContent = t(en, zh);
    if (zhAria) el.setAttribute("aria-label", t(en, zhAria));
    if (zhTitle) tip(el, t(en, zhTitle));
  }
}

const formats: Record<string, [number, number]> = {
  A6: [105, 148], A5: [148, 210], A4: [210, 297], A3: [297, 420], A2: [420, 594],
  Letter: [215.9, 279.4], Legal: [215.9, 355.6],
};

export function paperFormat({ width, height }: Recipe["paper"]) {
  return Object.keys(formats).find(key => {
    const [w, h] = formats[key];
    return (w === width && h === height) || (w === height && h === width);
  });
}

export function preset(id: string): Recipe {
  const recipe = defaultRecipe();
  if (id === "engrave") {
    recipe.style = "hatch";
    recipe.pens = [{ id: "carbon", name: "Carbon", color: "#252d36", width: 0.32, angle: -42 }];
    recipe.spacing = 0.62;
    recipe.contrast = 1.25;
    recipe.paper.color = "#faf7ef";
  } else if (id === "relief") {
    recipe.style = "contour";
    recipe.pens[0] = { id: "pine", name: "Pine", color: "#14544b", width: 0.46, angle: 15 };
    recipe.pens[1] = { id: "ochre", name: "Ochre", color: "#ce602b", width: 0.42, angle: 45 };
    recipe.spacing = 1.1;
    recipe.minStroke = 0.75;
  } else if (id === "dust") {
    recipe.style = "stipple";
    recipe.pens[0] = { id: "indigo", name: "Indigo", color: "#28396e", width: 0.68, angle: 45 };
    recipe.pens[1] = { id: "rose", name: "Rose", color: "#cf354e", width: 0.62, angle: 0 };
    recipe.spacing = 1.35;
    recipe.minStroke = 0.15;
  }
  return recipe;
}

export function nextPen(pens: Pen[]) {
  const inks = [
    ["moss", "Moss", "#398460", 62],
    ["saffron", "Saffron", "#db9d18", -76],
    ["iris", "Iris", "#705398", 7],
    ["ebony", "Ebony", "#242727", 88],
    ["cerulean", "Cerulean", "#1380be", 18],
  ] as const;
  const [id, name, color, angle] = inks.find(([key]) => !pens.some(p => p.id === key))!;
  return { id, name, color, width: 0.38, angle };
}

function swatch(canvas: HTMLCanvasElement, pen: Pen, paper: string) {
  const ctx = canvas.getContext("2d")!;
  ctx.save();
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 96, 96);
  ctx.translate(48, 48);
  ctx.rotate(pen.angle * Math.PI / 180);
  ctx.fillStyle = pen.color;
  ctx.fillRect(-96, 0, 192, 96);
  const weight = Math.max(3, Math.min(9, pen.width * 13));
  for (let y = -12; y > -96; y -= 12) ctx.fillRect(-96, y, 192, weight);
  ctx.restore();
}

type Field = HTMLInputElement | HTMLSelectElement;
type Change = (recipe: Recipe, field?: string, expand?: number) => void;
interface Controls {
  recipe: () => Recipe;
  change: Change;
  hide: (index: number, solo: boolean) => void;
}

function numberPair(parent: string, key: string, en: string, zh: string, min: number, max: number, mm = false) {
  const row = document.createElement("div");
  row.className = "field";
  const name = document.createElement("label");
  name.textContent = en;
  name.dataset.zh = zh;
  name.htmlFor = key;
  const box = document.createElement("div");
  box.className = "number";
  const number = document.createElement("input");
  number.id = key;
  number.type = "number";
  number.step = "any";
  number.min = String(min);
  number.max = String(max);
  number.dataset.field = key;
  tip(number, mm ? en + " (mm)" : en);
  number.dataset.zhTitle = mm ? zh + " (mm)" : zh;
  const slider = document.createElement("input");
  slider.type = "range";
  slider.dataset.slider = key;
  slider.min = "0";
  slider.max = "1000";
  tip(slider, en + " slider");
  slider.dataset.zhTitle = zh + "滑块";
  box.append(number);
  if (mm) {
    const unit = document.createElement("span");
    unit.textContent = "mm";
    number.className = "with-unit";
    box.append(unit);
  }
  row.append(name, slider, box);
  get(parent).append(row);
}

// A quadratic scale keeps fine pitches and short stroke thresholds easy to set.
const power = (key: string) => key === "spacing" || key === "minStroke" ? 2 : 1;

function target(recipe: Recipe, path: string): [Record<string, unknown>, string] {
  // Only static template field names and locally generated pen indices reach here.
  const keys = path.split(".");
  let owner = recipe as unknown as Record<string, unknown>;
  for (const key of keys.slice(0, -1)) owner = owner[key] as Record<string, unknown>;
  return [owner, keys.at(-1)!];
}

export function bindControls(controls: Controls) {
  const { change, recipe } = controls;
  numberPair("lines", "spacing", "Spacing", "间距", 0.25, 12, true);
  numberPair("lines", "minStroke", "Min. stroke", "最短线段", 0.1, 20, true);
  numberPair("tone", "contrast", "Contrast", "对比度", 0.25, 3);
  numberPair("tone", "brightness", "Brightness", "亮度", -0.75, 0.75);
  numberPair("margin", "paper.margin", "Margin", "页边距", 4, 80, true);

  document.addEventListener("input", event => {
    const field = event.target as Field;
    const key = field.dataset.field ?? field.dataset.slider;
    if (!key || field.matches(":disabled")) return;
    const draft = structuredClone(recipe());
    const [owner, name] = target(draft, key);
    if (field.dataset.slider) {
      const el = input(key);
      const amount = (Number(field.value) / 1000) ** power(key);
      owner[name] = Number((Number(el.min) + (Number(el.max) - Number(el.min)) * amount).toFixed(2));
    } else if (field instanceof HTMLInputElement && field.type === "checkbox") owner[name] = field.checked;
    else if (field.type === "number") owner[name] = (field as HTMLInputElement).valueAsNumber;
    else if (key === "rotation") owner[name] = Number(field.value);
    else owner[name] = field.value;
    change(draft, key);
  });
  select("format").onchange = () => {
    const size = formats[select("format").value];
    if (!size) return;
    const draft = structuredClone(recipe());
    const landscape = draft.paper.width > draft.paper.height;
    [draft.paper.width, draft.paper.height] = landscape ? [size[1], size[0]] : size;
    change(draft);
  };
  button("orientation").onclick = () => {
    const draft = structuredClone(recipe());
    [draft.paper.width, draft.paper.height] = [draft.paper.height, draft.paper.width];
    change(draft);
  };
  select("preset").onchange = () => {
    const el = select("preset");
    change(preset(el.value));
    el.value = "";
  };
  button("random").onclick = () => change({ ...recipe(), seed: crypto.getRandomValues(new Uint32Array(1))[0] });
  for (const el of all<HTMLButtonElement>("[data-style]")) {
    el.onclick = () => change({ ...recipe(), style: el.dataset.style as Recipe["style"] });
  }
  button("add").onclick = () => {
    const draft = structuredClone(recipe());
    if (draft.pens.length >= 5) return;
    draft.pens.push(nextPen(draft.pens));
    change(draft, undefined, draft.pens.length - 1);
  };
}

export function layers(controls: Controls, locked: boolean, expand?: number) {
  const { recipe, change, hide } = controls;
  const list = get("layers");
  list.replaceChildren();
  recipe().pens.forEach((_, index) => {
    const template = get<HTMLTemplateElement>("pen");
    const card = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const choose = (name: string) => card.querySelector<HTMLButtonElement>("." + name)!;
    const edit = card.querySelector("fieldset")!;
    edit.disabled = locked;
    edit.id = "edit-" + index;
    for (const el of all("[data-field]", card)) el.dataset.field = "pens." + index + "." + el.dataset.field;
    const toggle = () => {
      edit.hidden = !edit.hidden;
      choose("pen-title").setAttribute("aria-expanded", String(!edit.hidden));
    };
    choose("pen-title").setAttribute("aria-controls", edit.id);
    choose("pen-title").onclick = toggle;
    if (index === expand) toggle();
    choose("eye").onclick = () => hide(index, false);
    choose("solo").onclick = () => hide(index, true);
    const move = (delta: number) => {
      const draft = structuredClone(recipe());
      const [pen] = draft.pens.splice(index, 1);
      if (delta) draft.pens.splice(index + delta, 0, pen);
      change(draft, undefined, Math.min(draft.pens.length - 1, index + delta));
    };
    choose("up").onclick = () => move(-1);
    choose("lower").onclick = () => move(1);
    choose("remove").onclick = () => move(0);
    choose("up").disabled = index === 0;
    choose("lower").disabled = index === recipe().pens.length - 1;
    choose("remove").disabled = recipe().pens.length < 2;
    list.append(card);
  });
  translate(list);
  if (expand !== undefined) all<HTMLButtonElement>(".pen-title")[expand]?.focus();
}

export function syncControls(recipe: Recipe, locked: boolean, hidden: Set<number>, solo: number, editing?: string) {
  const { paper, pens } = recipe;
  get<HTMLFieldSetElement>("settings").disabled = locked;
  get<HTMLFieldSetElement>("speed").disabled = locked;
  button("add").disabled = locked || pens.length >= 5;
  document.querySelector<HTMLInputElement>("[data-field=optimize]")!.disabled = locked;
  for (const el of all("[data-style]")) pressed(el, el.dataset.style === recipe.style);
  get("contourHint").hidden = recipe.style !== "contour";
  select("format").value = paperFormat(paper) ?? "custom";
  const format = paperFormat(paper);
  text("paperSize", format ? format + " · " + paper.width + " × " + paper.height : t("Custom", "自定义"));
  input("paper.margin").min = paper.marks ? "12" : "4";
  for (const el of all<Field>("[data-field]")) {
    const key = el.dataset.field!;
    const [owner, name] = target(recipe, key);
    const value = owner[name];
    if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = Boolean(value);
    else if (el !== document.activeElement || editing !== key) el.value = Number.isNaN(value) ? "" : String(value);
    if (el.type === "color") el.nextElementSibling!.textContent = String(value);
    if (el.type === "number") el.setAttribute("aria-invalid", String(!el.value || !el.validity.valid));
  }
  for (const el of all<HTMLInputElement>("[data-slider]")) {
    const key = el.dataset.slider!;
    const number = input(key);
    const amount = (Number(number.value) - Number(number.min)) / (Number(number.max) - Number(number.min));
    el.value = String(1000 * Math.pow(Math.max(0, amount), 1 / power(key)));
    el.setAttribute("aria-valuetext", number.value);
  }
  all(".pen").forEach((card, i) => {
    const pen = pens[i];
    const show = !hidden.has(i);
    const name = pen.name || t("Unnamed", "未命名");
    card.querySelector("strong")!.textContent = name;
    card.querySelector("small")!.textContent = (Number.isFinite(pen.width) ? pen.width : "–") + " mm · " +
      (Number.isFinite(pen.angle) ? pen.angle : "–") + "°";
    swatch(card.querySelector("canvas")!, pen, paper.color);
    const eye = card.querySelector<HTMLButtonElement>(".eye")!;
    const isolate = card.querySelector<HTMLButtonElement>(".solo")!;
    eye.querySelector("use")!.setAttribute("href", show ? "#eye" : "#hidden-eye");
    tip(eye, (show ? t("Hide ", "隐藏 ") : t("Show ", "显示 ")) + name);
    tip(isolate, (solo === i ? t("End solo ", "退出独显 ") : t("Solo ", "独显 ")) + name);
    pressed(eye, show);
    pressed(isolate, solo === i);
  });
  get("hiddenNote").hidden = !hidden.size;
}

// Translate shared validator messages without duplicating their limits.
export function explain(message: string): string {
  if (!chinese()) return message;
  const bounds = /^(.+?) must be between ([\d.-]+) and ([\d.-]+)\.$/.exec(message);
  if (bounds) {
    const labels: Record<string, string> = {
      "Paper width": "纸宽", "Paper height": "纸高", Margin: "页边距", "Pen width": "笔宽",
      "Hatch angle": "笔触角度", Spacing: "间距", "Minimum stroke": "最短线段",
      Contrast: "对比度", Brightness: "亮度", Seed: "随机种子", "Drawing speed": "绘制速度",
      "Travel speed": "空移速度", "Lift time": "抬笔时间", "Pen change time": "换笔时间",
      "Original travel": "原始空移距离",
    };
    return (labels[bounds[1]] ?? bounds[1]) + "应在 " + bounds[2] + " 到 " + bounds[3] + " 之间。";
  }
  const messages: [RegExp, string][] = [
    [/Choose a static/, "请选择静态 PNG、JPEG 或 WebP 图像。"],
    [/Image exceeds/, "图像文件不能超过 32 MiB。"],
    [/Image dimensions/, "图像不能超过 33,554,432 像素，单边不能超过 16,384 像素。"],
    [/decoded|decode|bitmap/i, "无法解码此文件。请检查图像和文件格式。"],
    [/JSON exceeds|File is too large/, "配方文件最大为 64 KiB，绘图文件最大为 24 MiB。"],
    [/Duplicate property/, "文件中存在重复字段。"],
    [/Invalid JSON/, "JSON 无效，请检查文件格式。"],
    [/unique lowercase ID/, "各笔标识符必须唯一，须以小写字母开头，最多 24 个小写字母、数字或连字符。"],
    [/trimmed pen name/, "笔名需包含 1–40 个字符，首尾不能有空格，且不能有控制字符。"],
    [/at least 20 mm/, "减去页边距后，绘图区域宽高须至少为 20 mm。"],
    [/integer seed/, "随机种子须为整数。"],
    [/Dense plot/, "绘图过于密集。请增大间距、减少画笔或缩小纸张。"],
    [/registration mark/i, "套准标记无效。"],
    [/Missing or unknown field/, "文件中有缺失或未知字段。"],
    [/recipe format/, "不支持此配方格式。"],
    [/plot format/, "不支持此绘图格式。"],
    [/outside the drawing area/, "路径超出绘图区域。"],
    [/layer|path|stroke|point|route|coordinate/i, "绘图路径或图层无效，请检查文件。"],
  ];
  return messages.find(([pattern]) => pattern.test(message))?.[1] ?? message;
}
