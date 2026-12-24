// High Tide: how it looks. The wall is a hundred metres of folded, painted plywood over the outdoor pool at the ARC; the water
// is one tall block that stands on the pool and grows. Everything is in the wall's own space: x across, y up, z out of it.
import * as THREE from 'three';
import { waterMaterial } from '../ground.js';
import { W, TOP, BELL } from './play.js';

const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); }, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// (it all stands in full sun: colours a shade deeper than they should look)
const deep = (c) => { const k = new THREE.Color(c), h = {}; k.getHSL(h); return k.setHSL(h.h, Math.min(1, h.s * 1.25), h.l * 0.62); };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color: deep(color), roughness: 0.55, ...o });
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const HW = W + 1.1;
// how far the wall stands out at a place: big folds, and none under a wheel or a rail
export const relief = (x, y) => { const i = Math.round(x / 2.5), j = Math.round(y / 3); return (rnd(i * 31 + j * 17) - 0.45) * 0.95; };

export function makeWall() {
  const G = new THREE.Group(), nx = 6, ny = 36, dx = HW * 2 / nx, dy = (TOP + 3.4) / ny, pos = [], col = [], uv = [], c = new THREE.Color(), P = (i, j) => [-HW + i * dx, j * dy, i === 0 || i === nx || j === ny ? 0 : relief(-HW + i * dx, j * dy) * 0.9];
  const ZONE = [['#d9c39a', '#cdb283', '#e8590c', '#b9a37c'], ['#3f9cc4', '#5bb0d2', '#e9dcc0', '#2b7fae'], ['#eaa82e', '#f0b94e', '#c9541a', '#dc931c'], ['#1d3c70', '#28508c', '#e8590c', '#162f5c']];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], flip = (i + j) % 2; for (const [k, T] of (flip ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]).entries()) {
      const z = ZONE[Math.min(3, Math.floor((j + 0.5) * dy / 25))], r = rnd(j * 57 + i * 13 + k * 7); c.set(z[r < 0.44 ? 0 : r < 0.76 ? 1 : r < 0.88 ? 2 : 3]).multiplyScalar(0.5 + rnd(j * 3 + i + k) * 0.12); for (const v of T) { pos.push(...q[v]); col.push(c.r, c.g, c.b); uv.push(q[v][0] / 2.4, q[v][1] / 2.4); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.computeBoundingSphere();
  const tex = canvas(256, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(90,60,30,${rnd(i) * 0.05})`; x.fillRect(rnd(i + 3) * w, rnd(i + 5) * h, 30 * rnd(i + 8), 1); } x.fillStyle = 'rgba(30,25,20,.42)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 8, 16 + j * 32, 2.2, 0, 7); x.fill(); } }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; o.name = 'high-tide'; G.add(o); return o; }; add(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: 0.78, flatShading: true }));
  // what holds it up: a frame of steel behind, seen from the sides
  const navy = std('#13294b', { roughness: 0.6 }), or = std('#ff5f05', { roughness: 0.45 }), body = add(new THREE.BoxGeometry(HW * 2, TOP + 3.4, 1.1).translate(0, (TOP + 3.4) / 2, -1.02), navy); body.name = 'high-tide'; for (const k of [-1, 1]) add(new THREE.BoxGeometry(0.42, TOP + 5, 1.7).translate(k * (HW + 0.2), (TOP + 5) / 2, -0.35), or);
  // how high you are, painted on the wall
  for (const m of [25, 50, 75]) { const t = canvas(512, 160, (x, w, h) => { x.fillStyle = '#ff5f05'; x.beginPath(); x.roundRect(6, 26, w - 12, h - 52, 54); x.fill(); x.fillStyle = '#fff6e2'; x.font = '900 92px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${m} m`, w / 2, h / 2 + 4); }); const o = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.62), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 })); o.position.set(0, m, 0.62); o.name = 'high-tide'; G.add(o); }
  // the bell and what it hangs from
  const beam = add(new THREE.BoxGeometry(6, 0.35, 0.35).translate(0, TOP + 3.1, 1), or); void beam; for (const k of [-1, 1]) add(new THREE.BoxGeometry(0.3, 0.3, 1.5).translate(k * 2.7, TOP + 3.1, 0.4), or);
  const brass = std('#e3aa3c', { metalness: 0.7, roughness: 0.24 }), bell = new THREE.Group(), prof = [[0.02, 0], [0.34, -0.03], [0.5, -0.2], [0.56, -0.6], [0.66, -1.05], [0.86, -1.42], [1.02, -1.6], [0.98, -1.68], [0.8, -1.6]].map(p => new THREE.Vector2(...p)); const bm = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), brass); brass.side = THREE.DoubleSide; bm.castShadow = true; const cl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), std('#7a5a2a')); cl.position.y = -1.72; bell.add(bm, cl); bell.position.set(BELL.x, TOP + 2.95, 1); bell.traverse(o => { o.name = 'high-tide'; }); G.add(bell); G.bell = bell;
  // little flags off the top edge
  const fl = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 0.8, 3).rotateX(Math.PI).translate(0, -0.4, 0), std('#fff'), 16); for (let i = 0; i < 16; i++) { fl.setMatrixAt(i, new THREE.Matrix4().setPosition(-HW + 0.5 + i * (HW * 2 - 1) / 15, TOP + 3.3, 0.35)); fl.setColorAt(i, c.set(['#ff5f05', '#fff6e2', '#2d7fb8', '#ffcf5a'][i % 4])); } fl.name = 'high-tide'; G.add(fl); return G;
}

// ---------------------------------------------------------------------------------------- what you hold on to
const blob = (r, sx, sy, sz, k = 0.16) => { const g = new THREE.SphereGeometry(r, 24, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + k * Math.sin(x * 5.1 + 1) * Math.cos(y * 6.3) + k * 0.5 * Math.sin(z * 7 + x * 3); p.setXYZ(i, x * n * sx, y * n * sy, z * n * sz); } g.computeVertexNormals(); return g; };
export function makeHolds(L) {
  const G = new THREE.Group(), jug = blob(0.46, 1.25, 0.72, 0.8), crumb = new THREE.IcosahedronGeometry(0.5, 1).scale(1.2, 0.72, 0.78), M = { jug: std('#ff5f05', { roughness: 0.42 }), slide: std('#2fb6d8', { roughness: 0.38 }), spin: std('#ffcf3f', { roughness: 0.4 }), crumb: std('#a99f92', { flatShading: true, roughness: 0.9 }) }, steel = std('#dfe6ee', { metalness: 0.4, roughness: 0.32 }), navy = std('#13294b'), wheels = new Set(); const S = (o) => { o.castShadow = true; o.receiveShadow = true; o.name = 'high-tide'; return o; };
  const crack = canvas(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#2b2520'; x.lineWidth = 4; for (let i = 0; i < 7; i++) { let a = rnd(i) * 128, b = rnd(i + 20) * 128; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 4; j++) x.lineTo(a += (rnd(i * 5 + j) - 0.5) * 60, b += (rnd(i * 9 + j) - 0.5) * 60); x.stroke(); } }); M.crumb.map = crack;
  for (const h of L) {
    const z = 0.55; if (h.k === 'spring') { const g = new THREE.Group(), pad = S(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.8, 0.26, 32), M.spin)), coil = S(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.075, 8, 28).rotateX(Math.PI / 2), steel)), c2 = coil.clone(), base = S(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.5), navy)); coil.position.y = -0.3; c2.position.y = -0.48; base.position.y = -0.64; const ar = S(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.34, 4), std('#ff5f05'))); ar.position.y = 0.3; g.add(pad, coil, c2, base, ar); g.pad = pad; g.ar = ar; g.position.set(h.x, h.y - 0.15, 0.95); h.o = g; G.add(g); continue; }
    if (h.k === 'slide') { const w = Math.min(W, h.r) * 2 + 0.8, x = clamp(h.hx, -W + w / 2 - 0.2, W - w / 2 + 0.2); const r = S(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, w, 6, 12).rotateZ(Math.PI / 2), steel)); r.position.set(x, h.hy, z - 0.02); G.add(r); for (const k of [-1, 1]) { const e = S(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 14).rotateX(Math.PI / 2), navy)); e.position.set(x + k * w / 2, h.hy, 0.3); G.add(e); } }
    if (h.k === 'spin' && !wheels.has(h.hy)) { wheels.add(h.hy); const w = new THREE.Group(), rim = S(new THREE.Mesh(new THREE.TorusGeometry(h.r, 0.12, 10, 56), steel)), hub = S(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.75, 24).rotateX(Math.PI / 2), navy)); w.add(rim, hub); for (let i = 0; i < 3; i++) { const s = S(new THREE.Mesh(new THREE.BoxGeometry(h.r, 0.14, 0.12).translate(h.r / 2, 0, 0), steel)); s.rotation.z = i * Math.PI * 2 / 3; w.add(s); } w.position.set(h.hx, h.hy, z - 0.06); w.w = h.w; G.add(w); (G.wheels || (G.wheels = [])).push(w); }
    const m = S(new THREE.Mesh(h.k === 'crumb' ? crumb : jug, M[h.k] || M.jug)); m.position.set(h.x, h.y, z + 0.12); m.rotation.z = h.k === 'spin' ? 0 : (rnd(h.i) - 0.5) * 0.5; m.rotation.y = rnd(h.i + 5) * 0.6; h.o = m; G.add(m);
  }
  return G;
}
export function makeNuts(n) { const g = new THREE.Group(), nut = new THREE.SphereGeometry(0.27, 16, 12).scale(1, 1.2, 1), cap = new THREE.SphereGeometry(0.31, 16, 8, 0, 7, 0, 1.45).translate(0, 0.07, 0), gold = new THREE.MeshStandardMaterial({ color: '#f0a010', roughness: 0.3, metalness: 0.3, emissive: '#b05c00', emissiveIntensity: 0.5 }), br = std('#8a4f22'); for (let i = 0; i < n; i++) { const o = new THREE.Group(), a = new THREE.Mesh(nut, gold), b = new THREE.Mesh(cap, br); a.name = b.name = 'high-tide'; a.castShadow = true; o.add(a, b); g.add(o); } return g; }

// ---------------------------------------------------------------------------------------- the water, and what floats on it
export function makeWater() {
  const G = new THREE.Group(), X = 13, Z0 = -6, Z1 = 22, wm = waterMaterial(); wm.color.set('#35b4d2'); wm.transparent = true; wm.opacity = 0.86; wm.metalness = 0.12; wm.roughness = 0.09; wm.depthWrite = true; wm.forceSinglePass = true;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z1 - Z0, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, (Z0 + Z1) / 2), wm); top.name = 'high-tide'; top.receiveShadow = true; top.renderOrder = 2; G.add(top); G.top = top;
  // its sides: a block of water, paler where it is thin at the top
  const t = canvas(4, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#c9f4ff'); g.addColorStop(0.03, '#62cfe6'); g.addColorStop(0.3, '#2ba1c6'); g.addColorStop(1, '#14709c'); c.fillStyle = g; c.fillRect(0, 0, 4, 256); });
  const side = new THREE.Mesh(new THREE.BoxGeometry(X * 2, 1, Z1 - Z0).translate(0, -0.5, (Z0 + Z1) / 2), [0, 0, 1, 1, 0, 0].map(k => (k ? new THREE.MeshBasicMaterial({ visible: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: 0.8, roughness: 0.2, depthWrite: false })))); side.name = 'high-tide'; side.renderOrder = 1; G.add(side); G.side = side;
  // foam round the wall and the rim
  const foam = new THREE.MeshBasicMaterial({ color: '#f2fdff', transparent: true, opacity: 0.8 }); const rim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 7), foam, 90); rim.name = 'high-tide'; rim.frustumCulled = false; G.add(rim); G.rim = rim; const m = new THREE.Matrix4();
  G.foam = (t0) => { for (let i = 0; i < 90; i++) { const u = i / 90, s = 0.55 + 0.45 * Math.sin(t0 * 2.2 + i * 1.7), a = i < 40; const x = a ? -HW + (HW * 2) * (i / 39) : -X + X * 2 * ((i - 40) / 49), z = a ? 0.35 + rnd(i) * 0.3 : Z1 - 0.1; m.makeScale(s * 1.3, s * 0.5, s).setPosition(x + Math.sin(t0 + i) * 0.1, 0, z); rim.setMatrixAt(i, m); void u; } rim.instanceMatrix.needsUpdate = true; };
  // three rubber ducks
  G.ducks = []; const y = std('#ffd21f', { roughness: 0.35 }), o = std('#ff7a1a', { roughness: 0.4 }), k = std('#1a1410', { roughness: 0.2 }); for (let i = 0; i < 3; i++) { const d = new THREE.Group(), add = (g, mt) => { const q = new THREE.Mesh(g, mt); q.castShadow = true; q.name = 'high-tide'; d.add(q); return q; }; add(new THREE.SphereGeometry(0.62, 24, 16).scale(1.25, 0.72, 1).translate(0, 0.3, 0), y); add(new THREE.SphereGeometry(0.42, 22, 16).translate(0.42, 0.98, 0), y); add(new THREE.ConeGeometry(0.2, 0.36, 12).rotateZ(-Math.PI / 2).scale(1, 0.6, 1.3).translate(0.92, 0.94, 0), o); add(new THREE.ConeGeometry(0.3, 0.5, 12).rotateZ(1).translate(-0.8, 0.62, 0), y); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.062, 10, 8).translate(0.72, 1.1, s * 0.22), k); G.add(d); G.ducks.push(d); }
  return G;
}
// the dots of your flight, and the ring round what will catch you
export function makeDots(n) { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false }), n); m.name = 'high-tide'; m.frustumCulled = false; m.count = 0; return m; }
export function makeRing() { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.075, 8, 44), new THREE.MeshBasicMaterial({ color: '#5cff86', toneMapped: false, fog: false })), b = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.13, 8, 44), new THREE.MeshBasicMaterial({ color: '#0c2a1c', toneMapped: false })); a.position.z = 0.1; a.name = b.name = 'high-tide'; g.add(a, b); return g; }
// drops: a pool of little balls that fly and fall
export class Drops {
  constructor(n) { this.n = n; this.i = 0; this.a = Array.from({ length: n }, () => ({ t: 9, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1 })); this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.15, transparent: true, opacity: 0.92 }), n); this.mesh.name = 'high-tide'; this.mesh.frustumCulled = false; this.mesh.count = 0; this.c = new THREE.Color(); this.m = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.mesh.setColorAt(i, this.c.set('#fff')); }
  burst(x, y, z, n, sp, colors, s = 1) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n, d = this.a[i], a = Math.random() * 6.283, u = Math.random(); d.t = 0; d.p.set(x + (Math.random() - 0.5) * 0.5, y, z); d.v.set(Math.cos(a) * sp * 0.55 * u, sp * (0.5 + Math.random() * 0.8), Math.sin(a) * sp * 0.35 * u + 1.2); d.s = s * (0.5 + Math.random()); d.c = colors[k % colors.length]; } }
  update(dt) { let n = 0; for (const d of this.a) { if (d.t > 1.5) continue; d.t += dt; d.v.y -= 17 * dt; d.p.addScaledVector(d.v, dt); const s = d.s * Math.max(0, 1 - d.t / 1.5); this.m.makeScale(s, s, s).setPosition(d.p.x, d.p.y, d.p.z); this.mesh.setMatrixAt(n, this.m); this.mesh.setColorAt(n++, this.c.set(d.c)); } this.mesh.count = n; if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; } }
}
