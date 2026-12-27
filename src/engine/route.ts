import { distances } from "../model.js";
import type { Point, Stroke } from "../types.js";

// A flat quadtree with at least one leaf per stroke, at most nine levels
// below the root at the plot limit. Counts let us skip exhausted regions.
// Endpoint IDs 2i and 2i+1 mean path i forwards and backwards.
export function route(marks: Stroke[], art: Stroke[], optimize: boolean, width: number, height: number) {
  const original = marks.concat(art);
  const travel = distances(original).travelMm;
  // Keep the serialized estimate stable across small differences in hypot
  // implementations. Route selection still compares the unrounded lengths.
  const beforeMm = Number(travel.toFixed(8));
  if (!optimize || !art.length) return { strokes: original, beforeMm };

  let leaves = 1;
  while (leaves < art.length) leaves *= 4;
  const firstLeaf = (leaves - 1) / 3;
  const count = new Uint32Array(firstLeaf + leaves);
  const buckets: number[][] = new Array(leaves);
  const leafOf = new Uint32Array(2 * art.length);
  const position = new Uint32Array(2 * art.length);
  const endpoints: Point[] = [];

  for (const path of art) {
    for (const p of [path[0], path[path.length - 1]]) {
      let node = 0, x = p[0] / width, y = p[1] / height;
      while (node < firstLeaf) {
        count[node]++;
        const right = +(x >= 0.5), bottom = +(y >= 0.5);
        node = 4 * node + 1 + right + 2 * bottom;
        x = 2 * x - right;
        y = 2 * y - bottom;
      }
      count[node]++;
      const bucket = buckets[node - firstLeaf] ??= [];
      leafOf[endpoints.length] = node;
      position[endpoints.length] = bucket.length;
      bucket.push(endpoints.length);
      endpoints.push(p);
    }
  }

  // Swap with the last member instead of searching or splicing, even
  // when thousands of ends coincide in one bucket.
  function remove(id: number) {
    const leaf = leafOf[id];
    const bucket = buckets[leaf - firstLeaf];
    const last = bucket.pop()!;
    if (last !== id) {
      bucket[position[id]] = last;
      position[last] = position[id];
    }
    for (let node = leaf; node >= 0; node = (node - 1) >> 2) count[node]--;
  }

  let tip: Point = marks.at(-1)?.at(-1) ?? [0, 0];
  let best = 0, nearest = Infinity, nodes = 0, probes = 0;
  function search(node: number, x: number, y: number, w: number, h: number) {
    if (!count[node] || nodes >= 128 || probes >= 128) return;
    const dx = Math.max(0, x - tip[0], tip[0] - x - w);
    const dy = Math.max(0, y - tip[1], tip[1] - y - h);
    if (dx * dx + dy * dy >= nearest) return;
    nodes++;
    if (node >= firstLeaf) {
      for (const id of buckets[node - firstLeaf]) {
        const p = endpoints[id];
        const d = (tip[0] - p[0]) ** 2 + (tip[1] - p[1]) ** 2;
        if (d < nearest) {
          nearest = d;
          best = id;
        }
        if (++probes >= 128) break;
      }
      return;
    }
    // Visit the near quadrant first, then cross the closer dividing line.
    const hw = w / 2, hh = h / 2;
    const u = tip[0] - x - hw, v = tip[1] - y - hh;
    const near = +(u >= 0) + 2 * +(v >= 0);
    const axis = Math.abs(u) <= Math.abs(v) ? 1 : 2;
    for (let i = 0; i < 4; i++) {
      const q = near ^ (i === 1 ? axis : i === 2 ? 3 - axis : i);
      search(4 * node + 1 + q, x + (q & 1) * hw, y + (q >> 1) * hh, hw, hh);
    }
  }

  const candidate = marks.slice();
  for (let i = 0; i < art.length; i++) {
    nearest = Infinity;
    probes = nodes = 0;
    search(0, 0, 0, width, height);
    const path = art[best >> 1];
    candidate.push(best & 1 ? path.slice().reverse() : path);
    tip = endpoints[best ^ 1];
    remove(best);
    remove(best ^ 1);
  }
  const strokes = distances(candidate).travelMm < travel ? candidate : original;
  return { strokes, beforeMm };
}
