// What the finds look like: a small nest of fallen leaves with one golden acorn standing in it. Three meshes for all of
// them (a nest, an acorn, a glint), each drawn once with as many copies as are near.
import * as THREE from 'three';
import { fogify } from '../env.js';

const LEAF = ['#b4693a', '#c98d42', '#96582c', '#ad7a38', '#cfa251', '#8a5430', '#b85a35', '#a5713f'], TWIG = '#5d4630';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// one fallen oak leaf, folded along its rib and curled at the tip: lobes left and right of a rib along +x, stem at the origin
const LOBES = [[0.1, 0.16], [0.3, 0.62], [0.42, 0.4], [0.62, 1], [0.72, 0.55], [0.9, 0.6]];
function leaf(out, x, y, z, turn, tilt, len, wide, curl, col, roll = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll), C = new THREE.Color(col), k0 = 0.8 + rnd() * 0.35, bend = (rnd() - 0.4) * 0.12;
  const at = (a, w, h) => { const v0 = h * cr - w * sr, w0 = w * cr + h * sr, u = a * ct - v0 * st, v = a * st + v0 * ct; return [x + u * c - w0 * s, y + v, z + u * s + w0 * c]; };
  const rib = (t) => at(len * t, bend * len * t * t, curl * 1.6 * t * t), tri = (P, d) => { const [[a], [b], [c]] = P; if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) P.reverse(); for (const [p, e] of P) { out.p.push(...p); out.c.push(C.r * d * e, C.g * d * e, C.b * d * e); } };
  for (const q of [1, -1]) {
    const E = LOBES.map(([t, w]) => at(len * t, q * wide * w + bend * len * t * t, curl * (0.5 + 1.4 * w + t * t))), R = LOBES.map(([t]) => rib(t)), d = k0 * (q > 0 ? 1 : 0.8), tip = rib(1);
    for (let i = 0; i < E.length; i++) { const e1 = E[i + 1] || tip, r1 = R[i + 1] || tip, A = [[R[i], 0.7], [r1, 0.7], [E[i], 1.08]], B = [[r1, 0.7], [e1, 1.08], [E[i], 1.08]]; tri(A, d); if (E[i + 1]) tri(B, d); }
    if (q > 0) { const a = at(-len * 0.2, bend * 0.2, 0.004), b0 = at(0, 0.006, 0), b1 = at(0, -0.006, 0), n0 = R[0]; tri([[a, 0.5], [b0, 0.5], [b1, 0.5]], k0); tri([[b0, 0.6], [n0, 0.6], [b1, 0.6]], k0); }
  }
}
export function nestGeo() {
  seed = 11; const o = { p: [], c: [] }, col = () => LEAF[(rnd() * LEAF.length) | 0], J = (v) => (rnd() - 0.5) * v;
  // leaves that fell round it any way they liked, then a rim of them leaning outward, then the cup they line
  for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + J(0.7), r = 0.2 + rnd() * 0.14; leaf(o, Math.cos(a) * r, 0.018 + rnd() * 0.02, Math.sin(a) * r, a + J(3.4), 0.02 + rnd() * 0.12, 0.2 + rnd() * 0.09, 0.055 + rnd() * 0.022, 0.012 + rnd() * 0.02, col(), J(0.4)); }
  for (let i = 0; i < 21; i++) { const a = i / 21 * 6.283 + J(0.4), r = 0.13 + rnd() * 0.05; leaf(o, Math.cos(a) * r, 0.035 + rnd() * 0.03, Math.sin(a) * r, a + J(2), 0.3 + rnd() * 0.6, 0.16 + rnd() * 0.08, 0.055 + rnd() * 0.02, 0.012 + rnd() * 0.02, col(), J(0.9)); }
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + 0.3, r = 0.17; leaf(o, Math.cos(a) * r, 0.06, Math.sin(a) * r, a + 3.14 + J(0.8), -0.12, 0.17, 0.06, 0.012, col()); }
  // twigs woven through: three-sided sticks
  const T = new THREE.Color(TWIG);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.283 + rnd() * 0.5, r = 0.17 + rnd() * 0.09, b = a + 1.1 + rnd() * 0.7, y = 0.05 + rnd() * 0.07, A = [Math.cos(a) * r, y, Math.sin(a) * r], B = [Math.cos(b) * (r + 0.05), y + (rnd() - 0.4) * 0.07, Math.sin(b) * (r + 0.05)], w = 0.009;
    const l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, nx = -(B[2] - A[2]) / l * w, nz = (B[0] - A[0]) / l * w, R = [[nx, -w * 0.6, nz], [-nx, -w * 0.6, -nz], [0, w, 0]];
    for (let k = 0; k < 3; k++) { const m = R[k], n = R[(k + 1) % 3], q = (e, d) => [e[0] + d[0], e[1] + d[1], e[2] + d[2]]; for (const v of [q(A, m), q(A, n), q(B, m), q(B, m), q(A, n), q(B, n)]) { o.p.push(...v); o.c.push(T.r, T.g, T.b); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.computeVertexNormals();
  // leaves are lit as a heap, not card by card: normals lean upwards
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { let x = N.getX(i), y = Math.abs(N.getY(i)) + 0.9, z = N.getZ(i); const l = Math.hypot(x, y, z); N.setXYZ(i, x / l, y / l, z / l); }
  return g;
}
// the golden acorn, turned on a lathe: a fat nut with a point, a cap with a knurled rim, a bent stem. 0.4 m tall, base at 0
export function acornGeo(low = false) {   // (low: half the triangles, the knurling only in the shape of its rim)
  const V = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), parts = [];
  const col = (g, c, f) => { const C = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = f ? f(g.attributes.position, i) : 1; a[i * 3] = C.r * k; a[i * 3 + 1] = C.g * k; a[i * 3 + 2] = C.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  parts.push(col(new THREE.LatheGeometry(V([[0, 0], [0.012, 0.012], [0.03, 0.03], [0.075, 0.06], [0.108, 0.11], [0.12, 0.165], [0.118, 0.215], [0.108, 0.245]]), low ? 12 : 18), '#ffc13a'));
  const cap = new THREE.LatheGeometry(V([[0.1, 0.226], [0.133, 0.222], [0.142, 0.238], [0.136, 0.268], [0.108, 0.3], [0.06, 0.321], [0, 0.327]]), low ? 24 : 48);
  const P = cap.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + 0.03 * Math.sin(a * 12 + y * 160); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } cap.computeVertexNormals();
  parts.push(col(cap, '#a8661c', (p, i) => low ? 0.85 : 0.62 + 0.6 * Math.max(0, Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 12 + p.getY(i) * 160))));
  const stem = new THREE.CylinderGeometry(0.011, 0.016, 0.075, 6, 2); stem.translate(0, 0.0375, 0); { const q = stem.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + q.getY(i) * q.getY(i) * 5.5); } stem.computeVertexNormals(); stem.translate(0, 0.32, 0); parts.push(col(stem, '#7d4a16'));
  let n = 0; for (const g of parts) n += g.attributes.position.count; const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const p of parts) { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
  for (const p of parts) p.dispose(); return g;
}
// a long four-armed star with a round heart: the sun caught on gold
function glintTex() {
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), m = N / 2;
  const g = c.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.11, 'rgba(255,250,225,.97)'); g.addColorStop(0.2, 'rgba(255,218,128,.45)'); g.addColorStop(0.5, 'rgba(255,176,60,.09)'); g.addColorStop(1, 'rgba(255,170,50,0)'); c.fillStyle = g; c.fillRect(0, 0, N, N);
  for (const [a, w] of [[0, 1], [Math.PI / 2, 1], [Math.PI / 4, 0.45], [-Math.PI / 4, 0.45]]) { c.save(); c.translate(m, m); c.rotate(a); c.scale(1, 0.05); const r = c.createRadialGradient(0, 0, 0, 0, 0, m * w); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,238,190,.75)'); r.addColorStop(1, 'rgba(255,200,100,0)'); c.fillStyle = r; c.fillRect(-m, -m, N, N); c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Look {
  // nests, acorns and glints: how many of each at once
  constructor(scene, { nests, acorns, glints, shadows, low = false }) {
    const mk = (geo, mat, n, name) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.name = name; scene.add(m); return m; };
    this.nest = mk(nestGeo(), fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), nests, 'finds-nests'); this.nest.receiveShadow = true;
    this.gold = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.24, emissive: '#ff9a1c', emissiveIntensity: 0.16 }));
    this.acorn = mk(acornGeo(low), this.gold, acorns, 'finds-acorns'); this.nest.castShadow = this.acorn.castShadow = shadows;
    this.glint = mk(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glintTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), glints, 'finds-glints'); this.glint.renderOrder = 5; this.glint.setColorAt(0, new THREE.Color('#fff'));
    this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.q = new THREE.Quaternion(); this.z = new THREE.Vector3(0, 0, 1); this.n = [0, 0, 0]; this.k = 0;
  }
  begin() { this.n[0] = this.n[1] = this.n[2] = 0; }
  put(i, m) { const k = this.n[i]; if (k >= m.instanceMatrix.count) return false; this.o.updateMatrix(); m.setMatrixAt(k, this.o.matrix); this.n[i]++; return true; }
  addNest(x, y, z, turn, k = 1, flat = 1) { const o = this.o; o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.set(k, k * flat, k); this.put(0, this.nest); }
  addAcorn(x, y, z, turn, k = 1, lean = 0) { const o = this.o; o.position.set(x, y, z); o.rotation.set(lean, turn, 0); o.scale.setScalar(k); this.put(1, this.acorn); }
  // a glint of `size` m and strength a, turned by r, drawn a little nearer to the eye than the thing it is on
  addGlint(cam, x, y, z, size, a, r = 0, pull = 0.5) {
    const o = this.o, p = cam.position, dx = p.x - x, dy = p.y - y, dz = p.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, s = Math.min(pull, d * 0.5) / d, k = this.n[2];
    o.position.set(x + dx * s, y + dy * s, z + dz * s); o.quaternion.copy(cam.quaternion).multiply(this.q.setFromAxisAngle(this.z, r)); o.scale.setScalar(size); if (this.put(2, this.glint)) this.glint.setColorAt(k, this.c.setScalar(a));
  }
  end(night) {
    let i = 0; for (const m of [this.nest, this.acorn, this.glint]) { const n = this.n[i++]; m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } if (this.n[2]) this.glint.instanceColor.needsUpdate = true;
    this.gold.emissiveIntensity = 0.16 + 0.12 * night;
  }
}
