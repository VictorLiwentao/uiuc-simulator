// The dumped campus (dump.mjs) as the game's own classes read it, in node: load() -> { records, C (collision.js), sky
// (gadgets/skyline.js), trees, roads, road(x, z), places, ... }. No browser, no graphics.
import './dom.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { Collision } from '../../src/collision.js';
import { Skyline } from '../../src/gadgets/skyline.js';
import TOPS from '../../src/block-tops.js';
import { roadIndex, roadAt } from '../../src/surface.js';

export const CAMPUS = process.env.FINDS_CAMPUS || path.join(os.tmpdir(), 'finds-campus.json.gz');

export function build(d) {
  const records = d.records.map(r => { if (r.hf && typeof r.hf.a === 'string') { const b = Buffer.from(r.hf.a, 'base64'); r.hf = { ...r.hf, a: new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }; } else if (!r.hf) delete r.hf; return r; });
  const C = new Collision([]);
  for (const q of d.polys) {
    if (q.gone) continue; const r = q.r >= 0 ? records[q.r] : null; C.tag = q.src; const id = r ? C.addPoly(r.outer, r.h, r.holes, r) : C.addPoly(q.outer, q.h, q.holes || []), p = C.polys[id]; if (q.water) p.water = true; if (q.bare) p.bare = true;
    // the drawn top of a blocker that is no building (onfoot.js reads the same table)
    if (!r) { const v = TOPS[Math.round((p.minx + p.maxx) * 2.5) + ',' + Math.round((p.minz + p.maxz) * 2.5)]; p.stand = v === undefined ? p.h : v / 100; }
  }
  const T = d.trees, trees = { cell: T.cell, x: T.x, z: T.z, h: T.h, grid: new Map(), forEachNear(x, z, r, fn) { for (let gx = Math.floor((x - r) / T.cell); gx <= Math.floor((x + r) / T.cell); gx++) for (let gz = Math.floor((z - r) / T.cell); gz <= Math.floor((z + r) / T.cell); gz++) for (const i of this.grid.get(gx + ',' + gz) || []) fn(T.x[i], T.z[i], T.h[i], i); } };
  T.x.forEach((x, i) => { const k = Math.floor(x / T.cell) + ',' + Math.floor(T.z[i] / T.cell), a = trees.grid.get(k); if (a) a.push(i); else trees.grid.set(k, [i]); });
  const W = { ...d, records, C, sky: new Skyline(records), trees, R: roadIndex({ roads: d.roads }) }; C.passable = (x, z) => roadAt(W.R, x, z) >= 0;   // (bridges, as main.js has it)
  W.treesIn = (x, z, r) => { let n = 0; trees.forEachNear(x, z, r, (tx, tz) => { if (Math.hypot(tx - x, tz - z) < r) n++; }); return n; };
  // the highest thing to stand on under (x, z) that feet at y are above, on foot and in the air
  W.floor = (x, z, y, up = 0.2) => {
    let top = 0; C.near(x, z, (p) => {
      if (p.water || p.bare || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) return;
      const hf = p.rec && p.rec.hf, h = p.rec ? p.h : p.stand; if (!hf && (h > y + up || Math.min(p.maxx - p.minx, p.maxz - p.minz) < 0.42)) return; if (!hf && C.covered(p)) return;
      if (!Collision.pip(x, z, p.outer) || p.holes.some(h => Collision.pip(x, z, h))) return;
      const t = hf ? C.top(p.rec, x, z) : h; if (t > top && t <= y + up) top = t;
    }); return top < 0.3 ? 0 : top;
  };
  return W;
}
export const load = (f = CAMPUS) => build(JSON.parse(zlib.gunzipSync(fs.readFileSync(f))));
