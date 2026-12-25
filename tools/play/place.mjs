// node tools/play/place.mjs [address of a running copy]: where the small toys of the campus go, written to src/play/places.js
// (npm run play holds it to the rules: tools/play-check.mjs). From the dumped campus (tools/finds/dump.mjs):
//   piles   heaps of leaves on the lawns, by a tree and a path, so that whoever goes along a path has one ahead: [x, z, r] dm
//   rails   edges to slide along: the bike racks and the low walls as they stand: [x0, z0, x1, z1, height] dm, cm; kind
//   slacks  slacklines between two trees of the big lawns: [x0, z0, x1, z1] dm
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { load } from '../finds/campus.mjs';
import { road } from '../finds/reach.mjs';
import { SETTLED } from '../page-prelude.mjs';
import { core, clearOf } from './rules.mjs';
import { PILES as GUS } from '../../src/folk/rules.js';

const OUT = new URL('../../src/play/places.js', import.meta.url), AT = process.argv.slice(2).find(a => /^http/.test(a)) || 'http://localhost:8123/';
const W = load(), hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }, hyp = Math.hypot;
const lines = W.roads.filter(r => r[0] >= 3 && r[0] <= 6 || r[0] === 4).map(r => ({ w: r[1] / 10, p: Array.from({ length: r[2].length / 2 }, (_, i) => [r[2][i * 2] / 10, r[2][i * 2 + 1] / 10]) }));

// ---------------------------------------------------------------- rails
const rails = []; {
  const pip = (x, z, o) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > z) !== (o[j][1] > z) && x < (o[j][0] - o[i][0]) * (z - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) c = !c; return c; };
  const free = (x, z, y, me) => { let ok = true; W.C.near(x, z, (p) => { if (!ok || p === me || p.water) return; const top = p.rec ? p.h : p.stand || p.h; if (top < y + 0.25 || x < p.minx - 0.35 || x > p.maxx + 0.35 || z < p.minz - 0.35 || z > p.maxz + 0.35) return; if (pip(x, z, p.outer) || [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([a, b]) => pip(x + a, z + b, p.outer))) ok = false; }); return ok; };
  const add = (x0, z0, x1, z1, y, kind, me) => {
    const L = hyp(x1 - x0, z1 - z0), n = Math.ceil(L / 0.5); let a = -1, best = null;   // (the longest stretch with nothing standing on it)
    for (let i = 0; i <= n + 1; i++) { const u = i / n, ok = i <= n && free(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, y, me); if (ok && a < 0) a = i; if (!ok && a >= 0) { if (!best || i - 1 - a > best[1] - best[0]) best = [a, i - 1]; a = -1; } }
    if (!best || (best[1] - best[0]) / n * L < 3.4) return; const u = best[0] / n, v = best[1] / n;
    rails.push({ x0: x0 + (x1 - x0) * u, z0: z0 + (z1 - z0) * u, x1: x0 + (x1 - x0) * v, z1: z0 + (z1 - z0) * v, y, kind });
  };
  for (const p of W.C.polys) {
    if (p.rec || p.water || p.removed || p.holes.length) continue; const rack = p.src === 'Bike racks', y = rack ? 0.9 : p.stand; if (!(y >= 0.36 && y <= 1.35)) continue;
    const o = p.outer; let e = 0, el = 0; for (let i = 0; i < o.length; i++) { const b = o[(i + 1) % o.length], l = hyp(b[0] - o[i][0], b[1] - o[i][1]); if (l > el) { el = l; e = i; } } if (el < 3.4) continue;
    const a = o[e], b = o[(e + 1) % o.length], dx = (b[0] - a[0]) / el, dz = (b[1] - a[1]) / el; let lo = 1e9, hi = -1e9, s0 = 1e9, s1 = -1e9; for (const q of o) { const k = (q[0] - a[0]) * -dz + (q[1] - a[1]) * dx, s = (q[0] - a[0]) * dx + (q[1] - a[1]) * dz; lo = Math.min(lo, k); hi = Math.max(hi, k); s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    const line = (k) => add(a[0] + dx * (s0 + 0.15) - dz * k, a[1] + dz * (s0 + 0.15) + dx * k, a[0] + dx * (s1 - 0.15) - dz * k, a[1] + dz * (s1 - 0.15) + dx * k, y, rack ? 1 : 0, p);
    if (rack || hi - lo < 1.1) line((lo + hi) / 2); else if (o.length <= 6) { line(lo + 0.14); line(hi - 0.14); }
  }
  // racks end to end are one long rail
  for (let again = true; again;) { again = false; for (let i = 0; i < rails.length && !again; i++) for (let j = 0; j < rails.length && !again; j++) { if (i === j) continue; const A = rails[i], B = rails[j]; if (A.kind !== B.kind || Math.abs(A.y - B.y) > 0.12) continue;
    const l = hyp(A.x1 - A.x0, A.z1 - A.z0), dx = (A.x1 - A.x0) / l, dz = (A.z1 - A.z0) / l, f = (x, z) => [(x - A.x0) * dx + (z - A.z0) * dz, Math.abs((x - A.x0) * -dz + (z - A.z0) * dx)], [s0, k0] = f(B.x0, B.z0), [s1, k1] = f(B.x1, B.z1); if (k0 > 0.3 || k1 > 0.3) continue; const a = Math.min(s0, s1), b = Math.max(s0, s1); if (a < l - 0.2 || a > l + 2.6) continue;
    A.x1 = A.x0 + dx * b; A.z1 = A.z0 + dz * b; A.y = Math.max(A.y, B.y); rails.splice(j, 1); again = true; } }
  // (two edges of one wall, or two racks side by side, less than 0.8 m apart: the longer one)
  rails.sort((a, b) => hyp(b.x1 - b.x0, b.z1 - b.z0) - hyp(a.x1 - a.x0, a.z1 - a.z0));
  const keep = []; for (const r of rails) { const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2; if (!keep.some(q => { const l = hyp(q.x1 - q.x0, q.z1 - q.z0), dx = (q.x1 - q.x0) / l, dz = (q.z1 - q.z0) / l, s = (mx - q.x0) * dx + (mz - q.z0) * dz; return s > -0.5 && s < l + 0.5 && Math.abs((mx - q.x0) * -dz + (mz - q.z0) * dx) < 0.8; })) keep.push(r); }
  rails.length = 0; rails.push(...keep);
}

// ---------------------------------------------------------------- slacklines: [near x, z, how many]
const T = W.trees, slackAt = [[0, 0, 4], [-3, 480, 3], [12, -470, 2], [330, 60, 1], [-250, 480, 1], [470, 1000, 1], [-60, 330, 1]], want = []; {
  const near = (x, z, r) => { const o = []; T.forEachNear(x, z, r, (tx, tz, th) => { if (hyp(tx - x, tz - z) < r && th > 8) o.push([tx, tz]); }); return o; };
  for (const [cx, cz, n] of slackAt) {
    const c = []; for (const a of near(cx, cz, 105)) for (const b of near(a[0], a[1], 15)) { if (a[0] > b[0] || a === b) continue; const l = hyp(a[0] - b[0], a[1] - b[1]); if (l < 8.5) continue;
      let ok = true; for (let s = 1.2; s < l - 1; s += 0.7) { const x = a[0] + (b[0] - a[0]) * s / l, z = a[1] + (b[1] - a[1]) * s / l; if (road(W, x, z, 0.4) >= 0 || W.C.resolve(x, z, 0.8, 0)[2] || near(x, z, 1.1).some(q => q !== a && q !== b && hyp(q[0] - a[0], q[1] - a[1]) > 0.1 && hyp(q[0] - b[0], q[1] - b[1]) > 0.1)) { ok = false; break; } }
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (ok && clearOf(W, mx, mz, 9)) c.push({ a, b, l, s: hyp(mx - cx, mz - cz) * 0.4 + hash(mx, mz) * 40 }); }
    c.sort((p, q) => p.s - q.s); const got = []; for (const q of c) { if (got.length >= n) break; const m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2]; if (got.every(g => hyp((g.a[0] + g.b[0]) / 2 - m[0], (g.a[1] + g.b[1]) / 2 - m[1]) > 34)) got.push(q); } want.push(...got.map(q => ({ ...q, at: [cx, cz], spare: 0 })));
  }
}

// ---------------------------------------------------------------- piles: candidates beside the paths, near a tree
const cand = []; for (const { w, p } of lines) for (let i = 1; i < p.length; i++) {
  const [ax, az] = p[i - 1], [bx, bz] = p[i], l = hyp(bx - ax, bz - az); if (l < 0.5) continue; const nx = -(bz - az) / l, nz = (bx - ax) / l;
  for (let s = hash(ax, az) * 5; s < l; s += 5) for (const q of [1, -1]) {
    const o = w / 2 + 1.7 + hash(ax + s, bz) * 1.9, x = ax + (bx - ax) * s / l + nx * q * o, z = az + (bz - az) * s / l + nz * q * o, r = 0.95 + hash(z, x) * 0.45;
    if (Math.abs(x) > 1500 || Math.abs(z) > 1700 || W.C.resolve(x, z, r + 0.45, 0)[2] || W.floor(x, z, 0.4, 0.2) > 0.05 || road(W, x, z, r * 0.55) >= 0 || !clearOf(W, x, z, 4.5) || GUS.some(g => hyp(g[0] - x, g[1] - z) < 24)) continue;
    let d = 99; T.forEachNear(x, z, 9, (tx, tz) => { d = Math.min(d, hyp(tx - x, tz - z)); }); if (d < r + 0.7 || d > 8) continue; if (rails.some(R => Math.abs((R.x0 + R.x1) / 2 - x) < 14 && Math.abs((R.z0 + R.z1) / 2 - z) < 14 && hyp(R.x0 - x, R.z0 - z) < 2.5)) continue;
    cand.push({ x, z, r, s: hash(x * 1.7, z * 0.9) + d * 0.02 });
  }
}
console.log('candidates', cand.length, 'rails', rails.length, 'slack', want.length);
// which of them are on grass, as the game has it
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--mute-audio'], protocolTimeout: 300000 }); let grass, sg;
try { const pg = await b.newPage(); await pg.evaluateOnNewDocument(SETTLED); await pg.evaluateOnNewDocument(() => localStorage.setItem('uiuc.mp', '0')); await pg.setRequestInterception(true); pg.on('request', r => /^(http:\/\/localhost|data:|blob:)/.test(r.url()) ? r.continue() : r.abort());
  await pg.goto(AT + '?debug&wx=clear', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  const q = (l) => pg.evaluate((l) => l.map(([x, z]) => game.surface.kind(x, z) === 'grass' ? 1 : 0), l); grass = await q(cand.map(c => [c.x, c.z])); sg = await q(want.map(c => [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2]));
} finally { await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); }
const slacks = want.filter((_, i) => sg[i]); const ok = cand.filter((_, i) => grass[i]).sort((p, q) => p.s - q.s), piles = [];
for (const c of ok) { const gap = core(c.x, c.z) ? 27 : 60; if (piles.every(p => hyp(p.x - c.x, p.z - c.z) > gap) && slacks.every(s => hyp((s.a[0] + s.b[0]) / 2 - c.x, (s.a[1] + s.b[1]) / 2 - c.z) > 9)) piles.push(c); }
const dm = (v) => Math.round(v * 10);
piles.sort((a, b) => a.z - b.z || a.x - b.x); rails.sort((a, b) => a.z0 - b.z0 || a.x0 - b.x0);
fs.writeFileSync(OUT, `// Written by tools/play/place.mjs: do not edit by hand. Heaps of leaves [x, z, radius], edges to slide along
// [x0, z0, x1, z1, height in cm, 1: a bike rack] and slacklines [x0, z0, x1, z1]; decimetres.
export const PILES = ${JSON.stringify(piles.flatMap(p => [dm(p.x), dm(p.z), dm(p.r)]))};
export const RAILS = ${JSON.stringify(rails.flatMap(r => [dm(r.x0), dm(r.z0), dm(r.x1), dm(r.z1), Math.round(r.y * 100), r.kind]))};
export const SLACKS = ${JSON.stringify(slacks.flatMap(s => [dm(s.a[0]), dm(s.a[1]), dm(s.b[0]), dm(s.b[1])]))};
`);
console.log('piles', piles.length, 'in the middle', piles.filter(p => core(p.x, p.z)).length, '| rails', rails.length, 'racks', rails.filter(r => r.kind).length, '| slacklines', slacks.length, '|', (fs.statSync(OUT).size / 1024).toFixed(1), 'KB');
process.exit(0);
