// What the costumes and props of the campus characters are made with: vertex-coloured parts, merged so that a whole
// costume is one draw, and small canvas pictures. Nothing here is made before somebody comes near (NPC.build).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify } from '../env.js';

const C = new THREE.Color();
// a part in one colour, or shaded: hex, or (x, y, z) => a colour (hex, or a THREE.Color)
export function tint(g, hex) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), fn = typeof hex === 'function'; if (!fn) C.set(hex);
  for (let i = 0; i < p.count; i++) { if (fn) C.set(hex(p.getX(i), p.getY(i), p.getZ(i))); a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
// (a turned shape, its outline given either way round: three.js wants it from the foot up to face outwards)
const lathe = (pts, n = 28) => { let A = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; } if (A < 0) pts = [...pts].reverse(); return latheUp(pts, n); };
const latheUp = (pts, n) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 1e-4), y)), n);
export const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  ball: (r, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)),
  cyl: (a, b, h, n = 20, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open),
  cone: (r, h, n = 16) => new THREE.ConeGeometry(r, h, n),
  ring: (R, r, n = 28, m = 8, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, m, n, arc),
  lathe,
  tube: (pts, r, n = 20, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, m),
  // a flat strip along a curve, w(u) wide, cupped by `cup`: leaves, ribbons, a sash. side: which way its width points
  strip(pts, w, { n = 14, cup = 0, side = [1, 0, 0], m = 2 } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), S = new THREE.Vector3(...side), P = [], I = [], uv = [], p = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), o = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, p); c.getTangent(u, t); s.copy(S).addScaledVector(t, -S.dot(t)).normalize(); o.crossVectors(t, s); const W = w(u); for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, k = cup * W * v * v; P.push(p.x + s.x * v * W + o.x * k, p.y + s.y * v * W + o.y * k, p.z + s.z * v * W + o.z * k); uv.push(j / m, u); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  },
};
// one mesh of many parts: [geometry, colour] pairs, or painted geometries. The material reads the colours
export function whole(parts, material, name = '') {
  const L = parts.map(p => (Array.isArray(p) ? tint(p[0], p[1]) : p)).map(g => { const q = g.index ? g : indexed(g); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; });
  const m = new THREE.Mesh(L.length > 1 ? mergeGeometries(L) : L[0], material); m.castShadow = m.receiveShadow = true; m.name = name; for (const g of L) if (g !== m.geometry) g.dispose(); return m;
}
function indexed(g) { const n = g.attributes.position.count, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new THREE.BufferAttribute(a, 1)); return g; }
// the shared materials: cloth and paint, shiny, metal (all vertex-coloured, both sides where a part is a sheet)
const MATS = {};
const SORT = { cloth: { roughness: 0.86 }, sheet: { roughness: 0.8, side: THREE.DoubleSide }, gloss: { roughness: 0.32 }, metal: { roughness: 0.34, metalness: 0.85 } };
export const mat = (k) => MATS[k] || (MATS[k] = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...SORT[k] })));
export function picture(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export const sheet = (map, o = {}) => fogify(new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...o }));
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// the way somebody at (x, z) looks towards (tx, tz), as cast.yaw wants it
export const towards = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

// A person in a colouring of their own (bronze from head to toe): their own pictures, put through a few lines of GLSL that
// may change diffuseColor.rgb. body, hair: such lines, or null to leave that part as it is. tag: a name for them
import { personMat, noSelfShadow, hairShade } from '../avatars.js';
import { U } from '../env.js';
export function repaint(ch, tag, body, hair, o = {}) {
  const M = ch.rig && ch.rig.mesh; if (!M || !Array.isArray(M.material)) return;
  M.material = M.material.map((m) => {
    const isHair = m.alphaTest > 0, code = isHair ? hair : body; if (!code) return m;
    const q = personMat({ map: m.map, roughness: m.roughness, metalness: m.metalness, ...o, ...(isHair ? { alphaTest: m.alphaTest, side: m.side, alphaToCoverage: m.alphaToCoverage } : {}) }, (s) => { (isHair ? hairShade : noSelfShadow)(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code); });
    const key = `folk:${tag}:${isHair}`; q.customProgramCacheKey = () => key; return q;
  });
}
// A small brass lantern to stand on the ground by somebody, so that they can be found after dark: its glass glows with the night
let glass = null;
export function lantern(x, z, y = 0) {
  if (!glass) glass = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), (s) => { s.uniforms.uFootN = U.uNight; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uFootN;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * vec3(1.0, 0.62, 0.28) * uFootN * 2.4;'); }), glass.userData.foot = true;   // (it is the light: footlight() leaves it alone)
  const D = '#5c3a1c', L = [[G.cyl(0.05, 0.062, 0.03, 12).translate(0, 0.015, 0), D], [G.cone(0.062, 0.05, 12).translate(0, 0.155, 0), D], [G.ring(0.028, 0.005, 14, 6).translate(0, 0.2, 0), D]]; for (let i = 0; i < 4; i++) L.push([G.cyl(0.004, 0.004, 0.11, 6).translate(Math.cos(i * 1.571 + 0.8) * 0.045, 0.08, Math.sin(i * 1.571 + 0.8) * 0.045), D]);
  const g = new THREE.Group(), gl = whole([[G.cyl(0.032, 0.036, 0.1, 12).translate(0, 0.08, 0), '#ffe2b0']], glass, 'npc-lantern-glass'); gl.castShadow = false; g.add(whole(L, mat('metal'), 'npc-lantern'), gl); g.position.set(x, y, z); g.scale.setScalar(1.35); return g;
}
// ... and its light on whoever stands there, from below and in front (yaw: the way they face), on all their materials.
// No real light: it costs nothing
export function footlight(root, yaw, k = 1) {
  const dir = new THREE.Vector3(Math.sin(yaw), -0.55, Math.cos(yaw)).normalize(), seen = new Map();
  root.traverse(o => { if (!o.isMesh) return; const one = (m) => {
    if (!m.isMeshStandardMaterial || m.userData.foot) return m; if (seen.has(m)) return seen.get(m);
    const q = m.clone(), prev = m.onBeforeCompile, key = 'foot:' + (m.customProgramCacheKey ? m.customProgramCacheKey() : ''); q.userData = { foot: true }; seen.set(m, q);
    q.onBeforeCompile = (s, ren) => { prev.call(q, s, ren); s.uniforms.uFootD = { value: dir }; s.uniforms.uFootN = U.uNight; s.uniforms.uFootK = { value: k };
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uFootD; uniform float uFootN, uFootK;\nvoid main() {').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 fn = transpose(mat3(viewMatrix)) * normal; totalEmissiveRadiance += nightTint(diffuseColor.rgb) * vec3(1.0, 0.74, 0.44) * uFootN * uFootK * (0.06 + 0.5 * pow(max(dot(fn, uFootD) * 0.6 + 0.4, 0.0), 2.0)); }`); };
    q.customProgramCacheKey = () => key; return q; };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
}
