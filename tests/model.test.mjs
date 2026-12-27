import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_PATHS, MAX_POINTS, MAX_PIXELS, defaultRecipe, validateRecipe, validateRaster,
  validatePlot, drawingArea, registration, distances, parseRecipe, parsePlot, metrics,
} from "../dist/model.js";

function fixture(marks = false) {
  const recipe=defaultRecipe();
  recipe.paper.marks=marks;
  const paths=[[[30,40],[33,44]],[[36,48],[42,48]]];
  const layers=recipe.pens.map((pen,i)=>{
    const strokes=i?[]:[...registration(recipe), ...paths];
    return {penId:pen.id,strokes,beforeMm:distances(strokes).travelMm};
  });
  return {format:"hatchatlas.plot/1",recipe,layers};
}

test("recipe defaults are independent and all physical quantities are finite", () => {
  const one=defaultRecipe(), two=defaultRecipe();
  assert.equal(MAX_PATHS,120000);
  assert.equal(MAX_POINTS,480000);
  assert.equal(MAX_PIXELS,4194304);
  assert.deepEqual(drawingArea(one),{x:14,y:14,width:120,height:182});
  assert.equal(one.style,"crosshatch");
  assert.deepEqual(parseRecipe(JSON.stringify(one)),two);
  one.pens[0].width=4;
  assert.throws(()=>validateRecipe(one));
  assert.equal(two.pens[0].width,0.38);
  for(const modify of [
    r=>r.pens.push({...r.pens[0]}),r=>r.pens[0].name="\u0000",
    r=>r.pens[0].id="../red",r=>r.paper.color="#aaa",r=>r.paper.margin=9,
    r=>r.seed=2**32,r=>r.speed.swap=Infinity,r=>r.rotation=180.25,
    r=>r.invert="true",r=>r.brightness=NaN,r=>r.paper.width=45,
    r=>r.pens[0].color='url(https://example.invalid)', r=>r.title="hidden",
  ]){
    const r=defaultRecipe(); modify(r);
    assert.throws(()=>validateRecipe(r));
  }
  for (const extra of ['"format":"second",','"s\\u0074yle":"contour",','"__proto__":{},']) {
    assert.throws(()=>parseRecipe("{"+extra+JSON.stringify(two).slice(1)));
  }
  assert.throws(()=>parseRecipe('{"invalid": "private-text",}'), e=>!e.message.includes("private-text"));
});

test("only unpremultiplied four-channel data of the stated pixel count is accepted", () => {
  assert.doesNotThrow(()=>validateRaster({width:2,height:2,data:new Uint8ClampedArray(16)}));
  for(const [width,height,data] of [
    [4097,1024,new Uint8ClampedArray(4)],[0,2,new Uint8ClampedArray(0)],
    [1,2,new Uint8Array(8)],[1,1,new Uint8ClampedArray(5)],[1.5,2,new Uint8ClampedArray(12)],
  ]) assert.throws(()=>validateRaster({width,height,data}));
});

test("travel, lifts, pen changes and total duration follow the actual paths", () => {
  const p=fixture();
  const l=p.layers[1], s=p.recipe.speed;
  assert.deepEqual(distances(p.layers[0].strokes),{inkMm:11,travelMm:55});
  assert.deepEqual(metrics(p),{
    paths:2,points:4,inkMm:11,travelMm:55,beforeMm:55,
    seconds:11/s.draw+55/s.travel+2*s.lift,swaps:0,
  });
  assert.deepEqual(metrics(p,1),{paths:0,points:0,inkMm:0,travelMm:0,beforeMm:0,seconds:0,swaps:0});
  l.strokes=[[[36,48],[45,48]]];l.beforeMm=90;
  assert.equal(metrics(p).swaps,1);
  assert.equal(metrics(p).paths,3);
  assert.equal(metrics(p).beforeMm,145);
  assert.ok(Math.abs(metrics(p).seconds-(20/s.draw+115/s.travel+3*s.lift+s.swap))<1e-9);
  assert.equal(metrics(p,1).swaps,0);
  assert.throws(()=>metrics(p,2));assert.throws(()=>metrics(p,-1));
});

test("plan validation rejects altered registration, stale metadata and invalid coordinates", () => {
  const p=fixture(true);
  assert.equal(registration(p.recipe).length,8);
  assert.deepEqual(parsePlot("\uFEFF"+JSON.stringify(p)),p);
  for(const alter of [
    p=>p.layers[0].strokes.shift(),p=>p.layers[0].strokes[0][0][0]+=1,
    p=>p.layers[0].strokes.length=8,p=>p.layers[0].beforeMm=0,
    p=>p.layers[0].penId="other",p=>p.layers.pop(),p=>p.recipe.paper.margin=40,
    p=>p.layers[0].strokes.at(-1)[0]=[50.0001,33],
    p=>p.layers[0].strokes.at(-1)[0]=[14,67],
    p=>p.layers[0].strokes.at(-1)[0]=[Number.NaN,35],
    p=>p.layers[0].strokes.at(-1)[0]=p.layers[0].strokes.at(-1)[1],
    p=>p.layers[0].strokes.at(-1)[1].push(2),
    p=>p.layers[0].strokes=[[]],p=>p.layers[0].strokes=new Array(121000),
    p=>p.layers[0].beforeMm=Infinity,p=>p.source="include-nothing-private",
  ]){
    const next=structuredClone(p); alter(next); assert.throws(()=>validatePlot(next));
  }
  assert.deepEqual(parsePlot(JSON.stringify(p)),p);
});
