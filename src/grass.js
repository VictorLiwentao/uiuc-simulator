// Grass: dense instanced blade tufts in a ring around the camera, two draw calls.
//  - near set: 0.5 m cells, blunt-tipped (mown) blades, bent two-segment on high, one quad on medium, thinning with
//    distance;
//  - far set: 1 m cells, single-triangle blades, cross-faded with the near set and shrinking to nothing at the edge.
// Every cell sits on a fixed world grid and its tuft is seeded from the cell index, so nothing swims as you move.
// A local lawn mask (paths, roads, paved areas, buildings, water cut out) is rasterised in JS from the world data
// around the camera, uploaded as an RG8 texture and sampled per blade (crisp edges), and also read on the CPU to skip
// cells with no lawn and cells outside the view frustum before upload.
// Blade colour starts from the exact ground albedo (same formula as ground.js) and all variation, blade normals and
// translucency fade back to the plain ground at the ring edge, so the grass melts into the painted lawn with no seam.
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_WEATHER } from './materials.js';
import { creekChannel } from './creek.js';
import { sandKind } from './ground.js';

const PRESETS = {
  high: {
    mask: 160, res: 0.25, xf: 3,
    near: { cell: 0.5, R: 11, blades: 112, cap: 650, h: 0.095, w: 0.013, thin: 0.55, rows: [0, 0.5, 1] },
    far: { cell: 1.0, R: 40, blades: 64, cap: 1500, h: 0.095, w: 0.03, rows: [0, 1] },
  },
  medium: {
    mask: 120, res: 0.25, xf: 2.5,
    near: { cell: 0.5, R: 8, blades: 72, cap: 450, h: 0.095, w: 0.015, thin: 0.55, rows: [0, 1] },   // straight quads: ~35% cheaper
    far: { cell: 1.0, R: 25, blades: 40, cap: 1100, h: 0.095, w: 0.032, rows: [0, 1] },
  },
};

// Mask texel = R (lawn allowed 0..255) | G << 8 (0 lawn, 128 short lawn on stadium land). A sports pitch
// is its own flat turf, 2 cm up (ground.js): blades only put their tips through it, like confetti.
const LAWN = 0x00ff, SHORT = 0x80ff;
// (do the boxes of two rings meet? A stadium's land is painted after the pitch in it, and its short lawn came up through the turf)
const box = (r) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); } return b; };
const meets = (p, q) => { const a = box(p), b = box(q); return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; };
const AREA_VAL = { grass: LAWN, wood: LAWN, pitch: 0, stadium: SHORT };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ------------------------------------------------------------------ tuft geometry
// position.x = side (-1..1), position.y = t along the blade (0 root .. 1 tip); aBlade = (u, v in cell, seed, order)
function tuftGeometry(n, rows, seed, blunt) {
  const r = rng(seed);
  const g = Math.ceil(Math.sqrt(n));
  const slots = Array.from({ length: g * g }, (_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  const order = Array.from({ length: n }, (_, i) => (i + 0.5) / n);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const pos = [], bl = [], idx = [];
  for (let b = 0; b < n; b++) {
    const s = slots[b], u = ((s % g) + r()) / g, v = (Math.floor(s / g) + r()) / g, sd = r();
    const base = pos.length / 3;
    // pointed blades end in one tip vertex; blunt (mown) blades end in a narrow pair
    const pairs = blunt ? rows.length : rows.length - 1;
    for (let k = 0; k < pairs; k++) { pos.push(-1, rows[k], 0, 1, rows[k], 0); bl.push(u, v, sd, order[b], u, v, sd, order[b]); }
    if (!blunt) { pos.push(0, 1, 0); bl.push(u, v, sd, order[b]); }
    for (let k = 0; k < rows.length - 1; k++) {
      const a = base + k * 2;
      if (k === pairs - 1) idx.push(a, a + 1, a + 2);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aBlade', new THREE.Float32BufferAttribute(bl, 4));
  geo.setIndex(idx);
  geo.userData.tris = idx.length / 3;
  return geo;
}

// ------------------------------------------------------------------ shaders
const VERT_PARS = /* glsl */`
attribute vec2 aCell;
attribute vec4 aBlade;
uniform sampler2D uNoise; uniform sampler2D uLand; uniform sampler2D uMask;
uniform vec4 uBounds;   // land texture: x0, z0, width, height (m)
uniform vec4 uMaskXf;   // mask window: x0, z0, 1/size
uniform vec4 uGA;       // cell size, near/far crossfade radius, crossfade width, outer radius
uniform vec4 uGB;       // blade height, blade width, min width per metre of distance, near thinning floor
uniform float uTime; uniform vec2 uWind;
varying vec3 vGCol; varying vec2 vGT; varying vec3 vGIrr; varying vec3 vGRad;
${GLSL_NOISE}
${GLSL_WEATHER}
`;

const VERT_MAIN = /* glsl */`
vec3 gPos; vec3 objectNormal;
{
  float cs = uGA.x;
  float th = hash12(aCell * 0.7071 + 0.37);
  float ang = th * 6.2831853, ca = cos(ang), sa = sin(ang);
  vec2 lo = (aBlade.xy - 0.5) * cs * 1.06;
  vec2 root = (aCell + 0.5) * cs + vec2(ca * lo.x - sa * lo.y, sa * lo.x + ca * lo.y);
  vec4 rr = vec4(hash12(root * 3.17 + aBlade.z * 17.0), hash12(root * 5.31 + aBlade.z * 9.0 + 1.7),
                 hash12(root * 7.13 + aBlade.z * 3.1), hash12(root * 2.39 + aBlade.z * 5.0 + 4.1));
  vec3 toCam = cameraPosition - vec3(root.x, 0.0, root.y);
  float d = length(toCam);

  // lawn mask: allowed, short (stadium)
  vec2 mk = texture2D(uMask, (root - uMaskXf.xy) * uMaskXf.z).rg;
  float allow = smoothstep(0.3, 0.7, mk.r);
  float shortK = clamp(mk.g * 2.0, 0.0, 1.0);
  float clump = nzs(root * 1.9 + 40.0);
  float H = uGB.x * (0.7 + 0.6 * rr.x) * (0.82 + 0.36 * clump) * mix(1.0, 0.5, shortK) * allow;

  // level of detail: dithered cross-fade between the near and far sets, thinning, outer fade
  float xa = smoothstep(uGA.y - uGA.z, uGA.y, d);
  float ord = aBlade.w;
#ifdef GRASS_FAR
  float thr = xa;
  H *= 1.0 - smoothstep(uGA.w * 0.6, uGA.w, d);
#else
  float dens = mix(1.0, uGB.w, smoothstep(4.0, uGA.y - uGA.z, d));
  float thr = (1.0 - xa) * dens;
#endif
  H *= clamp((thr * 1.1 - ord) * 10.0, 0.0, 1.0);
  H *= 1.0 - 0.85 * smoothstep(0.1, 0.8, uSnow);

  float Wd = uGB.y * (0.75 + 0.5 * rr.y);
#ifndef GRASS_FAR
  Wd *= inversesqrt(max(dens, 0.25));
#endif
  Wd = max(Wd, d * uGB.z);

  // blade frame: random yaw, turned part way to face the camera so few blades are seen edge-on
  float yaw = rr.z * 6.2831853;
  vec2 wdir = vec2(cos(yaw), sin(yaw));
  vec2 vx = toCam.xz / max(length(toCam.xz), 1e-3);
  vec2 pv = vec2(-vx.y, vx.x); pv *= dot(pv, wdir) < 0.0 ? -1.0 : 1.0;
  wdir = normalize(mix(wdir, pv, 0.4));
  vec2 fdir = vec2(-wdir.y, wdir.x) * (rr.w < 0.5 ? -1.0 : 1.0);
  float lean = 0.05 + 0.3 * fract(rr.w * 7.3);
  float bend = 0.15 + 0.5 * fract(rr.x * 11.7);

  // wind: rolling gusts travelling downwind plus a little per-blade flutter
  float wl = length(uWind); vec2 wn = uWind / max(wl, 1e-4);
  float gust = nzs(root * 0.11 - uWind * uTime * 0.2);
  float flut = sin(uTime * (2.2 + rr.y) + dot(root, vec2(1.7, 1.3)) + rr.z * 6.28);
  float wa = wl * (0.06 + 0.42 * gust * gust) + flut * 0.04 * wl;

  float t = position.y, sd = position.x;
  vec2 lv = fdir * (lean + bend * t * 0.5) + wn * wa * t;
  float lvl = length(lv), la = min(lvl, 1.4); vec2 ld = lv / max(lvl, 1e-4);
  gPos = vec3(root.x, 0.0, root.y) + vec3(ld.x * sin(la), cos(la), ld.y * sin(la)) * (H * t);
  vec2 lt = fdir * (lean + bend * t) + wn * wa * t * 2.0;
  float ltl = length(lt), lta = min(ltl, 1.5); vec2 ltd = lt / max(ltl, 1e-4);
  vec3 T = vec3(ltd.x * sin(lta), cos(lta), ltd.y * sin(lta));
  vec3 W3 = vec3(wdir.x, 0.0, wdir.y);
  gPos += W3 * (sd * 0.5 * Wd * (1.0 - 0.7 * t * t));

  vec3 N = normalize(cross(T, W3));
  N *= dot(N, toCam) < 0.0 ? -1.0 : 1.0;
  N = normalize(N + W3 * sd * 0.3);
  float upK = mix(0.45, 1.0, smoothstep(uGA.w * 0.2, uGA.w * 0.65, d));
  objectNormal = normalize(mix(N, vec3(0.0, 1.0, 0.0), upK));

  // albedo: the ground's own colour at the root (mirrors ground.js), then per-blade variation that fades out with distance
  vec3 base; float gR;
  if (mk.g > 0.75) {
    base = vec3(0.12, 0.25, 0.06) * (0.9 + 0.12 * step(0.5, fract(root.x / 9.0)));
    base *= 0.85 + 0.25 * fbm3(root * 0.15);
    base *= 0.92 + 0.12 * nzs(root * 3.0);
    gR = 0.9;
  } else {
    base = texture2D(uLand, (root - uBounds.xy) / uBounds.zw).rgb;
    float g1 = fbm3(root * 0.02), g2 = nzs(root * 0.6), g3 = nzs(root * 5.0);
    float green = smoothstep(0.02, 0.12, base.g - max(base.r, base.b));
    base *= 0.86 + 0.22 * g1;
    base *= mix(1.0, 0.88 + 0.24 * g2, green);
    base *= mix(0.95 + 0.1 * g3, 0.86 + 0.28 * g3, green);
    base *= mix(vec3(1.0), vec3(0.86, 0.94, 0.9), green);   // same cooler turf green as the ground under it
    base = mix(base, base * vec3(1.08, 1.02, 0.86), green * 0.5 * g3);
    gR = 0.96;
  }
  float vk = 1.0 - smoothstep(uGA.w * 0.4, uGA.w * 0.85, d);
  float hue = rr.x - 0.5;
  vec3 var = vec3(0.8 + 0.4 * rr.y) * vec3(1.0 + 0.3 * hue, 1.0 + 0.06 * hue, 1.0 - 0.35 * hue);
  var = mix(var, vec3(1.45, 1.2, 0.6), step(0.96, rr.w) * 0.6);
  var *= 0.88 + 0.24 * clump;
  float ao = mix(0.55, 1.0, smoothstep(0.0, 0.7, t));
  vec3 tip = mix(vec3(1.0), vec3(1.07, 1.06, 0.88), t * t);
#ifdef GRASS_FAR
  var *= 1.04;   // the far blades' darker roots would otherwise dim the mid-distance lawn a few percent
#endif
  vec3 col = base * mix(vec3(1.0), var * ao * tip, vk);
  // weather: wet like the ground; lying snow buries the roots first, tips poke through until it is deep
  float gR2 = gR;
  vec3 wetC = weatherSurface(col, gR2, root, 1.0, 0.0);
  col = weatherSurface(col, gR, root, 1.0, 1.0);
  col = mix(wetC, col, mix(1.0, 1.0 - 0.85 * smoothstep(0.25, 0.9, t), vk));
  vGCol = col;
  vGT = vec2(t * vk * (1.0 - uSnow), mix(gR, min(gR, 0.72), vk));
}
`;

// Lighting is split for cost: blades are only a few pixels each, so the image-based light is evaluated per vertex and
// interpolated, and the sun shadow is a single blended read (SHADOW_ONE_TAP, sunshadow.js). (The shadow map must be
// read in the fragment stage: reading it in the vertex stage stalls tile-based GPUs on the shadow pass.)
const VERT_LIGHT = /* glsl */`
  vGIrr = vec3(0.0); vGRad = vec3(0.0);
#ifdef GRASS_IBL
  { vec3 gvn = normalize(vNormal); vGIrr = getIBLIrradiance(gvn); vGRad = getIBLRadiance(normalize(-mvPosition.xyz), gvn, vGT.y); }
#endif
`;

// translucency: blades lit from behind glow (sun low ahead of the camera); shadowed light is already attenuated
const TRANS = /* glsl */`
  {
    float bl = pow(max(dot(-geometryViewDir, directLight.direction), 0.0), 3.0);
    float wrap = max(dot(-geometryNormal, directLight.direction), 0.0) * 0.35;
    reflectedLight.directDiffuse += material.diffuseColor * vec3(0.95, 1.08, 0.6) * directLight.color * (bl * 0.6 + wrap) * vGT.x;
  }`;

function lightsChunk() {
  const lf = THREE.ShaderChunk.lights_fragment_begin;
  const key = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const i0 = lf.indexOf('getDirectionalLightInfo');
  const i1 = i0 < 0 ? -1 : lf.indexOf(key, i0);
  if (i1 < 0) return lf;
  return lf.slice(0, i1 + key.length) + TRANS + lf.slice(i1 + key.length);
}

function inlineChunks(src) {
  return src.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (m, name) => THREE.ShaderChunk[name] === undefined ? m : inlineChunks(THREE.ShaderChunk[name]));
}
const centroid = (src) => inlineChunks(src).replace(/(^|[^\w])varying\s/gm, '$1centroid varying ');

function grassMaterial(far, shared, own) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  m.defines = { SHADOW_ONE_TAP: '', SUN_CLOSE: '', [far ? 'GRASS_FAR' : 'GRASS_NEAR']: '' };
  fogify(m, (shader) => {
    Object.assign(shader.uniforms, shared, own);
    // image-based light in the vertex stage needs the cube-UV defines three only gives the fragment stage
    let ibl = '';
    const h = shader.envMapCubeUVHeight;
    if (shader.envMap && h) {
      const maxMip = Math.log2(h) - 2;
      ibl = `#define GRASS_IBL\n#define ENVMAP_TYPE_CUBE_UV\n#define CUBEUV_TEXEL_WIDTH ${1 / (3 * Math.max(Math.pow(2, maxMip), 7 * 16))}\n` +
        `#define CUBEUV_TEXEL_HEIGHT ${1 / h}\n#define CUBEUV_MAX_MIP ${maxMip}.0\n` +
        '#include <envmap_common_pars_fragment>\n#include <cube_uv_reflection_fragment>\n#include <envmap_physical_pars_fragment>\n';
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS + ibl)
      .replace('#include <beginnormal_vertex>', VERT_MAIN)
      .replace('#include <begin_vertex>', 'vec3 transformed = gPos;')
      .replace('#include <shadowmap_vertex>', 'transformedNormal = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\n#include <shadowmap_vertex>')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n' + VERT_LIGHT);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGCol; varying vec2 vGT; varying vec3 vGIrr; varying vec3 vGRad;')
      .replace('#include <map_fragment>', 'diffuseColor.rgb = vGCol;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vGT.y;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_begin>', lightsChunk())
      .replace('#include <lights_fragment_maps>', ibl ? 'iblIrradiance += vGIrr; radiance += vGRad * 0.4;' : '#include <lights_fragment_maps>');
    // blade tips are thinner than a pixel: with MSAA the fragment runs at the pixel centre, outside the triangle, and
    // extrapolated varyings (normal, shadow coordinates, colour) give bright sparkles. Centroid sampling fixes that.
    shader.vertexShader = centroid(shader.vertexShader);
    shader.fragmentShader = centroid(shader.fragmentShader);
  });
  return m;
}

// ------------------------------------------------------------------ spatial index of everything that blocks or shapes lawn
const T_AREA = 0, T_PAVED = 1, T_BLDG = 2, T_WATER = 3, T_RAIL = 4, T_TRI = 5, T_CUT = 7, T_LTRI = 8;
class FeatureIndex {
  constructor(world, tris) {
    this.w = world; this.G = 100; this.cells = new Map();
    const add = (type, i, flat, pad) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let k = 0; k < flat.length; k += 2) { const x = flat[k], z = flat[k + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      if (x0 > x1) return;
      const G = this.G, ref = type * 16777216 + i;
      const gx0 = Math.floor((x0 / 10 - pad) / G), gx1 = Math.floor((x1 / 10 + pad) / G);
      const gz0 = Math.floor((z0 / 10 - pad) / G), gz1 = Math.floor((z1 / 10 + pad) / G);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
        const k = gx * 65536 + gz; let a = this.cells.get(k); if (!a) this.cells.set(k, a = []); a.push(ref);
      }
    };
    this.add = add;
    world.areas.forEach((a, i) => add(T_AREA, i, a[1], 0));
    // streets, parking lanes, walks and shop pavements just as they are drawn (ground.js packPaved), so no bare edge and no blade on them
    const V = world._paved; if (V) for (let i = 0; i + 1 < V.from.length; i++) add(T_PAVED, i, V.xz.subarray(2 * V.from[i], 2 * V.from[i + 1]).map(v => v * 10), 0.1);
    world.b.forEach((b, i) => add(T_BLDG, i, b[0], 0));
    (world.water || []).forEach((w, i) => add(T_WATER, i, w[1], Math.max(1.5, w[0] / 20) + 1));
    (world.rail || []).forEach((f, i) => add(T_RAIL, i, f, 3));
    for (let i = 0; i < tris.n; i++) add(T_TRI, i, tris.get(i), 0);
  }
  query(x0, z0, x1, z1) {
    const G = this.G, set = new Set();
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++)
      for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) {
        const a = this.cells.get(gx * 65536 + gz); if (a) for (const r of a) set.add(r);
      }
    return Array.from(set).sort((a, b) => a - b);
  }
}

// ------------------------------------------------------------------ lawn mask raster (N x N texels of res metres)
class MaskRaster {
  constructor(N, res) {
    this.N = N; this.res = res;
    this.rows = Array.from({ length: N }, () => []);
  }
  begin(buf, x0, z0, bounds) {
    this.buf = buf; this.x0 = x0; this.z0 = z0;
    buf.fill(0);
    // the painted lawn covers the campus box only (farmland outside)
    const { N, res } = this;
    const i0 = Math.max(0, Math.ceil((bounds[0] - x0) / res - 0.5)), i1 = Math.min(N, Math.ceil((bounds[2] - x0) / res - 0.5));
    const j0 = Math.max(0, Math.ceil((bounds[1] - z0) / res - 0.5)), j1 = Math.min(N, Math.ceil((bounds[3] - z0) / res - 0.5));
    for (let j = j0; j < j1; j++) buf.fill(LAWN, j * N + i0, j * N + i1);
  }
  // even-odd fill of rings given as decimetre flats
  poly(rings, val) {
    const { N, res, x0, z0, buf, rows } = this;
    let jmin = N, jmax = -1;
    for (const f of rings) {
      const n = f.length >> 1; if (n < 3) continue;
      for (let k = 0; k < n; k++) {
        const k2 = k + 1 === n ? 0 : k + 1;
        const ax = f[2 * k] / 10, az = f[2 * k + 1] / 10, bx = f[2 * k2] / 10, bz = f[2 * k2 + 1] / 10;
        if (az === bz) continue;
        const zlo = az < bz ? az : bz, zhi = az < bz ? bz : az;
        const j0 = Math.max(0, Math.ceil((zlo - z0) / res - 0.5)), j1 = Math.min(N - 1, Math.ceil((zhi - z0) / res - 0.5) - 1);
        if (j0 > j1) continue;
        const sl = (bx - ax) / (bz - az);
        for (let j = j0; j <= j1; j++) rows[j].push(ax + (z0 + (j + 0.5) * res - az) * sl);
        if (j0 < jmin) jmin = j0; if (j1 > jmax) jmax = j1;
      }
    }
    for (let j = jmin; j <= jmax; j++) {
      const r = rows[j]; if (r.length < 2) { r.length = 0; continue; }
      if (r.length > 2) r.sort((a, b) => a - b); else if (r[0] > r[1]) { const t = r[0]; r[0] = r[1]; r[1] = t; }
      for (let k = 0; k + 1 < r.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((r[k] - x0) / res - 0.5)), i1 = Math.min(N, Math.ceil((r[k + 1] - x0) / res - 0.5));
        if (i1 > i0) buf.fill(val, j * N + i0, j * N + i1);
      }
      r.length = 0;
    }
  }
  // a counter-clockwise convex polygon (points a to b of xz, metres), grown by g
  convex(xz, a, b, g, val) {
    const { N, res, x0, z0, buf } = this; let zl = Infinity, zh = -Infinity;
    for (let k = a; k < b; k++) { const z = xz[2 * k + 1]; if (z < zl) zl = z; if (z > zh) zh = z; }
    const j0 = Math.max(0, Math.ceil((zl - g - z0) / res - 0.5)), j1 = Math.min(N - 1, Math.floor((zh + g - z0) / res - 0.5));
    for (let j = j0; j <= j1; j++) {
      const z = z0 + (j + 0.5) * res; let lo = -Infinity, hi = Infinity;
      for (let k = a, p = b - 1; k < b; p = k++) {
        const px = xz[2 * p], pz = xz[2 * p + 1], dx = xz[2 * k] - px, dz = xz[2 * k + 1] - pz, l = Math.hypot(dx, dz); if (l < 1e-4) continue;
        const nx = dz / l, r = nx * px + dx / l * (z - pz) + g;   // inside: nx x <= r
        if (Math.abs(nx) < 1e-6) { if (r < 0) { hi = -Infinity; break; } } else if (nx > 0) hi = Math.min(hi, r / nx); else lo = Math.max(lo, r / nx);
      }
      const i0 = Math.max(0, Math.ceil((lo - x0) / res - 0.5)), i1 = Math.min(N, Math.floor((hi - x0) / res - 0.5) + 1);
      if (i1 > i0) buf.fill(val, j * N + i0, j * N + i1);
    }
  }
  // capsule (thick segment with round ends) of radius r
  capsule(ax, az, bx, bz, r, val) {
    const { N, res, x0, z0, buf } = this;
    const j0 = Math.max(0, Math.ceil((Math.min(az, bz) - r - z0) / res - 0.5));
    const j1 = Math.min(N - 1, Math.floor((Math.max(az, bz) + r - z0) / res - 0.5));
    if (j0 > j1) return;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const ux = L > 1e-6 ? dx / L : 1, uz = L > 1e-6 ? dz / L : 0, r2 = r * r;
    for (let j = j0; j <= j1; j++) {
      const zc = z0 + (j + 0.5) * res;
      let lo = Infinity, hi = -Infinity;
      let e = zc - az; if (e * e <= r2) { const h = Math.sqrt(r2 - e * e); lo = Math.min(lo, ax - h); hi = Math.max(hi, ax + h); }
      e = zc - bz; if (e * e <= r2) { const h = Math.sqrt(r2 - e * e); lo = Math.min(lo, bx - h); hi = Math.max(hi, bx + h); }
      if (L > 1e-6) {
        let xl = -Infinity, xh = Infinity;
        const sOff = (zc - az) * uz, qOff = (zc - az) * ux;
        if (Math.abs(ux) > 1e-9) { let a = -sOff / ux, b = (L - sOff) / ux; if (a > b) { const t = a; a = b; b = t; } xl = Math.max(xl, ax + a); xh = Math.min(xh, ax + b); }
        else if (sOff < 0 || sOff > L) xh = -Infinity;
        if (Math.abs(uz) > 1e-9) { let a = (r + qOff) / uz, b = (qOff - r) / uz; if (a > b) { const t = a; a = b; b = t; } xl = Math.max(xl, ax + a); xh = Math.min(xh, ax + b); }
        else if (Math.abs(qOff) > r) xh = -Infinity;
        if (xh >= xl) { if (xl < lo) lo = xl; if (xh > hi) hi = xh; }
      }
      if (hi < lo) continue;
      const i0 = Math.max(0, Math.ceil((lo - x0) / res - 0.5)), i1 = Math.min(N, Math.floor((hi - x0) / res - 0.5) + 1);
      if (i1 > i0) buf.fill(val, j * N + i0, j * N + i1);
    }
  }
  polyline(f, r, val) {
    const { N, res, x0, z0 } = this, x1 = x0 + N * res, z1 = z0 + N * res;
    for (let k = 2; k < f.length; k += 2) {
      const ax = f[k - 2] / 10, az = f[k - 1] / 10, bx = f[k] / 10, bz = f[k + 1] / 10;
      if (Math.max(ax, bx) + r < x0 || Math.min(ax, bx) - r > x1 || Math.max(az, bz) + r < z0 || Math.min(az, bz) - r > z1) continue;
      this.capsule(ax, az, bx, bz, r, val);
    }
  }
}

// Hand-built landmarks add plazas, steps, plinths and garden features that are not in the map data. Every landmark
// triangle with a footprint that sits off the ground plane (top above 1.2 cm, bottom below 1.5 m) blocks lawn, so no
// blade pokes through paving or a stair tread; green-coloured parts (modelled lawn or moss) are left to grow through.
// Returned as decimetre flats [x0, z0, x1, z1, x2, z2], gathered once at load. The landmark triangles (~0.3 M of them)
// live packed in one Float64Array: as separate little arrays they held ~40 MB more and gave every major GC 0.3 M more
// objects to trace. { n, get(i) } hands out ring i (the triangles as 6-number views).
// every triangle of these landmarks that blocks lawn, as 6 decimetre numbers handed to sink (the same array each time)
function landmarkTris(list, sink) { for (const _ of landmarkSteps(list, sink)) { /* all at once */ } }
// (the same with places to pause: a big landmark takes 30 ms)
function* landmarkSteps(list, sink) {
  const F = new Float64Array(6);
  for (const lm of list) {
    if (!lm.object) continue;
    lm.object.updateMatrixWorld(true);
    const meshes = []; lm.object.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position) meshes.push(o); });
    for (const o of meshes) {
      yield;
      const p = o.geometry.attributes.position, idx = o.geometry.index, e = o.matrixWorld.elements;
      const mat = Array.isArray(o.material) ? null : o.material;
      const mc = mat && mat.color, vc = mat && mat.vertexColors ? o.geometry.attributes.color : null;
      const cnt = idx ? idx.count : p.count;
      const wy = (k) => e[1] * p.getX(k) + e[5] * p.getY(k) + e[9] * p.getZ(k) + e[13];
      for (let i = 0; i + 2 < cnt; i += 3) {
        if (i % 12288 === 12285) yield;
        const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
        const y0 = wy(i0), y1 = wy(i1), y2 = wy(i2);
        if (Math.max(y0, y1, y2) < 0.012 || Math.min(y0, y1, y2) > 1.5) continue;
        let cr = mc ? mc.r : 1, cg = mc ? mc.g : 1, cb = mc ? mc.b : 1;
        if (vc) { cr *= vc.getX(i0); cg *= vc.getY(i0); cb *= vc.getZ(i0); }
        if (cg > cr * 1.1 && cg > cb * 1.1) continue;
        for (let q = 0; q < 3; q++) {
          const k = q === 0 ? i0 : q === 1 ? i1 : i2, x = p.getX(k), y = p.getY(k), z = p.getZ(k);
          F[2 * q] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * 10; F[2 * q + 1] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * 10;
        }
        if (Math.abs((F[2] - F[0]) * (F[5] - F[1]) - (F[4] - F[0]) * (F[3] - F[1])) < 0.1) continue;   // vertical: no footprint
        sink(F);
      }
    }
  }
}
function landmarkFootprints(game) {
  const out = [], L = game.landmarks && game.landmarks.list;
  let T = new Float64Array(6 * 65536), nT = 0;
  const pack = () => { const nE = out.length, P = T.slice(0, nT * 6); T = null; return { n: nE + nT, get: (i) => i < nE ? out[i] : P.subarray((i - nE) * 6, (i - nE) * 6 + 6) }; };
  const creek = creekChannel(game.world); if (creek) out.push(creek.flat);   // the sunken creek channel
  if (game.buildings && game.buildings.walks) out.push(...game.buildings.walks);   // entrance steps, ramps and walks
  if (!L) return pack();
  const flame = game.activities && game.activities.flame;   // (the Eternal Flame's bed is not a landmark's)
  landmarkTris(flame ? [...L, { object: flame.group }] : L, (F) => {
    if ((nT + 1) * 6 > T.length) { const T2 = new Float64Array(T.length * 2); T2.set(T); T = T2; }
    T.set(F, nT * 6); nT++;
  });
  return pack();
}

// ------------------------------------------------------------------ the grass system
export class Grass {
  constructor(game) {
    this.g = game;
    const P = PRESETS[game.quality.key];
    this.on = !!P && !!(game.ground && game.ground.texture);
    if (!this.on) return;
    this.P = P;
    const world = game.world;
    const [bx0, bz0, bx1, bz1] = world.bounds.map(v => v / 10);
    this.bounds = [bx0, bz0, bx1, bz1];
    const t0 = performance.now();
    this.tris = landmarkFootprints(game);
    this.index = new FeatureIndex(world, this.tris);
    this.indexMs = performance.now() - t0;

    // mask: double-buffered CPU raster + RG8 texture
    const N = Math.round(P.mask / P.res);
    this.N = N; this.res = P.res; this.size = N * P.res;
    this.front = new Uint16Array(N * N); this.back = new Uint16Array(N * N);
    this.raster = new MaskRaster(N, P.res);
    this.maskTex = new THREE.DataTexture(new Uint8Array(this.front.buffer), N, N, THREE.RGFormat, THREE.UnsignedByteType);
    this.maskTex.magFilter = this.maskTex.minFilter = THREE.LinearFilter;
    this.maskTex.generateMipmaps = false; this.maskTex.unpackAlignment = 2;
    this.maskTex.wrapS = this.maskTex.wrapT = THREE.ClampToEdgeWrapping;
    this.mx0 = 1e9; this.mz0 = 1e9; this.maskVer = 0; this.repaintMs = 0; this.job = null;

    const shared = {
      uNoise: U.uNoise, uTime: U.uTime, uWind: U.uWind,
      uLand: { value: game.ground.texture },
      uBounds: { value: new THREE.Vector4(bx0, bz0, bx1 - bx0, bz1 - bz0) },
      uMask: { value: this.maskTex },
      uMaskXf: { value: new THREE.Vector4(0, 0, 1 / this.size, 0) },
    };
    this.shared = shared;
    this.sets = [this.makeSet(false, P.near, P), this.makeSet(true, P.far, P)];
    this.lastCam = new THREE.Vector3(1e9, 0, 0); this.lastQ = new THREE.Quaternion(); this.lastVer = -1; this.lastFov = 0;
    this.frustum = new THREE.Frustum(); this.m4 = new THREE.Matrix4();
  }

  makeSet(far, S, P) {
    const geo = tuftGeometry(S.blades, S.rows, far ? 7 : 3, !far);
    const inst = new THREE.InstancedBufferAttribute(new Float32Array(S.cap * 2), 2);
    inst.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aCell', inst);
    geo.instanceCount = 0;
    const R = far ? S.R : P.near.R;
    const own = {
      uGA: { value: new THREE.Vector4(S.cell, P.near.R, P.xf, P.far.R) },
      uGB: { value: new THREE.Vector4(S.h, S.w, 0.002, S.thin || 1) },
    };
    const mat = grassMaterial(far, this.shared, own);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = far ? 'grass-far' : 'grass-near';
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.visible = false;
    mesh.renderOrder = -1;   // before the ground, so depth testing skips ground shading under the blades
    this.g.scene.add(mesh);
    // cell offsets around the camera cell, nearest first
    const K = Math.ceil(R / S.cell) + 2, pat = [];
    for (let i = -K; i <= K; i++) for (let j = -K; j <= K; j++) { const dd = Math.hypot(i, j) * S.cell; if (dd <= R + 2 * S.cell) pat.push([dd, i, j]); }
    pat.sort((a, b) => a[0] - b[0]);
    const offs = new Int16Array(pat.length * 2); pat.forEach((p, k) => { offs[2 * k] = p[1]; offs[2 * k + 1] = p[2]; });
    return { far, S, geo, inst, mesh, own, offs, count: 0, rMin: far ? P.near.R - P.xf : 0, rMax: R };
  }

  // ---------------------------------------------------------------- mask painting
  // A repaint rasterises every feature near the new window into the back buffer, a slice per frame (time-boxed), then
  // swaps it in. It starts well before the old window stops covering the ring; a jump (teleport) finishes it at once.
  beginRepaint(cx, cz) {
    const snap = 4, half = this.size / 2;
    const x0 = Math.round((cx - half) / snap) * snap, z0 = Math.round((cz - half) / snap) * snap;
    this.raster.begin(this.back, x0, z0, this.bounds);
    this.job = { x0, z0, refs: this.index.query(x0, z0, x0 + this.size, z0 + this.size), k: 0, ms: 0 };
  }
  runRepaint(budget) {
    const t0 = performance.now(), job = this.job, R = this.raster, w = this.g.world, refs = job.refs;
    while (job.k < refs.length) {
      const ref = refs[job.k++], type = Math.floor(ref / 16777216), i = ref % 16777216;
      if (type === T_AREA) { const a = w.areas[i]; R.poly([a[1], ...a[2]], sandKind(w, a) === 'lawn' ? LAWN : AREA_VAL[a[0]] || 0); if (a[0] === 'stadium') for (const b of w.areas) if (b[0] === 'pitch' && meets(a[1], b[1])) R.poly([b[1]], 0); }   // (the lawn round Altgeld Hall, filed as a site)
      else if (type === T_PAVED) { const V = w._paved; R.convex(V.xz, V.from[i], V.from[i + 1], 0.05, 0); }
      else if (type === T_BLDG) R.poly([w.b[i][0]], 0);
      else if (type === T_WATER) { const r = w.water[i]; R.polyline(r[1], Math.max(1.5, r[0] / 20) + 0.1, 0); }
      else if (type === T_RAIL) R.polyline(w.rail[i], 1.7, 0);
      else if (type === T_TRI) R.poly([this.tris.get(i)], 0);
      else if (type === T_CUT) R.poly([this.cuts[i]], 0);
      else if (type === T_LTRI) R.poly([this.lt.subarray(i * 6, i * 6 + 6)], 0);
      if ((job.k & 15) === 0 && performance.now() - t0 > budget) break;
    }
    job.ms += performance.now() - t0;
    if (job.k < refs.length) return;
    const t = this.front; this.front = this.back; this.back = t;
    this.maskTex.image.data = new Uint8Array(this.front.buffer);
    this.maskTex.needsUpdate = true;
    this.mx0 = job.x0; this.mz0 = job.z0; this.maskVer++;
    this.shared.uMaskXf.value.set(job.x0, job.z0, 1 / this.size, 0);
    this.repaintMs = job.ms; this.job = null;
  }
  repaint(cx, cz) { this.beginRepaint(cx, cz); this.runRepaint(Infinity); }
  // footprints added after load (decimetre rings [x0, z0, x1, z1, ...], e.g. the steam-tunnel hatches): no blades
  // through them. The window repaints on the next frame.
  cut(rings) {
    if (!this.on) return;
    this.cuts = this.cuts || [];
    for (const f of rings) { this.index.add(T_CUT, this.cuts.length, f, 0); this.cuts.push(f); }
    this.job = null; this.mx0 = 1e9;
  }

  // landmarks built after load (streaming.js): their paving, steps and plinths keep the lawn out too. Their triangles
  // go into one growing packed array (not an array each); the mask repaints in the background if they are in view.
  // (pause: a promise of when to go on; without it all is done at once. What is found is kept in step with the index, so
  // the grass may be painted in between)
  async addLandmarks(batch, pause = null) {
    if (!this.on) return;
    let T = new Float64Array(6 * 4096), m = 0; const box = [Infinity, Infinity, -Infinity, -Infinity];
    const sink = (F) => { if ((m + 1) * 6 > T.length) { const t2 = new Float64Array(T.length * 2); t2.set(T); T = t2; } T.set(F, m * 6); m++; };
    for (const _ of landmarkSteps(batch, sink)) if (pause) await pause();
    for (let k = 0; k < m;) {
      const z = pause ? Math.min(m, k + 1024) : m, from = this.nLt || 0, n = from + z - k; let lt = this.lt || (this.lt = new Float64Array(6 * 16384));
      if (n * 6 > lt.length) { const l2 = new Float64Array(Math.max(lt.length * 2, n * 6)); l2.set(lt); lt = this.lt = l2; }
      lt.set(T.subarray(k * 6, z * 6), from * 6); this.nLt = n; k = z;
      for (let i = from; i < n; i++) {
        const F = lt.subarray(i * 6, i * 6 + 6); this.index.add(T_LTRI, i, F, 0);
        for (let q = 0; q < 6; q += 2) { const x = F[q] / 10, y = F[q + 1] / 10; if (x < box[0]) box[0] = x; if (x > box[2]) box[2] = x; if (y < box[1]) box[1] = y; if (y > box[3]) box[3] = y; }
      }
      if (pause) await pause();
    }
    // in the window the lawn is drawn from (or the one being painted)? paint it again, a little each frame
    const w = this.job || { x0: this.mx0, z0: this.mz0 };
    if (m && box[2] >= w.x0 && box[0] <= w.x0 + this.size && box[3] >= w.z0 && box[1] <= w.z0 + this.size) { const c = this.g.camera.position; this.beginRepaint(c.x, c.z); }
  }

  maskAt(x, z) {
    const i = Math.floor((x - this.mx0) / this.res), j = Math.floor((z - this.mz0) / this.res);
    if (i < 0 || j < 0 || i >= this.N || j >= this.N) return 0;
    return this.front[j * this.N + i] & 0xff;
  }

  // ---------------------------------------------------------------- per-frame instance lists
  fill(set, cam, planes) {
    const { S, offs, inst } = set, c = S.cell, out = inst.array;
    const ccx = Math.floor(cam.x / c), ccz = Math.floor(cam.z / c);
    const rad = c * 0.71 + 0.2, hy = 0.08, dy2 = (cam.y - hy) * (cam.y - hy);
    const rMax = set.rMax + rad, rMin = Math.max(0, set.rMin - rad), breakD = set.rMax + 3 * c;
    const hc = c * 0.5 + 0.05;
    let n = 0;
    for (let k = 0; k < offs.length; k += 2) {
      const oi = offs[k], oj = offs[k + 1];
      if ((oi * oi + oj * oj) * c * c > breakD * breakD) break;
      const gx = ccx + oi, gz = ccz + oj;
      const x = (gx + 0.5) * c, z = (gz + 0.5) * c;
      const dx = x - cam.x, dz = z - cam.z, d2 = dx * dx + dz * dz + dy2;
      if (d2 > rMax * rMax || d2 < rMin * rMin) continue;
      let vis = true;
      for (let p = 0; p < 6; p++) { const pl = planes[p]; if (pl.normal.x * x + pl.normal.y * hy + pl.normal.z * z + pl.constant < -rad) { vis = false; break; } }
      if (!vis) continue;
      if (!(this.maskAt(x, z) || this.maskAt(x - hc, z - hc) || this.maskAt(x + hc, z - hc) || this.maskAt(x - hc, z + hc) || this.maskAt(x + hc, z + hc))) continue;
      out[2 * n] = gx; out[2 * n + 1] = gz; n++;
      if (n >= S.cap) break;
    }
    set.count = n;
    set.geo.instanceCount = n;
    inst.clearUpdateRanges(); inst.addUpdateRange(0, Math.max(2, n * 2)); inst.needsUpdate = true;
    set.mesh.visible = n > 0;
  }

  // The ring follows the camera rather than `focus` (it is what is drawn): the over-the-shoulder view in play, the free
  // camera in photo mode. Above ~0.6 x the ring radius (the title flyover) blades would be sub-pixel, so it hides.
  update(dt, focus) {
    if (!this.on) return;
    const cam = this.g.camera;
    cam.updateMatrixWorld();
    const cp = cam.position;
    const hide = cp.y > this.P.far.R * 0.6 || U.uSnow.value > 0.97;
    if (hide) { for (const s of this.sets) s.mesh.visible = false; this.lastVer = -1; return; }
    // keep the mask window around the camera: start a repaint when it drifts ~1/5 of the window from the centre;
    // past the point where the window no longer covers the whole ring, finish it synchronously
    const half = this.size / 2, hard = half - this.P.far.R - 1, soft = hard - 7;
    const drift = Math.max(Math.abs(cp.x - this.mx0 - half), Math.abs(cp.z - this.mz0 - half));
    if (this.job && Math.max(Math.abs(cp.x - this.job.x0 - half), Math.abs(cp.z - this.job.z0 - half)) > soft) this.job = null;
    if (!this.job && drift > soft) this.beginRepaint(cp.x, cp.z);
    if (this.job) this.runRepaint(drift > hard ? Infinity : 2);
    // pixel footprint for the minimum blade width
    const hpx = Math.max(1, this.g.renderer.domElement.height);
    const minW = 1.3 * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / hpx;
    for (const s of this.sets) s.own.uGB.value.z = minW;
    const moved = cp.distanceToSquared(this.lastCam) > 1e-6 || Math.abs(cam.quaternion.dot(this.lastQ)) < 0.999999 ||
      this.lastVer !== this.maskVer || this.lastFov !== cam.fov || this.lastAspect !== cam.aspect;
    if (!moved) { for (const s of this.sets) s.mesh.visible = s.count > 0 && !(s.far && this.farOff); return; }
    this.lastCam.copy(cp); this.lastQ.copy(cam.quaternion); this.lastVer = this.maskVer; this.lastFov = cam.fov; this.lastAspect = cam.aspect;
    this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.m4);
    for (const s of this.sets) this.fill(s, cp, this.frustum.planes);
    if (this.farOff) this.sets[1].mesh.visible = false;
  }

  // Auto graphics: the far ring (blades from ~10 m out to ~40 m) can go; the painted lawn carries the distance
  setFar(on) { this.farOff = !on; if (this.on && !on) this.sets[1].mesh.visible = false; this.lastVer = -1; }

  stats() {
    if (!this.on) return { on: false };
    const tris = this.sets.reduce((a, s) => a + s.count * s.geo.userData.tris, 0);
    return { near: this.sets[0].count, far: this.sets[1].count, tris, repaintMs: +this.repaintMs.toFixed(2), indexMs: +this.indexMs.toFixed(1) };
  }
}
