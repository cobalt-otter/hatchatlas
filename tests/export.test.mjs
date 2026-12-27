import assert from 'node:assert/strict';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { calibrationPDF, plotKit, proofPDF, renderSVG } from '../dist/export.js';

function fixture() {
  return {
    format: 'hatchatlas.plot/1',
    recipe: {
      format: 'hatchatlas.recipe/1',
      paper: { width: 148.5, height: 210, margin: 12, color: '#ffeed0', marks: false },
      pens: [
        { id: 'lake', name: '湖 "><script>&\' 🐟', color: '#0044aa', width: 0.38, angle: -30 },
        { id: 'clay', name: ') Tj ET /JS (', color: '#ff3300', width: 0.6, angle: 90 },
        { id: 'spare', name: '备用', color: '#112233', width: 0.2, angle: 0 },
      ],
      style: 'hatch', spacing: 0.8, minStroke: 0.4, contrast: 1, brightness: 0, invert: false,
      fit: 'contain', rotation: 0, seed: 1, optimize: false,
      speed: { draw: 40, travel: 80, lift: 0.2, swap: 30 },
    },
    layers: [
      { penId: 'lake', strokes: [[[15, 20], [30.125, 20], [30.125, 25]], [[33.125, 29], [40, 29]]], beforeMm: 30 },
      { penId: 'clay', strokes: [[[30, 40], [30, 50]]], beforeMm: 50 },
      { penId: 'spare', strokes: [], beforeMm: 0 },
    ],
  };
}

// Read the classic cross-reference table by byte offset, then the exact stream
// lengths. Searching compressed bytes for "endstream" would be ambiguous.
function pagesOf(bytes, { width, height }) {
  const file = Buffer.from(bytes).toString('latin1');
  assert.match(file, /^%PDF-1\./);
  const start = Number(file.match(/startxref\s+(\d+)\s+%%EOF\s*$/)[1]);
  const [header, section, free, ...table] = file.slice(start).split('\n');
  assert.equal(header, 'xref');
  assert.match(free, /^0000000000 65535 f/);
  const count = Number(section.split(' ')[1]);
  const objects = [''];
  for (let id = 1; id < count; id++) {
    const offset = Number(table[id - 1].slice(0, 10));
    const end = id + 1 < count ? Number(table[id].slice(0, 10)) : start;
    const obj = file.slice(offset, end);
    assert.ok(obj.startsWith(id + ' 0 obj\n'));
    assert.ok(obj.endsWith('endobj\n'));
    const data = obj.indexOf('\nstream\n');
    if (data === -1) {
      assert.doesNotMatch(obj, /\/Image|\/JavaScript|\/OpenAction|\/JS\b/);
      objects.push(obj);
    } else {
      const length = Number(obj.slice(0, data).match(/\/Length (\d+)/)[1]);
      const payload = Buffer.from(obj.slice(data + 8, data + 8 + length), 'latin1');
      assert.ok(obj.slice(data + 8 + length).startsWith('\nendstream'));
      const decoded = obj.slice(0, data).includes('/FlateDecode') ? inflateSync(payload) : payload;
      objects.push(decoded.toString('ascii'));
    }
  }
  return objects.filter(obj => /\/Type \/Page\b/.test(obj)).map(page => {
    const [, w, h] = page.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    assert.ok(Math.abs(Number(w) * 25.4 / 72 - width) < 0.00001);
    assert.ok(Math.abs(Number(h) * 25.4 / 72 - height) < 0.00001);
    const refs = page.match(/\/Contents \[([^\]]+)\]/)[1];
    const content = [...refs.matchAll(/(\d+) 0 R/g)].map(([, id]) => objects[id]).join('\n');
    assert.doesNotMatch(content, /\/JS\b|<script>|\bBI\b|\bNaN\b|Infinity/);
    const [, scaleX, scaleY, dy] = content.match(/([\d.]+) 0 0 -([\d.]+) 0 ([\d.]+) cm/);
    assert.ok(Math.abs(Number(scaleX) - 72 / 25.4) < 1e-7);
    assert.equal(scaleY, scaleX);
    assert.equal(dy, h);
    return content;
  });
}

test('SVG preserves dimensions, order, open centerlines and safe Unicode layer names', () => {
  const plot = fixture();
  const master = renderSVG(plot);
  assert.match(master, /width="148.5mm" height="210mm" viewBox="0 0 148.5 210"/);
  assert.match(master, /stroke-linecap="round"/);
  assert.match(master, /stroke-linejoin="round"/);
  assert.match(master, /fill="none"/);
  assert.match(master, /湖 &quot;&gt;&lt;script&gt;&amp;&apos; 🐟/);
  assert.doesNotMatch(master, /<script|<image|<text|<rect|#ffeed0/);
  const groups = master.match(/<g\b[^>]*>[\s\S]*?<\/g>/g);
  assert.equal(groups.length, 3);
  for (const [index, group] of groups.entries()) {
    const single = renderSVG(plot, index);
    assert.equal(single.match(/<g\b/g).length, 1);
    assert.ok(single.includes(group));
    assert.match(single, /width="148.5mm" height="210mm" viewBox="0 0 148.5 210"/);
    assert.match(group, /inkscape:groupmode="layer"/);
    assert.match(group, /inkscape:label="/);
    assert.ok(group.includes('stroke-width="' + plot.recipe.pens[index].width + '"'));
  }
  assert.deepEqual([...master.matchAll(/<path d="([^"]+)"/g)].map(m => m[1]),
    ['M15 20L30.125 20L30.125 25', 'M33.125 29L40 29', 'M30 40L30 50']);
  for (const bad of [-1, 3, 1.5, NaN, null, '0']) assert.throws(() => renderSVG(plot, bad));
});

test('vector proof uses the same ink streams in the composite and isolated pages', () => {
  const plot = fixture();
  const pdf = proofPDF(plot);
  assert.deepEqual(proofPDF(plot), pdf);
  const pages = pagesOf(pdf, plot.recipe.paper);
  assert.equal(pages.length, 4);
  for (const page of pages) assert.match(page, /0 0 148.5 210 re f/);
  const [all, blue, red, spare] = pages;
  assert.match(blue, /0\.38 w[\s\S]*15 20 m\s+30.125 20 l\s+30.125 25 l\s+S\s+33.125 29 m\s+40 29 l\s+S/);
  assert.match(blue, /1 J 1 j/);
  assert.match(red, /0\.6 w[\s\S]*30 40 m\s+30 50 l\s+S/);
  assert.doesNotMatch(red, /15 20 m/);
  assert.doesNotMatch(blue, /30 40 m/);
  assert.doesNotMatch(spare, /\bm\b/);
  assert.deepEqual(pages.map(page => page.match(/\bS\b/g)?.length ?? 0), [3, 2, 1, 0]);
  assert.ok(all.includes(blue.slice(blue.indexOf('0.38 w'))));
  assert.ok(all.includes(red.slice(red.indexOf('0.6 w'))));
});

test('calibration has a metric scale, spacing choices, registration and every nib on varied paper', () => {
  for (const [width, height, spacing] of [[60, 60, 12], [60, 600, 0.25], [600, 60, 1], [148, 210, 0.8], [210, 148, 0.8], [600, 600, 2]]) {
    const { recipe } = fixture();
    Object.assign(recipe.paper, { width, height, marks: true });
    recipe.spacing = spacing;
    recipe.pens.push(
      { id: 'ink', name: '墨', color: '#000000', width: 0.05, angle: 0 },
      { id: 'white', name: 'Blanc', color: '#ffffff', width: 3, angle: 180 },
    );
    const pdf = calibrationPDF(recipe);
    assert.deepEqual(calibrationPDF(recipe), pdf);
    const pages = pagesOf(pdf, recipe.paper);
    assert.ok(pages.length >= 1 && pages.length <= 5);
    if (Math.min(width, height) >= 148) assert.equal(pages.length, 1);
    for (const page of pages) {
      assert.match(page, /100%/);
      assert.match(page, /\bmm\b/i);
      const lines = [...page.matchAll(/([\d.]+) ([\d.]+) m\s+([\d.]+) ([\d.]+) l/g)]
        .map(m => m.slice(1).map(Number));
      assert.ok(lines.every(([x, y, a, b]) => Math.max(x, a) <= width && Math.max(y, b) <= height));
      const ticks = lines.filter(([x, y, a, b]) => a === x && Math.abs(b - y) >= 0.9);
      assert.ok(ticks.some(([x, y], j) => Array.from({ length: 21 }, (_, k) => ticks[j + k])
        .every((p, k) => p && Math.abs(p[0] - x - k) < 1e-6 && p[1] === y)));
      for (const x of [0, width]) for (const y of [0, height]) {
        assert.ok(lines.some(([a, b, c, d]) => b === d && a !== c && Math.abs(a - x) <= 12 && Math.abs(b - y) <= 12));
      }
    }
    const content = pages.join('\n');
    for (const pen of recipe.pens) assert.ok(content.includes(pen.width + ' w'));
    // Even at very dense settings one sample must let the broadest nib clear itself.
    if (spacing === 0.8) for (const gap of [0.6, 0.8, 3.75]) assert.ok(content.includes(gap + ' mm'));
  }
});

test('the calibration pitches are physical distances and taller sheets have matching guides', () => {
  const { recipe } = fixture();
  recipe.pens.length = 1;
  recipe.paper.margin = 4;
  const [content] = pagesOf(calibrationPDF(recipe), recipe.paper);
  // Registration remains available for calibration even with artwork marks off.
  for (const x of [6, 142.5]) for (const y of [6, 204]) {
    assert.ok(content.includes(`${x - 2} ${y} m\n${x + 2} ${y} l`));
    assert.ok(content.includes(`${x} ${y - 2} m\n${x} ${y + 2} l`));
  }
  const fields = content.split('0.38 w\n').slice(2); // The first field is a single nib line.
  assert.equal(fields.length, 6);
  for (const [index, pitch] of [0.6, 0.8, 1].entries()) {
    const pairs = fields.slice(2 * index, 2 * index + 2).map(field =>
      [...field.split(' RG ')[0].matchAll(/([\d.]+) [\d.]+ m \1 [\d.]+ l/g)].map(m => Number(m[1])));
    assert.deepEqual(pairs[0], pairs[1]);
    assert.ok(pairs[0].length > 10);
    for (let i = 1; i < pairs[0].length; i++)
      assert.ok(Math.abs(pairs[0][i] - pairs[0][i - 1] - pitch) < 1e-6);
  }
});

test('a long stroke remains continuous across coordinate batches, including the last point', () => {
  const plot = fixture();
  plot.recipe.pens.length = plot.layers.length = 1;
  const stroke = Array.from({ length: 8201 }, (_, i) => [15 + i / 1000, 20]);
  Object.assign(plot.layers[0], { strokes: [stroke], beforeMm: 25 });
  const svg = renderSVG(plot);
  assert.equal(svg.match(/<path /g).length, 1);
  assert.equal(svg.match(/L[\d.]+ 20/g).length, stroke.length - 1);
  assert.ok(svg.includes('L23.2 20"/>'));
  for (const page of pagesOf(proofPDF(plot), plot.recipe.paper)) {
    assert.equal(page.match(/\bm\b/g).length, 1);
    assert.equal(page.match(/\bl\b/g).length, stroke.length - 1);
    assert.ok(page.includes('23.2 20 l\nS'));
  }
  const files = unzipSync(plotKit(plot));
  assert.deepEqual(files['pen-01-lake.svg'], files['master.svg']);
});

test('kit is reproducible, lossless and maps Unicode pen names to numbered files', () => {
  const plot = fixture();
  const initial = structuredClone(plot);
  const zip = plotKit(plot);
  assert.deepEqual(plotKit(plot), zip);
  // The local DOS timestamp is noon on 2000-01-01 in every time zone.
  assert.deepEqual([...zip.slice(10, 14)], [0, 96, 33, 40]);
  const files = unzipSync(zip);
  const read = name => new TextDecoder().decode(files[name]);
  const pens = ['pen-01-lake.svg', 'pen-02-clay.svg', 'pen-03-spare.svg'];
  assert.deepEqual(Object.keys(files).sort(),
    ['master.svg', ...pens, 'proof.pdf', 'calibration.pdf', 'recipe.json', 'plot.json', 'README.txt'].sort());
  assert.deepEqual(JSON.parse(read('plot.json')), initial);
  assert.deepEqual(JSON.parse(read('recipe.json')), initial.recipe);
  assert.equal(read('master.svg'), renderSVG(plot));
  assert.deepEqual(files['proof.pdf'], proofPDF(plot));
  assert.deepEqual(files['calibration.pdf'], calibrationPDF(plot.recipe));
  const guide = read('README.txt');
  for (const [i, name] of pens.entries()) {
    assert.equal(read(name), renderSVG(plot, i));
    assert.ok(guide.includes(name));
    assert.ok(guide.includes(JSON.stringify(plot.recipe.pens[i].name)));
  }
  assert.match(guide, /100%/);
  assert.match(guide, /2 paths/);
  assert.match(guide, /0 paths/);
  assert.match(guide, /travel/i);
  assert.deepEqual(plot, initial);
  assert.throws(() => plotKit({ ...plot, sourceFilename: 'example.png' }));
  plot.recipe.pens[0].id = plot.layers[0].penId = '../folder/name';
  assert.throws(() => plotKit(plot));
});

test('artwork can be blank and malformed geometry and colors never reach the writers', () => {
  const plot = fixture();
  for (const layer of plot.layers) Object.assign(layer, { strokes: [], beforeMm: 0 });
  assert.doesNotMatch(renderSVG(plot), /<path/);
  assert.ok(pagesOf(proofPDF(plot), plot.recipe.paper).every(page => !/\bm\b/.test(page)));
  plot.recipe.pens[0].color = '#ff0000" onload="alert(1)';
  assert.throws(() => calibrationPDF(plot.recipe));
  for (const writer of [renderSVG, proofPDF, plotKit]) assert.throws(() => writer(plot));
  plot.recipe.pens[0].color = '#ff0000';
  plot.layers[0].strokes = [[[15, 20], [20, Infinity]]];
  for (const writer of [renderSVG, proofPDF, plotKit]) assert.throws(() => writer(plot));
});
