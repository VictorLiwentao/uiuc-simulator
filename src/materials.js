// Shared procedural materials. Everything is a MeshStandardMaterial patched with onBeforeCompile so it gets
// physically based sun + sky light, shadows and the shared horizon fog. No photo textures.
import * as THREE from 'three';
import { freeScratch } from './retire.js';
import { U, fogify } from './env.js';
import { GLSL_TEX, texUniforms } from './textures.js';
import { GLSL_ROOMS } from './rooms-glsl.js';
import { GLSL_BLK, GLSL_PANO, blkUniforms } from './block-tex.js';
import { initialQuality } from './quality.js';

// window interiors behind landmark glass: 2 furnished rooms and shops, 1 rooms, 0 none (Low)
let FQ = 2; try { const k = initialQuality().key; FQ = k === 'high' ? 2 : k === 'medium' ? 1 : 0; } catch (e) { /* keep high */ }
// the window-shader quality the landmark materials were compiled for (pack.js: aRoom is only read when FQ >= 1)
export const landmarkFQ = () => FQ;

export const GLSL_NOISE = `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float nz(vec2 p){ return texelFetch(uNoise, ivec2(mod(floor(p), 256.0)), 0).r; }
float nzs(vec2 p){ return texture2D(uNoise, p / 256.0).r; }
float fbm3(vec2 p){ return 0.5*nzs(p) + 0.3*nzs(p*2.13+17.0) + 0.2*nzs(p*4.37+41.0); }
`;

// Weather on surfaces: wet darkens and glosses, snow settles on up-facing surfaces. Needs GLSL_NOISE (nzs) first.
// up: world-normal y (1 = flat ground); cover: how much snow this surface keeps (plowed streets less).
export const GLSL_WEATHER = `
uniform float uSnow; uniform float uWet;
vec3 weatherSurface(vec3 c, inout float r, vec2 xz, float up, float cover) {
  float wet = uWet * mix(0.3, 1.0, clamp(up, 0.0, 1.0));
  c *= 1.0 - 0.42 * wet;
  r = min(r, mix(r, 0.2, wet * clamp(up, 0.0, 1.0) * 0.9));
  if (uSnow > 0.001) {
    float n = 0.6 * nzs(xz * 0.45) + 0.4 * nzs(xz * 3.1);
    float s = clamp((uSnow * cover * 1.35 - (1.0 - n) * 0.55) * 2.2, 0.0, 1.0) * smoothstep(0.45, 0.85, up);
    c = mix(c, vec3(0.80, 0.83, 0.88), s);
    r = mix(r, 0.8, s);
  }
  return c;
}`;

// Surface pattern in a 2D facade coordinate (u along the wall, y up), metres.
// kind: 0 brick, 1 ashlar stone, 2 smooth (concrete/stucco/metal), 3 lap siding
export const GLSL_SURFACE = GLSL_TEX + GLSL_BLK + `
// photo texture for a wall: the photo's grain and relief over the caller's own colour; the mortar keeps the photo's
// own grey. Sets gTexN (tangent-space normal: x along the wall, y up) for the caller to tilt its normal with.
vec3 gTexN = vec3(0.0, 0.0, 1.0);
vec3 photoWall(vec3 c, vec3 base, vec2 uv, float kind, float seed, inout float rough) {
  gTexN = vec3(0.0, 0.0, 1.0);
  if (uTexOn < 0.001 || kind > 2.5) return c;
#ifdef RICH
  if (gRich > 0.5 && (kind < 0.5 || kind > 1.5)) {
    bool bk = kind < 0.5; int B = bk ? (dot(base, vec3(0.333)) < 0.085 ? 1 : 0) : 4;
    vec3 q = blkC(uv, B), m = uBlkMean[B]; if (bk) base = mix(vec3(dot(base, vec3(0.42, 0.45, 0.13))) * 1.05, base, gTownW > 0.5 ? 0.52 : 0.9); vec4 nb = blkNR(uv, B);
    float soft = fbm3(uv * 0.23 + 3.0), run = nzs(vec2(uv.x * 1.7, uv.y * 0.09 + 5.0)), fine = nzs(uv * vec2(9.0, 1.1));
    vec3 w;
    if (bk) {
      w = mix(q * (dot(base, vec3(0.333)) / dot(m, vec3(0.333))), base * q / m, gTownW > 0.5 ? 0.55 : 0.92) * (0.74 + 0.5 * soft);
      float hi = max(q.r, max(q.g, q.b)), mo = 1.0 - smoothstep(0.3, 0.55, (hi - min(q.r, min(q.g, q.b))) / (hi + 1e-3)); w = mix(w, vec3(dot(q, vec3(0.333))) * vec3(1.0, 0.95, 0.87) * (B == 1 ? 1.4 : 0.95), mo * 0.9);   // mortar keeps its own grey
      w = mix(w, w * 0.8 + vec3(0.05, 0.046, 0.04), smoothstep(0.56, 0.75, fbm3(uv * 0.31 + 21.0)) * (gTownW > 0.5 ? 0.55 : 0.25));       // salts bleached out of the brick
      w *= gTownW > 0.5 ? 0.78 : 1.02; w = max(w, w.r * vec3(0.0, 0.42, 0.31));                                                                  // fired clay is never redder than this
    } else w = base * mix(vec3(1.0), q / m, 0.45) * mix(vec3(1.0), blkD(uv * 1.9, 2), 0.16) * (0.88 + 0.22 * soft);
    w *= 1.0 - (bk ? 0.3 : 0.26) * smoothstep(0.5, 0.82, run) * (0.55 + 0.6 * fine);                                 // rain runs
    w = mix(w, w * vec3(0.5, 0.47, 0.42), smoothstep(1.1, 0.0, uv.y + 0.9 * (soft - 0.5)) * 0.8);                     // splash and grime at the foot
    rough = bk ? 0.55 + 0.42 * nb.w : 0.6 + 0.35 * nb.w; gTexN = normalize(vec3(nb.xy * (bk ? 1.25 : 0.7), 1.0));
    return w;
  }
#endif
  int L = kind < 0.5 ? (base.g > base.r * 0.45 ? 3 : (fract(seed * 3.71) < 0.35 ? 1 : 0)) : kind < 1.5 ? 2 : 4;
  vec3 a = texAlb(uv, L), d = a / uTexMean[L];
  vec3 photo = base * d;
  if (L < 2 || L == 3) {
    float mx = max(a.r, max(a.g, a.b)), mn = min(a.r, min(a.g, a.b));
    float mort = 1.0 - smoothstep(0.18, 0.4, (mx - mn) / (mx + 1e-3));
    photo = mix(photo, vec3(dot(a, vec3(0.3, 0.55, 0.15))) * vec3(1.02, 1.0, 0.96) * 1.05, mort);
  }
  float k = uTexOn * (kind > 1.5 ? 0.7 : 1.0);
  vec4 nr = texNR(uv, L);
  rough = mix(rough, 0.5 + 0.5 * nr.w, k);
  gTexN = normalize(vec3(nr.xy * k * (kind > 1.5 ? 0.6 : 1.0), 1.0));
  return mix(c, photo, k);
}
vec3 surfacePattern(vec3 base, vec2 uv, float kind, float seed, out float rough) {
  rough = 0.9;
  float fw = max(fwidth(uv.y), fwidth(uv.x));
  vec3 c = base;
  float large = fbm3(uv * 0.35 + seed * 13.0);
  c *= 0.93 + 0.14 * large;                       // weathering patches
  if (kind < 0.5) {                                 // running-bond brick
    float ch = 0.0762, bl = 0.2032;
    float row = floor(uv.y / ch);
    float off = mod(row, 2.0) * 0.5 * bl;
    float bx = floor((uv.x + off) / bl);
    float fy = fract(uv.y / ch), fx = fract((uv.x + off) / bl);
    float fade = 1.0 - smoothstep(0.004, 0.02, fw);
    float var = nz(vec2(bx * 7.0 + seed * 31.0, row * 3.0));
    c *= mix(1.0, 0.86 + 0.26 * var, 0.75 * (1.0 - smoothstep(0.02, 0.12, fw)));
    float mortar = max(1.0 - smoothstep(0.08, 0.16, fy), 1.0 - smoothstep(0.03, 0.06, fx));
    c = mix(c, vec3(0.62, 0.58, 0.52) * 0.75, mortar * fade * 0.85);
  } else if (kind < 1.5) {                          // ashlar stone courses
    float ch = 0.42, bl = 0.9;
    float row = floor(uv.y / ch);
    float off = mod(row, 2.0) * 0.37 * bl;
    float bx = floor((uv.x + off) / bl);
    float fy = fract(uv.y / ch), fx = fract((uv.x + off) / bl);
    float fade = 1.0 - smoothstep(0.03, 0.08, fw);
    float var = nz(vec2(bx * 5.0 + seed * 17.0, row * 9.0));
    c *= mix(0.995, 0.95 + 0.09 * var, 1.0 - smoothstep(0.12, 0.4, fw));
    float joint = max(1.0 - smoothstep(0.015, 0.04, fy), 1.0 - smoothstep(0.008, 0.02, fx));
    c = mix(c, c * 0.72, joint * fade);
    rough = 0.82;
  } else if (kind < 2.5) {
    c *= 0.97 + 0.06 * nzs(uv * 3.0);
    rough = 0.8;
  } else {                                          // lap siding
    float fy = fract(uv.y / 0.16);
    float fade = 1.0 - smoothstep(0.02, 0.06, fw);
    c *= mix(1.0, 0.82 + 0.18 * smoothstep(0.0, 0.25, fy), fade);
    rough = 0.7;
  }
  return photoWall(c, base * (0.93 + 0.14 * large), uv, kind, seed, rough);
}
`;

// Who is in after dark. Landmark glass is sorted by where it stands (no per-building flag, so no extra materials or
// draw calls): evening-use buildings, open and full until late (the Illini Union, the Main Library, Grainger, Funk
// ACES, the ARC and CRCE), keep most of their windows lit and brighter, in a whiter light; lecture and office halls
// empty out from about half past eight, leaving a few offices and cleaners' floors lit by eleven. Everything else
// (halls of residence, houses, shops) keeps the ordinary evening mix. Boxes are world x0, z0, x1, z1 around each
// footprint (from the OSM outlines in world.json, a few metres of slack). The old Undergraduate Library is a fenced
// construction site now (construction-sites.js), so it is not on the busy list.
const box = (x0, z0, x1, z1) => new THREE.Vector4(x0, z0, x1, z1);
const BUSY = [
  box(-55, -284, 46, -170),     // Illini Union
  box(-218, 241, -87, 341),     // Main Library
  box(-24, -586, 82, -541),     // Grainger Engineering Library (24 hours in term)
  box(152, 475, 200, 524),      // Funk ACES Library
  box(-858, 668, -649, 785),    // Activities and Recreation Center
  box(395, 232, 496, 338),      // Campus Recreation Center East
];
const HALLS = [   // lecture and office districts, kept clear of the halls of residence, Greek houses and apartments
  box(-150, -300, 135, 440),    // the Main Quad, Wright to Mathews
  box(-150, -960, 290, -300),   // the engineering campus, Wright to Goodwin
  box(290, -520, 400, -380),    // Loomis and Seitz
  box(135, -300, 290, 30),      // the chemistry and life-science blocks, Mathews to Goodwin
  box(135, 210, 290, 440),      // Bevier, the IGB and the Observatory (south of the Nevada Street houses)
  box(-200, 440, 300, 660),     // the South Quad and the agriculture halls
  box(-480, 270, -150, 720),    // the Armory, BIF, Wohlers, Law, Education, Krannert Art Museum, Art and Design
  box(-290, -260, -150, -140),  // Swanlund and Turner Student Services (not the Hub tower on Daniel)
  box(290, -200, 660, 30),      // Krannert Center, Levis, Spurlock, the Alumni Center
  box(300, 60, 385, 140),       // the Music Building
];
// x: how late it is for the halls (0 before 20:30, 1 from 23:00 to 05:00, gone by 07:00); y: for the busy buildings
// (the Union and the ARC close around one, the libraries thin out: 0 until 00:30, 1 from 02:00 to 05:30)
U.uOcc = U.uOcc || { value: new THREE.Vector2() };
const ssH = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function setOccupancyHour(h) {
  const t = h < 12 ? h + 24 : h;   // 12:00 .. 36:00, so the night is one stretch
  U.uOcc.value.set(ssH(20.5, 23, t) - ssH(29, 31, t), ssH(24.5, 26, t) - ssH(29.5, 31, t));
}
const GLSL_OCC = `
uniform vec2 uOcc; uniform vec4 uBusyZ[${BUSY.length}]; uniform vec4 uHallZ[${HALLS.length}];
float inBox(vec4 b, vec2 p) { vec2 d = max(b.xy - p, p - b.zw); return step(max(d.x, d.y), 0.0); }
vec2 occupancy(vec2 p) {     // x: busy (evening-use) building, y: lecture or office hall
  float bz = 0.0, hz = 0.0;
  for (int i = 0; i < ${BUSY.length}; i++) bz = max(bz, inBox(uBusyZ[i], p));
  for (int i = 0; i < ${HALLS.length}; i++) hz = max(hz, inBox(uHallZ[i], p));
  return vec2(bz, hz * (1.0 - bz));
}`;

// A level roof, p metres along and across it, fw metres to the pixel: a membrane in sheets 3 m wide, each its own shade
// by a hair, taped seams between them and (staggered) across, and a broad, faint tide of dust. The seams are laid on by
// the share of the pixel they cover, so they thin out and sink into the roof from the air instead of breaking up.
// sunCap: nothing on a roof stays paper white out of doors; a pale one is held back, or the sun makes it glow.
export const GLSL_ROOF = `
float lineOf(float d, float h, float w) { return clamp((h - d) / w + 0.5, 0.0, 1.0) - clamp((-h - d) / w + 0.5, 0.0, 1.0); }
float membrane(vec2 p, float fw) {
  float row = floor(p.y / 3.05), h = hash12(vec2(row, 4.7)); fw = max(fw, 1e-4);
  float a = abs(fract(p.y / 3.05 + 0.5) - 0.5) * 3.05, b = abs(fract(p.x / 15.2 + h) - 0.5) * 15.2;
  return (1.0 + 0.05 * (h - 0.5) * (1.0 - smoothstep(0.5, 2.0, fw))) * (1.0 + 0.1 * max(lineOf(a, 0.06, fw), lineOf(b, 0.06, fw)))
    * (0.94 + 0.12 * fbm3(p * 0.06 + 7.0));
}
float sunCap(vec3 c) { float l = dot(c, vec3(0.3, 0.6, 0.1)); return l > 0.4 ? (0.4 + (l - 0.4) * 0.35) / l : 1.0; }`;

// Kind 6, slates and tiles: courses every 20 cm of height, a tone for each slate. Both give way to their average before
// they are finer than two pixels: at full strength they beat against the pixels in curved zebra bands on every far roof.
// So do the courses where a roof levels out (a vault, a dome's top) and each would be metres wide; a level one is a membrane.
const GLSL_SLATES = `
float slates(vec2 p) {
  vec2 d = fwidth(p); float fw = max(d.x, d.y), n = length(normalize(vLN).xz);
  float course = (1.0 - smoothstep(0.15, 0.45, fwidth(vLW.y) * 5.0)) * smoothstep(0.1, 0.16, n);
  float r = fract(vLW.y * 5.0 + nz(p * vec2(4.0, 1.0)) * 0.3), flat_ = 1.0 - smoothstep(0.02, 0.1, n);
  float s = mix(0.979, 0.86 + 0.14 * smoothstep(0.0, 0.3, r), course) * mix(0.98, 0.92 + 0.12 * nz(p * 6.0), 1.0 - smoothstep(0.05, 0.15, fw))
    * (0.97 + 0.06 * nzs(p * 0.9));
  return flat_ > 0.0 ? mix(s, 0.96 * membrane(p, fw), flat_) : s;
}`;

// Standing seams (opts.seams: { pitch, w, colour, arc }): ribs w wide every pitch metres, straight down each sloping face,
// painted rather than built. As geometry a rib is thinner than a pixel from 40 m on and breaks into dots; here its two
// flanks tilt the light by the share of the pixel they cover, so the roof goes over into plain metal.
// arc: (centre x, z, radius): a range on a curve, whose seams fan out from the centre.
const GLSL_SEAMS = `
uniform vec4 uSeam; uniform vec3 uSeamC, uSeamA; vec3 gRib = vec3(0.0);
vec3 seams(vec3 c, vec3 n, vec3 p) {
  if (n.y < 0.3 || n.y > 0.997) return c;
  vec2 h = normalize(n.xz), t = vec2(-h.y, h.x), q = p.xz - uSeamA.xy; float r = length(q), u = dot(p.xz, t);
  if (uSeamA.z > 0.0 && abs(r - uSeamA.z) < 15.0 && abs(dot(q, t)) < 0.02 * r) { u = atan(q.x, q.y) * uSeamA.z; t = vec2(q.y, -q.x) / r; }
  float d = (fract(u / uSeam.x) - 0.5) * uSeam.x, w = max(length(vec2(dFdx(dot(p.xz, t)), dFdy(dot(p.xz, t)))), 1e-4), k = 0.25 * uSeam.y;
  float a = lineOf(abs(d + k), k, w), b = lineOf(abs(d - k), k, w);
  gRib = vec3(t.x, 0.0, t.y) * (b - a) * 0.9;
  return mix(c, uSeamC, a + b);
}`;

const cache = new Map();

// A world-space procedural material for hand-built landmark parts.
// opts: { color, kind (0 brick,1 stone,2 smooth,3 siding,4 glass,5 metal,6 roof tiles/slate), top (gradient top colour),
//         y0, y1 (gradient range), rough, metal, shops (glass: ground-floor windows are shops, furnished by trade) }. Glass (kind 4) lights its windows after dark by itself: see tagWindows below.
// Landmark kind 7: rock-faced (rusticated) ashlar, as on Richardsonian sandstone and rough limestone bases.
// Alternating tall and short courses, blocks of varying length, strong block-to-block colour variation between
// greyer and warmer stones, a lighter pitched crown on each block darkening toward deep joints.
const GLSL_ROCK = `
vec3 rockFaced(vec3 base, vec2 uv) {
  float fw = max(fwidth(uv.y), fwidth(uv.x));
  float k = floor(uv.y / 0.78), fyc = uv.y - k * 0.78;
  float tall = step(fyc, 0.48);
  float row = k * 2.0 + 1.0 - tall;
  float ch = mix(0.30, 0.48, tall);
  float fy = tall > 0.5 ? fyc / 0.48 : (fyc - 0.48) / 0.30;
  float bl = mix(0.65, 1.2, hash12(vec2(row, 3.7)));
  float off = hash12(vec2(row, 9.1)) * bl;
  float bx = floor((uv.x + off) / bl), fx = fract((uv.x + off) / bl);
  float v1 = hash12(vec2(bx, row) + 0.37), v2 = hash12(vec2(bx * 1.7, row * 2.3) + 5.1);
  float fade = 1.0 - smoothstep(0.03, 0.1, fw);
  float far = 1.0 - smoothstep(0.1, 0.35, fw);            // (no tone per block once a block is about a pixel)
  vec3 c = base * mix(1.0, 0.8 + 0.38 * v1, (0.4 + 0.6 * fade) * far);
  c = mix(c, c * vec3(1.08, 0.99, 0.86), mix(0.5, v2, far) * 0.8);
  float e = min(min(fx, 1.0 - fx) * bl, min(fy, 1.0 - fy) * ch);
  c *= mix(1.0, 0.8 + 0.2 * smoothstep(0.0, 0.11, e), fade);
  c *= mix(1.0, 0.84 + 0.26 * nzs(uv * 11.0 + v1 * 57.0), fade);
  c = mix(c, base * 0.5, (1.0 - smoothstep(0.012, 0.032, e)) * fade);
  return c * (0.92 + 0.16 * fbm3(uv * 0.33));
}`;

export function landmarkMaterial(opts = {}) {
  const key = JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const kind = opts.kind ?? 2;
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opts.color ?? '#b0a898'),
    roughness: opts.rough ?? (kind === 4 ? 0.06 : kind === 5 ? 0.45 : 0.88),
    metalness: opts.metal ?? (kind === 4 ? 0.55 : kind === 5 ? 0.85 : 0.0),
    side: opts.side ?? THREE.FrontSide,
    vertexColors: !!opts.vertexColors,
  });
  const sm = opts.seams;
  const top = new THREE.Color(opts.top ?? opts.color ?? '#b0a898');
  fogify(m, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uNight = U.uNight;
    shader.uniforms.uTop = { value: top };
    shader.uniforms.uGY = { value: new THREE.Vector2(opts.y0 ?? 0, opts.y1 ?? 20) };
    if (sm) { shader.uniforms.uSeam = { value: new THREE.Vector4(sm.pitch, sm.w ?? 0.08, 0, 0) }; shader.uniforms.uSeamC = { value: new THREE.Color(sm.colour) }; shader.uniforms.uSeamA = { value: new THREE.Vector3(...(sm.arc || [0, 0, 0])) }; }
    shader.uniforms.uKind = { value: kind }; shader.uniforms.uBSun = U.uSunDir; texUniforms(shader); blkUniforms(shader);
    shader.uniforms.uOcc = U.uOcc; shader.uniforms.uBusyZ = { value: BUSY }; shader.uniforms.uHallZ = { value: HALLS };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLW; varying vec3 vLN; attribute vec3 aWin; attribute vec4 aRoom; varying vec3 vWin; varying vec4 vRoom;')
      // a 4-component vertex colour holds the square root of each channel (pack.js packColors): square it back
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\n  vColor.rgb *= color.rgb;\n#endif')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 lwp = vec4(transformed, 1.0);
        vWin = aWin;
        vec4 rc = vec4(aRoom.x, aRoom.z, aRoom.y, 1.0);   // the window's foot centre (x, y0, z) in object space
        #ifdef USE_INSTANCING
          lwp = instanceMatrix * lwp; rc = instanceMatrix * rc;
          if (aWin.x > 0.0) vWin.x = 0.001 + 0.998 * fract(aWin.x + dot(instanceMatrix[3].xz, vec2(0.0137, 0.0291)));
        #endif
        rc = modelMatrix * rc;
        vRoom = vec4(rc.xyz, rc.y + aRoom.w - aRoom.z);    // world foot centre, world head height
        vLW = (modelMatrix * lwp).xyz; vLN = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        #define FQ ${FQ}
        #define SHOPS ${opts.shops ? 1 : 0}
        uniform sampler2D uNoise; uniform float uNight; uniform vec3 uTop; uniform vec2 uGY; uniform float uKind; uniform vec3 uBSun;
        varying vec3 vLW; varying vec3 vLN; varying vec3 vWin; varying vec4 vRoom;
        ${GLSL_NOISE}
        ${GLSL_ROOMS}
        ${GLSL_SURFACE}
        ${GLSL_PANO}
        ${GLSL_ROCK}
        ${GLSL_ROOF}
        ${sm ? GLSL_SEAMS : ''}
        ${GLSL_SLATES}
        ${GLSL_OCC}
        ${GLSL_WEATHER}`)
      .replace('#include <map_fragment>', `
        vec3 an = abs(normalize(vLN));
        vec2 fuv = an.x > an.z ? vec2(vLW.z, vLW.y) : vec2(vLW.x, vLW.y);
        if (an.y > 0.8) fuv = vLW.xz;
        float gt = smoothstep(uGY.x, uGY.y, vLW.y);
        vec3 baseC = mix(diffuseColor.rgb, uTop, gt);
        float pr = 0.9, gGlass = 0.0, gRichK = 0.085;
        #ifndef RICH
          const float gRich = 0.0; const bool gTown = false;
        #endif
        #ifdef RICH
          gRich = richAt(vLW.xz) * uBlkOn; bool gTown = gRich > 0.5 && richTown(vLW.xz); gTownW = gTown ? 1.0 : 0.0;
        #endif
        if (uKind < 3.5) baseC = surfacePattern(baseC, fuv, uKind, 0.0, pr);
        else if (uKind > 6.5) baseC = rockFaced(baseC, fuv);
        else if (uKind > 5.5) baseC *= slates(fuv);
        else if (uKind > 4.5) baseC *= 0.9 + 0.15 * fbm3(fuv * 0.8);
        if (an.y < 0.8) baseC *= mix(0.74, 1.0, smoothstep(0.0, 1.6, vLW.y)); // contact shading at the wall base
        float wR = roughness, wM = metalness;
        if (uKind > 4.5 && uKind < 5.5 && vLW.y > 3.0) { float up = smoothstep(0.3, 0.6, vLN.y); wR = mix(wR, max(wR, 0.7), up); wM *= 1.0 - 0.7 * up; }   // roof metal is painted and weathered: no mirror for the sun
        baseC = weatherSurface(baseC, wR, vLW.xz, normalize(vLN).y, uKind > 3.5 && uKind < 4.5 ? 0.5 : 1.0);
        diffuseColor.rgb = baseC;
        vec3 wGlow = vec3(0.0);
        vec2 occ = vec2(0.0); float lateH = 0.0, lateB = 0.0, lobby = 0.0;
        if (uKind > 3.5 && uKind < 4.5 && vWin.x > -0.5 && an.y < 0.6) {
          occ = occupancy(vLW.xz); lateH = uOcc.x * occ.y; lateB = uOcc.y * occ.x;
          #ifdef USE_FOG
          if (uLampK > 0.0 && vLW.y < 7.0) {   // behind an entrance (its light hangs lower than any street lamp's: lamps.js) the lobby's lights stay on
            vec2 lq = ((FQ >= 1 && vWin.x > 0.0005 ? vRoom.xz : vLW.xz) - uLampWin.xy) * uLampWin.z;   // (Low has no aRoom)
            vec4 lm = textureLod(uLampMap, lq + 0.5, 0.0);
            lobby = step(max(abs(lq.x), abs(lq.y)), 0.49) * uLampK * smoothstep(0.7, 1.3, lm.r) * (1.0 - smoothstep(3.15, 3.6, lm.g / max(lm.r, 1e-3)));
          }
          #endif
        }
        if (uKind > 3.5 && uKind < 4.5 && uNight > 0.02 && vWin.x > -0.5 && an.y < 0.6) {   // windows lit after dark
          float wid = vWin.x, wy = vWin.y;
          #if FQ < 1
          vec3 wN = normalize(vec3(vLN.x, 0.0, vLN.z) + 1e-5), wT = vec3(-wN.z, 0.0, wN.x);
          float ws = dot(vLW.xz, wT.xz); vec4 bx = vec4(0.0, 0.95 + 1.45 * wy, 1e3, 2.9);   // the plain room below: across, up, half its width (a single window: no side walls), its height
          if (wid < 0.0005) {          // a big glass wall: bays and floors on the grid the other settings use
            float f = floor(vLW.y / 3.9); bx = vec4((fract(ws / 3.6) - 0.5) * 3.6, vLW.y - f * 3.9, 1.8, 3.15);
            wid = 0.001 + 0.998 * hash12(vec2(floor(ws / 3.6), f) * vec2(1.0, 3.71) + floor(dot(vLW.xz, wN.xz)) * vec2(7.13, 3.71));
            wy = fract(vLW.y / 3.9);
          }
          #else
          if (wid < 0.0005) {          // a big glass wall: lit room by room, one bay and floor at a time
            vec2 nh = normalize(vLN.xz + 1e-5);
            wid = 0.001 + 0.998 * hash12(vec2(floor(fuv.x / 3.2), floor(vLW.y / 3.9)) + floor(dot(vLW.xz, nh)) * vec2(7.13, 3.71));
            wy = fract(vLW.y / 3.9);
          }
          #endif
          float h1 = hash12(vec2(wid * 91.7, 3.1)), h2 = hash12(vec2(wid * 37.1, 8.2)), h3 = hash12(vec2(wid * 13.7, 1.9)), h4 = hash12(vec2(wid * 7.3, 5.5));
          float t0 = 0.1 + 0.55 * h2;   // lights come on one by one through dusk
          float pOn = mix(mix(0.45, 0.12, lateH), mix(0.88, 0.5, lateB), occ.x);   // the share of rooms in use (see BUSY)
          float on = max(step(h1, pOn), step(0.5, lobby)) * smoothstep(t0, t0 + 0.12, uNight);
          if (on > 0.0) {
            vec3 lc = h3 < 0.55 ? vec3(1.0, 0.64, 0.34) : h3 < 0.85 ? vec3(1.0, 0.78, 0.52) : vec3(0.7, 0.78, 0.9);
            float b = (0.5 + 0.5 * h4) * (0.55 + 0.55 * wy);                 // as bright as the city's windows, more so toward the ceiling
            if (fract(h3 * 5.3) < 0.35 && wy > 0.88 - 0.55 * fract(h4 * 7.7)) { b *= 0.42; lc *= vec3(1.0, 0.86, 0.7); } // a blind drawn part way
            lc = mix(lc, vec3(1.0, 0.9, 0.76), 0.65 * occ.x); b = mix(b, 0.75 + 0.35 * wy, 0.6 * occ.x) * (1.0 + 0.75 * occ.x);   // study rooms and gyms: even, whiter, brighter
            #if FQ < 1
            // the least a room can be (phones): ceiling with a lamp panel, floor and bare walls. Flat patches of light
            // that stopped in the middle of a pane looked like card behind the glass.
            vec3 dw = normalize((-vViewPosition) * mat3(viewMatrix)), dl = vec3(dot(dw, wT), dw.y, max(-dot(dw, wN), 0.02));
            dl.x = abs(dl.x) < 1e-3 ? 1e-3 : dl.x; dl.y = abs(dl.y) < 1e-3 ? 1e-3 : dl.y;
            float D = 4.5 + 2.0 * h2, tz = D / dl.z, tx = (sign(dl.x) * bx.z - bx.x) / dl.x, ty = ((dl.y > 0.0 ? bx.w : 0.0) - bx.y) / dl.y, rt = min(tz, min(tx, ty));
            vec3 rp = vec3(bx.xy, 0.0) + dl * rt; float up = rp.y / bx.w, room;
            if (rt == ty) room = dl.y > 0.0 ? 0.95 + 1.6 * smoothstep(0.75, 0.6, abs(fract(rp.x / 3.6 + 0.5) - 0.5) * 3.6) * smoothstep(0.34, 0.24, abs(rp.z - D * 0.45)) : 0.3;
            else {
              room = (rt == tx ? 0.6 : 0.78) * (0.42 + 0.66 * up);
              float k = rt == tx ? rp.z : rp.x, seat = hash12(vec2(floor(k / 0.85), wid * 53.0));   // desks, shelves and cupboards along the walls, as shapes
              room *= rp.y < (seat < 0.3 ? 0.0 : seat < 0.75 ? 0.8 : 1.15 + seat) ? 0.42 : 1.0;
            }
            if (bx.y > bx.w) room = 0.06;                                    // the floor slab between two storeys
            wGlow = lc * (b / (0.55 + 0.55 * wy)) * on * room * 0.8;
            #else
            wGlow = lc * b * on * (0.82 + 0.36 * nzs(fuv * 2.3 + wid * 97.0)) * 0.85;
            #endif
            wGlow /= 1.0 + 0.4 * max(wGlow.r, max(wGlow.g, wGlow.b));   // bright, not burnt out
          }
        }
        #if FQ >= 1
        // close up, a room (or shop) behind the glass by day and night: the same interior mapping as the city's facades
        float glR = diffuseColor.r;      // the glass colour (vertex colours are applied after this chunk): blinds and panels are light
        #ifdef USE_COLOR
          glR *= vColor.r;
        #endif
        #ifdef RICH
        if (gRich > 0.5 && uKind > 3.5 && uKind < 4.5 && vWin.x > 0.0005 && an.y < 0.6 && glR >= 0.1 && glR < 0.6) {      // a drawn blind behind the pane
          vec3 N = normalize(vec3(vLN.x, 0.0, vLN.z) + 1e-5), dw = normalize((-vViewPosition) * mat3(viewMatrix));
          float sl = 1.0 - smoothstep(0.012, 0.03, fwidth(vLW.y)), f = fract(vLW.y / 0.055), low = step(vWin.y, 0.45 * fract(vWin.x * 71.0));   // (some stop short of the sill)
          diffuseColor.rgb *= mix(0.62, 0.34 + 0.42 * f, sl) * mix(1.0, 0.12, low); wM = 0.0; wR = 0.5;
          if (uBlkCubeP.w > 0.5) { float c = max(-dot(dw, N), 0.0); wGlow += 2.0 * blkReflect(vLW, dw, N, floor(dot(vLW.xz, vec2(-N.z, N.x)) / 1.7) + 7.0) * (0.07 + 0.93 * pow(1.0 - c, 5.0)); }
        }
        #endif
        if (uKind > 3.5 && uKind < 4.5 && vWin.x > -0.5 && an.y < 0.6 && glR < 0.1) {
          float nearK = 1.0 - smoothstep(50.0, 85.0, length(vViewPosition));
          vec3 N = normalize(vec3(vLN.x, 0.0, vLN.z) + 1e-5), T = vec3(-N.z, 0.0, N.x);
          vec3 dw = normalize((-vViewPosition) * mat3(viewMatrix));
          vec3 dl = vec3(dot(dw, T), dw.y, -dot(dw, N));
          if (nearK > 0.0 && dl.z > 0.01) {
            float ox, oy, hw, H, rid; bool shop;
            if (vWin.x > 0.0005) {                 // one window: a room behind it, its floor a sill's height below
              float wb = vRoom.y, wt = vRoom.w;
              shop = (SHOPS > 0 || gTown) && wb < 0.75 && wt - wb > 2.2;   // storefronts only where the module says so (lobbies elsewhere)
              float fl = shop ? min(wb, 0.1) : wb - 0.85;
              hw = max(vWin.z + 0.45, 1.5); ox = dot(vLW - vRoom.xyz, T); oy = vLW.y - fl;
              H = shop || wb < 0.75 ? max(3.3, wt - fl + 0.35) : max(2.85, wt - fl + 0.2);
              rid = floor(vWin.x * 9973.0);
            } else {                               // a glass wall: bays and floors on a grid
              float s = dot(vLW.xz, T.xz), f = floor(vLW.y / 3.9);
              shop = (SHOPS > 0 || gTown) && f < 0.5; hw = 1.8; ox = (fract(s / 3.6) - 0.5) * 3.6; oy = vLW.y - f * 3.9; H = shop ? 3.4 : 3.1;
              rid = floor(hash12(vec2(floor(s / 3.6), f) + floor(dot(vLW.xz, N.xz)) * 0.37) * 9973.0);
            }
            vec3 h3 = hash32(vec2(rid * 0.731, 7.0));
            float rk = shop ? 2.0 : (h3.x < 0.78 ? 0.0 : 1.0), sc = floor(hash12(vec2(rid, 2.0)) * 7.99);
            float D = shop ? 7.0 + 3.0 * h3.y : 4.5 + 2.0 * h3.y;
            float dayL = (1.0 - uNight) * 0.17 * (0.45 + 0.55 * sat(uBSun.y * 4.0));
            float litP = shop ? (h3.z < 0.12 ? 0.0 : 0.95) : rk > 0.5 ? mix(0.05, 0.6, uNight) : mix(0.55, 0.35, uNight);
            if (!shop) litP = mix(mix(litP, 0.1, lateH), mix(0.92, 0.6, lateB), occ.x * uNight);
            float lit = max(step(1.0 - litP, hash12(vec2(rid * 91.7, 3.3))), step(0.5, lobby));
            bool warmShop = sc < 1.5 || sc > 2.5 && sc < 3.5 || sc > 6.5;
            vec3 shopLamp = warmShop ? vec3(1.0, 0.7, 0.4) * (sc > 2.5 && sc < 3.5 ? 0.8 : 1.1) : vec3(1.0, 0.95, 0.88) * 1.25;
            vec3 lamp = (rk > 0.5 && rk < 1.5 ? mix(vec3(1.0, 0.58, 0.28), vec3(1.0, 0.76, 0.5), h3.y) : shop ? shopLamp : mix(vec3(0.82, 0.9, 1.0), vec3(1.0, 0.9, 0.76), h3.y))
                      * mix(shop ? 0.4 : 0.14, 1.6, uNight) * (0.8 + 0.4 * h3.z) * (1.0 + 0.55 * occ.x * uNight);
            vec3 ins;
            #ifdef RICH
            if (gRich > 0.5) {                     // a photographed room; a shop's runs on behind its neighbouring bays (on campus: the hall's own)
              if (gTown) {
              float rec = -1.0; if (shop) { float s = dot(vLW.xz, T.xz) / 13.0, f = floor(s); rec = shopAt(vLW, T, ox, hw); if (rec < 0.0) { hw = 6.5; ox = (s - f - 0.5) * 13.0; rid = f + 40.0 * floor(dot(vLW.xz, N.xz) / 9.0); } D = 10.0; H = max(H, 4.6); }
              ins = panoRoom(vec3(ox, oy, 0.0), dl, hw, H, D, rid, shop, rec) * (shop ? mix(0.78, 1.4, uNight) : mix(0.36, 0.05 + 1.35 * lit, uNight)) * mix(vec3(1.0), vec3(1.12, 0.96, 0.78), uNight);
              } else ins = roomColor(vec3(ox, oy, 0.0), dl, hw, H, D, rid, rk, lit, lamp, dayL, sc);
              if (gTown && !shop && vWin.x > 0.0005) {      // curtains or a blind upstairs
                float ch = h3.x, wh = max(vWin.z, 0.4), side = wh * (0.12 + 0.5 * h3.y * h3.y);
                vec3 cc = (h3.z < 0.5 ? vec3(0.7, 0.66, 0.57) : h3.z < 0.75 ? vec3(0.56, 0.58, 0.6) : vec3(0.42, 0.3, 0.22)) * mix(0.3, 0.12 + 0.7 * lit, uNight);
                if (ch < 0.5 && abs(ox) > wh - side) ins = cc * (0.72 + 0.28 * sin(ox * 46.0 + 3.0 * nzs(vec2(ox * 9.0, oy))));
                else if (ch > 0.72 && vWin.y > 1.0 - 0.8 * fract(ch * 9.0)) ins = cc * (0.8 + 0.2 * smoothstep(0.1, 0.3, fract(oy / 0.05)));
              }
              gRichK = uBlkCubeP.w > 0.5 ? 0.0 : 0.085; gGlass = nearK; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), nearK); wR = mix(wR, 0.05, nearK); wM *= 1.0 - nearK;
              if (uBlkCubeP.w > 0.5) { float fr = 0.075 + 0.925 * pow(1.0 - dl.z, 5.0); ins = ins * (1.0 - fr) + 2.0 * blkReflect(vLW, dw, N, floor(dot(vLW.xz, T.xz) / 1.7) + floor(vLW.y / 2.7) * 31.0) * (fr + 0.03) / mix(1.0, 0.72, uNight); }
            } else
            #endif
            ins = roomColor(vec3(ox, oy, 0.0), dl, hw, H, D, rid, rk, lit, lamp, dayL, sc);
            wGlow = mix(wGlow, ins * (vWin.x > 0.0005 ? 1.0 : 0.7) * mix(0.5, 0.36, uNight), nearK);   // by day the street outshines any room; at night keep shops from blowing out
          }
        }
        #endif`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n        if (vLN.y > 0.3 && vLW.y > 3.0) diffuseColor.rgb *= mix(1.0, sunCap(diffuseColor.rgb), smoothstep(0.3, 0.6, vLN.y));' + (sm ? '\n        diffuseColor.rgb = seams(diffuseColor.rgb, normalize(vLN), vLW);' : ''))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = wM;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n        material.specularColor = mix(material.specularColor, vec3(gRichK), gGlass);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${sm ? 'normal = normalize(normal + mat3(viewMatrix) * gRib);' : ''}
        if (gTexN.z < 0.9999) {     // photo relief: tangent along the facade coordinate, bitangent up (or z on flat tops)
          vec3 N0 = normalize(vLN);
          vec3 T = an.y > 0.8 ? vec3(1.0, 0.0, 0.0) : an.x > an.z ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
          vec3 B = an.y > 0.8 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
          T = normalize(T - N0 * dot(N0, T)); B = normalize(B - N0 * dot(N0, B) - T * dot(T, B));
          normal = normalize(normal + mat3(viewMatrix) * (T * gTexN.x + B * gTexN.y));
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += wGlow * (0.96 - 0.96 * pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 5.0));`);
  });
  if (sm) { const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + ':seams'; }
  m.defaultAttributeValues = { aWin: [-1, 0, 0], aRoom: [0, 0, 0, 0] };
  if (opts.shops) { const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + ':shops'; }   // SHOPS is compiled in   // geometry without window tags never glows
  if (kind === 4) m.onBeforeRender = (r, s, c, geo) => { if (!geo.attributes.aWin) tagWindowGeometry(geo); };
  m.userData.kind = kind;
  cache.set(key, m);
  return m;
}

// Landmark windows at night. Glass meshes are merged triangles with no notion of "a window", so once per geometry
// group them: triangles that share corners make a pane, and panes that nearly touch on the same plane make a window,
// which then lights as a whole. aWin.x is the window's id in (0,1]; 0 marks a big glass wall (the shader lights it
// bay by bay and floor by floor); -1 marks bars, frames, railings and roof glass, which never glow.
// aWin.y runs from 0 at the sill to 1 at the head.
export function tagWindows(root) {
  root.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.kind === 4) tagWindowGeometry(o.geometry); });
}

// (the same with a pause between meshes, for a landmark built in play)
export async function tagWindowsSliced(root, pause) {
  const L = []; root.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.kind === 4) L.push(o.geometry); });
  for (const g of L) { if (g.attributes.aWin) continue; tagWindowGeometry(g); await pause(); }
}

function tagWindowGeometry(geo) {
  if (geo.attributes.aWin) return;
  const P = geo.attributes.position, nv = P.count, ix = geo.index;
  const nt = Math.floor((ix ? ix.count : nv) / 3), V = (i) => ix ? ix.getX(i) : i;
  const par = new Int32Array(nv).map((_, i) => i);
  const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[b] = a; };
  // corners that coincide (to the centimetre) join: an open-addressing table on the rounded coordinates (string keys
  // per vertex cost ~0.5 s across the landmarks at load)
  {
    let size = 1; while (size < nv * 2) size <<= 1;
    const table = new Int32Array(size).fill(-1), mask = size - 1, R = new Int32Array(nv * 3);
    const pa = !P.isInterleavedBufferAttribute && P.itemSize === 3 ? P.array : null;
    for (let i = 0; i < nv; i++) {
      const x = Math.round((pa ? pa[i * 3] : P.getX(i)) * 100), y = Math.round((pa ? pa[i * 3 + 1] : P.getY(i)) * 100), z = Math.round((pa ? pa[i * 3 + 2] : P.getZ(i)) * 100);
      R[i * 3] = x; R[i * 3 + 1] = y; R[i * 3 + 2] = z;
      let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h ^= h >>> 13;
      let slot = h & mask;
      for (;;) {
        const t = table[slot];
        if (t < 0) { table[slot] = i; break; }
        if (R[t * 3] === x && R[t * 3 + 1] === y && R[t * 3 + 2] === z) { join(t, i); break; }
        slot = (slot + 1) & mask;
      }
    }
    freeScratch(table, R);
  }
  for (let t = 0; t < nt; t++) { join(V(3 * t), V(3 * t + 1)); join(V(3 * t), V(3 * t + 2)); }
  // panes: area, bounds and main plane of each connected piece
  const isl = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3();
  // (plain arrays read directly: getY / fromBufferAttribute per vertex, and a new vector per triangle, were most of the
  // cost of tagging at load; same numbers)
  const pa = !P.isInterleavedBufferAttribute && P.itemSize === 3 && !P.normalized ? P.array : null;
  const at = (v, i) => pa ? v.set(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2]) : v.fromBufferAttribute(P, i);
  let y0 = Infinity;
  if (pa) for (let i = 0; i < nv; i++) { const y = pa[i * 3 + 1]; if (y < y0) y0 = y; } else for (let i = 0; i < nv; i++) y0 = Math.min(y0, P.getY(i));
  const tris = [];
  for (let t = 0; t < nt; t++) {
    at(a, V(3 * t)); at(b, V(3 * t + 1)); at(c, V(3 * t + 2));
    n.subVectors(b, a).cross(d.subVectors(c, a)); const A = n.length() / 2; if (A < 1e-7) continue; n.divideScalar(2 * A);
    const r = find(V(3 * t));
    let I = isl.get(r);
    if (!I) isl.set(r, I = { A: 0, best: 0, n: new THREE.Vector3(), box: new THREE.Box3(), flat: 0, id: -1, y0: 0, y1: 1 });
    I.A += A; I.box.expandByPoint(a); I.box.expandByPoint(b); I.box.expandByPoint(c);
    if (A > I.best) { I.best = A; I.n.copy(n); }
    tris.push(r, A, n.x, n.y, n.z);
  }
  for (let j = 0; j < tris.length; j += 5) { const I = isl.get(tris[j]); if (Math.abs(I.n.x * tris[j + 2] + I.n.y * tris[j + 3] + I.n.z * tris[j + 4]) > 0.95) I.flat += tris[j + 1]; }
  // a pane is flat (most of its area on one plane), upright and more than a bar's width across; a big piece that is
  // not (a faceted or folded glass wall, a glass bay) lights bay by bay; anything else is a bar, frame or roof glass
  const sz = new THREE.Vector3();
  for (const I of isl.values()) {
    const s = I.box.getSize(sz), diag = s.length(), wide = Math.abs(I.n.z) * s.x + Math.abs(I.n.x) * s.z;
    I.kind = I.flat > 0.6 * I.A && Math.abs(I.n.y) < 0.5 && Math.min(wide, s.y) >= 0.2 ? 'pane'
      : diag > 6.5 && I.A > diag && I.box.max.y > y0 + 1.7 ? 'wall' : 'bar';
    if (I.kind === 'wall') I.id = 0;
  }
  const panes = [...isl.values()].filter(I => I.kind === 'pane');
  const up = panes.map((_, i) => i), f2 = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  const grid = new Map(), C = 2, ctr = new THREE.Vector3();
  // (numeric cell keys: x and z within +-8 km, y within -128..382 m; string keys were the slowest part of tagging)
  const key = (gx, gy, gz) => ((gx + 4096) * 8192 + (gz + 4096)) * 256 + (gy + 64);
  panes.forEach((I, i) => { I.box.getCenter(ctr); const k = key(Math.floor(ctr.x / C), Math.floor(ctr.y / C), Math.floor(ctr.z / C)); (grid.get(k) || grid.set(k, []).get(k)).push(i); I.c = ctr.clone(); });
  panes.forEach((I, i) => {
    const gx = Math.floor(I.c.x / C), gy = Math.floor(I.c.y / C), gz = Math.floor(I.c.z / C);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const j of grid.get(key(gx + dx, gy + dy, gz + dz)) || []) {
        if (j <= i) continue; const J = panes[j];
        if (Math.abs(I.n.dot(J.n)) < 0.95 || Math.abs(I.n.dot(b.subVectors(J.c, I.c))) > 0.15) continue;
        const gap = Math.max(I.box.min.x - J.box.max.x, J.box.min.x - I.box.max.x, I.box.min.y - J.box.max.y, J.box.min.y - I.box.max.y, I.box.min.z - J.box.max.z, J.box.min.z - I.box.max.z);
        if (gap < 0.3) { const ri = f2(i), rj = f2(j); if (ri !== rj) up[rj] = ri; }
      }
    }
  });
  const win = new Map();
  panes.forEach((I, i) => { const r = f2(i); const w = win.get(r); if (w) w.box.union(I.box); else win.set(r, { box: I.box.clone() }); });
  for (const w of win.values()) {
    const s = w.box.getSize(b), m = w.box.getCenter(c);
    if (w.box.max.y < y0 + 1.7) w.id = -1;                                   // railings and low screens
    else if (Math.hypot(s.x, s.z) > 6.5 || s.y > 9) w.id = 0;                // curtain wall
    else { const h = Math.sin(m.x * 12.9898 + m.y * 78.233 + m.z * 37.719) * 43758.5453; w.id = 0.001 + 0.998 * (h - Math.floor(h)); }
  }
  panes.forEach((I, i) => {
    const w = win.get(f2(i)); I.id = w.id; I.y0 = w.box.min.y; I.y1 = w.box.max.y;
    const s = w.box.getSize(b), m = w.box.getCenter(c);
    I.room = [m.x, m.z, w.box.min.y, w.box.max.y]; I.hw = 0.5 * (Math.abs(I.n.z) * s.x + Math.abs(I.n.x) * s.z);
  });
  // aWin = (window id, height up the window 0..1, half width); aRoom = the window's foot centre x, z, its bottom and top y
  // (on Low the room interiors are compiled out of the shader, so aRoom would only take memory)
  const out = new Float32Array(nv * 3).fill(-1), room = FQ >= 1 ? new Float32Array(nv * 4) : null;
  for (let i = 0; i < nv; i++) {
    const I = isl.get(find(i)); if (!I || I.id < 0) { out[3 * i + 1] = 0; out[3 * i + 2] = 0; continue; }
    out[3 * i] = I.id; out[3 * i + 1] = I.id > 0 ? Math.min(1, Math.max(0, ((pa ? pa[i * 3 + 1] : P.getY(i)) - I.y0) / Math.max(0.05, I.y1 - I.y0))) : 0;
    out[3 * i + 2] = I.id > 0 ? I.hw : 0;
    if (I.id > 0 && room) room.set(I.room, 4 * i);
  }
  geo.setAttribute('aWin', new THREE.BufferAttribute(out, 3));
  freeScratch(par);
  if (room) geo.setAttribute('aRoom', new THREE.BufferAttribute(room, 4));
}

// Common palette for landmarks (sRGB hex). Landmark authors may pass their own.
export const PALETTE = {
  brick: '#8e4632', brickDark: '#7a3a29', brickLight: '#a35a3e', tanBrick: '#b88a62',
  limestone: '#d8cdb4', limestoneDark: '#bfb397', sandstone: '#b99a86', granite: '#9c8f86',
  slate: '#4b5257', clayTile: '#8a4a30', copper: '#6fa08d', bronze: '#5a4630', glass: '#2c3940',
  concrete: '#b9b4aa', whitePaint: '#ece8df', darkMetal: '#2f3236', wood: '#6b4a32', gold: '#c8a24a',
};
