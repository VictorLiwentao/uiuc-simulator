// Shared procedural materials. Everything is a MeshStandardMaterial patched with onBeforeCompile so it gets
// physically based sun + sky light, shadows and the shared horizon fog. No photo textures.
import * as THREE from 'three';
import { U, fogify } from './env.js';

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
export const GLSL_SURFACE = `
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
    c *= 0.95 + 0.09 * var;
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
  return c;
}
`;

const cache = new Map();

// A world-space procedural material for hand-built landmark parts.
// opts: { color, kind (0 brick,1 stone,2 smooth,3 siding,4 glass,5 metal,6 roof tiles/slate), top (gradient top colour),
//         y0, y1 (gradient range), rough, metal, emissiveNight (window glow) }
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
  vec3 c = base * mix(1.0, 0.8 + 0.38 * v1, 0.4 + 0.6 * fade);
  c = mix(c, c * vec3(1.08, 0.99, 0.86), v2 * 0.8);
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
  const top = new THREE.Color(opts.top ?? opts.color ?? '#b0a898');
  fogify(m, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uNight = U.uNight;
    shader.uniforms.uTop = { value: top };
    shader.uniforms.uGY = { value: new THREE.Vector2(opts.y0 ?? 0, opts.y1 ?? 20) };
    shader.uniforms.uKind = { value: kind };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLW; varying vec3 vLN;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 lwp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lwp = instanceMatrix * lwp;
        #endif
        vLW = (modelMatrix * lwp).xyz; vLN = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; uniform float uNight; uniform vec3 uTop; uniform vec2 uGY; uniform float uKind;
        varying vec3 vLW; varying vec3 vLN;
        ${GLSL_NOISE}
        ${GLSL_SURFACE}
        ${GLSL_ROCK}
        ${GLSL_WEATHER}`)
      .replace('#include <map_fragment>', `
        vec3 an = abs(normalize(vLN));
        vec2 fuv = an.x > an.z ? vec2(vLW.z, vLW.y) : vec2(vLW.x, vLW.y);
        if (an.y > 0.8) fuv = vLW.xz;
        float gt = smoothstep(uGY.x, uGY.y, vLW.y);
        vec3 baseC = mix(diffuseColor.rgb, uTop, gt);
        float pr = 0.9;
        if (uKind < 3.5) baseC = surfacePattern(baseC, fuv, uKind, 0.0, pr);
        else if (uKind > 6.5) baseC = rockFaced(baseC, fuv);
        else if (uKind > 5.5) { float r = fract(vLW.y * 5.0 + nz(fuv * vec2(4.0, 1.0)) * 0.3); baseC *= 0.86 + 0.14 * smoothstep(0.0, 0.3, r); baseC *= 0.92 + 0.12 * nz(fuv * 6.0); }
        else if (uKind > 4.5) baseC *= 0.9 + 0.15 * fbm3(fuv * 0.8);
        if (an.y < 0.8) baseC *= mix(0.74, 1.0, smoothstep(0.0, 1.6, vLW.y)); // contact shading at the wall base
        float wR = roughness;
        baseC = weatherSurface(baseC, wR, vLW.xz, normalize(vLN).y, uKind > 3.5 && uKind < 4.5 ? 0.5 : 1.0);
        diffuseColor.rgb = baseC;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wR;');
  });
  m.userData.kind = kind;
  cache.set(key, m);
  return m;
}

// Common palette for landmarks (sRGB hex). Landmark authors may pass their own.
export const PALETTE = {
  brick: '#8e4632', brickDark: '#7a3a29', brickLight: '#a35a3e', tanBrick: '#b88a62',
  limestone: '#d8cdb4', limestoneDark: '#bfb397', sandstone: '#b99a86', granite: '#9c8f86',
  slate: '#4b5257', clayTile: '#8a4a30', copper: '#6fa08d', bronze: '#5a4630', glass: '#2c3940',
  concrete: '#b9b4aa', whitePaint: '#ece8df', darkMetal: '#2f3236', wood: '#6b4a32', gold: '#c8a24a',
};
