// The ground of a big round world: hills, cliffs and water on a ball, and everything on it that you can stand on or bump
// into. Rules only (three.js for its vectors): tools/world-check.mjs plays whole worlds with it.
//
// The middle of the ball is (0, 0, 0). A place is a direction from there; "height" is metres above radius R.
// The ground's height is worked out once on a grid over the six sides of a cube, and the picture is made from the same
// grid (draw.js), so what you see is what you stand on.
//
// A solid has its own axes (n up, e1, e2) and stands with its middle at (ox, oz) across them:
//   box  { w, l: half sizes, h: top, lo: bottom }      cyl { r, h, lo }        ramp { w, l, h0, h1: top at -e2 and at +e2, lo, or thick: a plank }
//   sph  { r, y: middle }  (you can stand on its top)  log { r, l, y } (a cylinder lying along e2)
// Heights are above R along n. thin: you can bump into it but not stand on it. soft: you can stand on it but pass through from
// below and the side. off: not there now. move(s, T): called every step for things that move; it changes h, lo, ox, oz, y or turn().
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = Math.PI / 180;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// a direction by latitude and longitude (90: the top)
export const dir = (lat, lon) => V(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D));
export const TALL = 1.7;

// ---- the cube the grid lies on: face 0..5, u and v -1..1 bent so the cells are about equally big
const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], UU = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [-1, 0, 0]], VV = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]];   // (the sides as WebGL has them, so a cube picture lies the same way)
export function faceDir(f, u, v, out = V()) { const a = Math.tan(u * Math.PI / 4), b = Math.tan(v * Math.PI / 4), n = AX[f], s = UU[f], t = VV[f]; return out.set(n[0] + s[0] * a + t[0] * b, n[1] + s[1] * a + t[1] * b, n[2] + s[2] * a + t[2] * b).normalize(); }
const FC = [0, 0, 0];
export function faceOf(x, y, z) {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); let f, m; if (ax >= ay && ax >= az) { f = x > 0 ? 0 : 1; m = ax; } else if (ay >= az) { f = y > 0 ? 2 : 3; m = ay; } else { f = z > 0 ? 4 : 5; m = az; }
  const s = UU[f], t = VV[f], k = 4 / Math.PI; FC[0] = f; FC[1] = Math.atan((x * s[0] + y * s[1] + z * s[2]) / m) * k; FC[2] = Math.atan((x * t[0] + y * t[1] + z * t[2]) / m) * k; return FC;
}

// ---- noise that knows no seams
const h3 = (x, y, z) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), L = (p, q, t) => p + (q - p) * t; return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c); }

// ---- lines over the ground (paths, creeks, canyons): how far a place is from one, in metres
export class Line {
  // pts: directions; loop: closed. Rounded through its points
  constructor(pts, R, loop = false) { const c = new THREE.CatmullRomCurve3(pts.map(p => p.clone().normalize()), loop, 'centripetal'), n = pts.length * 10; this.R = R; this.p = c.getPoints(n).map(p => p.normalize()); this.loop = loop; let s = 0; this.s = this.p.map((p, i) => (i ? (s += p.distanceTo(this.p[i - 1]) * R) : 0)); this.len = s; this.mid = this.p.reduce((a, p) => a.add(p), V()).multiplyScalar(1 / this.p.length); this.ext = Math.max(...this.p.map(p => p.distanceTo(this.mid))) * R; }
  // [distance, how far along 0..1]
  near(d) { let best = 1e9, at = 0; const q = d.distanceTo(this.mid) * this.R; if (q > this.ext + 30) return [q - this.ext, 0]; for (let i = 0; i + 1 < this.p.length; i++) { const a = this.p[i], b = this.p[i + 1], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = x * x + y * y + z * z || 1e-9, t = clamp(((d.x - a.x) * x + (d.y - a.y) * y + (d.z - a.z) * z) / l, 0, 1), e = (a.x + x * t - d.x) ** 2 + (a.y + y * t - d.y) ** 2 + (a.z + z * t - d.z) ** 2; if (e < best) { best = e; at = this.s[i] + (this.s[i + 1] - this.s[i]) * t; } } return [Math.sqrt(best) * this.R, at / (this.len || 1)]; }
  at(u) { const w = clamp(u, 0, 1) * this.len; let i = 1; while (i < this.s.length - 1 && this.s[i] < w) i++; const k = (w - this.s[i - 1]) / (this.s[i] - this.s[i - 1] || 1); return this.p[i - 1].clone().lerp(this.p[i], clamp(k, 0, 1)).normalize(); }
}

const NG = 128, NC = 30;   // cells of the ground, and of the finder for solids, along a side of the cube
export class Land {
  constructor(def) {
    this.def = def; this.R = def.R; this.N = NG; this.solids = []; this.movers = []; this.T = { t: 0, beat: 0 }; this._o = [0, 0, 0]; this._d = V(); this._q = V(); this._g = V(); this._a = V(); this._b = V();
    // the ground, once
    const N = NG, M = N + 1, H = this.H = new Float32Array(6 * M * M), P = this.P = new Float32Array(6 * M * M * 3), d = V(); for (let f = 0; f < 6; f++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = f * M * M + j * M + i; faceDir(f, i / N * 2 - 1, j / N * 2 - 1, d); H[k] = def.height(d); const p = def.paint ? def.paint(d, H[k]) : null; if (p) { P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2] || 0; } else P[k * 3] = P[k * 3 + 1] = 9; }
    this.cells = null;
  }
  // height of the bare ground in direction (x, y, z)
  ground(x, y, z) { const c = faceOf(x, y, z), N = NG, M = N + 1, a = (c[1] + 1) / 2 * N, b = (c[2] + 1) / 2 * N, i = Math.min(N - 1, a | 0), j = Math.min(N - 1, b | 0), s = a - i, t = b - j, k = c[0] * M * M + j * M + i, H = this.H; return s + t < 1 ? H[k] + (H[k + 1] - H[k]) * s + (H[k + M] - H[k]) * t : H[k + M + 1] + (H[k + M] - H[k + M + 1]) * (1 - s) + (H[k + 1] - H[k + M + 1]) * (1 - t); }
  gd(d) { return this.ground(d.x, d.y, d.z); }
  // what the ground is painted with there: [metres outside a path, metres outside the second stuff]
  painted(d) { const c = faceOf(d.x, d.y, d.z), M = NG + 1, i = Math.round((c[1] + 1) / 2 * NG), j = Math.round((c[2] + 1) / 2 * NG), k = (c[0] * M * M + j * M + i) * 3; return [this.P[k], this.P[k + 1]]; }
  kind(p) { const G = this.def.ground, q = this.painted(p); return q[0] < 0 && G.path ? G.path.kind : q[1] < 0 && G.second ? G.second.kind : G.base.kind; }
  water(d) { return this.def.water ? this.def.water(d) : -1e9; }
  // downhill at p, along the ground; its length is the slope (1: 45 degrees)
  slope(p, out = this._g) { const L = p.length(), u = this._d.copy(p).multiplyScalar(1 / L), a = this._a.set(u.y, u.z, u.x).cross(u).normalize(), b = this._b.crossVectors(u, a), e = 0.45, R = this.R, q = this._q, g = (v, k) => { q.copy(u).addScaledVector(v, k * e / R); return this.gd(q); }; const x = (g(a, 1) - g(a, -1)) / (2 * e), y = (g(b, 1) - g(b, -1)) / (2 * e); return out.copy(a).multiplyScalar(-x).addScaledVector(b, -y); }

  // ---------------------------------------------------------------- solids
  add(s) {
    s.n = s.n.clone().normalize(); const t = s.e2 ? s.e2.clone() : V(0.13, 1, 0.37); t.addScaledVector(s.n, -t.dot(s.n)); if (t.lengthSq() < 1e-6) t.set(1, 0, 0).addScaledVector(s.n, -s.n.x); s.e2 = t.normalize(); s.e1 = V().crossVectors(s.e2, s.n).normalize(); s.ox = s.ox || 0; s.oz = s.oz || 0; if (s.lo === undefined) s.lo = -3; if (s.k === 'ramp') s.h = Math.max(s.h0, s.h1); if (s.k === 'sph' || s.k === 'log') { s.h = s.y + s.r; s.lo = s.y - s.r; }
    s.i = this.solids.length; this.solids.push(s); if (s.move) { s.was = {}; this.movers.push(s); } this.cells = null; return s;
  }
  reach(s) { return s.k === 'cyl' || s.k === 'sph' ? s.r : Math.hypot(s.k === 'log' ? s.r : s.w, s.l); }
  // the finder: which solids are anywhere near each little square of the ground
  index() {
    const n = NC * NC * 6, C = this.cells = Array.from({ length: n }, () => []), mid = []; for (let f = 0; f < 6; f++) for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) mid.push(faceDir(f, (i + 0.5) / NC * 2 - 1, (j + 0.5) / NC * 2 - 1)); const cr = 0.042, c = V();
    for (const s of this.solids) { if (s.move && !s.range) continue; c.copy(s.n).multiplyScalar(this.R + Math.max(0, s.h)).addScaledVector(s.e1, s.ox).addScaledVector(s.e2, s.oz).normalize(); const a = Math.cos(Math.min(3, (this.reach(s) + 1.6 + (s.range || 0)) / this.R + cr)); for (let k = 0; k < n; k++) if (mid[k].dot(c) > a) C[k].push(s); }
    this.free = this.movers.filter(s => !s.range);
  }
  near(p) { if (!this.cells) this.index(); const c = faceOf(p.x, p.y, p.z); return this.cells[c[0] * NC * NC + Math.min(NC - 1, (c[2] + 1) / 2 * NC | 0) * NC + Math.min(NC - 1, (c[1] + 1) / 2 * NC | 0)]; }
  each(p, f) { const a = this.near(p); for (let i = 0; i < a.length; i++) if (!a[i].off) f(a[i]); const b = this.free; for (let i = 0; i < b.length; i++) if (!b[i].off) f(b[i]); }
  // p in a solid's own axes: across, along, up
  local(s, p, o = this._o) { o[0] = p.x * s.e1.x + p.y * s.e1.y + p.z * s.e1.z - s.ox; o[1] = p.x * s.e2.x + p.y * s.e2.y + p.z * s.e2.z - s.oz; o[2] = p.x * s.n.x + p.y * s.n.y + p.z * s.n.z - this.R; return o; }
  over(s, o, g = 0) { switch (s.k) { case 'box': case 'ramp': return Math.abs(o[0]) < s.w + g && Math.abs(o[1]) < s.l + g; case 'log': return Math.abs(o[0]) < s.r + g && Math.abs(o[1]) < s.l + g; default: return o[0] * o[0] + o[1] * o[1] < (s.r + g) * (s.r + g); } }
  top(s, o) { switch (s.k) { case 'ramp': return s.h0 + (s.h1 - s.h0) * clamp((o[1] / s.l + 1) / 2, 0, 1); case 'sph': return s.y + Math.sqrt(Math.max(0, s.r * s.r - o[0] * o[0] - o[1] * o[1])); case 'log': return s.y + Math.sqrt(Math.max(0, s.r * s.r - o[0] * o[0])); default: return s.h; } }
  bottom(s, o) { switch (s.k) { case 'ramp': return s.thick ? this.top(s, o) - s.thick : s.lo; case 'sph': return s.y - Math.sqrt(Math.max(0, s.r * s.r - o[0] * o[0] - o[1] * o[1])); case 'log': return s.y - Math.sqrt(Math.max(0, s.r * s.r - o[0] * o[0])); default: return s.lo; } }
  // the highest thing to stand on under feet at p (which is at height h), a step of `up` allowed. this.on: the solid, or null for the ground
  floor(p, h, up = 0.3) {
    let best = this.ground(p.x, p.y, p.z); this.on = null; const L = this.R + h, o = this._o;
    this.each(p, (s) => { if (s.thin) return; this.local(s, p, o); if (o[2] < -this.R * 0.5 || !this.over(s, o)) return; if (s.k === 'sph' && o[0] * o[0] + o[1] * o[1] > s.r * s.r * 0.8) return; if (s.k === 'log' && Math.abs(o[0]) > s.r * 0.88) return; const c = (o[2] + this.R) / L, t = h + (this.top(s, o) - o[2]) / Math.max(0.3, c); if (t > best && t <= h + up) { best = t; this.on = s; } });
    return best;
  }
  // how high the head can go: the lowest underside over p, above height h
  ceil(p, h) { let best = 1e9; const o = this._o; this.each(p, (s) => { if (s.soft) return; this.local(s, p, o); if (o[2] < -this.R * 0.5 || !this.over(s, o, 0.1)) return; const b = this.bottom(s, o); if (b > o[2] + 0.9 && h + b - o[2] < best) best = h + b - o[2]; }); return best; }
  // is a body with its feet at height h in something here?
  blocked(p, h, rad = 0) { if (this.ground(p.x, p.y, p.z) > h + 0.3) return true; let hit = false; const o = this._o; this.each(p, (s) => { if (hit || s.soft) return; this.local(s, p, o); if (o[2] > -this.R * 0.5 && this.over(s, o, rad) && o[2] < this.top(s, o) - 0.08 && o[2] + TALL * 0.9 > this.bottom(s, o)) hit = true; }); return hit; }
  // moves p out of whatever stands in the way of a body (radius rad, feet at height h, tall). The way out: this.n; what: this.hit
  resolve(p, h, rad = 0.35, tall = TALL, step = 0.3) {
    let hit = false; const o = this._o; this.hit = null; this.n = this.n || V();
    this.each(p, (s) => {
      if (s.soft) return; this.local(s, p, o); if (o[2] < -this.R * 0.5 || !this.over(s, o, rad)) return; const t = s.k === 'sph' || s.k === 'log' ? s.h : this.top(s, o); if (o[2] > t - step || o[2] + tall < (s.k === 'ramp' && s.thick ? t - s.thick : s.lo)) return;
      let dx = 0, dy = 0;
      if (s.k === 'sph') { const m = clamp(s.y - o[2], 0, tall), y = o[2] + m - s.y, r = Math.sqrt(Math.max(0, s.r * s.r - y * y)), d = Math.hypot(o[0], o[1]) || 1e-6, k = r + rad - d; if (k <= 0 || o[2] > s.y + s.r * 0.5) return; dx = o[0] / d * k; dy = o[1] / d * k; }
      else if (s.k === 'log') { const m = clamp(s.y - o[2], 0, tall), y = o[2] + m - s.y, r = Math.sqrt(Math.max(0, s.r * s.r - y * y)), ex = r + rad - Math.abs(o[0]), ey = s.l + rad - Math.abs(o[1]); if (ex <= 0 || o[2] > s.y + s.r * 0.6) return; if (ex < ey) dx = ex * Math.sign(o[0] || 1); else dy = ey * Math.sign(o[1] || 1); }
      else if (s.k === 'cyl') { const d = Math.hypot(o[0], o[1]) || 1e-6, k = s.r + rad - d; dx = o[0] / d * k; dy = o[1] / d * k; }
      else { const ex = s.w + rad - Math.abs(o[0]), ey = s.l + rad - Math.abs(o[1]); if (ex < ey) dx = ex * Math.sign(o[0] || 1); else dy = ey * Math.sign(o[1] || 1); }
      const L = Math.hypot(dx, dy); if (L < 1e-6) return; hit = true; this.hit = s; this.n.copy(s.e1).multiplyScalar(dx / L).addScaledVector(s.e2, dy / L); p.addScaledVector(this.n, Math.min(L, 0.5));
    });
    return hit;
  }
  // ---------------------------------------------------------------- things that move
  // turns a solid (and its place, when it stands off its middle) round its own up by a radians from how it was made
  static turn(s, a) { const b = s.base || (s.base = { e1: s.e1.clone(), e2: s.e2.clone() }), c = Math.cos(a), k = Math.sin(a); s.e1.copy(b.e1).multiplyScalar(c).addScaledVector(b.e2, k); s.e2.copy(b.e2).multiplyScalar(c).addScaledVector(b.e1, -k); }
  // everything goes on by dt; whoever stands on something (rider: { p, fwd, s }) goes with it
  step(dt, riders = []) {
    const T = this.T; T.dt = dt; T.t += dt; const held = []; for (const r of riders) if (r.s && r.s.move && !r.s.off) { const o = this.local(r.s, r.p, [0, 0, 0]), f = [r.fwd.dot(r.s.e1), r.fwd.dot(r.s.e2)]; held.push([r, o, f, this.top(r.s, o)]); }
    for (const s of this.movers) { s.move(s, T, dt); if (s.k === 'ramp') s.h = Math.max(s.h0, s.h1); else if (s.k === 'sph' || s.k === 'log') { s.h = s.y + s.r; s.lo = s.y - s.r; } }
    for (const [r, o, f, t] of held) { const s = r.s; if (s.off) continue; const up = o[2] + this.top(s, o) - t; r.p.copy(s.n).multiplyScalar(this.R + up).addScaledVector(s.e1, s.ox + o[0]).addScaledVector(s.e2, s.oz + o[1]); r.fwd.addScaledVector(s.e1, 0).copy(V().copy(s.e1).multiplyScalar(f[0]).addScaledVector(s.e2, f[1])); }
  }
}

// ---- a building place: a flat drawing (x to the right, z ahead, y up from the ground there) laid on the ball
export class Site {
  constructor(land, d, ahead, y0) { this.land = land; this.n = d.clone().normalize(); const t = (ahead || V(0, 1, 0)).clone(); t.addScaledVector(this.n, -t.dot(this.n)); if (t.lengthSq() < 1e-6) t.set(0, 0, 1).addScaledVector(this.n, -this.n.z); this.e2 = t.normalize(); this.e1 = V().crossVectors(this.e2, this.n).normalize(); this.y0 = y0 === undefined ? land.gd(this.n) : y0; }
  // a point in the middle of the world's axes
  p(x, y, z) { return this.n.clone().multiplyScalar(this.land.R + this.y0 + y).addScaledVector(this.e1, x).addScaledVector(this.e2, z); }
  // a direction on the ground x to the right, z ahead (over the round ground, so far things are right too)
  d(x, z) { const l = Math.hypot(x, z); if (l < 1e-6) return this.n.clone(); const a = l / this.land.R; return this.n.clone().multiplyScalar(Math.cos(a)).addScaledVector(this.e1, x / l * Math.sin(a)).addScaledVector(this.e2, z / l * Math.sin(a)); }
  // another place, x to the right and z ahead, turned by `turn` degrees (to the right), standing upright there
  at(x, z, turn = 0) { const d = this.d(x, z), t = turn * D; return new Site(this.land, d, this.e2.clone().multiplyScalar(Math.cos(t)).addScaledVector(this.e1, Math.sin(t))); }
  axes(turn) { const t = turn * D; return this.e2.clone().multiplyScalar(Math.cos(t)).addScaledVector(this.e1, Math.sin(t)); }
  // a solid in this drawing: x, z its middle, o.turn degrees to the right, heights above the ground here
  put(k, x, z, o) {
    const s = { ...o, k, n: this.n, e2: this.axes(o.turn || 0) }, e1 = V().crossVectors(s.e2, this.n), w = this.e1.clone().multiplyScalar(x).addScaledVector(this.e2, z); s.ox = w.dot(e1); s.oz = w.dot(s.e2); const y = this.y0; for (const q of ['h', 'lo', 'h0', 'h1', 'y']) if (s[q] !== undefined) s[q] += y; if (s.lo === undefined) s.lo = y - 4; s.y0 = y; return this.land.add(s);
  }
  box(x, z, w, l, h, o = {}) { return this.put('box', x, z, { ...o, w: w / 2, l: l / 2, h }); }        // (whole sizes)
  cyl(x, z, r, h, o = {}) { return this.put('cyl', x, z, { ...o, r, h }); }
  ramp(x, z, w, l, h0, h1, o = {}) { return this.put('ramp', x, z, { ...o, w: w / 2, l: l / 2, h0, h1 }); }
  ball(x, z, r, y, o = {}) { return this.put('sph', x, z, { ...o, r, y }); }
  log(x, z, r, l, y, o = {}) { return this.put('log', x, z, { ...o, r, l: l / 2, y }); }
}
