// The cardinals as drawn: a body, two wings and a dropped feather, each one mesh with as many copies as are about, and a
// soft glow (four draw calls for the whole flock, none while there is nobody to see).
import * as THREE from 'three';
import { fogify } from '../env.js';

const RED = '#d8202c', DARK = '#8f1720', DEEP = '#b11a26', MASK = '#1a1214', BEAK = '#ff8a2a';
// flat-shaded triangles with a colour each, from rings of points along the body
class Shape {
  constructor() { this.p = []; this.c = []; this.k = new THREE.Color(); }
  tri(a, b, c, col, k = 1) { this.p.push(...a, ...b, ...c); this.k.set(col); for (let i = 0; i < 3; i++) this.c.push(this.k.r * k, this.k.g * k, this.k.b * k); }
  quad(a, b, c, d, col, k) { this.tri(a, b, c, col, k); this.tri(a, c, d, col, k); }
  ring(z, y, rx, ry, n = 8) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([Math.sin(a) * rx, y + Math.cos(a) * ry, z]); } return o; }
  skin(A, B, col) { const n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = typeof col === 'function' ? col(i) : col; this.quad(A[i], B[i], B[j], A[j], c, 0.93 + 0.07 * Math.cos(i / n * 6.283)); } }
  cap(A, tip, col) { const n = A.length; for (let i = 0; i < n; i++) this.tri(A[i], tip, A[(i + 1) % n], col); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
}
// one metre from beak to tail, looking along +z, its middle at 0 (drawn smaller: SIZE in index.js)
export function bodyGeo() {
  const S = new Shape(), R = [S.ring(-0.24, 0.02, 0.05, 0.035), S.ring(-0.12, 0, 0.115, 0.1), S.ring(0.04, -0.01, 0.15, 0.145), S.ring(0.18, 0.015, 0.128, 0.13), S.ring(0.27, 0.06, 0.098, 0.1), S.ring(0.35, 0.085, 0.088, 0.088), S.ring(0.41, 0.08, 0.058, 0.058)];
  for (let i = 0; i < R.length - 1; i++) S.skin(R[i], R[i + 1], i === 0 ? DEEP : i >= 5 ? (k) => (k >= 1 && k <= 6 ? MASK : RED) : i === 4 ? (k) => (k >= 2 && k <= 5 ? MASK : RED) : RED);
  S.cap(S.ring(0.41, 0.076, 0.045, 0.045, 6), [0, 0.06, 0.5], BEAK);   // the beak: short and stout
  // the crest: a pointed cap leaning back
  const c0 = [0, 0.16, 0.37], c1 = [0, 0.3, 0.2], c2 = [0, 0.12, 0.16]; for (const s of [1, -1]) { const m = [0.055 * s, 0.14, 0.27]; s > 0 ? (S.tri(c0, m, c1, RED), S.tri(m, c2, c1, DEEP)) : (S.tri(c0, c1, m, RED), S.tri(m, c1, c2, DEEP)); }
  // the tail: long, three feathers fanned a little, seen from both sides
  for (const [x, w, z, k] of [[0, 0.05, -0.62, 1], [0.055, 0.04, -0.57, 0.85], [-0.055, 0.04, -0.57, 0.85]]) { const a = [x * 0.4 - w * 0.6, 0.035, -0.2], b = [x * 0.4 + w * 0.6, 0.035, -0.2], c = [x + w, 0.015, z], d = [x - w, 0.015, z]; S.quad(a, b, c, d, DARK, k); S.quad(d, c, b, a, DARK, k * 0.9); }
  for (const s of [1, -1]) { const e = [0.083 * s, 0.115, 0.345], q = 0.017; S.quad([e[0], e[1] - q, e[2] - q], [e[0], e[1] + q, e[2] - q], [e[0], e[1] + q, e[2] + q], [e[0], e[1] - q, e[2] + q], '#050404'); S.quad([e[0], e[1] - q, e[2] + q], [e[0], e[1] + q, e[2] + q], [e[0], e[1] + q, e[2] - q], [e[0], e[1] - q, e[2] - q], '#050404'); }
  return S.geo();
}
// the left wing, from the shoulder at 0 out along +x: five long feathers and a red arm (the right one is its mirror image)
export function wingGeo() {
  const S = new Shape(), both = (a, b, c, d, col, k) => { S.quad(a, b, c, d, col, k); S.quad(d, c, b, a, col, k * 0.85); };
  both([0, 0.012, 0.1], [0.24, 0.02, 0.13], [0.26, 0.01, -0.02], [0, 0.004, -0.06], RED, 1);
  for (let i = 0; i < 5; i++) { const u = i / 4, a = 0.06 + 0.2 * u, x = 0.1 + 0.44 * u, z = -0.24 + 0.16 * u * u; both([a, 0.008, 0.02 + 0.09 * u], [a + 0.05, 0.01, 0.03 + 0.1 * u], [x + 0.06, 0, z + 0.03], [x, -0.002, z], i % 2 ? DARK : DEEP, 0.9 + 0.1 * u); }
  both([0.22, 0.018, 0.13], [0.34, 0.016, 0.1], [0.56, 0.002, -0.05], [0.24, 0.01, 0.0], DEEP, 1.05);
  return S.geo();
}
// a dropped feather, 1 m long, standing, bent a little
export function featherGeo() {
  const S = new Shape(), N = 9, rib = (t) => [0.1 * Math.sin(t * 2.4) - 0.05, t - 0.5, 0.06 * t * t], w = (t) => 0.02 + 0.17 * Math.sin(Math.PI * Math.min(1, t * 1.02) ** 0.8) * (t < 0.18 ? 0.06 : 1);
  // the pale quill, and barbs that sweep up from it with a gap here and there
  for (let i = 0; i < 6; i++) { const a = i / 6 * 0.92, b = (i + 1) / 6 * 0.92, A = rib(a), B = rib(b), h = 0.022 * (1 - a), k = 0.022 * (1 - b); for (const z of [0.012, -0.012]) { const P = [[A[0] - h, A[1], A[2] + z], [A[0] + h, A[1], A[2] + z], [B[0] + k, B[1], B[2] + z], [B[0] - k, B[1], B[2] + z]]; if (z < 0) P.reverse(); S.quad(...P, '#ffe9c9'); } }
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, A = rib(a), B = rib(b); for (const s of [1, -1]) { const cut = (i + (s > 0 ? 0 : 1)) % 3 === 0 ? 0.72 : 1, p = [A[0] + s * w(a) * 0.9, A[1] + 0.035, A[2] - 0.04], q = [B[0] + s * w(b) * cut, B[1] + 0.05 * cut, B[2] - 0.04]; S.quad(A, p, q, B, s > 0 ? '#ff4a3a' : '#e02a2c'); S.quad(B, q, p, A, s > 0 ? '#ff4a3a' : '#e02a2c'); } }
  return S.geo();
}
function glowTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,232,1)'); g.addColorStop(0.42, 'rgba(255,240,200,.92)'); g.addColorStop(0.56, 'rgba(255,214,140,.5)'); g.addColorStop(0.78, 'rgba(255,190,110,.14)'); g.addColorStop(1, 'rgba(255,180,100,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }

function tailTex() { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16; const c = cv.getContext('2d'), im = c.createImageData(128, 16); for (let x = 0; x < 128; x++) for (let y = 0; y < 16; y++) { const u = x / 127, v = Math.abs(y / 7.5 - 1), k = (y * 128 + x) * 4, edge = v > 0.62 ? 1 : 0; im.data[k] = 255; im.data[k + 1] = edge ? 226 : 58 + 70 * u; im.data[k + 2] = edge ? 190 : 44; im.data[k + 3] = 235 * Math.pow(1 - u, 1.3) * (v > 0.95 ? 0.4 : 1); } c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }

export class Birds {
  constructor(scene, { birds, feathers, shadows }) {
    const mk = (geo, mat, n, name) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.name = name; scene.add(m); return m; };
    this.mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, flatShading: true, emissive: '#c01822', emissiveIntensity: 0.045 }));
    this.body = mk(bodyGeo(), this.mat, birds, 'cardinals'); this.wing = mk(wingGeo(), Object.assign(this.mat.clone(), { side: THREE.DoubleSide }), birds * 2, 'cardinal-wings'); this.body.castShadow = this.wing.castShadow = shadows;
    fogify(this.wing.material);
    this.feather = mk(featherGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }), feathers, 'cardinal-feathers');
    this.glow = mk(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, toneMapped: false, fog: false }), feathers + birds + 8, 'cardinal-glow'); this.glow.renderOrder = 3;
    // the red ribbon behind the one you follow
    const N = this.N = 26, g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(N * 4); this.rp = new Float32Array(N * 6); for (let i = 0; i < N; i++) { uv[i * 4] = uv[i * 4 + 2] = i / (N - 1); uv[i * 4 + 3] = 1; if (i < N - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.rp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.tail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tailTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); this.tail.frustumCulled = false; this.tail.visible = false; this.tail.renderOrder = 2; this.tail.name = 'cardinal-ribbon'; scene.add(this.tail);
    this.all = [this.body, this.wing, this.feather, this.glow]; this.n = [0, 0, 0, 0]; this.o = new THREE.Object3D(); this.M = new THREE.Matrix4(); this.W = new THREE.Matrix4(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); 
  }
  // at(i, out): the ribbon's i-th point, 0 at the bird; w: how wide it starts
  ribbon(cam, at, w) {
    const P = this.rp, N = this.N, a = [0, 0, 0], b = [0, 0, 0], c = cam.position; at(0, a); for (let i = 0; i < N; i++) { at(Math.min(N - 1, i + 1), b); let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; if (i === N - 1) { dx = this.dx; dy = this.dy; dz = this.dz; } else { this.dx = dx; this.dy = dy; this.dz = dz; }
      const ex = c.x - a[0], ey = c.y - a[1], ez = c.z - a[2]; let sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex; const l = Math.hypot(sx, sy, sz) || 1, k = w * (1 - i / (N - 1) * 0.75) * Math.min(1, i / 2.5 + 0.15) / l; sx *= k; sy *= k; sz *= k;
      P[i * 6] = a[0] + sx; P[i * 6 + 1] = a[1] + sy; P[i * 6 + 2] = a[2] + sz; P[i * 6 + 3] = a[0] - sx; P[i * 6 + 4] = a[1] - sy; P[i * 6 + 5] = a[2] - sz; a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; }
    this.tail.geometry.attributes.position.needsUpdate = true; this.tail.visible = true;
  }
  begin() { this.tail.visible = false; this.n[0] = this.n[1] = this.n[2] = this.n[3] = 0; }
  // a bird at x, y, z looking along yaw (0: +z), nose up by pitch, leaning by roll; flap: how far the wings are up (rad);
  // fold 0..1: closed against the body
  bird(x, y, z, yaw, pitch, roll, flap, fold, size) {
    const k = this.n[0]; if (k >= this.body.instanceMatrix.count) return; this.n[0]++;
    const o = this.o; o.position.set(x, y, z); o.rotation.set(-pitch, yaw, roll, 'YXZ'); o.scale.setScalar(size); o.updateMatrix(); this.M.copy(o.matrix); this.body.setMatrixAt(k, this.M);
    for (const s of [1, -1]) { o.position.set((0.1 + 0.035 * fold) * s, 0.07 - 0.02 * fold, 0.1 + 0.02 * fold); o.rotation.set(0.42 * fold, s * 1.5 * fold, s * (flap * (1 - fold) - 0.12 * fold), 'YXZ'); o.scale.set(s * (1 - 0.1 * fold), 1, 1 - 0.25 * fold); o.updateMatrix(); this.wing.setMatrixAt(this.n[1]++, this.W.multiplyMatrices(this.M, o.matrix)); }
  }
  drop(x, y, z, turn, lean, size) { const k = this.n[2]; if (k >= this.feather.instanceMatrix.count) return; this.n[2]++; const o = this.o; o.position.set(x, y, z); o.rotation.set(lean, turn, 0.35, 'YXZ'); o.scale.setScalar(size); o.updateMatrix(); this.feather.setMatrixAt(k, o.matrix); }
  // a bright disc behind a thing, a little further from the eye than it, so that red reads on trees, brick and sky alike
  light(cam, x, y, z, size, back = 0.4) { const p = cam.position, dx = x - p.x, dy = y - p.y, dz = z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; x += dx / d * back; y += dy / d * back; z += dz / d * back; const k = this.n[3]; if (k >= this.glow.instanceMatrix.count) return; this.n[3]++; const o = this.o; o.position.set(x, y, z); o.quaternion.copy(cam.quaternion); o.scale.setScalar(size); o.updateMatrix(); this.glow.setMatrixAt(k, o.matrix); }
  end() { for (let i = 0; i < 4; i++) { const m = this.all[i], n = this.n[i]; m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } }
}
