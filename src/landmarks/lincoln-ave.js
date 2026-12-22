// Lincoln Avenue, modelled from a photo (Wikimedia Commons, McKinley Health Center) and satellite views, fitted to
// the OSM outlines:
//  - Alice Campbell Alumni Center (2003): three storeys of red brick over a limestone ground floor, a stone cornice
//    and parapet with tall stone-capped chimneys and glazed roof lanterns; the north front a curved bay behind a
//    limestone portico; on the south a curved two-storey limestone loggia of giant columns carrying a balcony that
//    wraps the great hall.
//  - McKinley Health Center: Georgian red brick, three storeys with white six-over-six windows, a white cornice
//    and grey slate hipped roofs lined with dormers, the south wing ending in brick gables with lunettes and
//    chimneys; facing Lincoln Avenue a one-storey entrance wing with a white pedimented porch; flat-roofed brick
//    additions to the west.
import { makeFacadeKit } from './facade-kit.js';

export const meta = {
  name: 'Lincoln Avenue (Alice Campbell Alumni Center, McKinley Health Center)',
  osm: ['w175637445', 'w126563307'],
  flyover: { r: 70, h: 30, y: 8, a0: 0.6, center: [620, -70] },
};

export function* build(kit) {
  const F = makeFacadeKit(kit);
  const { P } = F;
  yield;
  alumni(F, P, kit);
  yield;
  yield* mckinley(F, P);
  yield;
  return { object: yield* F.finishSteps() };
}

const uAt = (fr, x, z) => (x - fr.px) * fr.d[0] + (z - fr.pz) * fr.d[2];

// ================================================================================== Alice Campbell Alumni Center
function alumni(F, P, kit) {
  F.site(620, -70, 0.0137);
  const BR = P('brick', '#93442f'), LS = P('stone', '#e2d9c5'), LSd = P('stone', '#cfc5b0'), WT = P('stone', '#f2f0ea');
  const MEM = P('roof', '#8e9191'), DR = P('roof', '#4d5358'), DK = P('stone', '#2c2f33');
  const E = 13.2, G = 4.8;
  const ring = F.wind(F.fp('w175637445'));
  const main = ring.filter(([, z]) => z >= -21 && z <= 7.4);
  const iN0 = ring.findIndex(([x, z]) => Math.abs(x + 11.83) < 0.1 && Math.abs(z + 19.56) < 0.1);
  const north = ring.filter(([x, z]) => z < -19.5 && Math.abs(x) < 12);
  const south = ring.filter(([x, z]) => z > 7.0 && x > -12.5 && x < 18.6);
  void iN0;
  const opt = (w) => ({ trim: LS, frameP: WT, sashOpt: { cols: 2, rows: 3 }, lintel: { p: LS, h: 0.3 }, key: true });
  const rowsG = [{ y0: 1.3, y1: 3.9, w: 1.5, o: { ...opt(), arch: true, lintel: null, key: false, sashOpt: { cols: 2, rows: 4, meet: false } } }];
  const rowsU = [{ y0: 5.8, y1: 8.2, w: 1.45, o: opt() }, { y0: 9.6, y1: 11.6, w: 1.45, o: opt() }];
  const face = (fr, L) => {
    if (L < 2.6) { F.wall(LS, fr, 0, L, 0, G); F.wall(BR, fr, 0, L, G, E); }
    else { F.punch(LS, fr, 0, L, 0, G, { bay: 3.5, rows: rowsG.map(r => ({ ...r, skip: (k, u) => { const q = fr.P(u, 0); return q[2] < -25 && Math.abs(q[0]) < 3.2; } })), margin: 0.4 });   // none behind the north doors
      F.punch(BR, fr, 0, L, G, E, { bay: 3.5, rows: rowsU, margin: 0.4 }); }
    for (let y = 1.0; y < G - 0.2; y += 0.6) F.fbox(LSd, fr, -0.02, L + 0.02, y, y + 0.04, -0.01, 0.02);
    F.fbox(LS, fr, -0.06, L + 0.06, 0, 0.7, -0.1, 0.02);
    F.fbox(LS, fr, -0.06, L + 0.06, G, G + 0.35, -0.12, 0.02);
    F.fbox(LS, fr, -0.1, L + 0.1, E - 0.9, E - 0.5, -0.12, 0.02);
    F.fbox(LS, fr, -0.25, L + 0.25, E - 0.5, E, -0.38, 0.02);
  };
  F.ringWalls(ring, (fr, i, a, b) => {
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (mz > 7.4 && mx > -12.5 && mx < 18.6) return; // the loggia wing, below
    face(fr, fr.L);
  });
  // main block's south wall above the loggia wing's roof
  { const fr = F.frame(-12.2, 7.03, 0, 1), L = 30.5; F.punch(BR, fr, 0, L, 12.2, E, { bay: 3.5, rows: [], margin: 0.4 }); F.fbox(LS, fr, -0.25, L + 0.25, E - 0.5, E, -0.38, 0.02); }
  F.flatRoof(main, E, E + 1.0, { roofP: MEM, copeP: LS, wallP: LS });
  F.flatRoof(north, E, E + 1.0, { roofP: MEM, copeP: LS, wallP: LS });
  // glazed roof lanterns and tall chimneys
  for (const x of [-9, 9]) {
    F.box(LS, x - 2.6, x + 2.6, E, E + 1.0, -14.5, -5.5);
    F.roof(F.GL, x - 2.4, x + 2.4, -14.3, -5.7, E + 1.0, { pitch: 0.7, ov: 0.15, type: 'hip', soffit: LS });
  }
  for (const [x, z] of [[-20.5, -13], [-20.5, 1], [21.5, -13], [21.5, 1]]) F.chimney(BR, LS, x, z, 1.8, 1.1, E - 0.5, E + 4.2);
  F.rtu(P('stone', '#a7abab'), 0, -2, 6, 4, E, 1.6);
  // ---- the south loggia: giant limestone columns round the great hall, a balcony on top
  {
    const outer = F.wind(south);
    const inner = kit.offset(outer, -2.6).map(([x, z]) => [x, z < 10.2 ? 7.0 : z]);
    F.ringWalls(inner, (fr, i, a, b) => {
      if ((a[1] + b[1]) / 2 < 7.6) return;
      const L = fr.L;
      if (L < 2.2) { F.wall(LS, fr, 0, L, 0, 9.4); F.wall(BR, fr, 0, L, 9.4, 11.6); return; }
      F.punch(LS, fr, 0, L, 0, 9.4, { bay: 3.0, margin: 0.3, rows: [
        { y0: 0.45, y1: 3.6, w: 1.9, o: { trim: LS, frameP: WT, arch: true, sill: false, sashOpt: { cols: 3, rows: 4, meet: false } } },
        { y0: 5.0, y1: 7.6, w: 1.6, o: { trim: LS, frameP: WT, sashOpt: { cols: 2, rows: 3 } } }] });
      F.punch(BR, fr, 0, L, 9.4, 11.6, { bay: 3.0, margin: 0.3, rows: [{ y0: 9.45, y1: 11.1, w: 1.2, o: { trim: LS, frameP: WT, sill: false, sashOpt: { cols: 2, rows: 3 } } }] });
      F.fbox(LS, fr, -0.1, L + 0.1, 11.2, 11.6, -0.2, 0.02);
    });
    F.flatRoof(inner, 11.6, 12.2, { roofP: DR, copeP: LS, wallP: BR });
    F.ext(LS, outer, 0, 0.45, [kit.offset(outer, -2.62)]);
    F.ext(LSd, kit.offset(outer, 0.45), 0, 0.22, [kit.offset(outer, -0.02)]);
    F.ext(LS, outer, 8.5, 9.4, [inner]);
    F.ext(LS, kit.offset(outer, 0.15), 8.3, 8.55, [inner]);
    F.ringWalls(outer, (fr, i, a, b) => {
      if ((a[1] + b[1]) / 2 < 9) return;
      const L = fr.L;
      // square pier at each corner, round columns between
      const [px, pz] = [fr.P(0.45, 0, 0.45)[0], fr.P(0.45, 0, 0.45)[2]];
      F.boxr(LS, px, pz, 0.85, 0.85, 0.45, 8.3, 0);
      const n = Math.max(0, Math.round(L / 2.9) - 1);
      for (let k = 1; k <= n; k++) {
        const u = k * L / (n + 1), q = fr.P(u, 0, 0.45);
        F.boxr(LS, q[0], q[2], 0.85, 0.85, 0.45, 0.8, 0);
        F.cyl(LS, 0.34, 0.3, 7.0, q[0], 0.8, q[2], 12);
        F.boxr(LS, q[0], q[2], 0.8, 0.8, 7.8, 8.3, 0);
      }
      // balcony balustrade
      F.fbox(LS, fr, 0, L, 9.4, 9.58, 0.02, 0.3);
      F.fbox(LS, fr, 0, L, 10.28, 10.45, -0.02, 0.32);
      for (let u = 0.25; u < L - 0.1; u += 0.42) F.fbox(LS, fr, u - 0.07, u + 0.07, 9.58, 10.28, 0.09, 0.23);
    });
  }
  // ---- the north portico before the curved bay
  {
    const fr = F.frame(5.4, -29.4, 0, -1), L = 10.8, uc = L / 2;
    for (const u of [0.5, 3.75, 7.05, 10.3]) { const q = fr.P(u, 0, 0.45); F.boxr(LS, q[0], q[2], 0.8, 0.8, 0.6, 0.95, 0); F.cyl(LS, 0.3, 0.26, 3.5, q[0], 0.95, q[2], 12); F.boxr(LS, q[0], q[2], 0.75, 0.75, 4.45, 4.75, 0); }
    F.fbox(LS, fr, -0.1, L + 0.1, 4.75, 5.7, 0, 3.8);
    F.fbox(LS, fr, -0.25, L + 0.25, 5.7, 5.95, -0.15, 3.8);
    F.letters(DK, fr, 'ALICE CAMPBELL ALUMNI CENTER', uc, 5.0, 0.34, 0.33, -0.02, 0.15);
    F.fbox(LS, fr, -0.1, L + 0.1, 5.95, 6.1, 0.05, 3.6); F.fbox(LS, fr, -0.1, L + 0.1, 6.7, 6.85, 0.05, 3.6);
    for (let u = 0.2; u < L; u += 0.42) F.fbox(LS, fr, u - 0.07, u + 0.07, 6.1, 6.7, 0.12, 0.26);
    F.fbox(LS, fr, -0.3, L + 0.3, 0, 0.6, 0, 3.6);
    F.steps(LS, fr, 1.2, L - 1.2, 0.6, 3, 0.34, 0);
    const fd = F.frame(2.2, -26.25, 0, -1);
    F.door(fd, 2.2, -0.08, { w: 4.4, h: 3.3, y0: 0.6, leaf: 2.3, pull: 'bar', frameP: WT });
    for (const [a, b, y0, y1] of [[-0.18, 0, 0.6, 4.05], [4.4, 4.58, 0.6, 4.05], [0, 4.4, 3.9, 4.05]]) F.fbox(LS, fd, a, b, y0, y1, -0.2, 0.5);   // its stone surround, back to the curved wall
  }
  // planting and trees
  for (const [x, z, h, k] of [[-34, -30, 11, 'oak'], [33, -30, 10, 'maple'], [-36, 14, 10, 'maple'], [36, 16, 11, 'oak'], [-22, 30, 9, 'maple'], [26, 26, 9, 'maple']]) F.tree(x, 0, z, h, k);
  for (let x = -26; x <= 26; x += 2.4) if (Math.abs(x) > 6.5) F.shrub(x, 0, x < 0 ? -21.4 - (x < -12 ? 0 : 4.6) : -21.6 - (x > 12 ? 0 : 4.6), 0.9, 1.3, [0.8, 0.94, 0.8]);
}

// ================================================================================== McKinley Health Center
function* mckinley(F, P) {
  F.site(625, 511, 0.012);
  const BR = P('brick', '#8b4232'), LS = P('stone', '#d9cfbb'), WT = P('stone', '#f3f1ec'), SL = P('roof', '#585d63');
  const MEM = P('roof', '#7b7d7c'), DK = P('stone', '#2b2e31');
  const E = 11.0, BASE = 0.8, pitch = 0.8;
  const opt = { trim: LS, frameP: WT, sashOpt: { cols: 2, rows: 4 }, lintel: { p: BR, h: 0.32, x: 0.18, d: 0.04 }, key: false };
  const ROWS = [[1.4, 3.3], [4.9, 6.8], [8.3, 10.2]];
  const rows = (top) => ROWS.filter(([, y1]) => y1 < top - 0.4).map(([y0, y1]) => ({ y0, y1, w: 1.2, o: opt }));
  const ring = F.fp('w126563307');
  const kind = (mx, mz) => (mx > 19.5 && mz > -14.5 && mz < 4.2 ? 'entry' : mx > -4.5 && mx < 4.6 && mz < -12.1 ? 'ne' : (mx < -4.4 && mz < 7.2 && mz > -12.2) || mx < -21 ? 'flat' : 'main');
  yield* F.ringWallsSteps(ring, (fr, i, a, b) => {
    const L = fr.L, k = kind((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    const top = k === 'entry' ? 4.6 : k === 'ne' ? 8.0 : E;
    if (k === 'entry') {
      const holes = [];
      const ud = uAt(fr, 22.47, -5.1);
      if (L > 10) {
        holes.push({ u: ud, w: 2.2, y0: 0.6, y1: 3.4, noGlass: true });
        for (const s of [-1, 1]) for (const du of [3.4, 6.2]) F.win(holes, fr, ud + s * du, 1.2, 3.3, 1.2, opt);
      }
      F.wall(BR, fr, 0, L, 0, top, holes);
      if (L > 10) { F.door(fr, ud, 0.14, { w: 2.2, h: 2.8, y0: 0.6, leaf: 2.2, pull: 'bar', frameP: WT }); }   // the glazed white doors under the porch
    } else if (L < 2.5) F.wall(BR, fr, 0, L, 0, top);
    else F.punch(BR, fr, 0, L, 0, top, { bay: 3.2, rows: rows(top), margin: 0.5 });
    if (k === 'entry' && L > 10) { const u = uAt(fr, 22.47, -5.1); F.fbox(LS, fr, -0.05, u - 1.1, 0, BASE, -0.08, 0.02); F.fbox(LS, fr, u + 1.1, L + 0.05, 0, BASE, -0.08, 0.02); }
    else F.fbox(LS, fr, -0.05, L + 0.05, 0, BASE, -0.08, 0.02);
    if (k === 'main') { F.fbox(WT, fr, -0.1, L + 0.1, E - 0.55, E, -0.35, 0.02); F.fbox(WT, fr, -0.05, L + 0.05, 4.1, 4.3, -0.06, 0.02); }
    else F.fbox(LS, fr, -0.06, L + 0.06, top - 0.5, top - 0.35, -0.08, 0.02);
  });
  yield;
  // faces of the east wing and connector above the two-storey north-east block
  for (const [fr, L] of [[F.frame(4.7, -20.64, -1, 0), 8.5], [F.frame(4.7, -12.12, 0, -1), 9.05]]) {
    F.punch(BR, fr, 0, L, 8.0, E, { bay: 3.2, rows: rows(E).filter(r => r.y0 > 8), margin: 0.4 });
  }
  { // the east wing's front above the one-storey entrance wing
    const fr = F.frame(18.87, 3.65, 1, 0), L = 17.55;
    F.punch(BR, fr, 0, L, 4.55, E, { bay: 3.2, rows: rows(E).filter(r => r.y0 > 4.6), margin: 0.4 });
    F.fbox(WT, fr, 0.12, L - 0.13, E - 0.55, E, -0.35, 0.02);
  }
  // flat roofs: west bar, connector, north-east block, entrance wing
  F.flatRoof(F.rr(-33.87, -21.9, -27.8, 22.17), E, E + 0.6, { roofP: MEM, copeP: LS, wallP: BR });
  F.flatRoof([[-21.9, -12.08], [4.72, -12.12], [4.72, 5.0], [-15.97, 5.0], [-15.98, 7.1], [-21.9, 7.05]], E, E + 0.6, { roofP: MEM, copeP: LS, wallP: BR });
  F.flatRoof(F.rr(-4.35, 4.72, -20.65, -12.12), 8.0, 8.6, { roofP: MEM, copeP: LS, wallP: BR });
  F.flatRoof(F.rr(18.87, 22.47, -13.9, 3.65), 4.6, 5.0, { roofP: MEM, copeP: WT, wallP: BR });
  F.rtu(P('stone', '#a6aaab'), -28, -8, 5, 7, E, 1.8); F.rtu(P('stone', '#a6aaab'), -10, -4, 4, 4, E, 1.4);
  // slate roofs: the east wing (north-south) and the south wing (east-west, gabled ends)
  const rE = F.roof(SL, 4.7, 18.9, -33.5, 26.9, E, { pitch, ov: 0.4, type: 'hip', axis: 'z', soffit: WT });
  const rS = F.roof(SL, -7.4, 29.8, 20.7, 33.2, E, { pitch, ov: 0.4, type: 'gable', axis: 'x', gableP: BR, soffit: WT });
  for (const [x, s] of [[-7.4, -1], [29.8, 1]]) {
    for (const k of [-1, 1]) F.beam(WT, [x + s * 0.06, rS.yE + 0.05, 26.95 + k * 6.65], [x + s * 0.06, rS.yR - 0.05, 26.95], 0.45, 0.3, [1, 0, 0]);
    const fr = s > 0 ? F.frame(x, 33.2, 1, 0) : F.frame(x, 20.7, -1, 0), L = 12.5;
    F.fbox(WT, fr, -0.2, L + 0.2, E - 0.5, E, -0.3, 0.02);
    F.archBand(WT, fr, L / 2, E + 0.6, 1.2, 1.45, 0.08, 12);
    F.fpoly(F.GL, fr, Array.from({ length: 13 }, (_, i) => [L / 2 + Math.cos(i / 12 * Math.PI) * 1.2, E + 0.6 + Math.sin(i / 12 * Math.PI) * 1.2]), -0.03);
    for (const t of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) F.beam(WT, fr.P(L / 2, E + 0.6, -0.05), fr.P(L / 2 + Math.cos(t) * 1.2, E + 0.6 + Math.sin(t) * 1.2, -0.05), 0.05, 0.05, fr.n);
    F.fbox(WT, fr, L / 2 - 1.5, L / 2 + 1.5, E + 0.45, E + 0.6, -0.1, 0.02);
  }
  for (const [x, z] of [[11.8, -26], [11.8, 10]]) F.chimney(BR, LS, x, z, 1.5, 2.2, rE.yR - 2, rE.yR + 1.6);
  for (const x of [-3.5, 26]) F.chimney(BR, LS, x, 26.95, 2.2, 1.5, rS.yR - 2, rS.yR + 1.8);
  const dorm = (fr, u) => F.dormer(fr, u, E + 1.1, 1.4, 1.6, 1.3, { wallP: WT, roofP: SL, trimP: WT, pitchBack: pitch, yEave: E });
  { const fr = F.frame(18.9, 20.7, 1, 0); for (let u = 3; u < 52; u += 4.3) dorm(fr, u); }
  { const fr = F.frame(4.7, -33.5, -1, 0); for (let u = 3; u < 50; u += 4.3) dorm(fr, u); }
  { const fr = F.frame(-7.4, 33.2, 0, 1); for (let u = 3; u < 35; u += 4.3) dorm(fr, u); }
  { const fr = F.frame(29.8, 20.7, 0, -1); for (let u = 3; u < 35; u += 4.3) if (u < 9.5 || u > 26.5) dorm(fr, u); }
  // the pedimented porch on Lincoln Avenue
  {
    const zc = -5.1, x0 = 22.47, x1 = 26.5, z0 = zc - 3.5, z1 = zc + 3.5;
    F.box(LS, x0, x1 + 0.4, 0, 0.6, z0 - 0.2, z1 + 0.2);
    const fs = F.frame(x1 + 0.4, z1 + 0.2, 1, 0);
    F.steps(LS, fs, 1.2, 6.2, 0.6, 3, 0.32, 0);
    for (const z of [z0 + 0.45, zc - 1.1, zc + 1.1, z1 - 0.45]) for (const x of [x1 - 0.45]) {
      F.boxr(WT, x, z, 0.62, 0.62, 0.6, 0.85, 0); F.cyl(WT, 0.24, 0.21, 3.1, x, 0.85, z, 12); F.boxr(WT, x, z, 0.6, 0.6, 3.95, 4.15, 0);
    }
    F.box(WT, x0, x1 + 0.05, 4.15, 4.85, z0, z1);
    const fr = F.frame(x1 + 0.05, z1, 1, 0);
    F.letters(DK, fr, 'MCKINLEY HEALTH CENTER', 3.5, 4.21, 0.23, 0.245, -0.02, 0.12);      // clear of the moulding over it
    const rp = F.roof(SL, x0, x1, z0, z1, 4.85, { pitch: 0.42, ov: 0.3, type: 'gable', axis: 'x', gableP: WT, soffit: WT });
    for (const k of [-1, 1]) F.beam(WT, [x1 + 0.36, rp.yE + 0.02, zc + k * 3.8], [x1 + 0.36, rp.yR - 0.05, zc], 0.3, 0.25, [1, 0, 0]);
    F.box(WT, x1 - 0.05, x1 + 0.3, rp.yE - 0.2, rp.yE + 0.05, z0 - 0.3, z1 + 0.3);
  }
  // lamps, shrubs and trees along the drive
  for (let z = -30; z <= 18; z += 2.4) if (Math.abs(z + 5.1) > 5) F.shrub(z < -14 || z > 4 ? 20.3 : 23.6, 0, z, 0.9, 1.3, [0.8, 0.93, 0.8]);
  for (const [x, z, h, k] of [[36, -26, 11, 'oak'], [38, 16, 10, 'maple'], [-40, -20, 11, 'maple'], [-40, 14, 10, 'oak'], [-14, 30, 9, 'maple']]) F.tree(x, 0, z, h, k);
}
