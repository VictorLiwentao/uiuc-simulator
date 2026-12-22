// South campus between Peabody Drive and Pennsylvania Avenue, modelled from photos (Wikimedia Commons, university
// pages) and a satellite view, fitted to the OSM outlines:
//  - College of Law (1955 with later additions): a long flat-roofed building of red brick piers alternating with
//    cream stone spandrel panels and tall window strips under a thin pale metal fascia; on Peabody Drive the ground
//    floor is a recessed loggia behind square brick piers, with the dark "LAW BUILDING" lawn sign; toward
//    Pennsylvania Avenue a three-storey glass atrium framed by tall brick piers under stepped cantilevered roofs.
//  - Natural Resources Building (1940): Georgian Revival, three storeys of red brick with white trim over a limestone
//    base, a steep grey slate roof with rows of gabled dormers, a central projecting pavilion with a pediment and
//    oculus on Peabody Drive, and gable-ended end pavilions (projecting south) with tall paired chimneys.
//  - Stock Pavilion (W. Carbys Zimmerman, 1913): a red brick show arena under a broad hipped roof with a glazed
//    monitor along the ridge, half-round lower wings at the east and west ends, tall arched windows with stone trim,
//    and five terracotta animal-head medallions on the south wall over the brick-paved south entrance.
//  - Temple Hoyne Buell Hall (Ralph Johnson, Perkins & Will, 1995): a curved wing of flush blue-green glass in a
//    fine white grid, three floors cantilevered over a ground floor set back behind slim white round columns, a band
//    of frosted clerestory glass under a thin white fascia, bending along the sloping lawn on its west side; buff
//    masonry studio blocks with white floor bands over a tan brick base, a grey metal-panel bay over a railed terrace,
//    a long glazed skylight over the east block; a glazed stair tower shows its grey ducts.
import { makeFacadeKit } from './facade-kit.js';

export const meta = {
  name: 'Peabody and Pennsylvania (Law, Natural Resources, Stock Pavilion, Buell Hall)',
  osm: ['w104338289', 'w137475368', 'w137475383', 'w137367444'],
  flyover: { r: 120, h: 40, y: 10, a0: 0.3, center: [-160, 660] },
};

export function* build(kit) {
  const F = makeFacadeKit(kit);
  const { P } = F;
  yield;
  law(F, P);
  yield;
  nrb(F, P);
  yield;
  stock(F, P);
  yield;
  buell(F, P);
  return { object: yield* F.finishSteps() };
}

// ================================================================================== College of Law
function law(F, P) {
  F.site(-375, 700, -0.00215);
  const BR = P('brick', '#8a3d2c'), CR = P('stone', '#d8ccb2'), CRd = P('stone', '#c5b99f'), FA = P('stone', '#dfe1e0');
  const MEM = P('roof', '#7f807e'), DK = P('stone', '#2a2d30'), MUL = P('stone', '#8d9397'), CON = P('stone', '#c9c2b5'), WH = P('stone', '#f3f2ee'), SPN = P('stone', '#6f787d');
  const Y1 = 4.4, Y2 = 8.4, YT = 12.6, YP = 13.4;
  const ring = F.fp('w104338289');
  const north = (a, b) => a[1] < -28 && b[1] < -28;
  const atrium = (a, b) => a[1] > 29 && b[1] > 29 && a[0] > 7 && b[0] > 7;
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (atrium(a, b)) {          // three storeys of curtain wall between tall brick piers, stepped flat roofs
      F.fq(F.GL, fr, 0, L, 0, YT, 0.3);
      const um = L / 2, dw = 1.7, DH = 3.2;   // the doors, in the middle: the grid stops round them
      for (let u = 0; u <= L + 0.01; u += L / 18) F.fbox(MUL, fr, u - 0.05, u + 0.05, Math.abs(u - um) < dw + 0.55 ? DH + 0.6 : 0, YT, 0.1, 0.3);
      for (let y = 1.4; y < YT; y += 1.4) for (const [u0, u1] of y < DH + 0.6 ? [[0, um - dw - 0.2], [um + dw + 0.2, L]] : [[0, L]]) F.fbox(MUL, fr, u0, u1, y, y + 0.07, 0.1, 0.3);
      for (const t of [0.0, 0.33, 0.66, 1.0]) F.fbox(BR, fr, t * L - 0.7, t * L + 0.7, 0, YT + 0.6, -0.6, 0.3);
      for (let k = 0; k < 3; k++) F.fbox(FA, fr, k * L / 3 - 0.5, (k + 1) * L / 3 + 0.5, YT + 0.6 + k * 0.8, YT + 1.1 + k * 0.8, -2.6, 1.2);
      // banners on the piers, clear of the way in, each with the school's name down it
      for (const t of [0.33, 0.66]) {
        const u = t * L; F.fbox(P('stone', '#2a3b6b'), fr, u - 0.45, u + 0.45, 4.5, 10.5, -0.75, -0.6); F.fq(P('stone', '#e84a27'), fr, u - 0.45, u + 0.45, 4.5, 4.8, -0.76);
        ['L', 'A', 'W'].forEach((c, k) => F.letters(WH, fr, c, u, 9.1 - k * 1.1, 0.72, 0.72, -0.76, 0.18));
      }
      // a spandrel at each floor, so the glass reads as three storeys
      for (const y of [4.27, 8.47]) F.fq(SPN, fr, 0, L, y, y + 0.63, 0.28);
      // the way in: tall doors between pale piers under a deep canopy with the name on its edge, and a walk out to the street's
      for (const s of [-1, 1]) F.fbox(FA, fr, um + s * (dw + 0.25) - 0.25, um + s * (dw + 0.25) + 0.25, 0, DH, -0.9, 0.3);
      F.fbox(FA, fr, um - 3.8, um + 3.8, DH, DH + 0.6, -2.2, 0.3);
      F.letters(DK, fr, 'COLLEGE OF LAW', um, DH + 0.13, 0.36, 0.36, -2.21, 0.18);
      F.door(fr, um, 0.24, { w: 2 * dw, h: DH, leaf: 2.3, frameP: FA, pull: 'bar', pullP: DK });
      F.hq(CON, fr, um - 1.9, um + 1.9, 0.045, 0.1, -12.0, 1);
      return;
    }
    if (L < 4) { F.wall(BR, fr, 0, L, 0, YP); F.bq(BR, fr, 0, L, YT + 0.2, YP, 0.3); return; }
    // bays: brick pier, then a cream panel with a tall window strip through the two upper floors
    const n = Math.max(1, Math.round(L / 3.8)), bw = L / n, loggia = north(a, b) && L > 15;
    for (let k = 0; k < n; k++) {
      const u0 = k * bw, u1 = u0 + bw, pw = 1.15;
      F.fbox(BR, fr, u0, u0 + pw, 0, YT, -0.25, 0.02);                                 // pier
      F.wall(CR, fr, u0 + pw, u1, Y1, YT, [{ u: (u0 + pw + u1) / 2, w: (u1 - u0 - pw) * 0.62, y0: Y1 + 0.8, y1: YT - 0.6, D: 0.18 }], 0.18);
      const wu = (u0 + pw + u1) / 2, ww = (u1 - u0 - pw) * 0.62;
      F.fbox(CRd, fr, wu - ww / 2, wu + ww / 2, Y2 - 0.35, Y2 + 0.35, -0.02, 0.12);  // spandrel at the floor line
      F.fbox(MUL, fr, wu - 0.03, wu + 0.03, Y1 + 0.8, YT - 0.6, 0.06, 0.15);
      if (loggia) { F.fq(F.GL, fr, u0 + pw, u1, 0, Y1, 2.6); F.hq(CRd, fr, u0 + pw, u1, Y1, -0.02, 2.6, -1); F.fbox(MUL, fr, wu - 0.04, wu + 0.04, 0, Y1, 2.4, 2.6); }
      else { F.wall(BR, fr, u0 + pw, u1, 0, Y1, [{ u: wu, w: ww + 0.4, y0: 0.7, y1: Y1 - 0.6 }], 0.2); F.sash(MUL, fr, { u: wu, w: ww + 0.4, y0: 0.7, y1: Y1 - 0.6 }, 0.2, { cols: 2, rows: 1 }); }
    }
    F.fbox(BR, fr, L - 0.6, L, 0, YT, -0.25, 0.02);
    F.fbox(FA, fr, -0.1, L + 0.1, YT, YP, -0.35, 0.02);                                // pale metal fascia
  });
  F.flatPoly(MEM, ring, YT + 0.2);
  // the library block's raised roof and rooftop units (from the aerial view)
  F.box(BR, -52, -18, YT, YT + 3.2, -14, 18); F.flatRoof(F.rr(-52, -18, -14, 18), YT + 3.25, YT + 3.6, { roofP: P('roof', '#3d4247'), copeP: FA });
  for (const [x, z] of [[-6, -8], [2, -2], [30, 0], [46, 8]]) F.box(P('stone', '#a8acad'), x, x + 4, YT + 0.2, YT + 1.6, z, z + 3);
  // Peabody Drive: walk and the dark lawn sign
  { const fr = F.frame(-30, -29.1, 0, -1); F.fbox(DK, fr, -1.4, 1.4, 0.4, 1.6, -9.5, -9.35); F.fbox(DK, fr, -1.2, -1.1, 0, 0.4, -9.5, -9.4); F.fbox(DK, fr, 1.1, 1.2, 0, 0.4, -9.5, -9.4);
    F.letters(P('stone', '#e8e6df'), fr, 'LAW BUILDING', 0, 0.85, 0.22, 0.2, -9.52, 0.16);
    F.fbox(CON, fr, -8, 8, 0, 0.7, -7.5, -5.5); F.fbox(CON, fr, 10, 22, 0, 0.6, -7.2, -5.6); }
  for (let x = -72; x <= 4; x += 10) F.tree(x, 0, -36, 10, 'maple');
}

// ================================================================================== Natural Resources Building
function nrb(F, P) {
  F.site(-160, 687, 0.00394);
  const BR = P('brick', '#7d3a2c'), LS = P('stone', '#d6ccb6'), WT = P('stone', '#f0eee8'), SL = P('roof', '#646a70');
  const DK = P('stone', '#2b2e31');
  const BASE = 1.0, E = 12.4;
  const ROWS = [[1.6, 3.7], [5.2, 7.4], [8.9, 11.0]];
  const opt = { trim: LS, frameP: WT, sashOpt: { cols: 3, rows: 4 }, lintel: { p: WT, h: 0.28 } };
  const rows = ROWS.map(([y0, y1]) => ({ y0, y1, w: 1.3, o: opt }));
  const face = (fr, L, bay = 3.3, extra = []) => {
    F.punch(BR, fr, 0, L, 0, E, { bay, rows, margin: 0.4, extra });
    F.fbox(LS, fr, -0.05, L + 0.05, 0, BASE, -0.08, 0.02);
    F.fbox(LS, fr, -0.03, L + 0.03, 4.5, 4.7, -0.06, 0.02);
    F.fbox(WT, fr, -0.1, L + 0.1, E - 0.5, E, -0.3, 0.02);
  };
  const ring = F.fp('w137475368');
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (L < 2.5) { F.wall(BR, fr, 0, L, 0, E); F.fbox(WT, fr, -0.1, L + 0.1, E - 0.5, E, -0.3, 0.02); return; }
    // the central pavilion on Peabody Drive is drawn below
    if (a[1] < -16.5 && b[1] < -16.5 && Math.abs(a[0]) < 40 && Math.abs(b[0]) < 40 && L > 30) return;
    face(fr, L);
  });
  // central pavilion (north front): x -10..10 projecting 1.6 m with a pediment and oculus, limestone door surround
  {
    const z0 = -16.8;
    face(F.frame(39.57, z0, 0, -1), 30.07);
    face(F.frame(-9.5, z0, 0, -1), 30.03);
    const pv = F.frame(9.5, z0 - 1.6, 0, -1), PL = 19;
    F.wall(BR, F.frame(9.5, z0, 1, 0), 0, 1.6, 0, E); F.wall(BR, F.frame(-9.5, z0 - 1.6, -1, 0), 0, 1.6, 0, E);
    const holes = [];
    for (const du of [-6.6, -3.3, 3.3, 6.6]) for (const [y0, y1] of ROWS) F.win(holes, pv, PL / 2 + du, y0, y1, 1.3, opt);
    F.win(holes, pv, PL / 2, 5.0, 7.4, 1.6, { ...opt, arch: true, lintel: null });
    F.win(holes, pv, PL / 2, ROWS[2][0], ROWS[2][1], 1.3, opt);
    holes.push({ u: PL / 2, w: 2.0, y0: BASE, y1: BASE + 2.8, noGlass: true });
    F.wall(BR, pv, 0, PL, 0, E, holes);
    F.fbox(LS, pv, -0.05, PL + 0.05, 0, BASE, -0.08, 0.02);
    F.fbox(WT, pv, -0.1, PL + 0.1, E - 0.5, E, -0.3, 0.02);
    for (const u of [0.35, PL - 0.35]) for (let y = BASE + 0.1, k = 0; y < E - 0.8; y += 0.55, k++) F.fbox(LS, pv, u - (k % 2 ? 0.45 : 0.3), u + (k % 2 ? 0.45 : 0.3), y, y + 0.47, -0.05, 0.02);
    // door surround with a pediment
    F.door(pv, PL / 2, 0.25, { w: 2.0, h: 2.8, y0: BASE, wood: true, frameP: WT, pullP: P('stone', '#a88a4e') });
    for (const s of [-1, 1]) F.fbox(LS, pv, PL / 2 + s * 1.35 - 0.28, PL / 2 + s * 1.35 + 0.28, BASE, BASE + 3.3, -0.25, 0.02);
    F.fbox(LS, pv, PL / 2 - 1.8, PL / 2 + 1.8, BASE + 3.3, BASE + 3.7, -0.35, 0.02);
    F.letters(DK, pv, 'NATURAL RESOURCES', PL / 2, BASE + 3.38, 0.24, 0.205, -0.36, 0.15);
    for (const s of [-1, 1]) F.beam(LS, pv.P(PL / 2 + s * 1.9, BASE + 3.75, -0.3), pv.P(PL / 2, BASE + 4.5, -0.3), 0.22, 0.45, pv.n);
    for (let i = 0; i < 4; i++) F.fbox(LS, pv, PL / 2 - 2.6 - i * 0.3, PL / 2 + 2.6 + i * 0.3, 0, BASE - i * 0.25, -0.3 - (i + 1) * 0.35, -0.25);
    // pediment over the pavilion
    const rise = 4.0;
    for (const s of [-1, 1]) F.beam(WT, pv.P(PL / 2 - s * (PL / 2 + 0.4), E - 0.05, -0.25), pv.P(PL / 2, E + rise + 0.1, -0.25), 0.35, 0.5, pv.n);
    F.ringBand(WT, pv, PL / 2, E + 1.5, 0.6, 0.8, 0.08);
    F.fpoly(F.GL, pv, Array.from({ length: 14 }, (_, i) => [PL / 2 + Math.cos(i / 14 * Math.PI * 2) * 0.62, E + 1.5 + Math.sin(i / 14 * Math.PI * 2) * 0.62]), 0.05);
    const pz0 = z0 - 1.6;
    F.roof(SL, -9.5, 9.5, pz0, -8, E, { pitch: rise / 9.9, ov: 0.4, type: 'gable', axis: 'z', gableP: BR, soffit: WT });
  }
  // roofs: main bar gable east-west with dormers both sides; end pavilions gabled north-south with paired chimneys
  const MX0 = -56.6, MX1 = 57.8, MZ0 = -16.8, MZ1 = -3.2, pitch = 0.85;
  const r = F.roof(SL, MX0 - 4, MX1 + 4, MZ0, MZ1, E, { pitch, ov: 0.45, type: 'gable', axis: 'x', gableP: BR, soffit: WT });
  for (const [x0, x1] of [[-70.8, -56.6], [57.7, 71.05]]) {
    const rw = F.roof(SL, x0, x1, -16.8, 16.9, E, { pitch, ov: 0.45, type: 'gable', axis: 'z', gableP: BR, soffit: WT });
    for (const z of [-16.8, 16.9]) {
      const s = z < 0 ? -1 : 1, xm = (x0 + x1) / 2;
      for (const k of [-1, 1]) F.beam(WT, [xm + k * (x1 - x0) / 2 + k * 0.45, rw.yE + 0.05, z + s * 0.06], [xm, rw.yR - 0.05, z + s * 0.06], 0.45, 0.28, [0, 0, 1]);
      for (const dx of [-1.1, 1.1]) F.chimney(BR, LS, xm + dx, z - s * 0.9, 1.3, 1.2, rw.yR - 2.5, rw.yR + 3.2);
      const fr = s < 0 ? F.frame(x1, z, 0, -1) : F.frame(x0, z, 0, 1), L = x1 - x0;
      F.ringBand(WT, fr, L / 2, E + 2.2, 0.45, 0.62, 0.08);
      F.fpoly(F.GL, fr, Array.from({ length: 12 }, (_, i) => [L / 2 + Math.cos(i / 12 * Math.PI * 2) * 0.46, E + 2.2 + Math.sin(i / 12 * Math.PI * 2) * 0.46]), 0.05);
    }
  }
  for (const [fr, L, skipC] of [[F.frame(MX0, MZ1, 0, 1), MX1 - MX0, false], [F.frame(MX1, MZ0, 0, -1), MX1 - MX0, true]]) {
    for (let u = 3.3; u < L - 2; u += 4.4) {
      if (skipC && Math.abs(u - L / 2) < 11) continue;
      F.dormer(fr, u, E + 1.2, 1.5, 1.7, 1.4, { wallP: WT, roofP: SL, trimP: WT, pitchBack: pitch, yEave: E });
    }
  }
  void r;
  for (let x = -66; x <= 66; x += 11) if (Math.abs(x) > 12) F.tree(x, 0, -24, 9.5, x % 22 ? 'maple' : 'oak');
  for (let x = -55; x < 56; x += 2.2) if (Math.abs(x) > 12) F.shrub(x, 0, -18.1, 0.9, 1.3, [0.82, 0.94, 0.82]);
}

// ================================================================================== Stock Pavilion
function stock(F, P) {
  F.site(0, 700, 0.00513);
  const BR = P('brick', '#8b4130'), TC = P('stone', '#d7b48c'), LS = P('stone', '#d6ccb6'), RF = P('roof', '#6c6f6d');
  const MEM = P('roof', '#d0d0cb'), WT = P('stone', '#efeee9'), DK = P('stone', '#2b2e31'), PAV = P('stone', '#9c5a46');
  const X0 = -24.6, X1 = 24.7, Z0 = -25.0, Z1 = 17.5, E = 9.0, AE = 5.4;
  const arched = { y0: 1.6, y1: 5.6, w: 2.2, o: { trim: LS, frameP: WT, arch: true, sashOpt: { cols: 3, rows: 4, meet: false } } };
  const ring = F.fp('w137475383');
  const apse = (a, b) => (Math.abs(a[0]) > 24.4 || Math.abs(b[0]) > 24.4) && a[1] > -20 && b[1] > -20 && a[1] < 12.5 && b[1] < 12.5 && Math.abs(a[0] - b[0]) > 0.2;
  const annex = (a, b) => (a[0] < -16.5 && b[0] < -16.5 && a[1] > 13 && b[1] > 13);
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (apse(a, b)) {          // the half-round end wings: brick with a window per facet
      const holes = []; if (L > 3.5) F.win(holes, fr, L / 2, 1.2, 3.6, 1.4, { trim: LS, frameP: WT, sashOpt: { cols: 2, rows: 3 } });
      F.wall(BR, fr, 0, L, 0, AE, holes); F.fbox(LS, fr, -0.05, L + 0.05, AE - 0.4, AE, -0.2, 0.02); F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.6, -0.06, 0.02);
      return;
    }
    if (annex(a, b)) { F.punch(BR, fr, 0, L, 0, 4.6, { bay: 3.4, rows: [{ y0: 1.1, y1: 3.3, w: 1.5, o: { trim: LS, frameP: WT, sashOpt: { cols: 2, rows: 2 } } }] }); F.fbox(LS, fr, -0.05, L + 0.05, 4.2, 4.6, -0.15, 0.02); return; }
    if (L < 3) { F.wall(BR, fr, 0, L, 0, E); return; }
    const south = a[1] > 17 && b[1] > 17 && L > 30;
    const extra = [];
    if (south) extra.push({ u: L / 2, w: 4.4, y0: 0, y1: 4.2, arch: true, noGlass: true });
    F.punch(BR, fr, 0, L, 0, E, { bay: 4.9, rows: [arched], margin: 0.8, extra, skipBay: south ? (k, u) => Math.abs(u - L / 2) < 3.5 : null });
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.7, -0.08, 0.02);
    F.fbox(TC, fr, -0.08, L + 0.08, E - 0.7, E, -0.3, 0.02);                            // terracotta cornice
    if (south) {
      // big arched entrance with terracotta surround, doors, and five animal-head medallions
      F.archBand(TC, fr, L / 2, 4.2, 2.2, 2.75, 0.12);
      for (const s of [-1, 1]) F.fbox(TC, fr, L / 2 + s * 2.47 - 0.28, L / 2 + s * 2.47 + 0.28, 0, 4.2, -0.12, 0.02);
      F.door(fr, L / 2, 0.3, { w: 4.4, h: 3.0, leaf: 2.4, wood: true, frameP: P('stone', '#4a3326'), leafP: P('stone', '#60422f'), pullP: P('stone', '#a88a4e') }); F.fq(F.GL, fr, L / 2 - 2.0, L / 2 + 2.0, 3.1, 4.1, 0.3);
      F.fpoly(F.GL, fr, Array.from({ length: 11 }, (_, i) => [L / 2 + Math.cos(i / 10 * Math.PI) * 2.15, 4.2 + Math.sin(i / 10 * Math.PI) * 2.15]), 0.3);
      F.hq(LS, fr, L / 2 - 2.2, L / 2 + 2.2, 0.01, 0, 0.3, 1);
      for (const [du, y, rr] of [[-9.6, 6.4, 0.55], [-4.8, 6.4, 0.55], [0, 7.55, 0.42], [4.8, 6.4, 0.55], [9.6, 6.4, 0.55]]) {
        const uu = L / 2 + du;
        F.ringBand(TC, fr, uu, y, 0.0, rr, 0.1, 14);
        F.fbox(TC, fr, uu - rr * 0.36, uu + rr * 0.36, y - rr * 0.4, y + rr * 0.36, -0.22, -0.05);
        for (const k of [-1, 1]) F.fbox(P('stone', '#c49e78'), fr, uu + k * rr * 0.45 - 0.07, uu + k * rr * 0.45 + 0.07, y + rr * 0.2, y + rr * 0.6, -0.18, -0.05);
      }
      F.fbox(TC, fr, L / 2 - 2.2, L / 2 + 2.2, 3.0, 3.45, -0.02, 0.32);
      F.letters(DK, fr, 'STOCK PAVILION', L / 2, 3.1, 0.25, 0.27, -0.03, 0.15);
      F.fbox(PAV, fr, L / 2 - 6, L / 2 + 6, -0.12, 0.05, -9, 0);                       // brick paving
    }
  });
  // roofs: broad hipped roof with a glazed monitor along the ridge; flat roofs on the half-round wings and the annex
  const r = F.roof(RF, X0, X1, Z0, Z1, E, { pitch: 0.5, ov: 0.6, type: 'hip', fascia: TC, fh: 0.25, soffit: WT });
  {
    const mx0 = -9, mx1 = 9, h0 = r.yR - 0.5, h1 = r.yR + 1.2, mz = 2.4;
    F.box(RF, mx0 + 0.03, mx1 - 0.03, h0 - 2.8, h0 + 0.3, (Z0 + Z1) / 2 - mz + 0.03, (Z0 + Z1) / 2 + mz - 0.03);   // its base, 3 cm behind the glass, reaches down to the hips past the ridge's ends
    for (const s of [-1, 1]) { const z = (Z0 + Z1) / 2 + s * mz; F.quad(F.GL, [mx0, h0, z], [mx1, h0, z], [mx1, h1 - 0.3, z], [mx0, h1 - 0.3, z], [0, 0, s]); for (let x = mx0; x <= mx1; x += 1.6) F.box(WT, x - 0.05, x + 0.05, h0, h1 - 0.3, z - 0.05, z + 0.05); }
    F.roof(RF, mx0, mx1, (Z0 + Z1) / 2 - mz, (Z0 + Z1) / 2 + mz, h1 - 0.3, { pitch: 0.5, ov: 0.4, type: 'hip', soffit: WT });
    for (const x of [mx0, mx1]) for (const s of [-1, 1]) F.quad(F.GL, [x, h0, (Z0 + Z1) / 2 - mz], [x, h0, (Z0 + Z1) / 2 + mz], [x, h1 - 0.3, (Z0 + Z1) / 2 + mz], [x, h1 - 0.3, (Z0 + Z1) / 2 - mz], [s * (x > 0 ? 1 : -1), 0, 0]);
  }
  for (const s of [-1, 1]) {
    const pts = ring.filter(([x, z]) => s * x > 24.2 && z > -20.5 && z < 11);
    const hull = s < 0 ? [[-23.95, 10.58], ...pts.filter(([x]) => x < -24.7), [-23.31, -17.82]] : [[24.69, -18.07], ...pts.filter(([x]) => x > 24.8), [24.65, 10.63]];
    // the hall's own end wall above the wing's roof (the outline has no edge there)
    const a = hull[0], b = hull[hull.length - 1], we = F.edge(b, a);
    F.wall(BR, we, 0, we.L, AE - 0.4, E); F.fbox(TC, we, 0, we.L, E - 0.7, E, -0.3, 0.02);
    F.flatPoly(MEM, hull, AE - 0.05);
    F.ext(TC, F.offset(F.wind(hull), 0.06), AE - 0.3, AE + 0.12, [F.offset(F.wind(hull), -0.35)]);
  }
  F.flatRoof(F.rr(-34.6, -17.0, 14.0, 25.1), 4.5, 4.9, { roofP: MEM, copeP: LS });
  for (const fr of [F.edge([-23.8, 13.9], [-23.8, 17.51]), F.edge([-23.8, 17.51], [-16.95, 17.51])]) {   // the hall's corner above the annex
    F.wall(BR, fr, 0, fr.L, 4.2, E); F.fbox(TC, fr, 0, fr.L, E - 0.7, E, -0.3, 0.02);
  }
  for (const [x, z] of [[-34, -34], [36, -30], [-42, 30], [40, 26]]) F.tree(x, 0, z, 10, 'oak');
}

// ================================================================================== Temple Hoyne Buell Hall
function buell(F, P) {
  F.site(-77, 582, 0.00503);
  // From the Commons photo of the west lawn side (File:Temple Hoyne-Buell Hall.jpg) and the satellite view: the curved
  // wing is a flush curtain wall of blue-green glass in a fine white grid, three floors over a recessed ground floor
  // behind slim white round columns, with a band of frosted clerestory glass under a thin white fascia. The studio
  // blocks are buff masonry with white floor bands over a tan brick base; a grey metal-panel bay projects from the
  // north block over a white-railed terrace and steel stair.
  const BF = P('stone', '#cdbb9a'), BFd = P('stone', '#bba886'), WT = P('stone', '#f3f2ee'), WTs = P('stone', '#dcdcd7'), BR = P('brick', '#b07a58');
  const MEM = P('roof', '#7b7d7c'), DUCT = P('stone', '#9ca2a6'), MUL = P('stone', '#eeeeea'), FROST = P('stone', '#d3dcda'), MP = P('stone', '#a5aaad'), MPd = P('stone', '#8e9396');
  const WF = P('stone', '#8b9094'), AL = MUL;
  const FL = [0.0, 4.2, 8.1, 12.0], TOP = 16.0;
  const G0 = 4.2, GD = 1.8;                       // the ground floor's height and how far its glass stands back
  const ring = F.fp('w137367444');
  const curved = (a, b) => a[0] < 9 && b[0] < 9 && a[1] > -28 && b[1] > -28 && a[1] < 26 && b[1] < 26 && a[0] > -6 && b[0] > -6;
  const panelBay = (a, b) => Math.abs(a[1] + 24.9) < 0.4 && Math.abs(b[1] + 24.9) < 0.4 && Math.min(a[0], b[0]) < -20 && Math.max(a[0], b[0]) > -7.5;
  const wound = F.wind(ring);
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (curved(a, b)) {          // the curved wing: a flush glass curtain wall, recessed ground floor behind columns
      const endN = Math.min(a[1], b[1]) < -27, endS = Math.max(a[1], b[1]) > 24;
      // ground floor: glass 1.8 m back, white mullions, a white soffit under the cantilevered floors
      // (the set-back panes meet at the curve's corners, not at the slab edge's ends: that left a slit between two bays)
      const [e0, e1] = F.setback(wound, i, GD), g0 = e0, g1 = L - e1;
      F.fq(F.GL, fr, g0, g1, 0, G0, GD);
      const ng = Math.max(1, Math.round(L / 1.6)), gu = (k) => (k === 0 ? g0 : k === ng ? g1 : k * L / ng);
      const doors = Math.abs(a[1] + b[1]) < 8;   // the way in from the lawn: the middle bay of the curve, between two columns
      for (let k = 0; k <= ng; k++) F.fbox(MUL, fr, gu(k) - 0.04, gu(k) + 0.04, doors && Math.abs(k * L / ng - L / 2) < 1.6 ? 3.02 : 0, G0, GD - 0.06, GD);
      if (doors) F.door(fr, L / 2, GD - 0.04, { w: 2 * L / ng - 0.08, h: 2.95, leaf: 2.3, frameP: MUL, pullP: P('stone', '#6d7376'), pull: 'bar' });
      F.fbox(MUL, fr, g0, g1, 2.95, 3.02, GD - 0.06, GD);
      F.hq(WTs, fr, 0, L, G0 - 0.25, -0.05, GD, -1);
      F.hq(P('stone', '#c9c4b8'), fr, 0, L, 0.03, 0, GD, 1);
      if (endN || endS) {       // close the recess at the ends of the curve
        const u = (endN ? a[1] < b[1] : a[1] > b[1]) ? 0 : L;
        F.sq(WT, fr, u, 0, G0, 0, GD, u === 0 ? 1 : -1);
      }
      // slim white round columns about 6 m apart, under the slab edge
      const nc = Math.max(1, Math.round(L / 6));
      for (let k = 0; k < nc; k++) { const p = fr.P((k + 0.5) * L / nc, 0, 0.25); F.cyl(WT, 0.22, 0.22, G0 - 0.25, p[0], 0, p[2], 12); }
      // three floors of glass, floor to floor, a white slab band at each floor, thin flush mullions, one transom a floor
      F.fbox(WT, fr, -0.02, L + 0.02, G0 - 0.25, G0 + 0.3, -0.08, 0.05);
      F.fq(F.GL, fr, 0, L, G0 + 0.3, 14.4, 0.06);
      const nm = Math.max(1, Math.round(L / 1.25));
      for (let k = 0; k <= nm; k++) F.fbox(MUL, fr, k * L / nm - 0.03, k * L / nm + 0.03, G0 + 0.3, 14.4, 0.02, 0.06);
      for (const y of [7.6, 11.0]) F.fbox(WT, fr, -0.02, L + 0.02, y - 0.12, y + 0.18, -0.05, 0.05);
      for (const y0 of [G0 + 0.3, 7.78, 11.18]) F.fbox(MUL, fr, 0, L, y0 + 2.05, y0 + 2.11, 0.02, 0.06);
      // the clerestory: frosted panels under a white fascia
      F.fbox(WT, fr, -0.02, L + 0.02, 14.3, 14.6, -0.06, 0.05);
      F.fq(FROST, fr, 0, L, 14.6, TOP + 0.6, 0.05);
      const nf = Math.max(1, Math.round(L / 2.5));
      for (let k = 0; k <= nf; k++) F.fbox(MUL, fr, k * L / nf - 0.04, k * L / nf + 0.04, 14.6, TOP + 0.6, 0.0, 0.05);
      F.fbox(WT, fr, -0.04, L + 0.04, TOP + 0.6, TOP + 1.05, -0.12, 0.05);
      return;
    }
    // studio blocks: buff masonry with dark-framed studio windows, white bands at the floors, a tan brick base
    if (L < 3) { F.wall(BF, fr, 0, L, 0, TOP + 1.0); F.fbox(WT, fr, -0.04, L + 0.04, TOP + 0.9, TOP + 1.1, -0.15, 0.05); return; }
    if (panelBay(a, b)) {        // the grey metal-panel bay over a glazed ground floor, terrace rail, white steel stair
      F.wall(BF, fr, 0, L, G0, TOP + 1.0);
      F.fq(F.GL, fr, 0.4, L - 0.4, 0.9, G0 - 0.4, 0.25);
      for (let u = 0.4; u <= L - 0.39; u += (L - 0.8) / 6) F.fbox(MUL, fr, u - 0.05, u + 0.05, 0.9, G0 - 0.4, 0.15, 0.25);
      F.fbox(BR, fr, -0.02, L + 0.02, 0, 0.9, -0.05, 0.02);
      F.fbox(BF, fr, -0.02, L + 0.02, G0 - 0.4, G0, -0.02, 0.02);
      const u0 = 1.2, u1 = L - 1.6, y0 = G0 + 0.1, y1 = 12.4, D = -1.3;
      F.fbox(MP, fr, u0, u1, y0, y1, D, 0);
      for (let u = u0 + 1.2; u < u1 - 0.1; u += 1.2) F.fbox(MPd, fr, u - 0.02, u + 0.02, y0, y1, D - 0.02, D + 0.1);
      for (let y = y0 + 1.2; y < y1 - 0.1; y += 1.2) F.fbox(MPd, fr, u0, u1, y - 0.02, y + 0.02, D - 0.02, D + 0.1);
      F.fbox(WT, fr, u0 - 0.1, u1 + 0.1, y1, y1 + 0.2, D - 0.1, 0);
      // the terrace: a white rail along the base, and a steel stair down at the east end
      F.fbox(WT, fr, 0.3, L - 0.3, 1.0, 1.05, -2.4, -2.35);
      for (let u = 0.3; u <= L - 0.29; u += 1.2) F.fbox(WT, fr, u - 0.025, u + 0.025, 0, 1.0, -2.4, -2.35);
      F.fbox(WT, fr, 0.3, L - 0.3, 0.5, 0.53, -2.4, -2.36);
      for (let k = 0; k < 5; k++) F.fbox(WTs, fr, L + 0.1 + k * 0.3, L + 0.4 + k * 0.3, 0, 0.9 - k * 0.18, -2.6, -1.4);
    } else {
      const rows = FL.map((y) => ({ y0: y + 1.0, y1: y + 3.7, w: 2.6, o: { frameP: WF, sill: false, sashOpt: { cols: 2, rows: 2, meet: false } } }));
      F.punch(BF, fr, 0, L, 0, TOP + 1.0, { bay: 4.0, rows, margin: 0.6 });
      F.fbox(BR, fr, -0.02, L + 0.02, 0, 0.9, -0.05, 0.02);
    }
    for (const y of FL.slice(1)) F.fbox(WT, fr, -0.02, L + 0.02, y - 0.1, y + 0.12, -0.06, 0.02);
    F.fbox(BFd, fr, -0.02, L + 0.02, TOP - 0.2, TOP + 0.9, -0.03, 0.02);
    F.fbox(WT, fr, -0.04, L + 0.04, TOP + 0.9, TOP + 1.1, -0.15, 0.05);
  });
  F.flatPoly(MEM, ring, TOP + 0.6);
  for (const [x, z] of [[14, -20], [18, 10], [18, 30], [-12, -38]]) F.box(P('stone', '#a7abac'), x - 2, x + 2, TOP + 0.6, TOP + 2.0, z - 2, z + 2);
  // the long north-light skylight over the east studio block (satellite): a glazed ridge on a white curb
  {
    const x0 = 19.4, x1 = 22.0, z0 = -33.0, z1 = 43.0, y0 = TOP + 0.6, y1 = TOP + 1.0, yr = TOP + 1.9;
    F.box(WT, x0, x1, y0, y1, z0, z1);
    F.quad(F.GL, [x0, y1, z0], [x0, y1, z1], [(x0 + x1) / 2, yr, z1], [(x0 + x1) / 2, yr, z0], [-1, 1, 0]);
    F.quad(F.GL, [x1, y1, z1], [x1, y1, z0], [(x0 + x1) / 2, yr, z0], [(x0 + x1) / 2, yr, z1], [1, 1, 0]);
    for (const z of [z0, z1]) F.tri(WT, [x0, y1, z], [x1, y1, z], [(x0 + x1) / 2, yr, z], [0, 0, z > 0 ? 1 : -1]);
  }
  // glazed stair tower with its grey ducts, at the hinge between the curved wing and the north studio block
  {
    const cx = -3.0, cz = -31.5, w = 5.2, d = 5.2;
    F.box(F.GL, cx - w / 2, cx + w / 2, 0, TOP + 2.6, cz - d / 2, cz + d / 2);
    for (const [x0, z0, x1, z1] of [[cx - w / 2, cz - d / 2, cx + w / 2, cz - d / 2], [cx - w / 2, cz + d / 2, cx + w / 2, cz + d / 2], [cx - w / 2, cz - d / 2, cx - w / 2, cz + d / 2], [cx + w / 2, cz - d / 2, cx + w / 2, cz + d / 2]]) {
      const n = 4; for (let k = 0; k <= n; k++) { const t = k / n; F.box(AL, x0 + (x1 - x0) * t - 0.06, x0 + (x1 - x0) * t + 0.06, 0, TOP + 2.6, z0 + (z1 - z0) * t - 0.06, z0 + (z1 - z0) * t + 0.06); }
      for (let y = 0; y <= TOP + 2.6; y += 3.9) F.beam(AL, [x0, y, z0], [x1, y, z1], 0.1, 0.12);
    }
    F.box(AL, cx - w / 2 - 0.2, cx + w / 2 + 0.2, TOP + 2.6, TOP + 2.9, cz - d / 2 - 0.2, cz + d / 2 + 0.2);
    for (const dx of [-1.1, 0.9]) F.cyl(DUCT, 0.55, 0.55, TOP + 2.0, cx + dx, 0.3, cz + 0.6, 14);
  }
  // the lawn on the west runs right up to the columns (photo); its trees
  for (const [x, z] of [[-28, -6], [-30, 24], [-20, 40]]) F.tree(x, 0, z, 9, 'oak');
}
