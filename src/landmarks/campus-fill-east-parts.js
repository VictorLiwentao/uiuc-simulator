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
    const c = g.P(W / 2, 0, 0.15); G.col(c[0], c[2], fr.d[0], fr.d[2], W + 0.2, 0.45, h);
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
      F.fbox(entP, fr, u0, u1, H + 1.7, H + 1.82, -dp, 0.05);
      for (let uu = u0 + 0.2; uu < u1 - 0.1; uu += 0.4) F.fbox(entP, fr, uu - 0.06, uu + 0.06, H + 0.97, H + 1.7, -dp + 0.04, -dp + 0.16);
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
    const y1 = yb + h;
    // door leaves: glazed pair with a transom in a dark frame
    F.fq(o.leaf || C.dark, fr, u - w / 2, u + w / 2, yb, y1, 0.3);
    F.fq(GL, fr, u - w / 2 + 0.12, u - 0.06, yb + 0.12, y1 - 0.62, 0.28); F.fq(GL, fr, u + 0.06, u + w / 2 - 0.12, yb + 0.12, y1 - 0.62, 0.28);
    F.fq(GL, fr, u - w / 2 + 0.12, u + w / 2 - 0.12, y1 - 0.5, y1 - 0.1, 0.28);
    F.hq(C.lsd, fr, u - w / 2, u + w / 2, yb, -0.02, 0.3, 1);
    if (style === 'georgian') {
      for (const s of [-1, 1]) F.fbox(C.white, fr, u + s * (w / 2 + 0.22) - 0.18, u + s * (w / 2 + 0.22) + 0.18, yb, y1 + 0.2, -0.16, 0.02);
      F.fbox(C.white, fr, u - w / 2 - 0.55, u + w / 2 + 0.55, y1 + 0.2, y1 + 0.6, -0.24, 0.02);
      if (o.pediment !== false) {
        const r = 0.7;
        F.fpoly(C.white, fr, [[u - w / 2 - 0.6, y1 + 0.6], [u + w / 2 + 0.6, y1 + 0.6], [u, y1 + 0.6 + r]], -0.22);
        for (const s of [-1, 1]) F.beam(C.white, fr.P(u + s * (w / 2 + 0.7), y1 + 0.62, -0.2), fr.P(u, y1 + 0.66 + r, -0.2), 0.16, 0.2, fr.n);
      }
    } else if (style === 'stone') {
      F.fbox(C.ls, fr, u - w / 2 - 0.45, u - w / 2, yb, y1 + 0.45, -0.1, 0.02); F.fbox(C.ls, fr, u + w / 2, u + w / 2 + 0.45, yb, y1 + 0.45, -0.1, 0.02);
      F.fbox(C.ls, fr, u - w / 2 - 0.45, u + w / 2 + 0.45, y1, y1 + 0.45, -0.1, 0.02);
      if (o.name) F.letters(C.dark, fr, o.name, u, y1 + 0.1, 0.22, 0.22, -0.11, 0.13);
    } else if (style === 'canopy') {
      const dp = o.dp || 1.8, hw = Math.max(w / 2 + 0.8, o.name ? o.name.length * 0.085 + 0.35 : 0);
      F.fbox(o.canP || C.metal, fr, u - hw, u + hw, y1 + 0.25, y1 + 0.5, -dp, 0.02);
      if (o.name) F.letters(C.white, fr, o.name, u, y1 + 0.29, 0.17, 0.17, -dp - 0.01, 0.13);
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
      if (d.at) [e, u] = nearest(d.at); else { e = byI(d.edge); u = e && (d.u ?? (d.t ?? 0.5) * e.L); }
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
  return G;
}
