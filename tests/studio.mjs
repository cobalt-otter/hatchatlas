// Run after npm run build:web. No HTTP server, external images or user profile.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { unzipSync } from "fflate";

const browser = await chromium.launch({ headless: true });
const errors = [];
const requests = [];
const file = (name, buffer, mimeType = "application/json") => ({ name, buffer, mimeType });
const json = (name, object) => file(name, Buffer.from(JSON.stringify(object)));
const field = name => '[data-field="' + name + '"]';
const check = (actual, expected) => assert.deepEqual(actual, expected);

async function session(path, width, height) {
  const context = await browser.newContext({ offline: true, acceptDownloads: true, viewport: { width, height } });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", event => { if (event.type() === "error") errors.push(event.text()); });
  context.on("request", req => {
    if (!["file:", "data:", "blob:"].includes(new URL(req.url()).protocol)) requests.push(req.url());
  });
  await page.goto(pathToFileURL(path).href);
  const $ = selector => page.locator(selector);
  const state = name => $('#work[data-state="' + name + '"]').waitFor();
  const ready = () => state("ready");
  const click = selector => $(selector).click();
  const text = selector => $(selector).textContent();
  const value = selector => $(selector).inputValue();
  const attrs = (selector, name) => $(selector).getAttribute(name);
  const press = key => page.keyboard.press(key);
  const frame = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const signature = async () => {
    await frame();
    return $("#board").evaluate(canvas => {
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i]; g += data[i + 1]; b += data[i + 2];
        if (data[i + 3] && data[i] < 200) n++;
      }
      return [r, g, b, n];
    });
  };
  async function download(output, pen = 0) {
    await click("#export");
    const [result] = await Promise.all([
      page.waitForEvent("download"),
      $('[data-output="' + output + '"]').nth(pen).click(),
    ]);
    assert.equal(await result.failure(), null);
    const buffer = await readFile(await result.path());
    await result.delete();
    return file(result.suggestedFilename(), buffer);
  }
  async function open(payload, reject = false) {
    await $("#file").setInputFiles(payload);
    await $("#busy").waitFor({ state: "hidden" });
    if (reject) {
      await $("#problem").waitFor();
      assert.ok((await text("#errorText")).length);
      await click("#problem button");
      await $("#problem").waitFor({ state: "hidden" });
    } else {
      assert.equal(await $("#problem").isVisible(), false, await text("#errorText"));
      await ready();
    }
  }
  const noOverflow = async () => {
    const failures = await page.evaluate(() => {
      const elements = document.querySelectorAll("body,header,main,aside,.tools,.play-row,nav");
      return [...elements].filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.className || el.nodeName);
    });
    check(failures, []);
  };
  const clean = async () => {
    check(await page.evaluate(async () => [localStorage.length, sessionStorage.length, (await indexedDB.databases()).length]), [0, 0, 0]);
    check(requests, []);
    check(errors, []);
    await context.close();
  };
  await ready();
  await noOverflow();
  return { $, click, value, press, signature, ready, frame, open, download, state, attrs, text, page, noOverflow, clean };
}

async function desktop() {
  const { $, click, value, press, signature, ready, open, download, state, attrs, text, page, clean, noOverflow } =
    await session("site/index.html", 1440, 900);
  const first = await signature();
  assert.ok(first[3] > 5000);
  await click('[data-view="source"]');
  const original = await signature();
  assert.notDeepEqual(original, first);
  await press("c");
  const split = await signature();
  assert.notDeepEqual(split, original);
  assert.notDeepEqual(split, first);
  await press("ArrowLeft");
  assert.notDeepEqual(await signature(), split);
  await press("c");
  check(await signature(), first);
  await press("+");
  assert.match(await attrs("#zoom", "aria-label"), /125%/);
  assert.match(await attrs('[data-style="crosshatch"]', "aria-label"), /\bCross\b/);
  const zoomed = await signature();
  await press("ArrowDown");
  assert.notDeepEqual(await signature(), zoomed);
  await click("#lang");
  assert.match(await attrs("#zoom", "aria-label"), /125%.*适合/);
  assert.ok((await attrs("#moves", "aria-label")).includes("空移"));
  await press("0");
  check(await signature(), first);
  await click("#lang");
  await click(".pen:first-child .eye");
  const onlyEmber = await signature();
  assert.notDeepEqual(onlyEmber, first);
  await click(".pen:first-child .solo");
  assert.notDeepEqual(await signature(), onlyEmber);
  await click(".pen:first-child .solo");
  check(await signature(), onlyEmber);
  await click(".pen:first-child .eye");
  await press("t");
  assert.notDeepEqual(await signature(), first);
  await press("t");
  check(await signature(), first);

  const kit = await download("kit");
  check(kit.name, "hatchatlas.zip");
  const entries = unzipSync(kit.buffer);
  const recipe = JSON.parse(Buffer.from(entries["recipe.json"]));
  const plot = JSON.parse(Buffer.from(entries["plot.json"]));
  check(recipe, plot.recipe);
  check(recipe.style, "crosshatch");
  check(plot.layers.length, 2);
  check(plot.layers.reduce((n, layer) => n + layer.strokes.length, 0), Number((await text("#paths")).replaceAll(",", "")));
  const outputs = new Map();
  for (const [format, filename, pen] of [
    ["master", "master.svg"], ["pen", "pen-01-fjord.svg", 0], ["pen", "pen-02-ember.svg", 1],
    ["proof", "proof.pdf"], ["calibration", "calibration.pdf"], ["recipe", "recipe.json"], ["plot", "plot.json"],
  ]) {
    const out = await download(format, pen);
    check(out.name, filename);
    const entry = Buffer.from(entries[filename]);
    if (filename.endsWith("json")) check(JSON.parse(out.buffer), JSON.parse(entry));
    else check(out.buffer, entry);
    if (filename.endsWith("pdf")) assert.equal(out.buffer.toString("ascii", 0, 5), "%PDF-");
    if (filename.endsWith("svg")) assert.doesNotMatch(out.buffer.toString(), /<image|data:image/i);
    outputs.set(format, out);
  }
  assert.ok(entries["README.txt"]);
  console.log("Static edition · offline demo, comparison, layers, kit and individual exports");

  const signatures = new Set();
  for (const style of ["hatch", "contour", "stipple", "crosshatch"]) {
    await click('[data-style="' + style + '"]');
    await ready();
    signatures.add(String(await signature()));
  }
  check(signatures.size, 4);
  for (const sample of ["fern", "orbit", "inlet"]) {
    await click('[data-sample="' + sample + '"]');
    await ready();
    const image = await signature();
    if (sample === "inlet") check(image, first);
    else assert.notDeepEqual(image, first);
  }

  await $("#spacing").fill("0.1");
  await state("error");
  assert.ok(await $("#export").isDisabled());
  // Wait for real worker progress before canceling. A queued completion from
  // that job must not re-enable export or replace the previous preview.
  await page.evaluate(() => {
    const message = document.getElementById("noticeText");
    const observer = new MutationObserver(() => {
      if (!/Rendering [1-9][0-9]?%/.test(message.textContent)) return;
      observer.disconnect();
      document.getElementById("noticeAction").click();
    });
    observer.observe(message, { childList: true });
  });
  await $("#spacing").fill("1.2");
  await state("canceled");
  check(await signature(), first);
  await state("canceled");
  assert.ok(await $("#export").isDisabled());
  await click("#noticeAction");
  await ready();
  assert.notDeepEqual(await signature(), first);
  await click("#undo");
  await ready();
  check(await signature(), first);
  await press("Control+Shift+z");
  await ready();
  check(await value("#spacing"), "1.2");
  await press("Control+z");
  await ready();
  check(await value("#spacing"), "0.85");
  await click("#add");
  await $(field("pens.2.name")).fill("墨 <script> & 漆");
  await $(field("pens.2.id")).fill("third-3");
  await $(field("pens.2.width")).fill("0.53");
  await $(field("pens.2.angle")).fill("-75");
  await click(".pen:last-child .up");
  await ready();
  check(await value(field("pens.1.id")), "third-3");
  check(await value(field("pens.1.angle")), "-75");
  check(await value(field("pens.1.width")), "0.53");
  check(await $(".pen:nth-child(2) strong").textContent(), "墨 <script> & 漆");
  check(await $("#layers script").count(), 0);
  await click(".pen:nth-child(2) .remove");
  await ready();
  check(await signature(), first);
  await click("#sheet summary");
  await $("#format").selectOption("A6");
  await click("#orientation");
  await $(field("paper.margin")).fill("15");
  await $(field("rotation")).selectOption("90");
  await $(field("fit")).selectOption("cover");
  await click(field("invert"));
  await $(field("brightness")).fill("-0.1");
  await $(field("speed.draw")).fill("50");
  await click(field("optimize"));
  await ready();
  const custom = JSON.parse((await download("recipe")).buffer);
  check([custom.paper.width, custom.paper.height, custom.paper.margin], [148, 105, 15]);
  check([custom.fit, custom.invert, custom.rotation, custom.speed.draw, custom.brightness, custom.optimize],
    ["cover", true, 90, 50, -0.1, false]);
  await open(outputs.get("recipe"));
  check(await signature(), first);
  const dense = { ...recipe, paper: { ...recipe.paper, width: 600, height: 600 }, spacing: 0.25, style: "contour" };
  await $("#file").setInputFiles(json("dense.json", dense));
  await state("error");
  assert.match(await text("#noticeText"), /Dense plot/);
  assert.ok(await $("#export").isDisabled());
  await click("#undo");
  await ready();
  check(await signature(), first);

  // A genuine edit must be recoverable when a user declines replacement.
  await $("#preset").selectOption("engrave");
  await ready();
  const rejected = new Promise(resolve => page.once("dialog", async dialog => {
    check(dialog.type(), "confirm");
    await dialog.dismiss();
    resolve();
  }));
  await Promise.all([open(outputs.get("plot")), rejected]);
  check(await $(".pen").count(), 1);
  await click("#undo");
  await ready();
  check(await signature(), first);
  page.once("dialog", dialog => dialog.accept());
  await open(outputs.get("plot"));
  await $("#locked").waitFor();
  check(await signature(), first);
  assert.ok(await $("#locked").isVisible());
  assert.ok(await $("#add").isDisabled());
  assert.ok(await $('[data-view="source"]').isDisabled());
  check((await download("kit")).buffer, kit.buffer);
  await open(json("bad.json", { ...plot, layers: [] }), true);
  await open(file("bad.json", Buffer.from('{"format":1,"format":2}')), true);
  check(await signature(), first);
  await click('[data-sample="fern"]');
  await ready();
  assert.ok(await $("#add").isEnabled());
  await page.setViewportSize({ width: 1000, height: 640 });
  await noOverflow();
  await clean();
  console.log("Editor · styles, samples, cancellation, undo/redo, pen order, transforms, recipe and plot round trips");
  return { recipe, kit, original: outputs.get("plot") };
}

async function images() {
  const { page, open, text, signature, download, clean, $ } = await session("portable/hatchatlas.html", 1200, 800);
  const drawing = async (type, size, solid = true) => {
    const uri = await page.evaluate(({ type, size, solid }) => {
      const el = document.createElement("canvas");
      el.width = el.height = size;
      const ctx = el.getContext("2d");
      if (solid) {
        ctx.fillStyle = "#124756";
        ctx.fillRect(0, 0, size / 2, size);
        ctx.fillStyle = "#e65532";
        ctx.fillRect(size / 2, 0, size / 2, size / 2);
      }
      return el.toDataURL(type);
    }, { type, size, solid });
    assert.ok(uri.startsWith("data:" + type));
    return file("private-motif." + type.split("/")[1], Buffer.from(uri.split(",")[1], "base64"), type);
  };
  for (const type of ["image/png", "image/jpeg", "image/webp"]) {
    await open(await drawing(type, 128));
    check(await text("#size"), "128 × 128 px");
    assert.notEqual(await text("#paths"), "0");
  }
  const plan = (await download("plot")).buffer.toString();
  assert.doesNotMatch(plan, /private-motif|image\/webp|file:|data:|raster|metadata/i);
  await open(await drawing("image/png", 2200, false));
  assert.match(await text("#size"), /^2048 × 2048 px ↓$/);
  check(await text("#paths"), "0");
  assert.ok(await $("#playButton").isDisabled());
  assert.ok(await $("#warning").isVisible());
  const unchanged = await signature();
  await open(file("fake.png", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), "image/png"), true);
  const header = (await drawing("image/png", 32)).buffer;
  header.writeUInt32BE(16385, 16);
  await open(file("big.png", header, "image/png"), true);
  check(await signature(), unchanged);
  await clean();
  console.log("Portable edition · bounded PNG/JPEG/WebP decode, blank layers, rejected SVG and oversize headers");
}

async function mobile({ recipe, kit, original }) {
  const { page, $, click, attrs, open, ready, press, text, download, frame, noOverflow, clean } =
    await session("portable/hatchatlas.html", 390, 844);
  await click("#lang");
  check(await attrs("html", "lang"), "zh-CN");
  await click('[data-panel="left"]');
  check(await text("#sourceTitle"), "原图");
  await noOverflow();
  await $("#spacing").fill("0");
  assert.match(await text("#noticeText"), /间距/);
  await click("#undo");
  await ready();
  await click('[data-sample="orbit"]');
  await ready();
  await click('[data-panel="right"]');
  await noOverflow();
  await click(".pen:first-child .pen-title");
  await noOverflow();
  await click('[data-panel="work"]');
  await open(original);
  check((await download("kit")).buffer, kit.buffer);
  await click("#lang");
  const timed = {
    format: "hatchatlas.plot/1",
    recipe: {
      ...recipe, paper: { ...recipe.paper, width: 60, height: 60, margin: 4, marks: false },
      pens: [recipe.pens[0], { ...recipe.pens[0], id: "empty" }, recipe.pens[1]],
      speed: { draw: 10, travel: 10, lift: 1, swap: 2 },
    },
    layers: [
      { penId: "fjord", strokes: [[[6, 8], [36, 8]]], beforeMm: 10 },
      { penId: "empty", strokes: [], beforeMm: 0 },
      { penId: "ember", strokes: [[[8, 6], [8, 36]]], beforeMm: 10 },
    ],
  };
  await open(json("timed.json", timed));
  check(await text("#time"), "00:12 / 00:12");
  const seek = async (seconds, activity) => {
    await $("#scrub").evaluate((el, seconds) => {
      el.value = String(Math.round(seconds / 12 * 100000));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, seconds);
    await frame();
    check(await text("#now"), activity);
  };
  await seek(0.5, "Fjord · Travel");
  await seek(2.5, "Fjord · Draw");
  const inkAt = x => $("#board").evaluate((canvas, x) => {
    const { width, height } = canvas;
    const scale = Math.min(width - 36, height - 32) / 60;
    const pixel = canvas.getContext("2d").getImageData(width / 2 + scale * (x - 30), height / 2 - scale * 22, 1, 1).data;
    return pixel[0] < 100;
  }, x);
  check(await inkAt(15), true);
  check(await inkAt(30), false);
  await seek(4.5, "Fjord · Lift");
  check(await inkAt(30), true);
  await seek(6, "Ember · Swap");
  await seek(7.5, "Ember · Travel");
  await seek(9, "Ember · Draw");
  await $("#scrub").press("Home");
  check(await text("#time"), "00:00 / 00:12");
  await $("#rate").selectOption("1");
  await $("#board").focus();
  await press("Space");
  await page.waitForFunction(() => document.querySelector("#scrub").valueAsNumber > 0);
  await press("Space");
  check(await attrs("#playButton", "aria-label"), "Play (Space)");
  await page.setViewportSize({ width: 320, height: 568 });
  await noOverflow();
  await click('[data-panel="left"]');
  await noOverflow();
  await click('[data-panel="right"]');
  await noOverflow();
  await clean();
  console.log("Mobile · English/简体中文, narrow layouts, timed travel, drawing, lift, swap and keyboard playback");
}

async function layerBoundaries() {
  const { $, click, page, open, download, ready, state, noOverflow, clean } =
    await session("portable/hatchatlas.html", 1280, 720);
  const problems = [];
  const recipe = JSON.parse(await readFile("examples/two-ink.recipe.json", "utf8"));
  const tooBig = JSON.stringify(recipe).padEnd(65537);
  await open(file("large.json", Buffer.from(tooBig)), true);
  if (!/64 KiB/.test(await $("#errorText").textContent())) problems.push("oversized recipe diagnostic");
  const plot = JSON.parse((await download("plot")).buffer);
  plot.layers[0].penId = "invalid";
  const escaped = JSON.stringify(plot).replace("hatchatlas.plot/1", "hatchatlas.plot\\/1").padEnd(65537);
  await open(file("broken-plot.json", Buffer.from(escaped)), true);
  if (!/Layer and pen/.test(await $("#errorText").textContent())) problems.push("escaped plot diagnostic");

  await click(".pen:first-child .pen-title");
  for (const name of ["Staedtler pigment liner 0.3", "画".repeat(40)]) {
    await $(field("pens.0.name")).fill(name);
    await ready();
    const visible = await $(".pen:first-child .solo").evaluate(el =>
      el.getBoundingClientRect().right <= document.getElementById("right").getBoundingClientRect().right);
    if (!visible) problems.push("long label clips pen controls");
    await $("#scrub").press("Home");
    const spill = await page.evaluate(() =>
      document.querySelector("#board").getBoundingClientRect().right -
      document.querySelector("#right").getBoundingClientRect().left);
    if (spill > 1) problems.push("playback name overlaps pen panel");
  }
  await $("#spacing").fill("0.1");
  await state("error");
  await click(".pen:first-child .lower");
  await click("#lang");
  assert(await $("#export").isDisabled());
  if ((await $(".pen-stats").allTextContents()).some(Boolean)) problems.push("old pen statistics reappear");
  await $("#spacing").fill("0.85");
  await ready();
  assert((await $(".pen-stats").allTextContents()).every(Boolean));
  await page.setViewportSize({width:1060,height:770});
  if (problems.length === 0) await noOverflow();
  await clean();
  check(problems, []);
  console.log("Recipe limits, long pen names and stale layer statistics passed");
}

try {
  await layerBoundaries();
  const example = await desktop();
  await images();
  await mobile(example);
  console.log("Studio checks passed offline");
} finally {
  await browser.close();
}
