import { readFileSync, writeFileSync } from "node:fs";
const read = path => readFileSync(path,"utf8").replace(/\r\n?/g,"\n");
const sections=[
  "# HatchAtlas notices",
  "The project code, sample scenes, logo and UI artwork are original and distributed under the repository MIT license.",
  "The following libraries are included in compiled downloads. The browser and library use fflate to package drawing files. The Node command also uses pngjs to read and write PNGs.",
];
for(const name of ["fflate","pngjs"]) {
  const dir="node_modules/"+name+"/";
  const pkg=JSON.parse(read(dir+"package.json"));
  sections.push("## "+name+"@"+pkg.version, read(dir+"LICENSE").trimEnd());
}
sections.push("TypeScript, esbuild, Playwright and type definitions are used for development. Node.js, browser installations and physical printer software are not included.");
const text=sections.join("\n\n")+"\n";
if(process.argv.includes("--write")) writeFileSync("THIRD_PARTY_NOTICES.md",text);
else if (read("THIRD_PARTY_NOTICES.md")!==text) throw Error("Review license changes and run node scripts/notices.mjs --write.");
