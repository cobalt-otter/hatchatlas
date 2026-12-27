import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPlot } from '../dist/engine.js';
import { registration, validatePlot } from '../dist/model.js';

const styles = ['hatch', 'crosshatch', 'contour', 'stipple'];
const black = [0, 0, 0], white = [255, 255, 255];
const pen = { id: 'key', name: 'Black', color: '#000000', width: 0.35, angle: 0 };
const page = { width: 84, height: 84, margin: 12, color: '#ffffff', marks: false };
const recipe = {
  format: 'hatchatlas.recipe/1', paper: page, pens: [pen], style: 'hatch', spacing: 0.8,
  minStroke: 0.37, contrast: 1, brightness: 0, invert: false, fit: 'contain', rotation: 0,
  seed: 202608, optimize: false, speed: { draw: 45, travel: 80, lift: 0.2, swap: 15 },
};

function raster(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [r, g, b, a = 255] = paint(x, y);
    data.set([r, g, b, a], 4 * (y * width + x));
  }
  return { width, height, data };
}
const solid = color => raster(1, 1, () => color);
const gray = n => [n, n, n];
const render = (source, options) => renderPlot(source, { ...recipe, ...options }).layers[0].strokes;
const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
const length = s => s.slice(1).reduce((n, p, i) => n + distance(p, s[i]), 0);
const travel = strokes => strokes.reduce((n, s, i) =>
  n + distance(i ? strokes[i - 1].at(-1) : [0, 0], s[0]), 0);
const canonical = strokes => strokes.map(s =>
  [JSON.stringify(s), JSON.stringify(s.toReversed())].sort()[0]).sort();

test('malformed images and unsupported recipes fail validation', () => {
  assert.throws(() => render({ ...solid(black), width: 2 }));
  assert.throws(() => render(solid(black), { spacing: 0 }));
  assert.throws(() => render(solid(black), { style: 'unknown' }));
});

test('paper and transparent pixels stay empty, even with registration enabled', () => {
  for (const style of styles) {
    const options = { style, paper: { ...page, marks: true } };
    assert.deepEqual(render(solid(white), options), []);
    assert.deepEqual(render(solid([4, 80, 150, 0]), { ...options, invert: true, brightness: -0.6 }), []);
    assert.deepEqual(render(solid(black), { ...options, invert: true }), []);
    assert.ok(render(solid(white), { ...options, invert: true }).length > 8);
  }
});

test('density responds to tone, alpha, exposure, contrast and spacing', () => {
  for (const style of ['hatch', 'crosshatch', 'stipple']) {
    const count = (v, extra) => render(solid(gray(v)), { style, ...extra }).length;
    const dark = count(0), mid = count(128), light = count(220);
    assert.ok(dark > mid && mid > light && light > 0, style);
    assert.ok(count(128, { brightness: 0.3 }) < mid);
    assert.ok(count(75, { contrast: 2 }) > count(75));
    assert.ok(count(0, { spacing: 2 }) < 0.7 * dark);
    const half = render(solid([0, 0, 0, 128]), { style }).length;
    assert.ok(Math.abs(half - mid) < dark * 0.05);
  }
});

test('the five inks separate into the correct color bands, including on tinted paper', () => {
  const colors = [[0, 0, 0], [220, 55, 25], [15, 62, 210], [12, 168, 71], [250, 195, 12]];
  const pens = colors.map((rgb, i) => ({ ...pen, id: 'p' + i,
    color: '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('') }));
  const source = raster(150, 150, (_, y) => colors[Math.floor(y / 30)]);
  for (const paper of [page, { ...page, color: '#fff4e1' }]) {
    const { layers } = renderPlot(source, { ...recipe, paper, pens });
    assert.equal(layers.length, 5);
    for (const [i, { strokes, penId }] of layers.entries()) {
      assert.equal(penId, 'p' + i);
      const local = strokes.filter(([[, y]]) => Math.abs(y - (18 + i * 12)) < 6);
      assert.ok(local.length > 8 && local.length > 0.65 * strokes.length, penId);
    }
  }
  assert.deepEqual(render(solid([255, 244, 225]), { paper: { ...page, color: '#fff4e1' } }), []);
});

test('contain rotates clockwise around the centered fit and cover crops both ends equally', () => {
  const image = raster(200, 100, (x, y) => x < 100 && y < 50 ? black : white);
  for (const [rotation, cx, cy] of [[0, 27, 34.5], [90, 49.5, 27], [180, 57, 49.5], [270, 34.5, 57]]) {
    const points = render(image, { rotation }).flat();
    assert.ok(points.length > 20);
    for (const [axis, expected] of [[0, cx], [1, cy]]) {
      const xs = points.map(p => p[axis]);
      assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - expected) < 0.8);
    }
  }
  const ends = raster(200, 100, x => x < 45 || x >= 155 ? black : white);
  for (const rotation of [0, 90, 180, 270]) {
    assert.deepEqual(render(ends, { rotation, fit: 'cover' }), []);
    assert.ok(render(ends, { rotation }).length);
  }
});

test('hatch follows the pen angle, preserves whites and varies density across a gradient', () => {
  const gradient = raster(300, 300, (_, y) => gray(Math.min(255, y)));
  const counts = [0, 0, 0, 0, 0];
  for (const [[, y], [, end]] of render(gradient)) {
    assert.equal(y, end);
    counts[Math.floor((y - 12) / 12)]++;
  }
  assert.ok(counts[0] > counts[1] && counts[1] > counts[2] && counts[2] > counts[3]);
  assert.ok(counts[3] > 0 && counts[4] <= 1);
  const strokes = render(solid(black), { pens: [{ ...pen, angle: -32 }], minStroke: 8 });
  assert.ok(strokes.length > 40);
  for (const [[x, y], [u, v]] of strokes) {
    assert.ok(Math.abs((v - y) / (u - x) - Math.tan(-32 * Math.PI / 180)) < 0.001);
    assert.ok(Math.hypot(u - x, v - y) >= 8);
  }
});

test('crosshatching places substantial second-direction shading in the shadows', () => {
  const strokes = render(solid(black), { style: 'crosshatch' });
  assert.ok(strokes.filter(([[, y], [, v]]) => y === v).length > 40);
  assert.ok(strokes.filter(([[x, y], [u, v]]) => Math.abs(v - y) > Math.abs(u - x)).length > 30);
});

test('stipple is seeded, separated and uses short liftable segments', () => {
  const image = solid(gray(45));
  const options = { style: 'stipple', seed: 0, spacing: 1.3 };
  const lines = render(image, options);
  assert.ok(lines.length > 600);
  assert.deepEqual(render(image, options), lines);
  assert.notDeepEqual(render(image, { ...options, seed: 4294967295 }), lines);
  const centers = lines.map(s => {
    assert.equal(s.length, 2);
    assert.ok(length(s) >= 0.37 && length(s) < 0.8);
    return [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2];
  }).sort(([x], [u]) => x - u);
  for (let i = 0; i < centers.length; i++) {
    for (let j = i + 1; j < centers.length && centers[j][0] - centers[i][0] < 0.7; j++) {
      assert.ok(distance(centers[i], centers[j]) > 0.7);
    }
  }
});

test('value contours produce connected, simplified, closed curves on a radial ramp', () => {
  const ramp = raster(241, 241, (x, y) => gray(255 * Math.hypot(x - 120, y - 120) / 105));
  const contours = render(ramp, { style: 'contour' });
  assert.ok(contours.length >= 6);
  for (const s of contours) {
    assert.deepEqual(s[0], s.at(-1));
    const radii = s.map(p => distance(p, [42, 42]));
    assert.ok(Math.max(...radii) - Math.min(...radii) < 0.3);
    assert.ok(s.length < 120);
  }
  assert.ok(render(ramp, { style: 'contour', spacing: 3 }).length < contours.length);
});

test('thin rings survive contouring and checkerboard saddles do not break paths', () => {
  const ring = raster(240, 240, (x, y) => Math.abs(Math.hypot(x - 120, y - 120) - 80) < 1.5 ? black : white);
  const curves = render(ring, { style: 'contour' });
  assert.ok(curves.some(s => length(s) > 115 && length(s) < 140 && distance(s[0], s.at(-1)) === 0));
  const board = raster(31, 31, (x, y) => (x + y) % 2 ? white : black);
  const paths = render(board, { style: 'contour', spacing: 0.6, minStroke: 0.1 });
  assert.ok(paths.length > 350);
  for (const s of paths) {
    assert.deepEqual(s.at(-1), s[0]);
    assert.ok(s.length >= 4);
    assert.ok(length(s) >= 0.1);
  }
});

test('routing changes neither artwork nor registration and saves real pen-up travel', () => {
  const source = raster(100, 125, (x, y) =>
    ((x % 22) < 17 && (y % 30) < 26) ? [90, 33, 25] : white);
  for (const style of styles) {
    const settings = { ...recipe, style, paper: { ...page, marks: true },
      pens: [pen, { ...pen, id: 'red', color: '#ec3822', angle: 53 }] };
    const prefix = registration(settings);
    assert.ok(prefix.length > 0);
    const raw = renderPlot(source, settings);
    const planned = renderPlot(source, { ...settings, optimize: true });
    for (const [i, layer] of planned.layers.entries()) {
      const base = raw.layers[i].strokes;
      assert.ok(base.length > prefix.length);
      assert.deepEqual(layer.strokes.slice(0, prefix.length), prefix);
      assert.deepEqual(canonical(layer.strokes), canonical(base));
      assert.ok(Math.abs(raw.layers[i].beforeMm - travel(base)) < 1e-7);
      assert.equal(layer.beforeMm, raw.layers[i].beforeMm);
      assert.ok(travel(layer.strokes) <= layer.beforeMm + 1e-7);
      if (style === 'hatch' || style === 'stipple') assert.ok(travel(layer.strokes) < 0.8 * layer.beforeMm);
    }
  }
});

test('720px textured art respects nib clearance, precision and minimum lengths in each style', () => {
  const source = raster(720, 540, (x, y) => {
    const wave = Math.cos(x / 29 + Math.sin(y / 13));
    return [110 + 90 * wave, 40 + y / 4, 70 - 50 * wave, x + y < 260 ? 0 : 255];
  });
  const paper = { ...page, width: 148.12345, height: 210.3333, margin: 14.1002 };
  const pens = [{ ...pen, angle: -90, width: 0.051 }, { ...pen, id: 'red', color: '#ee4417', angle: 47, width: 2.999 }];
  for (const style of styles) {
    const progress = [];
    const plot = renderPlot(source, { ...recipe, style, paper, pens, fit: 'cover', optimize: true,
      rotation: 90 }, p => progress.push(p));
    assert.equal(progress[0], 0);
    assert.equal(progress.at(-1), 1);
    assert.deepEqual(progress, progress.toSorted((a, b) => a - b));
    assert.ok(progress.some(p => p > 0 && p < 1));
    validatePlot(plot);
    for (const [i, { strokes }] of plot.layers.entries()) {
      assert.ok(strokes.length > 5, style);
      const inset = paper.margin + pens[i].width / 2;
      for (const s of strokes) {
        assert.ok(length(s) >= recipe.minStroke - 1e-10);
        for (const [j, [x, y]] of s.entries()) {
          assert.ok(x >= inset && x <= paper.width - inset);
          assert.ok(y >= inset && y <= paper.height - inset);
          assert.equal(x, Math.round(x * 1000) / 1000);
          assert.equal(y, Math.round(y * 1000) / 1000);
          if (j) assert.ok(distance(s[j - 1], s[j]) > 0);
        }
      }
    }
  }
});

test('plans contain no source payload and do not alias or modify caller data', () => {
  const source = { ...solid([29, 30, 31]), filename: 'private-scan.png' };
  const settings = structuredClone(recipe);
  const before = structuredClone(source);
  const plot = renderPlot(source, settings);
  assert.deepEqual(before, source);
  assert.deepEqual(settings, recipe);
  assert.deepEqual(Object.keys(plot).sort(), ['format', 'layers', 'recipe']);
  assert.deepEqual(Object.keys(plot.layers[0]).sort(), ['beforeMm', 'penId', 'strokes']);
  assert.deepEqual(plot.recipe, recipe);
  assert.doesNotMatch(JSON.stringify(plot), /private-scan|filename|"data"/);
  settings.pens[0].name = 'changed';
  assert.equal(plot.recipe.pens[0].name, 'Black');
});

test('jobs exceeding safe limits give actionable errors instead of truncated art', () => {
  const dense = { paper: { ...page, width: 600, height: 600, margin: 4 },
    spacing: 0.25, minStroke: 0.1, pens: [{ ...pen, width: 0.05 }] };
  const message = /spacing|smaller|reduce|fewer/i;
  assert.throws(() => render(solid(black), { ...dense, style: 'stipple' }), message);
  const checker = raster(720, 720, (x, y) => (x + y) % 2 ? white : black);
  for (const style of ['contour', 'crosshatch']) {
    assert.throws(() => render(checker, { ...dense, style }), message);
  }
});

test('minor tone corrections on a near-pure swatch do not trigger a second pen', () => {
  const paper = { ...page, color: '#fff9e9', marks: true };
  const pens = [{ ...pen, color: '#124756' }, { ...pen, id: 'red', color: '#e65532' }];
  for (const style of styles) {
    const settings = { ...recipe, style, contrast: 1.1, paper, pens };
    const { layers } = renderPlot(solid([18, 71, 86]), settings);
    assert.ok(layers[0].strokes.length > 8);
    assert.deepEqual(layers[1].strokes.length, 0, style);
    assert.equal(layers[1].beforeMm, 0);
    // The same low coverage by itself is a highlight, not a mixed-color fringe.
    const tint = renderPlot(solid([254, 244, 228]), { ...settings, contrast: 1 });
    assert.ok(tint.layers[1].strokes.length > 8, style);
  }
});

test('stipple responds to fine spacing changes and stays aligned to the pen angle', () => {
  const settings = { ...recipe, style: 'stipple', minStroke: 0.45,
    pens: [{ ...pen, width: 0.38, angle: -90 }] };
  const coarse = render(solid(black), { ...settings, spacing: 0.85 });
  const fine = render(solid(black), { ...settings, spacing: 0.68 });
  assert.ok(fine.length > 1.25 * coarse.length);
  for (const [[x], [u]] of fine) assert.equal(x, u);
});

test('routing still saves travel near the stroke limit on a uniform stipple field', () => {
  const settings = { ...recipe, style: 'stipple', seed: 2408, optimize: true, spacing: 1.85,
    minStroke: 0.1, pens: [{ ...pen, angle: 27, width: 0.05 }],
    paper: { ...page, width: 600, height: 600, margin: 4 } };
  const [{ strokes, beforeMm }] = renderPlot(solid(black), settings).layers;
  assert.ok(strokes.length > 110_000 && strokes.length <= 120_000);
  assert.ok(travel(strokes) < 0.7 * beforeMm);
});

test('a minimum stipple length cannot bridge transparent gaps', () => {
  const stripes = raster(240, 240, x => x % 20 < 10 ? white : [0, 0, 0, 0]);
  const options = { style: 'stipple', invert: true, minStroke: 5 };
  assert.ok(render(stripes, { ...options, minStroke: 0.4 }).length > 500);
  assert.equal(render(stripes, options).length, 0);
});
