// What the Clockwork World is made of: gears, clock faces, lit windows, and Crew, which draws everything that moves on the beat
// (many copies in one call each; only what is near and not behind the round horizon).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V } from './land.js';
import { piece, chamfer, L } from './draw.js';
export const T = Math.PI * 2, D = Math.PI / 180, R = 60;
export const C = { brass: '#d49a35', gold: '#f7c04a', copper: '#a8542f', green: '#4f9f8c', iron: '#2c3350', dark: '#171c33', blue: '#2f57c4', sky: '#7fb4ff', cream: '#f3e6c8', wood: '#7a4a2a', wood2: '#5a331d', red: '#b23a2c', win: '#ffb950', steel: '#8f9dc0', night: '#27305c' };
// how fine round things are: all of them follow this one number (phones: about half)
let FINE = 1; export const fine = (low) => { FINE = low ? 0.5 : 1; }; const seg = (n, least = 5) => (FINE === 1 ? n : Math.max(Math.min(n, least), Math.round(n * FINE)));
export const cyl = (a, b, h, n = 24, open = false) => new THREE.CylinderGeometry(a, b, h, seg(n, Math.max(a, b) > 1 ? 18 : Math.max(a, b) > 0.3 ? 10 : 5), 1, open), box = (w, h, l) => new THREE.BoxGeometry(w, h, l), ball = (r, n = 16) => { n = seg(n, r > 0.4 ? 10 : 6); return new THREE.SphereGeometry(r, n, Math.max(4, n * 0.7 | 0)); }, torus = (r, t, n = 32, m = 8) => new THREE.TorusGeometry(r, t, seg(m, 3), seg(n, r > 1 ? 18 : 8)).rotateX(Math.PI / 2), lathe = (l, n = 24) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), seg(n, 8));
export const M4 = { brass: { metal: 1 } }, shine = (k) => ({ glow: k });
export const beam = (a, b, r0, r1 = r0, n = 8) => { const d = b.clone().sub(a), l = d.length(); return cyl(r1, r0, l, n).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); };
export const arch = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg(7, 3) }); };
// a gear lying down: r where its teeth begin and end is r -+ d; y from 0 to h. holes: windows between the spokes
export function gear(r, n, h, d = 0.24, holes = 0) {
  const s = new THREE.Shape(), P = (a, q) => [Math.sin(a) * q, Math.cos(a) * q]; for (let i = 0; i < n; i++) { const a = i / n * T, k = T / n; for (const [u, q] of [[-0.27, r - d], [-0.16, r + d], [0.16, r + d], [0.27, r - d]]) { const p = P(a + u * k, q); if (i + u < -0.2) s.moveTo(...p); else s.lineTo(...p); } } s.closePath();
  if (holes) for (let i = 0; i < holes; i++) { const h2 = new THREE.Path(), a0 = (i + 0.12) / holes * T, a1 = (i + 0.88) / holes * T, m = 6; for (let j = 0; j <= m; j++) { const p = P(a0 + (a1 - a0) * j / m, r - d - 0.16 * r); if (j) h2.lineTo(...p); else h2.moveTo(...p); } for (let j = m; j >= 0; j--) h2.lineTo(...P(a0 + (a1 - a0) * j / m, r * 0.3)); h2.closePath(); s.holes.push(h2); }
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2);
}
// the outline of a bell: r at the lip, h high, crown at y = 0
export const bellShape = (r, h, n = 28) => lathe([[0.001, 0], [r * 0.30, -0.01 * h], [r * 0.46, -0.07 * h], [r * 0.54, -0.18 * h], [r * 0.58, -0.4 * h], [r * 0.66, -0.62 * h], [r * 0.8, -0.8 * h], [r * 0.97, -0.93 * h], [r, -h], [r * 0.88, -h], [r * 0.6, -0.7 * h], [r * 0.4, -0.2 * h]].reverse(), n);
// a lit window with its frame, on a wall that faces -z at z
export function windowAt(add, x, y, z, w = 0.7, h = 1.2, k = 0.7, c = C.win) { add(arch(w + 0.2, h + 0.14, 0.05), C.cream, L.concrete, x, y - 0.06, z - 0.05); add(arch(w, h, 0.03), c, -1, x, y, z - 0.09, { glow: k }); add(box(0.05, h - 0.06, 0.05), C.wood2, -1, x, y + h / 2, z - 0.1); add(box(w, 0.05, 0.05), C.wood2, -1, x, y + h * 0.5, z - 0.1); add(box(w + 0.34, 0.09, 0.24), C.cream, L.concrete, x, y - 0.1, z - 0.08); }

// ---- a clock face, painted
export function faceTexture(size = 1024, o = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'), r = size / 2; c.translate(r, r); c.scale(r, r); const g = c.createRadialGradient(-0.2, -0.25, 0.05, 0, 0, 1); g.addColorStop(0, o.in || '#fff8e4'); g.addColorStop(0.75, o.mid || '#f1e2bf'); g.addColorStop(1, o.out || '#d5bd8c'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); const ink = o.ink || '#1d2446', gold = o.gold || '#c58a2c';
  const ring = (q, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); }; ring(0.985, 0.03, gold); ring(0.93, 0.008, ink); ring(0.855, 0.008, ink); ring(0.60, 0.006, gold); ring(0.57, 0.012, gold); ring(0.2, 0.014, gold);
  for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * 6 * D); c.fillStyle = i % 5 ? ink : '#a8372a'; if (i % 5) c.fillRect(-0.005, -0.925, 0.01, 0.065); else { c.beginPath(); c.moveTo(0, -0.93); c.lineTo(0.022, -0.892); c.lineTo(0, -0.855); c.lineTo(-0.022, -0.892); c.fill(); } c.restore(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { c.save(); c.rotate(i * 30 * D); c.translate(0, -0.725); c.scale(n.length > 3 ? 0.62 : n.length > 2 ? 0.74 : 0.9, 1.15); c.font = '700 0.2px Georgia, "Times New Roman", serif'; c.fillText(n, 0, 0); c.restore(); });
  // twelve petals round the middle
  for (let i = 0; i < 24; i++) { c.save(); c.rotate(i * 15 * D); c.strokeStyle = gold; c.globalAlpha = i % 2 ? 0.55 : 0.95; c.lineWidth = 0.008; c.beginPath(); c.moveTo(0, -0.2); c.bezierCurveTo(0.075, -0.32, 0.075, -0.45, 0, -0.57); c.bezierCurveTo(-0.075, -0.45, -0.075, -0.32, 0, -0.2); c.stroke(); if (!(i % 2)) { c.fillStyle = '#2f57c4'; c.globalAlpha = 0.22; c.fill(); } c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// a round sheet that follows the ground of a building place: r0 to r1. uv: a clock face
export function sheet(site, r0, r1, up, o = {}) {
  const n = o.n || 72, m = o.m || 8, pos = [], uv = [], ix = [], nor = [], land = site.land; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * j / m, a = i / n * T, d = site.d(Math.sin(a) * r, Math.cos(a) * r), h = land.R + (o.flat ? site.y0 : land.gd(d)) + up; pos.push(d.x * h, d.y * h, d.z * h); nor.push(d.x, d.y, d.z); uv.push(0.5 + Math.sin(a) * r / r1 / 2 * (o.flip || 1), 0.5 + Math.cos(a) * r / r1 / 2); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}

// what the brass reflects: a dark room with a few warm windows and one cool one
export function windowsAround(renderer) {
  const sc = new THREE.Scene(), add = (g, c, k, x, y, z) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); }; sc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 d; void main() { float y = normalize(d).y; gl_FragColor = vec4(mix(vec3(0.16, 0.10, 0.07), vec3(0.05, 0.09, 0.30), smoothstep(-0.3, 0.35, y)) + vec3(0.62, 0.30, 0.10) * exp(-y * y * 30.0), 1.0); }' })));
  for (const [a, y, w, h, c, k] of [[0.3, 5, 5, 8, '#ffd9a0', 5], [1.7, 3, 4, 6, '#ffb060', 4], [2.9, 6, 6, 5, '#bcd2ff', 5], [4.1, 2, 3, 7, '#ffc070', 4], [5.3, 7, 5, 6, '#dfe8ff', 4], [3.5, 14, 7, 7, '#cfdcff', 3.5]]) add(new THREE.PlaneGeometry(w, h), c, k, Math.sin(a) * 13, y, Math.cos(a) * 13);
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(sc, 0.02); g.dispose(); sc.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); return rt.texture;
}

// ---------------------------------------------------------------- Crew: put(key, matrix, colour) every frame; each key is one instanced mesh
const NONE = new THREE.Color('#ffffff'), a0 = V(), a1 = V(), a2 = V(), YUP = V(0, 1, 0), q0 = new THREE.Quaternion(), s0 = V(), m0 = new THREE.Matrix4();
export class Crew {
  constructor(view) { this.view = view; this.K = new Map(); this.eye = V(); this.dip = 0; this.at = V(); }
  // make(add) fills a geometry the first time
  kind(key, make, cap = 32, mat = null, o = {}) { let k = this.K.get(key); if (k) return k; fine(this.view.low); let g; if (make.isBufferGeometry) g = make; else { const l = [], add = (geo, col, layer = -1, x = 0, y = 0, z = 0, q) => { l.push(piece(geo, col, layer, m0.makeTranslation(x, y, z), q)); }; make(add); g = mergeGeometries(l); } if (cap < 40 && !mat && o.shadow !== false) { k = { g, n: 0, cap, over: 0, id: -1 }; this.K.set(key, k); return k; } const m = new THREE.InstancedMesh(g, mat || this.view.mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = o.shadow !== false && !mat; m.receiveShadow = !mat; m.name = 'bell-' + key; m.renderOrder = o.order || 0; m.setColorAt(0, NONE); this.view.add(m); k = { m, n: 0, cap, over: 0 }; this.K.set(key, k); return k; }
  // kinds of which there are few share one mesh, one draw call for them all; it is made when the first frame comes
  build() { const l = [...this.K.values()].filter(k => k.g); let n = 0, v = 0; for (const k of l) { n += k.cap; v += k.g.attributes.position.count; if (k.g.index) k.g = k.g.toNonIndexed(); } v = 0; for (const k of l) v += k.g.attributes.position.count; const b = this.batch = new THREE.BatchedMesh(n, v, 0, this.view.mat); b.sortObjects = false; b.frustumCulled = false; b.castShadow = b.receiveShadow = true; b.name = 'bell-batch'; for (const k of l) { k.id = b.addGeometry(k.g); k.g.dispose(); k.g = null; } this.ids = 0; this.was = 0; this.max = n; for (let i = 0; i < n; i++) { b.addInstance(l[0].id); b.setVisibleAt(i, false); } this.view.add(b); }
  begin(cam, body) { if (!this.batch) this.build(); this.ids = 0; for (const k of this.K.values()) k.n = 0; this.eye.copy(cam).normalize(); const l = cam.length(); this.dip = Math.acos(Math.min(1, (R - 3) / l)); this.at.copy(body); this.wide = l > R + 32; }
  // is a place in sight? n: its up, H: how high it reaches, far: metres
  see(n, H = 6, far = 90) { const c = Math.min(1, this.eye.dot(n)); if (c < 0) return false; if (Math.acos(c) > this.dip + Math.acos((R - 3) / (R + H)) + 0.03) return false; const d = Math.acos(Math.min(1, n.dot(a0.copy(this.at).normalize()))) * R; return this.wide || d < far; }
  put(key, m, c) { const k = this.K.get(key); if (!k) return; if (k.n >= k.cap) { k.over++; return; } if (k.id >= 0) { const b = this.batch, i = this.ids++; k.n++; b.setGeometryIdAt(i, k.id); b.setMatrixAt(i, m); b.setColorAt(i, c || NONE); if (i >= this.was) b.setVisibleAt(i, true); return; } k.m.setMatrixAt(k.n, m); k.m.setColorAt(k.n, c || NONE); k.n++; }
  end() { const b = this.batch; for (let i = this.ids; i < this.was; i++) b.setVisibleAt(i, false); this.was = this.ids; b.visible = this.ids > 0; for (const k of this.K.values()) { const m = k.m; if (!m) continue; const was = m.count; m.count = k.n; m.visible = k.n > 0; if (k.n || was) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } }
  // a rod from a to b, r thick (kind: a cylinder of 1 x 1 standing on 0)
  rod(key, a, b, r, c) { a1.subVectors(b, a); const l = a1.length(); if (l < 0.01) return; this.put(key, m0.compose(a, q0.setFromUnitVectors(YUP, a1.multiplyScalar(1 / l)), s0.set(r, l, r)), c); }
}
// the matrix of a solid with y = 0 at its top
export function topOf(s, out) { const y = R + s.h, z = s.e2; out.makeBasis(s.e1, s.n, a2.copy(z).negate()); return out.setPosition(s.n.x * y + s.e1.x * s.ox + z.x * s.oz, s.n.y * y + s.e1.y * s.ox + z.y * s.oz, s.n.z * y + s.e1.z * s.ox + z.z * s.oz); }
void chamfer;
