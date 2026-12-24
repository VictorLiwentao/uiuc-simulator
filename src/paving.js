// Every walk of the map as one flat jigsaw: footways, steps, gravel and bike paths, and the concrete landings at the
// ends of crossings. The map only gives centre lines, which cross, meet at any angle and run on into each other. Drawn
// one ribbon per line they lay on top of one another: joints zigzagged through each other, dark edge bands ran across
// the middle of a junction, square ends stuck out over asphalt and lawn, and round bald spots in the grass went with
// ends that were drawn square. Here each stretch is a convex tile, and where two overlap only the one that comes first
// keeps the ground: streets, plazas and shop pavements before any walk, then a walk that goes through before one that
// ends on it, then the wider kind and the longer. So nothing is drawn twice, and a junction has no seam but a joint.
// Pure map work (no scene, no terrain): ground.js draws the tiles, grass.js keeps the lawn off them, surface.js reads
// where a walk really is, and tools/ground-check.mjs counts what is still wrong.
import { triangulate } from './triangulate.js';
import { ring } from './ring.js';

const LAP = 0.02;              // a tile runs this far (m) under the edge that cuts it, so no hairline of lawn shows between
const FLOW = Math.cos(1.05);   // two ways that meet at a junction are one walk if it turns less than 60 degrees there
// who keeps the ground where two walks cross: pedestrian street, a street's cycle track, footway and steps, bike path, gravel
const FIRST = { 3: 0, 5: 1, 4: 2, 6: 2, 12: 3, 7: 4 };

// ---------------------------------------------------------------- convex polygons, flat [x, z, ...], counter-clockwise
export const area = (P) => { let s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1]; return s / 2; };
// the part on the near side of the line nx x + nz z = d (null: none)
function clip(P, nx, nz, d) {
  const out = []; let px = P[P.length - 2], pz = P[P.length - 1], pv = nx * px + nz * pz - d; if (Math.abs(pv) < 1e-4) pv = 0;
  for (let i = 0; i < P.length; i += 2) {
    const x = P[i], z = P[i + 1]; let v = nx * x + nz * z - d; if (Math.abs(v) < 1e-4) v = 0;
    if ((v > 0 && pv < 0) || (v < 0 && pv > 0)) { const f = pv / (pv - v); out.push(px + (x - px) * f, pz + (z - pz) * f); }
    if (v <= 0) out.push(x, z);
    px = x; pz = z; pv = v;
  }
  return out.length >= 6 ? out : null;
}
// its edges as outward lines [nx, nz, d, ...]
const edges = (P) => {
  const E = [];
  for (let i = 0; i < P.length; i += 2) {
    const j = i + 2 < P.length ? i + 2 : 0, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], l = Math.hypot(dx, dz); if (l < 1e-5) continue;
    E.push(dz / l, -dx / l, (P[i] * dz - P[i + 1] * dx) / l);
  }
  return E;
};
// P without Q (edges E), as convex pieces added to out
function subtract(P, E, out, lap = LAP) {
  let cur = P; const bits = [];
  for (let e = 0; e < E.length; e += 3) {
    const nx = E[e], nz = E[e + 1], d = E[e + 2] - lap, far = clip(cur, -nx, -nz, -d);
    if (far && area(far) > 2e-3) bits.push(far);
    cur = clip(cur, nx, nz, d); if (!cur) { out.push(P); return; }
  }
  if (area(cur) < 2e-3) out.push(P); else out.push(...bits);
}
export const box = (P) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { const x = P[i], z = P[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, z0, x1, z1]; };
const inside = (E, x, z, r = 0) => { for (let e = 0; e < E.length; e += 3) if (E[e] * x + E[e + 1] * z > E[e + 2] + r) return false; return true; };

// ---------------------------------------------------------------- which polygons are near a place
// Square cells over the map, each with the numbers of the convex polygons that reach into it (a long slanting one only
// where it really runs, not over its whole box). Two passes over the list into two flat arrays: a Map of little lists
// took ten times as long and left them all to the garbage collector.
export class Cells {
  constructor(polys, size) {
    const N = polys.length, B = new Int32Array(N * 4); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < N; i++) { const b = box(polys[i]); for (let k = 0; k < 4; k++) B[4 * i + k] = Math.floor(b[k] / size); x0 = Math.min(x0, B[4 * i]); z0 = Math.min(z0, B[4 * i + 1]); x1 = Math.max(x1, B[4 * i + 2]); z1 = Math.max(z1, B[4 * i + 3]); }
    this.s = size; this.x = N ? x0 : 0; this.z = N ? z0 : 0; this.nx = N ? x1 - x0 + 1 : 0; this.nz = N ? z1 - z0 + 1 : 0;
    const n = this.nx * this.nz, from = this.from = new Uint32Array(n + 1), at = new Uint32Array(n + 1);
    const each = (i, put) => {
      const g0 = B[4 * i], h0 = B[4 * i + 1], g1 = B[4 * i + 2], h1 = B[4 * i + 3];
      if (g0 === g1 || h0 === h1 || (g1 - g0 === 1 && h1 - h0 === 1)) { for (let g = g0; g <= g1; g++) for (let h = h0; h <= h1; h++) put((g - this.x) * this.nz + h - this.z, i); return; }
      const P = polys[i];
      for (let g = g0; g <= g1; g++) {   // the stretch of this column that it covers
        const xa = g * size, xb = xa + size; let lo = Infinity, hi = -Infinity;
        for (let k = 0, j = P.length - 2; k < P.length; j = k, k += 2) {
          const ax = P[j], az = P[j + 1], bx = P[k], bz = P[k + 1]; if ((ax < xa && bx < xa) || (ax > xb && bx > xb)) continue;
          const sl = Math.abs(bx - ax) > 1e-9 ? (bz - az) / (bx - ax) : 0, u = sl ? az + (Math.max(xa, Math.min(xb, ax)) - ax) * sl : az, v = sl ? az + (Math.max(xa, Math.min(xb, bx)) - ax) * sl : bz;
          if (u < lo) lo = u; if (u > hi) hi = u; if (v < lo) lo = v; if (v > hi) hi = v;
        }
        for (let h = Math.floor(lo / size), e = Math.floor(hi / size); h <= e; h++) put((g - this.x) * this.nz + h - this.z, i);
      }
    };
    const count = (c) => { from[c + 1]++; }; for (let i = 0; i < N; i++) each(i, count);
    for (let c = 0; c < n; c++) from[c + 1] += from[c];
    at.set(from); const ids = this.ids = new Uint32Array(from[n]), put = (c, i) => { ids[at[c]++] = i; }; for (let i = 0; i < N; i++) each(i, put);
    this.mark = new Uint32Array(N); this.turn = 0; this.out = [];
  }
  // the cell a point is in, -1 for none: its numbers are ids[from[c]] up to ids[from[c + 1]] (for what is asked at every step)
  cell(x, z) {
    const gx = Math.floor(x / this.s) - this.x, gz = Math.floor(z / this.s) - this.z;
    return gx >= 0 && gz >= 0 && gx < this.nx && gz < this.nz ? gx * this.nz + gz : -1;
  }
  // the numbers near a point; or near a box, each once (the same array every time)
  at(x, z) {
    const c = this.cell(x, z), out = this.out; out.length = 0;
    if (c >= 0) for (let i = this.from[c]; i < this.from[c + 1]; i++) out.push(this.ids[i]);
    return out;
  }
  // does test(number) hold for one near a box? (it may be asked twice about the same one)
  some(x0, z0, x1, z1, test) {
    const s = this.s, { ids, from } = this;
    for (let gx = Math.max(0, Math.floor(x0 / s) - this.x), e = Math.min(this.nx - 1, Math.floor(x1 / s) - this.x); gx <= e; gx++) for (let gz = Math.max(0, Math.floor(z0 / s) - this.z), f = Math.min(this.nz - 1, Math.floor(z1 / s) - this.z); gz <= f; gz++) {
      const c = gx * this.nz + gz; for (let i = from[c]; i < from[c + 1]; i++) if (test(ids[i])) return true;
    }
    return false;
  }
  around(b) {
    const s = this.s, out = this.out, t = ++this.turn; out.length = 0;
    for (let gx = Math.max(0, Math.floor(b[0] / s) - this.x), e = Math.min(this.nx - 1, Math.floor(b[2] / s) - this.x); gx <= e; gx++) for (let gz = Math.max(0, Math.floor(b[1] / s) - this.z), f = Math.min(this.nz - 1, Math.floor(b[3] / s) - this.z); gz <= f; gz++) {
      const c = gx * this.nz + gz; for (let i = this.from[c]; i < this.from[c + 1]; i++) { const k = this.ids[i]; if (this.mark[k] !== t) { this.mark[k] = t; out.push(k); } }
    }
    return out;
  }
}
const NONE = [];
// everything within r of a segment [ax, az, bx, bz] (and a little more), as a polygon
const reach = ([ax, az, bx, bz], r) => { const l = Math.hypot(bx - ax, bz - az) || 1e-6, tx = (bx - ax) / l * r, tz = (bz - az) / l * r; return [ax - tx + tz, az - tz - tx, bx + tx + tz, bz + tz - tx, bx + tx - tz, bz + tz + tx, ax - tx - tz, az - tz + tx]; };

// ---------------------------------------------------------------- the streets, for what has to stop at them
// One index per world: { onCarriage, onStreet, crossesIt, carriageRuns, streetSide }, shared by the ribbons (ground.js)
// and the walks.
export function streetIndex(world, surface = () => 0) {
  if (world._streets) return world._streets;
  const cars = [], sides = [];
  for (const [cls, wdm, f, nmi] of world.roads) {
    if (cls > 2) continue;
    const sf = surface(world, cls, nmi, f), hw = wdm / 20;
    for (let i = 0; i + 3 < f.length; i += 2) { const s = [f[i] / 10, f[i + 1] / 10, f[i + 2] / 10, f[i + 3] / 10]; cars.push([...s, hw + 0.3, sf]); if (cls < 2) sides.push([...s, hw]); }
  }
  const carCells = new Cells(cars.map(s => reach(s, s[4])), 16), sideCells = new Cells(sides.map(s => reach(s, s[4] + 7)), 16);
  const near2 = (x, z, s) => {
    const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)), qx = x - s[0] - dx * t, qz = z - s[1] - dz * t;
    return qx * qx + qz * qz;
  };
  // on a carriageway (cls 0-2, to the street's half width + 0.3 m, just past the kerb face); or which segment of one
  // (asked every 0.2 m along every path)
  const onCarriage = (x, z, seg = false) => {
    const { ids, from } = carCells, c = carCells.cell(x, z);
    if (c >= 0) for (let k = from[c], e = from[c + 1]; k < e; k++) { const s = cars[ids[k]]; if (near2(x, z, s) < s[4] * s[4]) return seg ? s : true; }
    return seg ? null : false;
  };
  // inside a street's kerbs (cls 0-1), 0.25 m in from the kerb face: a service drive's asphalt stops there, so its paler
  // surface does not lie over the street's intersection as a patch (it still covers the kerb at its mouth)
  const onStreet = (x, z) => {
    const { ids, from } = sideCells, c = sideCells.cell(x, z);
    if (c >= 0) for (let k = from[c], e = from[c + 1]; k < e; k++) { const s = sides[ids[k]], r = s[4] - 0.25; if (r > 0 && near2(x, z, s) < r * r) return true; }
    return false;
  };
  // a path piece that crosses the street it is on (rather than running along it)
  const crossesIt = (pts) => {
    const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1e-9;
    const s = onCarriage((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true); if (!s) return false;
    const ux = s[2] - s[0], uz = s[3] - s[1], ul = Math.hypot(ux, uz) || 1e-9;
    return Math.abs(dx * ux + dz * uz) / (l * ul) < 0.6 && l < s[4] * 2 + 6;
  };
  // [[a0, a1, on]] stretches of a polyline (metres along it) on and off the carriageways, sampled every 0.2 m
  const carriageRuns = (P, on = (x, z) => onCarriage(x, z)) => {
    const out = []; let cum = 0, cur = null;
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue;
      const n = Math.max(1, Math.ceil(L / 0.2));
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        const f = j / n, s = cum + L * f, o = on(ax + (bx - ax) * f, az + (bz - az) * f);
        if (!cur) cur = [s, s, o];
        else if (cur[2] === o) cur[1] = s;
        else { const m = (cur[1] + s) / 2; cur[1] = m; out.push(cur); cur = [m, s, o]; }
      }
      cum += L;
    }
    if (cur) out.push(cur);
    return out;
  };
  // most of the way runs alongside a street (within 7 m of its edge, and parallel to it)
  const streetSide = (P) => {
    let along = 0, total = 0;
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, n = Math.max(1, Math.ceil(L / 4));
      for (let j = 0; j < n; j++) {
        const x = ax + (bx - ax) * (j + 0.5) / n, z = az + (bz - az) * (j + 0.5) / n;
        total++;
        for (const i of sideCells.at(x, z)) {
          const s = sides[i], dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz) || 1e-6;
          if (Math.abs(tx * dx + tz * dz) / l >= 0.85 && near2(x, z, s) < (s[4] + 7) ** 2) { along++; break; }
        }
      }
    }
    return total > 0 && along >= total * 0.6;
  };
  return world._streets = { onCarriage, onStreet, crossesIt, carriageRuns, streetSide };
}
// Where two or more drives or streets end at one point, each ribbon stops square: on the outside of the bend a wedge of
// lawn ran in to the middle of the asphalt. The missing pieces, [{ P: convex polygon, cls, r: the road it belongs to }].
export function roadJoins(world) {
  if (world._joins) return world._joins;
  const at = new Map(), out = world._joins = [];
  for (const r of world.roads) {
    if (r[0] > 2) continue; const f = r[2], n = f.length; if (n < 4 || (f[0] === f[n - 2] && f[1] === f[n - 1])) continue;
    for (const [i, j] of [[0, 2], [n - 2, n - 4]]) { const k = f[i] * 1048576 + f[i + 1], a = at.get(k), e = { r, x: f[i] / 10, z: f[i + 1] / 10, w: Math.atan2(f[j + 1] - f[i + 1], f[j] - f[i]) }; if (a) a.push(e); else at.set(k, [e]); }
  }
  for (const a of at.values()) {
    if (a.length < 2) continue; a.sort((p, q) => p.w - q.w);
    for (let i = 0; i < a.length; i++) {
      const p = a[i], q = a[(i + 1) % a.length], g = (q.w - p.w + 2 * Math.PI) % (2 * Math.PI); if (g < Math.PI + 0.05 || g > 5.6) continue;   // (all the others leave this side open)
      const hp = p.r[1] / 20, hq = q.r[1] / 20, m = p.w + g / 2, h = Math.min(Math.min(hp, hq) / Math.sin(g / 2), Math.min(hp, hq) * 1.6), { x, z } = p;
      const P = hull([[x, z], [x - Math.sin(p.w) * hp, z + Math.cos(p.w) * hp], [x + Math.sin(q.w) * hq, z - Math.cos(q.w) * hq], [x + Math.cos(m) * h, z + Math.sin(m) * h]]);
      if (P.length > 5) out.push({ P, cls: Math.max(p.r[0], q.r[0]), r: hp > hq ? q.r : p.r });
    }
  }
  return out;
}
// a stretch of a polyline, a0 to a1 metres along it
export function subLine(P, a0, a1) {
  const out = []; let cum = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az), c0 = cum, c1 = cum + L; cum = c1;
    if (c1 < a0 || c0 > a1 || L < 1e-6) continue;
    const at = (s) => { const f = (s - c0) / L; return [ax + (bx - ax) * f, az + (bz - az) * f]; };
    if (!out.length) out.push(at(Math.max(a0, c0)));
    out.push(at(Math.min(a1, c1)));
  }
  return out;
}

// ---------------------------------------------------------------- kerbs
// The map data has a kerb run along every street edge, some with a parking lane between it and the carriageway, laid
// without a look at the other half of the same street or at another run's parking lane: across a narrow median two of
// them ran through each other, and bits a step long were left on their own at corners. A lane that reaches another
// street, drive or lane becomes a plain kerb there; a kerb on another street's asphalt or lane goes; so does a bay too
// short for a car and a stub that joins nothing. Rewrites street.curbs ([road, side, from, to, parking]
// in decimetres) and returns the stretches that lost their lane.
const KERB = 0.17, LANE = 2.4;
export const roadLine = (world, ri) => {
  const r = world.roads[ri], p = ring(r[2]), cum = [0]; for (let k = 1; k < p.length; k++) cum.push(cum[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
  return { p, cum, hw: r[1] / 20 };
};
// the strip between offsets o0 and o1 (m from the centre line, on its side) along a run, one polygon per straight
export function runStrips(L, side, s0, s1, o0, o1) {
  const out = [];
  for (let k = 0; k + 1 < L.p.length; k++) {
    const a = Math.max(s0, L.cum[k]), b = Math.min(s1, L.cum[k + 1]), d = L.cum[k + 1] - L.cum[k]; if (b - a < 0.05) continue;
    const [px, pz] = L.p[k], tx = (L.p[k + 1][0] - px) / d, tz = (L.p[k + 1][1] - pz) / d, nx = -tz * side, nz = tx * side;
    const at = (s, o) => [px + tx * (s - L.cum[k]) + nx * o, pz + tz * (s - L.cum[k]) + nz * o], P = [...at(a, o0), ...at(b, o0), ...at(b, o1), ...at(a, o1)];
    out.push(area(P) > 0 ? P : [...at(a, o1), ...at(b, o1), ...at(b, o0), ...at(a, o0)]);
  }
  return out;
}
export function trimKerbs(world) {
  const C = world.street.curbs, line = new Map(), of = (ri) => line.get(ri) || line.set(ri, roadLine(world, ri)).get(ri);
  const S = [], N = []; world.roads.forEach((r, ri) => { if (r[0] > 2) return; const L = of(ri); for (let k = 0; k + 1 < L.p.length; k++) { const [P] = runStrips(L, 1, L.cum[k], L.cum[k + 1], -L.hw, L.hw); if (P) S.push({ P, E: edges(P), ri, cls: r[0], s0: L.cum[k], s1: L.cum[k + 1] }); } });
  for (let i = 0; i < C.length; i += 5) if (C[i + 4]) { const L = of(C[i]); for (const P of runStrips(L, C[i + 1], C[i + 2] / 10, C[i + 3] / 10, L.hw, L.hw + LANE + KERB)) N.push({ P, E: edges(P), i }); }
  const streets = new Cells(S.map(o => o.P), 16), lanes = new Cells(N.map(o => o.P), 16), out = [], lost = [];
  for (let i = 0; i < C.length; i += 5) {
    const ri = C[i], side = C[i + 1], s0 = C[i + 2] / 10, s1 = C[i + 3] / 10, park = C[i + 4], L = of(ri), n = Math.max(1, Math.round((s1 - s0) / 0.5)), st = [];
    // is a point this far out at s on somebody else's asphalt (this road's own only where it comes round again); in another lane
    const at = (s, o) => { let k = 0; while (k < L.p.length - 2 && L.cum[k + 1] < s) k++; const d = L.cum[k + 1] - L.cum[k] || 1, tx = (L.p[k + 1][0] - L.p[k][0]) / d, tz = (L.p[k + 1][1] - L.p[k][1]) / d, u = s - L.cum[k]; return [L.p[k][0] + tx * u - tz * side * o, L.p[k][1] + tz * u + tx * side * o]; };
    const other = ([x, z], s, r, top) => streets.some(x - 0.5, z - 0.5, x + 0.5, z + 0.5, j => { const q = S[j]; return q.cls <= top && (q.ri !== ri || s < q.s0 - 3 * L.hw - 6 || s > q.s1 + 3 * L.hw + 6) && inside(q.E, x, z, r); });
    const lane = ([x, z], r) => lanes.some(x - 0.5, z - 0.5, x + 0.5, z + 0.5, j => N[j].i !== i && inside(N[j].E, x, z, r));
    for (let k = 0; k < n; k++) {
      const s = s0 + (s1 - s0) * (k + 0.5) / n, far = at(s, L.hw + LANE + KERB), mid = at(s, L.hw + LANE / 2);
      let v = park ? 2 : 1;
      if (v === 2 && (other(far, s, 0.6, 2) || other(mid, s, 0.2, 2) || lane(far, 0.3) || lane(mid, 0))) v = 1;
      if (v === 1) { const q = at(s, L.hw + KERB / 2); if (other(q, s, -0.05, 1) || lane(q, -0.05)) v = 0; }
      st.push(v);
    }
    const join = (R) => { const m = []; for (const r of R) { const p = m[m.length - 1]; if (p && p[0] === r[0]) p[2] = r[2]; else m.push(r); } return m; };
    let R = join(st.map((v, k) => [v, s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * (k + 1) / n]));
    for (const r of R) if (r[0] === 2 && r[2] - r[1] < 8 && R.length > 1) r[0] = 1;
    for (const [v, a, b] of join(R)) if (park && v < 2) lost.push([ri, side, Math.round(a * 10), Math.round(b * 10)]);
    for (const [v, a, b] of join(R)) if (v) out.push([ri, side, Math.round(a * 10), Math.round(b * 10), v === 2 ? park : 0, at(a, L.hw), at(b, L.hw)]);
  }
  // a stub under 2.5 m stays only as part of a longer line of kerb
  const ends = new Map(), key = ([x, z]) => Math.round(x) * 1048576 + Math.round(z), near = (q, o) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const e of ends.get(key([q[0] + i, q[1] + j])) || NONE) if (e !== o) return true; return false; };
  for (const o of out) for (const q of [o[5], o[6]]) { const k = key(q); let a = ends.get(k); if (!a) ends.set(k, a = []); a.push(o); }
  world.street.curbs = out.filter(o => o[3] - o[2] >= 25 || near(o[5], o) || near(o[6], o)).flatMap(o => o.slice(0, 5));
  closeCorners(world, of, S, streets);
  return lost;
}

// The map's kerbs stop short of a street corner by up to a few metres, or start again behind a crosswalk in the middle of
// nothing: loose blocks, where a kerb should turn the corner. So wherever the edges of two streets meet at a corner of a
// block, the kerb runs along both of them from there to the first thing that crosses the edge (a crosswalk, walk or drive)
// or to a parking bay, taking in the pieces that were there; only within 9 m, and only where there was a kerb or a
// crosswalk already. world._corners: these legs, as in street.curbs, for the paving behind them (ground.js walkTiles).
const TURN = 9, GUTTER = 0.4;
function closeCorners(world, of, S, streets) {
  const C = world.street.curbs, runs = new Map(), legs = world._corners = [], X = [], got = new Map();
  for (let i = 0; i < C.length; i += 5) { const k = C[i] * 2 + (C[i + 1] > 0), a = runs.get(k); if (a) a.push(i); else runs.set(k, [i]); }
  // the edges of the streets, one per straight: [ax, az, tx, tz, length, road, side, metres along the road at a, outward x, z]
  const edge = [], cross = [];
  world.roads.forEach((r, ri) => {
    const L = of(ri); for (let k = 0; k + 1 < L.p.length; k++) {
      const [ax, az] = L.p[k], d = L.cum[k + 1] - L.cum[k]; if (d < 0.05) continue; const tx = (L.p[k + 1][0] - ax) / d, tz = (L.p[k + 1][1] - az) / d;
      if (r[0] < 2) for (const sd of [1, -1]) edge.push([ax - tz * sd * L.hw, az + tx * sd * L.hw, tx, tz, d, ri, sd, L.cum[k], -tz * sd, tx * sd]);
      else if (r[0] < 9) cross.push([ax - tx * 0.6, az - tz * 0.6, tx, tz, d + 1.2, Math.min(L.hw, 2.5)]);
    }
  });
  const box4 = (e) => [e[0], e[1], e[0] + e[2] * e[4], e[1] + e[3] * e[4]], line = (e) => { const [a, b, c, d] = box4(e); return [a, b, c, d, a, b]; };
  const ec = new Cells(edge.map(line), 16), cc = new Cells(cross.map(line), 16);
  const meet = (e, f) => { const D = e[2] * f[3] - e[3] * f[2]; if (Math.abs(D) < 0.5) return null; const x = f[0] - e[0], z = f[1] - e[1]; return [(x * f[3] - z * f[2]) / D, (x * e[3] - z * e[2]) / D, Math.abs(D)]; };
  const onStreet = (x, z, r) => streets.at(x, z).some(j => S[j].cls < 2 && inside(S[j].E, x, z, r));
  edge.forEach((e, i) => {
    for (const j of ec.around(box(line(e))).slice()) {
      if (j <= i || edge[j][5] === e[5]) continue; const f = edge[j], m = meet(e, f); if (!m || m[0] < 0 || m[0] > e[4] || m[1] < 0 || m[1] > f[4]) continue;
      const x = e[0] + e[2] * m[0], z = e[1] + e[3] * m[0];
      if (onStreet(x, z, -0.08) || onStreet(x + (e[8] + f[8]) * 0.4, z + (e[9] + f[9]) * 0.4, 0)) continue;
      const gx = Math.floor(x / 2), gz = Math.floor(z / 2), near = []; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) near.push(...(got.get(`${gx + u},${gz + v}`) || NONE));
      if (near.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.5)) continue;   // (a divided street has two such lines)
      const k = `${gx},${gz}`, a = got.get(k); if (a) a.push([x, z]); else got.set(k, [[x, z]]); X.push([e, f, m]);
    }
  });
  // from s along an edge, away from the other street: how far to what crosses it; and is that a crosswalk or a walk
  const leg = (e, u, f) => {
    const sd = Math.sign(e[2] * f[8] + e[3] * f[9]) || 1, L = of(e[5]), s = e[7] + u, end = sd > 0 ? L.cum[L.cum.length - 1] - s : s, x = e[0] + e[2] * u, z = e[1] + e[3] * u;
    const room = sd > 0 ? e[4] - u : u, g = [x, z, e[2] * sd, e[3] * sd, TURN];
    let d = Infinity, met = false;
    for (const j of cc.around(box(line(g)))) { const m = meet(g, cross[j]); if (!m || m[0] < -cross[j][5] || m[0] > TURN + 2 || m[1] < 0 || m[1] > cross[j][4]) continue; const q = m[0] - (cross[j][5] + 0.15) / m[2]; if (q < d) { d = Math.max(0, q); met = true; } }
    // the runs already there
    const mine = (runs.get(e[5] * 2 + (e[6] > 0)) || NONE).filter(i => C[i + 2] >= 0).map(i => { const a = C[i + 2] / 10, b = C[i + 3] / 10; return [i, sd > 0 ? a - s : s - b, sd > 0 ? b - s : s - a]; });
    const take = []; let to = d;
    for (const [i, a, b] of mine.sort((p, q) => p[1] - q[1])) {
      if (b < 0.05 || a > Math.min(d, TURN)) continue;
      if (C[i + 4]) { if (a < to) { to = Math.max(0, a); met = true; } break; }
      take.push([i, b]); if (b > d) to = b; else if (d === Infinity) { to = b; }
    }
    if (d === Infinity && !take.length && to > TURN) return null;
    // (nor over anybody's asphalt, or another run's parking lane)
    const far = Math.min(to, TURN * 2), own = e[5]; for (let t = 0.3; t < far; t += 0.25) { const p = x + g[2] * t + e[8] * 0.1, q = z + g[3] * t + e[9] * 0.1; if (t < room && streets.at(p, q).some(j => S[j].ri !== own && inside(S[j].E, p, q, 0.05))) { to = Math.max(0, t - 0.3); take.length = Math.min(take.length, 0); break; } }
    to = Math.min(to, end); if (to === Infinity || (to > room + 0.05 && !take.length)) to = Math.min(to, room);   // (round a bend only along a kerb that was there)
    return to > 0.3 ? { ri: e[5], side: e[6], s, sd, to, take: take.map(t => t[0]) } : null;
  };
  const turns = [];   // [kerb run, the piece of gutter round the corner in front of it]
  for (const [e, f, m] of X) {
    const put = []; const A = leg(e, m[0], f), B = leg(f, m[1], e), one = A && B ? null : A || B; if (!A && !B) continue;
    if (one && one.to < 2.5) continue;   // (a crosswalk takes the other side: a block on its own)
    [A, B].forEach((g, k) => {
      if (!g) return; const from = k && A ? KERB : 0; if (g.to - from < 0.3) return;   // (one of the two goes round the outside)
      const a = g.s + g.sd * from, b = g.s + g.sd * g.to, c = g.s + g.sd * Math.min(g.to, TURN), key = g.ri * 2 + (g.side > 0), l = runs.get(key), lo = Math.min(a, b) * 10, hi = Math.max(a, b) * 10;
      if (l && l.some(i => !g.take.includes(i) && C[i + 2] >= 0 && C[i + 2] < hi - 2 && C[i + 3] > lo + 2)) return;   // (another kerb is there)
      for (const i of g.take) C[i + 2] = C[i + 3] = -1;
      const n = C.length; C.push(g.ri, g.side, lo, hi, 0); legs.push(g.ri, g.side, Math.min(a, c) * 10, Math.max(a, c) * 10, 0); if (l) l.push(n); else runs.set(key, [n]); put.push(n);
    });
    if (put.length < 2) continue;
    const x = e[0] + e[2] * m[0], z = e[1] + e[3] * m[0], D = (e[8] * f[9] - e[9] * f[8]) / -GUTTER, bx = f[2] * B.sd * KERB, bz = f[3] * B.sd * KERB;
    turns.push([put[0], [x, z, x - e[8] * GUTTER, z - e[9] * GUTTER, x + (f[9] - e[9]) / D, z + (e[8] - f[8]) / D, x + bx - f[8] * GUTTER, z + bz - f[9] * GUTTER, x + bx, z + bz]]);
  }
  const keep = [], now = new Map(); for (let i = 0; i < C.length; i += 5) if (C[i + 2] >= 0) { now.set(i, keep.length); keep.push(...C.slice(i, i + 5)); }
  world.street.curbs = keep; world.street.turns = Object.fromEntries(turns.filter(t => now.has(t[0])).map(([i, P]) => [now.get(i), P]));   // (by where the kerb run is in the list)
}

// A strip of paving under 14 cm wide and over 60 cm long with none of `parts` (its own walk) beside it: the rim of a walk
// that lies under another, or along a kerb.
export function loneSliver(P, parts) {
  let long = 0, a = 0, b = 0; for (let i = 0; i < P.length; i += 2) for (let j = 0; j < i; j += 2) { const d = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]); if (d > long) { long = d; a = i; b = j; } }
  if (long < 0.6 || area(P) / long > 0.07) return false;
  const nx = (P[b + 1] - P[a + 1]) / long, nz = (P[a] - P[b]) / long, mx = (P[a] + P[b]) / 2, mz = (P[a + 1] + P[b + 1]) / 2;
  return !parts.some(Q => Q !== P && area(Q) > 0.05 && [-0.16, 0.16].some(o => inside(edges(Q), mx + nx * o, mz + nz * o)));
}

// ---------------------------------------------------------------- the jigsaw
// lines: [{ pts, cls, hw, ri }], the walks as the map has them (ground.js walkLines); blocks: what is there before them,
// [{ P: convex polygon, kind }]: 'street', 'kerb' (with its parking lane), 'plaza', 'apron'; stops: polygons a walk that
// ends on them stops at, 'drive' or 'lot' (one that goes on beyond is drawn across them).
// -> { segs: [{ ax, az, bx, bz, tx, tz: unit along, d: length, hw, cls, s: metres along the walk at a, c: which walk }],
//      rest: (polygon) => the parts of it nothing lies on, open: (line) => its stretches on open ground, tiles: [{ g: segment, P: polygon }], chains: [{ ends: [{ x, z, on: what this end of the walk meets, '' nothing }] }] }
export function cutWalks(lines, blocks, stops, inBuilding) {
  const nk = (x, z) => Math.round(x * 10) * 1048576 + Math.round(z * 10);
  // ---- which ways are one walk
  const L = lines.map(l => ({ ...l, link: [null, null] })), at = new Map(), mid = [];
  L.forEach((l, i) => {
    const n = l.pts.length;
    for (const [e, p, q] of [[0, l.pts[0], l.pts[1]], [1, l.pts[n - 1], l.pts[n - 2]]]) {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = nk(p[0], p[1]); let a = at.get(k); if (!a) at.set(k, a = []);
      a.push({ i, e, x: p[0], z: p[1], dx: (q[0] - p[0]) / d, dz: (q[1] - p[1]) / d });
    }
    for (let k = 1; k < n; k++) mid.push([i, k, ...l.pts[k - 1], ...l.pts[k], l.hw]);
  });
  const midCells = new Cells(mid.map(([, , ...s]) => reach(s, s[4] + 0.5)), 16);
  // the walks whose middle passes through a point (none of `not`): [line, distance]
  const through = (x, z, not) => {
    const hit = [];
    for (const m of midCells.at(x, z)) {
      const [i, k, ax, az, bx, bz, hw] = mid[m]; if (not.has(i)) continue;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / l2;
      if ((k === 1 && t * Math.sqrt(l2) < 0.3) || (k === L[i].pts.length - 1 && (1 - t) * Math.sqrt(l2) < 0.3)) continue;
      t = Math.max(0, Math.min(1, t)); const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < hw + 0.2) hit.push([i, d]);
    }
    return hit;
  };
  for (const a of at.values()) {
    if (a.length < 2) continue;
    const not = new Set(a.map(q => q.i)), free = a.length === 2 && !through(a[0].x, a[0].z, not).length, pairs = [];
    for (let p = 0; p < a.length; p++) for (let q = p + 1; q < a.length; q++) {
      const A = a[p], B = a[q], c = -(A.dx * B.dx + A.dz * B.dz); if (c < (free ? -0.85 : FLOW)) continue;
      pairs.push([c - (L[A.i].cls !== L[B.i].cls ? 0.25 : 0) - Math.abs(L[A.i].hw - L[B.i].hw) * 0.2, A, B]);
    }
    pairs.sort((p, q) => q[0] - p[0]);
    for (const [, A, B] of pairs) if (!L[A.i].link[A.e] && !L[B.i].link[B.e]) { L[A.i].link[A.e] = B; L[B.i].link[B.e] = A; }
  }
  // a flight of steps in a walk takes the walk's width (the map gives steps 30 cm more: a slab that stuck out both sides)
  for (const l of L) if (l.cls === 6) { const o = l.link.filter(Boolean).map(q => L[q.i]).filter(m => m.cls !== 6); if (o.length) l.hw = Math.max(...o.map(m => m.hw)); }
  // ---- walks, each a run of segments
  const segs = [], chains = [], seen = new Uint8Array(L.length);
  const run = (i0, e0) => {   // from line i0 entered at its end e0
    const c = { lines: [], g0: segs.length, g1: 0, len: 0, first: 9, loop: false, ends: [] }, ci = chains.length;
    let i = i0, e = e0;
    while (true) {
      seen[i] = 1; const l = L[i], P = e ? l.pts.slice().reverse() : l.pts; c.lines.push(i); c.first = Math.min(c.first, FIRST[l.cls]);
      if (c.g0 === segs.length) c.ends.push({ x: P[0][0], z: P[0][1], i });
      for (let k = 1; k < P.length; k++) {
        const [ax, az] = P[k - 1], [bx, bz] = P[k], d = Math.hypot(bx - ax, bz - az); if (d < 0.02) continue;
        segs.push({ ax, az, bx, bz, tx: (bx - ax) / d, tz: (bz - az) / d, d, hw: l.hw, cls: l.cls, s: c.len, c: ci, ri: l.ri }); c.len += d;
      }
      const nx = l.link[1 - e]; if (!nx) { const p = P[P.length - 1]; c.ends.push({ x: p[0], z: p[1], i }); break; }
      if (nx.i === i0) { c.loop = true; c.ends.length = 0; break; }
      if (seen[nx.i]) break;
      i = nx.i; e = nx.e;
    }
    c.g1 = segs.length; if (c.g1 > c.g0) chains.push(c);
  };
  L.forEach((l, i) => { if (!seen[i] && (!l.link[0] || !l.link[1])) run(i, l.link[0] ? 1 : 0); });
  L.forEach((l, i) => { if (!seen[i]) run(i, 0); });
  const chainOf = new Map(); chains.forEach((c, ci) => { for (const i of c.lines) chainOf.set(i, ci); });
  // ---- what each end meets, and so who comes before whom
  const stopCells = new Cells(stops.map(s => s.P), 16), blockCells = new Cells(blocks.map(b => b.P), 16), E = (o) => o.E || (o.E = edges(o.P));
  const before = chains.map(() => []);
  chains.forEach((c, ci) => {
    c.ends.forEach((q, k) => {
      const mates = at.get(nk(q.x, q.z)) || NONE, not = new Set(c.lines), hit = through(q.x, q.z, not);
      const s = k ? segs[c.g1 - 1] : segs[c.g0], out = k ? 1 : -1, ox = s.tx * out, oz = s.tz * out;
      q.on = '';
      for (const [i] of hit) if (chainOf.has(i)) before[ci].push(chainOf.get(i));
      if (hit.length || mates.some(m => !not.has(m.i))) q.on = 'walk';
      else if (blockCells.around([q.x - 0.4, q.z - 0.4, q.x + 0.4, q.z + 0.4]).some(b => inside(E(blocks[b]), q.x, q.z, 0.4))) q.on = 'paved';
      q.stops = stopCells.at(q.x, q.z).filter(b => inside(E(stops[b]), q.x, q.z, 0.1)).map(b => stops[b]); if (!q.on && q.stops.length) q.on = q.stops[0].kind;
      // on to the wall it was drawn to (footprints are simplified by up to half a metre)
      q.ext = q.on === 'walk' || q.on === 'paved' ? 0.3 : 0;
      // one that stops a little short runs on: up to 4 m to a plaza or another walk, up to 8 m to a wall or a street's kerb
      if (!q.on) for (let d = 0; d <= 8; d += 0.25) {
        const x = q.x + ox * d, z = q.z + oz * d, b = blockCells.at(x, z).find(b => inside(E(blocks[b]), x, z));
        if (inBuilding(x, z)) { q.on = 'building'; q.ext = d; break; }
        if (b !== undefined && (d <= 4 || blocks[b].kind === 'street' || blocks[b].kind === 'kerb')) { q.on = 'paved'; q.ext = d + 0.3; break; }
        const st = d <= 1 ? stopCells.at(x, z).filter(b => inside(E(stops[b]), x, z, 0.1)).map(b => stops[b]) : NONE; if (st.length) { q.stops = st; q.on = st[0].kind; q.ext = d; break; }   // (a crossing's walk is cut where the drive begins, give or take)
        const w = d <= 4 && through(x, z, not); if (w && w.length) { for (const [i] of w) if (chainOf.has(i)) before[ci].push(chainOf.get(i)); q.on = 'walk'; q.ext = d + 0.3; break; }
      }
    });
  });
  // a spur of a few slabs that leads nowhere (no wall within 3 m of its end either) is left out, and so is a scrap on its own
  const ring8 = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
  const lost = (q) => !q.on && !ring8.some(([u, v]) => inBuilding(q.x + u * 1.5, q.z + v * 1.5) || inBuilding(q.x + u * 3, q.z + v * 3));
  for (const c of chains) c.drop = c.len < 7 && segs[c.g0].cls !== 6 && c.ends.some(lost);
  // and so are the last slabs of a walk that goes on past its last junction, street or lot, under 10 m, to nowhere
  const joins = new Map();
  for (const [i, l] of L.entries()) { const c = chainOf.get(i); if (c !== undefined && chains[c].drop) continue; for (const [x, z] of [l.pts[0], l.pts[l.pts.length - 1]]) for (const [k] of through(x, z, new Set([i]))) { const a = joins.get(k); if (a) a.push([x, z, l.hw]); else joins.set(k, [[x, z, l.hw]]); } }
  for (const c of chains) {
    if (c.drop || c.len < 7 || segs[c.g0].cls === 6) continue;
    const not = new Set(c.lines), J = c.lines.flatMap(i => joins.get(i) || NONE);
    c.ends.forEach((q, k) => {
      if (!lost(q)) return;
      let u = 0;   // metres back from the end
      for (let g = k ? c.g1 - 1 : c.g0; u < 10 && g >= c.g0 && g < c.g1; g += k ? -1 : 1) {
        const s = segs[g], x0 = k ? s.bx : s.ax, z0 = k ? s.bz : s.az, dx = k ? -s.tx : s.tx, dz = k ? -s.tz : s.tz;
        for (let d = 0; d < s.d && u + d < 10; d += 0.25) {
          const x = x0 + dx * d, z = z0 + dz * d;
          if (u + d > 1 && (J.some(j => Math.hypot(j[0] - x, j[1] - z) < j[2]) || through(x, z, not).length || blockCells.at(x, z).some(b => inside(E(blocks[b]), x, z)) || stopCells.at(x, z).some(b => inside(E(stops[b]), x, z)))) { q.tail = u + d + 0.1; return; }
        }
        u += s.d;
      }
    });
  }
  const order = [], state = new Uint8Array(chains.length);
  const visit = (ci) => { if (state[ci]) return; state[ci] = 1; for (const b of before[ci]) visit(b); order.push(ci); };
  chains.map((c, ci) => ci).sort((a, b) => chains[a].first - chains[b].first || chains[b].len - chains[a].len || a - b).forEach(visit);
  order.forEach((ci, r) => { chains[ci].rank = r; });
  // ---- each segment's own tile, mitred with its neighbours in the walk
  const own = [];
  chains.forEach((c) => {
    if (c.drop) return;
    for (let g = c.g0; g < c.g1; g++) {
      const s = segs[g], pv = g > c.g0 ? segs[g - 1] : c.loop && c.g1 - c.g0 > 2 ? segs[c.g1 - 1] : null, nx = g + 1 < c.g1 ? segs[g + 1] : c.loop && c.g1 - c.g0 > 2 ? segs[c.g0] : null;
      const turn = (o) => { const t = Math.max(-0.999, Math.min(1, s.tx * o.tx + s.tz * o.tz)); return Math.min(1.2, Math.sqrt((1 - t) / (1 + t))) * Math.max(s.hw, o.hw) + 0.01; };
      const e0 = pv ? turn(pv) : c.ends[0] ? c.ends[0].ext : 0, e1 = nx ? turn(nx) : c.ends[1] ? c.ends[1].ext : 0;
      // (a tail left out, metres of this segment at its start and its end)
      const t0 = c.ends[0] && c.ends[0].tail ? c.ends[0].tail - s.s : 0, t1 = c.ends[1] && c.ends[1].tail ? c.ends[1].tail - (c.len - s.s - s.d) : 0;
      if (Math.max(t0, 0) + Math.max(t1, 0) >= s.d) { s.P = null; continue; }
      const wx = -s.tz * s.hw, wz = s.tx * s.hw, a0 = t0 > 0 ? -t0 : e0, a1 = t1 > 0 ? -t1 : e1,
        x0 = s.ax - s.tx * a0, z0 = s.az - s.tz * a0, x1 = s.bx + s.tx * a1, z1 = s.bz + s.tz * a1;
      let P = [x0 - wx, z0 - wz, x1 - wx, z1 - wz, x1 + wx, z1 + wz, x0 + wx, z0 + wz];
      const cut = (o, x, z, w) => { const mx = s.tx + o.tx, mz = s.tz + o.tz, l = Math.hypot(mx, mz); if (l > 0.3 && P) P = clip(P, w * mx / l, w * mz / l, w * (mx * x + mz * z) / l); };
      if (pv && t0 <= 0) cut(pv, s.ax, s.az, -1); if (nx && t1 <= 0) cut(nx, s.bx, s.bz, 1);
      s.P = P; if (!P) continue;
      s.g = g; s.rank = c.rank; own.push(s);
    }
  });
  // ---- cut, in order
  const tiles = [], ownCells = new Cells(own.map(s => s.P), 16);
  let parts; const take = (Q) => { const out = []; for (const p of parts) subtract(p, E(Q), out); parts = out; };
  for (const ci of order) {
    const c = chains[ci];
    for (let g = c.g0; g < c.g1; g++) {
      const s = segs[g]; if (!s.P) continue;
      const b = box(s.P); parts = [s.P];
      for (const i of blockCells.around(b)) if (s.cls !== 5 || blocks[i].kind !== 'street') take(blocks[i]);   // (a cycle track may lie on the street's own asphalt)
      for (const [k, q] of c.ends.entries()) if (q.stops.length && q.on !== 'walk' && (k ? c.len - s.s - s.d : s.s) < 12) q.stops.forEach(take);
      for (const i of ownCells.around(b)) { const o = own[i]; if (parts.length && (o.rank < s.rank || (o.rank === s.rank && o.g < g - 1 && !(c.loop && g === c.g1 - 1 && o.g === c.g0)))) take(o); }
      const all = parts; parts = all.filter(P => area(P) > 4e-3 && !loneSliver(P, all));
      for (const P of parts) tiles.push({ g, P });
    }
  }
  // ---- the notch where ways meet at a corner and none goes through: a round of the narrower one's width, under the rest
  for (const a of at.values()) {
    if (a.length < 2) continue;
    const open = a.filter(q => !L[q.i].link[q.e]); if (open.length < 2) continue;
    const hw = open.map(q => L[q.i].hw).sort((p, q) => q - p)[1], x = a[0].x, z = a[0].z, P = []; for (let k = 0; k < 10; k++) P.push(x + hw * Math.cos(k * Math.PI / 5), z + hw * Math.sin(k * Math.PI / 5));
    const b = box(P); parts = [P];
    for (const i of blockCells.around(b)) take(blocks[i]); for (const i of ownCells.around(b)) if (parts.length) take(own[i]);
    const c = chains[chainOf.get(open[0].i)]; if (!c || c.drop) continue;
    const g = c.ends[1] && c.ends[1].x === x && c.ends[1].z === z ? c.g1 - 1 : c.g0;
    for (const p of parts) if (area(p) > 0.02) tiles.push({ g, P: p });
  }
  // what is left of a polygon when all of the above has had its place
  const rest = (P) => { const b = box(P); parts = [P]; for (const i of blockCells.around(b)) take(blocks[i]); for (const i of ownCells.around(b)) if (parts.length) take(own[i]); return parts.filter(p => area(p) > 0.02 && !loneSliver(p, parts)); };
  // the stretches [from, to] in metres of the line a -> b that lie on open ground: no block, stop or walk
  const open = (ax, az, bx, bz) => {
    const d = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / d, tz = (bz - az) / d, b = [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)], on = [];
    for (const [cells, list] of [[blockCells, blocks], [stopCells, stops], [ownCells, own]]) for (const i of cells.around(b)) {
      const e = E(list[i]); let lo = 0, hi = d;
      for (let k = 0; k < e.length && lo < hi; k += 3) { const v = e[k] * tx + e[k + 1] * tz, r = e[k + 2] - e[k] * ax - e[k + 1] * az; if (Math.abs(v) < 1e-9) { if (r < 0) hi = lo; } else if (v > 0) hi = Math.min(hi, r / v); else lo = Math.max(lo, r / v); }
      if (hi > lo) on.push([lo, hi]);
    }
    on.sort((p, q) => p[0] - q[0]); const out = []; let at = 0;
    for (const [lo, hi] of on) { if (lo > at + 0.4) out.push([at, lo]); at = Math.max(at, hi); }
    if (d > at + 0.4) out.push([at, d]);
    return out;
  };
  return { segs, tiles, chains, L, rest, open };
}

// The parts of convex polygon P that lie on `on` (convex polygons), or with `off` true the parts that lie on none.
export function onto(P, on, off = false) {
  const out = []; let left = [P];
  for (const Q of on) {
    const E = edges(Q), next = [];
    for (const p of left) { let c = p; for (let e = 0; c && e < E.length; e += 3) c = clip(c, E[e], E[e + 1], E[e + 2]); if (!c || area(c) < 2e-3) { next.push(p); continue; } if (!off) out.push(c); subtract(p, E, next, 0); }
    left = next;
  }
  return off ? left : out;
}
// a polyline's mitred strips as convex polygons (streets and drives, which walks stop at)
export function strips(pts, hw) {
  const out = [], S = [];
  for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k], d = Math.hypot(bx - ax, bz - az); if (d > 0.02) S.push([ax, az, bx, bz, (bx - ax) / d, (bz - az) / d]); }
  S.forEach(([ax, az, bx, bz, tx, tz], k) => {
    const pv = S[k - 1], nx = S[k + 1], turn = (o) => { const t = Math.max(-0.999, tx * o[4] + tz * o[5]); return Math.min(1.2, Math.sqrt(Math.max(0, 1 - t) / (1 + t))) * hw; }, e0 = pv ? turn(pv) : 0, e1 = nx ? turn(nx) : 0, wx = -tz * hw, wz = tx * hw;
    out.push([ax - tx * e0 - wx, az - tz * e0 - wz, bx + tx * e1 - wx, bz + tz * e1 - wz, bx + tx * e1 + wx, bz + tz * e1 + wz, ax - tx * e0 + wx, az - tz * e0 + wz]);
  });
  return out;
}
// the convex hull of points [[x, z], ...], as a polygon
export function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const h = []; for (const c of q) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-6) break; h.pop(); } h.push(c); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())].flat();
}
// a polygon with holes (decimetre rings) as triangles
export function triangles(outer, holes = []) {
  let T; try { T = triangulate(ring(outer), holes.map(ring)); } catch (e) { return []; }
  const out = [];
  for (let i = 0; i < T.tris.length; i += 3) {
    const a = T.all[T.tris[i]], b = T.all[T.tris[i + 1]], c = T.all[T.tris[i + 2]], P = [a[0], a[1], b[0], b[1], c[0], c[1]], Q = area(P) < 0 ? [P[0], P[1], P[4], P[5], P[2], P[3]] : P;
    if (area(Q) > 1e-3) out.push(Q);
  }
  return out;
}
