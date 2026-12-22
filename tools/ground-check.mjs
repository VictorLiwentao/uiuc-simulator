// Ground check: the campus's walks, kerbs, trees and hydrants as the game lays them out, without a browser (~3 s).
//   npm run ground             fails when something is wrong that tools/ground-baseline.json does not know
//   npm run ground -- --write  takes what is there now as the new baseline
// It looks for
//   ends      a walk that stops in the middle of nothing (no walk, paving, drive or building at its end)
//   slivers   a strip of walk under 14 cm wide on its own
//   kerbs     a kerb across another street's asphalt or through its parking lane; a kerb under 2.5 m that joins nothing
//   trees     a trunk on a walk, with no pit
//   hydrants  two within 12 m
// Each is noted by its place, to 2 m, so an old fault that moves a little is not a new one.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

// just enough of a browser for the game's modules to load
const nothing = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : nothing), set: () => true, apply: () => nothing, construct: () => nothing });
const noop = () => {}, G = globalThis;
G.window = G; G.document = nothing; G.matchMedia = () => ({ matches: false, addEventListener: noop }); G.addEventListener = noop;
G.location = { search: '', hash: '', href: 'http://localhost/', hostname: 'localhost', pathname: '/' };
G.localStorage = G.sessionStorage = { getItem: () => null, setItem: noop, removeItem: noop }; G.innerWidth = 1280; G.innerHeight = 720; G.devicePixelRatio = 1; G.screen = { width: 1280, height: 720 };

const at = (p) => fileURLToPath(new URL('../' + p, import.meta.url)), BASE = at('tools/ground-baseline.json');
const ground = await import('../src/ground.js'), { Cells, roadLine, runStrips, loneSliver } = await import('../src/paving.js');
const world = JSON.parse(zlib.gunzipSync(fs.readFileSync(at('data/pack/world.json.gz'))));
ground.addMissingWalks(world); ground.fixKerbParking(world); ground.settleTrees(world);
const walks = ground.walkTiles(world), S = world.street, found = { ends: [], slivers: [], kerbs: [], trees: [], hydrants: [] };
const note = (kind, x, z) => found[kind].push([Math.round(x / 2) * 2, Math.round(z / 2) * 2]);
const holds = (P, x, z, r = 0) => { for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const dx = P[i] - P[j], dz = P[i + 1] - P[j + 1], l = Math.hypot(dx, dz); if (l > 1e-6 && (dx * (z - P[j + 1]) - dz * (x - P[j])) / l < r) return false; } return true; };

const [bx0, bz0, bx1, bz1] = world.bounds.map(v => v / 10);
for (const c of walks.chains) if (!c.drop) for (const e of c.ends) if (!e.on && !e.tail && e.x > bx0 + 5 && e.x < bx1 - 5 && e.z > bz0 + 5 && e.z < bz1 - 5) note('ends', e.x, e.z);
{ const of = new Map(); for (const t of walks.tiles) { let a = of.get(t.g); if (!a) of.set(t.g, a = []); a.push(t.P); }
  for (const a of of.values()) for (const P of a) if (loneSliver(P, a)) note('slivers', P[0], P[1]); }
{ // kerbs: sampled every metre, 8 cm off their road face
  const C = S.curbs, line = new Map(), of = (ri) => line.get(ri) || line.set(ri, roadLine(world, ri)).get(ri), lanes = [], streets = [], ends = [];
  world.roads.forEach((r, ri) => { if (r[0] < 2) { const L = of(ri); for (const P of runStrips(L, 1, 0, L.cum[L.cum.length - 1], -L.hw, L.hw)) streets.push({ P, ri }); } });
  for (let i = 0; i < C.length; i += 5) if (C[i + 4]) { const L = of(C[i]); for (const P of runStrips(L, C[i + 1], C[i + 2] / 10, C[i + 3] / 10, L.hw, L.hw + 2.4)) lanes.push({ P, i }); }
  const sc = new Cells(streets.map(o => o.P), 16), lc = new Cells(lanes.map(o => o.P), 16);
  for (let i = 0; i < C.length; i += 5) {
    const L = of(C[i]), o = L.hw + (C[i + 4] ? 2.4 : 0) + 0.08, a = C[i + 2] / 10, b = C[i + 3] / 10; let bad = null;
    const strips = runStrips(L, C[i + 1], a, b, o - 0.01, o + 0.01);
    for (const P of strips) { const n = Math.max(1, Math.round(Math.hypot(P[2] - P[0], P[3] - P[1])) || 1); for (let k = 0; k < n && !bad; k++) { const t = (k + 0.5) / n, x = P[0] + (P[2] - P[0]) * t, z = P[1] + (P[3] - P[1]) * t; if (sc.at(x, z).some(j => streets[j].ri !== C[i] && holds(streets[j].P, x, z, 0.35)) || lc.at(x, z).some(j => lanes[j].i !== i && holds(lanes[j].P, x, z, 0.35))) bad = [x, z]; } }
    if (bad) note('kerbs', ...bad);
    if (strips.length) { const P = strips[0], Q = strips[strips.length - 1]; ends.push({ i, len: b - a, q: [[P[0], P[1]], [Q[2], Q[3]]] }); }
  }
  const all = ends.flatMap(e => e.q.map(q => [q, e.i]));
  for (const e of ends) if (e.len < 2.45 && !e.q.some(q => all.some(([p, i]) => i !== e.i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 3.6))) note('kerbs', ...e.q[0]);
}
{ const tiles = [...walks.tiles, ...walks.aprons.filter(t => t.s.cls !== 15)], tc = new Cells(tiles.map(t => t.P), 16), pits = new Set(world._pits.map(p => p[0] + ',' + p[1]));
  for (let i = 0; i < world.trees.length; i += 4) { const x = world.trees[i] / 10, z = world.trees[i + 1] / 10; if (!pits.has(x + ',' + z) && tc.at(x, z).some(j => holds(tiles[j].P, x, z, 0.05))) note('trees', x, z); } }
for (let i = 0; i < S.hydrants.length; i += 3) for (let j = 0; j < i; j += 3) if (Math.hypot(S.hydrants[i] - S.hydrants[j], S.hydrants[i + 1] - S.hydrants[j + 1]) < 119) note('hydrants', S.hydrants[i] / 10, S.hydrants[i + 1] / 10);

const order = (a, b) => a[0] - b[0] || a[1] - b[1], count = Object.entries(found).map(([k, v]) => `${v.length} ${k}`).join(', ');
if (process.argv.includes('--write')) {
  fs.writeFileSync(BASE, '{\n' + Object.entries(found).map(([k, v]) => `"${k}": ${JSON.stringify(v.sort(order).flat())}`).join(',\n') + '\n}\n');
  console.log(`ground: wrote the baseline (${count})`); process.exit(0);
}
const known = JSON.parse(fs.readFileSync(BASE, 'utf8')); let fresh = 0;
for (const [k, v] of Object.entries(found)) {
  const old = new Set(), f = known[k] || []; for (let i = 0; i < f.length; i += 2) for (const dx of [-2, 0, 2]) for (const dz of [-2, 0, 2]) old.add(f[i] + dx + ',' + (f[i + 1] + dz));
  const more = v.filter(p => !old.has(p.join())); fresh += more.length;
  if (more.length) console.log(`new ${k} (${more.length}), at x z: ${more.slice(0, 12).map(p => p.join(' ')).join('; ')}${more.length > 12 ? ' …' : ''}`);
}
console.log(`ground: ${count}; ${fresh ? fresh + ' not in the baseline' : 'nothing new'}`);
process.exit(fresh ? 1 : 0);   // (the game's modules leave timers behind)
