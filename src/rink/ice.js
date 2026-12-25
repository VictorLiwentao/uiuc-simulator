// Break the Ice: how ice looks. One material for everything made of it (old 31, the wall, the stars, the shards): bright at the
// rim, darker and bluer inside, frost on top, hard shine from the lamps, and cracks that spread with the damage. It lights itself,
// so it costs the same on every machine. mirror(): the same shape upside down under the rink, for the reflection on the ice.
import * as THREE from 'three';
const rnd = (i) => { const x = Math.sin(i * 91.7 + 4.3) * 43758.5; return x - Math.floor(x); };

// what is in the ice, in one picture: red the frost, green the clouds deep inside, blue the cracks (the brightest come first)
function picture() {
  const S = 512, layer = (f) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); f(x); return x.getImageData(0, 0, S, S).data; };
  const wrap = (x, f, m) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) { x.save(); x.translate(a, b); f(); x.restore(); } void m; };
  const frost = layer((x) => { x.strokeStyle = '#fff'; for (let i = 0; i < 150; i++) { const a = rnd(i) * S, b = rnd(i + 200) * S, r = rnd(i + 400) * 6.28, l = 12 + rnd(i + 600) * 50; x.globalAlpha = 0.15 + rnd(i + 7) * 0.45; x.lineWidth = 0.8 + rnd(i + 3) * 1.8; wrap(x, () => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(r) * l * 0.5 + 5, b + Math.sin(r) * l * 0.5, a + Math.cos(r) * l, b + Math.sin(r) * l); x.stroke(); }); } });
  const deep = layer((x) => { for (let i = 0; i < 70; i++) { const a = rnd(i + 50) * S, b = rnd(i + 90) * S, r = 24 + rnd(i + 20) * 84, k = 0.12 + rnd(i + 31) * 0.3; wrap(x, () => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }); } });
  const crack = layer((x) => { x.lineCap = 'round'; x.globalCompositeOperation = 'lighten'; for (let j = 0; j < 9; j++) { const cx = rnd(j + 700) * S, cy = rnd(j + 800) * S; for (let k = 0; k < 7; k++) { let a = k / 7 * 6.28 + rnd(j * 9 + k) * 0.7, px = cx, py = cy, v = 1 - j * 0.07 - rnd(j + k * 3) * 0.12; for (let s = 0; s < 6; s++) { const l = 16 + rnd(j * 50 + k * 7 + s) * 30, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l, g = Math.round(255 * v); x.strokeStyle = `rgb(${g},${g},${g})`; x.lineWidth = Math.max(0.9, 3.6 - s * 0.5); const p0 = px, q0 = py; wrap(x, () => { x.beginPath(); x.moveTo(p0, q0); x.lineTo(nx, ny); x.stroke(); }); px = nx; py = ny; a += (rnd(j + k + s * 13) - 0.5) * 1.3; v -= 0.07; } } } });
  const d = new Uint8Array(S * S * 4); for (let i = 0; i < d.length; i += 4) { d[i] = frost[i]; d[i + 1] = deep[i]; d[i + 2] = crack[i]; d[i + 3] = 255; } const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// shared by everything: the eye, two lamps (directions, in the world), the floor's height, the siren (0..1) and the clock
export const LOOK = { uEye: { value: new THREE.Vector3() }, uL1: { value: new THREE.Vector3(-0.35, 0.75, 0.6).normalize() }, uL2: { value: new THREE.Vector3(0.6, 0.5, -0.4).normalize() }, uFloor: { value: 0 }, uSiren: { value: 0 }, uT: { value: 0 }, uTex: { value: null } };
const VS = `#include <common>
  attribute vec3 aC; attribute float aK; varying vec3 vP, vN, vO, vM, vC; varying float vK; uniform float uFloor;
  void main() {
    vec4 p = vec4(position, 1.0); vec3 n = normal; vO = position; vM = normal; vC = aC; vK = aK;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n; vO += instanceMatrix[3].xyz * 0.37;
      #ifdef USE_INSTANCING_COLOR
        vC *= instanceColor;
      #endif
    #endif
    p = modelMatrix * p; vN = mat3(modelMatrix) * n;
    #ifdef MIRROR
      p.y = 2.0 * uFloor - p.y;
    #endif
    vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p;
  }`;
const FS = `#include <common>
  uniform vec3 uEye, uL1, uL2, uTint, uHot; uniform float uSiren, uT, uDmg, uFlash, uFloor, uGlow; uniform sampler2D uTex; varying vec3 vP, vN, vO, vM, vC; varying float vK;
  void main() {
    vec3 n = normalize(vN), c = vC * mix(vec3(1.0), uTint, vK);
    #ifdef MIRROR
      float up = uFloor - vP.y, k = exp(-up * 0.42) * 0.42; k *= 0.8 + 0.2 * sin(vP.x * 9.0 + vP.z * 4.0);
      gl_FragColor = vec4(c * 0.62, k);
    #else
      vec3 v = normalize(uEye - vP), a = abs(vM), ve = (viewMatrix * vec4(v, 0.0)).xyz; vec2 q = a.z > max(a.x, a.y) ? vO.xy : a.x > a.y ? vO.zy : vO.xz;
      vec3 t = texture2D(uTex, q * 0.42 + 0.13).rgb; float deep = texture2D(uTex, q * 0.24 - ve.xy * 0.2 + 0.4).g;
      float fr = pow(1.0 - max(dot(n, v), 0.0), 2.4), top = n.y * 0.5 + 0.5, key = max(dot(n, uL1), 0.0);
      vec3 inside = c * c * 0.34 + c * 0.05, b = mix(inside, c, 0.16 + 0.55 * key + 0.24 * top);
      b *= 0.66 + 0.75 * deep * vK + 0.3 * (1.0 - vK); b += c * t.r * (0.1 + 0.3 * top) * vK; b = mix(b, vec3(0.86, 0.96, 1.08) * (0.55 + 0.45 * vK), fr * (0.35 + 0.45 * vK));
      vec3 r = reflect(-v, n); b += vec3(1.0, 0.98, 0.94) * (pow(max(dot(r, uL1), 0.0), 60.0) * 1.9 + pow(max(dot(r, uL2), 0.0), 24.0) * 0.5);
      b += uGlow * c * (0.35 + 0.65 * deep);
      float cr = smoothstep(1.02 - uDmg, 1.2 - uDmg, t.b); b = mix(b, vec3(1.2) + uHot, cr * 0.92);
      b += uSiren * vec3(1.0, 0.09, 0.05) * (0.2 + 0.5 * fr); b = mix(b, vec3(1.7), uFlash);
      gl_FragColor = vec4(b, 1.0);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// a kind of ice: own is what it does not share with the rest (tint, damage, flash, light from inside)
export function iceMat({ tint = '#ffffff', glow = 0 } = {}) {
  if (!LOOK.uTex.value) LOOK.uTex.value = picture();
  const own = { uTint: { value: new THREE.Color(tint) }, uHot: { value: new THREE.Color(0, 0, 0) }, uDmg: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: glow } };
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...LOOK, ...own } }); m.own = own;
  // (drawn right after the rink itself and before anything stands on it, so it never covers what is really there)
  m.under = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...LOOK, ...own }, defines: { MIRROR: 1 }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); return m;
}
export const UNDER = -1;   // renderOrder of the reflections (the rink itself: -2)

// geometry in a colour. k: 1 it is ice (takes the tint, frost and cracks), 0 it is dyed or made of something else
export function dye(g, color, k = 1) { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, c = new THREE.Color(color), C = new Float32Array(n * 3), K = new Float32Array(n); for (let i = 0; i < n; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; K[i] = k; } g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 1)); return g; }
export function weld(L) { const o = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['aC', 3], ['aK', 1]]) { const a = new Float32Array(L.reduce((n, g) => n + g.attributes[k].array.length, 0)); let i = 0; for (const g of L) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(a, w)); } return o; }
