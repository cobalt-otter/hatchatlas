import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const read = f => readFileSync(f, "utf8");

test("the portable studio embeds a closed set of scripts, styles, worker and original notices", () => {
  const html = read("portable/hatchatlas.html");
  const site = read("site/index.html");
  for (const [tag, filename] of [["script", "app.js"], ["style", "app.css"]]) {
    const bytes=read("site/" + filename);
    const digest=createHash("sha256").update(bytes).digest("base64");
    assert.ok(html.includes(tag+"-src 'sha256-"+digest+"'"));
    assert.ok(html.includes("<"+tag+">"+bytes+"</"+tag+">"));
    assert.ok(site.includes(tag+"-src 'self'"));
    assert(!bytes.includes("sourceMappingURL"));
  }
  for(const text of [html,site]){
    assert.match(text, /worker-src blob:/);
    assert.match(text, /connect-src 'none'/);
    assert.match(text, /default-src 'none'/);
    assert.doesNotMatch(text, /'unsafe-inline'|'unsafe-eval'/);
  }
  assert.doesNotMatch(html, /<(?:link|script|img)\b[^>]+(?:href|src)="\.\//i);
  for (const path of ["portable/hatchatlas.html","portable/hatchatlas.mjs","dist/index.js"]) {
    const out=read(path);
    assert.ok(out.includes(read("LICENSE").trimEnd()));
    assert.ok(out.includes(read("THIRD_PARTY_NOTICES.md").trimEnd()));
    assert.doesNotMatch(out, /\/Users\/|\/private\/tmp\//);
  }
});
