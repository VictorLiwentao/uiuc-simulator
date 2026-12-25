// The rich street's own photographs (tools/pack_block.py, all CC0; see block.js for where they are used): surfaces at
// twice the campus set's sharpness, and panoramas of real rooms that stand behind its windows. One colour array and one
// normal/roughness array, bound only on High. GLSL_BLK is empty everywhere else, and shaders ask #ifdef RICH.
import * as THREE from 'three';
import { U } from './env.js';
import { RICH, GLSL_RICH } from './block.js';
import { fetchJSON, fetchBlob } from './net.js';
import { nextFrame } from './frame.js';
import { bc1All } from './bc1.js';
import { ROOMS, ANY_SHOP, MAX_SHOPS, shopTable } from './block-rooms.js';

export const BLK = { brickred: 0, brickold: 1, asphalt: 2, cracks: 3, concrete: 4, pavers: 5 };
const NS = 6, NR = ROOMS.length, HOMES = 4;                  // surfaces; rooms (the last HOMES are for homes and offices upstairs)
const ph = (v) => { const t = new THREE.DataArrayTexture(new Uint8Array([v, v, v, 255]), 1, 1, 1); t.needsUpdate = true; return t; };
U.uBlkC = { value: ph(128) }; U.uBlkN = { value: ph(128) }; U.uBlkOn = { value: 0 };
U.uBlkMean = { value: Array.from({ length: NS }, () => new THREE.Vector3(0.5, 0.5, 0.5)) };
U.uBlkM = { value: new Float32Array(NS).fill(1) };
U.uShops = { value: Array.from({ length: MAX_SHOPS }, () => new THREE.Vector4()) }; U.uShopN = { value: 0 };      // block-rooms.js
// (landmark modules load as one comes near: their fronts and signs with them)
let shopKey = -1; export function putShops(n) { if (n === shopKey) return; shopKey = n; const t = shopTable(); t.forEach((s, i) => U.uShops.value[i].fromArray(s)); U.uShopN.value = t.length; }
U.uBlkBox = { value: new THREE.Vector3(90, 60, 28) }; U.uBlkCube = { value: null }; U.uBlkCubeP = { value: new THREE.Vector4(0, 3, 0, 0) };   // the street as the windows see it (block-probe.js); w: 1 once drawn

if (typeof location !== 'undefined' && /[?&]debug/.test(location.search)) { window.__blkOn = U.uBlkOn; window.__blkCubeP = U.uBlkCubeP; window.__shops = () => shopTable().map(s => [...s.slice(0, 3).map(v => +v.toFixed(1)), ROOMS[s[3] % 16][0], s[3] >> 4]); }   // (tools switch parts off to time them)
export function blkUniforms(shader) { if (RICH) for (const k of ['uBlkC', 'uBlkN', 'uBlkOn', 'uBlkMean', 'uBlkM', 'uBlkCube', 'uBlkCubeP', 'uBlkBox', 'uShops', 'uShopN']) shader.uniforms[k] = U[k]; }

// needs GLSL_NOISE (nzs, fbm3, hash12) and uNight before it
export const GLSL_BLK = !RICH ? '' : `
#define RICH
uniform highp sampler2DArray uBlkC; uniform highp sampler2DArray uBlkN; uniform float uBlkOn; uniform vec3 uBlkMean[${NS}]; uniform float uBlkM[${NS}];
${GLSL_RICH}
float gRich = 0.0, gTownW = 0.0;      // how rich here; 1 on the street of shops, 0 on campus, whose walls keep the colours they had
vec3 blkC(vec2 m, int L) { return texture(uBlkC, vec3(m / uBlkM[L], float(L))).rgb; }
vec3 blkD(vec2 m, int L) { return blkC(m, L) / uBlkMean[L]; }
vec4 blkNR(vec2 m, int L) { vec3 t = texture(uBlkN, vec3(m / uBlkM[L], float(L))).rgb; vec2 n = t.xy * 2.0 - 1.0; return vec4(n, sqrt(max(0.0, 1.0 - dot(n, n))), t.z); }
// two copies, one turned and stretched, trading places in slow patches: no repeat to see
vec3 blkD2(vec2 m, int L) { float k = smoothstep(0.4, 0.6, nzs(m * 0.37 + 11.0)); return mix(blkD(m, L), blkD(mat2(0.8, 0.6, -0.6, 0.8) * m * 0.87 + 3.7, L), k); }
`;

// A photographed room behind a window: the view ray goes on to the walls of a box (hw half its width, H high, D deep) and
// the panorama, taken from the middle of that box, says what is there. o, d as in roomColor (rooms-glsl.js).
export const GLSL_PANO = !RICH ? '' : `
uniform vec4 uShops[${MAX_SHOPS}]; uniform int uShopN;
// the shop a pane at P (its wall runs along T) belongs to: its room + 32 when mirrored, or -1; o and hw become that room's own
float shopAt(vec3 P, vec3 T, inout float ox, inout float hw) {
  bool ew = abs(T.z) > abs(T.x); vec2 q = ew ? P.zx : P.xz;
  for (int i = 0; i < uShopN; i++) { vec4 s = uShops[i];
    if (q.x > s.x && q.x < s.y && abs(q.y - s.z) < 1.5 && (mod(floor(s.w / 16.0), 2.0) > 0.5) == ew) { ox = (q.x - 0.5 * (s.x + s.y)) * sign(ew ? T.z : T.x); hw = max(0.5 * (s.y - s.x), 3.0); return s.w - (ew ? 16.0 : 0.0); } }
  return -1.0;
}
float faceOf(int i) { return ${ROOMS.map((r, i) => i < ROOMS.length - 1 ? `i == ${i} ? ${r[1].toFixed(2)} : ` : r[1].toFixed(2)).join('')}; }      // (no list written out in a shader: Mali phones refuse it)
// rec: shopAt's answer, -1 for a room by chance
vec3 panoRoom(vec3 o, vec3 d, float hw, float H, float D, float rid, bool shop, float rec) {
  if (o.y > H || o.y < 0.0) return vec3(0.012);
  d.x = abs(d.x) < 1e-3 ? 1e-3 : d.x; d.y = abs(d.y) < 1e-3 ? 1e-3 : d.y; d.z = max(d.z, 1e-3);
  float t = min((D - o.z) / d.z, min((sign(d.x) * hw - o.x) / d.x, ((d.y > 0.0 ? H : 0.0) - o.y) / d.y));
  vec3 q = normalize(o + d * t - vec3(0.0, min(1.5, H * 0.45), D * 0.5));
  float h = hash12(vec2(rid * 0.713, 4.7)), h2 = hash12(vec2(rid * 0.291, 9.1));
  int ri = rec >= 0.0 ? int(mod(rec, 16.0)) : shop ? int(h * ${ANY_SHOP}.0) : ${NR - HOMES} + int(h * ${HOMES}.0);
  float turn = shop ? faceOf(ri) - 0.25 : 0.25 * floor(h2 * 8.0);
  if (rec >= 0.0 ? rec > 31.0 : h2 < 0.5) q.x = -q.x;
  float lod = clamp(log2(max(length(fwidth(q)) * ${(1024 / 6.2832).toFixed(1)}, 1.0)), 0.0, 4.0);
  float u = fract(atan(q.z, q.x) / 6.28318 + turn) * 2.0, v = 0.5 - asin(clamp(q.y, -1.0, 1.0)) / 3.14159, e = exp2(lod) * 0.0006;
  vec3 c = textureLod(uBlkC, vec3(clamp(fract(u), e, 1.0 - e), clamp(v, e, 1.0 - e), float(${NS} + ri * 2) + floor(u)), lod).rgb;
  c = mix(c, vec3(0.02, 0.027, 0.045), 0.8 * uNight * smoothstep(0.5, 0.72, min(c.r, min(c.g, c.b))));      // the day outside that room's own windows
  return c * mix(vec3(1.0), c, 0.35) * 1.2;      // (a camera's picture of a room is flatter than the room)
}
// what a pane shows of the street behind the viewer: the picture taken from the middle of it, looked up where the
// reflected ray meets the fronts across the way (z), the ends (x) or the ground
uniform samplerCube uBlkCube; uniform vec4 uBlkCubeP; uniform vec3 uBlkBox;
vec3 blkReflect(vec3 P, vec3 d, vec3 N, float pane) {
  vec3 h = vec3(hash12(vec2(pane, 1.7)), hash12(vec2(pane, 6.1)), hash12(vec2(pane, 3.3))) - 0.5;      // no two panes hang quite alike, and old glass ripples
  N = normalize(N + h * 0.018 + 0.006 * vec3(nzs(P.zy * 2.1) - 0.5, nzs(P.xy * vec2(1.3, 1.9)) - 0.5, nzs(P.yx * 1.7) - 0.5));
  vec3 r = reflect(d, N), t3 = vec3((r.x > 0.0 ? uBlkBox.x : -uBlkBox.x), r.y > 0.0 ? uBlkBox.y : -P.y, r.z > 0.0 ? uBlkBox.z : -uBlkBox.z) / (sign(r) * max(abs(r), 1e-3));
  return textureLod(uBlkCube, P + r * min(t3.x, min(t3.y, t3.z)) - uBlkCubeP.xyz, 0.0).rgb;
}
`;

// Streets and walks (ground.js roadMaterial; needs GLSL_LANES' lcov): worn asphalt with patches, cracks and tar, paint
// that has lost its corners, poured slabs with gum, stains and dirt in their joints, a band of real pavers.
export const GLSL_BLK_ROAD = !RICH ? '' : `
float meander(float s, float id) { return (nzs(vec2(s * 0.9, id * 7.3)) - 0.5) * 0.9 + (nzs(vec2(s * 5.1, id * 3.1 + 40.0)) - 0.5) * 0.16; }
// pm, pc: how much paint lies here, and its colour. s: metres from the centre line. ke: metres from the kerb (or a big number).
void richAsphalt(vec2 p, float along, float s, float ke, float pm, vec3 pc, inout vec3 c, inout float r, inout vec3 n) {
  float fw = max(fwidth(along), fwidth(s)), near = 1.0 - smoothstep(0.03, 0.12, fw);
  vec3 g = blkD2(p, 2); vec4 nr = blkNR(p, 2);
  float big = fbm3(p * 0.05 + 5.0), mid = fbm3(p * 0.4 + 2.0), as = abs(s);
  vec3 a = vec3(0.098, 0.097, 0.096) * mix(vec3(1.0), g, 0.85) * (0.72 + 0.56 * big) * (0.86 + 0.28 * mid);
  r = 0.62 + 0.36 * nr.w; float bump = 1.0, tar = 0.0;
  // wheels polish two tracks a lane; oil darkens the strip between them
  float trk = exp(-pow((abs(as - 1.75) - 0.82) / 0.3, 2.0)), oil = exp(-pow((as - 1.75) / 0.34, 2.0));
  a *= 1.0 + 0.1 * trk - 0.2 * oil * (0.5 + 0.8 * nzs(vec2(along * 0.31, 3.0))); r -= 0.05 * trk;
  // trenches cut for pipes and filled again: a darker or a paler patch in a tar line
  float pid = floor(along / 13.0 + 0.25 * sign(s)), h = hash12(vec2(pid, s > 0.0 ? 3.0 : 8.0)), h2 = hash12(vec2(pid, s > 0.0 ? 5.0 : 9.0));
  if (h < 0.42) {
    vec2 hs = vec2(0.7 + 3.4 * h2, 0.55 + 1.2 * fract(h * 17.0)), q = abs(vec2((fract(along / 13.0 + 0.25 * sign(s)) - 0.5) * 13.0, as - 1.4 - 2.2 * fract(h * 7.0))) - hs;
    float e = max(q.x, q.y) + (nzs(p * 2.3) - 0.5) * 0.05, in1 = 1.0 - smoothstep(-0.01, 0.01 + fw, e);
    vec3 pa = (h2 < 0.6 ? vec3(0.052, 0.052, 0.054) : vec3(0.135, 0.131, 0.124)) * mix(vec3(1.0), blkD(p * 1.31 + 9.0, 2), 0.7) * (0.85 + 0.3 * mid);
    a = mix(a, pa, in1); tar = max(tar, lcov(e, 0.028) * 0.9);
  }
  // fine cracking in patches
  float old = smoothstep(0.5, 0.64, fbm3(p * 0.085 + 31.0)), cr = blkD(p, 3).g; vec4 cn = blkNR(p, 3);
  a *= mix(1.0, clamp(pow(cr, 2.6), 0.18, 1.25), old * near); bump += old;
  // cracks across the street, and along the seams between two passes of the paver: open, or sealed with tar
  float tid = floor(along / 8.5), th = hash12(vec2(tid, 21.0)), td = (fract(along / 8.5) - 0.3 - 0.4 * th) * 8.5 - meander(s * 0.4, tid);
  float lid = s > 0.0 ? 1.0 : 2.0, ld = as - 3.42 - 0.35 * meander(along * 0.22, lid), lk = smoothstep(0.45, 0.55, nzs(vec2(along * 0.07, lid * 9.0)));
  tar = max(tar, max(th < 0.45 ? lcov(td, 0.022 + 0.02 * nzs(p * 3.0)) : 0.0, lk * lcov(ld, 0.026)));
  float open = max(th > 0.72 ? lcov(td, 0.007 + 0.008 * nzs(p * 6.0)) : 0.0, (1.0 - lk) * 0.7 * lcov(ld, 0.006));
  a = mix(a, vec3(0.02), 0.85 * open); a = mix(a, vec3(0.021, 0.02, 0.019), tar); r = mix(r, 0.7, tar); bump *= 1.0 - 0.8 * tar;
  // drips and spills
  vec2 dc = floor(p / 1.7), df = fract(p / 1.7) - 0.5; float dh = hash12(dc + 3.0);
  if (dh < 0.3) { float d = length(df + 0.5 * (vec2(fract(dh * 91.0), fract(dh * 57.0)) - 0.5)) * 1.7; a *= 1.0 - 0.5 * smoothstep(0.05 + 0.5 * dh, 0.0, d + 0.12 * (nzs(p * 5.0) - 0.5)); }
  // paint wears off the high stones first, and in the wheel tracks
  if (pm > 0.003) {
    float hold = 0.62 + 0.5 * nzs(p * 1.3 + 7.0) - 0.28 * trk - 0.5 * open - 0.75 * tar, st = dot(g, vec3(0.333));
    float k = pm * mix(0.86, smoothstep(0.0, 0.3, hold - 0.34 * (st - 0.62)), near);
    a = mix(a, pc * (0.9 + 0.14 * (st - 1.0)) * (0.88 + 0.16 * mid), clamp(k, 0.0, 1.0)); r = mix(r, 0.7, k * 0.6);
  }
  // dust and leaf dirt gather by the kerb
  float dirt = smoothstep(1.5, 0.05, ke) * (0.35 + 0.9 * mid); a = mix(a, vec3(0.066, 0.055, 0.043), clamp(dirt, 0.0, 0.75));
  c = a; n = vec3(mix(nr.x, cn.x, old * 0.6), 0.0, -mix(nr.y, cn.y, old * 0.6)) * bump * 0.9;
}
// concrete: jd, metres to the nearest joint; id, which slab; wall, metres from the shop fronts (or a big number)
void richWalk(vec2 p, float jd, float id, float wall, inout vec3 c, inout float r, inout vec3 n) {
  float fw = fwidth(p.x) + fwidth(p.y), near = 1.0 - smoothstep(0.02, 0.09, fw), mid = fbm3(p * 0.6 + 4.0), h = hash12(vec2(id, 5.3));
  vec4 nr = blkNR(p * 1.3, 2), nc = blkNR(p, 4);
  c *= mix(vec3(1.0), blkD2(p, 4), 0.55) * mix(vec3(1.0), blkD2(p * 1.6, 2), 0.42);
  c *= (0.78 + 0.34 * mid) * (0.9 + 0.2 * h) * (h > 0.93 ? 1.16 : 1.0) * mix(vec3(1.0), vec3(1.03, 1.0, 0.94), fract(h * 7.0));
  // the joint: a rounded edge, dirt in it and beside it
  float jn = jd + 0.012 * (nzs(p * 7.0) - 0.5); c = mix(c, vec3(0.06, 0.053, 0.043), 0.8 * smoothstep(0.013, 0.004, jn) * near); c *= 1.0 - 0.17 * smoothstep(0.13, 0.0, jd) * (0.4 + nzs(p * 1.9));
  // a cracked slab now and then
  if (fract(h * 13.7) < 0.13) { float d = dot(p, vec2(0.62, 0.78)) + 0.35 * meander(dot(p, vec2(0.78, -0.62)) * 0.8, id); d = (fract(d / 2.3) - 0.5) * 2.3; c = mix(c, vec3(0.06, 0.055, 0.047), 0.8 * smoothstep(0.009 + fw * 0.4, 0.002, abs(d)) * near); }
  // trodden gum, old spills, a dark tide along the shop fronts
  if (near > 0.0) for (int i = 0; i < 2; i++) { float s = i == 0 ? 0.43 : 0.71; vec2 gc = floor(p / s) + float(i) * 37.0; float gh = hash12(gc + 0.5); if (gh < 0.22) { vec2 o = (vec2(fract(gh * 131.0), fract(gh * 77.0)) - 0.5) * 0.8; float d = length((fract(p / s) - 0.5 - o) * s); c *= 1.0 - 0.5 * near * smoothstep(0.011 + 0.1 * gh, 0.006 + 0.03 * gh, d); } }
  float sp = smoothstep(0.6, 0.78, fbm3(p * 0.9 + 17.0)); c *= 1.0 - 0.22 * sp;
  c = mix(c, c * vec3(0.62, 0.59, 0.55), smoothstep(0.55, 0.0, wall + 0.3 * (mid - 0.5)));
  r = mix(0.72 + 0.26 * nr.w, 0.62, sp * 0.6); n = vec3(nr.x + 0.5 * nc.x, 0.0, -nr.y - 0.5 * nc.y) * 0.55;
}
void richPavers(vec2 q, vec2 p, inout vec3 c, inout float r, inout vec3 n) {
  vec3 d = blkD(q, 5); vec4 nr = blkNR(q, 5);
  c = vec3(0.235, 0.135, 0.105) * d * (0.75 + 0.45 * fbm3(p * 0.5)); r = 0.55 + 0.42 * nr.w; n = vec3(nr.x, 0.0, -nr.y) * 1.1;
}
`;

let started = false;
export const blockTex = { on: false };   // (block-probe.js waits for it)
export async function loadBlock(renderer, instant = false, base = window.__BLOCK || './data/block/') {
  if (!RICH || started) return; started = true;
  // (every computer's graphics card reads S3TC; one that does not keeps the campus look, uBlkOn 0)
  if (!renderer.extensions.has('WEBGL_compressed_texture_s3tc') || !renderer.extensions.has('WEBGL_compressed_texture_s3tc_srgb')) return;
  try {
    const man = await fetchJSON(base + 'manifest.json'), S = man.size, NC = NS + NR * 2, LV = Math.log2(S) + 1;
    const chain = (n) => Array.from({ length: LV }, (_, l) => { const s = S >> l, b = Math.max(1, s >> 2); return { data: new Uint8Array(b * b * 8 * n), width: s, height: s }; });
    const col = chain(NC), nrm = chain(NS), put = (dst, layer, m) => m.forEach((d, l) => dst[l].data.set(d, layer * d.length));
    const jobs = [];
    man.layers.forEach((L, i) => { jobs.push([L.key + '_c.jpg', col, i], [L.key + '_n.jpg', nrm, i]); U.uBlkMean.value[i].fromArray(L.mean); U.uBlkM.value[i] = L.metres; });
    man.rooms.forEach((r, i) => jobs.push([`r_${r}.jpg`, col, NS + i * 2]));
    const blobs = jobs.map(j => fetchBlob(base + j[0])); for (const b of blobs) b.catch(() => {});
    await bc1All(blobs, S, (i, tiles) => tiles.forEach((m, k) => put(jobs[i][1], jobs[i][2] + k, m)));
    const mk = (mips, N, srgb) => {
      const t = new THREE.CompressedArrayTexture(mips, S, S, N, srgb ? THREE.RGBA_S3TC_DXT1_Format : THREE.RGB_S3TC_DXT1_Format, THREE.UnsignedByteType);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false;
      t.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const tc = mk(col, NC, true), tn = mk(nrm, NS, false);
    for (const t of [tc, tn]) {
      t.onUpdate = () => { for (const m of t.mipmaps) m.data = null; t.onUpdate = null; };   // (the card has it now)
      t.needsUpdate = true; renderer.initTexture(t); if (!instant) await nextFrame();
    }
    U.uBlkC.value = tc; U.uBlkN.value = tn; blockTex.on = true;
    if (instant) { U.uBlkOn.value = 1; return; }
    const t0 = performance.now(), fade = () => { U.uBlkOn.value = Math.min(1, (performance.now() - t0) / 1000); if (U.uBlkOn.value < 1) requestAnimationFrame(fade); }; fade();
  } catch (e) { console.warn('rich street photos unavailable', e); }
}
