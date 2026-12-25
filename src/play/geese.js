// The Canada geese of campus: small flocks grazing on the lawns ahead of you. Run in among them and they go up, honking.
// One drawing: a goose is a body, a neck that goes down to graze, and two wings folded until it flies (all in the shader).
import * as THREE from 'three';
import { fogify } from '../env.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PER = 7, FLOCKS = 2, N = PER * FLOCKS, SCARE = 4.6;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _c = new THREE.Color();
// a part: colour by height or place, k: which part it moves with (0 body and feet, 1 left wing, 2 right wing, 3 neck and head)
function part(g, k, col) { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, a = new Float32Array(P.count * 3), b = new Float32Array(P.count).fill(k); for (let i = 0; i < P.count; i++) { _c.set(col(P.getX(i), P.getY(i), P.getZ(i))); a.set([_c.r, _c.g, _c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aK', new THREE.BufferAttribute(b, 1)); g.deleteAttribute('uv'); return g; }
export function goose() {
  const body = new THREE.SphereGeometry(1, 12, 9); body.scale(0.135, 0.13, 0.29); { const P = body.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (z < -0.1) P.setY(i, P.getY(i) * (1 - (-z - 0.1) * 1.6) + (-z - 0.1) * 0.35); } } body.translate(0, 0.33, 0); body.computeVertexNormals();
  const neck = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.38, 0.2], [0, 0.5, 0.29], [0, 0.63, 0.3], [0, 0.72, 0.32]].map(p => new THREE.Vector3(...p))), 7, 0.038, 7), head = new THREE.SphereGeometry(1, 9, 7); head.scale(0.045, 0.045, 0.07); head.translate(0, 0.74, 0.345); const bill = new THREE.ConeGeometry(0.022, 0.075, 6); bill.rotateX(Math.PI / 2); bill.translate(0, 0.73, 0.44);
  const wing = (s) => { const g = new THREE.BufferGeometry(), v = [[0.08, 0.4, 0.17], [0.08, 0.4, -0.14], [0.42, 0.42, 0.15], [0.4, 0.42, -0.17], [0.78, 0.42, -0.02], [0.72, 0.42, -0.2]]; g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap(([x, y, z]) => [x * s, y, z]), 3)); g.setIndex(s > 0 ? [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5] : [0, 2, 1, 2, 3, 1, 2, 4, 3, 4, 5, 3]); g.computeVertexNormals(); return g; };
  const leg = (s) => { const g = new THREE.CylinderGeometry(0.011, 0.011, 0.22, 5); g.translate(s * 0.055, 0.11, 0.0); return g; }, foot = (s) => { const g = new THREE.BoxGeometry(0.07, 0.012, 0.1); g.translate(s * 0.055, 0.006, 0.03); return g; };
  const dark = '#1d1b1a'; return mergeGeometries([part(body, 0, (x, y, z) => (z < -0.24 ? dark : y < 0.27 && z < -0.05 ? '#efeae0' : z > 0.16 ? '#cbbba2' : y > 0.37 ? '#7d6a54' : '#96826a')), part(neck, 3, () => dark), part(head, 3, (x, y, z) => (y < 0.74 && z < 0.36 && z > 0.31 ? '#f4f1ea' : dark)), part(bill, 3, () => '#151413'),
    part(wing(1), 1, (x) => (x > 0.5 ? '#3f362c' : '#776450')), part(wing(-1), 2, (x) => (x < -0.5 ? '#3f362c' : '#776450')), part(leg(1), 0, () => dark), part(leg(-1), 0, () => dark), part(foot(1), 0, () => dark), part(foot(-1), 0, () => dark)]);
}
// n birds of one shape, drawn at once: { m: the mesh, aF: what each is doing (see the shader), uT: the time }
export function birds(g, geo, n, name) {
  const aF = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), uT = { value: 0 }, uGlow = { value: 0 }; geo.setAttribute('aF', aF);
  const mt = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), (sh) => { sh.uniforms.uT = uT; sh.uniforms.uGlow = uGlow; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * uGlow;');   // (uGlow: the light of the town on those that fly high at night)
     
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute float aK; attribute vec4 aF; uniform float uT;   // aF: how far in the air (0..1), its own beat, how far the neck is down, 1: only the wings (it stands)
mat3 gsX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); } mat3 gsZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
void gsGo(inout vec3 p, inout vec3 n) {
  float up = aF.x * (1. - aF.w); if (aK > 2.5) { vec3 o = vec3(0., .4, .2); mat3 m = gsX(aF.z * 2.15 * (1. - up) + up * 1.3); p = m * (p - o) + o; n = m * n; }
  else if (aK > .5) { float s = aK < 1.5 ? 1. : -1., b = uT * (9. + 2. * aF.y) + aF.y * 6.28, w = abs(p.x), q; up = aF.x; q = up * sin(b) * .75; vec3 o = vec3(.08 * s, .4, 0.); p.x = o.x + (p.x - o.x) * mix(.12, 1., up); mat3 m = gsZ(s * (q + (1. - up) * -1.15 + up * .12)); p = m * (p - o) + o; p.y += up * smoothstep(.4, .8, w) * sin(b - .9) * .16; n = m * n; }
  else if (p.y < .23) { p.y = mix(p.y, .24 + p.y * .1, up); p.z -= up * .2 * (1. - p.y * 3.); }
}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  vec3 gsP = position; gsGo(gsP, objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = gsP;'); });
    const M = new THREE.InstancedMesh(geo, mt, n); M.name = name; M.frustumCulled = false; M.castShadow = M.receiveShadow = true; M.visible = false; M.count = n; g.scene.add(M); return { m: M, aF, uT, uGlow };
}
// a gosling: round and yellow, all head and feet (drawn at the size of a goose; scale it down)
function gosling() {
  const ball = (x, y, z, sx, sy, sz, w = 12, h = 9) => { const q = new THREE.SphereGeometry(1, w, h); q.scale(sx, sy, sz); q.translate(x, y, z); q.computeVertexNormals(); return q; }, dark = '#2a2620', leg = (s) => { const q = new THREE.CylinderGeometry(0.018, 0.018, 0.16, 5); q.translate(s * 0.075, 0.09, 0); return q; }, foot = (s) => { const q = new THREE.BoxGeometry(0.09, 0.016, 0.13); q.translate(s * 0.08, 0.008, 0.04); return q; };
  const bill = new THREE.ConeGeometry(0.034, 0.09, 6); bill.rotateX(Math.PI / 2); bill.translate(0, 0.585, 0.395);
  return mergeGeometries([part(ball(0, 0.29, 0, 0.17, 0.165, 0.225), 0, (x, y, z) => (y > 0.36 ? '#b5a24a' : y < 0.24 ? '#f6e48c' : '#e8d05c')), part(ball(0, 0.35, -0.2, 0.07, 0.06, 0.09, 8, 6), 0, () => '#c9b24e'), part(ball(0, 0.46, 0.17, 0.085, 0.12, 0.085), 3, () => '#efd968'), part(ball(0, 0.6, 0.25, 0.115, 0.11, 0.12), 3, (x, y, z) => (y > 0.655 && z < 0.29 ? '#a8954a' : '#f4e07a')), part(bill, 3, () => dark),
    part(ball(0.098, 0.625, 0.3, 0.02, 0.024, 0.02, 7, 6), 3, () => '#0d0c0b'), part(ball(-0.098, 0.625, 0.3, 0.02, 0.024, 0.02, 7, 6), 3, () => '#0d0c0b'), part(ball(0.3, 0.4, -0.02, 0.2, 0.05, 0.11, 8, 6), 1, () => '#d9c155'), part(ball(-0.3, 0.4, -0.02, 0.2, 0.05, 0.11, 8, 6), 2, () => '#d9c155'), part(leg(1), 0, () => dark), part(leg(-1), 0, () => dark), part(foot(1), 0, () => dark), part(foot(-1), 0, () => dark)]);
}
// a mother goose and her n goslings (meets.js moves them): pose(i, …) with i = n for the mother
export class Family {
  constructor(g, n) { this.n = n; this.kids = birds(g, gosling(), n, 'meet-goslings'); this.mum = birds(g, goose(), 1, 'meet-goose'); this.t = 0; }
  get visible() { return this.kids.m.visible; } set visible(v) { this.kids.m.visible = this.mum.m.visible = v; }
  // yaw as the player's (0 looks along -z); up: wings 0..1, dn: neck down 0..1, roll: the waddle
  pose(i, x, y, z, yaw, s, up = 0, dn = 0, roll = 0) { const B = i < this.n ? this.kids : this.mum, k = i < this.n ? i : 0; _e.set(0, Math.PI - yaw, roll); B.m.setMatrixAt(k, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.setScalar(s))); B.aF.setXYZW(k, up, i * 0.37 % 1, dn, 1); }
  draw(dt) { this.t += dt; for (const B of [this.kids, this.mum]) { B.uT.value = this.t; B.m.instanceMatrix.needsUpdate = true; B.aF.needsUpdate = true; } }
}
export class Geese {
  constructor(g, onUp) {
    this.g = g; this.onUp = onUp; this.t = 0; this.f = Array.from({ length: FLOCKS }, () => ({ st: 'none', wait: 2 + Math.random() * 4, b: [] }));
    const B = birds(g, goose(), N, 'play-geese'); this.m = B.m; this.aF = B.aF; this.uT = B.uT;
  }
  // a lawn some way off, where you are heading rather than behind, and not in plain sight when they turn up near
  settle(f, x, z, fx, fz) {
    const g = this.g, C = g.camera, cx = -C.matrixWorld.elements[8], cz = -C.matrixWorld.elements[10];
    for (let k = 0; k < 8; k++) {
      const a = Math.atan2(fz, fx) + (Math.random() - 0.5) * 2.6, d = 34 + Math.random() * 46, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; const seen = ((X - x) * cx + (Z - z) * cz) / d > 0.45; if (seen && d < 62) continue;
      if (this.f.some(q => q !== f && q.st !== 'none' && Math.hypot(q.x - X, q.z - Z) < 45)) continue; let ok = true; for (let i = 0; i < 9 && ok; i++) { const q = i * 2.4, r = i ? 2.6 : 0, u = X + Math.cos(q) * r, v = Z + Math.sin(q) * r; if (g.surface.kind(u, v) !== 'grass' || g.collision.resolve(u, v, 0.5, 0)[2]) ok = false; } if (!ok || (this.keep && this.keep(X, Z))) continue;
      f.st = 'graze'; f.x = X; f.z = Z; f.t = 0; f.b = Array.from({ length: PER }, (_, i) => { const q = i * 2.4 + Math.random(), r = 0.5 + Math.sqrt(i / PER) * 2.3, bx = X + Math.cos(q) * r, bz = Z + Math.sin(q) * r; return { x: bx, z: bz, y: (g.surface.height(bx, bz) || 0), yaw: Math.random() * 6.28, up: 0, down: Math.random() < 0.6 ? 1 : 0, dn: 0, t: Math.random() * 4, ph: Math.random(), s: 0.95 + Math.random() * 0.2, vx: 0, vy: 0, vz: 0, go: -1, bank: 0 }; }); return true;
    }
    return false;
  }
  scare(f, x, z, vx, vz) { f.st = 'up'; f.t = 0; const l = Math.hypot(vx, vz) || 1; for (const b of f.b) { const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || 1; b.go = d * 0.045 + Math.random() * 0.12; b.ax = dx / d * 0.75 + vx / l * 0.55; b.az = dz / d * 0.75 + vz / l * 0.55; } if (this.onUp) this.onUp(f); }
  update(dt, x, z, vx, vz, y, on) {
    this.t += dt; this.uT.value = this.t; let any = false; const v = Math.hypot(vx, vz);
    this.f.forEach((f, fi) => {
      if (f.st === 'none') { if (on && (f.wait -= dt) <= 0 && !this.settle(f, x, z, v > 1 ? vx : Math.sin(this.g.player.facing), v > 1 ? vz : -Math.cos(this.g.player.facing))) f.wait = 1.5; if (f.st === 'none') { for (let i = 0; i < PER; i++) this.m.setMatrixAt(fi * PER + i, _m.makeScale(0, 0, 0)); return; } }
      any = true; f.t += dt; const d = Math.hypot(f.x - x, f.z - z);
      if (f.st === 'graze') { if (d > 125) { f.st = 'none'; f.wait = 3; } else if (on && y < 3 && d < SCARE + 2) { let n = 9; for (const b of f.b) n = Math.min(n, Math.hypot(b.x - x, b.z - z)); if (n < (v > 4 ? 2.6 : 1.5)) this.scare(f, x, z, vx, vz); } }
      else if (f.t > 9) { f.st = 'none'; f.wait = 14 + Math.random() * 12; }
      for (let i = 0; i < PER; i++) {
        const b = f.b[i]; b.t += dt; let gone = 1;
        if (f.st === 'graze') { if (b.t > 4) { b.t = Math.random() * 2; b.down = Math.random() < 0.62 && d > 9 ? 1 : 0; b.turn = (Math.random() - 0.5) * 1.6; } if (d < 9) b.down = 0; b.dn += (b.down - b.dn) * Math.min(1, dt * 3.5); if (b.turn && !b.down) { const s = b.turn * dt * 0.7; b.yaw += s; const w = 0.16 * dt; const nx = b.x + Math.sin(b.yaw) * w, nz = b.z + Math.cos(b.yaw) * w; if (Math.hypot(nx - f.x, nz - f.z) < 3.4) { b.x = nx; b.z = nz; } } }
        else if (f.t > b.go) { const u = f.t - b.go; b.up += (1 - b.up) * Math.min(1, dt * 9); b.dn *= 0.9; const sp = Math.min(9, 2.5 + u * 4.5), a = Math.atan2(b.ax, b.az); let da = a - b.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); b.yaw += da * Math.min(1, dt * 7); b.x += Math.sin(b.yaw) * sp * dt; b.z += Math.cos(b.yaw) * sp * dt; b.y += Math.min(4.2, 1 + u * 2.6) * dt; gone = 1 - Math.max(0, (f.t - 7.6) / 1.4); }
        const s = b.s * Math.max(0, Math.min(1, gone)) * Math.min(1, f.t * 3 + (f.st === 'up' ? 1 : 0)); _e.set(-0.28 * b.up, b.yaw, 0); this.m.setMatrixAt(fi * PER + i, _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e), _s.set(s, s, s))); this.aF.setXYZW(fi * PER + i, b.up, b.ph, b.dn, 0);
      }
    });
    this.m.visible = any; if (any) { this.m.instanceMatrix.needsUpdate = true; this.aF.needsUpdate = true; }
  }
}
