import assert from "node:assert/strict";
import test from "node:test";
import { sampleImage } from "../dist/samples.js";
import { validateRaster } from "../dist/model.js";

test("all original samples draw at arbitrary preview sizes with distinct ink and paper", () => {
  const prints = new Set();
  for (const id of ["inlet","fern","orbit"]) {
    const picture = sampleImage(id);
    assert.equal(picture.width,720);
    assert.equal(picture.height,1080);
    validateRaster(picture);
    const small = sampleImage(id, 210);
    assert.deepEqual(sampleImage(id,210), small);
    const colors = new Set();
    let dark=0, warm=0, blank=0;
    for (let i=0;i<small.data.length;i+=4) {
      const [r,g,b,a] = small.data.subarray(i,i+4);
      assert.equal(a, 255);
      colors.add(r*65536+g*256+b);
      if (r < 95 && g < 150) dark++;
      if (r-g > 72) warm++;
      if (g > 230 && b > 216) blank++;
    }
    assert(colors.size >= 6);
    assert(dark > 800 && warm > 800 && blank > 800, JSON.stringify({id,dark,warm,blank}));
    prints.add(dark);
  }
  assert.equal(prints.size,3);
});
test("sample input is a bounded name and integral width", () => {
  for (const w of [NaN,Infinity,-1,0,3.5,5000]) assert.throws(()=>sampleImage("fern",w));
  assert.throws(()=>sampleImage("not-a-sample"));
});
