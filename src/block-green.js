// The rich street's leaves (block.js): what has come down from its trees (block-trees.js). Drifts of photographed leaves
// along the kerbs, round the tree pits and at the foot of the walls; single leaves strewn over road and walks, fewer in
// the wheel tracks; some always falling, some blown along the street; and those on the ground swirl up behind a bike.
// The street's other things (planters, chalk boards, iron covers, pigeons) are in block-clutter.js, started from here.
//
// Everything lies on the ground as it is drawn: heights come from footing.js, which only knows the square round the
// player, so each leaf and drift is set down for good the first time that square reaches it (before that, at
// surface.js's guess). Motion is all in the vertex shaders: nothing is uploaded once it lies.
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { RICH, TOWN, inTown, inRich, inCampus } from './block.js';
import { params } from './config.js';
import { plantRich, RICH_KINDS } from './block-trees.js';
import { Clutter, warmChalk } from './block-clutter.js';
import { LawnLeaves } from './block-lawn.js';

export const GREEN = {
  tile: 1.5,              // metres, the litter picture
  strewn: 4,            // single leaves a square metre in the open, before the bare patches
  perTree: 300, perPit: 46, perKerb: 13,   // ... and round each tree, in each pit, along each metre of kerb
  full: 26, far: 105,     // metres: all single leaves are drawn up to `full`, a tenth of them at `far`
  falling: 8, blown: 90,  // leaves in the air for each tree; along the ground
  size: 1.15,             // a touch over life size, or they are lost on a small screen
};
const base = () => window.__BLOCK || './data/block/';
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return (hash2(i, j) * (1 - u) + hash2(i + 1, j) * u) * (1 - v) + (hash2(i, j + 1) * (1 - u) + hash2(i + 1, j + 1) * u) * v; };

// ---------------------------------------------------------------- pictures
const bitmap = async (f) => createImageBitmap(await (await fetch(base() + f)).blob());
function pixels(b) { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; b.close(); c.width = c.height = 1; return d; }
// a colour picture and its mask as one texture with its own mip levels. keep: the leaves' edges are cut at half, and every
// level cuts off as much as the first (or crowns get thinner the further off they are)
async function masked(tex, c, a, keep, aniso) {
  const [bc, ba] = await Promise.all([bitmap(c), bitmap(a)]), N = bc.width, M = bc.height, D = pixels(bc), A = pixels(ba), d = new Uint8Array(D.buffer.slice(0));
  for (let i = 3; i < d.length; i += 4) d[i] = A[i - 3];
  const share = (d) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++; return n / (d.length / 4); };
  const mips = [{ data: d, width: N, height: M }], want = keep ? share(d) : 0;
  for (let w = N, h = M, p = d; w > 1 || h > 1;) {
    const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), q = new Uint8Array(W * H * 4), sx = w > 1 ? 4 : 0, sy = h > 1 ? w * 4 : 0;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * (h > 1 ? 2 : 1) * w + x * (w > 1 ? 2 : 1)) * 4; for (let k = 0; k < 4; k++) q[o++] = (p[s + k] + p[s + sx + k] + p[s + sy + k] + p[s + sx + sy + k] + 2) >> 2; }
    p = q; w = W; h = H; let out = q;
    if (keep && W > 4) {
      const n = new Uint32Array(256); for (let i = 3; i < q.length; i += 4) n[q[i]]++;
      let t = 255, m = 0; while (t > 1 && m + n[t] <= want * W * H) m += n[t--];
      const f = Math.min(2.2, 127.5 / t); if (f > 1.02) { out = q.slice(); for (let i = 3; i < out.length; i += 4) out[i] = Math.min(255, out[i] * f); }
    }
    mips.push({ data: out, width: W, height: H });
  }
  tex.dispose(); tex.image = { data: d, width: N, height: M }; tex.mipmaps = mips; tex.generateMipmaps = false; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = aniso; tex.needsUpdate = true;
}
const blank = (wrap) => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
async function plain(tex, f, aniso, wrap) { const b = await bitmap(f); tex.dispose(); tex.image = b; tex.flipY = false; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = aniso; if (wrap) tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true; }

const ZONE_AT = [(TOWN[0] + TOWN[2]) / 2, (TOWN[1] + TOWN[3]) / 2, Math.hypot(TOWN[2] - TOWN[0], TOWN[3] - TOWN[1]) / 2];   // its middle, and how far its corners are
export const GREEN_ON = RICH && params.get('green') !== '0';   // (?green=0: the rich street without its trees, leaves and clutter)
const TEX = GREEN_ON ? { leaves: blank(), litter: blank(true), litterN: new THREE.Texture(), iron: blank(), ironN: new THREE.Texture() } : null;
let loading = null;
export function loadGreen(quality) {
  if (!GREEN_ON) return Promise.resolve();
  const a = Math.min(8, quality.aniso || 4);
  return loading || (loading = Promise.all([masked(TEX.leaves, 'leaves_c.jpg', 'leaves_a.jpg', true, a), masked(TEX.litter, 'litter_c.jpg', 'litter_a.jpg', false, a), plain(TEX.litterN, 'litter_n.jpg', a, true), masked(TEX.iron, 'iron_c.jpg', 'iron_a.jpg', false, a), plain(TEX.ironN, 'iron_n.jpg', a)]).then(() => { TEX.done = true; }, (e) => { loading = null; console.warn('rich street: leaves', e); }));
}
// main.js, right after the trees are made
export function richTrees(trees) { if (GREEN_ON) plantRich(trees, TEX.leaves); }

// ---------------------------------------------------------------- a leaf: two halves folded along the midrib
function leafGeo() {
  const g = new THREE.BufferGeometry(), pos = [], uv = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { pos.push(i / 2 - 0.5, 0, 0.5 - j); uv.push(i / 2, 1 - j); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  return g;
}
// single leaves in the atlas's last row (pack_green.py): 0-7 maple, 8-13 pointed ones, 14-15 sprigs; [picture, size in metres]
const MAPLE = [[0, 0.17], [1, 0.18], [2, 0.18], [4, 0.17]], RED = [[3, 0.17], [5, 0.17], [6, 0.16], [1, 0.17]], POINT = [[8, 0.082], [9, 0.085], [10, 0.08], [13, 0.075]], RUST = [[11, 0.08], [12, 0.085], [10, 0.08]], SPRIG = [[14, 0.15], [15, 0.14], [8, 0.04], [9, 0.035], [8, 0.035]], DRY = [[7, 0.15], [11, 0.075], [12, 0.075]];
const OF = { 'locust-gold': SPRIG, 'maple-gold': MAPLE, 'maple-amber': [...MAPLE, ...RED], 'maple-red': RED, 'elm-gold': POINT, 'elm-rust': RUST };
const cellOf = (i, out, o) => { out[o] = (i >> 2) * 0.25 + (i & 1) * 0.125; out[o + 1] = 0.75 + ((i & 3) >> 1) * 0.125; };
// for whatever else is made of leaves (block-lawn.js, play/leaves.js): their pictures, a leaf's shape, which are which
export const LEAF_KIT = { tex: TEX, geo: leafGeo, cellOf, gold: MAPLE, red: RED, elm: POINT, rust: RUST, sprig: SPRIG, dry: DRY };
const PUFFS = 8;
const uPuff = { value: Array.from({ length: PUFFS }, () => new THREE.Vector4(0, 0, -99, 0)) };   // x, z, when, how hard

const LEAF_VS = /* glsl */`
uniform float uTime; uniform vec2 uWind; uniform vec4 uPuff[${PUFFS}];
attribute vec4 aLeaf, aMove;     // atlas corner, curl, a number of its own; (flying) height, seconds, phase, way
varying float vDim;
mat3 turn(vec3 a) { vec3 s = sin(a), c = cos(a); return mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y) * mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x) * mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0); }
`;
const LEAF_POS = /* glsl */`
  vec3 transformed = position; vDim = 1.0;
  transformed.y += aLeaf.z * (4.0 * position.x * position.x - 0.35) + aLeaf.z * 0.5 * position.z * position.z;
  vMapUv = aLeaf.xy + uv * 0.125;
  objectNormal = normalize(vec3(-aLeaf.z * 4.0 * position.x, 1.0, 0.0));
  vec3 off = vec3(0.0); float s0 = aLeaf.w;
  #ifdef LEAF_FLY
  {
    float sz = length(instanceMatrix[0].xyz), t = fract(uTime / aMove.y + aMove.z), gust = 0.75 + 0.25 * sin(uTime * 0.7 + s0 * 40.0);
    if (aMove.x > 0.0) {      // down from a crown: it slips from side to side, turns over, lands and lies a while
      float f = min(1.0, t / 0.72), k = 1.0 - f, h = aMove.x * k, sw = sin(f * 21.0 + s0 * 30.0) * min(1.0, h * 0.7);
      off = vec3(-uWind.x * h * 0.32 + sw * 0.32, h + abs(cos(f * 21.0 + s0 * 30.0)) * 0.1 * min(1.0, h), -uWind.y * h * 0.32 + cos(f * 17.0 + s0 * 9.0) * 0.28 * min(1.0, h));
      transformed = turn(vec3(sw * 1.3, f * 9.0 * (s0 - 0.5) + s0 * 6.0, (f * 14.0 + s0 * 7.0) * smoothstep(0.0, 0.12, k) * step(0.45, s0) + sw * 0.8)) * transformed;
      vDim = smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.94, t);
    } else {                  // along the ground with the wind, in hops
      vec2 w = normalize(uWind + vec2(0.001, 0.0)); float go = t + 0.035 * sin(t * 25.0 + s0 * 20.0), hop = abs(sin(t * (14.0 + 9.0 * s0) + s0 * 6.0));
      off = vec3(w.x, 0.0, w.y) * (go - 0.5) * aMove.w + vec3(-w.y, 0.0, w.x) * sin(t * 9.0 + s0 * 12.0) * 0.5; off.y = hop * hop * (0.06 + 0.3 * s0 * s0);
      transformed = turn(vec3(t * 40.0 * (0.4 + s0), s0 * 6.283, t * 23.0 * (s0 - 0.5))) * transformed; off.y += 0.35 * sz * abs(sin(t * 40.0 * (0.4 + s0)));
      vDim = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.92, t);
    }
    transformed *= vDim; off /= sz; transformed += off;
  }
  #else
  {
    vec3 c = instanceMatrix[3].xyz; float roll = 0.0;
    for (int i = 0; i < ${PUFFS}; i++) {
      vec4 p = uPuff[i]; float a = uTime - p.z; if (a < 0.0 || a > 2.4) continue;
      vec2 d = c.xz - p.xy; float r = length(d), k = p.w * smoothstep(1.7, 0.3, r) * (0.45 + 0.75 * fract(s0 * 17.3)), u = a / (0.8 + 1.5 * fract(s0 * 7.7));
      if (k < 0.03 || u > 1.0) continue;
      float up = 4.0 * u * (1.0 - u) * pow(1.0 - u, 0.6), an = u * 7.0 * (s0 > 0.5 ? 1.0 : -1.0);
      vec2 q = d / max(r, 0.05); q = vec2(q.x * cos(an) - q.y * sin(an), q.x * sin(an) + q.y * cos(an));
      off += vec3(q.x * 0.55, 1.35, q.y * 0.55) * up * k; roll += k * u * (1.0 - u) * 30.0;
    }
    if (roll > 0.0) { transformed = turn(vec3(roll, roll * 0.6, 0.0)) * transformed; vec3 sc = vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz)); transformed += (transpose(mat3(instanceMatrix)) * off) / sc; }
  }
  #endif
`;
function leafMaterial(fly, a2c) {
  const m = new THREE.MeshStandardMaterial({ map: TEX.leaves, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 });
  m.alphaToCoverage = a2c; Object.assign(m.defines, { SUN_CLOSE: '', SHADOW_ONE_TAP: '' }, fly ? { LEAF_FLY: '' } : {});
  return fogify(m, (shader) => {
    shader.uniforms.uTime = U.uTime; shader.uniforms.uWind = U.uWind; shader.uniforms.uPuff = uPuff;
    // (the leaf is shaped before its normal is used)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n' + LEAF_VS)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);\n' + LEAF_POS).replace('#include <begin_vertex>', '')
      .replace('#include <uv_vertex>', '');
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= 1.12;');
  });
}

// ---------------------------------------------------------------- drifts: a strip of the litter picture, thinned leaf by leaf
function driftMaterial(a2c) {
  const m = new THREE.MeshStandardMaterial({ map: TEX.litter, roughness: 0.7, metalness: 0, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  m.alphaToCoverage = a2c;
  return fogify(m, (shader) => {
    shader.uniforms.uLitN = { value: TEX.litterN };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD; varying float vD; varying vec2 vXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vD = aD; vXZ = position.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uLitN; varying float vD; varying vec2 vXZ; vec3 gLitN;
float lh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ln(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `
  {
    // two turns of the tile, patch by patch, so it does not repeat along a kerb
    vec2 q = vXZ / ${GREEN.tile.toFixed(2)}; float w = ln(vXZ * 0.9 + 7.3); vec2 gx = dFdx(q), gy = dFdy(q);
    mat2 T = w > 0.5 ? mat2(-0.6, 0.8, -0.8, -0.6) : mat2(1.0); q = T * q + (w > 0.5 ? 0.37 : 0.0);
    vec4 t = textureGrad(map, q, T * gx, T * gy); vec3 n = textureGrad(uLitN, q, T * gx, T * gy).xyz * 2.0 - 1.0; n.xy = n.xy * T;
    float d = vD * (0.72 + 0.75 * ln(vXZ * 1.7)) + (ln(vXZ * 5.1) - 0.5) * 0.35 * min(1.0, vD * 3.0);
    float k = t.a - 1.0 + d; if (vD <= 0.004) k = -1.0;
    diffuseColor.rgb *= t.rgb * 1.05;
    #ifdef ALPHA_TO_COVERAGE
    diffuseColor.a = clamp(k / max(fwidth(k), 0.02) + 0.5, 0.0, 1.0); if (t.a < 0.02) diffuseColor.a = 0.0;
    #else
    diffuseColor.a = step(0.0, k);
    #endif
    if (diffuseColor.a <= 0.0) discard;
    gLitN = normalize(vec3(n.x * 0.9, 1.0, -n.y * 0.9));
  }`).replace('#include <alphatest_fragment>', '')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gLitN, 0.0)).xyz);');
  });
}

// ---------------------------------------------------------------- the streets in the zone
export function richStreets(world) {
  const S = [];
  for (const [cls, wdm, f] of world.roads) if (cls <= 1) for (let i = 2; i < f.length; i += 2) {
    const ax = f[i - 2] / 10, az = f[i - 1] / 10, bx = f[i] / 10, bz = f[i + 1] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    const Z = TOWN; if (Math.max(ax, bx) < Z[0] || Math.min(ax, bx) > Z[2] || Math.max(az, bz) < Z[1] || Math.min(az, bz) > Z[3]) continue;
    S.push({ ax, az, tx: (bx - ax) / L, tz: (bz - az) / L, L, hw: wdm / 20, cls });
  }
  return S;
}
// the street nearest to a spot: how far along and across it (metres right of its middle), or null beyond `max`
export function across(S, x, z, max = 30) {
  let best = null, bd = max;
  for (const s of S) { const u = (x - s.ax) * s.tx + (z - s.az) * s.tz, v = -(x - s.ax) * s.tz + (z - s.az) * s.tx, o = Math.max(0, -u, u - s.L), d = Math.hypot(v, o) - s.hw; if (d < bd) { bd = d; best = { s, u, v }; } }
  return best;
}

export class BlockGreen {
  constructor(game) {
    this.g = game; this.on = false; this.built = false; this.group = new THREE.Group(); this.group.name = 'block-green'; this.group.visible = false; game.scene.add(this.group);
    this.v = -1; this.puff = 0; this.px = this.pz = 1e9; this.wait = []; warmChalk();
  }
  // the leaves' materials, one of each for street and lawns
  lying() { return this.lieM || (this.lieM = leafMaterial(false, !!this.g.quality.aa)); }
  litterMat() { return this.litM || (this.litM = driftMaterial(!!this.g.quality.aa)); }
  near(p, m) { const Z = TOWN; return p.x > Z[0] - m && p.x < Z[2] + m && p.z > Z[1] - m && p.z < Z[3] + m; }
  update(dt, focus) {
    const g = this.g, on = !g.indoors && this.near(focus, 170); if (this.group.visible !== on) this.group.visible = on;
    if (!loading && (this.near(focus, 420) || inCampus(focus.x, focus.z, 200))) loadGreen(g.quality);
    if (TEX.done && !g.arriving) { if (!this.lawn && g.trees) this.lawn = new LawnLeaves(g, { leafGeo, cellOf, noise, mat: this.lying(), drift: this.litterMat(), sets: { gold: MAPLE, red: RED, elm: POINT, rust: RUST, sprig: SPRIG, dry: DRY } }); if (this.lawn) this.lawn.update(focus); this.ride(); }
    if (!on) return;
    if (!this.begun && TEX.done && !g.arriving) { this.begun = true; const me = this; g.chores.add(function* () { me.streets = richStreets(g.world); yield; yield* me.strew(); yield* me.drifts(); yield; me.fly(); me.built = true; }); }
    if (!this.built) return;
    // pots and boards once the houses along the street stand (before that a plain block is in each one's place); not for ever: one may never come
    if (!this.clutter && (g.landmarks.ready(ZONE_AT[0], ZONE_AT[1], ZONE_AT[2]) || (this.waited = (this.waited || 0) + dt) > 20)) this.clutter = new Clutter(g, this, TEX);
    this.settle(); this.thin(focus); if (this.clutter) this.clutter.update(dt, focus);
  }
  // fewer single leaves further off, whole patches at a time
  thin(p) {
    const snow = U.uSnow.value > 0.4;
    for (const c of this.chunks) { const d = Math.max(0, Math.abs(p.x - c.x) - c.r, Math.abs(p.z - c.z) - c.r), k = 1 - 0.9 * smooth(GREEN.full, GREEN.far, d); c.mesh.count = snow ? 0 : Math.ceil(c.n * k); c.mesh.visible = c.mesh.count > 0 && d < GREEN.far * 1.5; }
    if (this.drift) this.drift.visible = !snow; if (this.air) this.air.visible = U.uSnow.value < 0.2;
  }
  // a bike (or a fast runner) leaves a wake
  ride() {
    const P = this.g.player; if (this.g.state !== 'play' || !P.onGround || P.speed < 3.2 || !inRich(P.pos.x, P.pos.z)) return;
    if (Math.hypot(P.pos.x - this.px, P.pos.z - this.pz) < 0.75) return;
    this.px = P.pos.x; this.pz = P.pos.z; uPuff.value[this.puff++ % PUFFS].set(P.pos.x - Math.sin(P.facing) * 0.5, P.pos.z + Math.cos(P.facing) * 0.5, U.uTime.value, Math.min(1, (P.speed - 2) / 7) * (U.uWet.value > 0.5 ? 0.3 : 1));
  }

  // ---------------------------------------------------------------- set down on the drawn ground
  // list: { x, z, put(y) }, kept until footing.js knows that spot
  later(list) { this.wait.push(...list); this.v = -1; }
  settle() {
    const F = this.g.footing; if (!F || !F.ok || F.version === this.v) return; this.v = F.version; const left = [], dirty = new Set();
    for (const w of this.wait) { const h = F.inside(w.x, w.z) > 0.1 ? F.at(w.x, w.z) : NaN; if (h === h) { w.put(h); if (w.of) dirty.add(w.of); } else left.push(w); }
    this.wait = left; for (const a of dirty) a.needsUpdate = true;
  }
  free(x, z) { return inTown(x, z) && !this.g.collision.inside(x, z); }

  *strew() {
    const g = this.g, T = g.trees, r = rng(4), S = g.surface, W = this.streets, P = [], trees = [];
    for (let i = 0; i < T.x.length; i++) if (T.v[i] >= T.rich && inTown(T.x[i], T.z[i], 4)) trees.push({ x: T.x[i], z: T.z[i], h: T.h[i], w: T.col[i * 4 + 3], of: OF[RICH_KINDS[T.v[i] - T.rich].name] });
    this.trees = trees;
    const add = (x, z, tight) => {
      if (!this.free(x, z)) return; const a = across(W, x, z); if (!a || a.v !== a.v) return;
      const o = Math.abs(a.v), on = o < a.s.hw;
      if (!tight && on) { const lane = a.s.hw > 4.5 ? [0.85, 2.45] : [0.9, 2.5]; for (const t of lane) if (Math.abs(o - t) < 0.36 && r() < 0.6) return; }
      let t = null, bd = 60; for (const q of trees) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; t = q; } }
      const set = r() < 0.14 ? DRY : t && r() < 0.8 ? t.of : r() < 0.5 ? MAPLE : r() < 0.6 ? POINT : SPRIG;
      P.push([x, z, ...set[Math.floor(r() * set.length)]]);
    };
    for (const s of W) for (let i = 0, n = s.L * 2 * (s.hw + 5) * GREEN.strewn; i < n; i++) { if (!(i & 31)) yield; const u = r() * s.L, v = (r() - 0.5) * 2 * (s.hw + 5), x = s.ax + s.tx * u, z = s.az + s.tz * u; if (inTown(x, z, 8) && noise(x * 0.23, v * 0.34 + z * 0.2) > 0.2 + 0.55 * r()) add(s.ax + s.tx * u - s.tz * v, s.az + s.tz * u + s.tx * v); }
    for (const t of trees) { yield;
      for (let i = 0; i < GREEN.perTree * (0.6 + 0.8 * r()); i++) { const a = r() * 6.283, d = Math.sqrt(-2 * Math.log(1 - r() * 0.985)) * t.h * 0.23; add(t.x + Math.cos(a) * d + 0.7, t.z + Math.sin(a) * d); }
      for (let i = 0; i < GREEN.perPit; i++) add(t.x + (r() - 0.5) * 1.9, t.z + (r() - 0.5) * 1.9, true);
    }
    yield; this.kerbs = this.kerbLines(); yield;
    for (const K of this.kerbs) for (let i = 0; i < K.L * GREEN.perKerb; i++) { if (!(i & 31)) yield; const u = r() * K.L, w = this.heap(K, u); if (r() > w + 0.12) continue; const v = -0.05 - Math.pow(r(), 1.7) * 1.1; add(K.x + K.tx * u + K.nx * v, K.z + K.tz * u + K.nz * v, true); }
    // into patches that are drawn or not as a whole, in no order, so a part of one is an even thinning
    const C = 24, by = new Map(); for (const p of P) { const k = Math.floor(p[0] / C) + ',' + Math.floor(p[1] / C); let a = by.get(k); if (!a) by.set(k, a = []); a.push(p); }
    const geo = leafGeo(), mat = this.lying(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), s3 = new THREE.Vector3(); this.chunks = []; let total = 0;
    for (const [key, a] of by) { yield;
      const gg = geo.clone(), al = new Float32Array(a.length * 4), m = new THREE.InstancedMesh(gg, mat, a.length), arr = m.instanceMatrix, list = [];
      a.forEach(([x, z, cell, size], i) => {
        const s = size * GREEN.size * (0.75 + 0.45 * r()), e = (r() - 0.5) * 0.5, f = (r() - 0.5) * 0.5, lift = 0.007 + s * 0.22 * (Math.abs(e) + Math.abs(f)) + r() * 0.004;
        Q.setFromEuler(E.set(e, r() * 6.283, f, 'YXZ')); M.compose(V.set(x, S.guess(x, z) + lift, z), Q, s3.setScalar(s)); m.setMatrixAt(i, M);
        cellOf(cell, al, i * 4); al[i * 4 + 2] = (r() - 0.35) * 0.3; al[i * 4 + 3] = r();
        list.push({ x, z, of: arr, put: (y) => { arr.array[i * 16 + 13] = y + lift; } });
      });
      gg.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(al, 4)); m.receiveShadow = true; m.name = 'block-leaves';
      const [cx, cz] = key.split(',').map(v => (+v + 0.5) * C); m.boundingSphere = new THREE.Sphere(V.set(cx, 0.5, cz).clone(), C * 0.75); m.frustumCulled = false; m.renderOrder = 1;
      this.group.add(m); this.chunks.push({ mesh: m, n: a.length, x: cx, z: cz, r: C / 2 }); this.later(list); total += a.length;
    }
    this.total = total;
  }
  // the kerbs in the zone: { x, z, tx, tz along, nx, nz away from the road, L }, broken where a side street or a drive comes in
  kerbLines() {
    const S = this.g.surface, out = [];
    for (const s of this.streets) for (const side of [-1, 1]) {
      const nx = -s.tz * side, nz = s.tx * side, o = s.hw - 0.06; let from = -1; const step = 0.6;
      for (let u = 0; ; u += step) {
        const x = s.ax + s.tx * u + nx * o, z = s.az + s.tz * u + nz * o, k = S.road(x + nx * 0.75, z + nz * 0.75, 0.2);
        const ok = u <= s.L && inTown(x, z) && !(k >= 0 && k <= 2);
        if (ok && from < 0) from = u; if (!ok && from >= 0) { if (u - from > 1.5) out.push({ x: s.ax + s.tx * from + nx * o, z: s.az + s.tz * from + nz * o, tx: s.tx, tz: s.tz, nx, nz, L: u - step - from }); from = -1; }
        if (u > s.L) break;
      }
    }
    return out;
  }
  // how deep the leaves lie at u along a kerb: 0..1, more near trees, in heaps
  heap(K, u) {
    const x = K.x + K.tx * u, z = K.z + K.tz * u; let t = 0; for (const q of this.trees) { const d2 = (q.x - x) ** 2 + (q.z - z) ** 2; if (d2 < 200) t += Math.exp(-d2 / 42); }
    const n = noise(x * 0.31 + z * 0.17, z * 0.23 - x * 0.05), m = noise(x * 1.1 + 40, z * 1.1); return Math.min(1, (0.2 + 0.75 * Math.min(1.15, t)) * (0.35 + 0.95 * n) * (0.7 + 0.5 * m));
  }
  *drifts() {
    const pos = [], aD = [], idx = [], list = [], g = this.g, S = g.surface; let attr = null;
    const vert = (x, z, d, up, hx = x, hz = z) => { const i = pos.length / 3; pos.push(x, S.guess(hx, hz) + up, z); aD.push(d); list.push({ x: hx, z: hz, i, up }); return i; };
    // a strip along something upright: from its foot (0) out into the open, the way (-nx, -nz)
    const strip = (K, OUT, DEN, H, dens, step = 0.6) => {
      const n = Math.max(1, Math.round(K.L / step)), w = OUT.length; let prev = -1;
      for (let i = 0; i <= n; i++) {
        const u = K.L * i / n, d = dens(u) * smooth(0, 0.8, u) * smooth(0, 0.8, K.L - u); const first = pos.length / 3;
        const reach = 0.75 + 0.5 * noise(u * 0.8 + K.x, K.z);
        for (let j = 0; j < w; j++) { const v = OUT[j] * (j ? reach : 1), x = K.x + K.tx * u - K.nx * v, z = K.z + K.tz * u - K.nz * v, q = Math.max(v, 0.24); vert(x, z, d * DEN[j], 0.009 + H[j] * d, K.x + K.tx * u - K.nx * q, K.z + K.tz * u - K.nz * q); }
        if (prev >= 0) for (let j = 0; j < w - 1; j++) { const a = prev + j, b = first + j; const up = (K.tx * -K.nz - K.tz * -K.nx) < 0; if (up) idx.push(a, b, b + 1, a, b + 1, a + 1); else idx.push(a, b + 1, b, a, a + 1, b + 1); }
        prev = first;
      }
    };
    for (const K of this.kerbs) { yield; strip(K, [0, 0.14, 0.34, 0.7, 1.15], [1, 1, 0.72, 0.3, 0], [0.035, 0.03, 0.014, 0.004, 0.001], (u) => this.heap(K, u)); }
    // at the foot of the walls along the walks, in the odd corner
    yield; const WL = this.walls(); for (const K of WL) { yield; strip(K, [0, 0.12, 0.3, 0.6], [1, 0.8, 0.35, 0], [0.02, 0.014, 0.005, 0.001], (u) => { const x = K.x + K.tx * u, z = K.z + K.tz * u, h = noise(x * 0.45 + 9, z * 0.45); return Math.max(0, h - 0.42) * 1.5; }, 0.5); }
    // the pits, and out over their edge
    for (const t of this.trees) { yield;
      const R = [0.17, 0.45, 0.75, 1.15, 1.75], D = [0.95, 0.9, 0.72, 0.36, 0], n = 18, first = pos.length / 3, k = 0.75 + 0.4 * noise(t.x, t.z), ex = 0.85 + 0.4 * noise(t.z, t.x);
      for (let j = 0; j < R.length; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = j > 1 ? ex * (0.85 + 0.35 * noise(t.x + Math.cos(a) * 2, t.z + Math.sin(a) * 2)) : 1; const x = t.x + Math.cos(a) * R[j] * q, z = t.z + Math.sin(a) * R[j] * q; vert(x, z, this.g.collision.inside(x, z) ? 0 : D[j] * k, 0.01 + 0.02 * D[j]); }
      for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = first + j * n + i, b = first + j * n + (i + 1) % n; idx.push(a, b + n, a + n, a, b, b + n); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', attr = new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1)); geo.setIndex(idx);
    const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(aD.length * 2), 2));
    geo.computeBoundingSphere(); const m = this.drift = new THREE.Mesh(geo, this.litterMat()); m.receiveShadow = true; m.name = 'block-drifts'; m.renderOrder = 1; this.group.add(m);
    this.later(list.map(({ x, z, i, up }) => ({ x, z, of: attr, put: (y) => { attr.array[i * 3 + 1] = y + up; } })));
  }
  // walls that face a street over its walk: the outlines' edges in the zone, clear of the doors
  walls() {
    const out = [], g = this.g, doors = g.interiors ? g.interiors.doors : [];
    for (const p of g.collision.polys) {
      if (p.removed || p.h < 2.5 || p.maxx < TOWN[0] || p.minx > TOWN[2] || p.maxz < TOWN[1] || p.minz > TOWN[3] || Math.max(p.maxx - p.minx, p.maxz - p.minz) < 4) continue;
      const O = p.outer; let area = 0; for (let i = 0, j = O.length - 1; i < O.length; j = i++) area += O[j][0] * O[i][1] - O[i][0] * O[j][1];
      for (let i = 0, j = O.length - 1; i < O.length; j = i++) {
        const [ax, az] = O[j], [bx, bz] = O[i], L = Math.hypot(bx - ax, bz - az); if (L < 1.5) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L, s = area > 0 ? 1 : -1, ox = tz * s, oz = -tx * s;     // outwards
        const mx = (ax + bx) / 2 + ox * 0.6, mz = (az + bz) / 2 + oz * 0.6; if (!inTown(mx, mz) || g.collision.inside(mx, mz)) continue;
        const a = across(this.streets, mx, mz, 10); if (!a) continue;
        // cut where a door is
        const cuts = doors.filter(d => Math.abs((d.x - ax) * ox + (d.z - az) * oz) < 1.6).map(d => (d.x - ax) * tx + (d.z - az) * tz).filter(u => u > -1.5 && u < L + 1.5).sort((a, b) => a - b); let from = 0;
        for (const c of [...cuts, L + 1.5]) { const to = Math.min(L, c - 1.5); if (to - from > 1.2) out.push({ x: ax + tx * from + ox * 0.03, z: az + tz * from + oz * 0.03, tx, tz, nx: -ox, nz: -oz, L: to - from }); from = Math.max(from, c + 1.5); }
      }
    }
    return out;
  }
  // leaves in the air: one draw for the whole street, all of it worked out in the shader
  fly() {
    const g = this.g, r = rng(9), S = g.surface, N = Math.round(this.trees.reduce((a, t) => a + GREEN.falling * (0.5 + t.w), 0)) + GREEN.blown, geo = leafGeo(), al = new Float32Array(N * 4), mv = new Float32Array(N * 4), m = new THREE.InstancedMesh(geo, leafMaterial(true, !!g.quality.aa), N), M = new THREE.Matrix4(), list = []; let n = 0;
    const put = (x, z, [cell, size], h, sec, way) => {
      if (n >= N) return; const i = n++, s = size * 1.1 * (0.8 + 0.4 * r()); M.makeScale(s, s, s).setPosition(x, S.guess(x, z) + 0.02, z); m.setMatrixAt(i, M); cellOf(cell, al, i * 4); al[i * 4 + 2] = 0.05 + r() * 0.2; al[i * 4 + 3] = r(); mv.set([h, sec, r(), way], i * 4);
      list.push({ x, z, of: m.instanceMatrix, put: (y) => { m.instanceMatrix.array[i * 16 + 13] = y + 0.02; } });
    };
    for (const t of this.trees) for (let i = 0, k = Math.round(GREEN.falling * (0.5 + t.w)); i < k; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * t.h * 0.34, h = t.h * (0.4 + 0.4 * r()), x = t.x + Math.cos(a) * d + U.uWind.value.x * h * 0.3, z = t.z + Math.sin(a) * d + U.uWind.value.y * h * 0.3; if (this.free(x, z)) put(x, z, t.of[Math.floor(r() * t.of.length)], h, (h / 1.05) / 0.72 + r() * 3, 0); }
    for (let k = 0; k < GREEN.blown * 3 && n < N; k++) { const s = this.streets[Math.floor(r() * this.streets.length)], u = r() * s.L, v = (r() - 0.5) * 2 * (s.hw + 2), x = s.ax + s.tx * u - s.tz * v, z = s.az + s.tz * u + s.tx * v; if (this.free(x, z) && this.free(x + 5, z) && this.free(x - 5, z)) put(x, z, [...MAPLE, ...POINT][Math.floor(r() * 8)], 0, 7 + r() * 9, 7 + r() * 7); }
    m.count = n; geo.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(al, 4)); geo.setAttribute('aMove', new THREE.InstancedBufferAttribute(mv, 4)); m.frustumCulled = false; m.receiveShadow = true; m.name = 'block-leaves-air'; m.renderOrder = 1; this.air = m; this.group.add(m); this.later(list);
  }
}
