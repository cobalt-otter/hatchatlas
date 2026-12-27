import {execFileSync} from "node:child_process";
import {copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join, resolve, posix} from "node:path";
import assert from "node:assert/strict";
import {unzipSync, strFromU8} from "fflate";
const temp=mkdtempSync(join(tmpdir(),"hatchatlas-kit-"));
const path=(...s)=>join(temp,...s);
const read=(...s)=>readFileSync(path(...s));
const node=(args,cwd=temp)=>execFileSync(process.execPath,args,{cwd,timeout:40000,encoding:"utf8"});
assert(process.env.npm_execpath,"Run via npm run test:package");
const npm=(args,cwd)=>node([process.env.npm_execpath,"--cache",path("empty-cache"),"--offline",
  "--no-audit","--no-fund","--ignore-scripts",...args],cwd);
try{
  const [pack]=JSON.parse(npm(["pack","--pack-destination",temp,"--json"],process.cwd()));
  const files=pack.files.map(x=>x.path);
  assert.equal(pack.filename,"hatchatlas-0.1.0.tgz");
  assert.deepEqual(files.filter(x=>x.endsWith(".js")).sort(),["dist/cli.js","dist/index.js","site/app.js"]);
  for(const name of ["dist/types.d.ts","dist/index.d.ts","dist/engine.d.ts","dist/export.d.ts",
    "examples/inlet.png","examples/fern.png","examples/orbit.png","examples/two-ink.recipe.json",
    "site/mark.svg","site/index.html","site/app.css","docs/engine.md","docs/export.md","docs/interface.md",
    "docs/studio.md","docs/studio.png","docs/studio.zh-CN.png","README.md","README.zh-CN.md",
    "THIRD_PARTY_NOTICES.md","LICENSE","CONTRIBUTING.md"]){
    assert(files.includes(name),"Missing "+name);
  }
  const broken=[];
  for (const name of files.filter(f=>f.endsWith(".md"))) {
    const prose=readFileSync(name,"utf8").replaceAll(/```[\s\S]*?```/g, "");
    for(const [,link] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
      if(/^(https?:|#|mailto:)/.test(link))continue;
      const target=posix.normalize(posix.join(posix.dirname(name),link.split("#")[0]));
      if(!files.includes(target)&&!files.some(f=>f.startsWith(target+"/")))broken.push([name,target]);
    }
  }
  assert.deepEqual(broken,[]);
  writeFileSync(path("package.json"),'{"private":true,"type":"module"}');
  npm(["install","--prefix",temp,"./"+pack.filename]);
  const lib=path("node_modules","hatchatlas");
  for(const file of files)assert.deepEqual(readFileSync(join(lib,file)),readFileSync(file),file);
  const exe=join(lib,"dist","cli.js");
  assert.equal(node([exe,"--version"]).trim(),"0.1.0");
  if(process.platform!=="win32")assert.equal(execFileSync(path("node_modules",".bin","hatchatlas"),
    ["--version"],{encoding:"utf8",cwd:temp}).trim(),"0.1.0");
  node([exe,"render","--png",join(lib,"examples","inlet.png"),"--recipe",
    join(lib,"examples","two-ink.recipe.json"),"--out","file.zip"]);
  copyFileSync("portable/hatchatlas.mjs",path("standalone.mjs"));
  node(["standalone.mjs","render","--sample","inlet","--out","portable.zip"]);
  assert.deepEqual(read("file.zip"),read("portable.zip"));
  const probe=`import {defaultRecipe, sampleImage, renderPlot, plotKit, metrics} from "hatchatlas";
import {writeFileSync} from "node:fs";
const p=renderPlot(sampleImage("inlet"),defaultRecipe());
writeFileSync("library.zip",plotKit(p)); console.log(JSON.stringify(metrics(p)));`;
  const stats=JSON.parse(node(["--input-type=module","-e",probe]));
  assert(stats.paths>100&&stats.inkMm>500&&stats.travelMm<stats.beforeMm);
  assert.deepEqual(read("file.zip"),read("library.zip"));
  const kit=unzipSync(read("file.zip"));
  assert.equal(JSON.parse(strFromU8(kit["plot.json"])).layers.length,2);
  writeFileSync(path("drawing.ts"),`import {defaultRecipe, sampleImage, renderPlot, type Plot} from "hatchatlas";
const drawing: Plot = renderPlot(sampleImage("fern"), defaultRecipe());console.log(drawing.layers.length);`);
  node([resolve("node_modules/typescript/bin/tsc"),"--noEmit","--strict","--module","NodeNext",
    "--target","ES2022","--lib","ES2023,DOM","drawing.ts"]);
  console.log("Verified offline npm package, standalone Node file, SVG/PDF ZIP and TypeScript consumer",pack.size,"bytes");
}finally{rmSync(temp,{force:true,recursive:true});}
