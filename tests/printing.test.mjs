import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultRecipe, sampleImage, renderPlot, registration, distances, metrics } from "../dist/index.js";

const normalized = (layer) => layer.strokes.map(stroke=>{
  const forward=JSON.stringify(stroke);
  const backward=JSON.stringify(stroke.slice().reverse());
  return forward<backward?forward:backward;
}).sort();

for (const name of ["inlet","fern","orbit"]) {
  test(name+" route optimization preserves every mark and stroke",()=>{
    const image=sampleImage(name,360);
    for (const style of ["hatch","crosshatch","contour","stipple"]) {
      const recipe={...defaultRecipe(),style};
      const original=renderPlot(image,{...recipe,optimize:false});
      const routed=renderPlot(image,recipe);
      const base=metrics(original);
      const final=metrics(routed);
      assert.equal(base.paths,final.paths);
      assert.ok(final.paths>80);
      assert.ok(final.travelMm<=base.travelMm+1e-6);
      assert.ok(Math.abs(final.beforeMm-base.travelMm)<1e-6);
      assert.ok(Math.abs(final.inkMm-base.inkMm)<1e-6);
      for(const [i,layer] of routed.layers.entries()){
        assert.deepEqual(normalized(layer),normalized(original.layers[i]));
        const marks=registration(recipe);
        assert.deepEqual(layer.strokes.slice(0,marks.length),marks);
        const path=distances(layer.strokes);
        assert.ok(path.inkMm>150 && path.travelMm<=layer.beforeMm+1e-6);
      }
    }
  });
}
