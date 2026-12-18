// Helpers for urbana-edge.js (not a landmark module itself, never listed in index.js MODULES).
// A copy of urbana-east-parts.js (so the Urbana edge matches urbana-east.js at the seams: same paints, windows, roofs,
// porticos and grounds) with the map-check box widened to the east edge of Urbana (Coler to the Carle campus) and
// north of University Avenue.
// Built on facade-kit.js: everything drawn here goes into its four shared buckets (brick, stone, glass, roof), so the
// whole module is four draw calls (plus one for the parked cars) however many buildings it holds.
//  - C: the shared paints (bucket + colour);
//  - map checks against streets, paths, other buildings and map trees so grounds never land in a lane;
//  - cheap flush windows (frame, glass, a shadow line, sill) for the many walk-up blocks; punched ones for the heroes;
//  - block(spec): a footprint-true apartment or office block: walls (one or two paints), window rows on every edge,
//    balconies, an entrance with canopy and walk on the street front, storefronts from the map's shop spans, bands,
//    flat / hipped / mansard roofs, rooftop plant, foundation planting and lawn trees;
//  - house(spec): a Greek-letter or Georgian house: punched sash windows, slate hip roof with dormers and chimneys,
//    and a giant-order portico, a bay or a turret;
//  - slopeRoof, portico, storefront, sign, bench and collision helpers.
export function makeParts(F, kit) {
  const { P } = F;
  const world = kit.world;
  const C = {
    brick: P('brick', '#8c4434'), brickDk: P('brick', '#713a2e'), brickOr: P('brick', '#a2563c'), brickBr: P('brick', '#7c4a38'),
    brickRd: P('brick', '#93412f'), brickTan: P('brick', '#b38d68'), brickBuff: P('brick', '#c6ab86'), brickPu: P('brick', '#6e3d36'),
    brickGy: P('brick', '#8a8580'), brickCh: P('brick', '#5e4038'), brickPale: P('brick', '#c9b9a0'),
    ls: P('stone', '#ddd4c0'), lsd: P('stone', '#c8bea8'), white: P('stone', '#f1efe9'), cream: P('stone', '#e8dfca'),
    stucco: P('stone', '#ebe4d4'), stuccoW: P('stone', '#f4f1ea'),
    conc: P('stone', '#c2bdb2'), concDk: P('stone', '#a29d93'), metal: P('stone', '#8b9195'), alu: P('stone', '#b4b8ba'),
    dark: P('stone', '#2b2e31'), bronze: P('stone', '#4a3f35'), door: P('stone', '#3a2c25'), green: P('stone', '#2f4a3a'),
    shadow: P('stone', '#3d3f41'), black: P('stone', '#1c1d1f'),
    panW: P('stone', '#ecebe6'), panG: P('stone', '#9ea3a6'), panC: P('stone', '#3e4246'), panWd: P('stone', '#a87a50'),
    panOr: P('stone', '#c8673a'), panBl: P('stone', '#5f7486'), panS: P('stone', '#d4ccbb'),
    sidW: P('stone', '#e6e2d8'), sidB: P('stone', '#c9bfa8'), sidG: P('stone', '#a9afa6'), sidBl: P('stone', '#8e9ea8'), sidY: P('stone', '#e2d3a4'),
    slate: P('roof', '#575c62'), slateDk: P('roof', '#4c5156'), memb: P('roof', '#7e807f'), membDk: P('roof', '#666867'),
    seam: P('roof', '#6c7277'), seamLt: P('roof', '#8a9095'), shingle: P('roof', '#5a5754'), shingleBr: P('roof', '#6b5a4a'),
    tile: P('roof', '#8a4a35'), shake: P('roof', '#6f6253'), seamGn: P('roof', '#4f6656'),
    pave: P('stone', '#bdb6a7'), paveDk: P('stone', '#a49d90'), paveRd: P('stone', '#a7735e'), mulch: P('stone', '#4b3b2d'),
    asph: P('stone', '#55585a'), wood: P('stone', '#7a5a3c'), sign: P('stone', '#24364a'), red: P('stone', '#a3262a'),
    play: P('stone', '#d8a531'), playR: P('stone', '#b8402e'), playB: P('stone', '#3a6ea5'),
  };
  const GL = F.GL;

  // ------------------------------------------------------------------ map checks (world metres)
  const BOX = [360, -1180, 1040, 620];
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
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > 600) continue;
      for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) { const k = key(a, b); let L = sgrid.get(k); if (!L) sgrid.set(k, L = []); L.push(s); }
    }
  }
  const segD = (x, z, s) => {
    const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    return Math.hypot(x - ax - t * dx, z - az - t * dz);
  };
  // distance from (x, z) to the nearest edge of a road ribbon of class in [c0, c1] (negative = on it)
  const roadDist = (x, z, c0 = 0, c1 = 2, reach = 1) => {
    let best = 99;
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    for (let a = i - reach; a <= i + reach; a++) for (let b = j - reach; b <= j + reach; b++) {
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
  const G = { roadDist, bldDist, treeGap, C, nTree: 0, nShrub: 0 };
  const YEW = [0.78, 0.9, 0.8], BOXW = [0.9, 1.0, 0.85], GOLD = [1.08, 1.05, 0.85];
  G.YEW = YEW; G.BOXW = BOXW; G.GOLD = GOLD;
  const MAXT = 120, MAXS = 200;
  // a tree at local (x, z) if the spot is clear of streets, paths, walls and other trees
  G.tree = (x, z, h, k = 'maple', { road = 2.4, path = 1.3, wall = 3.2, gap = 6 } = {}) => {
    if (G.nTree >= MAXT) return false;
    const [wx, wz] = F.W(x, z);
    if (roadDist(wx, wz, 0, 2) < road || roadDist(wx, wz, 3, 8) < path || bldDist(wx, wz) < wall || treeGap(wx, wz) < gap) return false;
    placed.push([wx, wz]); kit.tree(wx, 0, wz, h, k); G.nTree++; return true;
  };
  G.shrub = (x, z, h, w, t) => {
    if (G.nShrub >= MAXS) return false;
    const [wx, wz] = F.W(x, z);
    if (roadDist(wx, wz, 0, 2) < 0.8 || roadDist(wx, wz, 3, 8) < 0.5 || bldDist(wx, wz) < 0.35) return false;
    kit.shrub(wx, 0, wz, h, w, t); G.nShrub++; return true;
  };
  // foundation planting along a wall frame from u0 to u1, a metre out, skipping gaps [[a, b]]
  G.hedge = (fr, u0, u1, gaps = [], { step = 2.2, dep = -1.0, h = 0.9, w = 1.4, t = YEW } = {}) => {
    for (let u = u0; u <= u1 + 1e-6; u += step) {
      if (gaps.some(([a, b]) => u > a && u < b)) continue;
      const p = fr.P(u, 0, dep); G.shrub(p[0], p[2], h * (0.85 + ((u * 7.3) % 1) * 0.3), w, t);
    }
  };
  G.pad = (p, fr, u0, u1, d0, d1, y = 0.04) => F.hq(p, fr, u0, u1, y, d0, d1, 1);
  // an entry walk from a door at u straight out from depth d0 until it meets a path or street (or maxLen)
  G.walk = (fr, u, w = 2.0, d0 = 0, maxLen = 14, p = C.pave) => {
    let d = d0, end = d0;
    for (let k = 0; k < maxLen / 0.5; k++) {
      d -= 0.5;
      const q = fr.P(u, 0, d), [wx, wz] = F.W(q[0], q[2]);
      if (roadDist(wx, wz, 0, 2) < 0.3) break;
      end = d;
      if (roadDist(wx, wz, 3, 8) < -0.2) break;
      if (bldDist(wx, wz) < 0.2 && d < d0 - 1) break;
    }
    if (end < d0 - 0.2) G.pad(p, fr, u - w / 2, u + w / 2, d0, end, 0.045);
    return end;
  };
  G.col = (x, z, ux, uz, w, d, h) => {
    const [wx, wz] = F.W(x, z), [ox, oz] = F.W(0, 0), [ax, az] = F.W(ux, uz);
    kit.collideBox(wx, wz, w, d, Math.atan2(az - oz, ax - ox), h);
  };
  // collision box in wall space (u0..u1 along the wall, depth d0..d1, negative = outside)
  G.fcol = (fr, u0, u1, d0, d1, h) => { const c = fr.P((u0 + u1) / 2, 0, (d0 + d1) / 2); G.col(c[0], c[2], fr.d[0], fr.d[2], u1 - u0, d1 - d0, h); };
  G.bench = (fr, u, dep) => {
    F.fbox(C.concDk, fr, u - 0.85, u - 0.73, 0, 0.42, dep - 0.25, dep + 0.25); F.fbox(C.concDk, fr, u + 0.73, u + 0.85, 0, 0.42, dep - 0.25, dep + 0.25);
    F.fbox(C.wood, fr, u - 0.95, u + 0.95, 0.42, 0.48, dep - 0.25, dep + 0.22); F.fbox(C.wood, fr, u - 0.95, u + 0.95, 0.5, 0.86, dep + 0.2, dep + 0.27);
    G.fcol(fr, u - 0.95, u + 0.95, dep - 0.3, dep + 0.3, 0.6);
  };

  // ------------------------------------------------------------------ windows
  // flush window drawn on the face: frame, glass, glazing bars, a shadow line under the head, sill and lintel
  G.fw = (fr, u, y0, y1, w, o = {}) => {
    const t = o.t ?? 0.08, a = u - w / 2, b = u + w / 2;
    // layers 1.2-2 cm apart: frame, glass, bars (at 4 mm they fought from ~75 m)
    F.fq(o.frame || C.white, fr, a - t, b + t, y0 - t, y1 + t, -0.02);
    F.fq(GL, fr, a, b, y0, y1, -0.034);
    if (o.lite) { if (o.mull) F.fq(o.frame || C.white, fr, u - 0.035, u + 0.035, y0, y1, -0.046); return; }
    F.fq(C.shadow, fr, a, b, y1 - 0.13, y1, -0.046);
    if (o.mull) F.fq(o.frame || C.white, fr, u - 0.035, u + 0.035, y0, y1 - 0.13, -0.046);
    if (o.rail) { const y = y0 + (y1 - y0) * o.rail; F.fq(o.frame || C.white, fr, a, b, y - 0.035, y + 0.035, -0.046); }
    if (o.sill) F.fq(o.sill, fr, a - t - 0.07, b + t + 0.07, y0 - t - 0.12, y0 - t + 0.005, -0.052);
    if (o.lintel) F.fq(o.lintel, fr, a - t - 0.12, b + t + 0.12, y1 + t, y1 + t + (o.lh ?? 0.24), -0.026);
    if (o.shut) for (const s of [-1, 1]) F.fq(o.shut, fr, u + s * (w / 2 + t + 0.02) - (s < 0 ? w * 0.45 : 0), u + s * (w / 2 + t + 0.02) + (s > 0 ? w * 0.45 : 0), y0 - t, y1 + t, -0.02);
  };
  // glass door with frame (flush), u centre, w wide, from y0, h tall
  G.fdoor = (fr, u, y0, w, h, o = {}) => {
    const a = u - w / 2, b = u + w / 2;
    F.fq(o.frame || C.dark, fr, a - 0.1, b + 0.1, y0, y0 + h + 0.1, -0.014);
    F.fq(GL, fr, a, b, y0, y0 + h, -0.03);
    F.fq(o.frame || C.dark, fr, u - 0.04, u + 0.04, y0, y0 + h, -0.036);
    F.fq(o.frame || C.dark, fr, a, b, y0 + h * 0.78 - 0.04, y0 + h * 0.78 + 0.04, -0.036);
  };

  // ------------------------------------------------------------------ roofs
  // hipped roof on any (wound) outline: eaves on an outward offset 'ov' at the wall top y, slopes rising 'pitch' per
  // metre to a flat deck inset 'inset' metres. Soffit under the overhang.
  G.slopeRoof = (ring, y, { ov = 0.45, inset = 4, pitch = 0.6, p = C.slate, soffit = C.white, deck = null, fascia = null } = {}) => {
    const r = F.wind(ring), out = kit.offset(r, ov), inn = kit.offset(r, -inset);
    const yE = y - ov * pitch, yT = y + inset * pitch;
    for (let i = 0; i < r.length; i++) {
      const j = (i + 1) % r.length, a = r[i], b = r[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
      const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      F.quad(p, [out[i][0], yE, out[i][1]], [out[j][0], yE, out[j][1]], [inn[j][0], yT, inn[j][1]], [inn[i][0], yT, inn[i][1]], [nx, 1, nz]);
    }
    F.flatPoly(deck || p, inn, yT);
    if (soffit && ov > 0.05) F.flatPoly(soffit, out, yE, -1, [kit.offset(r, -0.02)]);
    if (fascia && ov > 0.05) F.ext(fascia, out, yE - 0.22, yE, [kit.offset(r, ov - 0.06)]);
    return { yE, yT, pitch, y, inset };
  };
  // the largest safe hip inset for a ring: under half its narrowest width (probed along each edge's inward normal)
  G.safeInset = (ring, cap = 6) => {
    const r = F.wind(ring); let m = cap;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.5) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;   // inward
      for (let d = 0.5; d < cap * 2; d += 0.5) {
        const x = mx + nx * d, z = mz + nz * d;
        let inside = false; for (let p = 0, q = r.length - 1; p < r.length; q = p++) { const A = r[p], B = r[q]; if ((A[1] > z) !== (B[1] > z) && x < (B[0] - A[0]) * (z - A[1]) / (B[1] - A[1]) + A[0]) inside = !inside; }
        if (!inside) { m = Math.min(m, d * 0.45); break; }
      }
    }
    return Math.max(0.6, m);
  };
  G.flatRoofH = (ring, holes, y, yTop, { roofP = C.memb, copeP = C.ls, wallP = null, t = 0.3 } = {}) => {
    const r = F.wind(ring), hs = holes.map(h => F.wind(h));
    F.flatPoly(roofP, kit.offset(r, -t * 0.5), y, 1, hs.map(h => kit.offset(h, t * 0.5)));
    if (wallP) { F.ext(wallP, kit.offset(r, -0.001), y, yTop - 0.1, [kit.offset(r, -t)]); for (const h of hs) F.ext(wallP, kit.offset(h, t), y, yTop - 0.1, [kit.offset(h, 0.001)]); }
    F.ext(copeP, kit.offset(r, 0.04), yTop - 0.1, yTop, [kit.offset(r, -t - 0.02)]);
    for (const h of hs) F.ext(copeP, kit.offset(h, t + 0.02), yTop - 0.1, yTop, [kit.offset(h, -0.04)]);
  };
  G.plant = (x, z, y, w = 4, d = 3, h = 1.6, ry = 0) => {
    F.boxr(C.alu, x, z, w, d, y, y + h, ry);
    F.boxr(C.metal, x + w * 0.2, z, w * 0.35, d * 0.5, y + h, y + h + 0.45, ry);
  };

  // a shed dormer on a mansard or roof slope above wall frame fr: centred at u, w wide, front face from yb up h, set back sb
  G.shedDormerLite = (fr, u, yb, w, h, { sb = 0.45, back = 2.6, wallP = C.shake, roofP = C.shake, trimP = C.white } = {}) => {
    F.fbox(wallP, fr, u - w / 2, u + w / 2, yb - 0.8, yb + h, sb, sb + back);
    F.fbox(roofP, fr, u - w / 2 - 0.15, u + w / 2 + 0.15, yb + h, yb + h + 0.14, sb - 0.2, sb + back);
    F.fq(trimP, fr, u - w / 2 + 0.15, u + w / 2 - 0.15, yb + 0.1, yb + h - 0.1, sb - 0.01);
    F.fq(F.GL, fr, u - w / 2 + 0.25, u + w / 2 - 0.25, yb + 0.2, yb + h - 0.2, sb - 0.02);
    F.fq(trimP, fr, u - 0.03, u + 0.03, yb + 0.2, yb + h - 0.2, sb - 0.03);
  };
  // ------------------------------------------------------------------ porticos, storefronts, signs
  // giant-order portico before a wall frame fr: centred at u, width w, depth dp, n columns, from deck yb to height H
  G.portico = (fr, u, w, dp, n, yb, H, { colP = C.white, entP = C.white, roofP = C.slate, pediment = true, deckP = C.ls, r = 0.28, name = null, steps = true, balc = false } = {}) => {
    const u0 = u - w / 2, u1 = u + w / 2;
    F.fbox(deckP, fr, u0 - 0.3, u1 + 0.3, 0, yb, -dp - 0.3, 0.05);
    const ang = Math.atan2(fr.d[2], fr.d[0]);
    for (let k = 0; k < n; k++) {
      const uu = u0 + 0.4 + k * (w - 0.8) / (n - 1), q = fr.P(uu, 0, -dp + 0.4);
      F.boxr(colP, q[0], q[2], r * 2.4, r * 2.4, yb, yb + 0.28, -ang);
      F.cyl(colP, r * 0.86, r, H - yb - 0.7, q[0], yb + 0.28, q[2], 8);
      F.boxr(colP, q[0], q[2], r * 2.5, r * 2.5, H - 0.42, H - 0.3, -ang);
      const [wx, wz] = F.W(q[0], q[2]); kit.collideCircle(wx, wz, r + 0.1, H);
    }
    F.fbox(entP, fr, u0 - 0.1, u1 + 0.1, H - 0.3, H + 0.55, -dp - 0.05, 0.05);
    F.fbox(entP, fr, u0 - 0.25, u1 + 0.25, H + 0.55, H + 0.78, -dp - 0.25, 0.05);
    if (name) { const nh = Math.min(0.4, (w - 0.4) / name.length / 1.1); G.greek(C.dark, fr, name, u, H + 0.08, nh, nh * 1.1, -dp - 0.07, 0.14); }
    F.hq(entP, fr, u0, u1, H - 0.31, -dp, 0, -1);
    let top = H + 0.78;
    if (pediment) {
      const rise = w * 0.2;
      for (const s of [-1, 1]) F.beam(entP, fr.P(u + s * (w / 2 + 0.3), top, -dp - 0.2), fr.P(u, top + rise + 0.1, -dp - 0.2), 0.3, 0.3, fr.n);
      F.fpoly(entP, fr, [[u0, top], [u1, top], [u, top + rise]], -dp - 0.05);
      for (const s of [-1, 1]) F.quad(roofP, fr.P(u + s * (w / 2 + 0.3), top, -dp - 0.3), fr.P(u + s * (w / 2 + 0.3), top, 0.8), fr.P(u, top + rise + 0.1, 0.8), fr.P(u, top + rise + 0.1, -dp - 0.3), [fr.d[0] * s, 1, fr.d[2] * s]);
    } else {
      F.hq(roofP, fr, u0 - 0.2, u1 + 0.2, top + 0.01, -dp - 0.2, 0.05, 1);
      if (balc) {
        F.fbox(entP, fr, u0, u1, top + 0.9, top + 1.0, -dp, 0.05);
        for (let uu = u0 + 0.15; uu < u1 - 0.1; uu += 0.32) F.fbox(entP, fr, uu - 0.04, uu + 0.04, top, top + 0.9, -dp + 0.04, -dp + 0.12);
        for (const s of [u0, u1 - 0.1]) F.fbox(entP, fr, s, s + 0.1, top, top + 1.0, -dp, 0.05);
      }
    }
    if (steps && yb > 0.05) { const ns = Math.max(1, Math.round(yb / 0.16)); F.steps(deckP, fr, u - Math.min(w / 2, 2.2), u + Math.min(w / 2, 2.2), yb, ns, 0.3, -dp - 0.3); return -dp - 0.3 - ns * 0.3; }
    return -dp - 0.3;
  };
  // a storefront on frame fr over u0..u1: bulkhead, glass with mullions, a door, a name band above and an awning
  G.storefront = (fr, u0, u1, name, { y1 = 3.4, band = C.dark, letter = C.white, frame = C.dark, awning = null, door = null, bandH = 0.75 } = {}) => {
    const L = u1 - u0; if (L < 1.5) return;
    G.nShopF = (G.nShopF || 0) + 1;
    F.fq(C.conc, fr, u0, u1, 0, 0.45, -0.02);
    F.fq(GL, fr, u0 + 0.1, u1 - 0.1, 0.45, y1 - 0.1, -0.03);
    F.fq(frame, fr, u0, u1, y1 - 0.12, y1, -0.04);
    F.fq(frame, fr, u0, u0 + 0.12, 0, y1, -0.04); F.fq(frame, fr, u1 - 0.12, u1, 0, y1, -0.04);
    const n = Math.max(1, Math.round(L / 1.7)); for (let k = 1; k < n; k++) { const u = u0 + L * k / n; F.fq(frame, fr, u - 0.05, u + 0.05, 0.45, y1, -0.045); }
    F.fq(frame, fr, u0, u1, 0.42, 0.5, -0.045);
    const du = door ?? (u0 + u1) / 2;
    F.fq(frame, fr, du - 0.6, du + 0.6, 0.02, 2.35, -0.05); F.fq(GL, fr, du - 0.5, du + 0.5, 0.05, 2.25, -0.06); F.fq(C.alu, fr, du - 0.03, du + 0.03, 0.9, 1.4, -0.07);
    if (name) {
      F.fbox(band, fr, u0, u1, y1 + 0.1, y1 + 0.1 + bandH, -0.12, 0.0);
      const nh = Math.min(0.42, bandH * 0.62, (L - 0.4) / Math.max(1, name.length) / 0.9);
      F.letters(letter, fr, name, (u0 + u1) / 2, y1 + 0.1 + (bandH - nh) / 2, nh, nh * 0.9, -0.135, 0.14);
    }
    if (awning) {
      const yA = y1 + 0.05, dA = 1.3;
      F.quad(awning, fr.P(u0 + 0.1, yA + 0.05, 0), fr.P(u1 - 0.1, yA + 0.05, 0), fr.P(u1 - 0.1, yA - 0.55, -dA), fr.P(u0 + 0.1, yA - 0.55, -dA), [fr.n[0], 1, fr.n[2]]);
      F.fq(awning, fr, u0 + 0.1, u1 - 0.1, yA - 0.85, yA - 0.55, -dA);
    }
  };
  // shop spans from the map (street.shops) on a building with this OSM id: [{ a: [x, z], b: [x, z], name }]
  const shopSpans = new Map();
  { const S = world.street; if (S && S.shops) for (const s of S.shops) { const b = world.b[s[9]]; if (!b) continue; const id = b[7]; let L = shopSpans.get(id); if (!L) shopSpans.set(id, L = []); L.push({ a: [s[0] / 10, s[1] / 10], b: [s[2] / 10, s[3] / 10], name: (S.names && S.names[s[5]]) || '' }); } }
  G.shops = (id) => shopSpans.get(id) || [];
  // a low monument sign: limestone base, dark panel with light letters, on frame fr at u, depth d (negative = outside)
  G.sign = (fr, u, d, text, { w = null, h = 1.1, panel = C.sign, base = C.ls } = {}) => {
    const lines = Array.isArray(text) ? text : [text];
    const n = Math.max(...lines.map(t => t.length)), cap = 0.17, pitch = 0.17;
    const W = w || Math.max(1.6, n * pitch + 0.5);
    const ok = (dd) => [0, W / 2, -W / 2].every(du => { const q = fr.P(u + du, 0, dd), [wx, wz] = F.W(q[0], q[2]); return roadDist(wx, wz, 3, 8) > 0.8 && roadDist(wx, wz, 0, 2) > 1.3 && bldDist(wx, wz) > 0.8; });
    let tries = 0; while (!ok(d) && tries++ < 8) d += 0.6;
    if (!ok(d)) return false;
    const p0 = fr.P(u - W / 2, 0, d), g = F.frame(p0[0], p0[2], fr.n[0], fr.n[2]);
    F.fbox(base, g, -0.1, W + 0.1, 0, 0.35, -0.05, 0.4);
    F.fbox(panel, g, 0, W, 0.35, h, 0, 0.3);
    lines.forEach((t, i) => F.letters(C.white, g, t, W / 2, h - 0.3 - i * 0.28, cap, pitch, -0.015, 0.13));
    const p1 = g.P(W, 0, 0.3), back = F.frame(p1[0], p1[2], -fr.n[0], -fr.n[2]);
    lines.forEach((t, i) => F.letters(C.white, back, t, W / 2, h - 0.3 - i * 0.28, cap, pitch, -0.015, 0.13));
    const c = g.P(W / 2, 0, 0.15); G.col(c[0], c[2], fr.d[0], fr.d[2], W + 0.2, 0.45, h);
    return true;
  };

  // ------------------------------------------------------------------ edges and fronts
  G.edges = (ring) => {
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.05) continue;
      out.push({ fr: F.edge(a, b), L, i, a, b, mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2 });
    }
    return out;
  };
  // how far the street is in front of an edge (through streets only, then any road)
  G.frontDist = (e, c1 = 1) => { const q = e.fr.P(e.L / 2, 0, -1), [wx, wz] = F.W(q[0], q[2]); let best = 99; for (let d = 0; d <= 30; d += 2) { const p = e.fr.P(e.L / 2, 0, -1 - d), [x, z] = F.W(p[0], p[2]); if (roadDist(x, z, 0, c1) < 0.5) { best = d; break; } } void wx; void wz; return best; };
  G.front = (edges, minL = 5) => { let best = null, bs = 1e9; for (const e of edges) { if (e.L < minL) continue; const s = G.frontDist(e) - Math.min(e.L, 40) * 0.08; if (s < bs) { bs = s; best = e; } } return best || edges.reduce((a, b) => (b.L > a.L ? b : a)); };
  // nearest edge to a local point, with u along it
  G.nearest = (edges, [x, z]) => { let best = null, bd = 1e9, bu = 0; for (const e of edges) { const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], t = Math.max(0, Math.min(1, ((x - e.a[0]) * dx + (z - e.a[1]) * dz) / (e.L * e.L))); const d = Math.hypot(x - e.a[0] - t * dx, z - e.a[1] - t * dz); if (d < bd) { bd = d; best = e; bu = t * e.L; } } return [best, bu, bd]; };
  const spans = (L, gaps) => { const out = []; let a = 0; for (const [g0, g1] of gaps.slice().sort((p, q) => p[0] - q[0])) { if (g0 > a) out.push([a, g0]); a = Math.max(a, g1); } if (a < L) out.push([a, L]); return out; };
  G.spans = spans;

  // ------------------------------------------------------------------ the generic block
  // s: id, n (floors), fh (floor height), yb (ground floor level), gh (ground floor height, default fh),
  //    wall (paint) | wallOf(e) ; upper: { y, p } (a second paint above y, e.g. siding over a brick ground floor),
  //    win: { w, h, s (sill above floor), bay, frame, mull, rail, sill, lintel, pair, shut } ; winG (ground floor override),
  //    bands: [{ y0, y1, p, out }], cornice: { h, p, out }, roof: { type: 'flat' | 'hip' | 'mansard' | 'fascia', ... },
  //    balc: { every, p, rail, from, edges: 'front' | 'long' | 'all', d }, door: { style, name, u, sign } | false,
  //    shopsOn: true to dress the map's storefronts, accent: { every, p } (bays painted in an accent colour),
  //    grounds: { trees, hedge }, phi
  G.block = (s) => {
    const fp = kit.footprint(s.id); if (!fp) return null;
    F.site(fp.cx, fp.cz, s.phi ?? F.phiOf(s.id));
    // ringW: an optional world-space outline used in place of the map's (e.g. the main mass of a footprint whose
    // front porch or loggia is drawn separately)
    const ring = F.wind(s.ringW ? F.ringL(s.ringW) : F.fp(s.id));
    const holes = s.ringW ? [] : (fp.holes || []).map(h => F.wind(F.ringL(h)));
    const n = s.n ?? 3, fh = s.fh ?? 3.0, yb = s.yb ?? 0.3, gh = s.gh ?? fh;
    const E = s.E ?? (yb + gh + (n - 1) * fh + 0.6);
    const W = { w: 1.4, h: 1.5, s: 0.9, bay: 3.2, frame: C.white, ...(s.win || {}) };
    const edges = G.edges(ring);
    const front = s.frontEdge != null ? edges.find(e => e.i === s.frontEdge) || G.front(edges) : G.front(edges);
    const ctx = { ring, edges, front, E, yb, n, fh, gh, holes };
    // storefronts from the map
    const shopOn = new Map();
    if (s.shopsOn !== false) for (const sp of G.shops(s.id)) {
      const A = F.L(...sp.a), B = F.L(...sp.b), M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      const [e, u, d] = G.nearest(edges, M); if (!e || d > 2.5) continue;
      const half = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2;
      let L = shopOn.get(e); if (!L) shopOn.set(e, L = []);
      L.push({ u0: Math.max(0.3, u - half - 0.4), u1: Math.min(e.L - 0.3, u + half + 0.4), name: sp.name.toUpperCase() });
    }
    // entrance on the front
    let door = null;
    if (s.door !== false && front) {
      const d = s.door || {};
      let u = d.u ?? front.L / 2;
      const sh = shopOn.get(front);
      if (sh && d.u == null) { // put the lobby between or beside the shops
        let bestU = u, bd = -1; for (let t = 0.12; t <= 0.88; t += 0.04) { const uu = front.L * t, g = Math.min(...sh.map(q => Math.max(q.u0 - uu, uu - q.u1))); if (g > bd) { bd = g; bestU = uu; } }
        u = bestU; if (bd < 1.5) u = null;
      }
      if (u != null) door = { e: front, u: Math.max(1.6, Math.min(front.L - 1.6, u)), w: d.w ?? 1.9, style: d.style || 'canopy', name: d.name, sign: d.sign };
    }
    ctx.door = door;
    const wallOf = (e, y) => (s.upper && y >= s.upper.y ? (s.upper.pOf ? s.upper.pOf(e) : s.upper.p) : (s.wallOf ? s.wallOf(e) : s.wall || C.brick));
    const allEdges = edges.concat(holes.flatMap(h => G.edges(h.slice().reverse()).map(e => ({ ...e, court: true }))));
    for (const e of allEdges) {
      const fr = e.fr, L = e.L;
      const top = s.topOf ? s.topOf(e) : E;
      // walls
      if (s.upper && s.upper.y < top) { F.wall(wallOf(e, 0), fr, 0, L, 0, s.upper.y); F.wall(wallOf(e, s.upper.y), fr, 0, L, s.upper.y, top); }
      else F.wall(wallOf(e, 0), fr, 0, L, 0, top);
      if (s.edge && s.edge(e, ctx) === true) continue;
      const shops = shopOn.get(e) || [];
      for (const q of shops) G.storefront(fr, q.u0, q.u1, q.name, { y1: Math.min(gh + yb - 0.3, 3.6), ...(s.shopOpt || {}) });
      const isDoor = door && door.e === e;
      const gaps = shops.map(q => [q.u0 - 0.3, q.u1 + 0.3]).concat(isDoor ? [[door.u - door.w / 2 - 0.9, door.u + door.w / 2 + 0.9]] : []);
      let bals = null;
      if (s.balc) { const ed = s.balc.edges || 'front'; const ok = ed === 'all' ? !e.court : ed === 'long' ? (!e.court && L > 14) : ed === 'court' ? e.court : ed === 'fn' ? s.balc.fn(e, ctx) : e === front; if (ok) bals = s.balc; }
      // window bays (cheap 'lite' windows on walls far from any street)
      const lite = s.lite !== false && G.frontDist(e, 2) > 26;
      if (L >= (s.minL ?? 2.6)) {
        const bay = W.bay, margin = Math.min(1.0, L * 0.2), nb = Math.max(1, Math.round((L - 2 * margin) / bay)), b = (L - 2 * margin) / nb;
        for (let k = 0; k < nb; k++) {
          const u = margin + b * (k + 0.5);
          const accent = s.accent && (k % s.accent.every === (s.accent.off ?? 0)) && L > 8;
          if (accent) F.fq(s.accent.p, fr, u - b / 2 + 0.15, u + b / 2 - 0.15, s.accent.y0 ?? (yb + gh), top - (s.accent.top ?? 0.6), -0.006);
          for (let f = 0; f < n; f++) {
            const y = f === 0 ? yb : yb + gh + (f - 1) * fh;
            const Wf = f === 0 && s.winG ? { ...W, ...s.winG, lite } : lite ? { ...W, lite } : W;
            const y0 = y + Wf.s, y1 = y0 + Wf.h;
            if (y1 > top - 0.25) continue;
            if (f === 0 && gaps.some(([g0, g1]) => u + Wf.w / 2 > g0 && u - Wf.w / 2 < g1)) continue;
            if (s.skip && s.skip(e, k, f, u, nb)) continue;
            const balHere = bals && f >= (bals.from ?? 1) && (k % (bals.every ?? 2)) === (bals.off ?? 0);
            if (balHere) {
              // balcony: a sliding door, a slab and a railing
              const bw = Math.min(b - 0.3, bals.w ?? 2.6), dd = bals.d ?? 1.3;
              G.fw(fr, u, y + 0.05, y + 2.25, Math.min(bw - 0.5, 1.9), { frame: Wf.frame, mull: true });
              F.fbox(bals.p || C.conc, fr, u - bw / 2, u + bw / 2, y - 0.12, y + 0.06, -dd, 0);
              const rp = bals.rail || C.dark;
              F.fq(rp, fr, u - bw / 2, u + bw / 2, y + 0.98, y + 1.05, -dd - 0.01);
              F.hq(rp, fr, u - bw / 2, u + bw / 2, y + 1.05, -dd - 0.01, -dd + 0.05, 1);
              for (const sd of [-1, 1]) F.sq(rp, fr, u + sd * bw / 2, y + 0.06, y + 1.05, -dd, 0, sd);
              if (bals.glass) { for (let uu = u - bw / 2 + 0.3; uu < u + bw / 2 - 0.1; uu += 0.3) F.fq(rp, fr, uu - 0.02, uu + 0.02, y + 0.06, y + 0.98, -dd - 0.005); F.fq(rp, fr, u - bw / 2, u + bw / 2, y + 0.06, y + 0.14, -dd - 0.005); }
              else { F.fq(bals.panel || rp, fr, u - bw / 2, u + bw / 2, y + 0.06, y + 0.98, -dd); F.fq(bals.panel || rp, fr, u + bw / 2, u - bw / 2, y + 0.06, y + 0.98, -dd + 0.01); }
              continue;
            }
            if (Wf.pair) { G.fw(fr, u - Wf.w / 2 - 0.12, y0, y1, Wf.w, Wf); G.fw(fr, u + Wf.w / 2 + 0.12, y0, y1, Wf.w, Wf); }
            else G.fw(fr, u, y0, y1, Wf.w, Wf);
          }
        }
      }
      // bands and cornice
      for (const bd of s.bands || []) if (bd.y1 <= top + 0.01) F.fbox(bd.p, fr, -(bd.out ?? 0.05), L + (bd.out ?? 0.05), bd.y0, bd.y1, -(bd.out ?? 0.05), 0.02);
      if (s.cornice && top >= E - 0.01) F.fbox(s.cornice.p, fr, -(s.cornice.out ?? 0.2), L + (s.cornice.out ?? 0.2), top - s.cornice.h, top, -(s.cornice.out ?? 0.2), 0.02);
      if (s.base) F.fbox(s.base.p, fr, -0.05, L + 0.05, 0, s.base.h, -0.05, 0.02);
      // entrance
      if (isDoor) {
        const u = door.u, w = door.w, dh = 2.5;
        G.fdoor(fr, u, yb, w, dh, { frame: s.doorFrame || C.dark });
        if (door.style === 'canopy') { F.fbox(s.canopyP || C.metal, fr, u - w / 2 - 0.9, u + w / 2 + 0.9, yb + dh + 0.25, yb + dh + 0.45, -1.7, 0.0); if (door.name) F.letters(C.white, fr, door.name, u, yb + dh + 0.27, 0.15, 0.15, -1.71, 0.13); }
        else if (door.style === 'gable') {
          const hw = w / 2 + 0.7, y2 = yb + dh + 0.3;
          F.fbox(C.white, fr, u - hw, u + hw, y2 - 0.1, y2 + 0.15, -1.5, 0);
          for (const sd of [-1, 1]) F.cyl(C.white, 0.09, 0.09, y2 - 0.1 - yb, ...(() => { const q = fr.P(u + sd * (hw - 0.15), 0, -1.35); return [q[0], yb, q[2]]; })(), 6);
          F.fpoly(C.white, fr, [[u - hw, y2 + 0.15], [u + hw, y2 + 0.15], [u, y2 + 0.95]], -1.5);
          for (const sd of [-1, 1]) F.quad(s.roofP || C.shingle, fr.P(u + sd * (hw + 0.1), y2 + 0.15, -1.6), fr.P(u + sd * (hw + 0.1), y2 + 0.15, 0.1), fr.P(u, y2 + 1.0, 0.1), fr.P(u, y2 + 1.0, -1.6), [fr.d[0] * sd, 1, fr.d[2] * sd]);
        } else F.fq(C.alu, fr, u - w / 2 - 0.3, u + w / 2 + 0.3, yb + dh + 0.1, yb + dh + 0.3, -0.03);
        let foot = 0;
        if (yb > 0.1) { const ns = Math.max(1, Math.round(yb / 0.16)); F.steps(C.conc, fr, u - w / 2 - 0.5, u + w / 2 + 0.5, yb, ns, 0.3, 0); foot = -ns * 0.3; }
        G.walk(fr, u, Math.max(1.6, w), foot, 18);
        if (door.sign) G.sign(fr, u + w / 2 + 3.2, -3.2, door.sign);
      }
      // foundation planting and lawn trees on the street front(s)
      if (!e.court && s.grounds !== false && L > 6) {
        const fd = G.frontDist(e, 2);
        if (fd < 26) {
          if (shops.length === 0) G.hedge(fr, 1.0, L - 1.0, gaps.map(([a, b]) => [a - 0.6, b + 0.6]), { step: s.hedgeStep ?? 3.0 });
          const treeD = Math.min(-4.5, -fd * 0.55);
          const kinds = s.treeKinds || ['maple', 'oak', 'locust', 'elm', 'orn'];
          for (let u = 4 + ((e.i * 3.7) % 4); u < L - 3; u += s.treeStep ?? 15) G.tree(fr.P(u, 0, treeD)[0], fr.P(u, 0, treeD)[2], 8 + ((u * 1.7 + e.i) % 4), kinds[Math.floor((u + e.i * 7) % kinds.length)]);
        }
      }
    }
    // roof
    const R = s.roof || { type: 'flat' };
    if (R.type === 'flat' || R.type === 'fascia') {
      if (R.type === 'flat') G.flatRoofH(ring, holes, E, E + (R.par ?? 0.7), { roofP: R.p || C.memb, copeP: R.cope || C.lsd, wallP: R.wallP || (s.upper ? (s.upper.pOf ? null : s.upper.p) : s.wall) || C.brick });
      else { // a deep metal fascia band, roof just behind it
        F.flatPoly(R.p || C.memb, ring, E + 0.05, 1, holes);
        F.ext(R.cope || C.dark, kit.offset(ring, 0.25), E - 0.5, E + 0.35, [kit.offset(ring, -0.02)]);
      }
      const A = Math.abs(F.area(ring));
      const np = Math.min(4, Math.floor(A / 400));
      for (let k = 0; k < np; k++) { const p = ring[Math.floor(k * ring.length / Math.max(1, np))], c = [0, 0]; const q = [(p[0] * 0.35 + c[0] * 0.65), (p[1] * 0.35 + c[1] * 0.65)]; if (pip(q[0], q[1], ring) && !holes.some(h => pip(q[0], q[1], h))) G.plant(q[0], q[1], E, 2.4, 1.8, 1.2); }
    } else if (R.type === 'hip' || R.type === 'mansard') {
      const inset = Math.min(R.inset ?? 99, G.safeInset(ring, R.cap ?? 6));
      ctx.roof = G.slopeRoof(ring, E, { ov: R.ov ?? (R.type === 'mansard' ? 0.15 : 0.45), inset, pitch: R.pitch ?? (R.type === 'mansard' ? 1.8 : 0.55), p: R.p || C.shingle, soffit: R.soffit ?? C.white, deck: R.deck || C.membDk, fascia: R.fascia || null });
    }
    if (s.after) s.after(ctx);
    return ctx;
  };

  // ------------------------------------------------------------------ the Greek / Georgian house
  // s: id, wall, trim, E (eave), yb, rows (punched window rows), roof paint, front: 'portico' | 'bay' | 'turret' | 'porch',
  //    pcols, pw, letters (Greek letters drawn over the door, ASCII stand-ins), dormers, chimneys
  G.house = (s) => {
    const fp = kit.footprint(s.id); if (!fp) return null;
    F.site(fp.cx, fp.cz, s.phi ?? F.phiOf(s.id));
    const ring = F.wind(F.fp(s.id));
    const edges = G.edges(ring);
    const front = s.frontEdge != null ? edges.find(e => e.i === s.frontEdge) : G.front(edges, 6);
    const E = s.E ?? 7.4, yb = s.yb ?? 0.7, wall = s.wall || C.brick, trim = s.trim || C.white;
    const sashO = { trim: s.sill || C.ls, frameP: trim, sashOpt: { cols: 2, rows: 2 }, lintel: s.lintel === false ? null : { p: s.lintelP || C.ls, h: 0.26 }, D: 0.16 };
    const rows = s.rows || [{ y0: yb + 0.8, y1: yb + 2.5 }, { y0: yb + 3.95, y1: yb + 5.55 }];
    const fu = s.fu ?? (front ? front.L / 2 : 0);
    for (const e of edges) {
      const fr = e.fr, L = e.L, holes = [];
      const isF = e === front;
      const dw = 1.6;
      if (isF) holes.push({ u: fu, w: dw, y0: yb, y1: yb + 2.6, noGlass: true });
      if (L > 3.2) {
        const nb = Math.max(1, Math.round((L - 1.4) / (s.bay ?? 3.0))), b = (L - 1.4) / nb;
        for (let k = 0; k < nb; k++) {
          const u = 0.7 + b * (k + 0.5);
          rows.forEach((r, ri) => {
            if (isF && ri === 0 && Math.abs(u - fu) < 1.9) return;
            if (isF && s.front === 'bay' && Math.abs(u - (s.bayU ?? fu)) < (s.bayW ?? 4) / 2 + 0.6) return;
            if (isF) F.win(holes, fr, u, r.y0, r.y1, r.w ?? 1.05, { ...sashO, ...(r.o || {}) });
            else G.fw(fr, u, r.y0, r.y1, r.w ?? 1.05, { frame: trim, rail: 0.55, mull: true, sill: s.sill || C.ls, lintel: s.lintel === false ? null : (s.lintelP || C.ls) });
            if (s.shut && isF) for (const sd of [-1, 1]) F.fq(s.shut, fr, u + sd * 0.82 - 0.27, u + sd * 0.82 + 0.27, r.y0, r.y1, -0.03);
          });
        }
      }
      F.wall(wall, fr, 0, L, 0, E, holes, 0.16);
      F.fbox(s.baseP || C.ls, fr, -0.06, L + 0.06, 0, yb + 0.1, -0.07, 0.02);
      F.fbox(trim, fr, -0.1, L + 0.1, E - 0.32, E, -0.16, 0.02);
      if (s.quoins) for (const u of [0.25, L - 0.25]) for (let y = yb + 0.1, k = 0; y < E - 0.6; y += 0.55, k++) F.fbox(s.quoins, fr, u - (k % 2 ? 0.32 : 0.22), u + (k % 2 ? 0.32 : 0.22), y, y + 0.48, -0.04, 0.02);
      if (isF) {
        F.fq(C.door, fr, fu - dw / 2, fu + dw / 2, yb, yb + 2.6, 0.16);
        F.fq(GL, fr, fu - dw / 2 + 0.15, fu + dw / 2 - 0.15, yb + 2.0, yb + 2.5, 0.15);
        F.fbox(trim, fr, fu - dw / 2 - 0.25, fu + dw / 2 + 0.25, yb + 2.6, yb + 2.85, -0.08, 0.02);
        let foot = -0.3;
        if (s.front === 'portico') foot = G.portico(fr, fu, s.pw ?? Math.min(L * 0.5, 9), s.pd ?? 2.6, s.pcols ?? 4, yb, E - 0.32, { pediment: s.pediment !== false, name: s.letters, roofP: s.roofP || C.slate, balc: s.pbalc });
        else if (s.front === 'porch') foot = G.portico(fr, fu, s.pw ?? 5, 2.2, s.pcols ?? 4, yb, yb + 3.0, { pediment: false, roofP: s.roofP || C.slate, r: 0.13, balc: true, name: s.letters });
        else {
          // a pedimented doorcase and steps
          F.fpoly(trim, fr, [[fu - 1.3, yb + 2.85], [fu + 1.3, yb + 2.85], [fu, yb + 3.5]], -0.1);
          for (const sd of [-1, 1]) F.fbox(trim, fr, fu + sd * 1.05 - 0.15, fu + sd * 1.05 + 0.15, yb, yb + 2.85, -0.14, 0.02);
          const ns = Math.max(1, Math.round(yb / 0.16)); F.steps(C.ls, fr, fu - 1.4, fu + 1.4, yb, ns, 0.3, 0); foot = -ns * 0.3;
          if (s.letters) G.greek(s.letterP || C.dark, fr, s.letters, fu, yb + 3.65, 0.5, 0.6, -0.03, 0.15);
        }
        if (s.front === 'bay') {
          const bu = s.bayU ?? fu + 4, bw = s.bayW ?? 3.6, bd = 1.0, bh = s.bayH ?? E - 0.3;
          const bf = F.frame(...(() => { const q = fr.P(bu - bw / 2, 0, -bd); return [q[0], q[2]]; })(), fr.n[0], fr.n[2]);
          const bh2 = [];
          for (const r of rows) F.win(bh2, bf, bw / 2, r.y0, r.y1 + 0.3, bw - 0.9, { ...sashO, sashOpt: { cols: 4, rows: 3 }, lintel: null });
          F.wall(wall, bf, 0, bw, 0, bh, bh2, 0.12);
          for (const sd of [0, 1]) { const g = F.frame(...(() => { const q = fr.P(bu + (sd ? bw / 2 : -bw / 2), 0, sd ? -bd : 0); return [q[0], q[2]]; })(), sd ? fr.d[0] : -fr.d[0], sd ? fr.d[2] : -fr.d[2]); F.wall(wall, g, 0, bd, 0, bh); }
          F.hq(trim, fr, bu - bw / 2 - 0.1, bu + bw / 2 + 0.1, bh, -bd - 0.1, 0, 1);
          if (s.bayLetters) G.greek(s.letterP || C.dark, bf, s.bayLetters, bw / 2, rows[0].y1 + 0.5, 0.6, 0.72, -0.03, 0.16);
        }
        G.walk(fr, fu, 1.8, foot, 20);
        G.hedge(fr, 1.0, L - 1.0, [[fu - 4, fu + 4]], { t: BOXW, h: 0.8 });
        for (const u of [2.5, L - 2.5]) G.tree(fr.P(u, 0, -7)[0], fr.P(u, 0, -7)[2], 9 + (u % 3), u < L / 2 ? 'oak' : 'maple');
      } else if (L > 8) G.hedge(fr, 1.2, L - 1.2, [], { step: 3.2 });
    }
    // roof: a slate hip with dormers on the front slope, chimneys
    const inset = G.safeInset(ring, s.cap ?? 5.5);
    const pitch = s.pitch ?? 0.8;
    const roof = G.slopeRoof(ring, E, { ov: 0.4, inset, pitch, p: s.roofP || C.slate, soffit: trim, deck: s.roofP || C.slate, fascia: trim });
    if (front && s.dormers !== 0) {
      const nd = s.dormers ?? Math.max(1, Math.floor(front.L / 5));
      for (let k = 0; k < nd; k++) {
        const u = front.L * (k + 0.5) / nd; if (u < 2 || u > front.L - 2) continue;
        F.dormer(front.fr, u, E + 0.45, 1.3, 1.25, 0.9, { wallP: trim, roofP: s.roofP || C.slate, trimP: trim, pitchBack: pitch, yEave: E, rp: 0.9 });
      }
    }
    for (const c of s.chimneys || [[0.3, 0.3]]) { const e = edges[Math.floor(c[0] * edges.length) % edges.length]; const q = e.fr.P(e.L * c[1], 0, 0.6); F.chimney(s.chimP || wall, C.ls, q[0], q[2], 1.4, 0.8, E - 1, roof.yT + 1.4, -Math.atan2(e.fr.d[2], e.fr.d[0])); }
    if (s.turretAt != null && front) { const q = front.fr.P(front.L * s.turretAt, 0, 0.9); s.turret = [q[0], q[2]]; }
    if (s.turret) {
      const [tx, tz] = s.turret, r = s.turretR ?? 2.4, th = E + 1.6;
      F.cyl(wall, r, r, th, tx, 0, tz, 12);
      F.cyl(s.roofP || C.slate, 0.05, r + 0.35, 4.2, tx, th, tz, 12);
      F.cyl(C.ls, r + 0.05, r + 0.05, 0.3, tx, th - 0.3, tz, 12);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; const c = Math.cos(a), sn = Math.sin(a); for (const [y0, y1] of [[yb + 0.9, yb + 2.4], [yb + 4.0, yb + 5.4]]) { const g = F.frame(tx + c * (r + 0.01) - sn * 0.4, tz + sn * (r + 0.01) + c * 0.4, c, sn); F.fq(trim, g, -0.08, 0.88, y0 - 0.08, y1 + 0.08, -0.01); F.fq(GL, g, 0, 0.8, y0, y1, -0.02); } }
      const [wx, wz] = F.W(tx, tz); kit.collideCircle(wx, wz, r, th);
    }
    return { ring, edges, front, E, roof };
  };
  // Greek letters (stroke font, unit cell): G = Gamma, D = Delta, F = Phi, W = Omega, Q = Xi, Y = Psi, others as Latin capitals
  const GK = {
    A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.4, 0.78, 0.4]], B: [[0, 0, 0, 1], [0, 1, 0.75, 1], [0.75, 1, 0.9, 0.82], [0.9, 0.82, 0.9, 0.64], [0.9, 0.64, 0.72, 0.52], [0, 0.52, 0.75, 0.52], [0.75, 0.52, 1, 0.36], [1, 0.36, 1, 0.14], [1, 0.14, 0.82, 0], [0, 0, 0.82, 0]],
    G: [[0, 0, 0, 1], [0, 1, 1, 1]], D: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0, 0, 1, 0]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]],
    Z: [[0, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 0]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], K: [[0, 0, 0, 1], [0, 0.42, 1, 1], [0.32, 0.6, 1, 0]],
    X: [[0, 0, 1, 1], [0, 1, 1, 0]], O: [[0.2, 0, 0.8, 0], [0.8, 0, 1, 0.25], [1, 0.25, 1, 0.75], [1, 0.75, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 0, 0.25], [0, 0.25, 0.2, 0]],
    F: [[0.5, 0, 0.5, 1], [0.15, 0.25, 0.85, 0.25], [0.85, 0.25, 1, 0.5], [1, 0.5, 0.85, 0.75], [0.85, 0.75, 0.15, 0.75], [0.15, 0.75, 0, 0.5], [0, 0.5, 0.15, 0.25]],
    W: [[0, 0, 0.3, 0], [0.3, 0, 0.12, 0.35], [0.12, 0.35, 0.12, 0.75], [0.12, 0.75, 0.35, 1], [0.35, 1, 0.65, 1], [0.65, 1, 0.88, 0.75], [0.88, 0.75, 0.88, 0.35], [0.88, 0.35, 0.7, 0], [0.7, 0, 1, 0]],
    Y: [[0.5, 0, 0.5, 1], [0, 1, 0, 0.62], [0, 0.62, 0.22, 0.42], [0.22, 0.42, 0.78, 0.42], [0.78, 0.42, 1, 0.62], [1, 0.62, 1, 1]],
    Q: [[0, 1, 1, 1], [0.15, 0.5, 0.85, 0.5], [0, 0, 1, 0]], S: [[1, 1, 0, 1], [0, 1, 0.5, 0.5], [0.5, 0.5, 0, 0], [0, 0, 1, 0]], P: [[0, 0, 0, 1], [0, 1, 0.85, 1], [0.85, 1, 1, 0.85], [1, 0.85, 1, 0.6], [1, 0.6, 0.85, 0.45], [0.85, 0.45, 0, 0.45]],
  };
  G.greek = (p, fr, text, uc, yb, hgt, pitch, dep = -0.03, stroke = 0.15) => {
    const lw = Math.min(pitch * 0.8, hgt * 0.75), t = hgt * stroke;
    let u = uc - pitch * text.length / 2;
    for (const ch of text) {
      const st = GK[ch], o = u + (pitch - lw) / 2;
      if (st) for (const [x0, y0, x1, y1] of st) {
        let ua = o + x0 * lw, ya = yb + y0 * hgt, ub = o + x1 * lw, yc = yb + y1 * hgt;
        let du = ub - ua, dy = yc - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
        ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yc += dy * t / 2;
        const pu = -dy * t / 2, py = du * t / 2;
        F.quad(p, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yc - py, dep), fr.P(ub + pu, yc + py, dep), fr.n);
      }
      u += pitch;
    }
  };
  return G;
}
