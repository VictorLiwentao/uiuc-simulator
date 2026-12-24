// Everyone at Commencement who is not a character: a few hundred seated graduates in gowns and mortarboards, the teachers on the
// stage and the families round the edges, all in ONE mesh and one draw. They are the game's own realistic people (avatars.js),
// each stood in three poses once (sitting or waiting, standing and clapping, arms in the air); the vertex shader goes from one
// to the next, turns their heads after you as you walk by, and takes the caps off when they fly.
// Also the gown itself: made to measure round any of those bodies and skinned to its bones, so you and the Dean wear a real one.
import * as THREE from 'three';
import { fogify } from '../env.js';
import { loadImage } from '../net.js';
import { loadAvatar, peopleIndex, hooded, stillOf, noSelfShadow } from '../avatars.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lin = (h, k = 1) => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; };
export const CLOTH = { navy: '#1b3059', deep: '#0c1730', orange: '#e8590c', gold: '#ffc63d', cream: '#f2e9d6', board: '#172a4f' };

// ------------------------------------------------------------------------------------------------ a mortarboard
// origin: the middle of the head (as hats.js); parts as plain arrays, coloured by vertex
class Buf {
  constructor() { this.p = []; this.c = []; this.i = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, col) { this.p.push(x, y, z); this.c.push(...col); return this.n - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
}
export function capGeo(seg = 14) {
  const B = new Buf(), navy = lin(CLOTH.navy), top = lin(CLOTH.board), dark = lin(CLOTH.deep), gold = lin(CLOTH.gold);
  const ring = (r, y, col) => Array.from({ length: seg }, (_, i) => B.v(Math.cos(i / seg * TAU) * r, y, Math.sin(i / seg * TAU) * r * 1.06, col));
  const a = ring(0.127, 0.02, navy), b = ring(0.119, 0.095, navy); for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; B.quad(a[i], b[i], b[j], a[j]); }
  const S = 0.158, y0 = 0.095, y1 = 0.107;   // the board, a corner to the front
  const at = [[0, S], [S, 0], [0, -S], [-S, 0]].map(([x, z]) => [x * 1.05, z * 1.05]);
  const face = (y, col) => at.map(([x, z]) => B.v(x, y, z, col)), T = face(y1, top), U = face(y0, dark); B.i.push(T[0], T[1], T[2], T[0], T[2], T[3], U[0], U[2], U[1], U[0], U[3], U[2]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = [[i, y1], [j, y1], [j, y0], [i, y0]].map(([k, y]) => B.v(at[k][0], y, at[k][1], navy)); B.quad(q[0], q[3], q[2], q[1]); }
  // the button, the cord to the left corner and the tassel that hangs from it
  const box = (x0, x1, yA, yB, z0, z1, col) => { const k = [[x0, yA, z0], [x1, yA, z0], [x1, yB, z0], [x0, yB, z0], [x0, yA, z1], [x1, yA, z1], [x1, yB, z1], [x0, yB, z1]].map(q => B.v(...q, col)); for (const f of [[1, 0, 3, 2], [4, 5, 6, 7], [0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2], [0, 1, 5, 4]]) B.quad(k[f[0]], k[f[1]], k[f[2]], k[f[3]]); };
  box(-0.012, 0.012, y1, y1 + 0.012, -0.012, 0.012, gold); box(0.01, 0.15, y1, y1 + 0.006, -0.003, 0.003, gold); box(0.146, 0.153, 0.0, y1 + 0.005, -0.003, 0.003, gold); box(0.138, 0.161, -0.055, 0.012, -0.011, 0.011, gold);
  return finish(B);
}
function finish(B) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------------------------------------ a gown, made to measure
// d: a person's data (avatars.js). fine: rings and columns for a close look, or few for a crowd. stole: the colour of the stole
// (null: none). Bind pose, with the skeleton's own indices and weights: { pos, nrm, col, si, sw, idx } as typed arrays.
export function gown(d, { fine = true, stole = CLOTH.orange, tone = 1 } = {}) {
  const key = `gown:${fine}:${stole}:${tone}`; if (d[key]) return d[key];
  const L = d.lods[1], ix = d.ix, W = d.WP, n = L.n, dom = new Uint8Array(n), arm = new Set([...ix.fa, ...ix.hand]);
  for (let v = 0; v < n; v++) { let bw = -1; for (let k = 0; k < 4; k++) if (L.sw[v * 4 + k] > bw) { bw = L.sw[v * 4 + k]; dom[v] = L.si[v * 4 + k]; } }
  const isBody = new Uint8Array(n); for (const g of L.groups) if (g.mat === 'body') for (let i = g.start; i < g.start + g.count; i++) isBody[L.idx[i]] = 1;
  const torso = new Set([ix.pelvis, ix.spine, ix.spine1, ix.spine2, ...ix.th]), near = [];
  for (let v = 0; v < n; v++) if (isBody[v] && !arm.has(dom[v]) && L.pos[v * 3 + 1] > 0.6) near.push(v);
  const slice = (y) => { let x = 0.1, f = 0.08, b = -0.08; for (let v = 0; v < n; v++) if (isBody[v] && torso.has(dom[v]) && Math.abs(L.pos[v * 3 + 1] - y) < 0.04) { x = Math.max(x, Math.abs(L.pos[v * 3])); f = Math.max(f, L.pos[v * 3 + 2]); b = Math.min(b, L.pos[v * 3 + 2]); } return [x, f, b]; };
  const sh = W[ix.ua[1]], neck = W[ix.neck], hipY = W[ix.th[1]].y, nz = neck.z + 0.015, bust = slice(sh.y - 0.1), belly = slice(hipY + 0.14), seat = slice(hipY - 0.02);
  const wide = Math.max(bust[0], sh.x), F = Math.max(bust[1], belly[1]) + 0.035, Bk = Math.min(bust[2], seat[2]) - 0.035, H = Math.max(seat[0], belly[0], wide * 0.98) + 0.045, hem = 0.3;
  // [height, half width, front, back, how much it folds]
  let R = [[neck.y + 0.02, 0.074, nz + 0.062, nz - 0.066, 0], [neck.y - 0.022, sh.x * 0.62, nz + 0.085, nz - 0.082, 0], [sh.y + 0.022, sh.x * 0.98, nz + 0.11, nz - 0.098, 0], [sh.y - 0.05, sh.x + 0.035, bust[1] * 0.8 + 0.03, bust[2] - 0.022, 0.1],
    [sh.y - 0.13, wide + 0.02, F, Bk, 0.25], [hipY + 0.2, H * 0.97, F + 0.005, Bk, 0.5], [hipY, H + 0.012, F + 0.02, Bk - 0.012, 0.7], [hipY * 0.72, H + 0.035, F + 0.045, Bk - 0.035, 0.85], [hipY * 0.5, H + 0.055, F + 0.065, Bk - 0.06, 1], [hem, H + 0.075, F + 0.085, Bk - 0.085, 1]];
  if (!fine) R = [0, 2, 4, 6, 8, 9].map(i => R[i]);
  const C = fine ? 32 : 12, folds = fine ? 11 : 0, P = 2.5, pos = [], col = [], si = [], sw = [], idx = [], navy = lin(CLOTH.navy, tone), deep = lin(CLOTH.deep, tone);
  const add = (x, y, z, c, w) => { pos.push(x, y, z); col.push(c[0], c[1], c[2]); for (let k = 0; k < 4; k++) { si.push(w[k] ? w[k][0] : 0); sw.push(w[k] ? w[k][1] : 0); } return pos.length / 3 - 1; };
  const norm = (m) => { const l = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, e) => a + e[1], 0) || 1; return l.map(e => [e[0], e[1] / t]); };
  const flesh = (x, y, z) => {   // the weights of the body just under a point
    const best = []; for (const v of near) { const q = (L.pos[v * 3] - x) ** 2 + (L.pos[v * 3 + 1] - y) ** 2 + (L.pos[v * 3 + 2] - z) ** 2; if (best.length < 4 || q < best[best.length - 1][1]) { best.push([v, q]); best.sort((a, b) => a[1] - b[1]); if (best.length > 4) best.pop(); } }
    const m = new Map(); for (const [v, q] of best) for (let k = 0; k < 4; k++) { const w = L.sw[v * 4 + k] / 255 / (0.0004 + q); if (w > 0) m.set(L.si[v * 4 + k], (m.get(L.si[v * 4 + k]) || 0) + w); } return norm(m); };
  const skirt = (x, y) => {      // below the hips the cloth goes with the legs, the middle with both
    const r = ss(-0.13, 0.13, x), pel = 0.55 * ss(hipY * 0.62, hipY + 0.02, y), calf = ss(W[ix.ca[1]].y + 0.12, W[ix.ca[1]].y - 0.16, y) * 0.85;
    return norm(new Map([[ix.pelvis, pel], [ix.th[0], (1 - pel) * (1 - r) * (1 - calf)], [ix.th[1], (1 - pel) * r * (1 - calf)], [ix.ca[0], (1 - pel) * (1 - r) * calf], [ix.ca[1], (1 - pel) * r * calf]].filter(e => e[1] > 0.004)));
  };
  let was = null;
  for (const [y, rx, f, b, fold] of R) {
    const cz = (f + b) / 2, rz = (f - b) / 2, row = [];
    for (let i = 0; i < C; i++) {
      const a = i / C * TAU, c = Math.cos(a), q = Math.sin(a), wave = folds ? Math.cos(a * folds + Math.sin(a * 2) * 0.8) * fold : 0, k = 1 + 0.035 * wave;
      const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / P) * rx * k, z = cz + Math.sign(q) * Math.pow(Math.abs(q), 2 / P) * rz * k, sd = 1 + 0.22 * wave - (fold ? 0 : 0.05);
      row.push(add(x, y, z, [navy[0] * sd, navy[1] * sd, navy[2] * sd], y < hipY + 0.05 ? skirt(x, y) : flesh(x, y, z)));
    }
    if (was) for (let i = 0; i < C; i++) { const j = (i + 1) % C; idx.push(was[i], was[j], row[j], was[i], row[j], row[i]); }
    was = row;
  }
  // the sleeves: wide ones, open at the wrist (flat over the shoulder, or they stand up in a peak when the arm comes down)
  const SC = fine ? 14 : 7, ST = fine ? [[-0.06, 0.05], [0.03, 0.07], [0.14, 0.084], [0.4, 0.088], [0.62, 0.096], [0.85, 0.122], [1.02, 0.148]] : [[-0.05, 0.055], [0.3, 0.088], [0.65, 0.1], [1.02, 0.146]];
  for (let s = 0; s < 2; s++) {
    const A = W[ix.ua[s]], E = W[ix.fa[s]], H2 = W[ix.hand[s]], l1 = A.distanceTo(E), l2 = E.distanceTo(H2), all = l1 + l2; let last = null;
    const dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), c = new THREE.Vector3(), ring = (t, r, colr, shade) => {
      const m = t * all; if (m < l1) c.copy(A).lerp(E, m / l1); else c.copy(E).lerp(H2, (m - l1) / l2);
      dir.subVectors(E, A).normalize().lerp(_v.subVectors(H2, E).normalize(), ss(l1 - 0.1, l1 + 0.1, m)).normalize(); side.set(0, 0, 1).addScaledVector(dir, -dir.z).normalize(); up.crossVectors(dir, side);
      const w = ss(l1 - 0.07, l1 + 0.07, m), row = [];
      for (let i = 0; i < SC; i++) { const a = i / SC * TAU, fo = fine ? Math.cos(a * 5) * 0.045 * clamp(t, 0, 1) : 0, q = r * (1 + fo), x = c.x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * q, dy = (side.y * Math.cos(a) + up.y * Math.sin(a)) * q, y = c.y + (dy > 0 ? dy * Math.min(1, 0.3 + Math.max(0, t) * 2.6) : dy), z = c.z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * q, k = shade * (1 + fo * 4);
        row.push(add(x, y, z, [colr[0] * k, colr[1] * k, colr[2] * k], t < 0.05 ? flesh(x, y, z) : norm(new Map([[ix.ua[s], 1 - w], [ix.fa[s], w]].filter(e => e[1] > 0.004))))); }
      return row; };
    const join = (a, b) => { for (let i = 0; i < SC; i++) { const j = (i + 1) % SC; idx.push(a[i], a[j], b[j], a[i], b[j], b[i]); } };
    for (const [t, r] of ST) { const row = ring(t, r, navy, 1); if (last) join(last, row); last = row; }
    const lip = ring(1.02, 0.146, deep, 1), inn = ring(0.86, 0.05, deep, 0.6); join(lip, inn);   // (the inside, so that one never looks through a sleeve)
  }
  // the stole: two bands down the front, close on the cloth
  if (stole) {
    const oc = lin(stole), front = (y) => { let i = 0; while (i < R.length - 2 && y < R[i + 1][0]) i++; const a = R[i], b = R[i + 1], t = clamp((a[0] - y) / (a[0] - b[0]), 0, 1); return a.map((v, k) => v + (b[k] - v) * t); };
    const Y = fine ? [neck.y + 0.012, neck.y - 0.02, sh.y, sh.y - 0.06, sh.y - 0.13, hipY + 0.24, hipY + 0.1, hipY - 0.02] : [neck.y, sh.y - 0.05, sh.y - 0.13, hipY];
    for (const s of [-1, 1]) { let w = null; for (const y of Y) { const [, rx, f, b] = front(y), cz = (f + b) / 2, rz = (f - b) / 2, k = ss(neck.y, sh.y - 0.1, y), row = [0.03 + 0.012 * k, 0.076 + 0.03 * k].map(x => { const z = cz + rz * Math.pow(Math.max(0, 1 - Math.pow(Math.min(0.98, x / rx), P)), 1 / P) + (fine ? 0.016 : 0.022); return add(x * s, y, z, oc, y < hipY + 0.05 ? skirt(x * s, y) : flesh(x * s, y, z - 0.03)); }); if (w) { if (s > 0) idx.push(w[0], row[0], row[1], w[0], row[1], w[1]); else idx.push(w[0], row[1], row[0], w[0], w[1], row[1]); } w = row; } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const out = { n: pos.length / 3, pos: new Float32Array(pos), nrm: g.attributes.normal.array, col: new Float32Array(col), si: new Uint8Array(si), sw: new Float32Array(sw), idx: new Uint32Array(idx) }; g.dispose();
  return (d[key] = out);
}
const _v = new THREE.Vector3();
// What a gown leaves to see of the body in it: the head, the hands, the shoes and shins. (L: a level of detail, mats: the groups' order kept)
export function shows(d, L) {
  const ix = d.ix, n = L.n, W = d.WP, on = new Uint8Array(n), hand = new Set(); d.parent.forEach((p, b) => { if (ix.hand.includes(b) || hand.has(p)) hand.add(b); });
  for (let v = 0; v < n; v++) {
    let b = 0, bw = -1; for (let k = 0; k < 4; k++) if (L.sw[v * 4 + k] > bw) { bw = L.sw[v * 4 + k]; b = L.si[v * 4 + k]; } const x = L.pos[v * 3], y = L.pos[v * 3 + 1], z = L.pos[v * 3 + 2];
    on[v] = hand.has(b) || (ix.fa.includes(b) && ix.hand.some(h => Math.hypot(W[h].x - x, W[h].y - y, W[h].z - z) < 0.07)) || y < 0.44 || (y > W[ix.neck].y - 0.03 && Math.abs(x) < 0.085) ? 1 : 0;
  }
  const idx = [], groups = []; for (const g of L.groups) { const start = idx.length; for (let i = g.start; i < g.start + g.count; i += 3) { const a = L.idx[i], b = L.idx[i + 1], c = L.idx[i + 2]; if ((g.mat !== 'body' && g.mat !== 'own') || (on[a] && on[b] && on[c])) idx.push(a, b, c); } groups.push([start, idx.length - start]); }
  return { idx: new Uint32Array(idx), groups };
}

// ------------------------------------------------------------------------------------------------ a character in cap and gown
let clothM = null, capM = null, capG = null;
const cloth = () => clothM || (clothM = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide }), noSelfShadow));
const capMat = () => capM || (capM = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 }), noSelfShadow));
export const oneCap = () => { const m = new THREE.Mesh(capG || (capG = capGeo()), capMat()); m.castShadow = true; m.name = 'mortarboard'; return m; };
// Puts a gown and a cap on a Character (people.js); off() gives them back as they were. Its own clothes are only not drawn
// where the gown covers them, so whatever someone wears fits under it.
export class Dress {
  constructor(ch, o = {}) { this.ch = ch; this.o = o; this.cap = oneCap(); this.put(); }
  put() {
    const ch = this.ch, r = ch.rig; this.body = ch.body; this.mesh = null; if (this.cap.parent) this.cap.parent.remove(this.cap);
    ch.head.add(this.cap); const f = ch.hatFit || { y: 0, s: 1 }; this.cap.position.set(0, (f.y || 0) + 0.004, f.z || 0); this.cap.scale.setScalar((f.s || 1) * 1.02); this.cap.rotation.set(-0.05, 0, 0);
    if (!r) return;   // (the stylised stand-in: the cap only)
    const G = gown(r.d, this.o), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(G.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(G.nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(G.col, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(G.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(G.sw, 4)); g.setIndex(new THREE.BufferAttribute(G.idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.4);
    const m = this.mesh = new THREE.SkinnedMesh(g, cloth()); m.name = 'gown'; m.castShadow = m.receiveShadow = true; m.bind(r.skel, new THREE.Matrix4()); r.mesh.parent.add(m);
    // the body under it
    const old = this.old = r.mesh.geometry, src = r.d.lods[0], S = shows(r.d, src), b = new THREE.BufferGeometry(); for (const k in old.attributes) b.setAttribute(k, old.attributes[k]); b.setIndex(new THREE.BufferAttribute(S.idx, 1));
    S.groups.forEach(([s, n], i) => { if (n) b.addGroup(s, n, old.groups[i] ? old.groups[i].materialIndex : 0); }); b.boundingSphere = old.boundingSphere; b.boundingBox = old.boundingBox; b.userData.shared = true; this.under = b; if (r.lod) r.setLod(0); r.mesh.geometry = b;
  }
  // every frame: a rebuilt body (a new look) is dressed again
  keep() { if (this.ch.body !== this.body) { this.strip(); this.put(); } else if (this.mesh && this.ch.rig && this.ch.rig.mesh.geometry !== this.under) this.ch.rig.mesh.geometry = this.under; }
  strip() { if (this.mesh) { if (this.mesh.parent) this.mesh.parent.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } }
  off() { const r = this.ch.rig; if (r && r.mesh.geometry === this.under) r.mesh.geometry = this.old; this.strip(); if (this.cap.parent) this.cap.parent.remove(this.cap); }
}

// ------------------------------------------------------------------------------------------------ the crowd
const HEADS = { f: ['f01', 'f04', 'f08', 'f12', 'f15', 'f17'], m: ['m01', 'm06', 'm09', 'm12', 'm16', 'm20'] };
const KIN = ['m23', 'f09', 'm05', 'f21', 'm13', 'f23', 'm14', 'f05'];
// uStand: 0 seated, 1 on their feet; uWave: those behind this line are on their feet (they rise as you pass); uCheer: arms going up; uLook: who they look at (x, z, how much); uCaps: 1 takes the caps off
export const crowdUniforms = () => ({ uStand: { value: 0 }, uCheer: { value: 0 }, uLook: { value: new THREE.Vector3(0, 0, 0) }, uWave: { value: -99 }, uCaps: { value: 0 }, uT: { value: 0 }, uWarm: { value: 0 } });
const PARS = `
attribute vec3 aB; attribute vec3 aC; attribute vec3 nB; attribute vec4 aP;
uniform float uStand, uWave, uCheer, uCaps, uT; uniform vec3 uLook;`;
const MOVE = (normal) => `
  float cR = fract(aP.z), cK = floor(aP.z), cS = clamp(uStand * 1.7 - cR * 0.7, 0.0, 1.0); cS = max(cS, clamp((uWave - aP.y - cR * 1.6) * 0.8, 0.0, 1.0)); cS = cS * cS * (3.0 - 2.0 * cS);
  float cU = cS * uCheer * (0.5 + 0.5 * sin(uT * (4.5 + cR * 3.0) + cR * 47.0));
  vec2 cD = uLook.xy - aP.xy; float cW = mod(atan(cD.x, cD.y) - aP.w + 3.14159265, 6.2831853) - 3.14159265;
  cW = clamp(cW, -1.15, 1.15) * uLook.z * step(0.1, cR) + sin(uT * (0.35 + cR * 0.4) + cR * 60.0) * 0.16 * (1.0 - uLook.z * 0.7);
  float cc = cos(cW), cs = sin(cW);
  ${normal ? 'objectNormal = normalize(mix(objectNormal, nB, cS)); if (cK > 0.5) objectNormal.xz = vec2(cc * objectNormal.x + cs * objectNormal.z, -cs * objectNormal.x + cc * objectNormal.z);' : ''}`;
const PLACE = `
  vec3 transformed = mix(mix(position, aB, cS), aC, cU);
  if (cK > 0.5) { vec2 q = transformed.xz - aP.xy; transformed.xz = aP.xy + vec2(cc * q.x + cs * q.y, -cs * q.x + cc * q.y); }
  transformed.x += sin(uT * (0.7 + cR) + cR * 31.0) * 0.007 * transformed.y;
  if (cK > 1.5 && uCaps > cR * 0.45) transformed = vec3(aP.x, -3.0, aP.y);`;
const patchCrowd = (u, depth) => (sh) => {
  Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + PARS);
  if (depth) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', MOVE(false) + PLACE); else { sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + MOVE(true)).replace('#include <begin_vertex>', PLACE); noSelfShadow(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWarm;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal); nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.42) * uWarm;'); }
};

// everyone: seats, families, faculty (plan.js). Resolves to { mesh, u, caps: [[x, y, z]...] (where the caps are when all stand), free() }
export async function buildCrowd({ seats, families, faculty, low, alive = () => true }) {
  const ix = await peopleIndex(), pickIds = (l, n) => l.filter(id => ix.byId.has(id)).slice(0, n), gradsF = pickIds(HEADS.f, low ? 4 : 6), gradsM = pickIds(HEADS.m, low ? 4 : 6), kin = pickIds(KIN, low ? 6 : 8);
  const base = window.__PEOPLE || './data/people/', ids = [...new Set([...gradsF, ...gradsM, ...kin])], ds = new Map(), img = new Map();
  await Promise.all(ids.map(async id => { const d = await loadAvatar(id); if (!hooded(d)) { ds.set(id, d); img.set(id, await loadImage(base + id + (low ? '_s.webp' : '_c.webp'))); } }));
  if (!alive()) return null; const have = (l) => l.filter(id => ds.has(id)), G = have([...gradsF, ...gradsM]), K = have(kin), use = [...ds.keys()];
  // one atlas for all of them, and a white spot for cloth
  const tw = low ? 320 : 512, th = Math.round(tw * 2 / 3), cols = 4, rows = Math.ceil(use.length / cols), cv = document.createElement('canvas'); cv.width = tw * cols + 8; cv.height = th * rows; const c2 = cv.getContext('2d'); c2.fillStyle = '#fff'; c2.fillRect(tw * cols, 0, 8, cv.height);
  use.forEach((id, i) => c2.drawImage(img.get(id), (i % cols) * tw, Math.floor(i / cols) * th, tw, th)); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = low ? 2 : 4; map.generateMipmaps = true;
  const white = [(tw * cols + 4) / cv.width, 0.5], uvOf = (id, u, v) => { const i = use.indexOf(id); return [((i % cols) + u) * tw / cv.width, 1 - (Math.floor(i / cols) + 1 - v) * th / cv.height]; };
  // one person in three poses, in their own space
  const models = new Map(), capParts = capGeo(low ? 7 : 9), cp = capParts.attributes.position.array, cn = capParts.attributes.normal.array, cc = capParts.attributes.color.array, ci = capParts.index.array;
  const model = (id, kind, lod, v) => {   // kind: grad | teacher | kin; v: which moment of the clips
    const key = `${id}:${kind}:${lod}:${v}`; let m = models.get(key); if (m) return m;
    const d = ds.get(id), L = d.lods[lod], robe = kind !== 'kin', S = robe ? shows(d, L) : { idx: L.idx }, A = d.geo['a' + lod].attributes.uv.array;
    const POSES = robe ? [stillOf(d, 'sit', 0.6 + v * 1.7, 0.03), stillOf(d, 'clap', 0.5 + v * 0.43), stillOf(d, 'cheer', 0.7 + v * 0.5)] : [stillOf(d, v % 2 ? 'idle' : 'wait', 0.8 + v * 1.9), stillOf(d, 'clap', 0.4 + v * 0.43), stillOf(d, 'cheer', 0.6 + v * 0.5)];
    const P = [[], [], []], N = [[], []], uv = [], col = [], code = [], idx = [], map2 = new Map(), head = d.ix.head;
    const skin = (M, x, y, z, si, sw, o, nr) => { let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = sw[o + k]; if (!w) continue; const b = si[o + k] * 12; X += w * (M[b] * x + M[b + 1] * y + M[b + 2] * z + (nr ? 0 : M[b + 3])); Y += w * (M[b + 4] * x + M[b + 5] * y + M[b + 6] * z + (nr ? 0 : M[b + 7])); Z += w * (M[b + 8] * x + M[b + 9] * y + M[b + 10] * z + (nr ? 0 : M[b + 11])); } return [X, Y, Z]; };
    const put = (x, y, z, nx, ny, nz, si, sw, o) => { for (let k = 0; k < 3; k++) P[k].push(...skin(POSES[k], x, y, z, si, sw, o)); for (let k = 0; k < 2; k++) N[k].push(...skin(POSES[k], nx, ny, nz, si, sw, o, true)); return code.length; };
    const W8 = Float32Array.from(L.sw, w => w / 255);
    for (const i of S.idx) { let q = map2.get(i); if (q === undefined) { q = put(L.pos[i * 3], L.pos[i * 3 + 1], L.pos[i * 3 + 2], L.nrm[i * 3] / 127, L.nrm[i * 3 + 1] / 127, L.nrm[i * 3 + 2] / 127, L.si, W8, i * 4); map2.set(i, q); uv.push(...uvOf(id, A[i * 2], A[i * 2 + 1])); col.push(1, 1, 1); let hw = 0; for (let k = 0; k < 4; k++) { const b = L.si[i * 4 + k]; if (b === head || (d.parent[b] === head)) hw += W8[i * 4 + k]; } code.push(hw > 0.5 ? 1 : 0); } idx.push(q); }
    if (robe) {
      const g = gown(d, { fine: false, stole: kind === 'teacher' ? '#8d1f2d' : CLOTH.orange, tone: kind === 'teacher' ? 0.55 : 0.92 + (v % 3) * 0.08 }), o = code.length;
      for (let i = 0; i < g.n; i++) { put(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], g.nrm[i * 3], g.nrm[i * 3 + 1], g.nrm[i * 3 + 2], g.si, g.sw, i * 4); uv.push(...white); col.push(g.col[i * 3], g.col[i * 3 + 1], g.col[i * 3 + 2]); code.push(0); } for (const i of g.idx) idx.push(o + i);
      const h = d.WP[head], f = d.hat, si = [head, 0, 0, 0], sw = [1, 0, 0, 0], o2 = code.length, tilt = (v % 4 - 1.5) * 0.05;
      for (let i = 0; i < cp.length / 3; i++) { const x = cp[i * 3] + cp[i * 3 + 1] * tilt, y = cp[i * 3 + 1] - cp[i * 3] * tilt; put(h.x + x * f.s * 1.03, h.y + f.y + y * f.s, h.z + (f.z || 0) + cp[i * 3 + 2] * f.s * 1.03, cn[i * 3], cn[i * 3 + 1], cn[i * 3 + 2], si, sw, 0); uv.push(...white); col.push(cc[i * 3], cc[i * 3 + 1], cc[i * 3 + 2]); code.push(2); } for (const i of ci) idx.push(o2 + i);
    }
    // the neck, which the head turns on; standing up, they stand where they sat
    const nk = POSES.map(M => { const w = d.WP[d.ix.neck]; const b = d.ix.neck * 12; return [M[b] * w.x + M[b + 1] * w.y + M[b + 2] * w.z + M[b + 3], M[b + 8] * w.x + M[b + 9] * w.y + M[b + 10] * w.z + M[b + 11]]; });
    for (let k = 1; k < 3; k++) for (let i = 0; i < code.length; i++) { P[k][i * 3] += nk[0][0] - nk[k][0]; P[k][i * 3 + 2] += nk[0][1] - nk[k][1] + (robe ? 0.1 : 0); }
    m = { n: code.length, P, N, uv, col, code, idx, neck: nk[0], capY: (robe ? P[1][(code.length - 1) * 3 + 1] : 0) }; models.set(key, m); return m;
  };
  const list = []; let q = 0; const r = (n) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); };
  for (const s of seats) if (s.who) { q++; list.push({ x: s.x, z: s.z - 0.02, yaw: (r(q) - 0.5) * 0.12, id: G[Math.floor(r(q + 0.5) * G.length)], kind: 'grad', lod: !low && s.col < 2 ? 1 : 2, v: Math.floor(r(q + 0.7) * 3), h: 0.96 + r(q + 0.2) * 0.07 }); }
  for (const f of families) { q++; list.push({ ...f, id: (r(q) < 0.72 ? K : G)[Math.floor(r(q + 0.5) * (r(q) < 0.72 ? K : G).length)], kind: 'kin', lod: 2, v: Math.floor(r(q + 0.7) * 4), h: 0.94 + r(q + 0.2) * 0.1 }); }
  faculty.forEach((f, i) => list.push({ ...f, id: K[(i * 3 + 1) % K.length], kind: 'teacher', lod: low ? 2 : 1, v: i % 3, h: 1, up: f.up }));
  let nv = 0, ni = 0; for (const p of list) { p.m = model(p.id, p.kind, p.lod, p.v); nv += p.m.n; ni += p.m.idx.length; if ((++q & 7) === 0) { await rest(); if (!alive()) return null; } }
  const ox = list[0].x, oz = list[0].z + 12, pA = new Float32Array(nv * 3), pB = new Float32Array(nv * 3), pC = new Float32Array(nv * 3), nA = new Int8Array(nv * 3), nB2 = new Int8Array(nv * 3), uv = new Uint16Array(nv * 2), col = new Uint8Array(nv * 3), aP = new Float32Array(nv * 4), idx = new Uint32Array(ni), caps = []; let o = 0, oi = 0;
  for (const p of list) {
    const m = p.m, c = Math.cos(p.yaw), s = Math.sin(p.yaw), up = p.up || 0, rn = 0.02 + r(o + 0.3) * 0.96, X = (x, z) => p.x + (c * x + s * z) * p.h, Z = (x, z) => p.z + (-s * x + c * z) * p.h, nx = X(...m.neck), nz = Z(...m.neck);
    for (let i = 0; i < m.n; i++) {
      const j = (o + i) * 3, a = i * 3; for (const [src, dst] of [[m.P[0], pA], [m.P[1], pB], [m.P[2], pC]]) { dst[j] = X(src[a], src[a + 2]) - ox; dst[j + 1] = src[a + 1] * p.h + up; dst[j + 2] = Z(src[a], src[a + 2]) - oz; }
      for (const [src, dst] of [[m.N[0], nA], [m.N[1], nB2]]) { const x = src[a], z = src[a + 2]; dst[j] = clamp((c * x + s * z) * 127, -127, 127); dst[j + 1] = clamp(src[a + 1] * 127, -127, 127); dst[j + 2] = clamp((-s * x + c * z) * 127, -127, 127); }
      uv[(o + i) * 2] = m.uv[i * 2] * 65535; uv[(o + i) * 2 + 1] = m.uv[i * 2 + 1] * 65535; for (let k = 0; k < 3; k++) col[j + k] = Math.min(255, m.col[a + k] * 255); const w = (o + i) * 4; aP[w] = nx - ox; aP[w + 1] = nz - oz; aP[w + 2] = m.code[i] + rn; aP[w + 3] = p.yaw;
    }
    for (let i = 0; i < m.idx.length; i++) idx[oi + i] = m.idx[i] + o; if (p.kind === 'grad') caps.push([nx + s * 0.1, m.capY * p.h, nz + c * 0.1, rn]); o += m.n; oi += m.idx.length; if ((++q & 31) === 0) { await rest(); if (!alive()) return null; }
  }
  capParts.dispose(); const g = new THREE.BufferGeometry(), drop = function () { this.array = null; }, at = (k, a, n, norm = false) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm).onUpload(drop));
  at('position', pA, 3); at('normal', nA, 3, true); at('aB', pB, 3); at('nB', nB2, 3, true); at('aC', pC, 3); at('uv', uv, 2, true); at('color', col, 3, true); at('aP', aP, 4); g.setIndex(new THREE.BufferAttribute(idx, 1).onUpload(drop)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 2), 34);
  const u = crowdUniforms(), mat = fogify(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.78, metalness: 0, alphaTest: 0.45, side: THREE.DoubleSide }), patchCrowd(u, false)), dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.onBeforeCompile = patchCrowd(u, true); dep.customProgramCacheKey = () => 'commence-depth';
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'commence-people'; mesh.position.set(ox, 0, oz); mesh.customDepthMaterial = dep; mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, u, caps, at: (x, z, k) => u.uLook.value.set(x - ox, z - oz, k), wave: (z) => { u.uWave.value = z - oz; }, tris: ni / 3, verts: nv, free: () => { g.dispose(); mat.dispose(); dep.dispose(); map.dispose(); } };
}
const rest = () => new Promise(r => setTimeout(r, 0));

// ------------------------------------------------------------------------------------------------ the caps in the air
// One draw: all of them thrown at once, each its own way, down again and flat on the grass. The first `still` ones are the
// squirrels', which only sit where they are put (set(i, matrix)).
export class Caps {
  constructor(from, still) {
    const n = from.length, g = capGeo(8), V = new Float32Array((n + still) * 4), S = new Float32Array((n + still) * 2); this.still = still; this.u = { uT: { value: -1 } };
    const m = this.mesh = new THREE.InstancedMesh(g, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#0c1730', roughness: 0.65, side: THREE.DoubleSide }), (sh) => { sh.uniforms.uCT = this.u.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', CAP_PARS).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + CAP_FLY + '\n  objectNormal = fR * objectNormal;').replace('#include <begin_vertex>', CAP_AT); }), n + still); m.name = 'commence-caps'; m.frustumCulled = false; m.castShadow = false;
    const M = new THREE.Matrix4(), rnd = (i) => { const s = Math.sin(i * 57.3 + 9.1) * 43758.5; return s - Math.floor(s); };
    for (let i = 0; i < still; i++) { V[i * 4 + 3] = -1; m.setMatrixAt(i, M.makeScale(0, 0, 0)); }
    from.forEach(([x, y, z, r], i) => { const k = i + still, a = rnd(i) * TAU, q = rnd(i + 0.5) * 2.1; m.setMatrixAt(k, M.makeTranslation(x, y, z)); V.set([Math.cos(a) * q, 8.5 + rnd(i + 0.3) * 6.5, Math.sin(a) * q, r * 0.45], k * 4); S.set([rnd(i + 0.7) * TAU, (3 + rnd(i + 0.9) * 6) * (i & 1 ? 1 : -1)], k * 2); });
    g.setAttribute('aV', new THREE.InstancedBufferAttribute(V, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 2)); m.count = still;
  }
  set(i, m4) { this.mesh.setMatrixAt(i, m4); this.mesh.instanceMatrix.needsUpdate = true; }
  fly(t) { this.mesh.count = t < 0 ? this.still : this.mesh.instanceMatrix.count; this.u.uT.value = t; }
  free() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
const FALL = '5.4';   // half of what pulls a cap down (they are light: less than a stone's 4.9 would look, with the air under the board, a little more)
const CAP_PARS = `#include <common>
attribute vec4 aV; attribute vec2 aS; uniform float uCT;`;
const CAP_FLY = `
  float fY = instanceMatrix[3][1] - 0.06, fL = (aV.y + sqrt(aV.y * aV.y + 4.0 * ${FALL} * fY)) / (2.0 * ${FALL}), fT = aV.w < 0.0 ? 0.0 : clamp(uCT - aV.w, 0.0, fL), fA = aV.w < 0.0 ? 0.0 : aS.y * (fL - fT) * step(0.0001, fT) * smoothstep(0.0, 0.35, fT);
  float fc = cos(fA), fs = sin(fA), kx = cos(aS.x), kz = sin(aS.x), k1 = 1.0 - fc;
  mat3 fR = mat3(fc + kx * kx * k1, kz * fs, kx * kz * k1, -kz * fs, fc, kx * fs, kx * kz * k1, -kx * fs, fc + kz * kz * k1);`;
const CAP_AT = `
  vec3 transformed = fR * position;
  if (aV.w >= 0.0) { if (uCT < aV.w) transformed = vec3(0.0, -50.0, 0.0); transformed += vec3(aV.x * fT, aV.y * fT - ${FALL} * fT * fT, aV.z * fT); }`;
