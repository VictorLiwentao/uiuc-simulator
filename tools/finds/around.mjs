// node tools/finds/around.mjs: cuts out of the dumped campus the few metres round every stash and writes them to
// tools/finds/around.json, so that npm run finds can hold each one to the rules without a browser or the whole dump.
// Run it after place.mjs or fly.mjs (and after a new dump, when buildings have changed).
import fs from 'node:fs';
import { load } from './campus.mjs';
import { STASHES } from '../../src/finds/stashes.js';
import { LINES } from '../../src/finds/lines.js';
import { CELL } from '../../src/solids.js';

const W = load(), OUT = new URL('./around.json', import.meta.url), r2 = (v) => Math.round(v * 100) / 100;
const box = (o) => o.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]), B = new Map(); const boxOf = (o) => B.get(o) || (B.set(o, box(o)), B.get(o));
const near = (o, x, z, r) => { const b = boxOf(o); return x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r; };
export function cut(x, z, r) {
  const at = new Map(), records = [], polys = [], roads = [];
  const rec = (i) => { if (at.has(i)) return at.get(i); const q = W.records[i], H = q.hf, o = { id: q.id, outer: q.outer, holes: q.holes, h: q.h, mh: q.mh, top: q.top }; if (H) { const i0 = Math.max(H.gx0, Math.floor((x - r) / CELL) - 1), i1 = Math.min(H.gx0 + H.w - 1, Math.ceil((x + r) / CELL) + 1), j0 = Math.max(H.gz0, Math.floor((z - r) / CELL) - 1), j1 = Math.min(H.gz0 + H.d - 1, Math.ceil((z + r) / CELL) + 1), a = []; for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) a.push(H.a[(j - H.gz0) * H.w + k - H.gx0]); o.hf = { gx0: i0, gz0: j0, w: Math.max(0, i1 - i0 + 1), d: Math.max(0, j1 - j0 + 1), a }; } records.push(o); at.set(i, records.length - 1); return records.length - 1; };
  W.records.forEach((q, i) => { if (near(q.outer, x, z, r)) rec(i); });
  for (const p of W.polys) { if (p.gone) continue; if (p.r >= 0) { if (near(W.records[p.r].outer, x, z, r)) polys.push({ r: rec(p.r) }); } else if (near(p.outer, x, z, r)) polys.push({ r: -1, outer: p.outer, holes: p.holes.length ? p.holes : undefined, h: p.h, ...(p.water && { water: 1 }), ...(p.bare && { bare: 1 }) }); }
  for (const [c, w, q] of W.roads) for (let i = 2; i < q.length; i += 2) { const a = [q[i - 2] / 10, q[i - 1] / 10], b = [q[i] / 10, q[i + 1] / 10], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.max(0, Math.min(l, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)); if (Math.hypot(a[0] + (b[0] - a[0]) * t / l - x, a[1] + (b[1] - a[1]) * t / l - z) < w / 20 + r) roads.push([c, w, [q[i - 2], q[i - 1], q[i], q[i + 1]]]); }
  const T = W.trees, tx = [], tz = [], th = []; T.forEachNear(x, z, r, (a, b, h) => { if (Math.hypot(a - x, b - z) < r) { tx.push(r2(a)); tz.push(r2(b)); th.push(h); } });
  return { records, polys, roads, trees: { cell: T.cell, x: tx, z: tz, h: th } };
}
const out = { stashes: Object.fromEntries(STASHES.map(s => [s.id, cut(s.x, s.z, 3.2)])), lines: Object.fromEntries(LINES.map(l => [l.id, Array.from({ length: l.p.length / 3 }, (_, i) => cut(l.p[i * 3] / 10, l.p[i * 3 + 2] / 10, 1))])) };
fs.writeFileSync(OUT, '{"stashes":{\n' + Object.entries(out.stashes).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n},"lines":{\n' + Object.entries(out.lines).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n') + '\n}}\n');
console.log((fs.statSync(OUT).size / 1024).toFixed(0), 'KB'); process.exit(0);
