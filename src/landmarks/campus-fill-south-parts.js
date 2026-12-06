// Helpers for campus-fill-south.js (not a landmark itself; never listed in index.js MODULES).
// Built on hall-kit's five vertex-tinted buckets (BR brick, TR trim/stone/concrete, GL glass, MT metal/white frames,
// RF roofing) plus one more of its own: GH, the translucent glazing of the greenhouses.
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
      strip(MT, fr, P(s, 0, knee), P(s, 0, eave), 0.07, nA); strip(MT, fr, P(s, W, knee), P(s, W, eave), 0.07, nB);
      strip(MT, fr, P(s, 0, eave), P(s, vm, yt), 0.07, rnA); strip(MT, fr, P(s, W, eave), P(s, vm, yt), 0.07, rnB);
    }
    const ym = knee + (eave - knee) * 0.55;
    strip(MT, fr, P(0, 0, ym), P(L, 0, ym), 0.06, nA); strip(MT, fr, P(0, W, ym), P(L, W, ym), 0.06, nB);
    const ne = Math.max(2, Math.round(W / 1.4));
    for (const [s, n] of [[0, sA], [L, sB]]) for (let k = 1; k < ne; k++) {
      const v = W * k / ne, yv = eave + rise * (1 - Math.abs(v - vm) / vm);
      strip(MT, fr, P(s, v, knee), P(s, v, yv), 0.07, n);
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
      const ns = Math.max(1, Math.round((L - 0.8) / 3.0)), bw = v1 - v0;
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
  const COLS = { I: 3, '-': 3, ' ': 2, '.': 1, "'": 1 };
  function text(M, c, F, str, u, y, ch, dep = 0, th = 0.04) {
    const s = ch / 7, gap = s * 1.1, chars = [...str.toUpperCase()], wOf = (k) => (DIG[k] ? 5 : (COLS[k] ?? 5)) * s;
    let x = u - (chars.reduce((w, k) => w + wOf(k) + gap, -gap)) / 2;
    for (const k of chars) {
      const w = wOf(k);
      if (DIG[k]) {
        DIG[k].forEach((row, r) => { let i = 0; while (i < 5) { if (row[i] === '1') { let e = i; while (e + 1 < 5 && row[e + 1] === '1') e++; H.fbx(M, c, F, x + i * s, x + (e + 1) * s, y + (6 - r) * s, y + (7 - r) * s, dep - th, dep); i = e + 1; } else i++; } });
      } else if (k !== ' ') H.letters(M, c, F, k, x + w / 2, y, ch, dep, th);
      x += w + gap;
    }
  }

  // ---------------------------------------------------------------- finishing: the greenhouse glass mesh
  function finishGH(group) {
    for (const [c, T] of Object.entries(GH.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals(); kit.tint(g, c); GH.g.push(g);
    }
    GH.t = {};
    if (!GH.g.length) return 0;
    const mat = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.2, metalness: 0.0, transparent: true, opacity: 0.3, depthWrite: false, emissive: new THREE.Color('#141a18') }));
    const m = kit.merge(GH.g, mat, { shadow: false }); m.castShadow = false; m.renderOrder = 2; m.name = 'greenhouse-glass';
    group.add(m); return m.geometry.attributes.position.count / 3;
  }

  return { C, GH, rr, band, strip, disc, pwall, archPts, walk, walkAB, edgeAt, shrubRow, ghRange, dormer, dormers, chimney, portico, pediment, finishGH, rnd, text };
}
