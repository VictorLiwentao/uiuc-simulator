// Shop looks: deck artwork (canvas), and three small shader patches that make the looks move:
//   deck  - holographic foil, starfield, magma, neon grid, liquid chrome, aurora, glitter (one program, a mode uniform)
//   glow  - the board's pads and rails: breathe, heartbeat, split, chase, rainbow flow, flame, storm, beat
//   paint - the bike frame: metallic flake, pearl, two-tone fade, neon edges, gold leaf
// Each patch chains whatever onBeforeCompile the material already had and extends its program cache key with a fixed
// suffix, so switching looks only changes uniforms: no recompiles, one stable program per material kind.
import * as THREE from 'three';

const NOISE = /* glsl */`
float shH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float shH3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float shN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(shH(i), shH(i + vec2(1.0, 0.0)), f.x), mix(shH(i + vec2(0.0, 1.0)), shH(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
function chain(mat, key, patch) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); patch(sh); };
  mat.customProgramCacheKey = () => prevKey + '|' + key;
  mat.needsUpdate = true;
}

// ------------------------------------------------------------------------------------------- deck
export function patchDeck(mat) {
  if (mat.userData.deckU) return mat.userData.deckU;
  const u = { uDFx: { value: 0 }, uDT: { value: 0 }, uDSpd: { value: 0 }, uDA: { value: new THREE.Color() }, uDB: { value: new THREE.Color() }, uDC: { value: new THREE.Color() }, uDRM: { value: new THREE.Vector3(0.5, 0.5, 0) } };
  chain(mat, 'shop-deck2', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uDFx; uniform float uDT; uniform float uDSpd; uniform vec3 uDA; uniform vec3 uDB; uniform vec3 uDC; uniform vec3 uDRM;
${NOISE}`).replace('#include <lights_physical_fragment>', `
#ifdef USE_MAP
if (uDFx > 0.5) {
  vec2 dp = vec2(vMapUv.x * 1.62, (vMapUv.y - 0.5) * 1.22);
  vec3 dv = normalize(vViewPosition), dn = normalize(normal);
  float ndv = clamp(abs(dot(dn, dv)), 0.0, 1.0), fr = pow(1.0 - ndv, 3.0);
  roughnessFactor = mix(roughnessFactor, uDRM.x, uDRM.z);
  metalnessFactor = mix(metalnessFactor, uDRM.y, uDRM.z);
  int fx = int(uDFx + 0.5);
  if (fx == 1) {            // holographic foil: the hue follows the view angle and slides along the deck
    float h = ndv * 1.7 + dp.x * 0.8 + dp.y * 1.4 + dot(dn, vec3(0.5, 0.8, 0.3)) * 0.7 + uDT * 0.05;
    vec3 ir = 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)));
    diffuseColor.rgb *= ir * 1.3 + 0.12;
    totalEmissiveRadiance += ir * diffuseColor.rgb * 0.18;
  } else if (fx == 2) {     // deep field: two parallax star layers and a slow nebula, scrolling nose to tail
    vec2 g = dp + vec2(uDT * 0.05, 0.0);
    float n = shN(g * 3.0) * 0.6 + shN(g * 7.0 + 3.1) * 0.4;
    float neb = smoothstep(0.42, 0.95, n);
    vec3 col = mix(uDA, uDB, shN(g * 1.6 + 7.7));
    float st = 0.0;
    for (int l = 0; l < 2; l++) {
      float sc = l == 0 ? 24.0 : 52.0;
      vec2 q = (dp + vec2(uDT * (l == 0 ? 0.09 : 0.035), 0.0)) * sc, c = floor(q), f = fract(q) - 0.5;
      float h = shH(c + float(l) * 17.0); vec2 o = vec2(shH(c + 3.3), shH(c + 9.1)) - 0.5;
      st += step(0.8, h) * smoothstep(0.13, 0.0, length(f - o * 0.6)) * (0.55 + 0.45 * sin(uDT * 2.5 + h * 60.0));
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, uDC, 0.75);
    totalEmissiveRadiance += col * neb * 0.85 + vec3(st) * 2.4;
  } else if (fx == 3) {     // magma: crust drifting over glowing veins
    vec2 q = dp * 2.6; float t = uDT * 0.16;
    float n1 = shN(q + vec2(t, t * 0.4)), n2 = shN(q * 2.3 + vec2(-t * 1.3, t * 0.7) + n1 * 1.8);
    float vein = 1.0 - smoothstep(0.0, 0.075, abs(n2 - 0.5));
    float heat = clamp(max(vein, smoothstep(0.6, 0.84, n1)), 0.0, 1.0) * (0.78 + 0.22 * sin(uDT * 2.2 + n1 * 9.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, uDC, heat * 0.85);
    roughnessFactor = mix(roughnessFactor, 0.4, heat);
    totalEmissiveRadiance += mix(uDA, uDB, heat * heat) * heat * 2.8;
  } else if (fx == 4) {     // neon grid racing toward the tail, faster with speed
    vec2 q = dp * 7.0; q.x -= uDT * (0.7 + uDSpd * 4.0);
    vec2 f = abs(fract(q) - 0.5); float d = 0.5 - max(f.x, f.y);
    float line = smoothstep(0.07, 0.0, d), halo = exp(-d * 13.0) * 0.5;
    vec3 col = mix(uDA, uDB, 0.5 + 0.5 * sin(dp.x * 2.5 - uDT * 1.4));
    diffuseColor.rgb = mix(diffuseColor.rgb, uDC, 0.85);
    totalEmissiveRadiance += col * (line * 2.6 + halo);
  } else if (fx == 5) {     // liquid chrome: a slow ripple in the reflection
    normal = normalize(normal + vec3(sin(dp.x * 11.0 + uDT * 1.3) + 0.6 * sin(dp.y * 17.0 - uDT), 0.0, cos(dp.x * 7.0 - uDT * 0.9 + dp.y * 9.0)) * 0.06);
    dn = normalize(normal);
    vec3 rv = inverseTransformDirection(reflect(-dv, dn), viewMatrix);
    float hz = rv.y;   // a painted sky-and-ground reflection on top of the real one: the classic chrome look
    vec3 env = hz > 0.0 ? mix(vec3(0.95, 0.97, 1.0), vec3(0.12, 0.3, 0.75), smoothstep(0.0, 0.35, hz)) : mix(vec3(0.3, 0.26, 0.24), vec3(0.02), smoothstep(0.0, -0.25, hz));
    env += exp(-abs(hz) * 38.0) * 0.8;
    diffuseColor.rgb = mix(diffuseColor.rgb * 0.32, uDA * 0.5, fr * 0.5);
    totalEmissiveRadiance += env * uDB.r * 0.6;
  } else if (fx == 6) {     // aurora curtains
    vec3 col = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float yc = 0.11 * sin(dp.x * (1.3 + fi * 0.6) + uDT * (0.35 + fi * 0.1) + fi * 2.0) + (fi - 1.0) * 0.07;
      float band = exp(-pow((dp.y - yc) * (8.0 + fi * 3.0), 2.0));
      float rays = 0.5 + 0.5 * sin(dp.x * (22.0 + fi * 9.0) + uDT * (1.1 + fi * 0.3) + shN(dp * 4.0 + uDT * 0.2) * 4.0);
      col += mix(uDA, uDB, fi * 0.5) * band * (0.35 + 0.65 * rays);
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, uDC, 0.55);
    totalEmissiveRadiance += col * 1.5;
  } else if (fx == 7) {     // glitter: flakes that catch the light as the view changes
    vec2 c = floor(dp * 150.0);
    float h = shH(c + floor(dot(dv, vec3(9.0, 7.0, 5.0)) * 2.5 + dot(dn, vec3(4.0, 3.0, 6.0)) * 2.5) * 13.0);
    totalEmissiveRadiance += uDA * step(0.982, h) * (1.2 + 1.6 * fr);
  }
}
#endif
#include <lights_physical_fragment>`);
  });
  mat.userData.deckU = u;
  return u;
}

// ------------------------------------------------------------------------------------------- board glow
export function patchGlow(mat) {
  if (mat.userData.glowU) return mat.userData.glowU;
  const u = { uGM: { value: -1 }, uGT: { value: 0 }, uGA: { value: new THREE.Color() }, uGB: { value: new THREE.Color() } };
  chain(mat, 'shop-glow2', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlowP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGlowP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uGM; uniform float uGT; uniform vec3 uGA; uniform vec3 uGB; varying vec3 vGlowP;
${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
if (uGM > -0.5) {
  float gk = diffuse.r; vec3 gc = uGA; int gm = int(uGM + 0.5);
  float z = vGlowP.z, sx = vGlowP.x;
  if (gm == 1) gc *= 0.4 + 0.8 * pow(0.5 + 0.5 * sin(uGT * 3.0), 1.6);
  else if (gm == 2) { float b = fract(uGT * 1.1); gc *= 0.22 + 1.3 * exp(-b * 18.0) + 0.8 * exp(-max(b - 0.2, 0.0) * 18.0) * step(0.2, b); }
  else if (gm == 3) gc = mix(uGB, uGA, smoothstep(-0.004, 0.004, sx));
  else if (gm == 4) { float c = pow(0.5 + 0.5 * sin(z * 15.0 - uGT * 16.0), 10.0); gc = mix(uGB * 0.3, uGA * 1.7, c); }
  else if (gm == 5) { float h = fract(z * 0.8 - uGT * 0.45 + step(0.0, sx) * 0.12); gc = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0) * 1.15 + 0.05; }
  else if (gm == 6) { float n = shN(vec2(z * 7.0 - uGT * 6.0, sx * 9.0 + uGT * 3.0)); gc = mix(uGB, uGA, n) * (0.5 + n * (0.8 + 0.4 * sin(uGT * 23.0 + z * 9.0))); }
  else if (gm == 7) { float fl = step(0.84, shH(vec2(floor(uGT * 13.0), 1.7))); float cr = pow(shN(vec2(z * 18.0 + uGT * 37.0, sx * 30.0)), 3.0); gc = uGB * (0.3 + 0.5 * cr) + uGA * (fl * 2.4 + cr * 1.1); }
  else if (gm == 8) { float b = fract(uGT * 1.6); float beat = exp(-b * 6.0); gc = mix(uGB, uGA, beat) * (0.45 + 1.0 * beat); }
  diffuseColor.rgb = gc * gk;
}`);
  });
  mat.userData.glowU = u;
  return u;
}
// the same looks as one colour over time (for the beams, the floor glow and the light trails), written into out
const _hc = new THREE.Color();
export function glowSample(it, t, out) {
  const m = it.gm ?? 0, A = it.ca, B = it.cb || it.ca;
  if (m === 1) return out.copy(A).multiplyScalar(0.4 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * 3), 1.6));
  if (m === 2) { const b = (t * 1.1) % 1; return out.copy(A).multiplyScalar(0.3 + 1.2 * Math.exp(-b * 18) + (b > 0.2 ? 0.8 * Math.exp(-(b - 0.2) * 18) : 0)); }
  if (m === 3 || m === 4) return out.copy(A).lerp(B, 0.5);
  if (m === 5) return out.setHSL((-(t * 0.45) % 1 + 1) % 1, 0.95, 0.6);
  if (m === 6) return out.copy(B).lerp(A, 0.5 + 0.3 * Math.sin(t * 17) * Math.sin(t * 7.3));
  if (m === 7) { const f = ((Math.sin(Math.floor(t * 13) * 12.9898 + 1.7 * 78.233) * 43758.5453) % 1 + 1) % 1 > 0.84; return out.copy(B).multiplyScalar(0.5).lerp(_hc.copy(A).multiplyScalar(f ? 2.2 : 0.5), 0.5); }
  if (m === 8) { const b = (t * 1.6) % 1, beat = Math.exp(-b * 6); return out.copy(B).lerp(A, beat).multiplyScalar(0.5 + beat); }
  return out.copy(A);
}

// ------------------------------------------------------------------------------------------- bike paint
export function patchPaint(mat) {
  if (mat.userData.paintU) return mat.userData.paintU;
  if (!mat.isMeshStandardMaterial) return null;
  const u = { uPM: { value: 0 }, uPT: { value: 0 }, uPA: { value: new THREE.Color() }, uPB: { value: new THREE.Color() }, uPO: { value: new THREE.Vector3() }, uPF: { value: new THREE.Vector3(0, 0, 1) }, uPU: { value: new THREE.Vector3(0, 1, 0) } };
  chain(mat, 'shop-paint2', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec4 pw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    pw = instanceMatrix * pw;
  #endif
    vPW = (modelMatrix * pw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uPM; uniform float uPT; uniform vec3 uPA; uniform vec3 uPB; uniform vec3 uPO; uniform vec3 uPF; uniform vec3 uPU; varying vec3 vPW;
${NOISE}`).replace('#include <lights_physical_fragment>', `
if (uPM > 0.5) {
  int pm = int(uPM + 0.5);
  vec3 rel = vPW - uPO; float along = dot(rel, uPF), up = dot(rel, uPU), side = dot(rel, cross(uPF, uPU));
  vec3 dv = normalize(vViewPosition), dn = normalize(normal);
  float ndv = clamp(abs(dot(dn, dv)), 0.0, 1.0), fr = pow(1.0 - ndv, 2.5);
  if (pm == 3) diffuseColor.rgb = mix(uPA, uPB, smoothstep(-0.5, 0.5, along + (up - 0.6) * 0.35));
  if (pm == 1 || pm == 3) {             // metallic flake
    vec3 cell = floor(rel * 240.0); float h = shH3(cell), h2 = shH3(cell + floor(dv * 3.0 + dn * 2.0) * 7.0);
    roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.4, step(0.55, h));
    totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0), 0.6) * step(0.972, h2) * 1.3;
  } else if (pm == 2) {                 // pearl: a second colour and a thin rainbow at grazing angles
    vec3 ir = 0.5 + 0.5 * cos(6.2832 * (ndv * 1.3 + along * 0.7 + vec3(0.0, 0.33, 0.67)));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(uPB, ir, 0.45), clamp(fr * 1.1 + 0.08, 0.0, 1.0));
  } else if (pm == 4) {                 // neon edges: a lit silhouette and a pulse running down the frame
    float pulse = 0.78 + 0.22 * sin(uPT * 3.0);
    float run = pow(0.5 + 0.5 * sin(along * 8.0 - uPT * 7.0), 16.0);
    totalEmissiveRadiance += uPA * (pow(fr, 1.1) * 3.2 * pulse + run * 1.6 * (0.3 + fr));
  } else if (pm == 5) {                 // gold leaf: hand-laid squares, each a little different
    vec2 q = vec2(along + side * 0.7, up) * 24.0; vec2 c = floor(q + 0.15 * vec2(shN(q * 0.3), shN(q.yx * 0.3)));
    float h = shH(c);
    diffuseColor.rgb *= 0.82 + 0.32 * h;
    roughnessFactor = 0.16 + 0.32 * shH(c + 4.0);
    vec2 g = floor(rel.xz * 300.0 + rel.y * 170.0);
    totalEmissiveRadiance += uPA * step(0.985, shH(g + floor(dv.xy * 4.0) * 9.0)) * 1.6;
  }
}
#include <lights_physical_fragment>`);
  });
  mat.userData.paintU = u;
  return u;
}

// ------------------------------------------------------------------------------------------- deck artwork
// 1024 x 512 canvases laid out like the classic deck (u nose-to-tail across x, v around the cross-section). top() maps
// metres on the riding surface (x 0..1.62 tail to nose, y -0.23..0.23 across) onto it, so shapes keep their proportions.
const W = 1024, H = 512, SX = W / 1.62, SY = (H * 0.37) / 0.452;
function canvas() { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return [cv, cv.getContext('2d')]; }
function seeded(s) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function top(c, fn) { c.save(); c.setTransform(SX, 0, 0, SY, 0, H / 2); fn(c); c.restore(); }
function grit(c, rnd, a = 0.08, n = 9000) {
  for (let i = 0; i < n; i++) { c.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 2.2})`; c.fillRect(rnd() * W, H * (0.315 + rnd() * 0.37), 1.5, 1.5); }
}
function rails(c, col, belly) {
  c.fillStyle = belly; c.fillRect(0, 0, W, H * 0.155); c.fillRect(0, H * 0.845, W, H * 0.155);
  c.fillStyle = col; c.fillRect(0, H * 0.155, W, H * 0.16); c.fillRect(0, H * 0.685, W, H * 0.16);
}
function chevrons(c, col, lw = 0.012) {
  top(c, (c) => { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'miter'; for (const [x0, d] of [[1.45, 1], [0.17, -1]]) for (let k = 0; k < 2; k++) { const x = x0 + d * k * 0.05; c.beginPath(); c.moveTo(x, -0.07); c.lineTo(x + d * 0.05, 0); c.lineTo(x, 0.07); c.stroke(); } });
}
export const DECK_ART = {   // (exported: decks earned by semester add their artwork from shop.js)
  prairie(c, rnd) {   // Illinois from the air: a quilt of fields with crop rows and a winding creek
    rails(c, '#3d5a2a', '#2a3a1c'); c.fillStyle = '#6f8f3c'; c.fillRect(0, 0, W, H);
    const cols = ['#d9b54a', '#7fa040', '#5c7d2e', '#c89a3a', '#9fb85a', '#8a6a3a', '#e2c870', '#6a8a34'];
    top(c, (c) => {
      let x = -0.05;
      while (x < 1.7) {
        const w = 0.18 + rnd() * 0.22; let y = -0.3;
        while (y < 0.3) {
          const h = 0.1 + rnd() * 0.16, col = cols[(rnd() * cols.length) | 0];
          c.fillStyle = col; c.fillRect(x, y, w - 0.008, h - 0.008);
          c.save(); c.beginPath(); c.rect(x, y, w - 0.008, h - 0.008); c.clip();
          c.strokeStyle = 'rgba(40,30,10,0.22)'; c.lineWidth = 0.0035; const dir = rnd() < 0.5;
          for (let k = -0.4; k < 0.6; k += 0.014) { c.beginPath(); if (dir) { c.moveTo(x + k, y - 0.1); c.lineTo(x + k, y + 0.4); } else { c.moveTo(x - 0.1, y + k); c.lineTo(x + 0.5, y + k); } c.stroke(); }
          c.restore(); y += h;
        }
        x += w;
      }
      // the creek and a gravel road
      c.strokeStyle = '#5aa8d8'; c.lineWidth = 0.016; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, px = t * 1.62, py = Math.sin(t * 9) * 0.07 + Math.sin(t * 23) * 0.02; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
      c.strokeStyle = 'rgba(200,230,255,0.5)'; c.lineWidth = 0.004; c.stroke();
      c.strokeStyle = '#d8ccb0'; c.lineWidth = 0.008; c.beginPath(); c.moveTo(0.92, -0.3); c.lineTo(0.92, 0.3); c.stroke();
      // a red barn and a silo by the road
      c.fillStyle = '#b8321e'; c.fillRect(0.94, -0.12, 0.05, 0.035); c.fillStyle = '#e8e0d0'; c.beginPath(); c.arc(1.0, -0.06, 0.012, 0, 7); c.fill();
    });
    grit(c, rnd, 0.05);
  },
  altgeld(c, rnd) {   // sandstone with carved pointed arches along the deck
    c.fillStyle = '#b48a5e'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) { const k = rnd(); c.fillStyle = k < 0.33 ? 'rgba(120,80,45,0.16)' : k < 0.66 ? 'rgba(230,200,160,0.14)' : 'rgba(80,50,30,0.12)'; c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 2); }
    for (let y = 0; y < H; y += 6 + rnd() * 14) { c.fillStyle = `rgba(${rnd() < 0.5 ? '150,100,60' : '220,190,150'},0.12)`; c.fillRect(0, y, W, 2 + rnd() * 3); }
    rails(c, 'rgba(110,70,40,0.55)', 'rgba(90,60,40,0.6)');
    top(c, (c) => {
      const arch = (x, w, h) => { c.beginPath(); c.moveTo(x, 0.12); c.lineTo(x, 0.12 - h * 0.55); c.quadraticCurveTo(x, -0.13, x + w / 2, -0.15); c.quadraticCurveTo(x + w, -0.13, x + w, 0.12 - h * 0.55); c.lineTo(x + w, 0.12); };
      for (let i = 0; i < 9; i++) {
        const x = 0.16 + i * 0.145;
        c.lineWidth = 0.012; c.strokeStyle = 'rgba(70,40,20,0.55)'; arch(x, 0.11, 0.26); c.stroke();
        c.lineWidth = 0.004; c.strokeStyle = 'rgba(255,235,200,0.55)'; c.save(); c.translate(0.003, 0.004); arch(x, 0.11, 0.26); c.stroke(); c.restore();
        c.fillStyle = 'rgba(70,40,20,0.4)'; c.beginPath(); c.arc(x + 0.055, -0.06, 0.018, 0, 7); c.fill();
      }
      c.fillStyle = 'rgba(70,40,20,0.45)'; c.fillRect(0.12, 0.15, 1.38, 0.01); c.fillRect(0.12, -0.19, 1.38, 0.01);
    });
  },
  stripes(c, rnd) {   // a racing livery: cream body, twin orange stripes edged in navy, a roundel on the nose
    c.fillStyle = '#f2ead8'; c.fillRect(0, 0, W, H); rails(c, '#13294b', '#13294b');
    top(c, (c) => {
      for (const s of [-1, 1]) { c.fillStyle = '#13294b'; c.fillRect(0, s * 0.06 - 0.032, 1.62, 0.064); c.fillStyle = '#ff5f05'; c.fillRect(0, s * 0.06 - 0.024, 1.62, 0.048); }
      c.fillStyle = '#13294b'; c.beginPath(); c.moveTo(1.38, -0.3); c.lineTo(1.62, -0.3); c.lineTo(1.62, 0.3); c.lineTo(1.38, 0.3); c.lineTo(1.3, 0); c.closePath(); c.fill();
      c.fillStyle = '#f2ead8'; c.beginPath(); c.arc(1.5, 0, 0.055, 0, 7); c.fill(); c.fillStyle = '#ff5f05';
      c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.018 : 0.042, a = k / 10 * Math.PI * 2 - Math.PI / 2; c.lineTo(1.5 + Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
      c.fillStyle = '#13294b'; c.fillRect(0, -0.3, 0.1, 0.6);
    });
    grit(c, rnd, 0.04, 5000);
  },
  midnight(c, rnd) {  // 2x2 twill carbon fibre with cyan pinstripes
    c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H);
    const s = 12;
    for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) {
      const i = Math.floor(x / s), j = Math.floor(y / s), horiz = ((i + j) >> 1) % 2 === 0;
      const g = horiz ? c.createLinearGradient(x, y, x, y + s) : c.createLinearGradient(x, y, x + s, y);
      g.addColorStop(0, '#0c0f15'); g.addColorStop(0.5, horiz ? '#2a313d' : '#1a1f28'); g.addColorStop(1, '#0c0f15');
      c.fillStyle = g; c.fillRect(x + 0.5, y + 0.5, s - 1, s - 1);
    }
    top(c, (c) => { c.fillStyle = '#38d6ff'; for (const y of [-0.2, 0.2]) c.fillRect(0.05, y - 0.003, 1.52, 0.006); c.fillStyle = 'rgba(56,214,255,0.35)'; for (const y of [-0.188, 0.188]) c.fillRect(0.05, y - 0.0015, 1.52, 0.003); });
    chevrons(c, '#38d6ff', 0.01);
  },
  walnut(c, rnd) {    // walnut with maple and brass inlay
    c.fillStyle = '#5b3520'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) { const k = 0.5 + 0.5 * Math.sin(y * 0.09 + Math.sin(y * 0.013) * 6); c.fillStyle = `rgba(${k > 0.5 ? '120,72,40' : '40,22,12'},${0.18 + 0.2 * Math.abs(k - 0.5)})`; c.fillRect(0, y, W, 2); }
    for (let i = 0; i < 60; i++) { const y0 = rnd() * H, amp = 4 + rnd() * 12, fq = 0.004 + rnd() * 0.01; c.strokeStyle = `rgba(30,15,8,${0.15 + rnd() * 0.25})`; c.lineWidth = 0.8 + rnd() * 1.6; c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, y0 + Math.sin(x * fq + i) * amp); c.stroke(); }
    for (let i = 0; i < 8; i++) { const x = rnd() * W, y = H * (0.35 + rnd() * 0.3); c.strokeStyle = 'rgba(30,15,8,0.35)'; c.lineWidth = 1.2; for (let r = 3; r < 20; r += 3) { c.beginPath(); c.ellipse(x, y, r * 2.2, r * 0.7, 0, 0, 7); c.stroke(); } }
    top(c, (c) => {
      c.fillStyle = '#ead2a0'; for (const y of [-0.19, 0.19]) c.fillRect(0.04, y - 0.004, 1.54, 0.008);
      c.fillStyle = '#c9a050'; for (const y of [-0.172, 0.172]) c.fillRect(0.06, y - 0.002, 1.5, 0.004);
      for (let i = 0; i < 7; i++) { const x = 0.3 + i * 0.17; c.fillStyle = i % 2 ? '#c9a050' : '#ead2a0'; c.beginPath(); c.moveTo(x, -0.05); c.lineTo(x + 0.035, 0); c.lineTo(x, 0.05); c.lineTo(x - 0.035, 0); c.closePath(); c.fill(); c.fillStyle = '#2a160b'; c.beginPath(); c.arc(x, 0, 0.008, 0, 7); c.fill(); }
      c.strokeStyle = '#ead2a0'; c.lineWidth = 0.006; c.beginPath(); c.moveTo(0.3, 0); c.lineTo(1.32, 0); c.stroke();
    });
    grit(c, rnd, 0.04, 4000);
  },
  pixel(c, rnd) {     // 8-bit: a dithered dusk, pixel stars and a row of acorns
    const P = 16; const sky = ['#1a1040', '#2a1868', '#46208a', '#7a2a9a', '#c0408a', '#ff7a5a'];
    for (let y = 0; y < H; y += P) for (let x = 0; x < W; x += P) { const t = Math.abs(y + P / 2 - H / 2) / (H / 2), i = Math.min(sky.length - 1, Math.floor((1 - t) * sky.length + (((x / P + y / P) % 2) ? 0.35 : -0.15))); c.fillStyle = sky[Math.max(0, i)]; c.fillRect(x, y, P, P); }
    for (let i = 0; i < 70; i++) { c.fillStyle = rnd() < 0.7 ? '#fff6c8' : '#9fe8ff'; c.fillRect(Math.floor(rnd() * W / P) * P, Math.floor(rnd() * H / P) * P, P / 2, P / 2); }
    const acorn = ['..bbb..', '.bbbbb.', 'bbbbbbb', '.ooooo.', '.ooOoo.', '..ooo..', '...o...'];
    const pal = { b: '#7a4e26', o: '#f0a640', O: '#ffe08a' };
    for (let k = 0; k < 7; k++) { const x0 = 120 + k * 120, y0 = H / 2 - 3.5 * P; acorn.forEach((row, r) => [...row].forEach((ch, q) => { if (pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(x0 + q * P, y0 + r * P, P, P); } })); }
    c.fillStyle = '#0d0820'; c.fillRect(0, 0, W, P * 2); c.fillRect(0, H - P * 2, W, P * 2);
  },
  sunset(c, rnd) {    // golden hour: a banded sky and a striped sun over a tower skyline
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#2a1450'); g.addColorStop(0.35, '#a8306a'); g.addColorStop(0.7, '#ff7a3a'); g.addColorStop(1, '#ffc65a');
    c.fillStyle = g; c.fillRect(0, 0, W, H); rails(c, 'rgba(40,10,40,0.35)', '#2a1030');
    top(c, (c) => {
      const sg = c.createLinearGradient(1.18, -0.16, 1.18, 0.16); sg.addColorStop(0, '#fff2a0'); sg.addColorStop(1, '#ff5f05');
      c.fillStyle = sg; c.beginPath(); c.arc(1.18, 0, 0.17, 0, 7); c.fill();
      c.fillStyle = 'rgba(168,48,106,0.9)'; for (let k = 0; k < 6; k++) c.fillRect(1.0 + k * 0.045, -0.2, 0.012 + k * 0.003, 0.4);
      c.fillStyle = '#1c0c30'; c.beginPath(); c.moveTo(0, 0.3); let x = 0;
      while (x < 0.95) { const w = 0.05 + rnd() * 0.06, h = 0.04 + rnd() * 0.12; c.lineTo(x, -h + 0.15); c.lineTo(x + w, -h + 0.15); x += w; }
      c.lineTo(0.95, 0.3); c.closePath(); c.fill();
      c.fillRect(0.42, -0.11, 0.03, 0.3); c.beginPath(); c.moveTo(0.415, -0.11); c.lineTo(0.435, -0.17); c.lineTo(0.455, -0.11); c.fill();
    });
    grit(c, rnd, 0.05);
  },
  golden(c, rnd) {    // 24k gold, brushed, with engraved scrolls and a medallion
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#a87a22'); g.addColorStop(0.5, '#ffd87a'); g.addColorStop(1, '#a87a22'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y++) { c.fillStyle = `rgba(${rnd() < 0.5 ? '255,240,190' : '120,80,20'},${0.05 + rnd() * 0.08})`; c.fillRect(0, y, W, 1); }
    top(c, (c) => {
      c.strokeStyle = 'rgba(110,70,10,0.75)'; c.lineWidth = 0.004;
      for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const x = 0.12 + i * 0.145, y = s * 0.16; c.beginPath(); for (let k = 0; k <= 30; k++) { const a = k / 30 * Math.PI * 3, r = 0.035 * (1 - k / 34); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * s); } c.stroke(); c.beginPath(); c.moveTo(x + 0.035, y); c.quadraticCurveTo(x + 0.07, y - s * 0.04, x + 0.11, y); c.stroke(); }
      c.beginPath(); c.arc(0.81, 0, 0.09, 0, 7); c.stroke(); c.beginPath(); c.arc(0.81, 0, 0.078, 0, 7); c.stroke();
      c.fillStyle = 'rgba(110,70,10,0.6)'; c.beginPath(); c.moveTo(0.77, 0.005); c.bezierCurveTo(0.77, 0.04, 0.8, 0.06, 0.81, 0.065); c.bezierCurveTo(0.82, 0.06, 0.85, 0.04, 0.85, 0.005); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0.765, 0.005); c.quadraticCurveTo(0.765, -0.035, 0.81, -0.035); c.quadraticCurveTo(0.855, -0.035, 0.855, 0.005); c.closePath(); c.fill();
    });
  },
  holo(c, rnd) {      // silver foil with an embossed diffraction pattern (the shader adds the colour)
    c.fillStyle = '#d8dde6'; c.fillRect(0, 0, W, H);
    top(c, (c) => {
      c.lineWidth = 0.0025;
      for (let r = 0.02; r < 1.2; r += 0.018) { c.strokeStyle = `rgba(${r * 400 % 2 < 1 ? '255,255,255' : '120,130,150'},0.5)`; c.beginPath(); c.arc(0.81, 0, r, 0, 7); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 40; i++) { const x = rnd() * 1.62, y = (rnd() - 0.5) * 0.44, s = 0.006 + rnd() * 0.014; c.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? s * 0.3 : s, a = k / 8 * Math.PI * 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); }
    });
    rails(c, '#c8ccd6', '#b8bcc6');
  },
  chrome(c) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d8dde4'); g.addColorStop(0.5, '#f4f6f8'); g.addColorStop(1, '#d8dde4'); c.fillStyle = g; c.fillRect(0, 0, W, H); },
  grid(c) {           // the static grid (what other players see; the shader animates it)
    c.fillStyle = '#0a0620'; c.fillRect(0, 0, W, H);
    top(c, (c) => { c.strokeStyle = 'rgba(255,60,200,0.65)'; c.lineWidth = 0.005; for (let x = 0; x < 1.62; x += 1 / 7) { c.beginPath(); c.moveTo(x, -0.3); c.lineTo(x, 0.3); c.stroke(); } c.strokeStyle = 'rgba(60,220,255,0.65)'; for (let y = -0.28; y < 0.3; y += 1 / 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(1.62, y); c.stroke(); } });
  },
  lava(c, rnd) {      // basalt crust; the shader lights the veins
    c.fillStyle = '#1a1210'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 18000; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(70,50,40,0.25)' : 'rgba(0,0,0,0.35)'; c.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 3, 2 + rnd() * 3); }
    c.strokeStyle = 'rgba(255,90,20,0.55)'; c.lineWidth = 2; for (let i = 0; i < 30; i++) { let x = rnd() * W, y = rnd() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd() - 0.3) * 60; y += (rnd() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); }
  },
  galaxy(c, rnd) {    // deep field (static stars for other players; the shader adds the animated sky)
    c.fillStyle = '#05061a'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { const x = rnd() * W, y = H * (0.3 + rnd() * 0.4), r = 80 + rnd() * 160, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rnd() < 0.5 ? 'rgba(140,60,220,0.45)' : 'rgba(40,140,255,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`; const s = rnd() < 0.08 ? 2.5 : 1.2; c.fillRect(rnd() * W, rnd() * H, s, s); }
  },
  fairway(c, rnd) {   // mowed stripes, a white pin line and a basket on the nose
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#4f8f3e' : '#3f7a33'; c.fillRect(i * W / 16, 0, W / 16 + 1, H); }
    for (let i = 0; i < 12000; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(160,220,110,0.12)' : 'rgba(20,50,15,0.15)'; c.fillRect(rnd() * W, rnd() * H, 1, 3); }
    rails(c, '#f4ead8', '#2d4a2a');
    top(c, (c) => {
      c.strokeStyle = '#f4ead8'; c.lineWidth = 0.006; c.strokeRect(0.08, -0.19, 1.46, 0.38);
      const x = 1.38; c.strokeStyle = '#d8dde2'; c.lineWidth = 0.006; c.beginPath(); c.moveTo(x, 0.12); c.lineTo(x, -0.12); c.stroke();
      c.fillStyle = '#ffcf5a'; c.fillRect(x - 0.05, -0.12, 0.1, 0.02); c.fillRect(x - 0.045, 0.03, 0.09, 0.05);
      c.strokeStyle = 'rgba(220,225,230,0.9)'; c.lineWidth = 0.003; for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(x + k * 0.01, -0.1); c.quadraticCurveTo(x + k * 0.006, 0, x + k * 0.008, 0.03); c.stroke(); }
    });
  },
  pinto(c, rnd) {     // piebald fur: cream and chestnut patches with a soft grain
    c.fillStyle = '#f2ece0'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { const x = rnd() * W, y = rnd() * H, r = 40 + rnd() * 90; c.fillStyle = rnd() < 0.75 ? '#8a5a36' : '#5a3a22'; c.beginPath(); for (let k = 0; k <= 18; k++) { const a = k / 18 * Math.PI * 2, rr = r * (0.7 + 0.5 * rnd()); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6); } c.closePath(); c.fill(); }
    for (let i = 0; i < 26000; i++) { const x = rnd() * W, y = rnd() * H; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,250,240,0.2)' : 'rgba(60,35,20,0.16)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 + rnd() * 6, y + (rnd() - 0.5) * 3); c.stroke(); }
  },
  aurora(c, rnd) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060a1e'); g.addColorStop(0.5, '#0e1a3a'); g.addColorStop(1, '#060a1e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; c.fillRect(rnd() * W, rnd() * H, 1.5, 1.5); }
    for (let k = 0; k < 3; k++) { c.strokeStyle = k === 1 ? 'rgba(180,90,255,0.4)' : 'rgba(80,255,180,0.45)'; c.lineWidth = 26; c.beginPath(); for (let x = 0; x <= W; x += 16) c.lineTo(x, H / 2 + Math.sin(x * 0.006 + k * 2) * 50 + (k - 1) * 30); c.stroke(); }
  },
};
const _tex = {};
export function deckArt(id) {
  if (_tex[id]) return _tex[id];
  const draw = DECK_ART[id]; if (!draw) return null;
  const [cv, c] = canvas(); draw(c, seeded(7 + id.length * 31));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (id === 'pixel') t.magFilter = THREE.NearestFilter;
  t.userData.shared = true;
  return (_tex[id] = t);
}
