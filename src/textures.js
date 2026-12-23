// Photo material textures (ambientCG, CC0; packed by tools/pack_textures.py) as two texture arrays shared by every
// shader through U: uTexC (colour, sRGB) and uTexN (R, G = normal x, y; B = roughness). They stream in after the
// game starts; until then (and on Low quality) uTexOn stays 0 and the shaders keep their procedural look.
// GLSL_TEX gives shaders texAlb / texNR / texN3 by layer: see LAYER below for the order.
import * as THREE from 'three';
import { U } from './env.js';
import { fetchJSON, fetchBlob } from './net.js';
import { nextFrame, nextTask } from './frame.js';

export const LAYER = { brick: 0, brick2: 1, ashlar: 2, tanbrick: 3, concrete: 4, asphalt: 5, grass: 6, ground: 7, bark: 8, slate: 9 };
const NL = 10;
U.uTexC = { value: null }; U.uTexN = { value: null }; U.uTexOn = { value: 0 };
U.uTexMean = { value: Array.from({ length: NL }, () => new THREE.Vector3(0.5, 0.5, 0.5)) };
U.uTexM = { value: new Float32Array(NL).fill(1) };     // metres per tile

export const GLSL_TEX = `
uniform highp sampler2DArray uTexC; uniform highp sampler2DArray uTexN; uniform float uTexOn;
uniform vec3 uTexMean[${NL}]; uniform float uTexM[${NL}];
// colour detail around 1.0: the photo divided by its mean, so the caller's own colour stays the base
vec3 texDetail(vec2 m, int L) { return texture(uTexC, vec3(m / uTexM[L], float(L))).rgb / uTexMean[L]; }
vec3 texAlb(vec2 m, int L) { return texture(uTexC, vec3(m / uTexM[L], float(L))).rgb; }
// tangent-space normal (xyz) and roughness (w)
vec4 texNR(vec2 m, int L) { vec3 t = texture(uTexN, vec3(m / uTexM[L], float(L))).rgb; vec2 n = t.xy * 2.0 - 1.0; return vec4(n, sqrt(max(0.0, 1.0 - dot(n, n))), t.z); }
`;

let started = false;
// Load once (call after the first frame). The files are 512; a phone on Low asks for 256 (a quarter of the GPU memory,
// ~7 MB instead of ~28 MB, and no visible loss on a phone screen).
export async function loadTextures(renderer, instant = false, base = window.__TEX || './data/tex/', size = 0) {
  if (started) return; started = true;
  try {
    const man = await fetchJSON(base + 'manifest.json');
    const S = size && size < man.size ? size : man.size, N = man.layers.length;
    const col = new Uint8Array(S * S * 4 * N), nrm = new Uint8Array(S * S * 4 * N);
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const img = async (url) => createImageBitmap(await fetchBlob(url));
    const means = [], bind = (tc, tn) => { means.forEach((c, i) => U.uTexMean.value[i].set(c.r, c.g, c.b)); U.uTexC.value = tc; U.uTexN.value = tn; };   // (the means together with the photos: the grey placeholder divided by a dark photo's mean was white)
    for (let i = 0; i < N; i++) {
      const L = man.layers[i];
      for (const [suffix, dst] of [['_c.jpg', col], ['_n.jpg', nrm]]) {
        const bm = await img(base + L.key + suffix);
        g.drawImage(bm, 0, 0, S, S); bm.close && bm.close();
        dst.set(g.getImageData(0, 0, S, S).data, i * S * S * 4);
      }
      const c = new THREE.Color().setRGB(L.mean[0] / 255, L.mean[1] / 255, L.mean[2] / 255, THREE.SRGBColorSpace);
      means[i] = c;
      U.uTexM.value[i] = L.metres;
      await nextTask();     // keep frames flowing while decoding (frame.js: on in a background tab too)
    }
    const mk = (data, srgb) => {
      const t = new THREE.DataArrayTexture(data, S, S, N);
      t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    // once on the GPU nothing reads the pixels again (a lost GL context reloads the page): let the CPU copy go
    const free = (t) => { t.onUpdate = () => { t.image = { data: null, width: S, height: S, depth: N }; t.onUpdate = null; }; };
    const tc = mk(col, true), tn = mk(nrm, false);
    if (instant) { for (const t of [tc, tn]) { free(t); t.needsUpdate = true; } bind(tc, tn); U.uTexOn.value = 1; return; }
    // Up to the GPU ~1 MB of each a frame: all of it in one frame stalled that frame (~85 ms on a fast computer, at the
    // start of play). (Mipmaps are remade after each: generateMipmaps is part of three.js's key for the GPU texture,
    // so turning it off in between would upload those layers into another texture.)
    const per = Math.max(1, Math.floor((1 << 20) / (S * S * 4)));
    for (let i0 = 0; i0 < N; i0 += per) {
      const last = i0 + per >= N;
      for (const t of [tc, tn]) {
        for (let i = i0; i < Math.min(N, i0 + per); i++) t.addLayerUpdate(i);
        if (last) free(t);
        t.needsUpdate = true; renderer.initTexture(t);
      }
      if (!last) await nextFrame();
    }
    bind(tc, tn);
    // fade in over a second so nothing pops
    const t0 = performance.now();
    const fade = () => { U.uTexOn.value = Math.min(1, (performance.now() - t0) / 1000); if (U.uTexOn.value < 1) requestAnimationFrame(fade); };
    fade();
  } catch (e) { console.warn('photo textures unavailable', e); }
}

// a 1x1 placeholder bound until the real arrays arrive (a sampler2DArray uniform must never be null)
const ph = (v) => { const t = new THREE.DataArrayTexture(new Uint8Array([v, v, v, 255]), 1, 1, 1); t.needsUpdate = true; return t; };
U.uTexC.value = ph(128); U.uTexN.value = ph(128);

// bind the shared texture uniforms on a patched shader (every shader that includes GLSL_TEX needs this)
export function texUniforms(shader) {
  for (const k of ['uTexC', 'uTexN', 'uTexOn', 'uTexMean', 'uTexM']) shader.uniforms[k] = U[k];
}
