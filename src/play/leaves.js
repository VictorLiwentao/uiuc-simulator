// The heaps of leaves on the lawns (rules.js says where): the heaps near you as one instanced shape, and single leaves
// for the few nearest, which fly up when you go through one and settle round about until the heap is raked together again.
// The flight is all in the shader: a heap is a slot (where it is, since when it is up, how it was hit).
import * as THREE from 'three';
import { U, fogify } from '../env.js';
import { mat } from '../folk/craft.js';
import { piles, Cells } from './rules.js';
import { GREEN_ON, LEAF_KIT, loadGreen } from '../block-green.js';

const COLS = ['#c8641e', '#d98a24', '#e0ad35', '#a8401c', '#8f5a26', '#c24a1a', '#d9b04a', '#7e6a2c'];
const FAR = 135, SLOTS = 12, NEAR = 46, BACK = 45;   // [m] heaps drawn, leaves drawn; [s] until a heap is back
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _y = new THREE.Vector3(0, 1, 0);
const moundH = (r) => 0.62 * Math.pow(Math.max(0, Math.cos(Math.min(1, r / 1.3) * Math.PI / 2)), 0.8);
const snowy = (sh, k) => { sh.uniforms.uSnow = U.uSnow; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;').replace('#include <color_fragment>', `#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .96), uSnow * ${k});`); };

// How a heap of leaves looks at this quality, for whoever has one (Gus has eight: folk/gus.js). On High a leaf is a
// photograph and the heap a photograph of leaf litter (block-green.js; loadGreen fetches them). n leaves, R: chances
export function heapLook(n, R, aa) {
  const photo = GREEN_ON, K = LEAF_KIT;
  const leaf = photo ? K.geo() : new THREE.BufferGeometry(); if (!photo) { leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, -0.27, 0.07, -0.08, 0, 0, 0, 0.27, 0.07, -0.08, 0, 0.04, 0.5, 0.17, 0.06, 0.22, -0.17, 0.06, 0.22], 3)); leaf.setIndex([0, 1, 2, 0, 2, 3, 1, 6, 2, 2, 5, 3, 6, 4, 2, 2, 4, 5]); leaf.computeVertexNormals(); }
  const cell = photo && new Float32Array(n * 2), sets = photo && [K.gold, K.gold, K.red, K.red, K.dry]; if (photo) leaf.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  return {
    photo, leaf, size: photo ? '.19 + .11' : '.17 + .1', mat: { roughness: photo ? 0.62 : 0.75, side: THREE.DoubleSide, ...(photo ? { map: K.tex.leaves, alphaTest: 0.5, alphaToCoverage: aa } : {}) },
    shade(sh) { snowy(sh, '.14'); if (photo) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = aCell + uv * .125;'); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= 1.12;'); } },
    color(i) { if (photo) { const st = sets[Math.floor(R() * sets.length)]; K.cellOf(st[Math.floor(R() * st.length)][0], cell, i * 2); } return (photo ? _c.set('#ffffff') : _c.set(COLS[Math.floor(R() * COLS.length)])).multiplyScalar(0.8 + R() * 0.4); },
  };
}
export function heapMound(R) {
  const photo = GREEN_ON, K = LEAF_KIT;
  const rings = [1.22, 1.08, 0.92, 0.76, 0.6, 0.45, 0.3, 0.15, 0.001], hg = new THREE.LatheGeometry(rings.map(r => new THREE.Vector2(r, moundH(r) - (r > 1.1 ? 0.1 : 0.05))), 26).toNonIndexed(), Q = hg.attributes.position, col = new Float32Array(Q.count * 3);
  for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), a = Math.atan2(z, x), k = 1 + 0.09 * Math.sin(a * 3) + 0.05 * Math.sin(a * 7 + 1), b = Math.sin(x * 23.1 + z * 9.7) * Math.sin(z * 19.3 - x * 5.1) * 0.045 * (y > 0.02 ? 1 : 0); Q.setXYZ(i, x * k, y * (1 + 0.1 * Math.sin(a * 5 + y * 9)) + b, z * k); }
  hg.computeVertexNormals();
  for (let i = 0; i < Q.count; i += 3) { _c.set(photo ? '#fff0dc' : COLS[Math.floor(R() * COLS.length)]).multiplyScalar(photo ? 1.05 : 0.6 + R() * 0.45); for (let j = 0; j < 3; j++) col.set([_c.r, _c.g, _c.b], (i + j) * 3); } hg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (photo) { const uv = new Float32Array(Q.count * 2); for (let i = 0; i < Q.count; i++) uv.set([Q.getX(i) / 1.35 + 0.3, Q.getZ(i) / 1.35 + Q.getY(i) * 0.35], i * 2); hg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); hg.deleteAttribute('normal'); hg.computeVertexNormals(); }
  const hm = photo ? new THREE.MeshStandardMaterial({ map: K.tex.litter, vertexColors: true, roughness: 0.75 }) : mat('cloth').clone(); fogify(hm, (sh) => snowy(sh, 'clamp(vNormal.y * .55 + .3, 0., .8)'));
  return { geo: hg, mat: hm };
}

export class Leaves {
  constructor(g, low) {
    this.g = g; this.cells = new Cells(piles); this.up = new Map();   // heap -> { t, slot }: the ones that flew up
    this.per = low ? 80 : 170; const n = this.per * SLOTS; this.n = low ? 5 : SLOTS;
    let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    // (on High a leaf is a photograph, and the heap a photograph of leaf litter: block-green.js)
    this.photo = GREEN_ON;
    const look = heapLook(n, R, !!g.quality.aa), leaf = look.leaf;
    this.uP = { value: Array.from({ length: SLOTS }, () => new THREE.Vector4(-1, 0, 0, 0)) }; this.uO = { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) };
    const mt = fogify(new THREE.MeshStandardMaterial(look.mat), (sh) => {
      sh.uniforms.uP = this.uP; sh.uniforms.uO = this.uO; look.shade(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aV; attribute vec4 aR; attribute vec3 aH; uniform vec4 uP[${SLOTS}]; uniform vec4 uO[${SLOTS}];   // aV: how it flies, its slot; aR: chances; aH: where in the heap. uP: seconds since it went up (below 0: lying there), how it was hit, how full. uO: the heap's middle, its size
mat3 lfTurn(float a, float b) { float c = cos(a), s = sin(a), d = cos(b), e = sin(b); return mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(1., 0., 0., 0., d, e, 0., -e, d); }
vec3 lfOff; mat3 lfM; float lfS;
void lfGo() {
  int k0 = int(aV.w + .5); vec4 P = uP[k0], O = uO[k0]; float t = max(P.x, 0.), k = 1.5, d = (1. - exp(-k * t)) / k, hit = length(P.yz); vec3 r0 = aH * vec3(O.w, .75 + .25 * O.w, O.w), v = aV.xyz; v.xz *= .7 + .4 * hit; v.y *= .5 + .42 * hit; v.xz += P.yz * (1.2 + 3.2 * aR.x);
  vec3 o = vec3(v.x * d, 0., v.z * d); o.y = v.y * d - (.75 + .5 * aR.y) * (t - d) * 1.15; float yg = .04 + .05 * aR.z, y = max(r0.y + o.y, P.x < 0. ? -1. : yg), up = smoothstep(yg, yg + .5, y) * step(0., P.x);
  o.xz += up * (.32 * vec2(sin(t * 2.6 + aR.x * 30.), cos(t * 2.1 + aR.y * 30.)) - .32 * vec2(sin(aR.x * 30.), cos(aR.y * 30.)) * exp(-3. * t)); o.y = y;
  float a = aR.x * 6.283 + (aR.y - .5) * 14. * d, b = (aR.z - .5) * 1.5 * (P.x < 0. ? 1. : .35 + up) + up * sin(t * (3. + 4. * aR.x) + aR.w * 6.) * 1.1; lfS = P.w;
  lfOff = O.xyz + vec3(r0.x + o.x, o.y, r0.z + o.z); lfM = lfTurn(a, b);
}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  lfGo(); objectNormal = lfM * objectNormal;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n  transformed = lfM * (transformed * (${look.size} * aR.y) * lfS) + lfOff;`);
    });
    const L = this.leaves = new THREE.InstancedMesh(leaf, mt, n); L.name = 'play-leaves'; L.frustumCulled = false; L.receiveShadow = true; L.visible = false;
    const V = new Float32Array(n * 4), A = new Float32Array(n * 4), H = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const slot = Math.floor(i / this.per), a = R() * 6.283, r = Math.sqrt(R()) * 1.2, out = 0.7 + R() * 1.9; L.setMatrixAt(i, _m.identity());
      L.setColorAt(i, look.color(i)); H.set([Math.cos(a) * r, moundH(r) + 0.02 + R() * 0.08, Math.sin(a) * r], i * 3); V.set([Math.cos(a) * out, 3.2 + R() * 6.2, Math.sin(a) * out, slot], i * 4); A.set([R(), R(), R(), R()], i * 4);
    }
    leaf.setAttribute('aV', new THREE.InstancedBufferAttribute(V, 4)); leaf.setAttribute('aR', new THREE.InstancedBufferAttribute(A, 4)); leaf.setAttribute('aH', new THREE.InstancedBufferAttribute(H, 3)); L.count = this.per * this.n;
    // the heap itself: many small faces in the colours of leaves, so that from afar it reads as one
    const { geo: hg, mat: hm } = heapMound(R);
    const M = this.mounds = new THREE.InstancedMesh(hg, hm, 128); M.name = 'play-mounds'; M.castShadow = M.receiveShadow = true; M.frustumCulled = false; M.count = 0; M.visible = false;
    g.scene.add(M, L); this.slot = new Array(this.n).fill(null); this.px = 1e9; this.pz = 0; this.t = 0; this.near = [];
  }
  y(o) { if (o.y === undefined) { const S = this.g.surface; o.y = (S && S.height(o.x, o.z)) || 0; } return o.y; }
  full(o) { const u = this.up.get(o.i); return !u ? 1 : u.back ? u.back : 0; }
  // what is drawn, once you have moved on a little (or a heap went up or came back)
  place(x, z) {
    this.px = x; this.pz = z; const l = []; this.cells.near(x, z, FAR, (o) => { const d = Math.hypot(o.x - x, o.z - z); if (d < FAR) l.push([d, o]); }); l.sort((a, b) => a[0] - b[0]); if (l.length > 128) l.length = 128; this.near = l.map(q => q[1]);
    let n = 0; for (const [d, o] of l) { const f = this.full(o); if (f <= 0) continue; const e = o.r / 1.15 * f * Math.min(1, (FAR - d) / 12 + 0.05); this.mounds.setMatrixAt(n++, _m.compose(_p.set(o.x, this.y(o) - (1 - f) * 0.1, o.z), _q.setFromAxisAngle(_y, o.i * 1.3), _s.set(e, e, e))); }
    this.mounds.count = n; this.mounds.visible = n > 0; this.mounds.instanceMatrix.needsUpdate = true;
    // the leaves go to the nearest; a heap keeps its slot while it is among them
    const want = l.filter(q => q[0] < NEAR).slice(0, this.n).map(q => q[1]); for (let i = 0; i < this.n; i++) if (this.slot[i] && !want.includes(this.slot[i])) this.slot[i] = null;
    for (const o of want) { if (this.slot.includes(o)) continue; const i = this.slot.indexOf(null); if (i < 0) break; this.slot[i] = o; } this.write(); this.leaves.visible = want.length > 0; if (this.photo && l.length) loadGreen(this.g.quality);
  }
  write() { for (let i = 0; i < this.n; i++) { const o = this.slot[i], P = this.uP.value[i]; if (!o) { P.set(-1, 0, 0, 0); continue; } const u = this.up.get(o.i); this.uO.value[i].set(o.x, this.y(o), o.z, o.r / 1.15); if (!u) P.set(-1, 0, 0, 1); else if (u.back) P.set(-1, 0, 0, u.back); else P.set(u.t, u.vx, u.vz, Math.min(1, Math.max(0, (BACK - u.t) / 3))); } }
  // the heap someone going from (x0, z0) to (x, z) at height y gets into, or null
  hit(x0, z0, x, z, y) {
    let got = null; for (const o of this.near) { if (Math.abs(o.x - x) > 4 || Math.abs(o.z - z) > 4 || this.up.has(o.i)) continue; const dx = x - x0, dz = z - z0, l = dx * dx + dz * dz, u = l > 0 ? Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.z - z0) * dz) / l)) : 0; if (Math.hypot(x0 + dx * u - o.x, z0 + dz * u - o.z) < o.r * 0.72 + 0.15 && y < 0.75) { got = o; break; } } return got;
  }
  burst(o, vx, vz) { this.up.set(o.i, { t: 0, vx, vz, back: 0 }); this.place(this.px, this.pz); }
  update(dt, x, z) {
    this.t += dt; let again = Math.hypot(x - this.px, z - this.pz) > 7;
    if (this.up.size) { for (const [i, u] of this.up) { u.t += dt; if (u.t > BACK) { u.back = Math.min(1, u.back + dt * 0.8); if (u.back >= 1) this.up.delete(i); again = true; } } if (!again) this.write(); }
    if (again) this.place(x, z);
  }
  hide() { this.mounds.visible = this.leaves.visible = false; this.px = 1e9; }
}
