import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, symlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { unzipSync, strFromU8 } from "fflate";
import { parsePlot, renderSVG, metrics } from "../dist/index.js";
const binary=resolve("portable/hatchatlas.mjs");
function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),"hatchatlas-cli-"));
  const path=name=>join(dir,name);
  const raw=name=>readFileSync(path(name));
  const write=(name,data)=>writeFileSync(path(name),data);
  function run(status,...args){
    const r=spawnSync(process.execPath,[binary,...args],{cwd:dir,encoding:"utf8",timeout:35000});
    assert.equal(r.status,status,JSON.stringify([args,r.stderr.slice(0,210)]));
    if(status===0)assert.equal(r.stderr,"");
    else {assert(!r.stdout);assert(!/\n\s+at /.test(r.stderr));}
    return r.stdout;
  }
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return {path,raw,write,run};
}
test("studio samples and PNG commands produce matching paths and reopenable kits", t=>{
  const {raw,write,run}=fixture(t);
  assert.match(run(0,"--help"),/hatchatlas render/);
  assert.equal(run(0,"--version").trim(),"0.1.0");
  run(0,"init","--out","blueprint.json");
  run(0,"sample","--sample","inlet","--out","local.png");
  run(0,"render","--png","local.png","--recipe","blueprint.json","--out","printed.zip");
  run(0,"render","--sample","inlet","--out","sample.zip");
  assert.deepEqual(raw("sample.zip"),raw("printed.zip"));
  const files=unzipSync(raw("printed.zip"));
  const plot=parsePlot(strFromU8(files["plot.json"]));
  assert.equal(strFromU8(files["master.svg"]),renderSVG(plot));
  assert.equal(strFromU8(files["pen-02-ember.svg"]),renderSVG(plot,1));
  write("drawing.json",files["plot.json"]);
  run(0,"render","--plot","drawing.json","--out","repeated.zip");
  assert.deepEqual(raw("printed.zip"),raw("repeated.zip"));
  run(0,"render","--plot","drawing.json","--format","svg","--pen","ember","--out","second.svg");
  assert.equal(raw("second.svg").toString(),renderSVG(plot,1));
  const reported=JSON.parse(run(0,"inspect","--plot","drawing.json"));
  assert.deepEqual(reported.total,metrics(plot));
  assert.equal(reported.pens.length,2);
  run(0,"calibrate","--recipe","blueprint.json","--out","scale.pdf");
  assert.deepEqual(raw("scale.pdf"),Buffer.from(files["calibration.pdf"]));
});
test("reject invalid combinations, protect existing files and avoid partial output",t=>{
  const {path,raw,write,run}=fixture(t);
  write("existing","keep this");
  for(const args of [
    [],["render"],["unknown"],["init","--out","existing"],["init","--out","one","--out","two"],
    ["render","--png","existing","--out","bad"],["render","--sample","fern","--png","existing","--out","bad"],
    ["render","--sample","inlet","--format","svg","--pen","unknown","--out","bad"],
    ["render","--sample","inlet","--pen","fjord","--out","bad"],["render","--plot","existing","--recipe","existing","--out","bad"],
    ["render","--sample","x","--out","bad"],["render","--sample","orbit","--format","ps","--out","bad"],
    ["render","--sample","fern","--style","wrong","--out","bad"],
  ]) run(2,...args);
  if(process.platform!=="win32"){
    symlinkSync(path("existing"),path("alias"));run(2,"init","--out","alias");
  }
  assert(!existsSync(path("bad")));
  assert.equal(raw("existing").toString(),"keep this");
});
test("reject oversized, truncated and mislabeled images before making plot files",t=>{
  const {path,raw,write,run}=fixture(t);
  run(0,"sample","--sample","orbit","--out","s.png");
  const original=raw("s.png");
  for(const bytes of [original.subarray(0,30),original.subarray(0,-11),Buffer.from("not a png"),
    Buffer.concat([original,Buffer.from("extra bytes")]),
    ...[0,33,50000000].map(n=>{const copy=Buffer.from(original);copy.writeUInt32BE(n,16);return copy;})]){
    write("bad.png",bytes);
    run(2,"render","--png","bad.png","--out","bad.zip");
    assert(!existsSync(path("bad.zip")));
  }
});
