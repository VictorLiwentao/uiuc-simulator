// What is underfoot: street, footpath, paved area, lawn or snow. Used for footstep sounds and the "sit on the lawn" prompt,
// and how high the drawn ground is there, so wheels and shoes rest on it instead of sinking in.
import { U } from './env.js';
import { gridH } from './ground.js';
import { ROAD_LIFT } from './layers.js';

// Raised strips drawn over the flat map that are not road ribbons (kerbs, bridge decks), registered as they are built.
const RAISED = new Map(), RC = 8;
export function raisedStrip(ax, az, bx, bz, hw, h) {
  const s = [ax, az, bx, bz, hw, h];
  const x0 = Math.floor((Math.min(ax, bx) - hw) / RC), x1 = Math.floor((Math.max(ax, bx) + hw) / RC);
  const z0 = Math.floor((Math.min(az, bz) - hw) / RC), z1 = Math.floor((Math.max(az, bz) + hw) / RC);
  if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) return;
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const k = i * 65536 + j; let c = RAISED.get(k); if (!c) RAISED.set(k, c = []); c.push(s);
  }
}
const segD2 = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
  const ex = x - ax - dx * t, ez = z - az - dz * t; return ex * ex + ez * ez;
};
// the highest of them at (x, z), or -9 where there is none
function raisedAt(x, z) {
  let h = -9; const c = RAISED.get(Math.floor(x / RC) * 65536 + Math.floor(z / RC));
  if (c) for (const s of c) if (s[5] > h && segD2(x, z, s[0], s[1], s[2], s[3]) <= s[4] * s[4]) h = s[5];
  return h;
}
const TALL = 0.3, STEPS_AT = new Float64Array(5);   // (from here up footing.js no longer sees it: its HI)

// The map's streets and walks in a 16 m grid, made once per world: whoever asks first pays (kit.js, while landmarks are
// built; Surface). Six numbers per segment in one typed array, each with its half width and class; the grid's cells
// (integer keys) list segment numbers (a small array per segment and a string per cell cost ~10 MB)
const C = 16, cellKey = (cx, cz) => (cx + 4096) * 8192 + cz + 4096;
export function roadIndex(W) {
  if (W._roadIndex) return W._roadIndex;
  const segs = [], grid = new Map();
  for (const [cls, wdm, f] of W.roads) {
    const hw = wdm / 20 + 0.2;
    for (let i = 2; i < f.length; i += 2) {
      const ax = f[i - 2] / 10, az = f[i - 1] / 10, bx = f[i] / 10, bz = f[i + 1] / 10, id = segs.length / 6;
      segs.push(ax, az, bx, bz, hw, cls);
      const x0 = Math.floor((Math.min(ax, bx) - hw) / C), x1 = Math.floor((Math.max(ax, bx) + hw) / C);
      const z0 = Math.floor((Math.min(az, bz) - hw) / C), z1 = Math.floor((Math.max(az, bz) + hw) / C);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = cellKey(x, z); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(id); }
    }
  }
  return (W._roadIndex = { segs: Float64Array.from(segs), grid });
}
// the numbers of the segments that may be under (x, z)
export const segsNear = ({ grid }, x, z) => grid.get(cellKey(Math.floor(x / C), Math.floor(z / C)));
// class of the road or path under (x, z), or -1 (inset: metres in from a generous 0.2 m margin)
export function roadAt(R, x, z, inset = 0) {
  const S = R.segs, ids = segsNear(R, x, z); if (!ids) return -1;
  let best = -1, bd = 1e9;
  for (let n = 0; n < ids.length; n++) {
    const o = ids[n] * 6, ax = S[o], az = S[o + 1], bx = S[o + 2], bz = S[o + 3], hw = S[o + 4], cls = S[o + 5];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - hw + inset;
    if (d < 0 && d < bd) { bd = d; best = cls; }
  }
  return best;
}

export class Surface {
  constructor(game) {
    const W = game.world; this.index = roadIndex(W);
    this.plazas = W.areas.filter(a => a[0] === 'plaza').map(a => { const f = a[1].map(v => v / 10), xs = f.filter((v, i) => !(i & 1)), zs = f.filter((v, i) => i & 1); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), f]; });
    // land cover from the ground canvas, downsampled once: one byte per texel, 1 where lawn (green dominant)
    const src = game.ground.canvas, N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N;
    cv.getContext('2d').drawImage(src, 0, 0, N, N);
    const px = cv.getContext('2d').getImageData(0, 0, N, N).data, land = new Uint8Array(N * N);
    for (let i = 0, j = 0; j < land.length; i += 4, j++) land[j] = px[i + 1] > px[i] + 8 && px[i + 1] > px[i + 2] + 8 ? 1 : 0;
    this.land = land; this.N = N; cv.width = cv.height = 1;
    const [x0, z0, x1, z1] = W.bounds.map(v => v / 10); this.b = [x0, z0, x1 - x0, z1 - z0];
    this.T = game.terrain || null; this.footing = null;   // (main.js)
  }
  // How far the drawn ground sits above the flat gameplay plane at (x, z). Around the player footing.js has it from the
  // picture itself, paving and all; further off, and until its first look, it is worked out: road and path ribbons float
  // a few cm up (ground.js ROAD_LIFT), kerbs and bridge decks more, and on real terrain the ground grid's triangles fold
  // between their samples, so the lawn sits a few cm above or below the bilinear height that props (and the player) are
  // warped by.
  height(x, z) {
    const f = this.footing ? this.footing.at(x, z) : NaN; if (f !== f) return this.guess(x, z);
    const s = raisedAt(x, z); return s > TALL && s > f ? s : f;
  }
  // ... for a body walking along (fx, fz): both feet's ground, and a ramp up and down a step (footing.js)
  stand(x, z, fx, fz) {
    const f = this.footing ? this.footing.walk(x, z, fx, fz) : NaN; if (f !== f) return this.guess(x, z);
    // a flight of steps higher than the picture reaches: the same ramp, over the heights its builder gave
    let tall = false; const h = STEPS_AT;
    for (let i = 0; i < 5; i++) { const t = (i - 2) * 0.2, s = raisedAt(x + t * fx, z + t * fz); if (s > TALL) tall = true; h[i] = s; }
    if (!tall) return f;
    for (let i = 0; i < 5; i++) { const t = (i - 2) * 0.2, q = this.height(x + t * fx, z + t * fz); if (q > h[i]) h[i] = q; }
    const up = h[2] + 0.25; for (let i = 0; i < 5; i++) if (h[i] > up) h[i] = h[2];   // (a wall's top beside the steps is no step)
    const m = Math.max(h[2], h[1]), n = Math.max(h[2], h[3]);
    return (Math.max(h[0], m) + Math.max(m, h[3]) + Math.max(n, h[4])) / 3;
  }
  // halfway up a flight of steps
  steps(x, z) { const at = (x, z) => Math.max(0, raisedAt(x, z)), h = at(x, z); for (let k = 0; k < 4; k++) if (Math.abs(at(x + (k - 1) % 2 * 0.55, z + (k - 2) % 2 * 0.55) - h) > 0.08) return true; return false; }
  guess(x, z) {
    const T = this.T, g = T && T.k ? (gridH(T, x, z) - T.height(x, z)) * T.k : 0;
    let h = g;
    const r = this.road(x, z, 0.2);
    if (r >= 0 && r < ROAD_LIFT.length) h = Math.max(h, (r > 2 && r < 8 && this.plaza(x, z) ? 0.02 : ROAD_LIFT[r]) + Math.max(0, g));
    return Math.max(h, raisedAt(x, z));
  }
  // on one of the map's plazas (walks stop at their edge: ground.js walkTiles)
  plaza(x, z) {
    for (const [x0, z0, x1, z1, f] of this.plazas) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue; let c = false;
      for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] > z) !== (f[j + 1] > z) && x < (f[j] - f[i]) * (z - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) c = !c;
      if (c) return true;
    }
    return false;
  }
  road(x, z, inset = 0) { return roadAt(this.index, x, z, inset); }
  lawn(x, z) {
    const u = (x - this.b[0]) / this.b[2], v = (z - this.b[1]) / this.b[3];
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    return this.land[Math.floor(v * this.N) * this.N + Math.floor(u * this.N)] === 1;
  }
  // 'snow' | 'street' | 'path' | 'grass' | 'paved'
  kind(x, z) {
    const r = this.road(x, z);
    if (U.uSnow.value > 0.5 && (r < 0 || r > 2)) return 'snow';
    if (r >= 0) return r <= 2 || r === 5 || r === 8 ? 'street' : r === 7 ? 'grass' : 'path';
    return this.lawn(x, z) ? 'grass' : 'paved';
  }
}
