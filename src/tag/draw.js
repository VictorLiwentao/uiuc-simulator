// Quad Tag: how it looks. The giant leaf pile and the three small ones, leaves that fly up, flutter down and stay on the lawn, the
// benches, the chalk line round it all and the marks on the grass. Everything is in the arena's own space (play.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GROUND } from '../layers.js';
import { ARENA, PILE, HEAPS, BENCHES } from './play.js';

const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const COLS = ['#d8691c', '#e58a1f', '#eeb030', '#c44a1b', '#a5361a', '#f0c24a', '#b9581f', '#8f4a22', '#d9a441', '#9aa03a'].map(c => new THREE.Color(c));
const _o = new THREE.Object3D(), _c = new THREE.Color(), _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const leafColor = (r) => COLS[Math.min(COLS.length - 1, Math.floor(r * r * 3 + r * (COLS.length - 3)))];

// one leaf, a tenth of a metre long to start with: a pointed oval with a few teeth, folded along its rib and curled up at the tip
function leafGeo() {
  const E = [[0, 0.02], [0.2, 0.14], [0.3, 0.36], [0.27, 0.56], [0.16, 0.8], [0, 1]], P = [], I = [], y = (x, z) => Math.abs(x) * 0.42 + z * z * 0.22; for (const [x, z] of E) { P.push(-x, y(x, z), z - 0.5, 0, y(0, z) - 0.02, z - 0.5, x, y(x, z), z - 0.5); }
  for (let i = 0; i < E.length - 1; i++) { const a = i * 3, b = a + 3; I.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
let LEAF = null, LEAFM = null; const leaf = () => LEAF || (LEAF = leafGeo()), leafMat = () => LEAFM || (LEAFM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, side: THREE.DoubleSide }));
const leaves = (n, shadow) => { const m = new THREE.InstancedMesh(leaf(), leafMat(), n); m.setColorAt(0, _c.set('#fff')); m.name = 'tag-leaves'; m.receiveShadow = true; m.castShadow = shadow; return m; };

// a mound of leaves: a painted heap underneath, and a coat of real ones that breaks its outline
let HEAPT = null, brush = null;
function* paint() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); x.fillStyle = '#7a3c16'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 1500; i++) { if (!(i % 50)) yield; const c = leafColor(rnd(i)), k = 0.55 + rnd(i + 9) * 0.6, X = rnd(i * 3 + 1) * S, Y = rnd(i * 5 + 2) * S, a = rnd(i * 7) * TAU, l = 17 + rnd(i * 11) * 15; x.fillStyle = `rgb(${[c.r, c.g, c.b].map(v => Math.round(Math.pow(v, 0.4545) * 255 * k)).join(',')})`; for (const [ox, oy] of [[0, 0], [S, 0], [0, S], [-S, 0], [0, -S]]) { if (Math.abs(X + ox - S / 2) > S / 2 + 30 || Math.abs(Y + oy - S / 2) > S / 2 + 30) continue; x.save(); x.translate(X + ox, Y + oy); x.rotate(a); x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * 0.1, -l * 0.55, l, 0); x.quadraticCurveTo(-l * 0.1, l * 0.55, -l, 0); x.fill(); x.strokeStyle = 'rgba(50,20,5,.3)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore(); } }
  HEAPT = new THREE.CanvasTexture(cv); HEAPT.colorSpace = THREE.SRGBColorSpace; HEAPT.wrapS = HEAPT.wrapT = THREE.RepeatWrapping; HEAPT.anisotropy = 4;
}
// (a little a frame while you walk up to it (chores.js); whoever needs it sooner finishes it)
export function* paintHeap() { if (!HEAPT) { brush = brush || paint(); while (!brush.next().done) yield; } }
function heapTex() { for (const _ of paintHeap()) { /* the rest of it now */ } return HEAPT; }
const bump = (a, u, s) => (Math.sin(a * 3 + s) * 0.5 + Math.sin(a * 5 - s * 2 + u * 4) * 0.35 + Math.sin(a * 8 + u * 9 + s) * 0.15);
export const heapY = (u, h) => h * Math.pow(Math.max(0, 1 - u * u), 1.15);
export function makeHeap(r, h, n, seed) {
  const G = new THREE.Group(), RI = 11, SE = 34, P = [], U = [], I = []; for (let i = 0; i <= RI; i++) for (let j = 0; j <= SE; j++) { const u = i / RI, a = j / SE * TAU, R = r * u * (1 + 0.09 * bump(a, 0, seed) * u), y = heapY(u, h) * (1 + 0.1 * bump(a, u, seed) * u) + (i === RI ? -0.06 : 0.05); P.push(Math.cos(a) * R, y, Math.sin(a) * R); U.push(Math.cos(a) * R / 1.7, Math.sin(a) * R / 1.7 + y * 0.35); }
  for (let i = 0; i < RI; i++) for (let j = 0; j < SE; j++) { const a = i * (SE + 1) + j, b = a + SE + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: heapTex(), roughness: 0.9 })); m.castShadow = m.receiveShadow = true; m.name = 'tag-heap'; G.add(m);
  const L = leaves(n, false); for (let i = 0; i < n; i++) { const u = Math.sqrt(rnd(i + seed * 50)) * 1.12, a = rnd(i * 3 + seed) * TAU, R = r * u * (1 + 0.09 * bump(a, 0, seed) * u), y = u > 1 ? 0.07 + rnd(i) * 0.05 : heapY(u, h) * (1 + 0.1 * bump(a, u, seed) * u) + 0.07; _o.position.set(Math.cos(a) * R, y, Math.sin(a) * R); const lean = u > 1 ? 0 : 2.3 * u * h / r; _v.set(Math.cos(a) * lean + (rnd(i + 7) - 0.5) * 0.9, 1, Math.sin(a) * lean + (rnd(i + 8) - 0.5) * 0.9).normalize(); _o.quaternion.setFromUnitVectors(UP, _v); _o.rotateY(rnd(i + 3) * TAU); _o.scale.setScalar(0.2 + rnd(i + 21) * 0.16); _o.updateMatrix(); L.setMatrixAt(i, _o.matrix); L.setColorAt(i, _c.copy(leafColor(rnd(i + 5))).multiplyScalar(0.72 + rnd(i + 6) * 0.42)); } G.add(L); G.userData = { q: 0, v: 0, r, h }; return G;
}
// somebody went in: it sinks, swells and settles
export function squash(G, dt) { const d = G.userData; d.v += (-d.q * 190 - d.v * 11) * dt; d.q = clamp(d.q + d.v * dt, -0.32, 0.4); const s = 1 + d.q; G.scale.set(1 - d.q * 0.38, s, 1 - d.q * 0.38); }

export function makeField(rich) {
  const G = new THREE.Group(); G.name = 'tag-field'; G.position.set(ARENA.x, 0, ARENA.z); const big = makeHeap(PILE.r, PILE.h, rich ? 1500 : 700, 3), heaps = HEAPS.map((h, i) => { const o = makeHeap(h.r, 0.86, rich ? 380 : 190, 11 + i * 5); o.position.set(h.x, 0, h.z); return o; }); G.add(big, ...heaps);
  // leaves on the lawn, thick round the pile and a few everywhere
  const n = rich ? 900 : 380, L = leaves(n, false); for (let i = 0; i < n; i++) { const near = i < n * 0.62, a = rnd(i * 2 + 1) * TAU, k = near ? PILE.r + 0.1 + Math.pow(rnd(i + 2), 1.9) * 4.2 : Math.sqrt(rnd(i + 4)) * (ARENA.r + 3); lay(_o, Math.cos(a) * k, Math.sin(a) * k, i); _o.updateMatrix(); L.setMatrixAt(i, _o.matrix); L.setColorAt(i, _c.copy(leafColor(rnd(i + 31))).multiplyScalar(0.8 + rnd(i) * 0.3)); } G.add(L);
  // the chalk line, drawn by hand
  { const P = [], I = [], N = 220; for (let i = 0; i <= N; i++) { const a = i / N * TAU, r = ARENA.r + 0.35 + Math.sin(a * 7) * 0.05 + Math.sin(a * 17) * 0.03, w = 0.07 + 0.025 * Math.sin(a * 41); P.push(Math.cos(a) * (r - w), 0, Math.sin(a) * (r - w), Math.cos(a) * (r + w), 0, Math.sin(a) * (r + w)); if (i < N) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f6f4ea', transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide })); m.position.y = GROUND.mark; m.renderOrder = 2; m.name = 'tag-line'; G.add(m); }
  G.add(makeBenches()); G.userData = { big, heaps }; return G;
}
const lay = (o, x, z, i) => { o.position.set(x, 0.1 + rnd(i + 11) * 0.03, z); o.rotation.set((rnd(i + 12) - 0.5) * 0.5, rnd(i + 13) * TAU, (rnd(i + 14) - 0.5) * 0.5); o.scale.setScalar(0.19 + rnd(i + 15) * 0.12); };

// a park bench without a back, good for jumping over
function makeBenches() {
  const B = [], iron = [], box = (w, h, d, x, y, z, L) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(g); }; for (let i = 0; i < 4; i++) box(2.1, 0.05, 0.105, 0, 0.46, -0.19 + i * 0.127, B); for (const k of [-0.8, 0.8]) { box(0.07, 0.05, 0.52, k, 0.41, 0, iron); box(0.06, 0.4, 0.06, k, 0.2, -0.2, iron); box(0.06, 0.4, 0.06, k, 0.2, 0.2, iron); box(0.07, 0.04, 0.6, k, 0.02, 0, iron); } box(1.6, 0.04, 0.04, 0, 0.22, 0, iron);
  const G = new THREE.Group(), n = BENCHES.length, wood = new THREE.InstancedMesh(mergeGeometries(B), new THREE.MeshStandardMaterial({ color: '#b0713a', roughness: 0.62 }), n), leg = new THREE.InstancedMesh(mergeGeometries(iron), new THREE.MeshStandardMaterial({ color: '#1d2126', roughness: 0.5, metalness: 0.4 }), n); BENCHES.forEach((b, i) => { _o.position.set(b.x, 0, b.z); _o.rotation.set(0, -b.a, 0); _o.scale.setScalar(1); _o.updateMatrix(); wood.setMatrixAt(i, _o.matrix); leg.setMatrixAt(i, _o.matrix); }); for (const m of [wood, leg]) { m.castShadow = m.receiveShadow = true; m.name = 'tag-bench'; G.add(m); } return G;
}

// the leaves that fly: thrown up, they turn over, drift down from side to side and stay where they land until their place is needed
export class Leaves {
  constructor(n) { this.n = n; this.i = 0; this.live = 0; this.mesh = leaves(n, false); this.mesh.frustumCulled = false; this.mesh.castShadow = n > 300; this.p = new Float32Array(n * 12); this.on = new Uint8Array(n); _o.scale.setScalar(0); _o.updateMatrix(); for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, _o.matrix); this.mesh.setColorAt(i, _c.set('#fff')); } this.t = 0; }
  one(x, y, z, vx, vy, vz, s = 0.26) { const i = this.i, k = i * 12, p = this.p; this.i = (i + 1) % this.n; this.on[i] = 1; p[k] = x; p[k + 1] = y; p[k + 2] = z; p[k + 3] = vx; p[k + 4] = vy; p[k + 5] = vz; p[k + 6] = Math.random() * 6.3; p[k + 7] = Math.random() * 6.3; p[k + 8] = (Math.random() - 0.5) * 16; p[k + 9] = s * (0.75 + Math.random() * 0.5); p[k + 10] = Math.random() * 6.3; p[k + 11] = 0; this.mesh.setColorAt(i, _c.copy(leafColor(Math.random())).multiplyScalar(0.85 + Math.random() * 0.35)); this.mesh.instanceColor.needsUpdate = true; }
  // n leaves from (x, z), thrown up at v m/s within a circle r wide; dx, dz: they go along with whoever kicked them up
  burst(x, z, n, v = 5, r = 0.6, dx = 0, dz = 0, y = 0.2) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = Math.sqrt(Math.random()), u = v * (0.35 + Math.random() * 0.75), out = 0.25 + Math.random() * 0.5; this.one(x + Math.cos(a) * r * k, y + Math.random() * 0.4, z + Math.sin(a) * r * k, Math.cos(a) * u * out + dx * Math.random(), u, Math.sin(a) * u * out + dz * Math.random()); } }
  update(dt) {
    this.t += dt; const p = this.p, on = this.on, e = Math.exp(-1.5 * dt); let any = false;
    for (let i = 0; i < this.n; i++) {
      if (!on[i]) continue; any = true; const k = i * 12; let vy = p[k + 4]; vy -= 9.8 * dt; if (vy < -1.5) vy += (-1.5 - vy) * Math.min(1, dt * 9); p[k + 4] = vy; p[k + 3] *= e; p[k + 5] *= e; const s = Math.sin(this.t * 3.4 + p[k + 10]) * (vy < 0 ? 1.1 : 0);
      p[k] += (p[k + 3] + s) * dt; p[k + 1] += vy * dt; p[k + 2] += (p[k + 5] + Math.cos(this.t * 2.7 + p[k + 10]) * (vy < 0 ? 0.7 : 0)) * dt; p[k + 6] += p[k + 8] * dt * (vy < 0 ? 0.35 : 1); _o.position.set(p[k], p[k + 1], p[k + 2]); _o.rotation.set(p[k + 6], p[k + 7], s * 0.5);
      if (p[k + 1] < 0.12) { on[i] = 0; _o.position.y = 0.1 + rnd(i) * 0.04; _o.rotation.set((rnd(i + 1) - 0.5) * 0.5, p[k + 7], (rnd(i + 2) - 0.5) * 0.5); } _o.scale.setScalar(p[k + 9]); _o.updateMatrix(); this.mesh.setMatrixAt(i, _o.matrix);
    }
    if (any || this.was) this.mesh.instanceMatrix.needsUpdate = true; this.was = any;
  }
}

// ---------------------------------------------------------------------------------------- the marks on the grass
const glow = (c, k, o = 0.9) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function makeMarks() {
  const flat = (g, m, n) => { const o = new THREE.Mesh(g, m); o.visible = false; o.renderOrder = 3; o.name = n; o.position.y = GROUND.mark + 0.012; return o; };
  const foot = flat(new THREE.RingGeometry(0.74, 1, 40).rotateX(-Math.PI / 2), glow('#ffffff', 1.4), 'tag-foot'), home = flat(new THREE.RingGeometry(PILE.r + 0.35, PILE.r + 0.62, 64).rotateX(-Math.PI / 2), glow('#ffcf5a', 1.5), 'tag-home'), red = flat(new THREE.PlaneGeometry(0.5, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), glow('#ff1d10', 1.5, 0.8), 'tag-red'), redRing = flat(new THREE.RingGeometry(0.55, 0.85, 32).rotateX(-Math.PI / 2), glow('#ff3b2a', 1.8), 'tag-red-ring');
  // arrows from you to the pile
  const s = new THREE.Shape([[0, 0.55], [0.5, -0.1], [0.5, -0.45], [0, 0.18], [-0.5, -0.45], [-0.5, -0.1]].map(p => new THREE.Vector2(...p))), way = new THREE.InstancedMesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), glow('#ffcf5a', 1.5, 0.92), 9); way.count = 0; way.frustumCulled = false; way.renderOrder = 3; way.name = 'tag-way'; way.position.y = GROUND.mark + 0.02;
  const crown = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#ffc62e', metalness: 0.75, roughness: 0.25, emissive: '#7a4a00' }), band = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.09, 20, 1, true), gold); gold.side = THREE.DoubleSide; crown.add(band); const tip = new THREE.ConeGeometry(0.036, 0.1, 5); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = new THREE.Mesh(tip, gold); c.position.set(Math.cos(a) * 0.145, 0.085, Math.sin(a) * 0.145); crown.add(c); } crown.visible = false; crown.name = 'tag-crown';
  // a soft disc in everyone's own color under their feet (the same color as their dot in the row), and an orange one under you
  const who = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.62, depthWrite: false }), 9); who.setColorAt(0, _c.set('#fff')); who.frustumCulled = false; who.renderOrder = 2; who.name = 'tag-who'; who.position.y = GROUND.mark + 0.006;
  return { who, foot, home, red, redRing, way, crown };
}
