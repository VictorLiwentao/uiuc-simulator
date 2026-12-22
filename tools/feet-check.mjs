// Does what stands on the ground stand on the ground that is drawn? Every parked bike on the map, and at a few places the
// player's shoes, the crowd's and its bikes: how far each tyre or sole lies above or below the highest thing drawn under
// it, found by testing the drawn triangles themselves (not the picture src/footing.js reads its heights from).
//
//   node tools/feet-check.mjs [dir, default dist] [--q high|low] [--only bikes|feet|cars] [--at "x,z,yaw;..."] [--all 1]
// Allowed: 1.5 cm for a parked bike's tyre (up to 6 of the 2800, each with a tyre right on an edge, may be 3 cm off), 2.5 cm for a sole that sinks in (the picture's dots are 12.5 cm wide, so a heel
// right on a path's edge reads a little low); the crowd and its bikes are only counted. --all 1 lists every one that is
// further off, not just the first few. Exit code 0 good, 1 something sinks or floats, 2 could not run.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { ALONE } from './page-prelude.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const dir = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--'))) || 'dist';
const EDGE = 6;
const Q = opt('--q', 'high'), ONLY = opt('--only', ''), ALL = opt('--all', '') === '1';
// where shoes are looked at: a lawn, a path's raised edge, plazas, steps, a kerb, a bridge, a crossing
const AT = opt('--at', '29.1,-550,0;141.2,-719,1.57;-76.9,218.2,-0.01;-775.9,-515.6,3.13;643.4,374.8,-1.5;-48.8,-42.2,-1.59;503.1,1669.2,0;-0.5,123.2,3.14;12,-437,0.45;-422.3,-333.6,2.54')
  .split(';').map(s => s.split(',').map(Number));
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

// ------------------------------------------------------------------ in the page
function tools() {
  const g = window.game, T = g.THREE, HI = 0.4;
  // everything solid that is drawn in one piece: instanced things stand on the ground, they are not it, nor are leaves (a
  // cut-out that leans towards the camera is a pad or a grate)
  const solid = (o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return false;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; return !m.transparent && !(m.alphaTest > 0 && !m.polygonOffset);
  };
  // the mesh on top at a point, by the names above it (0: the lawn)
  const names = ['lawn'], nameOf = (o) => { const n = []; for (let p = o; p && p !== g.scene; p = p.parent) if (p.name) n.unshift(p.name); return n.join(' > ') || o.geometry.type; };
  // (what landmarks/index.js hides because the camera is far off is there all the same)
  const meshes = (root, out = [], cut = new Set((g.landmarks.cull || []).filter(c => c.hidden).map(c => c.m))) => { if (!root.visible && !cut.has(root)) return out; if (solid(root)) out.push(root); for (const k of root.children) meshes(k, out, cut); return out; };
  const GROUND = /^(areas|courts|roads|landmark:)/;
  // The highest drawn surface up to 40 cm over the plane at each point (x, z pairs). The graphics card lifts every corner by
  // the land under it and draws straight on between them, so a long triangle's middle, and the lawn's, lies a little off.
  const TR = g.terrain, land = (x, z) => (TR && TR.k ? TR.warp(x, z) : 0);
  const lawn = (x, z) => {   // (its grid's triangles: ground.js gridH)
    if (!(TR && TR.k)) return 0; const D = TR.dx, fx = (x - TR.x0) / D - 0.5, fz = (z - TR.z0) / D - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j;
    const c = (p, q) => TR.height(TR.x0 + (i + p + 0.5) * D, TR.z0 + (j + q + 0.5) * D), b = c(1, 0), d = c(0, 1), a = c(0, 0), e = c(1, 1);
    return ((u + w <= 1 ? a + (b - a) * u + (d - a) * w : e + (d - e) * (1 - u) + (b - e) * (1 - w)) - TR.height(x, z)) * TR.k;
  };
  const under = (pts, list, H = Float32Array.from({ length: pts.length / 2 }, (_, i) => lawn(pts[i * 2], pts[i * 2 + 1])), who = new Uint16Array(H.length)) => {
    const n = pts.length / 2, grid = new Map(), bb = [1e9, 1e9, -1e9, -1e9], v = new T.Vector3();
    for (let i = 0; i < n; i++) {
      const x = pts[i * 2], z = pts[i * 2 + 1], k = Math.floor(x) * 65536 + Math.floor(z); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(i);
      bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], z); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], z);
    }
    const P = new Float64Array(9), up = new Float64Array(3); let upOk = false;
    const test = (i) => {
      const x = pts[i * 2], z = pts[i * 2 + 1], ax = P[0] - x, az = P[2] - z, bx = P[3] - x, bz = P[5] - z, cx = P[6] - x, cz = P[8] - z;
      const a = bx * cz - bz * cx, b = cx * az - cz * ax, c = ax * bz - az * bx, s = a + b + c; if (Math.abs(s) < 1e-9 || a * s < 0 || b * s < 0 || c * s < 0) return;
      if (!upOk) { upOk = true; for (let k = 0; k < 3; k++) up[k] = P[k * 3 + 1] + land(P[k * 3], P[k * 3 + 2]); }
      const y = (a * up[0] + b * up[1] + c * up[2]) / s - land(x, z); if (y < HI && y > H[i]) { H[i] = y; who[i] = id; }
    }; let id = 0;
    for (const o of list) {
      const geo = o.geometry, p = geo.attributes.position, ix = geo.index, s = geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere); o.updateWorldMatrix(true, false);
      const c = v.copy(s.center).applyMatrix4(o.matrixWorld), r = s.radius * o.matrixWorld.getMaxScaleOnAxis(); if (c.x + r < bb[0] || c.x - r > bb[2] || c.z + r < bb[1] || c.z - r > bb[3]) continue;
      if (!(ix ? ix.array.length : p.array ? p.array.length : p.data.array.length)) { (window.__gone = window.__gone || new Set()).add(nameOf(o)); continue; }
      id = names.length; names.push(nameOf(o));
      const cnt = ix ? ix.count : p.count, a0 = geo.drawRange.start, a1 = Math.min(cnt, a0 + geo.drawRange.count);
      for (let t = a0; t + 2 < a1; t += 3) {
        let lo = 1e9; upOk = false;
        for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, ix ? ix.getX(t + k) : t + k).applyMatrix4(o.matrixWorld); P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z; if (v.y < lo) lo = v.y; }
        if (lo >= HI) continue;
        const x0 = Math.max(bb[0], Math.min(P[0], P[3], P[6])), x1 = Math.min(bb[2], Math.max(P[0], P[3], P[6])), z0 = Math.max(bb[1], Math.min(P[2], P[5], P[8])), z1 = Math.min(bb[3], Math.max(P[2], P[5], P[8]));
        if (x0 > x1 || z0 > z1) continue;
        const i0 = Math.floor(x0), i1 = Math.floor(x1), j0 = Math.floor(z0), j1 = Math.floor(z1);
        if ((i1 - i0 + 1) * (j1 - j0 + 1) > grid.size) { for (let i = 0; i < n; i++) test(i); continue; }
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = grid.get(i * 65536 + j); if (c) for (const q of c) test(q); }
      }
    }
    return H;
  };
  const still = () => g.scene.children.filter(o => GROUND.test(o.name)).flatMap(o => meshes(o));
  const street = () => meshes(g.scene.getObjectByName('street'));
  // stand the player there and let the street's dressing and the picture of the ground catch up, without playing on
  const visit = (x, z) => {
    const P = g.player, F = g.footing, st = g.street; P.pos.set(x, 0, z); g.camera.position.set(x, 2, z);
    if (g.ground.update) g.ground.update(x, z);   // (the lawn's fine grid goes with the camera)
    for (let i = 0; i < 4000; i++) { st.update(0.016, P.pos); if (!st.job && st.center && Math.hypot(st.center[0] - x, st.center[1] - z) <= st.R * 0.28) break; }
    g.landmarks.update(0, g);
    F.t = 0; for (let i = 0; i < 400; i++) { F.update(1, x, z); if (!F.job && !F.sync && F.ok && Math.hypot(F.cx - x, F.cz - z) < 4 && F.street === st.center) break; }
    g.landmarks.update(0, g);
  };
  window.__gc = { under, still, street, visit, names };
}
// every parked bike: { n, off: [x, z, rear gap, front gap], at0: how many would sink in if they stood on the plane }
async function bikes() {
  const g = window.game, C = window.__gc, tick = () => new Promise(r => setTimeout(r)); C.visit(0, 0);
  // (the rack module's, and those that street modules draw themselves: as matrices of the same kind)
  const R = g.bikeRacks.src, O = g.contact.list.bikes, n0 = R.length / 16, n = n0 + O.length / 6, E = new Float32Array(n * 16); E.set(R);
  for (let i = n0, o = 0; i < n; i++, o += 6) E.set([O[o + 3] * O[o + 5], 0, O[o + 4] * O[o + 5], 0, 0, 1, 0, 0, 0, 0, 0, 0, O[o], O[o + 1], O[o + 2], 1], i * 16);
  // six spots each: under either tyre, and 10 cm before and behind it. Right on a kerb or a path's edge a tyre may stand on either side of it
  const M = 6, AT = [[-1, 0], [-1, -0.1], [-1, 0.1], [1, 0], [1, -0.1], [1, 0.1]];
  const pts = new Float32Array(n * 2 * M), of = (i, [s, d], k) => E[i * 16 + 12 + k] + (s * 0.52 + d) * E[i * 16 + k] + (i < n0 ? 0 : 0.16 * (k ? E[i * 16] : -E[i * 16 + 2]));   // (beside those drawn in one piece with their street: they would find themselves)
  for (let i = 0; i < n; i++) for (let m = 0; m < M; m++) { pts[(i * M + m) * 2] = of(i, AT[m], 0); pts[(i * M + m) * 2 + 1] = of(i, AT[m], 2); }
  const what = new Uint16Array(n * M), top = C.under(pts, C.still(), undefined, what), cells = new Map(), W = 40, off = [], gaps = []; await tick();
  for (let i = 0; i < n; i++) { const k = Math.floor(E[i * 16 + 12] / W) + ',' + Math.floor(E[i * 16 + 14] / W); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(i); }
  let at0 = 0, done = 0;
  for (const [k, ids] of cells) {
    const [a, b] = k.split(',').map(Number); C.visit((a + 0.5) * W, (b + 0.5) * W);
    const q = new Float32Array(ids.length * M * 2), h = new Float32Array(ids.length * M), w = new Uint16Array(ids.length * M);
    ids.forEach((i, j) => { for (let m = 0; m < 2 * M; m++) q[j * 2 * M + m] = pts[i * 2 * M + m]; for (let m = 0; m < M; m++) { h[j * M + m] = top[i * M + m]; w[j * M + m] = what[i * M + m]; } });
    C.under(q, C.street(), h, w);
    E.set(R);   // (set on the ground as they came near)
    ids.forEach((i, j) => {
      const y = (s) => E[i * 16 + 13] + s * 0.52 * E[i * 16 + 1], g0 = j * M, gap = (v, o) => { const lo = Math.min(h[o], h[o + 1], h[o + 2]), hi = Math.max(h[o], h[o + 1], h[o + 2]); return v < lo ? v - lo : v > hi ? v - hi : 0; }, r = gap(y(-1), g0), f = gap(y(1), g0 + 3);
      if (Math.max(h[g0], h[g0 + 3]) > 0.015) at0++; gaps.push(Math.abs(r), Math.abs(f)); if (Math.max(Math.abs(r), Math.abs(f)) > 0.015) off.push([...[E[i * 16 + 12], E[i * 16 + 14], r, f, h[g0], h[g0 + 3]].map(v => +v.toFixed(3)), i < n0 ? 'rack' : 'street', C.names[w[g0]], C.names[w[g0 + 3]]]);
    });
    if (++done % 20 === 0) await tick();
  }
  gaps.sort((a, b) => a - b);
  return { n, cells: cells.size, at0, off, mean: +(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(4), worst: +(gaps.at(-1) || 0).toFixed(4), gone: [...(window.__gone || [])] };
}
// every car parked in a lot (car-kit.js): how far its tyres lie above what is drawn there, by 60 m square: [x, z, cars, the
// mean gap, the worst, what they stand on]
async function cars() {
  const g = window.game, C = window.__gc, A = g.contact.list.cars, n = A.length / 6, pts = new Float32Array(n * 8), w = new Uint16Array(n * 4), by = new Map();
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const o = i * 6, a = k < 2 ? 1.35 : -1.35, b = k % 2 ? 0.75 : -0.75; pts[i * 8 + k * 2] = A[o] + A[o + 3] * a - A[o + 4] * b; pts[i * 8 + k * 2 + 1] = A[o + 2] + A[o + 4] * a + A[o + 3] * b; }
  const low = [...Array(n).keys()].filter(i => A[i * 6 + 1] < 0.35), h = C.under(pts, C.still(), undefined, w);   // (not those up on a deck)
  for (const i of low) {
    const y = A[i * 6 + 1], d = [0, 1, 2, 3].map(k => y - h[i * 4 + k]), m = d.reduce((a, b) => a + b, 0) / 4, k = Math.floor(A[i * 6] / 60) + ',' + Math.floor(A[i * 6 + 2] / 60);
    const e = by.get(k) || { x: A[i * 6], z: A[i * 6 + 2], n: 0, sum: 0, worst: 0, on: {} }; if (!by.has(k)) by.set(k, e);
    e.n++; e.sum += m; if (Math.abs(m) > Math.abs(e.worst)) e.worst = m; const t = C.names[w[i * 4]]; e.on[t] = (e.on[t] || 0) + 1;
  }
  return { n: low.length, lots: [...by.values()].map(e => [+e.x.toFixed(0), +e.z.toFixed(0), e.n, +(e.sum / e.n).toFixed(3), +e.worst.toFixed(3), Object.entries(e.on).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => k + ' x' + v).join(' / ')]) };
}
// one place: the player's soles, the crowd's lower sole and its bikes within 25 m, in metres over what is drawn (-: sunk in)
async function feet(x, z, yaw) {
  const g = window.game, sim = window.sim, C = window.__gc, P = g.player; g.state = 'play';
  await sim.tp(x, z, yaw); C.visit(x, z); sim.step(40, 1 / 30);
  const pts = [], who = [], V = g.THREE.Vector3, v = new V(), dims = P.char.footDims || { drop: 0.08, fwd: 0.05 };
  for (const l of P.char.legs) for (const k of [-0.11, 0.11]) { v.set(0, -dims.drop, dims.fwd + k); l.foot.updateWorldMatrix(true, false); v.applyMatrix4(l.foot.matrixWorld); pts.push(v.x, v.z); who.push(['you', v.y]); }
  const tr = g.activities.traffic;
  for (const b of tr.crowd.banks.values ? [...tr.crowd.banks.values()] : tr.crowd.banks) for (const L of b.lods) for (let j = 0; j < L.n; j++) {
    const e = L.mesh.instanceMatrix.array, o = j * 16, A = L.A.array, a = j * 4, F = b.bake.feetAt, ride = b.bake.clips.ride; if (!F || Math.hypot(e[o + 12] - x, e[o + 14] - z) > 25 || (ride && A[a] >= ride.row)) continue;
    const f0 = Math.floor(A[a + 2]), t = A[a + 2] - f0, B = L.B.array, s = [0, 1].map(i => {
      const p = [0, 0, 0]; for (const [M, w] of [[A, 1 - A[a + 3]], [B, A[a + 3]]]) if (w > 0.001) { const f = Math.floor(M[a + 2]), u = M[a + 2] - f; for (let c = 0; c < 3; c++) p[c] += w * ((1 - u) * F[(M[a] + f % M[a + 1]) * 6 + i * 3 + c] + u * F[(M[a] + (f + 1) % M[a + 1]) * 6 + i * 3 + c]); }
      return [e[o] * p[0] + e[o + 8] * p[2] + e[o + 12], e[o + 5] * p[1] + e[o + 13], e[o + 2] * p[0] + e[o + 10] * p[2] + e[o + 14]];
    });
    const m = s[0][1] < s[1][1] ? s[0] : s[1]; pts.push(m[0], m[2]); who.push(['crowd', m[1]]);
  }
  const bk = tr.kinds.bike.m; for (let i = 0; i < bk.count; i++) { const e = bk.instanceMatrix.array, o = i * 16; if (Math.hypot(e[o + 12] - x, e[o + 14] - z) > 25) continue; for (const s of [-0.52, 0.52]) { pts.push(e[o + 12] + e[o + 8] * s, e[o + 14] + e[o + 10] * s); who.push(['bike', e[o + 13]]); } }
  const w = new Uint16Array(pts.length / 2), h = C.under(pts, [...C.still(), ...C.street()], undefined, w), out = {}, odd = out.odd = [];
  who.forEach(([k, y], i) => { const d = +(y - h[i]).toFixed(3); (out[k] = out[k] || []).push(d); if (d < -0.015 || (k === 'you' && d > 0.03)) odd.push(`${k} ${d} at ${pts[i * 2].toFixed(1)}, ${pts[i * 2 + 1].toFixed(1)} on ${C.names[w[i]]} (${h[i].toFixed(3)})`); });
  return out;
}

// ------------------------------------------------------------------ the run
const port = await freePort();
const srv = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, String(port), dir], { stdio: 'ignore' });
let bad = 0, browser;
try {
  await new Promise(r => setTimeout(r, 600));
  browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist'], protocolTimeout: 900000 });
  const page = await browser.newPage(); await page.setViewport({ width: 800, height: 500, deviceScaleFactor: 1 });
  await page.setRequestInterception(true);
  page.on('request', r => (/^https?:\/\/([a-z0-9-]+\.)*(illinoissimulator\.com|cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
  page.on('pageerror', e => console.log('page error:', e.message));
  await page.evaluateOnNewDocument(ALONE);
  await page.goto(`http://localhost:${port}/?debug&snap${ONLY === 'feet' ? '=near' : ''}&keepcpu&q=${Q}&wx=clear&t=13`, { waitUntil: 'load', timeout: 0 });
  await page.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 900000, polling: 500 });
  await page.evaluate(() => { game.hud.startPlay(); game.state = 'play'; }); await page.evaluate(tools);
  if (ONLY === 'cars' || ALL) { const r = await page.evaluate(cars); console.log(`cars in lots: ${r.n}; x, z, cars, mean gap, worst, on what:`); for (const l of r.lots) console.log('  ' + l.join(', ')); }
  if (ONLY !== 'feet' && ONLY !== 'cars') {
    const r = await page.evaluate(bikes), show = ALL ? r.off : r.off.slice(0, 12);
    console.log(`parked bikes (${Q}): ${r.n} in ${r.cells} squares; on the plane itself ${r.at0} would sink in more than 1.5 cm; now ${r.off.length} are off by more (mean ${r.mean} m, worst ${r.worst} m)${r.gone.length ? `; no CPU copy of ${r.gone.join(', ')}` : ''}`);
    for (const o of show) console.log('  x, z, rear gap, front gap, ground under each, whose, on what:', o.join(', ')); if (r.off.length > EDGE || r.worst > 0.03) bad = 1;
  }
  if (ONLY !== 'bikes' && ONLY !== 'cars') for (const [x, z, yaw] of AT) {
    if (ONLY === 'feet') await page.evaluate((x, z) => game.landmarks.buildNear(x, z, 120), x, z);
    const r = await page.evaluate(feet, x, z, yaw || 0), low = (a) => (a && a.length ? Math.min(...a) : null), sunk = (a, by = 0.015) => (a || []).filter(v => v < -by).length;
    console.log(`feet at ${x}, ${z}: you ${JSON.stringify(r.you)}; crowd ${(r.crowd || []).length}, lowest ${low(r.crowd)}, ${sunk(r.crowd)} sunk; bikes ${(r.bike || []).length / 2}, lowest ${low(r.bike)}, ${sunk(r.bike)} wheels sunk`);
    if (r.odd.length) console.log('  ' + (ALL ? r.odd : r.odd.slice(0, 4)).join('\n  '));
    if (sunk(r.you, 0.025)) bad = 1;
  }
} catch (e) { console.error('feet-check could not run:', e.message); bad = 2; } finally { if (browser) await browser.close(); srv.kill(); }
process.exit(bad);
