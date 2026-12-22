// Helpers for campus-fill-east.js (not a landmark module itself, never listed in index.js MODULES).
// Built on facade-kit.js: every building drawn here goes into its four shared buckets (brick, stone, glass, roof), so
// the whole module is four draw calls however many halls it holds.
//  - C: the shared paints (bucket + colour);
//  - site checks against the map (roads and paths, other buildings, map trees) so grounds never land in a lane;
//  - hall(spec): a generic footprint-true hall: walls with punched window rows on every edge, a front door with its
//    dressing, steps and entry walk, water table, string courses and cornice, and a flat, hipped or custom roof;
//  - slopeRoof: a hipped roof on any outline (eaves on an outward offset, a flat deck on an inward one);
//  - portico, shed dormers, rooftop plant, benches, planters and signs.
export function makeParts(F, kit) {
  const { P } = F;
  // Boxes go straight into the triangle soup (12 triangles, outward winding) rather than a BoxGeometry each: this module
  // draws thousands of trims, sills and posts, and the per-box geometry, matrix and tint allocations were most of its
  // build time. The landmark shader patterns from world position, so nothing is lost with the box UVs. Glass keeps
  // facade-kit's own path.
  {
    const fbox0 = F.fbox, box0 = F.box, boxr0 = F.boxr;
    const emit = (p, c, nU, nY, nD) => {   // c(i, j, k) -> corner for i/j/k in {0, 1}; n* = outward normal of the 1 side
      const q = (a, b, cc, d, h) => F.quad(p, a, b, cc, d, h), neg = (v) => [-v[0], -v[1], -v[2]];
      q(c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1), nU); q(c(0, 0, 0), c(0, 0, 1), c(0, 1, 1), c(0, 1, 0), neg(nU));
      q(c(0, 1, 0), c(0, 1, 1), c(1, 1, 1), c(1, 1, 0), nY); q(c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1), neg(nY));
      q(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1), nD); q(c(0, 0, 0), c(0, 1, 0), c(1, 1, 0), c(1, 0, 0), neg(nD));
    };
    F.fbox = (p, fr, u0, u1, y0, y1, d0, d1) => {
      if (p.m === 'glass') return fbox0(p, fr, u0, u1, y0, y1, d0, d1);
      const U = [u0, u1], Y = [y0, y1], D = [d0, d1];
      emit(p, (i, j, k) => fr.P(U[i], Y[j], D[k]), fr.d, [0, 1, 0], [-fr.n[0], 0, -fr.n[2]]);
    };
    F.box = (p, x0, x1, y0, y1, z0, z1) => {
      if (p.m === 'glass') return box0(p, x0, x1, y0, y1, z0, z1);
      const X = [x0, x1], Y = [y0, y1], Z = [z0, z1];
      emit(p, (i, j, k) => [X[i], Y[j], Z[k]], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    };
    F.boxr = (p, cx, cz, w, d, y0, y1, ry = 0) => {
      if (p.m === 'glass') return boxr0(p, cx, cz, w, d, y0, y1, ry);
      const c = Math.cos(ry), s = Math.sin(ry), ux = [c, 0, -s], dz = [s, 0, c], Y = [y0, y1];
      emit(p, (i, j, k) => { const a = (i - 0.5) * w, b = (k - 0.5) * d; return [cx + a * c + b * s, Y[j], cz - a * s + b * c]; }, ux, [0, 1, 0], dz);
    };
    // convex wall-space polygons (window glass, arch heads, gable triangles) as a fan; anything concave goes to earcut
    const fpoly0 = F.fpoly;
    F.fpoly = (p, fr, pts, dep = 0) => {
      const n = pts.length; let sg = 0;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n], c = pts[(i + 2) % n], x = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        if (Math.abs(x) < 1e-9) continue; const t = x > 0 ? 1 : -1; if (sg && t !== sg) return fpoly0(p, fr, pts, dep); sg = t;
      }
      const A = fr.P(pts[0][0], pts[0][1], dep);
      for (let i = 1; i + 1 < n; i++) F.tri(p, A, fr.P(pts[i][0], pts[i][1], dep), fr.P(pts[i + 1][0], pts[i + 1][1], dep), fr.n);
    };
  }
  const world = kit.world;
  const C = {
    brick: P('brick', '#8c4434'), brickDk: P('brick', '#7a3b2e'), brickOr: P('brick', '#a2563c'), brickBr: P('brick', '#7c4a38'),
    brickRd: P('brick', '#93412f'), brickTan: P('brick', '#b38d68'), brickBuff: P('brick', '#c3a582'), brickPu: P('brick', '#74403a'),
    ls: P('stone', '#ddd4c0'), lsd: P('stone', '#c8bea8'), white: P('stone', '#f1efe9'), cream: P('stone', '#e8e1cf'),
    conc: P('stone', '#c2bdb2'), concDk: P('stone', '#a29d93'), metal: P('stone', '#8b9195'), alu: P('stone', '#aeb2b4'),
    dark: P('stone', '#2b2e31'), bronze: P('stone', '#4a3f35'), door: P('stone', '#3a2c25'), green: P('stone', '#2f4a3a'),
    slate: P('roof', '#575c62'), slateDk: P('roof', '#4c5156'), memb: P('roof', '#7e807f'), membDk: P('roof', '#666867'),
    seam: P('roof', '#6c7277'), seamLt: P('roof', '#8a9095'),
    pave: P('stone', '#bdb6a7'), paveDk: P('stone', '#a49d90'), paveRd: P('stone', '#a7735e'), mulch: P('stone', '#4b3b2d'),
    wood: P('stone', '#7a5a3c'), sign: P('stone', '#24364a'),
  };
  const GL = F.GL;

  // ------------------------------------------------------------------ map checks (world metres)
  const BOX = [-520, -680, 720, 480];   // the area this module works in (x0, z0, x1, z1) plus margin
  const CELL = 24, key = (i, j) => i * 4096 + j;
  const segs = [], sgrid = new Map();
  const inBox = (x, z, m = 0) => x > BOX[0] - m && x < BOX[2] + m && z > BOX[1] - m && z < BOX[3] + m;
  for (const r of world.roads || []) {
    const [cls, wdm, flat] = r;
    for (let i = 0; i + 3 < flat.length; i += 2) {
      const ax = flat[i] / 10, az = flat[i + 1] / 10, bx = flat[i + 2] / 10, bz = flat[i + 3] / 10;
      if (!inBox(ax, az, 60) && !inBox(bx, bz, 60)) continue;
      const s = segs.length; segs.push([ax, az, bx, bz, wdm / 20, cls]);
      const i0 = Math.floor(Math.min(ax, bx) / CELL), i1 = Math.floor(Math.max(ax, bx) / CELL), j0 = Math.floor(Math.min(az, bz) / CELL), j1 = Math.floor(Math.max(az, bz) / CELL);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) continue;
      for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) { const k = key(a, b); let L = sgrid.get(k); if (!L) sgrid.set(k, L = []); L.push(s); }
    }
  }
  const segD = (x, z, s) => {
    const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    return Math.hypot(x - ax - t * dx, z - az - t * dz);
  };
  // distance from (x, z) to the nearest edge of a road ribbon of class in [c0, c1] (negative = on it)
  const roadDist = (x, z, c0 = 0, c1 = 2) => {
    let best = 99;
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const L = sgrid.get(key(a, b)); if (!L) continue;
      for (const s of L) { const g = segs[s]; if (g[5] < c0 || g[5] > c1) continue; const d = segD(x, z, g) - g[4]; if (d < best) best = d; }
    }
    return best;
  };
  const blds = [];
  for (const b of world.b || []) {
    const f = b[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (x1 < BOX[0] - 40 || x0 > BOX[2] + 40 || z1 < BOX[1] - 40 || z0 > BOX[3] + 40) continue;
    const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]);
    blds.push({ r, x0, x1, z0, z1 });
  }
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const edgeD = (x, z, r) => { let d = 1e9; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; d = Math.min(d, segD(x, z, [a[0], a[1], b[0], b[1]])); } return d; };
  // distance to the nearest building wall (negative inside one)
  const bldDist = (x, z, pad = 6) => {
    let best = 99;
    for (const B of blds) {
      if (x < B.x0 - pad || x > B.x1 + pad || z < B.z0 - pad || z > B.z1 + pad) continue;
      const d = edgeD(x, z, B.r), s = pip(x, z, B.r) ? -d : d; if (s < best) best = s;
    }
    return best;
  };
  const mapTrees = [];
  { const T = world.trees || []; for (let i = 0; i + 1 < T.length; i += 4) { const x = T[i] / 10, z = T[i + 1] / 10; if (inBox(x, z, 20)) mapTrees.push([x, z]); } }
  const placed = [];
  const treeGap = (x, z) => { let d = 99; for (const [a, b] of mapTrees) { const q = Math.hypot(a - x, b - z); if (q < d) d = q; } for (const [a, b] of placed) { const q = Math.hypot(a - x, b - z); if (q < d) d = q; } return d; };
  const G = { roadDist, bldDist, treeGap };
  // a tree at local (x, z) if the spot is clear of streets, paths, walls and other trees
  G.tree = (x, z, h, k = 'maple', { road = 2.2, path = 1.2, wall = 3.0, gap = 5.5 } = {}) => {
    const [wx, wz] = F.W(x, z);
    if (roadDist(wx, wz, 0, 2) < road || roadDist(wx, wz, 3, 8) < path || bldDist(wx, wz) < wall || treeGap(wx, wz) < gap) return false;
    placed.push([wx, wz]); kit.tree(wx, 0, wz, h, k); return true;
  };
  G.shrub = (x, z, h, w, t) => {
    const [wx, wz] = F.W(x, z);
    if (roadDist(wx, wz, 0, 2) < 0.8 || roadDist(wx, wz, 3, 8) < 0.5 || bldDist(wx, wz) < 0.35) return false;
    kit.shrub(wx, 0, wz, h, w, t); return true;
  };
  const YEW = [0.78, 0.9, 0.8], BOXW = [0.9, 1.0, 0.85], GOLD = [1.08, 1.05, 0.85];
  G.YEW = YEW; G.BOXW = BOXW; G.GOLD = GOLD;
  // foundation planting along a wall frame from u0 to u1, a metre out, skipping gaps [[a, b]]
  G.hedge = (fr, u0, u1, gaps = [], { step = 1.7, dep = -1.0, h = 0.9, w = 1.2, t = YEW } = {}) => {
    for (let u = u0; u <= u1 + 1e-6; u += step) {
      if (gaps.some(([a, b]) => u > a && u < b)) continue;
      const p = fr.P(u, 0, dep); G.shrub(p[0], p[2], h * (0.85 + ((u * 7.3) % 1) * 0.3), w, t);
    }
  };
  // flat paving strip in front of a wall: u0..u1 from depth d0 outward to d1 (both negative = outside), at y
  G.pad = (p, fr, u0, u1, d0, d1, y = 0.04) => F.hq(p, fr, u0, u1, y, d0, d1, 1);
  // an entry walk from a door at u straight out from depth d0 until it meets a path or street (or maxLen)
  G.walk = (fr, u, w = 2.2, d0 = 0, maxLen = 14, p = C.pave) => {
    let d = d0, end = d0;
    for (let k = 0; k < maxLen / 0.5; k++) {
      d -= 0.5;
      const q = fr.P(u, 0, d), [wx, wz] = F.W(q[0], q[2]);
      if (roadDist(wx, wz, 0, 2) < 0.3) break;
      end = d;
      if (roadDist(wx, wz, 3, 8) < -0.2) break;   // joined a map path
      if (bldDist(wx, wz) < 0.2 && d < d0 - 1) break;
    }
    if (end < d0 - 0.2) {
      G.pad(p, fr, u - w / 2, u + w / 2, d0, end, 0.045);
      G.pad(C.paveDk, fr, u - w / 2 - 0.14, u - w / 2, d0, end, 0.043); G.pad(C.paveDk, fr, u + w / 2, u + w / 2 + 0.14, d0, end, 0.043);
    }
    return end;
  };
  // park bench (stone ends, wood slats) at local (x, z) facing angle a (radians, 0 = facing +z)
  G.bench = (x, z, a = 0, L = 1.8) => {
    const c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    for (const u of [-L / 2 + 0.15, L / 2 - 0.15]) { const [px, pz] = at(u, 0); F.boxr(C.concDk, px, pz, 0.12, 0.5, 0, 0.42, a); }
    for (const v of [-0.15, 0, 0.15]) { const [px, pz] = at(0, v); F.boxr(C.wood, px, pz, L, 0.1, 0.42, 0.47, a); }
    { const [px, pz] = at(0, -0.26); F.boxr(C.wood, px, pz, L, 0.06, 0.55, 0.85, a); }
    G.col(x, z, c, -s, L, 0.6, 0.6);
  };
  // a low square planter with a shrub
  G.planter = (x, z, sz = 1.4, h = 0.55) => {
    F.boxr(C.conc, x, z, sz, sz, 0, h); F.boxr(C.mulch, x, z, sz - 0.2, sz - 0.2, h, h + 0.02);
    const [wx, wz] = F.W(x, z); kit.shrub(wx, h, wz, 0.9, sz * 0.8, YEW); G.col(x, z, 1, 0, sz, sz, h);
  };
  // a low monument sign: limestone base, dark panel with the name in light letters, on wall frame fr at u, depth d
  G.sign = (fr, u, d, text, { w = null, h = 1.15 } = {}) => {
    const lines = Array.isArray(text) ? text : [text];
    const n = Math.max(...lines.map(t => t.length)), cap = 0.17, pitch = 0.17;
    const W = w || Math.max(1.6, n * pitch + 0.5);
    // keep it a metre clear of paths and streets: slide it toward the building if needed
    const ok = (dd) => [0, W / 2, -W / 2].every(du => { const q = fr.P(u + du, 0, dd), [wx, wz] = F.W(q[0], q[2]); return roadDist(wx, wz, 3, 8) > 1.0 && roadDist(wx, wz, 0, 2) > 1.5 && bldDist(wx, wz) > 1.0; });
    let tries = 0; while (!ok(d) && tries++ < 8) d += 0.6;
    if (!ok(d)) return false;
    const g = F.frame(...(() => { const p = fr.P(u - W / 2, 0, d); return [p[0], p[2]]; })(), fr.n[0], fr.n[2]);
    F.fbox(C.ls, g, -0.1, W + 0.1, 0, 0.35, -0.05, 0.4);
    F.fbox(C.sign, g, 0, W, 0.35, h, 0, 0.3);
    lines.forEach((t, i) => F.letters(C.white, g, t, W / 2, h - 0.3 - i * 0.28, cap, pitch, -0.015, 0.13));
    const back = F.frame(...(() => { const p = g.P(W, 0, 0.3); return [p[0], p[2]]; })(), -fr.n[0], -fr.n[2]);
    lines.forEach((t, i) => F.letters(C.white, back, t, W / 2, h - 0.3 - i * 0.28, cap, pitch, -0.015, 0.13));
    const c = g.P(W / 2, 0, 0.15); G.col(c[0], c[2], fr.d[0], fr.d[2], W + 0.2, 0.45, h); kit.signLight(...F.W(c[0], c[2]), ...G.wn(fr.n));
    return true;
  };
  // collision box at local (x, z), its w side along local direction (ux, uz)
  G.col = (x, z, ux, uz, w, d, h) => {
    const [wx, wz] = F.W(x, z), [ox, oz] = F.W(0, 0), [ax, az] = F.W(ux, uz);
    kit.collideBox(wx, wz, w, d, Math.atan2(az - oz, ax - ox), h);
  };

  // ------------------------------------------------------------------ roofs
  // hipped roof on any (wound) outline: eaves on an outward offset 'ov' at the wall top y, slopes rising 'pitch' per
  // metre to a flat deck inset 'inset' metres (keep it under half the narrowest wing). Soffit under the overhang.
  G.slopeRoof = (ring, y, { ov = 0.45, inset = 4, pitch = 0.6, p = C.slate, soffit = C.white, deck = null, fascia = null } = {}) => {
    const r = F.wind(ring), out = kit.offset(r, ov), inn = kit.offset(r, -inset);
    const yE = y - ov * pitch, yT = y + inset * pitch;
    for (let i = 0; i < r.length; i++) {
      const j = (i + 1) % r.length, a = r[i], b = r[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
      const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      F.quad(p, [out[i][0], yE, out[i][1]], [out[j][0], yE, out[j][1]], [inn[j][0], yT, inn[j][1]], [inn[i][0], yT, inn[i][1]], [nx, 1, nz]);
    }
    F.flatPoly(deck || p, inn, yT);
    if (soffit) F.flatPoly(soffit, out, yE, -1, [kit.offset(r, -0.02)]);
    if (fascia) F.ext(fascia, out, yE - 0.22, yE, [kit.offset(r, ov - 0.06)]);
    return { yE, yT, pitch, y };
  };
  // flat roof with parapet over an outline with courtyards (holes)
  G.flatRoofH = (ring, holes, y, yTop, { roofP = C.memb, copeP = C.ls, wallP = null, t = 0.3 } = {}) => {
    const r = F.wind(ring), hs = holes.map(h => F.wind(h));
    F.flatPoly(roofP, kit.offset(r, -t * 0.5), y, 1, hs.map(h => kit.offset(h, t * 0.5)));
    if (wallP) { F.ext(wallP, kit.offset(r, -0.001), y, yTop - 0.1, [kit.offset(r, -t)]); for (const h of hs) F.ext(wallP, kit.offset(h, t), y, yTop - 0.1, [kit.offset(h, 0.001)]); }
    F.ext(copeP, kit.offset(r, 0.04), yTop - 0.1, yTop, [kit.offset(r, -t - 0.02)]);
    for (const h of hs) F.ext(copeP, kit.offset(h, t + 0.02), yTop - 0.1, yTop, [kit.offset(h, -0.04)]);
  };
  // rooftop plant: a few boxes and a louvred penthouse at local (x, z)
  G.plant = (x, z, y, w = 4, d = 3, h = 1.6, ry = 0) => {
    F.boxr(C.alu, x, z, w, d, y, y + h, ry);
    F.boxr(C.metal, x, z, w + 0.1, d + 0.1, y + h, y + h + 0.08, ry);
    F.boxr(C.metal, x + w * 0.25, z, w * 0.3, d * 0.5, y + h + 0.08, y + h + 0.5, ry);
  };
  // shed dormer on a slope above eave frame fr: centred at u, w wide, face set back sb, front h tall above yb
  G.shedDormer = (fr, u, yb, w, h, sb, { wallP = C.white, roofP = C.slate, trimP = C.white, back = 2.4 } = {}) => {
    F.fbox(wallP, fr, u - w / 2, u + w / 2, yb - 0.8, yb + h, sb, sb + back);
    F.fbox(roofP, fr, u - w / 2 - 0.15, u + w / 2 + 0.15, yb + h, yb + h + 0.14, sb - 0.2, sb + back);
    const n = Math.max(1, Math.round(w / 1.0)), pw = (w - 0.3) / n;
    for (let k = 0; k < n; k++) {
      const a = u - w / 2 + 0.15 + k * pw;
      F.fq(GL, fr, a + 0.06, a + pw - 0.06, yb + 0.15, yb + h - 0.15, sb - 0.02);
      F.fq(trimP, fr, a + pw / 2 - 0.025, a + pw / 2 + 0.025, yb + 0.15, yb + h - 0.15, sb - 0.04);
    }
    F.fq(trimP, fr, u - w / 2 + 0.1, u + w / 2 - 0.1, yb + 0.1, yb + 0.16, sb - 0.04);
  };
  // giant-order portico before a wall frame fr: centred at u, width w, depth dp, columns n, from deck yb to height H,
  // with an entablature and a pediment (gable roof) or flat balustraded top
  G.portico = (fr, u, w, dp, n, yb, H, { colP = C.white, entP = C.white, roofP = C.slate, pediment = true, deckP = C.ls, r = 0.3, name = null, steps = true } = {}) => {
    const u0 = u - w / 2, u1 = u + w / 2;
    F.fbox(deckP, fr, u0 - 0.3, u1 + 0.3, 0, yb, -dp - 0.3, 0.05);
    for (let k = 0; k < n; k++) {
      const uu = u0 + 0.45 + k * (w - 0.9) / (n - 1), q = fr.P(uu, 0, -dp + 0.45);
      F.boxr(colP, q[0], q[2], r * 2.4, r * 2.4, yb, yb + 0.3, Math.atan2(fr.d[2], fr.d[0]));
      F.cyl(colP, r * 0.86, r, H - yb - 0.75, q[0], yb + 0.3, q[2], 10);
      F.boxr(colP, q[0], q[2], r * 2.4, r * 2.4, H - 0.45, H - 0.3, Math.atan2(fr.d[2], fr.d[0]));
      const [wx, wz] = F.W(q[0], q[2]); kit.collideCircle(wx, wz, r + 0.1, H);
    }
    F.fbox(entP, fr, u0 - 0.1, u1 + 0.1, H - 0.3, H + 0.6, -dp - 0.05, 0.05);
    F.fbox(entP, fr, u0 - 0.25, u1 + 0.25, H + 0.6, H + 0.85, -dp - 0.25, 0.05);
    if (name) { const nh = Math.min(0.3, (w - 0.4) / name.length); F.letters(C.dark, fr, name, u, H + 0.15 - nh / 2, nh, nh, -dp - 0.07, 0.13); }
    F.hq(entP, fr, u0, u1, H - 0.31, -dp, 0, -1);
    let top = H + 0.85;
    if (pediment) {
      const rise = w * 0.2;
      for (const s of [-1, 1]) F.beam(entP, fr.P(u + s * (w / 2 + 0.3), top, -dp - 0.2), fr.P(u, top + rise + 0.1, -dp - 0.2), 0.3, 0.32, fr.n);
      F.fpoly(entP, fr, [[u0, top], [u1, top], [u, top + rise]], -dp - 0.05);
      // the pediment's roof back to the wall
      for (const s of [-1, 1]) F.quad(roofP, fr.P(u + s * (w / 2 + 0.3), top, -dp - 0.3), fr.P(u + s * (w / 2 + 0.3), top, 0.6), fr.P(u, top + rise + 0.1, 0.6), fr.P(u, top + rise + 0.1, -dp - 0.3), [fr.d[0] * s, 1, fr.d[2] * s]);
      top += rise;
    } else {
      F.fbox(entP, fr, u0, u1, H + 0.85, H + 0.97, -dp, 0.05);
      // the rail runs round the three open sides (one slab over the whole balcony read as a lid across the windows)
      F.fbox(entP, fr, u0, u1, H + 1.7, H + 1.82, -dp, -dp + 0.2);
      for (const a of [u0, u1 - 0.2]) F.fbox(entP, fr, a, a + 0.2, H + 1.7, H + 1.82, -dp + 0.2, 0.05);
      for (let uu = u0 + 0.2; uu < u1 - 0.1; uu += 0.4) F.fbox(entP, fr, uu - 0.06, uu + 0.06, H + 0.97, H + 1.7, -dp + 0.04, -dp + 0.16);
      for (const a of [u0 + 0.04, u1 - 0.16]) for (let d = -dp + 0.5; d < -0.1; d += 0.4) F.fbox(entP, fr, a, a + 0.12, H + 0.97, H + 1.7, d - 0.06, d + 0.06);
    }
    if (steps && yb > 0.05) { const ns = Math.max(1, Math.round(yb / 0.16)); F.steps(deckP, fr, u - Math.min(w / 2, 2.4), u + Math.min(w / 2, 2.4), yb, ns, 0.32, -dp - 0.3); return -dp - 0.3 - ns * 0.32; }
    return -dp - 0.3;
  };

  // ------------------------------------------------------------------ the generic hall
  // spans of [0, L] with the given door gaps removed
  const spans = (L, gaps) => { const out = []; let a = 0; for (const [g0, g1] of gaps.slice().sort((p, q) => p[0] - q[0])) { if (g0 > a) out.push([a, g0]); a = Math.max(a, g1); } if (a < L) out.push([a, L]); return out; };
  G.spans = spans;
  // door dressing styles on frame fr at u: the opening is (u ± w/2, yb .. yb + h)
  G.doorDress = (fr, u, w, h, yb, style, o = {}) => {
    const y1 = yb + h; F.entrance(fr, u);
    // door leaves: glazed pair with a transom in a dark frame
    F.fq(o.leaf || C.dark, fr, u - w / 2, u + w / 2, yb, y1, 0.3);
    F.fq(GL, fr, u - w / 2 + 0.12, u - 0.06, yb + 0.12, y1 - 0.62, 0.28); F.fq(GL, fr, u + 0.06, u + w / 2 - 0.12, yb + 0.12, y1 - 0.62, 0.28);
    F.fq(GL, fr, u - w / 2 + 0.12, u + w / 2 - 0.12, y1 - 0.5, y1 - 0.1, 0.28);
    F.hq(C.lsd, fr, u - w / 2, u + w / 2, yb + 0.012, -0.02, 0.3, 1);   // a sill 12 mm proud: flush, it fought the step and the reveal under it
    if (style === 'georgian') {
      for (const s of [-1, 1]) F.fbox(C.white, fr, u + s * (w / 2 + 0.22) - 0.18, u + s * (w / 2 + 0.22) + 0.18, yb, y1 + 0.2, -0.16, 0.02);
      F.fbox(C.white, fr, u - w / 2 - 0.55, u + w / 2 + 0.55, y1 + 0.2, y1 + 0.6, -0.24, 0.02);
      if (o.pediment !== false) {
        const r = 0.7;
        F.fpoly(C.white, fr, [[u - w / 2 - 0.6, y1 + 0.6], [u + w / 2 + 0.6, y1 + 0.6], [u, y1 + 0.6 + r]], -0.22);
        for (const s of [-1, 1]) F.beam(C.white, fr.P(u + s * (w / 2 + 0.7), y1 + 0.62, -0.2), fr.P(u, y1 + 0.66 + r, -0.2), 0.16, 0.2, fr.n);
      }
    } else if (style === 'stone') {
      const hw = Math.max(w / 2 + 0.45, o.name ? 0.22 * o.name.length / 2 + 0.25 : 0);
      F.fbox(C.ls, fr, u - w / 2 - 0.45, u - w / 2, yb, y1 + 0.45, -0.1, 0.02); F.fbox(C.ls, fr, u + w / 2, u + w / 2 + 0.45, yb, y1 + 0.45, -0.1, 0.02);
      F.fbox(C.ls, fr, u - hw, u + hw, y1, y1 + 0.45, -0.1, 0.02);
      if (o.name) F.letters(C.dark, fr, o.name, u, y1 + 0.1, 0.22, 0.22, -0.11, 0.13);
    } else if (style === 'canopy') {
      const dp = o.dp || 1.8, hw = Math.max(w / 2 + 0.8, o.name ? o.name.length * 0.085 + 0.35 : 0);
      F.fbox(o.canP || C.metal, fr, u - hw, u + hw, y1 + 0.25, y1 + 0.5, -dp, 0.02);
      if (o.name) F.letters(o.nameP || C.white, fr, o.name, u, y1 + 0.29, 0.17, 0.17, -dp - 0.01, 0.13);
      F.fq(C.alu, fr, u - w / 2 - 0.1, u - w / 2, yb, y1, -0.01); F.fq(C.alu, fr, u + w / 2, u + w / 2 + 0.1, yb, y1, -0.01); F.fq(C.alu, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y1, y1 + 0.1, -0.01);
    } else {   // plain: a thin metal frame
      F.fq(C.alu, fr, u - w / 2 - 0.1, u - w / 2, yb, y1, -0.01); F.fq(C.alu, fr, u + w / 2, u + w / 2 + 0.1, yb, y1, -0.01); F.fq(C.alu, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y1, y1 + 0.1, -0.01);
    }
  };

  // spec:
  //  id, phi?, E (wall top), wall (paint), yb (ground floor level above grade),
  //  rows: [{ y0, y1, w, o }] window rows (first = ground floor), bay, margin, minL,
  //  base: { h, p } water table; bands: [{ y0, y1, p, out }]; cornice: { y0, y1, p, out },
  //  doors: [{ edge, u?: metres or t?: fraction along, w, h, style, name, walk, steps }],
  //  front: edge index (default door edge), edge(e) custom edge hook (return true to skip default), skipBay(e, k, u),
  //  roof: { type: 'flat' | 'hip' | 'none', ... }, plant: [[x, z, w, d, h]], grounds: false to skip planting
  G.hall = (s) => {
    const fp = kit.footprint(s.id); if (!fp) return null;
    const phi = s.phi ?? F.phiOf(s.id);
    F.site(fp.cx, fp.cz, phi);
    const ring = F.wind(F.fp(s.id));
    const E = s.E, yb = s.yb ?? 0.45;
    const edges = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.05) continue;
      edges.push({ fr: F.edge(a, b), L, i, a, b, mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2 });
    }
    const byI = (i) => edges.find(e => e.i === i);
    // a door is placed by a local point near its wall ('at': [x, z]) or by edge index and u / t
    const nearest = ([x, z]) => { let best = null, bd = 1e9, bu = 0; for (const e of edges) { const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], t = Math.max(0, Math.min(1, ((x - e.a[0]) * dx + (z - e.a[1]) * dz) / (e.L * e.L))); const d = Math.hypot(x - e.a[0] - t * dx, z - e.a[1] - t * dz); if (d < bd) { bd = d; best = e; bu = t * e.L; } } return [best, bu]; };
    const doors = (s.doors || []).map(d => {
      let e, u;
      if (d.atW) [e, u] = nearest(F.L(d.atW[0], d.atW[1])); else if (d.at) [e, u] = nearest(d.at); else { e = byI(d.edge); u = e && (d.u ?? (d.t ?? 0.5) * e.L); }
      if (!e) return null;
      const w = d.w ?? 2.0; u = Math.max(w / 2 + 0.6, Math.min(e.L - w / 2 - 0.6, u));
      return { ...d, e, u, w, h: d.h ?? 2.7 };
    }).filter(Boolean);
    const rows = s.rows || [];
    const ctx = { ring, edges, doors, E, yb, byI, nearest };
    for (const e of edges) {
      if (s.edge && s.edge(e, ctx) === true) continue;
      const dHere = doors.filter(d => d.e === e);
      const extra = dHere.map(d => ({ u: d.u, w: d.w, y0: d.yb ?? yb, y1: (d.yb ?? yb) + d.h, noGlass: true, arch: d.arch }));
      const gaps = dHere.map(d => [d.u - d.w / 2 - 0.5, d.u + d.w / 2 + 0.5]);
      const top = s.topOf ? s.topOf(e) : E;
      const gl = s.glass ? s.glass(e) : null;
      if (gl) {
        for (const [a0, a1] of spans(e.L, [gl])) {
          const ex = extra.filter(h => h.u > a0 && h.u < a1);
          const rr = rows.filter(r => r.y1 < top - 0.3).map((r, ri) => ({ ...r, skip: (k, u) => ri === 0 && dHere.some(d => Math.abs(u - d.u) < d.w / 2 + r.w / 2 + 0.35) }));
          if (a1 - a0 > 1.5) F.punch(s.wall, e.fr, a0, a1, 0, top, { bay: s.bay || 3.2, rows: rr, margin: 0.4, extra: ex, D: s.D ?? 0.22 }); else F.wall(s.wall, e.fr, a0, a1, 0, top, ex);
        }
        G.curtain(e.fr, gl[0], gl[1], 0, top, s.glassOpt || {});
      } else if (e.L < (s.minL ?? 2.8) || !rows.length) F.wall(s.wall, e.fr, 0, e.L, 0, top, extra);
      else {
        const rr = rows.filter(r => r.y1 < top - 0.3).map((r, ri) => ({ ...r, skip: (k, u, n) => (ri === 0 && dHere.some(d => Math.abs(u - d.u) < d.w / 2 + r.w / 2 + 0.35)) || (s.skipBay ? s.skipBay(e, k, u, ri, n) : false) || (r.skip ? r.skip(k, u, n, e) : false) }));
        const us = F.punch(s.wall, e.fr, 0, e.L, 0, top, { bay: s.bay || 3.2, rows: rr, margin: Math.min(s.margin ?? 0.8, e.L * 0.2), extra, D: s.D ?? 0.22 });
        G.ledges(e.fr, us, rr);
        if (s.post) s.post(e, us, ctx, top);
      }
      if (s.base) for (const [u0, u1] of spans(e.L, s.base.h > yb ? gaps : [])) F.fbox(s.base.p, e.fr, u0 - (u0 === 0 ? 0.06 : 0), u1 + (u1 === e.L ? 0.06 : 0), 0, s.base.h, -(s.base.out ?? 0.06), 0.02);
      for (const b of s.bands || []) if (b.y1 <= top) {
        const g = dHere.some(d => b.y0 < (d.yb ?? yb) + d.h + 0.2) ? gaps : [];
        for (const [u0, u1] of spans(e.L, g)) F.fbox(b.p, e.fr, u0 - (u0 === 0 ? b.out ?? 0.05 : 0), u1 + (u1 === e.L ? b.out ?? 0.05 : 0), b.y0, b.y1, -(b.out ?? 0.05), 0.02);
      }
      if (s.cornice && top >= E - 0.01) { const c = s.cornice; F.fbox(c.p, e.fr, -(c.out ?? 0.3), e.L + (c.out ?? 0.3), c.y0, c.y1, -(c.out ?? 0.3), 0.02); if (c.y2) F.fbox(c.p2 || c.p, e.fr, -0.05, e.L + 0.05, c.y1 - 0.02 - (c.y2 - c.y1), c.y1 - 0.02, -0.12, 0.02); }
      for (const d of dHere) {
        const dy = d.yb ?? yb;
        if (!d.arch) G.doorDress(e.fr, d.u, d.w, d.h, dy, d.style || 'plain', d);
        else { F.fq(d.leaf || C.door, e.fr, d.u - d.w / 2, d.u + d.w / 2, dy, dy + d.h + d.w / 2, 0.3); }
        let foot = 0;
        if (dy > 0.05 && d.steps !== false) { const n = Math.max(1, Math.round(dy / 0.16)); const sw = d.sw ?? d.w + 1.4; F.steps(C.ls, e.fr, d.u - sw / 2, d.u + sw / 2, dy, n, 0.32, 0); foot = -n * 0.32 - (d.land ?? 0); }
        if (d.walk !== false) G.walk(e.fr, d.u, d.walkW ?? Math.max(2.0, d.w + 0.4), foot, d.maxLen ?? 16);
        if (s.grounds !== false && d.hedge !== false) G.hedge(e.fr, 1.2, e.L - 1.2, [[d.u - d.w / 2 - 1.4, d.u + d.w / 2 + 1.4]], { t: d.hedgeT || YEW });
      }
    }
    const R = s.roof || { type: 'flat' };
    if (R.type === 'flat') {
      F.flatRoof(ring, E, E + (R.par ?? 0.9), { roofP: R.p || C.memb, copeP: R.cope || C.ls, wallP: R.wallP || s.wall });
      for (const q of R.plant || []) G.plant(...q.slice(0, 2), E, ...q.slice(2));
    } else if (R.type === 'hip') {
      ctx.roof = G.slopeRoof(ring, E, R);
    }
    if (s.after) s.after(ctx);
    return ctx;
  };

  // glass curtain wall on frame fr over u0..u1, y0..y1: glass set back 'dep', mullions every mw, transoms every mh
  G.curtain = (fr, u0, u1, y0, y1, { mw = 1.5, mh = 3.6, dep = 0.05, mull = C.dark, ends = true, sill = 0.0 } = {}) => {
    F.fq(GL, fr, u0, u1, y0 + sill, y1, dep);
    const n = Math.max(1, Math.round((u1 - u0) / mw));
    for (let k = ends ? 0 : 1; k <= (ends ? n : n - 1); k++) { const u = u0 + (u1 - u0) * k / n; F.fbox(mull, fr, u - 0.05, u + 0.05, y0 + sill, y1, dep - 0.12, dep); }
    for (let y = y0 + sill + mh; y < y1 - 0.4; y += mh) F.fbox(mull, fr, u0, u1, y - 0.06, y + 0.06, dep - 0.1, dep);
    F.fbox(mull, fr, u0, u1, y1 - 0.12, y1, dep - 0.14, dep);
    F.fbox(mull, fr, u0, u1, y0 + sill, y0 + sill + 0.1, dep - 0.14, dep);
  };
  // a flush window drawn on the face (no opening): glass, a thin frame and an optional sill; cheap for big blocks
  G.fwin = (fr, u, y0, y1, w, frameP = C.white, sillP = null, mid = true) => {
    const a = u - w / 2, b = u + w / 2, t = 0.07;
    F.fq(GL, fr, a, b, y0, y1, -0.015);
    F.fq(frameP, fr, a - t, a, y0, y1, -0.03); F.fq(frameP, fr, b, b + t, y0, y1, -0.03);
    F.fq(frameP, fr, a - t, b + t, y1, y1 + t, -0.03); F.fq(frameP, fr, a - t, b + t, y0 - t, y0, -0.03);
    if (mid) F.fq(frameP, fr, a, b, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, -0.03);
    if (sillP) F.fbox(sillP, fr, a - 0.1, b + 0.1, y0 - 0.16, y0 - 0.04, -0.07, 0.0);
  };
  // cheap sills and flat arches (front and top faces only) for the windows F.punch placed at bay centres us
  G.ledges = (fr, us, rows) => {
    for (const r of rows) {
      const o = r.o || {}; if (!o.ledge && !o.cap) continue;
      us.forEach((u, k) => {
        if (r.skip && r.skip(k, u, us.length)) return;
        const a = u - r.w / 2, b = u + r.w / 2;
        if (o.ledge) { const L = o.ledge, x = L.x ?? 0.08, out = L.out ?? 0.07, h = L.h ?? 0.12; F.fq(L.p, fr, a - x, b + x, r.y0 - h, r.y0, -out); F.hq(L.p, fr, a - x, b + x, r.y0, -out, 0, 1); }
        if (o.cap) { const L = o.cap, x = L.x ?? 0.12, out = L.out ?? 0.05, h = L.h ?? 0.28, y = r.y1 + (o.arch ? r.w / 2 : 0); F.fq(L.p, fr, a - x, b + x, y, y + h, -out); F.hq(L.p, fr, a - x, b + x, y + h, -out, 0, 1); if (L.key) F.fq(L.key, fr, u - 0.15, u + 0.15, y - 0.04, y + h + 0.05, -out - 0.02); }
      });
    }
  };
  // window option presets
  G.W = {
    georgian: (cols = 2, rows = 3, o = {}) => ({ trim: C.ls, frameP: C.white, sashOpt: { cols, rows }, sill: false, ledge: { p: C.ls }, cap: { p: C.ls, h: 0.3, key: C.lsd }, ...o }),
    sash: (cols = 2, rows = 2, o = {}) => ({ trim: C.ls, frameP: C.white, sashOpt: { cols, rows }, sill: false, ledge: { p: o.trim || C.ls }, ...o }),
    modern: (cols = 1, rows = 1, o = {}) => ({ trim: C.conc, frameP: C.metal, sashOpt: { cols, rows, t: 0.06, meet: false }, sill: false, ledge: { p: o.trim || C.conc, x: 0.02, out: 0.04, h: 0.08 }, ...o }),
    bronze: (cols = 1, rows = 1, o = {}) => ({ trim: null, frameP: C.bronze, sashOpt: { cols, rows, t: 0.06, meet: false }, sill: false, ...o }),
  };
  G.C = C;

  // ------------------------------------------------------------------ round 11: houses, siding, signs
  // A fifth bucket for lap siding and cedar shingles (the Nevada and Oregon Street houses): drawn with the landmark
  // material's lap-siding pattern. G.finish() merges it as one more draw call next to facade-kit's four.
  F.BK.siding = { t: new Map(), g: [], vc: true };
  Object.assign(C, {
    navy: P('stone', '#1f3150'), orange: P('stone', '#e2622b'), cream: P('stone', '#ece6d2'), stucco: P('stone', '#ebe8de'),
    timber: P('stone', '#3d2c22'), shingle: P('roof', '#5e6164'), shingleBr: P('roof', '#5a4c44'), shingleGr: P('roof', '#6c7072'),
  });
  // One pass per bucket straight into the final typed arrays (flat face normals for the triangle soup, the same result
  // as computeVertexNormals on non-indexed geometry), instead of a geometry per colour followed by a merge: the merge
  // copies dominated this module's build time. A generator: it pauses between colours and buckets.
  G.finish = function* () {
    const THREE = kit.THREE;
    const mats = {
      brick: kit.material({ color: '#ffffff', kind: 0, vertexColors: true }),
      stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.8, vertexColors: true }),
      glass: kit.material({ color: '#1f272d', kind: 4 }),
      roof: kit.material({ color: '#ffffff', kind: 6, rough: 0.75, vertexColors: true }),
      siding: kit.material({ color: '#ffffff', kind: 3, rough: 0.75, vertexColors: true }),
    };
    const group = new THREE.Group(), col = new THREE.Color();
    for (const [k, B] of Object.entries(F.BK)) {
      let n = 0;
      for (const T of B.t.values()) n += T.length / 3;
      for (const g of B.g) n += g.index ? g.index.count : g.attributes.position.count;
      if (!n) continue;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), cl = B.vc ? new Float32Array(n * 3) : null;
      let o = 0;
      for (const [c, T] of B.t) {
        if (!T.length) continue;
        if (cl) col.set(c);
        for (let i = 0; i < T.length; i += 9, o += 9) {
          const ax = T[i], ay = T[i + 1], az = T[i + 2], ux = T[i + 3] - ax, uy = T[i + 4] - ay, uz = T[i + 5] - az, vx = T[i + 6] - ax, vy = T[i + 7] - ay, vz = T[i + 8] - az;
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
          for (let q = 0; q < 9; q++) pos[o + q] = T[i + q];
          for (let q = 0; q < 9; q += 3) { nor[o + q] = nx; nor[o + q + 1] = ny; nor[o + q + 2] = nz; if (cl) { cl[o + q] = col.r; cl[o + q + 1] = col.g; cl[o + q + 2] = col.b; } }
        }
        yield;
      }
      for (const g0 of B.g) {
        if (!g0.attributes.normal) g0.computeVertexNormals();
        const g = g0.index ? g0.toNonIndexed() : g0, A = g.attributes, m = A.position.count;
        pos.set(A.position.array.subarray ? A.position.array.subarray(0, m * 3) : A.position.array, o);
        nor.set(A.normal.array.subarray(0, m * 3), o);
        if (A.uv && A.uv.itemSize === 2) uv.set(A.uv.array.subarray(0, m * 2), (o / 3) * 2);
        if (cl) {
          const C3 = A.color;
          if (!C3) cl.fill(1, o, o + m * 3);
          else if (C3.itemSize === 3) cl.set(C3.array.subarray(0, m * 3), o);
          else for (let i = 0; i < m; i++) { cl[o + i * 3] = C3.getX(i); cl[o + i * 3 + 1] = C3.getY(i); cl[o + i * 3 + 2] = C3.getZ(i); }
        }
        o += m * 3;
        yield;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (cl) geo.setAttribute('color', new THREE.BufferAttribute(cl, 3));
      const mesh = new THREE.Mesh(geo, mats[k]); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
      yield;
    }
    return group;
  };
  // world direction of a local wall normal
  G.wn = (n) => { const [ox, oz] = F.W(0, 0), [x, z] = F.W(n[0], n[2]); return [x - ox, z - oz]; };

  // text with the extra glyphs facade-kit's stroke font lacks (digits 2-9, slash, hyphen, comma)
  const XG = {
    '/': [[0.15, 0, 0.85, 1]], '-': [[0.2, 0.5, 0.8, 0.5]], ',': [[0.55, 0.08, 0.4, -0.15]],
    2: [[0, 0.85, 0.15, 1], [0.15, 1, 0.85, 1], [0.85, 1, 1, 0.85], [1, 0.85, 1, 0.62], [1, 0.62, 0, 0], [0, 0, 1, 0]],
    3: [[0, 1, 1, 1], [1, 1, 0.45, 0.56], [0.45, 0.56, 0.85, 0.56], [0.85, 0.56, 1, 0.4], [1, 0.4, 1, 0.15], [1, 0.15, 0.85, 0], [0.85, 0, 0, 0]],
    4: [[0.75, 0, 0.75, 1], [0.75, 1, 0, 0.3], [0, 0.3, 1, 0.3]],
    5: [[1, 1, 0, 1], [0, 1, 0, 0.56], [0, 0.56, 0.85, 0.56], [0.85, 0.56, 1, 0.4], [1, 0.4, 1, 0.15], [1, 0.15, 0.85, 0], [0.85, 0, 0, 0]],
    6: [[0.9, 1, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 0, 0.15], [0, 0.15, 0.15, 0], [0.15, 0, 0.85, 0], [0.85, 0, 1, 0.15], [1, 0.15, 1, 0.4], [1, 0.4, 0.85, 0.55], [0.85, 0.55, 0, 0.55]],
    7: [[0, 1, 1, 1], [1, 1, 0.35, 0]],
    8: [[0.15, 0, 0.85, 0], [0.85, 0, 1, 0.15], [1, 0.15, 1, 0.38], [1, 0.38, 0.85, 0.52], [0.85, 0.52, 0.15, 0.52], [0.15, 0.52, 0, 0.38], [0, 0.38, 0, 0.15], [0, 0.15, 0.15, 0], [0.15, 0.52, 0.05, 0.62], [0.05, 0.62, 0.05, 0.9], [0.05, 0.9, 0.15, 1], [0.15, 1, 0.85, 1], [0.85, 1, 0.95, 0.9], [0.95, 0.9, 0.95, 0.62], [0.95, 0.62, 0.85, 0.52]],
    9: [[0.1, 0, 0.8, 0], [0.8, 0, 1, 0.25], [1, 0.25, 1, 0.85], [1, 0.85, 0.85, 1], [0.85, 1, 0.15, 1], [0.15, 1, 0, 0.85], [0, 0.85, 0, 0.6], [0, 0.6, 0.15, 0.45], [0.15, 0.45, 1, 0.45]],
  };
  G.text = (p, fr, text, uc, yb, hgt, pitch, dep = -0.02, stroke = 0.14) => {
    F.letters(p, fr, text, uc, yb, hgt, pitch, dep, stroke);
    const lw = Math.min(pitch * 0.78, hgt * 0.72), t = hgt * stroke;
    let u = uc - pitch * text.length / 2;
    for (const ch of text.toUpperCase()) {
      const s = XG[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) {
        let ua = o + x0 * lw, ya = yb + y0 * hgt, ub = o + x1 * lw, yb2 = yb + y1 * hgt;
        let du = ub - ua, dy = yb2 - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
        ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb2 += dy * t / 2;
        const pu = -dy * t / 2, py = du * t / 2;
        F.quad(p, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb2 - py, dep), fr.P(ub + pu, yb2 + py, dep), fr.n);
      }
      u += pitch;
    }
  };
  // the university's navy post-and-panel sign (as in front of the cultural centres): two dark posts, a navy panel with
  // an orange top band, white lettering both faces. On wall frame fr at u, depth d (negative = out from the wall).
  G.postSign = (fr, u, d, lines, { w = null, h = null, y0 = 0.5, cap = 0.15 } = {}) => {
    const n = Math.max(...lines.map(t => t.length)), pitch = cap * 1.02;
    const W = w || Math.max(1.3, n * pitch + 0.45), H = h || Math.max(0.75, lines.length * cap * 1.75 + 0.42);
    const ok = (dd) => [0, W / 2, -W / 2].every(du => { const q = fr.P(u + du, 0, dd), [wx, wz] = F.W(q[0], q[2]); return roadDist(wx, wz, 3, 8) > 0.7 && roadDist(wx, wz, 0, 2) > 1.4 && bldDist(wx, wz) > 0.8; });
    let tries = 0; while (!ok(d) && tries++ < 8) d += 0.6;
    if (!ok(d)) return false;
    const p0 = fr.P(u - W / 2, 0, d), g = F.frame(p0[0], p0[2], fr.n[0], fr.n[2]);
    for (const s of [-0.12, W + 0.02]) F.fbox(C.dark, g, s, s + 0.1, 0, y0 + H + 0.12, 0.02, 0.16);
    F.fbox(C.navy, g, 0, W, y0, y0 + H, 0.04, 0.14);
    F.fbox(C.orange, g, 0, W, y0 + H - 0.13, y0 + H, 0.035, 0.145);
    const p1 = g.P(W, 0, 0.18), back = F.frame(p1[0], p1[2], -fr.n[0], -fr.n[2]);
    const hp = Math.min(0.125, (W - 0.2) / 22);       // the heading, as large as the panel is wide
    for (const f of [g, back]) {
      const dep = f === g ? 0.03 : 0.03;
      G.text(C.white, f, 'UNIVERSITY OF ILLINOIS', W / 2, y0 + H - 0.31, hp * 0.95, hp, dep, 0.15);
      lines.forEach((t, i) => G.text(C.white, f, t, W / 2, y0 + H - 0.56 - i * cap * 1.6, cap, pitch, dep, 0.14));
    }
    const c = g.P(W / 2, 0, 0.09); G.col(c[0], c[2], fr.d[0], fr.d[2], W + 0.3, 0.3, y0 + H); kit.signLight(...F.W(c[0], c[2]), ...G.wn(fr.n));
    return true;
  };

  // a porch before wall frame fr from u0 to u1, dp deep: a deck at yb, posts (n), a beam at yb + h and a shed, hipped
  // or gabled roof back to the wall; railings with a gap for the steps at su.
  G.porch = (fr, u0, u1, dp, { yb = 0.55, h = 2.6, n = 3, colP = C.white, roofP = C.shingle, deckP = C.conc, type = 'shed', rail = true, su = null, sw = 1.6, round = false, roofY = null, pitch = 0.35 } = {}) => {
    const W = u1 - u0; su = su ?? (u0 + u1) / 2;
    F.fbox(deckP, fr, u0, u1, 0, yb, -dp, 0.02);
    F.hq(C.paveDk, fr, u0, u1, yb + 0.002, -dp + 0.02, 0, 1);
    const yt = yb + h;
    const clear = sw / 2 + 0.2;        // no post before the steps and the door: one that would stand there makes way for a pair
    const posts = Array.from({ length: n }, (_, k) => u0 + 0.2 + k * (W - 0.4) / Math.max(1, n - 1)).flatMap(u => (Math.abs(u - su) >= clear ? [u] : [su - clear, su + clear].filter(v => v > u0 + 0.7 && v < u1 - 0.7)));
    for (const u of posts) {
      const q = fr.P(u, 0, -dp + 0.22);
      if (round) F.cyl(colP, 0.13, 0.15, h, q[0], yb, q[2], 8); else F.fbox(colP, fr, u - 0.12, u + 0.12, yb, yt, -dp + 0.1, -dp + 0.34);
      const [wx, wz] = F.W(q[0], q[2]); kit.collideCircle(wx, wz, 0.22, yt);
    }
    F.fbox(colP, fr, u0 - 0.1, u1 + 0.1, yt, yt + 0.32, -dp - 0.05, 0);
    F.hq(C.white, fr, u0, u1, yt - 0.001, -dp, 0, -1);
    const ov = 0.35, y2 = roofY ?? yt + 0.32 + (dp + ov) * pitch;
    if (type === 'shed') {
      F.quad(roofP, fr.P(u0 - ov, yt + 0.32, -dp - ov), fr.P(u1 + ov, yt + 0.32, -dp - ov), fr.P(u1 + ov, y2, 0.2), fr.P(u0 - ov, y2, 0.2), [-fr.n[0], 1, -fr.n[2]]);
      F.hq(colP, fr, u0 - ov, u1 + ov, yt + 0.32, -dp - ov, 0, -1);     // the overhang's underside
      for (const [u, s] of [[u0 - ov, -1], [u1 + ov, 1]]) F.tri(colP, fr.P(u, yt + 0.32, -dp - ov), fr.P(u, y2, 0.2), fr.P(u, yt + 0.32, 0.2), [fr.d[0] * s, 0, fr.d[2] * s]);
    } else if (type === 'hip') {
      const hr = Math.min(W / 2, dp) * 0.9, ya = yt + 0.32, yr = ya + (dp + ov) * pitch;
      F.quad(roofP, fr.P(u0 - ov, ya, -dp - ov), fr.P(u1 + ov, ya, -dp - ov), fr.P(u1 - hr + ov, yr, 0.2), fr.P(u0 + hr - ov, yr, 0.2), [-fr.n[0], 1, -fr.n[2]]);
      F.tri(roofP, fr.P(u0 - ov, ya, -dp - ov), fr.P(u0 + hr - ov, yr, 0.2), fr.P(u0 - ov, ya, 0.2), [-fr.d[0], 1, -fr.d[2]]);
      F.tri(roofP, fr.P(u1 + ov, ya, -dp - ov), fr.P(u1 + ov, ya, 0.2), fr.P(u1 - hr + ov, yr, 0.2), [fr.d[0], 1, fr.d[2]]);
    } else if (type === 'gable') {
      const ya = yt + 0.32, rise = (W / 2 + ov) * 0.75, uc = (u0 + u1) / 2;
      for (const s of [-1, 1]) F.quad(roofP, fr.P(uc + s * (W / 2 + ov), ya, -dp - ov), fr.P(uc + s * (W / 2 + ov), ya, 0.2), fr.P(uc, ya + rise, 0.2), fr.P(uc, ya + rise, -dp - ov), [fr.d[0] * s, 1, fr.d[2] * s]);
      F.fpoly(colP, fr, [[u0, ya], [u1, ya], [uc, ya + rise - 0.1]], -dp - 0.02);
    }
    if (rail) for (const [a, b] of spans(W, [[su - u0 - sw / 2, su - u0 + sw / 2]]).map(([a, b]) => [a + u0, b + u0])) {
      if (b - a < 0.3) continue;
      F.fbox(colP, fr, a, b, yb + 0.82, yb + 0.92, -dp + 0.17, -dp + 0.29);
      F.fbox(colP, fr, a, b, yb + 0.08, yb + 0.16, -dp + 0.17, -dp + 0.29);
      for (let u = a + 0.12; u < b - 0.05; u += 0.14) F.fq(colP, fr, u - 0.025, u + 0.025, yb + 0.16, yb + 0.82, -dp + 0.2);
    }
    const ns = Math.max(1, Math.round(yb / 0.18));
    F.steps(deckP, fr, su - sw / 2, su + sw / 2, yb, ns, 0.3, -dp);
    return -dp - ns * 0.3;
  };

  // A house (or small hall) true to its OSM outline, modelled from a photo:
  //  o.face: world direction the front faces ([0, 1] = south); o.doorAt: world [x, z] of the front door instead
  //  o.floors, o.fh, o.yb (ground floor above grade), o.E (eave height)
  //  o.walls: [[yTop, paint], ...] wall paint by height band (bottom up); o.wall: one paint
  //  o.win: { w, h, sill, bay, cols, rows, trim, frame, shut } window rows per floor; o.winSkip(e, k, u, floor)
  //  o.roof: { type: 'hip' | 'gable' | 'flat' | 'none', ridge: 'along' | 'across', pitch, ov, inset, p, soffit, gableP }
  //  o.gables: extra cross gables [{ s: [s0, s1], d: [d0, d1], ridge, pitch, y }] in front-relative bbox fractions
  //  o.porch: { s: [s0, s1], dp, h, type, n, ... } along the front; o.dormers: [{ s, w, h }] on the front slope
  //  o.chim: [[s, d, w, dd, top]] front-relative bbox fractions; o.timber: y above which walls and gables get half-timbers
  //  o.sign: { lines, s, d, kind: 'post' | 'mono' }; o.trees: [[s, d, h, kind]] (d < 0 = out in front)
  G.house = (id, o) => {
    const fp = kit.footprint(id); if (!fp) return null;
    F.site(fp.cx, fp.cz, o.phi ?? F.phiOf(id));
    const ring = F.wind(F.fp(id));
    let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; for (const [x, z] of ring) { X0 = Math.min(X0, x); X1 = Math.max(X1, x); Z0 = Math.min(Z0, z); Z1 = Math.max(Z1, z); }
    const edges = [];
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const fr = F.edge(a, b); edges.push({ fr, L, a, b, wn: G.wn(fr.n) }); }
    // the front wall and the door on it
    let front = null, du = 0;
    if (o.doorAt) {
      const [lx, lz] = F.L(o.doorAt[0], o.doorAt[1]); let bd = 1e9;
      for (const e of edges) { const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], t = Math.max(0, Math.min(1, ((lx - e.a[0]) * dx + (lz - e.a[1]) * dz) / (e.L * e.L))), d = Math.hypot(lx - e.a[0] - t * dx, lz - e.a[1] - t * dz); if (d < bd) { bd = d; front = e; du = t * e.L; } }
    } else {
      const f = o.face || [0, 1]; let best = -1;
      for (const e of edges) { const s = e.wn[0] * f[0] + e.wn[1] * f[1]; const sc = s > 0.65 ? e.L : -1; if (sc > best) { best = sc; front = e; } }
      if (!front) front = edges[0];
      du = (o.doorT ?? 0.5) * front.L;
    }
    const fn = front.fr.n, fd = front.fr.d, ax = Math.abs(fd[0]) > 0.7;
    const S0 = ax ? (fd[0] > 0 ? X0 : X1) : (fd[2] > 0 ? Z0 : Z1), S1 = ax ? (fd[0] > 0 ? X1 : X0) : (fd[2] > 0 ? Z1 : Z0);
    const D0 = ax ? (fn[2] > 0 ? Z1 : Z0) : (fn[0] > 0 ? X1 : X0), D1 = ax ? (fn[2] > 0 ? Z0 : Z1) : (fn[0] > 0 ? X0 : X1);
    const rel = (s, d) => { const a = S0 + (S1 - S0) * s, b = D0 + (D1 - D0) * d; return ax ? [a, b] : [b, a]; };
    const relRect = (s0, s1, d0, d1) => { const p = rel(s0, d0), q = rel(s1, d1); return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])]; };
    const axisOf = (ridge) => ((ridge === 'along') === ax ? 'x' : 'z');
    const yb = o.yb ?? 0.6, nF = o.floors ?? 2, fh = o.fh ?? 3.0, E = o.E ?? yb + nF * fh + 0.25;
    const walls = o.walls || [[E, o.wall || C.cream]];
    const wo = o.win || {};
    const ww = wo.w ?? 0.95, wh = wo.h ?? 1.55, sill = wo.sill ?? 0.85, bay = wo.bay ?? 2.6;
    const trim = wo.trim === undefined ? C.white : wo.trim, frameP = wo.frame || C.white;
    const dw = o.doorW ?? 1.05, dh = o.doorH ?? 2.2;
    du = Math.max(dw / 2 + 0.3, Math.min(front.L - dw / 2 - 0.3, du));
    const ctx = { ring, edges, front, du, E, yb, rel, relRect, axisOf, X0, X1, Z0, Z1, wins: [] };
    for (const e of edges) {
      const isF = e === front, L = e.L;
      const win = [];   // { u, y0, y1, w }
      const ov = (o.edgeWin && o.edgeWin(e, isF)) || {}, eb = ov.bay ?? bay;
      const m = Math.min(ov.m ?? 1.0, L * 0.22), nb = ov.none || L < 1.6 ? 0 : Math.max(1, Math.round((L - 2 * m) / eb));
      for (let k = 0; k < nb; k++) {
        const u = m + (L - 2 * m) * (k + 0.5) / nb;
        for (let f = 0; f < nF; f++) {
          if (isF && f === 0 && Math.abs(u - du) < dw / 2 + ww / 2 + 0.3) continue;
          if (o.winSkip && o.winSkip(e, k, u, f, nb)) continue;
          const y0 = yb + f * fh + (ov.sill ?? sill), wd = ov.w ?? (f === 0 && wo.w0 ? wo.w0 : ww), hh = ov.h ?? (f === 0 && wo.h0 ? wo.h0 : wh);
          if (y0 + hh > E - 0.2) continue;
          win.push({ u, y0, y1: y0 + hh, w: Math.min(wd, L - 0.5) });
        }
      }
      ctx.wins.push({ e, win });
      let ya = 0;
      for (const [yt, paint] of walls) {
        const top = Math.min(yt, E), holes = [];
        for (const h of win) if (h.y0 >= ya - 1e-3 && h.y1 <= top + 1e-3) F.win(holes, e.fr, h.u, h.y0, h.y1, h.w, { D: 0.18, trim, frameP, sashOpt: { cols: wo.cols ?? 1, rows: wo.rows ?? 2, t: 0.07 }, sillX: 0.1, sillD: 0.1, lintel: wo.lintel === false ? null : { p: wo.head || trim, h: 0.16, x: 0.1, d: 0.06 } });
        if (isF && yb >= ya - 1e-3 && yb + dh <= top + 1e-3) holes.push({ u: du, w: dw, y0: yb, y1: yb + dh, noGlass: true });
        if (top > ya + 0.05) F.wall(paint, e.fr, 0, L, ya, top, holes, 0.18);
        ya = top; if (ya >= E) break;
      }
      // shutters, corner boards, the water table
      if (wo.shut) for (const h of win) for (const s of [-1, 1]) F.fbox(wo.shut, e.fr, h.u + s * (h.w / 2 + 0.06) - (s > 0 ? 0 : h.w * 0.45), h.u + s * (h.w / 2 + 0.06) + (s > 0 ? h.w * 0.45 : 0), h.y0 - 0.02, h.y1 + 0.02, -0.06, 0.0);
      if (o.corner) for (const u of [0, L]) F.fbox(o.corner, e.fr, u - 0.09, u + 0.09, 0.3, E, -0.05, 0.03);
      F.fbox(o.base || C.concDk, e.fr, -0.04, L + 0.04, 0, Math.max(0.35, yb), -0.05, 0.02);
      if (o.bandAt) for (const y of [].concat(o.bandAt)) F.fbox(o.bandP || trim || C.white, e.fr, -0.05, L + 0.05, y - 0.1, y + 0.1, -0.07, 0.02);
      if (o.timber) G.timbers(e.fr, 0, L, o.timber, E, win.filter(h => h.y1 > o.timber));
      if (o.cornice !== false) F.fbox(o.cornice || trim || C.white, e.fr, -0.05, L + 0.05, E - 0.22, E, -0.08, 0.02);
    }
    // the front door: a panelled door with a glazed upper half, a casing, a transom and steps
    {
      const fr = front.fr, u = du;
      F.fq(o.doorP || C.door, fr, u - dw / 2, u + dw / 2, yb, yb + dh, 0.16);
      F.fq(GL, fr, u - dw / 2 + 0.15, u + dw / 2 - 0.15, yb + dh * 0.5, yb + dh - 0.15, 0.15);
      for (const s of [-1, 1]) F.fbox(trim || C.white, fr, u + s * (dw / 2 + 0.06) - 0.07, u + s * (dw / 2 + 0.06) + 0.07, yb, yb + dh + 0.1, -0.06, 0.02);
      F.fbox(trim || C.white, fr, u - dw / 2 - 0.15, u + dw / 2 + 0.15, yb + dh + 0.05, yb + dh + 0.22, -0.08, 0.02);
      F.hq(C.lsd, fr, u - dw / 2, u + dw / 2, yb + 0.012, -0.02, 0.16, 1);
    }
    // roofs
    const R = o.roof || { type: 'hip' };
    const rp = R.p || C.shingle, soff = R.soffit === undefined ? (trim || C.white) : R.soffit;
    const gableP = R.gableP || walls[walls.length - 1][1];
    if (R.type === 'hip') {
      const half = Math.min(X1 - X0, Z1 - Z0) / 2;
      ctx.roof = G.slopeRoof(ring, E, { ov: R.ov ?? 0.5, inset: Math.min(R.inset ?? half * 0.92, half * 0.92), pitch: R.pitch ?? 0.5, p: rp, soffit: soff });
    } else if (R.type === 'gable') {
      const axis = axisOf(R.ridge || 'along');
      ctx.roof = F.roof(rp, X0, X1, Z0, Z1, E, { type: 'gable', axis, pitch: R.pitch ?? 0.75, ov: R.ov ?? 0.4, gableP, soffit: soff });
      G.gableDress(ctx.roof, X0, X1, Z0, Z1, E, axis, { attic: R.attic !== false, timber: o.timber != null, trim: trim || C.white, gableP });
    } else if (R.type === 'rect') {
      // pitched roofs over front-relative rectangles of the outline, a low flat roof over the rest
      F.flatRoof(ring, E - 0.02, E + 0.2, { roofP: C.membDk, copeP: soff || C.white, wallP: walls[walls.length - 1][1] });
      for (const q of R.rects) {
        const [x0, x1, z0, z1] = relRect(q.s[0], q.s[1], q.d[0], q.d[1]), axis = axisOf(q.ridge || 'along'), form = q.form || 'hip';
        const r = F.roof(q.p || rp, x0, x1, z0, z1, E, { type: form, axis, pitch: q.pitch ?? R.pitch ?? 0.6, ov: q.ov ?? R.ov ?? 0.45, gableP, soffit: soff });
        if (form === 'gable') G.gableDress(r, x0, x1, z0, z1, E, axis, { attic: q.attic !== false, timber: o.timber != null, trim: trim || C.white, gableP });
        if (!ctx.roof) ctx.roof = r;
      }
    } else if (R.type === 'flat') {
      F.flatRoof(ring, E, E + (R.par ?? 0.5), { roofP: rp, copeP: R.cope || trim || C.white, wallP: walls[walls.length - 1][1] });
    }
    for (const g of o.gables || []) {
      const [x0, x1, z0, z1] = relRect(g.s[0], g.s[1], g.d[0], g.d[1]), axis = axisOf(g.ridge || 'across'), y = g.y ?? E;
      const r = F.roof(g.p || rp, x0, x1, z0, z1, y, { type: 'gable', axis, pitch: g.pitch ?? R.pitch ?? 0.75, ov: g.ov ?? 0.35, gableP: g.gableP || gableP, soffit: soff });
      // walls under a gable that stands proud of the main roof: drawn from the eave up by the gable triangle only
      G.gableDress(r, x0, x1, z0, z1, y, axis, { attic: g.attic !== false, timber: o.timber != null, trim: trim || C.white, gableP: g.gableP || gableP, only: g.only });
    }
    if (o.porch) {
      const pc = o.porch, u0 = pc.s[0] * front.L, u1 = pc.s[1] * front.L;
      ctx.porchFoot = G.porch(front.fr, u0, u1, pc.dp ?? 2.2, { yb: pc.yb ?? Math.max(0.3, yb - 0.05), h: pc.h ?? 2.6, n: pc.n ?? 3, type: pc.type || 'shed', colP: pc.colP || trim || C.white, roofP: pc.roofP || rp, su: pc.su != null ? pc.su * front.L : du, round: pc.round, rail: pc.rail !== false, pitch: pc.pitch ?? 0.3 });
    } else if (yb > 0.12 && o.steps !== false) {
      const ns = Math.max(1, Math.round(yb / 0.17));
      F.steps(o.stepP || C.conc, front.fr, du - dw / 2 - 0.4, du + dw / 2 + 0.4, yb, ns, 0.3, 0);
      ctx.porchFoot = -ns * 0.3;
      if (o.stoop) { F.fbox(o.stoop.p || trim || C.white, front.fr, du - dw / 2 - 0.5, du + dw / 2 + 0.5, yb + dh + 0.25, yb + dh + 0.4, -1.2, 0.02); for (const s of [-1, 1]) F.fbox(o.stoop.p || trim || C.white, front.fr, du + s * (dw / 2 + 0.4) - 0.07, du + s * (dw / 2 + 0.4) + 0.07, yb, yb + dh + 0.25, -1.15, -1.0); }
    }
    for (const d of o.dormers || []) {
      if (!ctx.roof) break;
      const u = d.s * front.L, pb = ctx.roof.pitch ?? 0.5;
      F.dormer(front.fr, u, E + (d.y ?? 0.5), d.w ?? 1.6, d.h ?? 1.3, d.sb ?? 0.9, { wallP: d.wallP || trim || C.white, roofP: rp, trimP: trim || C.white, pitchBack: pb, yEave: E, rp: d.rp ?? 0.8 });
    }
    for (const [s, d, w = 0.9, dd = 0.6, top = null] of o.chim || []) {
      const [x, z] = rel(s, d);
      // (one that stands proud of the walls runs down to the ground; the rest start inside, under the eave)
      const out = Math.min(x - w / 2 - X0, X1 - x - w / 2, z - dd / 2 - Z0, Z1 - z - dd / 2) < 0.01;
      F.chimney(o.chimP || C.brickDk, C.lsd, x, z, w, dd, out ? 0 : E - 1.0, top ?? (ctx.roof ? (ctx.roof.yR ?? ctx.roof.yT ?? E) + 1.2 : E + 1.2));
    }
    // grounds: the walk to the street, foundation shrubs, the sign and trees
    if (o.walk !== false) G.walk(front.fr, du, o.walkW ?? 1.5, ctx.porchFoot ?? 0, o.walkLen ?? 30);
    if (o.hedge !== false) G.hedge(front.fr, 0.8, front.L - 0.8, [[du - dw / 2 - 1.2, du + dw / 2 + 1.2], ...(o.porch ? [[o.porch.s[0] * front.L - 0.6, o.porch.s[1] * front.L + 0.6]] : [])], { step: 1.5, h: 0.8, w: 1.0, dep: -0.85 });
    if (o.sign) {
      const sg = o.sign, u = (sg.s ?? 0.2) * front.L;
      if (sg.kind === 'mono') G.sign(front.fr, u, sg.d ?? -5, sg.lines, { h: sg.h ?? 1.1 }); else G.postSign(front.fr, u, sg.d ?? -5, sg.lines, sg);
    }
    for (const [s, d, h, k] of o.trees || []) { const q = front.fr.P(s * front.L, 0, d); G.tree(q[0], q[2], h, k, { wall: 2.5, gap: 4.5 }); }
    if (o.after) o.after(ctx);
    return ctx;
  };
  // half-timbering on a wall frame between y0 and y1 over u0..u1: a sill and a head plate, posts every ~0.75 m
  // that stop at windows, and a brace either side of each window group.
  G.timbers = (fr, u0, u1, y0, y1, wins = []) => {
    const T = C.timber;
    F.fq(T, fr, u0, u1, y0, y0 + 0.2, -0.03); F.fq(T, fr, u0, u1, y1 - 0.42, y1 - 0.24, -0.03);
    for (let u = u0 + 0.18; u < u1 - 0.1; u += 0.72) {
      const w = wins.find(h => Math.abs(u - h.u) < h.w / 2 + 0.16);
      if (w) { if (w.y0 > y0 + 0.5) F.fq(T, fr, u - 0.08, u + 0.08, y0 + 0.2, w.y0 - 0.12, -0.03); if (w.y1 < y1 - 0.8) F.fq(T, fr, u - 0.08, u + 0.08, w.y1 + 0.12, y1 - 0.42, -0.03); continue; }
      F.fq(T, fr, u - 0.08, u + 0.08, y0 + 0.2, y1 - 0.42, -0.03);
    }
  };
  // a gable end's dressing for a roof from F.roof: an attic window pair (or half-timbers) in each gable triangle
  G.gableDress = (r, x0, x1, z0, z1, y, axis, { attic = true, timber = false, trim = C.white, only = null } = {}) => {
    const ends = axis === 'x' ? [[F.frame(x0, z0, -1, 0), z1 - z0, -1], [F.frame(x1, z1, 1, 0), z1 - z0, 1]] : [[F.frame(x1, z0, 0, -1), x1 - x0, -1], [F.frame(x0, z1, 0, 1), x1 - x0, 1]];
    for (const [fr, L, sd] of ends) {
      if (only && only !== sd) continue;
      const uc = L / 2, rise = r.yR - y;
      if (rise < 1.4) continue;
      if (timber) {
        for (let u = 0.35; u < L - 0.2; u += 0.7) { const hh = rise * (1 - Math.abs(u - uc) / (L / 2)) - 0.25; if (hh > 0.4) F.fq(C.timber, fr, u - 0.07, u + 0.07, y, y + hh, -0.03); }
        F.fq(C.timber, fr, 0, L, y, y + 0.18, -0.035);
      }
      if (attic) {
        const wh = Math.min(1.3, rise * 0.45), w = Math.min(0.8, L * 0.12), y0 = y + Math.max(0.35, rise * 0.22);
        for (const s of (L > 7 ? [-1, 1] : [0])) {
          const u = uc + s * (w / 2 + 0.12);
          F.fq(GL, fr, u - w / 2, u + w / 2, y0, y0 + wh, -0.02);
          F.fq(trim, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.1, y0, -0.05); F.fq(trim, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y0 + wh, y0 + wh + 0.12, -0.05);
          F.fq(trim, fr, u - w / 2 - 0.1, u - w / 2, y0, y0 + wh, -0.05); F.fq(trim, fr, u + w / 2, u + w / 2 + 0.1, y0, y0 + wh, -0.05);
          F.fq(trim, fr, u - w / 2, u + w / 2, y0 + wh / 2 - 0.03, y0 + wh / 2 + 0.03, -0.04);
        }
      }
    }
  };
  return G;
}
