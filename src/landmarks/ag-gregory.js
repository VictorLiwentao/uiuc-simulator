// The ACES buildings round Gregory Drive and Goodwin Avenue, modelled from photos (Wikimedia Commons, university
// pages) and a satellite view, fitted to their OSM outlines:
//  - Carl R. Woese Institute for Genomic Biology (CUH2A, 2006) and its Gatehouse: Georgian-flavoured red brick
//    pavilions with grey slate hipped roofs and tall stone-capped chimneys either end of a long three-storey glass
//    atrium (buff precast base and piers, white cornice) facing west over the Morrow Plots; the south pavilion's end
//    has a buff ground floor and a three-storey window bay between brick piers.
//  - Bevier Hall (1956): five storeys of orange-red brick with ~30 bays of punched windows over a buff stone ground
//    floor, a set-back sixth-floor ribbon of windows and a brick parapet block; the Goodwin Avenue entrance has a slim
//    flat canopy on square posts under a pierced-block grille.
//  - Louise Freer Hall (Platt & White, 1931): two tall storeys of dark red brick, round-arched windows on the upper
//    floor over 6-over-6 sashes, a steep green-grey slate hipped roof with gabled dormers, tall end chimneys with
//    corbelled caps, a limestone door surround under the central arched window; facing Goodwin across a drive loop.
//  - Edward R. Madigan Laboratory (1990s): four storeys of red brick with limestone bands and white-framed windows,
//    the Gregory Drive front a brick pediment with an oculus over a curved two-storey glass bay and a railed balcony,
//    light-grey standing-seam metal roofs on the wings, brick chimneys.
//  - Turner Hall (1961): a five-storey slab of red-brown brick piers between tall vertical window strips over a
//    recessed brick ground floor under a buff concrete podium band, a full-width grey louvred penthouse, and the new
//    glass entrance vestibule with an angled white canopy.
import { makeFacadeKit } from './facade-kit.js';

export const meta = {
  name: 'Gregory and Goodwin ACES buildings (IGB, Bevier, Freer, Madigan, Turner)',
  osm: ['w137918171', 'w137918149', 'w137918159', 'w137918148', 'w128248718', 'w137480094'],
  flyover: { r: 110, h: 40, y: 12, a0: 2.2, center: [250, 330] },
};

export function* build(kit) {
  const F = makeFacadeKit(kit);
  const { P } = F;
  yield;
  igb(F, P);
  yield;
  yield* bevier(F, P);
  yield;
  freer(F, P);
  yield;
  yield* madigan(F, P);
  yield;
  turner(F, P);
  return { object: yield* F.finishSteps() };
}

// ================================================================================== Institute for Genomic Biology
function igb(F, P) {
  F.site(198, 283, 0.0077);
  const BR = P('brick', '#86402f'), PC = P('stone', '#d6ccb5'), PCd = P('stone', '#c4baa3'), WT = P('stone', '#efede6');
  const SL = P('roof', '#7b7f83'), MUL = P('stone', '#7c8287'), DK = P('stone', '#2c3033'), MEM = P('roof', '#5b5e61');
  const E1 = 13.6;                          // pavilion eave (three tall storeys)
  const ROWS = [[1.0, 3.6], [5.3, 8.1], [9.6, 12.4]];
  const winO = { trim: PC, frameP: WT, sashOpt: { cols: 2, rows: 2 } };
  // a brick facade with buff precast ground floor and regular windows
  const pav = (fr, u0, u1, opts = {}) => {
    const rows = ROWS.slice(1).map(([y0, y1]) => ({ y0, y1, w: 1.5, o: { ...winO, lintel: { p: PC, h: 0.3 } } }));
    F.punch(BR, fr, u0, u1, 4.4, E1, { bay: opts.bay || 3.4, rows });
    F.punch(PC, fr, u0, u1, 0, 4.4, { bay: opts.bay || 3.4, rows: [{ y0: 0.6, y1: 3.8, w: 2.2, o: { frameP: MUL, sill: false, sashOpt: { cols: 2, rows: 2 } } }] });
    F.fbox(PCd, fr, u0, u1, 4.25, 4.6, -0.12, 0.02);
    F.fbox(WT, fr, u0 - 0.1, u1 + 0.1, E1 - 0.6, E1, -0.35, 0.02);
  };
  // ---- south pavilion: x -29.1..12.6, z 30.6..51.8 (+ the stub to x 28 at z 30.6..43.6)
  {
    const x0 = -29.1, x1 = 12.6, z0 = 30.6, z1 = 51.8;
    // west end (toward the Morrow Plots): brick piers framing a three-storey window bay over a buff ground floor
    const fr = F.frame(x0, z0, -1, 0), L = z1 - z0, uc = L / 2;
    F.wall(PC, fr, 0, L, 0, 4.4, [-6.2, 6.2].map((du) => ({ u: uc + du, w: 2.8, y0: 0.6, y1: 3.9 })).concat({ u: uc, w: 6.8, y0: 0, y1: 4.1, noGlass: true })); F.fbox(PCd, fr, 0, L, 4.25, 4.6, -0.12, 0.02);
    F.door(fr, uc, 0.2, { w: 6.8, h: 4.1, leaf: 2.3, frameP: MUL, pull: 'bar' });
    const holes = [{ u: uc, w: 5.8, y0: 4.6, y1: E1 - 1.1, noGlass: false, D: 0.35 }];
    for (const du of [-6.2, 6.2]) for (const [y0, y1] of ROWS.slice(1)) F.win(holes, fr, uc + du, y0, y1, 1.6, { ...winO, lintel: { p: PC, h: 0.3 } });
    F.wall(BR, fr, 0, L, 4.4, E1, holes);
    for (let k = 1; k < 4; k++) F.fbox(MUL, fr, uc - 2.9 + k * 1.45 - 0.05, uc - 2.9 + k * 1.45 + 0.05, 4.6, E1 - 1.1, 0.2, 0.35);
    for (const y of [8.3, 8.6]) F.fbox(MUL, fr, uc - 2.9, uc + 2.9, y, y + 0.1, 0.2, 0.35);
    for (const s of [-1, 1]) F.fbox(BR, fr, uc + s * 3.6 - 0.55, uc + s * 3.6 + 0.55, 4.4, E1, -0.35, 0.02);   // brick piers
    F.fbox(WT, fr, -0.1, L + 0.1, E1 - 0.6, E1, -0.35, 0.02);
    // long south and north sides
    pav(F.frame(x0, z1, 0, 1), 0, x1 - x0);
    pav(F.frame(28.16, 43.6, 1, 0), 0, 43.6 - z0);
    pav(F.frame(x1, 43.6, 0, 1), 0, 28.16 - x1);
    pav(F.frame(x1, z1, 1, 0), 0, z1 - 43.6);
    pav(F.frame(-9.2, z0, 0, -1), 0, -9.2 - x0);
    F.roof(SL, x0, x1, z0, z1, E1, { pitch: 0.62, ov: 0.6, type: 'hip', fascia: WT, fh: 0.3, soffit: WT });
    F.flatRoof(F.rr(x1 - 0.3, 28.16, z0, 43.6), E1 - 0.2, E1 + 0.6, { roofP: MEM, copeP: WT });
    for (const z of [36.6, 45.8]) F.chimney(BR, PC, -21.5, z, 2.4, 1.6, E1 + 3, E1 + 10.2);
  }
  // ---- north pavilion: x -4.8..16.4, z -51..-21.3
  {
    const x0 = -4.8, x1 = 16.4, z0 = -51.05, z1 = -21.3;
    pav(F.frame(x0, z0, -1, 0), 0, z1 - z0 + 0.0);
    pav(F.frame(x1, z0, 0, -1), 0, x1 - x0);
    pav(F.frame(x1, z1, 1, 0), 0, z1 - z0);
    F.roof(SL, x0, x1, z0, z1, E1, { pitch: 0.62, ov: 0.6, type: 'hip', fascia: WT, fh: 0.3, soffit: WT });
    for (const z of [-44, -28]) F.chimney(BR, PC, 5.8, z, 2.4, 1.6, E1 + 5.5, E1 + 9.6);
  }
  // ---- the atrium: x -9.2, z -20..30.6, and the main block behind it (flat roofs)
  {
    const fr = F.frame(-9.2, -20.0, -1, 0), L = 50.6;
    F.fq(F.GL, fr, 0, L, 0.5, 4.1, 1.6);                                  // recessed ground floor, over a low wall
    const bays = [L / 2 - 2.3, L / 2 + 2.3]; let u0 = 0;                  // but for the doors, in the two bays under the canopy
    for (const u of [...bays, L + 1.9]) { F.fq(PC, fr, u0, u - 1.9, 0, 0.5); F.hq(PC, fr, u0, u - 1.9, 0.5, 0, 1.6, 1); u0 = u + 1.9; }
    for (const u of bays) { F.door(fr, u, 1.54, { w: 3.8, h: 2.9, leaf: 2.3, frameP: MUL, pull: 'bar' }); F.hq(PCd, fr, u - 1.9, u + 1.9, 0.03, 0, 1.6, 1); }
    for (let u = 2.3; u < L; u += 4.6) F.fbox(PC, fr, u - 0.4, u + 0.4, 0, 4.3, -0.05, 1.6);
    F.hq(PCd, fr, 0, L, 4.1, -0.05, 1.6, -1);
    F.fbox(PC, fr, 0, L, 4.1, 4.6, -0.12, 0.3);
    F.fq(F.GL, fr, 0, L, 4.6, 11.4, 0.1);                                 // two storeys of curtain wall
    for (let u = 0; u <= L + 0.01; u += L / 22) F.fbox(MUL, fr, u - 0.06, u + 0.06, 4.6, 11.4, -0.12, 0.1);
    for (const y of [6.9, 9.0]) F.fbox(MUL, fr, 0, L, y, y + 0.1, -0.12, 0.1);
    F.fbox(WT, fr, -0.2, L + 0.2, 11.4, 12.6, -0.4, 0.05);               // white cornice
    // entrance canopy (glass on steel arms) at the middle
    F.fbox(MUL, fr, L / 2 - 4, L / 2 + 4, 3.6, 3.8, -3.2, 1.6); F.fbox(F.GL, fr, L / 2 - 3.9, L / 2 + 3.9, 3.8, 3.85, -3.1, 1.5);
    F.flatRoof(F.rr(-9.2, 28.16, -21.3, 30.6), 12.4, 12.9, { roofP: MEM, copeP: WT });
    // the main block rises behind the atrium: brick parapet storey and a skylight
    F.box(BR, -1.5, 28.16, 12.4, 16.2, -21.3, 30.6);
    F.flatRoof(F.rr(-1.5, 28.16, -21.3, 30.6), 16.25, 16.8, { roofP: MEM, copeP: WT });
    F.box(PCd, 6, 14, 16.2, 17.6, -6, 6); F.box(F.GL, 6.2, 13.8, 17.6, 18.4, -5.8, 5.8);
    // east side toward Bevier: brick with window rows
    pav(F.frame(28.16, 30.6, 1, 0), 0, 51.9);
    pav(F.frame(28.16, -21.3, 0, -1), 0, 11.76);
  }
  // ---- the Gatehouse: x ±18 round (162, 251), brick under a hipped slate roof
  {
    F.site(162, 251, 0.0084);
    const x0 = -18.1, x1 = 17.55, z0 = -10.15, z1 = 10.4, E = 9.4;
    const rowsG = [{ y0: 0.6, y1: 3.4, w: 2.0, o: { trim: PC, frameP: MUL, sashOpt: { cols: 2, rows: 2 } } }, { y0: 5.0, y1: 7.8, w: 1.5, o: { ...winO, lintel: { p: PC, h: 0.3 } } }];
    for (const [fr, L] of [[F.frame(x0, z0, -1, 0), z1 - z0], [F.frame(x1, z0, 0, -1), x1 - x0], [F.frame(x1, z1, 1, 0), z1 - z0], [F.frame(x0, z1, 0, 1), x1 - x0]]) {
      F.punch(BR, fr, 0, L, 0, E, { bay: 3.6, rows: rowsG });
      F.fbox(PC, fr, 0, L, 0, 0.5, -0.06, 0.02); F.fbox(PC, fr, 0, L, 4.3, 4.6, -0.1, 0.02);
      F.fbox(WT, fr, -0.1, L + 0.1, E - 0.5, E, -0.3, 0.02);
    }
    F.roof(SL, x0, x1, z0, z1, E, { pitch: 0.62, ov: 0.55, type: 'hip', fascia: WT, fh: 0.28, soffit: WT });
    F.chimney(BR, PC, -8, 0, 1.6, 2.2, E + 3, E + 7.4); F.chimney(BR, PC, 8, 0, 1.6, 2.2, E + 3, E + 7.4);
    F.site(198, 283, 0.0077);
  }
  // hedges along the plots and trees
  for (let z = -48; z < 50; z += 2.2) if (Math.abs(z - 5) > 6) F.shrub(-14.5, 0, z, 1.1, 1.6, [0.8, 0.92, 0.8]);
  for (const z of [-30, -10, 18, 26]) F.tree(-12.5, 0, z, 5, 'orn');
}

// ================================================================================== Bevier Hall
function* bevier(F, P) {
  F.site(240, 283, 0.0076);
  const BR = P('brick', '#9a4a35'), ST = P('stone', '#d3c9b3'), STd = P('stone', '#bfb59f'), WT = P('stone', '#eeede8');
  const MEM = P('roof', '#8c8d8c'), DK = P('stone', '#2b2e31'), MUL = P('stone', '#c9cbc8');
  const FL = 3.45, G = 4.2, Y5 = G + 4 * FL, Y6 = Y5 + 3.1, YP = Y6 + 2.4;
  const rows = []; for (let i = 0; i < 4; i++) rows.push({ y0: G + i * FL + 0.95, y1: G + i * FL + 2.75, w: 1.3, o: { trim: ST, frameP: WT, sill: true, sillH: 0.08, sashOpt: { cols: 1, rows: 2 } } });
  const grow = [{ y0: 1.1, y1: 3.4, w: 2.4, o: { frameP: WT, sill: false, sashOpt: { cols: 3, rows: 2 } } }];
  const ring = F.fp('w137918159'), wr = F.wind(ring);
  yield* F.ringWallsSteps(ring, (fr, i, a, b) => {
    const L = fr.L;
    // the set-back sixth floor: a continuous ribbon of windows
    const s = 1.3, [e0, e1] = F.setback(wr, i, s), M = L - e1;
    if (M > e0) F.fq(F.GL, fr, e0, M, Y5 + 0.15, Y6 - 0.3, s + 0.1);
    for (let u = e0 + 0.05; u < M; u += 1.2) F.fbox(MUL, fr, u - 0.05, u + 0.05, Y5 + 0.15, Y6 - 0.3, s - 0.02, s + 0.1);
    if (M > e0) F.fbox(MUL, fr, e0, M, Y5 + 0.9, Y5 + 0.98, s - 0.02, s + 0.1);
    if (M > e0) F.fbox(WT, fr, e0 - 0.15 * Math.sign(e0), M + 0.15 * Math.sign(e1), Y6 - 0.3, Y6, s - 0.15, s + 0.1);
    if (L < 3) { F.wall(BR, fr, 0, L, 0, Y5); return; }
    const east = a[0] > 19 && b[0] > 19;
    F.punch(BR, fr, 0, L, G, Y5, { bay: 3.05, rows, margin: 0.6, skipBay: east ? (k, u) => Math.abs(fr.P(u, 0)[2]) < 3.1 : null });
    F.punch(ST, fr, 0, L, 0, G, { bay: 3.05 * 2, rows: grow, margin: 0.6, skipBay: east ? (k, u) => Math.abs(fr.P(u, 0)[2]) < 4.2 : null });
    F.fbox(STd, fr, -0.02, L + 0.02, G - 0.2, G + 0.12, -0.1, 0.02);
    F.fbox(ST, fr, -0.04, L + 0.04, Y5 - 0.15, Y5 + 0.15, -0.12, 0.02);
  });
  yield;
  // roof terrace at the setback, the sixth floor's roof, and the brick parapet block over the middle of the long bar
  F.flatPoly(MEM, ring, Y5 + 0.15);
  const inner = F.offset(F.wind(ring), -1.3);
  F.flatPoly(MEM, inner, Y6);
  F.box(BR, 2.2, 17.8, Y6, YP, -36, 38);
  F.flatRoof(F.rr(2.2, 17.8, -36, 38), YP + 0.05, YP + 0.25, { roofP: MEM, copeP: ST });
  for (const z of [-30, -10, 12, 30]) F.box(P('stone', '#a9acab'), 6, 9, YP, YP + 1.2, z, z + 3);
  // Goodwin Avenue entrance (east, middle): slim canopy on square posts, pierced-block grille panel above
  {
    const fr = F.frame(19.31, 0, 1, 0), uc = 0;
    F.fbox(DK, fr, uc - 2.5, uc + 2.5, 0, 3.2, -0.1, 0.3);
    F.door(fr, uc, -0.11, { w: 4.8, h: 2.65, y0: 0.45, leaf: 2.2, frameP: MUL, pullP: DK, pull: 'bar' });
    F.fbox(WT, fr, uc - 4.2, uc + 4.2, 3.3, 3.55, -4.0, 0.02);
    for (const du of [-3.8, -1.3, 1.3, 3.8]) F.fbox(WT, fr, uc + du - 0.14, uc + du + 0.14, 0, 3.3, -3.8, -3.5);
    F.fbox(ST, fr, uc - 2.3, uc + 2.3, G + 0.3, G + 2 * FL - 0.2, -0.08, 0.02);
    for (let y = G + 0.5; y < G + 2 * FL - 0.4; y += 0.48) for (let u = uc - 2.05; u < uc + 2.1; u += 0.48) F.fq(DK, fr, u - 0.15, u + 0.15, y, y + 0.3, -0.1);
    for (let i = 0; i < 3; i++) F.fbox(ST, fr, uc - 3.2 - i * 0.3, uc + 3.2 + i * 0.3, 0, 0.45 - i * 0.15, -4.2 - i * 0.35, -0.01);
    // the black lawn sign
    F.fbox(DK, fr, uc + 5.9, uc + 8.0, 0.35, 1.15, -3.6, -3.5); for (const u of [6.1, 7.8]) F.fbox(DK, fr, uc + u - 0.05, uc + u + 0.05, -0.1, 0.35, -3.59, -3.51);
    F.letters(WT, fr, 'BEVIER HALL', uc + 6.95, 0.65, 0.2, 0.17, -3.61, 0.16);
  }
  for (let z = -46; z <= 46; z += 10) if (Math.abs(z) > 8) F.tree(27, 0, z, 9, z % 20 ? 'maple' : 'oak');
  for (let z = -45; z < 46; z += 2.0) if (Math.abs(z) > 5) F.shrub(20.4, 0, z, 0.9, 1.3, [0.85, 0.95, 0.85]);
}

// ================================================================================== Louise Freer Hall
function freer(F, P) {
  F.site(380, 278, 0.0045);
  const BR = P('brick', '#6f3027'), LS = P('stone', '#d3c8b0'), WT = P('stone', '#ecebe5'), SL = P('roof', '#5f6e69');
  const DK = P('stone', '#2b2e31'), MEM = P('roof', '#7c7e7c');
  const E = 11.2;                                   // eave
  const low = { y0: 1.3, y1: 3.6, w: 1.45, o: { trim: LS, frameP: WT, sashOpt: { cols: 3, rows: 4 } } };
  const arch = { y0: 5.4, y1: 8.6, w: 1.75, o: { trim: LS, frameP: WT, arch: true, sashOpt: { cols: 3, rows: 4 } } };
  const up = { y0: 5.6, y1: 8.9, w: 1.45, o: { trim: LS, frameP: WT, sashOpt: { cols: 3, rows: 4 } } };
  const wallWith = (fr, L, upper = up, skip = null) => {
    F.punch(BR, fr, 0, L, 0, E, { bay: 4.6, rows: [low, upper], margin: 0.8, skipBay: skip });
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.08, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, E - 0.45, E, -0.3, 0.02);
  };
  // the long west front on the Goodwin side, with the central entrance
  const X0 = -26.79, Z0 = -23.82, Z1 = 42.58, X1 = -1.5;
  {
    const fr = F.frame(X0, Z0, -1, 0), L = Z1 - Z0, uc = L / 2;
    const n = 14, b = (L - 1.6) / n, holes = [];
    for (let k = 0; k < n; k++) {
      const u = 0.8 + b * (k + 0.5);
      if (Math.abs(u - uc) < b * 0.6) continue;
      F.win(holes, fr, u, low.y0, low.y1, low.w, low.o); F.win(holes, fr, u, arch.y0, arch.y1, arch.w, arch.o);
    }
    // centre: door in a limestone surround, a carved panel, the central arched window
    holes.push({ u: uc, w: 2.0, y0: 0.6, y1: 3.4, noGlass: true });
    F.win(holes, fr, uc, arch.y0, arch.y1, 2.0, { ...arch.o });
    F.wall(BR, fr, 0, L, 0, E, holes);
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.08, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, E - 0.45, E, -0.3, 0.02);
    for (const s of [-1, 1]) F.fbox(LS, fr, uc + s * 1.375 - 0.375, uc + s * 1.375 + 0.375, 0, 4.4, -0.35, 0.02);
    F.fbox(LS, fr, uc - 1.0, uc + 1.0, 3.4, 4.4, -0.35, 0.02); F.fbox(LS, fr, uc - 1.0, uc + 1.0, 0, 0.6, -0.35, 0.1);
    F.door(fr, uc, 0.05, { w: 2.0, h: 2.8, y0: 0.6, wood: true, frameP: WT, pullP: DK });
    F.fbox(LS, fr, uc - 1.95, uc + 1.95, 4.4, 4.75, -0.45, 0.02);
    F.fbox(LS, fr, uc - 1.2, uc + 1.2, 4.75, 5.15, -0.3, 0.02);                       // carved panel under the window
    F.fbox(P('stone', '#c4b89e'), fr, uc - 0.9, uc + 0.9, 4.8, 5.1, -0.33, -0.28);
    F.archBand(LS, fr, uc, arch.y1, 1.0, 1.25, 0.06);
    for (const du of [-1, 1]) F.fbox(LS, fr, uc + du * 1.13 - 0.12, uc + du * 1.13 + 0.12, arch.y0 - 0.1, arch.y1, -0.06, 0.02);
    for (let i = 0; i < 3; i++) F.fbox(LS, fr, uc - 2.4 - i * 0.3, uc + 2.4 + i * 0.3, 0, 0.6 - i * 0.2, -0.36 - (i + 1) * 0.36, -0.3);
    // arch keystones on the upper windows
    for (const h of holes) if (h.arch && h.u !== uc) { F.archBand(LS, fr, h.u, h.y1, h.w / 2, h.w / 2 + 0.16, 0.04, 8); F.fbox(LS, fr, h.u - 0.13, h.u + 0.13, h.y1 + h.w / 2 - 0.08, h.y1 + h.w / 2 + 0.3, -0.07, 0.02); }
  }
  // the other sides of the main bar and the north wing (gymnasium) and link
  wallWith(F.frame(X1, Z1, 1, 0), Z1 + 17.6, up);
  wallWith(F.frame(-1.62, -17.6, 0, 1), 9.2);
  F.wall(BR, F.frame(7.56, -17.57, -1, 0), 0, 3.8, 0, E);
  wallWith(F.frame(X0, Z1, 0, 1), X1 - X0, arch);
  wallWith(F.frame(-24.8, -35.35, -1, 0), 11.5);
  F.wall(BR, F.frame(-24.79, Z0, 0, -1), 0, 2.0, 0, E);
  // the entrance porch at the north-west (one storey, flat roof)
  {
    const x0 = -18.72, x1 = -14.52, z0 = -41.08, z1 = -35.37;
    const fr = F.frame(x1, z0, 0, -1);
    F.wall(LS, fr, 0, x1 - x0, 0, 4.6, [{ u: 2.1, w: 1.8, y0: 0.4, y1: 3.2 }]);
    F.wall(BR, F.frame(x0, z0, -1, 0), 0, z1 - z0, 0, 4.6); F.wall(BR, F.frame(x1, z1, 1, 0), 0, z1 - z0, 0, 4.6);
    F.flatRoof(F.rr(x0, x1, z0, z1), 4.5, 4.9, { roofP: MEM, copeP: LS });
    wallWith(F.frame(6.26, -35.37, 0, -1), 20.8);
    wallWith(F.frame(-18.74, -35.39, 0, -1), 6.05);
  }
  // gymnasium wing x 6.3..28.2, z -42..-13.8 (taller hall windows)
  {
    const gx0 = 6.28, gx1 = 28.16, gz0 = -41.97, gz1 = -13.77;
    const tall = { y0: 2.0, y1: 8.6, w: 2.2, o: { trim: LS, frameP: WT, arch: true, sashOpt: { cols: 4, rows: 6, meet: false } } };
    for (const [fr, L] of [[F.frame(gx1, gz0, 0, -1), gx1 - gx0], [F.frame(gx1, gz1, 1, 0), gz1 - gz0], [F.frame(7.56, gz1, 0, 1), gx1 - 7.56]]) {
      F.punch(BR, fr, 0, L, 0, E, { bay: 4.6, rows: [tall], margin: 0.8 });
      F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.08, 0.02); F.fbox(LS, fr, -0.05, L + 0.05, E - 0.45, E, -0.3, 0.02);
    }
    F.wall(BR, F.frame(gx0, gz0, -1, 0), 0, -35.37 - gz0, 0, E);
    F.roof(SL, gx0, gx1, gz0, gz1, E, { pitch: 0.95, ov: 0.5, type: 'hip', fascia: WT, fh: 0.25, soffit: WT });
  }
  // north link x -24.8..6.3, z -35.4..-23.8
  F.roof(SL, -24.8, 6.3, -35.4, -17.6, E, { pitch: 0.95, ov: 0.5, type: 'hip', fascia: WT, fh: 0.25, soffit: WT });
  // main roof with dormers and the two tall end chimneys
  const r = F.roof(SL, X0, X1, Z0 - 1, Z1, E, { pitch: 0.95, ov: 0.5, type: 'hip', fascia: WT, fh: 0.25, soffit: WT });
  {
    const fr = F.frame(X0, Z0, -1, 0), L = Z1 - Z0;
    for (let k = 0; k < 8; k++) { const u = 5.0 + k * (L - 10) / 7; F.dormer(fr, u, E + 1.0, 1.6, 1.7, 1.3, { wallP: WT, roofP: SL, trimP: WT, pitchBack: 0.95, yEave: E }); }
    const fe = F.frame(X1, Z1, 1, 0);
    for (let k = 0; k < 6; k++) { const u = 5.0 + k * (L - 24) / 5; F.dormer(fe, u, E + 1.0, 1.6, 1.7, 1.3, { wallP: WT, roofP: SL, trimP: WT, pitchBack: 0.95, yEave: E }); }
  }
  for (const z of [Z0 + 1.2, Z1 - 1.2]) {
    F.chimney(BR, LS, X0 + 3.5, z, 2.2, 1.6, E - 1, r.yR + 2.6);
    for (let k = 0; k < 4; k++) F.box(LS, X0 + 3.5 - 0.95 + k * 0.62, X0 + 3.5 - 0.65 + k * 0.62, r.yR + 2.74, r.yR + 3.15, z - 0.6, z + 0.6);
  }
  // the drive loop's island trees and the hedge along the front
  for (const z of [-8, 28]) F.tree(X0 - 14, 0, z, 9.5, 'oak');
  for (let z = Z0; z < Z1; z += 2.2) if (Math.abs(z - (Z0 + Z1) / 2) > 4) F.shrub(X0 - 1.6, 0, z, 0.9, 1.4, [0.8, 0.92, 0.8]);
}

// ================================================================================== Madigan Laboratory
function* madigan(F, P) {
  F.site(287, 392, 0.0032);
  const BR = P('brick', '#8f4532'), LS = P('stone', '#d7cdb8'), LSd = P('stone', '#c7bca5'), WT = P('stone', '#efeee9');
  const SS = P('roof', '#c3c8cb'), DK = P('stone', '#2b2e31'), MUL = P('stone', '#dfe0dc'), RL = P('stone', '#2e3134');
  const E = 16.0;
  const rows = [[1.0, 3.3], [5.0, 7.3], [8.8, 11.1], [12.6, 14.9]].map(([y0, y1], i) => ({ y0, y1, w: 1.45, o: { trim: LS, frameP: WT, sashOpt: { cols: 2, rows: i === 0 ? 2 : 3, meet: false }, lintel: { p: LS, h: 0.25 } } }));
  const ring = F.fp('w128248718');
  const isCentre = (a, b) => Math.abs(a[0]) < 11 && Math.abs(b[0]) < 11 && a[1] < -5 && b[1] < -5;
  yield* F.ringWallsSteps(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (isCentre(a, b) && Math.abs(a[1] - b[1]) < 1) return;   // drawn below
    if (L < 4) { F.wall(BR, fr, 0, L, 0, E); F.fbox(LS, fr, 0, L, 0, 0.8, -0.06, 0.02); return; }
    F.punch(BR, fr, 0, L, 0, E, { bay: 3.3, rows, margin: 0.5 });
    F.fbox(LS, fr, -0.03, L + 0.03, 0, 0.8, -0.06, 0.02);
    for (const y of [4.2, 11.9]) F.fbox(LS, fr, -0.03, L + 0.03, y, y + 0.3, -0.08, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, E - 0.5, E, -0.25, 0.02);
  });
  yield;
  // roofs: standing-seam gables on the wings (ridges north-south) and the centre bar (east-west)
  const RO = { pitch: 0.45, ov: 0.6, type: 'gable', fascia: WT, fh: 0.3, soffit: WT };
  F.roof(SS, -51.8, -31.2, -23, 25.7, E, { ...RO, axis: 'z', gableP: BR });
  F.roof(SS, 32, 53, -23, 25.2, E, { ...RO, axis: 'z', gableP: BR });
  F.roof(SS, -31.2, 32, -1.1, 19.1, E, { ...RO, axis: 'x', gableP: BR });
  for (const x of [-46.4, 42.0]) F.flatRoof(F.rr(x - 5.3, x + 4.9, -25.9, -22.4), E + 1.6, E + 2.0, { roofP: SS, copeP: LS, wallP: BR });
  for (const x of [-46.4, 42.0]) F.box(BR, x - 5.3, x + 4.9, E - 0.5, E + 1.6, -25.9, -22.4);
  for (const x of [-20, -6, 8, 22]) F.chimney(BR, LS, x, 9, 1.4, 1.4, E + 2, E + 6.6);
  // the centre pavilion on Gregory Drive: brick pediment with an oculus over a curved two-storey glass bay
  {
    const x0 = -10.8, x1 = 10.8, z0 = -10.65, fr = F.frame(x1, z0, 0, -1), L = x1 - x0, uc = L / 2;
    const holes = [];
    for (const du of [-6.9, -3.45, 0, 3.45, 6.9]) F.win(holes, fr, uc + du, 8.9, 12.3, 2.4, { trim: LS, frameP: WT, sill: false, sashOpt: { cols: 3, rows: 3, meet: false } });
    F.wall(BR, fr, 0, L, 7.6, E, holes);
    F.wall(BR, fr, 0, uc - 7.9, 0, 7.6); F.wall(BR, fr, uc + 7.9, L, 0, 7.6);   // beside the glass bay, down to the ground
    F.fbox(LS, fr, -0.05, L + 0.05, E - 0.5, E, -0.25, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, 12.6, 12.9, -0.08, 0.02);
    // pediment: brick tympanum, limestone raking cornices, oculus
    const rise = 6.0, ap = E + rise;
    F.fpoly(BR, fr, [[0, E], [L, E], [uc, ap]], 0);
    for (const s of [-1, 1]) F.beam(LS, fr.P(uc - s * (uc + 0.5), E - 0.1, -0.3), fr.P(uc, ap + 0.15, -0.3), 0.4, 0.6, fr.n);
    F.fbox(LS, fr, -0.5, L + 0.5, E - 0.15, E + 0.2, -0.5, 0.02);
    F.ringBand(LS, fr, uc, E + 2.6, 1.05, 1.35, 0.1);
    F.fpoly(F.GL, fr, Array.from({ length: 16 }, (_, i) => [uc + Math.cos(i / 16 * Math.PI * 2) * 1.06, E + 2.6 + Math.sin(i / 16 * Math.PI * 2) * 1.06]), 0.05);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI; F.fq(WT, fr, uc - Math.cos(a) * 1.05 - 0.03, uc + Math.cos(a) * 1.05 + 0.03, E + 2.57, E + 2.63, 0.02); }
    F.roof(SS, x0, x1, z0, -1.0, E, { pitch: rise / (L / 2 + 0.6), ov: 0.6, type: 'gable', axis: 'z', gableP: BR, fascia: WT, soffit: WT });
    // the curved glass bay between brick piers (two storeys) and the railed balcony on top of it
    const c = 16, sg = 2.4, R = (c * c / 4 + sg * sg) / (2 * sg), zc = z0 - sg + R, A = Math.asin(c / 2 / R), segs = 10;
    const ang = (t) => -A + 2 * A * t, pt = (t, r = R) => [Math.sin(ang(t)) * r, zc - Math.cos(ang(t)) * r];
    for (let i = 0; i < segs; i++) {
      const [ax, az] = pt(i / segs), [bx, bz] = pt((i + 1) / segs), am = ang((i + 0.5) / segs);
      F.quad(F.GL, [ax, 0.4, az], [bx, 0.4, bz], [bx, 7.3, bz], [ax, 7.3, az], [Math.sin(am), 0, -Math.cos(am)]);
      F.beam(MUL, [ax, 2.6, az - 0.03], [bx, 2.6, bz - 0.03], 0.08, 0.08);
      F.beam(MUL, [ax, 5.4, az - 0.03], [bx, 5.4, bz - 0.03], 0.08, 0.08);
    }
    for (let k = 0; k <= 5; k++) { const [px, pz] = pt(k / 5, R + 0.2); F.boxr(BR, px, pz, 1.0, 1.0, 0, 7.3, -ang(k / 5)); F.boxr(LS, px, pz, 1.1, 1.1, 3.75, 4.05, -ang(k / 5)); }
    for (let i = 0; i < segs; i++) { const [ax, az] = pt(i / segs, R + 0.25), [bx, bz] = pt((i + 1) / segs, R + 0.25); F.beam(LS, [ax, 7.15, az], [bx, 7.15, bz], 0.8, 0.35); }
    const outline = []; for (let i = 0; i <= segs; i++) outline.push(pt(i / segs, R + 0.75)); outline.push([8, z0 + 0.1], [-8, z0 + 0.1]);
    F.ext(LS, outline, 7.3, 7.6);
    for (let i = 0; i < segs; i++) { const [ax, az] = pt(i / segs, R + 0.6), [bx, bz] = pt((i + 1) / segs, R + 0.6); F.beam(RL, [ax, 8.6, az], [bx, 8.6, bz], 0.06, 0.06); for (let t = 0; t < 1; t += 0.2) F.cyl(RL, 0.018, 0.018, 1.0, ax + (bx - ax) * t, 7.6, az + (bz - az) * t, 4); }
    for (const sx of [-1, 1]) F.box(BR, sx * 9.4 - 0.8, sx * 9.4 + 0.8, 7.6, 8.8, z0 - 1.0, z0);
    // the doors in the middle of the bay, steps, planters with spheres
    const fd = F.frame(1.22, pt(0.5)[1] - 0.12, 0, -1);
    F.door(fd, 1.22, 0, { w: 2.44, h: 2.7, y0: 0.45, leaf: 2.25, frameP: DK, pull: 'bar' }); F.fbox(DK, fd, 0, 2.44, 3.15, 3.25, -0.06, 0.2);
    F.box(LS, -9, 9, 0, 0.45, pt(0.5)[1] - 0.6, pt(0.5)[1] + 0.05);
    for (let i = 0; i < 3; i++) F.box(LS, -9 - i * 0.4, 9 + i * 0.4, 0, 0.45 - i * 0.15, pt(0.5)[1] - 1.4 - i * 0.4, pt(0.5)[1] - 0.6 - i * 0.4);
    for (const x of [-16, 16]) { F.box(LS, x - 0.6, x + 0.6, 0, 1.3, -14.5, -13.3); F.sphere(LS, 0.45, x, 1.75, -13.9); }
  }
  for (let x = -48; x <= 50; x += 12) if (Math.abs(x) > 14) F.tree(x, 0, -30.5, 10, 'maple');
}

// ================================================================================== Turner Hall
function turner(F, P) {
  F.site(252, 485, 0.0075);
  const BR = P('brick', '#7c3b2f'), CN = P('stone', '#b8ad97'), CNd = P('stone', '#a39985'), MUL = P('stone', '#8b9296');
  const PEN = P('stone', '#9ba1a4'), PENd = P('stone', '#7f8588'), MEM = P('roof', '#6e706f'), WT = P('stone', '#f1f1ee'), DK = P('stone', '#2b2e31');
  const SX0 = -16, SX1 = 24.3, SZ0 = -12.8, SZ1 = 30.2;      // the slab
  const G = 4.6, TOP = 22.6, PH = 26.2;
  // podium: brick ground floor recessed behind a buff concrete fascia, round the slab on the west and south
  const pod = F.fp('w137480094'), pr = F.wind(pod);
  F.ringWalls(pod, (fr, i) => {
    const L = fr.L, [e0, e1] = F.setback(pr, i, 1.5);
    F.fbox(CN, fr, 0, L, G - 1.1, G + 0.03, -0.05, 0.6);   // a lip 3 cm over the membrane (level with it, they fought)
    const n = Math.max(1, Math.round(L / 6));
    for (let k = 0; k < n; k++) {
      const u0 = k ? L * k / n + 0.2 : e0 > 0 ? e0 : e0 + 0.02, u1 = k < n - 1 ? L * (k + 1) / n - 0.2 : L - e1;
      if (u1 - u0 < 0.3) continue;
      if (k % 2) F.fbox(BR, fr, u0, u1, 0, G - 1.1, 1.2, 1.6); else { F.fq(F.GL, fr, u0, u1, 0, G - 1.1, 1.5); F.fbox(MUL, fr, (u0 + u1) / 2 - 0.04, (u0 + u1) / 2 + 0.04, 0, G - 1.1, 1.4, 1.5); }
      const uc = k || e0 <= 0 ? L * k / n : 1.15;
      F.fbox(CNd, fr, uc - 0.25, uc + 0.25, 0, G - 1.1, 0.9, 1.4);
    }
    F.hq(CNd, fr, 0, L, G - 1.1, 0, 1.6, -1);
  });
  F.flatPoly(MEM, pod, G);
  // the slab: brick piers alternating with tall continuous window strips
  for (const [fr, L] of [[F.frame(SX0, SZ0, -1, 0), SZ1 - SZ0], [F.frame(SX1, SZ1, 1, 0), SZ1 - SZ0], [F.frame(SX1, SZ0, 0, -1), SX1 - SX0], [F.frame(SX0, SZ1, 0, 1), SX1 - SX0]]) {
    const n = Math.round(L / 5.4), b = L / n;
    F.fq(F.GL, fr, 0, L, G, TOP - 0.6, 0.25);
    for (let k = 0; k < n; k++) {
      const u = b * k;
      F.fbox(BR, fr, u + 0.1, u + b - 2.3, G, TOP, -0.05, 0.25);                       // brick pier
      for (const du of [b - 2.2, b - 1.1]) F.fbox(CN, fr, u + du - 0.06, u + du + 0.06, G, TOP - 0.6, 0.0, 0.25);
      for (let y = G + 0.9; y < TOP - 1; y += 3.5) F.fbox(CNd, fr, u + b - 2.2, u + b, y, y + 0.55, 0.05, 0.25);   // spandrels
    }
    F.fbox(BR, fr, L - 0.1, L + 0.05, G, TOP, -0.05, 0.25);
    F.fbox(CN, fr, -0.1, L + 0.1, TOP - 0.6, TOP, -0.15, 0.02);
  }
  F.flatPoly(MEM, F.rr(SX0, SX1, SZ0, SZ1), TOP - 0.1);
  // full-width louvred penthouse
  {
    const x0 = SX0 + 1.2, x1 = SX1 - 1.2, z0 = SZ0 + 6, z1 = SZ1 - 6;
    F.box(PEN, x0, x1, TOP, PH, z0, z1);
    F.box(PENd, x0 - 0.15, x1 + 0.15, PH, PH + 0.3, z0 - 0.15, z1 + 0.15);
    for (const [fr, L] of [[F.frame(x0, z0, -1, 0), z1 - z0], [F.frame(x1, z1, 1, 0), z1 - z0], [F.frame(x1, z0, 0, -1), x1 - x0], [F.frame(x0, z1, 0, 1), x1 - x0]])
      for (let u = 0.3; u < L; u += 0.6) F.fbox(PENd, fr, u - 0.05, u + 0.05, TOP + 0.2, PH - 0.2, -0.06, 0);
    F.cyl(PENd, 0.08, 0.08, 4, x0 + 3, PH, z0 + 3, 6);
  }
  // the north wing (two storeys)
  {
    const nx0 = -3.93, nx1 = 27.57, nz0 = -36.4, nz1 = -12.8, E2 = 9.0;
    for (const [fr, L] of [[F.frame(nx0, nz0, -1, 0), nz1 - nz0], [F.frame(nx1, nz0, 0, -1), nx1 - nx0], [F.frame(nx1, nz1, 1, 0), nz1 - nz0]]) {
      F.punch(BR, fr, 0, L, G, E2, { bay: 3.6, rows: [{ y0: 5.4, y1: 7.8, w: 2.4, o: { frameP: MUL, sill: false, sashOpt: { cols: 2, rows: 1 } } }] });
      F.fbox(CN, fr, -0.05, L + 0.05, E2 - 0.6, E2, -0.12, 0.02);
    }
    F.flatPoly(MEM, F.rr(nx0, nx1, nz0, nz1), E2 - 0.1);
    F.box(PEN, 8, 18, E2 - 0.1, E2 + 2.0, -32, -20);
  }
  // the glass entrance vestibule (west, middle of the slab) with its angled white canopy
  {
    const fr = F.frame(-26.1, 2, -1, 0), uc = 6;
    F.fbox(MUL, fr, uc - 3.2, uc + 3.2, 0, 6.2, -3.2, 1.0);
    F.fq(F.GL, fr, uc - 3.1, uc + 3.1, 0.02, 6.1, -3.22);
    for (const du of [-2.1, -1.0, 0, 1.0, 2.1]) F.fbox(WT, fr, uc + du - 0.04, uc + du + 0.04, du ? 0 : 3.05, 6.1, -3.3, -3.18);
    F.fbox(WT, fr, uc - 3.2, uc + 3.2, 2.95, 3.05, -3.3, -3.18);
    F.door(fr, uc, -3.23, { w: 1.92, h: 2.35, y0: 0.6, leaf: 2.25, frameP: WT, pullP: DK, pull: 'bar' });
    F.quad(WT, fr.P(uc - 4.0, 6.2, -4.6), fr.P(uc + 4.0, 6.2, -4.6), fr.P(uc + 4.0, 7.3, 1.5), fr.P(uc - 4.0, 7.3, 1.5), [0, 1, 0]);
    F.quad(WT, fr.P(uc - 4.0, 6.2, -4.6), fr.P(uc - 4.0, 7.3, 1.5), fr.P(uc + 4.0, 7.3, 1.5), fr.P(uc + 4.0, 6.2, -4.6), [0, -1, 0]);
    F.fbox(WT, fr, uc - 4.0, uc + 4.0, 5.95, 6.25, -4.7, -4.4);
    for (let i = 0; i < 4; i++) F.fbox(CN, fr, uc - 3.0 - i * 0.3, uc + 3.0 + i * 0.3, 0, 0.6 - i * 0.15, -3.3 - (i + 1) * 0.35, -3.2 - i * 0.35);
  }
  for (const z of [-30, -8, 18, 34]) F.tree(-31, 0, z, 9, 'maple');
  F.shrub(-28, 0, 0, 1.0, 1.5); F.shrub(-28, 0, 12, 1.0, 1.5);
}
