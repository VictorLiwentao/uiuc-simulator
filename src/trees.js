// Trees: procedural prototypes, instanced. A near tier per variant, one far tier for all.
//
// Near prototypes are built like real trees: a trunk with a root flare, the main limbs, secondary branches grown out
// toward clumps of foliage on the crown's shell, twigs into each clump, and many small leaf-spray cards per clump
// (painted in foliage.js). The crown is hollow and lumpy, so the sky shows through it; the cards carry a bent normal
// (half crown, half clump) and an ambient-occlusion tint, and the shader adds leaf translucency where the sun shines
// through (shadowed by the sun's shadow map like any direct light). Bark is the shared photo texture (textures.js)
// with its normal map, or a painted fallback until the photos arrive (and on Low).
//
// Species (world.trees): 0 broadleaf, 1 elm, 2 conifer, 3 ornamental. Broadleaf trees come in three variants (maple,
// oak, honey locust) that share one trunk and main limbs; the Main Quad's trees are American elms. The trunk and main
// limbs of each species stay exactly as acts/squirrels.js mirrors them (squirrels climb them), so the first rng draws
// and the limb() calls for them must not change.
//
// The far tier is one instanced mesh whose cards are re-shaped per instance in the vertex shader (aShape: crown centre,
// radii and form: round, vase or cone), so each tree keeps its silhouette, size and colour across the LOD switch.
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_TEX, texUniforms } from './textures.js';
import { paintAtlas, cellUV, CELL, ATLAS } from './foliage.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BARK_UV = [0.875, 0.5];

// Geometry assembly helpers -----------------------------------------------------------
export class Proto {
  constructor() { this.id = 0; this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.face = []; this.bark = []; this.sph = []; }
  get n() { return this.pos.length / 3; }
  // tapered cylinder from a to b, radii r0 -> r1 (ring orientation as squirrels.js expects)
  limb(a, b, r0, r1, sides = 6, tone = 1) {
    const base = this.n;
    const d = new THREE.Vector3().subVectors(b, a); const len = d.length(); d.normalize();
    const t = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(d, t).normalize(), v = new THREE.Vector3().crossVectors(d, u);
    const C = Math.PI * (r0 + r1);
    const y0 = this._along || 0;
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= sides; i++) {
      const th = i / sides * Math.PI * 2; const r = j ? r1 : r0; const c = j ? b : a;
      const nx = u.x * Math.cos(th) + v.x * Math.sin(th), ny = u.y * Math.cos(th) + v.y * Math.sin(th), nz = u.z * Math.cos(th) + v.z * Math.sin(th);
      this.pos.push(c.x + nx * r, c.y + ny * r, c.z + nz * r); this.nor.push(nx, ny, nz);
      this.uv.push(BARK_UV[0], BARK_UV[1]);
      // darker low on the trunk and where limbs meet (a little ambient occlusion)
      const k = tone * (0.82 + 0.18 * Math.min(1, c.y / 0.3));
      this.col.push(k, k, k); this.face.push(d.x, d.y, d.z);
      this.bark.push(i / sides, y0 + j * len, C);
      this.sph.push(0, 0, 0);
    }
    for (let i = 0; i < sides; i++) { const a0 = base + i, a1 = base + i + 1, b0 = base + sides + 1 + i, b1 = b0 + 1; this.idx.push(a0, a1, b1, a0, b1, b0); }
  }
  // a curved branch through points pts with radii rs
  branch(pts, rs, sides) {
    let along = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      this._along = along; this.limb(pts[i], pts[i + 1], rs[i], rs[i + 1], sides, 0.95);
      along += pts[i].distanceTo(pts[i + 1]);
    }
    this._along = 0;
  }
  // a leaf card: centre c, half extents ax (sprite x) and ay (sprite up), shading normal nrm, colour, atlas cell
  card(c, ax, ay, nrm, col, cell, flip, sph) {
    const base = this.n;
    const [u0, v0, u1, v1] = (this.uvOf || cellUV)(cell);
    const fn = new THREE.Vector3().crossVectors(ax, ay).normalize();
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [i, j] of corners) {
      this.pos.push(c.x + ax.x * i + ay.x * j, c.y + ax.y * i + ay.y * j, c.z + ax.z * i + ay.z * j);
      this.nor.push(nrm.x, nrm.y, nrm.z);
      const iu = flip ? -i : i;
      this.uv.push(u0 + (iu + 1) * 0.5 * (u1 - u0), v0 + (1 - (j + 1) * 0.5) * (v1 - v0));
      // the twig end of a spray sits deeper in the clump: a touch darker
      const k = j < 0 ? 0.86 : 1.0;
      this.col.push(col[0] * k, col[1] * k, col[2] * k);
      this.face.push(fn.x, fn.y, fn.z);
      this.bark.push(this.id || 0, 0, 0);
      if (sph) this.sph.push(sph.x, sph.y, sph.z); else this.sph.push(0, 0, 0);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometry(far = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFace', new THREE.Float32BufferAttribute(this.face, 3));
    g.setAttribute('aBark', new THREE.Float32BufferAttribute(this.bark, 3));
    if (far) g.setAttribute('aSph', new THREE.Float32BufferAttribute(this.sph, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

const UP = V(0, 1, 0);
export function randUnit(r) { const a = r() * 6.2832, z = 2 * r() - 1, s = Math.sqrt(1 - z * z); return V(Math.cos(a) * s, z, Math.sin(a) * s); }
export function perpTo(v, n) { const p = v.clone().addScaledVector(n, -v.dot(n)); return p.lengthSq() < 1e-6 ? new THREE.Vector3().crossVectors(n, Math.abs(n.x) < 0.9 ? V(1, 0, 0) : V(0, 0, 1)).normalize() : p.normalize(); }
function closestOnSeg(p, a, b, tMin = 0, tMax = 1) {
  const ab = new THREE.Vector3().subVectors(b, a); const t = Math.min(tMax, Math.max(tMin, new THREE.Vector3().subVectors(p, a).dot(ab) / Math.max(ab.lengthSq(), 1e-9)));
  return { t, p: a.clone().addScaledVector(ab, t) };
}

// Crown shapes (unit height; x/z also scale by the instance's spread). F gives the far tier the same envelope.
// form: 0 round, 1 cone, 2 vase
const SPEC = {
  maple: { k: 0, cc: V(0, 0.65, 0), rx: 0.36, ry: 0.31, form: 0, clumps: 58, per: 3, clumpR: 0.062, card: [0.12, 0.15], cells: [CELL.broad, CELL.maple, CELL.broad2], sec: 14, lump: 0.12, chaos: 0.75, droop: 0.1 },
  oak: { k: 0, cc: V(0, 0.63, 0), rx: 0.41, ry: 0.29, form: 0, clumps: 44, per: 3, clumpR: 0.075, card: [0.13, 0.16], cells: [CELL.oak, CELL.broad2], sec: 13, lump: 0.2, chaos: 0.8, droop: 0.05, gnarl: 0.05 },
  locust: { k: 0, cc: V(0, 0.67, 0), rx: 0.39, ry: 0.27, form: 0, clumps: 48, per: 3, clumpR: 0.07, card: [0.12, 0.15], cells: [CELL.locust], sec: 12, lump: 0.16, chaos: 0.6, droop: 0.15 },
  elm: { k: 1, cc: V(0, 0.76, 0), rx: 0.47, ry: 0.22, form: 2, clumps: 70, per: 3, clumpR: 0.06, card: [0.1, 0.13], cells: [CELL.elm, CELL.elm2], sec: 15, lump: 0.1, chaos: 0.8, droop: 0.45, hang: 0.55 },
  conifer: { k: 2, cc: V(0, 0.56, 0), rx: 0.3, ry: 0.44, form: 1, cells: [CELL.spruce, CELL.pine] },
  orn: { k: 3, cc: V(0, 0.63, 0), rx: 0.43, ry: 0.3, form: 0, clumps: 32, per: 3, clumpR: 0.075, card: [0.14, 0.17], cells: [CELL.orn, CELL.broad], sec: 10, lump: 0.12, chaos: 0.75, droop: 0.12 },
  // a garden shrub (planters, foundation beds): leafy right down to the mulch, no trunk to speak of
  shrub: { k: 3, cc: V(0, 0.47, 0), rx: 0.5, ry: 0.56, form: 0, clumps: 30, per: 3, clumpR: 0.12, card: [0.24, 0.31], cells: [CELL.orn, CELL.broad2, CELL.elm2], sec: 6, lump: 0.18, chaos: 0.95, droop: 0.04 },
};
const VARIANTS = ['maple', 'oak', 'locust', 'elm', 'conifer', 'orn', 'shrub'];
const SHRUB = 6, SHRUB_FAR = 90;    // shrubs are not drawn beyond SHRUB_FAR metres (less on lower presets)

// a point on the crown's shell and its outward normal
function shellPoint(S, r) {
  if (S.form === 2) {
    // American elm: a broad umbrella on arching limbs; the outer rim weeps down in curtains
    const rho = Math.sqrt(0.06 + 0.94 * r()), az = r() * 6.2832;
    let y = S.cc.y + S.ry * (1 - 1.25 * rho * rho) - r() * 0.05;
    if (rho > 0.78 && r() < 0.55) y -= r() * 0.14 * (rho - 0.7) / 0.3;
    const p = V(Math.cos(az) * rho * S.rx, y, Math.sin(az) * rho * S.rx);
    const n = V(p.x / S.rx * 1.1, 0.9 - 0.6 * rho * rho + 0.2, p.z / S.rx * 1.1).normalize();
    return { p, n };
  }
  const d = randUnit(r);
  if (d.y < -0.55) d.y = -0.55 - (d.y + 0.55) * 0.3;
  d.normalize();
  const az = Math.atan2(d.z, d.x);
  const lumpy = 1 + S.lump * (Math.sin(az * 3 + S.cc.y * 40) * 0.6 + Math.sin(az * 5 + d.y * 4) * 0.4) * (0.6 + 0.4 * r());
  const f = (0.8 + 0.2 * r()) * lumpy;
  const p = V(d.x * S.rx * f, S.cc.y + d.y * S.ry * f, d.z * S.rx * f);
  const n = V(d.x / S.rx, d.y / S.ry * 0.8 + 0.25, d.z / S.rx).normalize();
  return { p, n };
}

// leaf cards of one clump at C (crown normal cn)
function clumpCards(P, S, r, C, cn, cells, scale = 1, count = S.per) {
  const cr = S.clumpR * scale, E = C.clone().addScaledVector(cn, -cr * 0.3);     // (about where the twig ends)
  for (let k = 0; k < count; k++) {
    const o = randUnit(r).multiplyScalar(Math.cbrt(r()) * cr);
    if (o.dot(cn) < -0.3 * cr) o.addScaledVector(cn, cr * 0.6);
    const p = C.clone().add(o);
    const ln = o.lengthSq() > 1e-8 ? o.clone().normalize() : cn.clone();
    const out = cn.clone().multiplyScalar(0.55).addScaledVector(ln, 0.45).normalize();
    const fn = out.clone().addScaledVector(randUnit(r), S.chaos).normalize();
    // hanging sprays (elm) stand more upright, so they are seen from below too
    if (S.hang) { fn.y *= 1 - S.hang; fn.normalize(); }
    const up0 = out.clone().multiplyScalar(0.6).add(V(0, 0.55 - S.droop * 1.4, 0)).normalize();
    up0.addScaledVector(p.clone().sub(E).multiplyScalar(1 / cr), 0.7);
    let ay = perpTo(up0, fn);
    ay.applyAxisAngle(fn, (r() - 0.5) * 1.3);
    const ax = new THREE.Vector3().crossVectors(ay, fn).normalize();
    const s = (S.card[0] + r() * (S.card[1] - S.card[0])) * scale;
    // the spray sits on the twig: its stalk reaches back toward the twig's end, its tips point outward
    const c = p.clone().lerp(E, 0.3).addScaledVector(ay, s * 0.36);
    const nrm = cn.clone().multiplyScalar(0.6).addScaledVector(ln, 0.4).add(V(0, 0.12, 0)).normalize();
    // ambient occlusion: deep in the crown and under a clump is darker; sunny outer tips a little yellower
    const rel = V(p.x / S.rx, (p.y - S.cc.y) / S.ry, p.z / S.rx).length();
    let ao = 0.42 + 0.58 * THREE.MathUtils.smoothstep(rel, 0.35, 1.0);
    ao *= 0.8 + 0.2 * (ln.y * 0.5 + 0.5);
    ao *= 0.78 + 0.22 * THREE.MathUtils.smoothstep(cn.y, -0.6, 0.5);
    const sunny = THREE.MathUtils.smoothstep(cn.y, 0.2, 0.9) * THREE.MathUtils.smoothstep(rel, 0.8, 1.05);
    const v = (r() - 0.5) * 0.14;
    P.card(c, ax.multiplyScalar(s * 0.5), ay.multiplyScalar(s * 0.5), nrm,
      [ao * (1 + v + 0.08 * sunny), ao * (1 + v * 0.6 + 0.05 * sunny), ao * (1 - v * 0.4 - 0.12 * sunny)], cells[Math.floor(r() * cells.length)], r() < 0.5);
  }
}

// grow a deciduous crown on the given main limbs (segments [{a, b}]) toward clumps on the shell
function grow(P, S, r, limbs) {
  // clump centres: spread out over the shell (gaps between them let the sky through)
  const clumps = [];
  const minD = S.clumpR * 1.35;
  for (let i = 0; i < S.clumps; i++) {
    let best = null;
    for (let tries = 0; tries < 24; tries++) {
      const c = shellPoint(S, r);
      // the last few sit deeper, along the limbs, so the crown is not an empty shell from below
      if (i > S.clumps * 0.85) { const f = 0.6 + 0.2 * r(); c.p.set(c.p.x * f, S.cc.y + (c.p.y - S.cc.y) * f - S.ry * 0.15, c.p.z * f); }
      if (clumps.every(q => q.p.distanceToSquared(c.p) > minD * minD)) { best = c; break; }
      if (!best) best = c;
    }
    clumps.push(best);
  }
  // secondary branches: one per group of clumps (farthest-point seeds, nearest assignment)
  const seeds = [clumps[0]];
  while (seeds.length < S.sec) {
    let bi = 0, bd = -1;
    clumps.forEach((c, i) => { const d = Math.min(...seeds.map(s => s.p.distanceToSquared(c.p))); if (d > bd) { bd = d; bi = i; } });
    seeds.push(clumps[bi]);
  }
  const groups = seeds.map(() => []);
  for (const c of clumps) { let bi = 0, bd = 1e9; seeds.forEach((s, i) => { const d = s.p.distanceToSquared(c.p); if (d < bd) { bd = d; bi = i; } }); groups[bi].push(c); }
  groups.forEach((g) => {
    if (!g.length) return;
    const cen = g.reduce((a, c) => a.add(c.p), V(0, 0, 0)).multiplyScalar(1 / g.length);
    const T = cen.clone(); T.x *= 0.86; T.z *= 0.86; T.y -= S.clumpR * 0.5;
    // start on the main limb that heads the most toward this group
    let best = null, bs = -1e9;
    for (const L of limbs) {
      const dir = V(L.b.x, 0, L.b.z).normalize(), td = V(T.x, 0, T.z).normalize();
      const q = closestOnSeg(T, L.a, L.b, 0.45, 1);
      const sc = dir.dot(td) * 2 - q.p.distanceTo(T);
      if (sc > bs) { bs = sc; best = q.p; }
    }
    const A = best;
    const mid = A.clone().lerp(T, 0.5); mid.y += 0.05 + S.droop * 0.06;
    if (S.gnarl) mid.add(randUnit(r).multiplyScalar(S.gnarl));
    const r0 = 0.0085, r1 = 0.0035;
    P.branch([A, mid, T], [r0, (r0 + r1) / 2, r1], 4);
    // leaves along the outer half of the branch too
    const crownN = (p) => V(p.x / S.rx, (p.y - S.cc.y) / S.ry * 0.8 + 0.25, p.z / S.rx).normalize();
    for (const t of [0.45, 0.85]) { const p = mid.clone().lerp(T, t); clumpCards(P, S, r, p, crownN(p), S.cells, 0.9, 1); }
    // twigs from the branch into each clump (leafy along the way), then the clump's leaves
    for (const c of g) {
      const q1 = closestOnSeg(c.p, mid, T, 0, 1), q0 = closestOnSeg(c.p, A, mid, 0.5, 1);
      let q = q1.p.distanceToSquared(c.p) < q0.p.distanceToSquared(c.p) ? q1.p : q0.p;
      // spread the twigs' starts along the branch (no starburst from one point)
      if (q === q1.p) q = mid.clone().lerp(T, Math.max(0.15, q1.t - r() * 0.35));
      const end = c.p.clone().addScaledVector(c.n, -S.clumpR * 0.2);
      const L = q.distanceTo(end);
      if (L > 0.02) P.branch([q, end], [0.0022, 0.0009], 3);
      if (L > 0.07) {
        const p = q.clone().lerp(end, 0.45 + r() * 0.2);
        clumpCards(P, S, r, p, c.n.clone().lerp(crownN(p), 0.5).normalize(), S.cells, 0.85, 1);
        clumpCards(P, S, r, c.p, c.n, S.cells, 1, S.per - 1);
      } else clumpCards(P, S, r, c.p, c.n, S.cells);
    }
  });
}

// All prototypes are unit height (scaled by instance). Trunk and main limbs mirror acts/squirrels.js.
function broadleaf(name) {
  const S = SPEC[name];
  const P = new Proto(), r = rng(1);
  P.limb(V(0, 0, 0), V(0, 0.42, 0), 0.03, 0.022, 7);
  P.limb(V(0, 0, 0), V(0, 0.05, 0), 0.043, 0.029, 7, 0.9);    // root flare
  const limbs = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.28 + r() * 0.6;
    const tip = V(Math.cos(a) * 0.22, 0.58 + r() * 0.16, Math.sin(a) * 0.22);
    P.limb(V(0, 0.38, 0), tip, 0.016, 0.006, 5); limbs.push({ a: V(0, 0.38, 0), b: tip });
  }
  // a leader up the middle
  P.limb(V(0, 0.42, 0), V(0.01, 0.74, -0.01), 0.02, 0.006, 5); limbs.push({ a: V(0, 0.42, 0), b: V(0.01, 0.74, -0.01) });
  grow(P, S, rng({ maple: 11, oak: 12, locust: 13 }[name]), limbs);
  return P.geometry();
}
function elm() {
  const S = SPEC.elm;
  const P = new Proto(), r = rng(2);
  P.limb(V(0, 0, 0), V(0, 0.3, 0), 0.03, 0.024, 7);
  P.limb(V(0, 0, 0), V(0, 0.045, 0), 0.045, 0.03, 7, 0.9);
  const limbs = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.28 + r() * 0.5;
    const mid = V(Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13), tip = V(Math.cos(a) * 0.33, 0.8 + r() * 0.1, Math.sin(a) * 0.33);
    P.limb(V(0, 0.28, 0), mid, 0.018, 0.012, 5); P.limb(mid, tip, 0.012, 0.005, 5);
    limbs.push({ a: mid, b: tip }, { a: V(0, 0.28, 0), b: mid });
  }
  grow(P, S, rng(21), limbs);
  return P.geometry();
}
function conifer() {
  const S = SPEC.conifer;
  const P = new Proto(), r = rng(3);
  P.limb(V(0, 0, 0), V(0, 1, 0), 0.025, 0.004, 6);
  const q = rng(31);
  // whorls of drooping branches, each carrying sprays that lie along it
  for (let y = 0.13; y < 0.97; y += 0.05 + q() * 0.015) {
    const t = (y - 0.12) / 0.88, L = 0.025 + 0.29 * Math.pow(1 - t, 0.95);
    const nb = t > 0.8 ? 3 : 5, a0 = q() * 6.28;
    for (let b = 0; b < nb; b++) {
      const a = a0 + b / nb * 6.28 + (q() - 0.5) * 0.6, len = L * (0.8 + q() * 0.3);
      const dir = V(Math.cos(a), 0, Math.sin(a));
      const A = V(0, y, 0), E = A.clone().addScaledVector(dir, len); E.y -= len * (0.18 + q() * 0.15);
      const M = A.clone().lerp(E, 0.5); M.y += len * 0.06;
      if (t < 0.85) P.branch([A, M, E], [0.006 * (1 - t * 0.6), 0.0035, 0.0015], 3);
      const n = Math.max(2, Math.round(len / 0.045));
      for (let k = 0; k < n; k++) {
        const f = (k + 0.6) / n, p = (f < 0.5 ? A.clone().lerp(M, f * 2) : M.clone().lerp(E, f * 2 - 1));
        p.addScaledVector(randUnit(q), 0.012);
        const cn = V(dir.x, 0.55 - t * 0.2, dir.z).normalize();
        // sprays lie along the branch, tilted every which way about it (seen from the side as well as from above)
        const fn = V(0, 1, 0).addScaledVector(dir, 0.3 + q() * 0.4).addScaledVector(randUnit(q), 0.5).normalize().applyAxisAngle(dir, (q() - 0.5) * 2.2);
        let ay = perpTo(dir.clone().add(V(0, -0.15, 0)), fn); ay.applyAxisAngle(fn, (q() - 0.5) * 0.7);
        const ax = new THREE.Vector3().crossVectors(ay, fn).normalize();
        const s = (0.13 + q() * 0.05) * Math.min(1, 0.5 + len * 3);
        const c = p.clone().addScaledVector(ay, s * 0.1);
        const ao = (0.5 + 0.5 * f) * (0.7 + 0.3 * t) * (0.85 + q() * 0.25);
        P.card(c, ax.multiplyScalar(s * 0.5), ay.multiplyScalar(s * 0.5), cn.clone().add(V(0, 0.15, 0)).normalize(), [ao, ao, ao], S.cells[Math.floor(q() * S.cells.length)], q() < 0.5);
      }
    }
  }
  // the leader's tip
  for (let k = 0; k < 3; k++) {
    const fn = randUnit(q); const ay = perpTo(UP, fn); const ax = new THREE.Vector3().crossVectors(ay, fn).normalize();
    P.card(V(0, 0.95, 0), ax.multiplyScalar(0.035), ay.multiplyScalar(0.05), UP, [1, 1, 1], CELL.spruce, false);
  }
  void r;
  return P.geometry();
}
function ornamental() {
  const S = SPEC.orn;
  const P = new Proto(), r = rng(4);
  P.limb(V(0, 0, 0), V(0, 0.35, 0), 0.04, 0.03, 6);
  P.limb(V(0, 0, 0), V(0, 0.04, 0), 0.055, 0.04, 6, 0.9);
  const limbs = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); const tip = V(Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25); P.limb(V(0, 0.32, 0), tip, 0.02, 0.008, 5); limbs.push({ a: V(0, 0.32, 0), b: tip }); }
  grow(P, S, rng(41), limbs);
  return P.geometry();
}
function shrub() {
  const S = SPEC.shrub;
  const P = new Proto(), r = rng(6);
  // a few stems fanning out of the ground
  const limbs = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.28 + r() * 0.7, tip = V(Math.cos(a) * 0.3, 0.55 + r() * 0.25, Math.sin(a) * 0.3);
    P.limb(V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), tip, 0.012, 0.005, 4, 0.85); limbs.push({ a: V(0, 0.02, 0), b: tip });
  }
  grow(P, S, rng(61), limbs);
  // the skirt: sprays low around the base so the bush meets the mulch
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 6.28 + r() * 0.3, rr = S.rx * (0.75 + r() * 0.2), p = V(Math.cos(a) * rr, 0.1 + r() * 0.12, Math.sin(a) * rr);
    clumpCards(P, S, r, p, V(Math.cos(a), -0.1, Math.sin(a)).normalize(), S.cells, 0.9, 2);
  }
  return P.geometry();
}
// Far tier: a short trunk and 10 cards whose centres (aSph, a point in the unit ball) the vertex shader places in
// each instance's crown; position holds the card's corner offsets (unit = crown radius).
function farProto() {
  const P = new Proto(), r = rng(5);
  P.limb(V(0, 0, 0), V(0, 0.46, 0), 0.028, 0.02, 3);
  const N = 10;
  for (let i = 0; i < N; i++) {
    // Fibonacci sphere, slightly flattened underneath, pulled in from the shell
    const y = 1 - 2 * (i + 0.5) / N, rr = Math.sqrt(1 - y * y), a = i * 2.39996;
    const s = V(Math.cos(a) * rr, y < -0.3 ? -0.3 + (y + 0.3) * 0.6 : y, Math.sin(a) * rr).multiplyScalar(0.55 + 0.15 * r());
    const fn = s.clone().normalize().multiplyScalar(0.5).add(randUnit(r)).normalize();
    const ay = perpTo(UP, fn).applyAxisAngle(fn, (r() - 0.5) * 1.2), ax = new THREE.Vector3().crossVectors(ay, fn).normalize();
    const ao = 0.46 + 0.32 * (s.y * 0.5 + 0.5);
    P.card(V(0, 0, 0), ax.multiplyScalar(0.62), ay.multiplyScalar(0.62), s.clone().normalize(), [ao, ao, ao], CELL.far, r() < 0.5, s);
  }
  return P.geometry(true);
}

// Materials ---------------------------------------------------------------------------
const VERT_PARS = /* glsl */`
uniform float uTime; uniform vec2 uWind;
attribute vec3 aFace; attribute vec3 aBark; attribute vec4 aTint;
varying vec3 vFace; varying vec4 vTint;   // vTint.x < 0 marks bark
float vLeaf;
#ifndef TREE_FAR
varying vec3 vBark; varying float vGone;
#endif
#ifdef TREE_FAR
attribute vec3 aSph; attribute vec4 aShape;
#endif
`;
// far cards: place the card centre in this instance's crown (and give it the crown's normal)
const FAR_NORMAL = /* glsl */`
  vLeaf = aBark.z > 0.0 ? 0.0 : 1.0;
  vec3 objectNormal = vec3( normal );
  #ifdef TREE_FAR
  vec3 farC = vec3(0.0); float farK = 1.0;
  if (vLeaf > 0.5) {
    // each tree sets its clumps a little further out or in, so no two far crowns are the same ball
    vec2 fh = fract(sin(vec2(dot(aSph, vec3(12.9, 78.2, 37.7)) + dot(instanceMatrix[3].xz, vec2(0.37, 0.71))) + vec2(0.0, 2.4)) * 4375.85);
    vec3 s = aSph * (0.8 + 0.5 * fh.x); farK = 0.74 + 0.4 * fh.y; float cy = aShape.x, rx = aShape.y, ry = aShape.z;
    if (aShape.w > 0.5 && aShape.w < 1.5) {
      float t = clamp(s.y * 0.62 + 0.45, 0.0, 1.0);
      vec2 dxz = normalize(s.xz + vec2(1e-4, 0.0));
      float rr = rx * pow(1.0 - t, 0.9) * min(1.0, length(s.xz) * 1.6);
      farC = vec3(dxz.x * rr, cy - ry + 2.0 * ry * t, dxz.y * rr);
      objectNormal = normalize(vec3(dxz.x, 0.6, dxz.y));
    } else if (aShape.w > 1.5) {
      float rho = min(1.0, length(s.xz) * 1.6);
      vec2 dxz = normalize(s.xz + vec2(1e-4, 0.0));
      farC = vec3(dxz.x * rho * rx, cy + ry * (0.85 - 1.2 * rho * rho) + s.y * ry * 0.5, dxz.y * rho * rx);
      objectNormal = normalize(vec3(dxz.x * rho, 0.9 - 0.5 * rho * rho, dxz.y * rho));
    } else {
      farC = vec3(s.x * rx, cy + s.y * ry * 1.05, s.z * rx);
      objectNormal = normalize(vec3(s.x, s.y + 0.35, s.z));
    }
  }
  #endif
`;
const BEGIN = /* glsl */`
  vec3 transformed = vec3( position );
  #ifdef TREE_FAR
  if (vLeaf > 0.5) {
    transformed = farC + position * farK * (aShape.w > 0.5 && aShape.w < 1.5 ? aShape.y * 0.75 : aShape.y);
    if (aShape.w > 0.5 && aShape.w < 1.5) vMapUv.x += 0.25;
  }
  #endif
  #ifdef USE_ALPHAHASH
    vPosition = vec3( position );
  #endif
  vTint = vLeaf > 0.5 ? aTint : vec4(-1.0);
  #ifdef TREE_PHOTO
  if (vLeaf > 0.5 && aBark.x > aTint.w) transformed = vec3(0.0);   // fallen already
  #endif
  #ifndef TREE_FAR
  vBark = vec3(aBark.x, aBark.y * length(instanceMatrix[1].xyz), aBark.z * length(instanceMatrix[0].xyz));
  // how far this tree's trunk has gone from the camera's way: sooner when it stands across the view (between the camera
  // and the player), at arm's length when off to one side
  #ifdef TREE_ROUND
  float footD = distance((modelMatrix * instanceMatrix * vec4(0.0, 0.1, 0.0, 1.0)).xyz, cameraPosition);   // (planets: up is not y)
  #else
  float footD = distance((modelMatrix * instanceMatrix[3]).xz, cameraPosition.xz);
  #endif
  vGone = max(smoothstep(1.9, 1.1, footD), smoothstep(4.5, 3.2, footD) * (1.0 - smoothstep(0.9, 1.1, abs((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).x))));
  #ifdef TREE_ROUND
  { vec3 crown = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.62, 0.0, 1.0)).xyz;   // (planets: a crown the camera flies through, or that fills the way to the player, goes as a whole)
    vGone = max(vGone, (1.0 - smoothstep(2.6, 4.2, length(crown.xy))) * smoothstep(-4.5, -3.0, -crown.z) * (1.0 - smoothstep(4.2, 6.0, -crown.z))); }
  #endif
  // twigs stay about a pixel wide (up to four times their girth): thinner they vanish, and their leaves hang in the air
  if (vLeaf < 0.5) {
    float sc = length(instanceMatrix[0].xyz), rad = aBark.z * 0.159 * sc;
    transformed += normal * clamp(0.0015 * length((modelViewMatrix * instanceMatrix * vec4(position, 1.0)).xyz) / projectionMatrix[1][1] - rad, 0.0, rad * 3.0) / sc;
  }
  #endif
  vFace = (modelViewMatrix * instanceMatrix * vec4(aFace, 0.0)).xyz;
  {
    vec3 ip = instanceMatrix[3].xyz;
    float ph = ip.x * 0.11 + ip.z * 0.07;
    float gust = 0.6 + 0.4 * sin(uTime * 0.35 + ip.x * 0.01);
    float sway = (sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.25) * gust;
    float hgt = max(transformed.y - 0.3, 0.0);
    transformed.x += sway * 0.016 * hgt * uWind.x;
    transformed.z += sway * 0.016 * hgt * uWind.y;
    if (vLeaf > 0.5) transformed += aFace * sin(uTime * 4.3 + transformed.x * 37.0 + transformed.z * 23.0 + ph) * 0.0022 * hgt * (0.6 + length(uWind));
  }
`;
// the shadow pass sways the same way (or the leaves would shadow themselves out of step)
const DEPTH_BEGIN = /* glsl */`
  vec3 transformed = vec3( position );
  {
    float lf = aBark.z > 0.0 ? 0.0 : 1.0;
    #ifdef TREE_PHOTO
    if (lf > 0.5 && aBark.x > aTint.w) transformed = vec3(0.0);
    #endif
    vec3 ip = instanceMatrix[3].xyz;
    float ph = ip.x * 0.11 + ip.z * 0.07;
    float gust = 0.6 + 0.4 * sin(uTime * 0.35 + ip.x * 0.01);
    float sway = (sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.25) * gust;
    float hgt = max(transformed.y - 0.3, 0.0);
    transformed.x += sway * 0.016 * hgt * uWind.x;
    transformed.z += sway * 0.016 * hgt * uWind.y;
    if (lf > 0.5) transformed += aFace * sin(uTime * 4.3 + transformed.x * 37.0 + transformed.z * 23.0 + ph) * 0.0022 * hgt * (0.6 + length(uWind));
  }
`;
// alpha: cards seen edge-on fade out, sooner close by, where one is a smear across the view. The cut itself is ours, not
// three.js's: with MSAA the edge's half-way line stays where it was drawn (three.js starts its ramp there, which takes
// half a pixel off every leaf all round: thin leaves turned to beads and hedges to flecks on phones).
const ALPHA = /* glsl */`
  {
    #ifndef TREE_DEPTH
    float fl0 = length(vViewPosition);
    #endif
    if (vLeaf > 0.5) {
      #ifndef TREE_DEPTH
      float fl = length(vFace);
      float nearC = 1.0 - smoothstep(9.0, 32.0, fl0);
      if (fl > 0.1) diffuseColor.a *= smoothstep(0.02 + 0.13 * nearC, 0.2 + 0.24 * nearC, abs(dot(vFace / fl, normalize(vViewPosition)))) * 1.06;
      #endif
    } else diffuseColor.a = 1.0;
    #ifdef TREE_DEPTH
    if (diffuseColor.a < 0.5) discard;
    #else
    #ifdef ALPHA_TO_COVERAGE
    if (vLeaf > 0.5) diffuseColor.a = clamp((diffuseColor.a - 0.5) / max(fwidth(diffuseColor.a), 1e-4) + 0.5, 0.0, 1.0);
    #else
    diffuseColor.a = step(0.5, diffuseColor.a);
    #endif
    #ifndef TREE_FAR
    // A camera that ends up inside a crown (swinging under it, a tight corner) sees through it: leaves and twigs thin out
    // over the last few metres. The trunk goes as one piece (vGone, by how near its foot is), so no dark stump of it is
    // left standing in the picture. Through MSAA's samples where there are any, with a fine grain either way.
    // leaves between the camera and the one you play (uSee: where, as the camera sees it; w: how wide, 0: not at all) thin out
    // too. In the big worlds, and wider and a little past you in the suit's race, whose swings go down between the trees
    float inWay = 0.0;
    #ifdef TREE_SEE
    if (uSee.w > 0.0) { float k = dot(-vViewPosition, uSee.xyz) / dot(uSee.xyz, uSee.xyz), past = uSee.w > 1.0 ? 0.35 : 0.0; inWay = smoothstep(2.7 * uSee.w, 1.3 * uSee.w, length(-vViewPosition - uSee.xyz * k)) * step(0.0, k) * smoothstep(1.0 + past, 0.9 + past, k) * (vLeaf > 0.5 ? 0.95 : TREE_SEE); }
    #endif
    if (fl0 < 7.0 || vGone > 0.0 || inWay > 0.0) {
      #ifdef TREE_PHOTO
      float fade = vLeaf > 0.5 ? max(inWay, smoothstep(2.6, 1.1, fl0))
      #else
      #ifdef TREE_ROUND
      float fade = vLeaf > 0.5 ? max(inWay, max(vGone, smoothstep(5.0, 2.0, fl0)))
      #else
      float fade = vLeaf > 0.5 ? max(inWay, smoothstep(7.0, 2.6, fl0))
      #endif
      #endif
        : max(inWay, max(vGone, smoothstep(1.8, 0.9, fl0)));
      float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      #ifdef ALPHA_TO_COVERAGE
      diffuseColor.a *= clamp(1.0 - fade + (grain - 0.5) * 0.25 * step(0.001, fade) * step(fade, 0.999), 0.0, 1.0);
      #else
      if (fade > grain) discard;
      #endif
    }
    #endif
    if (diffuseColor.a <= 0.0) discard;
    #endif
  }
`;

const FRAG_PARS = /* glsl */`
uniform float uSnow; uniform float uWet;
varying vec3 vFace; varying vec4 vTint;
#define vLeaf (vTint.x < 0.0 ? 0.0 : 1.0)
#ifndef TREE_FAR
varying vec3 vBark; varying float vGone;
#endif
${GLSL_TEX}
`;
const MAP = /* glsl */`
  float gRough = roughness;
  vec3 gBarkN = vec3(0.0, 0.0, 1.0);
  vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  // (vLeaf is constant over a triangle, so branches on it are uniform within a pixel quad and derivatives hold)
  if (vLeaf < 0.5) {
    #ifdef TREE_FAR
    sampledDiffuseColor = vec4(0.075, 0.066, 0.058, 1.0);   // in the shade of its crown
    #else
    // bark in metres: whole tiles around the limb so there is no seam
    vec2 fq = vec2(vBark.x * max(1.0, floor(vBark.z / 1.3 + 0.5)), vBark.y / 1.3);
    vec3 bc = textureGrad(map, vec2(0.75 + 0.25 * fract(fq.x), fract(fq.y)), dFdx(fq) * vec2(0.25, 1.0), dFdy(fq) * vec2(0.25, 1.0)).rgb;
    if (uTexOn > 0.0) {
      float bt = uTexM[8];
      vec3 bq = vec3(vBark.x * max(1.0, floor(vBark.z / bt + 0.5)), vBark.y / bt, 8.0);
      vec3 ph = texture(uTexC, bq).rgb;
      float pl = dot(ph, vec3(0.3, 0.59, 0.11));
      ph = mix(ph, pl * vec3(1.02, 0.97, 0.9), 0.5) * 0.95;
      bc = mix(bc, ph, uTexOn);
      vec3 tn = texture(uTexN, bq).rgb;
      vec2 n2 = tn.xy * 2.0 - 1.0;
      gBarkN = mix(vec3(0.0, 0.0, 1.0), vec3(n2 * 1.3, sqrt(max(0.0, 1.0 - dot(n2, n2)))), uTexOn);
      gRough = mix(0.9, tn.z, uTexOn);
    }
    #ifdef TREE_PHOTO
    bc *= vec3(0.62, 0.58, 0.55);
    #endif
    sampledDiffuseColor = vec4(bc, 1.0);
    #endif
  } else {
    // foliage colour: the instance tints the leaf (summer greens) or turns it (autumn: aTint.w), leaves that are
    // already yellower turning first
    vec3 a = sampledDiffuseColor.rgb;
    #ifdef TREE_PHOTO
    sampledDiffuseColor.rgb = a * mix(vec3(1.06, 0.97, 0.85), vTint.rgb / max(dot(vTint.rgb, vec3(0.3, 0.59, 0.11)), 1e-3), 0.24);
    #else
    if (vTint.w > 0.0) {
      float turn = vTint.w * clamp(0.55 + 3.0 * (a.r / max(a.g, 1e-3) - 0.55), 0.0, 1.0);
      sampledDiffuseColor.rgb = mix(a, dot(a, vec3(0.3, 0.59, 0.11)) * vTint.rgb, turn);
    } else sampledDiffuseColor.rgb = a * vTint.rgb;
    #endif
    #ifdef TREE_FAR
    // the far card is a whole crown in one texture: as dark as the near crown's mix of lit and shaded leaves
    sampledDiffuseColor.rgb *= vec3(0.66, 0.67, 0.76);
    #endif
  }
  diffuseColor *= sampledDiffuseColor;
`;
const COLOR = /* glsl */`
  #include <color_fragment>
  if (uSnow + uWet > 0.0) {
    vec3 wn = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
    if (vLeaf < 0.5) diffuseColor.rgb *= 1.0 - 0.4 * uWet;
    float sn = uSnow * smoothstep(0.35, 0.85, wn.y) * (vLeaf > 0.5 ? 0.5 : 0.8);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), sn);
  }
`;
const NORMAL = /* glsl */`
  #include <normal_fragment_begin>
  if (vLeaf > 0.5) {
    // leaves keep their bent (crown) normal on both faces: no flip for the back of a card
    normal = normalize(vNormal);
  } else if (gBarkN.z < 0.9999) {
    vec3 Bt = normalize(vFace); vec3 Tt = normalize(cross(Bt, normal)); Bt = cross(normal, Tt);
    normal = normalize(Tt * gBarkN.x + Bt * gBarkN.y + normal * gBarkN.z);
  }
`;
// Direct light on trees. Leaves: Lambert on the bent crown normal (no GGX: a rough leaf's sun specular is not worth its
// cost on this many layered fragments; the sky reflection stays) plus sunlight through the leaves, strongest looking
// toward the sun, faded in the crown's interior (vColor) and by the shadow map (directLight.color carries it). Bark:
// the full physical model. Lights that are off (the moon by day, the flashlight) are skipped.
const DIRECT = /* glsl */`
void treeDirect(const in IncidentLight dl, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial mat, inout ReflectedLight rl) {
  if (dl.color.r + dl.color.g + dl.color.b <= 0.0) return;
  if (vLeaf > 0.5) {
    float nl = dot(gn, dl.direction);
    rl.directDiffuse += dl.color * (max(nl, 0.0) * RECIPROCAL_PI) * mat.diffuseColor;
    float bl = pow(max(dot(-gv, dl.direction), 0.0), 3.0);
    float ao = clamp(dot(vColor.rgb, vec3(0.333)), 0.0, 1.0);
    #ifdef TREE_PHOTO
    rl.directDiffuse += mat.diffuseColor * vec3(1.15, 0.95, 0.4) * dl.color * (bl * 0.95 + max(-nl, 0.0) * 0.42) * ao;
    #else
    rl.directDiffuse += mat.diffuseColor * vec3(0.9, 1.1, 0.42) * dl.color * (bl * 1.1 + max(-nl, 0.0) * 0.3) * ao * ao;
    #endif
  } else RE_Direct_Physical(dl, gp, gn, gv, gc, mat, rl);
}
`;
function lightsChunk() {
  const lf = THREE.ShaderChunk.lights_fragment_begin;
  return lf.replaceAll('RE_Direct( directLight,', 'treeDirect( directLight,');
}

// photo: the rich street's trees (block-trees.js), whose leaves are photographs in their autumn colours. aTint then is a
// slight shift of colour and, in w, how much of the crown still hangs (each card has a number of its own in aBark.x).
// treeSee: whom to keep in sight, as the camera sees them (x, y, z, 1; w 0: nobody). Trees.see sets it on campus, the planets for their own
export const treeSee = { value: new THREE.Vector4() };
export function treeMaterial(atlas, far, a2c, photo = false, round = false) {
  const m = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.72, metalness: 0 });
  m.alphaToCoverage = a2c;   // soft leaf edges wherever there is MSAA
  Object.assign(m.defines, { SHADOW_ONE_TAP: '' }, far ? { TREE_FAR: '' } : {}, photo ? { TREE_PHOTO: '' } : {}, round ? { TREE_ROUND: '' } : {}, far ? {} : { TREE_SEE: round ? '0.7' : '0.85' });   // (sunshadow.js; TREE_SEE: how far a trunk in the way fades)
  fogify(m, (shader) => {
    shader.uniforms.uTime = U.uTime; shader.uniforms.uWind = U.uWind; if (!far) shader.uniforms.uSee = treeSee;
    texUniforms(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <beginnormal_vertex>', FAR_NORMAL)
      .replace('#include <begin_vertex>', BEGIN);
    // far crowns: diffuse sky light only (rough leaves a few pixels big show no sky reflection)
    if (far && shader.envMap && shader.envMapCubeUVHeight) shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_fragment_maps>', 'iblIrradiance += getIBLIrradiance(geometryNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + (far ? '' : 'uniform vec4 uSee;\n') + FRAG_PARS)
      .replace('#include <map_fragment>', MAP)
      .replace('#include <color_fragment>', COLOR)
      .replace('#include <alphatest_fragment>', ALPHA)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  if (vLeaf < 0.5) roughnessFactor = gRough;')
      .replace('#include <normal_fragment_begin>', NORMAL)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + DIRECT)
      // light goes from leaf to leaf inside a crown: its shaded side is a deep green, not the grey-black of a wall
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  #ifdef TREE_PHOTO\n  if (vLeaf > 0.5) reflectedLight.indirectDiffuse *= vec3(1.6, 1.45, 1.0);\n  #else\n  if (vLeaf > 0.5) reflectedLight.indirectDiffuse *= vec3(1.45, 1.6, 1.0);\n  #endif')
      .replace('#include <lights_fragment_begin>', lightsChunk());
  });
  return m;
}
export function depthMaterial(atlas, photo = false) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: atlas, alphaTest: 0.5, side: THREE.DoubleSide });
  if (photo) m.defines = { TREE_PHOTO: '' };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = U.uTime; shader.uniforms.uWind = U.uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; attribute vec3 aFace; attribute vec3 aBark; varying float vLeaf;\n#ifdef TREE_PHOTO\nattribute vec4 aTint;\n#endif')
      .replace('#include <begin_vertex>', DEPTH_BEGIN + '\n  vLeaf = aBark.z > 0.0 ? 0.0 : 1.0;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n#define TREE_DEPTH\nvarying float vLeaf;')
      .replace('#include <alphatest_fragment>', ALPHA);
  };
  m.customProgramCacheKey = () => 'tree-depth' + (photo ? 'p' : '');
  return m;
}

// Main Quad: lined with American elms (with the odd oak)
const inQuad = (x, z) => Math.abs(x) < 72 && z > -215 && z < 125;
// far-tier crown shapes per variant: centre y, radius xz, radius y, form (0 round, 1 cone, 2 vase)
const NEAR_LIFT = 6;   // (metres the land may lift a tree from where it says it stands)
const FAR_CELL = 400, FAR_WIDE = 1.1, FAR_TALL = 1.35;   // (metres a square; how far a crown may reach from its trunk and up, in its height)
export const FAR_SHAPE = VARIANTS.map((n) => { const S = SPEC[n]; return [S.cc.y, S.rx, S.ry, S.form]; });

// trees planted by landmark modules (kit.tree), across all of them
const EXTRA_MAX = 8192;

export class Trees {
  constructor(world, scene, quality, leaves = null) {   // (leaves: their pictures, if the ground's thread has painted them: foliage.js)
    this.scene = scene; this.quality = quality;
    const T = world.trees;
    const n = T.length / 4;
    this.x = new Float32Array(n); this.z = new Float32Array(n); this.h = new Float32Array(n);
    this.k = new Uint8Array(n); this.v = new Uint8Array(n); this.rot = new Float32Array(n); this.col = new Float32Array(n * 4); this.sx = new Float32Array(n);
    const r = rng(42), rv = rng(77);
    const c = new THREE.Color();
    const tint = (i, rr, gg, bb, w = 0) => this.col.set([rr, gg, bb, w], i * 4);
    for (let i = 0; i < n; i++) {
      this.x[i] = T[i * 4] / 10; this.z[i] = T[i * 4 + 1] / 10; this.h[i] = Math.max(4, T[i * 4 + 2] / 10); this.k[i] = T[i * 4 + 3];
      this.rot[i] = r() * 6.283; this.sx[i] = 0.85 + r() * 0.35;
      // Main Quad elms: mature, tall and wide (acts/squirrels.js reads k and h from here, so they stay in step)
      if (this.k[i] === 0 && inQuad(this.x[i], this.z[i]) && rv() < 0.85) {
        this.k[i] = 1; this.h[i] = 14.5 + (this.h[i] - 9) * 0.7 + rv() * 1.5; this.sx[i] = 0.95 + rv() * 0.25;
      }
      const sp = this.k[i];
      const roll = rv();
      this.v[i] = sp === 0 ? (roll < 0.46 ? 0 : roll < 0.8 ? 1 : 2) : sp === 1 ? 3 : sp === 2 ? 4 : 5;
      // late-September palette: mostly summer green, a few turning gold, amber, red
      const roll2 = r(), j = () => 0.92 + r() * 0.16;
      const vv = this.v[i];
      if (sp === 2) { const b = 0.85 + r() * 0.25; tint(i, b * 0.95, b, b * 1.05); }
      else if (roll2 < 0.05) { c.setRGB(0.5 + r() * 0.12, 0.27 + r() * 0.08, 0.02); tint(i, c.r / 0.075, c.g / 0.075, c.b / 0.075, 0.55 + r() * 0.4); }
      else if (roll2 < 0.075) { c.setRGB(0.46 + r() * 0.1, 0.12 + r() * 0.06, 0.03); tint(i, c.r / 0.075, c.g / 0.075, c.b / 0.075, 0.5 + r() * 0.4); }
      else if (roll2 < 0.11) { c.setRGB(0.3, 0.27, 0.05); tint(i, c.r / 0.075, c.g / 0.075, c.b / 0.075, 0.25 + r() * 0.3); }
      else {
        const b = j();
        if (vv === 2) tint(i, b * 1.1, b * 1.08, b * 0.8);            // honey locust: lighter, yellower
        else if (vv === 1) tint(i, b * 0.9, b * 0.95, b * 0.95);      // oak: darker
        else if (vv === 3) tint(i, b * 0.98, b, b * 0.92);
        else tint(i, b * (0.95 + r() * 0.1), b, b * (0.9 + r() * 0.15));
      }
    }
    // grid for queries
    this.cell = 50; this.grid = new Map();
    for (let i = 0; i < n; i++) {
      const key = Math.floor(this.x[i] / this.cell) + ',' + Math.floor(this.z[i] / this.cell);
      let a = this.grid.get(key); if (!a) this.grid.set(key, a = []); a.push(i);
    }
    const atlas = paintAtlas(leaves);
    const a2c = !!quality.aa;
    this.mat = treeMaterial(atlas, false, a2c);
    this.farMat = treeMaterial(atlas, true, a2c);
    this.depthMat = depthMaterial(atlas);
    const protos = [broadleaf('maple'), broadleaf('oak'), broadleaf('locust'), elm(), conifer(), ornamental(), shrub()];
    const cap = quality.treeNearCap;
    this.near = protos.map((g, s) => {
      g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage));
      const m = new THREE.InstancedMesh(g, this.mat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.customDepthMaterial = this.depthMat;
      m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.name = 'trees-near-' + VARIANTS[s];
      // after the opaque scene (alpha-tested leaves drawn early keep the GPU from culling what is hidden behind them) and
      // after the far tier (measured cheaper)
      m.renderOrder = 2;
      scene.add(m); return m;
    });
    // the far tier: a mesh for each square of the map with every tree that stands in it (farCells), so those behind the
    // player or behind a building are not drawn, and only squares where a tree changes tier are written anew
    this.fg = farProto(); this.extra = []; this.far = []; this.farIn = 0;
    this.tier = new Uint8Array(n + EXTRA_MAX); this.was = new Uint8Array(n + EXTRA_MAX);      // (0: not drawn, 1: near, 2: far)
    this.last = new THREE.Vector2(1e9, 1e9);
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
  }
  // out of the picture for a while: every tree out(x, z, height) says yes to, until hide(null) (a game that plays in front
  // of or among them: wall/index.js)
  hide(out) { this.out = out; this.update({ x: this.last.x, z: this.last.y }, true); }
  update(focus, force = false) {
    if (!force && Math.hypot(focus.x - this.last.x, focus.z - this.last.y) < 20) return;
    this.last.set(focus.x, focus.z);
    const nearR = this.quality.treeNear, farR = this.quality.treeFar;
    const nr2 = nearR * nearR, fr2 = farR * farR;
    const counts = this.near.map(() => 0), tier = this.tier;
    const cap = this.near.map(m => Math.min(this.quality.treeNearCap, m.instanceMatrix.count));
    const n = this.x.length, out = this.out;
    const nt = this.near.map(m => m.geometry.attributes.aTint.array);
    for (let i = 0; i < n; i++) {
      const dx = this.x[i] - focus.x, dz = this.z[i] - focus.z; const d2 = dx * dx + dz * dz;
      if (d2 > fr2 || (out && out(this.x[i], this.z[i], this.h[i]))) { tier[i] = 0; continue; }
      const v = this.v[i];
      if (d2 < nr2 && counts[v] < cap[v]) {
        this.place(i); tier[i] = 1;
        const m = this.near[v]; const j = counts[v]++;
        m.setMatrixAt(j, this.m4);
        for (let c = 0; c < 4; c++) nt[v][j * 4 + c] = this.col[i * 4 + c];
      } else tier[i] = 2;
    }
    // trees a landmark planted (on planters and terraces, so with their own base height)
    const shR = Math.min(SHRUB_FAR, nearR * 0.55), shrub2 = shR * shR;
    for (let k = 0; k < this.extra.length; k++) {
      const e = this.extra[k], dx = e.x - focus.x, dz = e.z - focus.z; const d2 = dx * dx + dz * dz;
      if (d2 > fr2 || (e.v === SHRUB && d2 > shrub2) || (out && out(e.x, e.z, e.h))) { tier[n + k] = 0; continue; }
      if (d2 < nr2 && counts[e.v] < cap[e.v]) {
        this.place(n + k); tier[n + k] = 1;
        const j = counts[e.v]++; this.near[e.v].setMatrixAt(j, this.m4);
        for (let c = 0; c < 4; c++) nt[e.v][j * 4 + c] = e.col[c];
      } else tier[n + k] = 2;
    }
    this.farCells();
    this.near.forEach((m, s) => {
      m.count = counts[s]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aTint.needsUpdate = true;
      // (aim: what each holds, in the order of the lists; how each was sorted last)
      const n = m.count; m.all = { n, M: m.instanceMatrix.array.slice(0, n * 16), t: m.geometry.attributes.aTint.array.slice(0, n * 4), k: new Uint8Array(n), d: new Float32Array(n), o: [...Array(n).keys()], stale: true, seen: n, cast: n };
      if (!m.aimed) { m.aimed = true; m.onBeforeRender = () => { if (m.all.on) m.count = m.all.seen; }; m.onBeforeShadow = () => { if (m.all.on) m.count = m.all.cast; }; }
    });
  }
  // the trees between the camera and (x, y, z) are seen through until see(null)
  // (wide: a game that needs to see more round you, the suit's race, sets it to more than 1 while it runs)
  see(camera, x, y, z) { const v = treeSee.value; if (!camera) { v.w = 0; return; } const p = this.p.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); v.set(p.x, p.y, p.z, this.wide || 1); }
  // The near trees stand all round the player, and one mesh a kind draws them all. Before a frame: those in the camera's
  // view first, nearest first (what they cover is not worked out again), then those only their shadow shows of, then the
  // rest, and each pass draws as far down that list as it must. casts: occlude.js. aim(null): all of them, for whoever else draws the scene.
  aim(camera, casts, fr) {
    if (!camera) { for (const m of this.near) if (m.all) { m.all.on = false; m.count = m.all.n; } return; }
    const ball = this._ball || (this._ball = new THREE.Sphere());
    const cx = camera.matrixWorld.elements[12], cz = camera.matrixWorld.elements[14];
    for (const m of this.near) {
      const A = m.all; if (!A || !A.n) continue; const { n, M, k, d, o } = A; let stale = A.stale, seen = 0, cast = 0;
      for (let i = 0; i < n; i++) {
        const q = i * 16, h = M[q + 5], x = M[q + 12], y = M[q + 13], z = M[q + 14]; ball.center.set(x, y + h * 0.55, z); ball.radius = h * 0.85 + NEAR_LIFT;
        const c = fr.intersectsSphere(ball) ? 0 : !casts || casts(x, y + h * 0.55, z, h * 0.85) ? 1 : 2; if (c === 0) seen++; if (c < 2) cast++;
        if (k[i] !== c) { k[i] = c; stale = true; } if (c === 0) { const e = Math.hypot(x - cx, z - cz); if (Math.abs(e - d[i]) > 8) { d[i] = e; stale = true; } }
      }
      A.seen = seen; A.cast = cast; A.on = true; if (!stale) continue; A.stale = false;
      o.sort((a, b) => k[a] - k[b] || (k[a] === 0 ? d[a] - d[b] : 0) || a - b);
      const W = m.instanceMatrix, T = m.geometry.attributes.aTint;
      for (let j = 0; j < n; j++) { const a = o[j] * 16, b = j * 16, c = o[j] * 4, e = j * 4; for (let q = 0; q < 16; q++) W.array[b + q] = M[a + q]; for (let q = 0; q < 4; q++) T.array[e + q] = A.t[c + q]; }
      W.needsUpdate = T.needsUpdate = true;
    }
  }
  // tree i's place (this.m4); from the map's trees on, the landmarks' own
  place(i) {
    const n = this.x.length, e = i < n ? null : this.extra[i - n], h = e ? e.h : this.h[i], sx = e ? e.sx : this.sx[i];
    this.q.setFromAxisAngle(this.up, e ? e.rot : this.rot[i]); this.s.set(h * sx, h, h * sx);
    if (e) this.p.set(e.x, e.y, e.z); else this.p.set(this.x[i], 0, this.z[i]);
    this.m4.compose(this.p, this.q, this.s);
  }
  farCells() {
    const n = this.x.length, N = n + this.extra.length, { tier, was } = this, at = (i) => i < n ? [this.x[i], this.z[i]] : [this.extra[i - n].x, this.extra[i - n].z];
    if (this.farIn !== N) {      // (landmarks bring trees of their own: their squares get a larger mesh)
      const by = this.cells || (this.cells = new Map());
      for (let i = this.farIn; i < N; i++) { const [x, z] = at(i), k = Math.floor(x / FAR_CELL) * 4096 + Math.floor(z / FAR_CELL); let c = by.get(k); if (!c) by.set(k, c = { list: [], mesh: null }); c.list.push(i); }
      this.farIn = N;
      for (const c of by.values()) {
        if (c.mesh && c.mesh.instanceMatrix.count >= c.list.length) continue;
        if (c.mesh) { this.scene.remove(c.mesh); c.mesh.dispose(); c.mesh.geometry.dispose(); }
        const g = this.fg.clone(), m = c.list.length; for (const k in this.fg.attributes) g.setAttribute(k, this.fg.attributes[k]); g.setIndex(this.fg.index);
        g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(m * 4), 4)); g.setAttribute('aShape', new THREE.InstancedBufferAttribute(new Float32Array(m * 4), 4));
        const o = c.mesh = new THREE.InstancedMesh(g, this.farMat, m); o.count = 0; o.renderOrder = 1; o.receiveShadow = this.quality.key !== 'low'; o.castShadow = false; o.name = 'trees-far'; o.matrixAutoUpdate = false;
        const lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = lo.clone().negate();
        for (const i of c.list) { const [x, z] = at(i), e = i < n ? null : this.extra[i - n], h = e ? e.h : this.h[i], y = e ? e.y : 0, w = h * FAR_WIDE; lo.x = Math.min(lo.x, x - w); hi.x = Math.max(hi.x, x + w); lo.z = Math.min(lo.z, z - w); hi.z = Math.max(hi.z, z + w); lo.y = Math.min(lo.y, y); hi.y = Math.max(hi.y, y + h * FAR_TALL); was[i] = 0; }
        o.boundingSphere = new THREE.Box3(lo, hi).getBoundingSphere(new THREE.Sphere()); o.boundingSphere.radius += 25;      // (the land lifts them as they are drawn)
        o._ext = { s: o.boundingSphere, r: o.boundingSphere.radius, min: lo, max: hi };      // (occlude.js)
        this.scene.add(o); c.fresh = true;
      }
      this.far = [...by.values()].map((c) => c.mesh);
    }
    for (const c of this.cells.values()) {
      let same = !c.fresh; for (const i of c.list) if ((tier[i] === 2) !== (was[i] === 2)) { same = false; break; } if (same) continue;
      const o = c.mesh, M = o.instanceMatrix, t = o.geometry.attributes.aTint, s = o.geometry.attributes.aShape; let k = 0; c.fresh = false;
      for (const i of c.list) {
        was[i] = tier[i]; if (tier[i] !== 2) continue;
        const e = i < n ? null : this.extra[i - n], F = FAR_SHAPE[e ? e.v : this.v[i]]; this.place(i); this.m4.toArray(M.array, k * 16);
        for (let q = 0; q < 4; q++) { t.array[k * 4 + q] = e ? e.col[q] : this.col[i * 4 + q]; s.array[k * 4 + q] = F[q]; } k++;
      }
      o.count = k; o.visible = k > 0; M.needsUpdate = t.needsUpdate = s.needsUpdate = true;
    }
  }
  // Landmarks plant their own trees through kit.tree(): { x, y, z, h, kind } with kind one of VARIANTS (default 'orn').
  // Up to EXTRA_MAX; drawn with the same prototypes, leaves and LOD as the map's trees.
  addExtra(list) {
    if (this.extra.length + list.length > EXTRA_MAX) console.warn('trees: landmark tree cap reached', this.extra.length + list.length, '>', EXTRA_MAX);
    for (const t of list.slice(0, EXTRA_MAX - this.extra.length)) {
      // each tree's own seed (its spot): the same tree whichever batch of landmarks planted it
      const r = rng((Math.round(t.x * 10) * 73856093) ^ (Math.round(t.z * 10) * 19349663));
      const v = Math.max(0, VARIANTS.indexOf(t.kind || 'orn')), b = 0.92 + r() * 0.16, k = t.tint || [1, 1, 1];
      this.extra.push({ x: t.x, y: t.y || 0, z: t.z, h: t.h, v, rot: r() * 6.283, sx: t.sx || 0.9 + r() * 0.25, col: [b * k[0], b * k[1], b * 0.95 * k[2], 0] });
    }
    this.last.set(1e9, 1e9);
  }
  // trunk collision: nearest trees within r
  forEachNear(x, z, r, fn) {
    const c = this.cell;
    for (let gx = Math.floor((x - r) / c); gx <= Math.floor((x + r) / c); gx++)
      for (let gz = Math.floor((z - r) / c); gz <= Math.floor((z + r) / c); gz++) {
        const a = this.grid.get(gx + ',' + gz); if (!a) continue;
        for (const i of a) fn(this.x[i], this.z[i], this.h[i], i);
      }
  }
}
