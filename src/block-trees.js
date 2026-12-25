// The rich street's trees (block.js): slim street trees in late autumn, as they stand along Green Street. Trunks 25 to
// 40 cm thick, fine branches one can follow out to the twigs, and thin crowns of photographed leaves (data/block, packed
// by tools/pack_green.py) in gold, amber and rust, some of them half bare. They take the places of the map's trees in the
// zone and are drawn by trees.js like any other kind: near and far tiers, sway, shadows, snow. Trunk and main limbs come
// from slimtree.js, which the squirrels climb by.
import * as THREE from 'three';
import { Proto, randUnit, perpTo, treeMaterial, depthMaterial, FAR_SHAPE } from './trees.js';
import { SLIM, SLIM_K } from './slimtree.js';
import { inTown } from './block.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// the photo leaves' atlas: 4 x 4 cells (pack_green.py)
export const leafUV = (i) => { const x = i % 4 * 0.25, y = (i >> 2) * 0.25; return [x, y, x + 0.25, y + 0.25]; };
export const PLANT = { box: 10, mums: 11 };

// Crowns (unit height). cy, rx, ry: the shell; l2: branches on a limb; tw: twigs on a branch; up: how they turn towards
// the light; card: a spray's height; cells: its pictures. far: the far tier's colour. n: how common.
const KINDS = [
  { name: 'locust-gold', cy: 0.63, rx: 0.36, ry: 0.27, l2: 7, tw: 4, up: 0.12, droop: 0.22, card: [0.1, 0.135], cells: [4, 5], far: [0.55, 0.34, 0.04], n: 4, seed: 3 },
  { name: 'maple-gold', cy: 0.61, rx: 0.29, ry: 0.32, l2: 7, tw: 4, up: 0.3, droop: 0.08, card: [0.095, 0.125], cells: [0, 0, 1], far: [0.52, 0.31, 0.04], n: 4, seed: 5 },
  { name: 'maple-amber', cy: 0.61, rx: 0.29, ry: 0.32, l2: 7, tw: 4, up: 0.3, droop: 0.08, card: [0.095, 0.125], cells: [1, 2, 2], far: [0.42, 0.19, 0.04], n: 3, seed: 8 },
  { name: 'maple-red', cy: 0.6, rx: 0.27, ry: 0.32, l2: 7, tw: 4, up: 0.34, droop: 0.06, card: [0.09, 0.12], cells: [3, 3, 2], far: [0.3, 0.09, 0.04], n: 2, seed: 13 },
  { name: 'elm-gold', cy: 0.62, rx: 0.31, ry: 0.31, l2: 7, tw: 4, up: 0.2, droop: 0.2, card: [0.095, 0.125], cells: [6, 6, 7], far: [0.5, 0.35, 0.06], n: 3, seed: 21 },
  { name: 'elm-rust', cy: 0.62, rx: 0.3, ry: 0.31, l2: 7, tw: 4, up: 0.2, droop: 0.2, card: [0.095, 0.125], cells: [8, 8, 7], far: [0.32, 0.16, 0.05], n: 1, seed: 34 },
];
export const RICH_KINDS = KINDS;

const quad = (a, b, c, t) => a.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t);
function slim(S) {
  const P = new Proto(), r = rng(S.seed), cc = V(0, S.cy, 0); P.uvOf = leafUV;
  P.limb(V(0, 0, 0), V(0, SLIM.top, 0), SLIM.r0, SLIM.r1, SLIM.n);
  P.limb(V(0, -0.004, 0), V(0, 0.022, 0), SLIM.r0 * 1.55, SLIM.r0 * 1.0, SLIM.n, 0.9);   // root flare
  const rel = (p) => V(p.x / S.rx, (p.y - cc.y) / S.ry, p.z / S.rx), lum = (p) => rel(p).length();
  const crownN = (p) => V(p.x / S.rx, (p.y - cc.y) / S.ry * 0.8 + 0.3, p.z / S.rx).normalize();
  // the limbs (and the leader) on from where slimtree.js leaves them, each to its own spot on the shell
  const axes = [];
  const lead = V(0.012, 0.6, -0.01), tip = V((r() - 0.5) * 0.06, cc.y + S.ry * 0.97, (r() - 0.5) * 0.06);
  const run = (pts, rs, sides, from) => { P.branch(pts, rs, sides); axes.push({ pts, r0: rs[0], from }); };
  run([V(0, SLIM.top, 0), lead, lead.clone().lerp(tip, 0.55).add(V((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.02)), tip], [SLIM.r1, 0.0072, 0.0042, 0.0016], 6, 0.35);
  SLIM.limbs.forEach((L, i) => {
    const b = V(...L.b), e = V(...L.e), d = e.clone().sub(b).normalize(), az = Math.atan2(L.e[2], L.e[0]) + (r() - 0.5) * 0.3, el = -0.12 + 0.95 * i / (SLIM.limbs.length - 1);
    P.limb(b, e, L.r0, L.r1, 6);
    const T = V(Math.cos(az) * Math.cos(el) * S.rx, cc.y + Math.sin(el) * S.ry, Math.sin(az) * Math.cos(el) * S.rx).multiplyScalar(1), l = T.distanceTo(e), c = e.clone().addScaledVector(d, l * 0.5);
    const pts = [0, 0.28, 0.52, 0.76, 1].map(t => quad(e, c, T, t)); for (let k = 1; k < 4; k++) pts[k].addScaledVector(randUnit(r), 0.008);
    run(pts, [L.r1, L.r1 * 0.82, L.r1 * 0.62, L.r1 * 0.42, 0.0014], 5, 0.1);
  });
  const at = (pts, t) => { const f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)); return { p: pts[k].clone().lerp(pts[k + 1], f - k), d: pts[k + 1].clone().sub(pts[k]).normalize() }; };
  // one spray of leaves whose twig starts at p and points along d
  const spray = (p, d, k = 1) => {
    const n0 = crownN(p), s = (S.card[0] + r() * (S.card[1] - S.card[0])) * k;
    const ay = d.clone().add(V(0, -S.droop, 0)).normalize(), fn = perpTo(n0.clone().multiplyScalar(0.5).addScaledVector(randUnit(r), 0.8), ay), ax = new THREE.Vector3().crossVectors(ay, fn).normalize();
    const c = p.clone().addScaledVector(ay, s * 0.47), q = lum(c), nrm = n0.clone().multiplyScalar(0.65).addScaledVector(randUnit(r), 0.3).add(V(0, 0.1, 0)).normalize();
    let ao = 0.55 + 0.45 * THREE.MathUtils.smoothstep(q, 0.3, 1.0); ao *= 0.86 + 0.14 * THREE.MathUtils.smoothstep(n0.y, -0.5, 0.5);
    const v = (r() - 0.5) * 0.16; P.id = 0.002 + 0.996 * r();
    // (the lower and inner ones fall first)
    P.card(c, ax.multiplyScalar(s * 0.5), ay.multiplyScalar(s * 0.5), nrm, [ao * (1 + v), ao * (1 + v * 0.7), ao * (1 - v * 0.3)], S.cells[Math.floor(r() * S.cells.length)], r() < 0.5);
    P.id = 0;
  };
  for (const A of axes) {
    let roll = r() * 6.283;
    for (let j = 0; j < S.l2; j++) {
      const t = A.from + (0.94 - A.from) * (j + 0.25 + r() * 0.5) / S.l2, { p, d } = at(A.pts, t); roll += 2.39996 + (r() - 0.5) * 0.6;
      const n1 = perpTo(V(0, 1, 0), d), n2 = new THREE.Vector3().crossVectors(d, n1), side = n1.multiplyScalar(Math.cos(roll)).addScaledVector(n2, Math.sin(roll));
      const dir = d.clone().multiplyScalar(0.62).addScaledVector(side, 0.78).add(V(0, S.up, 0)).normalize();
      let L = (0.21 - 0.12 * t) * (0.75 + r() * 0.5); for (let k = 0; k < 5 && lum(p.clone().addScaledVector(dir, L)) > 1.04; k++) L *= 0.78;
      const m1 = p.clone().addScaledVector(dir, L * 0.4).addScaledVector(randUnit(r), L * 0.05), E = p.clone().addScaledVector(dir, L).add(V(0, L * (0.12 - S.droop * 0.8), 0)), ro = 0.0026 * (1 - 0.4 * t);
      P.branch([p, m1, E], [ro, ro * 0.7, 0.0008], 4);
      const B = [p, m1, E]; spray(E.clone().addScaledVector(dir, -0.008), dir);
      for (let k = 0; k < S.tw; k++) {
        const q = at(B, 0.3 + 0.62 * (k + r() * 0.6) / S.tw), w = perpTo(randUnit(r).add(V(0, 0.4, 0)), q.d), td = q.d.clone().multiplyScalar(0.55).addScaledVector(w, 0.8).normalize(), l = 0.03 + r() * 0.035, e = q.p.clone().addScaledVector(td, l);
        P.limb(q.p, e, 0.0012, 0.0005, 3, 0.95); spray(q.p.clone().lerp(e, 0.55), td, 0.92); if (r() < 0.4) spray(q.p.clone().lerp(e, 0.1), td.clone().addScaledVector(randUnit(r), 0.7).normalize(), 0.8);
      }
    }
    spray(A.pts[A.pts.length - 1], A.pts[A.pts.length - 1].clone().sub(A.pts[A.pts.length - 2]).normalize());
  }
  return P.geometry();
}

// a plant for a pot, or low round a tree: a dome of leaf cards, unit size
export function plantGeo(cell, seed = 1, n = 16) {
  const P = new Proto(), r = rng(seed * 97); P.uvOf = leafUV;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + r() * 0.3, k = i % 4 / 4, h = 0.9 - 0.25 * k + r() * 0.15, w = 0.95 + r() * 0.1, out = 0.05 + 0.22 * k, fn = V(Math.cos(a), 0, Math.sin(a)), tilt = 0.1 + 0.7 * k;
    const ay = V(fn.x * Math.sin(tilt), Math.cos(tilt), fn.z * Math.sin(tilt)), ax = V(-fn.z, 0, fn.x), c = V(fn.x * out, -0.04, fn.z * out).addScaledVector(ay, h * 0.5), ao = 0.72 + 0.28 * k;
    P.card(c, ax.multiplyScalar(w * 0.5), ay.clone().multiplyScalar(h * 0.5), fn.clone().multiplyScalar(0.7).add(V(0, 0.6, 0)).normalize(), [ao, ao, ao], cell, r() < 0.5);
  }
  return P.geometry();
}
export let richMat = null, richDepth = null;

// Take over the map's trees that stand in the zone (main.js, right after they are made). tex: the leaves' atlas, which may
// still be on its way: until then the trees are bare.
export function plantRich(trees, tex) {
  richMat = treeMaterial(tex, false, !!trees.quality.aa, true); richDepth = depthMaterial(tex, true);
  const first = trees.near.length, bag = KINDS.flatMap((K, i) => new Array(K.n).fill(i)); let n = 0;
  for (let i = 0; i < trees.x.length; i++) {
    if (!inTown(trees.x[i], trees.z[i], 6)) continue; n++;
    const r = rng((Math.round(trees.x[i] * 10) * 73856093) ^ (Math.round(trees.z[i] * 10) * 19349663)); r(); r();
    const k = bag[Math.floor(r() * bag.length)], K = KINDS[k], b = 0.9 + r() * 0.2, bare = r();
    trees.k[i] = SLIM_K; trees.v[i] = first + k;
    trees.h[i] = 8.6 + Math.min(1, Math.max(0, (trees.h[i] - 10) / 7)) * 2.6 + r() * 1.2; trees.sx[i] = 0.95 + r() * 0.25;
    trees.col.set([K.far[0] / 0.075 * b, K.far[1] / 0.075 * b, K.far[2] / 0.075 * b, bare < 0.18 ? 0.35 + r() * 0.2 : 0.68 + r() * 0.3], i * 4);
  }
  for (const K of KINDS) {
    const g = slim(K), m = new THREE.InstancedMesh(g, richMat, n);
    g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.customDepthMaterial = richDepth; m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 2; m.name = 'trees-near-' + K.name;
    trees.near.push(m); trees.scene.add(m); FAR_SHAPE.push([K.cy, K.rx, K.ry, 0]);
  }
  trees.rich = first; trees.last.set(1e9, 1e9);
}
