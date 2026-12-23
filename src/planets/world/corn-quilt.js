// The patchwork of Harvest World: the open ground is parted into fields, each with its own crop in its own rows, so that one
// place looks different from the next, also from far away. The same rule colours the ground (a shader) and its grass (here).
import * as THREE from 'three';
import { V, dir } from './land.js';
import { L as TL } from './draw.js';
const R = 60, GOLD = 0, GREEN = 1, SOIL = 2, HAY = 3, TULIP = 4, CABBAGE = 5;
// [lat, lon, crop, which way its rows run (degrees)]
const FIELDS = [[90, 0, GOLD, 0], [30, 60, GOLD, 0], [35, 262, GOLD, 0], [66, 152, GREEN, 20], [60, 214, HAY, 70], [62, 306, SOIL, 35], [30, 16, HAY, 100], [30, 300, GREEN, 60], [14, 272, TULIP, 15], [-6, 326, GOLD, 0], [2, 6, GREEN, 130], [-4, 56, SOIL, 80], [14, 88, HAY, 40], [-14, 100, TULIP, 110], [18, 130, GREEN, 10], [10, 188, CABBAGE, 50], [34, 220, SOIL, 120], [-14, 226, HAY, 20], [-24, 140, GREEN, 75], [-30, 200, CABBAGE, 140], [-48, 62, HAY, 60], [-52, 16, GREEN, 0], [-32, 318, TULIP, 90], [-30, 268, SOIL, 45], [-58, 200, HAY, 100], [-80, 60, GOLD, 0]];
const L = FIELDS.map(([la, lo, k, a]) => { const n = dir(la, lo), e = V(0, 1, 0).cross(n); if (e.lengthSq() < 1e-4) e.set(1, 0, 0); e.normalize(); const f = V().crossVectors(n, e), r = a * Math.PI / 180; return { n, k, t: e.multiplyScalar(Math.cos(r)).addScaledVector(f, Math.sin(r)) }; });
const PER = [1, 1.5, 1.1, 5.2, 1.7, 1.9], EDGE = 0.7, f4 = (x) => x.toFixed(5), v3 = (v) => `vec3(${f4(v.x)}, ${f4(v.y)}, ${f4(v.z)})`, col = (c) => { const k = new THREE.Color(c); return `vec3(${f4(k.r)}, ${f4(k.g)}, ${f4(k.b)})`; };
// which field a place is in: { k: its crop, e: metres to its edge, s: 0 between two rows .. 1 on a row }
const out = { k: 0, e: 0, s: 0 };
export function fieldAt(d, h = 0) { let a = -2, b = -2, q = null; for (const f of L) { const c = d.dot(f.n); if (c > a) { b = a; a = c; q = f; } else if (c > b) b = c; } out.k = q.k; out.e = (Math.acos(Math.min(1, b)) - Math.acos(Math.min(1, a))) * 0.5 * R; out.s = 0.5 + 0.5 * Math.sin(d.dot(q.t) * (R + h) * 6.28318 / PER[q.k]); return out; }
// may a tuft of grass stand here, and in which colour
const TINT = [null, new THREE.Color('#6f9a2c'), null, new THREE.Color('#e9cf80'), new THREE.Color('#5f8a30'), new THREE.Color('#4f9a94')];
export const bare = (d, h) => { const f = fieldAt(d, h); if (f.e < EDGE || f.k === GOLD) return false; return f.k === SOIL || f.k === HAY ? (d.x * 917 + d.z * 611) % 1 > (f.k === SOIL ? -2 : 0.2) : f.s < 0.5; };
// wild flowers: along the hedges and in the fields without a crop
export const wild = (d) => { const f = fieldAt(d); return f.k === GOLD || (f.e < EDGE + 0.15 && f.e > 0.1); };
// the grass takes the colour of its field
export function tintGrass(view, height) {
  let mat = null; const c = new THREE.Color(), d = V(); for (const q of view.patches) if (q.grass) { const g = q.grass.geometry, T = g.attributes.aT, n = T.count, A = new Uint8Array(n * 4); mat = q.grass.material; for (let i = 0; i < n; i++) { d.set(T.getX(i), T.getY(i), T.getZ(i)).normalize(); const f = fieldAt(d, height(d)), t = f.e < EDGE ? TINT[GREEN] : TINT[f.k]; c.set('#ffffff'); if (t) c.copy(t); A.set([c.r * 255, c.g * 255, c.b * 255, t ? (f.e < EDGE ? 110 : 255) : 0], i * 4); } g.setAttribute('aF', new THREE.InstancedBufferAttribute(A, 4, true)); }
  if (!mat) return; const f = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { f.call(mat, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aF; varying vec4 vF;').replace('gUp = normalize(aT.xyz);', 'gUp = normalize(aT.xyz); vF = vec4(aF.rgb * (0.55 + 0.75 * clamp(position.y * 3.0, 0.0, 1.0)), aF.a);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vF;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vF.rgb, vF.a);'); }; const k = mat.customProgramCacheKey(); mat.customProgramCacheKey = () => k + '-quilt';
}
// the same on the ground (runs last there: c is its colour so far, vP.x and vP.y the metres to a path and to bare earth)
const N = L.length;
export const QUILT = `{
  vec4 Q[${N}] = vec4[${N}](${L.map(f => `vec4(${f4(f.n.x)}, ${f4(f.n.y)}, ${f4(f.n.z)}, ${f.k}.0)`).join(', ')}); vec3 T[${N}] = vec3[${N}](${L.map(f => v3(f.t)).join(', ')});
  float a = -2.0, b = -2.0; int fi = 0; for (int i = 0; i < ${N}; i++) { float q = dot(up, Q[i].xyz); if (q > a) { b = a; a = q; fi = i; } else if (q > b) b = q; }
  float e = (acos(min(1.0, b)) - acos(min(1.0, a))) * ${(R / 2).toFixed(1)} + wob * 0.4, r = dot(vO, T[fi]), px = length(fwidth(vO)) * 0.6 + 0.01; int k = int(Q[fi].w + 0.5);
  float per = k == 1 ? ${f4(PER[1])} : k == 2 ? ${f4(PER[2])} : k == 3 ? ${f4(PER[3])} : k == 4 ? ${f4(PER[4])} : ${f4(PER[5])}, fade = 1.0 - smoothstep(0.22, 0.6, px / per), s = 0.5 + 0.5 * sin(r * 6.28318 / per), n1 = vn(vO * 3.1), n2 = 0.82 + 0.36 * vn(vO * 0.5 + 9.0); vec3 f = c, gr = mix(vec3(1.0), tri(vO, w, ${TL.grass}), 0.85), so = mix(vec3(1.0), tri(vO * 1.3, w, ${TL.ground}), 0.9);
  if (k == 1) f = mix(${col('#6b4a28')} * so, mix(${col('#5c7d2b')}, ${col('#8a9c3c')}, n1) * gr, mix(0.62, smoothstep(0.22, 0.62, s + (n1 - 0.5) * 0.3), fade)) * n2;
  else if (k == 2) f = mix(${col('#54331b')}, ${col('#93603a')}, mix(0.45, s, fade)) * (0.75 + 0.5 * n1) * n2 * so;
  else if (k == 3) f = mix(${col('#cf9f3f')}, ${col('#f0d68c')}, mix(0.5, smoothstep(0.42, 0.58, s), fade)) * (0.86 + 0.28 * n1) * gr;
  else if (k == 4) { float w = r / per + 0.25, id = floor(w); vec3 fl = mod(id, 3.0) < 0.5 ? ${col('#e2451e')} : mod(id, 3.0) < 1.5 ? ${col('#fff0cf')} : ${col('#ee8a1c')}; float on = mix(0.5, smoothstep(0.45, 0.62, s), fade); f = mix(${col('#5a6e2e')} * gr, mix(${col('#6f8a38')}, fl, 0.35 + 0.6 * smoothstep(0.35, 0.6, vn(vO * 9.0))) * gr, on) * n2; }
  else if (k == 5) f = mix(${col('#6a5a50')} * so, mix(${col('#6f9c90')}, ${col('#a9c9a8')}, smoothstep(0.3, 0.8, n1)) * gr, mix(0.55, smoothstep(0.3, 0.65, s + (vn(vO * 3.2) - 0.5) * 0.5), fade)) * n2;
  float hedge = 1.0 - smoothstep(${EDGE} - px, ${EDGE} + px, e); f = mix(f, ${col('#7d8a2c')} * (0.7 + 0.6 * n1) * gr, hedge);
  if (k != 0 || hedge > 0.0) c = mix(c, f, smoothstep(0.35 - px, 0.35 + px, vP.x + wob * 0.5) * smoothstep(0.55, 0.8, vP.y + wob) * smoothstep(0.80, 0.90, flatness));
}`;
