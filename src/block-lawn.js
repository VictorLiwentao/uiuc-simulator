// Leaves on the lawns and walks round the Main Quad (block.js CAMPUS): single photographed leaves under the big trees and
// blown about between them, and a thin litter round each trunk with the grass coming through. The campus is too large to
// strew once and for all, so the squares near you are strewn as you come and their meshes used again further on: what lies
// in a square is worked out from its place, so it is the same leaves whenever you come back.
import * as THREE from 'three';
import { U } from './env.js';
import { CAMPUS, inCampus, inTown } from './block.js';

export const LAWN = {
  C: 22, R: 56, slots: 40, per: 780,          // metres a square, metres strewn round you, squares at once, leaves a square at most
  tree: 90, turned: 260, open: 0.42,          // leaves round a green tree, round one that has turned, and on a square metre of open lawn
  size: 1.1, full: 20,                        // all leaves drawn up to `full` metres, a tenth at R
};
const rng = (seed) => { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class LawnLeaves {
  // kit: { leafGeo, mat, drift, cellOf, sets: { gold, red, elm, rust, sprig, dry }, noise } from block-green.js
  constructor(game, kit) {
    this.g = game; this.k = kit; this.group = new THREE.Group(); this.group.name = 'block-green-lawn'; game.scene.add(this.group);
    const T = game.trees, L = LAWN; this.trees = []; this.at = new Map(); this.slots = []; this.of = new Map(); this.v = -1; this.cx = this.cz = 1e9; this.want = [];
    for (let i = 0; i < T.x.length; i++) {
      if (T.k[i] === 2 || !inCampus(T.x[i], T.z[i], 6) || inTown(T.x[i], T.z[i], 4) || T.v[i] >= (T.rich ?? 1e9)) continue;
      const r = T.col[i * 4], g = T.col[i * 4 + 1], turned = r > g * 1.35 && T.col[i * 4 + 3] > 0.2, red = turned && r > g * 2.6, S = kit.sets, v = T.v[i];
      const t = { i, x: T.x[i], z: T.z[i], h: T.h[i], turned, set: red ? S.red : v === 0 ? S.gold : v === 1 ? S.rust : v === 2 ? S.sprig : v === 3 ? S.elm : S.gold, y: null };
      this.trees.push(t); const R = t.h * 0.55;
      for (let a = Math.floor((t.x - R) / L.C); a <= Math.floor((t.x + R) / L.C); a++) for (let b = Math.floor((t.z - R) / L.C); b <= Math.floor((t.z + R) / L.C); b++) { const k = a + ',' + b; let l = this.at.get(k); if (!l) this.at.set(k, l = []); l.push(t); }
    }
    this.litter();
  }
  slot() {
    const geo = this.k.leafGeo(), n = LAWN.per, al = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aLeaf', al);
    const m = new THREE.InstancedMesh(geo, this.k.mat, n); m.receiveShadow = true; m.name = 'block-leaves-lawn'; m.renderOrder = 1; m.count = 0; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), LAWN.C * 0.8); m.matrixAutoUpdate = false; this.group.add(m);
    return { m, al, x: new Float32Array(n), z: new Float32Array(n), up: new Float32Array(n), n: 0, key: '', done: false, cx: 0, cz: 0 };
  }
  // what lies in the square (a, b)
  strew(s, a, b) {
    const L = LAWN, { noise, cellOf, sets } = this.k, g = this.g, S = g.surface, x0 = a * L.C, z0 = b * L.C, M = s.m.instanceMatrix.array; let n = 0;
    const add = (x, z, pic, r) => {
      if (n >= L.per || x < x0 || x >= x0 + L.C || z < z0 || z >= z0 + L.C || !inCampus(x, z) || inTown(x, z)) return;
      const road = S.road(x, z, 0); if (road >= 0 && road <= 2 && r() < 0.55) return; if (g.collision.inside(x, z)) return;
      const lawn = road < 0 && S.lawn(x, z), k = pic[1] * L.size * (0.75 + 0.45 * r()), tilt = lawn ? 0.9 : 0.4, e = (r() - 0.5) * tilt, f = (r() - 0.5) * tilt, up = (lawn ? 0.045 + 0.05 * r() : 0.007 + 0.004 * r()) + k * 0.2 * (Math.abs(e) + Math.abs(f)), o = n * 16;
      _m.compose(_p.set(x, S.guess(x, z) + up, z), _q.setFromEuler(_e.set(e, r() * 6.283, f, 'YXZ')), _s.setScalar(k)); _m.toArray(M, o); s.x[n] = x; s.z[n] = z; s.up[n] = up;
      cellOf(pic[0], s.al.array, n * 4); s.al.array[n * 4 + 2] = (r() - 0.35) * 0.3; s.al.array[n * 4 + 3] = r(); n++;
    };
    const near = this.at.get(a + ',' + b) || [];
    for (const t of near) { const r = rng(t.i * 7919 + 13), N = (t.turned ? L.turned : L.tree) * (0.6 + 0.8 * r()); for (let i = 0; i < N; i++) { const w = r() * 6.283, d = Math.sqrt(-2 * Math.log(1 - r() * 0.985)) * t.h * 0.2, x = t.x + Math.cos(w) * d, z = t.z + Math.sin(w) * d, set = r() < 0.16 ? sets.dry : t.set, pic = set[Math.floor(r() * set.length)]; add(x, z, pic, rng(t.i * 131 + i)); } }
    { const r = rng(a * 73856093 ^ b * 19349663), all = near.length ? near[Math.floor(r() * near.length)].set : sets.elm; for (let i = 0; i < L.C * L.C * L.open; i++) { const x = x0 + r() * L.C, z = z0 + r() * L.C, q = r(), set = q < 0.25 ? sets.dry : q < 0.75 ? all : q < 0.9 ? sets.gold : sets.sprig, pic = set[Math.floor(r() * set.length)]; if (noise(x * 0.17, z * 0.17) > 0.25 + 0.6 * r()) add(x, z, pic, r); } }
    // in no order, so that the first part of them is an even thinning
    const r = rng(a * 31 + b); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); if (j === i) continue; for (let k = 0; k < 16; k++) { const t = M[i * 16 + k]; M[i * 16 + k] = M[j * 16 + k]; M[j * 16 + k] = t; } const A = s.al.array; for (let k = 0; k < 4; k++) { const t = A[i * 4 + k]; A[i * 4 + k] = A[j * 4 + k]; A[j * 4 + k] = t; } for (const B of [s.x, s.z, s.up]) { const t = B[i]; B[i] = B[j]; B[j] = t; } }
    s.n = n; s.done = false; s.cx = x0 + L.C / 2; s.cz = z0 + L.C / 2; s.m.instanceMatrix.needsUpdate = s.al.needsUpdate = true; s.m.boundingSphere.center.set(s.cx, 0.5 + S.guess(s.cx, s.cz), s.cz);
  }
  update(p) {
    const L = LAWN, snow = U.uSnow.value > 0.4, on = !snow && !this.g.indoors && p.x > CAMPUS[0] - L.R && p.x < CAMPUS[2] + L.R && p.z > CAMPUS[1] - L.R && p.z < CAMPUS[3] + L.R;
    if (this.group.visible !== on) this.group.visible = on; if (!on) return;
    const a = Math.floor(p.x / L.C), b = Math.floor(p.z / L.C);
    if (a !== this.cx || b !== this.cz) {
      this.cx = a; this.cz = b; this.want.length = 0; const n = Math.ceil(L.R / L.C), keep = new Set();
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = (a + i + 0.5) * L.C, z = (b + j + 0.5) * L.C, d = Math.hypot(i, j) * L.C; if (d > L.R || !inCampus(x, z, L.C * 0.7)) continue; const k = (a + i) + ',' + (b + j); keep.add(k); if (!this.of.has(k)) this.want.push([d, a + i, b + j, k]); }
      for (const [k, s] of this.of) if (!keep.has(k)) { const d = Math.hypot(s.cx - p.x, s.cz - p.z); if (d > L.R + L.C) { this.of.delete(k); s.key = ''; s.n = 0; s.m.count = 0; s.m.visible = false; } }
      this.want.sort((x, y) => y[0] - x[0]);
    }
    // a square a frame, the nearest first
    if (this.want.length) { const [, i, j, k] = this.want.pop(); let s = this.slots.find(q => !q.key); if (!s && this.slots.length < L.slots) this.slots.push(s = this.slot()); if (s) { s.key = k; this.of.set(k, s); this.strew(s, i, j); this.v = -1; } }
    for (const s of this.slots) { if (!s.key) continue; const d = Math.max(0, Math.abs(p.x - s.cx) - L.C / 2, Math.abs(p.z - s.cz) - L.C / 2), c = Math.ceil(s.n * (1 - 0.9 * smooth(L.full, L.R, d))); if (s.m.count !== c) s.m.count = c; s.m.visible = c > 0; }
    this.settle();
  }
  // set down for good on the ground as it is drawn, once footing.js knows it there
  settle() {
    const F = this.g.footing; if (!F || !F.ok || F.version === this.v) return; this.v = F.version; const h = LAWN.C / 2;
    for (const s of this.slots) {
      if (!s.key || s.done || F.inside(s.cx - h, s.cz - h) < 0.1 || F.inside(s.cx + h, s.cz + h) < 0.1 || F.inside(s.cx - h, s.cz + h) < 0.1 || F.inside(s.cx + h, s.cz - h) < 0.1) continue;
      s.done = true; const M = s.m.instanceMatrix.array; for (let i = 0; i < s.n; i++) { const y = F.at(s.x[i], s.z[i]); if (y === y) M[i * 16 + 13] = y + s.up[i]; } s.m.instanceMatrix.needsUpdate = true;
    }
    let dirty = false; const P = this.pos.array;
    for (const t of this.trees) { if (t.set2 || F.inside(t.x - 3, t.z - 3) < 0.1 || F.inside(t.x + 3, t.z + 3) < 0.1) continue; t.set2 = true; dirty = true; for (let i = t.from; i < t.from + t.verts; i++) { const y = F.at(P[i * 3], P[i * 3 + 2]); if (y === y) P[i * 3 + 1] = y + this.lift[i]; } }
    if (dirty) this.pos.needsUpdate = true;
  }
  // round each trunk: rings of the litter picture, thinning outwards
  litter() {
    const N = 16, pos = [], aD = [], idx = [], lift = [], S = this.g.surface, C = this.g.collision, noise = this.k.noise;
    for (const t of this.trees) {
      const k = Math.min(1.5, t.h / 12), R = [0.35, 0.8, 1.5, 2.6, 4.2].map(r => r * k), D = t.turned ? [0.9, 0.82, 0.6, 0.3, 0] : [0.62, 0.5, 0.32, 0.14, 0], first = t.from = pos.length / 3; t.verts = R.length * N;
      for (let j = 0; j < R.length; j++) for (let i = 0; i < N; i++) { const a = i / N * 6.283, q = j > 1 ? 0.7 + 0.6 * noise(t.x + Math.cos(a) * 1.7, t.z + Math.sin(a) * 1.7) : 1, x = t.x + Math.cos(a) * R[j] * q, z = t.z + Math.sin(a) * R[j] * q, road = S.road(x, z, 0); pos.push(x, S.guess(x, z) + 0.012, z); lift.push(0.012 + 0.02 * D[j]); aD.push(C.inside(x, z) ? 0 : D[j] * (road >= 0 && road <= 2 ? 0.3 : 1)); }
      for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = first + j * N + i, b = first + j * N + (i + 1) % N; idx.push(a, b + N, a + N, a, b, b + N); }
    }
    this.lift = lift; const g = new THREE.BufferGeometry(); g.setAttribute('position', this.pos = new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1)); g.setIndex(idx);
    const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(aD.length * 2), 2));
    if (!idx.length) return; const m = this.drift = new THREE.Mesh(g, this.k.drift); m.receiveShadow = true; m.name = 'block-drifts-lawn'; m.renderOrder = 1; m.frustumCulled = false; this.group.add(m);
  }
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
