// Helpers for west-greek.js (not a landmark itself; never listed in index.js MODULES).
// Built on hall-kit's five vertex-tinted buckets (BR brick, TR trim/stone/concrete, GL glass, MT metal/white frames,
// RF roofing) plus GW, a glow bucket (porch lanterns, deck lights) whose emissive rises after dark.
// Everything for one building is drawn in that building's own frame (inFrame): its outline is turned square to the
// local axes, so hipped and gabled roofs, porticos and dormers can be laid out on rectangles, then the new geometry is
// turned back onto the map. Collision, shrubs and trees go through cBox / cCirc / shrub / tree, which do the same.
import { fogify, U } from '../env.js';

// ---------------------------------------------------------------- pure helpers
export const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const areaOf = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
// split an (almost) rectilinear ring into rectangles [x0, x1, z0, z1], biggest first
export function rectsOf(ring, tol = 0.8, minA = 4) {
  const clus = (vals) => {
    const s = [...vals].sort((a, b) => a - b), out = [];
    for (const v of s) { const c = out[out.length - 1]; if (c && v - c.last <= tol) { c.sum += v; c.n++; c.last = v; } else out.push({ sum: v, n: 1, last: v }); }
    return out.map(c => c.sum / c.n);
  };
  const xs = clus(ring.map(p => p[0])), zs = clus(ring.map(p => p[1])), nx = xs.length - 1, nz = zs.length - 1;
  if (nx < 1 || nz < 1) return [];
  const full = []; for (let i = 0; i < nx; i++) { full.push([]); for (let j = 0; j < nz; j++) full[i].push(pip((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2, ring)); }
  const used = full.map(r => r.map(() => false)), out = [];
  for (let guard = 0; guard < 40; guard++) {
    let best = null, bA = 0;
    for (let i0 = 0; i0 < nx; i0++) for (let j0 = 0; j0 < nz; j0++) {
      if (!full[i0][j0] || used[i0][j0]) continue;
      for (let i1 = i0; i1 < nx; i1++) {
        if (!full[i1][j0] || used[i1][j0]) break;
        for (let j1 = j0; j1 < nz; j1++) {
          let ok = true; for (let i = i0; i <= i1 && ok; i++) if (!full[i][j1] || used[i][j1]) ok = false;
          if (!ok) break;
          const A = (xs[i1 + 1] - xs[i0]) * (zs[j1 + 1] - zs[j0]);
          if (A > bA) { bA = A; best = [i0, i1, j0, j1]; }
        }
      }
    }
    if (!best || bA < minA) break;
    const [i0, i1, j0, j1] = best;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) used[i][j] = true;
    out.push([xs[i0], xs[i1 + 1], zs[j0], zs[j1 + 1]]);
  }
  return out;
}

// ---------------------------------------------------------------- Greek capitals (5x7) for the letters over the doors
const GREEK = {
  'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X',
};
const GLYPH = {
  'Γ': ['11111', '10000', '10000', '10000', '10000', '10000', '10000'],
  'Δ': ['00100', '00100', '01010', '01010', '10001', '10001', '11111'],
  'Θ': ['01110', '10001', '10001', '11111', '10001', '10001', '01110'],
  'Λ': ['00100', '00100', '01010', '01010', '10001', '10001', '10001'],
  'Ξ': ['11111', '00000', '00000', '01110', '00000', '00000', '11111'],
  'Π': ['11111', '10001', '10001', '10001', '10001', '10001', '10001'],
  'Σ': ['11111', '10000', '01000', '00100', '01000', '10000', '11111'],
  'Φ': ['00100', '01110', '10101', '10101', '10101', '01110', '00100'],
  'Ψ': ['10101', '10101', '10101', '01110', '00100', '00100', '00100'],
  'Ω': ['01110', '10001', '10001', '10001', '01010', '01010', '11011'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '11110', '10001', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
};

export function makeParts(kit, H) {
  const { THREE } = kit;
  const V2 = THREE.Vector2;
  const { BR, TR, GL, MT, RF } = H;
  const GW = { g: [], t: {}, col: '#fff0d0' };
  // two more vertex-tinted buckets (round 11): ST rock-faced stone (Chi Omega, Phi Delta Theta, Phi Kappa Tau and the
  // other stone houses) and SD clapboard siding (white attics and frame houses)
  const ST = { g: [], t: {}, col: '#c9b48a' }, SD = { g: [], t: {}, col: '#efede6' };
  const rnd = H.mkRnd(331);
  const C = {
    brick: '#7d3a2c', brickR: '#8a4532', brickD: '#663125', brickB: '#5d3a2c', buff: '#c6ae86', tan: '#b49572', lime: '#d8ccb2',
    white: '#efede6', whiteS: '#d9d6cd', slate: '#545a5e', slateD: '#474c50', shingle: '#4c4744', shingleB: '#5c5048', tile: '#8b4535',
    stucco: '#e2d8c2', timber: '#3e3027', glass: '#1d262b', glassT: '#24343f', conc: '#c4beb3', pave: '#cbc6ba', paveW: '#d3cfc5',
    frame: '#f1f2ee', dark: '#2f3336', roof: '#6f7274', gold: '#c9a54a', navy: '#1f2a44', black: '#22252a', green: '#2f4a3a',
  };

  // ---------------------------------------------------------------- the building frame
  // frameOf(ring): centroid, the angle that squares the outline to the axes (lengths-weighted mean of edge angles mod
  // 90 deg), and the ring in local coordinates. toW / toL convert points; dirW turns a local direction to the map.
  function frameOf(ring) {
    let cx = 0, cz = 0; for (const p of ring) { cx += p[0]; cz += p[1]; } cx /= ring.length; cz /= ring.length;
    let sx = 0, sz = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      const t = Math.atan2(dz, dx) * 4; sx += Math.cos(t) * L; sz += Math.sin(t) * L;
    }
    const ang = Math.atan2(sz, sx) / 4, c = Math.cos(ang), s = Math.sin(ang);
    const toL = (x, z) => { const dx = x - cx, dz = z - cz; return [dx * c + dz * s, -dx * s + dz * c]; };
    const toW = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
    const dirW = (u, v) => [u * c - v * s, u * s + v * c];
    let loc = ring.map(([x, z]) => toL(x, z));
    if (areaOf(loc) < 0) loc = loc.slice().reverse();
    return { cx, cz, ang, c, s, ring: loc, toL, toW, dirW };
  }
  let cur = null;     // the frame being drawn in (null: the map itself)
  const W = (u, v) => (cur ? cur.toW(u, v) : [u, v]);
  const Wd = (u, v) => (cur ? cur.dirW(u, v) : [u, v]);
  // run fn() in frame fr: everything it adds to the buckets is turned onto the map afterwards
  function inFrame(fr, fn) {
    const Ms = [BR, TR, GL, MT, RF, GW, ST, SD];
    const g0 = Ms.map(M => M.g.length), t0 = Ms.map(M => { const o = {}; for (const k in M.t) o[k] = M.t[k].length; return o; });
    const prev = cur; cur = H.place = fr;
    try { fn(); } finally { cur = H.place = prev; }
    const m = new THREE.Matrix4().makeRotationY(-fr.ang).setPosition(fr.cx, 0, fr.cz), c = fr.c, s = fr.s;
    Ms.forEach((M, k) => {
      for (let i = g0[k]; i < M.g.length; i++) M.g[i].applyMatrix4(m);
      for (const key in M.t) {
        const T = M.t[key].a, n = M.t[key].length;
        for (let i = t0[k][key] || 0; i < n; i += 3) { const x = T[i], z = T[i + 2]; T[i] = fr.cx + x * c - z * s; T[i + 2] = fr.cz + x * s + z * c; }
      }
    });
  }
  const cBox = (u, v, w, d, h) => { const [x, z] = W(u, v); kit.collideBox(x, z, w, d, cur ? cur.ang : 0, h); };
  const cCirc = (u, v, r, h) => { const [x, z] = W(u, v); kit.collideCircle(x, z, r, h); };
  let nVeg = 0;
  const VEG_MAX = 390;
  const shrub = (u, v, h, w, tint) => { if (nVeg >= VEG_MAX) return; nVeg++; const [x, z] = W(u, v); kit.shrub(x, 0, z, h, w, tint); };
  const tree = (u, v, h, kind) => { if (nVeg >= VEG_MAX) return; nVeg++; const [x, z] = W(u, v); kit.tree(x, 0, z, h, kind); };

  // ---------------------------------------------------------------- streets: where the kerbs and sidewalks are
  const segs = [];
  for (const [cls, wdm, flat] of kit.world.roads || []) {
    if (cls > 5) continue;
    for (let i = 2; i < flat.length; i += 2) {
      const x1 = flat[i - 2] / 10, z1 = flat[i - 1] / 10, x2 = flat[i] / 10, z2 = flat[i + 1] / 10;
      if (Math.max(x1, x2) < -800 || Math.min(x1, x2) > -100 || Math.max(z1, z2) < -380 || Math.min(z1, z2) > 420) continue;
      segs.push([x1, z1, x2, z2, wdm / 20, cls]);
    }
  }
  const segDist = (x, z, sg) => { const [x1, z1, x2, z2] = sg, sx = x2 - x1, sz = z2 - z1, l2 = sx * sx + sz * sz || 1e-9; let t = ((x - x1) * sx + (z - z1) * sz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x1 + sx * t - x, z1 + sz * t - z); };
  // is a map point on a street (cls 0-1), any paved way (cls 0-5), or nothing?
  // segments bucketed on a 10 m grid (by their bounds plus half-width) so point queries test only their cell
  const SG = 10, sgrid = new Map();
  segs.forEach((sg, i) => {
    const [x1, z1, x2, z2, hw] = sg;
    for (let gx = Math.floor((Math.min(x1, x2) - hw) / SG); gx <= Math.floor((Math.max(x1, x2) + hw) / SG); gx++)
      for (let gz = Math.floor((Math.min(z1, z2) - hw) / SG); gz <= Math.floor((Math.max(z1, z2) + hw) / SG); gz++) {
        const k = gx * 65536 + gz; let a = sgrid.get(k); if (!a) sgrid.set(k, a = []); a.push(i);
      }
  });
  // first matching segment in map order, as before (the cell lists keep that order)
  function onWay(x, z, maxCls = 5) { const a = sgrid.get(Math.floor(x / SG) * 65536 + Math.floor(z / SG)); if (!a) return -1; for (const i of a) { const sg = segs[i]; if (sg[5] <= maxCls && segDist(x, z, sg) < sg[4]) return sg[5]; } return -1; }
  // distance along the map ray from (x,z) to the first paved way; Infinity if none within max
  function probe(x, z, nx, nz, max = 30, maxCls = 5) { for (let t = 0.3; t <= max; t += 0.3) if (onWay(x + nx * t, z + nz * t, maxCls) >= 0) return t; return Infinity; }
  // the nearest through street (cls 0-1) to a map point: distance and the unit direction toward it
  function nearestStreet(x, z) {
    let best = null, bd = 1e9;
    for (const sg of segs) {
      if (sg[5] > 1) continue;
      const [x1, z1, x2, z2] = sg, sx = x2 - x1, sz = z2 - z1, l2 = sx * sx + sz * sz || 1e-9; let t = ((x - x1) * sx + (z - z1) * sz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = x1 + sx * t, pz = z1 + sz * t, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; best = { d, dx: (px - x) / (d || 1), dz: (pz - z) / (d || 1) }; }
    }
    return best;
  }

  // ---------------------------------------------------------------- generic bits
  const band = (M, c, ring, y0, y1, out = 0.06) => H.ext(M, c, kit.offset(ring, out), y0, y1, [kit.offset(ring, -0.25)]);
  function strip(M, c, a, b, w, n, lift = 0.03) {
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    let s = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    const l = Math.hypot(...s) || 1; s = s.map(v => v / l * w / 2);
    const o = n.map(v => v * lift / (Math.hypot(...n) || 1));
    const P = (p, k) => [p[0] + s[0] * k + o[0], p[1] + s[1] * k + o[1], p[2] + s[2] * k + o[2]];
    H.quad(M, c, P(a, -1), P(b, -1), P(b, 1), P(a, 1), n);
  }
  function disc(M, c, F, u, y, r, dep, seg = 10) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      H.tri(M, c, F.P(u, y, dep), F.P(u + Math.cos(a0) * r, y + Math.sin(a0) * r, dep), F.P(u + Math.cos(a1) * r, y + Math.sin(a1) * r, dep), F.n);
    }
  }
  // a wall with polygon openings (arches, lancets): holes [{ pts: [[u, y]...], D, g (glass colour or null), rc, rM }]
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
  // a triangular gable wall (u0..u1 at eave y0 up to the apex) with polygon openings
  function gwall(M, c, F, u0, u1, y0, yA, holes = [], dep = 0) {
    const um = (u0 + u1) / 2, sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(um, yA)]);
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
  // a wall of any outline [[u, y]...] on frame F with polygon openings
  function swall(M, c, F, outline, holes = [], dep = 0) {
    const sh = new THREE.Shape(outline.map(([u, y]) => new V2(u, y)));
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
  // arch outlines: round (semicircle on the springing line ys) or pointed (radius k * w)
  function archPts(u, w, y0, ys, kind = 'round', k = 0.8, seg = 8) {
    const a = u - w / 2, b = u + w / 2, p = [[a, y0], [b, y0], [b, ys]];
    if (kind === 'round') { for (let i = 1; i < seg; i++) { const t = i / seg * Math.PI; p.push([u + Math.cos(t) * w / 2, ys + Math.sin(t) * w / 2]); } }
    else {
      const r = k * w, cR = b - r, cL = a + r, tA = Math.acos(Math.max(-1, Math.min(1, (u - cR) / r))), hs = seg / 2;
      for (let i = 1; i <= hs; i++) { const t = i / hs * tA; p.push([cR + Math.cos(t) * r, ys + Math.sin(t) * r]); }
      for (let i = hs - 1; i >= 1; i--) { const t = Math.PI - i / hs * tA; p.push([cL + Math.cos(t) * r, ys + Math.sin(t) * r]); }
    }
    p.push([a, ys]); return p;
  }
  // a walk of width w from a to b (any direction), flat at y
  function walkAB(a, b, w = 1.6, c = C.pave, y = 0.035) {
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
  // the front edge of a local ring facing local direction (nx, nz): the frontmost long edge
  function frontEdge(ring, nx, nz, minL = 4) {
    const es = H.ringFrames(ring).filter(e => e.F.n[0] * nx + e.F.n[2] * nz > 0.9 && e.L >= minL);
    if (!es.length) return null;
    const proj = (e) => e.F.px * nx + e.F.pz * nz, far = Math.max(...es.map(proj));
    return es.filter(e => proj(e) > far - 2.5).sort((a, b) => b.L - a.L)[0];
  }

  // ---------------------------------------------------------------- roofs
  // a gable over a rectangle with eave and rake overhangs, its underside in the soffit's colour; the end triangles in
  // endM/endC (brick, stucco)
  function gableRoof(x0, x1, z0, z1, y, pitch, alongX, o = {}) {
    const ov = o.ov ?? 0.4, rk = o.rake ?? 0.3, rc = o.roof || C.slate, endM = o.endM || BR, endC = o.endC || C.brick, fasc = o.fasc || C.white;
    const hw = (alongX ? z1 - z0 : x1 - x0) / 2, yt = y + pitch * hw, ye = y - ov * pitch;
    if (alongX) {
      const zm = (z0 + z1) / 2, X0 = x0 - rk, X1 = x1 + rk, so = o.soffit || C.whiteS;
      H.sheet(RF, rc, [X0, ye, z0 - ov], [X1, ye, z0 - ov], [X1, yt, zm], [X0, yt, zm], [0, 1, -1 / pitch], 0.04, so);
      H.sheet(RF, rc, [X1, ye, z1 + ov], [X0, ye, z1 + ov], [X0, yt, zm], [X1, yt, zm], [0, 1, 1 / pitch], 0.04, so);
      if (!o.noEnds) for (const [x, s] of [[x0, -1], [x1, 1]]) {
        H.tri(endM, endC, [x, y, z0], [x, y, z1], [x, yt, zm], [s, 0, 0]);
        H.beam(TR, fasc, [x + s * rk, ye - 0.05, z0 - ov], [x + s * rk, yt + 0.02, zm], 0.06, 0.28, [s, 0, 0]);
        H.beam(TR, fasc, [x + s * rk, ye - 0.05, z1 + ov], [x + s * rk, yt + 0.02, zm], 0.06, 0.28, [s, 0, 0]);
      }
      H.quad(TR, o.soffit || C.whiteS, [X0, y - 0.2, z0 - ov], [X1, y - 0.2, z0 - ov], [X1, y - 0.2, z1 + ov], [X0, y - 0.2, z1 + ov], [0, -1, 0]);
      for (const [z, n] of [[z0 - ov, -1], [z1 + ov, 1]]) H.quad(TR, fasc, [X0, ye - 0.22, z], [X1, ye - 0.22, z], [X1, ye + 0.02, z], [X0, ye + 0.02, z], [0, 0, n]);
    } else {
      const xm = (x0 + x1) / 2, Z0 = z0 - rk, Z1 = z1 + rk, so = o.soffit || C.whiteS;
      H.sheet(RF, rc, [x0 - ov, ye, Z1], [x0 - ov, ye, Z0], [xm, yt, Z0], [xm, yt, Z1], [-1 / pitch, 1, 0], 0.04, so);
      H.sheet(RF, rc, [x1 + ov, ye, Z0], [x1 + ov, ye, Z1], [xm, yt, Z1], [xm, yt, Z0], [1 / pitch, 1, 0], 0.04, so);
      if (!o.noEnds) for (const [z, s] of [[z0, -1], [z1, 1]]) {
        H.tri(endM, endC, [x0, y, z], [x1, y, z], [xm, yt, z], [0, 0, s]);
        H.beam(TR, fasc, [x0 - ov, ye - 0.05, z + s * rk], [xm, yt + 0.02, z + s * rk], 0.06, 0.28, [0, 0, s]);
        H.beam(TR, fasc, [x1 + ov, ye - 0.05, z + s * rk], [xm, yt + 0.02, z + s * rk], 0.06, 0.28, [0, 0, s]);
      }
      H.quad(TR, o.soffit || C.whiteS, [x0 - ov, y - 0.2, Z0], [x1 + ov, y - 0.2, Z0], [x1 + ov, y - 0.2, Z1], [x0 - ov, y - 0.2, Z1], [0, -1, 0]);
      for (const [x, n] of [[x0 - ov, -1], [x1 + ov, 1]]) H.quad(TR, fasc, [x, ye - 0.22, Z0], [x, ye - 0.22, Z1], [x, ye + 0.02, Z1], [x, ye + 0.02, Z0], [n, 0, 0]);
    }
    return yt;
  }
  // half-timbering on a gable end (stucco triangle already drawn): posts, a collar, braces; F faces out of the gable
  function timberGable(F, u0, u1, y0, yA, dep = -0.04) {
    const um = (u0 + u1) / 2, n = F.n, c = C.timber;
    const at = (u) => y0 + (yA - y0) * (1 - Math.abs(u - um) / ((u1 - u0) / 2));
    strip(MT, c, F.P(u0, y0 + 0.1, dep), F.P(u1, y0 + 0.1, dep), 0.22, n, 0.01);
    for (const f of [0.18, 0.34, 0.5, 0.66, 0.82]) { const u = u0 + (u1 - u0) * f, yt = at(u) - 0.15; if (yt > y0 + 0.5) strip(MT, c, F.P(u, y0 + 0.1, dep), F.P(u, yt, dep), 0.16, n, 0.01); }
    const yc = y0 + (yA - y0) * 0.45, uc = (yA - yc) / (yA - y0) * (u1 - u0) / 2;
    strip(MT, c, F.P(um - uc, yc, dep), F.P(um + uc, yc, dep), 0.16, n, 0.01);
    strip(MT, c, F.P(u0 + (u1 - u0) * 0.18, y0 + 0.2, dep), F.P(um, yc, dep), 0.13, n, 0.01);
    strip(MT, c, F.P(u1 - (u1 - u0) * 0.18, y0 + 0.2, dep), F.P(um, yc, dep), 0.13, n, 0.01);
  }

  // ---------------------------------------------------------------- Georgian pieces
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
    H.sheet(RF, sl, a, b, b2, a2, [-F.d[0], 1, -F.d[2]], 0.03, wc); H.sheet(RF, sl, b, c, c2, b2, [F.d[0], 1, F.d[2]], 0.03, wc);
    H.tri(TR, wc, F.P(u - w / 2, yTop, sb - 0.01), F.P(u + w / 2, yTop, sb - 0.01), F.P(u, yR - 0.04, sb - 0.01), F.n);
    H.tri(TR, wc, a, c, b, F.n);
  }
  // an eyebrow (round-topped) dormer for the French-style roofs
  function roundDormer(F, u, eaveY, pitch, o = {}) {
    const r = o.r ?? 0.6, sb = o.sb ?? 1.0, yc = eaveY + sb * pitch + r + 0.1, back = (yc + r + 0.2 - eaveY) / pitch, sl = o.slate || C.slate, wc = o.white || C.white;
    const P = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI; P.push([u + Math.cos(t) * (r + 0.15), yc + Math.sin(t) * (r + 0.15)]); }
    // cheek box + curved roof as a 6-facet barrel
    H.fbx(TR, wc, F, u - r - 0.15, u + r + 0.15, eaveY, yc, sb, back);
    for (let i = 0; i < 6; i++) { const a = P[i], b = P[i + 1]; H.quad(RF, sl, F.P(a[0], a[1], sb - 0.05), F.P(b[0], b[1], sb - 0.05), F.P(b[0], b[1], back), F.P(a[0], a[1], back), [F.n[0] * 0 + (a[0] + b[0] - 2 * u) * F.d[0], a[1] + b[1] - 2 * yc, (a[0] + b[0] - 2 * u) * F.d[2]]); }
    const face = [[u - r - 0.15, eaveY + sb * pitch], [u + r + 0.15, eaveY + sb * pitch], ...P.slice(0, 7).map(p => p)];
    pwall(TR, wc, F, u - r - 0.15, u + r + 0.15, eaveY + sb * pitch, yc, [], sb - 0.01);
    const sh = new THREE.Shape(P.map(([a, b]) => new V2(a, b))); const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -(sb - 0.01)); g.applyMatrix4(F.m); H.add(TR, g, wc);
    disc(GL, C.glass, F, u, yc, r * 0.82, sb - 0.03, 8);
    strip(MT, wc, F.P(u, yc - r * 0.8, sb - 0.04), F.P(u, yc + r * 0.8, sb - 0.04), 0.05, F.n, 0.005);
    void face;
  }
  // a shed dormer: a wide box with a ribbon of sashes under a low lean-to roof (Tudor and Collegiate houses)
  function shedDormer(F, u, eaveY, pitch, o = {}) {
    const w = o.w ?? 3.2, fh = o.h ?? 1.35, sb = o.sb ?? 1.0, yb = eaveY + sb * pitch, yTop = yb + fh, back = (yTop + 0.25 - eaveY) / pitch;
    const wc = o.white || C.white, sl = o.slate || C.slate, cheek = o.cheek || wc;
    H.fbx(o.cheekM || TR, cheek, F, u - w / 2, u + w / 2, eaveY, yTop, sb, back);
    const n = Math.max(2, Math.round(w / 0.85)), h = { u0: u - w / 2 + 0.18, u1: u + w / 2 - 0.18, y0: yb + 0.14, y1: yTop - 0.12 };
    H.fq(GL, C.glass, F, h.u0, h.u1, h.y0, h.y1, sb - 0.004);
    const ms = []; for (let k = 1; k < n; k++) ms.push(h.u0 + (h.u1 - h.u0) * k / n);
    H.sash(MT, o.frame || wc, F, h, sb - 0.012, 0.06, ms, [], 0.07);
    H.sheet(RF, sl, F.P(u - w / 2 - 0.15, yTop + 0.03, sb - 0.25), F.P(u + w / 2 + 0.15, yTop + 0.03, sb - 0.25), F.P(u + w / 2 + 0.15, yTop + 0.25 + 0.15, back), F.P(u - w / 2 - 0.15, yTop + 0.25 + 0.15, back), [F.n[0], 3, F.n[2]], 0.03, wc);
  }
  // a small square cupola with louvres and a lead cap (Georgian ridges)
  function cupola(x, z, y, s = 1.4, c = C.white, roof = C.slate) {
    H.bx(TR, c, x - s / 2, x + s / 2, y - 0.6, y + 1.3, z - s / 2, z + s / 2);
    for (const [F, L] of Object.values(H.rectFrames(x - s / 2, x + s / 2, z - s / 2, z + s / 2))) { H.fq(TR, '#3a3d40', F, 0.2, L - 0.2, y + 0.25, y + 1.05, -0.01); for (let yy = y + 0.32; yy < y + 1.0; yy += 0.16) H.fq(TR, c, F, 0.2, L - 0.2, yy, yy + 0.05, -0.03); }
    H.bx(TR, c, x - s / 2 - 0.12, x + s / 2 + 0.12, y + 1.3, y + 1.45, z - s / 2 - 0.12, z + s / 2 + 0.12);
    H.cyl(RF, roof, 0.03, s * 0.78, 1.0, x, y + 1.45, z, 4);
    H.bx(MT, '#3a3a38', x - 0.03, x + 0.03, y + 2.4, y + 3.0, z - 0.03, z + 0.03);
  }
  // a black iron picket fence between brick piers along map points a -> b (DTD, Gregory Towers)
  function ironFence(a, b, o = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1) return;
    const F = H.frame(a[0], a[1], dz / L, -dx / L), h = o.h ?? 1.5, pier = o.pier, step = o.step ?? 6;
    H.fbx(MT, '#1e2022', F, 0, L, h - 0.12, h - 0.06, -0.03, 0.03); H.fbx(MT, '#1e2022', F, 0, L, 0.12, 0.18, -0.03, 0.03);
    for (let u = 0.12; u < L; u += 0.14) { H.fq(MT, '#1e2022', F, u - 0.018, u + 0.018, 0.1, h, 0); H.bq(MT, '#1e2022', F, u - 0.018, u + 0.018, 0.1, h, 0); }
    if (pier) { const n = Math.max(1, Math.round(L / step)); for (let k = 0; k <= n; k++) { const u = L * k / n; H.fbx(BR, pier, F, u - 0.3, u + 0.3, 0, h + 0.35, -0.3, 0.3); H.fbx(TR, C.lime, F, u - 0.36, u + 0.36, h + 0.35, h + 0.47, -0.36, 0.36); } }
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; kit.collideBox(m[0], m[1], L, 0.3, Math.atan2(dz, dx), h);
  }
  function dormers(x0, x1, z0, z1, eaveY, pitch, alongX, o = {}) {
    const R = H.rectFrames(x0, x1, z0, z1), keys = alongX ? ['N', 'S'] : ['E', 'W'], step = o.step ?? 3.3, m = o.margin ?? 3.0;
    for (const k of keys) {
      if (o.only && o.only !== k) continue;
      const [F, L] = R[k], fixed = o.at ? o.at(F) : null;
      if (fixed) { for (const u of fixed) if (u > 1 && u < L - 1) (o.shed ? shedDormer : o.round ? roundDormer : dormer)(F, u, eaveY, pitch, o); continue; }
      const n = Math.floor((L - 2 * m) / step) + 1; if (n < 1 || L - 2 * m < 0) continue;
      const off = (L - (n - 1) * step) / 2;
      for (let i = 0; i < n; i++) { const u = off + i * step; if (o.skip && o.skip(k, u, F)) continue; (o.shed ? shedDormer : o.round ? roundDormer : dormer)(F, u, eaveY, pitch, o); }
    }
  }
  function chimney(x, z, y0, y1, w = 1.2, d = 0.8, brick = C.brick) {
    H.bx(BR, brick, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2);
    H.bx(TR, C.lime, x - w / 2 - 0.1, x + w / 2 + 0.1, y1, y1 + 0.22, z - d / 2 - 0.1, z + d / 2 + 0.1);
    for (const s of [-1, 1]) H.cyl(TR, '#8a6a55', 0.13, 0.13, 0.45, x + s * w * 0.22, y1 + 0.22, z, 6);
  }
  // Greek letters (and digits / Latin capitals) as raised blocks on frame F, centred at u, baseline y, cap height ch
  function text(M, c, F, str, u, y, ch, dep = 0, th = 0.05, gapK = 1.1) {
    const s = ch / 7, gap = s * gapK * (str.length <= 4 ? 2.2 : 1);
    const chars = [...str.toUpperCase()].map(k => GREEK[k] || k);
    const wOf = (k) => (GLYPH[k] ? 5 : k === 'I' ? 3 : k === ' ' ? 2 : k === '.' || k === "'" ? 1 : k === '-' ? 3 : 5) * s;
    let x = u - (chars.reduce((w, k) => w + wOf(k) + gap, -gap)) / 2;
    for (const k of chars) {
      const w = wOf(k);
      if (GLYPH[k]) {
        GLYPH[k].forEach((row, r) => { let i = 0; while (i < 5) { if (row[i] === '1') { let e = i; while (e + 1 < 5 && row[e + 1] === '1') e++; H.fbx(M, c, F, x + i * s, x + (e + 1) * s, y + (6 - r) * s, y + (7 - r) * s, dep - th, dep); i = e + 1; } else i++; } });
      } else if (k !== ' ') H.letters(M, c, F, k, x + w / 2, y, ch, dep, th);
      x += w + gap;
    }
    return x;
  }
  // a white columned portico over the door at u on frame F. o: w, d, yb (column top), cols (2/4/6), letters,
  // balcony (one storey with a railed deck) or a pediment, lc (letter colour)
  function portico(F, u, o = {}) {
    const w = o.w ?? 5.0, d = o.d ?? 2.6, yb = o.yb ?? 3.6, wc = C.white, cols = (c => (o.cols ?? 4) % 2 === 0 && c % 2 ? c - 1 : c)(Math.max(2, Math.min(o.cols ?? 4, Math.floor((o.w ?? 5.0) / 1.45) + 1))), ent = o.ent ?? 0.75;
    const us = []; for (let i = 0; i < cols; i++) us.push(u - w / 2 + w * i / (cols - 1));
    const r = Math.min(0.32, 0.13 + yb * 0.022);
    for (const cu of us) {
      H.fcyl(TR, wc, F, cu, -d + 0.4, r, 0.34, yb - 0.3, 10);
      H.fbx(TR, wc, F, cu - r - 0.08, cu + r + 0.08, 0.17, 0.34, -d + 0.4 - r - 0.08, -d + 0.4 + r + 0.08);
      H.fbx(TR, wc, F, cu - r - 0.07, cu + r + 0.07, yb - 0.32, yb - 0.12, -d + 0.4 - r - 0.07, -d + 0.4 + r + 0.07);
    }
    // pilasters on the wall behind the end columns
    for (const cu of [us[0], us[us.length - 1]]) H.slab(TR, wc, F, cu - 0.25, cu + 0.25, 0.34, yb - 0.12, -0.08, 0);
    // entablature (frieze tall enough for letters), soffit
    H.fbx(TR, wc, F, u - w / 2 - 0.45, u + w / 2 + 0.45, yb - 0.12, yb - 0.12 + ent, -d - 0.05, 0);
    H.fbx(TR, C.whiteS, F, u - w / 2 - 0.55, u + w / 2 + 0.55, yb - 0.12 + ent, yb + ent, -d - 0.15, 0);
    const yTop = yb + ent;
    if (o.letters) text(MT, o.lc || C.navy, F, o.letters, u, yb - 0.12 + ent * 0.16, ent * 0.68, -d - 0.05, 0.05);
    if (o.balcony) {
      const yr = yTop, y1 = yr + 0.95;
      H.fbx(MT, wc, F, u - w / 2 - 0.4, u + w / 2 + 0.4, y1 - 0.1, y1, -d, -d + 0.12);
      H.fbx(MT, wc, F, u - w / 2 - 0.4, u + w / 2 + 0.4, yr, yr + 0.12, -d, -d + 0.12);
      for (const s of [-1, 1]) { const uu = u + s * (w / 2 + 0.34); H.fbx(MT, wc, F, uu - 0.06, uu + 0.06, y1 - 0.1, y1, -d, 0); H.fbx(MT, wc, F, uu - 0.06, uu + 0.06, yr, y1, -d, -d + 0.12); }
      for (let uu = u - w / 2 - 0.25; uu <= u + w / 2 + 0.26; uu += 0.34) H.fbx(MT, wc, F, uu - 0.035, uu + 0.035, yr + 0.12, y1 - 0.1, -d + 0.03, -d + 0.09);
    } else if (o.flat) {
      // a flat-roofed portico: a deep cornice over the entablature, the roof behind it
      H.fbx(TR, wc, F, u - w / 2 - 0.6, u + w / 2 + 0.6, yTop, yTop + 0.3, -d - 0.25, 0);
      H.fbx(TR, C.whiteS, F, u - w / 2 - 0.45, u + w / 2 + 0.45, yTop + 0.3, yTop + 0.75, -d - 0.05, 0);
    } else {
      const e = w / 2 + 0.6, pr = e * (o.pp ?? 0.36);
      const a = F.P(u - e, yTop, -d - 0.15), b = F.P(u, yTop + pr, -d - 0.15), c = F.P(u + e, yTop, -d - 0.15);
      H.tri(TR, wc, a, c, b, F.n);
      const back = o.back ?? 0.3, a2 = F.P(u - e, yTop, back), b2 = F.P(u, yTop + pr, back), c2 = F.P(u + e, yTop, back);
      H.sheet(RF, o.roof || C.slate, F.P(u - e - 0.1, yTop - 0.04, -d - 0.25), F.P(u, yTop + pr + 0.08, -d - 0.25), b2, a2, [-F.d[0], 1, -F.d[2]]);
      H.sheet(RF, o.roof || C.slate, F.P(u, yTop + pr + 0.08, -d - 0.25), F.P(u + e + 0.1, yTop - 0.04, -d - 0.25), c2, b2, [F.d[0], 1, F.d[2]]);
      if (o.oculus !== false && pr > 0.9) { disc(TR, C.whiteS, F, u, yTop + pr * 0.4, Math.min(0.5, pr * 0.28), -d - 0.17, 10); }
    }
    // lanterns either side of the door
    for (const s of [-1, 1]) { const uu = u + s * 1.25; H.fbx(MT, C.black, F, uu - 0.12, uu + 0.12, 2.25, 2.75, -0.24, 0); H.fbx(GW, '#ffe2a8', F, uu - 0.09, uu + 0.09, 2.3, 2.66, -0.25, -0.02); }
    // steps and the porch floor
    H.slab(TR, C.conc, F, u - w / 2 - 0.6, u + w / 2 + 0.6, 0, 0.17, -d - 0.9, 0);
    H.slab(TR, C.conc, F, u - w / 2 - 0.4, u + w / 2 + 0.4, 0.17, 0.34, -d - 0.35, 0);
    { const p = F.P(u, 0, -d / 2 - 0.4); const ax = Math.abs(F.d[0]) > 0.5; const lw = w + 1.2, ld = d + 0.9; cBox(p[0], p[2], ax ? lw : ld, ax ? ld : lw, 0.34); }
    for (const cu of us) { const q = F.P(cu, 0, -d + 0.4); cCirc(q[0], q[2], r + 0.05, yb); }
    return yTop;
  }
  // a front gable (pediment) crossing the main roof: tympanum, white raking cornice, an oculus; F the eave frame
  function pediment(F, u, w, eaveY, mp, gp = 0.55, o = {}) {
    const rise = w / 2 * gp, yR = eaveY + rise, back = rise / mp + 0.4, ov = 0.35, rc = o.roof || C.slate;
    const a = F.P(u - w / 2 - ov, eaveY - ov * gp, -0.32), b = F.P(u, yR + 0.12, -0.32), c = F.P(u + w / 2 + ov, eaveY - ov * gp, -0.32);
    const a2 = F.P(u - w / 2 - ov, eaveY - ov * gp, back), b2 = F.P(u, yR + 0.12, back), c2 = F.P(u + w / 2 + ov, eaveY - ov * gp, back);
    H.sheet(RF, rc, a, b, b2, a2, [-F.d[0], 1, -F.d[2]], 0.04, C.whiteS); H.sheet(RF, rc, b, c, c2, b2, [F.d[0], 1, F.d[2]], 0.04, C.whiteS);
    H.tri(o.tymM || BR, o.tym || C.brick, F.P(u - w / 2, eaveY, 0), F.P(u + w / 2, eaveY, 0), F.P(u, yR, 0), F.n);
    if (o.timber) timberGable(F, u - w / 2, u + w / 2, eaveY, yR, -0.03);
    else {
      const cc = o.cope || C.white;
      H.beam(TR, cc, F.P(u - w / 2 - 0.2, eaveY - 0.05, -0.18), F.P(u, yR + 0.05, -0.18), 0.32, 0.3, F.n);
      H.beam(TR, cc, F.P(u + w / 2 + 0.2, eaveY - 0.05, -0.18), F.P(u, yR + 0.05, -0.18), 0.32, 0.3, F.n);
      if (!o.win && o.oculus !== false && rise > 1.2) { disc(TR, C.white, F, u, eaveY + rise * 0.42, 0.62, -0.02, 12); disc(GL, C.glass, F, u, eaveY + rise * 0.42, 0.48, -0.03, 12); }
    }
    // a window in the gable (attic room): a pair of sashes in a stone or white surround
    if (o.win && rise > 1.6) {
      const ww = Math.min(1.8, w * 0.3), y0 = eaveY + 0.35, y1 = Math.min(eaveY + rise * 0.55, y0 + 1.6), h = { u0: u - ww / 2, u1: u + ww / 2, y0, y1 };
      H.fq(TR, o.winC || C.white, F, h.u0 - 0.14, h.u1 + 0.14, y0 - 0.14, y1 + 0.14, -0.035);
      H.fq(GL, C.glass, F, h.u0, h.u1, y0, y1, -0.047);
      H.sash(MT, o.frame || C.white, F, h, -0.059, 0.06, [u], [(y0 + y1) / 2], 0.05);
    }
    return yR;
  }

  // ---------------------------------------------------------------- cheap facades for the tall and modern buildings
  // windows drawn as glass panes a hair proud of a plain wall, in a darker frame: 4 triangles a window.
  // ring: local outline; o: { y0 (first floor), fh (floor height), n (floors), bay, ww (window width), wh (height),
  //   sill (above floor), frame, skip(u, F, e) }
  function gridWindows(ring, o) {
    const fh = o.fh ?? 3.1, n = o.n, bay = o.bay ?? 3.0, ww = o.ww ?? 1.6, wh = o.wh ?? 1.7, sill = o.sill ?? 0.8, y0 = o.y0 ?? 0, fc = o.frame || '#30363a', out = o.out ?? 0;
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e; const nb = Math.floor((L - 0.6) / bay); if (nb < 1) continue;
      const st = L / nb;
      for (let k = 0; k < nb; k++) {
        const u = st * (k + 0.5); if (o.skip && o.skip(u, F, e)) continue;
        for (let f = 0; f < n; f++) {
          const y = y0 + f * fh + sill; if (o.skipF && o.skipF(f, u, F, e)) continue;
          // frame 2 cm off the wall, glass 2.5 cm off the frame (at 1.5 cm the layers fought from ~150 m)
          H.fq(MT, fc, F, u - ww / 2 - 0.07, u + ww / 2 + 0.07, y - 0.07, y + wh + 0.07, -0.02 - out);
          H.fq(GL, o.glass || C.glassT, F, u - ww / 2, u + ww / 2, y, y + wh, -0.045 - out);
        }
      }
    }
  }

  // does this wall (frame F, length L, in the current frame) look onto a street within 'reach' metres?
  function streetFacing(F, e, reach = 30) {
    for (const f of [0.25, 0.5, 0.75]) {
      const m = F.P(e.L * f, 0, -0.6), [x, z] = W(m[0], m[2]), [nx, nz] = Wd(F.n[0], F.n[2]);
      if (Number.isFinite(probe(x, z, nx, nz, reach, 1))) return true;
    }
    return false;
  }
  // ---------------------------------------------------------------- brick walls with windows, two levels of detail
  // Like hall-kit's hall() (same window rhythm, zones and classic door). Every wall gets real recessed openings with a
  // sash, a sill and a head (round 11: alleys, side yards and lots are seen too); the walls detail() picks (the street
  // fronts) add muntin grids. detail() returning 'flat' keeps the old flush panes (hidden courts only).
  // o: { floors, top, base, stoneTop, brick, trim, frame, ww, gw (ground width factor), bay, sill, gSill, head, heads,
  //      muntins, pairEvery, doors: [[x, z]], skipZones: [[x0, x1, z0, z1]], detail(F, e) -> bool, doorC, glass }
  // hall-kit's wall() without the triangulator: the face is cut into vertical strips at every opening edge and each
  // strip is filled between its openings with quads (rectangular openings only). Same reveals and glass.
  function gridWall(M, c, F, u0, u1, y0, y1, dep, holes) {
    if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
    if (!holes.length) { H.fq(M, c, F, u0, u1, y0, y1, dep); return; }
    const us = [u0, u1]; for (const h of holes) us.push(Math.max(u0, Math.min(u1, h.u0)), Math.max(u0, Math.min(u1, h.u1)));
    us.sort((a, b) => a - b);
    for (let i = 0; i + 1 < us.length; i++) {
      const a = us[i], b = us[i + 1]; if (b - a < 1e-4) continue;
      const m = (a + b) / 2, hs = holes.filter(h => h.u0 < m && h.u1 > m).map(h => [Math.max(y0, h.y0), Math.min(y1, h.y1)]).sort((p, q) => p[0] - q[0]);
      let y = y0;
      for (const [ha, hb] of hs) { if (ha - y > 1e-4) H.fq(M, c, F, a, b, y, ha, dep); y = Math.max(y, hb); }
      if (y1 - y > 1e-4) H.fq(M, c, F, a, b, y, y1, dep);
    }
    for (const h of holes) {
      const D = h.D ?? 0.22, rc = h.rc || c, RM = h.rM || M;
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        if (h.skip && h.skip.includes(i)) continue;
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        H.quad(RM, rc, F.P(a[0], a[1], dep), F.P(b[0], b[1], dep), F.P(b[0], b[1], dep + D), F.P(a[0], a[1], dep + D), [F.d[0] * (cu - mu), cy - my, F.d[2] * (cu - mu)]);
      }
      if (h.g !== null) H.fq(GL, h.g || '#1d262b', F, h.u0, h.u1, h.y0, h.y1, dep + D);
    }
  }
  function lean(ring, o) {
    const fl = o.floors, top = o.top, nF = fl.length, trim = o.trim || C.lime, frm = o.frame || C.white, brick = o.brick;
    const wTop = (f) => (f + 1 < nF ? fl[f + 1] : top - 0.9);
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e, dv = o.detail ? o.detail(F, e) : true, det = dv !== 'flat', full = dv === true;
      const doors = [];
      for (const [x, z] of o.doors || []) {
        const P0 = F.P(0, 0), u = (x - P0[0]) * F.d[0] + (z - P0[2]) * F.d[2], off = Math.abs((x - P0[0]) * F.n[0] + (z - P0[2]) * F.n[2]);
        if (u > 1.6 && u < L - 1.6 && off < 1.5) doors.push(u);
      }
      const skipU = [];
      for (const [x0, x1, z0, z1] of o.skipZones || []) {
        let t0 = 0, t1 = 1; const P0 = F.P(0, 0), P1 = F.P(L, 0), dx = P1[0] - P0[0], dz = P1[2] - P0[2];
        for (const [p, d, lo, hi] of [[P0[0], dx, x0, x1], [P0[2], dz, z0, z1]]) {
          if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { t0 = 1; t1 = 0; } } else { let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
        }
        if (t1 > t0) skipU.push([t0 * L, t1 * L]);
      }
      const wins = [], n = Math.floor((L - 1.2) / (o.bay || 3.3));
      if (n >= 1) {
        const st = (L - 0.4) / n;
        for (let k = 0; k < n; k++) {
          const u = 0.2 + st * (k + 0.5);
          if (!doors.every(d => Math.abs(d - u) > 2.4) || skipU.some(([a, b]) => u > a - 1.2 && u < b + 1.2)) continue;
          const w = Math.min(st - 0.5, (o.pairEvery && k % o.pairEvery === o.pairEvery - 1) ? (o.ww || 1.3) * 1.9 : (o.ww || 1.3));
          wins.push({ u, w, wg: Math.min(st - 0.4, w * (o.gw ?? 1.0)) });
        }
      }
      const holes = [];
      for (let f = 0; f < nF; f++) {
        const isG = f === 0, y0 = isG ? fl[0] + (o.gSill ?? 0.9) : fl[f] + (o.sill ?? 0.85), y1 = isG ? wTop(0) - 0.55 : wTop(f) - (o.head ?? 0.55);
        for (const w of wins) { const ww = isG ? w.wg : w.w; holes.push({ u0: w.u - ww / 2, u1: w.u + ww / 2, y0, y1 }); }
      }
      const yb = o.base ?? 0.7, yst = o.stoneTop ?? top;
      const zones = [[0, yb, o.baseC || trim, TR], [yb, yst, brick, o.wallM || BR], [yst, top, o.topC || trim, o.topM || TR]].filter(z => z[1] - z[0] > 0.01);
      for (const [y0, y1, c, M] of zones) {
        const hs = [];
        if (det) {
          for (const h of holes) if (h.y0 >= y0 - 1e-6 && h.y1 <= y1 + 1e-6) hs.push({ ...h, D: 0.2, rc: trim, rM: TR, g: o.glass || C.glass });
          for (const d of doors) { if (y0 < 3.0 && y1 > 0) hs.push({ u0: d - 1.6, u1: d + 1.6, y0: Math.max(0, y0), y1: Math.min(3.0, y1), D: 0.35, rc: trim, rM: TR, g: null, skip: [y0 > 0 ? 0 : -1, y1 < 3.0 ? 2 : -1] }); }
        }
        gridWall(M, c, F, 0, L, y0, y1, 0, hs);
      }
      for (const h of holes) {
        if (det) {
          if (o.muntins && full) {
            const w = h.u1 - h.u0, ht = h.y1 - h.y0, ms = [], ts = [];
            for (let k = 1; k < 3; k++) ms.push(h.u0 + w * k / 3);
            for (const t of [0.25, 0.5, 0.75]) ts.push(h.y0 + ht * t);
            H.sash(MT, frm, F, h, 0.17, 0.08, ms, ts, 0.035);
          } else H.sash(MT, frm, F, h, 0.17, 0.075, h.u1 - h.u0 > 2 ? [(h.u0 + h.u1) / 2] : [], [h.y0 + (h.y1 - h.y0) * 0.45]);
          H.slab(TR, o.sillC || trim, F, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.13, h.y0, -0.06, 0.18);
          if (o.heads && h.y1 > yb && h.y1 < yst) { H.fq(TR, trim, F, h.u0 - 0.12, h.u1 + 0.12, h.y1, h.y1 + 0.24, -0.02); H.hq(TR, trim, F, h.u0 - 0.12, h.u1 + 0.12, h.y1 + 0.24, -0.02, 0, 1); }
          if (o.shutters) for (const s of [-1, 1]) H.fq(MT, o.shutters, F, s < 0 ? h.u0 - 0.5 : h.u1 + 0.06, s < 0 ? h.u0 - 0.06 : h.u1 + 0.5, h.y0, h.y1, -0.03);
        } else {
          H.fq(MT, frm, F, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.06, h.y1 + 0.06, -0.012);
          H.fq(GL, o.glass || C.glass, F, h.u0 + 0.02, h.u1 - 0.02, h.y0 + 0.02, h.y1 - 0.02, -0.02);
          H.fq(MT, frm, F, h.u0 + 0.02, h.u1 - 0.02, h.y0 + (h.y1 - h.y0) * 0.45 - 0.035, h.y0 + (h.y1 - h.y0) * 0.45 + 0.035, -0.025);
          H.fq(TR, o.sillC || trim, F, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.14, h.y0 - 0.04, -0.06); H.hq(TR, o.sillC || trim, F, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.04, -0.06, 0, 1);
        }
      }
      // classic door: a panelled pair under a fanlight, white pilasters and a pediment, steps
      for (const d of doors) {
        const h = { u0: d - 1.6, u1: d + 1.6 }, dc = o.doorC || C.green, at = F.P(d, 0, 0);
        kit.entrance(at[0], at[2], F.n[0], F.n[2]);
        H.door(F, d, 0.35, { w: 3.2, h: 2.66, y0: 0.34, leaf: 2.1, wood: true, frame: frm, door: dc, pullC: '#b08d4a', glass: C.glass }); H.slab(TR, C.conc, F, h.u0, h.u1, 0, 0.34, 0, 0.36);
        for (const u of [h.u0 - 0.55, h.u1 + 0.05]) H.slab(MT, frm, F, u, u + 0.5, 0, 3.3, -0.14, 0);
        H.slab(MT, frm, F, h.u0 - 0.7, h.u1 + 0.7, 3.3, 3.65, -0.24, 0);
        const p0 = F.P(h.u0 - 0.7, 3.65, -0.24), p1 = F.P(h.u1 + 0.7, 3.65, -0.24), pm = F.P(d, 4.35, -0.24);
        H.tri(MT, frm, p0, p1, pm, F.n);
        const q0 = F.P(h.u0 - 0.7, 3.65, 0), q1 = F.P(h.u1 + 0.7, 3.65, 0), qm = F.P(d, 4.35, 0);
        H.quad(MT, frm, p0, pm, qm, q0, [-F.d[0], 1, -F.d[2]]); H.quad(MT, frm, pm, p1, q1, qm, [F.d[0], 1, F.d[2]]);
        H.slab(TR, C.conc, F, h.u0 - 1.0, h.u1 + 1.0, 0, 0.17, -1.4, 0); H.slab(TR, C.conc, F, h.u0 - 0.7, h.u1 + 0.7, 0.17, 0.34, -0.8, 0);
      }
    }
  }

  // ---------------------------------------------------------------- finishing: the stone and siding meshes
  // (generators, like the build: they pause between colours and meshes)
  function* finishExtra(group) {
    let tris = 0;
    for (const [M, kind, name] of [[ST, 7, 'west-greek-stone'], [SD, 3, 'west-greek-siding']]) {
      for (const [c, T] of Object.entries(M.t)) { if (!T.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.done(), 3)); g.computeVertexNormals(); kit.tint(g, c); M.g.push(g); yield; }
      M.t = {};
      if (!M.g.length) continue;
      for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
      const m = yield* kit.mergeSteps(M.g, kit.material({ color: '#ffffff', kind, rough: 0.9, vertexColors: true }), { shadow: true }); m.name = name; group.add(m);
      tris += m.geometry.attributes.position.count / 3;
      yield;
    }
    return tris;
  }
  // ---------------------------------------------------------------- finishing: the glow mesh
  function* finishGW(group) {
    for (const [c, T] of Object.entries(GW.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.done(), 3)); g.computeVertexNormals(); kit.tint(g, c); GW.g.push(g);
      yield;
    }
    GW.t = {};
    if (!GW.g.length) return null;
    const mat = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.5, emissive: new THREE.Color('#ffd9a0'), emissiveIntensity: 0.05 }));
    const m = yield* kit.mergeSteps(GW.g, mat, { shadow: false }); m.name = 'west-greek-glow';
    group.add(m);
    return { mat, tris: m.geometry.attributes.position.count / 3, update: () => { const nt = U.uNight ? U.uNight.value : 0; mat.emissiveIntensity = 0.05 + 1.8 * nt; } };
  }

  return { C, GW, ST, SD, finishExtra, gridWall, rnd, frameOf, inFrame, W, cBox, cCirc, shrub, tree, vegCount: () => nVeg, onWay, probe, nearestStreet, band, strip, disc, pwall, gwall, swall, archPts, walkAB, edgeAt, frontEdge, gableRoof, timberGable, dormer, roundDormer, shedDormer, cupola, ironFence, dormers, chimney, text, portico, pediment, gridWindows, lean, streetFacing, finishGW };
}
