// Campus buildings, south and west (round 9): the 29 buildings of the south farms edge, the ACES quarter, the
// Fourth Street halls and Champaign's west campus that were still procedural boxes, each fitted to its OSM outline.
// Modelled from photos where they could be found (Wikimedia Commons: the Funk ACES Library and the Irwin Academic
// Services Center; UIHistories' virtual tour: the Fourth Street halls; LMN Architects' renderings of Wymer Hall) and
// otherwise inferred from the satellite outline, the building's age and its neighbours (said so below):
//  - Funk ACES Library (2001): an octagon of red brick with limestone belt courses and cornice, tall white-framed
//    window walls on the four main faces, stacked oculi or slit windows on the diagonals, a standing-seam metal
//    pyramid roof under an octagonal brick lantern with a limestone cap.
//  - Fourth Street halls (Clark, Barton, Lundgren 1941; Noble, Flagg 1952-53; Taft, Van Doren 1956): Georgian red
//    brick, limestone base and belt course, white 6-over-6 sashes with stone heads, a white cornice, steep slate
//    gables with white dormers and end chimneys, pedimented centre bays and white porticos with balconies (from the
//    tour photo); Taft and Van Doren plainer, under hipped roofs.
//  - Irwin Academic Services Center (Royer, 1920 fraternity house; 2007 addition): Tudor revival, buff brick ground
//    floor with a pointed-arch loggia, a jettied half-timbered upper storey, steep shingle gables, tall chimneys, a
//    navy awning, and the low sign wall on Armory Avenue (from the photo).
//  - Steven S. Wymer Hall (LMN / Booth Hansen, 2025): red-brick volumes with vertical window strips, a two-storey
//    limestone block under a dark ribbed-metal volume, a full-height glass atrium entrance with a dark canopy.
//  - Greenhouses (Plant Sciences Laboratory, Turner Hall, Natural History Survey): ranges of translucent glass on
//    white aluminium bars over concrete knee walls, ridge vents, exhaust fans, benches of plants inside; the brick
//    head houses and corridors that join them. Plant Sciences Laboratory itself: three storeys of brick (inferred).
//  - Agricultural Engineering Sciences: three brick blocks with limestone bands under low standing-seam hips, joined
//    by links; the south link is a bridge over the walk (inferred).
//  - National Soybean Research Center, Agricultural Bioprocess Laboratory, Bielfeldt Athletic Administration (1996),
//    Police Training Institute, Bromley Hall (14 storeys, 1967), the E15 parking structure, Colonel Wolfe School
//    (1905), Art Annex Studio 1, the Natural Resources garage, the soybean cyst nematode building, a bioprocessing
//    high bay and two small annexes; fraternity houses (Delta Upsilon, Sigma Nu, Koinonia House) with columned
//    porticos and porches. All inferred from outline, age and setting.
// Grounds: entry walks and aprons, foundation shrubs, a few trees; bike racks come from bike-racks.js.
// Cost: hall-kit's five merged meshes plus one translucent greenhouse-glass mesh (6 draw calls).
export const meta = {
  name: 'Campus buildings, south and west (round 9)',
  osm: ['w137480091', 'w137475373', 'w137480097', 'w1168776675', 'w1264844582', 'w229945784', 'w137480102', 'w137480084', 'w138048550',
    'w899088879', 'w83023679', 'w137475382', 'w138062529', 'w138062541', 'w138062537', 'w137475341', 'w137480108', 'w229692444',
    'w275865025', 'w138062547', 'w523946030', 'w138062549', 'w138062540', 'w138062542', 'w899342484', 'w905651138', 'w402039738',
    'w137480103', 'w899259458'],
};
import { makeHall } from './hall-kit.js';
import { makeParts } from './campus-fill-south-parts.js';

export function build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const Q = makeParts(kit, H);
  const { C } = Q;
  const fp = (id) => { const f = kit.footprint(id); return f && f.outer && f.outer.length > 2 ? f.outer : null; };
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('campus-fill-south: ' + name, e); } };
  const rnd = H.mkRnd(53);

  // ================================================================ shared builders
  // a Georgian hall: brick walls with white sashes on the OSM ring, belt course, white cornice, roofs per rectangle
  // roofs: [{ r: [x0, x1, z0, z1], ax: 'x' | 'z', type: 'gable' | 'hip', dorm: true, pitch }]
  function georgian(id, o) {
    const ring = o.ring || fp(id); if (!ring) return;
    const top = o.top ?? 10.3, fl = o.floors ?? [0, 3.6, 6.9], brick = o.brick ?? C.brickG, pitch0 = o.pitch ?? 0.78;
    H.hall(ring, { floors: fl, top, base: 1.0, gSill: 1.0, brick, heads: true, muntins: true, doorStyle: o.doorStyle ?? 'classic', noRoof: true, noCope: true,
      ww: o.ww ?? 1.15, gw: 1.0, bay: o.bay ?? 3.3, sill: 0.8, head: 0.55, pairEvery: 0, C: { stone: C.lime, frame: C.white, sill: C.lime }, doors: o.doors || [], seed: o.seed || 5 });
    Q.band(TR, C.lime, ring, fl[1] - 0.12, fl[1] + 0.14, 0.05);
    Q.band(TR, C.white, ring, top - 0.62, top - 0.12, 0.1);
    Q.band(TR, C.white, ring, top - 0.12, top + 0.1, 0.36);
    H.ext(RF, '#55595c', kit.offset(ring, -0.2), top - 0.5, top + 0.02);     // ceiling of the attic between roof pieces
    const inSkip = (p) => (o.skip || []).some(([xa, xb, za, zb]) => p[0] > xa && p[0] < xb && p[2] > za && p[2] < zb);
    for (const rf of o.roofs || []) {
      const [x0, x1, z0, z1] = rf.r, alongX = rf.ax === 'x', p = rf.pitch ?? pitch0, hw = Math.min(x1 - x0, z1 - z0) / 2;
      let eaveY = top;
      if (rf.type === 'hip') { H.hip(RF, C.slate, x0, x1, z0, z1, top, (hw + 0.45) * p, 0.45, C.white, C.whiteS); eaveY = top + 0.45 * p; }
      else H.gable(x0, x1, z0, z1, top, p, alongX, C.slate, brick, C.lime, 0.4);
      if (rf.dorm !== false) Q.dormers(x0, x1, z0, z1, eaveY, p, rf.type === 'hip' ? (x1 - x0 >= z1 - z0) : alongX,
        { margin: rf.type === 'hip' ? hw + 1.2 : 2.6, step: o.dStep ?? 3.1, skip: (k, u, F) => inSkip(F.P(u, 0, 0)), only: rf.only });
    }
    for (const [x, z, y1] of o.chim || []) Q.chimney(x, z, top - 0.5, y1, 1.3, 0.9, brick);
    for (const pd of o.peds || []) { const e = Q.edgeAt(ring, pd.x, pd.z); Q.pediment(e.F, e.u, pd.w, top + 0.1, pd.mp ?? pitch0, pd.gp ?? 0.5); }
    for (const pc of o.porticos || []) { const e = Q.edgeAt(ring, pc.x, pc.z); Q.portico(e.F, e.u, pc); }
    grounds(ring, o);
  }
  // grounds for a building: entry walks from each door, foundation shrubs either side, trees
  function grounds(ring, o) {
    for (const d of o.doors || []) {
      if (d[2] === 0) continue;             // a service door: no walk
      const e = Q.edgeAt(ring, d[0], d[1]); if (!e) continue;
      const len = d[2] ?? 6, a = e.F.P(e.u, 0, 0), b = e.F.P(e.u, 0, -len);
      Q.walkAB([a[0], a[2]], [b[0], b[2]], o.walkW ?? 2.4);
      if (o.shrubs !== false && e.L > 10) { Q.shrubRow(e.F, Math.max(1.6, e.u - 9), e.u - 3.4, 1.1, 2.0, 0.9); Q.shrubRow(e.F, e.u + 3.4, Math.min(e.L - 1.6, e.u + 9), 1.1, 2.0, 0.9); }
    }
    for (const [x, z, h, k] of o.trees || []) kit.tree(x, 0, z, h, k || 'maple');
    for (const [x, z, h] of o.bushes || []) kit.shrub(x, 0, z, h, h * 1.3);
  }
  // a modern/mid-century brick block: hall-kit punched windows, limestone bands, flat roof, rooftop units
  function brickBlock(ring, o) {
    H.hall(ring, { floors: o.floors, top: o.top, base: o.base ?? 0.8, gSill: o.gSill ?? 0.8, brick: o.brick ?? C.brick, bands: o.bands ?? true, ww: o.ww ?? 1.6, gw: o.gw ?? 1.2,
      bay: o.bay ?? 3.3, head: o.head ?? 0.55, sill: o.sill ?? 0.85, pairEvery: 0, piers: o.piers, heads: o.heads, muntins: o.muntins,
      C: { stone: o.stone || C.lime, frame: o.frame || '#d9d8d2', sill: o.stone || C.lime, ...(o.C || {}) }, cope: o.cope || o.stone || C.lime,
      roofCol: o.roofCol || '#727577', glass: o.glass, doors: o.doors || [], rtus: o.rtus, seed: o.seed || 11, noRoof: o.noRoof, noCope: o.noCope, doorStyle: o.doorStyle });
    grounds(ring, o);
  }

  // ================================================================ FUNK ACES LIBRARY
  safe('Funk', () => {
    const ring = fp('w83023679'); if (!ring) return;
    let cx = 0, cz = 0; ring.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= ring.length; cz /= ring.length;
    const BRK = '#7b3a2b', LIM = '#d6cdb6', GLS = '#2b3b45';
    const YB = 0.6, Y1 = 4.15, Y2 = 5.6, Y3 = 14.4, YF = 15.55, YC = 16.9;
    const rect = (u0, u1, y0, y1, D = 0.28, g = GLS) => ({ pts: [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], D, g, rc: LIM, rM: TR, u0, u1, y0, y1 });
    const circ = (u, y, r) => Array.from({ length: 14 }, (_, i) => [u + Math.cos(i / 14 * Math.PI * 2) * r, y + Math.sin(i / 14 * Math.PI * 2) * r]);
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e, card = Math.abs(F.n[0]) > 0.92 || Math.abs(F.n[2]) > 0.92;
      const holes = [], wins = [];
      if (card) {
        const doorFace = Math.abs(F.n[2]) > 0.92;
        for (const k of [-1, 0, 1]) {
          const u = L / 2 + k * 4.75, w = 3.5, isDoor = doorFace && k === 0;
          const up = rect(u - w / 2, u + w / 2, Y2, Y3); holes.push(up); wins.push([up, 'tall']);
          const gr = rect(u - w / 2, u + w / 2, isDoor ? 0 : YB + 0.15, Y1, isDoor ? 0.4 : 0.28, isDoor ? null : GLS); holes.push(gr); wins.push([gr, isDoor ? 'door' : 'ground']);
        }
      } else if (F.n[0] < 0) {
        for (const y of [7.1, 9.95, 12.8]) holes.push({ pts: circ(L / 2, y, 0.72), D: 0.3, g: GLS, rc: LIM, rM: TR });
        const dr = rect(L * 0.28 - 1.0, L * 0.28 + 1.0, 0, 3.0, 1.4, null); holes.push(dr); wins.push([dr, 'recess']);
        const gw = rect(L * 0.7 - 0.55, L * 0.7 + 0.55, 1.0, 3.3); holes.push(gw); wins.push([gw, 'ground']);
      } else {
        for (const k of [-1, 0, 1]) { const u = L / 2 + k * 3.6; const up = rect(u - 0.75, u + 0.75, Y2, Y3); holes.push(up); wins.push([up, 'tall']); const g = rect(u - 0.75, u + 0.75, YB + 0.15, Y1); holes.push(g); wins.push([g, 'ground']); }
      }
      Q.pwall(BR, BRK, F, 0, L, 0, YF, holes);
      // limestone base and the piers' belt bands at the two upper floor lines (the window walls run through)
      const spans = (y0, y1) => { const cut = holes.filter(h => h.u0 !== undefined && h.y0 < y1 && h.y1 > y0).map(h => [h.u0, h.u1]).sort((a, b) => a[0] - b[0]); const out = []; let c0 = 0; for (const [a, b] of cut) { if (a > c0 + 0.05) out.push([c0, a]); c0 = Math.max(c0, b); } if (c0 < L - 0.05) out.push([c0, L]); return out; };
      for (const [a, b] of spans(0, YB)) H.slab(TR, LIM, F, a, b, 0, YB, -0.05, 0);
      for (const yb of [8.6, 11.6]) for (const [a, b] of spans(yb, yb + 0.32)) H.slab(TR, LIM, F, a, b, yb, yb + 0.32, -0.04, 0);
      for (const [h, kind] of wins) {
        const w = h.u1 - h.u0, ms = [h.u0 + w / 3, h.u0 + 2 * w / 3];
        if (kind === 'tall') { const trs = []; for (let y = h.y0 + 0.6; y < h.y1 - 0.15; y += 0.6) trs.push(y); H.sash(MT, '#f2f2ee', F, h, 0.25, 0.08, w > 2 ? ms : [], trs, 0.045); }
        else if (kind === 'ground') H.sash(MT, '#f2f2ee', F, h, 0.25, 0.08, w > 2 ? ms : [], [h.y0 + (h.y1 - h.y0) * 0.5], 0.05);
        else if (kind === 'door') {
          const u = (h.u0 + h.u1) / 2;
          H.fq(GL, C.glassT, F, h.u0, h.u1, 0, h.y1, 0.39);
          H.sash(MT, '#f2f2ee', F, h, 0.37, 0.09, [u - 0.9, u, u + 0.9], [2.7], 0.07);
          H.fbx(MT, '#b9bcbc', F, u - 0.5, u - 0.44, 0.95, 1.15, 0.3, 0.37); H.fbx(MT, '#b9bcbc', F, u + 0.44, u + 0.5, 0.95, 1.15, 0.3, 0.37);
          H.hq(TR, C.conc, F, h.u0 - 1.4, h.u1 + 1.4, 0.05, -3.2, 0.3, 1);
        } else if (kind === 'recess') {
          const u = (h.u0 + h.u1) / 2;
          H.fq(MT, '#3a3f43', F, h.u0, h.u1, 0, 2.6, 1.39); H.fq(GL, C.glassT, F, h.u0 + 0.1, h.u1 - 0.1, 2.65, 2.95, 1.38);
          H.fq(MT, '#2b2f32', F, u - 0.02, u + 0.02, 0, 2.6, 1.38);
          for (const s of [-1, 1]) H.fbx(MT, '#d9dad6', F, u + s * 1.45 - 0.08, u + s * 1.45 + 0.08, 1.9, 2.3, -0.12, 0);   // wall lamps
        }
      }
    }
    Q.band(TR, LIM, ring, 4.5, 5.05, 0.07);
    Q.band(TR, LIM, ring, YF, YC, 0.1);
    Q.band(TR, LIM, ring, YC, YC + 0.25, 0.32);
    // the standing-seam pyramid and the lantern
    const n = ring.length, B = kit.offset(ring, 0.42), T = ring.map(([x, z]) => [cx + (x - cx) * 0.36, cz + (z - cz) * 0.36]);
    const yb = YC + 0.2, yt = 23.2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = [B[i][0], yb, B[i][1]], b = [B[j][0], yb, B[j][1]], c = [T[j][0], yt, T[j][1]], d = [T[i][0], yt, T[i][1]];
      const mx = (B[i][0] + B[j][0]) / 2 - cx, mz = (B[i][1] + B[j][1]) / 2 - cz;
      H.quad(RF, '#8d9397', a, b, c, d, [mx, 8, mz]);
      const u = [b[0] - a[0], 0, b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (nn[1] < 0) nn = nn.map(q => -q);
      const L = (t, p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      for (let k = 1; k < 26; k++) { const t = k / 26; Q.strip(MT, '#b3b8bb', L(t, a, b), L(t, d, c), 0.05, nn, 0.025); }
      Q.strip(MT, '#b3b8bb', a, d, 0.18, nn, 0.04);    // hip cap
    }
    H.ext(BR, BRK, T, yt - 0.4, 27.0);
    Q.band(TR, LIM, T, yt - 0.4, yt + 0.25, 0.08);
    H.ext(TR, LIM, kit.offset(T, 0.24), 26.6, 27.3);
    H.ext(TR, LIM, kit.offset(T, 0.08), 27.3, 27.5);
    for (const e of H.ringFrames(T)) for (const s of [-1, 1]) H.fq(GL, '#3b4a52', e.F, e.L / 2 + s * 1.0 - 0.35, e.L / 2 + s * 1.0 + 0.35, 24.2, 25.9, -0.01);   // lantern slots
    // grounds: name plinth by the north door, shrubs, ornamental trees
    const N = Q.edgeAt(ring, 176, 478.9), S = Q.edgeAt(ring, 176, 519.5);
    for (const E of [N, S]) { Q.shrubRow(E.F, 1.2, E.u - 2.6, 1.0, 1.8, 0.85); Q.shrubRow(E.F, E.u + 2.6, E.L - 1.2, 1.0, 1.8, 0.85); }
    { const F = N.F, u = N.u + 6.5; H.fbx(TR, LIM, F, u - 2.3, u + 2.3, 0, 0.9, -3.6, -3.15); H.letters(MT, '#2b2f33', F, 'FUNK ACES LIBRARY', u, 0.32, 0.26, -3.6, 0.03); const p = F.P(u, 0, -3.4); kit.collideBox(p[0], p[2], 4.6, 0.5, 0, 0.9); }
    kit.tree(150.5, 0, 486, 6.5, 'orn'); kit.tree(201.5, 0, 512, 6.5, 'orn');
  });

  // ================================================================ PLANT SCIENCES LABORATORY AND GREENHOUSE
  safe('PlantSci', () => {
    if (!fp('w137480091')) return;
    // the lab: three storeys of brick with limestone bands, a glass stair over the north door, a penthouse
    brickBlock(H.rr(362.1, 433.5, 509.7, 537.3), { floors: [0, 4.2, 8.0], top: 12.2, brick: '#80402f', ww: 1.9, bay: 3.7, piers: true,
      glass: [[393.6, 402, 505, 512, 3.4, 11.9]], doors: [[397.8, 509.7, 8], [362.1, 520, 0]], rtus: [[372, 516, 3, 2.4], [428, 530, 3, 2.4]], seed: 21,
      trees: [[386, 503, 7, 'orn'], [410, 503, 7, 'orn']] });
    H.bx(MT, '#9ea2a4', 395, 421, 12.3, 15.4, 515, 531); H.bx(MT, '#878b8d', 394.8, 421.2, 15.4, 15.6, 514.8, 531.2);
    for (let x = 395.6; x < 421; x += 1.0) { H.fq(MT, '#8b8f91', H.frame(x - 0.04, 531, 0, 1), 0, 0.08, 12.3, 15.4, -0.02); H.fq(MT, '#8b8f91', H.frame(x + 0.04, 515, 0, -1), 0, 0.08, 12.3, 15.4, -0.02); }
    // head houses: one storey of brick with clerestory windows (the greenhouse service corridors)
    brickBlock([[372.3, 537.3], [430.1, 537.3], [430.1, 552.5], [414.3, 552.5], [414.3, 555.4], [372.3, 555.4]], { floors: [0], top: 5.0, brick: '#80402f', ww: 1.4, bay: 4.2, gSill: 2.6, bands: false, doors: [[430.1, 545, 0]], seed: 22 });
    brickBlock([[328.3, 528.7], [362.1, 528.7], [362.1, 537.3], [372.3, 537.3], [372.3, 556.0], [328.4, 556.0]], { floors: [0, 4.0], top: 8.2, brick: '#80402f', ww: 1.6, bay: 3.4, doors: [[328.35, 542, 0]], rtus: [[345, 542, 2.6, 2.2]], seed: 23 });
    // the glass corridor spine and the ranges off it
    Q.ghRange(372.4, 376.7, 555.4, 617.6, { alongX: false, eave: 3.2, rise: 1.2, fans: false, noPlants: true });
    const wR = [[561.4, 570.1], [575.2, 583.6], [588.9, 598.3], [603.5, 612.3]], eR = [[561.2, 569.6], [575.1, 583.5], [588.9, 597.8]];
    wR.forEach(([z0, z1], i) => Q.ghRange(328.5, 372.4, z0, z1, { closeEnd: 1, tall: i === 1 ? 0.6 : 0.05, roofGlass: i === 2 ? '#f3f5f2' : null }));
    eR.forEach(([z0, z1], i) => Q.ghRange(376.7, 433.4, z0, z1, { closeEnd: -1, tall: i === 0 ? 0.55 : 0.08, roofGlass: i === 1 ? '#f3f5f2' : null, flowers: i === 2 ? 0.18 : 0.06 }));
    Q.ghRange(377.0, 380.5, 603.6, 612.1, { alongX: false, eave: 2.9, rise: 1.0, fans: false, noPlants: true });
    Q.ghRange(328.7, 396.4, 617.6, 626.6, { tall: 0.2 });
    // service apron along the west range ends
    Q.walk(322.5, 328.3, 560, 627, C.conc);
  });

  // ================================================================ TURNER HALL GREENHOUSE
  safe('TurnerGH', () => {
    if (!fp('w137480097')) return;
    brickBlock(H.rr(242.05, 266.0, 537.05, 547.55), { floors: [0], top: 5.2, brick: '#7c3e2e', ww: 1.6, bay: 3.6, bands: false, doors: [[242.05, 542.3, 5]], seed: 31 });
    brickBlock(H.rr(260.8, 266.0, 547.55, 629.6), { floors: [0], top: 4.4, brick: '#7c3e2e', ww: 1.3, bay: 4.4, gSill: 1.6, bands: false, noCope: false, seed: 32, shrubs: false });
    brickBlock(H.rr(261.3, 270.0, 629.6, 632.8), { floors: [0], top: 3.8, brick: '#7c3e2e', ww: 1.2, bay: 3, bands: false, doors: [[265.6, 632.8, 4]], seed: 33, shrubs: false });
    [[549.8, 561.1], [563.8, 574.8], [577.5, 588.3], [591.2, 602.3], [604.7, 615.6], [618.7, 629.6]].forEach(([z0, z1], i) =>
      Q.ghRange(266.0, 306.3, z0, z1, { closeEnd: -1, eave: 3.6, tall: i === 3 ? 0.5 : 0.06, flowers: i === 0 ? 0.2 : 0.06, roofGlass: i === 4 ? '#f3f5f2' : null }));
    Q.ghRange(236.7, 260.8, 604.9, 619.1, { closeEnd: 1, eave: 3.2 });
    Q.ghRange(240.0, 260.8, 619.3, 629.6, { closeEnd: 1, eave: 3.2, flowers: 0.25 });
  });

  // ================================================================ NATURAL HISTORY SURVEY GREENHOUSE
  safe('NHS-GH', () => {
    if (!fp('w137475341')) return;
    Q.ghRange(-210.7, -179.65, 710.3, 721.05, { closeEnd: 0, eave: 3.0, flowers: 0.2 });
    Q.ghRange(-210.85, -179.1, 724.65, 738.45, { eave: 3.1, tall: 0.3 });
    brickBlock(H.rr(-197.6, -192.7, 721.05, 724.65), { floors: [0], top: 3.8, brick: '#8a5a44', ww: 1.0, bay: 3, bands: false, seed: 41 });
  });

  // ================================================================ AGRICULTURAL ENGINEERING SCIENCES
  safe('AESB', () => {
    if (!fp('w137475373')) return;
    const top = 12.6, br = '#7f3d2d', o = { floors: [0, 4.4, 8.4], top, brick: br, ww: 2.0, bay: 4.0, noCope: true, noRoof: true, seed: 51 };
    const PAV = [[58.4, 546.8], [66.2, 546.9], [66.3, 540], [71.9, 540], [72.1, 553.4], [58.4, 553.4]];
    const A = [[58.4, 553.4], [72.1, 553.4], [87.6, 553.3], [87.4, 575.1], [73.05, 575.05], [73.05, 577.15], [67.55, 577.15], [67.55, 570.1], [58.2, 570.1]];
    const B = [[58.8, 577.15], [73.0, 577.15], [73.0, 582.45], [88.4, 582.6], [87.8, 649.65], [58.2, 649.45]];
    const Cc = [[57.5, 660.2], [74.75, 660.35], [74.8, 661.4], [88.8, 661.6], [88.4, 710.8], [75.5, 710.7], [75.4, 723.4], [67.4, 723.3], [67.4, 717.3], [57, 717.3]];
    brickBlock(PAV, { ...o, top: 16.4, floors: [0, 4.4, 8.4, 12.4], noRoof: false, noCope: false, glass: [[62, 74, 536, 542, 0.9, 15.6]], doors: [[69.1, 540, 7]], seed: 52 });
    brickBlock(A, { ...o, doors: [[87.5, 564, 5]] });
    brickBlock(B, { ...o, glass: [[85, 92, 607, 625, 3.3, 12.3]], doors: [[88.1, 616, 9]], seed: 53, trees: [[95, 596, 8, 'maple'], [95, 638, 8, 'maple']] });
    brickBlock(Cc, { ...o, doors: [[88.6, 686, 9], [71.4, 723.35, 5]], seed: 54 });
    for (const R of [PAV, A, B, Cc]) H.ext(RF, '#6c6f71', kit.offset(R, -0.15), top - 0.5, top + 0.02);
    const hipS = (x0, x1, z0, z1) => H.hip(RF, '#8a9094', x0, x1, z0, z1, top, (Math.min(x1 - x0, z1 - z0) / 2 + 0.6) * 0.3, 0.6, '#e4e3dd', '#cfccc4');
    hipS(58.3, 87.5, 553.35, 570.1); hipS(58.5, 88.1, 582.5, 649.55); hipS(57.3, 88.6, 661.5, 710.75);
    // flat strips get a coping
    for (const [x0, x1, z0, z1] of [[67.55, 87.45, 570.1, 575.1], [58.8, 73.0, 577.15, 582.5], [67.4, 75.45, 710.75, 723.35], [57.1, 67.4, 710.75, 717.3]]) for (const k of ['N', 'S', 'E', 'W']) { const [F, L] = H.rectFrames(x0, x1, z0, z1)[k]; H.slab(TR, C.lime, F, 0, L, top - 0.1, top + 0.3, -0.12, 0.3); }
    // the south link: a two-storey bridge over the walk (the path runs under it)
    const [lx0, lx1, lz0, lz1] = [67.2, 74.8, 649.45, 660.3], YB2 = 4.4;
    const LR = H.rectFrames(lx0, lx1, lz0, lz1);
    for (const k of ['E', 'W']) {
      const [F, L] = LR[k];
      const hs = []; for (const y0 of [5.3, 9.3]) for (let u = 0.9; u + 1.5 < L - 0.6; u += 2.4) hs.push({ u0: u, u1: u + 1.5, y0, y1: y0 + 2.3, D: 0.2, rc: C.lime, rM: TR });
      H.wall(BR, br, F, 0, L, YB2, top, 0, hs); for (const h of hs) H.sash(MT, '#d9d8d2', F, h, 0.17, 0.07, [], [h.y0 + 1.0]);
      H.slab(TR, C.lime, F, -0.05, L + 0.05, YB2 - 0.05, YB2 + 0.5, -0.08, 0);
      H.slab(TR, C.lime, F, -0.08, L + 0.08, top - 0.1, top + 0.35, -0.14, 0.3);
    }
    H.hq(TR, '#d4d0c8', LR.S[0], 0, lx1 - lx0, YB2, 0, lz1 - lz0, -1);
    H.ext(RF, '#6c6f71', H.rr(lx0 + 0.1, lx1 - 0.1, lz0, lz1), top - 0.5, top + 0.02);
    for (const [x, z] of [[lx0 + 0.4, lz0 + 1.2], [lx1 - 0.4, lz0 + 1.2], [lx0 + 0.4, lz1 - 1.2], [lx1 - 0.4, lz1 - 1.2]]) H.bx(TR, '#cfc8bb', x - 0.3, x + 0.3, 0, YB2, z - 0.3, z + 0.3);
    // the passage stays open: drop the outline's blocker and collide the blocks and the bridge piers instead
    kit.uncollideFootprint('w137475373');
    for (const R of [PAV, A, B, Cc]) kit.collidePoly(R, top);
    for (const [x, z] of [[lx0 + 0.4, lz0 + 1.2], [lx1 - 0.4, lz0 + 1.2], [lx0 + 0.4, lz1 - 1.2], [lx1 - 0.4, lz1 - 1.2]]) kit.collideBox(x, z, 0.6, 0.6, 0, YB2);
  });

  // ================================================================ ART ANNEX STUDIO 1 (industrial studio block)
  safe('ArtAnnex', () => {
    const ring = fp('w137480102'); if (!ring) return;
    brickBlock(ring, { floors: [0, 4.8], top: 9.6, brick: '#86452f', ww: 2.8, gw: 1.0, bay: 4.4, head: 0.4, sill: 0.9, gSill: 1.0, muntins: true, bands: false,
      frame: '#3e4447', stone: '#bdb5a6', doors: [[193.3, 603.2, 5], [184.2, 639.45, 4]], seed: 61, shrubs: false });
    // roof monitors (north light for the studios) and a roll-up door on the south yard
    for (const x of [144, 156]) {
      H.bx(MT, '#8d9294', x - 2.2, x + 2.2, 9.7, 11.4, 581, 625);
      for (const s of [-1, 1]) H.fq(GL, '#33424b', H.frame(x + s * 2.2, s > 0 ? 625 : 581, s, 0), 0.4, 43.6, 10.0, 11.1, -0.01);
      H.bx(MT, '#74797b', x - 2.45, x + 2.45, 11.4, 11.55, 580.8, 625.2);
    }
    const F = H.frame(134.6, 629.3, 0, 1);
    H.fbx(MT, '#c9ccc8', F, 9.0, 13.2, 0, 4.2, -0.05, 0.05);
    for (let y = 0.3; y < 4.2; y += 0.3) H.fq(MT, '#a8aca9', F, 9.0, 13.2, y, y + 0.04, -0.06);
    Q.walk(141.5, 147.5, 629.3, 636, C.conc);
  });

  // ================================================================ NATIONAL SOYBEAN RESEARCH CENTER
  safe('NSRC', () => {
    const ring = fp('w137480084'); if (!ring) return;
    const top = 12.4;
    brickBlock(ring, { floors: [0, 4.2, 8.2], top, brick: '#7d3c2c', ww: 2.0, bay: 4.0, glass: [[380, 396.8, 657, 663, 3.4, 12.0]],
      doors: [[388.4, 661.25, 9], [433.6, 712, 0], [365, 682.4, 0]], rtus: [[365, 673, 3, 2.4], [419, 690, 3, 2.4], [424, 715, 2.6, 2]], seed: 71,
      trees: [[372, 655, 7.5, 'orn'], [405, 655, 7.5, 'orn']] });
    H.gable(379.2, 397.6, 661.2, 680, top, 0.42, false, '#5d6366', '#7d3c2c', C.lime, 0.45);
    // monument sign on the front lawn
    const F = H.frame(366, 652, 0, -1);
    H.fbx(TR, C.lime, F, -4.6, 4.6, 0, 1.0, -0.25, 0.25); H.fbx(TR, '#bfb6a2', F, -4.75, 4.75, 0, 0.15, -0.35, 0.35);
    H.letters(MT, '#2a2e31', F, 'NATIONAL SOYBEAN RESEARCH CENTER', 0, 0.42, 0.25, -0.25, 0.03);
    kit.collideBox(366, 652, 9.5, 0.7, 0, 1.0);
  });

  // ================================================================ BIOPROCESSING HIGH BAY (unnamed, by the Agricultural Bioprocess Laboratory)
  safe('HighBay', () => {
    const ring = fp('w899088879'); if (!ring) return;
    const HB = H.rr(158.45, 178.75, 681.6, 726.55), HT = 13.0;
    for (const k of ['N', 'S', 'E', 'W']) {
      const [F, L] = H.rectFrames(...[158.45, 178.75, 681.6, 726.55])[k]; if (k === 'W') { /* the office wing abuts most of it */ }
      const holes = [{ u0: 0.4, u1: L - 0.4, y0: 10.4, y1: 12.0, D: 0.12, g: '#33434c' }];
      if (k === 'E') for (const u of [L * 0.3, L * 0.7]) holes.push({ u0: u - 2.2, u1: u + 2.2, y0: 0, y1: 5.0, D: 0.2, g: null });
      H.wall(MT, '#b5babd', F, 0, L, 0, HT, 0, holes);
      for (let u = 0.3; u < L; u += 0.6) H.fq(MT, '#9fa5a8', F, u - 0.04, u + 0.04, 0.3, 10.3, -0.02);
      for (let u = 0.3; u < L; u += 0.6) H.fq(MT, '#9fa5a8', F, u - 0.04, u + 0.04, 12.1, HT - 0.1, -0.02);
      H.fbx(MT, '#6d7275', F, 0, L, 0, 0.3, -0.04, 0);
      for (const h of holes) if (h.g === null) { H.fq(MT, '#d6d8d4', F, h.u0, h.u1, 0, h.y1, 0.18); for (let y = 0.3; y < h.y1; y += 0.32) H.fq(MT, '#b1b5b2', F, h.u0, h.u1, y, y + 0.04, 0.17); H.hq(TR, C.conc, F, h.u0 - 1, h.u1 + 1, 0.05, -6, 0.2, 1); }
      else for (let u = 1.5; u < L; u += 1.5) H.fq(MT, '#5d6265', F, u - 0.04, u + 0.04, 10.4, 12.0, 0.1);
      H.slab(MT, '#7a7f82', F, -0.05, L + 0.05, HT, HT + 0.3, -0.1, 0.3);
    }
    H.ext(RF, '#7d8082', kit.offset(HB, -0.15), HT - 0.4, HT + 0.05);
    for (const [x, z] of [[165, 690], [172, 705], [165, 718]]) H.rtu(x, z, 3.2, 2.4, HT + 0.05, 1.5);
    for (const [x, z] of [[176, 688], [176, 696]]) { H.cyl(MT, '#c4c7c8', 0.4, 0.4, 4.0, x, HT, z, 10); }
    // the office and lab wing: two storeys of dark brick under glass ribbons, glass entrance on the west
    const OW = [[158.45, 703.9], [158.45, 726.55], [116.2, 726.7], [116.2, 719.5], [113.4, 719.5], [113.4, 711.9], [116.8, 711.8], [116.8, 704]];
    brickBlock(OW, { floors: [0, 4.4], top: 9.2, brick: '#5e4a40', ww: 2.6, gw: 1.0, bay: 3.0, bands: false, frame: '#3a3e41', stone: '#bab5ab', cope: '#8d9194',
      glass: [[112, 118, 710, 721, 0, 8.8]], doors: [[113.4, 715.7, 6]], rtus: [[128, 715, 2.6, 2.2], [146, 715, 2.6, 2.2]], seed: 81 });
  });

  // ================================================================ AGRICULTURAL BIOPROCESS LABORATORY
  safe('ABL', () => {
    const ring = fp('w137480108'); if (!ring) return;
    brickBlock(ring, { floors: [0, 4.2], top: 8.8, brick: '#8a4632', ww: 1.5, bay: 3.2, doors: [[140.8, 669.55, 4]], rtus: [[140, 690, 3, 2.4], [150, 690, 2.4, 2]], seed: 91 });
    H.bx(MT, '#a3a7a9', 128, 136, 8.9, 11.4, 685, 695);
    H.cyl(MT, '#c4c7c8', 0.35, 0.35, 3.5, 152, 8.9, 685, 10);
  });

  // ================================================================ SOYBEAN CYST / NEMATODE RESEARCH BUILDING
  safe('SCN', () => {
    const ring = fp('w137480103'); if (!ring) return;
    brickBlock(ring, { floors: [0], top: 4.4, brick: '#a06a4c', ww: 1.4, bay: 3.4, bands: false, noRoof: true, noCope: true, doors: [[369.5, 493.15, 4]], seed: 95 });
    H.gable(351.6, 387.5, 493.1, 503.1, 4.4, 0.25, true, '#8b9195', '#a06a4c', '#cfc8bb', 0.5);
    for (let x = 352.2; x < 387.2; x += 0.6) for (const [z0, z1] of [[492.6, 498.1], [498.1, 503.6]]) Q.strip(MT, '#a3a9ac', [x, z0 < 498 ? 4.27 : 5.65, z0 < 498 ? 492.6 : 498.1], [x, z0 < 498 ? 5.65 : 4.27, z0 < 498 ? 498.1 : 503.6], 0.04, [0, 1, z0 < 498 ? -0.25 : 0.25], 0.02);
  });

  // ================================================================ SMALL ANNEX (unnamed, east of Animal Sciences)
  safe('Annex', () => {
    const ring = fp('w899259458'); if (!ring) return;
    brickBlock(ring, { floors: [0, 4.0], top: 8.2, brick: '#7e3d2c', ww: 1.4, bay: 3.2, doors: [[225, 388.25, 5]], rtus: [[222, 394, 2.4, 2]], seed: 97 });
  });

  // ================================================================ NATURAL RESOURCES GARAGE
  safe('NRGarage', () => {
    const ring = fp('w137475382'); if (!ring) return;
    const top = 5.8, wc = '#a88d6f';
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e;
      // the court faces (looking into the U, or north at the yard) get overhead doors; the rest small high windows
      const P0 = F.P(L / 2, 0, 0), court = P0[0] > -124.3 && P0[0] < -111.2 && (P0[2] < 712 || P0[2] > 725.5);
      const holes = [];
      if (court && L > 5) { const n = Math.max(1, Math.floor((L - 1) / 4.6)), st = L / n; for (let i = 0; i < n; i++) { const u = st * (i + 0.5); holes.push({ u0: u - 1.8, u1: u + 1.8, y0: 0, y1: 4.2, D: 0.2, g: null, door: true }); } }
      else if (L > 4) { const n = Math.floor(L / 4.0); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; holes.push({ u0: u - 0.8, u1: u + 0.8, y0: 2.8, y1: 4.0, D: 0.15, g: '#2c363c' }); } }
      H.wall(BR, wc, F, 0, L, 0, top, 0, holes);
      for (const h of holes) {
        if (h.door) { H.fq(MT, '#dad9d2', F, h.u0, h.u1, 0, h.y1, 0.19); for (let y = 0.35; y < h.y1; y += 0.35) H.fq(MT, '#b7b6ae', F, h.u0, h.u1, y, y + 0.04, 0.185); H.fq(GL, '#2c363c', F, h.u0 + 0.4, h.u1 - 0.4, 2.3, 2.7, 0.18); H.hq(TR, C.conc, F, h.u0 - 0.5, h.u1 + 0.5, 0.05, -4, 0.2, 1); }
        else H.sash(MT, '#c9cbc8', F, h, 0.13, 0.06, [(h.u0 + h.u1) / 2], []);
      }
      H.slab(MT, '#8e9395', F, -0.06, L + 0.06, top, top + 0.25, -0.08, 0.3);
      H.slab(TR, '#c8c2b6', F, 0, L, 0, 0.5, -0.03, 0);
    }
    H.ext(RF, '#7a7d7f', kit.offset(ring, -0.15), top - 0.4, top + 0.05);
    for (const [x, z] of [[-130, 720], [-105, 720]]) H.rtu(x, z, 2.4, 2, top + 0.05, 1.2);
  });

  // ================================================================ FOURTH STREET HALLS (Georgian)
  safe('Lundgren', () => georgian('w138062540', {
    doors: [[-583, 371.25, 9], [-583, 383.45, 6], [-559.15, 377.3, 0], [-606.85, 377.5, 0]],
    roofs: [{ r: [-606.9, -559.1, 371.25, 383.45], ax: 'x' }], skip: [[-589, -577, 360, 373]],
    peds: [{ x: -583, z: 371.25, w: 10 }], porticos: [{ x: -583, z: 371.25, w: 4.2 }],
    chim: [[-605.4, 377.35, 17.6], [-560.6, 377.35, 17.6]], seed: 101, trees: [[-598, 363.5, 9, 'oak'], [-568, 363.5, 9, 'oak']] }));
  safe('Clark', () => georgian('w138062541', {
    doors: [[-565.35, 416.85, 10], [-596.05, 417, 5], [-574.75, 390.05, 5], [-574.5, 443.05, 5]],
    roofs: [{ r: [-580.9, -568.6, 390.0, 443.05], ax: 'z' }, { r: [-596.05, -580.9, 410.55, 423.35], ax: 'x' }],
    skip: [[-570, -560, 406, 428], [-586, -578, 407, 427]],
    peds: [{ x: -565.35, z: 416.85, w: 12.6 }], porticos: [{ x: -565.35, z: 416.85, w: 4.4 }],
    chim: [[-574.75, 392.2, 17.6], [-574.55, 440.9, 17.6], [-594.6, 416.95, 17.0]], seed: 103, trees: [[-555, 400, 9, 'oak'], [-555, 434, 9, 'oak']] }));
  safe('Barton', () => georgian('w138062547', {
    doors: [[-582.6, 447.45, 6], [-582.6, 461.05, 0], [-558.3, 454.0, 5]],
    roofs: [{ r: [-606.9, -558.3, 447.45, 461.05], ax: 'x' }], skip: [[-589, -576, 440, 449]],
    peds: [{ x: -582.6, z: 447.45, w: 10 }], porticos: [{ x: -582.6, z: 447.45, w: 4.2 }],
    chim: [[-605.4, 454.25, 18.2], [-559.8, 454.0, 18.2]], seed: 107 }));
  safe('Flagg', () => georgian('w138062537', {
    doors: [[-574.6, 514.8, 8], [-604.5, 503.1, 4], [-545.45, 502.9, 4], [-574.6, 496.1, 0]],
    roofs: [{ r: [-604.5, -545.45, 496.15, 509.85], ax: 'x' }], skip: [[-582, -567, 505, 520]],
    peds: [{ x: -574.6, z: 514.8, w: 10.85 }], porticos: [{ x: -574.6, z: 514.8, w: 4.2 }],
    chim: [[-603.0, 503.0, 18.2], [-547.0, 502.9, 18.2]], seed: 109, trees: [[-596, 524, 8, 'maple']] }));
  safe('Noble', () => georgian('w138062549', {
    doors: [[-588.35, 556, 7], [-602.7, 556, 6], [-595.8, 533.3, 0], [-595.3, 578.6, 0]],
    roofs: [{ r: [-601.6, -590.05, 533.3, 578.6], ax: 'z', dorm: false }, { r: [-602.7, -588.35, 542.1, 570.0], ax: 'z' }],
    skip: [[-592, -580, 549, 563], [-610, -598, 549, 563]],
    peds: [{ x: -588.35, z: 556, w: 9.6 }, { x: -602.7, z: 556, w: 9.6 }], porticos: [{ x: -588.35, z: 556, w: 4.2 }],
    chim: [[-595.8, 535.2, 16.6], [-595.3, 576.7, 16.6]], seed: 113 }));
  safe('Taft', () => georgian('w138062542', {
    top: 10.0, floors: [0, 3.5, 6.7], pitch: 0.55, brick: '#7a3d2e',
    doors: [[-547.6, 578, 9], [-553.0, 554.7, 4], [-553.0, 601.45, 4]],
    roofs: [{ r: [-558.5, -547.6, 554.7, 601.45], ax: 'z', type: 'hip', dorm: false }],
    porticos: [{ x: -547.6, z: 578, w: 3.6, balcony: false, yb: 3.3, d: 2.0 }], seed: 117, trees: [[-537.5, 566, 8, 'maple'], [-537.5, 590, 8, 'maple']] }));
  safe('VanDoren', () => georgian('w138062529', {
    top: 13.0, floors: [0, 3.5, 6.6, 9.7], pitch: 0.55, brick: '#7a3d2e', bay: 3.4,
    doors: [[-577.9, 634.7, 8], [-542.35, 616, 6], [-548.9, 601.4, 0]],
    roofs: [{ r: [-600.15, -555.3, 622.0, 634.7], ax: 'x', type: 'hip', dorm: false }, { r: [-555.3, -542.4, 601.4, 631.3], ax: 'z', type: 'hip', dorm: false }],
    porticos: [{ x: -577.9, z: 634.7, w: 3.6, balcony: false, yb: 3.3, d: 2.0 }], chim: [[-590, 628, 18.8], [-549, 606, 18.8]], seed: 119,
    trees: [[-592, 643, 9, 'oak'], [-563, 643, 9, 'oak']] }));

  // ================================================================ FRATERNITY HOUSES
  safe('DeltaUpsilon', () => {
    const MAIN = H.rr(-579.85, -562.8, 168.7, 188.5);
    georgian('w899342484', { ring: MAIN, top: 9.6, floors: [0, 3.4, 6.5], doors: [[-570.5, 188.5, 0], [-579.85, 178.6, 0]], bay: 2.9,
      roofs: [{ r: [-579.85, -562.8, 168.7, 188.5], ax: 'z', type: 'hip', pitch: 0.62 }], skip: [[-578, -563, 186, 196]],
      chim: [[-578.6, 172, 14.2], [-578.6, 185, 14.2]], seed: 121, shrubs: false });
    brickBlock(H.rr(-562.8, -558.6, 176.8, 187.6), { floors: [0], top: 3.6, brick: C.brickG, ww: 1.2, bay: 2.4, bands: false, frame: C.white, seed: 122, muntins: true, shrubs: false });
    for (const k of ['N', 'S', 'E']) { const [F, L] = H.rectFrames(-562.8, -558.6, 176.8, 187.6)[k]; for (let u = 0.2; u < L - 0.1; u += 0.3) H.fbx(MT, C.white, F, u - 0.035, u + 0.035, 3.95, 4.55, -0.06, 0.0); H.fbx(MT, C.white, F, 0, L, 4.55, 4.65, -0.08, 0.02); }
    // the two-storey portico across the south front
    const F = H.frame(-576.3, 192.7, 0, 1), L = 11.6, YE = 7.0;
    for (const u of [0.55, 4.1, 7.5, 11.05]) { H.fcyl(TR, C.white, F, u, 0.4, 0.27, 0.35, YE - 0.55, 10); H.fbx(TR, C.white, F, u - 0.36, u + 0.36, 0.17, 0.35, 0.04, 0.76); H.fbx(TR, C.white, F, u - 0.36, u + 0.36, YE - 0.6, YE - 0.4, 0.04, 0.76); const p = F.P(u, 0, 0.4); kit.collideCircle(p[0], p[2], 0.3, YE); }
    H.fbx(TR, C.white, F, -0.1, L + 0.1, YE - 0.4, YE + 0.25, -0.05, 4.2);
    H.letters(MT, '#2f3336', F, 'DELTA UPSILON', L / 2, YE - 0.28, 0.3, -0.05, 0.03);
    H.gable(-576.3, -564.7, 188.5, 192.75, YE + 0.25, 0.42, false, C.slate, C.white, C.white, 0.2, TR);
    H.slab(TR, C.conc, F, -0.6, L + 0.6, 0, 0.17, -1.2, 0); H.slab(TR, C.conc, F, -0.3, L + 0.3, 0.17, 0.34, -0.6, 0);
    Q.walkAB([-570.5, 193.9], [-570.5, 209], 2.4);
    Q.shrubRow(F, -6, -1.5, 1.0, 1.8, 0.9); Q.shrubRow(F, L + 1.5, L + 3.6, 1.0, 1.8, 0.9);
  });
  safe('SigmaNu', () => {
    const ring = fp('w402039738'); if (!ring) return;
    georgian('w402039738', { top: 9.6, floors: [0, 3.4, 6.5], doors: [[468.0, 793.5, 0], [481.2, 789, 0]], bay: 2.9,
      roofs: [{ r: [454.6, 481.2, 781.7, 796.55], ax: 'x', type: 'hip', pitch: 0.62 }], skip: [[460, 476, 790, 800]],
      chim: [[456.2, 789, 14.4], [479.6, 789, 14.4]], seed: 125, shrubs: false });
    // a three-storey portico in the front recess
    const F = H.frame(462.2, 796.5, 0, 1), L = 11.65, YE = 9.25;
    for (const u of [0.45, 4.0, 7.65, 11.2]) { H.fcyl(TR, C.white, F, u, 0.35, 0.3, 0.35, YE - 0.55, 10); H.fbx(TR, C.white, F, u - 0.38, u + 0.38, 0.17, 0.35, -0.03, 0.73); H.fbx(TR, C.white, F, u - 0.38, u + 0.38, YE - 0.6, YE - 0.4, -0.03, 0.73); const p = F.P(u, 0, 0.35); kit.collideCircle(p[0], p[2], 0.32, YE); }
    H.fbx(TR, C.white, F, -0.05, L + 0.05, YE - 0.4, YE + 0.1, -0.05, 3.0);
    H.letters(MT, '#2f3336', F, 'SIGMA NU', L / 2, YE - 0.3, 0.32, -0.05, 0.03);
    H.hq(TR, C.whiteS, F, 0, L, YE - 0.4, -0.05, 3.0, -1);
    H.slab(TR, C.conc, F, -0.4, L + 0.4, 0, 0.17, -1.0, 3.0);
    Q.walkAB([468, 797.6], [468, 803], 2.4);
    Q.shrubRow(H.frame(454.8, 796.7, 0, 1), 1.2, 6.2, 1.0, 1.7, 0.9); Q.shrubRow(H.frame(473.9, 796.4, 0, 1), 1.2, 6.2, 1.0, 1.7, 0.9);
  });
  safe('Koinonia', () => {
    const ring = fp('w905651138'); if (!ring) return;
    brickBlock(ring, { floors: [0, 3.3], top: 6.6, brick: '#8a4a34', ww: 1.1, bay: 2.8, bands: false, heads: true, muntins: true, frame: C.white, noRoof: false, noCope: true, doors: [[-631.3, -80.2, 0]], seed: 131, shrubs: false, doorStyle: 'classic' });
    H.gable(-642.8, -610.1, -92.8, -80.4, 6.6, 0.62, true, C.slate, '#8a4a34', C.lime, 0.4);
    Q.dormers(-642.8, -610.1, -92.8, -80.4, 6.6, 0.62, true, { margin: 3.2, step: 4.2, only: 'S' });
    Q.chimney(-640, -86.6, 6.0, 11.6, 1.2, 0.8, '#8a4a34');
    // a front porch on white posts along the south (street) face; frame faces south, u runs east from x -637.7
    {
      const Fp = H.frame(-637.7, -80.3, 0, 1), W = 10.5, du = 6.4;
      for (const u of [0.3, 3.6, 6.9, 10.2]) { H.fbx(TR, C.white, Fp, u - 0.12, u + 0.12, 0.45, 3.0, -2.4, -2.16); const p = Fp.P(u, 0, -2.28); kit.collideCircle(p[0], p[2], 0.18, 3); }
      H.fbx(TR, '#bdb7ab', Fp, 0, W, 0, 0.45, -2.5, 0); { const p = Fp.P(W / 2, 0, -1.25); kit.collideBox(p[0], p[2], W, 2.5, 0, 0.45); }
      H.fbx(TR, C.white, Fp, -0.1, W + 0.1, 3.0, 3.3, -2.55, 0);
      H.quad(RF, C.slate, Fp.P(-0.2, 3.3, -2.7), Fp.P(W + 0.2, 3.3, -2.7), Fp.P(W + 0.2, 3.9, 0), Fp.P(-0.2, 3.9, 0), [0, 1, 1]);
      for (let u = 0.45; u < W - 0.1; u += 0.28) if (Math.abs(u - du) > 0.95) H.fbx(MT, C.white, Fp, u - 0.03, u + 0.03, 0.45, 1.3, -2.36, -2.3);
      H.fbx(MT, C.white, Fp, 0.3, du - 0.95, 1.3, 1.38, -2.4, -2.26); H.fbx(MT, C.white, Fp, du + 0.95, 10.2, 1.3, 1.38, -2.4, -2.26);
      H.slab(TR, C.conc, Fp, du - 0.85, du + 0.85, 0, 0.22, -3.1, -2.5);
    }
    Q.walkAB([-631.3, -77.2], [-631.3, -70], 2.0);
  });

  // ================================================================ IRWIN ACADEMIC SERVICES CENTER (Tudor revival)
  safe('Irwin', () => {
    const ring = fp('w229692444'); if (!ring) return;
    const BUF = '#ae9d80', STU = '#e9e3d2', TIM = '#74706a', SH = '#4c4b49', Y1 = 3.6, YE = 6.6;
    const archH = (u, w = 2.0) => ({ pts: Q.archPts(u, w, 0.0, 2.0, 'pointed', 0.8, 8), D: 0.55, g: '#26323a', rc: '#c9b897', rM: TR });
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e; if (L < 0.8) continue;
      const P0 = F.P(L / 2, 0, 0), south = F.n[2] > 0.9, loggia = south && Math.abs(P0[2] - 185.65) < 0.3 && L > 10;
      // ground floor: buff brick (the loggia's pointed arches on the recessed south front)
      const gh = [];
      if (loggia) { for (let i = 0; i < 4; i++) gh.push(archH(1.9 + i * (L - 3.8) / 3)); }
      else if (L > 3) { const n = Math.max(1, Math.floor((L - 1) / 2.8)); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; gh.push({ pts: [[u - 0.55, 0.9], [u + 0.55, 0.9], [u + 0.55, 2.7], [u - 0.55, 2.7]], D: 0.2, g: C.glass, rc: '#c9b897', rM: TR, w: [u - 0.55, u + 0.55, 0.9, 2.7] }); } }
      Q.pwall(BR, BUF, F, 0, L, 0, Y1, gh);
      for (const h of gh) if (h.w) { H.sash(MT, C.white, F, { u0: h.w[0], u1: h.w[1], y0: h.w[2], y1: h.w[3] }, 0.17, 0.06, [(h.w[0] + h.w[1]) / 2], [h.w[2] + 1.2], 0.04); H.slab(TR, '#c9b897', F, h.w[0] - 0.08, h.w[1] + 0.08, 0.78, 0.9, -0.05, 0.1); }
      if (loggia) for (const h of gh) { const u = (h.pts[0][0] + h.pts[1][0]) / 2; H.fbx(MT, C.white, F, u - 0.95, u + 0.95, 0.95, 1.0, -0.05, 0.05); for (let k = -3; k <= 3; k++) H.fbx(MT, C.white, F, u + k * 0.28 - 0.02, u + k * 0.28 + 0.02, 0, 0.95, -0.03, 0.03); }
      H.slab(TR, '#c9b897', F, 0, L, 0, 0.45, -0.04, 0);
      // upper storey: jettied half-timber on the south fronts, buff brick elsewhere
      const uh = []; if (L > 3) { const n = Math.max(1, Math.floor((L - 0.8) / 3.0)); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; uh.push({ u0: u - 0.75, u1: u + 0.75, y0: 4.35, y1: 5.85, D: 0.12, rc: C.white, rM: MT, g: C.glass }); } }
      if (south) {
        const J = -0.3;
        H.wall(TR, STU, F, 0, L, Y1, YE, J, uh);
        H.hq(TR, '#d9d3c3', F, 0, L, Y1, J, 0, -1);
        for (const h of uh) H.sash(MT, C.white, F, h, J + 0.1, 0.06, [(h.u0 + h.u1) / 2], [h.y0 + 0.55], 0.04);
        for (const y of [Y1, 4.25, 5.95, YE - 0.12]) H.fbx(TR, TIM, F, 0, L, y, y + 0.12, J - 0.05, J);
        for (let u = 0.06; u < L; u += 0.65) if (uh.every(h => u < h.u0 - 0.1 || u > h.u1 + 0.1)) H.fbx(TR, TIM, F, u - 0.07, u + 0.07, Y1, YE, J - 0.05, J);
        for (const s of [0, L]) H.fbx(TR, TIM, F, s - 0.08, s + 0.08, Y1, YE, J - 0.06, J);
        H.fbx(TR, TIM, F, 0, L, Y1 - 0.2, Y1, J - 0.02, 0);
      } else {
        H.wall(BR, BUF, F, 0, L, Y1, YE, 0, uh.map(h => ({ ...h, rc: '#c9b897', rM: TR })));
        for (const h of uh) H.sash(MT, C.white, F, h, 0.1, 0.06, [(h.u0 + h.u1) / 2], [h.y0 + 0.55], 0.04);
      }
    }
    H.ext(RF, '#56595b', kit.offset(ring, -0.15), YE - 0.45, YE + 0.02);
    // steep roofs: the half-timbered front gable on the west wing, a hip over the main block, a brick gable on its corner
    const yW = H.gable(-519.85, -509.5, 172.8, 187.2, YE, 1.25, false, SH, STU, '#d7d2c7', 0.45, TR);
    H.gable(-516.5, -509.5, 163.5, 173.4, YE, 1.25, false, SH, BUF, '#d7d2c7', 0.45);
    H.hip(RF, SH, -509.5, -489.6, 163.4, 185.6, YE, 6.2, 0.45, '#d7d2c7', '#cfc9bd');
    H.gable(-495.85, -489.55, 178, 189.5, YE, 1.3, false, SH, BUF, '#d7d2c7', 0.45);
    // timbers and windows in the west gable (studs, an arched brace pair, a pair of casements)
    {
      const F = H.frame(-519.85, 187.2, 0, 1), L = 10.35, m = L / 2, rise = yW - YE;
      H.fbx(TR, TIM, F, 0, L, YE - 0.1, YE + 0.05, -0.06, 0);
      const ry = (u) => YE + rise * (1 - Math.abs(u - m) / m);
      for (const u of [1.3, 2.6, L - 2.6, L - 1.3]) H.fbx(TR, TIM, F, u - 0.07, u + 0.07, YE, ry(u) - 0.15, -0.06, 0);
      const arc = (s) => { const pts = []; for (let i = 0; i <= 4; i++) { const t = i / 4, a = t * Math.PI / 2; pts.push([m + s * (m - 0.6) * Math.cos(a), YE + (rise * 0.72) * Math.sin(a)]); } return pts; };
      for (const s of [-1, 1]) { const p = arc(s); for (let i = 0; i < 4; i++) H.beam(TR, TIM, F.P(p[i][0], p[i][1], -0.05), F.P(p[i + 1][0], p[i + 1][1], -0.05), 0.16, 0.08, F.n); }
      const h = { u0: m - 1.25, u1: m + 1.25, y0: YE + 0.7, y1: YE + 2.1 };
      H.fq(GL, C.glass, F, h.u0, h.u1, h.y0, h.y1, -0.02); H.sash(MT, C.white, F, h, -0.03, 0.07, [m - 0.62, m, m + 0.62], [h.y0 + 0.5], 0.04);
    }
    Q.chimney(-503.5, 169.5, YE - 0.5, 14.4, 1.4, 1.0, BUF); Q.chimney(-499, 180, YE - 0.5, 13.6, 1.2, 1.0, BUF);
    // navy awning over the west terrace
    {
      const F = H.frame(-519.85, 174, -1, 0);    // west face, u runs south
      H.quad(MT, '#22305a', F.P(0.5, 3.3, 0), F.P(10.5, 3.3, 0), F.P(10.5, 2.5, -2.6), F.P(0.5, 2.5, -2.6), [-1, 1.4, 0]);
      H.fbx(MT, '#22305a', F, 0.5, 10.5, 2.15, 2.5, -2.62, -2.58);
      for (let u = 0.6; u < 10.5; u += 0.32) H.fbx(MT, C.white, F, u - 0.025, u + 0.025, 0, 0.95, -2.5, -2.45);
      H.fbx(MT, C.white, F, 0.5, 10.5, 0.92, 1.0, -2.52, -2.43);
      H.hq(TR, '#a76655', F, 0.3, 10.7, 0.05, -2.7, 0, 1);
      const p = F.P(5.5, 0, -2.48); kit.collideBox(p[0], p[2], 0.2, 10, 0, 1.0);
    }
    // the sign wall and brick paving toward Armory Avenue
    {
      const F = H.frame(-510.5, 197.0, 0, 1), L = 13;
      H.fbx(TR, '#d1ccbf', F, 0, L, 0, 1.25, 0, 0.55); H.fbx(TR, '#c3bdaf', F, -0.1, L + 0.1, 1.25, 1.38, -0.06, 0.61);
      H.fbx(TR, '#e2ded3', F, 1.0, L - 1.0, 0.25, 1.05, -0.02, 0);
      H.letters(MT, '#5b6066', F, 'IRWIN ACADEMIC SERVICES', L / 2, 0.5, 0.36, -0.02, 0.03);
      kit.collideBox(-504, 197.28, 13.2, 0.6, 0, 1.3);
      H.hpave(TR, '#9c5d4b', -512, -495.5, 197.6, 201.5, 0.04);
      for (let x = -511.5; x < -495.5; x += 1.5) kit.shrub(x + 0.7, 0, 196.1, 0.8, 1.0, [0.8, 0.95, 0.8]);
    }
    Q.walkAB([-502.7, 186.0], [-502.7, 196.5], 2.6);
    kit.tree(-486, 194, 0, 7, 'orn');
  });

  // ================================================================ POLICE TRAINING INSTITUTE
  safe('PTI', () => {
    const ring = fp('w275865025'); if (!ring) return;
    brickBlock(ring, { floors: [0, 4.0], top: 8.4, brick: '#7c3d2d', ww: 1.6, bay: 3.2, doors: [[-515.8, 102.3, 6], [-499, 92.3, 4]], rtus: [[-490, 104, 2.6, 2.2]], seed: 141 });
    H.bx(MT, '#2b2e31', -517.9, -517.7, 0, 6.5, 97.6, 97.8); H.bx(MT, '#2b2e31', -518.0, -517.6, 6.5, 6.6, 97.5, 97.9);   // flagpole
  });

  // ================================================================ COLONEL WOLFE SCHOOL (1905)
  safe('Wolfe', () => {
    const ring = fp('w523946030'); if (!ring) return;
    const top = 10.6;
    H.hall(ring, { floors: [0, 1.6, 6.0], top, base: 1.6, gSill: 0.3, brick: '#86402c', heads: true, muntins: false, ww: 1.5, bay: 2.7, head: 0.45, sill: 1.0,
      pairEvery: 0, noRoof: true, noCope: true, C: { stone: '#d3c7ad', frame: C.white, sill: '#d3c7ad' }, doors: [[-508.5, -438.7]], doorStyle: 'classic', seed: 151 });
    Q.band(TR, '#d3c7ad', ring, 5.85, 6.15, 0.05);
    Q.band(TR, '#d3c7ad', ring, top - 0.7, top + 0.15, 0.3);
    H.ext(RF, '#55595c', kit.offset(ring, -0.2), top - 0.5, top + 0.02);
    H.hip(RF, '#596064', -522.1, -494.4, -438.8, -416.7, top + 0.1, 5.6, 0.55, '#e4e0d6', '#cdc8bd');
    // the entrance pavilion's pediment and name
    const e = Q.edgeAt(ring, -508.5, -438.7);
    Q.pediment(e.F, e.u, 8.4, top + 0.1, 0.5, 0.5, { oculus: false });
    H.letters(MT, '#5a4a3a', e.F, 'COLONEL WOLFE SCHOOL', e.u, top - 0.6, 0.3, -0.31, 0.02);
    Q.chimney(-498, -428, top, top + 6.5, 1.3, 0.9, '#86402c');
    Q.walkAB([e.F.P(e.u, 0, 0)[0], e.F.P(e.u, 0, 0)[2]], [e.F.P(e.u, 0, -10)[0], e.F.P(e.u, 0, -10)[2]], 2.6);
    Q.shrubRow(e.F, 1.6, e.u - 3.2, 1.0, 1.9, 0.9); Q.shrubRow(e.F, e.u + 3.2, e.L - 1.6, 1.0, 1.9, 0.9);
  });

  // ================================================================ BIELFELDT ATHLETIC ADMINISTRATION BUILDING
  safe('Bielfeldt', () => {
    const ring = fp('w138048550'); if (!ring) return;
    const top = 13.4;
    brickBlock(ring, { floors: [0, 4.4, 8.6], top, brick: '#7e3b2b', ww: 2.0, bay: 4.0,
      glass: [[-436.5, -421.5, 1198.5, 1206.2, 0.8, 13.0], [-443.5, -434.3, 1219.4, 1226.7, 0.6, 12.8], [-416, -401.5, 1204, 1211.6, 3.4, 13.0]],
      doors: [[-442.4, 1223.05, 6], [-408.35, 1208.5, 8]], rtus: [[-420, 1240, 3.2, 2.6], [-410, 1255, 3.2, 2.6], [-427, 1262, 2.6, 2]], seed: 161,
      trees: [[-398, 1200, 7, 'orn'], [-448, 1212, 7, 'orn'], [-448, 1236, 7, 'orn']] });
    for (const e of H.ringFrames(ring)) for (const y of [4.4, 8.6]) if (e.L > 6) H.slab(TR, C.lime, e.F, 0.9, e.L - 0.9, y + 0.55, y + 0.78, -0.05, 0);
    // a glass drum and cone over the rounded corner
    H.cyl(GL, '#2b3a44', 3.6, 3.6, 2.2, -428.6, top + 0.1, 1206.0, 14);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; H.bx(MT, '#d9dad6', -428.6 + Math.cos(a) * 3.62 - 0.05, -428.6 + Math.cos(a) * 3.62 + 0.05, top + 0.1, top + 2.3, 1206 + Math.sin(a) * 3.62 - 0.05, 1206 + Math.sin(a) * 3.62 + 0.05); }
    H.cyl(RF, '#8e9498', 0.25, 4.3, 1.9, -428.6, top + 2.3, 1206.0, 14);
    // name over the north-east entrance
    const e = Q.edgeAt(ring, -408.35, 1208.5);
    H.slab(MT, '#e7e6e1', e.F, e.u - 3.4, e.u + 3.4, 3.15, 3.5, -2.6, 0); H.fbx(MT, '#c4c5c1', e.F, e.u - 3.4, e.u + 3.4, 3.1, 3.15, -2.6, 0);
    H.letters(MT, '#13294b', e.F, 'BIELFELDT ATHLETIC ADMINISTRATION', e.u, 3.7, 0.3, -0.25, 0.03);
  });

  // ================================================================ STEVEN S. WYMER HALL
  safe('Wymer', () => {
    const ring = fp('w1264844582'); if (!ring) return;
    const top = 18.2, FL = [0, 4.8, 9.2, 13.6], WB = '#7d3a2c', LS = '#d8cfbb', MTL = '#454a50', SPN = '#2d3236', GLW = '#22303a';
    const brickStrips = (F, L, y0, y1) => {
      const n = Math.max(1, Math.floor((L - 0.8) / 3.0)), st = L / n, holes = [];
      if (L > 2.4) for (let i = 0; i < n; i++) { const u = st * (i + 0.5); holes.push({ u0: u - 0.75, u1: u + 0.75, y0: Math.max(y0 + 0.5, 0.6), y1: y1 - 0.8, D: 0.24, g: GLW, rc: '#5d3024' }); }
      H.wall(BR, WB, F, 0, L, y0, y1, 0, holes);
      for (const h of holes) {
        for (const yf of FL) if (yf > h.y0 + 0.5 && yf < h.y1) H.fq(MT, SPN, F, h.u0, h.u1, yf - 0.55, yf + 0.45, 0.22);
        H.fq(MT, SPN, F, h.u0 - 0.0, h.u0 + 0.06, h.y0, h.y1, 0.21); H.fq(MT, SPN, F, h.u1 - 0.06, h.u1, h.y0, h.y1, 0.21);
      }
      H.slab(MT, '#3d4247', F, -0.04, L + 0.04, y1, y1 + 0.3, -0.06, 0.3);
    };
    const lime = (F, L, u0, u1, y0, y1) => {
      const holes = []; for (let u = u0 + 1.2; u + 2.6 < u1 - 0.6; u += 4.2) for (const [a, b] of [[0.7, 3.9], [5.3, 8.6]]) if (b <= y1) holes.push({ u0: u, u1: u + 2.6, y0: a, y1: b, D: 0.3, g: GLW, rc: '#c9c0ac', rM: TR });
      H.wall(TR, LS, F, u0, u1, y0, y1, 0, holes);
      for (const h of holes) H.sash(MT, '#3a3f44', F, h, 0.27, 0.06, [(h.u0 + h.u1) / 2], [], 0.05);
      for (let y = y0 + 0.8; y < y1 - 0.1; y += 0.8) for (const [a, b] of (() => { const cut = holes.filter(h => h.y0 < y && h.y1 > y).map(h => [h.u0, h.u1]).sort((p, q) => p[0] - q[0]); const out = []; let c = u0; for (const [p, q] of cut) { if (p > c) out.push([c, p]); c = q; } if (c < u1) out.push([c, u1]); return out; })()) H.fq(TR, '#c6bda9', F, a, b, y - 0.025, y + 0.025, -0.01);
    };
    const metal = (F, L, y0, y1) => {
      const holes = []; const n = Math.max(1, Math.floor(L / 3.6)); for (let i = 0; i < n; i++) { const u = L * (i + 0.5) / n; for (const yf of [9.2, 13.6]) holes.push({ u0: u - 0.8, u1: u + 0.8, y0: yf + 1.0, y1: yf + 3.3, D: 0.18, g: GLW, rc: '#30353a' }); }
      H.wall(MT, MTL, F, 0, L, y0, y1, 0, holes);
      for (let u = 0.25; u < L; u += 0.5) if (holes.every(h => u < h.u0 - 0.05 || u > h.u1 + 0.05)) H.fq(MT, '#3a3f45', F, u - 0.035, u + 0.035, y0 + 0.05, y1 - 0.05, -0.02);
      H.slab(MT, '#393e43', F, -0.04, L + 0.04, y1, y1 + 0.3, -0.06, 0.3);
    };
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e, a = e.a, b = e.b, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (mx > -392.5) { brickStrips(F, L, 0, top); continue; }
      if (Math.abs(mz - 393.95) < 0.3) {
        // the north front: a full-height glass atrium at the east end, limestone with the college's name to the west
        const UA = 11;
        H.fq(GL, '#3a5566', F, 0, UA, 0, 14.0, 0.15);
        for (let u = 0; u <= UA + 0.01; u += UA / 6) H.fbx(MT, SPN, F, Math.max(0, u - 0.06), Math.min(UA, u + 0.06), 0, 14.0, -0.05, 0.15);
        for (const y of [0.05, 2.9, 4.8, 9.2, 13.6, 13.95]) H.fbx(MT, SPN, F, 0, UA, y - 0.06, y + 0.06, -0.05, 0.15);
        H.fbx(MT, SPN, F, 3.5, 7.5, 0, 2.8, 0.05, 0.12); H.fq(GL, '#2a3c47', F, 3.6, 7.4, 0.05, 2.7, 0.04);
        H.slab(MT, '#23272b', F, 2.6, 8.4, 3.2, 3.85, -3.2, 0);
        H.letters(MT, '#e9e8e3', F, 'STEVEN S. WYMER HALL', 5.5, 3.33, 0.36, -3.2, 0.02);
        H.fbx(MT, SPN, F, 0, UA, 14.0, top, -0.02, 0.02);
        lime(F, L, UA, L, 0, 9.6);
        H.letters(MT, '#6d6858', F, 'GIES COLLEGE OF BUSINESS', UA + (L - UA) / 2, 4.3, 0.42, -0.01, 0.02);
        brickStrips(F, L, 9.6, top);
        continue;
      }
      lime(F, L, 0, L, 0, 9.2);
      H.slab(TR, '#cdc4b0', F, -0.05, L + 0.05, 9.2, 9.5, -0.08, 0);
      metal(F, L, 9.5, top);
    }
    H.ext(RF, '#6a6d70', kit.offset(ring, -0.15), top - 0.5, top + 0.08);
    H.hpave(TR, '#5f7d45', -388.5, -376, 386, 440, top + 0.12);
    H.bx(MT, '#3f444a', -408, -396, top + 0.08, top + 4.6, 405, 448);
    for (let x = -407.5; x < -396; x += 0.6) H.fq(MT, '#363b40', H.frame(x - 0.03, 448, 0, 1), 0, 0.06, top + 0.1, top + 4.5, -0.02);
    // entry plaza and planting
    H.hpave(TR, '#d6d2c8', -405, -388, 386.5, 393.9, 0.04);
    for (const [x, z] of [[-412, 389], [-408.5, 389]]) kit.shrub(x, 0, z, 1.0, 1.6, [0.85, 0.98, 0.8]);
    kit.tree(-411, 384, 0, 7.5, 'maple'); kit.tree(-382, 376, 0, 7, 'orn');
  });

  // ================================================================ BROMLEY HALL (14 storeys, 1967)
  safe('Bromley', () => {
    const ring = fp('w229945784'); if (!ring) return;
    const BB = '#8a5641', PC = '#d6d0c4', PT = 8.6;
    brickBlock(ring, { floors: [0, 4.4], top: PT, brick: BB, ww: 2.4, gw: 1.0, bay: 3.4, bands: false, stone: PC, frame: '#3b3f42',
      glass: [[-682, -679, 36, 64, 0.4, 4.1]], doors: [[-680.55, 50, 8], [-660, -4.95, 0]], seed: 171, trees: [[-688, 32, 8, 'maple'], [-688, 66, 8, 'maple']] });
    const [x0, x1, z0, z1] = [-668.5, -647.5, 4, 64], YT = 45.8, R = H.rectFrames(x0, x1, z0, z1), nF = 12, fh = (YT - PT) / nF;
    for (const k of ['N', 'S', 'E', 'W']) {
      const [F, L] = R[k], long = k === 'E' || k === 'W', holes = [];
      if (long) { const n = Math.floor(L / 3.7), st = L / n; for (let f = 0; f < nF; f++) for (let i = 0; i < n; i++) { const u = st * (i + 0.5), y = PT + f * fh; holes.push({ u0: u - 0.95, u1: u + 0.95, y0: y + 0.95, y1: y + 2.45, D: 0.18, g: C.glass, rc: PC, rM: TR }); } }
      else for (let f = 0; f < nF; f++) { const y = PT + f * fh; holes.push({ u0: L / 2 - 0.5, u1: L / 2 + 0.5, y0: y + 0.6, y1: y + 2.6, D: 0.18, g: C.glass, rc: PC, rM: TR }); }
      H.wall(BR, BB, F, 0, L, PT, YT, 0, holes);
      for (const h of holes) H.fq(MT, '#4a4f53', F, (h.u0 + h.u1) / 2 - 0.04, (h.u0 + h.u1) / 2 + 0.04, h.y0, h.y1, 0.16);
      if (long) for (let f = 0; f < nF; f++) { const y = PT + f * fh + 0.95; H.slab(TR, PC, F, 0, L, y - 0.2, y, -0.06, 0); }
      for (const s of [0, L]) H.slab(TR, PC, F, s === 0 ? 0 : L - 0.7, s === 0 ? 0.7 : L, PT, YT, -0.08, 0);
      H.slab(TR, PC, F, -0.1, L + 0.1, YT, YT + 1.2, -0.12, 0);
      if (long) for (let i = 0; i < 18; i++) { const hh = holes[Math.floor(rnd() * holes.length)]; if (!hh || hh.y0 < PT + 1) continue; const ua = (hh.u0 + hh.u1) / 2; H.fbx(MT, '#dcdcd6', F, ua - 0.33, ua + 0.33, hh.y0 + 0.02, hh.y0 + 0.45, -0.25, hh.D); }
    }
    H.ext(RF, '#6d7072', H.rr(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2), YT + 0.4, YT + 0.9);
    H.bx(MT, '#a6aaac', -664, -652, YT + 0.9, YT + 5.4, 26, 42); H.bx(MT, '#8e9294', -664.2, -651.8, YT + 5.4, YT + 5.6, 25.8, 42.2);
    for (let x = -663.5; x < -652; x += 0.8) H.fq(MT, '#93979a', H.frame(x - 0.04, 42, 0, 1), 0, 0.08, YT + 0.9, YT + 5.4, -0.02);
  });

  // ================================================================ E15 PARKING STRUCTURE
  safe('E15', () => {
    const ring = fp('w1168776675'); if (!ring) return;
    const PCN = '#d2ccbf', DECKS = [3.3, 6.6, 9.9, 13.2], TOP = 14.3;
    H.ext(MT, '#34373a', kit.offset(ring, -1.3), 0, 13.1);     // the dark depths of the decks seen through the openings
    for (const e of H.ringFrames(ring)) {
      const { F, L } = e; if (L < 1) continue;
      const P0 = F.P(L / 2, 0, 0), north = F.n[2] < -0.9 && Math.abs(P0[2] - 766) < 2;
      // ground spandrel (gap for the entrance on the north face) and the deck spandrels
      if (north) { const g0 = L * 0.5 - 3.6, g1 = L * 0.5 + 3.6; H.slab(TR, PCN, F, 0, g0, 0, 1.05, -0.02, 0.3); H.slab(TR, PCN, F, g1, L, 0, 1.05, -0.02, 0.3); H.hq(TR, '#55595b', F, g0, g1, 0.05, -5, 1.2, 1);
        H.fbx(MT, '#d9b13c', F, g0 + 0.4, g0 + 3.4, 0.95, 1.05, -1.6, -1.5); H.fbx(MT, '#2b2e31', F, g0 + 0.2, g0 + 0.5, 0, 1.1, -1.7, -1.4);
        H.fbx(MT, '#1f3f74', F, g0 - 0.2, g1 + 0.2, 2.5, 3.2, -0.4, -0.05); Q.text(MT, '#ffffff', F, 'PARKING  E15', L * 0.5, 2.62, 0.42, -0.4, 0.02); }
      else H.slab(TR, PCN, F, 0, L, 0, 1.05, -0.02, 0.3);
      for (const y of DECKS) H.slab(TR, PCN, F, -0.03, L + 0.03, y - 0.3, y + (y === 13.2 ? 1.1 : 1.05), -0.06, 0.3);
      H.fq(MT, '#4a4e51', F, 0, L, 0, 13.1, 0.6);
      const n = Math.max(1, Math.round(L / 9)), st = L / n;
      for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.3, Math.max(0.3, st * i)); H.fbx(TR, '#c9c3b6', F, u - 0.3, u + 0.3, 0, TOP, 0.05, 0.65); }
    }
    H.ext(TR, '#5a5d5f', kit.offset(ring, -0.06), 13.0, 13.25);
    // roof deck: stall stripes, light poles, a few parked cars
    for (let x = -500; x < -418; x += 2.7) for (const [za, zb] of [[768, 773.5], [793, 798.5]]) H.hpave(MT, '#e8e6df', x - 0.06, x + 0.06, za, zb, 13.27);
    for (const x of [-490, -470, -450, -430]) { H.cyl(MT, '#8d9294', 0.12, 0.12, 8, x, 13.25, 783.3, 6); H.bx(MT, '#5a5f62', x - 0.9, x + 0.9, 21.2, 21.45, 783.0, 783.6); }
    const carC = ['#b22f2a', '#e6e6e2', '#22252a', '#5f7f9f', '#9aa0a5', '#1f3f74', '#c9b48a'];
    for (let i = 0; i < 11; i++) { const row = i % 2, x = -497 + Math.floor(rnd() * 29) * 2.7, z = row ? 795.8 : 770.8, c = carC[Math.floor(rnd() * carC.length)]; H.bx(MT, c, x - 0.9, x + 0.9, 13.45, 14.25, z - 2.2, z + 2.2); H.bx(GL, '#2a3036', x - 0.8, x + 0.8, 14.25, 14.75, z - 1.1, z + 1.0); H.bx(MT, c, x - 0.82, x + 0.82, 14.73, 14.8, z - 1.05, z + 0.95); }
    // stair and elevator towers on three corners: precast frames round glass
    for (const [tx0, tx1, tz0, tz1, th] of [[-420.0, -411.75, 795.4, 803.55, 17.6], [-504.3, -497.65, 796.8, 804.3, 17.6], [-414.2, -411.95, 765.65, 772.65, 16.0]]) {
      for (const k of ['N', 'S', 'E', 'W']) { const [F, L] = H.rectFrames(tx0, tx1, tz0, tz1)[k]; const hs = [{ u0: 0.45, u1: L - 0.45, y0: 0.4, y1: th - 1.4, D: 0.12, g: '#33464f', rc: PCN, rM: TR }];
        H.wall(TR, PCN, F, 0, L, 0, th, -0.08, hs); for (let y = 3.3; y < th - 1.4; y += 3.3) H.fbx(MT, '#d9d7d0', F, 0.45, L - 0.45, y - 0.05, y + 0.05, 0.0, 0.05); H.slab(TR, '#bfb9ac', F, -0.15, L + 0.15, th, th + 0.3, -0.25, 0.3); }
      H.ext(RF, '#6d7072', H.rr(tx0, tx1, tz0, tz1), th - 0.3, th + 0.05);
    }
  });

  const group = H.finish({ roofKind: 6 });
  const ghTris = Q.finishGH(group);
  group.userData.tris = (group.userData.tris || 0) + ghTris;
  return { object: group };
}
