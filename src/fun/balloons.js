// The parade balloons of the Illini Suit race (swing-show.js): eight big fall balloons, each one mesh with its colors in the
// corners (one draw call). Every shape hangs over the origin: its knot is at y 0, where the race's line holds on, and it is about
// 11 m tall. Made of round plain pieces and nothing else, so a balloon is a few hundred corners.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _c = new THREE.Color(), _d = new THREE.Color(), V = new THREE.Vector3();
// one piece: a shape, its color (or color(x, y, z, u, v) of the unit shape), where it goes. seam: gores round it, a little darker, as a sewn balloon has
// (their colors a little deeper than the paint: daylight washes them out)
function piece(g, col, at = [0, 0, 0], sc = 1, rot = [0, 0, 0], seam = 0) {
  if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    V.fromBufferAttribute(P, i); if (typeof col === 'function') _c.set(col(V.x, V.y, V.z)); else _c.set(col);
    if (seam) { const a = Math.atan2(V.x, V.z) / Math.PI / 2 * seam, d = Math.abs(a - Math.round(a)); if (d < 0.07) _c.multiplyScalar(0.8); }
    _d.setRGB(_c.r ** 1.25 * 0.86, _c.g ** 1.25 * 0.86, _c.b ** 1.25 * 0.86); C[i * 3] = _d.r; C[i * 3 + 1] = _d.g; C[i * 3 + 2] = _d.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
  const s = Array.isArray(sc) ? sc : [sc, sc, sc]; return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
}
const ball = (w = 28, h = 20) => new THREE.SphereGeometry(1, w, h), cone = (n = 18) => new THREE.ConeGeometry(1, 1, n, 3), tube = (R, r, arc = Math.PI * 2, n = 24) => new THREE.TorusGeometry(R, r, 10, n, arc);
const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
// a round thing pushed in and out by f(angle round, height -1..1)
const lumpy = (f, w = 40, h = 24) => { const g = ball(w, h), P = g.attributes.position; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i); const k = f(Math.atan2(V.x, V.z), V.y); P.setXYZ(i, V.x * k, V.y * (0.5 + k / 2), V.z * k); } g.computeVertexNormals(); return g; };
const eye = (x, y, z, r) => [piece(ball(14, 10), '#fffaf0', [x, y, z], [r, r * 1.15, r * 0.6]), piece(ball(12, 8), '#1c1a20', [x * 1.02, y, z + r * 0.42], [r * 0.55, r * 0.7, r * 0.35]), piece(ball(8, 6), '#ffffff', [x * 1.02 + r * 0.2, y + r * 0.28, z + r * 0.72], r * 0.17)];

const SHAPES = {
  acorn: () => [piece(lathe([[0, 0], [0.5, 0.25], [1.7, 1.2], [2.9, 3], [3.4, 5], [3.2, 6.4], [2.6, 7]]), '#c98a45', undefined, undefined, undefined, 10),
    piece(lumpy((a, y) => 1 + 0.035 * Math.sin(a * 14 + y * 9) * Math.cos(y * 16)), (x, y) => (Math.sin(y * 26) > 0.2 ? '#6d4426' : '#7f5230'), [0, 6.6, 0], [4, 2.7, 4]), piece(cone(10), '#5c3a20', [0.3, 9.9, 0], [0.55, 2.2, 0.55], [0, 0, -0.25])],
  pumpkin: () => [piece(lumpy((a) => 0.9 + 0.13 * Math.abs(Math.cos(a * 5)), 60, 20), (x, y) => (y < -0.75 ? '#c9601a' : '#f07c22'), [0, 4.2, 0], [5, 4.2, 5]), piece(new THREE.CylinderGeometry(0.45, 0.8, 1.9, 8), '#5d7a34', [0, 8.6, 0], 1, [0, 0, 0.2]),
    piece(ball(12, 8), '#6f9440', [1.7, 8.2, 0.4], [1.7, 0.25, 1], [0, 0, -0.25])],
  corn: () => [piece(lumpy((a, y) => 1 + 0.045 * Math.max(0, Math.cos(a * 12)) * Math.max(0, Math.cos(y * 30)), 72, 60), (x, y, z) => (Math.cos(Math.atan2(x, z) * 12) * Math.cos(y * 30) > -0.05 ? '#ffd23f' : '#f0ae1e'), [0, 6.4, 0], [2.5, 5.2, 2.5]),
    ...[0, 1, 2, 3].map(i => piece(ball(14, 14), i % 2 ? '#7fae45' : '#6a9a3a', [Math.sin(i * 1.571 + 0.4) * 1.75, 3.6, Math.cos(i * 1.571 + 0.4) * 1.75], [1.5, 4, 0.55], [Math.cos(i * 1.571 + 0.4) * 0.28, i * 1.571 + 0.4, -Math.sin(i * 1.571 + 0.4) * 0.28])), piece(cone(10), '#5f8a35', [0, 0.5, 0], [1.3, 1.6, 1.3], [Math.PI, 0, 0])],
  football: () => [piece(lumpy((a, y) => Math.pow(Math.max(0, 1 - y * y), 0.16), 32, 24), (x, y) => (Math.abs(Math.abs(y) - 0.6) < 0.05 ? '#fff6e6' : '#8a4722'), [0, 4.4, 0], [3.5, 5.9, 3.5], [0, 0, 1.15], 4),
    piece(new THREE.BoxGeometry(0.22, 3.4, 0.3), '#fff6e6', [0.9, 7.5, 0], 1, [0, 0, 1.15]), ...[-1.2, -0.6, 0, 0.6, 1.2].map(k => piece(new THREE.BoxGeometry(0.16, 0.2, 1.3), '#fff6e6', [0.9 - k * 0.92, 7.55 + k * 0.4, 0], 1, [0, 0, 1.15]))],
  squirrel: () => [piece(ball(), (x, y, z) => (z > 0.55 && Math.abs(x) < 0.62 ? '#f3dcb8' : '#a8652f'), [0, 3.3, 0], [2.7, 3.3, 2.4]), piece(ball(), (x, y, z) => (z > 0.6 && y < 0.1 ? '#f3dcb8' : '#b06c34'), [0, 7.4, 0.5], [2.1, 1.9, 2]),
    piece(ball(12, 8), '#3a241a', [0, 7.2, 2.55], [0.36, 0.28, 0.3]), ...eye(-0.95, 7.9, 2.05, 0.55), ...eye(0.95, 7.9, 2.05, 0.55), piece(cone(10), '#a8652f', [-1.2, 9.5, 0.3], [0.62, 1.6, 0.4], [0, 0, 0.2]), piece(cone(10), '#a8652f', [1.2, 9.5, 0.3], [0.62, 1.6, 0.4], [0, 0, -0.2]),
    piece(tube(2.6, 1.35, Math.PI * 1.25), '#c07b3e', [0, 4.6, -3.3], [1, 1.35, 1], [0, Math.PI / 2, 0]), piece(ball(16, 12), '#d49a5c', [0, 8.6, -4.6], [1.6, 1.8, 1.5]), piece(ball(12, 10), '#a8652f', [-1.7, 4.4, 1.9], [0.6, 0.6, 1.2]), piece(ball(12, 10), '#a8652f', [1.7, 4.4, 1.9], [0.6, 0.6, 1.2]),
    piece(ball(16, 12), '#d8a050', [0, 4.1, 2.9], [0.95, 1.1, 0.95]), piece(ball(16, 8), '#6d4426', [0, 4.9, 2.9], [1.1, 0.6, 1.1])],
  bell: () => [piece(lathe([[0, 9.6], [1.1, 9.5], [2.1, 8.6], [2.5, 6.8], [2.8, 4.6], [3.5, 2.7], [4.5, 1.7], [4.3, 1.3], [3.4, 1.5], [0, 2.4]]), (x, y) => (y > 1.9 && y < 2.5 || y > 7.4 && y < 7.8 ? '#fff0b0' : '#e5ad2c')), piece(ball(14, 10), '#9c6a17', [0, 1, 0], 1.15), piece(tube(0.8, 0.24), '#c98f1e', [0, 10.2, 0])],
  cardinal: () => [piece(ball(), (x, y, z) => (z > 0.5 && y < 0.2 ? '#e8503f' : '#d1261f'), [0, 3.7, 0], [2.9, 3.4, 3.2]), piece(ball(), '#d8291f', [0, 7.4, 0.9], [2.1, 2, 2.1]), piece(cone(12), '#c11f19', [0, 9.7, 0.1], [1.05, 3.2, 1.3], [-0.45, 0, 0]),
    piece(ball(18, 12), '#2a1a1c', [0, 7, 2.35], [1.35, 1.05, 0.75]), piece(cone(12), '#ffa033', [0, 7.1, 3.7], [0.72, 1.8, 0.72], [Math.PI / 2, 0, 0]), ...eye(-1.05, 7.95, 2.35, 0.45), ...eye(1.05, 7.95, 2.35, 0.45),
    piece(ball(16, 12), '#a81a16', [-2.75, 4, -0.5], [0.6, 2.1, 2.7], [0.5, 0, 0.2]), piece(ball(16, 12), '#a81a16', [2.75, 4, -0.5], [0.6, 2.1, 2.7], [0.5, 0, -0.2]), piece(ball(14, 10), '#a81a16', [0, 2.4, -4.3], [1.2, 0.45, 2.7], [0.35, 0, 0])],
  leaf: () => {   // a sugar maple leaf, both sides rounded
    const P = [[0, 0], [0.35, 1.9], [2.6, 1.3], [2.2, 2.4], [5, 4.6], [4.2, 5.2], [4.7, 7], [3, 6.5], [2.5, 7.3], [1.3, 5.8], [1.75, 8.6], [0.9, 8.3], [0, 10.6]], s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 1; i < P.length; i++) s.lineTo(P[i][0], P[i][1]); for (let i = P.length - 2; i > 0; i--) s.lineTo(-P[i][0], P[i][1]);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.35, bevelSegments: 3, curveSegments: 4 }).translate(0, 0, -0.4); return [piece(g, (x, y) => (y > 7 ? '#f0a02c' : y > 3.4 ? '#e8702a' : '#cf4a24')), piece(new THREE.CylinderGeometry(0.12, 0.2, 7.4, 6), '#a8391c', [0, 4.2, 0], [1, 1, 5.2])]; },
};
export const KINDS = ['cardinal', 'acorn', 'football', 'pumpkin', 'bell', 'corn', 'squirrel', 'leaf'];
export function balloonGeometry(kind) { const g = mergeGeometries(SHAPES[kind]().map(p => (p.attributes.normal ? p : (p.computeVertexNormals(), p)))); g.computeBoundingSphere(); return g; }
