// Helpers for campus-fill-south.js (not a landmark itself; never listed in index.js MODULES).
// Built on hall-kit's five vertex-tinted buckets (BR brick, TR trim/stone/concrete, GL glass, MT metal/white frames,
// RF roofing) plus one more of its own: GH, the translucent glazing of the greenhouses.
import { clearPosts } from './door-kit.js';
import { fogify } from '../env.js';

export function makeParts(kit, H) {
  const { THREE } = kit;
  const V2 = THREE.Vector2;
  const { BR, TR, GL, MT, RF } = H;
  const GH = { g: [], t: {}, col: '#e3ece7' };
  const rnd = H.mkRnd(97);
  const C = {
    brick: '#7d3a2c', brickG: '#84412f', brickD: '#6a3427', buff: '#c8b48e', lime: '#d8ccb2', white: '#efede6', whiteS: '#d9d6cd',
    slate: '#5b6165', seam: '#8f9599', seamL: '#a9aeb1', glass: '#1d262b', glassT: '#24343f', conc: '#c4beb3', paveL: '#cdc8bd',
    frame: '#f1f2ee', dark: '#2f3336', roof: '#6f7274',
  };

  // ---------------------------------------------------------------- generic bits
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // a band round a ring (water table, belt course, frieze), 'out' proud of the wall, hollow inside
  const band = (M, c, ring, y0, y1, out = 0.06) => H.ext(M, c, kit.offset(ring, out), y0, y1, [kit.offset(ring, -0.25)]);
  // a strip of width w lying on a plane (normal n) from point a to b, a hair proud of it (frames, rafters, seams)
  function strip(M, c, a, b, w, n, lift = 0.03) {
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    let s = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    const l = Math.hypot(...s) || 1; s = s.map(v => v / l * w / 2);
    const o = n.map(v => v * lift / (Math.hypot(...n) || 1));
    const P = (p, k) => [p[0] + s[0] * k + o[0], p[1] + s[1] * k + o[1], p[2] + s[2] * k + o[2]];
    H.quad(M, c, P(a, -1), P(b, -1), P(b, 1), P(a, 1), n);
  }
  // a glazing bar on a pane one sees through: a strip on its outside and one on its inside
  const bar = (M, c, a, b, w, n) => { strip(M, c, a, b, w, n, 0.012); strip(M, c, a, b, w, [-n[0], -n[1], -n[2]], 0.012); };   // (close together, or one shows beside the other)
  // a flat disc (oculus glass / plaque) on frame F
  function disc(M, c, F, u, y, r, dep, seg = 10) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      H.tri(M, c, F.P(u, y, dep), F.P(u + Math.cos(a0) * r, y + Math.sin(a0) * r, dep), F.P(u + Math.cos(a1) * r, y + Math.sin(a1) * r, dep), F.n);
    }
  }
  // a wall with polygon openings (arches, oculi): holes [{ pts: [[u, y]...], D, g (glass colour or null), rc, rM }]
  function pwall(M, c, F, u0, u1, y0, y1, holes = [], dep = 0) {
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path(h.pts.map(([u, y]) => new V2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(F.m); H.add(M, g, c);
    for (const h of holes) {
      const D = h.D ?? 0.22, n = h.pts.length; let cu = 0, cy = 0; for (const [u, y] of h.pts) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = h.pts[i], b = h.pts[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        H.quad(h.rM || M, h.rc || c, F.P(a[0], a[1], dep), F.P(b[0], b[1], dep), F.P(b[0], b[1], dep + D), F.P(a[0], a[1], dep + D), [F.d[0] * (cu - mu), cy - my, F.d[2] * (cu - mu)]);
      }
      if (h.g !== null) { const gg = new THREE.ShapeGeometry(new THREE.Shape(h.pts.map(([u, y]) => new V2(u, y)))); gg.translate(0, 0, -(dep + D)); gg.applyMatrix4(F.m); H.add(GL, gg, h.g || C.glass); }
    }
  }
  // arch outlines: round (semicircle on the springing line ys) or pointed (Tudor: radius k * w)
  function archPts(u, w, y0, ys, kind = 'round', k = 0.8, seg = 8) {
    const a = u - w / 2, b = u + w / 2, p = [[a, y0], [b, y0], [b, ys]];
    if (kind === 'round') { for (let i = 1; i < seg; i++) { const t = i / seg * Math.PI; p.push([u + Math.cos(t) * w / 2, ys + Math.sin(t) * w / 2]); } }
    else {
      const r = k * w, cR = b - r, cL = a + r, tA = Math.acos((u - cR) / r), hs = seg / 2;   // each side's arc is centred toward the other side
      for (let i = 1; i <= hs; i++) { const t = i / hs * tA; p.push([cR + Math.cos(t) * r, ys + Math.sin(t) * r]); }
      for (let i = hs - 1; i >= 1; i--) { const t = Math.PI - i / hs * tA; p.push([cL + Math.cos(t) * r, ys + Math.sin(t) * r]); }
    }
    p.push([a, ys]); return p;
  }
  // walk / apron decal (axis-aligned) at y
  const walk = (x0, x1, z0, z1, c = C.paveL, y = 0.04) => H.hpave(TR, c, Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y);
  // a walk of width w from a to b (any direction), flat at y
  function walkAB(a, b, w = 2.2, c = C.paveL, y = 0.04) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, sx = -dz / L * w / 2, sz = dx / L * w / 2;
    H.quad(TR, c, [a[0] - sx, y, a[1] - sz], [b[0] - sx, y, b[1] - sz], [b[0] + sx, y, b[1] + sz], [a[0] + sx, y, a[1] + sz], [0, 1, 0]);
  }
  // the outward frame of the ring edge nearest a point
  function edgeAt(ring, x, z) {
    let best = null, bd = 1e9;
    for (const e of H.ringFrames(ring)) {
      const P0 = e.F.P(0, 0), u = (x - P0[0]) * e.F.d[0] + (z - P0[2]) * e.F.d[2], off = Math.abs((x - P0[0]) * e.F.n[0] + (z - P0[2]) * e.F.n[2]);
      const d = off + Math.max(0, -u, u - e.L);
      if (d < bd) { bd = d; best = { ...e, u }; }
    }
    return best;
  }
  // a row of foundation shrubs along frame F from u0 to u1, 'out' metres in front of the face
  function shrubRow(F, u0, u1, out = 1.2, step = 2.2, h = 1.0, tint = [0.85, 0.95, 0.85]) {
    for (let u = u0; u <= u1 + 0.01; u += step) { const p = F.P(u, 0, -out); kit.shrub(p[0], 0, p[2], h * (0.85 + rnd() * 0.3), h * 1.4, tint); }
  }

  // ---------------------------------------------------------------- greenhouse range
  // a glass range over x0..x1, z0..z1: concrete knee wall (its top reads as the benches), glass walls and a glass
  // gable roof on white aluminium bars, a ridge vent, exhaust fans on one end, benches of plants inside
  function ghRange(x0, x1, z0, z1, o = {}) {
    const alongX = o.alongX ?? (x1 - x0 >= z1 - z0);
    const knee = o.knee ?? 0.8, eave = o.eave ?? 3.4, W = alongX ? z1 - z0 : x1 - x0, L = alongX ? x1 - x0 : z1 - z0;
    const vm = W / 2, rise = o.rise ?? Math.min(2.6, W * 0.27), yt = eave + rise;
    const fr = o.frame || C.frame, gc = o.glass || '#e5eee9', gr = o.roofGlass || gc;
    const P = alongX ? (s, v, y) => [x0 + s, y, z0 + v] : (s, v, y) => [x0 + v, y, z0 + s];
    const nA = alongX ? [0, 0, -1] : [-1, 0, 0], nB = alongX ? [0, 0, 1] : [1, 0, 0], sA = alongX ? [-1, 0, 0] : [0, 0, -1], sB = sA.map(v => -v);
    const kA = rise / vm, rnA = [nA[0] * kA, 1, nA[2] * kA], rnB = [nB[0] * kA, 1, nB[2] * kA];
    H.bx(TR, o.kneeC || '#bfb9ad', x0, x1, 0, knee, z0, z1);
    // glazing
    H.quad(GH, gc, P(0, 0, knee), P(L, 0, knee), P(L, 0, eave), P(0, 0, eave), nA);
    H.quad(GH, gc, P(0, W, knee), P(L, W, knee), P(L, W, eave), P(0, W, eave), nB);
    H.quad(GH, gr, P(0, 0, eave), P(L, 0, eave), P(L, vm, yt), P(0, vm, yt), rnA);
    H.quad(GH, gr, P(0, W, eave), P(L, W, eave), P(L, vm, yt), P(0, vm, yt), rnB);
    for (const [s, n] of [[0, sA], [L, sB]]) {
      if (o.closeEnd && ((o.closeEnd < 0 && s === 0) || (o.closeEnd > 0 && s === L))) continue;
      H.quad(GH, gc, P(s, 0, knee), P(s, W, knee), P(s, W, eave), P(s, 0, eave), n);
      H.tri(GH, gc, P(s, 0, eave), P(s, W, eave), P(s, vm, yt), n);
    }
    // bars: wall mullions and roof rafters on a ~1.5 m grid, a mid rail, end-wall verticals
    const nb = Math.max(2, Math.round(L / (o.bay || 2.0)));
    for (let k = 1; k < nb; k++) {
      const s = L * k / nb;
      bar(MT, fr, P(s, 0, knee), P(s, 0, eave), 0.07, nA); bar(MT, fr, P(s, W, knee), P(s, W, eave), 0.07, nB);
      bar(MT, fr, P(s, 0, eave), P(s, vm, yt), 0.07, rnA); bar(MT, fr, P(s, W, eave), P(s, vm, yt), 0.07, rnB);
    }
    const ym = knee + (eave - knee) * 0.55;
    bar(MT, fr, P(0, 0, ym), P(L, 0, ym), 0.06, nA); bar(MT, fr, P(0, W, ym), P(L, W, ym), 0.06, nB);
    const ne = Math.max(2, Math.round(W / 1.4));
    for (const [s, n] of [[0, sA], [L, sB]]) for (let k = 1; k < ne; k++) {
      const v = W * k / ne, yv = eave + rise * (1 - Math.abs(v - vm) / vm);
      bar(MT, fr, P(s, v, knee), P(s, v, yv), 0.07, n);
    }
    // eaves, ridge, corner posts
    for (const v of [0, W]) H.beam(MT, fr, P(-0.05, v, eave), P(L + 0.05, v, eave), 0.16, 0.16);
    for (const [s, v] of [[0, 0], [0, W], [L, 0], [L, W]]) { const p = P(s, v, 0); H.bx(MT, fr, p[0] - 0.08, p[0] + 0.08, knee, eave, p[2] - 0.08, p[2] + 0.08); }
    for (const s of [0, L]) { H.beam(MT, fr, P(s, 0, eave), P(s, vm, yt), 0.12, 0.12, sB); H.beam(MT, fr, P(s, W, eave), P(s, vm, yt), 0.12, 0.12, sB); }
    // ridge vent box
    { const a = P(0.3, vm - 0.45, yt - 0.12), b = P(L - 0.3, vm + 0.45, yt + 0.22); H.bx(MT, '#e6e8e4', Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2])); }
    // exhaust fans on the closed or far end
    if (o.fans !== false) {
      const s = (o.closeEnd || 0) > 0 ? 0 : L, n = s === 0 ? sA : sB, sg = s === 0 ? -1 : 1;
      for (const v of [vm - W * 0.25, vm + W * 0.25]) {
        const p0 = P(s + sg * 0.05, v - 0.6, knee + 0.2), p1 = P(s + sg * 0.45, v + 0.6, knee + 1.5);
        H.bx(MT, '#9ea3a4', Math.min(p0[0], p1[0]), Math.max(p0[0], p1[0]), p0[1], p1[1], Math.min(p0[2], p1[2]), Math.max(p0[2], p1[2]));
        const q0 = P(s + sg * 0.46, v - 0.5, knee + 0.3), q1 = P(s + sg * 0.46, v + 0.5, knee + 1.4);
        H.quad(MT, '#4a4f52', [q0[0], q0[1], q0[2]], [q1[0], q0[1], q1[2]], [q1[0], q1[1], q1[2]], [q0[0], q1[1], q0[2]], n);
      }
    }
    // benches of plants either side of a centre aisle, on top of the knee wall
    const pal = o.plants || ['#3f6e2c', '#4f7f33', '#2f5a24', '#5f8b3b', '#46752f', '#6b9442', '#355f28'];
    const flow = o.flowers ?? 0.07, tall = o.tall ?? 0;
    // (each bench a grey slatted top, then two rows of plant clumps of varied height and green, no bottoms drawn)
    const clump = (xa, xb, y0, y1, za, zb, c) => {
      H.quad(TR, c, [xa, y1, za], [xb, y1, za], [xb, y1, zb], [xa, y1, zb], [0, 1, 0]);
      H.quad(TR, c, [xa, y0, za], [xb, y0, za], [xb, y1, za], [xa, y1, za], [0, 0, -1]); H.quad(TR, c, [xa, y0, zb], [xb, y0, zb], [xb, y1, zb], [xa, y1, zb], [0, 0, 1]);
      H.quad(TR, c, [xa, y0, za], [xa, y0, zb], [xa, y1, zb], [xa, y1, za], [-1, 0, 0]); H.quad(TR, c, [xb, y0, za], [xb, y0, zb], [xb, y1, zb], [xb, y1, za], [1, 0, 0]);
    };
    for (const [v0, v1] of (o.noPlants ? [] : [[0.35, vm - 0.45], [vm + 0.45, W - 0.35]])) {
      const ns = Math.max(1, Math.round((L - 0.8) / 3.8)), bw = v1 - v0;
      { const a = P(0.4, v0, knee), b = P(L - 0.4, v1, knee); H.quad(TR, '#8e938f', [Math.min(a[0], b[0]), knee + 0.02, Math.min(a[2], b[2])], [Math.max(a[0], b[0]), knee + 0.02, Math.min(a[2], b[2])], [Math.max(a[0], b[0]), knee + 0.02, Math.max(a[2], b[2])], [Math.min(a[0], b[0]), knee + 0.02, Math.max(a[2], b[2])], [0, 1, 0]); }
      for (let k = 0; k < ns; k++) {
        const s0 = 0.4 + (L - 0.8) * k / ns + 0.15, s1 = 0.4 + (L - 0.8) * (k + 1) / ns - 0.15, isTall = rnd() < tall;
        for (const [f0, f1] of [[0.06, 0.47], [0.53, 0.94]]) {
          const h = isTall ? 1.1 + rnd() * 0.9 : 0.12 + rnd() * 0.4, j = (rnd() - 0.5) * 0.3;
          const c = rnd() < flow ? ['#9a3833', '#b8952f', '#6a4a86', '#a8505f'][Math.floor(rnd() * 4)] : pal[Math.floor(rnd() * pal.length)];
          const a = P(s0 + j, v0 + bw * f0, knee), b = P(s1 + j, v0 + bw * f1, knee + h);
          clump(Math.min(a[0], b[0]), Math.max(a[0], b[0]), knee + 0.02, knee + h, Math.min(a[2], b[2]), Math.max(a[2], b[2]), c);
        }
      }
    }
    return { yt, eave };
  }

  // ---------------------------------------------------------------- Georgian pieces
  // a gabled dormer on a roof slope: F is the frame of the eave (wall) line below it, dep inward toward the ridge
  function dormer(F, u, eaveY, pitch, o = {}) {
    const w = o.w ?? 1.4, fh = o.h ?? 1.5, sb = o.sb ?? 0.9, yb = eaveY + sb * pitch, yTop = yb + fh, yR = yTop + w / 2 * 0.95;
    const back = (yR + 0.1 - eaveY) / pitch, wc = o.white || C.white, sl = o.slate || C.slate;
    H.fbx(TR, wc, F, u - w / 2, u + w / 2, eaveY, yTop, sb, back);
    const h = { u0: u - w / 2 + 0.2, u1: u + w / 2 - 0.2, y0: yb + 0.15, y1: yTop - 0.12 };
    H.fq(GL, C.glass, F, h.u0, h.u1, h.y0, h.y1, sb - 0.004);
    H.sash(MT, wc, F, h, sb - 0.012, 0.06, [u], [(h.y0 + h.y1) / 2], 0.04);
    const e = w / 2 + 0.14, d0 = sb - 0.16;
    const a = F.P(u - e, yTop - 0.1, d0), b = F.P(u, yR, d0), c = F.P(u + e, yTop - 0.1, d0);
    const a2 = F.P(u - e, yTop - 0.1, back), b2 = F.P(u, yR, back), c2 = F.P(u + e, yTop - 0.1, back);
    H.quad(RF, sl, a, b, b2, a2, [-F.d[0], 1, -F.d[2]]); H.quad(RF, sl, b, c, c2, b2, [F.d[0], 1, F.d[2]]);
    H.tri(TR, wc, F.P(u - w / 2, yTop, sb - 0.01), F.P(u + w / 2, yTop, sb - 0.01), F.P(u, yR - 0.04, sb - 0.01), F.n);
    H.tri(TR, wc, a, c, b, F.n);
  }
  // dormers along both slopes of a gable over a rectangle (ridge alongX or along z)
  function dormers(x0, x1, z0, z1, eaveY, pitch, alongX, o = {}) {
    const R = H.rectFrames(x0, x1, z0, z1), keys = alongX ? ['N', 'S'] : ['E', 'W'], step = o.step ?? 3.3, m = o.margin ?? 3.0;
    for (const k of keys) {
      if (o.only && o.only !== k) continue;
      const [F, L] = R[k], n = Math.floor((L - 2 * m) / step) + 1, off = (L - (n - 1) * step) / 2;
      for (let i = 0; i < n; i++) { const u = off + i * step; if (o.skip && o.skip(k, u, F)) continue; dormer(F, u, eaveY, pitch, o); }
    }
  }
  // a brick chimney with a stone cap
  function chimney(x, z, y0, y1, w = 1.2, d = 0.8, brick = C.brick) {
    H.bx(BR, brick, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2);
    H.bx(TR, C.lime, x - w / 2 - 0.1, x + w / 2 + 0.1, y1, y1 + 0.22, z - d / 2 - 0.1, z + d / 2 + 0.1);
    for (const s of [-1, 1]) H.cyl(TR, '#8a6a55', 0.13, 0.13, 0.45, x + s * w * 0.22, y1 + 0.22, z, 6);
  }
  // a white two-storey portico with a balcony over the door at u on frame F
  function portico(F, u, o = {}) {
    const w = o.w ?? 4.2, d = o.d ?? 2.4, yb = o.yb ?? 3.6, wc = C.white, cols = o.cols ?? 2;
    const us = cols === 4 ? [u - w / 2, u - w / 6, u + w / 6, u + w / 2] : [u - w / 2, u + w / 2];
    for (const cu of us) {
      H.fcyl(TR, wc, F, cu, -d + 0.35, 0.2, 0.34, yb - 0.3, 10);
      H.fbx(TR, wc, F, cu - 0.28, cu + 0.28, 0.17, 0.34, -d + 0.07, -d + 0.63); H.fbx(TR, wc, F, cu - 0.27, cu + 0.27, yb - 0.32, yb - 0.12, -d + 0.08, -d + 0.62);
    }
    H.fbx(TR, wc, F, u - w / 2 - 0.4, u + w / 2 + 0.4, yb - 0.12, yb + 0.25, -d - 0.05, 0);
    if (o.balcony !== false) {
      const yr = yb + 0.25, y1 = yr + 0.95;
      H.fbx(MT, wc, F, u - w / 2 - 0.35, u + w / 2 + 0.35, y1 - 0.1, y1, -d, -d + 0.12);
      H.fbx(MT, wc, F, u - w / 2 - 0.35, u + w / 2 + 0.35, yr, yr + 0.12, -d, -d + 0.12);
      for (const s of [-1, 1]) { const uu = u + s * (w / 2 + 0.29); H.fbx(MT, wc, F, uu - 0.06, uu + 0.06, y1 - 0.1, y1, -d, 0); H.fbx(MT, wc, F, uu - 0.06, uu + 0.06, yr, y1, -0.15, -0.03); }
      for (let uu = u - w / 2 - 0.2; uu <= u + w / 2 + 0.21; uu += 0.32) H.fbx(MT, wc, F, uu - 0.035, uu + 0.035, yr + 0.12, y1 - 0.1, -d + 0.03, -d + 0.09);
      for (const s of [-1, 1]) for (let dd = -d + 0.35; dd < -0.2; dd += 0.32) { const uu = u + s * (w / 2 + 0.29); H.fbx(MT, wc, F, uu - 0.03, uu + 0.03, yr + 0.12, y1 - 0.1, dd - 0.035, dd + 0.035); }
    } else {
      // a pediment over the portico
      const e = w / 2 + 0.55, yp = yb + 0.25, pr = e * 0.42;
      const a = F.P(u - e, yp, -d - 0.1), b = F.P(u, yp + pr, -d - 0.1), c = F.P(u + e, yp, -d - 0.1);
      H.tri(TR, wc, a, c, b, F.n);
      const a2 = F.P(u - e, yp, 0), b2 = F.P(u, yp + pr, 0), c2 = F.P(u + e, yp, 0);
      H.quad(RF, C.slate, a, b, b2, a2, [-F.d[0], 1, -F.d[2]]); H.quad(RF, C.slate, b, c, c2, b2, [F.d[0], 1, F.d[2]]);
    }
    // steps
    H.slab(TR, C.conc, F, u - w / 2 - 0.6, u + w / 2 + 0.6, 0, 0.17, -d - 0.9, 0);
    H.slab(TR, C.conc, F, u - w / 2 - 0.3, u + w / 2 + 0.3, 0.17, 0.34, -d - 0.35, 0);
    const p = F.P(u, 0, -d / 2); kit.collideBox(p[0], p[2], Math.abs(F.d[0]) > 0.5 ? w + 1 : d + 0.9, Math.abs(F.d[0]) > 0.5 ? d + 0.9 : w + 1, 0, 0.35);
    for (const cu of us) { const q = F.P(cu, 0, -d + 0.35); kit.collideCircle(q[0], q[2], 0.25, yb); }
  }
  // a front gable (pediment) crossing the main roof over the centre bays: brick tympanum, white raking cornice,
  // an oculus; F the eave frame, main roof pitch mp, own pitch gp
  function pediment(F, u, w, eaveY, mp, gp = 0.55, o = {}) {
    const rise = w / 2 * gp, yR = eaveY + rise, back = rise / mp + 0.4, ov = 0.35;
    const a = F.P(u - w / 2 - ov, eaveY - ov * gp, -0.32), b = F.P(u, yR + 0.12, -0.32), c = F.P(u + w / 2 + ov, eaveY - ov * gp, -0.32);
    const a2 = F.P(u - w / 2 - ov, eaveY - ov * gp, back), b2 = F.P(u, yR + 0.12, back), c2 = F.P(u + w / 2 + ov, eaveY - ov * gp, back);
    H.quad(RF, C.slate, a, b, b2, a2, [-F.d[0], 1, -F.d[2]]); H.quad(RF, C.slate, b, c, c2, b2, [F.d[0], 1, F.d[2]]);
    H.tri(o.tymM || BR, o.tym || C.brick, F.P(u - w / 2, eaveY, 0), F.P(u + w / 2, eaveY, 0), F.P(u, yR, 0), F.n);
    H.beam(TR, C.white, F.P(u - w / 2 - 0.2, eaveY - 0.05, -0.18), F.P(u, yR + 0.05, -0.18), 0.32, 0.3, F.n);
    H.beam(TR, C.white, F.P(u + w / 2 + 0.2, eaveY - 0.05, -0.18), F.P(u, yR + 0.05, -0.18), 0.32, 0.3, F.n);
    if (o.oculus !== false) { disc(TR, C.white, F, u, eaveY + rise * 0.42, 0.62, -0.02, 12); disc(GL, C.glass, F, u, eaveY + rise * 0.42, 0.48, -0.03, 12); }
  }

  // ---------------------------------------------------------------- lettering with digits (hall-kit's letters() has none)
  const DIG = {
    0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    6: ['01110', '10000', '11110', '10001', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  };
  // Greek capitals for the chapter letters (A, B, E, Z, H, I, K, M, N, O, P, T, X, Y look like Latin ones)
  Object.assign(DIG, {
    'Δ': ['00100', '00100', '01010', '01010', '10001', '10001', '11111'], 'Σ': ['11111', '10000', '01000', '00100', '01000', '10000', '11111'],
    'Ω': ['01110', '10001', '10001', '10001', '01010', '01010', '11011'], 'Φ': ['00100', '01110', '10101', '10101', '01110', '00100', '00100'],
    'Γ': ['11111', '10000', '10000', '10000', '10000', '10000', '10000'], 'Λ': ['00100', '01010', '01010', '10001', '10001', '10001', '10001'],
    'Π': ['11111', '10001', '10001', '10001', '10001', '10001', '10001'], 'Θ': ['01110', '10001', '10001', '11111', '10001', '10001', '01110'],
    'Ψ': ['10101', '10101', '10101', '01110', '00100', '00100', '00100'],
  });
  // Latin capitals (the same 5 x 7 face as hall-kit's letters) so signs can be drawn as flat merged quads
  Object.assign(DIG, {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '11110', '10001', '10001', '10001', '11110'],
    C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'], F: ['11111', '10000', '11110', '10000', '10000', '10000', '10000'],
    G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'], H: ['10001', '10001', '11111', '10001', '10001', '10001', '10001'],
    I: ['111', '010', '010', '010', '010', '010', '111'], J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    K: ['10001', '10010', '11100', '10010', '10001', '10001', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10010', '10001', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], X: ['10001', '01010', '00100', '00100', '01010', '10001', '10001'],
    Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'], Z: ['11111', '00010', '00100', '01000', '10000', '10000', '11111'],
    '&': ['01100', '10010', '01100', '10101', '10010', '10010', '01101'], '-': ['000', '000', '000', '111', '000', '000', '000'], ' ': ['00', '00', '00', '00', '00', '00', '00'],
    '.': ['0', '0', '0', '0', '0', '0', '1'], "'": ['1', '1', '0', '0', '0', '0', '0'],
  });
  // lettering on facade F centred at u, baseline y, cap height ch, a flat face 'th' proud of depth dep: each glyph's
  // pixel runs are merged down the rows into rectangles, two triangles apiece
  function text(M, c, F, str, u, y, ch, dep = 0, th = 0.04) {
    const s = ch / 7, gap = s * 1.1, chars = [...str.toUpperCase()], gOf = (k) => DIG[k] || DIG[' '], wOf = (k) => gOf(k)[0].length * s;
    let x = u - (chars.reduce((w, k) => w + wOf(k) + gap, -gap)) / 2;
    for (const k of chars) {
      const g = gOf(k), act = new Map();
      const emit = (key, r0, r1) => { const [i, e] = key.split(',').map(Number); H.fq(M, c, F, x + i * s, x + (e + 1) * s, y + (6 - r1) * s, y + (7 - r0) * s, dep - th); };
      for (let r = 0; r <= 7; r++) {
        const runs = new Set(), row = g[r] || '';
        for (let i = 0; i < row.length;) { if (row[i] === '1') { let e = i; while (e + 1 < row.length && row[e + 1] === '1') e++; runs.add(i + ',' + e); i = e + 1; } else i++; }
        for (const [key, r0] of act) if (!runs.has(key)) { emit(key, r0, r - 1); act.delete(key); }
        for (const key of runs) if (!act.has(key)) act.set(key, r);
      }
      x += wOf(k) + gap;
    }
  }

  // ---------------------------------------------------------------- round 11: houses, Tudor work, stands
  // a window drawn on the face (no hole cut, so it stays cheap): glass a hair proud, a frame, sash bars, a sill;
  // o: { frame, glass, mull (vertical bars), tr (transom fractions), sill (colour | false), head (colour), shut (colour),
  //      arch (round head), t (frame width), dep }
  function win(F, u, y0, w, h, o = {}) {
    const fc = o.frame || C.white, d = o.dep ?? 0, a = u - w / 2, b = u + w / 2, y1 = y0 + h, t = o.t ?? 0.08;
    const q = (u0, u1, v0, v1) => H.fq(MT, fc, F, u0, u1, v0, v1, d - 0.045);
    H.fq(GL, o.glass || C.glass, F, a, b, y0, y1, d - 0.026);   // (2.6 cm: stone courses and tone patches lie up to 1.2 cm proud of the wall)
    q(a - t, a, y0 - t, y1 + (o.arch ? 0 : t)); q(b, b + t, y0 - t, y1 + (o.arch ? 0 : t)); q(a, b, y0 - t, y0);
    if (!o.arch) q(a, b, y1, y1 + t);
    const nm = o.mull ?? 1; for (let k = 1; k <= nm; k++) { const um = a + w * k / (nm + 1); q(um - 0.025, um + 0.025, y0, y1); }
    for (const f of o.tr ?? [0.5]) { const yt = y0 + h * f; q(a, b, yt - 0.025, yt + 0.025); }
    if (o.sill !== false) H.slab(TR, o.sill || C.lime, F, a - t - 0.06, b + t + 0.06, y0 - t - 0.1, y0 - t, -0.12, 0);
    if (o.head) H.slab(TR, o.head, F, a - t - 0.1, b + t + 0.1, y1 + t, y1 + t + 0.22, -0.06, 0);
    if (o.shut) for (const s of [-1, 1]) H.fq(MT, o.shut, F, s < 0 ? a - t - w * 0.48 : b + t, s < 0 ? a - t : b + t + w * 0.48, y0, y1, d - 0.035);
    if (o.arch) {
      const r = w / 2, n = 6, pts = []; for (let i = 0; i <= n; i++) { const t2 = i / n * Math.PI; pts.push([u + Math.cos(t2) * r, y1 + Math.sin(t2) * r]); }
      for (let i = 0; i < n; i++) {
        H.tri(GL, o.glass || C.glass, F.P(u, y1, d - 0.026), F.P(pts[i][0], pts[i][1], d - 0.026), F.P(pts[i + 1][0], pts[i + 1][1], d - 0.026), F.n);
        strip(MT, fc, F.P(pts[i][0], pts[i][1], d - 0.04), F.P(pts[i + 1][0], pts[i + 1][1], d - 0.04), t * 1.6, F.n, 0.01);
      }
      if (o.head) for (let i = 0; i < n; i++) strip(TR, o.head, F.P(pts[i][0] * 1.0 + (pts[i][0] - u) * 0.18, pts[i][1] + (pts[i][1] - y1) * 0.18, -0.03), F.P(pts[i + 1][0] + (pts[i + 1][0] - u) * 0.18, pts[i + 1][1] + (pts[i + 1][1] - y1) * 0.18, -0.03), 0.24, F.n, 0.01);
    }
  }
  // lap-siding lines across a face (drawn behind the window glass)
  function laps(F, u0, u1, y0, y1, c, step = 0.38) { for (let y = y0 + step; y < y1 - 0.05; y += step) H.fq(TR, c, F, u0, u1, y - 0.016, y + 0.016, -0.008); }
  // the walls of a ring as plain quads (material M, colour c) between y0 and y1
  function walls(M, c, ring, y0, y1) { for (const e of H.ringFrames(ring)) H.fq(M, c, e.F, 0, e.L, y0, y1, 0); }
  // a gable roof with real eaves: overhang ov at eaves and rakes, fascia boards, soffits and wall-material gable ends
  function hgable(x0, x1, z0, z1, y, pitch, alongX, o = {}) {
    const rc = o.roof || '#5f5b57', ec = o.end || C.white, EM = o.endM || TR, fc = o.trim || C.white, ov = o.ov ?? 0.45, so = o.soffit || '#d9d5cb';
    const hw = (alongX ? z1 - z0 : x1 - x0) / 2, yt = y + pitch * hw, ye = y - ov * pitch;
    const P = alongX ? (s, v, yy) => [s, yy, v] : (s, v, yy) => [v, yy, s];         // s along the ridge, v across
    const s0 = (alongX ? x0 : z0) - (o.ovEnd ?? ov), s1 = (alongX ? x1 : z1) + (o.ovEnd ?? ov), v0 = (alongX ? z0 : x0), v1 = (alongX ? z1 : x1), vm = (v0 + v1) / 2;
    const nA = alongX ? [0, 1, -1 / pitch] : [-1 / pitch, 1, 0], nB = alongX ? [0, 1, 1 / pitch] : [1 / pitch, 1, 0];
    H.quad(RF, rc, P(s0, v0 - ov, ye), P(s1, v0 - ov, ye), P(s1, vm, yt), P(s0, vm, yt), nA);
    H.quad(RF, rc, P(s0, v1 + ov, ye), P(s1, v1 + ov, ye), P(s1, vm, yt), P(s0, vm, yt), nB);
    H.quad(TR, so, P(s0, v0 - ov, ye - 0.12), P(s1, v0 - ov, ye - 0.12), P(s1, vm, yt - 0.12), P(s0, vm, yt - 0.12), nA.map(v => -v));
    H.quad(TR, so, P(s0, v1 + ov, ye - 0.12), P(s1, v1 + ov, ye - 0.12), P(s1, vm, yt - 0.12), P(s0, vm, yt - 0.12), nB.map(v => -v));
    const sA = alongX ? x0 : z0, sB = alongX ? x1 : z1;
    for (const [s, sg] of [[sA, -1], [sB, 1]]) {
      if (o.noEnd !== sg) H.tri(EM, ec, P(s, v0, y), P(s, v1, y), P(s, vm, yt), alongX ? [sg, 0, 0] : [0, 0, sg]);
      const se = sg < 0 ? s0 : s1;
      H.beam(TR, fc, P(se, v0 - ov, ye - 0.06), P(se, vm, yt - 0.06), 0.09, 0.26); H.beam(TR, fc, P(se, v1 + ov, ye - 0.06), P(se, vm, yt - 0.06), 0.09, 0.26);
    }
    H.beam(TR, fc, P(s0, v0 - ov, ye - 0.1), P(s1, v0 - ov, ye - 0.1), 0.08, 0.24); H.beam(TR, fc, P(s0, v1 + ov, ye - 0.1), P(s1, v1 + ov, ye - 0.1), 0.08, 0.24);
    return yt;
  }
  // a porch along frame F from u0 to u1, d deep: deck, posts, a shed roof (or a flat roof with a balustrade), railing
  // o: { deck, h, post, posts, round, roof, pitch, flat, rail, step (u of the steps), deckC, beamC }
  function porch(F, u0, u1, d, o = {}) {
    const yd = o.deck ?? 0.55, yr = o.h ?? 2.9, pc = o.post || C.white, n = o.posts ?? Math.max(2, Math.round((u1 - u0) / 2.6) + 1);
    H.fbx(TR, o.deckC || '#bdb6a8', F, u0, u1, 0, yd, -d, 0);
    { const p = F.P((u0 + u1) / 2, 0, -d / 2); const ax = Math.abs(F.d[0]) > 0.5; kit.collideBox(p[0], p[2], ax ? u1 - u0 : d, ax ? d : u1 - u0, 0, yd); }
    let us = Array.from({ length: n }, (_, i) => u0 + 0.2 + (u1 - u0 - 0.4) * i / (n - 1)); if (o.step !== undefined) us = clearPosts(us, o.step, 0.85);
    for (const u of us) {
      if (o.round) H.fcyl(TR, pc, F, u, -d + 0.25, o.round, yd, yr, 8); else H.fbx(TR, pc, F, u - 0.1, u + 0.1, yd, yr, -d + 0.12, -d + 0.34);
      if (o.brackets) for (const s of [-1, 1]) strip(TR, pc, F.P(u, yr - 0.5, -d + 0.2), F.P(u + s * 0.5, yr, -d + 0.2), 0.08, F.n, 0.0);
      const p = F.P(u, 0, -d + 0.23); kit.collideCircle(p[0], p[2], 0.18, yr);
    }
    H.fbx(TR, o.beamC || pc, F, u0 - 0.1, u1 + 0.1, yr, yr + 0.32, -d - 0.05, 0);
    H.hq(TR, '#ece9e1', F, u0, u1, yr, -d, 0, -1);
    if (o.flat) {
      H.fbx(TR, o.beamC || pc, F, u0 - 0.15, u1 + 0.15, yr + 0.32, yr + 0.45, -d - 0.1, 0);
      const yb = yr + 0.45, yt = yb + 0.85;
      H.fbx(TR, pc, F, u0 - 0.05, u1 + 0.05, yt, yt + 0.09, -d, -d + 0.14);
      for (let u = u0 + 0.1; u <= u1 - 0.05; u += 0.22) H.fq(TR, pc, F, u - 0.04, u + 0.04, yb, yt, -d + 0.02);
      for (const uu of [u0, u1]) for (let dd = -d + 0.3; dd < -0.2; dd += 0.22) H.sq(TR, pc, F, uu, yb, yt, dd - 0.04, dd + 0.04, uu === u0 ? -1 : 1);
    } else {
      const yw = yr + 0.32 + d * (o.pitch ?? 0.28);
      H.quad(RF, o.roof || '#5f5b57', F.P(u0 - 0.25, yr + 0.3, -d - 0.3), F.P(u1 + 0.25, yr + 0.3, -d - 0.3), F.P(u1 + 0.25, yw, 0), F.P(u0 - 0.25, yw, 0), [F.n[0], 3, F.n[2]]);
    }
    if (o.rail !== false) {
      const yt = yd + 0.85, st = o.step, gap = (u) => st !== undefined && Math.abs(u - st) < 0.75;
      for (let i = 0; i < us.length - 1; i++) {
        const a = us[i] + 0.12, b = us[i + 1] - 0.12;
        const segs = st !== undefined && st > a && st < b ? [[a, st - 0.75], [st + 0.75, b]] : [[a, b]];
        for (const [sa, sb] of segs) { if (sb - sa < 0.2) continue; const rc = o.railC || pc; H.fbx(TR, rc, F, sa, sb, yt, yt + 0.07, -d + 0.15, -d + 0.3); H.fbx(TR, rc, F, sa, sb, yd + 0.08, yd + 0.14, -d + 0.17, -d + 0.28);
          for (let u = sa + 0.08; u < sb; u += 0.15) if (!gap(u)) H.fq(TR, rc, F, u - 0.025, u + 0.025, yd + 0.14, yt, -d + 0.2); }
      }
      if (st !== undefined) { H.slab(TR, C.conc, F, st - 0.75, st + 0.75, 0, yd * 0.5, -d - 0.6, -d); H.slab(TR, C.conc, F, st - 0.75, st + 0.75, yd * 0.5, yd, -d - 0.3, -d); }
    }
  }
  // half-timbering: a stucco panel with dark posts, rails and (optionally) corner braces; skip: u spans left open (windows)
  function timber(F, u0, u1, y0, y1, dep, o = {}) {
    const stu = o.stu || '#ebe4d2', tim = o.tim || '#3d3430', sp = o.sp ?? 0.62, skip = o.skip || [];
    H.fq(TR, stu, F, u0, u1, y0, y1, dep);
    for (const y of [y0, y1 - 0.14, ...(o.rails || [])]) H.fbx(TR, tim, F, u0, u1, y, y + 0.14, dep - 0.05, dep);
    for (let u = u0 + 0.07; u < u1; u += sp) if (skip.every(([a, b]) => u < a - 0.05 || u > b + 0.05)) H.fbx(TR, tim, F, u - 0.07, u + 0.07, y0, y1, dep - 0.05, dep);
    for (const u of [u0 + 0.07, u1 - 0.07]) H.fbx(TR, tim, F, u - 0.08, u + 0.08, y0, y1, dep - 0.06, dep);
    if (o.braces) for (const [ua, ub] of [[u0 + 0.1, u0 + Math.min(1.4, (u1 - u0) / 3)], [u1 - 0.1, u1 - Math.min(1.4, (u1 - u0) / 3)]]) H.beam(TR, tim, F.P(ua, y0 + 0.1, dep - 0.04), F.P(ub, y1 - 0.15, dep - 0.04), 0.12, 0.05, F.n);
  }
  // half-timbering in a gable triangle (from u0 to u1 at yb up to the apex at yt), studs cut to the rakes
  function timberGable(F, u0, u1, yb, yt, dep, o = {}) {
    const stu = o.stu || '#ebe4d2', tim = o.tim || '#3d3430', m = (u0 + u1) / 2, hw = (u1 - u0) / 2;
    H.tri(TR, stu, F.P(u0, yb, dep), F.P(u1, yb, dep), F.P(m, yt, dep), F.n);
    const top = (u) => yb + (yt - yb) * (1 - Math.abs(u - m) / hw);
    for (let u = u0 + 0.5; u < u1 - 0.3; u += o.sp ?? 0.55) if ((o.skip || []).every(([a, b]) => u < a || u > b)) H.fbx(TR, tim, F, u - 0.06, u + 0.06, yb, top(u) - 0.12, dep - 0.04, dep);
    H.fbx(TR, tim, F, u0, u1, yb, yb + 0.15, dep - 0.05, dep);
    if (o.collar) { const yc = yb + (yt - yb) * 0.55, du = hw * 0.45; H.fbx(TR, tim, F, m - du, m + du, yc, yc + 0.13, dep - 0.05, dep); }
  }
  // stepped stands along frame F (rows going inward from d0), concrete risers and aluminium bench planks
  function stand(F, u0, u1, rows, o = {}) {
    const tr = o.tread ?? 0.8, ri = o.rise ?? 0.42, y0 = o.y0 ?? 0.5, d0 = o.d0 ?? 0;
    for (let i = 0; i < rows; i++) {
      const da = d0 + i * tr, h = y0 + i * ri;
      H.fbx(TR, o.conc || '#bdb8ae', F, u0, u1, 0, h, da, da + tr);
      H.fbx(MT, o.alu || '#c9cdd0', F, u0 + 0.05, u1 - 0.05, h, h + 0.07, da + 0.06, da + 0.44);
    }
    return { y: y0 + (rows - 1) * ri, d: d0 + rows * tr };
  }
  // a curved (quarter-round) roof edge rising from a ring: returns the top ring and height
  function curvedEave(M, c, ring, y, R, seg = 4) {
    let prev = ring, py = y;
    const fr = H.ringFrames(ring);
    for (let i = 1; i <= seg; i++) {
      const t = i / seg * Math.PI / 2, yy = y + R * Math.sin(t), cur = kit.offset(ring, -R * (1 - Math.cos(t)));
      for (const e of fr) { const k = e.i, j = (k + 1) % ring.length; H.quad(M, c, [prev[k][0], py, prev[k][1]], [prev[j][0], py, prev[j][1]], [cur[j][0], yy, cur[j][1]], [cur[k][0], yy, cur[k][1]], [e.F.n[0], Math.tan(t) + 0.2, e.F.n[2]]); }
      prev = cur; py = yy;
    }
    return { ring: prev, y: py };
  }
  // is (x, z) inside ring?
  function inside(ring, x, z) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  // a university-style sign: a navy panel on two dark posts with white lettering (lines), facing along F.n
  function uniSign(F, u, dep, lines, o = {}) {
    const w = o.w ?? 2.6, ch = o.ch ?? 0.16, h = 0.3 + lines.length * ch * 1.7, y0 = o.y0 ?? 0.45;
    for (const s of [-1, 1]) H.fbx(MT, '#24272a', F, u + s * (w / 2 - 0.15) - 0.05, u + s * (w / 2 - 0.15) + 0.05, 0, y0 + h, dep - 0.05, dep + 0.05);
    H.fbx(MT, o.col || '#13294b', F, u - w / 2, u + w / 2, y0, y0 + h, dep - 0.06, dep + 0.06);
    H.fbx(MT, o.band || '#e84a27', F, u - w / 2, u + w / 2, y0 + h - 0.12, y0 + h, dep - 0.07, dep + 0.07);
    lines.forEach((t, i) => text(MT, '#f2f2ee', F, t, u, y0 + h - 0.32 - (i + 1) * ch * 1.55 + ch * 0.5, ch, dep - 0.06, 0.02));
    const p = F.P(u, 0, dep); kit.collideBox(p[0], p[2], Math.abs(F.d[0]) > 0.5 ? w : 0.3, Math.abs(F.d[0]) > 0.5 ? 0.3 : w, 0, y0 + h); kit.signLight(p[0], p[2], F.n[0], F.n[2]);
  }

  // ---------------------------------------------------------------- finishing: the greenhouse glass mesh
  // (a generator, like the build: it pauses between colours)
  function* finishGH(group) {
    for (const [c, T] of Object.entries(GH.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.done(), 3)); g.computeVertexNormals(); kit.tint(g, c); GH.g.push(g);
      yield;
    }
    GH.t = {};
    if (!GH.g.length) return 0;
    const mat = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.2, metalness: 0.0, transparent: true, opacity: 0.3, depthWrite: false, emissive: new THREE.Color('#141a18') }));
    const m = yield* kit.mergeSteps(GH.g, mat, { shadow: false }); m.castShadow = false; m.renderOrder = 2; m.name = 'greenhouse-glass';
    group.add(m); return m.geometry.attributes.position.count / 3;
  }

  return { C, GH, rr, band, strip, disc, pwall, archPts, walk, walkAB, edgeAt, shrubRow, ghRange, dormer, dormers, chimney, portico, pediment, finishGH, rnd, text,
    win, laps, walls, hgable, porch, timber, timberGable, stand, curvedEave, inside, uniSign };
}
