// Helpers for corridors-goodwin-fourth.js (not a landmark module itself, never listed in index.js MODULES).
// Started as a copy of urbana-edge-parts.js (so the corridors match urbana-east.js / urbana-edge.js at the seams: same
// paints, windows, roofs and grounds), with the map-check boxes set to the two corridors (Goodwin Avenue in Urbana and
// Fourth Street in Champaign), plus the house-mass, porch, door and fence helpers of urbana-edge.js and a few new ones:
// a footprint-true house (walls on every edge, gable or hip roof, porch), exterior stair galleries for the 1970s
// walk-ups, a garage, a Quonset hut, a striped lot with wheel stops, a dumpster.
// Built on facade-kit.js: everything goes into its four shared buckets (brick, stone, glass, roof).
export function makeParts(F, kit) {
  const { P } = F;
  // remember the current site transform (facade-kit keeps it private) so helpers can restore it and turn local normals
  if (!F.siteS) { const site0 = F.site; let SITE = { ox: 0, oz: 0, phi: 0 }; F.site = (ox, oz, phi = 0) => { SITE = { ox, oz, phi }; return site0(ox, oz, phi); }; F.siteS = () => SITE; }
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
  const BOXES = [[110, -1040, 600, 1040], [-720, -1040, -460, 370]];   // x0, z0, x1, z1: Goodwin, Fourth
  const CELL = 24, key = (i, j) => i * 4096 + j;
  const segs = [], sgrid = new Map();
  const inBox = (x, z, m = 0) => BOXES.some(B => x > B[0] - m && x < B[2] + m && z > B[1] - m && z < B[3] + m);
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
    if (!BOXES.some(B => !(x1 < B[0] - 40 || x0 > B[2] + 40 || z1 < B[1] - 40 || z0 > B[3] + 40))) continue;
    const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]);
    // how strongly a campus lot serves it: campus buildings fully, flats and shops half, houses little, garages and
    // parking decks not at all
    const an = (world.arch && world.arch[b[5]] && world.arch[b[5]].name) || '', nm = (b[6] >= 0 && world.names && world.names[b[6]]) || '';
    const w = an === 'garage' || /park|garage|deck/i.test(nm) ? 0 : an === 'house' ? 0.25 : /apartments|commercial|industrial|farm|church/.test(an) ? 0.5 : 1;
    blds.push({ r, x0, x1, z0, z1, w });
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
  // the map's parking lots near the boxes: no yard tree or foundation shrub lands on one
  const lotRings = [];
  for (const ar of world.areas || []) {
    if (ar[0] !== 'parking') continue;
    const f = ar[1], r = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; r.push([x, z]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (BOXES.some(B => !(x1 < B[0] - 40 || x0 > B[2] + 40 || z1 < B[1] - 40 || z0 > B[3] + 40))) lotRings.push({ r, x0, x1, z0, z1 });
  }
  const inParking = (x, z, m = 0) => lotRings.some(L => x > L.x0 - m && x < L.x1 + m && z > L.z0 - m && z < L.z1 + m && (pip(x, z, L.r) || edgeD(x, z, L.r) < m));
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
    if (roadDist(wx, wz, 0, 2) < road || roadDist(wx, wz, 3, 8) < path || bldDist(wx, wz) < wall || treeGap(wx, wz) < gap || inParking(wx, wz, 1.0)) return false;
    placed.push([wx, wz]); kit.tree(wx, 0, wz, h, k); G.nTree++; return true;
  };
  G.shrub = (x, z, h, w, t) => {
    if (G.nShrub >= MAXS) return false;
    const [wx, wz] = F.W(x, z);
    if (roadDist(wx, wz, 0, 2) < 0.8 || roadDist(wx, wz, 3, 8) < 0.5 || bldDist(wx, wz) < 0.35 || inParking(wx, wz, 0.2)) return false;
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
    F.fq(o.frame || C.white, fr, a - t, b + t, y0 - t, y1 + t, -0.012);
    F.fq(GL, fr, a, b, y0, y1, -0.026);
    if (o.lite) { if (o.mull) F.fq(o.frame || C.white, fr, u - 0.035, u + 0.035, y0, y1, -0.034); return; }
    F.fq(C.shadow, fr, a, b, y1 - 0.13, y1, -0.03);
    if (o.mull) F.fq(o.frame || C.white, fr, u - 0.035, u + 0.035, y0, y1 - 0.13, -0.034);
    if (o.rail) { const y = y0 + (y1 - y0) * o.rail; F.fq(o.frame || C.white, fr, a, b, y - 0.035, y + 0.035, -0.034); }
    if (o.sill) F.fq(o.sill, fr, a - t - 0.07, b + t + 0.07, y0 - t - 0.12, y0 - t + 0.005, -0.04);
    if (o.lintel) F.fq(o.lintel, fr, a - t - 0.12, b + t + 0.12, y1 + t, y1 + t + (o.lh ?? 0.24), -0.018);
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
          if (accent) F.fq(s.accent.p, fr, u - b / 2 + 0.15, u + b / 2 - 0.15, s.accent.y0 ?? (yb + gh), top - (s.accent.top ?? 0.6), -0.008);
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
    } else if (R.type === 'gable' || R.type === 'hipr') {
      // a true gable (or a rectangular hip) over the local bounding box of the outline (the walk-ups are rectangles)
      const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      const axis = R.axis === 'front' ? (Math.abs(front.fr.n[0]) > Math.abs(front.fr.n[2]) ? 'x' : 'z') : R.axis === 'side' ? (Math.abs(front.fr.n[0]) > Math.abs(front.fr.n[2]) ? 'z' : 'x') : R.axis;
      const gp = s.upper ? (s.upper.pOf ? s.upper.pOf(front) : s.upper.p) : (s.wallOf ? s.wallOf(front) : s.wall || C.brick);
      ctx.roof = F.roof(R.p || C.shingle, x0, x1, z0, z1, E, { type: R.type === 'gable' ? 'gable' : 'hip', axis, pitch: R.pitch ?? 0.5, ov: R.ov ?? 0.45, gableP: R.gableP || gp, soffit: R.soffit ?? C.white, fascia: R.fascia ?? null });
      ctx.roof.box = [x0, x1, z0, z1];
      // a vent or attic window high in each gable end
      if (R.type === 'gable' && R.attic !== false) for (const g of G.gableEnds(ctx.roof.box, ctx.roof.axis, ctx.roof.pitch ?? R.pitch ?? 0.5, E)) {
        if (g.yR - E > 1.5) G.fw(g.fr, 0, E + 0.4, Math.min(E + 1.4, g.yR - 0.6), 0.7, { frame: W.frame, mull: true });
      }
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

  // ================================================================== corridor additions
  // the world direction of a wall frame's outward normal (frames are in the current F.site frame)
  G.wn = (fr) => { const c = Math.cos(F.siteS().phi), s = Math.sin(F.siteS().phi); return [fr.n[0] * c + fr.n[2] * s, -fr.n[0] * s + fr.n[2] * c]; };
  const DIRS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  // the longest edge whose outward normal faces world direction fd ('n' | 's' | 'e' | 'w' | [x, z])
  G.faceEdge = (edges, fd) => {
    const d = typeof fd === 'string' ? DIRS[fd] : fd; let best = null, bs = -1;
    for (const e of edges) { const [wx, wz] = G.wn(e.fr), dt = wx * d[0] + wz * d[1]; if (dt > 0.6 && dt * Math.min(e.L, 30) > bs) { bs = dt * Math.min(e.L, 30); best = e; } }
    return best;
  };
  // a round collider at a local point q ([x, y, z] from a frame)
  G.colAt = (q, r, h) => { const [wx, wz] = F.W(q[0], q[2]); kit.collideCircle(wx, wz, r, h); };
  // siding laps (thin shadow lines) on a wall face
  G.laps = (fr, u0, u1, y0, y1, p, step = 0.32) => { for (let y = y0 + step; y < y1 - 0.05; y += step) F.fq(p, fr, u0 + 0.05, u1 - 0.05, y, y + 0.035, -0.008); };
  // a front door with frame, panel and a little glass
  G.door = (fr, u, y0, { w = 1.0, h = 2.15, p = C.door, frame = C.white, glass = true } = {}) => {
    F.fq(frame, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, y0, y0 + h + 0.12, -0.012);
    F.fq(p, fr, u - w / 2, u + w / 2, y0, y0 + h, -0.03);
    if (glass) F.fq(GL, fr, u - w / 2 + 0.15, u + w / 2 - 0.15, y0 + h * 0.62, y0 + h - 0.15, -0.04);
    F.fq(C.alu, fr, u + w / 2 - 0.2, u + w / 2 - 0.12, y0 + 0.95, y0 + 1.05, -0.05);
  };
  // an overhead garage door (panelled) on frame fr centred at u
  G.garageDoor = (fr, u, w = 2.6, h = 2.2, p = C.white) => {
    F.fq(C.white, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, 0, h + 0.12, -0.012);
    F.fq(p, fr, u - w / 2, u + w / 2, 0.02, h, -0.03);
    for (let k = 1; k < 4; k++) F.fq(C.shadow, fr, u - w / 2, u + w / 2, h * k / 4 - 0.02, h * k / 4 + 0.015, -0.035);
  };
  // a porch before wall frame fr over u0..u1, dp deep (deck at yb, posts or piers, roof shed | hip | flat, railings or an
  // enclosed sun porch, steps at su). Returns the depth of the foot of the steps.
  G.porch = (fr, u0, u1, dp, o = {}) => {
    const yb = o.yb ?? 0.55, h = o.h ?? 2.9, colP = o.colP || C.white, trim = o.trim || C.white, roofP = o.roofP || C.shingle;
    const su = o.su ?? (u0 + u1) / 2, sw = o.sw ?? 1.6;
    F.fbox(o.deckP || C.paveDk, fr, u0, u1, 0, yb, -dp, 0.02);
    if (o.lattice) { F.fq(o.lattice, fr, u0, u1, 0.05, yb - 0.06, -dp - 0.012); for (let u = u0 + 0.15; u < u1; u += 0.3) F.fq(C.shadow, fr, u - 0.06, u + 0.06, 0.1, yb - 0.1, -dp - 0.016); }
    else F.fq(o.skirt || C.shadow, fr, u0, u1, 0.05, yb - 0.08, -dp - 0.012);
    const n = o.cols ?? Math.max(2, Math.round((u1 - u0) / 2.4) + 1);
    const cs = []; for (let k = 0; k < n; k++) cs.push(u0 + 0.2 + k * (u1 - u0 - 0.4) / (n - 1));
    for (const u of cs) {
      if (o.piers) { // brick piers to rail height with short white columns above
        F.fbox(o.piers, fr, u - 0.25, u + 0.25, yb, yb + 1.0, -dp + 0.02, -dp + 0.52);
        F.fbox(C.ls, fr, u - 0.29, u + 0.29, yb + 1.0, yb + 1.1, -dp - 0.02, -dp + 0.56);
        F.fbox(colP, fr, u - 0.11, u + 0.11, yb + 1.1, h, -dp + 0.16, -dp + 0.38);
      } else if (o.round) { const q = fr.P(u, 0, -dp + 0.2); F.cyl(colP, 0.1, 0.12, h - yb, q[0], yb, q[2], 8); }
      else F.fbox(colP, fr, u - 0.1, u + 0.1, yb, h, -dp + 0.1, -dp + 0.3);
      const q = fr.P(u, 0, -dp + 0.25); kit.collideCircle(...F.W(q[0], q[2]), o.piers ? 0.3 : 0.15, h);
    }
    F.fbox(trim, fr, u0 - 0.05, u1 + 0.05, h, h + 0.28, -dp, -dp + 0.3);
    const pitch = o.pitch ?? 0.3, ov = 0.3, yo = h + 0.28, yi = yo + (dp + ov) * pitch;
    if (o.roof !== 'flat') {
      F.quad(roofP, fr.P(u0 - ov, yo, -dp - ov), fr.P(u1 + ov, yo, -dp - ov), fr.P(u1 + ov, yi, 0), fr.P(u0 - ov, yi, 0), [fr.n[0], 1, fr.n[2]]);
      if (o.roof === 'hip') {
        F.tri(roofP, fr.P(u0 - ov, yo, -dp - ov), fr.P(u0 - ov, yi, 0), fr.P(u0 - ov, yo, 0), [-fr.d[0], 1, -fr.d[2]]);
        F.tri(roofP, fr.P(u1 + ov, yo, -dp - ov), fr.P(u1 + ov, yo, 0), fr.P(u1 + ov, yi, 0), [fr.d[0], 1, fr.d[2]]);
      } else for (const s of [-1, 1]) { const uu = s < 0 ? u0 - ov : u1 + ov; F.tri(trim, fr.P(uu, yo, -dp - ov), fr.P(uu, yo, 0), fr.P(uu, yi, 0), [fr.d[0] * s, 0, fr.d[2] * s]); }
      F.fq(trim, fr, u0 - ov, u1 + ov, yo - 0.18, yo, -dp - ov - 0.01);
    } else {
      F.fbox(trim, fr, u0 - 0.2, u1 + 0.2, yo, yo + 0.3, -dp - 0.2, 0.02);
      F.hq(C.membDk, fr, u0 - 0.15, u1 + 0.15, yo + 0.31, -dp - 0.15, 0, 1);
      if (o.balc) { F.fbox(o.balc, fr, u0 - 0.1, u1 + 0.1, yo + 1.2, yo + 1.28, -dp - 0.1, -dp); for (let u = u0; u <= u1; u += 0.2) F.fbox(o.balc, fr, u - 0.025, u + 0.025, yo + 0.3, yo + 1.2, -dp - 0.07, -dp - 0.02); }
    }
    F.hq(o.ceil || trim, fr, u0, u1, h - 0.01, -dp, 0, -1);
    if (o.enclosed) {
      for (let k = 0; k + 1 < cs.length; k++) {
        const a = cs[k] + 0.1, b = cs[k + 1] - 0.1;
        if (su > a && su < b) { G.door(fr, su, yb, { w: 0.9, h: 2.0, p: o.doorP || C.door, frame: trim }); F.fq(o.wallP || trim, fr, a, su - 0.6, yb, yb + 0.85, -dp + 0.18); F.fq(o.wallP || trim, fr, su + 0.6, b, yb, yb + 0.85, -dp + 0.18); continue; }
        F.fq(o.wallP || trim, fr, a, b, yb, yb + 0.85, -dp + 0.18);
        F.fq(trim, fr, a, b, yb + 0.85, yb + 0.95, -dp + 0.17);
        F.fq(GL, fr, a + 0.05, b - 0.05, yb + 0.95, h - 0.15, -dp + 0.2);
        F.fq(trim, fr, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, yb + 0.95, h - 0.15, -dp + 0.19);
      }
      for (const s of [0, 1]) { const q = fr.P(s ? u1 : u0, 0, s ? -dp : 0), g = F.frame(q[0], q[2], s ? fr.d[0] : -fr.d[0], s ? fr.d[2] : -fr.d[2]); F.wall(o.wallP || trim, g, 0, dp, yb, yb + 0.9); F.fq(GL, g, 0.25, dp - 0.25, yb + 0.95, h - 0.15, -0.01); F.wall(trim, g, 0, dp, h - 0.15, h); }
    } else if (o.rail !== false) {
      const rp = o.railP || trim;
      for (const [a, b] of [[u0 + 0.1, su - sw / 2], [su + sw / 2, u1 - 0.1]]) {
        if (b - a < 0.3) continue;
        F.fbox(rp, fr, a, b, yb + 0.82, yb + 0.9, -dp + 0.12, -dp + 0.2);
        F.fbox(rp, fr, a, b, yb + 0.06, yb + 0.12, -dp + 0.12, -dp + 0.2);
        for (let u = a + 0.12; u < b - 0.05; u += 0.16) F.fbox(rp, fr, u - 0.02, u + 0.02, yb + 0.12, yb + 0.82, -dp + 0.14, -dp + 0.18);
      }
    }
    let foot = -dp;
    if (o.steps !== false && yb > 0.1) { const ns = Math.max(1, Math.round(yb / 0.17)); F.steps(o.stepP || C.conc, fr, su - sw / 2, su + sw / 2, yb, ns, 0.28, -dp); foot = -dp - ns * 0.28; }
    G.fcol(fr, u0, u1, -dp, 0, yb + 0.02);
    return foot;
  };
  // a picket or board fence between world points a and b
  G.fence = (a, b, { h = 1.1, p = C.wood, board = false } = {}) => {
    const S0 = F.siteS(); F.site(0, 0, 0);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ang = Math.atan2(dz, dx);
    if (board) { const fr = F.frame(a[0], a[1], dz, -dx); F.fbox(p, fr, 0, L, 0.05, h, -0.02, 0.02); for (let t = 0; t < L; t += 2.4) F.fbox(C.woodDk || p, fr, t - 0.05, t + 0.05, 0, h + 0.08, -0.06, 0.06); }
    else {
      for (const y of [0.3, h - 0.2]) F.beam(p, [a[0], y, a[1]], [b[0], y, b[1]], 0.05, 0.08);
      for (let t = 0; t <= L; t += 0.18) { const x = a[0] + dx * t, z = a[1] + dz * t; F.boxr(p, x, z, 0.09, 0.025, 0, h - (Math.floor(t / 0.18) % 2 ? 0.05 : 0), -ang); }
    }
    kit.collideBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 0.12, ang, h);
    F.site(S0.ox, S0.oz, S0.phi);
  };
  // a dumpster (body, lids, skids) at world x, z turned ang
  G.dumpster = (x, z, ang, p = C.green) => {
    const S0 = F.siteS(); F.site(x, z, ang);
    F.box(p, -0.95, 0.95, 0.12, 1.25, -0.7, 0.7); F.box(C.black, -0.98, 0.98, 1.25, 1.31, -0.74, 0.6);
    F.box(C.dark, -0.8, -0.7, 0, 0.12, -0.6, 0.6); F.box(C.dark, 0.7, 0.8, 0, 0.12, -0.6, 0.6);
    F.site(S0.ox, S0.oz, S0.phi);
    kit.collideBox(x, z, 2.0, 1.5, -ang, 1.3);
  };
  // a row of n parking stalls in world space: from point a, stalls laid along unit (ux, uz), w wide, d deep toward the
  // left-hand normal * side; stripes, wheel stops and cars (occupancy occ). Skips stalls that would hit a building or road.
  G.stalls = (cars, a, ux, uz, n, { w = 2.7, d = 5.4, side = 1, occ = 0.7, seed = 1, stops = true, lines = true } = {}) => {
    const S0 = F.siteS(); F.site(0, 0, 0);
    const nx = -uz * side, nz = ux * side; let h = seed * 9301 + 49297;
    const rnd = () => { h = (h * 9301 + 49297) % 233280; return h / 233280; };
    const stripe = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / L, tz = (z1 - z0) / L, px = -tz * 0.06, pz = tx * 0.06; F.quad(C.white, [x0 + px, 0.045, z0 + pz], [x1 + px, 0.045, z1 + pz], [x1 - px, 0.045, z1 - pz], [x0 - px, 0.045, z0 - pz], [0, 1, 0]); };
    for (let k = 0; k <= n; k++) {
      const x = a[0] + ux * w * k, z = a[1] + uz * w * k;
      if (lines) stripe(x, z, x + nx * d, z + nz * d);
      if (k === n) break;
      const cx = x + ux * w / 2 + nx * d * 0.5, cz = z + uz * w / 2 + nz * d * 0.5;
      if (G.bldDist(cx, cz) < 1.6 || G.roadDist(cx, cz, 0, 1) < 1.2) continue;
      if (stops) F.boxr(C.conc, x + ux * w / 2 + nx * (d - 0.6), z + uz * w / 2 + nz * (d - 0.6), 1.7, 0.18, 0, 0.13, -Math.atan2(uz, ux));
      if (rnd() < occ) cars.push({ x: cx - nx * 0.15, y: 0.02, z: cz - nz * 0.15, ang: Math.atan2(nz, nx) + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.06 });
    }
    F.site(S0.ox, S0.oz, S0.phi);
  };

  // ------------------------------------------------------------------ surface lots
  // Stripes, wheel stops, end islands with a tree, a permit sign at the mouth, a dumpster and parked cars in every mapped
  // parking area whose centre is inside the true boxes (not the padded map-check ones) and that no other module dresses
  // (skip: points inside lots dressed elsewhere). Rows run along both sides of the service aisles the map draws through a
  // lot, then along the lot's own edges where a drive aisle fits in front of them. All world space.
  const TRUE = [[150, -1000, 560, 1000], [-680, -1000, -500, 330]];
  G.autoLots = (cars, { skip = [], seed = 3, maxCars = 700, trees = 40, lotBoxes = TRUE, smallFill = 0.28, bigFill = [0.12, 0.15] } = {}) => {
    const S0 = F.siteS(); F.site(0, 0, 0);
    let hs = seed * 7919 + 13; const rnd = () => { hs = (hs * 9301 + 49297) % 233280; return hs / 233280; };
    const SW = 2.7, SD = 5.4;
    const inTrue = (x, z, m = 0) => TRUE.some(B => x > B[0] + m && x < B[2] - m && z > B[1] + m && z < B[3] - m);
    const occ = new Set(), key = (x, z) => Math.round(x * 2.5) * 100003 + Math.round(z * 2.5);
    const st = { lots: 0, stalls: 0, cars: 0, islands: 0, signs: 0, dump: 0 };
    const stripes = new Set(), allLots = [], RED = P('stone', '#a8282a');
    const stripe = (x0, z0, x1, z1, y = 0.046) => {
      const k = Math.round((x0 + x1) * 5) + ',' + Math.round((z0 + z1) * 5); if (stripes.has(k)) return; stripes.add(k);
      const L = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / L, tz = (z1 - z0) / L, px = -tz * 0.06, pz = tx * 0.06;
      F.quad(C.white, [x0 + px, y, z0 + pz], [x1 + px, y, z1 + pz], [x1 - px, y, z1 - pz], [x0 - px, y, z0 - pz], [0, 1, 0]);
    };
    // small lots first (the apartment lots people walk past), so the car cap thins the big campus lots, not them
    const cand = (world.areas || []).filter(ar => ar[0] === 'parking').map(ar => { const f = ar[1]; let A = 0; for (let i = 0; i < f.length; i += 2) { const j = (i + 2) % f.length; A += f[i] * f[j + 1] - f[j] * f[i + 1]; } return [Math.abs(A) / 200, ar]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    for (const ar of cand) {
      const f = ar[1], ring = []; for (let i = 0; i < f.length; i += 2) ring.push([f[i] / 10, f[i + 1] / 10]);
      const holes = (ar[2] || []).map(hf => { const r = []; for (let i = 0; i < hf.length; i += 2) r.push([hf[i] / 10, hf[i + 1] / 10]); return r; });
      let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= ring.length; cz /= ring.length;
      const A = Math.abs(F.area(ring));
      if (A < 150 || !lotBoxes.some(B => cx > B[0] && cx < B[2] && cz > B[1] && cz < B[3])) continue;
      if (skip.some(([sx, sz]) => pip(sx, sz, ring) || Math.hypot(sx - cx, sz - cz) < 12)) continue;
      const inLot = (x, z, m) => pip(x, z, ring) && edgeD(x, z, ring) >= m && !holes.some(hh => pip(x, z, hh) || edgeD(x, z, hh) < m);
      // the service aisles through this lot
      const ais = [];
      for (const g of segs) {
        if (g[5] !== 2) continue;
        let hit = false; for (let t = 0; t <= 1.001 && !hit; t += 0.125) { const x = g[0] + (g[2] - g[0]) * t, z = g[1] + (g[3] - g[1]) * t; if (pip(x, z, ring)) hit = true; }
        if (hit) ais.push(g);
      }
      const aisleClear = (x, z, self) => ais.every(g => (segD(x, z, g) - g[4]) > (g === self ? -0.05 : 0.35));
      // the lot's entrances: aisle ends that meet a street
      const ent = []; for (const g of ais) for (const [ex, ez] of [[g[0], g[1]], [g[2], g[3]]]) if (roadDist(ex, ez, 0, 1) < 2.5) ent.push([ex, ez]);
      const lotStalls = []; allLots.push({ A, st: lotStalls, ent });
      const rows = [];
      // try a stall: centre line starts at (px, pz) on the aisle side, depth along (wx, wz) toward the far end
      const tryStall = (px, pz, ux, uz, wx, wz, self) => {
        for (const u of [-1.2, 0, 1.2]) for (const o of [0.2, 1.4, 2.7, 4.0, 5.2]) {
          const x = px + ux * u + wx * o, z = pz + uz * u + wz * o;
          if (!inLot(x, z, 0.15) || occ.has(key(x, z)) || !aisleClear(x, z, self) || !inTrue(x, z, 0.3)) return null;
          if (bldDist(x, z) < 0.7 || roadDist(x, z, 0, 1) < 0.6 || roadDist(x, z, 3, 8) < 0.15) return null;
        }
        const mx = px + wx * SD / 2, mz = pz + wz * SD / 2;
        if (bldDist(mx, mz) < 1.4) return null;
        for (let u = -1.3; u <= 1.31; u += 0.4) for (let o = 0.1; o <= SD - 0.1; o += 0.4) occ.add(key(px + ux * u + wx * o, pz + uz * u + wz * o));
        return { cx: mx, cz: mz, ux, uz, wx, wz };
      };
      for (const g of ais) {
        const L = Math.hypot(g[2] - g[0], g[3] - g[1]); if (L < SW + 1) continue;
        const ux = (g[2] - g[0]) / L, uz = (g[3] - g[1]) / L;
        for (const sd of [1, -1]) {
          const wx = -uz * sd, wz = ux * sd; let row = [];
          for (let t = SW / 2 + 0.4; t <= L - SW / 2 - 0.4; t += SW) {
            const px = g[0] + ux * t + wx * (g[4] + 0.05), pz = g[1] + uz * t + wz * (g[4] + 0.05);
            const s1 = tryStall(px, pz, ux, uz, wx, wz, g);
            if (s1) row.push(s1); else if (row.length) { rows.push(row); row = []; }
          }
          if (row.length) rows.push(row);
        }
      }
      // a lot with no aisle of its own, along a service drive that runs just outside one edge (an alley along a strip
      // one stall deep): nose-in stalls off the drive, the stall's aisle end on the edge (or just clear of the drive),
      // its depth running in. Such rows get no islands or dumpster.
      const rr = F.wind(ring);
      for (let i = 0; i < rr.length && !ais.length; i++) {
        const a = rr[i], b = rr[(i + 1) % rr.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < SW * 2 + 0.6) continue;
        const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let wx = -uz, wz = ux;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!pip(mx + wx * 0.6, mz + wz * 0.6, ring)) { wx = -wx; wz = -wz; }
        const drive = [0.2, 0.5, 0.8].every(f => { const x = a[0] + (b[0] - a[0]) * f - wx * 1.2, z = a[1] + (b[1] - a[1]) * f - wz * 1.2; return roadDist(x, z, 2, 2) < 0.4 && roadDist(x, z, 0, 1) > 1 && !ais.some(g => segD(x, z, g) - g[4] < 0.6); });
        if (!drive) continue;
        // asphalt over the verge between the drive and the row, so the cars have a way in, from a metre inside the lot
        // (where the map's lot surface can dip under the lawn along its edge): a piece per stall, so it follows the
        // land's warp (a long quad would sag under the ground grid between its corners); the row's lines ride above it
        const apron = (r) => {
          for (const S of r) {
            const e = SD / 2 + 0.12, q0 = [S.cx - wx * e - ux * SW / 2, S.cz - wz * e - uz * SW / 2], q1 = [q0[0] + ux * SW, q0[1] + uz * SW];
            const gap = Math.max(0, Math.min(roadDist((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, 2, 2), 2.5));
            const o = gap + 0.1, y = 0.056;
            F.quad(C.asph, [q0[0] + wx, y, q0[1] + wz], [q1[0] + wx, y, q1[1] + wz], [q1[0] - wx * o, y, q1[1] - wz * o], [q0[0] - wx * o, y, q0[1] - wz * o], [0, 1, 0]);
          }
        };
        let row = []; row.alley = true;
        const close = () => { if (row.length) { rows.push(row); apron(row); (st.alley || (st.alley = [])).push([Math.round(row[0].cx), Math.round(row[0].cz), row.length]); } row = []; row.alley = true; };
        for (let t = SW / 2 + 0.3; t <= L - SW / 2 - 0.3; t += SW) {
          const x = a[0] + ux * t + wx * 0.12, z = a[1] + uz * t + wz * 0.12, on = Math.max(0, 0.1 - roadDist(x, z, 2, 2));
          const s1 = tryStall(x + wx * on, z + wz * on, ux, uz, wx, wz, null);
          if (s1) row.push(s1); else close();
        }
        close();
      }
      // rows along the lot's edges, facing in, where an aisle's width of lot lies in front
      for (let i = 0; i < rr.length; i++) {
        const a = rr[i], b = rr[(i + 1) % rr.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < SW * 2 + 0.6) continue;
        const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let wx = -uz, wz = ux;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!pip(mx + wx * 0.6, mz + wz * 0.6, ring)) { wx = -wx; wz = -wz; }
        let row = [];
        for (let t = SW / 2 + 0.5; t <= L - SW / 2 - 0.5; t += SW) {
          // the stall runs from 0.25 m inside the edge; its aisle side is the far end
          const ex = a[0] + ux * t + wx * 0.25, ez = a[1] + uz * t + wz * 0.25;
          const fx = ex + wx * (SD + 3.2), fz = ez + wz * (SD + 3.2);
          let s1 = null;
          if (inLot(fx, fz, 0.3) && !occ.has(key(fx, fz))) { s1 = tryStall(ex + wx * SD, ez + wz * SD, ux, uz, -wx, -wz, null); }
          if (s1) row.push(s1); else if (row.length) { rows.push(row); row = []; }
        }
        if (row.length) rows.push(row);
      }
      if (!rows.length) continue;
      st.lots++;
      rows.sort((p, q) => q.length - p.length);
      let dumped = false, signed = false;
      for (const row of rows) {
        row.forEach((S, k) => {
          const { cx: x, cz: z, ux, uz, wx, wz } = S;
          const isl = !row.alley && row.length >= 8 && (k === 0 || k === row.length - 1) && st.islands < 400;
          if (isl) {
            const ry = -Math.atan2(uz, ux);
            F.boxr(C.conc, x, z, SW - 0.3, SD - 0.5, 0, 0.15, ry);
            F.quad(C.mulch || C.soil || C.door, [x - ux * (SW / 2 - 0.3) - wx * (SD / 2 - 0.4), 0.152, z - uz * (SW / 2 - 0.3) - wz * (SD / 2 - 0.4)], [x + ux * (SW / 2 - 0.3) - wx * (SD / 2 - 0.4), 0.152, z + uz * (SW / 2 - 0.3) - wz * (SD / 2 - 0.4)], [x + ux * (SW / 2 - 0.3) + wx * (SD / 2 - 0.4), 0.152, z + uz * (SW / 2 - 0.3) + wz * (SD / 2 - 0.4)], [x - ux * (SW / 2 - 0.3) + wx * (SD / 2 - 0.4), 0.152, z - uz * (SW / 2 - 0.3) + wz * (SD / 2 - 0.4)], [0, 1, 0]);
            if (trees > 0 && G.nTree < MAXT && treeGap(x, z) > 7 && bldDist(x, z) > 3) { kit.tree(x, 0.15, z, 7 + rnd() * 3, rnd() < 0.5 ? 'locust' : 'maple'); placed.push([x, z]); G.nTree++; trees--; }
            else kit.collideBox(x, z, SW - 0.3, SD - 0.5, Math.atan2(uz, ux), 0.15);
            st.islands++;
            // the permit sign stands at the aisle end of the first island
            if (!signed) {
              const sx = x + wx * (-SD / 2 + 0.6), sz = z + wz * (-SD / 2 + 0.6);
              F.boxr(C.metal, sx, sz, 0.07, 0.07, 0, 2.3, 0);
              F.site(sx, sz, Math.atan2(wx, wz));
              F.box(C.white, -0.32, 0.32, 1.6, 2.3, -0.06, -0.04);
              F.letters(RED, F.frame(0.32, -0.065, 0, -1), 'PERMIT', 0.32, 2.02, 0.16, 0.1, 0, 0.16);
              F.letters(C.dark, F.frame(0.32, -0.065, 0, -1), 'PARKING', 0.32, 1.78, 0.13, 0.085, 0, 0.16);
              F.site(0, 0, 0);
              kit.collideCircle(sx, sz, 0.15, 2.3);
              signed = true; st.signs++;
            }
            for (const sd of [-1, 1]) stripe(x + ux * sd * SW / 2 - wx * SD / 2, z + uz * sd * SW / 2 - wz * SD / 2, x + ux * sd * SW / 2 + wx * SD / 2, z + uz * sd * SW / 2 + wz * SD / 2);
            return;
          }
          // a dumpster at the end of the longest row (on the stall, against its far end)
          if (!dumped && !row.alley && row.length >= 6 && k === row.length - 2) {
            G.dumpster(x + wx * 1.6, z + wz * 1.6, -Math.atan2(uz, ux), rnd() < 0.5 ? C.green : (C.navy || C.dark));
            F.site(0, 0, 0); dumped = true; st.dump++; return;
          }
          for (const sd of [-1, 1]) {
            const fx = x + ux * sd * SW / 2 - wx * SD / 2, fz = z + uz * sd * SW / 2 - wz * SD / 2;
            // an alley row's lines ride over its apron for their first metre (short pieces, so they follow the warp)
            if (row.alley) { stripe(fx, fz, fx + wx, fz + wz, 0.066); stripe(fx + wx, fz + wz, fx + wx * SD, fz + wz * SD); }
            else stripe(fx, fz, fx + wx * SD, fz + wz * SD);
          }
          if (A <= 2500 || !inLot(x + wx * (SD / 2 + 0.8), z + wz * (SD / 2 + 0.8), 0)) F.boxr(C.conc, x + wx * (SD / 2 - 0.55), z + wz * (SD / 2 - 0.55), 1.7, 0.2, 0, 0.12, -Math.atan2(uz, ux));
          st.stalls++;
          const jit = row.alley ? (h => h - Math.floor(h))(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) : rnd();
          lotStalls.push({ x, z, ux, uz, wx, wz, sc: 0.6 * Math.min(bldDist(x, z), 40) + 0.4 * Math.min(roadDist(x, z, 0, 1), 60) + jit * 6 });
        });
      }
    }
    // cars. Apartment lots (up to 2500 m2): smallFill of the stalls, those nearest a building and the street first.
    // Big campus lots: bigFill (a range, per lot), in two bunches: about three in five of those cars in the rows around
    // the stall facing the building the lot serves, about three in ten in the rows nearest the street entrances (about
    // 6 in 7 stalls taken in each bunch), and a few stragglers; the far rows stay mostly empty, as on a weekday afternoon.
    let nBigSt = 0, nBigCars = 0;
    for (const L of allLots) {
      if (L.A <= 2500) {
        const q = Math.floor(L.st.length * smallFill + rnd());
        L.st.sort((a, b) => a.sc - b.sc);
        for (const S of L.st.slice(0, q)) { if (st.cars >= maxCars) break; cars.push({ x: S.x + S.wx * 0.2 + S.ux * (rnd() - 0.5) * 0.2, y: 0.02, z: S.z + S.wz * 0.2 + S.uz * (rnd() - 0.5) * 0.2, ang: Math.atan2(S.wz, S.wx) + (rnd() - 0.5) * 0.05 }); st.cars++; }
        continue;
      }
      if (!L.st.length) continue;
      const f = bigFill[0] + rnd() * (bigFill[1] - bigFill[0]), q = Math.round(L.st.length * f);
      // the building the lot serves: the biggest close to it (area over a distance falloff, campus buildings first, never
      // a parking deck), much less likely one across a street; the first bunch sits around the stall facing its middle,
      // stretched a little toward the entrances
      let lx0 = 1e9, lx1 = -1e9, lz0 = 1e9, lz1 = -1e9;
      for (const S of L.st) { lx0 = Math.min(lx0, S.x); lx1 = Math.max(lx1, S.x); lz0 = Math.min(lz0, S.z); lz1 = Math.max(lz1, S.z); }
      const cen = (r) => { let x = 0, z = 0; for (const q of r) { x += q[0]; z += q[1]; } return [x / r.length, z / r.length]; };
      let served = null, bestV = 0;
      for (const B of blds) {
        if (!B.w || B.x1 < lx0 - 50 || B.x0 > lx1 + 50 || B.z1 < lz0 - 50 || B.z0 > lz1 + 50) continue;
        let d = 1e9, Sn = null; for (const S of L.st) { const e = edgeD(S.x, S.z, B.r); if (e < d) { d = e; Sn = S; } }
        let v = B.w * Math.abs(F.area(B.r)) / (1 + (d / 10) ** 2);
        const [bx, bz] = cen(B.r), bl = Math.hypot(bx - Sn.x, bz - Sn.z) || 1;
        for (let k = 1; k <= d + 2; k += 1.5) if (roadDist(Sn.x + (bx - Sn.x) * k / bl, Sn.z + (bz - Sn.z) * k / bl, 0, 1) < 0) { v *= 0.25; break; }
        if (v > bestV) { bestV = v; served = B; }
      }
      let focal = null;
      if (served) { const [bx, bz] = cen(served.r); let bf = 1e9; for (const S of L.st) { const f = edgeD(S.x, S.z, served.r) + 0.3 * Math.hypot(S.x - bx, S.z - bz); if (f < bf) { bf = f; focal = S; } } }
      for (const S of L.st) {
        // distance to the nearest entrance (to the street, for a lot with no aisle onto one)
        let dE = L.ent.length ? 1e9 : Math.min(roadDist(S.x, S.z, 0, 1), 120);
        for (const [ex, ez] of L.ent) dE = Math.min(dE, Math.hypot(S.x - ex, S.z - ez));
        S.dE = dE;
        S.sb = focal ? Math.hypot(S.x - focal.x, S.z - focal.z) + 0.4 * dE : Math.min(bldDist(S.x, S.z), 60) + 0.5 * dE;
      }
      L.st.sort((a, b) => a.sb - b.sb);
      const park = (S) => { cars.push({ x: S.x + S.wx * 0.2 + S.ux * (rnd() - 0.5) * 0.2, y: 0.02, z: S.z + S.wz * 0.2 + S.uz * (rnd() - 0.5) * 0.2, ang: Math.atan2(S.wz, S.wx) + (rnd() - 0.5) * 0.05 }); S.used = true; st.cars++; };
      const q1 = Math.round(q * 0.6), q2 = q1 + Math.round(q * 0.3);
      let n = 0;
      for (const S of L.st) {
        if (n >= q1 || st.cars >= maxCars) break;
        if (rnd() > 0.86) continue;
        park(S); n++;
      }
      // the rows nearest the entrances (or the street, for a lot with no aisle onto one)
      const byEnt = L.st.filter(S => !S.used).map(S => [S.dE + rnd() * 4, S]).sort((a, b) => a[0] - b[0]);
      for (const [, S] of byEnt) {
        if (n >= q2 || st.cars >= maxCars) break;
        if (rnd() > 0.86) continue;
        park(S); n++;
      }
      // stragglers: the rest of the quota anywhere in the lot, leaning toward the entrances
      const rest = L.st.filter(S => !S.used).map(S => [S.dE * 0.5 + rnd() * 60, S]).sort((a, b) => a[0] - b[0]);
      for (const [, S] of rest) { if (n >= q || st.cars >= maxCars) break; park(S); n++; }
      nBigSt += L.st.length; nBigCars += n;
    }
    st.fillSmall = smallFill; st.bigCars = nBigCars; st.fillBig = nBigSt ? +(nBigCars / nBigSt).toFixed(3) : 0;
    F.site(S0.ox, S0.oz, S0.phi);
    return st;
  };

  // A lighter build of car-kit's sedan and SUV for the baked lot cars: the same bodies, glass, trim and colours (the
  // profiles below are car-kit's), but 10-sided tyres open on the inside and lamps and grille as flat plates on the
  // body: about 335 triangles a car instead of 455.
  const CAR_BODIES = {
    sedan: { wid: 1.78, r: 0.32, wb: 1.38,
      body: [[-2.25, 0.3], [2.22, 0.3], [2.3, 0.5], [2.24, 0.72], [1.02, 0.86], [-1.38, 0.88], [-2.18, 0.86], [-2.3, 0.62]],
      glass: [[1.06, 0.84], [0.22, 1.36], [-0.86, 1.38], [-1.46, 0.86]], roof: [0.26, -0.88, 1.36] },
    suv: { wid: 1.88, r: 0.37, wb: 1.42,
      body: [[-2.32, 0.36], [2.3, 0.36], [2.38, 0.6], [2.3, 0.92], [1.22, 1.03], [-2.26, 1.04], [-2.36, 0.72]],
      glass: [[1.26, 1.01], [0.58, 1.6], [-2.12, 1.62], [-2.24, 1.02]], roof: [0.6, -2.12, 1.6] },
  };
  const lowCarGeometry = (THREE, kind = 'sedan') => {
    const B = CAR_BODIES[kind], parts = [];
    const add = (g, c, paint = 0) => {
      g = g.index ? g.toNonIndexed() : g;
      const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3), pa = new Float32Array(n).fill(paint);
      for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aPaint', new THREE.BufferAttribute(pa, 1));
      if (g.attributes.uv) g.deleteAttribute('uv');
      if (!g.attributes.normal) g.computeVertexNormals();
      parts.push(g);
    };
    const prof = (pts, depth, bevel) => {
      const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, steps: 1 });
      return g.translate(0, 0, -(depth - 2 * bevel) / 2);
    };
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
    // the body's front (dir 1) or back (dir -1) face at height y, for the lamp and grille plates
    const faceX = (y, dir) => { let best = dir > 0 ? -9 : 9; const P = B.body; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue; const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); best = dir > 0 ? Math.max(best, x) : Math.min(best, x); } return best; };
    const plate = (y0, y1, w, z, dir, c) => { const x = dir > 0 ? Math.max(faceX(y0, 1), faceX(y1, 1)) + 0.006 : Math.min(faceX(y0, -1), faceX(y1, -1)) - 0.006; add(new THREE.PlaneGeometry(w, y1 - y0).rotateY(dir > 0 ? Math.PI / 2 : -Math.PI / 2).translate(x, (y0 + y1) / 2, z), c); };
    const W = B.wid;
    add(prof(B.body, W, 0.07), '#ffffff', 1);
    add(prof(B.glass, W - 0.26, 0.03), '#141b22');
    const [r0, r1, ry] = B.roof;
    add(box(r0 - r1 - 0.06, 0.05, W - 0.3, (r0 + r1) / 2, ry - 0.01, 0), '#ffffff', 1);
    add(box(0.09, ry - B.body[4][1] - 0.04, W - 0.22, (r0 + r1) / 2 + 0.05, B.body[4][1], 0), '#ffffff', 1);
    const xf = B.body[2][0], xr = B.body[B.body.length - 1][0], yb = B.body[0][1];
    add(box(0.14, 0.2, W - 0.06, xf - 0.03, yb + 0.02, 0), '#26272a');
    add(box(0.14, 0.2, W - 0.06, xr + 0.03, yb + 0.02, 0), '#26272a');
    add(box(B.wb * 2 - 0.7, 0.1, W + 0.02, 0, yb, 0), '#26272a');
    plate(yb + 0.22, yb + 0.38, W * 0.42, 0, 1, '#1a1a1a');
    for (const sd of [1, -1]) {
      plate(yb + 0.36, yb + 0.47, 0.36, sd * (W / 2 - 0.3), 1, '#fff4d6');
      plate(yb + 0.38, yb + 0.48, 0.32, sd * (W / 2 - 0.3), -1, '#a31212');
      add(box(0.18, 0.1, 0.1, B.glass[0][0] - 0.2, B.glass[0][1] + 0.04, sd * (W / 2 + 0.03)), '#ffffff', 1);
    }
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      // the tyre stands 1.5 cm proud of the body side, so its face never fights the flank it overlaps
      const x = sx * B.wb, z = sz * (W / 2 - 0.105);
      add(new THREE.CylinderGeometry(B.r, B.r, 0.24, 10, 1, true).rotateX(Math.PI / 2).translate(x, B.r, z), '#151515');
      const cap = new THREE.CircleGeometry(B.r, 10); if (sz < 0) cap.rotateY(Math.PI); add(cap.translate(x, B.r, z + sz * 0.12), '#151515');
      const hub = new THREE.CircleGeometry(B.r * 0.58, 8); if (sz < 0) hub.rotateY(Math.PI); add(hub.translate(x, B.r, z + sz * 0.126), '#8f9398');
    }
    let n = 0; for (const g of parts) n += g.attributes.position.count;
    const out = new THREE.BufferGeometry();
    for (const [name, w] of [['position', 3], ['normal', 3], ['color', 3], ['aPaint', 1]]) {
      const arr = new Float32Array(n * w); let o = 0;
      for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, w));
    }
    return out;
  };
  G.lowCarGeometry = lowCarGeometry;

  // parked cars baked into the stone bucket (no draw calls of their own): the light sedan and SUV above, paint per car
  // on the paintwork only, a collision box each (as car-kit's parkedCars does)
  G.bakeCars = (spots, carGeometry = lowCarGeometry, seed = 57) => {
    if (!spots.length) return 0;
    const THREE = F.THREE; let h = seed >>> 0; const r = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const PAINT = ['#f2f2f0', '#1b1c1f', '#8d9196', '#c4c7cb', '#7a1d1d', '#1f3558', '#3c4a3a', '#d8d3c4', '#5a5f66', '#2d2f33', '#a33a1c', '#e8e6e0', '#4a3426', '#b9b2a0', '#26364a', '#6e2430'];
    const base = { sedan: carGeometry(THREE, 'sedan'), suv: carGeometry(THREE, 'suv') };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sv = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Pv = new THREE.Vector3(), col = new THREE.Color();
    for (const s of spots) {
      const g = base[r() < 0.36 ? 'suv' : 'sedan'].clone();
      const flip = r() < 0.5 ? Math.PI : 0, sc = 0.95 + r() * 0.08;
      Q.setFromAxisAngle(Y, -s.ang + flip + (r() - 0.5) * 0.05); Sv.set(sc, 0.97 + r() * 0.06, 0.97 + r() * 0.05); Pv.set(s.x, s.y || 0, s.z);
      g.applyMatrix4(M.compose(Pv, Q, Sv));
      col.set(PAINT[Math.floor(r() * PAINT.length)]);
      const c = g.attributes.color.array, pa = g.attributes.aPaint.array;
      for (let i = 0; i < pa.length; i++) if (pa[i] > 0.5) { c[i * 3] *= col.r; c[i * 3 + 1] *= col.g; c[i * 3 + 2] *= col.b; }
      g.deleteAttribute('aPaint');
      F.BK.stone.g.push(g);
      kit.collideBox(s.x, s.z, 4.6 * sc, 1.9, s.ang, (s.y || 0) + 1.5);
    }
    return spots.length;
  };

  // ------------------------------------------------------------------ a footprint-true house
  // s: id, fd (front direction), phi, E (eave), yb, wall, upper { y, p }, laps (lap paint for siding), trim, base,
  //    rows [{ y0, y1, w, pair }], bay, winO, roof { type 'gable' | 'hip' | 'flat', axis 'front' | 'side', pitch, ov, p },
  //    door { u (fraction), w, p } | false, porch { u0, u1 (fractions), dp, ... G.porch options } | null, chimney [u frac,
  //    side 'back' | 'left' | 'right'], shut (shutter paint), dormers n, cross { u0, u1 (fractions), dp, pitch } (a front
  //    cross gable), bay { u, w } (a front bay window), garage { u, w } (a garage door on the front), fn(ctx) extras.
  // the two gable-end planes of an F.roof gable over a local box: frames centred on the ridge (u = 0), the gable
  // triangle sits on the box face, which can stand a little proud of a slightly skewed outline edge
  G.gableEnds = (box, axis, pitch, E) => {
    const [x0, x1, z0, z1] = box, out = [];
    if (axis === 'x') { const half = (z1 - z0) / 2, zc = (z0 + z1) / 2; for (const sd of [-1, 1]) out.push({ fr: F.frame(sd > 0 ? x1 : x0, zc, sd, 0), half, yR: E + half * pitch }); }
    else { const half = (x1 - x0) / 2, xc = (x0 + x1) / 2; for (const sd of [-1, 1]) out.push({ fr: F.frame(xc, sd > 0 ? z1 : z0, 0, sd), half, yR: E + half * pitch }); }
    return out;
  };
  G.houseR = (s) => {
    const fp = kit.footprint(s.id); if (!fp) return null;
    F.site(fp.cx, fp.cz, s.phi ?? F.phiOf(s.id));
    const ring = F.wind(F.fp(s.id));
    const edges = G.edges(ring);
    const front = (s.fd && G.faceEdge(edges, s.fd)) || G.front(edges, 4);
    const E = s.E ?? 5.6, yb = s.yb ?? 0.5, wall = s.wall || C.sidW, trim = s.trim || C.white;
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const rectish = Math.abs(F.area(ring)) / ((x1 - x0) * (z1 - z0)) > 0.86;
    const R = s.roof || { type: 'gable', axis: 'front' };
    const fx = Math.abs(front.fr.n[0]) > Math.abs(front.fr.n[2]);
    const axis = R.axis === 'side' ? (fx ? 'z' : 'x') : R.axis === 'x' || R.axis === 'z' ? R.axis : (fx ? 'x' : 'z');
    const rows = s.rows || [{ y0: yb + 0.85, y1: yb + 2.3, w: 0.95 }, { y0: yb + 3.6, y1: yb + 4.9, w: 0.9 }];
    const winO = { frame: trim, mull: true, rail: 0.5, sill: s.sill || null, shut: s.shut || null, ...(s.winO || {}) };
    const fu = front.L * (s.door?.u ?? 0.5);
    const ctx = { ring, edges, front, E, yb, axis, box: [x0, x1, z0, z1] };
    for (const e of edges) {
      const fr = e.fr, L = e.L, isF = e === front;
      const top = E;
      if (s.upper && s.upper.y < top) { F.wall(wall, fr, 0, L, 0, s.upper.y); F.wall(s.upper.p, fr, 0, L, s.upper.y, top); }
      else F.wall(wall, fr, 0, L, 0, top);
      if (s.laps) G.laps(fr, 0, L, s.upper ? s.upper.y : yb, top - 0.15, s.laps);
      if (s.upper?.laps) G.laps(fr, 0, L, s.upper.y, top - 0.15, s.upper.laps);
      F.fbox(s.base || C.concDk, fr, -0.04, L + 0.04, 0, yb, -0.05, 0.02);
      if (s.corner !== false) for (const u of [0.08, L - 0.08]) F.fbox(s.corner || trim, fr, u - 0.08, u + 0.08, yb, top, -0.05, 0.02);
      F.fbox(s.frieze || trim, fr, -0.05, L + 0.05, top - 0.22, top, -0.05, 0.02);
      const gaps = [];
      if (isF && s.door !== false) gaps.push([fu - 1.0, fu + 1.0]);
      if (isF && s.bay) gaps.push([L * s.bay.u - s.bay.w / 2 - 0.3, L * s.bay.u + s.bay.w / 2 + 0.3]);
      if (isF && s.garage) gaps.push([L * s.garage.u - s.garage.w / 2 - 0.3, L * s.garage.u + s.garage.w / 2 + 0.3]);
      if (L > 2.2 && !(s.blind && s.blind(e, ctx))) {
        const bay = s.bay0 ?? 2.7, mg = Math.min(0.9, L * 0.2), nb = Math.max(1, Math.round((L - 2 * mg) / bay)), b = (L - 2 * mg) / nb;
        for (let k = 0; k < nb; k++) {
          const u = mg + b * (k + 0.5);
          for (const [ri, rw] of rows.entries()) {
            if (rw.y1 > top - 0.25) continue;
            if (ri === 0 && gaps.some(([a, c]) => u + rw.w / 2 > a && u - rw.w / 2 < c)) continue;
            if (s.bay && isF && ri > 0 && Math.abs(u - L * s.bay.u) < s.bay.w / 2) continue;
            if (rw.pair) { G.fw(fr, u - rw.w / 2 - 0.08, rw.y0, rw.y1, rw.w, winO); G.fw(fr, u + rw.w / 2 + 0.08, rw.y0, rw.y1, rw.w, winO); }
            else G.fw(fr, u, rw.y0, rw.y1, rw.w, winO);
          }
        }
      }
      if (isF) {
        let foot = -0.3;
        if (s.door !== false) {
          G.door(fr, fu, yb, { w: s.door?.w ?? 0.95, h: 2.1, p: s.door?.p || C.door, frame: trim });
          if (s.pediment) { F.fpoly(trim, fr, [[fu - 0.95, yb + 2.35], [fu + 0.95, yb + 2.35], [fu, yb + 2.95]], -0.08); F.fbox(trim, fr, fu - 1.0, fu + 1.0, yb + 2.25, yb + 2.38, -0.12, 0.02); for (const sd of [-1, 1]) F.fbox(trim, fr, fu + sd * 0.78 - 0.1, fu + sd * 0.78 + 0.1, yb, yb + 2.25, -0.1, 0.02); }
        }
        if (s.porch) {
          const P0 = s.porch, u0 = L * (P0.u0 ?? 0.06), u1 = L * (P0.u1 ?? 0.94);
          foot = G.porch(fr, u0, u1, P0.dp ?? 2.4, { yb, h: P0.h ?? (yb + 2.5), su: P0.su != null ? L * P0.su : fu, trim, roofP: P0.roofP || R.p || C.shingle, ...P0 });
        } else if (s.door !== false && yb > 0.1) { const ns = Math.max(1, Math.round(yb / 0.17)); F.steps(C.conc, fr, fu - 0.8, fu + 0.8, yb, ns, 0.28, 0); foot = -ns * 0.28; }
        if (s.bay) { // a canted bay window on the front
          const bu = L * s.bay.u, bw = s.bay.w, bd = 0.8, bh = s.bay.h ?? (yb + 2.6);
          const q0 = fr.P(bu - bw / 2, 0, -bd), bf = F.frame(q0[0], q0[2], fr.n[0], fr.n[2]);
          F.wall(s.bay.p || wall, bf, 0.4, bw - 0.4, 0, bh);
          F.fq(trim, bf, 0.5, bw - 0.5, yb + 0.8, bh - 0.35, -0.012); F.fq(GL, bf, 0.6, bw - 0.6, yb + 0.9, bh - 0.45, -0.025); for (const t of [1 / 3, 2 / 3]) { const um = 0.6 + (bw - 1.2) * t; F.fq(trim, bf, um - 0.05, um + 0.05, yb + 0.9, bh - 0.45, -0.034); } F.fq(trim, bf, 0.6, bw - 0.6, bh - 0.95, bh - 0.88, -0.034);
          for (const sd of [-1, 1]) { const qa = fr.P(bu + sd * bw / 2, 0, 0), qb = fr.P(bu + sd * (bw / 2 - 0.4), 0, -bd); F.quad(s.bay.p || wall, [qa[0], 0, qa[2]], [qb[0], 0, qb[2]], [qb[0], bh, qb[2]], [qa[0], bh, qa[2]], [fr.n[0] + fr.d[0] * sd, 0, fr.n[2] + fr.d[2] * sd]); }
          const qa = fr.P(bu - bw / 2, 0, 0), qb = fr.P(bu - bw / 2 + 0.4, 0, -bd), qc = fr.P(bu + bw / 2 - 0.4, 0, -bd), qd = fr.P(bu + bw / 2, 0, 0);
          F.quad(s.bay.roofP || R.p || C.shingle, [qa[0], bh, qa[2]], [qb[0], bh, qb[2]], [qc[0], bh, qc[2]], [qd[0], bh, qd[2]], [0, 1, 0]);
          G.fcol(fr, bu - bw / 2, bu + bw / 2, -bd, 0, bh);
        }
        if (s.garage) G.garageDoor(fr, L * s.garage.u, s.garage.w, 2.2, s.garage.p || C.white);
        if (s.door !== false && s.walk !== false) G.walk(fr, fu, 1.2, foot, 26);
        if (s.hedge !== false) G.hedge(fr, 0.8, L - 0.8, [[fu - 1.6, fu + 1.6]].concat(s.porch ? [[L * (s.porch.u0 ?? 0.06) - 0.5, L * (s.porch.u1 ?? 0.94) + 0.5]] : []), { t: BOXW, h: 0.75, step: 1.9, w: 1.1 });
      }
      if (s.edgeFn) s.edgeFn(e, ctx);
    }
    // roof
    let roof = null;
    if (R.type === 'flat') { G.flatRoofH(ring, [], E, E + (R.par ?? 0.5), { roofP: R.p || C.memb, copeP: R.cope || trim, wallP: s.upper ? s.upper.p : wall }); }
    else if (rectish && R.type === 'gable') {
      roof = F.roof(R.p || C.shingle, x0, x1, z0, z1, E, { type: 'gable', axis, pitch: R.pitch ?? 0.75, ov: R.ov ?? 0.4, gableP: R.gableP || (s.upper ? s.upper.p : wall), soffit: trim, fascia: trim, fh: 0.18 });
      for (const g of G.gableEnds([x0, x1, z0, z1], axis, roof.pitch ?? R.pitch ?? 0.75, E)) {
        const yR = g.yR, isFr = g.fr.n[0] * front.fr.n[0] + g.fr.n[2] * front.fr.n[2] > 0.7;
        if (s.laps) for (let y = E + 0.32; y < yR - 0.3; y += 0.32) { const hw = g.half * (1 - (y - E) / (yR - E)) - 0.1; if (hw > 0.25) F.fq(s.upper?.laps || s.laps, g.fr, -hw, hw, y, y + 0.035, -0.008); }
        if (yR - E > 1.7 && s.attic !== false) G.fw(g.fr, 0, E + 0.45, Math.min(E + 1.55, yR - 0.6), isFr ? 0.9 : 0.7, { frame: trim, mull: true });
      }
    } else if (rectish && R.type === 'hip') {
      roof = F.roof(R.p || C.shingle, x0, x1, z0, z1, E, { type: R.hipgable ? 'hipgable' : 'hip', axis: axis === 'x' && (x1 - x0) < (z1 - z0) ? 'z' : axis === 'z' && (z1 - z0) < (x1 - x0) ? 'x' : axis, pitch: R.pitch ?? 0.55, ov: R.ov ?? 0.5, soffit: trim, fascia: trim, fh: 0.18 });
    } else {
      roof = G.slopeRoof(ring, E, { ov: R.ov ?? 0.4, inset: G.safeInset(ring, R.cap ?? 5), pitch: R.pitch ?? 0.6, p: R.p || C.shingle, soffit: trim, deck: R.p || C.shingle, fascia: trim });
    }
    ctx.roof = roof;
    if (s.cross && roof) { // a front cross gable: a gabled bump at the eave, ridge running back into the main roof
      const fr = front.fr, L = front.L, u0 = L * s.cross.u0, u1 = L * s.cross.u1, w = u1 - u0, cp = s.cross.pitch ?? 1.0, rise = w / 2 * cp, back = s.cross.back ?? 3.5;
      const q = (u, y, d) => fr.P(u, y, d), ov = 0.35;
      F.fpoly(s.cross.p || (s.upper ? s.upper.p : wall), fr, [[u0, E], [u1, E], [(u0 + u1) / 2, E + rise]], -0.02);
      F.quad(R.p || C.shingle, q(u0 - ov, E - ov * cp, -ov), q(u0 - ov, E - ov * cp, back), q((u0 + u1) / 2, E + rise, back), q((u0 + u1) / 2, E + rise, -ov), [-fr.d[0], 1, -fr.d[2]]);
      F.quad(R.p || C.shingle, q(u1 + ov, E - ov * cp, back), q(u1 + ov, E - ov * cp, -ov), q((u0 + u1) / 2, E + rise, -ov), q((u0 + u1) / 2, E + rise, back), [fr.d[0], 1, fr.d[2]]);
      for (const sd of [-1, 1]) F.beam(trim, q(sd < 0 ? u0 - ov : u1 + ov, E - ov * cp - 0.05, -ov - 0.02), q((u0 + u1) / 2, E + rise - 0.03, -ov - 0.02), 0.22, 0.08, fr.n);
      if (rise > 1.6) G.fw(fr, (u0 + u1) / 2, E + 0.35, Math.min(E + 1.5, E + rise - 0.7), Math.min(1.1, w * 0.3), { frame: trim, mull: true, rail: 0.5 });
    }
    if (s.dormers && roof && front) for (let k = 0; k < s.dormers; k++) {
      const u = front.L * (k + 0.5) / s.dormers;
      F.dormer(front.fr, u, E + 0.4, 1.3, 1.1, 0.8, { wallP: trim, roofP: R.p || C.shingle, trimP: trim, pitchBack: roof.pitch ?? 0.6, yEave: E, rp: 0.9 });
    }
    if (s.chimney && roof) {
      const [cu, side] = s.chimney; let e = front;
      if (side === 'back') e = edges.reduce((a, b) => (G.wn(b.fr)[0] * G.wn(front.fr)[0] + G.wn(b.fr)[1] * G.wn(front.fr)[1] < G.wn(a.fr)[0] * G.wn(front.fr)[0] + G.wn(a.fr)[1] * G.wn(front.fr)[1] ? b : a));
      else if (side === 'left' || side === 'right') { const i = front.i; e = edges[(i + (side === 'right' ? 1 : edges.length - 1)) % edges.length]; }
      const q = e.fr.P(e.L * cu, 0, -0.3), top = (roof.yR ?? roof.yT ?? E + 2) + 0.9;
      F.chimney(s.chimP || C.brickRd, C.ls, q[0], q[2], 0.9, 0.7, 0, top, -Math.atan2(e.fr.d[2], e.fr.d[0]));
    }
    if (s.fn) s.fn(ctx);
    return ctx;
  };

  // ------------------------------------------------------------------ outbuildings
  // a garage or shed fitted to its outline: siding walls, a low gable, an overhead door on the fd side, a slab apron
  G.garage = (s) => {
    const fp = kit.footprint(s.id); if (!fp) return null;
    F.site(fp.cx, fp.cz, s.phi ?? F.phiOf(s.id));
    const ring = F.wind(F.fp(s.id)), edges = G.edges(ring);
    const front = (s.fd && G.faceEdge(edges, s.fd)) || edges.reduce((a, b) => (b.L > a.L ? b : a));
    const E = s.E ?? 2.6, wall = s.wall || C.sidW, trim = s.trim || C.white;
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    for (const e of edges) {
      F.wall(wall, e.fr, 0, e.L, 0, E);
      if (s.laps) G.laps(e.fr, 0, e.L, 0.2, E - 0.1, s.laps);
      for (const u of [0.06, e.L - 0.06]) F.fbox(trim, e.fr, u - 0.06, u + 0.06, 0, E, -0.04, 0.02);
      F.fbox(C.concDk, e.fr, -0.03, e.L + 0.03, 0, 0.15, -0.04, 0.02);
      if (e === front) {
        const nd = e.L > 5.6 ? 2 : 1;
        for (let k = 0; k < nd; k++) G.garageDoor(e.fr, e.L * (k + 0.5) / nd, Math.min(2.6, e.L / nd - 0.6), 2.1, s.doorP || C.white);
        G.pad(C.conc, e.fr, 0.2, e.L - 0.2, 0, -(s.apron ?? 5), 0.035);
      } else if (e.L > 4 && !s.blind) G.fw(e.fr, e.L / 2, 1.0, 1.9, 0.8, { frame: trim, lite: true });
    }
    const fx = Math.abs(front.fr.n[0]) > Math.abs(front.fr.n[2]);
    F.roof(s.roofP || C.shingle, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), E, { type: s.hip ? 'hip' : 'gable', axis: s.axis || (fx ? 'x' : 'z'), pitch: s.pitch ?? 0.45, ov: 0.3, gableP: wall, soffit: trim, fascia: trim, fh: 0.14 });
    return { ring, edges, front };
  };
  // a Quonset hut: a rusty corrugated half-barrel along the long axis, flat end walls with a door and a window
  G.quonset = (s) => {
    const fp = kit.footprint(s.id); if (!fp) return null;
    F.site(fp.cx, fp.cz, s.phi ?? F.phiOf(s.id));
    const ring = F.wind(F.fp(s.id)), xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const alongX = (x1 - x0) >= (z1 - z0), Ls = alongX ? [x0, x1] : [z0, z1], Ts = alongX ? [z0, z1] : [x0, x1];
    const r = (Ts[1] - Ts[0]) / 2, tc = (Ts[0] + Ts[1]) / 2, hgt = Math.min(r, s.h ?? r) , seg = 12;
    const M = (sv, t, y) => (alongX ? [sv, y, t] : [t, y, sv]);
    const pt = (k) => { const a = Math.PI * k / seg; return [tc + Math.cos(a) * r, Math.sin(a) * hgt]; };
    for (let k = 0; k < seg; k++) {
      const [ta, ya] = pt(k), [tb, yb] = pt(k + 1), mid = Math.PI * (k + 0.5) / seg;
      const hint = alongX ? [0, Math.sin(mid), Math.cos(mid)] : [Math.cos(mid), Math.sin(mid), 0];
      const paint = (k % 2) ? s.p || C.tile : s.p2 || s.p || C.tile;
      F.quad(paint, M(Ls[0] - 0.15, ta, ya), M(Ls[1] + 0.15, ta, ya), M(Ls[1] + 0.15, tb, yb), M(Ls[0] - 0.15, tb, yb), hint);
      // corrugation ribs every ~1.2 m along
      for (let sv = Ls[0] + 0.6; sv < Ls[1]; sv += 1.2) F.quad(C.shadow, M(sv - 0.03, ta, ya + 0.012), M(sv + 0.03, ta, ya + 0.012), M(sv + 0.03, tb, yb + 0.012), M(sv - 0.03, tb, yb + 0.012), hint);
    }
    // end walls
    for (const [sv, sd] of [[Ls[0], -1], [Ls[1], 1]]) {
      const n = alongX ? [sd, 0] : [0, sd];
      const q0 = alongX ? [sv, tc + sd * r] : [tc - sd * r, sv];
      const fr = F.frame(q0[0], q0[1], n[0], n[1]);
      const pts = []; for (let k = 0; k <= seg; k++) { const a = Math.PI * k / seg; pts.push([r - Math.cos(a) * r, Math.sin(a) * hgt]); }
      F.fpoly(s.endP || C.conc, fr, pts, 0);
      F.fpoly(s.endP || C.conc, F.frame(...fr.P(2 * r, 0, 0.02).filter((_, i) => i !== 1), -n[0], -n[1]), pts.map(([u, y]) => [u, y]), 0);
      if (sd > 0 || s.twoDoors) G.garageDoor(fr, r, Math.min(3.2, r), Math.min(2.8, hgt - 0.8), C.alu);
      else G.door(fr, r * 0.55, 0, { w: 0.9, h: 2.0, p: C.alu, frame: C.alu, glass: false });
      if (hgt > 3.5) G.fw(fr, r * (sd > 0 ? 0.3 : 1.45), 2.3, 3.0, 0.8, { frame: C.alu, lite: true });
    }
    return { x0, x1, z0, z1 };
  };
  // exterior stair and walkway galleries along wall frame fr from u0 to u1 at each floor level in ys (above the
  // ground floor), dp deep; a straight stair climbs along the wall from the ground at the u0 end (or u1 with fromEnd)
  G.gallery = (fr, u0, u1, ys, { dp = 1.4, deck = C.wood, rail = C.dark, post = C.wood, fromEnd = false, stairs = true } = {}) => {
    for (const y of ys) {
      F.fbox(deck, fr, u0, u1, y - 0.18, y, -dp, 0);
      F.fbox(rail, fr, u0, u1, y + 0.95, y + 1.02, -dp, -dp + 0.06);
      for (let u = u0 + 0.12; u < u1; u += 0.14) F.fbox(rail, fr, u - 0.015, u + 0.015, y, y + 0.95, -dp + 0.01, -dp + 0.04);
    }
    const yTop = Math.max(...ys);
    for (let u = u0 + 0.15; u <= u1 - 0.1; u += Math.max(2.4, (u1 - u0 - 0.3) / Math.max(1, Math.round((u1 - u0) / 3)))) { F.fbox(post, fr, u - 0.09, u + 0.09, 0, yTop, -dp + 0.02, -dp + 0.2); const q = fr.P(u, 0, -dp + 0.1); kit.collideCircle(...F.W(q[0], q[2]), 0.15, yTop); }
    if (stairs) {
      const y1 = Math.min(...ys), n = Math.round(y1 / 0.18), run = 0.27, w = 1.0;
      for (let k = 0; k < n; k++) {
        const y = (k + 1) * y1 / n, u = fromEnd ? u1 + 0.3 + (n - k - 1) * run : u0 - 0.3 - (n - k - 1) * run;
        F.fbox(deck, fr, u - run / 2 - 0.02, u + run / 2 + 0.02, y - 0.05, y, -dp, -dp + w);
      }
      const ue = fromEnd ? u1 + 0.3 + n * run : u0 - 0.3 - n * run, ut = fromEnd ? u1 + 0.15 : u0 - 0.15;
      F.beam(rail, fr.P(ue, 0.95, -dp + 0.02), fr.P(ut, y1 + 0.95, -dp + 0.02), 0.05, 0.05);
      F.beam(post, fr.P(ue, 0.05, -dp + 0.5), fr.P(ut, y1 - 0.1, -dp + 0.5), 0.08, 0.3);
      G.fcol(fr, Math.min(ue, ut), Math.max(ue, ut), -dp, -dp + w, y1 * 0.5);
    }
  };
  return G;
}
