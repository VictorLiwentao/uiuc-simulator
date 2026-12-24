// node tools/finds/fly.mjs [part of an id ...]: finds, flies and tunes the lines of floating acorns, writes src/finds/lines.js.
//   suit    round a place every way off a roof (or from the ground) is flown by robots with quick and slow hands, at 30, 60
//           and 120 frames a second; the acorns go where most of them pass, and the way whose acorns the same robots, now
//           going after them, take best is the line. So a line is always where the suit really goes
//   dive    the same off a tower: head down, then wings
//   foot    along the edge of a flat roof and off the end of it
//   bike, board   along a street or a path: straight on, or in a slalom (driven in the real game by lines-ingame.mjs)
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { load } from './campus.mjs';
import { fly } from './robot.mjs';
import { clear, road } from './reach.mjs';
import { CELL, cellTop, insideRec } from '../../src/solids.js';

const OUT = new URL('../../src/finds/lines.js', import.meta.url), BEST = process.argv[2] === '--best' ? process.argv[3] : '', W = BEST || process.argv[2] === '--one' ? load() : null, ONE = process.argv[2] === '--one' ? process.argv[3] : '', only = ONE ? [] : process.argv.slice(2);
// id, name, how, where: suit and dive [x, z, how far round to look, lowest and highest start], the rest a road (its number in
// the map: r, from metre a, over `len`) or a roof edge (x, z, y to start from, look `r` round)
const WANT = [
  { id: 'quad', name: 'Over the Quad', how: 'suit', at: [0, -40, 130, 0, 45] },
  { id: 'green', name: 'Green Street by Air', how: 'suit', at: [-400, -330, 210, 0, 45] },
  { id: 'engine', name: 'Engineering Takes Off', how: 'suit', at: [20, -480, 160, 0, 45] },
  { id: 'goodwin', name: 'Goodwin Gallop', how: 'suit', at: [340, -200, 190, 0, 45] },
  { id: 'south', name: 'Down by the Bell Tower', how: 'suit', at: [60, 480, 190, 0, 45] },
  { id: 'down', name: 'Downtown Downbeat', how: 'suit', at: [-1350, -1000, 260, 0, 45] },
  { id: 'dive', name: 'The Long Way Down', how: 'suit', dive: true, at: [-590, -330, 70, 55, 90] },
  { id: 'florida', name: 'The Florida Avenue Drop', how: 'suit', dive: true, at: [560, 920, 90, 28, 50] },
  { id: 'eaves', name: 'Life on the Edge', how: 'foot', at: [0, -100, 330] },
  { id: 'gutter', name: 'Roof Run', how: 'foot', at: [100, 450, 330] },
  { id: 'crosstown', name: 'Crosstown', how: 'bike', road: [-1300, 2123], a: 60, n: 22, gap: 7.5, sway: 0.5, wave: 60 },
  { id: 'arbor', name: 'The Back Way', how: 'bike', road: [6706, 10267], a: 40, n: 22, gap: 7.5, sway: 0.5, wave: 60 },
  { id: 'slalom', name: 'Quad Slalom', how: 'board', road: [-329, -685], a: 8, n: 17, gap: 6, sway: 2.4, wave: 54 },
  { id: 'gameday', name: 'Stadium Slalom', how: 'board', road: [-6420, 10130], a: 30, n: 20, gap: 6.5, sway: 2.8, wave: 58 },
];
const trials = []; for (const fps of [30, 60, 120]) for (const go of [0.25, 0.35, 0.48]) for (const late of [0, 0.08]) trials.push({ fps, go, late, off: (trials.length % 3 - 1) * 1.2, hop: [4.5, 6, 7.5][(trials.length * 5 >> 1) % 3], run: [4, 7, 10][(trials.length * 5 >> 1) % 3], dive: 0.15 * (trials.length % 3 - 1) });
const QUICK = [0, 3, 8, 10, 13, 17].map(i => trials[i]);
const T = (t, w) => ({ ...t, dive: (w.dive || 0) + t.dive, how: w.dive ? 'dive' : 'swing' });
const at = (p, s, f, dx, dz) => { for (let i = 1; i < p.length; i++) { const a = (p[i - 1][1] - f[0]) * dx + (p[i - 1][3] - f[2]) * dz, b = (p[i][1] - f[0]) * dx + (p[i][3] - f[2]) * dz; if (a <= s && b > s) { const k = (s - a) / (b - a); return [1, 2, 3].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * k); } } return null; };
const arc = (p, s) => { let l = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2], p[i][3] - p[i - 1][3]); if (l + d > s) { const k = (s - l) / d; return [1, 2, 3].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * k); } l += d; } return null; };
// the point most of them pass, every `gap` metres
function common(f, way, runs, gap, N, dive) {
  const l = Math.hypot(way[0][0] - f[0], way[0][1] - f[2]), dx = (way[0][0] - f[0]) / l, dz = (way[0][1] - f[2]) / l, o = [];
  for (let k = 0; k < N; k++) { const q = runs.map(p => (dive ? arc(p, 5 + k * gap) : at(p, 5 + k * gap, f, dx, dz))).filter(Boolean); if (q.length < runs.length * 0.75) break; let best = null, bn = -1; for (const c of q) { let n = 0; for (const e of q) n += Math.max(0, 1 - (Math.hypot(e[0] - c[0], e[2] - c[2]) ** 2 + (e[1] - c[1]) ** 2) / 22); if (n > bn) { bn = n; best = c; } } const w = W.sky.push(best[0], best[2], 0.7, best[1] - 0.6, best[1] + 0.6); if (w) { best[0] = w[0]; best[2] = w[1]; } const u = W.C.resolve(best[0], best[2], 0.6, Math.max(0, best[1] - 0.8)); if (u[2]) { best[0] = u[0]; best[2] = u[1]; } o.push(...best.map(v => +v.toFixed(1))); }
  return o;
}
const test = (f, way, line, w, few) => { const n = line.length / 3, r = (few || trials).map(t => fly(W, { from: f, way, line, ...T(t, w), secs: n * 0.45 + 6 }).got / n).sort((a, b) => a - b); return { min: r[0], low: r[few ? 1 : 3], mean: r.reduce((a, b) => a + b) / r.length }; };
// how well it is followed, and how much of it is in the air (a dive: how deep, but out of it with room to spare): skimming the grass is no way to learn to fly
const worth = (t) => { let up = 0; for (let i = 1; i < t.line.length; i += 3) if (t.line[i] > 3.6) up++; if (t.d) { const y = t.line.filter((v, i) => i % 3 === 1), low = Math.min(...y.slice(0, 10)); return Math.min(0.95, t.mean) * 1.6 + t.min * 0.5 + (y[0] - low) / t.f[1] - Math.max(0, 13 - low) * 0.12; } return Math.min(0.95, t.mean) * 1.6 + t.low * 0.4 + t.min * 0.5 + up / (t.line.length / 3) * 0.35; };

function suit(w) {
  const [cx, cz, R, lo, hi] = w.at, starts = [], N = 17, gaps = w.dive ? [9, 11] : [8.5, 10];
  for (const r of W.records) { if (!r.hf || r.top < Math.max(9, lo)) continue; const H = r.hf; for (let j = 0; j < H.d; j++) for (let i = 0; i < H.w; i++) { const gx = H.gx0 + i, gz = H.gz0 + j, x = gx * CELL, z = gz * CELL; if (Math.hypot(x - cx, z - cz) > R || !insideRec(r, x, z)) continue; const t = cellTop(r, gx, gz); if (t < Math.max(9, lo) || t > hi || Math.abs(W.floor(x, z, t + 0.3, 0.1) - t) > 0.2) continue; let e = 0, f = 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = cellTop(r, gx + a, gz + b); if (u < t - 3) e = 1; else if (Math.abs(u - t) > 1.2) f = 0; } if (e && f && !starts.some(q => Math.hypot(q[0] - x, q[2] - z) < 8)) starts.push([x, t, z]); } }
  if (lo === 0) for (let x = cx - R; x <= cx + R; x += 14) for (let z = cz - R; z <= cz + R; z += 14) if (Math.hypot(x - cx, z - cz) < R && W.sky.floor(x, z, 90, 0)[0] === 0 && clear(W, x, z, 0) && ![0, 1, 2].includes(road(W, x, z))) starts.push([x, 0, z]);
  let all = []; const tryOne = (f, a, d, gap, few) => {
    const dx = Math.cos(a), dz = Math.sin(a), way = [[f[0] + dx * 500, f[2] + dz * 500]], ww = { ...w, dive: d };
    const p = fly(W, { from: f, way, ...T(trials[8], ww), secs: 10 }).path, end = p[p.length - 1]; if (end[0] < (d ? 6 : 8.5) || p.some(q => q[4] === 'wall' || q[4] === 'splat')) return null;
    if (!d) { let sw = 0; p.forEach((q, i) => { if (q[4] === 'swing' && (!i || p[i - 1][4] !== 'swing')) sw++; }); if (sw < 3 || p.filter(q => q[4] === 'glide').length > p.length * 0.12) return null; }
    const line = common(f, way, (few || trials).map(t => fly(W, { from: f, way, ...T(t, ww), secs: 10 }).path), gap, N, !!d); if (line.length < 13 * 3) return null; return { f, a, d, gap, line, way, w: ww, ...test(f, way, line, ww, few) };
  };
  for (const f of starts) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = f[0] + Math.cos(a) * 4, z = f[2] + Math.sin(a) * 4; if (f[1] > 0.5 && W.sky.floor(x, z, f[1] + 5, 0.5)[0] > f[1] - 3) continue; const o = tryOne(f, a, w.dive ? Math.max(0.6, Math.sqrt(f[1] / 32)) : 0, gaps[0], QUICK); if (o) all.push(o); }
  const seen = all.length; all.sort((a, b) => worth(b) - worth(a)); all = all.slice(0, 9);
  const rough = all; all = [];
  for (const o of rough) for (const da of [-0.12, 0, 0.12]) for (const gap of gaps) for (const dd of w.dive ? [-0.35, -0.18, 0, 0.18] : [0]) { const q = tryOne(o.f, o.a + da, w.dive ? o.d + dd : 0, gap); if (q) all.push(q); }
  // ... and once more from the line itself: the acorns moved to where those who went after them passed
  for (const o of all.slice().sort((a, b) => worth(b) - worth(a)).slice(0, 8)) { let c = o; for (let k = 0; k < 3; k++) { const runs = trials.map(t => fly(W, { from: c.f, way: c.way, line: c.line, ...T(t, c.w), secs: 12 }).path), line = common(c.f, c.way, runs, c.gap, N, !!c.d); if (line.length < 13 * 3) break; c = { ...c, line, ...test(c.f, c.way, line, c.w) }; all.push(c); } }
  all.sort((a, b) => worth(b) - worth(a)); const b = all[0]; if (!b) return null;
  if (BEST) { const o = []; for (const c of all) if (o.length < 10 && !o.some(q => q.f === c.f && Math.abs(q.a - c.a) < 0.05)) o.push(c); return o.map(c => ({ p: c.line, from: c.f, dive: c.d || undefined, to: c.way[0] })); } console.error(`  ${w.id}: ${starts.length} starts, ${seen} ways; from ${b.f.map(v => v.toFixed(1))} robots take ${(b.mean * 100).toFixed(0)}% (least ${(b.min * 100).toFixed(0)}%), ${b.line.length / 3} acorns`);
  return { p: b.line, from: b.f, dive: b.d || undefined, to: b.way[0] };
}
// along the longest straight edge of a flat roof about there, a step in from it, then out over the end in a leap
function foot(w, n = 15, gap = 3.6) {
  let best = null; for (const r of W.records) { if (!r.hf || r.top < 9) continue; const b = r.outer; if (Math.hypot(b[0][0] - w.at[0], b[0][1] - w.at[1]) > w.at[2]) continue;
    b.forEach(([x0, z0], i) => { const [x1, z1] = b[(i + 1) % b.length], l = Math.hypot(x1 - x0, z1 - z0); if (l < 40) return; const dx = (x1 - x0) / l, dz = (z1 - z0) / l;
      for (const s of [1, -1]) for (const dir of [1, -1]) for (const inset of [1.3, 1.9, 2.6]) { const nx = -dz * s * inset, nz = dx * s * inset, ex = dir > 0 ? x1 : x0, ez = dir > 0 ? z1 : z0, y = W.sky.floor(ex - dx * dir * 3 + nx, ez - dz * dir * 3 + nz, 90, 0)[0]; if (y < 9 || y > 34) continue;
        let len = 0; for (let d = 1; d < l; d += 0.75) { const x = ex - dx * dir * d + nx, z = ez - dz * dir * d + nz; if (Math.abs(W.floor(x, z, y + 0.4, 0.1) - y) > 0.12 || Math.abs(W.sky.floor(x, z, y + 0.4, 0.1)[0] - y) > 0.12 || W.sky.push(x, z, 0.45, y + 0.4, y + 1.6) || W.C.resolve(x, z, 0.4, y + 0.3)[2]) break; len = d; }
        const drop = W.sky.floor(ex + dx * dir * 5 + nx, ez + dz * dir * 5 + nz, y, 0)[0]; if (len < (n - 3) * gap || drop > y - 5) continue; const sc = -Math.abs(y - 18) * 0.05 - inset * 0.1 - Math.hypot(ex - w.at[0], ez - w.at[1]) / 400; if (!best || sc > best.sc) best = { sc, ex, ez, dx: dx * dir, dz: dz * dir, nx, nz, y, name: r.name }; }
    }); }
  if (!best) return null; const p = [], { ex, ez, dx, dz, nx, nz, y } = best; for (let k = 0; k < n; k++) { const s = -(n - 4) * gap - 1.2 + k * gap, u = Math.max(0, s + 0.6) / 11, h = s > -0.6 ? 11 * u - 12.5 * u * u : 0; p.push(+(ex + dx * s + nx).toFixed(1), +(y + 1 + Math.max(h, -3)).toFixed(1), +(ez + dz * s + nz).toFixed(1)); }
  console.error(`  ${w.id}: ${best.name || 'a roof'} at ${y.toFixed(1)} m`); return { p, from: [p[0] - dx * 3, y, p[2] - dz * 3] };
}
function street(w) {
  let r = null, rd = 1e9; for (const q of W.roads) { if (w.how === 'bike' ? q[0] !== 5 : ![3, 4].includes(q[0])) continue; const d = Math.hypot(q[2][0] - w.road[0], q[2][1] - w.road[1]); if (d < rd) { rd = d; r = q; } } const P = []; for (let i = 0; i < r[2].length; i += 2) P.push([r[2][i] / 10, r[2][i + 1] / 10]);
  const go = (s) => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l) { const k = s / l, dx = (P[i][0] - P[i - 1][0]) / l, dz = (P[i][1] - P[i - 1][1]) / l; return [P[i - 1][0] + dx * s, P[i - 1][1] + dz * s, -dz, dx]; } s -= l; } return null; };
  let total = 0; for (let i = 1; i < P.length; i++) total += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); let best = null;
  for (let a = w.a; a + w.n * w.gap < total - 4; a += 5) { const p = []; let bad = 0; for (let k = 0; k < w.n; k++) { const s = a + k * w.gap, [x, z, nx, nz] = go(s), o = Math.sin((s - a) / w.wave * Math.PI * 2) * w.sway, X = x + nx * o, Z = z + nz * o; p.push(+X.toFixed(1), 1, +Z.toFixed(1)); for (const e of [0, 0.5]) { const [x2, z2, n2, m2] = go(s + e * w.gap), o2 = Math.sin((s + e * w.gap - a) / w.wave * Math.PI * 2) * w.sway; if (W.C.resolve(x2 + n2 * o2, z2 + m2 * o2, 0.7, 0)[2]) bad++; } if (e0(X, Z)) bad += 0.5; } if (!best || bad < best.bad - 0.01) best = { bad, a, p }; if (!bad) break; }
  const [x, z] = go(Math.max(0, best.a - 9)); console.error(`  ${w.id}: from metre ${best.a} of ${total.toFixed(0)}, ${best.bad} in the way`); return { p: best.p, from: [x, 0, z] };
}
const e0 = (x, z) => W.treesIn(x, z, 1.4) > 0;

// each line is looked for by a process of its own, six at a time
if (BEST) { const w = WANT.find(w => w.id === BEST); console.log(JSON.stringify(suit(w).map(l => ({ id: w.id, name: w.name, how: w.how, dive: l.dive && +l.dive.toFixed(2), from: l.from.map(v => +v.toFixed(2)), to: l.to.map(v => Math.round(v)), p: l.p.map(v => Math.round(v * 10)) })))); process.exit(0); }
if (ONE) { const w = WANT.find(w => w.id === ONE), l = w.how === 'suit' ? suit(w) : w.how === 'foot' ? foot(w) : street(w); fs.writeSync(1, JSON.stringify(l)); process.exit(0); }
const { LINES: was } = await import(OUT.href), done = new Array(WANT.length), todo = WANT.map((w, i) => i);
await Promise.all(Array.from({ length: 6 }, async () => { for (let i; (i = todo.shift()) !== undefined;) {
  const w = WANT[i], old = was.find(l => l.id === w.id); if (only.length && old && !only.some(o => w.id.includes(o))) { done[i] = old; continue; }
  const l = JSON.parse(await new Promise(r => { let t = ''; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', w.id], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', d => { t += d; }); c.on('close', () => r(t || 'null')); })); if (!l) { console.log(`  ${w.id}: NOTHING`); done[i] = old; continue; }
  done[i] = { id: w.id, name: w.name, how: w.how, dive: l.dive && +l.dive.toFixed(2), from: l.from.map(v => +v.toFixed(2)), to: l.to && l.to.map(v => Math.round(v)), p: l.p.map(v => Math.round(v * 10)) };
} }));
const q = (s) => `'${s.replace(/'/g, "\\'")}'`;
fs.writeFileSync(OUT, `// Written by tools/finds/fly.mjs: do not edit by hand. The lines of floating acorns: how you follow one (suit, foot, bike,
// board), where the robots set off (from; to: the way they face; dive: s head down first), and its acorns x, y, z in decimetres.
export const LINES = [
${done.filter(Boolean).map(l => `  { id: ${q(l.id)}, name: ${q(l.name)}, how: ${q(l.how)},${l.dive ? ` dive: ${l.dive},` : ''} from: [${l.from}],${l.to ? ` to: [${l.to}],` : ''}\n    p: [${l.p}] },`).join('\n')}
];
`); console.log(done.filter(Boolean).length, 'lines,', (fs.statSync(OUT).size / 1024).toFixed(1), 'KB'); process.exit(0);
