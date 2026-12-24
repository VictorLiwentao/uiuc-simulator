// node tools/finds/place.mjs [address of a running copy]: hides the 120 squirrel stashes and writes src/finds/stashes.js.
//   1. every place on the dumped campus (dump.mjs) that could hold one, by kind: corners of buildings on the ground (g),
//      the foot of a lone tree (f), low walls and steps (w), roof corners (r), roofs behind a chimney or a stair head (t), closed courtyards (y), and the
//      highest points round about (p)
//   2. scored: how well hidden, how wide the view, how far from doors, people, games and tokens; the best of each part of
//      campus are measured in the running game, so a nest lies on the roof as drawn, and only level, whole places are kept
//   3. chosen: the hand-picked ones first (picks.mjs), then by area (areas.mjs) and by thirds: easy, up on a roof, cunning,
//      25 m apart. An id once given stays with its place: rerunning keeps what is still good (within 3 m)
import fs from 'node:fs';
import { load } from './campus.mjs';
import { AREAS, areaOf } from './areas.mjs';
import { PICKS } from './picks.mjs';
import { measure } from './measure.mjs';
import { clear, stand, walk, road, TRAFFIC } from './reach.mjs';
import { CELL, cellTop, insideRec } from '../../src/solids.js';

const OUT = new URL('../../src/finds/stashes.js', import.meta.url), URL0 = process.argv.slice(2).find(a => /^http/.test(a)) || 'http://localhost:8123/', GAP = 25;
const W = load(), hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ what is round about
const homes = new Set(); {   // small houses people live in: their roofs, walls and yards are left alone
  const area = (o) => { let a = 0; for (let i = 0, j = o.length - 1; i < o.length; j = i++) a += (o[j][0] + o[i][0]) * (o[j][1] - o[i][1]); return Math.abs(a / 2); };
  for (const r of W.records) { r.area = area(r.outer); r.box = r.outer.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]); }
  const D = W.doors.filter(d => d[0] === 'home'); for (const r of W.records) if (r.area < 900 && r.h < 13) { const b = r.box; if (D.some(d => d[1] > b[0] - 2 && d[1] < b[2] + 2 && d[2] > b[1] - 2 && d[2] < b[3] + 2)) homes.add(r); }
}
const grid = (pts, c = 20) => { const m = new Map(); for (const p of pts) { const k = Math.floor(p[0] / c) + ',' + Math.floor(p[1] / c); (m.get(k) || m.set(k, []).get(k)).push(p); } return (x, z, r) => { let b = 1e9; for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) for (const p of m.get(i + ',' + j) || []) b = Math.min(b, Math.hypot(p[0] - x, p[1] - z)); return b; }; };
const doors = grid(W.doors.map(d => [d[1], d[2]])), folk = grid([...W.people, ...W.games.map(g => [g[1], g[2]]), ...W.blocki]), trunks = grid([...W.trees.x.map((x, i) => [x, W.trees.z[i]]), ...W.extra]);
const homeNear = grid([...homes].flatMap(r => { const o = []; r.outer.forEach(([x, z], i) => { const [u, v] = r.outer[(i + 1) % r.outer.length], n = Math.ceil(Math.hypot(u - x, v - z) / 4); for (let k = 0; k < n; k++) o.push([x + (u - x) * k / n, z + (v - z) * k / n]); }); return o; }));
const water = (x, z) => { let w = false; W.C.near(x, z, (p) => { if (p.water && x > p.minx - 0.5 && x < p.maxx + 0.5 && z > p.minz - 0.5 && z < p.maxz + 0.5) w = true; }); return w; };
// how much of the horizon is open from there, 0..1: how far one sees, and from how far the glint is seen
const view = (x, z, y) => { let n = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; let free = 1; for (const d of [6, 14, 26, 44, 70]) if (W.sky.floor(x + Math.cos(a) * d, z + Math.sin(a) * d, 400, 0)[0] > y + 1.2) { free = 0; break; } n += free; } return n / 16; };
// ... and how much of what is within arm's reach is wall: a corner
const walls = (x, z, y, r = 2.6) => { let n = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; for (let d = 0.6; d <= r; d += 0.5) if (W.C.resolve(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.12, y + 1)[2]) { n++; break; } } return n / 16; };

// ------------------------------------------------------------------ 1. the places
const all = []; const add = (kind, x, z, y, score) => { const a = areaOf(x, z); if (a >= 0) all.push({ kind, x: +x.toFixed(2), z: +z.toFixed(2), y, area: a, score: score + hash(x, z) * 0.25 }); };
for (const r of W.records) {
  if (homes.has(r) || r.area < 60) continue; const cx = (r.box[0] + r.box[2]) / 2, cz = (r.box[1] + r.box[3]) / 2; if (areaOf(cx, cz) < 0 && r.area < 4000) continue;
  if (r.hf && r.area > 260) {
    const H = r.hf, T = (i, j) => { const x = i * CELL, z = j * CELL; return insideRec(r, x, z) ? cellTop(r, i, j) : 0; };
    for (let j = H.gz0; j < H.gz0 + H.d; j++) for (let i = H.gx0; i < H.gx0 + H.w; i++) {
      const t = T(i, j); if (t < 3.4) continue; let flat = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = T(i + a, j + b); if (u && Math.abs(u - t) > 0.05 && u < t + 0.5 && u > t - 1) flat = false; } if (!flat) continue;
      let up = 0, off = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; let hi = 0, lo = 0; for (const d of [1.5, 3]) { const u = T(i + Math.round(Math.cos(a) * d / CELL), j + Math.round(Math.sin(a) * d / CELL)); if (u > t + 0.9) hi = 1; if (u < t - 2) lo = 1; } up += hi; off += lo && !hi; }
      const x = i * CELL, z = j * CELL; if (up >= 5 && up < 15) add('t', x, z, t, up / 16 + view(x, z, t) * 0.5); else if (off >= 7 && up < 3) add('r', x, z, t, off / 20 + view(x, z, t) * 0.6);
      if (up === 0 && t > 14 && hash(x, z) < 0.25) { const v = view(x, z, t); if (v > 0.93) add('p', x, z, t, 0.4 + Math.min(1, t / 60) + (t >= r.top - 0.3 ? 0.3 : 0)); }
    }
  }
  // along the foot of the walls, a step out from them
  for (const [ring, hole] of [[r.outer, 0], ...r.holes.map(h => [h, 1])]) ring.forEach(([x0, z0], i) => {
    const [x1, z1] = ring[(i + 1) % ring.length], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.8) return; const nx = (z1 - z0) / l, nz = -(x1 - x0) / l;
    for (const s of l > 3 ? [0.75, l - 0.75] : [l / 2]) for (const q of [1, -1]) {
      const x = x0 + (x1 - x0) * s / l + nx * q * 0.75, z = z0 + (z1 - z0) * s / l + nz * q * 0.75; if (W.C.resolve(x, z, 0.4, 0)[2] || W.floor(x, z, 0.3, 0.2) > 0.05 || W.sky.floor(x, z, 60, 0)[0] > 0) continue;
      const e = walls(x, z, 0); if (e < 0.5) continue; if (TRAFFIC.has(road(W, x, z, -1.5)) || doors(x, z, 20) < 3.5 || trunks(x, z, 20) < 1.5 || homeNear(x, z, 30) < 14 || water(x, z)) continue;
      if (e < 0.93) add(hole ? 'y' : 'g', x, z, 0, e * 1.1 + 0.2 * Math.min(1, doors(x, z, 20) / 20));
    }
  });
}
const wild = new Set(['Arboretum', 'South Farms'].map(n => AREAS.findIndex(a => a.name === n)));
for (const [x, z] of [...W.trees.x.map((x, i) => [x, W.trees.z[i]]), ...W.extra]) {   // at the foot of a tree that stands by itself, where there are more trees than walls
  if (areaOf(x, z) < 0 || trunks(x + 0.01, z, 20) > 1e8) continue; if (W.treesIn(x, z, 9) > (wild.has(areaOf(x, z)) ? 4 : 1)) continue; const a = hash(x, z) * 6.283, px = x + Math.cos(a) * 1.25, pz = z + Math.sin(a) * 1.25;
  if (road(W, px, pz, -1) >= 0 || doors(px, pz, 20) < 6 || trunks(px, pz, 20) < 1.2 || homeNear(px, pz, 30) < 18 || water(px, pz) || !clear(W, px, pz, 0) || W.sky.floor(px, pz, 60, 0)[0] > 0) continue; add('f', px, pz, 0, 0.5 + 0.3 * view(px, pz, 0));
}
for (const p of W.C.polys) {   // low walls, plinths and steps
  if (p.rec || p.water || p.bare || !(p.stand >= 0.42 && p.stand <= 1.7)) continue; const w = p.maxx - p.minx, d = p.maxz - p.minz; if (Math.min(w, d) < 0.6 || Math.max(w, d) > 40) continue;
  const x = w > 2.4 ? p.minx + (hash(p.minx, p.minz) < 0.5 ? 0.7 : w - 0.7) : (p.minx + p.maxx) / 2, z = d > 2.4 ? p.minz + (hash(p.minz, p.minx) < 0.5 ? 0.7 : d - 0.7) : (p.minz + p.maxz) / 2;
  if (TRAFFIC.has(road(W, x, z, -1)) || doors(x, z, 20) < 3 || trunks(x, z, 20) < 1.3 || homeNear(x, z, 30) < 12 || Math.abs(W.floor(x, z, p.stand, 0.1) - p.stand) > 0.02 || !clear(W, x, z, p.stand)) continue;
  add('w', x, z, p.stand, 0.55 + walls(x, z, p.stand) * 0.5);
}
const LEVEL = { f: 0, g: 0, w: 0, r: 1, t: 1, y: 2, p: 2 }; const by = (l, f) => { const m = {}; for (const c of l) m[f(c)] = (m[f(c)] || 0) + 1; return m; };
console.log(all.length, 'places', by(all, c => c.kind)); for (const c of all) if (folk(c.x, c.z, 20) < 9) c.score -= 1;

// ------------------------------------------------------------------ 2. the best of them, measured
all.sort((a, b) => b.score - a.score); const short = []; const tooNear = (l, c, gap) => l.some(o => Math.hypot(o.x - c.x, o.z - c.z) < gap);
const footed = (c) => (LEVEL[c.kind] && c.kind !== 'y' ? Math.abs(W.floor(c.x, c.z, c.y + 0.3, 0.1) - c.y) < 0.2 : c.kind === 'w' || Math.abs(c.y) < 0.2);   // (it holds you on foot as well as in the suit: some landmarks have only one of the two)
const good = (c) => { if (!footed(c)) return false; if (c.kind === 'y' ? walk(W, c.x, c.z, c.y, 26) : LEVEL[c.kind] === 0 && !walk(W, c.x, c.z, c.y, 26)) return false; return !!stand(W, c.x, c.z, c.y); };
for (const c of all.slice()) if (c.kind === 'g' && c.score > 0.5 && W.records.length && !walk(W, c.x, c.z, 0, 26)) c.kind = 'y';   // (shut in without being a hole in one outline)
AREAS.forEach((A, a) => { for (const k of 'fgwrtyp') { const mine = []; for (const c of all) { if (mine.length >= Math.ceil(A.n * (k === 'g' || k === 'w' ? 1.1 : 0.9)) + 2) break; if (c.area !== a || c.kind !== k || tooNear(mine, c, 16) || !good(c)) continue; mine.push(c); } short.push(...mine); } });
const picks = PICKS.map(([name, x, z, y, kind, text, o]) => ({ name, text, x, z, y, kind, area: Math.max(0, areaOf(x, z)), seek: 2.4, ...o, pick: true }));
console.log(short.length, 'to measure', by(short, c => c.kind));
const { default: puppeteer } = await import('puppeteer-core'); const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], protocolTimeout: 600000 }); let M;
try {
  const p = await b.newPage(); await p.evaluateOnNewDocument(SETTLED); await p.evaluateOnNewDocument(() => localStorage.setItem('uiuc.mp', '0')); await p.goto(URL0 + '?debug&wx=clear', { waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  await p.evaluate(async () => { game.hud.startPlay(); await game.landmarks.buildAll(); }); const L = [...picks, ...short]; M = [];
  for (let i = 0; i < L.length; i += 40) M.push(...await measure(p, L.slice(i, i + 40).map(c => ({ x: c.x, z: c.z, top: c.y + (c.over || 2), y: c.y, seek: c.seek || (LEVEL[c.kind] ? 1.5 : 0.45), high: c.high }))));
  L.forEach((c, i) => { c.m = M[i]; });
} finally { await b.close(); }
const level = (c, k = 1) => c.m.y !== null && c.m.hole < 0.02 && c.m.hi - c.m.lo < 0.1 * k && Math.abs(c.m.y - c.y) < 0.6 && c.m.open > (LEVEL[c.kind] ? 0.4 : 0.22);
for (const c of picks) { const ok = level(c, 2.6), s = ok && stand(W, c.m.x, c.m.z, c.m.y); if (!ok || !s) console.log('  pick', c.name, 'no good:', JSON.stringify(c.m), 'wanted', c.y, s ? '' : 'nowhere to stand'); c.ok = ok && !!s; }
const fit = short.filter(c => level(c) && c.m.rim - c.m.y < (c.kind === 't' || c.kind === 'g' ? 1.9 : 0.8)); for (const c of [...picks, ...fit]) { c.x = c.m.x; c.z = c.m.z; c.y = Math.round(c.m.y * 100) / 100; } console.log(fit.length, 'level', by(fit, c => c.kind));

// ------------------------------------------------------------------ 3. the hundred and twenty
let was = []; try { was = (await import(OUT.href)).STASHES || []; } catch { /* the first time */ }
const got = picks.filter(c => c.ok), left = AREAS.map((A, a) => A.n - got.filter(c => c.area === a).length), want = [40, 40, 40 - got.length]; for (const c of got) if (LEVEL[c.kind] < 2) { want[LEVEL[c.kind]]--; want[2]++; }
const used = {}; const pickOne = (a, lv, gap) => { let b = null, bs = -1e9; for (const c of fit) { if (c.in || c.area !== a || (lv !== null && LEVEL[c.kind] !== lv) || tooNear(got, c, gap) || !good(c)) continue; const old = was.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 3 && Math.abs(o.y - c.y) < 1) ? 2 : 0, s = c.score + old - (used[a + c.kind] || 0) * 0.3; if (s > bs) { bs = s; b = c; } } if (b) { b.in = true; got.push(b); left[a]--; want[LEVEL[b.kind]]--; used[a + b.kind] = (used[a + b.kind] || 0) + 1; } return b; };
// round and round the areas, each time what is furthest behind of the three sorts
for (let go = true; go;) { go = false; AREAS.forEach((A, a) => { if (left[a] <= 0) return; const order = [0, 1, 2].sort((p, q) => want[q] - want[p]); for (const lv of order) if (pickOne(a, lv, GAP + 1)) { go = true; return; } }); }
AREAS.forEach((A, a) => { if (left[a]) console.log(`  ${A.name}: ${left[a]} short`); });
// ids: kept where there was one, else the lowest free ones, area by area
const free = new Set(Array.from({ length: 200 }, (_, i) => i + 1)); for (const c of got) { const o = was.find(o => free.has(o.id) && Math.hypot(o.x - c.x, o.z - c.z) < 3 && Math.abs(o.y - c.y) < 1.5); if (o) { c.id = o.id; free.delete(o.id); } }
got.sort((p, q) => p.area - q.area || q.y - p.y); const ids = [...free]; for (const c of got) if (!c.id) c.id = ids.shift(); got.sort((p, q) => p.id - q.id);
console.log(got.length, 'stashes', by(got, c => c.kind), 'by level', by(got, c => LEVEL[c.kind]));
const q = (s) => `'${s.replace(/'/g, "\\'")}'`;
fs.writeFileSync(OUT, `// Written by tools/finds/place.mjs from the campus as drawn: do not edit by hand (hand-picked places: tools/finds/picks.mjs).
export const AREAS = [
${AREAS.map(a => `  { name: ${q(a.name)}, x: ${a.x}, z: ${a.z} },`).join('\n')}
];
// id, area, kind (rules.js), x, y, z in centimetres: where the nest lies
export const STASHES = [
${got.map(c => `${c.id},${c.area},'${c.kind}',${Math.round(c.x * 100)},${Math.round(c.y * 100)},${Math.round(c.z * 100)}`).reduce((l, s) => { if (l[l.length - 1].length + s.length > 150) l.push('  ' + s + ', '); else l[l.length - 1] += s + ', '; return l; }, ['  ']).join('\n')}
].reduce((l, v, i, a) => (i % 6 ? l : [...l, { id: v, area: a[i + 1], kind: a[i + 2], x: a[i + 3] / 100, y: a[i + 4] / 100, z: a[i + 5] / 100 }]), []);
// the ones with a name of their own
export const SIGNATURE = {
${got.filter(c => c.pick).map(c => `  ${c.id}: { name: ${q(c.name)}, text: ${q(c.text)} },`).join('\n')}
};
`); console.log((fs.statSync(OUT).size / 1024).toFixed(1), 'KB'); process.exit(0);
