// 2D collision against building footprints (plus extra blockers from landmarks), on a uniform grid.
// Up off the ground (the board, the camera) a footprint whose drawn roof was measured at load (solids.js: rec.hf) is that
// shape, not a flat block of its tagged height: you can fly over a pitched roof's eaves, onto a podium under a tower, and
// not through the tower. At walking height every footprint still blocks as a whole.
// A landmark's own boxes (walls to walk into, as tall as somebody's guess) give way up there too: once the drawn roof of the
// footprint they stand in is known, that is the shape (covered()).
import { topAt, pushOut } from './solids.js';
const HIGH = 1.5;
export class Collision {
  constructor(records, cell = 20) {
    this.cell = cell; this.grid = new Map(); this.polys = [];
    for (const r of records) if (r.mh < 2.2) this.addPoly(r.outer, r.h, r.holes, r);
  }
  addPoly(outer, h, holes = [], rec = null) {
    const id = this.polys.length;
    const p = { outer, holes, h, rec, src: this.tag, minx: 1e9, minz: 1e9, maxx: -1e9, maxz: -1e9 };   // tag: who added it (debugging)
    for (const [x, z] of outer) { p.minx = Math.min(p.minx, x); p.maxx = Math.max(p.maxx, x); p.minz = Math.min(p.minz, z); p.maxz = Math.max(p.maxz, z); }
    this.polys.push(p);
    const c = this.cell;
    for (let gx = Math.floor(p.minx / c); gx <= Math.floor(p.maxx / c); gx++)
      for (let gz = Math.floor(p.minz / c); gz <= Math.floor(p.maxz / c); gz++) {
        const k = gx * 100003 + gz; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(id);
      }
    return id;
  }
  // take a blocker out (e.g. a footprint whose outline is really a roof overhang; the landmark adds its own walls)
  remove(id) {
    const p = this.polys[id]; if (!p || p.removed) return; p.removed = true; const c = this.cell;
    for (let gx = Math.floor(p.minx / c); gx <= Math.floor(p.maxx / c); gx++)
      for (let gz = Math.floor(p.minz / c); gz <= Math.floor(p.maxz / c); gz++) {
        const a = this.grid.get(gx * 100003 + gz); if (!a) continue; const i = a.indexOf(id); if (i >= 0) a.splice(i, 1);
      }
  }
  // extra circular blockers (statues, trunks of big landmarks): stored as polygons
  addCircle(x, z, r, h = 3, sides = 10) {
    const ring = []; for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2; ring.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
    return this.addPoly(ring, h);
  }
  addBox(cx, cz, w, d, ang = 0, h = 3) {
    const c = Math.cos(ang), s = Math.sin(ang), pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
    return this.addPoly(pts.map(([u, v]) => [cx + u * c - v * s, cz + u * s + v * c]), h);
  }
  near(x, z, fn) {
    const c = this.cell, gx = Math.floor(x / c), gz = Math.floor(z / c);
    // de-duplicate with a per-query stamp on each poly (a Set's clear() reallocates its table on every call)
    const q = this._q = (this._q || 0) + 1;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = this.grid.get((gx + i) * 100003 + gz + j); if (!a) continue;
      for (let k = 0; k < a.length; k++) { const id = a[k], p = this.polys[id]; if (p._q === q) continue; p._q = q; fn(p, id); }
    }
  }
  // is this plain box part of a building whose drawn shape is known? (asked up off the ground only)
  covered(p) {
    if (p.rec || p.h <= 2.5 || p.water) return false;
    let o = p.over; if (o === undefined) o = p.over = this.footprintOf(p);
    return !!(o && !o.removed && o.rec.hf);
  }
  footprintOf(p) {
    let x = 0, z = 0; const n = p.outer.length; for (const v of p.outer) { x += v[0] / n; z += v[1] / n; }
    for (const id of this.grid.get(Math.floor(x / this.cell) * 100003 + Math.floor(z / this.cell)) || []) {
      const q = this.polys[id]; if (!q.rec) continue;
      let k = 0; for (const v of p.outer) if (Collision.pip(x + (v[0] - x) * 0.8, z + (v[1] - z) * 0.8, q.outer)) k++;
      if (k >= n * 0.5) return q;
    }
    return null;
  }
  static pip(x, z, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j], xi = a[0], zi = a[1], xj = b[0], zj = b[1];   // (indexing: destructuring allocated iterators here)
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }
  // water is crossable wherever a road or path runs over it (a bridge); set by main once the surface index exists
  top(rec, x, z) { return topAt(rec, x, z); }
  blocks(p, x, z) { return !(p.water && this.passable && this.passable(x, z)); }
  inside(x, z, y = 0) {
    let hit = null;
    this.near(x, z, (p) => {
      const hf = y >= HIGH && p.rec && p.rec.hf;
      if (hit || y > (hf ? p.rec.top : p.h) || !this.blocks(p, x, z) || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz || (y >= HIGH && this.covered(p))) return;
      if (Collision.pip(x, z, p.outer) && !p.holes.some(h => Collision.pip(x, z, h)) && (!hf || y < topAt(p.rec, x, z))) hit = p;
    });
    return hit;
  }
  // highest top under (x, z) that something at height y is above (0: the ground): [height, poly]
  floorAt(x, z, y) {
    let top = 0, poly = null;
    this.near(x, z, (p) => {
      if (p.water || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) return;
      const hf = p.rec && p.rec.hf;
      if ((hf ? p.rec.top : p.h) <= top) return;
      if (!hf && (p.h > y + 0.2 || this.covered(p))) return;
      if (!(Collision.pip(x, z, p.outer) && !p.holes.some(h => Collision.pip(x, z, h)))) return;
      const t = hf ? topAt(p.rec, x, z) : p.h;
      if (t > top && t <= y + 0.2) { top = t; poly = p; }
    });
    return [top, poly];
  }
  // Push a circle (x,z,r) out of all nearby polygon edges. Returns corrected [x,z] and whether it hit.
  resolve(x, z, r, y = 0) {
    let hit = false;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      this.near(x, z, (p) => {
        const hf = y >= HIGH && p.rec && p.rec.hf;
        // (rise: a stair says how far one steps up onto it without a jump)
        if (y > (hf ? p.rec.top : p.h) - (p.rise || 0.2) || !this.blocks(p, x, z) || x < p.minx - r || x > p.maxx + r || z < p.minz - r || z > p.maxz + r || (y >= HIGH && this.covered(p))) return;
        if (hf) {
          const o = pushOut(p.rec, x, z, r, y + 0.2);
          if (o) { x = o[0]; z = o[1]; moved = hit = true; }
          return;
        }
        const ins = Collision.pip(x, z, p.outer) && !p.holes.some(h => Collision.pip(x, z, h));
        let best = 1e9, bx = 0, bz = 0;
        for (let ri = -1; ri < p.holes.length; ri++) {
          const ring = ri < 0 ? p.outer : p.holes[ri];
          for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const A = ring[j], C = ring[i], ax = A[0], az = A[1], cx = C[0], cz = C[1];
            const dx = cx - ax, dz = cz - az; const L2 = dx * dx + dz * dz || 1e-9;
            let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const px = ax + t * dx, pz = az + t * dz;
            const ex = x - px, ez = z - pz, d = Math.sqrt(ex * ex + ez * ez);
            if (d < best) { best = d; bx = px; bz = pz; }
          }
        }
        if (ins) {
          // inside: push out through the nearest edge
          const dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz) || 1e-6;
          x = bx + dx / d * r; z = bz + dz / d * r; moved = hit = true;
        } else if (best < r) {
          const dx = x - bx, dz = z - bz, d = best || 1e-6;
          x = bx + dx / d * r; z = bz + dz / d * r; moved = hit = true;
        }
      });
      if (!moved) break;
    }
    return [x, z, hit];
  }
}
