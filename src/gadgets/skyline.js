// The campus as solid blocks for things that fly: every building footprint (OSM outline + height, including the ones a
// hand-built landmark draws over) as a vertical prism from its base height to its roof. Used by the Illini Suit (where a
// web line can stick, walls to crawl on, roofs to land on) and the cannon (where a shot lands). Walking keeps using
// collision.js; this only answers questions above the ground.
//
//   ray(o, d, maxT)       nearest wall or roof a ray hits: { t, p, n, b }  (n: outward normal, b: the block)
//   floor(x, z, y)        highest roof at (x, z) that something at height y is standing over (0 = the ground)
//   push(x, z, r, y0, y1) push a body (circle r, from y0 to y1) out of walls: [x, z, nx, nz, block] or null
//   blockAt(x, z, y)      the block whose solid volume holds that point
//   topAt(b, x, z)        the drawn roof of a block at a point
// Where the load measured the drawn roofs (solids.js: rec.hf), a block is that height field inside its outline instead of
// a flat prism: pitched roofs slope, a tower on a podium is a wall above the podium, and b.h is the highest drawn point.
// ray() and push() also report the top of the wall they found (out.top, the 6th entry), which is where a wall run ends.
//
// Landmarks are built after the load too (streaming.js): until then their footprints are plain blocks of the tagged
// height (as their stand-ins are drawn), and once one is built refresh(ids) reads its drawn roof in place. Blocks are
// never replaced or reordered, so whoever holds one (a web anchor's target, the daily rooftop, a landing) keeps a
// valid block; one with nothing drawn above head height after all (a plaza) just leaves the grid (b.live false).
//
//   refresh(ids)          re-read the blocks of these footprint ids from their records: the blocks that changed
import * as THREE from 'three';
import { topAt as hfTop, cellTop, pushOut, rayHit, CELL } from '../solids.js';

const pip = (x, z, ring) => {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
};

// the part T0..T1 of a ray that lies between two planes (false: none of it); numbers only, it runs every frame (eyes.js)
let T0 = 0, T1 = 0;
const slab = (o, d, lo, hi) => {
  if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
  let a = (lo - o) / d, c = (hi - o) / d; if (a > c) { const s = a; a = c; c = s; }
  if (a > T0) T0 = a; if (c < T1) T1 = c; return T0 <= T1;
};

export class Skyline {
  constructor(records, cell = 25) {
    this.cell = cell; this.grid = new Map(); this.blocks = []; this.byId = new Map();
    // (every footprint tall enough gets a block, built or not, so the list is the same whichever landmarks the load built)
    for (const r of records) {
      if (!(r.h >= 2.5) || r.outer.length < 3) continue;
      const b = { outer: r.outer, holes: r.holes || [], h: r.h, mh: r.mh > 0.3 ? r.mh : 0, name: r.name, hf: null, rec: r, i: this.blocks.length, live: false, x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 };
      for (const [x, z] of b.outer) { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (z < b.z0) b.z0 = z; if (z > b.z1) b.z1 = z; }
      this.blocks.push(b);
      if (r.id != null) { let a = this.byId.get(r.id); if (!a) this.byId.set(r.id, a = []); a.push(b); }
      this.read(b);
    }
    this._seen = new Set(); this._list = [];
  }
  // a block's roof from its record: the drawn height field where one was measured, else a flat top at the tagged height
  read(b) {
    const r = b.rec, hf = r.hf ? r : null;
    const live = !hf || r.top > Math.max(2.5, r.mh || 0);   // (nothing drawn here above head height: a plaza, a cleared site)
    b.hf = hf; b.h = hf ? r.top : r.h; b.hfa = r.hf || null;
    if (live !== b.live) { b.live = live; this.index(b, live); }
  }
  // put a block in (or take it out of) the grid cells it covers
  index(b, add) {
    const c = this.cell;
    for (let gx = Math.floor(b.x0 / c); gx <= Math.floor(b.x1 / c); gx++)
      for (let gz = Math.floor(b.z0 / c); gz <= Math.floor(b.z1 / c); gz++) {
        const k = gx * 100003 + gz; let a = this.grid.get(k);
        if (add) { if (!a) this.grid.set(k, a = []); a.push(b.i); }
        else if (a) { const j = a.indexOf(b.i); if (j >= 0) a.splice(j, 1); if (!a.length) this.grid.delete(k); }
      }
  }
  // a landmark was built: its footprints' drawn roofs (solids.js fillHeights) replace their plain blocks, in place
  refresh(ids) {
    const out = [];
    for (const id of ids) for (const b of this.byId.get(id) || []) {
      const h = b.h, hfa = b.hfa, live = b.live;
      this.read(b);
      if (b.h !== h || b.hfa !== hfa || b.live !== live) out.push(b);
    }
    return out;
  }
  // the drawn roof at (x, z) of a block (its flat top where the load didn't measure one)
  topAt(b, x, z) { return b.hf ? hfTop(b.hf, x, z) : b.h; }
  inside(b, x, z) { return x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.outer) && !b.holes.some(h => pip(x, z, h)); }
  // blocks in the cells around (x, z), r metres out
  near(x, z, r = 0) {
    const c = this.cell, out = this._list; out.length = 0; const seen = this._seen; seen.clear();
    for (let gx = Math.floor((x - r) / c); gx <= Math.floor((x + r) / c); gx++)
      for (let gz = Math.floor((z - r) / c); gz <= Math.floor((z + r) / c); gz++) {
        const a = this.grid.get(gx * 100003 + gz); if (!a) continue;
        for (const id of a) if (!seen.has(id)) { seen.add(id); out.push(this.blocks[id]); }
      }
    return out;
  }
  // blocks whose cells a horizontal segment crosses
  along(x0, z0, x1, z1) {
    const c = this.cell, out = this._list; out.length = 0; const seen = this._seen; seen.clear();
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (c * 0.5)));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const ids = this.grid.get((Math.floor(x / c) + a) * 100003 + Math.floor(z / c) + b); if (!ids) continue;
        for (const id of ids) if (!seen.has(id)) { seen.add(id); out.push(this.blocks[id]); }
      }
    }
    return out;
  }
  // nearest hit of the ray o + d t (d normalised), 0 < t < maxT
  ray(o, d, maxT = 80, out = {}) {
    let best = maxT, hit = null, nx = 0, ny = 0, nz = 0, top = 0;
    const ex = o.x + d.x * maxT, ez = o.z + d.z * maxT;
    for (const b of this.along(o.x, o.z, ex, ez)) {
      // slab test against the block's box first
      T0 = 0; T1 = best;
      if (!slab(o.x, d.x, b.x0, b.x1) || !slab(o.y, d.y, b.mh, b.h) || !slab(o.z, d.z, b.z0, b.z1)) continue;
      if (b.hf) {
        const r = rayHit(b.hf, o, d, T0, Math.min(T1 + 1e-3, best), b.mh);
        if (r && r.t < best) { best = r.t; hit = b; nx = r.nx; ny = r.ny; nz = r.nz; top = r.top; }
        continue;
      }
      // walls: each edge is a vertical quad from mh to h
      for (let q = -1; q < b.holes.length; q++) {
        const ring = q < 0 ? b.outer : b.holes[q];
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const ax = ring[j][0], az = ring[j][1], bx = ring[i][0], bz = ring[i][1];
          const sx = bx - ax, sz = bz - az, den = d.x * sz - d.z * sx;
          if (Math.abs(den) < 1e-9) continue;
          const t = ((ax - o.x) * sz - (az - o.z) * sx) / den;
          if (t <= 1e-4 || t >= best) continue;
          const u = ((ax - o.x) * d.z - (az - o.z) * d.x) / den;
          if (u < 0 || u > 1) continue;
          const y = o.y + d.y * t; if (y < b.mh || y > b.h) continue;
          best = t; hit = b; top = b.h;
          const L = Math.hypot(sx, sz) || 1; nx = sz / L; nz = -sx / L; ny = 0;
          if (nx * d.x + nz * d.z > 0) { nx = -nx; nz = -nz; }
        }
      }
      // roof (from above) and underside (from below)
      if (Math.abs(d.y) > 1e-6) {
        const yy = d.y < 0 ? b.h : b.mh;
        if (d.y > 0 && b.mh <= 0) continue;
        const t = (yy - o.y) / d.y;
        if (t > 1e-4 && t < best && this.inside(b, o.x + d.x * t, o.z + d.z * t)) { best = t; hit = b; nx = 0; nz = 0; ny = d.y < 0 ? 1 : -1; top = b.h; }
      }
    }
    if (!hit) return null;
    out.t = best; out.b = hit; out.top = top;
    out.p = (out.p || new THREE.Vector3()).set(o.x + d.x * best, o.y + d.y * best, o.z + d.z * best);
    out.n = (out.n || new THREE.Vector3()).set(nx, ny, nz);
    return out;
  }
  // highest roof under (x, z) no higher than y + step: [height, block]
  floor(x, z, y, step = 0.6) {
    let top = 0, blk = null;
    for (const b of this.near(x, z)) {
      if (b.hf) {
        if (b.h <= top || x < b.x0 - 1 || x > b.x1 + 1 || z < b.z0 - 1 || z > b.z1 + 1) continue;
        const t = hfTop(b.hf, x, z);
        if (t > top && t <= y + step && t >= Math.max(1.2, b.mh) && this.inside(b, x, z)) { top = t; blk = b; }
        continue;
      }
      if (b.h <= top || b.h > y + step) continue;
      if (this.inside(b, x, z)) { top = b.h; blk = b; }
    }
    return [top, blk];
  }
  blockAt(x, z, y) {
    for (const b of this.near(x, z)) {
      if (!(y < b.h && y > b.mh - 0.01) || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
      if (b.hf && y >= cellTop(b.hf, Math.round(x / CELL), Math.round(z / CELL))) continue;
      if (this.inside(b, x, z)) return b;
    }
    return null;
  }
  // push a body (circle r, spanning y0..y1) out of any wall it overlaps; returns [x, z, nx, nz, block, wallTop] or null
  push(x, z, r, y0, y1) {
    let hit = null, hx = 0, hz = 0, top = 0;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const b of this.near(x, z, r + 1)) {
        if (y0 > b.h - 0.25 || y1 < b.mh || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
        if (b.hf) {
          const p = pushOut(b.hf, x, z, r, y0 + 0.25);
          if (p) { x = p[0]; z = p[1]; hx = p[2]; hz = p[3]; top = p[4]; hit = b; moved = true; }
          continue;
        }
        const ins = this.inside(b, x, z);
        let best = 1e9, px = 0, pz = 0, ex = 0, ez = 0;
        for (const ring of [b.outer, ...b.holes]) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const ax = ring[j][0], az = ring[j][1], dx = ring[i][0] - ax, dz = ring[i][1] - az, L2 = dx * dx + dz * dz || 1e-9;
          let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = ax + t * dx, qz = az + t * dz, dd = Math.hypot(x - qx, z - qz);
          if (dd < best) { best = dd; px = qx; pz = qz; ex = dx; ez = dz; }
        }
        if (!ins && best >= r) continue;
        // outward normal of the nearest edge
        const L = Math.hypot(ex, ez) || 1; let nx = ez / L, nz = -ex / L;
        if (ins) { if ((x - px) * nx + (z - pz) * nz > 0) { nx = -nx; nz = -nz; } }
        else if ((x - px) * nx + (z - pz) * nz < 0) { nx = -nx; nz = -nz; }
        x = px + nx * r; z = pz + nz * r;
        moved = true; hit = b; hx = nx; hz = nz; top = b.h;
      }
      if (!moved) break;
    }
    return hit ? [x, z, hx, hz, hit, top] : null;
  }
}
