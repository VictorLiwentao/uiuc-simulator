// node tools/cardinals/route.mjs [id ...]: finds the ways the cardinals lead you, writes src/cardinals/routes.js.
// For each landmark (WANT) robots fly the real suit to its roof from every side, straight or round a bend. A flight that went
// well becomes the way itself, so a cardinal only ever flies where the suit has been; then robots with quick and slow hands
// follow the bird along it by the game's own rules, and the way they follow best wins. Needs the dumped campus
// (tools/finds/dump.mjs, FINDS_CAMPUS). Each landmark is a process of its own.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { load } from '../finds/campus.mjs';
import { clear, road } from '../finds/reach.mjs';
import { Chase, along, track } from '../../src/cardinals/rules.js';
import { play, chase, useAlong, HANDS } from './robot.mjs';
useAlong(along);
const OUT = new URL('../../src/cardinals/routes.js', import.meta.url);
// id, the bird's name, the landmark (as the map has it), how far out it may live; near: it lives about here
export const WANT = [
  { id: 'altgeld', bird: 'Chime', place: 'Altgeld Hall', far: [301, 396] },
  { id: 'union', bird: 'Booth', place: 'Illini Union', far: [316, 428] },
  { id: 'foellinger', bird: 'Encore', place: 'Foellinger Auditorium', far: [346, 459] },
  { id: 'library', bird: 'Shush', place: 'Main Library', far: [346, 459] },
  { id: 'grainger', bird: 'All-Nighter', place: 'Grainger Engineering Library', far: [361, 475] },
  { id: 'siebel', bird: 'Semicolon', place: 'Siebel Center for Computer Science', far: [361, 491] },
  { id: 'beckman', bird: 'Photon', place: 'Beckman Institute', far: [361, 491] },
  { id: 'krannert', bird: 'Vibrato', place: 'Krannert Center for the Performing Arts', far: [361, 491] },
  { id: 'bif', bird: 'Ledger', place: 'Business Instructional Facility', far: [361, 491] },
  { id: 'stadium', bird: 'Kickoff', place: 'Memorial Stadium', wide: 130, far: [391, 523] },
];
if (process.argv[2] === '--one') { const w = WANT.find(q => q.id === process.argv[3]); fs.writeSync(1, JSON.stringify(find(load(), w))); process.exit(0); }
function find(W, w) {
  const pl = W.places.find(p => p.name === w.place); if (!pl) { console.error(w.id, 'no such place'); return null; }
  let recs = W.records.filter(r => r.hf && r.name === w.place); if (!recs.length) recs = W.records.filter(r => r.hf && r.top > 7 && r.outer.some(q => Math.hypot(q[0] - pl.x, q[1] - pl.z) < (w.wide || 70))).sort((a, b) => b.top - a.top).slice(0, 1);   // (drawn without a name: the tallest there)
  // where it may sit: flat bits of the roof, spread over it, the high ones first
  const f = (x, z) => W.sky.floor(x, z, 200, 0)[0], spots = []; for (const r of recs) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of r.outer) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) { const y = f(x, z); if (y < 7 || y > 60) continue; let ok = 0; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; if (Math.abs(f(x + Math.cos(a) * 1.8, z + Math.sin(a) * 1.8) - y) < 0.5) ok++; } if (ok >= 7) spots.push([x, y, z]); } }
  if (!spots.length) { console.error(w.id, 'no flat roof', recs.length); return null; }
  spots.sort((a, b) => b[1] - a[1]); const top = spots.slice(0, Math.max(12, spots.length * 0.4 | 0)), roosts = [top[0]]; while (roosts.length < 6) { let b = null, bd = 0; for (const s of top) { const d = Math.min(...roosts.map(r => Math.hypot(r[0] - s[0], r[2] - s[2]))); if (d > bd) { bd = d; b = s; } } if (!b || bd < 6) break; roosts.push(b); }
  let all = [];
  for (const R of roosts) for (let k = 0; k < 48; k++) for (const D of [w.far[0], (w.far[0] + w.far[1]) / 2, w.far[1]]) for (const bend of [0, 60, -60, 120, -120]) {
    const a = k / 48 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), sx = R[0] - dx * D, sz = R[2] - dz * D, mx = R[0] - dx * D * 0.5 - dz * bend, mz = R[2] - dz * D * 0.5 + dx * bend;
    if (W.sky.floor(sx, sz, 90, 0)[0] !== 0 || !clear(W, sx, sz, 0) || [0, 1, 2, 3].includes(road(W, sx, sz)) || W.treesIn(sx, sz, 2.2)) continue;
    const way = bend ? [[mx, mz], [R[0], R[2]]] : [[R[0], R[2]]]; let i = 0; const near = (x, y, z) => Math.hypot(x - R[0], z - R[2]) < 24; const aim = (x, y, z) => { if (i < way.length - 1 && Math.hypot(way[i][0] - x, way[i][1] - z) < 25) i++; return near(x, y, z) ? null : way[i]; };
    const r = play(W, { from: [sx, 0, sz], aim, secs: 45, go: 0.35, stopOnWall: true }); if (r.end !== 'there' || r.swings < 7) continue;
    const p = r.path, cut = p.findIndex(q => q[4] !== 'ground'), fl = p.slice(cut + 4); if (fl.some(q => q[4] === 'ground' || q[4] === 'land' || q[4] === 'splat')) continue;
    // the way: that flight, a point every 5 m or so, from the ground where it began and up to the roof at the end
    const P = [[sx + (fl[0][1] - sx) * 0.5, 0.35, sz + (fl[0][3] - sz) * 0.5]]; let L = P[0]; for (const q of fl) { const d = Math.hypot(q[1] - L[0], q[2] - L[1], q[3] - L[2]); if (d > 5) { L = [q[1], Math.max(1.6, q[2]), q[3]]; P.push(L); } }
    const e = P[P.length - 1], h = Math.max(e[1], R[1] + 2.5); P.push([(e[0] + R[0]) / 2, Math.max(h, (e[1] + R[1]) / 2 + 2.5), (e[2] + R[2]) / 2], [R[0], R[1] + 0.05, R[2]]);
    if (P.some(q => W.sky.blockAt(q[0], q[2], q[1]) && q !== P[P.length - 1])) continue;
    const o = { from: [sx, 0, sz], p: P.flat().map(v => Math.round(v * 10)), roost: R.map(v => Math.round(v * 10)) }; o.from = o.from.map(v => Math.round(v * 10));
    // through how many tree crowns it goes: a screen full of branches is no way to follow a bird
    let wood = 0; for (const q of P) W.trees.forEachNear(q[0], q[2], 4, (tx, tz, h, i) => { if (Math.hypot(tx - q[0], tz - q[2]) < 3.6 && q[1] < (W.trees.h[i ?? 0] || 12) + 1 && q[1] > 2.5) wood++; }); wood /= P.length;
    const hi = P.filter(q => q[1] > 4.5).length / P.length, one = chase(W, Chase, o, HANDS[8]); if (!one.caught) continue; all.push({ o, hi, wood, bend, D, k, s: one.got / one.of - wood * 2.2 + hi * 0.35 - one.waits * 0.15 - Math.max(0, one.t - 45) * 0.015 });
  }
  const seen = all.length; all.sort((a, b) => b.s - a.s); all = all.slice(0, 24);
  for (const c of all) { const T = HANDS.map(h => chase(W, Chase, c.o, h)), m = (g) => T.reduce((a, t) => a + g(t), 0) / T.length; c.ok = m(t => +t.caught); c.got = m(t => t.got / t.of); c.t = m(t => t.t); c.waits = m(t => t.waits); c.s = c.ok * 2 + c.got - c.wood * 2.2 + c.hi * 0.4 - c.waits * 0.1 - Math.max(0, c.t - 45) * 0.02; }
  all.sort((a, b) => b.s - a.s); const b = all[0]; if (!b) { console.error(w.id, 'nothing of', roosts.length, 'roosts'); return null; }
  console.error(`${w.id.padEnd(11)} ${String(seen).padStart(4)} ways  caught ${(b.ok * 100).toFixed(0)}%  feathers ${(b.got * 100).toFixed(0)}% of ${new Chase(b.o).F.length}  ${b.t.toFixed(0)} s  waits ${b.waits.toFixed(1)}  trees ${(b.wood * 100).toFixed(0)}%  ${track(b.o.p).len.toFixed(0)} m, roof ${(b.o.roost[1] / 10).toFixed(0)} m`);
  return b.o;
}
let was = []; try { was = (await import(OUT.href)).ROUTES; } catch { /* the first time */ }
const only = process.argv.slice(2), done = [], todo = WANT.map((w, i) => i);
await Promise.all(Array.from({ length: 6 }, async () => { for (let i; (i = todo.shift()) !== undefined;) {
  const w = WANT[i], old = was.find(r => r.id === w.id); if (only.length && !only.includes(w.id)) { if (old) done[i] = old; continue; }
  const o = JSON.parse(await new Promise(r => { let t = ''; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', w.id], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', d => { t += d; }); c.on('close', () => r(t || 'null')); }));
  if (o) done[i] = { id: w.id, bird: w.bird, place: w.place, ...o };
} }));
const q = (s) => `'${s.replace(/'/g, "\\'")}'`;
fs.writeFileSync(OUT, `// Written by tools/cardinals/route.mjs: do not edit by hand. Where each cardinal lives, the way it leads you (flown by the
// real suit), and the roof it ends on. All in decimetres: from [x, y, z] (where the robots set off), p x, y, z, ..., roost.
export const ROUTES = [
${done.filter(Boolean).map(r => `  { id: ${q(r.id)}, bird: ${q(r.bird)}, place: ${q(r.place)}, from: [${r.from}], roost: [${r.roost}],\n    p: [${r.p}] },`).join('\n')}
];
`); console.log(done.filter(Boolean).length, 'of', WANT.length, 'ways,', (fs.statSync(OUT).size / 1024).toFixed(1), 'KB'); process.exit(0);
