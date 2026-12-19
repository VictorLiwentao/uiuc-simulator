// Boneyard Creek's open channel between Wright Street and Mathews Avenue, modelled from reference photos: the water
// runs about 1.6 m below the lawns between terraces of stacked limestone slabs (thin, irregular courses, each slab
// standing a little proud of or behind its neighbours) with lawn shelves between the tiers; where the banks are tight
// the tiers close up into a stepped stone wall. Big flat limestone slabs cap the top edge. Each end stops at a stone
// headwall with the box culvert that carries the creek under the street, behind a black steel railing. The paths
// and the service drive that cross it ride on concrete footbridges with limestone corner piers and black picket
// railings. The channel outline itself comes from ../creek.js (the ground is cut away along it).
// Round 15: the module also builds the walled Urbana stretches east of Goodwin Avenue (eastChannels, below), whose
// ground cut comes from creek.js creekCuts.
// Three meshes: stone + lawn + concrete (vertex colours), black steel, water.
import { creekChannel, creekCuts } from '../creek.js';
import { ring as ringOf } from '../data.js';
import { waterMaterial } from '../ground.js';
import { raisedStrip } from '../surface.js';
import { U, fogify } from '../env.js';
import { GLSL_NOISE } from '../materials.js';

export const meta = { name: 'Boneyard Creek', osm: [], ground: true };

export function* build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group();
  const C = creekChannel(kit.world);
  const P = C ? C.pts : [], n = P.length, YW = C ? -C.depth : -2.3;
  let seed = 90210;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // ---------------------------------------------------------------- raw triangle buffers
  const buf = () => ({ p: [], nrm: [], c: [] });
  const ST = buf(), MT = buf(), WA = buf();
  // quad a-b-c-d (any winding); `out` is a direction the face should look towards
  const quad = (B, a, b, c, d, col, out) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l;
    let q = [a, b, c, d], cs = Array.isArray(col[0]) ? col : [col, col, col, col];
    if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) { q = [a, d, c, b]; cs = [cs[0], cs[3], cs[2], cs[1]]; nx = -nx; ny = -ny; nz = -nz; }
    for (const k of [0, 1, 2, 0, 2, 3]) { B.p.push(...q[k]); B.nrm.push(nx, ny, nz); B.c.push(...cs[k]); }
  };
  // an axis box from its centre, unit axes X (length) and Z (depth) in the ground plane, y0..y1; faces culled by `skip`
  const box = (B, cx, cz, ax, az, len, dep, y0, y1, col, skip = '') => {
    const hx = len / 2, hz = dep / 2, bx = -az, bz = ax;
    const P4 = (sx, sz, y) => [cx + ax * sx * hx + bx * sz * hz, y, cz + az * sx * hx + bz * sz * hz];
    const ctr = [cx, (y0 + y1) / 2, cz];
    const o = (p) => [p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2]];
    const f = (a, b, c, d, cl) => { const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]; quad(B, a, b, c, d, cl, o(m)); };
    const top = col, side = mul(col, 0.9);
    if (!skip.includes('t')) f(P4(-1, -1, y1), P4(1, -1, y1), P4(1, 1, y1), P4(-1, 1, y1), top);
    if (!skip.includes('b')) f(P4(-1, -1, y0), P4(1, -1, y0), P4(1, 1, y0), P4(-1, 1, y0), mul(col, 0.6));
    if (!skip.includes('f')) f(P4(-1, -1, y0), P4(1, -1, y0), P4(1, -1, y1), P4(-1, -1, y1), side);
    if (!skip.includes('k')) f(P4(-1, 1, y0), P4(1, 1, y0), P4(1, 1, y1), P4(-1, 1, y1), side);
    if (!skip.includes('l')) f(P4(-1, -1, y0), P4(-1, 1, y0), P4(-1, 1, y1), P4(-1, -1, y1), side);
    if (!skip.includes('r')) f(P4(1, -1, y0), P4(1, 1, y0), P4(1, 1, y1), P4(1, -1, y1), side);
  };

  const LIME = [hex('#c9c1ad'), hex('#b8b09c'), hex('#d4cdbb'), hex('#a9a18e'), hex('#bfb6a0'), hex('#9d968a')];
  const stoneCol = () => { const c = LIME[Math.floor(rnd() * LIME.length)]; return mul(c, 0.9 + rnd() * 0.16); };

  // ---------------------------------------------------------------- black steel railing (posts, rails, pickets)
  const STEEL = hex('#23262a');
  const railing = (x0, z0, x1, z1, y0 = 0, pickets = true, posts = true) => {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.3) return;
    const ax = (x1 - x0) / L, az = (z1 - z0) / L, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    box(MT, mx, mz, ax, az, L, 0.05, y0 + 1.0, y0 + 1.06, STEEL, 'b');
    box(MT, mx, mz, ax, az, L, 0.04, y0 + 0.14, y0 + 0.18, STEEL, 'lr');
    if (posts) { const np = Math.max(1, Math.round(L / 1.8)); for (let i = 0; i <= np; i++) { const t = i / np * L - L / 2; box(MT, mx + ax * t, mz + az * t, ax, az, 0.06, 0.06, y0, y0 + 1.0, STEEL, 'tb'); } }
    if (pickets) { const nk = Math.floor(L / 0.13); for (let i = 1; i < nk; i++) { const t = i / nk * L - L / 2; box(MT, mx + ax * t, mz + az * t, ax, az, 0.02, 0.02, y0 + 0.18, y0 + 1.0, STEEL, 'tb'); } }
    else box(MT, mx, mz, ax, az, L, 0.035, y0 + 0.55, y0 + 0.59, STEEL, 'lr');
  };
  yield;

  // ---------------------------------------------------------------- the Bardeen Quad stretch (when the map has it)
  if (C) {
  // ---------------------------------------------------------------- the channel profile
  // samples interpolated at a fractional index u; per side sg (+1 left of the flow, -1 right)
  const lerp = (a, b, t) => a + (b - a) * t;
  const S = (u) => { const i = Math.max(0, Math.min(n - 2, Math.floor(u))), t = Math.max(0, Math.min(1, u - i)), a = P[i], b = P[i + 1];
    const nx = lerp(a.nx, b.nx, t), nz = lerp(a.nz, b.nz, t), l = Math.hypot(nx, nz) || 1;
    return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), nx: nx / l, nz: nz / l, tx: nz / l, tz: -nx / l,
      wl: lerp(a.wl, b.wl, t), wr: lerp(a.wr, b.wr, t), bl: lerp(a.bl, b.bl, t), br: lerp(a.br, b.br, t) }; };
  // four tiers of stacked stone from the water up to the lawn; the tier tops are fixed levels
  const H = [0.8, 0.5, 0.5, 0.5], TOP = []; { let y = YW; for (const h of H) TOP.push(y += h); }
  const K = H.length, KT = K - 1;                              // walls 0..3, shelves 0..2 between them
  // slowly varying weights decide which shelves take the spare width (so lawn sits low in one place, high in another)
  const wave = (u, sg, k) => 0.5 + 0.5 * Math.sin(u * 0.045 * (1 + k * 0.37) + k * 2.1 + (sg > 0 ? 0 : 1.3)) * Math.cos(u * 0.017 + k);
  // offsets of the wall faces from the centreline, the shelf widths, and each shelf's level at its inner/outer edge
  const prof = (u, sg) => {
    const s = S(u), we = sg > 0 ? s.wl : s.wr, B = sg > 0 ? s.bl : s.br;
    const base = Math.min(0.42, B / KT), spare = Math.max(0, B - base * KT);
    const wt = [0, 1, 2].map(k => 0.15 + wave(u, sg, k) ** 2); const ws = wt[0] + wt[1] + wt[2];
    const w = wt.map(v => base + spare * v / ws);
    const f = [we]; for (const x of w) f.push(f[f.length - 1] + x);
    const lo = TOP.slice(0, KT), hi = lo.map((y, k) => y + Math.min(H[k + 1] * 0.6, Math.max(0, w[k] - 0.7) * 0.16));
    return { s, we, B, f, w, lo, hi };
  };
  const at = (s, sg, off, y) => [s.x + s.nx * sg * off, y, s.z + s.nz * sg * off];

  const GRASS = hex('#56762b'), GRASS2 = hex('#6c8a37'), LEDGE = hex('#b3ab97');

  // a wall of stacked slabs, its face at offset f(u) facing the channel, from yb to yt (both may vary with u)
  const slabWall = (sg, k, yb, yt) => {
    // courses: fixed absolute heights for the whole wall
    const rows = []; let y = yb;
    while (y < yt - 0.02) { let h = 0.11 + rnd() * 0.16; if (yt - (y + h) < 0.1) h = yt - y; rows.push([y, y + h]); y += h; }
    for (const [r0, r1] of rows) {
      let u = -rnd() * 2, prev = null;
      while (u < n - 1) {
        const L = 1.0 + rnd() * 2.4, u0 = Math.max(0, u), u1 = Math.min(n - 1, u + L);
        if (u1 - u0 > 0.05) {
          const prot = 0.02 + rnd() * 0.13, col = stoneCol();
          const a = prof(u0, sg), b = prof(u1, sg), fa = a.f[k] - prot, fb = b.f[k] - prot;
          const back = 0.04;
          // front face, shaded darker at the bottom (stacked slabs read by their shadow lines)
          const cb = mul(col, 0.58), ct = mul(col, 1.04);
          quad(ST, at(a.s, sg, fa, r0), at(b.s, sg, fb, r0), at(b.s, sg, fb, r1), at(a.s, sg, fa, r1), [cb, cb, ct, ct], [-a.s.nx * sg, 0, -a.s.nz * sg]);
          // top face back into the wall
          quad(ST, at(a.s, sg, fa, r1), at(b.s, sg, fb, r1), at(b.s, sg, b.f[k] + back, r1), at(a.s, sg, a.f[k] + back, r1), mul(col, 1.06), [0, 1, 0]);
          // the step to the previous slab: one end face where the faces do not line up
          if (prev && Math.abs(prev.prot - prot) > 0.015) {
            const s0 = a.s, out = prev.prot > prot ? [s0.tx, 0, s0.tz] : [-s0.tx, 0, -s0.tz];
            const lo = Math.min(prev.prot, prot), hi = Math.max(prev.prot, prot);
            quad(ST, at(s0, sg, a.f[k] - hi, r0), at(s0, sg, a.f[k] - lo, r0), at(s0, sg, a.f[k] - lo, r1), at(s0, sg, a.f[k] - hi, r1), mul(col, 0.8), out);
          }
          prev = { prot };
        }
        u += L;
      }
    }
  };
  // lawn (or a stone ledge where it is narrow) on the shelf between wall k and wall k+1
  const shelf = (sg, k) => {
    const tone = []; let g = rnd();
    for (let i = 0; i < n; i++) { g = Math.min(1, Math.max(0, g + (rnd() - 0.5) * 0.35)); const w = prof(i, sg).w[k]; tone.push(mix(LEDGE, mix(GRASS, GRASS2, g), Math.min(1, Math.max(0, (w - 0.7) / 0.6)))); }
    for (let i = 0; i + 1 < n; i++) {
      const a = prof(i, sg), b = prof(i + 1, sg), ca = tone[i], cb = tone[i + 1];
      quad(ST, at(a.s, sg, a.f[k] + 0.0, a.lo[k] - 0.025), at(b.s, sg, b.f[k] + 0.0, b.lo[k] - 0.025),
        at(b.s, sg, b.f[k + 1] + 0.02, b.hi[k]), at(a.s, sg, a.f[k + 1] + 0.02, a.hi[k]), [ca, cb, mul(cb, 0.8), mul(ca, 0.8)], [0, 1, 0]);
    }
  };
  for (const sg of [1, -1]) {
    // lower wall from just under the water to tier 1; middle wall from shelf 1 to tier 2; upper wall to the lawn
    for (let k = 0; k < K; k++) slabWall(sg, k, k ? TOP[k - 1] - 0.05 : YW - 0.12, TOP[k]);
    yield;
    for (let k = 0; k < KT; k++) shelf(sg, k);
    yield;
    // coping: big flat slabs along the top edge, lying over the lawn
    let u = 0;
    while (u < n - 1) {
      const L = 1.1 + rnd() * 1.1, u0 = u, u1 = Math.min(n - 1, u + L);
      if (u1 - u0 > 0.3) {
        const a = prof(u0, sg), b = prof(u1, sg), out = 0.38 + rnd() * 0.22, th = 0.07 + rnd() * 0.06, col = mul(stoneCol(), 1.04);
        const fa = a.f[KT] - 0.12, fb = b.f[KT] - 0.12;
        const A0 = at(a.s, sg, fa, th), B0 = at(b.s, sg, fb, th), B1 = at(b.s, sg, b.f[KT] + out, th), A1 = at(a.s, sg, a.f[KT] + out, th);
        quad(ST, A0, B0, B1, A1, col, [0, 1, 0]);
        quad(ST, at(a.s, sg, fa, -0.06), at(b.s, sg, fb, -0.06), B0, A0, mul(col, 0.82), [-a.s.nx * sg, 0, -a.s.nz * sg]);
        quad(ST, at(a.s, sg, a.f[KT] + out, -0.02), at(b.s, sg, b.f[KT] + out, -0.02), B1, A1, mul(col, 0.85), [a.s.nx * sg, 0, a.s.nz * sg]);
        quad(ST, at(a.s, sg, fa, -0.06), at(a.s, sg, a.f[KT] + out, -0.02), A1, A0, mul(col, 0.8), [-a.s.tx, 0, -a.s.tz]);
        quad(ST, at(b.s, sg, fb, -0.06), at(b.s, sg, b.f[KT] + out, -0.02), B1, B0, mul(col, 0.8), [b.s.tx, 0, b.s.tz]);
      }
      u += L + 0.03 + rnd() * 0.05;
    }
    yield;
    // shrubs and tufts of prairie grass on the wider shelves
    for (let i = 2; i < n - 2; i += 2) {
      const p = prof(i + rnd(), sg);
      for (let k = 0; k < KT; k++) {
        if (p.w[k] < 1.0 || rnd() > 0.45) continue;
        const off = p.f[k] + 0.25 + rnd() * 0.5, y = lerp(p.lo[k], p.hi[k], (off - p.f[k]) / p.w[k]);
        // a tuft of grass blades (both faces), green at the root, straw at the tips
        const q = at(p.s, sg, off, y), nb = 6 + Math.floor(rnd() * 5), hgt = 0.45 + rnd() * 0.5;
        const root = mix(hex('#3a5522'), hex('#4f6c2a'), rnd()), tip = mix(hex('#8d9450'), hex('#b3a76a'), rnd());
        for (let j = 0; j < nb; j++) {
          const a = rnd() * Math.PI * 2, lean = 0.12 + rnd() * 0.3, h = hgt * (0.6 + rnd() * 0.5), bw = 0.035;
          const ox = Math.cos(a) * 0.06, oz = Math.sin(a) * 0.06, px = -Math.sin(a) * bw, pz = Math.cos(a) * bw;
          const A = [q[0] + ox - px, q[1], q[2] + oz - pz], Bv = [q[0] + ox + px, q[1], q[2] + oz + pz], T = [q[0] + ox + Math.cos(a) * lean, q[1] + h, q[2] + oz + Math.sin(a) * lean];
          for (const [u1, u2] of [[A, Bv], [Bv, A]]) { ST.p.push(...u1, ...u2, ...T); for (let v = 0; v < 3; v++) ST.nrm.push(0, 1, 0); ST.c.push(...root, ...root, ...tip); }
        }
      }
    }
    yield;
  }
  // water, tucked under the lower walls
  for (let i = 0; i + 1 < n; i++) {
    const a = S(i), b = S(i + 1), w = [0, 0, 0];
    quad(WA, at(a, 1, a.wl + 0.05, YW), at(b, 1, b.wl + 0.05, YW), at(b, -1, b.wr + 0.05, YW), at(a, -1, a.wr + 0.05, YW), w, [0, 1, 0]);
  }
  yield;

  // ---------------------------------------------------------------- headwalls with the culverts at both ends
  for (const end of [0, n - 1]) {
    const s = S(end), dir = end === 0 ? 1 : -1;            // faces down the channel
    const L = s.wl + s.bl + 0.7, R = s.wr + s.br + 0.7;
    const cw = Math.min(3.6, (s.wl + s.wr) * 0.8), ch = 1.25;
    const fx = s.tx * dir, fz = s.tz * dir;
    // stacked courses across the full width, leaving the culvert mouth
    let y = YW - 0.4;
    while (y < 0.05) {
      let h = 0.16 + rnd() * 0.14; if (0.08 - (y + h) < 0.08) h = 0.08 - y;
      let o = -R;
      while (o < L) {
        const len = Math.min(L - o, 0.8 + rnd() * 1.6), o1 = o + len, col = stoneCol(), prot = rnd() * 0.06;
        const inMouth = y < YW - 0.4 + ch + 0.35 && o1 > -cw / 2 && o < cw / 2;
        const segs = inMouth ? [[o, Math.min(o1, -cw / 2)], [Math.max(o, cw / 2), o1]] : [[o, o1]];
        for (const [p0, p1] of segs) if (p1 - p0 > 0.05) {
          const m = (p0 + p1) / 2, cx = s.x + s.nx * m + fx * (0.25 + prot), cz = s.z + s.nz * m + fz * (0.25 + prot);
          box(ST, cx, cz, s.nx, s.nz, p1 - p0, 0.5, y, y + h, col, 'b');
        }
        o = o1;
      }
      y += h;
    }
    // concrete box culvert: a lintel over the mouth and a dark barrel behind it
    const lc = hex('#a9a69e'), dark = hex('#15171a');
    box(ST, s.x + fx * 0.32, s.z + fz * 0.32, s.nx, s.nz, cw + 0.5, 0.4, YW - 0.4 + ch, YW - 0.4 + ch + 0.35, lc);
    // the barrel, seen from the mouth: back, sides and soffit all face the channel
    const yb0 = YW - 0.45, yb1 = YW - 0.4 + ch, d0 = 0.05, d1 = -1.6;
    const Q = (o, d, yy) => [s.x + s.nx * o + fx * d, yy, s.z + s.nz * o + fz * d];
    quad(ST, Q(-cw / 2, d1, yb0), Q(cw / 2, d1, yb0), Q(cw / 2, d1, yb1), Q(-cw / 2, d1, yb1), mul(dark, 0.6), [fx, 0, fz]);
    quad(ST, Q(-cw / 2, d0, yb1), Q(cw / 2, d0, yb1), Q(cw / 2, d1, yb1), Q(-cw / 2, d1, yb1), dark, [0, -1, 0]);
    for (const sd of [-1, 1]) quad(ST, Q(sd * cw / 2, d0, yb0), Q(sd * cw / 2, d1, yb0), Q(sd * cw / 2, d1, yb1), Q(sd * cw / 2, d0, yb1), [lc.map(v => v * 0.35), dark, dark, lc.map(v => v * 0.35)], [-s.nx * sd, 0, -s.nz * sd]);
    // railing along the top of the headwall
    const r0 = [s.x - s.nx * (R - 0.4) + fx * 0.15, s.z - s.nz * (R - 0.4) + fz * 0.15], r1 = [s.x + s.nx * (L - 0.4) + fx * 0.15, s.z + s.nz * (L - 0.4) + fz * 0.15];
    railing(r0[0], r0[1], r1[0], r1[1], 0.08, false);
  }
  yield;

  // ---------------------------------------------------------------- footbridges and the service drive bridge
  const CONC = hex('#bcb8ae');
  for (const b of C.bridges) {
    const p = P[b.i], dn = b.ax * p.nx + b.az * p.nz; if (Math.abs(dn) < 0.3) continue;
    let t0 = -p.wr - p.br, t1 = p.wl + p.bl; t0 /= dn; t1 /= dn; if (t0 > t1) [t0, t1] = [t1, t0];
    t0 -= 1.5; t1 += 1.5;
    const tc = (t0 + t1) / 2, len = t1 - t0, cx = b.x + b.ax * tc, cz = b.z + b.az * tc, W = b.w;
    const ex = -b.az, ez = b.ax;
    box(ST, cx, cz, b.ax, b.az, len, W, -0.42, 0.09, CONC);                                         // deck
    raisedStrip(cx - b.ax * len / 2, cz - b.az * len / 2, cx + b.ax * len / 2, cz + b.az * len / 2, W / 2 - 0.2, 0.09);   // ride on it
    for (const se of [-1, 1]) {
      const kx = cx + ex * se * (W / 2 - 0.07), kz = cz + ez * se * (W / 2 - 0.07);
      box(ST, kx, kz, b.ax, b.az, len - 0.1, 0.3, -0.14, 0.17, mul(CONC, 0.94), 'b');                  // curb + fascia
      const ox = ex * se * (W / 2 - 0.07), oz = ez * se * (W / 2 - 0.07);
      for (const tt of [t0 + 0.55, t1 - 0.55]) {
        const px = b.x + b.ax * tt + ox, pz = b.z + b.az * tt + oz, col = stoneCol();
        box(ST, px, pz, b.ax, b.az, 0.55, 0.55, 0.0, 1.1, col, 'b');                                   // limestone pier
        box(ST, px, pz, b.ax, b.az, 0.68, 0.68, 1.1, 1.22, mul(col, 1.05), 'b');                     // cap
        kit.collideBox(px, pz, 0.6, 0.6, Math.atan2(b.az, b.ax), 1.2);
      }
      const a0 = t0 + 0.83, a1 = t1 - 0.83;
      railing(b.x + b.ax * a0 + ox, b.z + b.az * a0 + oz, b.x + b.ax * a1 + ox, b.z + b.az * a1 + oz, 0.17);
    }
    yield;
  }
  // where the banks are tight (by the bridges) the top wall is a sheer 1.6 m drop: rail it
  for (const sg of [1, -1]) {
    let run = null;
    for (let i = 0; i <= n; i++) {
      const tight = i < n && (sg > 0 ? P[i].bl : P[i].br) < 1.5 && !C.bridges.some(b => Math.abs(i - b.i) * 1.0 < b.w / 2 + 1.6);
      if (tight && run === null) run = i;
      if ((!tight || i === n) && run !== null) {
        const i1 = i - 1;
        if (i1 - run >= 2) for (let k = run; k < i1; k += 3) {
          const a = prof(k, sg), c = prof(Math.min(i1, k + 3), sg);
          const A = at(a.s, sg, a.f[KT] + 0.18, 0), B = at(c.s, sg, c.f[KT] + 0.18, 0);
          railing(A[0], A[2], B[0], B[2], 0.06, false, k === run || k + 3 >= i1);
        }
        run = null;
      }
    }
    yield;
  }

  }   // the Bardeen Quad stretch
  yield;

  // ---------------------------------------------------------------- the walled stretches east of Goodwin
  yield* eastChannels(kit, { ST, MT, WA, quad, box, railing, hex, mul, mix, rnd, stoneCol });
  yield;

  // ---------------------------------------------------------------- meshes
  const mk = (B, mat, cast = true) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.nrm, 3));
    if (mat.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; group.add(m); return m;
  };
  mk(ST, creekMaterial(THREE));
  mk(MT, kit.material({ kind: 5, color: '#ffffff', vertexColors: true, rough: 0.5, metal: 0.55 }));
  const wm = mk(WA, waterMaterial(), false); wm.name = 'creek-water';
  if (C) kit.collideWater(C.outline);
  return { object: group };
}

// The Urbana stretches east of Goodwin Avenue (round 15): between Loomis Laboratory and the Materials Research Lab,
// behind Daniels Hall and on to Lincoln Avenue the creek runs in a walled channel about two metres below the lawns
// (the satellite view shows a narrow dark cut with a pale concrete edge; the campus design notes describe the creek's
// steep edges reinforced by rockery, concrete and steel; no close ground photo was found, so the details are
// inferred): board-formed concrete walls, slightly battered, stained dark near the bottom, under a jointed concrete
// coping; a concrete invert dipping to a shallow low-flow stream in the middle; limestone riprap piled along the
// foot of each wall; a concrete headwall with the box culvert at each end; a black steel railing along both tops,
// and a concrete footbridge where a walk crosses. All in the module's three shared meshes (no new draw calls).
// (a generator, like the build: it pauses between the parts of each cut)
function* eastChannels(kit, { ST, MT, WA, quad, box, railing, hex, mul, mix, rnd, stoneCol }) {
  const cuts = creekCuts(kit.world); if (!cuts.length) return;
  const CONC = hex('#a09c92'), CONC2 = hex('#8e8a80'), STAIN = hex('#57544a'), ALGAE = hex('#3f4630'), INV = hex('#7d796f'), SILT = hex('#5f5745'), RUB = [hex('#8a8476'), hex('#7a7466'), hex('#9a9282'), hex('#6e6a60')];
  const CAP = 0.14, OVER = 0.08, BACK = 0.34;     // coping height, overhang over the wall face, reach onto the lawn
  for (const c of cuts) {
    const P = c.pts, n = P.length, YF = -c.depth;
    const at = (p, sg, o, y) => [p.x + p.nx * sg * o, y, p.z + p.nz * sg * o];
    const W = (p, sg) => (sg > 0 ? p.wl : p.wr);
    // walks that cross: a footbridge each (the map's path runs over the water, so collision already lets it pass)
    const bridges = [];
    for (const r of kit.world.roads) {
      const R = ringOf(r[2]); if (!R.some(q => q[0] > P[0].x - 20 && q[0] < P[n - 1].x + 20 && Math.abs(q[1] - P[0].z) < 40)) continue;
      for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i + 1 < n; i++) {
        const a = R[k], b = R[k + 1], p = P[i], q = P[i + 1];
        const d = (b[0] - a[0]) * (q.z - p.z) - (b[1] - a[1]) * (q.x - p.x); if (Math.abs(d) < 1e-9) continue;
        const t = ((p.x - a[0]) * (q.z - p.z) - (p.z - a[1]) * (q.x - p.x)) / d, u = ((p.x - a[0]) * (b[1] - a[1]) - (p.z - a[1]) * (b[0] - a[0])) / d;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        bridges.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ax: (b[0] - a[0]) / L, az: (b[1] - a[1]) / L, w: Math.max(2.4, r[1] / 10 + 1.0), i });
      }
    }
    yield;
    const nearBridge = (x, z, m) => bridges.some(b => Math.hypot(x - b.x, z - b.z) < b.w / 2 + m);
    for (const sg of [1, -1]) {
      // ---- the wall: a quad per metre, battered 0.2 m over its height; pale above, stained toward the invert
      for (let i = 0; i + 1 < n; i++) {
        const a = P[i], b = P[i + 1], ea = W(a, sg), eb = W(b, sg), out = [-a.nx * sg, 0, -a.nz * sg];
        const ys = [-0.06, -0.6, YF + 0.8, YF + 0.25, YF];
        const cs = [CONC, mix(CONC2, STAIN, 0.15), mix(CONC2, STAIN, 0.55), mix(STAIN, ALGAE, 0.5), ALGAE];
        const off = (e, y) => e - 0.2 * (-y / c.depth);
        const tone = 0.93 + 0.12 * (((i * 7) % 5) / 4);      // board-formed panels a shade apart
        for (let k = 0; k + 1 < ys.length; k++) {
          const y0 = ys[k + 1], y1 = ys[k];
          quad(ST, at(a, sg, off(ea, y0), y0), at(b, sg, off(eb, y0), y0), at(b, sg, off(eb, y1), y1), at(a, sg, off(ea, y1), y1),
            [mul(cs[k + 1], tone), mul(cs[k + 1], tone), mul(cs[k], tone), mul(cs[k], tone)], out);
        }
        // a dark form-tie joint every 3 m
        if (i % 3 === 0) { const j = at(a, sg, ea - 0.004, 0); const j2 = at(a, sg, off(ea, YF) - 0.004, YF);
          const tx = a.tx * 0.03, tz = a.tz * 0.03;
          quad(ST, [j2[0] - tx, YF, j2[2] - tz], [j2[0] + tx, YF, j2[2] + tz], [j[0] + tx, -0.06, j[2] + tz], [j[0] - tx, -0.06, j[2] - tz], mul(STAIN, 0.8), out); }
      }
      // ---- the invert: a level shelf at the wall foot, then down to the low-flow stream in the middle
      for (let i = 0; i + 1 < n; i++) {
        const a = P[i], b = P[i + 1], fa = W(a, sg) - 0.2, fb = W(b, sg) - 0.2, ma = Math.min(a.wl, a.wr) * 0.55, mb = Math.min(b.wl, b.wr) * 0.55;
        const sil = mix(INV, SILT, 0.3 + 0.4 * ((i * 13) % 7) / 6);
        quad(ST, at(a, sg, fa + 0.02, YF), at(b, sg, fb + 0.02, YF), at(b, sg, mb, YF - 0.02), at(a, sg, ma, YF - 0.02), [INV, INV, sil, sil], [0, 1, 0]);
        quad(ST, at(a, sg, ma, YF - 0.02), at(b, sg, mb, YF - 0.02), at(b, sg, 0, YF - 0.2), at(a, sg, 0, YF - 0.2), mul(SILT, 0.7), [0, 1, 0]);
      }
      // ---- riprap: broken limestone heaped against the foot of the wall (a ragged mound), a few loose blocks on it
      const tops = P.map(() => YF + 0.28 + rnd() * 0.3), feet = P.map(() => 0.75 + rnd() * 0.35), rc = P.map(() => mul(RUB[Math.floor(rnd() * RUB.length)], 0.85 + rnd() * 0.2));
      for (let i = 0; i + 1 < n; i++) {
        const a = P[i], b = P[i + 1], ea = W(a, sg) - 0.2 + 0.03 * ((YF - tops[i]) / c.depth), eb = W(b, sg) - 0.2 + 0.03 * ((YF - tops[i + 1]) / c.depth);
        const mA = at(a, sg, ea - feet[i] * 0.45, YF + (tops[i] - YF) * 0.45 + 0.04), mB = at(b, sg, eb - feet[i + 1] * 0.45, YF + (tops[i + 1] - YF) * 0.45 + 0.04);
        quad(ST, at(a, sg, ea - 0.01, tops[i]), at(b, sg, eb - 0.01, tops[i + 1]), mB, mA, [mul(rc[i], 0.9), mul(rc[i + 1], 0.9), rc[i + 1], rc[i]], [-a.nx * sg, 1, -a.nz * sg]);
        quad(ST, mA, mB, at(b, sg, eb - feet[i + 1], YF - 0.03), at(a, sg, ea - feet[i], YF - 0.03), [rc[i], rc[i + 1], mul(rc[i + 1], 0.7), mul(rc[i], 0.7)], [-a.nx * sg, 1, -a.nz * sg]);
      }
      for (let i = 0; i < n - 1; i++) {
        if (rnd() > 0.55) continue;
        const u = i + rnd(), j = Math.min(n - 2, Math.floor(u)), t = u - j, a = P[j], b = P[j + 1];
        const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: a.nx, nz: a.nz };
        const e = W(a, sg) - 0.2, o = e - 0.5 - rnd() * 0.6, q = at(p, sg, o, 0);
        const L = 0.3 + rnd() * 0.35, D = 0.25 + rnd() * 0.3, h = 0.12 + rnd() * 0.18, ang = rnd() * Math.PI;
        box(ST, q[0], q[2], Math.cos(ang), Math.sin(ang), L, D, YF - 0.08, YF + h, mul(RUB[Math.floor(rnd() * RUB.length)], 0.9), 'b');
      }
      // ---- the coping: jointed concrete slabs, 3 m long
      for (let i = 0; i + 1 < n; i += 3) {
        const j = Math.min(n - 1, i + 3), a = P[i], b = P[j], ea = W(a, sg), eb = W(b, sg), col = mul(CONC, 1.02 + 0.06 * rnd());
        const sh = 0.015;                                   // a hairline joint between slabs
        const A = (o, y, e) => at(a, sg, e + o, y), B = (o, y, e) => at(b, sg, e + o, y);
        const ta = [a.tx * sh, a.tz * sh];
        const a0 = A(-OVER, CAP, ea), a1 = A(BACK, CAP, ea), b0 = B(-OVER, CAP, eb), b1 = B(BACK, CAP, eb);
        const sft = (v, s) => [v[0] + ta[0] * s, v[1], v[2] + ta[1] * s];
        quad(ST, sft(a0, 1), sft(b0, -1), sft(b1, -1), sft(a1, 1), col, [0, 1, 0]);
        quad(ST, sft(A(-OVER, -0.1, ea), 1), sft(B(-OVER, -0.1, eb), -1), sft(b0, -1), sft(a0, 1), mul(col, 0.86), [-a.nx * sg, 0, -a.nz * sg]);
        quad(ST, sft(A(BACK, -0.03, ea), 1), sft(B(BACK, -0.03, eb), -1), sft(b1, -1), sft(a1, 1), mul(col, 0.88), [a.nx * sg, 0, a.nz * sg]);
      }
      // ---- the railing along the top, broken at the footbridges
      for (let i = 0; i + 1 < n; i += 3) {
        const j = Math.min(n - 1, i + 3), a = P[i], b = P[j];
        const A = at(a, sg, W(a, sg) + 0.12, 0), B = at(b, sg, W(b, sg) + 0.12, 0);
        if (nearBridge(A[0], A[2], 0.4) || nearBridge(B[0], B[2], 0.4)) continue;
        railing(A[0], A[2], B[0], B[2], CAP, false);
      }
      yield;
    }
    // ---- the low-flow stream
    for (let i = 0; i + 1 < n; i++) {
      const a = P[i], b = P[i + 1], ha = Math.min(a.wl, a.wr) * 0.55 * 0.64, hb = Math.min(b.wl, b.wr) * 0.55 * 0.64;   // tucked under the invert's slope
      quad(WA, at(a, 1, ha, YF - 0.09), at(b, 1, hb, YF - 0.09), at(b, -1, hb, YF - 0.09), at(a, -1, ha, YF - 0.09), [0, 0, 0], [0, 1, 0]);
    }
    yield;
    // ---- headwalls with the box culvert at both ends
    for (const end of [0, n - 1]) {
      const p = P[end], dir = end === 0 ? 1 : -1, fx = p.tx * dir, fz = p.tz * dir;
      const L = p.wl + BACK, R = p.wr + BACK, cw = Math.min(3.2, (p.wl + p.wr) * 0.62), ch = 1.2;
      const Q = (o, d, y) => [p.x + p.nx * o + fx * d, y, p.z + p.nz * o + fz * d];
      // the wall face, either side of the mouth and over it
      const face = (o0, o1, y0, y1, col) => quad(ST, Q(o0, 0, y0), Q(o1, 0, y0), Q(o1, 0, y1), Q(o0, 0, y1), [mul(col, 0.8), mul(col, 0.8), col, col], [fx, 0, fz]);
      face(-R, -cw / 2, YF - 0.2, 0, CONC2); face(cw / 2, L, YF - 0.2, 0, CONC2); face(-cw / 2, cw / 2, YF + ch, 0, CONC2);
      // the coping across the top, and its railing
      quad(ST, Q(-R, -0.05, CAP), Q(L, -0.05, CAP), Q(L, 0.4, CAP), Q(-R, 0.4, CAP), mul(CONC, 1.04), [0, 1, 0]);
      quad(ST, Q(-R, 0.4, -0.1), Q(L, 0.4, -0.1), Q(L, 0.4, CAP), Q(-R, 0.4, CAP), mul(CONC, 0.88), [fx, 0, fz]);
      const r0 = Q(-R + 0.3, 0.15, 0), r1 = Q(L - 0.3, 0.15, 0);
      railing(r0[0], r0[2], r1[0], r1[2], CAP, false);
      // the barrel, seen from the mouth
      const dark = hex('#141618'), d1 = -2.2;
      quad(ST, Q(-cw / 2, d1, YF - 0.2), Q(cw / 2, d1, YF - 0.2), Q(cw / 2, d1, YF + ch), Q(-cw / 2, d1, YF + ch), mul(dark, 0.5), [fx, 0, fz]);
      quad(ST, Q(-cw / 2, 0, YF + ch), Q(cw / 2, 0, YF + ch), Q(cw / 2, d1, YF + ch), Q(-cw / 2, d1, YF + ch), dark, [0, -1, 0]);
      for (const sd of [-1, 1]) quad(ST, Q(sd * cw / 2, 0, YF - 0.2), Q(sd * cw / 2, d1, YF - 0.2), Q(sd * cw / 2, d1, YF + ch), Q(sd * cw / 2, 0, YF + ch), [mul(CONC2, 0.4), dark, dark, mul(CONC2, 0.4)], [-p.nx * sd, 0, -p.nz * sd]);
      quad(ST, Q(-cw / 2, 0, YF - 0.2), Q(cw / 2, 0, YF - 0.2), Q(cw / 2, d1, YF - 0.2), Q(-cw / 2, d1, YF - 0.2), mul(dark, 1.4), [0, 1, 0]);
    }
    yield;
    // ---- footbridges: a concrete deck on the copings, kerbs and black railings
    for (const b of bridges) {
      const p = P[b.i], dn = b.ax * p.nx + b.az * p.nz; if (Math.abs(dn) < 0.3) continue;
      let t0 = -(p.wr + BACK) / dn, t1 = (p.wl + BACK) / dn; if (t0 > t1) [t0, t1] = [t1, t0];
      t0 -= 0.6; t1 += 0.6;
      const tc = (t0 + t1) / 2, len = t1 - t0, cx = b.x + b.ax * tc, cz = b.z + b.az * tc, Wd = b.w, ex = -b.az, ez = b.ax;
      box(ST, cx, cz, b.ax, b.az, len, Wd, -0.38, 0.17, CONC);
      raisedStrip(cx - b.ax * len / 2, cz - b.az * len / 2, cx + b.ax * len / 2, cz + b.az * len / 2, Wd / 2 - 0.2, 0.17);
      for (const se of [-1, 1]) {
        const ox = ex * se * (Wd / 2 - 0.06), oz = ez * se * (Wd / 2 - 0.06);
        box(ST, cx + ox, cz + oz, b.ax, b.az, len, 0.22, 0.17, 0.3, mul(CONC, 0.95), 'b');
        railing(cx + ox - b.ax * (len / 2 - 0.2), cz + oz - b.az * (len / 2 - 0.2), cx + ox + b.ax * (len / 2 - 0.2), cz + oz + b.az * (len / 2 - 0.2), 0.3);
      }
      yield;
    }
  }
}

// stone, lawn and concrete in one vertex-coloured material, mottled in world space: fine blades of tone on the lawn,
// weathering and speckle on the limestone
function creekMaterial(THREE) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0, vertexColors: true });
  fogify(m, (shader) => {
    shader.uniforms.uNoise = U.uNoise;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vCW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; varying vec3 vCW;
        ${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 dc = diffuseColor.rgb;
        float green = smoothstep(0.02, 0.1, dc.g - max(dc.r, dc.b));
        vec2 q = vCW.xz + vCW.y * vec2(2.3, 1.7);
        float big = fbm3(q * 0.35), fine = nzs(q * 9.0), mid = nzs(q * 2.2 + 13.0);
        vec3 lawn = dc * (0.7 + 0.5 * big) * (0.8 + 0.36 * fine);
        lawn = mix(lawn, lawn * vec3(1.1, 1.04, 0.82), smoothstep(0.55, 0.85, mid) * 0.5);
        vec3 stone = dc * (0.86 + 0.2 * fbm3(q * 1.6)) * (0.93 + 0.12 * fine);
        stone = mix(stone, stone * vec3(0.78, 0.8, 0.74), smoothstep(0.6, 0.9, fbm3(q * 0.6 + 7.0)) * 0.6);
        diffuseColor.rgb = mix(stone, lawn, green);`);
  });
  return m;
}
