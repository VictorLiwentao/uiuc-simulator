// Campus squirrels: eastern greys, fox squirrels and the occasional black squirrel on every quad, plus Pinto Bean,
// the legendary white-and-brown piebald of the Main Quad.
//
// Rendering: one procedural squirrel (body with haunches, little hands, long hind feet, ears, glossy eyes, a bushy
// flattened tail with alpha-tested hair fringe, and a pecan and a walnut) skinned to 16 bones. Every frame the bone
// matrices of each visible squirrel go into one float texture and the vertex shader skins all instances, so the whole
// population is two instanced draws (near / far LOD), one for contact shadows and one for dirt and shell bits.
//
// Behaviour: bounding hops, freeze-and-look alerts, sitting up, scratching, sniffing, grooming, tail flicks, digging
// up walnuts and burying nuts, playful chases, and when startled a sprint to the nearest tree and a spiral run up
// the real trunk (radius, polygon faces, fork height and limbs come from the trees.js prototypes), perching, peeking
// around the bark and coming back down head first. Feeding: the player kneels and holds out a pecan; the squirrel
// comes closer in stop-and-go hops, takes it in its mouth, then eats it sitting up with the nut in both paws or runs
// off to bury it. How many are out follows the campus rhythm (rhythm.js): none at night, almost none in rain, snow or
// hard cold (they sit it out in their dreys up in the trees), and the most on mild, dry mornings and afternoons.
import { SLIM } from '../slimtree.js';
import * as THREE from 'three';
import { U, fogify } from '../env.js';
import { Collision } from '../collision.js';
import { GLSL_TERRAIN, TU } from '../terrain.js';
import { rhythm } from '../rhythm.js';

const TAU = Math.PI * 2;
const rand = Math.random;
const rr = (a, b) => a + (b - a) * rand();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const hash2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

const NAMES = ['Acorn', 'Hazel', 'Chester', 'Maple', 'Nutmeg', 'Pip', 'Juniper', 'Biscuit', 'Clover', 'Walnut', 'Cashew', 'Willow', 'Rusty', 'Pecan',
  'Fig', 'Toffee', 'Basil', 'Ginger', 'Hickory', 'Butternut', 'Alma', 'Chief', 'Grainger', 'Altgeld', 'Morrow', 'Foelly', 'Siebel', 'Kinley', 'Sprout', 'Mocha'];
// coats: back colour, belly, tail fringe, agouti grizzle amount, model scale
const TYPES = [
  { key: 'fox', label: 'fox squirrel', p: 0.5, back: '#8f5b36', belly: '#d58b4c', fringe: '#e4a060', grizzle: 0.75, scale: 1.42 },
  { key: 'gray', label: 'eastern gray squirrel', p: 0.45, back: '#827e78', belly: '#e6e1d6', fringe: '#efebe3', grizzle: 1.0, scale: 1.3 },
  { key: 'black', label: 'black squirrel (rare!)', p: 0.05, back: '#1e1b19', belly: '#2b2522', fringe: '#4d3d31', grizzle: 0.45, scale: 1.32 },
];
const PINTO = { key: 'pinto', label: 'piebald squirrel', back: '#94643a', belly: '#f2eee6', fringe: '#c4925f', grizzle: 0.2, scale: 1.5 };
// feeder guests (src/sill.js): the night's southern flying squirrels are small, grey-brown and white underneath
const FLYING = { key: 'flying', label: 'southern flying squirrel', back: '#7b6d5c', belly: '#f2ede3', fringe: '#a3937e', grizzle: 0.3, scale: 0.95 };
const GUEST_TYPES = { fox: TYPES[0], grey: TYPES[1], black: TYPES[2], pinto: PINTO, flying: FLYING };
const PECAN = 1, WALNUT = 2;

// ------------------------------------------------------------------------------------------- skeleton
const NB = 16, NT = 5;
const PEL = 0, CHE = 1, HED = 2, ARL = 3, ARR = 4, FOL = 5, FOR = 6, LGL = 7, LGR = 8, TL0 = 9, PEC = 14, WAL = 15;
const TAIL_Z0 = -0.09, TSEG = 0.05;
const PIV = new Float64Array(NB * 3);
const setPiv = (b, x, y, z) => { PIV[b * 3] = x; PIV[b * 3 + 1] = y; PIV[b * 3 + 2] = z; };
setPiv(PEL, 0, 0.058, -0.05); setPiv(CHE, 0, 0.082, 0.004); setPiv(HED, 0, 0.1, 0.062);
setPiv(ARL, 0.021, 0.07, 0.042); setPiv(ARR, -0.021, 0.07, 0.042);
setPiv(FOL, 0.022, 0.039, 0.046); setPiv(FOR, -0.022, 0.039, 0.046);
setPiv(LGL, 0.027, 0.062, -0.052); setPiv(LGR, -0.027, 0.062, -0.052);
for (let j = 0; j < NT; j++) setPiv(TL0 + j, 0, 0.079, TAIL_Z0 - j * TSEG);
const PAW = [0.021, 0.0062, 0.057], MOUTH = [0, 0.098, 0.132];

// pose channels (radians / metres in model space)
const PK = { pitch: 0, lift: 1, fwd: 2, spine: 3, bend: 4, hp: 5, hy: 6, hr: 7, aL: 8, aR: 9, aIn: 10, fL: 11, fR: 12, lL: 13, lR: 14, spread: 15, t0: 16, t1: 17, t2: 18, t3: 19, t4: 20, tY: 21 };
const NP = 22;
const mkPose = (o, base) => { const a = base ? Float32Array.from(base) : new Float32Array(NP); for (const k in o) a[PK[k]] = o[k]; return a; };
const STAND = mkPose({ hp: 0.12, t0: 0.75, t1: 0.45, t2: 0.25, t3: 0.0, t4: -0.3 });
const MOVE = mkPose({ hp: 0.05, t0: 0.34, t1: 0.14, t2: 0.06, t3: 0.0, t4: 0.06 });
const SIT = mkPose({ pitch: 1.12, lift: -0.004, spine: 0.28, hp: -1.0, aL: -0.35, aR: -0.35, fL: 1.75, fR: 1.75, aIn: 0.2, t0: 1.2, t1: 0.9, t2: 0.45, t3: 0.05, t4: -0.45 });
export const SITTING = SIT;   // (for a troupe that sits somewhere else: src/commence)
const EAT = mkPose({ hp: -1.1, aL: -0.12, aR: -0.12, fL: 2.1, fR: 2.1, aIn: 0.34 }, SIT);
const GROOM = mkPose({ hp: -1.3, aL: 0.05, aR: 0.05, fL: 2.5, fR: 2.5, aIn: 0.38 }, SIT);
const STRETCH = mkPose({ pitch: 1.34, lift: 0.022, spine: 0.12, hp: -0.7, aL: 0.7, aR: 0.7, fL: 0.85, fR: 0.85, aIn: 0.25 }, SIT);
const SNIFF = mkPose({ pitch: -0.12, lift: -0.006, hp: -0.5, aL: 0.08, aR: 0.08 }, STAND);
const DIG = mkPose({ pitch: -0.24, lift: -0.008, spine: -0.08, hp: -0.6, t0: 0.95, t1: 0.6, t2: 0.3, t3: 0.0, t4: -0.3 }, STAND);
const HALF = mkPose({ pitch: 0.5, spine: 0.15, hp: -0.35, aL: 0.15, aR: 0.15, fL: 0.6, fR: 0.6 }, STAND);
const SCRATCH = mkPose({ pitch: 0.72, spine: 0.15, hp: -0.55, hr: 0.45, hy: 0.35, lL: 2.0, aL: -0.15, aR: -0.15, fL: 1.0, fR: 1.0, t0: 1.0, t1: 0.7, t2: 0.3, t3: 0.0, t4: -0.4 }, STAND);
const CLIMB = mkPose({ lift: -0.006, spread: 0.32, hp: 0.22, t0: 0.12, t1: 0.04, t2: 0.0, t3: 0.0, t4: 0.0 });
const CLING = mkPose({ pitch: 0.04, lift: -0.006, spread: 0.42, hp: 0.45, aL: 0.25, aR: 0.25, lL: -0.2, lR: -0.2, t0: 0.35, t1: 0.15, t2: 0.1, t3: 0.05, t4: -0.1 });
const LIE = mkPose({ lift: -0.016, spread: 0.55, aL: 0.4, aR: 0.4, lL: -0.7, lR: -0.7, hp: 0.15, t0: -0.25, t1: -0.3, t2: -0.2, t3: -0.1, t4: 0.0 });
export const POSES = { STAND, MOVE, SIT, EAT, STRETCH };   // (for squirrels that act somewhere else: troupe)

// ------------------------------------------------------------------------------------------- trees
// Mirrors trees.js: unit-height prototypes scaled (h*sx, h, h*sx) and turned by rot; the limb directions come from
// the same seeded rng the prototypes were built with.
function treeRng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function limbsOf(kind) {
  const out = [];
  if (kind === 0) { const r = treeRng(1); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + r() * 0.6, y = 0.58 + r() * 0.16; out.push({ b: [0, 0.38, 0], e: [Math.cos(a) * 0.22, y, Math.sin(a) * 0.22], r0: 0.016, r1: 0.006 }); } }
  if (kind === 1) { const r = treeRng(2); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + r() * 0.5; r(); out.push({ b: [0, 0.28, 0], e: [Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13], r0: 0.018, r1: 0.012 }); } }
  if (kind === 3) { const r = treeRng(4); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); out.push({ b: [0, 0.32, 0], e: [Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25], r0: 0.02, r1: 0.008 }); } }
  return out;
}
const SPECIES = [
  { n: 7, r0: 0.03, r1: 0.022, top: 0.42, fork: 0.38, limbs: limbsOf(0) }, // broadleaf
  { n: 7, r0: 0.03, r1: 0.024, top: 0.30, fork: 0.28, limbs: limbsOf(1) }, // elm
  { n: 6, r0: 0.025, r1: 0.004, top: 1.0, fork: 0.12, limbs: [] },          // conifer (foliage from 0.12 h)
  { n: 6, r0: 0.04, r1: 0.03, top: 0.35, fork: 0.32, limbs: limbsOf(3) },  // ornamental
  SLIM,                                                                     // the rich street's slim trees (k = SLIM_K)
];

// ------------------------------------------------------------------------------------------- geometry
const v3norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const v3cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const Z4 = [0, 0, 0, 0];
class Builder {
  constructor() { this.P = []; this.N = []; this.UV = []; this.M = []; this.S = []; this.I = []; }
  get n() { return this.P.length / 3; }
  vert(x, y, z, m, s, u = 0, v = 0.5) { this.P.push(x, y, z); this.UV.push(u, v); this.M.push(m[0], m[1], m[2], m[3]); this.S.push(s[0], s[1], s[2], s[3]); return this.n - 1; }
}
// A closed tube: rings of an ellipse along a path, pole vertices at both ends. fn(u, F) sets centre c, frame (ax, ay)
// with ax x ay = tangent, and radii. opt.skin / opt.mask give per-vertex bones and colour masks, opt.jit a radius jitter.
function tube(g, nU, nV, fn, opt) {
  const F = { c: [0, 0, 0], ax: [1, 0, 0], ay: [0, 1, 0], rx: 0, ry: 0 };
  const put = (x, y, z, ca, sa, u) => g.vert(x, y, z, opt.mask ? opt.mask(x, y, z, ca, sa, u) : Z4, opt.skin(x, y, z, u, ca, sa));
  fn(0, F); const p0 = put(F.c[0], F.c[1], F.c[2], 0, 0, 0);
  const r0 = g.n;
  for (let k = 1; k < nU; k++) {
    const u = k / nU; fn(u, F);
    for (let i = 0; i < nV; i++) {
      const a = i / nV * TAU, ca = Math.cos(a), sa = Math.sin(a), j = opt.jit ? opt.jit(u, a, k, i) : 1;
      const ox = (F.ax[0] * ca * F.rx + F.ay[0] * sa * F.ry) * j, oy = (F.ax[1] * ca * F.rx + F.ay[1] * sa * F.ry) * j, oz = (F.ax[2] * ca * F.rx + F.ay[2] * sa * F.ry) * j;
      put(F.c[0] + ox, F.c[1] + oy, F.c[2] + oz, ca, sa, u);
    }
  }
  fn(1, F); const p1 = put(F.c[0], F.c[1], F.c[2], 0, 0, 1);
  const R = (k, i) => r0 + (k - 1) * nV + (i % nV);
  for (let i = 0; i < nV; i++) g.I.push(p0, R(1, i + 1), R(1, i));
  for (let k = 1; k < nU - 1; k++) for (let i = 0; i < nV; i++) g.I.push(R(k, i), R(k, i + 1), R(k + 1, i), R(k, i + 1), R(k + 1, i + 1), R(k + 1, i));
  for (let i = 0; i < nV; i++) g.I.push(R(nU - 1, i), R(nU - 1, i + 1), p1);
}
function ellipsoid(g, c, T, up, rT, rx, ry, nU, nV, opt) {
  T = v3norm(T); const d = up[0] * T[0] + up[1] * T[1] + up[2] * T[2];
  const ay = v3norm([up[0] - T[0] * d, up[1] - T[1] * d, up[2] - T[2] * d]), ax = v3cross(ay, T);
  tube(g, nU, nV, (u, F) => {
    const s = -Math.cos(Math.PI * u), w = Math.sin(Math.PI * u);
    for (let i = 0; i < 3; i++) { F.c[i] = c[i] + T[i] * s * rT; F.ax[i] = ax[i]; F.ay[i] = ay[i]; }
    F.rx = rx * w; F.ry = ry * w;
  }, opt);
}
function limbBetween(g, a, b, r0, r1, nU, nV, opt) {
  const T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...T), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  ellipsoid(g, c, T, Math.abs(T[2]) > 0.9 * L ? [0, 1, 0] : [0, 0, 1], L / 2 + Math.min(r0, r1) * 0.8, (r0 + r1) / 2, (r0 + r1) / 2, nU, nV, opt);
}
const tailR = (s) => (0.011 + 0.021 * sstep(0.0, 0.35, s) + 0.005 * sstep(0.35, 0.75, s)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, s - 0.84) / 0.16, 2)));
const TAIL_START = -0.084, TAIL_LEN = 0.25, TAIL_Y = 0.079;
function tailSkin(z, fl) {
  const f = (TAIL_Z0 - z) / TSEG;
  if (f < 0.3) return [TL0, PEL, sstep(-0.25, 0.3, f), fl];
  const g2 = f - 0.5, jA = Math.floor(g2), w = g2 - jA;
  return [TL0 + clamp(jA, 0, NT - 1), TL0 + clamp(jA + 1, 0, NT - 1), 1 - w, fl];
}

function buildSquirrel(hi) {
  const g = new Builder();
  const q = (a, b) => (hi ? a : b);
  const only = (b) => () => [b, b, 1, 0];
  const mk = (m) => () => m;
  // body: rump to neck, widest over the haunches; white/orange underside and throat
  const z0 = -0.112, z1 = 0.074;
  tube(g, q(18, 8), q(14, 7), (u, F) => {
    const t = (1 - Math.cos(Math.PI * u)) / 2, z = lerp(z0, z1, t);
    const cr = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 0.24 - t) / 0.24, 2))), cn = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.86) / 0.14, 2)));
    F.c[0] = 0; F.c[1] = 0.077 + 0.006 * Math.sin(Math.PI * t) + 0.019 * sstep(0.72, 1, t); F.c[2] = z;
    F.ax[0] = 1; F.ax[1] = 0; F.ax[2] = 0; F.ay[0] = 0; F.ay[1] = 1; F.ay[2] = 0;
    F.rx = (0.043 - 0.018 * sstep(0.35, 1, t)) * cr * cn; F.ry = (0.046 - 0.019 * sstep(0.3, 1, t)) * cr * cn;
  }, {
    skin: (x, y, z) => (z > 0.048 ? [HED, CHE, sstep(0.048, 0.08, z) * 0.6, 0] : [CHE, PEL, sstep(-0.035, 0.02, z), 0]),
    mask: (x, y, z, ca, sa) => { const t = (z - z0) / (z1 - z0), up = 0.55 * sstep(0.6, 0.95, t); return [sstep(-0.18 + up, -0.55 + up, sa), 0, 0, 0]; },
    jit: hi ? (u, a, k, i) => 1 + (hash2(k, i) - 0.5) * 0.04 : null,
  });
  for (const sx of [1, -1]) {
    const L = sx > 0 ? LGL : LGR, A = sx > 0 ? ARL : ARR, Fo = sx > 0 ? FOL : FOR;
    // haunch, shin and the long hind foot
    ellipsoid(g, [0.027 * sx, 0.06, -0.058], [0, 0.35, 1], [0, 1, 0], 0.046, 0.024, 0.037, q(10, 5), q(10, 6), { skin: mk([L, PEL, 0.35, 0]), mask: (x, y) => [sstep(0.05, 0.032, y) * 0.9, 0, 0, 0] });
    if (hi) ellipsoid(g, [0.03 * sx, 0.03, -0.072], [0, 1, -0.25], [0, 0, 1], 0.024, 0.011, 0.011, 6, 8, { skin: only(L), mask: mk([0.25, 0, 0, 0]) });
    ellipsoid(g, [0.03 * sx, 0.0078, -0.05], [0, -0.05, 1], [0, 1, 0], 0.034, 0.011, 0.0078, q(8, 4), q(8, 4), { skin: only(L), mask: mk([0.12, 0, 0, 0]) });
    if (hi) for (let f = -1; f <= 1; f++) ellipsoid(g, [0.03 * sx + f * 0.0048, 0.0045, -0.012], [0, -0.2, 1], [0, 1, 0], 0.0055, 0.0026, 0.0024, 4, 4, { skin: only(L), mask: mk([0.1, 0, 0.45, 0]) });
    // front leg: upper arm, forearm, paw with three little fingers
    limbBetween(g, [0.021 * sx, 0.072, 0.042], [0.022 * sx, 0.039, 0.046], 0.0138, 0.011, q(6, 4), q(8, 5), { skin: (x, y) => [A, CHE, 1 - 0.55 * sstep(0.058, 0.074, y), 0], mask: (x, y, z, ca, sa) => [0.35 * sstep(0.2, 0.9, z > 0.045 ? 1 : 0), 0, 0, 0] });
    limbBetween(g, [0.022 * sx, 0.039, 0.046], [0.021 * sx, 0.011, 0.051], 0.0092, 0.0074, q(6, 3), q(7, 5), { skin: (x, y) => [Fo, A, 0.5 + 0.5 * sstep(0.039, 0.03, y), 0], mask: mk([0.3, 0, 0, 0]) });
    ellipsoid(g, [PAW[0] * sx, PAW[1], PAW[2]], [0, 0, 1], [0, 1, 0], 0.0112, 0.0085, 0.0056, q(6, 3), q(7, 4), { skin: only(Fo), mask: mk([0.35, 0, 0, 0]) });
    if (hi) for (let f = -1; f <= 1; f++) ellipsoid(g, [PAW[0] * sx + f * 0.0045, 0.004, 0.0672], [f * 0.25, -0.3, 1], [0, 1, 0], 0.0045, 0.0023, 0.0022, 4, 4, { skin: only(Fo), mask: mk([0.2, 0, 0.45, 0]) });
    // cheek, eye (glossy black, pale ring painted on the head), ear
    if (hi) ellipsoid(g, [0.0115 * sx, 0.1, 0.101], [0, -0.2, 1], [0, 1, 0], 0.017, 0.0125, 0.0115, 7, 8, { skin: only(HED), mask: (x, y) => [sstep(0.106, 0.097, y) * 0.8, 0, 0, 0] });
    ellipsoid(g, [0.0205 * sx, 0.121, 0.099], [sx, 0.05, 0.32], [0, 1, 0], 0.0058, 0.0074, 0.0074, q(5, 3), q(8, 4), { skin: only(HED), mask: mk([0, 0, 1, 0]) });
    ellipsoid(g, [0.0145 * sx, 0.141, 0.077], [0.38 * sx, 1, -0.3], [0, 0, 1], 0.0145, 0.0095, 0.0032, q(5, 3), q(8, 4), { skin: only(HED), mask: (x, y, z, ca, sa) => [sa > 0.3 ? 0.35 : 0, 0, 0, 0] });
  }
  // head, muzzle, nose
  const EYE = [0.0205, 0.121, 0.099];
  ellipsoid(g, [0, 0.113, 0.088], [0, -0.12, 1], [0, 1, 0], 0.036, 0.0255, 0.0262, q(13, 6), q(14, 7), {
    skin: only(HED),
    mask: (x, y, z) => { const de = Math.hypot(Math.abs(x) - EYE[0], y - EYE[1], z - EYE[2]); return [Math.max(sstep(0.104, 0.093, y) * sstep(0.07, 0.09, z), sstep(0.0128, 0.0088, de) * 0.85), 0, 0, 0]; },
  });
  ellipsoid(g, [0, 0.1035, 0.117], [0, -0.28, 1], [0, 1, 0], 0.021, 0.0155, 0.0142, q(9, 4), q(10, 5), { skin: only(HED), mask: (x, y) => [sstep(0.104, 0.095, y), 0, 0, 0] });
  if (hi) ellipsoid(g, [0, 0.1075, 0.1365], [0, 0, 1], [0, 1, 0], 0.0045, 0.0058, 0.0045, 5, 6, { skin: only(HED), mask: mk([0, 0, 0.6, 0]) });
  // tail: flattened, tufted core (the hair fringe is added as cards below)
  const tailFr = (u, ca) => sstep(0.6, 0.97, Math.abs(ca)) * sstep(0.1, 0.3, u) * 0.45 + sstep(0.9, 1, u) * 0.4;
  tube(g, q(26, 10), q(14, 7), (u, F) => {
    const s = u, r = Math.max(tailR(s), 0.004 * Math.sin(Math.PI * u));
    F.c[0] = 0; F.c[1] = TAIL_Y; F.c[2] = TAIL_START - s * TAIL_LEN;
    F.ax[0] = -1; F.ax[1] = 0; F.ax[2] = 0; F.ay[0] = 0; F.ay[1] = 1; F.ay[2] = 0;
    F.rx = r * 1.18; F.ry = r * 0.92;
  }, {
    skin: (x, y, z, u, ca) => tailSkin(z, 0.35 + 0.65 * tailFr(u, ca)),
    mask: (x, y, z, ca, sa, u) => [0, tailFr(u, ca), 0, 0],
    jit: (u, a, k, i) => 1 + (hash2(k, i) - 0.5) * 0.2 * sstep(0.08, 0.3, u) + 0.03 * Math.sin(a * 5 + k * 2.3),
  });
  // nuts, modelled at the origin and carried by their own bones
  tube(g, q(9, 5), q(10, 5), (u, F) => {
    const s = -Math.cos(Math.PI * u), w = Math.pow(Math.sin(Math.PI * u), 0.72);
    F.c[0] = 0; F.c[1] = 0; F.c[2] = s * 0.023; F.ax[0] = 1; F.ax[1] = 0; F.ax[2] = 0; F.ay[0] = 0; F.ay[1] = 1; F.ay[2] = 0; F.rx = F.ry = 0.0118 * w;
  }, { skin: only(PEC), mask: mk([0, 0, 0, 1]), jit: (u, a) => 1 + 0.07 * Math.cos(a * 4) });
  ellipsoid(g, [0, 0, 0], [0, 0, 1], [0, 1, 0], 0.0182, 0.0168, 0.0162, q(9, 5), q(11, 5), { skin: only(WAL), mask: mk([0, 0, 0, 2]), jit: (u, a, k, i) => 1 + (hash2(k * 3.1, i * 1.7) - 0.5) * 0.14 + 0.08 * Math.exp(-Math.pow(Math.cos(a) * 6, 2)) });
  // smooth normals for the solids (rings wrap without seams, so accumulation is clean)
  const N = new Float32Array(g.P.length);
  for (let t = 0; t < g.I.length; t += 3) {
    const a = g.I[t] * 3, b = g.I[t + 1] * 3, c = g.I[t + 2] * 3;
    const e1x = g.P[b] - g.P[a], e1y = g.P[b + 1] - g.P[a + 1], e1z = g.P[b + 2] - g.P[a + 2];
    const e2x = g.P[c] - g.P[a], e2y = g.P[c + 1] - g.P[a + 1], e2z = g.P[c + 2] - g.P[a + 2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    for (const v of [a, b, c]) { N[v] += nx; N[v + 1] += ny; N[v + 2] += nz; }
  }
  for (let v = 0; v < N.length; v += 3) { const l = Math.hypot(N[v], N[v + 1], N[v + 2]) || 1; N[v] /= l; N[v + 1] /= l; N[v + 2] /= l; }
  g.N = Array.from(N);
  // tail hair: two crossed card strips (horizontal and vertical), each as two back-to-back single-sided layers so the
  // normals can bend outward like a fluffy volume from every side
  const rows = q(22, 7);
  for (const vert of [false, true]) for (const side of [1, -1]) {
    const base = g.n;
    for (let k = 0; k <= rows; k++) {
      const s = 0.05 + 0.95 * k / rows, z = TAIL_START - s * TAIL_LEN, r = tailR(s);
      const W = ((vert ? r * 0.92 * 1.9 : r * 1.18 * 1.78) + 0.004) * (0.82 + 0.36 * hash2(k * 1.3 + (vert ? 7 : 0), side * 3.7));
      for (let c = -1; c <= 1; c++) {
        const x = vert ? 0 : c * W, y = TAIL_Y + (vert ? c * W : 0), fr = Math.abs(c);
        let n = vert ? [side, 0, 0] : [0, side, 0];
        if (c) n = v3norm(vert ? [side * 0.5, c * 0.85, 0] : [c * 0.85, side * 0.5, 0]);
        g.vert(x, y, z, [0, 0.2 + 0.8 * fr, -1, 0], tailSkin(z, 0.45 + 0.75 * fr), s * 3.2, (c + 1) / 2); // mask.z = -1 marks hair cards
        g.N.push(n[0], n[1], n[2]);
      }
    }
    const flip = vert ? side > 0 : side < 0;
    for (let k = 0; k < rows; k++) for (let c = 0; c < 2; c++) {
      const a = base + k * 3 + c, b = a + 1, d = a + 3, e = d + 1;
      if (!flip) g.I.push(a, b, d, b, e, d); else g.I.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.UV, 2));
  geo.setAttribute('aMask', new THREE.Float32BufferAttribute(g.M, 4));
  geo.setAttribute('aSkin', new THREE.Float32BufferAttribute(g.S, 4));
  geo.setIndex(g.I);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.1, -0.05), 0.4);
  return geo;
}

// A loose pecan for the player's hand (plain vertex colours, no skinning)
function handPecan() {
  const g = new Builder();
  tube(g, 10, 10, (u, F) => {
    const s = -Math.cos(Math.PI * u), w = Math.pow(Math.sin(Math.PI * u), 0.72);
    F.c[0] = 0; F.c[1] = 0; F.c[2] = s * 0.021; F.ax[0] = 1; F.ax[1] = 0; F.ax[2] = 0; F.ay[0] = 0; F.ay[1] = 1; F.ay[2] = 0; F.rx = F.ry = 0.0108 * w;
  }, { skin: () => Z4, jit: (u, a) => 1 + 0.07 * Math.cos(a * 4) });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3));
  geo.setIndex(g.I); geo.computeVertexNormals();
  const col = [], c = new THREE.Color();
  for (let i = 0; i < g.n; i++) {
    const x = g.P[i * 3], y = g.P[i * 3 + 1], z = g.P[i * 3 + 2];
    const st = 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 5 + z * 90);
    c.set('#5a2c12').lerp(new THREE.Color('#1e0e05'), st > 0.7 ? 0.8 : 0).lerp(new THREE.Color('#7a4a24'), sstep(0.017, 0.021, Math.abs(z)) * 0.7);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

// Hair strands for the tail fringe: an opaque white core band (v = 0.5, also sampled by the solid body) with
// strands combed out toward the tip. Tiles along u.
function hairTexture() {
  const W = 256, H = 64, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.fillRect(0, 21, W, 22);
  let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 1500; i++) {
    const x = r() * W, side = r() < 0.5 ? -1 : 1, clump = 0.55 + 0.45 * Math.sin(x * 0.11 + side) * Math.sin(x * 0.047 + 1.3);
    const len = (5 + Math.pow(r(), 0.8) * 24) * (0.6 + 0.5 * clump), l = 165 + Math.floor(r() * 90);
    g.strokeStyle = `rgb(${l},${l},${l})`; g.lineWidth = 0.6 + r() * 1.3;
    const y0 = 32 + side * (5 + r() * 7), lean = 2 + r() * 12, curl = (r() - 0.5) * 8;
    for (const ox of [-W, 0, W]) { g.beginPath(); g.moveTo(x + ox, y0); g.quadraticCurveTo(x + ox + lean * 0.3 + curl, y0 + side * len * 0.6, x + ox + lean, y0 + side * len); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------------------------------- shader
const VERT_PARS = /* glsl */`
uniform sampler2D uBones; uniform float uRowOff; uniform float uSqTime;
attribute vec4 aSkin; attribute vec4 aMask; attribute vec4 iCoatA; attribute vec4 iCoatB; attribute vec4 iCoatC;
varying vec4 vMask; varying vec3 vRest; varying vec4 vCoatA; varying vec4 vCoatB; varying vec4 vCoatC;
mat4 sqBone(float b) {
  int row = gl_InstanceID + int(uRowOff), x = int(b + 0.5) * 3;
  vec4 r0 = texelFetch(uBones, ivec2(x, row), 0), r1 = texelFetch(uBones, ivec2(x + 1, row), 0), r2 = texelFetch(uBones, ivec2(x + 2, row), 0);
  return mat4(r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0);
}`;
const FRAG_PARS = /* glsl */`
uniform float uSqNight;
varying vec4 vMask; varying vec3 vRest; varying vec4 vCoatA; varying vec4 vCoatB; varying vec4 vCoatC;
float sqHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sqNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sqHash(i), sqHash(i + vec3(1, 0, 0)), f.x), mix(sqHash(i + vec3(0, 1, 0)), sqHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(sqHash(i + vec3(0, 0, 1)), sqHash(i + vec3(1, 0, 1)), f.x), mix(sqHash(i + vec3(0, 1, 1)), sqHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
vec3 sqCoat() {
  vec3 p = vRest; float seed = vCoatC.w;
  float n1 = sqNoise(p * 55.0 + seed), n2 = sqNoise(p * 18.0 + seed * 1.7);
  float fw = length(fwidth(p));
  float gr = sqNoise(p * 380.0 + seed * 3.1), gk = vCoatA.w * (1.0 - smoothstep(0.0009, 0.003, fw));
  vec3 col = vCoatA.rgb * (0.86 + 0.28 * n1);
  col = mix(col, col * vec3(1.14, 0.98, 0.84), 0.6 * n2);                       // warm wash on flanks and face
  col *= 1.0 + (gr - 0.5) * 0.95 * gk;                                           // agouti salt-and-pepper
  col = mix(col, col * 0.72, smoothstep(0.1, 0.125, p.y) * (1.0 - smoothstep(0.0, 0.03, abs(p.x))) * step(p.z, 0.05) * 0.6);
  col = mix(col, vCoatB.rgb * (0.94 + 0.12 * n1), smoothstep(0.2, 0.8, vMask.x));
  float tm = vMask.y;                                                            // tail hair: dark band, then light tips
  col = mix(col, col * 0.45, smoothstep(0.28, 0.52, tm) * (1.0 - smoothstep(0.6, 0.82, tm)));
  col = mix(col, vCoatC.rgb * (0.85 + 0.3 * gr), smoothstep(0.62, 0.92, tm));
  if (vCoatB.w > 0.5) {                                                           // Pinto Bean: white with tan/brown patches
    float pn = sqNoise(p * vec3(24.0, 28.0, 20.0) + 7.3) * 0.72 + sqNoise(p * 70.0 + 3.0) * 0.28;
    float eyes = 1.0 - smoothstep(0.012, 0.026, length((p - vec3(sign(p.x) * 0.018, 0.124, 0.092)) * vec3(1.0, 1.15, 0.85)));
    float saddle = smoothstep(0.085, 0.112, p.y) * (1.0 - smoothstep(-0.02, 0.035, p.z)) * step(-0.095, p.z) * step(0.42, pn);
    float tailp = step(p.z, -0.1) * (1.0 - step(0.72, pn)) * smoothstep(-0.33, -0.3, p.z); // tan tail, white flecks, pale tip
    float patchv = max(max(eyes, saddle), max(step(0.6, pn) * (1.0 - step(0.3, vMask.x)) * step(-0.095, p.z), tailp));
    vec3 white = vec3(0.92, 0.9, 0.86) * (0.95 + 0.1 * n1);
    vec3 tan = mix(vCoatA.rgb, vCoatC.rgb, smoothstep(0.3, 0.7, sqNoise(p * 12.0 + 1.0))) * (0.88 + 0.24 * n1);
    col = mix(white, tan, patchv);
  }
  col = mix(col, vec3(0.022, 0.018, 0.016), step(0.9, vMask.z));                 // eyes
  col = mix(col, vec3(0.2, 0.12, 0.1), step(0.4, vMask.z) * step(vMask.z, 0.9)); // nose, claws
  if (vMask.w > 0.5) {
    if (vMask.w < 1.5) {                                                          // pecan: warm brown, dark streaks tip to tip
      float st = sqNoise(vec3(atan(p.y, p.x) * 2.3, p.z * 55.0, 0.5));
      col = mix(vec3(0.27, 0.12, 0.05), vec3(0.08, 0.035, 0.015), smoothstep(0.4, 0.66, st));
      col = mix(col, vec3(0.34, 0.2, 0.09), smoothstep(0.019, 0.024, abs(p.z)));
    } else {                                                                      // walnut: tan shell, dark furrows
      float w = abs(sqNoise(p * 220.0) - 0.5) * 2.0, w2 = abs(sqNoise(p * 470.0 + 3.0) - 0.5) * 2.0;
      col = mix(vec3(0.07, 0.04, 0.02), vec3(0.36, 0.22, 0.11), smoothstep(0.08, 0.35, min(w, w2 + 0.25)));
    }
  }
  return col;
}`;
function patchShader(shader, uni) {
  shader.uniforms.uBones = uni.uBones; shader.uniforms.uRowOff = uni.uRowOff; shader.uniforms.uSqTime = U.uTime; shader.uniforms.uSqNight = U.uNight;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERT_PARS)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      mat4 sqM = sqBone(aSkin.x);
      if (aSkin.z < 0.999) sqM = sqM * aSkin.z + sqBone(aSkin.y) * (1.0 - aSkin.z);
      objectNormal = mat3(sqM) * objectNormal;
      vMask = aMask; vRest = position; vCoatA = iCoatA; vCoatB = iCoatB; vCoatC = iCoatC;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      if (aSkin.w > 0.0) { // tail hair breathes and stirs in the air
        float ph = uSqTime * 6.0 + position.z * 55.0 + float(gl_InstanceID) * 2.1;
        transformed += normal * (sin(ph) * 0.0016 + sin(ph * 1.73 + 1.3) * 0.0011) * aSkin.w;
        transformed.x += sin(uSqTime * 2.3 + position.z * 20.0 + float(gl_InstanceID)) * 0.0022 * aSkin.w * aMask.y;
      }
      transformed = (sqM * vec4(transformed, 1.0)).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
    .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= sqCoat();
      if (vMask.z < -0.5) { // hair cards fade out edge-on so they never read as flat planes
        vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        diffuseColor.a *= smoothstep(0.1, 0.42, abs(dot(fn, normalize(vViewPosition)))) * 1.25;
      }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.16, step(0.9, vMask.z));
      roughnessFactor = mix(roughnessFactor, 0.48, step(0.5, vMask.w));`)
    .replace('#include <opaque_fragment>', `{ // soft fur sheen at grazing angles
        float rim = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.5);
        outgoingLight += diffuseColor.rgb * rim * 0.28 * (1.0 - step(0.4, vMask.z)) * (1.0 - step(0.5, vMask.w)) * (1.0 - 0.85 * uSqNight);
      }
      #include <opaque_fragment>`);
}

// ------------------------------------------------------------------------------------------- 3x3 helpers
// row-major 3x3 rotation R = Ry(y) * Rx(x) * Rz(z)
function rotYXZ(o, y, x, z) {
  const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
  o[0] = cy * cz + sy * sx * sz; o[1] = -cy * sz + sy * sx * cz; o[2] = sy * cx;
  o[3] = cx * sz; o[4] = cx * cz; o[5] = -sx;
  o[6] = -sy * cz + cy * sx * sz; o[7] = sy * sz + cy * sx * cz; o[8] = cy * cx;
}
function mul3(o, oi, A, ai, B) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[oi + r * 3 + c] = A[ai + r * 3] * B[c] + A[ai + r * 3 + 1] * B[3 + c] + A[ai + r * 3 + 2] * B[6 + c];
}

const MAXN = 44, MAXF = 64, CAST = 13, BW = NB * 3;   // (CAST: rows for squirrels that act somewhere else: troupe)
const MAXP = 120, MAXB = 72;

export class Squirrels {
  constructor(game, acts) {
    this.g = game; this.acts = acts;
    this.now = 0; this.offer = null; this.caches = []; this.mounds = []; this.parts = []; this.hearts = [];
    this.tinfo = new Map(); this.sfxT = {}; this.stats = { ms: 0, near: 0, far: 0, active: 0 };
    const W = game.world;
    const ringOf = (flat) => { const r = []; for (let i = 0; i < flat.length; i += 2) r.push([flat[i] / 10, flat[i + 1] / 10]); return r; };
    const DENS = { 'Main Quad': 32, 'South Quad': 7, 'Bardeen Quadrangle': 6, 'Ikenberry Commons': 7, 'Hallene Gateway': 5, 'Illinois Field': 5, 'Morrow Plots': 2 };
    this.zones = [];
    for (const n in DENS) { const p = W.places.find(q => q.n === n); if (!p || !p.poly) continue; this.zones.push({ name: n, poly: ringOf(p.poly), n: DENS[n] }); }
    for (const [cls, f, , ni] of W.areas) { const nm = ni >= 0 ? W.names[ni] : ''; if (nm === 'Beckman Quadrangle' || nm === 'Alma Mater Plaza') this.zones.push({ name: nm, poly: ringOf(f), n: nm === 'Alma Mater Plaza' ? 3 : 4 }); }
    for (const z of this.zones) { let cx = 0, cz = 0; for (const [x, y] of z.poly) { cx += x; cz += y; } z.cx = cx / z.poly.length; z.cz = cz / z.poly.length; }
    this.mainQuad = this.zones.find(z => z.name === 'Main Quad');
    this.list = [];
    let id = 0;
    // more squirrels than names: the second Maple is Maple Jr., the third Maple III (each friend its own passport stamp)
    const used = new Map(), named = (base) => { const k = used.get(base) || 0; used.set(base, k + 1); return k ? `${base} ${['Jr.', 'III', 'IV', 'V'][k - 1] || k + 1}` : base; };
    for (const z of this.zones) for (let i = 0; i < z.n; i++) {
      const p = this.spawnPoint(z); if (!p) continue;
      let roll = rand(), type = TYPES[0]; for (const t of TYPES) { if (roll < t.p) { type = t; break; } roll -= t.p; }
      this.list.push(this.make(id, named(NAMES[((id + 1) * 7) % NAMES.length]), type, z, p[0], p[1])); id++;
    }
    this.pinto = this.make(999, 'Pinto Bean', PINTO, this.mainQuad, 0, 0);
    Object.assign(this.pinto, { pinto: true, active: false, hidden: true, bold: -1 });
    this.all = [...this.list, this.pinto];

    // bone texture: rows [0, MAXN) near LOD, [MAXN, MAXN + MAXF) far LOD
    this.boneData = new Float32Array(BW * (MAXN + MAXF + CAST) * 4);
    this.boneTex = new THREE.DataTexture(this.boneData, BW, MAXN + MAXF + CAST, THREE.RGBAFormat, THREE.FloatType);
    this.boneTex.magFilter = this.boneTex.minFilter = THREE.NearestFilter; this.boneTex.generateMipmaps = false; this.boneTex.needsUpdate = true;
    const hair = hairTexture();
    const mkMesh = (hi, max, rowOff, name) => {
      const geo = buildSquirrel(hi);
      for (const k of ['iCoatA', 'iCoatB', 'iCoatC']) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage));
      const uni = { uBones: { value: this.boneTex }, uRowOff: { value: rowOff } };
      const mat = fogify(new THREE.MeshStandardMaterial({ map: hair, alphaTest: 0.5, roughness: 0.9, metalness: 0 }), (shader) => patchShader(shader, uni));
      const m = new THREE.InstancedMesh(geo, mat, max);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.name = name;
      game.scene.add(m); return m;
    };
    this.near = mkMesh(true, MAXN, 0, 'squirrels-near');
    this.far = mkMesh(false, MAXF, MAXN, 'squirrels-far');
    this.tris = { near: this.near.geometry.index.count / 3, far: this.far.geometry.index.count / 3 };

    // contact shadows and nut-cache mounds: multiply-blended soft discs on the ground
    const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const bmat = new THREE.ShaderMaterial({
      uniforms: { ...TU },
      vertexShader: GLSL_TERRAIN + 'varying vec2 vUv; varying vec3 vC; void main() { vUv = uv; vC = vec3(0.5);\n#ifdef USE_INSTANCING_COLOR\n vC = instanceColor;\n#endif\n gl_Position = projectionMatrix * viewMatrix * terrainLift(modelMatrix * instanceMatrix * vec4(position, 1.0)); }',
      fragmentShader: 'varying vec2 vUv; varying vec3 vC; void main() { float d = length(vUv - 0.5) * 2.0; float a = 1.0 - smoothstep(0.15, 1.0, d); gl_FragColor = vec4(mix(vec3(1.0), vC, a), 1.0); }',
      transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    this.blobs = new THREE.InstancedMesh(disc, bmat, MAXB);
    this.blobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 3), 3);
    this.blobs.count = 0; this.blobs.frustumCulled = false; this.blobs.renderOrder = 1; this.blobs.name = 'squirrel-blobs';
    game.scene.add(this.blobs);
    // dirt clods and shell bits
    this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), fogify(new THREE.MeshStandardMaterial({ roughness: 0.95 })), MAXP);
    this.bits.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3);
    this.bits.count = 0; this.bits.frustumCulled = false; this.bits.name = 'squirrel-bits';
    game.scene.add(this.bits);
    // the pecan in the player's hand while offering
    this.handNut = new THREE.Mesh(handPecan(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
    this.handNut.scale.setScalar(1.7); this.handNut.visible = false; this.handNut.name = 'offered-pecan';

    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._v2 = new THREE.Vector3();
    this._s = new THREE.Vector3(); this._X = new THREE.Vector3(); this._Y = new THREE.Vector3(); this._Z = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
    this._fr = new THREE.Frustum(); this._pm = new THREE.Matrix4(); this._sph = new THREE.Sphere(new THREE.Vector3(), 0.6);
    this._fin = new Float32Array(NP); this._eu = new THREE.Euler(); this._p1 = [0, 0, 0]; this._p2 = [0, 0, 0]; this._L = new Float64Array(9); this._R = new Float64Array(NB * 9); this._T = new Float64Array(NB * 3);
    this.ctx = { P: null, speed: 0, fast: false, walk: false, high: false, fx: 0, fz: 1 };
  }

  // A few squirrels of its own for a scene that is not the campus (the planets): { mesh, list }, each s with s.wp, s.q,
  // s.moving, s.spd and s.scale for the caller to set; draw(dt) poses and draws them.
  // (row: whose first bones row: a troupe that may be on at the same time as another needs rows of its own; the last one is src/play/meets.js)
  troupe(n, round = {}, row = 0) {
    n = Math.min(n, row ? CAST - row : CAST - 1); const from = this.near.geometry, geo = new THREE.BufferGeometry(); for (const k in from.attributes) if (!k.startsWith('iCoat')) geo.setAttribute(k, from.attributes[k]); geo.setIndex(from.index);
    const list = Array.from({ length: n }, (_, i) => Object.assign(this.make(2000 + i, '', TYPES[i % TYPES.length], null, 0, 0), { bendT: 0 }, round));
    ['iCoatA', 'iCoatB', 'iCoatC'].forEach((k, j) => { const a = new Float32Array(n * 4); list.forEach((s, i) => a.set(s.coat.subarray(j * 4, j * 4 + 4), i * 4)); geo.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4)); });
    const uni = { uBones: { value: this.boneTex }, uRowOff: { value: MAXN + MAXF + row } }, mat = fogify(new THREE.MeshStandardMaterial({ map: this.near.material.map, alphaTest: 0.5, roughness: 0.9, metalness: 0 }), (shader) => patchShader(shader, uni));
    const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = 'squirrels-elsewhere'; const o = new THREE.Matrix4(), sv = new THREE.Vector3();
    return { mesh, list, draw: (dt) => { list.forEach((s, i) => { this.bones(s, this.finalPose(s, dt), MAXN + MAXF + row + i); o.compose(s.wp, s.q, sv.setScalar(s.hidden ? 0 : s.scale)); mesh.setMatrixAt(i, o); }); mesh.instanceMatrix.needsUpdate = true; this.boneTex.needsUpdate = true; } };
  }

  // ------------------------------------------------------------------ population
  make(id, name, type, zone, x, z) {
    const c = new THREE.Color(), coat = new Float32Array(12), k = rr(0.9, 1.08);
    c.set(type.back).multiplyScalar(k); coat.set([c.r, c.g, c.b, type.grizzle], 0);
    c.set(type.belly); coat.set([c.r, c.g, c.b, type === PINTO ? 1 : 0], 4);
    c.set(type.fringe); coat.set([c.r, c.g, c.b, rand() * 50], 8);
    return {
      id, name, type, pinto: false, active: true, zone, x, z, yaw: rand() * TAU, scale: type.scale * rr(0.94, 1.06), coat, bold: rand(), seed: rand() * 10,
      mode: 'forage', sub: 'pause', act: 'look', t: rand() * 3, tx: x, tz: z, spd: 1.5, moving: false,
      surf: 'ground', tree: null, ang: 0, ty: 0, fx: 0, fy: 1, limb: null, lt: 0, cl: null, goal: null,
      wp: new THREE.Vector3(x, 0, z), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0), qT: new THREE.Quaternion(),
      cur: Float32Array.from(STAND), tgt: Float32Array.from(STAND), prate: 12, gait: rand() * TAU, gaitAmp: 0,
      flick: 0, flickDur: 1, sniff: 0, osc: null, look: null, lookW: 0, nut: 0, nutKind: 0, nutG: null, nutLeft: 1, spin: 0,
      hidden: false, dP: 1e9, dC: 1e9, sfxT: 0,
    };
  }
  spawnPoint(z) {
    // squirrels live near trees: prefer points with a trunk within ~14 m
    let fallback = null;
    for (let k = 0; k < 8; k++) {
      const p = this.randomIn(z.poly); if (!p) continue; fallback = fallback || p;
      let near = false; this.g.trees.forEachNear(p[0], p[1], 14, (x, zz) => { if (!near && Math.hypot(x - p[0], zz - p[1]) < 14) near = true; });
      if (near) return p;
    }
    return fallback;
  }
  randomIn(poly) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let k = 0; k < 40; k++) {
      const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0);
      if (Collision.pip(x, z, poly) && !this.g.collision.inside(x, z)) return [x, z];
    }
    return null;
  }
  clearPath(x0, z0, x1, z1) {
    const C = this.g.collision;
    for (const t of [0.25, 0.5, 0.75, 1]) if (C.inside(lerp(x0, x1, t), lerp(z0, z1, t))) return false;
    return true;
  }
  randomNear(s, rmin = 1, rmax = 4) {
    const z = s.zone, inZone = !z || Collision.pip(s.x, s.z, z.poly);
    for (let k = 0; k < 8; k++) {
      let a = rand() * TAU; const r = rr(rmin, rmax);
      if (!inZone) a = Math.atan2(z.cx - s.x, z.cz - s.z) + rr(-0.6, 0.6); // wandered off: drift back toward the quad
      const x = s.x + Math.sin(a) * r, zz = s.z + Math.cos(a) * r;
      if ((!inZone || Collision.pip(x, zz, z.poly)) && this.clearPath(s.x, s.z, x, zz)) return [x, zz];
    }
    return [s.x, s.z];
  }

  // ------------------------------------------------------------------ trees
  treeInfo(i) {
    let ti = this.tinfo.get(i); if (ti) return ti;
    const T = this.g.trees, h = T.h[i], k = T.k ? T.k[i] : 0, sx = T.sx ? T.sx[i] : 1, rot = T.rot ? T.rot[i] : 0;
    const sp = SPECIES[k] || SPECIES[0], sc = h * sx, cr = Math.cos(rot), sr = Math.sin(rot);
    ti = { i, x: T.x[i], z: T.z[i], h, k, n: sp.n, r0: sp.r0 * sc, r1: sp.r1 * sc, top: sp.top * h, fork: sp.fork * h, a0: Math.PI + rot, limbs: [] };
    const w = (l) => [ti.x + l[0] * sc * cr + l[2] * sc * sr, l[1] * h, ti.z - l[0] * sc * sr + l[2] * sc * cr];
    for (const L of sp.limbs) {
      const b = w(L.b), e = w(L.e), d = [e[0] - b[0], e[1] - b[1], e[2] - b[2]], len = Math.hypot(...d), hl = Math.hypot(d[0], d[2]);
      const A = [d[0] / len, d[1] / len, d[2] / len], up = v3norm([-A[0] * A[1], 1 - A[1] * A[1], -A[2] * A[1]]);
      const R0 = this.rAt(ti, b[1]), te = Math.min(0.5, (R0 * 1.05) / Math.max(hl, 1e-3));
      ti.limbs.push({ b, e, A, up, len, r0: L.r0 * sc, r1: L.r1 * sc, az: Math.atan2(d[0], d[2]), te });
    }
    ti.climbMax = k === 2 ? Math.min(0.11 * h, 2.2) : ti.fork - 0.3;
    ti.den = k === 2 ? 0.3 * h : ti.top + 0.6;
    this.tinfo.set(i, ti); return ti;
  }
  occupants(ti, not) { let n = 0; for (const o of this.all) if (o !== not && o.tree === ti && o.surf !== 'ground' && o.active) n++; return n; }
  rAt(ti, y) { return ti.r0 + (ti.r1 - ti.r0) * clamp(y / ti.top, 0, 1); }
  // distance from the trunk axis to the bark at azimuth a: the trunk is an n-gon (vertices at a0 + i*2pi/n)
  barkR(ti, a, y) {
    const seg = TAU / ti.n; let d = (a - ti.a0) % seg; if (d < 0) d += seg;
    return this.rAt(ti, y) * Math.cos(Math.PI / ti.n) / Math.cos(d - Math.PI / ti.n);
  }
  faceAng(ti, a) { const seg = TAU / ti.n; let d = (a - ti.a0) % seg; if (d < 0) d += seg; return a - d + seg / 2; }
  nearestTree(x, z, R) {
    let best = -1, bd = R;
    this.g.trees.forEachNear(x, z, R, (tx, tz, h, i) => { const d = Math.hypot(tx - x, tz - z); if (d < bd) { bd = d; best = i; } });
    return best < 0 ? null : this.treeInfo(best);
  }
  // nearest reachable tree, avoiding running past the threat at (fx, fz)
  pickTree(s, fx, fz, R = 28) {
    const cands = [];
    this.g.trees.forEachNear(s.x, s.z, R, (x, z, h, i) => {
      const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d > R) return;
      let sc = d + (this.tinfo.has(i) ? 5 * this.occupants(this.tinfo.get(i), s) : 0);
      if (fx !== undefined) { const tx = fx - s.x, tz = fz - s.z, tl = Math.hypot(tx, tz) || 1, c = (dx * tx + dz * tz) / ((d || 1) * tl); if (c > 0.3 && d > tl * 0.5) sc += 14 * c; }
      cands.push([sc, x, z, i]);
    });
    cands.sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < Math.min(4, cands.length); k++) if (this.clearPath(s.x, s.z, cands[k][1], cands[k][2])) return this.treeInfo(cands[k][3]);
    return null;
  }

  // ------------------------------------------------------------------ public API
  spawnPinto() {
    const s = this.pinto; if (s.active || !this.mainQuad) return;
    if (!this.wantsOut(s)) return;   // she is in her nest like the rest (dark, wet or bitter cold): the Quad hint says why
    const P = this.g.player.pos, mq = this.mainQuad;
    const nearQuad = Collision.pip(P.x, P.z, mq.poly) || Math.hypot(P.x - mq.cx, P.z - mq.cz) < 160;
    const cx = nearQuad ? P.x : mq.cx, cz = nearQuad ? P.z : mq.cz;
    // come down head first from a Quad tree in view of the player
    let best = -1, bs = 1e9;
    this.g.trees.forEachNear(cx, cz, nearQuad ? 34 : 150, (x, z, h, i) => {
      const inQ = Collision.pip(x, z, mq.poly) || Collision.pip(x + 4, z, mq.poly) || Collision.pip(x - 4, z, mq.poly) || Collision.pip(x, z + 4, mq.poly) || Collision.pip(x, z - 4, mq.poly);
      if (!inQ) return; const sc = Math.abs(Math.hypot(x - cx, z - cz) - 13) + rand() * 4 + (this.tinfo.has(i) ? 20 * this.occupants(this.tinfo.get(i)) : 0); if (sc < bs) { bs = sc; best = i; }
    });
    Object.assign(s, { active: true, hidden: false, zone: mq, nut: 0, follow: null, lead: false });
    if (best >= 0) {
      const ti = this.treeInfo(best);
      Object.assign(s, { surf: 'tree', tree: ti, ang: Math.atan2(P.x - ti.x, P.z - ti.z) + rr(-0.5, 0.5), ty: ti.climbMax * 0.9, fx: 0, fy: -1, mode: 'perch', t: 2.2, peekT: 9 });
      s.x = ti.x; s.z = ti.z; this.place(s, 1);
      s.q.copy(s.qT);
    } else {
      const p = this.randomIn(mq.poly); if (!p) { s.active = false; s.hidden = true; return; }
      Object.assign(s, { surf: 'ground', x: p[0], z: p[1], mode: 'forage', sub: 'pause', act: 'sit', t: 2 });
      this.place(s, 1); s.q.copy(s.qT);
    }
    this.g.music && this.g.music.stinger('rare');
    this.acts.hud.toast('A rustle in the leaves', 'Something white and spotted is coming down a tree on the Main Quad…', undefined, { ambient: true });
  }
  // On a squirrel lawn with (nearly) every squirrel in its nest, say why (once until they come back out), so an empty Quad never
  // reads as a broken quest
  quietHint(dt) {
    if (this.out > 0.25) { this.hinted = false; return; }
    if (this.hinted || this.out > 0.1 || this.ctx.high || (this.hintT = (this.hintT || 0) - dt) > 0) return;
    this.hintT = 0.5;
    for (const q of this.all) if (q.guest && !q.hidden && q.dP < 60) return;   // (visitors at your feeder are out: no "they're asleep")
    const p = this.g.player.pos, z = this.zones.find(z => Math.abs(p.x - z.cx) < 300 && Math.abs(p.z - z.cz) < 300 && Collision.pip(p.x, p.z, z.poly));
    if (!z) return;
    this.hinted = true;
    const R = rhythm(this.g), hour = this.g.env ? this.g.env.hour : 12, dark = (U.uNight.value || 0) > 0.3 || hour < 6.5 || hour > 19.5;
    const why = R.snow > 0.08 ? "They're sitting out the snow in their nests up in the trees. Come back when it stops."
      : R.rain > 0.06 ? "They're sitting out the rain in their nests up in the trees. Come back when it's dry."
      : dark ? (hour > 3 && hour < 12 ? "They're still asleep in their nests up in the trees. Come back later this morning." : "They're asleep in their nests up in the trees. Come back in the morning.")
      : R.temp < 30 ? "It's too cold for them today: they're curled up in their nests. Try a milder day."
      : "They're tucked up in their nests right now. Come back on a dry morning.";
    this.acts.hud.toast(this.out > 0.01 ? 'Hardly any squirrels out' : 'No squirrels out', why, 5200, { ambient: true });
  }
  nearestFeedable(px, pz) {
    if (this.offer) return null;
    let best = null, bd = 3.2;
    for (const s of this.all) {
      if (s.hidden || !s.active || s.surf !== 'ground' || s.follow || !(s.mode === 'forage' || s.mode === 'alert' || s.mode === 'eat')) continue;
      if (s.guest && s.guest.shy) continue;   // (a flying squirrel at your feeder won't take one from your hand)
      if (s.mode === 'eat' && s.src === 'player') continue;
      const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  // Offer a pecan: the player kneels with it held out; the squirrel comes to take it.
  feed(s) {
    if (!s || this.offer) return;
    const P = this.g.player;
    this.offer = { s, t: 0, k: 0, x: P.pos.x, z: P.pos.z, done: false, hand: new THREE.Vector3(P.pos.x, 0.45, P.pos.z) };
    this.attachHandNut(true);
    if (s.mode === 'eat') { s.nut = 0; }
    s.mode = 'approach'; s.sub = 'stop'; s.t = s.pinto ? rr(1.2, 1.8) : rr(0.4, 0.8); s.burst = 0; s.flick = s.flickDur = 0.7;
    this.sfx('chirp', s);
  }
  scare(x, z, r) {
    for (const s of this.all) {
      if (s.hidden || !s.active) continue;
      if (Math.hypot(s.wp.x - x, s.wp.z - z) > r) continue;
      if (s.surf === 'ground') { if (s.mode !== 'totree' && s.mode !== 'dash') this.startFlee(s, x, z); }
      else if (s.mode === 'perch') { s.t = Math.max(s.t, 5); s.flick = s.flickDur = 1.2; this.sfx('kuk', s); }
    }
  }
  spawnHeart(x, z) {
    const el = document.createElement('div'); el.textContent = '♥'; el.style.cssText = 'position:fixed;color:#ff7a3c;font-size:28px;pointer-events:none;z-index:25;text-shadow:0 1px 6px rgba(0,0,0,.5);transition:transform 1.2s ease-out, opacity 1.2s;';
    document.body.appendChild(el);
    this.hearts.push({ el, x, z, t: 0 });
  }

  // ------------------------------------------------------------------ feeder guests (src/sill.js)
  // Squirrels at the player's feeder: a roster squirrel (by name) borrowed for the visit, Pinto Bean, or a night visitor
  // from outside the roster (a flying squirrel, made here). A guest is out whatever the hour or weather, keeps to a few
  // metres around the feeder (its zone is a small ring there), eats at the foot of the post and up on the tray, and
  // goes back to its own quad, out of sight, when released. Everything else (hops, trees, fleeing a runner, a pecan
  // from your hand) is the usual squirrel. F: { x, z, yaw, y (the tray's top), seats: [{ x, z }] } from the feeder.
  // o: { name, coat ('fox' 'grey' 'black' 'flying' 'pinto'), feeder: F, at: [x, z] (to hop in from), nap (asleep up on
  // the tray: a flying squirrel by day) }. Returns the squirrel.
  addGuest(o) {
    const F = o.feeder, type = GUEST_TYPES[o.coat] || TYPES[0];
    let s = o.coat === 'pinto' ? this.pinto : o.coat === 'flying' ? null : this.list.find(q => q.name === o.name);
    if (s && s.guest) return s;
    if (s && this.offer && this.offer.s === s) this.endOffer(false);
    if (!s) { s = this.make(900 + ((this.guestN = (this.guestN || 0) + 1) % 99), o.name, type, null, F.x, F.z); s.made = true; this.all.push(s); }
    s.home = { zone: s.zone, active: s.active };
    if (!s.pinto && s.type !== type) this.recoat(s, type);
    s.guest = { F, shy: !!s.made, nap: !!o.nap, stay: o.coat === 'flying' };
    s.zone = F.ring || (F.ring = { name: 'feeder', poly: Array.from({ length: 10 }, (_, i) => [F.x + Math.sin(i / 10 * TAU) * 4.5, F.z + Math.cos(i / 10 * TAU) * 4.5]), n: 0, cx: F.x, cz: F.z });
    const a = rand() * TAU, r = rr(0.8, 2.6), p = o.at || [F.x + Math.sin(a) * r, F.z + Math.cos(a) * r];
    Object.assign(s, { active: true, hidden: false, surf: 'ground', tree: null, ty: 0, cl: null, limb: null, follow: null, lead: false, nut: 0, goal: null, panic: false, jump: null, x: p[0], z: p[1], yaw: rand() * TAU });
    const seat = s.guest.stay && F.seats.find(q => !q.by);
    if (seat) { seat.by = s; s.seat = seat; this.settleTray(s); s.x = seat.x; s.z = seat.z; }
    else if (o.at) { s.goal = { feeder: true }; this.hop(s, F.x + Math.sin(a) * 0.3, F.z + Math.cos(a) * 0.3, 2.2); }
    else if (rand() < 0.5) this.startEat(s, PECAN, 'feeder');
    else { s.mode = 'forage'; this.setAct(s, 'sit', rr(0.5, 2)); }
    this.place(s, 1); s.q.copy(s.qT);
    return s;
  }
  releaseGuest(s) {
    if (!s || !s.guest) return;
    if (this.offer && this.offer.s === s) this.endOffer(false);
    if (s.seat) { s.seat.by = null; s.seat = null; }
    const H = s.home || {}; s.guest = null; s.home = null; s.jump = null; s.nut = 0;
    if (s.made) { const i = this.all.indexOf(s); if (i >= 0) this.all.splice(i, 1); s.active = false; s.hidden = true; return; }
    s.zone = H.zone || s.zone;
    Object.assign(s, { surf: 'ground', tree: null, ty: 0, follow: null, lead: false, goal: null, mode: 'away', hidden: true, t: rr(4, 15) });
    if (s.pinto && !H.active) { s.active = false; return; }
    const p = s.zone && s.zone.poly ? this.spawnPoint(s.zone) : null;   // home to its own quad, out of sight
    if (p) { s.x = p[0]; s.z = p[1]; }
    this.place(s, 1);
  }
  releaseGuests() { for (let i = this.all.length - 1; i >= 0; i--) if (this.all[i] && this.all[i].guest) this.releaseGuest(this.all[i]); }
  // a feeder visit's coat on a roster squirrel, for as long as this page is open
  recoat(s, type) {
    const c = new THREE.Color(), k = rr(0.9, 1.08), C = s.coat;
    c.set(type.back).multiplyScalar(k); C[0] = c.r; C[1] = c.g; C[2] = c.b; C[3] = type.grizzle;
    c.set(type.belly); C[4] = c.r; C[5] = c.g; C[6] = c.b; C[7] = type === PINTO ? 1 : 0;
    c.set(type.fringe); C[8] = c.r; C[9] = c.g; C[10] = c.b;
    s.type = type; s.scale = type.scale * rr(0.94, 1.06);
  }
  // a guest's next idea, now and then: to the feeder
  guestNext(s) {
    if (rand() > 0.45) return false;
    const F = s.guest.F, a = Math.atan2(s.x - F.x, s.z - F.z) + rr(-0.5, 0.5);
    s.goal = { feeder: true }; this.hop(s, F.x + Math.sin(a) * 0.3, F.z + Math.cos(a) * 0.3, 1.9);
    return true;
  }
  // at the foot of the post: up onto the tray if a seat is free, else a pecan right here
  guestArrive(s) {
    const F = s.guest && s.guest.F; if (!F) return this.pickMicro(s);
    const seat = F.seats.find(q => !q.by);
    if (seat && rand() < 0.75) this.trayJump(s, seat, false); else this.startEat(s, PECAN, 'feeder');
  }
  // a hop up to a seat on the tray, or (seat null) down to the grass; flee: away from the player once down
  trayJump(s, seat, flee) {
    const F = s.guest.F, P = this.ctx.P;
    let x1, z1, y1 = 0;
    if (seat) { seat.by = s; s.seat = seat; x1 = seat.x; z1 = seat.z; y1 = F.y; }
    else {
      if (s.seat) { s.seat.by = null; s.seat = null; }
      const a = (flee && P ? Math.atan2(F.x - P.x, F.z - P.z) : rand() * TAU) + rr(-0.5, 0.5), r = rr(0.45, 0.8);
      x1 = F.x + Math.sin(a) * r; z1 = F.z + Math.cos(a) * r;
    }
    s.jump = { x0: s.x, z0: s.z, y0: s.surf === 'tray' ? s.ty : 0, x1, z1, y1, u: 0, dur: seat ? 0.45 : 0.5, flee };
    s.surf = 'tray'; s.ty = s.jump.y0; s.mode = 'tjump'; s.nut = 0; s.yaw = Math.atan2(x1 - s.x, z1 - s.z);
    this.sfx('scrabble', s);
  }
  jumpStep(s, dt) {
    const J = s.jump, T = s.tgt;
    if (!J || !s.guest) { s.jump = null; s.surf = 'ground'; s.ty = 0; s.mode = 'forage'; this.setAct(s, 'look', 1); return; }
    J.u = Math.min(1, J.u + dt / J.dur); const e = J.u, arc = Math.sin(Math.PI * e);
    s.x = lerp(J.x0, J.x1, e); s.z = lerp(J.z0, J.z1, e); s.ty = lerp(J.y0, J.y1, e) + arc * 0.26;
    T.set(MOVE); T[PK.pitch] = (J.y1 > J.y0 ? 0.6 : -0.4) * arc; T[PK.t0] = 0.6 * arc; s.moving = true; s.spd = 2.6;
    if (J.u < 1) return;
    s.jump = null;
    if (s.seat) { this.settleTray(s); s.x = s.seat.x; s.z = s.seat.z; return; }
    s.surf = 'ground'; s.ty = 0; s.mode = 'forage';
    if (J.flee && this.ctx.P) this.startFlee(s, this.ctx.P.x, this.ctx.P.z); else this.setAct(s, 'sit', rr(1, 2.2));
  }
  // sitting on the tray: a pecan in both paws, a look around, then down again (a flying squirrel stays; by day it naps)
  settleTray(s) {
    const G = s.guest;
    Object.assign(s, { surf: 'tray', ty: G.F.y, mode: 'tray', sub: G.nap ? 'nap' : 'eat', t: rr(5, 9), tt: G.stay ? 1e9 : rr(9, 18), yaw: G.F.yaw + rr(-0.8, 0.8) });
    if (!G.nap) { s.nut = 1; s.nutKind = PECAN; s.nutLeft = 1; s.t0 = s.t; s.crack = rr(0.5, 1); s.osc = 'nibble'; }
  }
  trayStep(s, dt) {
    const G = s.guest, T = s.tgt, c = this.ctx;
    if (!G || !s.seat) { s.surf = 'ground'; s.ty = 0; s.mode = 'forage'; s.nut = 0; this.setAct(s, 'look', 1); return; }
    s.tt -= dt;
    if (!G.nap && !G.stay && c.fast && s.dP < 5.5) return this.trayJump(s, null, true);   // startled: down and away
    if (s.sub === 'nap') {   // curled up asleep, the odd twitch of the tail when you come close
      T.set(LIE); T[PK.hp] = 0.35; T[PK.t0] = 0.9; T[PK.t1] = 0.8; T[PK.t2] = 0.6;
      if (s.dP < 4 && rand() < dt * 0.25) s.flick = s.flickDur = 0.7;
      return;
    }
    if (s.sub === 'eat') {
      T.set(EAT); s.osc = 'nibble'; s.spin += dt * (1.2 + Math.sin(this.now * 0.7 + s.seed));
      s.nutLeft = 0.45 + 0.55 * clamp(s.t / s.t0, 0, 1);
      if ((s.crack -= dt) <= 0) { s.crack = rr(0.8, 1.7); this.shells(s); if (s.dC < 14) this.sfx('crack', s); }
      if (s.t <= 0) { s.nut = 0; s.sub = 'look'; s.t = rr(1.5, 3); s.flick = s.flickDur = 0.9; }
    } else {
      T.set(SIT); if (s.dP < 12) this.lookAt(s, c.P.x, 1.5, c.P.z, 0.85); else T[PK.hy] = 0.9 * Math.sin(this.now * 0.7 + s.seed);
      if (s.t <= 0) {
        if (s.tt <= 0) return this.trayJump(s, null, false);
        s.sub = 'eat'; s.t = s.t0 = rr(5, 9); s.nut = 1; s.nutKind = PECAN; s.nutLeft = 1; s.crack = rr(0.5, 1);
      }
    }
  }

  // ------------------------------------------------------------------ journal credit (the moment the nut changes paws)
  credit(s) {
    this.acts.audio.chirp && this.acts.audio.chirp();
    this.spawnHeart(s.wp.x, s.wp.z);
    const st = this.acts.state;
    st.fed = st.fed || [];
    const key = s.pinto ? 'pinto' : 'sq' + s.id;
    const isNew = !st.fed.includes(key);
    if (isNew) st.fed.push(key);
    if (s.pinto) {
      this.acts.done('pinto', 'Pinto Bean befriended!', 'The legendary piebald squirrel took a pecan right from your hand. Few have been so lucky.');
    } else {
      const n = st.fed.filter(k => k !== 'pinto').length;
      this.acts.hud.toast(isNew ? 'New friend' : 'Snack time', `${s.name} the ${s.type.label} ${isNew ? 'took the pecan from your hand' : 'is happy to see you again'}. (${n} befriended)`);
      if (n >= 5) this.acts.done('feed5', 'Squirrel whisperer', 'Five squirrels befriended. The Main Quad squirrels will talk about you.');
    }
    this.acts.save();
    if (!this.pinto.active && (st.fed.length >= 3 || this.acts.luck > 0)) setTimeout(() => this.spawnPinto(), 4000);
  }

  // ------------------------------------------------------------------ world conditions
  outFrac() { return rhythm(this.g).squirrel; }
  wantsOut(s) { return s.guest ? true : s.pinto ? this.out > 0.12 : s.bold < this.out; }   // (feeder guests wait for you, any hour)
  threat(s) {
    const c = this.ctx; if (c.high) return 0;
    const dx = s.wp.x - c.P.x, dz = s.wp.z - c.P.z, d = Math.hypot(dx, dz), shy = s.pinto ? 1.6 : 1;
    if (c.fast) { if (d < 5.5 * shy) return 2; if (d < 10 * shy) return 1; }
    if (c.walk && d < 1.5 * shy && (dx * c.fx + dz * c.fz) > 0.3 * d) return 3;
    return 0;
  }

  // ------------------------------------------------------------------ mode starts
  setAct(s, act, t) { s.sub = 'pause'; s.act = act; s.t = t; if (act === 'flick' || act === 'sit') { s.flick = s.flickDur = rr(0.6, 1.1); } }
  pickMicro(s) {
    const r = rand();
    if (r < 0.28) this.setAct(s, 'sniff', rr(0.8, 2));
    else if (r < 0.44) this.setAct(s, 'look', rr(0.5, 1.4));
    else if (r < 0.54) this.setAct(s, 'half', rr(1, 2.2));
    else if (r < 0.64) this.setAct(s, 'sit', rr(1.5, 3.5));
    else if (r < 0.7) this.setAct(s, 'scratch', rr(0.9, 1.6));
    else if (r < 0.76) this.setAct(s, 'groom', rr(1.5, 2.8));
    else if (r < 0.9) this.setAct(s, 'dig', rr(0.8, 1.6));
    else this.setAct(s, 'flick', rr(0.6, 1.2));
  }
  hop(s, x, z, spd) { s.mode = 'forage'; s.sub = 'hop'; s.tx = x; s.tz = z; s.spd = spd; s.t = 6; }
  nextForage(s) {
    if (s.guest && this.guestNext(s)) return;
    if (!this.wantsOut(s)) return this.goHome(s);
    if (s.act === 'dig' && rand() < 0.3) return this.startEat(s, WALNUT, 'wild');
    const r = rand(), c = this.ctx;
    if (r < 0.05 && !s.pinto && this.out > 0.8) { const o = this.partner(s); if (o) return this.startChase(o, s); }
    if (r < 0.1) { const k = this.caches.find(k => Math.hypot(k.x - s.x, k.z - s.z) < 8); if (k) { this.caches.splice(this.caches.indexOf(k), 1); s.goal = k; const a = Math.atan2(k.x - s.x, k.z - s.z), o = 0.15 * s.scale; return this.hop(s, k.x - Math.sin(a) * o, k.z - Math.cos(a) * o, 1.8); } }
    if (r < 0.17) { const ti = this.nearestTree(s.x, s.z, 12); if (ti && this.clearPath(s.x, s.z, ti.x, ti.z)) return this.toTree(s, ti, rand() < 0.25 ? 'limb' : 'perch', 2.6); }
    if (r < 0.34 && s.dP < 13 && c.speed < 0.3 && !s.pinto && !c.P.y) { // bold campus squirrels drift toward a still person
      const a = Math.atan2(c.P.x - s.x, c.P.z - s.z) + rr(-0.3, 0.3), d = Math.max(0, Math.min(s.dP - 1.4, rr(2, 6))); return this.hop(s, s.x + Math.sin(a) * d, s.z + Math.cos(a) * d, 1.7);
    }
    const long = rand() < 0.2, p = this.randomNear(s, long ? 4 : 0.7, long ? 9 : 3);
    this.hop(s, p[0], p[1], long ? rr(2.6, 3.4) : rr(1.2, 2));
  }
  startEat(s, kind, src) {
    s.mode = 'eat'; s.nutKind = kind; s.nut = 1; s.t = rr(6.5, 9.5); s.t0 = s.t; s.crack = rr(0.5, 1); s.src = src; s.nutLeft = 1; s.osc = 'nibble';
  }
  startCarry(s, kind) {
    s.mode = 'carry'; s.nut = 2; s.nutKind = kind; s.spd = 2.8;
    const sf = this.g.surface;
    let p = null;
    for (let k = 0; k < 6 && !p; k++) { const c = this.randomNear(s, 4, 9); if (!sf || !sf.kind || sf.kind(c[0], c[1]) === 'grass' || k === 5) p = c; }
    s.tx = p[0]; s.tz = p[1]; s.t = 9;
  }
  startAlert(s, x, z) {
    s.mode = 'alert'; s.t = rr(1.2, 2.6); s.ax = x; s.az = z; s.flick = s.flickDur = rr(1, 1.6); if (s.nut === 1) s.nut = 2;
    if (rand() < 0.5) this.sfx('kuk', s);
  }
  startFlee(s, fx, fz) {
    if (s.follow) s.follow = null;
    if (s.lead) s.lead = false;
    if (s.nut === 1) s.nut = 2;
    if (this.offer && this.offer.s === s) this.endOffer(false);
    const ti = this.pickTree(s, fx, fz);
    if (ti) this.toTree(s, ti, rand() < 0.15 && ti.limbs.length ? 'limb' : 'perch', s.pinto ? 6.6 : rr(5.2, 6.2), true);
    else { const a = Math.atan2(s.x - fx, s.z - fz) + rr(-0.5, 0.5); const x = s.x + Math.sin(a) * 9, z = s.z + Math.cos(a) * 9; s.mode = 'dash'; s.tx = this.clearPath(s.x, s.z, x, z) ? x : s.x - Math.sin(a) * 6; s.tz = this.clearPath(s.x, s.z, x, z) ? z : s.z - Math.cos(a) * 6; s.spd = 5.5; s.t = 4; s.legs = 1; }
    if (rand() < 0.6) this.sfx('kuk', s);
  }
  toTree(s, ti, goal, spd, panic = false) { s.mode = 'totree'; s.tree = ti; s.goal = goal; s.spd = spd; s.panic = panic; s.t = 14; }
  goHome(s) {
    const ti = this.nearestTree(s.x, s.z, 40);
    if (ti && this.clearPath(s.x, s.z, ti.x, ti.z)) return this.toTree(s, ti, 'den', 3.2);
    if (s.dC > 25) { s.hidden = true; s.mode = 'away'; s.t = rr(10, 30); return; }
    this.setAct(s, 'sit', 2);
  }
  partner(s) {
    for (const o of this.list) if (o !== s && !o.hidden && o.surf === 'ground' && o.mode === 'forage' && !o.follow && !o.lead && Math.hypot(o.x - s.x, o.z - s.z) < 7) return o;
    return null;
  }
  // a playful chase: the leader runs a loop (up and around a trunk, down, across the lawn); the chaser replays the
  // leader's track a moment behind
  startChase(lead, fol) {
    lead.lead = true; lead.trail = lead.trail || Array.from({ length: 96 }, () => ({ t: -1, x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, gait: 0, surf: 'ground', tree: null, ang: 0, ty: 0, fx: 0, fy: 1, yaw: 0, cl: false })); lead.ti = 0;
    for (const e of lead.trail) e.t = -1;
    const ti = this.nearestTree(lead.x, lead.z, 14);
    if (ti && this.clearPath(lead.x, lead.z, ti.x, ti.z)) this.toTree(lead, ti, 'loop', 5);
    else { const p = this.randomNear(lead, 5, 9); lead.mode = 'dash'; lead.tx = p[0]; lead.tz = p[1]; lead.spd = 4.5; lead.t = 4; lead.legs = 2; }
    fol.mode = 'follow'; fol.follow = lead; fol.delay = rr(0.45, 0.65); fol.t = 30;
    this.sfx('chatter', lead);
  }
  attach(s) {
    // reach the trunk: jump onto the bark and plan the spiral
    const ti = s.tree; s.surf = 'tree'; s.ang = Math.atan2(s.x - ti.x, s.z - ti.z); s.ty = 0.05;
    const P = this.ctx.P, away = Math.atan2(ti.x - P.x, ti.z - P.z);
    let y1, a1;
    if (s.goal === 'den') { y1 = ti.den; a1 = s.ang + rr(-1, 1) * Math.PI; }
    else if (s.goal === 'loop') { y1 = Math.min(ti.climbMax, rr(1.8, 3.2)); a1 = s.ang + (rand() < 0.5 ? 1 : -1) * rr(1.2, 1.8) * TAU; }
    else if (s.goal === 'limb' && ti.limbs.length) {
      let bl = null, bd = -2; for (const L of ti.limbs) { const d = Math.cos(L.az - (s.panic ? away : s.ang)) + rand() * 0.4; if (d > bd) { bd = d; bl = L; } }
      s.limb = bl; y1 = bl.b[1] + bl.A[1] * bl.len * bl.te - 0.08; a1 = bl.az;
    } else { s.goal = 'perch'; y1 = Math.min(rr(0.4, 0.8) * ti.climbMax, rr(2.2, 4.2)); a1 = s.panic ? away + rr(-0.4, 0.4) : s.ang + rr(-2, 2); }
    if (s.goal === 'perch') for (const o of this.all) { // share the trunk: don't perch on top of another squirrel
      if (o === s || o.tree !== ti || o.surf === 'ground' || !o.active) continue;
      if (Math.abs(o.ty - y1) < 0.8 && Math.abs(wrapA(o.ang - a1)) < 1.2) { a1 += Math.PI; if (Math.abs(o.ty - y1) < 0.4) y1 = Math.max(0.8, y1 - 0.9); }
    }
    if (s.goal !== 'loop') { // spiral: at least most of a turn on the way up, in whichever direction we started
      let da = wrapA(a1 - s.ang);
      if ((s.panic || rand() < 0.6) && Math.abs(da) < 2.4 && y1 > 1.6) da += (da >= 0 ? 1 : -1) * TAU;
      a1 = s.ang + da;
    }
    this.planPath(s, a1, Math.max(0.3, y1), s.panic ? rr(2.2, 2.8) : rr(1.3, 1.8));
    s.mode = 'climb';
  }
  planPath(s, a1, y1, spd) {
    const R = this.rAt(s.tree, (s.ty + y1) / 2) + 0.03, L = Math.hypot(R * (a1 - s.ang), y1 - s.ty);
    s.cl = { a0: s.ang, a1, y0: s.ty, y1, u: 0, dur: Math.max(0.4, L / spd), R };
    s.spd = spd;
  }
  dismount(s) {
    const ti = s.tree, R = ti.r0 + 0.12;
    s.surf = 'ground'; s.x = ti.x + Math.sin(s.ang) * R; s.z = ti.z + Math.cos(s.ang) * R; s.yaw = s.ang; s.ty = 0;
    const d = rr(1.2, 3.2), x = s.x + Math.sin(s.ang) * d, z = s.z + Math.cos(s.ang) * d;
    if (this.clearPath(s.x, s.z, x, z)) this.hop(s, x, z, 2.4); else this.setAct(s, 'look', 1);
  }

  // ------------------------------------------------------------------ movement
  hopTo(s, tx, tz, spd, dt) {
    const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz);
    s.moving = true; s.spd = spd;
    if (d < 0.05) return true;
    const dy = wrapA(Math.atan2(dx, dz) - s.yaw), tr = (spd > 3 ? 9 : 7) * dt;
    s.yaw += clamp(dy, -tr, tr); s.bendT = clamp(dy, -0.5, 0.5);
    const v = spd * (0.55 + 0.9 * Math.max(0, Math.sin(s.gait))) * Math.max(0.15, Math.cos(clamp(dy, -1.5, 1.5)));
    const st = Math.min(d, v * dt);
    s.x += Math.sin(s.yaw) * st; s.z += Math.cos(s.yaw) * st;
    return d - st < 0.05;
  }
  // move along the planned trunk spiral; returns true at the end
  pathStep(s, dt) {
    const c = s.cl; c.u = Math.min(1, c.u + dt / c.dur);
    const e = c.u < 0.85 ? c.u / 0.85 * 0.9 : 0.9 + 0.1 * Math.sin((c.u - 0.85) / 0.15 * Math.PI / 2); // brisk, settle at the end
    s.ang = lerp(c.a0, c.a1, e); s.ty = lerp(c.y0, c.y1, e);
    const fx = c.R * (c.a1 - c.a0), fy = c.y1 - c.y0, l = Math.hypot(fx, fy) || 1;
    s.fx = fx / l; s.fy = fy / l; s.moving = c.u < 0.97; s.spd = c.u < 0.97 ? Math.hypot(fx, fy) / c.dur : 0;
    if (s.moving && s.dC < 14 && this.now > s.sfxT) { s.sfxT = this.now + rr(0.25, 0.45); this.sfx('scrabble', s); }
    return c.u >= 1;
  }
  lookAt(s, x, y, z, w = 1) {
    // target head yaw / pitch in model space from the current orientation
    const v = this._v.set(x - s.wp.x, y - s.wp.y, z - s.wp.z).applyQuaternion(this._q2.copy(s.q).invert());
    v.y -= 0.12 * s.scale;
    const yaw = Math.atan2(v.x, v.z), pit = Math.atan2(v.y, Math.hypot(v.x, v.z)), T = s.tgt;
    T[PK.hy] = lerp(T[PK.hy], clamp(yaw, -1.35, 1.35), w);
    T[PK.hp] = lerp(T[PK.hp], clamp(pit - T[PK.pitch] - T[PK.spine], -1.6, 0.9), w);
    return yaw;
  }

  // ------------------------------------------------------------------ behaviour
  step(s, dt) {
    s.t -= dt; s.moving = false; s.osc = null; s.sniff = 0; s.bendT = 0;
    const T = s.tgt, c = this.ctx;
    switch (s.mode) {
      case 'away': if (s.t <= 0) { s.t = rr(8, 20); if (this.wantsOut(s) && s.dC > 25) { s.hidden = false; s.mode = 'forage'; this.setAct(s, 'look', 1); } } return;
      case 'den':
        if (s.t <= 0) { s.t = rr(6, 20); if (this.wantsOut(s) && !(c.fast && s.dP < 12)) { s.hidden = false; s.mode = 'descend'; s.fy = -1; this.planPath(s, s.ang + rr(-1.5, 1.5) * Math.PI, 0.05, rr(1.1, 1.5)); } }
        return;
      case 'forage': case 'alert': case 'eat': case 'carry': case 'bury': {
        const th = this.threat(s);
        if (th === 2) return this.startFlee(s, c.P.x, c.P.z);
        if (th === 1 && s.mode !== 'alert' && s.mode !== 'bury') this.startAlert(s, c.P.x, c.P.z);
        if (th === 3 && s.mode !== 'bury') { const a = Math.atan2(s.x - c.P.x, s.z - c.P.z) + rr(-0.7, 0.7), p = [s.x + Math.sin(a) * rr(1.6, 2.6), s.z + Math.cos(a) * rr(1.6, 2.6)]; if (s.nut === 1) s.nut = 2; if (this.clearPath(s.x, s.z, p[0], p[1])) { const keep = s.nut; this.hop(s, p[0], p[1], 3.2); s.nut = keep; if (keep) s.after = 'eat'; } }
      }
    }
    switch (s.mode) {
      case 'forage': {
        if (s.sub === 'hop') {
          T.set(MOVE);
          if (this.hopTo(s, s.tx, s.tz, s.spd, dt) || s.t <= 0) {
            if (s.goal && s.goal.kind) { const k = s.goal; s.goal = null; s.dig = k; this.setAct(s, 'dig', 1.3); }
            else if (s.goal && s.goal.feeder) { s.goal = null; this.guestArrive(s); }
            else if (s.after === 'eat' && s.nut) { s.after = null; this.startEat(s, s.nutKind || WALNUT, 'wild'); }
            else this.pickMicro(s);
          }
        } else {
          const a = s.act, tt = this.now;
          if (a === 'sniff') { T.set(SNIFF); s.sniff = 1; T[PK.hy] = 0.35 * Math.sin(tt * 1.4 + s.seed); }
          else if (a === 'look') { T.set(STAND); T[PK.hp] = 0.3; T[PK.hy] = 0.8 * Math.sin(tt * 0.9 + s.seed); T[PK.pitch] = 0.12; }
          else if (a === 'half') { T.set(HALF); s.sniff = 0.6; T[PK.hy] = 0.5 * Math.sin(tt * 0.8 + s.seed); }
          else if (a === 'sit') { T.set(SIT); if (s.dP < 14) this.lookAt(s, c.P.x, 1.5, c.P.z, 0.85); else T[PK.hy] = 0.9 * Math.sin(tt * 0.7 + s.seed); }
          else if (a === 'scratch') { T.set(SCRATCH); s.osc = 'scratch'; }
          else if (a === 'groom') { T.set(GROOM); s.osc = 'groom'; }
          else if (a === 'dig') { T.set(DIG); s.osc = 'dig'; if (rand() < dt * 14) this.dirt(s, 1); if (s.dC < 12 && this.now > s.sfxT) { s.sfxT = this.now + 0.3; this.sfx('dig', s); } }
          else { T.set(STAND); }
          if (s.t <= 0) {
            if (s.dig) { const k = s.dig; s.dig = null; return this.startEat(s, k.kind, 'cache'); }
            this.nextForage(s);
          }
        }
        return;
      }
      case 'alert': {
        T.set(SIT); T[PK.lift] = 0.006;
        const yaw = this.lookAt(s, s.ax, 1.2, s.az, 1);
        if (Math.abs(yaw) > 1.1) s.yaw += clamp(yaw, -3 * dt, 3 * dt); // turn to keep an eye on it
        if (s.t <= 0) { if (s.nut) { s.after = null; this.startEat(s, s.nutKind || WALNUT, 'wild'); } else this.pickMicro(s), s.mode = 'forage'; }
        return;
      }
      case 'eat': {
        T.set(EAT); s.osc = 'nibble'; s.spin += dt * (1.2 + Math.sin(this.now * 0.7 + s.seed));
        s.nutLeft = 0.45 + 0.55 * clamp(s.t / s.t0, 0, 1);
        if (s.src === 'player' && s.dP < 6) { const y = this.lookAt(s, c.P.x, 1.0, c.P.z, 0.25); if (Math.abs(y) > 1) s.yaw += clamp(y, -1.2 * dt, 1.2 * dt); }
        s.crack -= dt;
        if (s.crack <= 0) { s.crack = rr(0.8, 1.7); this.shells(s); if (s.dC < 14) this.sfx('crack', s); }
        if (s.t <= 0) { s.nut = 0; s.src = null; s.mode = 'forage'; this.setAct(s, 'groom', rr(1.6, 2.6)); }
        return;
      }
      case 'carry': {
        T.set(MOVE); T[PK.hp] = 0.2;
        if (this.hopTo(s, s.tx, s.tz, s.spd, dt) || s.t <= 0) { s.mode = 'bury'; s.bt = 0; }
        return;
      }
      case 'bury': {
        s.bt += dt; const b = s.bt;
        if (b < 1.5) { T.set(DIG); s.osc = 'dig'; if (rand() < dt * 18) this.dirt(s, 1); if (s.dC < 12 && this.now > s.sfxT) { s.sfxT = this.now + 0.28; this.sfx('dig', s); } }
        else if (b < 2.0) { T.set(DIG); T[PK.hp] = -0.55; T[PK.pitch] = -0.2; s.nut = 3; s.nutG = [0, 0.012, 0.165 - 0.03 * (b - 1.5)]; }
        else if (b < 2.7) { T.set(DIG); T[PK.hp] = -0.85; T[PK.pitch] = -0.3; s.osc = 'push'; s.nut = 3; s.nutG = [0, 0.012 - 0.04 * (b - 2.0), 0.15]; }
        else if (b < 3.9) { T.set(DIG); s.osc = 'pat'; s.nut = 0; if (rand() < dt * 6) this.dirt(s, 0.5); }
        else {
          const fx = s.x + Math.sin(s.yaw) * 0.15 * s.scale, fz = s.z + Math.cos(s.yaw) * 0.15 * s.scale;
          this.caches.push({ x: fx, z: fz, kind: s.nutKind }); if (this.caches.length > 40) this.caches.shift();
          this.mounds.push({ x: fx, z: fz, t: 0 }); if (this.mounds.length > 24) this.mounds.shift();
          s.mode = 'forage'; this.setAct(s, 'sit', rr(1.2, 2));
        }
        return;
      }
      case 'dash': {
        T.set(MOVE);
        if (this.hopTo(s, s.tx, s.tz, s.spd, dt) || s.t <= 0) {
          if (--s.legs > 0) { const p = this.randomNear(s, 3, 6); s.tx = p[0]; s.tz = p[1]; s.t = 3; }
          else { if (s.lead) { s.lead = false; this.sfx('chatter', s); } s.mode = 'forage'; this.setAct(s, 'sit', rr(1.5, 3)); s.flick = s.flickDur = 1.2; }
        }
        return;
      }
      case 'totree': {
        T.set(MOVE); const ti = s.tree;
        const R = ti.r0 + 0.1;
        // aim at the trunk surface on our side
        const a = Math.atan2(s.x - ti.x, s.z - ti.z), gx = ti.x + Math.sin(a) * R * 0.6, gz = ti.z + Math.cos(a) * R * 0.6;
        this.hopTo(s, gx, gz, s.spd, dt);
        if (Math.hypot(s.x - ti.x, s.z - ti.z) < R + 0.04 || s.t <= 0) this.attach(s);
        return;
      }
      case 'climb': case 'descend': {
        T.set(CLIMB); if (s.mode === 'descend') { T[PK.hp] = 0.4; T[PK.t0] = 0.18; T[PK.t1] = 0.06; T[PK.t2] = 0.06; T[PK.t3] = 0.04; }
        if (this.pathStep(s, dt)) {
          if (s.mode === 'descend') { if (s.lead && s.goal === 'loop') { s.goal = null; const p = this.randomNear(s, 6, 10); this.dismount(s); s.mode = 'dash'; s.tx = p[0]; s.tz = p[1]; s.spd = 4.6; s.t = 4; s.legs = 1; } else this.dismount(s); }
          else if (s.goal === 'den') { s.mode = 'den'; s.hidden = true; s.t = rr(8, 25); }
          else if (s.goal === 'loop') { s.mode = 'descend'; s.fy = -1; this.planPath(s, s.ang + (rand() < 0.5 ? 1 : -1) * TAU * rr(0.8, 1.2), 0.05, 2.4); }
          else if (s.goal === 'limb' && s.limb) { s.surf = 'limb'; s.lt = s.limb.te + 0.02; s.ldir = 1; s.lt1 = s.limb.te + rr(0.03, 0.09); s.mode = 'limbwalk'; }
          else { s.mode = 'perch'; s.t = s.panic ? rr(6, 12) : rr(4, 9); s.fy = rand() < 0.55 ? -1 : 1; s.fx = 0; s.peekT = rr(1.5, 3); s.hide = s.ang; }
        }
        return;
      }
      case 'perch': {
        T.set(CLING); if (s.fy < 0) { T[PK.t0] = 0.15; T[PK.t1] = 0.05; T[PK.t2] = 0.15; T[PK.t3] = 0.2; T[PK.t4] = 0.15; }
        const P = c.P, ti = s.tree, toP = Math.atan2(P.x - ti.x, P.z - ti.z);
        // keep the trunk between us and the person, then peek around it
        s.peekT -= dt;
        if (s.peekT <= 0) { s.peeking = !s.peeking; s.peekT = s.peeking ? rr(1.6, 3.2) : rr(1.2, 2.8); if (s.peeking && rand() < 0.5 && s.dP < 14) { this.sfx(rand() < 0.5 ? 'kuk' : 'chatter', s); s.flick = s.flickDur = 1; } }
        if (s.dP < 16) {
          const hideA = toP + Math.PI + (s.side || (s.side = rand() < 0.5 ? 1 : -1)) * 0.25, peekA = toP + Math.PI + s.side * 1.95;
          const want = s.peeking ? peekA : hideA, d = wrapA(want - s.ang), mv = clamp(d, -1.8 * dt, 1.8 * dt);
          s.ang += mv; if (Math.abs(mv) > 0.4 * dt) { s.moving = true; s.spd = 0.6; }
          this.lookAt(s, P.x, 1.4, P.z, 1);
        } else { T[PK.hy] = 0.9 * Math.sin(this.now * 0.6 + s.seed); }
        if (s.t <= 0) {
          if (!this.wantsOut(s)) { s.mode = 'climb'; s.goal = 'den'; s.fy = 1; this.planPath(s, s.ang + rr(-1, 1), s.tree.den, 1.4); }
          else if (!(c.fast && s.dP < 9) && s.dP > 2.5) { s.mode = 'descend'; s.fy = -1; this.planPath(s, s.ang + rr(-0.9, 0.9) * Math.PI, 0.05, rr(1.2, 1.6)); s.panic = false; }
          else s.t = rr(2, 4);
        }
        return;
      }
      case 'limbwalk': case 'limbrest': {
        const L = s.limb;
        if (s.mode === 'limbwalk') {
          T.set(CLIMB); T[PK.hp] = 0.15;
          const sp = 0.8 / L.len; s.lt += s.ldir * sp * dt; s.moving = true; s.spd = 0.8;
          if (s.ldir > 0 && s.lt >= s.lt1) { s.lt = s.lt1; s.mode = 'limbrest'; s.t = rr(5, 11); s.ldir = rand() < 0.5 ? -1 : 1; }
          if (s.ldir < 0 && s.lt <= L.te + 0.01) { s.surf = 'tree'; s.ang = L.az; s.ty = L.b[1] + L.A[1] * L.len * L.te - 0.08; s.mode = 'descend'; s.fy = -1; this.planPath(s, s.ang + rr(-1, 1) * Math.PI, 0.05, 1.4); }
        } else {
          T.set(LIE); this.lookAt(s, c.P.x, 1.4, c.P.z, s.dP < 16 ? 1 : 0);
          if (rand() < dt * 0.3) { s.flick = s.flickDur = 0.8; }
          if (s.t <= 0 && !(c.fast && s.dP < 9)) { s.mode = 'limbwalk'; s.ldir = -1; }
        }
        return;
      }
      case 'approach': return this.approachStep(s, dt);
      case 'tjump': return this.jumpStep(s, dt);
      case 'tray': return this.trayStep(s, dt);
      case 'take': return this.takeStep(s, dt);
      case 'follow': return this.followStep(s, dt);
    }
  }
  approachStep(s, dt) {
    const o = this.offer, T = s.tgt;
    if (!o || o.s !== s) { s.mode = 'forage'; this.setAct(s, 'look', 1); return; }
    const P = this.g.player, fx = Math.sin(P.facing), fz = -Math.cos(P.facing);
    const gx = o.hand.x + fx * 0.07 * s.scale / 1.35, gz = o.hand.z + fz * 0.07 * s.scale / 1.35;
    const d = Math.hypot(gx - s.x, gz - s.z);
    if (s.sub === 'go') {
      T.set(MOVE); T[PK.hp] = 0.25;
      const ox = s.x, oz = s.z;
      const arrived = this.hopTo(s, gx, gz, s.pinto ? 0.9 : 1.2, dt);
      s.burst -= Math.hypot(s.x - ox, s.z - oz);
      if (arrived || d < 0.06) { s.mode = 'take'; s.tt = 0; s.got = false; return; }
      if (s.burst <= 0) { s.sub = 'stop'; s.t = s.pinto ? rr(1.0, 2.0) : rr(0.35, 1.0); if (rand() < 0.5) s.flick = s.flickDur = 0.6; }
    } else {
      T.set(d < 1.2 ? HALF : STAND); s.sniff = 1; this.lookAt(s, o.hand.x, o.hand.y, o.hand.z, 1);
      if (s.t <= 0) {
        const st = this.acts.state, need = this.acts.luck > 0 ? 0 : 1;
        if (s.pinto && (st.pintoTrust || 0) < need && d < 1.4) { // not yet: Pinto Bean bolts, but remembers you
          st.pintoTrust = (st.pintoTrust || 0) + 1; this.acts.save();
          this.endOffer(false);
          const a = Math.atan2(s.x - P.pos.x, s.z - P.pos.z) + rr(-0.5, 0.5), p = [s.x + Math.sin(a) * 4, s.z + Math.cos(a) * 4];
          this.hop(s, p[0], p[1], 4.2); this.sfx('kuk', s); s.flick = s.flickDur = 1.2;
          this.acts.hud.toast('Not yet…', 'Pinto Bean sniffs the pecan, then bolts. Stay still and offer it again: rare squirrels need a little trust.');
          return;
        }
        s.sub = 'go'; s.burst = s.pinto ? rr(0.25, 0.6) : rr(0.35, 0.9);
      }
    }
  }
  takeStep(s, dt) {
    const o = this.offer, T = s.tgt, P = this.g.player;
    s.tt += dt;
    if (o && o.s === s) {
      const want = Math.atan2(o.hand.x - s.x, o.hand.z - s.z); s.yaw += clamp(wrapA(want - s.yaw), -6 * dt, 6 * dt);
      T.set(STRETCH); this.lookAt(s, o.hand.x, o.hand.y, o.hand.z, 1);
      if (s.tt > 0.45 && !s.got) { s.got = true; s.nut = 2; s.nutKind = PECAN; this.handNut.visible = false; o.taken = true; this.credit(s); }
      if (s.tt > 0.75) this.endOffer(true);
    }
    if (s.tt > 0.75) {
      if (!s.got) { s.mode = 'forage'; this.setAct(s, 'look', 1); return; }
      if (s.pinto || rand() < 0.6) { this.startEat(s, PECAN, 'player'); s.yaw = Math.atan2(P.pos.x - s.x, P.pos.z - s.z); }
      else this.startCarry(s, PECAN);
    }
  }
  followStep(s, dt) {
    const L = s.follow, T = s.tgt;
    const end = () => { s.follow = null; if (s.surf === 'ground') { s.mode = 'forage'; this.setAct(s, 'sit', rr(1, 2)); s.flick = s.flickDur = 1; } else { s.mode = 'perch'; s.t = rr(2, 4); s.peekT = 1; s.fx = 0; s.fy = s.fy < 0 ? -1 : 1; } };
    if (!L || L.hidden) return end();
    const tq = this.now - s.delay; let e = null, best = -1;
    for (const x of L.trail) if (x.t >= 0 && x.t <= tq && x.t > best) { best = x.t; e = x; }
    if (!L.lead) { // chase over: catch up with the end of the track, then stop
      let newest = null; for (const x of L.trail) if (!newest || x.t > newest.t) newest = x;
      if (!e || (newest && e === newest) || s.t <= 0) return end();
    }
    if (!e) { T.set(MOVE); this.hopTo(s, L.x, L.z, 4.5, dt); return; }
    s.wp.set(e.x, e.y, e.z); s.q.set(e.qx, e.qy, e.qz, e.qw); s.gait = e.gait; s.moving = true; s.spd = 4;
    s.surf = e.surf; s.tree = e.tree; s.ang = e.ang; s.ty = e.ty; s.fx = e.fx; s.fy = e.fy; s.x = e.x; s.z = e.z; s.yaw = e.yaw;
    T.set(e.surf === 'ground' ? MOVE : CLIMB);
  }
  record(s) {
    const e = s.trail[s.ti = (s.ti + 1) % s.trail.length];
    e.t = this.now; e.x = s.wp.x; e.y = s.wp.y; e.z = s.wp.z; e.qx = s.q.x; e.qy = s.q.y; e.qz = s.q.z; e.qw = s.q.w; e.gait = s.gait;
    e.surf = s.surf === 'limb' ? 'tree' : s.surf; e.tree = s.tree; e.ang = s.ang; e.ty = s.ty; e.fx = s.fx; e.fy = s.fy; e.yaw = s.yaw;
  }

  // ------------------------------------------------------------------ offer (player side)
  attachHandNut(on) {
    const ch = this.g.player.char, arm = ch && ch.arms && ch.arms.find(a => a.s > 0);
    if (on && arm) { arm.el.add(this.handNut); this.handNut.position.set(0, -0.31, 0.045); this.handNut.rotation.set(0, Math.PI / 2, 0.3); this.handNut.visible = true; }
    else { this.handNut.visible = false; if (this.handNut.parent) this.handNut.parent.remove(this.handNut); }
  }
  endOffer(ok) {
    const o = this.offer; if (!o) return;
    o.done = true; o.ok = ok; o.out = 0;
    if (!o.taken) this.handNut.visible = false;
    const s = o.s; if (!ok && (s.mode === 'approach' || s.mode === 'take')) { s.mode = 'forage'; this.setAct(s, 'look', rr(0.8, 1.5)); }
  }
  updateOffer(dt) {
    const o = this.offer; if (!o) return;
    const P = this.g.player;
    o.t += dt;
    if (!o.done) {
      const moved = Math.hypot(P.pos.x - o.x, P.pos.z - o.z) > 0.6 || P.speed > 0.8;
      if (moved || P.riding || P.boarding || this.g.state !== 'play' || o.t > 16 || o.s.hidden) {
        const s = o.s; this.endOffer(false);
        if (P.speed > 4.2 && s.surf === 'ground') this.startFlee(s, P.pos.x, P.pos.z);
        else if (o.t > 16) this.acts.hud.toast('Lost interest', `${s.pinto ? 'Pinto Bean' : s.name} wandered off. Try again when you are closer and still.`);
      }
      o.k = Math.min(1, o.k + dt * 3);
    } else { o.k = Math.max(0, o.k - dt * 2.5); if (o.k <= 0) { this.attachHandNut(false); this.offer = null; return; } }
    if (!P.riding && !P.boarding && !P.sitting) this.posePlayer(o.k * o.k * (3 - 2 * o.k)); // seated players just hold it out
    const arm = P.char && P.char.arms && P.char.arms.find(a => a.s > 0);
    if (arm && this.handNut.parent) { arm.el.updateWorldMatrix(true, false); this.handNut.updateWorldMatrix(false, false); this.handNut.getWorldPosition(o.hand); }
  }
  // kneel on one knee, lean in, right hand low with the pecan; the other hand on the knee
  posePlayer(k) {
    const ch = this.g.player.char; if (!ch || !ch.hips || !ch.legs || !ch.arms || !ch.chest) return;
    const L = (o, p, v) => { o[p] += (v - o[p]) * k; };
    L(ch.hips.position, 'y', 0.6);
    for (const g of ch.legs) { const f = g.s > 0; L(g.hip.rotation, 'x', f ? -1.45 : 0.1); L(g.knee.rotation, 'x', f ? 1.45 : 1.62); L(g.foot.rotation, 'x', f ? 0 : 0.85); }
    L(ch.chest.rotation, 'x', 0.95); L(ch.chest.rotation, 'y', 0);
    if (ch.head) L(ch.head.rotation, 'x', -0.4);
    for (const a of ch.arms) {
      if (a.s > 0) { L(a.sh.rotation, 'x', -1.02); L(a.sh.rotation, 'z', 0.08); L(a.el.rotation, 'x', -0.12); }
      else { L(a.sh.rotation, 'x', -0.75); L(a.sh.rotation, 'z', -0.25); L(a.el.rotation, 'x', -0.7); }
    }
  }

  // ------------------------------------------------------------------ placement on ground / bark / limb
  place(s, dt) {
    const X = this._X, Y = this._Y, Z = this._Z;
    if (s.surf === 'ground') {
      s.wp.set(s.x, this.g.surface ? this.g.surface.stand(s.x, s.z, Math.sin(s.yaw), Math.cos(s.yaw)) : 0, s.z);   // (on the paths and paving as they are drawn)
      s.qT.setFromAxisAngle(this._up, s.yaw);
    } else if (s.surf === 'tree') {
      const ti = s.tree, a = s.ang, R = this.barkR(ti, a, s.ty), fa = this.faceAng(ti, a);
      s.wp.set(ti.x + Math.sin(a) * R, s.ty, ti.z + Math.cos(a) * R); s.x = s.wp.x; s.z = s.wp.z;
      Y.set(Math.sin(fa), 0, Math.cos(fa));
      Z.set(Math.cos(fa) * s.fx, s.fy, -Math.sin(fa) * s.fx).normalize();
      X.crossVectors(Y, Z); this._m4.makeBasis(X, Y, Z); s.qT.setFromRotationMatrix(this._m4);
    } else if (s.surf === 'tray') {   // up on a feeder's tray, or jumping to or from it
      s.wp.set(s.x, s.ty, s.z); s.qT.setFromAxisAngle(this._up, s.yaw);
    } else if (s.surf === 'limb') {
      const L = s.limb, t = s.lt, r = lerp(L.r0, L.r1, t);
      s.wp.set(L.b[0] + (L.e[0] - L.b[0]) * t + L.up[0] * r, L.b[1] + (L.e[1] - L.b[1]) * t + L.up[1] * r, L.b[2] + (L.e[2] - L.b[2]) * t + L.up[2] * r);
      s.x = s.wp.x; s.z = s.wp.z;
      Y.set(L.up[0], L.up[1], L.up[2]); Z.set(L.A[0] * s.ldir, L.A[1] * s.ldir, L.A[2] * s.ldir);
      X.crossVectors(Y, Z); this._m4.makeBasis(X, Y, Z); s.qT.setFromRotationMatrix(this._m4);
    }
    if (dt >= 1) s.q.copy(s.qT); else s.q.slerp(s.qT, 1 - Math.exp(-dt * (s.surf === 'ground' ? 18 : 14)));
  }

  // ------------------------------------------------------------------ pose → bones
  finalPose(s, dt) {
    const c = s.cur, tg = s.tgt, k = 1 - Math.exp(-dt * s.prate);
    for (let i = 0; i < NP; i++) c[i] += (tg[i] - c[i]) * k;
    s.gaitAmp += ((s.moving ? 1 : 0) - s.gaitAmp) * (1 - Math.exp(-dt * 10));
    if (s.gaitAmp > 0.02 || s.moving) s.gait += dt * TAU * (2.4 + Math.min(s.spd, 7) * 0.55) * (s.moving ? 1 : s.gaitAmp);
    c[PK.bend] += (s.bendT * 0.6 - c[PK.bend]) * k;
    const f = this._fin; f.set(c);
    const A = s.gaitAmp, p = s.gait, now = this.now;
    if (A > 0.01) {
      const onTree = s.surf !== 'ground', a = A * (onTree ? 0.75 : clamp(0.6 + s.spd * 0.09, 0.6, 1.25)), sp = Math.sin(p), cp = Math.cos(p);
      f[PK.lift] += a * (onTree ? 0.01 : 0.034) * Math.max(0, sp);
      f[PK.pitch] += a * (onTree ? 0.06 : 0.14) * cp;
      f[PK.spine] += a * (onTree ? 0.18 : 0.3) * sp;
      f[PK.hp] -= a * 0.1 * cp;
      f[PK.aL] += a * 0.85 * Math.cos(p - 2.36); f[PK.aR] += a * 0.85 * Math.cos(p - 2.06);
      f[PK.fL] += a * 0.8 * Math.max(0, -Math.sin(p - 2.36)); f[PK.fR] += a * 0.8 * Math.max(0, -Math.sin(p - 2.06));
      f[PK.lL] += a * 0.85 * Math.cos(p - 4.71); f[PK.lR] += a * 0.85 * Math.cos(p - 4.46);
      for (let j = 0; j < NT; j++) f[PK.t0 + j] += a * 0.2 * Math.sin(p - 1 - j * 0.6);
    }
    if (s.flick > 0) {
      s.flick -= dt; const e = Math.sin(Math.PI * clamp(s.flick / s.flickDur, 0, 1));
      for (let j = 0; j < NT; j++) f[PK.t0 + j] += 0.45 * e * Math.sin(now * 19 - j * 0.85);
    }
    f[PK.lift] += 0.0012 * Math.sin(now * 5 + s.seed);
    f[PK.tY] += 0.12 * Math.sin(now * 0.9 + s.seed);
    if (s.sniff > 0) f[PK.hp] += 0.045 * Math.sin(now * 31) * s.sniff;
    switch (s.osc) {
      case 'dig': f[PK.aL] += 0.55 * Math.sin(now * 22); f[PK.aR] += 0.55 * Math.sin(now * 22 + Math.PI); f[PK.fL] += 0.4 * Math.max(0, Math.sin(now * 22)); f[PK.fR] += 0.4 * Math.max(0, -Math.sin(now * 22)); break;
      case 'pat': f[PK.aL] += 0.35 * Math.sin(now * 9); f[PK.aR] += 0.35 * Math.sin(now * 9 + Math.PI); f[PK.hp] -= 0.1 * Math.max(0, Math.sin(now * 4.5)); break;
      case 'push': f[PK.hp] -= 0.3 * Math.max(0, Math.sin(now * 7)); f[PK.fwd] += 0.006 * Math.max(0, Math.sin(now * 7)); break;
      case 'scratch': f[PK.lL] += 0.28 * Math.sin(now * 28); f[PK.hr] += 0.05 * Math.sin(now * 28); break;
      case 'groom': f[PK.aL] += 0.18 * Math.sin(now * 11); f[PK.aR] += 0.18 * Math.sin(now * 11 + Math.PI); f[PK.hp] += 0.12 * Math.sin(now * 5.5); break;
      case 'nibble': { const b = Math.max(0, Math.sin(now * 1.3 + s.seed)); f[PK.hp] += 0.07 * Math.sin(now * 17) * b; f[PK.fL] += 0.05 * Math.sin(now * 17) * b; f[PK.fR] += 0.05 * Math.sin(now * 17) * b; break; }
    }
    return f;
  }
  // bone b = parent * local rotation, turning about its rest pivot
  child(b, par, y, x, z) {
    const R = this._R, Tt = this._T, L = this._L;
    rotYXZ(L, y, x, z); mul3(R, b * 9, R, par * 9, L);
    const pr = par * 9, px = PIV[b * 3], py = PIV[b * 3 + 1], pz = PIV[b * 3 + 2];
    const cx = R[pr] * px + R[pr + 1] * py + R[pr + 2] * pz + Tt[par * 3], cy = R[pr + 3] * px + R[pr + 4] * py + R[pr + 5] * pz + Tt[par * 3 + 1], cz = R[pr + 6] * px + R[pr + 7] * py + R[pr + 8] * pz + Tt[par * 3 + 2];
    const br = b * 9;
    Tt[b * 3] = cx - (R[br] * px + R[br + 1] * py + R[br + 2] * pz); Tt[b * 3 + 1] = cy - (R[br + 3] * px + R[br + 4] * py + R[br + 5] * pz); Tt[b * 3 + 2] = cz - (R[br + 6] * px + R[br + 7] * py + R[br + 8] * pz);
  }
  bones(s, f, row) {
    const R = this._R, Tt = this._T, L = this._L, D = this.boneData;
    // pelvis turns about the hip
    rotYXZ(L, 0, -f[PK.pitch], 0); for (let i = 0; i < 9; i++) R[i] = L[i];
    { const px = PIV[0], py = PIV[1], pz = PIV[2]; Tt[0] = px - (R[0] * px + R[1] * py + R[2] * pz); Tt[1] = py + f[PK.lift] - (R[3] * px + R[4] * py + R[5] * pz); Tt[2] = pz + f[PK.fwd] - (R[6] * px + R[7] * py + R[8] * pz); }
    const sp = f[PK.spread];
    this.child(CHE, PEL, f[PK.bend], -f[PK.spine], 0);
    this.child(HED, CHE, f[PK.hy] + f[PK.bend] * 0.5, -f[PK.hp], f[PK.hr]);
    this.child(ARL, CHE, 0, -f[PK.aL], -f[PK.aIn] + sp); this.child(ARR, CHE, 0, -f[PK.aR], f[PK.aIn] - sp);
    this.child(FOL, ARL, 0, -f[PK.fL], 0); this.child(FOR, ARR, 0, -f[PK.fR], 0);
    this.child(LGL, PEL, 0, f[PK.pitch] - f[PK.lL], sp * 0.6); this.child(LGR, PEL, 0, f[PK.pitch] - f[PK.lR], -sp * 0.6);
    this.child(TL0, PEL, f[PK.tY] - f[PK.bend] * 0.8, f[PK.t0], 0);
    for (let j = 1; j < NT; j++) this.child(TL0 + j, TL0 + j - 1, f[PK.tY] * 0.6, f[PK.t0 + j], 0);
    // nuts
    this.hideBone(PEC); this.hideBone(WAL);
    if (s.nut && s.nutKind) {
      const b = s.nutKind === PECAN ? PEC : WAL, br = b * 9; let cx, cy, cz, sc = s.nut === 1 ? s.nutLeft : 1;
      if (s.nut === 1) { // held up in both paws, turned while nibbling
        const pl = this.xf(FOL, PAW[0], PAW[1], PAW[2], this._p1), pr = this.xf(FOR, -PAW[0], PAW[1], PAW[2], this._p2);
        cx = (pl[0] + pr[0]) / 2; cy = (pl[1] + pr[1]) / 2; cz = (pl[2] + pr[2]) / 2;
        rotYXZ(L, Math.PI / 2, 0, s.spin); mul3(R, br, R, CHE * 9, L);
        cy += 0.002; cz += 0.009;
      } else if (s.nut === 2) { // crosswise in the teeth
        const m = this.xf(HED, MOUTH[0], MOUTH[1], MOUTH[2], this._p1); cx = m[0]; cy = m[1]; cz = m[2];
        rotYXZ(L, Math.PI / 2, 0.2, 0); mul3(R, br, R, HED * 9, L);
      } else { // on the ground in front of the paws
        cx = s.nutG[0]; cy = s.nutG[1]; cz = s.nutG[2]; rotYXZ(L, Math.PI / 2, 0, 0); for (let i = 0; i < 9; i++) R[br + i] = L[i];
      }
      for (let i = 0; i < 9; i++) R[br + i] *= sc;
      Tt[b * 3] = cx; Tt[b * 3 + 1] = cy; Tt[b * 3 + 2] = cz;
    }
    let o = row * BW * 4;
    for (let b = 0; b < NB; b++) {
      const br = b * 9;
      for (let r = 0; r < 3; r++) { D[o++] = R[br + r * 3]; D[o++] = R[br + r * 3 + 1]; D[o++] = R[br + r * 3 + 2]; D[o++] = Tt[b * 3 + r]; }
    }
  }
  hideBone(b) { const R = this._R; for (let i = 0; i < 9; i++) R[b * 9 + i] = (i % 4 === 0) ? 1e-4 : 0; this._T[b * 3] = 0; this._T[b * 3 + 1] = 0.07; this._T[b * 3 + 2] = 0; }
  xf(b, x, y, z, o) { const R = this._R, T = this._T, br = b * 9; o[0] = R[br] * x + R[br + 1] * y + R[br + 2] * z + T[b * 3]; o[1] = R[br + 3] * x + R[br + 4] * y + R[br + 5] * z + T[b * 3 + 1]; o[2] = R[br + 6] * x + R[br + 7] * y + R[br + 8] * z + T[b * 3 + 2]; return o; }

  // ------------------------------------------------------------------ particles
  dirt(s, k) {
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), x = s.x + sy * 0.08 * s.scale, z = s.z + cy * 0.08 * s.scale;
    const sp = rr(-0.5, 0.5);
    this.emit(x, 0.02, z, -sy * rr(0.6, 1.4) * k + cy * sp, rr(0.7, 1.5) * k, -cy * rr(0.6, 1.4) * k - sy * sp, rr(0.006, 0.012), 0.9, 0.22 + rand() * 0.05, 0.15, 0.08);
  }
  shells(s) {
    const m = this._v.set(0, 0.2 * s.scale, 0.08 * s.scale).applyQuaternion(s.q).add(s.wp);
    const n = 2 + (rand() * 3 | 0);
    for (let i = 0; i < n; i++) this.emit(m.x, m.y, m.z, rr(-0.5, 0.5), rr(0.2, 0.9), rr(-0.5, 0.5), rr(0.004, 0.008), rr(4, 7), 0.42, 0.27, 0.13);
  }
  emit(x, y, z, vx, vy, vz, size, life, r, g, b) { // ring buffer of pooled particles
    if (this.parts.length < MAXP) this.parts.push({});
    const p = this.parts[this.pi = ((this.pi || 0) + 1) % this.parts.length];
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.size = size; p.life = life; p.t = 0; p.r = r; p.g = g; p.b = b; p.rx = rand() * 6; p.ry = rand() * 6;
  }

  // ------------------------------------------------------------------ sound: tiny synthesized squirrel noises
  sfx(kind, s) {
    const A = this.acts.audio, c = A && A.ctx;
    if (kind === 'chirp') { if (s && s.dP < 6 && A && A.chirp) A.chirp(); return; }
    if (!c || c.state !== 'running' || !A.master) return;
    const cam = this.g.camera.position, d = s ? Math.hypot(s.wp.x - cam.x, s.wp.y - cam.y, s.wp.z - cam.z) : 0;
    const vol = Math.pow(Math.max(0, 1 - d / 28), 1.6); if (vol < 0.04) return;
    if ((this.sfxT[kind] || 0) > this.now) return;
    this.sfxT[kind] = this.now + ({ kuk: 1.2, chatter: 1.5, scrabble: 0.12, dig: 0.2, crack: 0.3 }[kind] || 0.2);
    if (!this.noise) { const n = c.sampleRate, b = c.createBuffer(1, n, n), dd = b.getChannelData(0); for (let i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1; this.noise = b; }
    const t0 = c.currentTime + 0.01, out = c.createGain(); out.gain.value = vol; out.connect(A.master);
    const noise = (t, dur, type, f, q, g) => {
      const src = c.createBufferSource(); src.buffer = this.noise; src.playbackRate.value = rr(0.8, 1.2);
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const ga = c.createGain(); ga.gain.setValueAtTime(0.0001, t); ga.gain.exponentialRampToValueAtTime(g, t + 0.004); ga.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(ga); ga.connect(out); src.start(t, rand() * 0.5); src.stop(t + dur + 0.02);
    };
    const tone = (t, dur, f0, f1, g, type = 'sawtooth') => {
      const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1700; fl.Q.value = 1.6;
      const ga = c.createGain(); ga.gain.setValueAtTime(0.0001, t); ga.gain.exponentialRampToValueAtTime(g, t + 0.008); ga.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(fl); fl.connect(ga); ga.connect(out); o.start(t); o.stop(t + dur + 0.02);
    };
    if (kind === 'kuk') { // alarm: "kuk-kuk-kuk ... quaaa"
      const n = 3 + (rand() * 4 | 0);
      for (let i = 0; i < n; i++) { tone(t0 + i * 0.12, 0.06, rr(1050, 1250), 700, 0.09); noise(t0 + i * 0.12, 0.04, 'bandpass', 2400, 2, 0.05); }
      tone(t0 + n * 0.12 + 0.05, 0.38, 1350, 480, 0.06);
    } else if (kind === 'chatter') { // teeth chatter
      for (let i = 0; i < 14; i++) noise(t0 + i * 0.034 + rand() * 0.006, 0.018, 'highpass', 3200, 0.8, 0.07);
    } else if (kind === 'scrabble') { // claws on bark
      for (let i = 0; i < 3; i++) noise(t0 + i * rr(0.03, 0.06), 0.025, 'bandpass', rr(2600, 4200), 3, 0.05);
    } else if (kind === 'dig') {
      noise(t0, 0.09, 'lowpass', 1400, 0.7, 0.08); noise(t0 + 0.1, 0.07, 'lowpass', 1100, 0.7, 0.06);
    } else if (kind === 'crack') {
      noise(t0, 0.035, 'bandpass', 2600, 1.5, 0.22); noise(t0 + 0.04, 0.05, 'highpass', 1800, 0.7, 0.08); tone(t0, 0.05, 220, 120, 0.05, 'sine');
    }
  }

  // ------------------------------------------------------------------ per frame
  init() {
    this.inited = true;
    for (const s of this.list) {
      const ti = this.nearestTree(s.x, s.z, 16);
      if (!this.wantsOut(s)) {
        if (ti) Object.assign(s, { surf: 'tree', tree: ti, ang: rand() * TAU, ty: ti.den, mode: 'den', hidden: true, t: rr(5, 40) });
        else Object.assign(s, { mode: 'away', hidden: true, t: rr(10, 40) });
      } else if (ti && rand() < 0.16) {
        Object.assign(s, { surf: 'tree', tree: ti, ang: rand() * TAU, ty: rr(0.3, 0.85) * ti.climbMax, fx: 0, fy: rand() < 0.5 ? -1 : 1, mode: 'perch', t: rr(3, 20), peekT: rr(1, 3) });
      } else if (rand() < 0.12) this.startEat(s, WALNUT, 'wild');
      else if (rand() < 0.08) { s.mode = 'bury'; s.bt = rr(0, 1); s.nut = 2; s.nutKind = WALNUT; }
      this.place(s, 1);
    }
  }
  // Keep the quad the player is on lively: when few squirrels are around, a far-off squirrel of the same zone
  // (out of sight) comes back near the player, either down a nearby tree head first or from out of view.
  stream(dt) {
    if ((this.streamT = (this.streamT || 0) - dt) > 0) return;
    this.streamT = 0.6;
    const P = this.ctx.P; if (this.ctx.high) return;
    const zone = this.zones.find(z => Collision.pip(P.x, P.z, z.poly)); if (!zone) return;
    const want = Math.round((zone === this.mainQuad ? 13 : 6) * this.out);
    let near = 0; for (const s of this.list) if (s.zone === zone && !s.hidden && s.dP < 38) near++;
    if (near >= want) return;
    const cand = this.list.find(s => s.zone === zone && this.wantsOut(s) && s.dP > 75 && s.dC > 60 && !s.lead && !s.follow && s.mode !== 'approach' && s.mode !== 'take');
    if (!cand) return;
    let tree = null;
    if (rand() < 0.55) { const opts = []; this.g.trees.forEachNear(P.x, P.z, 34, (x, z, h, i) => { const d = Math.hypot(x - P.x, z - P.z); if (d > 9 && d < 34 && !(this.tinfo.has(i) && this.occupants(this.tinfo.get(i)))) opts.push(i); }); if (opts.length) tree = this.treeInfo(opts[(rand() * opts.length) | 0]); }
    Object.assign(cand, { follow: null, lead: false, nut: 0, goal: null, panic: false });
    if (tree) { Object.assign(cand, { surf: 'tree', tree, ang: rand() * TAU, ty: tree.den, mode: 'den', hidden: true, t: rr(0.3, 3) }); this.place(cand, 1); return; }
    for (let k = 0; k < 10; k++) { // on the ground, out of view
      const a = rand() * TAU, r = rr(11, 30), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
      if (!Collision.pip(x, z, zone.poly) || this.g.collision.inside(x, z)) continue;
      this._sph.center.set(x, 0.1, z); this._sph.radius = 0.8; if (this._fr.intersectsSphere(this._sph) && r < 30) continue;
      Object.assign(cand, { surf: 'ground', tree: null, x, z, yaw: rand() * TAU, mode: 'forage', hidden: false }); this.setAct(cand, 'look', rr(0.5, 2));
      this.place(cand, 1); cand.dP = r; return;
    }
  }
  update(dt) {
    if (!(dt > 0)) return;
    const t0 = performance.now();
    dt = Math.min(dt, 0.05); this.now += dt;
    const g = this.g, P = g.player, c = this.ctx;
    c.P = P.pos; c.speed = P.speed || 0;
    c.fast = (P.riding && c.speed > 2) || (!P.boarding && c.speed > 4.2) || (P.boarding && P.pos.y < 3 && c.speed > 3);
    c.walk = !P.boarding && c.speed > 1.0; c.high = P.pos.y > 4;
    c.fx = Math.sin(P.facing); c.fz = -Math.cos(P.facing);
    this.out = this.outFrac();
    if (!this.inited) this.init();
    this.updateOffer(dt);
    this.stream(dt);
    const cam = g.camera.position;
    let active = 0;
    for (const s of this.all) {
      if (!s.active) continue;
      s.dP = Math.hypot(s.wp.x - P.pos.x, s.wp.z - P.pos.z); s.dC = Math.hypot(s.wp.x - cam.x, s.wp.z - cam.z);
      if (Math.min(s.dP, s.dC) > 170) { // not simulated this far out: if it should be indoors, it already is
        if (!s.hidden && !s.pinto && !this.wantsOut(s)) Object.assign(s, { mode: 'away', hidden: true, surf: 'ground', tree: null, follow: null, lead: false, nut: 0, t: rr(10, 30) });
        continue;
      }
      active++;
      this.step(s, dt);
      if (s.mode !== 'follow' && !s.hidden) this.place(s, dt);
      if (s.lead) this.record(s);
    }
    const pb = this.pinto;
    if (pb.active && !pb.hidden && pb.dP < 14 && !this.acts.state.spotted) { this.acts.state.spotted = true; this.acts.hud.toast('Spotted!', "That's Pinto Bean, the piebald squirrel! Walk up slowly, stand still and press E to offer a pecan."); this.acts.save(); }
    this.quietHint(dt);
    this.render(dt);
    // hearts float up from the squirrel
    const camO = g.camera, v = this._v2;
    this.hearts = this.hearts.filter(h => {
      h.t += dt; v.set(h.x, 0.6 + h.t * 1.2 + (g.terrain ? g.terrain.warp(h.x, h.z) : 0), h.z).project(camO);
      h.el.style.left = ((v.x + 1) / 2 * innerWidth - 10) + 'px'; h.el.style.top = ((1 - v.y) / 2 * innerHeight - 20) + 'px';
      h.el.style.opacity = String(Math.max(0, 1 - h.t / 1.4));
      if (h.t > 1.4 || v.z > 1) { h.el.remove(); return false; }
      return true;
    });
    const ms = performance.now() - t0;
    this.stats.ms = this.stats.ms * 0.9 + ms * 0.1; this.stats.active = active;
  }
  render(dt) {
    const cam = this.g.camera;
    this._pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._fr.setFromProjectionMatrix(this._pm);
    const nm = this.near, fm = this.far, cp = cam.position;
    const nA = nm.geometry.attributes, fA = fm.geometry.attributes;
    let nN = 0, nF = 0, nb = 0;
    const bl = this.blobs, bc = bl.instanceColor.array, o = this._m4, q = this._q, sv = this._s;
    for (const s of this.all) {
      if (!s.active || s.hidden) continue;
      const dC = s.wp.distanceTo(cp); if (dC > 130) continue;
      this._sph.center.copy(s.wp); this._sph.center.y += 0.1;
      if (!this._fr.intersectsSphere(this._sph)) continue;
      let mesh, idx, row, A;
      if (dC < 24 && nN < MAXN) { mesh = nm; idx = nN++; row = idx; A = nA; }
      else if (nF < MAXF) { mesh = fm; idx = nF++; row = MAXN + idx; A = fA; }
      else continue;
      this.bones(s, this.finalPose(s, dt), row);
      o.compose(s.wp, s.q, sv.setScalar(s.scale)); o.toArray(mesh.instanceMatrix.array, idx * 16);
      A.iCoatA.array.set(s.coat.subarray(0, 4), idx * 4); A.iCoatB.array.set(s.coat.subarray(4, 8), idx * 4); A.iCoatC.array.set(s.coat.subarray(8, 12), idx * 4);
      const gy = s.surf === 'ground' || !this.g.surface ? s.wp.y : this.g.surface.height(s.wp.x, s.wp.z);
      if (dC < 40 && nb < MAXB && s.wp.y - gy < 0.6) { // contact shadow
        const k = 1 - Math.max(0, s.wp.y - gy) / 0.6, sit = clamp(s.cur[PK.pitch], 0, 1);
        q.setFromAxisAngle(this._up, s.yaw); this._v.set(s.wp.x - Math.sin(s.yaw) * 0.04 * sit, gy + 0.02, s.wp.z - Math.cos(s.yaw) * 0.04 * sit);
        o.compose(this._v, q, sv.set(0.24 * s.scale * (1 + 0.2 * sit), 1, 0.4 * s.scale * (1 - 0.35 * sit))); bl.setMatrixAt(nb, o);
        const m = 1 - 0.5 * k; bc[nb * 3] = m; bc[nb * 3 + 1] = m; bc[nb * 3 + 2] = m; nb++;
      }
    }
    nm.count = nN; fm.count = nF; nm.instanceMatrix.needsUpdate = fm.instanceMatrix.needsUpdate = true;
    nA.iCoatA.needsUpdate = nA.iCoatB.needsUpdate = nA.iCoatC.needsUpdate = fA.iCoatA.needsUpdate = fA.iCoatB.needsUpdate = fA.iCoatC.needsUpdate = true;
    this.boneTex.needsUpdate = true;
    this.stats.near = nN; this.stats.far = nF;
    // nut-cache mounds: fresh dark soil that fades over a minute
    let mk = 0; for (const m of this.mounds) if ((m.t += dt) < 60) this.mounds[mk++] = m; this.mounds.length = mk;
    for (const m of this.mounds) {
      if (nb >= MAXB) break; if (Math.hypot(m.x - cp.x, m.z - cp.z) > 45) continue;
      const k = 1 - m.t / 60; q.identity(); this._v.set(m.x, (this.g.surface ? this.g.surface.height(m.x, m.z) : 0) + 0.02, m.z);
      o.compose(this._v, q, sv.set(0.16, 1, 0.16)); bl.setMatrixAt(nb, o);
      bc[nb * 3] = 1 - 0.38 * k; bc[nb * 3 + 1] = 1 - 0.46 * k; bc[nb * 3 + 2] = 1 - 0.56 * k; nb++;
    }
    bl.count = nb; bl.instanceMatrix.needsUpdate = true; bl.instanceColor.needsUpdate = true;
    // particles
    const pm = this.bits, pc = pm.instanceColor.array; let np = 0;
    for (const p of this.parts) {
      if (p.t >= p.life || (p.t += dt) >= p.life) continue;
      if (p.y > 0.004 || p.vy > 0) { p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.004) { p.y = 0.004; p.vx = p.vy = p.vz = 0; } }
      const sz = p.size * Math.min(1, (p.life - p.t) * 3);
      this._v.set(p.x, p.y, p.z); q.setFromEuler(this._eu.set(p.rx, p.ry, 0)); o.compose(this._v, q, sv.setScalar(sz)); pm.setMatrixAt(np, o);
      pc[np * 3] = p.r; pc[np * 3 + 1] = p.g; pc[np * 3 + 2] = p.b; np++;
    }
    pm.count = np; pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true;
  }
}
