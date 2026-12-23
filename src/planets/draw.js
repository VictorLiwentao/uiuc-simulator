// How the planets look: round lawns and brick balls with the campus's own photographed surfaces, its elms and squirrels,
// under a sky full of stars. Built the first time somebody looks into the telescope, and kept.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U } from '../env.js';
import { GLSL_TEX, texUniforms, LAYER } from '../textures.js';
import { treeMaterial } from '../trees.js';
import { acornGeo } from '../fun/secrets.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YUP = V(0, 1, 0), C = (c) => new THREE.Color(c);
export const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };   // (light added on top; whether a pixel is sky, its alpha, stays)
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const L = LAYER;
export const COLORS = { stone: '#d9d0bd', stone2: '#c6bca6', brick: '#9c4a31', wood: '#8a5a34', iron: '#23282e', brass: '#d9a441', orange: '#e8590c', blue: '#13294b', cream: '#f4ead6', copper: '#6fa08c', leaf: '#ffb52e', glass: '#a9ecff' };

// ---- pieces of scenery: any geometry with a colour and one of the photographed surfaces, joined into one mesh a ball
const tmpM = new THREE.Matrix4();
export function piece(geo, color, layer = -1, m = null, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, N = p.count, uv = new Float32Array(N * 2), col = new Float32Array(N * 3), lay = new Float32Array(N).fill(o.glow ? -2 - 0.5 * Math.min(1, +o.glow) : o.metal ? -4 : layer), c = C(color), k = o.shade;
  if (o.uv) { for (let i = 0; i < N * 2; i += 2) { uv[i] = g.attributes.uv.array[i] * o.uv[0]; uv[i + 1] = g.attributes.uv.array[i + 1] * o.uv[1]; } }
  else for (let i = 0; i < N; i++) { const t = i - i % 3, ax = Math.abs(n.getX(t) + n.getX(t + 1) + n.getX(t + 2)), ay = Math.abs(n.getY(t) + n.getY(t + 1) + n.getY(t + 2)), az = Math.abs(n.getZ(t) + n.getZ(t + 1) + n.getZ(t + 2)), x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (ay >= ax && ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; } else if (ax > az) { uv[i * 2] = z; uv[i * 2 + 1] = y; } else { uv[i * 2] = x; uv[i * 2 + 1] = y; } }
  for (let i = 0; i < N; i++) { const s = k ? k(p.getX(i), p.getY(i), p.getZ(i)) : 1; col[i * 3] = c.r * s; col[i * 3 + 1] = c.g * s; col[i * 3 + 2] = c.b * s; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', p.clone()); out.setAttribute('normal', n.clone()); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('aL', new THREE.BufferAttribute(lay, 1)); if (m) out.applyMatrix4(m); return out;
}
// a box with its edges taken off (so they catch the light)
export function chamfer(w, h, l, b = 0.05) {
  const s = new THREE.Shape(), x = w / 2 - b, z = l / 2 - b; s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, b, 0);
}
export function matter(extra) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...(extra || {}) });
  m.onBeforeCompile = (s) => {
    texUniforms(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aL; varying float vL; varying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = aL; vM = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL; varying vec2 vM;\n' + GLSL_TEX)
      .replace('#include <color_fragment>', '#include <color_fragment>\n if (vL > -0.5) diffuseColor.rgb *= mix(vec3(1.0), texDetail(vM, int(vL + 0.5)), 0.85);')
      // (glow: it shines by itself; metal: brass)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vL < -3.5 ? 0.3 : roughness;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vL < -3.5 ? 0.85 : metalness;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (vL < -1.5 && vL > -3.0) totalEmissiveRadiance += vColor.rgb * (-vL - 2.0) * 2.6; else if (vL < -3.5) totalEmissiveRadiance += vColor.rgb * 0.16;')
      .replace('#include <normal_fragment_maps>', `if (vL > -0.5) { vec3 n1 = texNR(vM, int(vL + 0.5)).xyz, dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition); vec2 d1 = dFdx(vM), d2 = dFdy(vM);
        vec3 a = cross(dp2, normal), b = cross(normal, dp1), T = a * d1.x + b * d2.x, B = a * d1.y + b * d2.y; float q = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); normal = normalize(T * q * n1.x * uTexOn + B * q * n1.y * uTexOn + normal * n1.z); }`);
  };
  m.customProgramCacheKey = () => 'planet-matter'; return m;
}
// ---- a ball's own ground: lawn with paths laid round it, or brick with stone bands
function ground(ball, paths) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }), P = paths.map(p => new THREE.Vector4(p.n.x, p.n.y, p.n.z, p.w)); while (P.length < 4) P.push(new THREE.Vector4(0, 1, 0, -9));
  const plaza = (ball.solids || []).filter(s => /plinth|drum/.test(s.look)).slice(0, 4).map(s => new THREE.Vector4(s.d.x, s.d.y, s.d.z, s.look === 'drum' ? 2.3 : 2.1)); while (plaza.length < 4) plaza.push(new THREE.Vector4(0, 1, 0, -9));
  m.onBeforeCompile = (s) => {
    texUniforms(s); s.uniforms.uPath = { value: P }; s.uniforms.uPlaza = { value: plaza }; s.uniforms.uR = { value: ball.R };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; uniform vec4 uPath[4]; uniform vec4 uPlaza[4]; uniform float uR; float gPath, gRim, gH; vec3 gN;
      ${GLSL_TEX}
      vec3 tri(vec3 p, vec3 w, int l) { return texDetail(p.zy, l) * w.x + texDetail(p.xz, l) * w.y + texDetail(p.xy, l) * w.z; }
      vec3 triN(vec3 p, vec3 w, vec3 n, int l) { vec3 a = texNR(p.zy, l).xyz, b = texNR(p.xz, l).xyz, c = texNR(p.xy, l).xyz; return normalize(vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z + n * 1.35); }
      float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `{
        vec3 n = normalize(vO), w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; float e = 99.0; for (int i = 0; i < 4; i++) { e = min(e, abs(dot(n, uPath[i].xyz)) * uR - uPath[i].w); e = min(e, acos(clamp(dot(n, uPlaza[i].xyz), -1.0, 1.0)) * uR - uPlaza[i].w); }
        float px = fwidth(e) * 0.75 + 0.004, k = 1.0 - smoothstep(-px, px, e), rim = k * smoothstep(-0.2 - px, -0.2 + px, e); gPath = k; gRim = rim;
        #if BALL == 0
          float a = vn(vO * 0.55), b = vn(vO * 2.3 + 7.0); vec3 g = mix(vec3(0.085, 0.165, 0.03), vec3(0.15, 0.235, 0.05), a * 0.75 + b * 0.25); g *= 0.9 + 0.22 * vn(vO * 9.0); g *= mix(vec3(1.0), tri(vO, w, 6), 0.75);
          g *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.28, e)) * (1.0 - k);
          vec3 p = vec3(0.36, 0.155, 0.095) * mix(vec3(1.0), tri(vO, w, 0), 0.95); p = mix(p, vec3(0.55, 0.51, 0.43) * tri(vO, w, 4), rim); diffuseColor.rgb = mix(g, p, k); gN = triN(vO, w, n, k > 0.5 ? (rim > 0.5 ? 4 : 0) : 6);
        #elif BALL == 1
          float t = vn(vO * 1.1); vec3 p = vec3(0.37, 0.15, 0.09) * (0.86 + 0.28 * t) * tri(vO, w, 0), q = vec3(0.58, 0.53, 0.44) * tri(vO, w, 4); diffuseColor.rgb = mix(p, q, max(rim, k)); gN = triN(vO, w, n, k > 0.5 ? 4 : 0);
        #else
          float t = vn(vO * 0.8); vec3 p = vec3(0.56, 0.51, 0.42) * (0.88 + 0.2 * t) * tri(vO, w, 4); diffuseColor.rgb = mix(p, vec3(0.4, 0.17, 0.1) * tri(vO, w, 0), k - rim); gN = triN(vO, w, n, 4);
        #endif
      }`)
      .replace('#include <normal_fragment_maps>', 'if (uTexOn > 0.01) normal = normalize(mix(normal, normalize((viewMatrix * vec4(gN, 0.0)).xyz), 0.8 * uTexOn));');
  };
  m.defines = { BALL: { grass: 0, brick: 1, stone: 2 }[ball.kind] }; m.customProgramCacheKey = () => 'planet-ground' + ball.kind; return m;
}
// a thin shell of lit air round a ball
function air(ball, color) {
  const m = new THREE.ShaderMaterial({ ...ADD, side: THREE.BackSide, uniforms: { col: { value: C(color) }, sun: { value: V(0, 1, 0) }, R: { value: ball.R }, c: { value: ball.c } },
    vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec3 w; uniform vec3 col, sun, c; uniform float R; void main() { vec3 d = normalize(w - cameraPosition), o = c - cameraPosition; float b = dot(o, d), h = length(o - d * b) - R; float a = exp(-max(h, 0.0) * 1.35 / (R * 0.16)) * (1.0 - smoothstep(0.0, R * 0.42, h)) * smoothstep(-R * 0.2, R * 0.3, b); float s = 0.35 + 0.65 * smoothstep(-0.7, 0.8, dot(normalize(w - c), sun)); gl_FragColor = vec4(col * a * s * 0.42, 1.0); }' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(ball.R * 1.42, 48, 32), m); s.position.copy(ball.c); s.renderOrder = 5; return s;
}
function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { uSkyAlpha: U.uSkyAlpha, t: U.uTime },
    vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float uSkyAlpha, t;
      float h(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float f(vec3 p) { float a = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { a += k * n(p); p = p * 2.03 + 3.1; k *= 0.5; } return a; }
      vec3 stars(vec3 v, float s, float cut) { vec3 p = v * s, i = floor(p), q = fract(p) - 0.5; float r = h(i); if (r < cut) return vec3(0.0); vec3 o = (vec3(h(i + 3.0), h(i + 5.0), h(i + 9.0)) - 0.5) * 0.6; float l = length(q - o), b = (r - cut) / (1.0 - cut); float tw = 0.75 + 0.25 * sin(t * (1.5 + 3.0 * b) + r * 90.0); return mix(vec3(1.0, 0.82, 0.62), vec3(0.72, 0.86, 1.0), h(i + 1.0)) * ((1.0 - smoothstep(0.0, 0.13, l)) * (0.35 + 1.4 * b * b) * tw); }
      void main() { vec3 v = normalize(d); vec3 ax = normalize(vec3(0.35, 0.5, -0.8)); float bd = dot(v, ax) * 2.6, band = exp(-bd * bd); float a = f(v * 2.6 + 1.7), b = f(v * 5.5 + a * 2.0);
        vec3 c = mix(vec3(0.0022, 0.0055, 0.0170), vec3(0.0065, 0.0150, 0.0400), 0.5 + 0.5 * v.y); c += vec3(0.012, 0.030, 0.085) * smoothstep(0.38, 0.85, a) * (0.3 + band); c += vec3(0.30, 0.085, 0.018) * band * smoothstep(0.46, 0.8, b) * 0.45; c += vec3(0.07, 0.04, 0.12) * band * smoothstep(0.4, 0.75, a) * 0.5;
        c *= 1.0 - 0.45 * band * smoothstep(0.52, 0.7, f(v * 7.0 + 9.0)); c += stars(v, 62.0, 0.93) * 1.1 + stars(v, 118.0, 0.9 - 0.12 * band) * 0.8 + stars(v, 24.0, 0.975) * 1.6;
        gl_FragColor = vec4(c, uSkyAlpha); #include <colorspace_fragment>
      }`.replace('#include', '\n#include') });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; s.name = 'planet-sky'; return s;
}
// the light all round, for reflections and the shade
export function envOf(renderer) {
  const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 d; void main() { vec3 v = normalize(d); float s = pow(max(0.0, dot(v, normalize(vec3(0.4, 0.75, 0.5)))), 6.0); gl_FragColor = vec4(vec3(0.34, 0.42, 0.62) + vec3(0.12, 0.13, 0.14) * v.y + vec3(2.2, 1.7, 1.1) * s, 1.0); }' })));
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(sc, 0.03); g.dispose(); return rt.texture;
}

// a place on a ball: along e1, up d, along e2
export function stand(s, R, h = 0) { return new THREE.Matrix4().makeBasis(s.e1, s.d, s.e2.clone().negate()).setPosition(s.d.clone().multiplyScalar(R + h)); }

const LOOK = {
  bench(s, R, add) { const m = stand(s, R), W = COLORS.wood; for (const z of [-0.72, 0.72]) add(new THREE.BoxGeometry(0.5, 0.42, 0.07), COLORS.iron, -1, m, 0, 0.21, z); for (let i = 0; i < 4; i++) add(chamfer(0.13, 0.05, 1.9, 0.012), W, L.bark, m, -0.24 + i * 0.155, 0.42, 0); for (let i = 0; i < 3; i++) add(chamfer(0.05, 0.12, 1.9, 0.012), W, L.bark, m, -0.33 - i * 0.03, 0.55 + i * 0.16, 0); for (const z of [-0.72, 0.72]) add(new THREE.BoxGeometry(0.05, 0.6, 0.07), COLORS.iron, -1, m, -0.36, 0.65, z); },
  hedge(s, R, add, r) {
    const g = new THREE.BoxGeometry(s.w * 2, s.h, s.l * 2, 9, 9, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.09 * Math.sin(x * 23 + z * 17) * Math.sin(y * 19 + z * 11) + 0.05 * Math.sin(z * 41 + y * 37 + x * 31); p.setXYZ(i, x * (0.94 + k * 0.7), (y + s.h / 2) * (0.97 + k * 0.5) - s.h / 2, z * (0.98 + k * 0.12)); } g.computeVertexNormals();
    add(g, '#3f6420', L.grass, stand(s, R), 0, s.h / 2, 0, { shade: (x, y, z) => (0.55 + 0.55 * (y / s.h + 0.5)) * (0.86 + 0.28 * Math.abs(Math.sin(x * 23 + z * 29 + y * 31))) }); void r;
  },
  plinth(s, R, add) { const m = stand(s, R), w = s.w * 2, l = s.l * 2; add(chamfer(w + 0.16, 0.2, l + 0.16, 0.04), COLORS.stone2, L.concrete, m, 0, -0.04, 0); add(new THREE.BoxGeometry(w - 0.06, s.h - 0.2, l - 0.06), COLORS.brick, L.brick, m, 0, s.h / 2, 0); add(chamfer(w + 0.1, 0.17, l + 0.1, 0.04), COLORS.stone, L.concrete, m, 0, s.h - 0.17, 0); if (s.h > 1) add(new THREE.TorusGeometry(0.62, 0.05, 6, 40).rotateX(Math.PI / 2), COLORS.orange, -1, m, 0, s.h, 0); },
  lamp(s, R, add) { const m = stand(s, R); add(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 12), COLORS.iron, -1, m, 0, 0.15, 0); add(new THREE.CylinderGeometry(0.05, 0.075, 2.5, 10), COLORS.iron, -1, m, 0, 1.45, 0); add(new THREE.CylinderGeometry(0.13, 0.08, 0.14, 12), COLORS.iron, -1, m, 0, 2.7, 0); add(new THREE.ConeGeometry(0.2, 0.14, 12), COLORS.iron, -1, m, 0, 3.2, 0); },
  terrace(s, R, add) {
    const a = s.r / R, n = 72, k = 10, pos = [], nor = [], uv = [], sd = [], v = V(), q = (ang, t, h) => v.copy(s.d).multiplyScalar(Math.cos(ang)).addScaledVector(s.e1, Math.sin(ang) * Math.cos(t)).addScaledVector(s.e2, Math.sin(ang) * Math.sin(t)).multiplyScalar(R + h).toArray();
    const tri = (A, B, D, na, nb, nd, ua, ub, ud, sh) => { pos.push(...A, ...B, ...D); nor.push(...na, ...nb, ...nd); uv.push(...ua, ...ub, ...ud); sd.push(sh, sh, sh); }, nrm = (p) => { const l = Math.hypot(...p); return p.map(x => x / l); };
    const quad = (A, B, D, E, na, nb, nd, ne, ua, ub, ud, ue, sh) => { tri(A, D, B, na, nd, nb, ua, ud, ub, sh); tri(B, D, E, nb, nd, ne, ub, ud, ue, sh); };
    for (let i = 0; i < n; i++) { const t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2;
      for (let j = 0; j < k; j++) { const a0 = a * j / k, a1 = a * (j + 1) / k, A = q(a0, t0, s.h), B = q(a0, t1, s.h), D = q(a1, t0, s.h), E = q(a1, t1, s.h), u = (x, t) => [Math.cos(t) * x * R, Math.sin(t) * x * R]; quad(A, B, D, E, nrm(A), nrm(B), nrm(D), nrm(E), u(a0, t0), u(a0, t1), u(a1, t0), u(a1, t1), j === k - 1 ? 1.12 : 0.92); }
      const o = (t) => { const x = s.e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(s.e2, Math.sin(t)), c = Math.cos(a), si = Math.sin(a); return x.multiplyScalar(c).addScaledVector(s.d, -si).normalize().toArray(); }, lo = -0.5, lip = 0.16, A = q(a + 0.012, t0, s.h), B = q(a + 0.012, t1, s.h);
      const band = (h1, h0, out, sh) => { const p = [q(a + out, t0, h1), q(a + out, t1, h1), q(a + out, t0, h0), q(a + out, t1, h0)], w0 = t0 * s.r * 0.9, w1 = t1 * s.r * 0.9; quad(...p, o(t0), o(t1), o(t0), o(t1), [w0, h1], [w1, h1], [w0, h0], [w1, h0], sh); };
      band(s.h, s.h - lip, 0.012, 1.15); { const c = [q(a, t0, s.h), q(a, t1, s.h)]; quad(c[0], c[1], A, B, nrm(A), nrm(B), nrm(A), nrm(B), [0, 0], [0, 0], [0, 0], [0, 0], 1.15); const d0 = q(a + 0.012, t0, s.h - lip), d1 = q(a + 0.012, t1, s.h - lip), e0 = q(a, t0, s.h - lip), e1 = q(a, t1, s.h - lip), dn = nrm(d0).map(x => -x); quad(d0, d1, e0, e1, dn, dn, dn, dn, [0, 0], [0, 0], [0, 0], [0, 0], 0.5); } band(s.h - lip, lo, 0, 0.9);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const out = piece(g, '#efe3cc', L.ashlar, null, { uv: [1, 1] }), c = out.attributes.color.array; for (let i = 0; i < sd.length; i++) { c[i * 3] *= sd[i]; c[i * 3 + 1] *= sd[i]; c[i * 3 + 2] *= sd[i]; } add.raw(out);
  },
  dome(s, R, add) {
    const m = stand(s, R), b = 5.0; add(new THREE.CylinderGeometry(1.5, 1.55, 0.25, 48), COLORS.stone, L.concrete, m, 0, b + 0.1, 0); add(new THREE.CylinderGeometry(1.22, 1.22, 1.5, 40), COLORS.brick, L.brick, m, 0, b + 0.95, 0, { uv: [7.6, 1.5] });
    for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2, x = Math.cos(t) * 1.38, z = Math.sin(t) * 1.38; add(new THREE.CylinderGeometry(0.075, 0.09, 1.34, 10), COLORS.stone, L.concrete, m, x, b + 0.89, z); add(new THREE.BoxGeometry(0.24, 0.08, 0.24).rotateY(-t), COLORS.stone, -1, m, x, b + 1.58, z); }
    add(new THREE.CylinderGeometry(1.56, 1.5, 0.2, 48), COLORS.stone, L.concrete, m, 0, b + 1.72, 0); add(new THREE.SphereGeometry(1.42, 48, 18, 0, 7, 0, Math.PI / 2).scale(1, 0.86, 1), COLORS.copper, L.slate, m, 0, b + 1.8, 0, { shade: (x, y, z) => 0.82 + 0.25 * Math.abs(Math.sin(Math.atan2(z, x) * 10)) }); add(new THREE.CylinderGeometry(0.24, 0.28, 0.4, 16), COLORS.stone, -1, m, 0, b + 3.15, 0); add(new THREE.SphereGeometry(0.26, 16, 8, 0, 7, 0, Math.PI / 2), COLORS.copper, -1, m, 0, b + 3.35, 0); add(new THREE.ConeGeometry(0.03, 0.7, 6), COLORS.brass, -1, m, 0, b + 3.9, 0);
  },
};
export function drumMesh(s, R, ink) {   // the band's big drum, lying down: a skin you can see give
  const g = new THREE.Group(), r = s.r, h = s.h; g.matrixAutoUpdate = false; g.matrix.copy(stand(s, R)); const add = [], p = (geo, c, x = 0, y = 0, z = 0, l = -1) => add.push(piece(geo, c, l, tmpM.makeTranslation(x, y, z)));
  p(new THREE.CylinderGeometry(r - 0.04, r - 0.04, h + 0.4, 48, 1, true), COLORS.blue, 0, h / 2 - 0.2, 0); for (const y of [0.05, h - 0.05]) p(new THREE.TorusGeometry(r, 0.075, 8, 56).rotateX(Math.PI / 2), COLORS.orange, 0, y, 0);
  for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; p(new THREE.CylinderGeometry(0.028, 0.028, h, 6), COLORS.brass, Math.cos(t) * (r + 0.06), h / 2, Math.sin(t) * (r + 0.06)); }
  const shell = new THREE.Mesh(mergeGeometries(add), matter({ roughness: 0.45 })); shell.castShadow = shell.receiveShadow = true; g.add(shell);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.translate(128, 128); const gr = c.createRadialGradient(0, 0, 10, 0, 0, 128); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#e8dcc4'); c.fillStyle = gr; c.fillRect(-128, -128, 256, 256); c.lineWidth = 12; c.strokeStyle = ink || COLORS.blue; c.beginPath(); c.arc(0, 0, 104, 0, 7); c.stroke();
  c.fillStyle = COLORS.orange; for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(0, -78); c.lineTo(26, -44); c.lineTo(10, -44); c.lineTo(10, -20); c.lineTo(-10, -20); c.lineTo(-10, -44); c.lineTo(-26, -44); c.closePath(); c.fill(); c.restore(); } const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const skin = new THREE.Mesh(new THREE.CircleGeometry(r - 0.03, 48, 0, Math.PI * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: '#fff2d6', emissiveMap: tex, emissiveIntensity: 0 })); skin.geometry = (() => { const q = new THREE.RingGeometry(0.001, r - 0.03, 48, 8).rotateX(-Math.PI / 2); return q; })(); skin.position.y = h; skin.receiveShadow = true; g.add(skin); g.skin = skin; g.updateMatrix = () => {}; return g;
}
export function leafGeo() {   // an elm leaf, a little cupped
  const s = new THREE.Shape(); s.moveTo(0, -0.3); s.bezierCurveTo(0.2, -0.24, 0.24, 0.06, 0, 0.36); s.bezierCurveTo(-0.24, 0.06, -0.2, -0.24, 0, -0.3); const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 8 }), st = new THREE.CylinderGeometry(0.014, 0.018, 0.16, 6).translate(0, -0.38, 0.017), m = mergeGeometries([g, st.toNonIndexed()].map(q => { for (const k of Object.keys(q.attributes)) if (!/position|normal/.test(k)) q.deleteAttribute(k); return q; }));
  const p = m.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.017 + p.getX(i) ** 2 * 1.1); m.computeVertexNormals(); return m;
}
// specks: dust, sparks and the glitter behind things. Each has its own way down
export class Specks {
  constructor(n, add) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ t: 1, life: 0, p: V(), v: V(), g: V(), drag: 1, s: 0.1, c: C('#fff'), a: 1 })); const g = this.geo = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.C = new Float32Array(n * 4); this.S = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aC', new THREE.BufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aS', new THREE.BufferAttribute(this.S, 1).setUsage(THREE.DynamicDrawUsage)); this.u = { uH: { value: 600 } };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: this.u, vertexShader: 'attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float uH; void main() { vC = aC; vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = aS * uH * projectionMatrix[1][1] / max(0.1, -m.z); }', fragmentShader: `varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = ${add ? 'pow(max(0.0, 1.0 - d), 1.8)' : '(1.0 - smoothstep(0.35, 1.0, d))'}; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, vC.a * a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  put(p, o) { const q = this.p[this.i = (this.i + 1) % this.n]; q.p.copy(p); q.v.copy(o.v || YUP); if (o.up) q.g.copy(o.up).multiplyScalar(-(o.g || 0)); else q.g.set(0, 0, 0); const k = o.sp || 0; q.v.x += (Math.random() - 0.5) * k; q.v.y += (Math.random() - 0.5) * k; q.v.z += (Math.random() - 0.5) * k; q.drag = o.drag ?? 1.5; q.life = o.life * (0.7 + Math.random() * 0.6); q.t = 0; q.s = o.s * (0.7 + Math.random() * 0.6); q.grow = o.grow || 0; q.c.set(o.c); q.a = o.a ?? 1; }
  update(dt, px) { this.u.uH.value = px / 2; this.p.forEach((q, i) => { q.t += dt; const k = q.life > 0 ? 1 - q.t / q.life : 0; if (k <= 0) { this.S[i] = 0; this.C[i * 4 + 3] = 0; return; } q.v.addScaledVector(q.g, dt).multiplyScalar(Math.max(0, 1 - q.drag * dt)); q.p.addScaledVector(q.v, dt); this.P[i * 3] = q.p.x; this.P[i * 3 + 1] = q.p.y; this.P[i * 3 + 2] = q.p.z; this.C[i * 4] = q.c.r; this.C[i * 4 + 1] = q.c.g; this.C[i * 4 + 2] = q.c.b; this.C[i * 4 + 3] = q.a * Math.min(1, k * 2.2); this.S[i] = q.s * (1 + q.grow * (1 - k)); }); for (const k in this.geo.attributes) this.geo.attributes[k].needsUpdate = true; }
}

export class PlanetScene {
  constructor(game, play) {
    this.g = game; this.play = play; const P = play.L, Q = game.quality, low = Q.key === 'low', S = this.scene = new THREE.Scene(), r = rng(9241); S.name = 'planet'; this.low = low; this.t = 0; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = V(); this.v2 = V(); this.v3 = V(); this.sc = V(1, 1, 1);
    S.add(sky()); S.environment = envOf(game.renderer); S.environmentIntensity = 0.55; this.hemi = new THREE.HemisphereLight('#bcd2ff', '#4a5a2c', 0.75); S.add(this.hemi);
    const k = this.key = new THREE.DirectionalLight('#ffe9c9', 3.1); k.castShadow = !low; const sz = Math.min(2048, Q.shadow || 1024); k.shadow.mapSize.set(sz, sz); k.shadow.bias = -0.0005; k.shadow.normalBias = 0.04; const c = k.shadow.camera, W = 17; c.left = c.bottom = -W; c.right = c.top = W; c.near = 1; c.far = 70; S.add(k, k.target); this.light = P.sun.clone();
    const mat = this.mat = matter(); this.lampM = [];
    // ---- the balls
    for (const b of P.balls) if (!b.slab) {
      const paths = b.kind === 'grass' && b.id === 'lawn' ? [{ n: V(0, 0, 1), w: 0.85 }, { n: V(1, 0, 0), w: 0.85 }, { n: V(0.7, 0.1, 0.7).normalize(), w: 0.62 }] : b.kind === 'brick' ? [{ n: P.A.c.clone().sub(b.c).normalize(), w: 0.32 }, { n: V(0.3, 0.9, 0.3).normalize(), w: 0.32 }] : [];
      const seg = b.R > 9 ? 96 : 72, m = new THREE.Mesh(new THREE.SphereGeometry(b.R, seg, seg * 0.66 | 0), ground(b, paths)); m.position.copy(b.c); m.receiveShadow = true; m.castShadow = true; m.name = 'planet-' + b.id; S.add(m, b.air = air(b, b.kind === 'grass' ? '#7fb6ff' : b.kind === 'brick' ? '#ff9a5c' : '#ffd79a'));
      const parts = [], add = (geo, col, layer, M, x = 0, y = 0, z = 0, o) => parts.push(piece(geo, col, layer, M.clone().multiply(tmpM.makeTranslation(x, y, z)), o)); add.raw = (g) => parts.push(g); for (const s of b.solids) if (LOOK[s.look]) LOOK[s.look](s, b.R, add, r);
      if (parts.length) { const q = new THREE.Mesh(mergeGeometries(parts), mat); q.position.copy(b.c); q.castShadow = q.receiveShadow = true; q.name = 'planet-things'; S.add(q); }
      const holder = new THREE.Group(); holder.position.copy(b.c); S.add(holder); b.holder = holder;
      for (const d of play.drums) if (d.b === b) { d.mesh = drumMesh(d.s, b.R); holder.add(d.mesh); }
      b.paths = paths;
    }
    this.elms(r); this.tufts(r, low); this.fallen(r, low); this.lamps(); this.discs(); this.thieves(); this.acorns(); this.leaves(); this.ring(); this.far();
    this.dust = new Specks(90, false); this.glow = new Specks(260, true); S.add(this.dust.mesh, this.glow.mesh);
    // where you will land: a soft dark spot straight under you
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.6, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); this.blob.renderOrder = 3; S.add(this.blob);
  }
  open(b, d, m = 0.4) { if (b.paths.some(p => Math.abs(d.dot(p.n)) * b.R < p.w + m)) return false; return !b.solids.some(s => d.angleTo(s.d) * b.R < (s.look === 'elm' ? 0.5 : s.look === 'plinth' ? 2.2 : s.look === 'drum' ? 2.5 : s.look === 'hedge' ? 1.3 : 0.9)); }
  any(r) { const y = r() * 2 - 1, a = r() * Math.PI * 2, k = Math.sqrt(1 - y * y); return V(k * Math.cos(a), y, k * Math.sin(a)); }
  at(b, d, h, turn, s, out = this.m4) { this.q.setFromUnitVectors(YUP, d); this.q.multiply(new THREE.Quaternion().setFromAxisAngle(YUP, turn)); return out.compose(this.v.copy(b.c).addScaledVector(d, b.R + h), this.q, this.sc.set(s, s, s)); }
  elms(r) {
    const T = this.g.trees, near = T.near[3], A = this.play.L.A, list = [...A.solids.filter(s => s.look === 'elm').map(s => [A, s])]; const from = near.geometry, geo = new THREE.BufferGeometry(); for (const k in from.attributes) if (k !== 'aTint') geo.setAttribute(k, from.attributes[k]); geo.setIndex(from.index);
    const tint = new Float32Array(list.length * 4), mat = this.elmM = treeMaterial(T.mat.map, false, !!this.g.quality.aa, false, true), m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([b, s], i) => { m.setMatrixAt(i, this.at(b, s.d, -0.08, r() * 6, 6.4 * s.s)); tint.set(i % 3 === 0 ? [6.6, 3.4, 0.35, 0.75] : i % 3 === 1 ? [1.1, 1.1, 0.8, 0] : [4.6, 3.6, 0.6, 0.45], i * 4); });
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 4)); m.customDepthMaterial = T.depthMat; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'planet-elms'; this.scene.add(m);
  }
  tufts(r, low) {
    const P = this.play.L, pos = [], nor = [], col = []; const c0 = C('#3d6314'), c1 = C('#86a63a'); for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, x = Math.cos(a), z = Math.sin(a), o = 0.045, w = 0.022, h = 0.12 + 0.06 * (i % 2), l = 0.06; pos.push(x * o - z * w, 0, z * o + x * w, x * o + z * w, 0, z * o - x * w, x * (o + l), h, z * (o + l)); for (let j = 0; j < 3; j++) { nor.push(0, 1, 0); const c = j < 2 ? c0 : c1; col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const gm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 }), n = low ? 4000 : 26000; gm.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; gm.customProgramCacheKey = () => 'planet-grass'; const m = new THREE.InstancedMesh(g, gm, n); let i = 0;
    for (const [b, share] of [[P.A, 0.87], [P.E, 0.13]]) { let left = n * share | 0; while (left > 0) { const d = this.any(r); left--; if (!this.open(b, d, 0.12)) continue; m.setMatrixAt(i++, this.at(b, d, -0.01, r() * 6, 0.7 + r() * 0.75)); } } m.count = i; m.receiveShadow = true; m.frustumCulled = false; m.name = 'planet-grass'; this.scene.add(m);
  }
  fallen(r, low) {   // leaves lying about, more of them under the elms
    const P = this.play.L, s = new THREE.Shape(); s.moveTo(0, -0.07); s.quadraticCurveTo(0.075, 0, 0, 0.09); s.quadraticCurveTo(-0.075, 0, 0, -0.07); const g = new THREE.ShapeGeometry(s, 3).rotateX(-Math.PI / 2), n = low ? 260 : 1100, m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), n), pal = ['#d9861c', '#e0a62a', '#a8481a', '#c96a1e', '#8c5a24'].map(C), elm = P.A.solids.filter(q => q.look === 'elm');
    for (let i = 0; i < n; i++) { const A = i % 9 === 0 ? P.B : i % 13 === 0 ? P.E : P.A; let d = this.any(r); if (A === P.A && r() < 0.72) d = elm[(r() * elm.length) | 0].d.clone().addScaledVector(d, 0.05 + r() * 0.3).normalize(); this.at(A, d, 0.012 + r() * 0.012, r() * 6, 0.8 + r() * 0.7); m.setMatrixAt(i, this.m4); m.setColorAt(i, pal[(r() * 5) | 0]); } m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m);
  }
  lamps() {
    const B = this.play.L.B; for (const s of B.solids) if (s.look === 'lamp') { const p = B.plates[s.plate], m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffb45a', emissiveIntensity: 0, roughness: 0.4 })); m.position.copy(s.d).multiplyScalar(B.R + 2.95); B.holder.add(m); p.globe = m; }
    for (const p of B.plates) {   // a loose round stone, standing a little proud, with a joint that lights
      const g = new THREE.Group(), q = { d: p.d, e1: V(0.3, 1, 0.2).cross(p.d).normalize() }; q.e2 = p.d.clone().cross(q.e1); g.matrixAutoUpdate = false; p.base = stand(q, B.R); const st = new THREE.Mesh(piece(new THREE.CylinderGeometry(p.r - 0.06, p.r, 0.34, 40), COLORS.stone, L.concrete), this.mat); st.receiveShadow = true; st.castShadow = true;
      const ring = p.ring = new THREE.Mesh(new THREE.TorusGeometry(p.r + 0.06, 0.055, 6, 44).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8590c', emissive: '#ff7a1a', emissiveIntensity: 0.5, roughness: 0.5 })); ring.position.y = 0.03; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.translate(64, 64); c.strokeStyle = '#a34a12'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; for (const y of [-24, 6]) { c.beginPath(); c.moveTo(-24, y); c.lineTo(0, y + 22); c.lineTo(24, y); c.stroke(); } c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const mk = p.mark = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mk.position.y = 0.172; mk.receiveShadow = true;
      const mv = p.stone = new THREE.Group(); mv.add(st, mk); g.add(mv, ring); g.matrix.copy(p.base); B.holder.add(g); p.y = 0.06;
    }
  }
  discs() {
    const D = this.play.L.disc, R = D.r, pr = [[0, -0.02], [R * 0.72, -0.02], [R * 0.86, -0.05], [R * 0.95, -0.13], [R, -0.24], [R * 0.985, -0.33], [R * 0.95, -0.33], [R * 0.93, -0.2], [R * 0.84, -0.12], [0, -0.1]].map(a => new THREE.Vector2(a[0], a[1])).reverse(); const g = new THREE.LatheGeometry(pr, 72); const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.translate(256, 256); c.fillStyle = '#ff6a13'; c.fillRect(-256, -256, 512, 512); c.strokeStyle = '#13294b'; c.lineWidth = 16; for (const r of [170, 192]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.fillStyle = '#fff3dc'; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; c.save(); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, -76, 25, 56, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#13294b'; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const G = D.mesh = new THREE.Group(), rim = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#f2600f', roughness: 0.38, side: THREE.DoubleSide })), top = new THREE.Mesh(new THREE.CircleGeometry(R * 0.86, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.38 })); top.position.y = -0.005; rim.castShadow = rim.receiveShadow = top.receiveShadow = true; G.add(rim, top); this.scene.add(G); D.spin = 0; D.v = V();
  }
  thieves() {
    const sq = this.g.activities && this.g.activities.squirrels; if (sq && sq.troupe) { this.troupe = sq.troupe(3, { surf: 'ground' }); this.scene.add(this.troupe.mesh); this.troupe.mesh.castShadow = false; }
    const g = new THREE.OctahedronGeometry(0.34, 0).scale(0.8, 1.15, 0.3), m = this.glassM = new THREE.MeshStandardMaterial({ color: COLORS.glass, emissive: '#5fd8ff', emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.1, flatShading: true }); this.shards = this.play.thieves.map(() => { const q = new THREE.Mesh(g, m); this.scene.add(q); return q; });
    this.beams = this.play.thieves.map(() => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 7, 12, 1, true).translate(0, 3.5, 0), new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying float h; void main() { h = position.y / 7.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float h; uniform float k; void main() { gl_FragColor = vec4(vec3(0.35, 0.8, 1.0) * pow(max(0.0, 1.0 - h), 1.6) * 0.55 * k, 1.0); }' })); b.renderOrder = 6; this.scene.add(b); return b; });
  }
  acorns() { const g = acornGeo(4), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }); this.nuts = this.play.rolls.map(() => { const n = new THREE.Mesh(g, m); n.castShadow = n.receiveShadow = true; this.scene.add(n); return n; }); }
  leaves() { const n = this.play.leaves.length, m = this.leafM = new THREE.InstancedMesh(leafGeo(), new THREE.MeshStandardMaterial({ color: COLORS.leaf, emissive: '#ff8c12', emissiveIntensity: 0.55, roughness: 0.32, metalness: 0.25 }), n); m.frustumCulled = false; m.castShadow = true; this.scene.add(m); this.leafUp = this.play.leaves.map(l => { let b = null, bd = 1e9; for (const q of this.play.L.balls) if (!q.slab) { const d = l.p.distanceTo(q.c) - q.R; if (d < bd) { bd = d; b = q; } } return bd > 8 ? YUP.clone() : l.p.clone().sub(b.c).normalize(); }); }
  ring() {
    const E = this.play.L.E, g = new THREE.Group(), s = E.solids[0], m = stand(s, E.R, E.ringH); g.applyMatrix4(m); g.position.add(E.c); const br = this.brass = new THREE.MeshStandardMaterial({ color: COLORS.brass, metalness: 0.85, roughness: 0.28 }); const add = (q) => { q.castShadow = true; g.add(q); return q; }; add(new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.13, 14, 64).rotateX(Math.PI / 2), br)); add(new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.05, 8, 64).rotateX(Math.PI / 2), br)).position.y = 0.16;
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, p = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, E.ringH, 10), br)); p.position.set(Math.cos(a) * 1.62, -E.ringH / 2, Math.sin(a) * 1.62); }
    this.panes = [0, 1, 2].map(i => { const q = new THREE.Mesh(new THREE.CircleGeometry(1.34, 24, i * Math.PI * 2 / 3 + 0.03, Math.PI * 2 / 3 - 0.06).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fe6ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); q.renderOrder = 7; g.add(q); return q; }); this.scene.add(g); this.ringG = g;
  }
  // other worlds, a long way off
  far() {
    const mk = (R, at, f, col) => { const g = new THREE.SphereGeometry(R, 128, 64), p = g.attributes.position, c = new Float32Array(p.count * 3), q = V(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).normalize(); const [k, h] = f(q); const a = C(k); c[i * 3] = a.r; c[i * 3 + 1] = a.g; c[i * 3 + 2] = a.b; q.multiplyScalar(R + (h || 0)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })), b = { c: at, R }; m.position.copy(at); this.scene.add(m, air(b, col)); return m; }, c = this.play.L.A.c;
    this.worlds = [mk(13, c.clone().add(V(-130, 46, -95)), (q) => { const s = Math.sin(q.x * 24); return [s > 0.1 ? '#e8b73a' : '#7a9a2c', s > 0.1 ? 0.35 : 0]; }, '#ffe08a'), mk(9, c.clone().add(V(120, 74, -120)), (q) => [Math.abs(q.y) < 0.12 ? '#8a4f1c' : '#c98a3c', Math.abs(q.y) < 0.12 ? 0.3 : 0], '#ffc06a'), mk(15, c.clone().add(V(70, 20, 165)), (q) => [Math.sin(q.x * 9 + q.y * 7) * Math.sin(q.z * 8) > 0.35 ? '#b9d6f2' : '#f7fbff'], '#cfe8ff')];
  }
  // ------------------------------------------------------------------ each frame
  update(dt, cam) {
    const pl = this.play, P = pl.L, b = pl.body, v = this.v, t = this.t += dt, v2 = this.v2; U.uTime.value += 0;
    // the sun goes round with you, slowly, so wherever you stand there is light from one side
    const want = v.copy(P.sun).multiplyScalar(0.75).addScaledVector(b.up, 1); if (want.lengthSq() < 0.05) want.copy(b.up); this.light.lerp(want.normalize(), 1 - Math.exp(-dt * 1.6)).normalize(); this.key.target.position.copy(b.pos); this.key.position.copy(b.pos).addScaledVector(this.light, 34); this.key.target.updateMatrixWorld(); this.hemi.position.copy(b.up); for (const q of P.balls) if (q.air) q.air.material.uniforms.sun.value.copy(this.light);
    for (const w of this.worlds) w.rotation.y += dt * 0.05;
    // the squirrels and what they carry
    pl.thieves.forEach((s, i) => {
      const G = this.shards[i], B = this.beams[i], T = this.troupe; G.visible = B.visible = !s.caught; if (T) { const a = T.list[i]; a.hidden = s.caught && s.gone > 0.5; a.wp.copy(s.pos); this.m4.makeBasis(v.crossVectors(s.up, s.fwd), s.up, s.fwd); a.q.setFromRotationMatrix(this.m4); a.moving = s.speed > 0.4 && !s.caught; a.spd = Math.min(7, s.speed); a.scale = 3.3; } if (s.caught) s.gone = (s.gone || 0) + dt; else s.gone = 0;
      G.position.copy(s.pos).addScaledVector(s.up, 1.25 + 0.07 * Math.sin(t * 5 + i)); G.quaternion.setFromUnitVectors(YUP, s.up); G.rotateY(t * 2.4); B.position.copy(s.pos).addScaledVector(s.up, 1.2); B.quaternion.setFromUnitVectors(YUP, s.up); B.material.uniforms.k.value = 0.8 + 0.2 * Math.sin(t * 4);
      if (!s.caught && s.speed > 3 && Math.random() < dt * 22) this.glow.put(G.position, { v: v2.copy(s.up).multiplyScalar(0.4), sp: 1.2, life: 0.6, s: 0.16, c: '#8fe9ff', up: s.up, g: 2 });
    }); if (this.troupe) this.troupe.draw(dt);
    pl.rolls.forEach((o, i) => { const n = this.nuts[i], k = o.k || 0; n.visible = k > 0.02; if (!n.visible || !o.axis) return; n.position.copy(o.pos); this.m4.makeBasis(o.axis, o.up, v.crossVectors(o.axis, o.up)); n.quaternion.setFromRotationMatrix(this.m4); n.rotateX(o.spin); n.rotateZ(1.2); n.scale.setScalar(10.6 * k); if (o.h < 5 && k > 0.8 && Math.random() < dt * 9) this.dust.put(v2.copy(o.pos).addScaledVector(o.up, -0.65), { v: v.copy(o.up).multiplyScalar(0.7), sp: 0.8, life: 0.5, s: 0.5, c: '#d8cdb8', a: 0.4, grow: 1 }); });
    // stones, lamps and drums
    for (const p of P.B.plates) { p.y += ((p.lit ? -0.1 : 0.06 + 0.015 * Math.sin(t * 3 + p.i)) - p.y) * Math.min(1, dt * 18); p.stone.position.y = p.y; p.ring.material.emissiveIntensity = p.lit ? 2.4 : 0.35 + 0.35 * Math.sin(t * 4); p.ring.material.emissive.set(p.lit ? '#ffc04a' : '#ff6a12'); p.mark.material.opacity = p.lit ? 0.25 : 1; const g = p.globe.material; g.emissiveIntensity += ((p.lit ? 3.2 : 0) - g.emissiveIntensity) * Math.min(1, dt * 7); }
    for (const d of pl.drums) { const S = d.mesh.skin, q = S.geometry.attributes.position, w = d.hit > 0 ? Math.sin(d.hit * 26) * d.hit * 0.24 : 0, r = d.s.r; if (d.hit > 0 || d.wob) { for (let i = 0; i < q.count; i++) { const l = Math.hypot(q.getX(i), q.getZ(i)) / r; q.setY(i, w * (1 - l * l)); } q.needsUpdate = true; d.wob = d.hit > 0; } S.material.emissiveIntensity += ((d.live ? 0.32 + 0.16 * Math.sin(t * 5) + d.hit : 0) - S.material.emissiveIntensity) * Math.min(1, dt * 6); if (d.live && Math.random() < dt * 7) { const a = Math.random() * 6.28; this.glow.put(v.set(Math.cos(a) * r, d.s.h, Math.sin(a) * r).applyMatrix4(d.mesh.matrix).add(d.b.c), { v: v2.copy(d.s.d).multiplyScalar(3), sp: 0.3, life: 1, s: 0.2, c: '#ffc873', drag: 0.6 }); } }
    // the frisbee leans into its turn
    const D = P.disc, vel = v2.copy(D.c).sub(D.last || (D.last = D.c.clone())).multiplyScalar(1 / Math.max(dt, 1e-3)); D.last.copy(D.c); D.v.lerp(vel, Math.min(1, dt * 5)); D.spin += dt * (1.2 + D.v.length() * 0.5); D.mesh.position.copy(D.c); D.mesh.quaternion.setFromUnitVectors(YUP, D.up); D.mesh.rotateY(D.spin); if (D.go && Math.random() < dt * 40) this.glow.put(v.copy(D.c).addScaledVector(D.up, -0.2), { v: this.v3.copy(D.v).multiplyScalar(-0.2), sp: 3, life: 0.8, s: 0.22, c: Math.random() < 0.5 ? '#ffb46a' : '#fff0c8' });
    // golden leaves
    const M = this.leafM; pl.leaves.forEach((l, i) => { const u = this.leafUp[i], s = l.got ? 0 : 0.92; this.q.setFromUnitVectors(YUP, u); this.m4.compose(v.copy(l.p).addScaledVector(u, 0.09 * Math.sin(t * 2.4 + i * 0.7)), this.q.multiply(QY.setFromAxisAngle(YUP, t * 2 + i * 0.5)), this.sc.setScalar(s)); M.setMatrixAt(i, this.m4); }); M.instanceMatrix.needsUpdate = true;
    this.panes.forEach((p, i) => { const on = pl.pieces > i ? 0.3 + 0.12 * Math.sin(t * 3 + i) : 0.03; p.material.opacity += (on - p.material.opacity) * Math.min(1, dt * 4); });
    // your spot on the ground
    const f = Math.max(-0.2, b.floor(b.ball, b.pos, Math.max(b.h, 0), 0.3)), hh = b.h - f, bl = this.blob; bl.visible = hh < 16 && f > -1; if (bl.visible) { bl.position.copy(b.pos).addScaledVector(b.up, -hh + 0.035); bl.quaternion.setFromUnitVectors(YUP, b.up); bl.scale.setScalar(Math.max(0.55, 1 - hh * 0.06)); bl.material.opacity = hh < 0.05 ? 0.35 : 0.95; }
    const px = this.g.renderer.domElement.height; this.dust.update(dt, px); this.glow.update(dt, px); void cam;
  }
}
const QY = new THREE.Quaternion();
