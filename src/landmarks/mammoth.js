// The Woolly Mammoth (Taylor Studios, Rantoul: sculptor Shawn Hensley, painter Angela Norman; installed 20 March 2023)
// and its Pleistocene Garden (landscape architect Brent Lewis, 2024), just south of the Natural History Building and
// facing Noyes Laboratory. Modelled from reference photos and aerial imagery.
//  - The statue: about 3.6 m to the crown of its raised head and 4.6 m long, painted resin over a steel skeleton in a
//    warm, bronze-like brown with drybrushed lighter locks. Walking toward the south-east, left forefoot up on a rock,
//    head high and mouth open, trunk raised and curled back between very long ivory tusks (cast from real fossil
//    tusks) that sweep down, out, forward and up with the tips turning in. High domed head with a dip behind it and
//    a high shoulder hump, the back falling to a low rump; small furry ears; shaggy locks hanging from the flanks,
//    belly, throat and legs; round feet with pale toenails; a short tail with a tuft.
//    The body is one continuous surface: a signed-distance sculpture polygonised on a 5 cm grid (surface nets), then
//    displaced into hanging locks and painted per vertex; a small shader patch adds the carved hair strands and the
//    wrinkle rings of the trunk at close range.
//  - The garden fills the D-shaped bed between the walks (an arc of black bollards and rope on the west and north, the
//    diagonal walk to the bike racks on the east, Noyes's walk on the south): a dark brown crushed-stone path that
//    widens into a little plaza under the mammoth, glacial-erratic boulders of mixed rock (a pale granite one by its
//    forefoot carries a small bronze plaque, a long flat one is a bench), sedges and prairie grasses in shredded
//    mulch, white blazing star and white daisies, shrubby cinquefoil, common juniper, European larch and Heritage
//    river birch. The corners between the bed's arc and the walks are paved.
// Three meshes: painted statue (vertex colours + fur shader), ground and stones (vertex colours + gravel / mulch /
// granite grain), plants (double sided, vertex colours). Trees through kit.tree.
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const meta = { name: 'Woolly Mammoth and Pleistocene Garden', osm: [] };

// statue centre (ground under the middle of the body) and the way it faces, from the aerial photo
const SITE = { x: 84.9, z: -180.3, hx: 0.769, hz: 0.639 };

// ---------------------------------------------------------------- small deterministic noise
const hash3 = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = hash3(X, Y, Z), b = hash3(X + 1, Y, Z), c = hash3(X, Y + 1, Z), d = hash3(X + 1, Y + 1, Z);
  const e = hash3(X, Y, Z + 1), f = hash3(X + 1, Y, Z + 1), g = hash3(X, Y + 1, Z + 1), k = hash3(X + 1, Y + 1, Z + 1);
  const ab = a + (b - a) * u, cd = c + (d - c) * u, ef = e + (f - e) * u, gk = g + (k - g) * u;
  const l0 = ab + (cd - ab) * v, l1 = ef + (gk - ef) * v;
  return l0 + (l1 - l0) * w;
}
const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

// =====================================================================================================================
// The mammoth as a signed distance field, in its own frame: +z forward, +y up, +x the animal's left, origin on the
// ground under the middle of the body. Units metres.
// =====================================================================================================================
function mammothField() {
  const E = (c, r, pitch = 0) => ({ c, r, cp: Math.cos(pitch), sp: Math.sin(pitch), b: Math.max(...r) });
  const ell = (e, x, y, z) => {
    let dx = x - e.c[0], dy = y - e.c[1], dz = z - e.c[2];
    if (e.sp !== 0) { const ny = dy * e.cp - dz * e.sp, nz = dy * e.sp + dz * e.cp; dy = ny; dz = nz; }
    const qx = dx / e.r[0], qy = dy / e.r[1], qz = dz / e.r[2];
    const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz);
    const k1 = Math.sqrt(qx * qx / (e.r[0] * e.r[0]) + qy * qy / (e.r[1] * e.r[1]) + qz * qz / (e.r[2] * e.r[2]));
    return k1 < 1e-9 ? -Math.min(...e.r) : k0 * (k0 - 1) / k1;
  };
  // round cone segment (Inigo Quilez), constants precomputed
  const seg = (a, b, r1, r2) => {
    const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2], rr = r1 - r2;
    return { a, ba, l2, rr, a2: l2 - rr * rr, il2: 1 / l2, r1, r2 };
  };
  const rcone = (s, x, y, z) => {
    const px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2];
    const yy = px * s.ba[0] + py * s.ba[1] + pz * s.ba[2], zz = yy - s.l2;
    const qx = px * s.l2 - s.ba[0] * yy, qy = py * s.l2 - s.ba[1] * yy, qz = pz * s.l2 - s.ba[2] * yy;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * s.l2, z2 = zz * zz * s.l2;
    const k = Math.sign(s.rr) * s.rr * s.rr * x2;
    if (Math.sign(zz) * s.a2 * z2 > k) return Math.sqrt(x2 + z2) * s.il2 - s.r2;
    if (Math.sign(yy) * s.a2 * y2 < k) return Math.sqrt(x2 + y2) * s.il2 - s.r1;
    return (Math.sqrt(x2 * s.a2 * s.il2) + yy * s.rr) * s.il2 - s.r1;
  };
  const chain = (pts, rad) => { const o = []; for (let i = 0; i + 1 < pts.length; i++) o.push(seg(pts[i], pts[i + 1], rad[i], rad[i + 1])); return o; };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  // axis-aligned bounds of a group, for skipping it when far away
  const box = (lo, hi) => ({ lo, hi });
  const boxDist = (B, x, y, z) => {
    const dx = Math.max(B.lo[0] - x, 0, x - B.hi[0]), dy = Math.max(B.lo[1] - y, 0, y - B.hi[1]), dz = Math.max(B.lo[2] - z, 0, z - B.hi[2]);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  };

  // ---------------------------------------------------------------- body: shoulder mass, barrel, rump, hump, neck
  const torso = [
    E([0, 2.1, 0.55], [0.84, 0.95, 0.86]),       // chest and shoulders
    E([0, 1.9, -0.42], [0.84, 0.8, 1.04]),       // barrel
    E([0, 1.84, -1.26], [0.72, 0.66, 0.66]),     // rump, low: the back falls steeply to it
    E([0, 2.8, 0.42], [0.55, 0.43, 0.64]),       // the high shoulder hump
    E([0, 2.42, 0.85], [0.64, 0.62, 0.5]),       // neck, thick with hair, lower than hump and crown
    E([0, 1.6, 0.95], [0.5, 0.5, 0.42]),         // brisket: the long hair hanging off the chest
  ];
  const torsoB = box([-0.9, 0.95, -2.0], [0.9, 3.25, 1.75]);
  // ---------------------------------------------------------------- legs: upper limb -> lower limb -> ankle, a round foot
  // the left forefoot stands up on a rock (sole 0.3 m up), the right hind leg is forward under the belly
  const LEGS = [
    { id: 'FR', pts: [[-0.43, 1.95, 0.7], [-0.45, 1.05, 0.78], [-0.45, 0.45, 0.76], [-0.45, 0.24, 0.77]], rad: [0.42, 0.34, 0.28, 0.28], foot: [-0.45, 0.14, 0.79], sole: 0 },
    { id: 'FL', pts: [[0.44, 1.95, 0.74], [0.47, 1.3, 1.1], [0.49, 0.78, 1.42], [0.5, 0.56, 1.52]], rad: [0.42, 0.34, 0.28, 0.28], foot: [0.5, 0.44, 1.56], sole: 0.3 },
    { id: 'HR', pts: [[-0.43, 1.85, -1.18], [-0.46, 1.0, -0.95], [-0.46, 0.45, -0.86], [-0.46, 0.24, -0.85]], rad: [0.44, 0.33, 0.27, 0.27], foot: [-0.46, 0.14, -0.83], sole: 0 },
    { id: 'HL', pts: [[0.43, 1.85, -1.24], [0.46, 1.0, -1.38], [0.46, 0.45, -1.5], [0.46, 0.24, -1.51]], rad: [0.44, 0.33, 0.27, 0.27], foot: [0.46, 0.14, -1.49], sole: 0 },
  ].map(L => {
    const segs = chain(L.pts, L.rad), f = E(L.foot.map((v, i) => i === 1 ? v + L.sole : v), [0.3, 0.17, 0.31]);
    const xs = L.pts.map(p => p[0]), zs = L.pts.map(p => p[2]);
    return { ...L, segs, f, B: box([Math.min(...xs) - 0.5, L.sole - 0.01, Math.min(...zs) - 0.5], [Math.max(...xs) + 0.5, 2.4, Math.max(...zs) + 0.5]) };
  });
  // ---------------------------------------------------------------- head, raised: domed crown, face, tusk sockets, open mouth
  // The head is held high, the face tilted up: crown ~3.77 m, trunk base ~3.3 m, mouth ~2.9 m, chin and its beard of
  // hair over the chest. (Measured against people and the feet in the reference photos.)
  const HZ = 0.25, hz = (p) => [p[0], p[1], p[2] + HZ];
  const head = [
    E(hz([0, 3.3, 1.12]), [0.5, 0.47, 0.5]),               // cranium, its dome the highest point of the body
    E(hz([0.25, 3.15, 1.45]), [0.22, 0.32, 0.3]), E(hz([-0.25, 3.15, 1.45]), [0.22, 0.32, 0.3]),   // cheeks
    E(hz([0.2, 3.08, 1.72]), [0.16, 0.22, 0.22]), E(hz([-0.2, 3.08, 1.72]), [0.16, 0.22, 0.22]),   // tusk sockets
    E(hz([0, 2.74, 1.74]), [0.23, 0.14, 0.32], 0.15),      // lower jaw, dropped open
    E(hz([0, 2.55, 1.35]), [0.42, 0.42, 0.4]),             // chin and throat hair
  ];
  const face = seg(hz([0, 3.4, 1.3]), hz([0, 3.3, 1.85]), 0.44, 0.27);
  const ears = [E(hz([0.46, 3.2, 0.9]), [0.09, 0.22, 0.17]), E(hz([-0.46, 3.2, 0.9]), [0.09, 0.22, 0.17])];
  const mouth = E(hz([0, 2.98, 1.86]), [0.16, 0.15, 0.3], 0.35);
  const tongue = E(hz([0, 2.84, 1.72]), [0.11, 0.06, 0.18], 0.2);
  const headB = box([-0.75, 2.1, 0.4 + HZ], [0.75, 3.85, 2.25 + HZ]);
  // ---------------------------------------------------------------- trunk: up from the raised face, curled back at the top
  const TRUNK = [[0, 3.28, 1.88], [0, 3.42, 2.18], [0, 3.72, 2.38], [-0.02, 4.08, 2.45], [-0.05, 4.42, 2.36], [-0.08, 4.62, 2.14], [-0.1, 4.62, 1.92], [-0.1, 4.5, 1.8]].map(hz);
  const TRUNKR = [0.25, 0.21, 0.18, 0.155, 0.135, 0.12, 0.11, 0.1];
  const trunk = chain(TRUNK, TRUNKR);
  const trunkB = box([-0.45, 3.0, 1.55 + HZ], [0.3, 4.85, 2.75 + HZ]);
  const tip = E(hz([-0.1, 4.54, 1.81]), [0.065, 0.055, 0.075]);          // the opening at the trunk's tip
  // ---------------------------------------------------------------- tail with a tuft
  const tail = chain([[0, 2.18, -1.8], [0, 1.92, -1.96], [0, 1.66, -2.0]], [0.07, 0.055, 0.05]);
  const tuft = E([0, 1.53, -2.0], [0.075, 0.15, 0.075]);
  const tailB = box([-0.2, 1.25, -2.2], [0.2, 2.4, -1.65]);

  const out = { torso: 9, head: 9, trunk: 9, leg: 9, legId: -1, foot: 9, mouth: 9, ear: 9, tail: 9, tongue: 9 };
  // full: fill `out` with the parts' own distances (for painting); otherwise skip far groups
  function sdf(x, y, z, full = false) {
    let dT = 9;
    if (full || boxDist(torsoB, x, y, z) < 0.6) {
      dT = ell(torso[0], x, y, z);
      for (let i = 1; i < torso.length; i++) dT = smin(dT, ell(torso[i], x, y, z), i === 5 ? 0.3 : 0.36);
    } else dT = boxDist(torsoB, x, y, z) + 0.3;
    let d = dT;
    // legs
    let dL = 9, dF = 9, li = -1;
    for (let l = 0; l < 4; l++) {
      const L = LEGS[l];
      if (!full && boxDist(L.B, x, y, z) > 0.5) continue;
      let a = rcone(L.segs[0], x, y, z);
      for (let s = 1; s < L.segs.length; s++) a = smin(a, rcone(L.segs[s], x, y, z), 0.12);
      const f = ell(L.f, x, y, z);
      let lf = smin(a, f, 0.1);
      lf = Math.max(lf, L.sole - y);                      // flat sole
      if (lf < dL) { dL = lf; li = l; dF = Math.max(f, L.sole - y); }
    }
    d = smin(d, dL, 0.2);
    // head and trunk
    let dH = 9, dK = 9, dM = 9, dE = 9, dG = 9;
    if (full || boxDist(headB, x, y, z) < 0.5 || boxDist(trunkB, x, y, z) < 0.4) {
      dH = rcone(face, x, y, z);
      for (let i = 0; i < head.length; i++) dH = smin(dH, ell(head[i], x, y, z), i === 6 ? 0.2 : 0.12);
      dE = Math.min(ell(ears[0], x, y, z), ell(ears[1], x, y, z));
      dH = smin(dH, dE, 0.05);
      dK = rcone(trunk[0], x, y, z);
      for (let s = 1; s < trunk.length; s++) dK = smin(dK, rcone(trunk[s], x, y, z), 0.06);
      dK = Math.max(dK, -ell(tip, x, y, z));
      dH = smin(dH, dK, 0.1);
      dM = ell(mouth, x, y, z);
      dH = -smin(-dH, dM, 0.035);                          // the open mouth
      dG = ell(tongue, x, y, z);
      dH = Math.min(dH, dG);                               // the tongue, inside the open mouth
      d = smin(d, dH, 0.26);
    }
    // tail
    let dA = 9;
    if (full || boxDist(tailB, x, y, z) < 0.3) {
      dA = rcone(tail[0], x, y, z);
      for (let s = 1; s < tail.length; s++) dA = smin(dA, rcone(tail[s], x, y, z), 0.04);
      dA = smin(dA, ell(tuft, x, y, z), 0.05);
      d = smin(d, dA, 0.06);
    }
    if (full) { out.torso = dT; out.head = dH; out.trunk = dK; out.leg = dL; out.legId = li; out.foot = dF; out.mouth = dM; out.ear = dE; out.tail = dA; out.tongue = dG; }
    return d;
  }
  return { sdf, out, LEGS, TRUNK, TRUNKR, HZ };
}

// ---------------------------------------------------------------- surface nets over a grid, sampled coarse then fine near the surface
// (a generator: it pauses a slice at a time, so the page keeps drawing while the statue builds)
function* surfaceNets(f, x0, y0, z0, h, nx, ny, nz, C = 4, band = 0.2) {
  const NX = nx + 1, NY = ny + 1, NZ = nz + 1, V = new Float32Array(NX * NY * NZ);
  const cx = Math.ceil(nx / C) + 1, cy = Math.ceil(ny / C) + 1, cz = Math.ceil(nz / C) + 1, G = new Float32Array(cx * cy * cz);
  for (let k = 0; k < cz; k++) { for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) G[(k * cy + j) * cx + i] = f(x0 + i * C * h, y0 + j * C * h, z0 + k * C * h); yield; }
  for (let k = 0; k < NZ; k++) {
    const ck = Math.min(cz - 2, Math.floor(k / C)), tk = (k - ck * C) / C;
    for (let j = 0; j < NY; j++) {
      const cj = Math.min(cy - 2, Math.floor(j / C)), tj = (j - cj * C) / C;
      for (let i = 0; i < NX; i++) {
        const ci = Math.min(cx - 2, Math.floor(i / C)), ti = (i - ci * C) / C;
        const g = (a, b, c) => G[((ck + c) * cy + cj + b) * cx + ci + a];
        const v00 = g(0, 0, 0) + (g(1, 0, 0) - g(0, 0, 0)) * ti, v10 = g(0, 1, 0) + (g(1, 1, 0) - g(0, 1, 0)) * ti;
        const v01 = g(0, 0, 1) + (g(1, 0, 1) - g(0, 0, 1)) * ti, v11 = g(0, 1, 1) + (g(1, 1, 1) - g(0, 1, 1)) * ti;
        const w0 = v00 + (v10 - v00) * tj, w1 = v01 + (v11 - v01) * tj, it = w0 + (w1 - w0) * tk;
        V[(k * NY + j) * NX + i] = Math.abs(it) > band ? it : f(x0 + i * h, y0 + j * h, z0 + k * h);
      }
    }
    yield;
  }
  const at = (i, j, k) => V[(k * NY + j) * NX + i];
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [];
  const E12 = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let m = 0;
      for (let c = 0; c < 8; c++) { const v = at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)); cv[c] = v; if (v < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of E12) {
        const va = cv[a], vb = cv[b];
        if ((va < 0) === (vb < 0)) continue;
        const t = va / (va - vb);
        sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
      }
      vid[(k * ny + j) * nx + i] = P.length / 3;
      P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
    }
    yield;
  }
  const I = [], cell = (i, j, k) => vid[(k * ny + j) * nx + i];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) { const t = b; b = d; d = t; }
    // split along the shorter diagonal
    const dac = (P[a * 3] - P[c * 3]) ** 2 + (P[a * 3 + 1] - P[c * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[c * 3 + 2]) ** 2;
    const dbd = (P[b * 3] - P[d * 3]) ** 2 + (P[b * 3 + 1] - P[d * 3 + 1]) ** 2 + (P[b * 3 + 2] - P[d * 3 + 2]) ** 2;
    if (dac <= dbd) I.push(a, b, c, a, c, d); else I.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) {       // edges along x
    const a = at(i, j, k) < 0, b = at(i + 1, j, k) < 0; if (a === b) continue;
    quad(cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k), !a);
  }
  yield;
  for (let k = 1; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) {       // edges along y
    const a = at(i, j, k) < 0, b = at(i, j + 1, k) < 0; if (a === b) continue;
    quad(cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1), !a);
  }
  yield;
  for (let k = 0; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {       // edges along z
    const a = at(i, j, k) < 0, b = at(i, j, k + 1) < 0; if (a === b) continue;
    quad(cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k), !a);
  }
  return { P, I };
}

// =====================================================================================================================
// The statue's geometry in its own frame: body (fur-painted), tusks, toenails, eyes. Returns one indexed geometry
// with position, normal, color and aFur (lock coordinate, coordinate along the hair, strand strength; < 0 marks the
// trunk's wrinkle rings, the first coordinate then running along the trunk).
// =====================================================================================================================
function* buildMammoth(THREE, H = 0.05) {
  const M = mammothField();
  const x0 = -1.0, y0 = -0.02, z0 = -2.2, nx = Math.ceil(2.0 / H), ny = Math.ceil(4.9 / H), nz = Math.ceil(5.2 / H);
  const { P, I } = yield* surfaceNets(M.sdf, x0, y0, z0, H, nx, ny, nz, 4, 0.2);
  yield;
  const nv = P.length / 3;
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  yield;
  const pos = g.attributes.position, nrm = g.attributes.normal;
  const col = new Float32Array(nv * 3), fur = new Float32Array(nv * 3);
  const hx = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const PAL = { deep: hx('#35251a'), dark: hx('#553c2b'), mid: hx('#86613f'), light: hx('#ad8662'), hi: hx('#c9a27a'),
    face: hx('#5c4434'), mouth: hx('#33190f'), tongue: hx('#64332a'), sole: hx('#3a2e26'), red: hx('#6b3f2c') };
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const disp = new Float32Array(nv);
  const O = M.out;
  // ---- hair charts. Body: arc length round the horizontal section of an ellipse about the torso, so the locks fan
  // out from a whorl on top of the shoulders, run back along the spine and hang straight down the flanks. Legs: round
  // each leg's own axis. Head: round the crown. Trunk: rings along it.
  const BA = 0.85, BB = 1.9, BZ = 0.25, ST = new Float32Array(257);
  for (let i = 1; i <= 256; i++) { const t = (i - 0.5) / 256 * Math.PI; ST[i] = ST[i - 1] + Math.sqrt((BA * Math.cos(t)) ** 2 + (BB * Math.sin(t)) ** 2) * Math.PI / 256; }
  const arc = (t) => { const a = Math.abs(t) / Math.PI * 256, i = Math.min(255, Math.floor(a)), f = a - i; return Math.sign(t) * (ST[i] + (ST[i + 1] - ST[i]) * f); };
  const legAxis = (L, y) => {   // centre of a leg's section at height y
    const P = L.pts; if (y >= P[0][1]) return P[0]; if (y <= P[P.length - 1][1]) return P[P.length - 1];
    for (let i = 0; i + 1 < P.length; i++) if (y <= P[i][1] && y >= P[i + 1][1]) { const t = (P[i][1] - y) / (P[i][1] - P[i + 1][1]); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, y, P[i][2] + (P[i + 1][2] - P[i][2]) * t]; }
    return P[0];
  };
  let tLen = 0; const tAcc = [0]; for (let i = 0; i + 1 < M.TRUNK.length; i++) { const a = M.TRUNK[i], b = M.TRUNK[i + 1]; tLen += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); tAcc.push(tLen); }
  for (let v = 0; v < nv; v++) {
    const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
    const Ny = nrm.getY(v);
    M.sdf(x, y, z, true);
    // which part this point belongs to
    const onTrunk = O.trunk < O.torso && O.trunk < 0.02 && O.trunk <= O.head + 0.03;
    const inMouth = O.mouth < 0.04 && y < 3.15 && z > 1.5 + M.HZ;
    const onTongue = O.tongue < 0.02;
    const legY = O.legId === 1 ? 0.3 : 0;
    const onFoot = O.leg < 0.03 && y < legY + 0.32;
    const onHead = !onTrunk && O.head < O.torso - 0.01 && z > 0.5 + M.HZ;
    const onFace = onHead && z > 1.35 + M.HZ && y > 2.65;
    const onLeg = !onHead && O.leg < O.torso - 0.01 && y < 1.7;
    // hair strength (w < 0: trunk wrinkles)
    let w = 1;
    if (onTrunk) w = -0.8 * smooth(4.15, 2.95, y) - 0.2;
    else if (inMouth || onTongue || onFoot) w = 0;
    else if (onFace) w = 0.3 + 0.7 * smooth(1.65 + M.HZ, 1.35 + M.HZ, z);
    if (onLeg && !onFoot) w *= smooth(0.12, 0.6, y - legY);
    // lock coordinate sl (one unit per lock) and a coordinate along the hair al
    let sl, al;
    if (onTrunk) {
      let best = 9, bi = 0, bt = 0;
      for (let i = 0; i + 1 < M.TRUNK.length; i++) {
        const A = M.TRUNK[i], B = M.TRUNK[i + 1], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], l2 = ux * ux + uy * uy + uz * uz;
        const t = Math.max(0, Math.min(1, ((x - A[0]) * ux + (y - A[1]) * uy + (z - A[2]) * uz) / l2));
        const d = Math.hypot(x - A[0] - ux * t, y - A[1] - uy * t, z - A[2] - uz * t); if (d < best) { best = d; bi = i; bt = t; }
      }
      sl = tAcc[bi] + (tAcc[bi + 1] - tAcc[bi]) * bt; al = Math.atan2(x, y);
    } else if (onHead) {
      sl = Math.atan2(x, z - 1.12 - M.HZ) * 0.5 * 6.5; al = Math.hypot(x, y - 3.77, z - 1.12 - M.HZ);
    } else if (onLeg) {
      const c = legAxis(M.LEGS[O.legId], y);
      sl = Math.atan2(x - c[0], z - c[2]) * 0.32 * 4.8 + O.legId * 13.7; al = y;
    } else {
      sl = arc(Math.atan2(x / BA, (z - BZ) / BB)) * 4.6; al = y;
    }
    if (!onTrunk) sl += 1.8 * noise3(sl * 0.16, al * 0.9, 1.7) + 1.3 * noise3(sl * 0.3, al * 1.8, 4.1) + 0.35 * noise3(sl * 1.1, al * 5, 8.3);
    const lid = Math.floor(sl), ridge = 1 - Math.abs(sl - lid - 0.5) * 2;
    const L = Math.pow(ridge, 0.75) * (0.72 + 0.28 * noise3(sl * 2.1, al * 11, 2.3));
    const lenVar = 0.5 + 0.5 * hash3(lid, 7, 3);
    const big = noise3(x * 2.2 + 5, y * 2.2, z * 2.2);
    let dsp = 0, rel = 0;
    if (w > 0) {
      const longer = 0.55 + 0.65 * smooth(2.7, 1.3, y);                     // longer, heavier locks lower down
      // patches: the carving is deep in places and smoothed over in others, and locks differ in weight
      const patch = 0.35 + 0.65 * smooth(0.3, 0.68, noise3(x * 1.4 + 9, y * 1.4, z * 1.4));
      const amp = patch * (0.55 + 0.9 * hash3(lid, 4, 11));
      dsp = rel = w * (0.032 * longer * amp * (L - 0.5) + 0.03 * (big - 0.5));
      // tiers: each lock thickens toward its tip, then the next lock starts behind it (shingled, like the carving)
      const tier = al * (onHead ? 3.2 : 2.1) + hash3(lid, 1, 9) * 0.9 + 0.3 * noise3(sl * 0.5, al, 6);
      dsp += w * 0.016 * longer * patch * Math.pow(1 - (tier - Math.floor(tier)), 0.6) * (0.4 + 0.6 * L);
      // the skirt: belly, chest and flanks below ~1.75 m end in ragged hanging locks
      const under = smooth(-0.1, -0.7, Ny) * smooth(1.8, 1.1, y) * (onLeg ? 0.3 : 1);
      dsp += under * (0.03 + 0.24 * Math.pow(L, 1.3) * lenVar) * w;
      // longer hair at the throat and chin
      if (onHead && y < 2.85 && z < 1.6 + M.HZ) dsp += 0.12 * Math.pow(L, 1.3) * lenVar * smooth(-0.1, -0.7, Ny);
    }
    disp[v] = dsp;
    // paint
    let c;
    if (onTongue) c = PAL.tongue;
    else if (inMouth) c = mix3(PAL.mouth, PAL.red, smooth(0.0, 0.04, O.mouth) * 0.5);
    else if (onFoot) c = mix3(PAL.sole, PAL.dark, smooth(0.05, 0.3, y - legY));
    else if (onTrunk || onFace) {
      const t = 0.45 + 0.22 * (noise3(x * 9, y * 9, z * 9) - 0.5) + 0.12 * Math.max(0, Ny) + (onFace ? 0.25 * (L - 0.5) : 0);
      c = mix3(mix3(PAL.dark, PAL.face, Math.min(1, t * 1.6)), PAL.light, Math.max(0, t - 0.55));
    } else {
      // painted: a mid brown, drybrushed lighter on the raised locks and the tops, darker in the hollows and below
      const grp = noise3(sl * 0.22 + 3, al * 0.55, 3.3);
      let t = 0.3 + 0.2 * L + 0.45 * (grp - 0.5) + 6 * rel + 0.18 * Math.max(0, Ny) + 0.12 * (big - 0.5);
      if (L > 0.78 && hash3(lid, Math.floor(al * 9), 5) > 0.55) t += 0.12;
      t -= 0.25 * smooth(-0.2, -0.9, Ny);                                // undersides darker
      t = Math.min(1, Math.max(0, t));
      c = t < 0.33 ? mix3(PAL.deep, PAL.dark, t / 0.33) : t < 0.66 ? mix3(PAL.dark, PAL.mid, (t - 0.33) / 0.33) : mix3(PAL.mid, PAL.hi, (t - 0.66) / 0.34);
      const warm = noise3(x * 1.3 + 17, y * 1.3, z * 1.3);           // painter's warmer / cooler patches
      c = mix3(c, mix3(c, PAL.red, 0.5), smooth(0.45, 0.8, warm) * 0.5);
    }
    col.set(c, v * 3);
    fur.set([sl, al, w], v * 3);
    if ((v & 1023) === 1023) yield;
  }
  yield;
  for (let v = 0; v < nv; v++) pos.setXYZ(v, pos.getX(v) + nrm.getX(v) * disp[v], pos.getY(v) + nrm.getY(v) * disp[v], pos.getZ(v) + nrm.getZ(v) * disp[v]);
  g.computeVertexNormals();
  yield;
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aFur', new THREE.BufferAttribute(fur, 3));

  // ---------------------------------------------------------------- tusks: ivory, banded, brown where they leave the sockets
  const parts = [g];
  const TUSK = [[-0.17, 3.12, 1.66], [-0.24, 2.96, 1.94], [-0.36, 2.78, 2.27], [-0.56, 2.74, 2.6], [-0.8, 2.98, 2.86], [-0.92, 3.5, 2.96], [-0.9, 4.1, 2.86], [-0.74, 4.62, 2.6], [-0.5, 4.98, 2.3], [-0.3, 5.12, 2.02]];
  const ivory = new THREE.Color('#ddcfae'), stain = new THREE.Color('#957754'), band = new THREE.Color('#d2c29c'), tipC = new THREE.Color('#cdb98f');
  for (const side of [-1, 1]) {
    const pts = TUSK.map(([x, y, z], i) => new THREE.Vector3(x * -side, y + (side > 0 ? 0.06 * i / 9 : 0), z + M.HZ + (side > 0 ? 0.03 * i / 9 : 0)));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const tg = new THREE.TubeGeometry(curve, 64, 1, 11, false);
    const tp = tg.attributes.position, tn = tg.attributes.normal, tu = tg.attributes.uv, n = tp.count;
    const tc = new Float32Array(n * 3), tf = new Float32Array(n * 3), cc = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const t = tu.getX(i), c = curve.getPointAt(t);
      const r = 0.125 * (1 - 0.8 * Math.pow(t, 1.15)) + (t > 0.985 ? -0.02 * (t - 0.985) / 0.015 : 0);
      tp.setXYZ(i, c.x + tn.getX(i) * r, c.y + tn.getY(i) * r, c.z + tn.getZ(i) * r);
      cc.copy(ivory).lerp(band, (0.5 + 0.5 * Math.sin(t * 140 + Math.sin(t * 13) * 2)) * 0.6).lerp(tipC, smooth(0.7, 1, t) * 0.6);
      cc.lerp(stain, smooth(0.16, 0.06, t) * 0.85);                    // stained at the socket
      cc.multiplyScalar(0.94 + 0.08 * noise3(c.x * 20, c.y * 20, c.z * 20));
      tc.set([cc.r, cc.g, cc.b], i * 3);
    }
    tg.computeVertexNormals();
    tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.setAttribute('aFur', new THREE.BufferAttribute(tf, 3));
    tg.deleteAttribute('uv');
    parts.push(tg);
  }
  yield;
  // ---------------------------------------------------------------- toenails: pale, round, around the front of each foot
  const nail = new THREE.Color('#ddd0b4');
  for (const L of M.LEGS) {
    const front = L.id[0] === 'F', ang = front ? [-1.05, -0.52, 0, 0.52, 1.05] : [-0.75, 0, 0.75];
    const [fx, , fz] = L.foot, sy = L.sole;
    for (const a of ang) {
      const R = 0.265, ng = new THREE.SphereGeometry(1, 10, 7);
      ng.scale(0.075, 0.072, 0.045).translate(0, 0.068, 0).rotateY(a).translate(fx + Math.sin(a) * R, sy, fz + Math.cos(a) * R);
      const n = ng.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const k = 0.92 + 0.1 * (ng.attributes.position.getY(i) - sy) / 0.14; c.set([nail.r * k, nail.g * k, nail.b * k], i * 3); }
      ng.setAttribute('color', new THREE.BufferAttribute(c, 3)); ng.setAttribute('aFur', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); ng.deleteAttribute('uv');
      parts.push(ng);
    }
  }
  yield;
  // ---------------------------------------------------------------- eyes: small and dark, set in the side of the face
  for (const side of [-1, 1]) {
    // march out from inside the face to its surface
    let p = new THREE.Vector3(0, 3.36, 1.48 + M.HZ); const dir = new THREE.Vector3(side, 0.05, 0.3).normalize();
    for (let i = 0; i < 80 && M.sdf(p.x, p.y, p.z) < 0; i++) p.addScaledVector(dir, 0.01);
    p.addScaledVector(dir, -0.012);
    const eg = new THREE.SphereGeometry(0.034, 10, 8).scale(1, 0.8, 1.1).translate(p.x, p.y, p.z);
    const n = eg.attributes.position.count, c = new Float32Array(n * 3).fill(0.012);
    eg.setAttribute('color', new THREE.BufferAttribute(c, 3)); eg.setAttribute('aFur', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); eg.deleteAttribute('uv');
    parts.push(eg);
  }
  yield;
  return { geo: mergeGeometries(parts, false), field: M };
}

// ---------------------------------------------------------------- the statue's material: painted resin with carved hair
function furMaterial(kit) {
  const m = kit.material({ color: '#ffffff', kind: 5, rough: 0.46, metal: 0.18, vertexColors: true, part: 'mammoth-fur' });
  if (m.userData.furPatched) return m;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aFur; varying vec3 vFur;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvFur = aFur;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFur;')
      .replace('diffuseColor.rgb = baseC;', `
        // carved hair: each lock split into strands (a few mm of relief, bump-mapped), or rings across the trunk
        float fw0 = vFur.z, fS = 1.0, fH = 0.0;
        {
          float hairK = step(0.0, fw0) * fw0, trunkK = step(fw0, 0.0) * -fw0;
          float sH = vFur.x * 3.0 + 0.9 * nzs(vec2(vFur.x * 6.0, vFur.y * 3.0)) + 0.5 * nzs(vec2(vFur.x * 19.0 + 5.0, vFur.y * 11.0));
          float sT = vFur.x * 24.0 + 1.6 * nzs(vec2(vFur.y * 5.0, vFur.x * 3.0)) + 0.6 * nzs(vec2(vFur.y * 13.0, vFur.x * 9.0));
          float s = hairK > 0.0 ? sH : sT;
          float fade = (1.0 - smoothstep(0.12, 0.45, fwidth(s)));
          float h = hairK > 0.0 ? sin(6.2832 * s) : 0.55 * sin(6.2832 * s) + 0.45 * sin(6.2832 * s / 5.3 + 1.0);
          float str = nzs(vec2(floor(sH) * 3.7, vFur.y * 5.0));
          fS = 1.0 + fade * (hairK * (0.04 * h + 0.1 * (str - 0.5)) + trunkK * 0.05 * h);
          fH = fade * (hairK * 0.0025 + trunkK * 0.0016) * h;
        }
        diffuseColor.rgb = baseC * fS;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec2 dH = vec2(dFdx(fH), dFdy(fH));
          vec3 R1 = cross(sy, normal), R2 = cross(normal, sx);
          float det = dot(sx, R1);
          if (abs(det) > 1e-12) normal = normalize(abs(det) * normal - sign(det) * (dH.x * R1 + dH.y * R2));
        }`);
  };
  m.customProgramCacheKey = () => key + ':mammoth-fur';
  m.userData.furPatched = true;
  return m;
}

// ---------------------------------------------------------------- ground material: crushed stone, mulch, granite grain
function groundMaterial(kit) {
  const m = kit.material({ color: '#ffffff', kind: 5, rough: 0.93, metal: 0, vertexColors: true, part: 'mammoth-ground' });
  if (m.userData.grainPatched) return m;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSurf; varying float vSurf;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvSurf = aSurf;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSurf;')
      .replace('diffuseColor.rgb = baseC;', `
        if (vSurf > 0.5) {
          vec2 gq = an.y > 0.8 ? vLW.xz : fuv;
          if (vSurf < 1.5) {           // crushed stone: grit with paler and darker chips
            float k = 1.0 - smoothstep(0.35, 1.0, fwidth(gq.x * 90.0));
            vec2 r1 = mat2(0.8, 0.6, -0.6, 0.8) * gq;
            float a = nzs(gq * 90.0), b = nzs(r1 * 41.0 + 91.0), c2 = nzs(gq * 9.0 + 17.0);
            baseC *= mix(1.0, (0.72 + 0.56 * a) * (0.88 + 0.24 * b), k);
            baseC = mix(baseC, baseC * 1.6 + vec3(0.03), k * smoothstep(0.78, 0.86, b));
            baseC *= 0.94 + 0.12 * c2;
          } else if (vSurf < 2.5) {    // shredded bark mulch: long chips lying every which way
            float k = 1.0 - smoothstep(0.35, 1.0, fwidth(gq.x * 30.0));
            vec2 q1 = mat2(0.8, 0.6, -0.6, 0.8) * gq, q2 = mat2(0.3, -0.95, 0.95, 0.3) * gq;
            float a = nz(vec2(q1.x * 9.0, q1.y * 38.0)), b = nz(vec2(q2.x * 10.0 + 7.0, q2.y * 42.0));
            float chip = max(a * step(0.45, a), b * step(0.5, b));
            baseC *= mix(1.0, 0.55 + 0.75 * chip, k);
          } else {                     // granite and other erratics: crystals and dark specks
            float k = 1.0 - smoothstep(0.35, 1.0, fwidth(gq.x * 120.0));
            vec2 r1 = mat2(0.8, 0.6, -0.6, 0.8) * gq, r2 = mat2(0.3, -0.95, 0.95, 0.3) * gq;
            float a = nzs(gq * 120.0), b = nzs(r1 * 70.0 + 13.0), c2 = nzs(r2 * 150.0 + 5.0);
            baseC *= mix(1.0, 0.84 + 0.32 * a, k);
            baseC = mix(baseC, vec3(0.05, 0.05, 0.05), k * smoothstep(0.74, 0.8, b) * 0.8);
            baseC = mix(baseC, baseC * 1.3 + vec3(0.07), k * smoothstep(0.76, 0.82, c2) * 0.8);
          }
        }
        diffuseColor.rgb = baseC;`);
  };
  m.customProgramCacheKey = () => key + ':mammoth-ground';
  m.userData.grainPatched = true;
  return m;
}

// plants: double sided, but lit the same from either face (their normals lean up and out of each clump)
function plantMaterial(kit, THREE) {
  const m = kit.material({ color: '#ffffff', kind: 5, rough: 0.78, metal: 0, vertexColors: true, side: THREE.DoubleSide, part: 'mammoth-plants' });
  if (m.userData.plantPatched) return m;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif');
  };
  m.customProgramCacheKey = () => key + ':mammoth-plants';
  m.userData.plantPatched = true;
  return m;
}

export function* build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group();
  const hl = Math.hypot(SITE.hx, SITE.hz), HX = SITE.hx / hl, HZ = SITE.hz / hl, TH = Math.atan2(HX, HZ);
  const cT = Math.cos(TH), sT = Math.sin(TH);
  // statue frame -> world: local x (the animal's left), local z (forward)
  const W = (lx, lz) => [SITE.x + lx * cT + lz * sT, SITE.z - lx * sT + lz * cT];
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();
  const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

  // =================================================================================================== the statue
  const { geo: mg } = yield* buildMammoth(THREE, 0.06);
  yield;
  mg.applyMatrix4(new THREE.Matrix4().makeRotationY(TH)).translate(SITE.x, 0, SITE.z);
  {
    // undo most of the landmark shader's wall-base darkening (it is meant for buildings)
    const p = mg.attributes.position, n = mg.attributes.normal, c = mg.attributes.color;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getY(i)) >= 0.8) continue;
      const t = Math.min(1, Math.max(0, p.getY(i) / 1.6)), k = 1 / (0.74 + 0.26 * t * t * (3 - 2 * t));
      const kk = 1 + (k - 1) * 0.75;
      c.setXYZ(i, c.getX(i) * kk, c.getY(i) * kk, c.getZ(i) * kk);
    }
  }
  yield;
  const statue = new THREE.Mesh(mg, furMaterial(kit));
  statue.castShadow = true; statue.receiveShadow = true; statue.name = 'mammoth';
  group.add(statue);
  { const [cx, cz] = W(0, -0.25); kit.collideBox(cx, cz, 1.75, 3.9, Math.atan2(-HX, HZ), 3.4); }
  { const [cx, cz] = W(0, 1.75); kit.collideCircle(cx, cz, 0.55, 3.4); }

  // =================================================================================================== the garden bed
  // bed: the arc of bollards on the west and north (a circle), filled out to the diagonal walk on the east and to
  // Noyes's walk on the south
  const ARC = { x: 86.44, z: -175.9, r: 9.34 };
  const DG = { a: [89.3, -186.7], b: [102.4, -164.3] };
  const dgl = Math.hypot(DG.b[0] - DG.a[0], DG.b[1] - DG.a[1]), dgx = (DG.b[0] - DG.a[0]) / dgl, dgz = (DG.b[1] - DG.a[1]) / dgl;
  const dgSide = (x, z) => (x - DG.a[0]) * dgz - (z - DG.a[1]) * dgx;   // > 0 east of the diagonal's centre line
  const SOUTH = -165.55;
  const clip = (poly, f) => {   // keep f(p) <= 0 (Sutherland-Hodgman)
    const o = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
      if (fa <= 0) o.push(a);
      if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return o;
  };
  let bed = [[84.6, SOUTH]];
  for (let i = 0; i <= 60; i++) { const a = Math.PI / 2 + 0.22 + (Math.PI * 1.5 - 0.22) * i / 60; bed.push([ARC.x + Math.cos(a) * ARC.r, ARC.z + Math.sin(a) * ARC.r]); }
  bed.push([112, ARC.z], [112, SOUTH]);
  bed = clip(bed, (p) => dgSide(p[0], p[1]) + 1.55);
  yield;
  const inPoly = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const inBed = (x, z) => inPoly(bed, x, z);
  const onArc = (x, z) => Math.abs(Math.hypot(x - ARC.x, z - ARC.z) - ARC.r) < 0.05;

  // ---------------------------------------------------------------- crushed-stone paths and the plaza under the statue
  const PATHW = 0.78;   // half width
  const PATHS = [
    [W(0.6, 2.2), [90.4, -177.4], [93.2, -176.6], [95.3, -176.0]],                        // east, to the diagonal walk
    [W(-1.3, 2.0), [86.9, -173.6], [88.1, -169.8], [89.3, -166.6], [89.7, -164.6]],      // south, to Noyes's walk
    [W(0.4, -2.6), [81.6, -183.3], [79.8, -184.6], [78.4, -185.5]],                       // north-west, out to the paving
    [[86.9, -173.6], [83.4, -172.6], [80.1, -173.2], [76.2, -173.9]],                     // west, round to the arc
  ];
  const PLAZA = { lx: 0.05, lz: 0.15, ra: 2.05, rb: 2.95 };
  const plazaD = (x, z) => {   // > 1 outside the plaza ellipse (in statue frame), wobbly edge
    const dx = x - SITE.x, dz = z - SITE.z, lx = dx * cT - dz * sT - PLAZA.lx, lz = dx * sT + dz * cT - PLAZA.lz;
    const a = Math.atan2(lz, lx), wob = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5 + 2);
    return Math.hypot(lx / PLAZA.ra, lz / PLAZA.rb) / wob;
  };
  const segD = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], l2 = ux * ux + uz * uz; const t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / l2)); return Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t); };
  const pathD = (x, z) => { let d = 9; for (const P of PATHS) for (let i = 0; i + 1 < P.length; i++) d = Math.min(d, segD(x, z, P[i], P[i + 1])); return d; };

  // ---------------------------------------------------------------- ground buffers (aSurf: 0 plain, 1 crushed stone, 2 mulch, 3 rock grain)
  const GP = [], GN = [], GC = [], GS = [];
  const gtri3 = (a, b, c, ca, cb, cc, s, na, nb, nc) => { GP.push(...a, ...b, ...c); GN.push(...na, ...nb, ...nc); GC.push(...ca, ...cb, ...cc); GS.push(s, s, s); };
  const gtri = (a, b, c, ca, cb, cc, s, n) => gtri3(a, b, c, ca, cb, cc, s, n, n, n);
  const UP = [0, 1, 0];
  // push a THREE geometry (any) into the ground buffers with a colour function
  const gGeo = (geo, colF, s) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const q = g.attributes.position, nn = g.attributes.normal;
    const P3 = (i) => [q.getX(i), q.getY(i), q.getZ(i)], N3 = (i) => [nn.getX(i), nn.getY(i), nn.getZ(i)];
    for (let i = 0; i < q.count; i += 3) gtri3(P3(i), P3(i + 1), P3(i + 2), colF(P3(i), N3(i)), colF(P3(i + 1), N3(i + 1)), colF(P3(i + 2), N3(i + 2)), s, N3(i), N3(i + 1), N3(i + 2));
  };
  // a flat region rasterised as a grid of small triangles kept where the predicate holds (the grass system sees it)
  const flat = (inside, x0, z0, x1, z1, step, y, colF, surf) => {
    const nxs = Math.ceil((x1 - x0) / step), nzs = Math.ceil((z1 - z0) / step);
    for (let j = 0; j < nzs; j++) for (let i = 0; i < nxs; i++) {
      const ax = x0 + i * step, az = z0 + j * step, bx = ax + step, bz = az + step;
      const q = [[ax, az], [bx, az], [bx, bz], [ax, bz]];
      for (const t of [[0, 2, 1], [0, 3, 2]]) {
        const P3 = t.map(k => q[k]);
        const cx = (P3[0][0] + P3[1][0] + P3[2][0]) / 3, cz = (P3[0][1] + P3[1][1] + P3[2][1]) / 3;
        if (!inside(cx, cz)) continue;
        const v = P3.map(([x, z]) => [x, y, z]);
        gtri(v[0], v[1], v[2], colF(v[0][0], v[0][2]), colF(v[1][0], v[1][2]), colF(v[2][0], v[2][2]), surf, UP);
      }
    }
  };
  // a flat polygon (fan from its centroid) at height y
  const fan = (ring, y, colF, surf) => {
    let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= ring.length; cz /= ring.length;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const A = [a[0], y, a[1]], B = [b[0], y, b[1]], C = [cx, y, cz];
      const cr = (B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0]);
      if (cr > 0) gtri(A, C, B, colF(A), colF(C), colF(B), surf, UP); else gtri(A, B, C, colF(A), colF(B), colF(C), surf, UP);
    }
  };
  const STONE = hex('#5b5149'), MULCH = hex('#4b3628'), CONC = hex('#b7b2a7');
  const stoneC = (p) => mulc(STONE, 0.88 + 0.22 * noise3(p[0] * 0.6, 5, p[2] * 0.6));
  // (the bed between the plants has grown in: the lawn shows through, no mulch)
  // the crushed-stone paths: ribbons with round joints, and the plaza under the statue
  for (const P of PATHS) {
    const pts = [];
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    pts.push(P[P.length - 1]);
    const L = [], R = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      const w = PATHW * (1 + 0.07 * Math.sin(i * 1.7) + 0.05 * Math.sin(i * 0.6 + 2));
      L.push([pts[i][0] - dz / l * w, pts[i][1] + dx / l * w]); R.push([pts[i][0] + dz / l * w, pts[i][1] - dx / l * w]);
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = [L[i][0], 0.06, L[i][1]], b = [R[i][0], 0.06, R[i][1]], c = [R[i + 1][0], 0.06, R[i + 1][1]], d = [L[i + 1][0], 0.06, L[i + 1][1]];
      for (const [p, q, r] of [[a, b, c], [a, c, d]]) {
        const cr = (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]);
        if (cr > 0) gtri(p, r, q, stoneC(p), stoneC(r), stoneC(q), 1, UP); else gtri(p, q, r, stoneC(p), stoneC(q), stoneC(r), 1, UP);
      }
    }
    for (const j of P.slice(1, -1)) { const ring = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ring.push([j[0] + Math.cos(a) * PATHW * 1.02, j[1] + Math.sin(a) * PATHW * 1.02]); } fan(ring, 0.06, stoneC, 1); }
  }
  yield;
  {
    const ring = [];
    for (let k = 0; k < 40; k++) {
      const a = k / 40 * Math.PI * 2, wob = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5 + 2);
      const [x, z] = W(PLAZA.lx + Math.cos(a) * PLAZA.ra * wob, PLAZA.lz + Math.sin(a) * PLAZA.rb * wob); ring.push([x, z]);
    }
    fan(ring, 0.06, stoneC, 1);
  }
  yield;
  // a thin dark steel edging strip where the bed's arc meets the paving
  {
    const EDGE = hex('#2b2826');
    for (let i = 0; i < bed.length; i++) {
      const a = bed[i], b = bed[(i + 1) % bed.length];
      if (!onArc(a[0], a[1]) || !onArc(b[0], b[1])) continue;
      const A0 = [a[0], 0.0, a[1]], B0 = [b[0], 0.0, b[1]], A1 = [a[0], 0.07, a[1]], B1 = [b[0], 0.07, b[1]];
      const ox = (a[0] + b[0]) / 2 - ARC.x, oz = (a[1] + b[1]) / 2 - ARC.z, ol = Math.hypot(ox, oz), on = [ox / ol, 0, oz / ol], ii = [-on[0], 0, -on[2]];
      gtri(A0, B0, B1, EDGE, EDGE, EDGE, 0, on); gtri(A0, B1, A1, EDGE, EDGE, EDGE, 0, on);
      gtri(A0, B1, B0, EDGE, EDGE, EDGE, 0, ii); gtri(A0, A1, B1, EDGE, EDGE, EDGE, 0, ii);
    }
  }
  yield;
  // paving between the arc and the straight walks (the block's north-west and south-west corners)
  {
    const inPave = (x, z) => x > 73.6 && z > -187.4 && z < -165.2 && x < 92 && !inBed(x, z) && Math.hypot(x - ARC.x, z - ARC.z) > ARC.r && dgSide(x, z) < -1.3;
    flat(inPave, 73.5, -187.5, 92, -165.0, 0.5, 0.035, (x, z) => mulc(CONC, 0.94 + 0.1 * noise3(x * 0.5, 9, z * 0.5)), 0);
  }
  yield;

  // ---------------------------------------------------------------- boulders: glacial erratics of mixed rock
  const ROCKS = [];
  const boulder = (x, z, sx, sy, sz, ry, base, opts = {}) => {
    const g = new THREE.IcosahedronGeometry(1, opts.detail ?? 2);
    const p = g.attributes.position, s0 = rnd() * 100;
    for (let i = 0; i < p.count; i++) {
      let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const n = 0.62 + 0.55 * noise3(vx * 0.9 + s0, vy * 0.9, vz * 0.9) + 0.14 * noise3(vx * 2.6 + s0, vy * 2.6, vz * 2.6) + 0.04 * noise3(vx * 7 + s0, vy * 7, vz * 7);
      vx *= n; vy *= n; vz *= n;
      if (opts.flatTop && vy > 0.35) vy = 0.35 + (vy - 0.35) * 0.25;
      vy = Math.max(vy, -0.35);                 // buried below the surface
      p.setXYZ(i, vx * sx, (vy + 0.35) * sy / 1.35 - 0.03, vz * sz);
    }
    g.rotateY(ry).translate(x, opts.y ?? 0, z);
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    const m = mergeVertices(g, 1e-4); m.computeVertexNormals();
    const y0 = opts.y ?? 0;
    gGeo(m, (p, n) => {
      let c = mulc(base, 0.86 + 0.24 * noise3(p[0] * 3 + s0, p[1] * 3, p[2] * 3));
      if (opts.vein) c = mixc(c, hex(opts.vein), smooth(0.62, 0.7, noise3(p[0] * 1.5, p[1] * 5 + s0, p[2] * 1.5)) * 0.8);
      c = mulc(c, 0.72 + 0.28 * smooth(-0.02, 0.22, p[1] - y0));      // damp and earthy at the foot
      if (n[1] > 0.7) c = mixc(c, hex('#77745e'), 0.12);                  // a little lichen on top
      return c;
    }, 3);
    ROCKS.push({ x, z, r: Math.max(sx, sz) * 0.95, h: sy });
    if (opts.collide !== false) kit.collideCircle(x, z, Math.max(sx, sz) * 0.8, (opts.y ?? 0) + sy * 0.9);
    return m;
  };
  let PLAQUE_ROCK = null;
  const GRANITE = hex('#a29e97'), PINK = hex('#9c7d70'), DARK = hex('#53514e'), BUFF = hex('#938672'), GNEISS = hex('#86827c');
  {
    // the rock under the left forefoot (brownish, its top level with the sole)
    const [fx, fz] = W(0.5, 1.57); boulder(fx, fz, 0.42, 0.34, 0.38, TH + 0.4, hex('#857464'), { detail: 2, flatTop: true, collide: false });
    yield;
    // the pale granite boulder by the forefoot with the bronze plaque
    const [px, pz] = W(1.42, 0.75); PLAQUE_ROCK = boulder(px, pz, 0.72, 0.78, 0.58, TH + 0.2, GRANITE, { detail: 3 });
    yield;
    // a big grey one off the left hip
    const [rx, rz] = W(1.85, -1.75); boulder(rx, rz, 0.62, 0.66, 0.5, TH - 0.6, mulc(GRANITE, 0.94), { detail: 3, vein: '#d8d4cc' });
    // more in the planting, of every kind of rock
    const more = [
      [80.6, -180.6, 0.55, 0.45, 0.42, PINK], [78.8, -175.6, 0.42, 0.36, 0.35, DARK], [83.0, -169.6, 0.6, 0.48, 0.45, GNEISS, '#cfc9c0'],
      [86.0, -167.2, 0.38, 0.3, 0.32, BUFF], [92.0, -173.4, 0.5, 0.42, 0.4, GRANITE], [93.6, -179.4, 0.36, 0.3, 0.3, PINK],
      [79.3, -170.3, 0.34, 0.28, 0.3, BUFF], [88.6, -183.6, 0.45, 0.38, 0.36, DARK], [90.6, -168.2, 0.4, 0.33, 0.35, GNEISS],
    ];
    yield;
    for (const [x, z, sx, sy, sz, c, vein] of more) { boulder(x, z, sx, sy, sz, rnd() * 6, c, { vein }); yield; }
    // the long flat-topped boulder used as a bench, beside the south path
    boulder(85.6, -170.9, 0.85, 0.5, 0.42, 0.25, hex('#a39d94'), { detail: 2, flatTop: true });
  }
  yield;
  // the plaque: a small bronze plate on the granite's upper face, turned toward the plaza
  if (PLAQUE_ROCK) {
    const q = PLAQUE_ROCK.attributes.position, nn = PLAQUE_ROCK.attributes.normal;
    const [tx, tz] = W(-1, -0.6), [cx, cz] = W(1.42, 0.75), want = new THREE.Vector3(tx - cx, 0, tz - cz).normalize().multiplyScalar(0.7).add(new THREE.Vector3(0, 0.75, 0)).normalize();
    let best = -9, bi = 0;
    for (let i = 0; i < q.count; i++) { const d = nn.getX(i) * want.x + nn.getY(i) * want.y + nn.getZ(i) * want.z; if (d > best) { best = d; bi = i; } }
    const n = new THREE.Vector3(nn.getX(bi), nn.getY(bi), nn.getZ(bi)), p0 = new THREE.Vector3(q.getX(bi), q.getY(bi), q.getZ(bi));
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    const yaw = new THREE.Matrix4().makeRotationY(Math.atan2(want.x, want.z));
    const place = (geo, lift) => geo.applyMatrix4(yaw).translate(0, lift, 0).applyQuaternion(quat).translate(p0.x, p0.y, p0.z);
    gGeo(place(new THREE.BoxGeometry(0.3, 0.014, 0.2), 0.004), () => hex('#3b2c1e'), 0);
    gGeo(place(new THREE.BoxGeometry(0.25, 0.004, 0.15), 0.012), () => hex('#6b5636'), 0);   // the raised inscription panel
  }
  yield;

  // ---------------------------------------------------------------- black bollards and a sagging rope round the arc
  {
    const BL = hex('#1b1b1c'), ROPE = hex('#2a2622');
    const posts = [];
    for (let a = Math.PI / 2 + 0.32; a < Math.PI * 2.5; a += 0.325) {
      const x = ARC.x + Math.cos(a) * (ARC.r + 0.22), z = ARC.z + Math.sin(a) * (ARC.r + 0.22);
      if (dgSide(x, z) > -1.9) break;
      posts.push([x, z]);
      const g = new THREE.CylinderGeometry(0.05, 0.055, 0.95, 8, 1, true).translate(x, 0.475, z);
      const cap = new THREE.SphereGeometry(0.05, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 0.95, z);
      gGeo(g, () => BL, 0); gGeo(cap, () => BL, 0);
      kit.collideCircle(x, z, 0.1, 1);
    }
    yield;
    for (let i = 0; i + 1 < posts.length; i++) {
      const [ax, az] = posts[i], [bx, bz] = posts[i + 1];
      if (Math.hypot(bx - ax, bz - az) > 4) continue;
      const N = 8, pts = [];
      for (let k = 0; k <= N; k++) { const t = k / N; pts.push([ax + (bx - ax) * t, 0.86 - 0.16 * 4 * t * (1 - t), az + (bz - az) * t]); }
      for (let k = 0; k < N; k++) {
        const a = pts[k], b = pts[k + 1], r = 0.011;
        for (const [oy, oh] of [[r, 0], [0, r]]) {
          const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), px = -dz / l * oh, pz = dx / l * oh;
          const A0 = [a[0] - px, a[1] - oy, a[2] - pz], A1 = [a[0] + px, a[1] + oy, a[2] + pz], B0 = [b[0] - px, b[1] - oy, b[2] - pz], B1 = [b[0] + px, b[1] + oy, b[2] + pz];
          const n = oy ? [-dz / l, 0, dx / l] : UP;
          gtri(A0, B0, B1, ROPE, ROPE, ROPE, 0, n); gtri(A0, B1, A1, ROPE, ROPE, ROPE, 0, n);
          gtri(A0, B1, B0, ROPE, ROPE, ROPE, 0, n.map(v => -v)); gtri(A0, A1, B1, ROPE, ROPE, ROPE, 0, n.map(v => -v));
        }
      }
    }
  }
  yield;

  // ---------------------------------------------------------------- trees: European larch and Heritage river birch
  const TREES = [[80.3, -177.2, 5.6, 'conifer'], [91.2, -171.0, 4.6, 'conifer'], [84.4, -167.4, 3.8, 'conifer'],
    [81.8, -170.4, 5.4, 'locust'], [93.8, -172.0, 5.0, 'locust'], [79.4, -181.9, 4.4, 'locust']];
  for (const [x, z, h, k] of TREES) kit.tree(x, 0.045, z, h, k);
  yield;

  // =================================================================================================== plants
  const PP = [], PN = [], PC = [];
  const ptri = (a, b, c, ca, cb, cc, na, nb = na, nc = na) => { PP.push(...a, ...b, ...c); PN.push(...na, ...nb, ...nc); PC.push(...ca, ...cb, ...cc); };
  const nrmz = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const free = (x, z, pad = 0.2) => {
    if (!inBed(x, z)) return false;
    if (plazaD(x, z) < 1.08 || pathD(x, z) < PATHW + pad) return false;
    for (const R of ROCKS) if (Math.hypot(x - R.x, z - R.z) < R.r + pad * 0.6) return false;
    for (const [tx, tz] of TREES) if (Math.hypot(x - tx, z - tz) < 0.35) return false;
    const e = Math.hypot(x - ARC.x, z - ARC.z); if (e > ARC.r - 0.25) return false;
    if (dgSide(x, z) > -1.75 || z > SOUTH - 0.2) return false;
    return true;
  };
  // a tuft of arching blades (sedges, prairie grasses): green at the root, paler at the tips
  const tuft = (x, z, h, nb, cBase, cTip, opts = {}) => {
    const y0 = 0.045;
    for (let b = 0; b < nb; b++) {
      const a = rnd() * Math.PI * 2, r0 = rr(0, 0.05) * (opts.spread ?? 1);
      const bx = x + Math.cos(a) * r0, bz = z + Math.sin(a) * r0;
      const tilt = rr(0.08, 0.7) * (opts.tilt ?? 1), len = h * rr(0.65, 1.1), wd = (opts.width ?? 0.011) * rr(0.8, 1.2);
      const dx = Math.cos(a), dz = Math.sin(a);
      const m = [bx + dx * Math.sin(tilt) * len * 0.55, y0 + Math.cos(tilt) * len * 0.55, bz + dz * Math.sin(tilt) * len * 0.55];
      const t2 = tilt + rr(0.35, 0.9) * (opts.droop ?? 1);
      const tp = [m[0] + dx * Math.sin(t2) * len * 0.45, m[1] + Math.cos(t2) * len * 0.45, m[2] + dz * Math.sin(t2) * len * 0.45];
      const sx = -dz * wd, sz = dx * wd;
      const p0 = [bx - sx, y0, bz - sz], p1 = [bx + sx, y0, bz + sz], m0 = [m[0] - sx * 0.8, m[1], m[2] - sz * 0.8], m1 = [m[0] + sx * 0.8, m[1], m[2] + sz * 0.8];
      const nU = nrmz([dx * 0.35, 1, dz * 0.35]), nT = nrmz([dx * 0.7, 0.8, dz * 0.7]);
      const dead = rnd() < (opts.dead ?? 0.06);
      const cb = dead ? hex('#8a7a4e') : mulc(cBase, rr(0.85, 1.1)), cm = dead ? hex('#b4a06a') : mixc(cBase, cTip, 0.55), ct = dead ? hex('#cbb983') : mulc(cTip, rr(0.92, 1.1));
      ptri(p0, p1, m1, cb, cb, cm, nU, nU, nT); ptri(p0, m1, m0, cb, cm, cm, nU, nT, nT);
      ptri(m0, m1, tp, cm, cm, ct, nT, nT, nT);
    }
  };
  // white blazing star: a stiff stem with narrow leaves, topped by a long fuzzy white spike
  const liatris = (x, z, n) => {
    for (let s = 0; s < n; s++) {
      const bx = x + rr(-0.08, 0.08), bz = z + rr(-0.08, 0.08), h = rr(0.62, 0.95), lean = rr(-0.06, 0.06), lean2 = rr(-0.06, 0.06);
      const top = [bx + lean, 0.045 + h, bz + lean2], sp = 0.2 + rr(0, 0.1);
      const st = hex('#4f6a2c'), w = 0.008;
      ptri([bx - w, 0.045, bz], [bx + w, 0.045, bz], top, st, st, st, UP);
      const a0 = rnd() * 3, NSEG = 3;
      for (let k = 0; k < 2; k++) {   // the flower spike: two crossed cards, a fuzzy column of florets
        const a = a0 + k * Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a), n = nrmz([dz * 0.5, 1, -dx * 0.5]);
        for (let q = 0; q < NSEG; q++) {
          const t0 = q / NSEG, t1 = (q + 1) / NSEG, yA = top[1] - sp * (1 - t0), yB = top[1] - sp * (1 - t1);
          const wA = 0.02 * (q === 0 ? 0.6 : 1) * rr(0.85, 1.15), wB = q === NSEG - 1 ? 0.004 : 0.02 * rr(0.85, 1.15);
          const cA = mixc(hex('#b9bb98'), hex('#ebe8dc'), Math.min(1, t0 * 2 + 0.2)), cB = mixc(hex('#cfcdb4'), hex('#f1efe6'), t1);
          const A0 = [top[0] - dx * wA, yA, top[2] - dz * wA], A1 = [top[0] + dx * wA, yA, top[2] + dz * wA];
          const B0 = [top[0] - dx * wB, yB, top[2] - dz * wB], B1 = [top[0] + dx * wB, yB, top[2] + dz * wB];
          ptri(A0, A1, B1, cA, cA, cB, n); ptri(A0, B1, B0, cA, cB, cB, n);
        }
      }
      // a few narrow leaves at the foot
      tuft(bx, bz, 0.3, 2, hex('#4e6a2a'), hex('#6f8a3c'), { width: 0.007, tilt: 0.6 });
    }
  };
  // white daisies: a mound of dark leaves with white flowers held just above it
  const daisy = (x, z, nf) => {
    tuft(x, z, 0.32, 9, hex('#3f5a25'), hex('#5e7a34'), { width: 0.016, tilt: 1.2, spread: 2.5, dead: 0.02 });
    for (let f = 0; f < nf; f++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.2, fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r, fy = rr(0.34, 0.5);
      const st = hex('#4a6629');
      ptri([fx - 0.005, 0.05, fz], [fx + 0.005, 0.05, fz], [fx, fy, fz], st, st, st, UP);
      const R = rr(0.032, 0.042), tx = rr(-0.3, 0.3), tz = rr(-0.3, 0.3), n = nrmz([tx, 1, tz]), c0 = [fx, fy, fz];
      const W6 = hex('#f2f0e8'), Y = hex('#d9a92c');
      const ring = []; for (let k = 0; k < 6; k++) { const b = k / 6 * Math.PI * 2; ring.push([fx + Math.cos(b) * R, fy - (Math.cos(b) * tx + Math.sin(b) * tz) * R, fz + Math.sin(b) * R]); }
      for (let k = 0; k < 6; k++) ptri(c0, ring[k], ring[(k + 1) % 6], W6, W6, W6, n);
      const c1 = [fx + n[0] * 0.006, fy + n[1] * 0.006, fz + n[2] * 0.006], rc = R * 0.32;
      for (let k = 0; k < 3; k++) { const b0 = k / 3 * Math.PI * 2, b1 = (k + 1) / 3 * Math.PI * 2; ptri(c1, [c1[0] + Math.cos(b0) * rc, c1[1], c1[2] + Math.sin(b0) * rc], [c1[0] + Math.cos(b1) * rc, c1[1], c1[2] + Math.sin(b1) * rc], Y, Y, Y, n); }
    }
  };
  // shrubby cinquefoil: a dense rounded leafy shrub (kit.shrub, real leaf cards) sprinkled with small yellow flowers
  const cinquefoil = (x, z, r, h) => {
    const H = h * 1.25, Wd = r * 2.1, Y = hex('#e8c33a'), Y2 = hex('#f0d256');
    kit.shrub(x, 0.045, z, H, Wd, [0.92, 0.98, 0.86]);
    for (let k = 0; k < 26; k++) {
      const a = rnd() * Math.PI * 2, ce = 1 - rnd() * 0.75, se = Math.sqrt(1 - ce * ce), q = rr(0.92, 1.05);
      const px = x + Math.cos(a) * se * Wd * 0.5 * q, pz = z + Math.sin(a) * se * Wd * 0.5 * q, py = 0.045 + H * (0.47 + 0.6 * ce * q);
      const n = nrmz([Math.cos(a) * se, ce + 0.5, Math.sin(a) * se]), s = rr(0.018, 0.026), b = rnd() * 6.283, c = rnd() < 0.5 ? Y : Y2;
      const P5 = [0, 1, 2, 3, 4].map(j => [px + Math.cos(b + j * 1.257) * s, py + (j % 2 ? 0.004 : -0.004), pz + Math.sin(b + j * 1.257) * s]);
      for (let j = 0; j < 5; j++) ptri([px, py + 0.006, pz], P5[j], P5[(j + 1) % 5], c, c, c, n);
    }
  };
  // common juniper: a low, spreading, prickly blue-green shrub (kit.shrub, tinted blue-green and flattened)
  const juniper = (x, z, r, h) => { kit.shrub(x, 0.045, z, h * 1.05, r * 2.2, [0.72, 0.88, 0.94]); };
  // shrubs first, then flowers in drifts, then sedges and grasses filling in
  const SHRUBS = [];
  for (const [x, z] of [[82.6, -178.8], [89.6, -181.8], [84.6, -172.4], [90.8, -175.0], [79.6, -172.6], [87.6, -167.8]]) { if (free(x, z, 0.4)) { cinquefoil(x, z, rr(0.35, 0.45), rr(0.38, 0.5)); SHRUBS.push([x, z, 0.5]); } }
  for (const [x, z] of [[78.6, -178.6], [92.4, -177.8], [82.4, -167.6], [88.8, -171.8], [86.2, -184.0]]) { if (free(x, z, 0.5)) { juniper(x, z, rr(0.6, 0.8), rr(0.45, 0.7)); SHRUBS.push([x, z, 0.75]); } }
  yield;
  const clear = (x, z, d) => SHRUBS.every(([sx, sz, r]) => Math.hypot(x - sx, z - sz) > r + d);
  // drifts of white blazing star and daisies
  const drift = (cx, cz, n, rad, f) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (free(x, z, 0.25) && clear(x, z, 0.2)) f(x, z); } };
  drift(81.5, -175.0, 10, 1.6, (x, z) => liatris(x, z, 3 + Math.floor(rnd() * 3)));
  drift(88.5, -176.0, 7, 1.4, (x, z) => liatris(x, z, 3 + Math.floor(rnd() * 3)));
  drift(86.0, -169.6, 8, 1.6, (x, z) => liatris(x, z, 3 + Math.floor(rnd() * 3)));
  drift(91.8, -180.2, 5, 1.0, (x, z) => liatris(x, z, 3));
  drift(83.4, -182.2, 6, 1.2, (x, z) => liatris(x, z, 3));
  yield;
  drift(90.2, -173.4, 7, 1.3, (x, z) => daisy(x, z, 8 + Math.floor(rnd() * 6)));
  drift(80.2, -174.4, 6, 1.2, (x, z) => daisy(x, z, 8 + Math.floor(rnd() * 6)));
  drift(85.8, -166.6, 5, 1.0, (x, z) => daisy(x, z, 8));
  drift(87.0, -183.8, 4, 1.0, (x, z) => daisy(x, z, 7));
  yield;
  // sedges and grasses everywhere else, on a jittered grid
  const SEDGE = [[hex('#46622a'), hex('#8fae4c')], [hex('#4d6b2e'), hex('#9fb85a')], [hex('#536b3a'), hex('#8ca56a')], [hex('#5a6c2e'), hex('#b2b46a')]];
  for (let z = -186; z < -165.4; z += 0.68) for (let x = 76.5; x < 96; x += 0.68) {
    const px = x + rr(-0.22, 0.22), pz = z + rr(-0.22, 0.22);
    if (!free(px, pz, 0.1) || !clear(px, pz, 0.05)) continue;
    const t = SEDGE[Math.floor(noise3(px * 0.7, 3, pz * 0.7) * 3.99)];
    tuft(px, pz, rr(0.34, 0.6), 6, t[0], t[1], { spread: 2.4, width: 0.019 });
  }
  yield;

  // =================================================================================================== meshes
  const ggeo = new THREE.BufferGeometry();
  ggeo.setAttribute('position', new THREE.Float32BufferAttribute(GP, 3));
  ggeo.setAttribute('normal', new THREE.Float32BufferAttribute(GN, 3));
  ggeo.setAttribute('color', new THREE.Float32BufferAttribute(GC, 3));
  ggeo.setAttribute('aSurf', new THREE.Float32BufferAttribute(GS, 1));
  const ground = new THREE.Mesh(ggeo, groundMaterial(kit));
  ground.castShadow = true; ground.receiveShadow = true; ground.name = 'mammoth-garden-ground';
  group.add(ground);
  yield;
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.Float32BufferAttribute(PP, 3));
  pgeo.setAttribute('normal', new THREE.Float32BufferAttribute(PN, 3));
  pgeo.setAttribute('color', new THREE.Float32BufferAttribute(PC, 3));
  const plants = new THREE.Mesh(pgeo, plantMaterial(kit, THREE));
  plants.castShadow = true; plants.receiveShadow = true; plants.name = 'mammoth-garden-plants';
  group.add(plants);
  for (const m of [statue, ground, plants]) m.geometry.computeBoundingSphere();
  return { object: group };
}
