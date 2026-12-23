// What the bell tower's game looks like. Everything is measured in bricks: the group that holds it is one brick (0.67 m)
// to the unit, with (0, 0) at the middle of the round foot. Three kinds of thing:
//  - castings: solid metal and stone, lit by the real sun and a made-up sky they mirror (one instanced mesh for the
//    bricks, one for the bells, one for the frame that carries them). A brick knows which of its sides run on into the
//    next (its joins), and its shader closes those, so a piece is one casting and not a row of cubes.
//  - sprites: soft shadows, the shape a piece will land in, sparks, dust, rings: flat, in one or two draw calls.
//  - the dark pane behind the bricks, which makes them easy to read by day and by night; the lights on the tower.
import * as THREE from 'three';
import { U } from '../env.js';
import { TU } from '../terrain.js';
import { W, H } from './play.js';

const D = 0.3, TOP = H + 0.05;                    // half a brick's depth; where the bells' mouths are
export const COLORS = ['#e6d3ab', '#2fa088', '#ee6a1f', '#8d57b8', '#c08a2c', '#8fa9c6', '#c22a3a', '#2468c4'];
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, LIN = COLORS.map(lin);
export const light = { uSun: { value: new THREE.Vector3(0.3, 0.6, 0.7) }, uCam: { value: new THREE.Vector3(0, 8, 40) }, uT: { value: 0 } };
const shared = () => ({ ...TU, uNight: U.uNight, uSunCol: U.uSunCol, uSkyAlpha: U.uSkyAlpha, ...light });
const LIFT = 'gl_Position = projectionMatrix * viewMatrix * terrainLift(modelMatrix * p);';

const CAST_VS = `#include <common>
  attribute vec3 iCol; attribute vec4 iFx; varying vec3 vP, vC; varying vec4 vF; varying vec2 vQ, vR;
  #ifndef BRICK
    varying vec3 vN;
  #endif
  void main() {
    vec3 q = position; vC = iCol; vF = iFx; vQ = vec2(0.0); vR = vec2(0.0);
    #ifdef BRICK
      // position: x, y are -2, -1, 1, 2 (outside, inside, inside, outside); z 1 the face, 0 the back
      vec2 s = sign(position.xy), o = step(1.5, abs(position.xy)); float m = iFx.x + 0.5;
      vec4 J = step(1.0, mod(vec4(m, m / 2.0, m / 4.0, m / 8.0), 2.0));
      vec2 j = vec2(s.x > 0.0 ? J.x : J.z, s.y > 0.0 ? J.y : J.w);       // is this side joined?
      vec2 e = mix(vec2(0.35), mix(vec2(0.478), vec2(0.5), j), o);
      float low = max(o.x * (1.0 - j.x), o.y * (1.0 - j.y));
      q = vec3(s * e, position.z > 0.5 ? ${D.toFixed(2)} - 0.12 * low : -${D.toFixed(2)}); vQ = s * e;
      vR = vec2(J.x + J.z, J.y + J.w) + 3.0 * vec2(J.x * (1.0 - J.z), J.y * (1.0 - J.w)) + 6.0 * vec2(J.z * (1.0 - J.x), J.w * (1.0 - J.y));
    #else
      #ifdef USE_INSTANCING
        vN = mat3(instanceMatrix) * normal;
      #else
        vN = normal;
      #endif
    #endif
    #ifdef USE_INSTANCING
      vec4 p = instanceMatrix * vec4(q, 1.0);
    #else
      vec4 p = vec4(q, 1.0);
    #endif
    vP = p.xyz; ${LIFT}
  }`;
const CAST_FS = `#include <common>
  uniform float uNight, uSkyAlpha, uT; uniform vec3 uSun, uCam, uSunCol; varying vec3 vP, vC; varying vec4 vF; varying vec2 vQ, vR;
  #ifndef BRICK
    varying vec3 vN;
  #endif
  float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.0), f.x), f.y); }
  // the sky the metal mirrors: dark ground, a bright band over the horizon, blue above, and one soft window of light
  vec3 sky(vec3 r) {
    vec3 day = mix(vec3(0.20, 0.17, 0.13), vec3(1.25, 1.12, 0.92), smoothstep(-0.25, 0.12, r.y)); day = mix(day, vec3(0.42, 0.62, 0.95), smoothstep(0.12, 0.75, r.y));
    vec3 night = mix(vec3(0.20, 0.12, 0.05), vec3(0.62, 0.50, 0.38), smoothstep(-0.5, 0.1, r.y)); night = mix(night, vec3(0.16, 0.22, 0.42), smoothstep(0.1, 0.8, r.y));
    return mix(day, night, uNight) + vec3(1.5, 1.42, 1.25) * smoothstep(0.32, 0.12, length((r.xy - vec2(-0.34, 0.42)) * vec2(1.0, 1.5))) * mix(1.0, 0.7, uNight);
  }
  float dome(float x, float j) { return j > 6.5 ? max(0.0, x) : j > 3.5 ? min(0.0, x) : j > 1.5 ? 0.0 : x; }
  void main() {
    vec3 v = normalize(uCam - vP), c = vC; float metal = vF.z, wear = grain(vP.xy * 9.0 + vF.w * 7.0) * 0.6 + grain(vP.xy * vec2(34.0, 5.0)) * 0.4;
    #ifdef BRICK
      vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float face = smoothstep(0.8, 0.97, n.z);
      // the face swells a little, across the whole casting: a side that runs on into the next brick stays level
      vec2 b = vQ * 2.0, bend = vec2(dome(b.x, vR.x), dome(b.y, vR.y));
      n = normalize(n + vec3(bend * bend * bend * 0.20 + bend * 0.10 + (wear - 0.5) * 0.05, 0.0) * face);
    #else
      vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n;
    #endif
    float ndl = max(dot(n, uSun), 0.0), day = 1.0 - uNight;
    vec3 amb = mix(vec3(0.44, 0.47, 0.55), vec3(0.52, 0.50, 0.54), uNight) * (0.74 + 0.5 * n.y) + vec3(0.12, 0.11, 0.09) * max(n.z, 0.0);
    vec3 r = reflect(-v, n), k = c * (0.78 + 0.34 * wear);
    vec3 col = k * (amb + vec3(1.0, 0.88, 0.70) * ndl * 0.52 * day) * (1.0 - 0.25 * metal) + k * sky(r) * (0.10 + 0.52 * metal) + vec3(1.0, 0.95, 0.85) * pow(max(dot(r, uSun), 0.0), 40.0) * 0.7 * day * (0.3 + metal);
    col += sky(r) * 0.05 + vec3(1.0, 0.8, 0.5) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.10;
    #ifdef BRICK
      if (vF.y > 9.5) {                                    // the niche the little gold bell hangs in
        float d = length(vQ); col = mix(col, vec3(0.035, 0.022, 0.012), smoothstep(0.335, 0.30, d) * face * 0.9);
        col += vec3(1.0, 0.68, 0.22) * smoothstep(0.045, 0.0, abs(d - 0.335)) * face * 0.75;
      }
    #endif
    float fl = vF.y > 9.5 ? vF.y - 10.0 : vF.y;
    col = mix(col, mix(vec3(1.0, 0.70, 0.24), vec3(1.0, 0.90, 0.62), clamp(fl, 0.0, 1.0)) * 1.12, clamp(fl, 0.0, 0.94));
    gl_FragColor = vec4(col, uSkyAlpha);
    #include <colorspace_fragment>
  }`;
const cast = (brick) => new THREE.ShaderMaterial({ uniforms: shared(), vertexShader: CAST_VS, fragmentShader: CAST_FS, defines: brick ? { BRICK: 1 } : {}, side: brick ? THREE.FrontSide : THREE.DoubleSide, toneMapped: false });

// a brick: a face of nine quads (the outer ring slopes back where the casting ends) and four sides
function brickGeo() {
  const G = [-2, -1, 1, 2], P = [], q = (...v) => { for (const i of [0, 1, 2, 0, 2, 3]) P.push(...v[i]); };
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
    const a = [G[x], G[y], 1], b = [G[x + 1], G[y], 1], c = [G[x + 1], G[y + 1], 1], d = [G[x], G[y + 1], 1];
    if ((x === 0) === (y === 0) || x === 1 || y === 1) q(a, b, c, d); else q(b, c, d, a);       // (a corner folds along the line to its own tip)
  }
  for (let i = 0; i < 3; i++) { const s = G[i], t = G[i + 1]; q([2, s, 1], [2, s, 0], [2, t, 0], [2, t, 1]); q([-2, t, 1], [-2, t, 0], [-2, s, 0], [-2, s, 1]); q([t, 2, 1], [t, 2, 0], [s, 2, 0], [s, 2, 1]); q([s, -2, 1], [s, -2, 0], [t, -2, 0], [t, -2, 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return g;
}
const BELL = [[0.001, 1], [0.3, 0.99], [0.42, 0.93], [0.52, 0.78], [0.57, 0.55], [0.66, 0.32], [0.84, 0.12], [1, 0.04], [1.02, 0], [0.92, 0.02], [0.72, 0.2], [0.5, 0.5], [0.001, 0.8]];
const bellGeo = (r, h, seg) => new THREE.LatheGeometry(BELL.map(([a, b]) => new THREE.Vector2(a * r, (b - 1) * h)), seg);
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

// instanced castings, written anew each frame
export class Castings {
  constructor(geo, max, name, brick = false) {
    this.max = max; this.n = 0; const f = (k) => new THREE.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage);
    this.C = f(3); this.F = f(4); geo.setAttribute('iCol', this.C); geo.setAttribute('iFx', this.F);
    const m = this.mesh = new THREE.InstancedMesh(geo, cast(brick), max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.name = name; m.renderOrder = 42;
  }
  begin() { this.n = 0; }
  // col: linear rgb; a: joins; flash 0..1 (plus 10: holds a little bell); metal; seed
  put(x, y, z, sx, sy, sz, rz, col, a = 0, flash = 0, metal = 0.6, seed = 0, dim = 1) {
    if (this.n >= this.max) return; const i = this.n++; _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, 0, rz)), _s.set(sx, sy, sz)); _m.toArray(this.mesh.instanceMatrix.array, i * 16);
    const C = this.C.array, F = this.F.array; C[i * 3] = col[0] * dim; C[i * 3 + 1] = col[1] * dim; C[i * 3 + 2] = col[2] * dim; F[i * 4] = a; F[i * 4 + 1] = flash; F[i * 4 + 2] = metal; F[i * 4 + 3] = seed;
  }
  end() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; for (const [a, k] of [[m.instanceMatrix, 16], [this.C, 3], [this.F, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; } }
}

// ------------------------------------------------------------------ flat things
export const SP = { ghost: 0, shade: 1, puff: 2, ring: 3, beam: 4, star: 5, note: 6 };
export class Sprites {
  constructor(max, order, name, test = true) {
    this.max = max; this.n = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const f = (k) => new THREE.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage); this.A = f(4); this.B = f(4); this.C = f(4); g.setAttribute('iA', this.A); g.setAttribute('iB', this.B); g.setAttribute('iC', this.C); this.g = g;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: shared(), transparent: true, depthWrite: false, depthTest: test, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `#include <common>
        attribute vec4 iA, iB, iC; varying vec2 vU; varying vec4 vC; varying vec2 vK; varying vec2 vS;
        void main() { vU = position.xy; vC = iC; vK = vec2(floor(iB.w), fract(iB.w) * 100.0); vS = iB.xy; vec2 q = position.xy * iB.xy; float s = sin(iB.z), c = cos(iB.z);
          vec4 p = vec4(iA.x + q.x * c - q.y * s, iA.y + q.x * s + q.y * c, iA.z, 1.0); ${LIFT} vC.a = iC.a; vS.x = iA.w; }`,
      fragmentShader: `uniform float uT; varying vec2 vU; varying vec4 vC; varying vec2 vK; varying vec2 vS;
        void main() { float k = vK.x, a = 0.0, add = vS.x; vec2 u = vU; float r = length(u); vec3 c = vC.rgb;
          if (k < 0.5) {                                   // where a piece will land: an outline that knows its joins, faintly filled
            float m = floor(vK.y + 0.5); vec4 J = step(1.0, mod(vec4(m, m / 2.0, m / 4.0, m / 8.0) + 0.01, 2.0));
            vec4 d = vec4(1.0 - u.x, 1.0 - u.y, 1.0 + u.x, 1.0 + u.y) + J * 9.0; float e = min(min(d.x, d.y), min(d.z, d.w));
            vec2 far = max(abs(u) - 0.8, 0.0); if (J.x + J.y + J.z + J.w < 3.5) e = min(e, 9.0);
            float l = smoothstep(0.17, 0.10, e); c = mix(c, c * 0.6 + 0.4, l); a = 0.20 + 0.10 * smoothstep(-1.0, 1.0, u.y) + l * 0.85; }
          else if (k < 1.5) { vec2 d = max(abs(u) * 1.45 - 0.62, 0.0); a = 1.0 - smoothstep(0.0, 0.83, length(d)); a *= a; }
          else if (k < 2.5) a = pow(max(0.0, 1.0 - r), 1.6);
          else if (k < 3.5) a = smoothstep(0.16, 0.0, abs(r - 0.82)) ;
          else if (k < 4.5) { a = (1.0 - smoothstep(0.2, 1.0, abs(u.x))) * smoothstep(-1.0, 1.0, u.y); }
          else if (k < 5.5) { vec2 s = abs(u); a = pow(max(0.0, 1.0 - r), 3.0) + max(0.0, 1.0 - s.x * 9.0 - s.y) + max(0.0, 1.0 - s.y * 9.0 - s.x); }
          else { vec2 h = u - vec2(-0.25, -0.6); h = vec2(h.x + h.y * 0.35, h.y); a = smoothstep(0.42, 0.34, length(h * vec2(1.0, 1.35))); a = max(a, step(abs(u.x - 0.07), 0.06) * step(-0.6, u.y) * step(u.y, 0.85)); a = max(a, step(abs(u.y - 0.85 + (u.x - 0.07) * 0.7), 0.13) * step(0.02, u.x) * step(u.x, 0.55)); }
          a = clamp(a, 0.0, 1.0) * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - add)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.name = name;
  }
  begin() { this.n = 0; }
  put(kind, x, y, z, w, h, col, o = 1, add = 0, rot = 0, j = 0) {
    if (this.n >= this.max || o <= 0.004) return; const i = this.n++ * 4, A = this.A.array, B = this.B.array, C = this.C.array;
    A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = add; B[i] = w / 2; B[i + 1] = h / 2; B[i + 2] = rot; B[i + 3] = kind + j / 100; C[i] = col[0]; C[i + 1] = col[1]; C[i + 2] = col[2]; C[i + 3] = o;
  }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const a of [this.A, this.B, this.C]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
}

// ------------------------------------------------------------------ the pane behind, with the light that falls from the bell that is asked for
export function makePane() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, H + 3.5).translate(0, (H + 3.5) / 2, 0), new THREE.ShaderMaterial({
    uniforms: { ...shared(), uAsk: { value: 3 }, uAskOn: { value: 0 }, uHigh: { value: 0 }, uFlash: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `#include <common>
      varying vec2 vU; void main() { vU = position.xy; vec4 p = vec4(position, 1.0); ${LIFT} }`,
    fragmentShader: `uniform float uAsk, uAskOn, uHigh, uFlash, uT, uNight; varying vec2 vU;
      void main() {
        vec2 u = vU; float r = 3.5, foot = u.y < r ? r - length(vec2(u.x, u.y - r)) : r - abs(u.x); if (foot < -0.12) discard;
        float a = 0.88 * smoothstep(${(H + 3.4).toFixed(1)}, ${(H + 1).toFixed(1)}, u.y); vec3 c = mix(vec3(0.020, 0.040, 0.088), vec3(0.008, 0.016, 0.040), smoothstep(${H.toFixed(1)}, 0.0, u.y));
        float col = floor(u.x + 3.5), odd = mod(col, 2.0); c *= 0.86 + 0.34 * odd; c += vec3(0.05, 0.075, 0.12) * smoothstep(0.035, 0.0, abs(fract(u.x) - 0.5) * -1.0 + 0.5) * 0.35 * step(u.y, ${TOP.toFixed(2)});
        c += vec3(0.05, 0.075, 0.12) * smoothstep(0.03, 0.0, min(fract(u.y), 1.0 - fract(u.y))) * 0.16 * step(u.y, ${TOP.toFixed(2)});
        c *= 0.55 + 0.45 * smoothstep(-0.1, 0.5, foot);
        float b = u.x - (uAsk - 3.0), in1 = smoothstep(0.62, 0.40, abs(b)) * step(u.y, ${TOP.toFixed(2)}), wave = 0.85 + 0.15 * sin(u.y * 1.7 + uT * 3.4);
        float up = u.y / ${TOP.toFixed(2)}, beam = in1 * uAskOn * wave * (0.20 + 0.42 * up * up); c = mix(c, vec3(0.90, 0.42, 0.035), beam); a = max(a, beam * 1.2 + 0.6 * in1);
        float hi = smoothstep(${(H - 4).toFixed(1)}, ${H.toFixed(1)}, u.y) * step(u.y, ${TOP.toFixed(2)}); c += vec3(0.85, 0.12, 0.05) * hi * uHigh * (0.30 + 0.16 * sin(uT * 6.0));
        c += vec3(1.0, 0.75, 0.38) * uFlash * 0.35; a = clamp(a * smoothstep(-0.12, 0.0, foot), 0.0, 1.0);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }` }));
  m.position.z = -0.42; m.frustumCulled = false; m.renderOrder = 40; m.name = 'tower-pane'; return m;
}

// ------------------------------------------------------------------ what carries the bells: one mesh with colours of its own
export function makeFrame() {
  const parts = [], add = (g, hex, metal) => { if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, c = lin(hex); parts.push({ g, n, c, metal }); };
  const bar = (w, h, d, x, y, z, hex, metal = 0.5) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex, metal);
  // the headstock: an oak beam bound in brass, held by the piers
  bar(7.7, 0.46, 0.62, 0, H + 1.72, -0.5, '#5b3a20', 0.12); for (const x of [-3.35, 3.35]) bar(0.3, 0.6, 0.76, x, H + 1.72, -0.5, '#d0a04a', 0.9);
  for (let i = 0; i < W; i++) { bar(0.36, 0.13, 0.7, i - 3, H + 1.47, -0.5, '#c4943f', 0.9); bar(0.1, 0.5, 0.1, i - 3, H + 1.72, -0.18, '#c4943f', 0.9); }
  // the arm the next pieces hang from, out in front of the right-hand pier
  bar(2.3, 0.16, 0.16, 5.75, H + 0.42, 4.1, '#39414a', 0.7); bar(0.16, 0.16, 3.4, 6.6, H + 0.42, 2.5, '#39414a', 0.7); bar(2.3, 0.05, 0.05, 5.75, H + 0.53, 4.1, '#d0a04a', 0.9);
  // the stones that make the round foot into steps
  const step = (x0, x1, y1) => { const Y = (x) => 3.5 - Math.sqrt(Math.max(0, 12.25 - x * x)), s = new THREE.Shape(); s.moveTo(x0, Math.max(Y(x0), 0) - 0.2); s.lineTo(x0, y1); s.lineTo(x1 + 0.06, y1); for (let i = 8; i >= 0; i--) { const x = x0 + (x1 - x0) * i / 8; s.lineTo(x + 0.06, Y(x) - 0.06); } return new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false }).translate(0, 0, -0.4); };
  for (const [x0, x1, y1] of [[1.51, 2.44, 0.98], [2.51, 3.16, 1.98]]) for (const s of [1, -1]) { const g = step(x0, x1, y1); if (s < 0) { g.scale(-1, 1, 1); const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) { const t = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = t; } g.computeVertexNormals(); } add(g, '#d8cfba', 0.05); }
  bar(3.1, 0.5, 0.75, 0, -0.27, -0.05, '#d8cfba', 0.05);
  const N = parts.reduce((s, p) => s + p.n, 0), P = new Float32Array(N * 3), Q = new Float32Array(N * 3), C = new Float32Array(N * 3), F = new Float32Array(N * 4); let o = 0;
  for (const p of parts) { P.set(p.g.attributes.position.array, o * 3); Q.set(p.g.attributes.normal.array, o * 3); for (let i = 0; i < p.n; i++) { C.set(p.c, (o + i) * 3); F[(o + i) * 4 + 2] = p.metal; } o += p.n; p.g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('iCol', new THREE.BufferAttribute(C, 3)); g.setAttribute('iFx', new THREE.BufferAttribute(F, 4));
  const m = new THREE.Mesh(g, cast(false)); m.frustumCulled = false; m.renderOrder = 41; m.name = 'tower-frame'; return m;
}
export const makeBricks = () => new Castings(brickGeo(), 200, 'tower-bricks', true);
export const makeBells = () => new Castings(bellGeo(1, 1.55, 26), W + 90, 'tower-bells');
export const makeRopes = () => new Castings(new THREE.CylinderGeometry(1, 1, 1, 10), 60, 'tower-ropes');
export { LIN, lin };

// ------------------------------------------------------------------ the lights on the tower
// A line of light along an edge of the gap, lit from the foot up to `fill` (0..1). As it is far away: a soft glow round it.
const LINE = (glow) => new THREE.ShaderMaterial({
  uniforms: { ...shared(), uFill: { value: 0 }, uOn: { value: 1 }, uBase: { value: 0 }, uPulse: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: `#include <common>
    attribute vec2 aL; varying vec2 vL; void main() { vL = aL; vec4 p = vec4(position, 1.0); ${LIFT} }`,
  fragmentShader: `uniform float uFill, uOn, uBase, uPulse, uT; varying vec2 vL;
    void main() { float lit = smoothstep(uFill + 0.012, uFill - 0.012, vL.x) * step(0.001, uFill), tip = smoothstep(0.05, 0.0, abs(vL.x - uFill)) * step(0.001, uFill), d = abs(vL.y);
      float b = (uBase + lit * (0.85 + 0.6 * uPulse) + tip * 0.5) * uOn; ${glow ? 'float a = pow(max(0.0, 1.0 - d), 2.4) * 0.55 * b; vec3 c = vec3(1.0, 0.55, 0.16);' : 'float a = smoothstep(1.0, 0.6, d) * b; vec3 c = mix(vec3(1.0, 0.62, 0.20), vec3(1.0, 0.90, 0.66), smoothstep(0.7, 0.0, d)) * 1.15;'}
      if (a < 0.004) discard; gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, ${glow ? '0.0' : 'min(a, 1.0) * 0.8'}); }` });
// path: [[x, y, z, how far up (0..1)], ...]; w: half its width; deep: how far forward the wall is at an x, if it slopes
export function lightLine(paths, w, glow, deep) {
  const P = [], L = [];
  for (const pts of paths) for (let i = 0; i < pts.length - 1; i++) {
    const n = (k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l * w, x / l * w]; };
    const a = pts[i], b = pts[i + 1], na = n(i), nb = n(i + 1), v = [[a, na, -1], [b, nb, -1], [b, nb, 1], [a, na, 1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const [p, m, s] = v[k]; const x = p[0] + m[0] * s; P.push(x, p[1] + m[1] * s, deep ? deep(x, p[2]) : p[2]); L.push(p[3], s); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 2)); g.computeBoundingSphere(); return new THREE.Mesh(g, LINE(glow));
}
