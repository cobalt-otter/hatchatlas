import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { chromium, webkit, firefox } from "playwright";
import { defaultRecipe, sampleImage, renderPlot, plotKit } from "../dist/index.js";

const name = process.argv[2] || process.env.HATCH_BROWSER || "chromium";
const engine = { chromium, webkit, firefox }[name];
if (!engine) throw Error("Use HATCH_BROWSER=chromium, webkit or firefox");
const browser = await engine.launch({headless:true});
try {
  const context = await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:1264,height:890}});
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  page.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const ready=()=>page.waitForSelector('#work[data-state="ready"]');
  const open=async path=>{
    await page.setInputFiles("#file",path);
    await page.locator("#busy").waitFor({state:"hidden"});
    assert.equal(await page.locator("#problem").isVisible(),false,await page.locator("#errorText").innerText());
    await ready();
  };
  const save=async output=>{
    await page.click("#export");
    const [download]=await Promise.all([
      page.waitForEvent("download"),
      page.locator('[data-output="'+output+'"]').first().click()
    ]);
    assert.equal(await download.failure(),null);
    const bytes=await readFile(await download.path());
    await download.delete();
    return bytes;
  };
  await page.goto(pathToFileURL("portable/hatchatlas.html").href);
  await ready();
  const original=await save("kit");
  const local=plotKit(renderPlot(sampleImage("inlet"),defaultRecipe()));
  assert.ok(original.equals(Buffer.from(local)), "The default ZIP should match the Node build");
  const payload=await save("plot");
  await open("examples/fern.png");
  const fern=await save("kit");
  assert.ok(fern.equals(Buffer.from(plotKit(renderPlot(sampleImage("fern"),defaultRecipe())))),
    "Importing the PNG should reproduce the botanical plot");
  await open({name:"drawing.json",mimeType:"application/json",buffer:payload});
  assert.ok(original.equals(await save("kit")), "A saved plot should restore exactly");
  // Hold an in-flight bitmap decode until a different input has won.
  await page.evaluate(()=>{
    const decode=window.createImageBitmap.bind(window);
    let resume;
    window.pauseInput=new Promise(done=>{resume=done});
    window.finishSlowInput=resume;
    window.createImageBitmap=async(...args)=>{
      window.createImageBitmap=decode;
      window.reading=true;
      await window.pauseInput;
      const bitmap=await decode(...args);
      window.finished=true;
      return bitmap;
    };
  });
  await page.setInputFiles("#file","examples/fern.png");
  await page.waitForFunction(()=>window.reading);
  await page.click("#cancelJob");
  await open("examples/orbit.png");
  await page.evaluate(()=>window.finishSlowInput());
  await page.waitForFunction(()=>window.finished);
  await ready();
  const current=JSON.parse((await save("plot")).toString());
  assert.deepEqual(current,renderPlot(sampleImage("orbit"),defaultRecipe()));
  assert.deepEqual(errors,[]);
  console.log(name,"portable file, PNG, plot re-open, canceled input and Node export parity passed");
} finally { await browser.close(); }
