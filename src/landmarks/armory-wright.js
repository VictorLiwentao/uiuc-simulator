// Armory Avenue between Fourth and Sixth Streets, modelled from photos (Wikimedia Commons, the Newman Center) and a
// satellite view, fitted to the OSM outlines:
//  - St. John's Catholic Chapel (1926-28): Classical Revival red brick with heavy limestone quoins; the Armory Avenue
//    (south) front has four giant limestone pilasters under a full entablature and a brick pediment edged in stone
//    with an oculus and a stone cross, three round-arched doorways in limestone surrounds up broad steps; tall
//    round-arched windows along Sixth Street; a grey slate gable roof; at the rear a square brick tower with clock
//    faces and a stone balustrade under an octagonal green copper louvred lantern.
//  - Newman Hall: the residence round it, four storeys of red brick with limestone quoins and white-trimmed windows,
//    slate hipped roofs with white dormers on the older wings, and flat-roofed brick blocks on the north.
//  - Ice Arena (Holabird & Root, 1931): a red brick hall under a low gable roof, its Armory Avenue end a stepped
//    brick front with stone coping, tall window openings and "ICE ARENA" lettering, the lobby wing to the west.
//  - Illini Union Bookstore (Wright and Daniel): see bookstore() below.
import { raisedStrip } from '../surface.js';
import { makeFacadeKit } from './facade-kit.js';

export const meta = {
  name: 'Armory Avenue and Wright Street (St. John\'s Chapel and Newman Hall, Ice Arena, Illini Union Bookstore)',
  osm: ['w260125649', 'w138183442', 'w138183417', 'w138183450'],
  flyover: { r: 80, h: 32, y: 10, a0: 3.6, center: [-236, 150] },
};

export function* build(kit) {
  const F = makeFacadeKit(kit);
  const { P } = F;
  chapel(F, P);
  yield;
  yield* newman(F, P);
  yield;
  iceArena(F, P);
  bookstore(F, P);
  return { object: yield* F.finishSteps() };
}

// ================================================================================== St. John's Chapel
function chapel(F, P) {
  F.site(-242, 175, 0.013);
  const BR = P('brick', '#8a3a2b'), LS = P('stone', '#e0d6c2'), LSd = P('stone', '#cbc0aa'), SL = P('roof', '#575c62');
  const CU = P('stone', '#6f9c8a'), CUd = P('stone', '#5b8676'), DK = P('stone', '#2a2d30'), WT = P('stone', '#f1efe9');
  const X0 = -9.7, X1 = 9.9, Z0 = -14.85, Z1 = 15.9, E = 10.6, BASE = 1.2;
  const quoins = (fr, u, y0, y1) => { for (let y = y0, k = 0; y < y1 - 0.2; y += 0.62, k++) F.fbox(LS, fr, u - (k % 2 ? 0.55 : 0.36), u + (k % 2 ? 0.55 : 0.36), y, y + 0.54, -0.07, 0.02); };
  const cornice = (fr, L) => { F.fbox(LS, fr, -0.2, L + 0.2, E - 1.0, E - 0.45, -0.08, 0.02); F.fbox(LS, fr, -0.35, L + 0.35, E - 0.45, E, -0.45, 0.02); for (let u = 0.2; u < L; u += 0.45) F.fbox(LS, fr, u - 0.08, u + 0.08, E - 0.6, E - 0.45, -0.22, 0); };
  // long sides: tall round-arched windows (seven bays) between quoined corners
  for (const [fr, L] of [[F.frame(X0, Z0, -1, 0), Z1 - Z0], [F.frame(X1, Z1, 1, 0), Z1 - Z0]]) {
    const holes = [];
    for (let k = 0; k < 7; k++) { const u = 2.0 + k * (L - 4.0) / 6; F.win(holes, fr, u, 2.6, 7.2, 1.7, { trim: LS, frameP: WT, arch: true, sashOpt: { cols: 3, rows: 5, meet: false } }); F.archBand(LS, fr, u, 7.2, 0.85, 1.08, 0.05, 8); F.fbox(LS, fr, u - 0.15, u + 0.15, 7.95, 8.4, -0.08, 0.02); }
    for (let k = 0; k < 7; k++) { const u = 2.0 + k * (L - 4.0) / 6; F.win(holes, fr, u, 0.35, 0.95, 1.2, { trim: LS, frameP: WT, sill: false, sashOpt: { cols: 2, rows: 1 } }); }
    F.wall(BR, fr, 0, L, 0, E, holes);
    F.fbox(LS, fr, -0.05, L + 0.05, BASE - 0.1, BASE + 0.1, -0.1, 0.02);
    quoins(fr, 0.55, BASE, E - 1.0); quoins(fr, L - 0.55, BASE, E - 1.0);
    cornice(fr, L);
  }
  // the Armory Avenue front: portico wall projecting 4 m with pilasters, entablature and pediment
  {
    const PX0 = -5.16, PX1 = 5.39, PZ = 19.85;
    // side bays of the main front (behind the projection)
    for (const [u0, u1] of [[0, PX0 - X0], [PX1 - X0, X1 - X0]]) {
      const fr = F.frame(X0, Z1, 0, 1);
      F.wall(BR, fr, u0, u1, 0, E); quoins(fr, u0 < 1 ? 0.55 : u1 - 0.55, BASE, E - 1.0);
      F.fbox(LS, fr, u0, u1, E - 1.0, E, -0.3, 0.02);
    }
    for (const [fr, L] of [[F.frame(PX0, Z1, -1, 0), PZ - Z1], [F.frame(PX1, PZ, 1, 0), PZ - Z1]]) { F.wall(BR, fr, 0, L, 0, E); quoins(fr, L - 0.5, BASE, E - 1.0); }
    const fr = F.frame(PX0, PZ, 0, 1), L = PX1 - PX0, uc = L / 2;
    const holes = [];
    for (const du of [-2.9, 0, 2.9]) {
      holes.push({ u: uc + du, w: 1.35, y0: BASE + 0.05, y1: BASE + 2.2, arch: true, noGlass: true });
      F.win(holes, fr, uc + du, 5.6, 7.6, 1.1, { trim: LS, frameP: WT, sashOpt: { cols: 2, rows: 3 } });
    }
    F.wall(BR, fr, 0, L, 0, E, holes);
    for (const du of [-2.9, 0, 2.9]) {
      const u = uc + du;
      F.door(fr, u, 0.3, { w: 1.36, h: 2.2, y0: BASE + 0.05, leaf: 2.1, wood: true, frameP: P('stone', '#4a352a'), leafP: P('stone', '#5d4231'), pullP: P('stone', '#b08d4a') });
      F.fpoly(F.GL, fr, Array.from({ length: 9 }, (_, i) => [u + Math.cos(i / 8 * Math.PI) * 0.62, BASE + 2.2 + Math.sin(i / 8 * Math.PI) * 0.62]), 0.28);
      F.archBand(LS, fr, u, BASE + 2.2, 0.68, 1.05, 0.12);
      for (const s of [-1, 1]) F.fbox(LS, fr, u + s * 0.86 - 0.18, u + s * 0.86 + 0.18, BASE, BASE + 2.2, -0.12, 0.02);
      F.fbox(LS, fr, u - 0.18, u + 0.18, BASE + 2.7, BASE + 3.3, -0.16, 0.02);
      F.fbox(LS, fr, u - 0.75, u + 0.75, 4.9, 5.25, -0.1, 0.02);                          // stone panel under the window
    }
    // four giant limestone pilasters with capitals; corner quoins; entablature
    for (const du of [-4.35, -1.45, 1.45, 4.35]) { F.fbox(LS, fr, uc + du - 0.42, uc + du + 0.42, BASE, E - 1.1, -0.22, 0.02); F.fbox(LS, fr, uc + du - 0.55, uc + du + 0.55, E - 1.45, E - 1.1, -0.32, 0.02); F.fbox(LS, fr, uc + du - 0.52, uc + du + 0.52, BASE, BASE + 0.45, -0.3, 0.02); }
    quoins(fr, 0.5, 0, E - 1.1); quoins(fr, L - 0.5, 0, E - 1.1);
    F.fbox(LS, fr, -0.3, L + 0.3, E - 1.1, E - 0.2, -0.3, 0.02);
    F.fbox(LS, fr, -0.5, L + 0.5, E - 0.2, E + 0.15, -0.55, 0.02);
    for (let u = 0; u < L; u += 0.5) F.fbox(LS, fr, u - 0.09, u + 0.09, E - 0.38, E - 0.2, -0.36, 0);
    F.letters(DK, fr, "SAINT JOHN'S CHAPEL", uc, E - 0.92, 0.36, 0.33, -0.31, 0.14);
    // pediment: brick tympanum, stone raking cornices, oculus, finials and a stone cross
    const rise = 4.3, ap = E + 0.15 + rise;
    for (const s of [-1, 1]) F.beam(LS, fr.P(uc - s * (uc + 0.45), E + 0.1, -0.4), fr.P(uc, ap + 0.25, -0.4), 0.42, 0.75, fr.n);
    F.ringBand(LS, fr, uc, E + 1.9, 0.6, 0.88, 0.12);
    F.fpoly(F.GL, fr, Array.from({ length: 14 }, (_, i) => [uc + Math.cos(i / 14 * Math.PI * 2) * 0.62, E + 1.9 + Math.sin(i / 14 * Math.PI * 2) * 0.62]), 0.02);
    for (const s of [-1, 1]) { F.fbox(LS, fr, uc + s * 2.7 - 0.25, uc + s * 2.7 + 0.25, E + 0.9, E + 1.6, -0.25, -0.05); }
    F.fbox(LS, fr, uc - 0.12, uc + 0.12, ap + 0.2, ap + 2.1, -0.35, -0.1); F.fbox(LS, fr, uc - 0.55, uc + 0.55, ap + 1.35, ap + 1.6, -0.35, -0.1);
    // broad steps with iron railings
    const RL = P('stone', '#1f2124');
    for (let i = 0; i < 6; i++) F.fbox(LSd, fr, -0.3 - i * 0.15, L + 0.3 + i * 0.15, 0, BASE - i * 0.2, -0.3 - (i + 1) * 0.36, -0.29);
    F.fbox(LSd, fr, -0.6, L + 0.6, 0, BASE, -0.32, 0.02);
    for (const u of [uc - 4.0, uc + 4.0]) F.beam(RL, fr.P(u, BASE + 0.9, -0.3), fr.P(u, 0.95, -2.5), 0.05, 0.05);
    // the main roof, gable over the nave with the front pediment roof
    F.roof(SL, PX0, PX1, Z1 - 1, PZ, E + 0.15, { pitch: rise / (L / 2), ov: 0.3, type: 'gable', axis: 'z', gableP: BR, soffit: LS });
  }
  F.roof(SL, X0, X1, Z0, Z1, E, { pitch: 0.55, ov: 0.45, type: 'gable', axis: 'z', gableP: BR, soffit: LS });
  F.wall(BR, F.frame(X1, Z0, 0, -1), 0, X1 - X0, 0, E);
  // the rear tower: square brick shaft, stone belt, clock faces, balustrade, octagonal copper lantern and dome
  {
    const cx = 0, cz = -17.6, w = 5.6, T1 = 17.2;
    F.box(BR, cx - w / 2, cx + w / 2, 0, T1, cz - w / 2, cz + w / 2);
    for (const y of [E, T1 - 3.6]) F.box(LS, cx - w / 2 - 0.12, cx + w / 2 + 0.12, y, y + 0.35, cz - w / 2 - 0.12, cz + w / 2 + 0.12);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const fr = F.frame(cx + nx * w / 2 + nz * w / 2, cz + nz * w / 2 - nx * w / 2, nx, nz);
      F.ringBand(LS, fr, w / 2, T1 - 1.8, 0.0, 1.1, 0.06, 18); F.ringBand(DK, fr, w / 2, T1 - 1.8, 0.0, 0.95, 0.09, 18);
      F.fbox(LS, fr, w / 2 - 0.04, w / 2 + 0.04, T1 - 1.8, T1 - 1.15, -0.13, -0.09); F.fbox(LS, fr, w / 2 - 0.04, w / 2 + 0.55, T1 - 1.84, T1 - 1.76, -0.13, -0.09);
      for (const du of [-1.4, 1.4]) { F.fq(DK, fr, w / 2 + du - 0.35, w / 2 + du + 0.35, E + 1.2, E + 3.2, -0.01); }
    }
    F.box(LS, cx - w / 2 - 0.25, cx + w / 2 + 0.25, T1, T1 + 0.3, cz - w / 2 - 0.25, cz + w / 2 + 0.25);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let t = -2.5; t <= 2.51; t += 0.42) {
      const x = cx + nx * (w / 2 + 0.05) + nz * t, z = cz + nz * (w / 2 + 0.05) - nx * t; F.cyl(LS, 0.08, 0.1, 0.75, x, T1 + 0.3, z, 6);
    }
    F.box(LS, cx - w / 2 - 0.2, cx + w / 2 + 0.2, T1 + 1.05, T1 + 1.25, cz - w / 2 - 0.2, cz + w / 2 + 0.2);
    // octagonal lantern: green copper with louvres, cornice, ogee dome and finial
    const r = 1.75, L0 = T1 + 0.3, L1 = L0 + 4.6;
    F.cyl(CU, r, r, L1 - L0, cx, L0, cz, 8);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; for (let y = L0 + 0.8; y < L1 - 0.6; y += 0.32) F.boxr(CUd, cx + Math.cos(a) * (r * 0.93), cz + Math.sin(a) * (r * 0.93), 0.12, 1.1, y, y + 0.1, -a); }
    F.cyl(CU, r + 0.3, r + 0.3, 0.35, cx, L1, cz, 8);
    F.lathe(CU, [[r + 0.1, 0], [r - 0.1, 0.6], [r * 0.7, 1.4], [r * 0.35, 2.1], [0.18, 2.6], [0.12, 3.4], [0, 3.6]], cx, L1 + 0.35, cz, 8);
    F.cyl(P('stone', '#c8a65a'), 0.04, 0.04, 1.2, cx, L1 + 3.9, cz, 4); F.box(P('stone', '#c8a65a'), cx - 0.35, cx + 0.35, L1 + 4.6, L1 + 4.67, cz - 0.03, cz + 0.03);
  }
  for (const z of [-8, 2, 12]) F.tree(X0 - 4.2, 0, z, 6, 'orn');
  for (let z = Z0; z < Z1; z += 1.6) F.shrub(X0 - 1.0, 0, z, 1.1, 0.9, [0.75, 0.9, 0.78]);
}

// ================================================================================== Newman Hall
function* newman(F, P) {
  F.site(-230, 135, 0.01419);
  const BR = P('brick', '#7f3a2b'), LS = P('stone', '#ddd3bf'), WT = P('stone', '#f1efe9'), SL = P('roof', '#5a5f65');
  const MEM = P('roof', '#6f716f'), DK = P('stone', '#2b2e31');
  const E = 14.2, ET = 21.0;
  const rowsFor = (top) => { const r = []; for (let y = 1.2; y + 2.2 < top - 0.8; y += 3.4) r.push({ y0: y, y1: y + 2.1, w: 1.25, o: { trim: LS, frameP: WT, sashOpt: { cols: 2, rows: 4 }, lintel: { p: LS, h: 0.25 } } }); return r; };
  const ring = F.fp('w138183442');
  // which wing an edge belongs to (by its midpoint): tower (north-centre, six storeys, flat), north-west block
  // (flat), old wings (slate roofs)
  const tower = (x, z) => x > 4.5 && x < 22.3 && z < 3.5;
  const nw = (x, z) => x < 5 && z < -6.6;
  yield* F.ringWallsSteps(ring, (fr, i, a, b) => {
    const L = fr.L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const top = tower(mx, mz) ? ET : E;
    if (L < 2.5) { F.wall(BR, fr, 0, L, 0, top); return; }
    F.punch(BR, fr, 0, L, 0, top, { bay: 3.3, rows: rowsFor(top), margin: 0.6 });
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.8, -0.08, 0.02);
    for (const u of [0.45, L - 0.45]) for (let y = 0.8, k = 0; y < top - 1.2; y += 0.6, k++) F.fbox(LS, fr, u - (k % 2 ? 0.5 : 0.32), u + (k % 2 ? 0.5 : 0.32), y, y + 0.52, -0.06, 0.02);
    F.fbox(WT, fr, -0.1, L + 0.1, top - 0.6, top, -0.32, 0.02);
  });
  yield;
  // the north-centre tower: flat roof
  F.flatRoof(F.rr(4.8, 22.05, -61.4, 3.9), ET - 0.1, ET + 0.6, { roofP: MEM, copeP: WT, wallP: BR });
  // the tower's faces above the lower wings
  for (const [fr, L] of [[F.frame(4.8, -46.5, -1, 0), 50.4], [F.frame(4.8, 3.9, 0, 1), 17.25]]) {
    F.punch(BR, fr, 0, L, E, ET, { bay: 3.3, rows: rowsFor(ET).filter(r => r.y0 > E), margin: 0.6 });
    F.fbox(WT, fr, -0.1, L + 0.1, ET - 0.6, ET, -0.32, 0.02);
  }
  F.box(P('stone', '#a5a9aa'), 9, 18, ET, ET + 2.4, -40, -26);
  // the north-west block (flat) and the older slate-roofed wings with dormers
  F.flatRoof(F.rr(-19.7, 4.85, -46.5, -6.7), E - 0.1, E + 0.6, { roofP: MEM, copeP: WT, wallP: BR });
  const rM = F.roof(SL, -23.3, 4.8, -6.7, 20.9, E, { pitch: 0.75, ov: 0.4, type: 'hip', soffit: WT, fascia: WT, fh: 0.2 });
  F.roof(SL, 9.5, 25.4, 3.9, 61.8, E, { pitch: 0.75, ov: 0.4, type: 'hip', soffit: WT, fascia: WT, fh: 0.2 });
  F.roof(SL, -22.3, 9.6, 19.4, 31.0, E, { pitch: 0.75, ov: 0.4, type: 'hip', soffit: WT, fascia: WT, fh: 0.2 });
  for (const [fr, L] of [[F.frame(25.4, 61.8, 1, 0), 57.9], [F.frame(9.5, 31.0, -1, 0), 30.8]]) {
    for (let u = 3.5; u < L - 2.5; u += 4.0) F.dormer(fr, u, E + 0.9, 1.4, 1.6, 1.2, { wallP: WT, roofP: SL, trimP: WT, pitchBack: 0.75, yEave: E });
  }
  for (const [fr, L] of [[F.frame(-23.3, -6.7, -1, 0), 27.6], [F.frame(4.8, -6.7, 0, -1), 28.1]]) for (let u = 3.5; u < L - 2.5; u += 4.0) F.dormer(fr, u, E + 0.9, 1.4, 1.6, 1.2, { wallP: WT, roofP: SL, trimP: WT, pitchBack: 0.75, yEave: E });
  F.chimney(BR, LS, -9, 7, 1.4, 1.4, rM.yR - 2, rM.yR + 2.2);
  // the Newman Hall sign by the walk off Sixth Street
  { const fr = F.frame(-23.3, -2, -1, 0); F.fbox(DK, fr, -1.2, 1.2, 0.3, 1.5, -4.2, -4.0); F.letters(P('stone', '#e8e4da'), fr, 'NEWMAN HALL', 0, 1.0, 0.2, 0.19, -4.22, 0.15); }
}

// ================================================================================== Ice Arena
function iceArena(F, P) {
  F.site(-454, 164, 0.00162);
  const BR = P('brick', '#8c4331'), BRd = P('brick', '#7a3a2b'), LS = P('stone', '#d8cdb6'), RF = P('roof', '#7c7f80');
  const MEM = P('roof', '#8a8b89'), WT = P('stone', '#eceae4'), DK = P('stone', '#2b2e31'), MUL = P('stone', '#5f666a');
  const HX0 = -13.55, HX1 = 28.65, Z0 = -31.0, Z1 = 30.95, E = 11.5;
  const tall = { y0: 2.2, y1: 9.6, w: 2.3, o: { trim: LS, frameP: MUL, sashOpt: { cols: 3, rows: 6, meet: false } } };
  // hall sides: tall windows between brick piers
  for (const [fr, L] of [[F.frame(HX1, Z1, 1, 0), Z1 - Z0], [F.frame(HX0, Z0, -1, 0), -13.72 - Z0]]) {
    const us = F.punch(BR, fr, 0, L, 0, E, { bay: 5.2, rows: [tall], margin: 0.4 });
    for (const u of us) for (const s of [-1, 1]) F.fbox(BRd, fr, u + s * 2.6 - 0.35, u + s * 2.6 + 0.35, 0, E - 0.4, -0.3, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.7, -0.08, 0.02);
    F.fbox(LS, fr, -0.1, L + 0.1, E - 0.5, E, -0.35, 0.02);
  }
  // the north end
  { const fr = F.frame(HX1, Z0, 0, -1), L = HX1 - HX0; F.punch(BR, fr, 0, L, 0, E, { bay: 5.2, rows: [tall], margin: 1 }); F.fbox(LS, fr, -0.1, L + 0.1, E - 0.5, E, -0.35, 0.02);
    F.flushDoor(fr, L / 2, 0, 1.9, 2.4, { frame: DK, leaf: MUL }); }                      // the north doors, in the pier between the middle windows
  const r = F.roof(RF, HX0, HX1, Z0, Z1, E, { pitch: 0.2, ov: 0.5, type: 'gable', axis: 'z', gableP: BR, soffit: WT });
  F.box(WT, (HX0 + HX1) / 2 - 1.4, (HX0 + HX1) / 2 + 1.4, r.yR - 0.25, r.yR + 0.5, Z0 + 4, Z1 - 4);
  // the Armory Avenue (south) front: stepped Art Deco brick gable with stone coping, tall windows, lettering
  {
    const fr = F.frame(HX0, Z1, 0, 1), L = HX1 - HX0, uc = L / 2;
    const holes = [];
    for (const du of [-12, -7.2, 7.2, 12]) F.win(holes, fr, uc + du, 2.0, 9.4, 2.2, { trim: LS, frameP: MUL, sashOpt: { cols: 3, rows: 6, meet: false } });
    for (const du of [-2.4, 0, 2.4]) F.win(holes, fr, uc + du, 4.6, 10.8, 1.6, { trim: LS, frameP: MUL, sashOpt: { cols: 2, rows: 6, meet: false } });
    const steps = [[0, E + 0.6], [5.2, E + 1.8], [10.4, E + 3.0], [15.2, E + 4.6]];
    const right = [], left = [];
    for (let k = 0; k < steps.length; k++) { const [u0, y] = steps[k], u1 = steps[k + 1] ? steps[k + 1][0] : uc; right.push([L - u0, y], [L - u1, y]); left.unshift([u1, y], [u0, y]); }
    F.wall(BR, fr, 0, L, 0, 0, holes, 0.3, 0, [[0, 0], [L, 0], ...right, ...left]);
    F.wall(BR, F.frame(HX1, Z1 - 0.5, 0, -1), 0, L, 0, 0, [], 0.3, 0, [[0, E - 0.6], [L, E - 0.6], ...right, ...left]);   // its back over the roof
    // stone coping on each step, piers rising to the steps
    for (let k = 0; k < steps.length; k++) {
      const [u0, y] = steps[k], u1 = steps[k + 1] ? steps[k + 1][0] : uc;
      for (const s of [-1, 1]) { const a = s < 0 ? u0 : L - u1, b = s < 0 ? u1 : L - u0; F.fbox(LS, fr, a - 0.1, b + 0.1, y, y + 0.3, -0.12, 0.6); }
    }
    for (const du of [-4.8, 4.8]) F.fbox(BRd, fr, uc + du - 0.6, uc + du + 0.6, 0, E + 4.4, -0.35, 0.02);
    F.fbox(LS, fr, uc - 4.2, uc + 4.2, 0, 3.7, -0.3, 0.02);
    F.door(fr, uc, -0.32, { w: 6.6, h: 2.6, y0: 0.45, leaf: 2.15, pull: 'bar', frameP: DK, leafP: MUL });
    F.letters(DK, fr, 'ICE ARENA', uc, 3.17, 0.42, 0.55, -0.31, 0.15);
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.7, -0.08, 0.02);
    // a landing and two steps down, walked on
    for (let i = 0; i < 3; i++) {
      const y = 0.45 - i * 0.15, d1 = -0.3 - 1.4 - i * 0.35, d0 = i ? d1 + 0.35 : -0.29;
      F.fbox(LS, fr, uc - 4.4 - i * 0.3, uc + 4.4 + i * 0.3, 0, y, d1, -0.29);
      const [p, q] = [uc - 4.4, uc + 4.4].map(u => { const c = fr.P(u, 0, (d0 + d1) / 2); return F.W(c[0], c[2]); });
      raisedStrip(p[0], p[1], q[0], q[1], (d0 - d1) / 2, y);
    }
  }
  // the west lobby wing (two storeys, flat roof)
  {
    const ring = [[-29.5, -0.35], [-20.5, -0.33], [-20.48, -13.73], [HX0, -13.72], [HX0, Z1], [-29.55, 30.85]];
    const E2 = 7.6;
    F.ringWalls(ring, (fr, i, a, b) => {
      if (Math.abs(a[0] - HX0) < 0.1 && Math.abs(b[0] - HX0) < 0.1) return;
      const L = fr.L; if (L < 2) return;
      // (the skate rental door: the third bay of the south side, where the walk ends, has it instead of a window)
      const dr = fr.n[2] > 0.9 && a[1] > 20 && { u: L * 2.5 / 4, w: 1.9, y0: 0, y1: 2.45 };
      if (dr) { F.flushDoor(fr, dr.u, 0, dr.w, 2.35, { frame: DK, leaf: MUL }); F.fbox(LS, fr, dr.u - 1.25, dr.u + 1.25, 2.5, 2.75, -0.08, 0.02); }
      F.punch(BR, fr, 0, L, 0, E2, { bay: 3.6, rows: [{ skip: (k) => dr && k === 2, y0: 1.0, y1: 3.2, w: 2.0, o: { trim: LS, frameP: MUL, sashOpt: { cols: 2, rows: 2 } } }, { y0: 4.4, y1: 6.6, w: 2.0, o: { trim: LS, frameP: MUL, sashOpt: { cols: 2, rows: 2 } } }] });
      F.fbox(LS, fr, -0.05, L + 0.05, E2 - 0.45, E2, -0.25, 0.02); for (const [p, q] of F.beside(L, dr, 0, 0.6, 0.05)) F.fbox(LS, fr, p, q, 0, 0.6, -0.08, 0.02);
    });
    F.flatPoly(MEM, ring, E2 - 0.1);
  }
  for (const x of [-26, -6, 14]) F.tree(x, 0, Z1 + 6, 10, 'maple');
}

// ================================================================================== Illini Union Bookstore
// Wright and Daniel Streets. No usable photo: a plausible campus retail block fitted to the OSM outline (two tall
// storeys of brown-red brick with a precast cornice, glazed storefronts under Illinois-orange awnings on the street
// fronts, a two-storey glass corner entrance at Wright and Daniel, and the name in letters along both fronts).
function bookstore(F, P) {
  F.site(-175, -107, 0.01245);
  const BR = P('brick', '#985640'), LS = P('stone', '#dcd3c3'), DK = P('stone', '#30353a'), OR = P('stone', '#e2632c');
  const NV = P('stone', '#1f3a6e'), MEM = P('roof', '#8b8d8b'), RT = P('stone', '#a5a9aa');
  const E = 11.6, G = 4.9;
  const ring = F.fp('w138183450');
  // corner(k, n): the bay with the glass corner entrance; the bay nearest side (if given) has two pairs of doors in its storefront
  const store = (fr, L, corner, side = -99) => {
    // ground storefronts between brick piers, awnings
    const n = Math.max(1, Math.round(L / 6)), b = L / n, holes = [], up = [];
    let w0 = 0, w1 = L, foot = [[-0.05, L + 0.05]];                 // foot: where the stone base runs (not across a door)
    const cut = (u, w) => { foot = foot.flatMap(([a, b]) => (u - w / 2 > a && u + w / 2 < b ? [[a, u - w / 2], [u + w / 2, b]] : [[a, b]])); };
    for (let k = 0; k < n; k++) {
      const u = b * (k + 0.5);
      if (corner(k, n)) {
        // the two-storey glass corner entrance: brick pier at the corner, glass set back, stone head
        if (k === 0) w0 = b; else w1 = L - b;
        const g0 = k === 0 ? 0.7 : u - b / 2, g1 = k === 0 ? b : L - 0.7, gw = g1 - g0;
        F.fbox(BR, fr, k === 0 ? 0 : L - 0.7, k === 0 ? 0.7 : L, 0, E, 0, 0.5);
        F.fq(F.GL, fr, g0, g1, 0, 10.2, 0.4);
        for (let i = 0; i <= 4; i++) F.fbox(DK, fr, g0 + i * gw / 4 - 0.05, g0 + i * gw / 4 + 0.05, i === 2 ? 2.8 : 0, 10.2, 0.3, 0.4);
        F.door(fr, (g0 + g1) / 2, 0.38, { w: gw / 2 - 0.1, h: 2.75, leaf: 2.3, pull: 'bar', frameP: DK, leafP: DK });
        cut((g0 + g1) / 2, gw / 2);
        for (const y of [2.8, 5.2, 7.7]) F.fbox(DK, fr, g0, g1, y - 0.05, y + 0.05, 0.3, 0.4);
        F.fbox(LS, fr, g0, g1, 10.2, E, -0.05, 0.5);
        F.fbox(NV, fr, g0, g1, 3.9, 4.25, -1.6, 0.4);
        continue;
      }
      if (Math.abs(u - side) < b / 2) {
        holes.push({ u, w: b - 1.1, y0: 0, y1: 4.2, noGlass: true });
        F.door(fr, u, 0.2, { w: b - 1.1, h: 4.2, leaf: 2.3, pull: 'bar', frameP: DK, leafP: DK }); cut(u, b - 1.1);
      } else F.win(holes, fr, u, 0.35, 4.2, b - 1.1, { trim: LS, frameP: DK, sill: false, sashOpt: { cols: 4, rows: 2, meet: false } });
      F.quad(OR, fr.P(u - b / 2 + 0.6, 4.55, 0), fr.P(u + b / 2 - 0.6, 4.55, 0), fr.P(u + b / 2 - 0.6, 3.95, -1.3), fr.P(u - b / 2 + 0.6, 3.95, -1.3), [fr.n[0], 2, fr.n[2]]);
      F.fq(OR, fr, u - b / 2 + 0.6, u + b / 2 - 0.6, 3.7, 3.95, -1.3);
      for (const s of [-1, 1]) F.win(up, fr, u + s * b / 4.6, 5.7, 9.8, b / 2 - 1.2, { trim: LS, frameP: DK, sashOpt: { cols: 2, rows: 3 } });
    }
    F.wall(BR, fr, w0, w1, 0, G, holes);
    F.wall(BR, fr, w0, w1, G, E, up);
    F.fbox(LS, fr, w0, w1, G - 0.1, G + 0.3, -0.12, 0.02);
    F.fbox(LS, fr, -0.2, L + 0.2, E - 0.7, E, -0.3, 0.02);
    const lc = (w0 + w1) / 2;
    F.fbox(NV, fr, lc - 6.2, lc + 6.2, 10.15, 10.85, -0.05, 0.02);
    F.letters(P('stone', '#f3efe6'), fr, 'ILLINI UNION BOOKSTORE', lc, 10.27, 0.46, 0.43, -0.07, 0.15);
    for (const [a, b] of foot) F.fbox(LS, fr, a, b, 0, 0.35, -0.08, 0.02);
  };
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (mx > 18) store(fr, L, (k, n) => uAt(fr, 18.3, 23.9) < L / 2 ? k === 0 : k === n - 1, uAt(fr, 18.3, 2.8));
    else if (mz > 23.5) store(fr, L, (k, n) => uAt(fr, 18.3, 23.9) < L / 2 ? k === 0 : k === n - 1);
    else {
      F.punch(BR, fr, 0, L, 0, E, { bay: 6, margin: 1, rows: mx < -17 ? [] : [{ y0: 6.0, y1: 9.6, w: 1.6, o: { trim: LS, frameP: DK, sashOpt: { cols: 2, rows: 3 } } }] });
      F.fbox(LS, fr, -0.2, L + 0.2, E - 0.7, E, -0.3, 0.02); F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.35, -0.08, 0.02);
    }
  });
  F.flatRoof(ring, E, E + 0.9, { roofP: MEM, copeP: LS, wallP: BR });
  F.rtu(RT, 4, -10, 7, 5, E, 1.9); F.rtu(RT, -4, 8, 4, 4, E, 1.4); F.rtu(RT, 10, 10, 3, 6, E, 1.2);
}
const uAt = (fr, x, z) => (x - fr.px) * fr.d[0] + (z - fr.pz) * fr.d[2];
