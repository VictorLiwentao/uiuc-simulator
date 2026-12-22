// Gregory Drive and Sixth Street, south of the Main Quad: three buildings modelled from photos (Wikimedia Commons,
// university pages) and a satellite view, fitted to their OSM outlines.
//  - Business Instructional Facility (Pelli Clarke Pelli, 2008): a U of three four-storey bars round a garden court.
//    Dark red-brown brick with punched windows in a regular grid (white frames, limestone sills and heads), a limestone
//    belt under the fourth floor, deep low-pitched zinc roofs; the north bar's fourth floor is a continuous clerestory
//    under a wide zinc eave, the corner pavilions have limestone ground floors; a four-storey glass Commons faces the
//    court; the oval auditorium at the south-west corner is clad in limestone under a ribbed zinc roof. A long linear
//    fountain runs down the court between prairie planting. Entrances: Gregory Drive (north) and Sixth Street (east).
//  - Wohlers Hall (c. 1964): Georgian Revival red brick, four storeys over a raised limestone base, white multi-pane
//    sash windows, a limestone belt course and cornice, a slate gabled roof with pedimented ends and dormers, a
//    central east wing under a flat roof. The Sixth Street (west) entrance pavilion: a limestone door surround with a
//    broken segmental pediment and "WOHLERS HALL" lettering, reached up granite steps between two quadrant limestone
//    colonnades with urns on the cheek walls.
//  - Education Building (1960s): a recessed ground floor of red-brown brick panels and full-height glazing under a
//    heavy warm-grey precast upper storey that cantilevers all round on a ribbed soffit, a clerestory band under a thin
//    roof slab; "COLLEGE OF EDUCATION" over the glazed entrance at the north end, reached by broad steps.
import { makeFacadeKit } from './facade-kit.js';

export const meta = {
  name: 'Gregory Drive and Sixth Street (BIF, Wohlers, Education)',
  osm: ['w1112153050', 'w60961625', 'w83023683'],
  flyover: { r: 95, h: 34, y: 10, a0: 0.6, center: [-320, 416] },
};

export function* build(kit) {
  const F = makeFacadeKit(kit);
  const { P } = F;
  yield;
  bif(F, P);
  yield;
  yield* wohlers(F, P, kit);
  yield;
  education(F, P);
  yield;
  return { object: yield* F.finishSteps() };
}

// ================================================================================== Business Instructional Facility
function bif(F, P) {
  F.site(-320, 416, 0.01222);
  const BR = P('brick', '#6e3528'), BR2 = P('brick', '#743a2c'), LS = P('stone', '#d8ccb0'), LSd = P('stone', '#c9bc9f');
  const WF = P('stone', '#eceae4'), ZN = P('roof', '#7d858b'), ZNd = P('stone', '#6d757b'), MEM = P('roof', '#c4c4bf'), DK = P('stone', '#2c3034');
  const MUL = P('stone', '#8f979c'), PAVE = P('stone', '#bdb6aa'), WATER = P('glass', '-');
  const ring = F.fp('w1112153050');
  const FL = [[1.1, 3.75], [5.35, 8.15], [9.55, 12.2]];      // window rows (sill, head) on floors 1-3
  const YB = 13.0, YC = 13.55, YA = 17.1;                    // belt course bottom/top, attic eave line
  const isAud = (a, b) => (a[1] + b[1]) / 2 > 8.5 && (a[0] + b[0]) / 2 < -16;
  const isCommons = (a, b) => Math.abs(a[1] + 9.5) < 0.6 && Math.abs(b[1] + 9.5) < 0.6;
  // corner pavilions get a limestone ground floor: near the NE and NW corners and on the Sixth Street entrance bay
  const lsGround = (fr, u) => { const p = fr.P(u, 0); return (p[2] < -33 && (p[0] > 26 || p[0] < -24)) || (p[0] > 39 && p[2] > -6 && p[2] < 6); };

  // ---------------------------------------------------------------- brick walls along the outline
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (isAud(a, b)) {        // the auditorium drum: limestone with tall slot windows
      const holes = [];
      if (L > 5) holes.push({ u: L / 2, w: 0.7, y0: 1.0, y1: 9.5, D: 0.3 });
      F.wall(LS, fr, 0, L, 0, 12.4, holes, 0.3);
      for (let y = 2.6; y < 12; y += 2.6) F.fbox(LSd, fr, 0, L, y, y + 0.06, -0.015, 0.02);
      F.fbox(LSd, fr, -0.05, L + 0.05, 12.1, 12.6, -0.25, 0.05);
      return;
    }
    if (isCommons(a, b)) {    // four-storey glass Commons facing the court
      F.fq(F.GL, fr, 0, L, 0, YA - 0.2, 0.25);
      // the doors into the Commons from the court fill the middle bays up to DH: no mullion or foot rail runs through them
      const n = Math.round(L / 1.9), nd = n % 2 ? 3 : 2, da = L * (n - nd) / 2 / n, db = L * (n + nd) / 2 / n, DH = 2.8, foot = (u) => (u > da + 0.1 && u < db - 0.1 ? DH : 0);
      for (let k = 0; k <= n; k++) { const u = L * k / n; F.fbox(MUL, fr, u - 0.06, u + 0.06, foot(u), YA - 0.2, -0.12, 0.25); }
      for (const [a, b, y] of [[0, da, 0.05], [db, L, 0.05], [da, db, DH], [0, L, 4.5], [0, L, 8.8], [0, L, 13.1], [0, L, YA - 0.35]]) F.fbox(MUL, fr, a, b, y, y + 0.12, -0.1, 0.25);
      for (let k = 0; k < n; k++) { const u = L * (k + 0.5) / n; F.fbox(MUL, fr, u - 0.02, u + 0.02, foot(u), YA - 0.2, 0.15, 0.25); }
      F.door(fr, L / 2, 0.23, { w: db - da - 0.12, h: DH, leaf: 2.25, pull: 'bar', frameP: DK, leafP: DK });
      F.fbox(LS, fr, -0.3, L + 0.3, YA - 0.2, YA + 0.25, -0.35, 0.3);
      return;
    }
    if (L < 4.2) { F.wall(BR, fr, 0, L, 0, YA, []); return; }
    // regular bays of punched windows
    const bay = 3.35, n = Math.max(1, Math.floor((L - 1.2) / bay)), m = (L - n * bay) / 2;
    const holes = [], gh = [];
    for (let k = 0; k < n; k++) {
      const u = m + bay * (k + 0.5), ls = lsGround(fr, u);
      for (let r = 0; r < 3; r++) {
        const [y0, y1] = FL[r];
        if (r === 0 && ls) { F.win(gh, fr, u, 0.9, 3.9, 1.65, { trim: WF, sill: false, sashOpt: { cols: 2, rows: 3, meet: false } }); continue; }
        F.win(holes, fr, u, y0, y1, 1.45, { trim: WF, sill: false, sashOpt: { cols: 2, rows: 3, meet: false } });
        F.fbox(LS, fr, u - 0.86, u + 0.86, y0 - 0.16, y0, -0.07, 0.05);                 // limestone sill
        F.fbox(LS, fr, u - 0.86, u + 0.86, y1, y1 + 0.28, -0.03, 0.05);                 // limestone head
      }
      // attic windows (fourth floor) under the eave
      F.win(holes, fr, u, YC + 0.6, YA - 0.55, 1.25, { trim: WF, sill: false, sashOpt: { cols: 2, rows: 1 } });
    }
    // ground floor: limestone under pavilion bays, brick elsewhere; brick above
    const segs = []; for (let k = 0; k < n; k++) { const ls = lsGround(fr, m + bay * (k + 0.5)), u0 = k === 0 ? 0 : m + bay * k, u1 = k === n - 1 ? L : m + bay * (k + 1); if (segs.length && segs[segs.length - 1].ls === ls) segs[segs.length - 1].u1 = u1; else segs.push({ ls, u0, u1 }); }
    if (!segs.length) segs.push({ ls: false, u0: 0, u1: L });
    const low = gh.concat(holes.filter(h => h.y0 < 4));
    for (const g of segs) {
      const hs = low.filter(h => h.u > g.u0 && h.u < g.u1);
      if (g.ls) {
        F.wall(LS, fr, g.u0, g.u1, 0, 4.6, hs, 0.3);
        for (let y = 0.9; y < 4.5; y += 0.9) F.fbox(LSd, fr, g.u0, g.u1, y, y + 0.04, -0.01, 0.02);
        F.fbox(LS, fr, g.u0 - 0.02, g.u1 + 0.02, 4.45, 4.8, -0.1, 0.02);
      } else {
        F.wall(BR, fr, g.u0, g.u1, 0, 4.6, hs);
        F.fbox(LSd, fr, g.u0 - 0.02, g.u1 + 0.02, 0, 0.6, -0.06, 0.02);                 // limestone base course
      }
    }
    F.wall(BR, fr, 0, L, 4.6, YA, holes.filter(h => h.y0 > 4));
    F.fbox(LS, fr, -0.05, L + 0.05, YB, YC, -0.18, 0.02);                                  // belt course under the attic
    F.fbox(BR2, fr, 0, L, YC, YC + 0.06, -0.06, 0.02);
  });

  // ---------------------------------------------------------------- zinc roofs (deep, low, hipped) and the flat Commons roof
  const RO = { pitch: 0.36, ov: 1.45, type: 'hip', fascia: ZNd, fh: 0.32, soffit: P('stone', '#9aa0a3') };
  F.roof(ZN, -37.0, -17.0, -44.9, 7.4, YA, RO);                     // west bar
  F.roof(ZN, 19.5, 40.6, -44.4, 46.0, YA, RO);                      // east bar
  // north bar: clerestory glass band under a wide zinc shed rising toward Gregory Drive
  {
    const x0 = -17, x1 = 19.6, z0 = -44.9, z1 = -36.2;
    const fr = F.frame(x1, z0, 0, -1);
    F.roof(ZN, -27, 30, z0, z1, YA + 1.6, { pitch: 0.3, ov: 1.8, type: 'gable', gableP: ZN, fascia: ZNd, fh: 0.32, soffit: P('stone', '#9aa0a3') });
    // glass clerestory between the belt course and the shed eave (replaces the brick attic on this stretch)
    F.fq(F.GL, fr, 0, x1 - x0, YC + 0.1, YA + 1.5, -0.05);
    for (let u = 0; u <= x1 - x0 + 0.01; u += (x1 - x0) / 14) F.fbox(MUL, fr, u - 0.05, u + 0.05, YC + 0.1, YA + 1.5, -0.15, 0.0);
    F.fbox(MUL, fr, 0, x1 - x0, YC + 2.2, YC + 2.3, -0.15, 0.0);
  }
  // Commons block between the bars: flat membrane roof with a parapet
  F.flatRoof(F.rr(-17.0, 19.6, -36.2, -9.5), YA - 0.3, YA + 0.4, { roofP: MEM, copeP: LS, wallP: BR });
  F.box(P('stone', '#9da3a6'), -6, 6, YA - 0.3, YA + 1.6, -30, -22);                  // skylight curb / mechanical
  F.box(F.GL, -5.6, 5.6, YA + 1.6, YA + 1.7, -29.6, -22.4);
  // corner pavilions on Gregory Drive: the fourth floor clad in zinc panels, rising above the eaves under a flat cap
  for (const [x0, x1] of [[29.6, 40.9], [-37.6, -26.2]]) {
    const z0 = -45.1, z1 = -34.6;
    F.box(ZNd, x0, x1, YC, YA + 2.6, z0, z1);
    F.box(LS, x0 - 0.25, x1 + 0.25, YA + 2.6, YA + 2.95, z0 - 0.25, z1 + 0.25);
    const fr = F.frame(x1, z0, 0, -1);
    for (let k = 0; k < 2; k++) { const u = (x1 - x0) * (k + 0.5) / 2; F.fq(F.GL, fr, u - 1.0, u + 1.0, YC + 0.9, YA + 0.6, -0.02); F.fbox(WF, fr, u - 1.08, u + 1.08, YC + 0.82, YC + 0.9, -0.1, 0); }
    for (let u = 0.6; u < x1 - x0; u += 1.2) F.fbox(P('stone', '#666d72'), fr, u - 0.03, u + 0.03, YC, YA + 2.6, -0.04, 0);
  }
  // auditorium roof: flat, planted (the building's green roof lies partly over the auditorium)
  {
    const hull = ring.filter(([x, z]) => z > 7 && x < -16).slice(1, -1), a = hull[hull.length - 1], b = hull[0];
    F.flatPoly(MEM, hull, 12.5);
    F.ext(P('roof', '#6f7a4c'), F.offset(F.wind(hull), -1.5), 12.4, 12.72);
    // the west bar's south wall above the drum (the outline has no edge there), with its attic windows
    const fr = F.frame(a[0], (a[1] + b[1]) / 2, 0, 1), L = b[0] - a[0], n = 4, holes = [];
    for (let k = 0; k < n; k++) F.win(holes, fr, L * (k + 0.5) / n, YC + 0.6, YA - 0.55, 1.25, { trim: WF, sill: false, sashOpt: { cols: 2, rows: 1 } });
    F.wall(BR, fr, 0, L, 12.0, YA, holes); F.fbox(LS, fr, 0, L, YB, YC, -0.18, 0.02);
  }

  // ---------------------------------------------------------------- entrances
  // Gregory Drive (north): limestone portal in the middle of the north front, glass doors, a slim canopy
  {
    const fr = F.frame(11, -44.15, 0, -1), u = 10;
    F.fbox(LS, fr, u - 4.2, u + 4.2, 0, 9.0, -0.6, 0.02);
    F.fbox(DK, fr, u - 3.0, u + 3.0, 0, 3.4, -0.62, -0.5);
    F.door(fr, u, -0.64, { w: 5.8, h: 3.3, leaf: 2.35, pull: 'bar', frameP: DK, leafP: DK });
    F.fq(F.GL, fr, u - 3.0, u + 3.0, 4.6, 8.3, -0.64);
    for (const du of [-1.5, 0, 1.5]) F.fbox(MUL, fr, u + du - 0.05, u + du + 0.05, 4.6, 8.3, -0.72, -0.6);
    F.fbox(ZNd, fr, u - 4.6, u + 4.6, 3.58, 4.02, -2.6, -0.6);
    F.letters(WF, fr, 'BUSINESS INSTRUCTIONAL FACILITY', u, 3.67, 0.26, 0.28, -2.62, 0.16);   // (on the canopy's edge: on the wall over it the canopy hid it)
    F.fbox(PAVE, fr, u - 5.5, u + 5.5, -0.15, 0.06, -6, 0);
  }
  // Sixth Street (east): limestone entrance bay
  {
    const fr = F.frame(40.2, 4.0, 1, 0), u = 4.0;
    F.fbox(LS, fr, u - 3.4, u + 3.4, 0, 13.55, -0.45, 0.02);
    F.door(fr, u, -0.47, { w: 4.85, h: 3.2, leaf: 2.3, pull: 'bar', frameP: DK, leafP: DK });
    F.fbox(DK, fr, u - 2.5, u + 2.5, 3.2, 3.32, -0.5, -0.4);
    for (const y of [4.6, 8.6]) { F.fq(F.GL, fr, u - 1.9, u + 1.9, y + 0.6, y + 3.6, -0.47); F.fbox(MUL, fr, u - 0.04, u + 0.04, y + 0.6, y + 3.6, -0.52, -0.45); }
    F.fbox(ZNd, fr, u - 3.0, u + 3.0, 3.5, 3.7, -2.2, -0.45);
    F.fbox(PAVE, fr, u - 4, u + 4, -0.15, 0.06, -5, 0);
  }

  // ---------------------------------------------------------------- the court: linear fountain, prairie beds, paths, trees
  F.box(LS, -1.4, 1.4, 0, 0.3, -6.5, 42);                       // the fountain's limestone channel
  for (const [a, b, c, d] of [[-1.4, -1.0, -6.5, 42], [1.0, 1.4, -6.5, 42], [-1.4, 1.4, -6.5, -6.1], [-1.4, 1.4, 41.6, 42]]) F.box(LS, a, b, 0.3, 0.5, c, d);
  F.hpave(WATER, -1.0, 1.0, -6.1, 41.6, 0.42);
  for (let z = -4.5; z < 41; z += 3.2) F.cyl(P('stone', '#dfe9ec'), 0.03, 0.09, 0.45, 0, 0.42, z, 6);   // jets
  const BED = P('stone', '#5a4a38');
  for (const [x0, x1] of [[-14.5, -3.6], [3.6, 17.0]]) {
    F.box(BED, x0, x1, -0.1, 0.12, -4, 40);
    for (let z = -2.5; z < 39; z += 2.6) for (let x = x0 + 1.0; x < x1 - 0.5; x += 2.4) F.shrub(x + ((z * 7) % 1.2), 0.1, z, 0.75 + ((x * 13 + z) % 0.4), 1.1, [1.2 + ((x + z) % 0.15), 1.1, 0.55]);
  }
  for (const [x, z] of [[-10, 2], [12, 8], [-9, 20], [13, 26], [-8, 37], [12, 40]]) F.tree(x, 0, z, 8.5, 'orn');
  // street trees along Gregory Drive and Sixth Street
  for (let x = -32; x <= 36; x += 11) if (x !== 1) F.tree(x, 0, -49.5, 10, 'maple');   // (none in front of the main doors)
  for (let z = -36; z <= 42; z += 12) F.tree(44.5, 0, z, 10, 'maple');
}

// ================================================================================== Wohlers Hall
function* wohlers(F, P, kit) {
  F.site(-216, 414, 0.01316);
  const BR = P('brick', '#7a3a2c'), LS = P('stone', '#d9d0bd'), LSd = P('stone', '#c8bea9'), WT = P('stone', '#f1efe9');
  const SL = P('roof', '#59606a'), DK = P('stone', '#2b2e31'), MEM = P('roof', '#a7a8a6'), PAVE = P('stone', '#c3bcb0');
  const X0 = -18.8, X1 = -1.0, Z0 = -46.2, Z1 = 46.7;           // main bar
  const BASE = 1.4, EAVE = 15.6;
  const ROWS = [[BASE + 0.55, BASE + 2.55], [5.4, 7.75], [8.85, 11.2], [12.3, 14.4]];
  const opt = { trim: LS, frameP: WT, sashOpt: { cols: 3, rows: 4 }, lintel: { p: LS, h: 0.34, x: 0.14 }, key: true };
  const bsm = { trim: LS, frameP: WT, sill: false, sashOpt: { cols: 3, rows: 2 } };
  // a facade of regular window bays between u0 and u1 on frame fr; 'skip' = (u) => true to leave a bay blank
  const facade = (fr, u0, u1, bay, skip = () => false, top = EAVE) => {
    const holes = [], n = Math.max(1, Math.round((u1 - u0) / bay)), b = (u1 - u0) / n;
    for (let k = 0; k < n; k++) {
      const u = u0 + b * (k + 0.5); if (skip(u, k)) continue;
      for (const [y0, y1] of ROWS) F.win(holes, fr, u, y0, y1, 1.35, opt);
      F.win(holes, fr, u, 0.35, 1.05, 1.1, bsm);                                         // basement windows in the base
    }
    F.wall(BR, fr, u0, u1, BASE - 0.05, top, holes.filter(h => h.y0 > BASE));
    F.wall(LS, fr, u0, u1, 0, BASE, holes.filter(h => h.y0 < BASE), 0.3, -0.08);        // (its panes at 0.22, behind their sashes)
    F.fbox(LS, fr, u0 - 0.08, u1 + 0.08, BASE - 0.05, BASE + 0.22, -0.16, 0.02);          // water table
    F.fbox(LS, fr, u0 - 0.04, u1 + 0.04, 4.6, 4.85, -0.08, 0.02);                          // belt course over the ground floor
    return holes;
  };
  // main bar: west front (Sixth Street) in two parts either side of the entrance pavilion
  const PX = -20.45, PZ0 = -11.37, PZ1 = 11.13;
  facade(F.frame(X0, Z0, -1, 0), 0, PZ0 - Z0, 3.5);
  yield;
  facade(F.frame(X0, PZ1, -1, 0), 0, Z1 - PZ1, 3.5);
  yield;
  // entrance pavilion (projects 1.6 m)
  {
    const fr = F.frame(PX, PZ0, -1, 0), L = PZ1 - PZ0, uc = L / 2;
    const holes = [];
    for (const du of [-7.6, -4.2, 4.2, 7.6]) for (const [y0, y1] of ROWS) F.win(holes, fr, uc + du, y0, y1, 1.35, opt);
    // centre: door, then an arched window over it, then plain windows
    F.win(holes, fr, uc, 5.4, 7.6, 1.6, { ...opt, arch: true, lintel: null, key: false });
    for (const [y0, y1] of ROWS.slice(2)) F.win(holes, fr, uc, y0, y1, 1.35, opt);
    const door = { u: uc, w: 2.0, y0: BASE + 0.05, y1: BASE + 3.0, noGlass: true }; holes.push(door);
    F.wall(BR, fr, 0, L, 0, EAVE, holes.filter(h => h.y0 > BASE - 0.1));
    F.wall(LS, fr, 0, L, 0, BASE, [], 0.2, -0.08);
    F.fbox(LS, fr, -0.08, L + 0.08, BASE - 0.05, BASE + 0.22, -0.16, 0.02);
    F.fbox(LS, fr, -0.04, L + 0.04, 4.6, 4.85, -0.08, 0.02);
    // limestone quoins on the pavilion corners
    for (const u of [0.35, L - 0.35]) for (let y = BASE + 0.2, k = 0; y < EAVE - 0.5; y += 0.55, k++) F.fbox(LS, fr, u - (k % 2 ? 0.45 : 0.3), u + (k % 2 ? 0.45 : 0.3), y, y + 0.47, -0.05, 0.02);
    // door: white panelled double door with a transom, limestone surround with pilasters, entablature and a broken
    // segmental pediment carrying a lantern
    F.fq(WT, fr, uc - 1.0, uc + 1.0, BASE + 0.05, BASE + 2.35, 0.25);
    F.fq(F.GL, fr, uc - 0.85, uc + 0.85, BASE + 1.0, BASE + 2.2, 0.24);
    F.fq(WT, fr, uc - 0.03, uc + 0.03, BASE + 0.05, BASE + 2.35, 0.23);
    F.fq(F.GL, fr, uc - 0.95, uc + 0.95, BASE + 2.45, BASE + 2.95, 0.24);
    F.fq(WT, fr, uc - 1.0, uc + 1.0, BASE + 2.35, BASE + 2.45, 0.23);
    for (const s of [-1, 1]) F.fbox(LS, fr, uc + s * 1.35 - 0.3, uc + s * 1.35 + 0.3, BASE, BASE + 3.6, -0.3, 0.02);
    F.fbox(LS, fr, uc - 1.75, uc + 1.75, BASE + 3.0, BASE + 3.65, -0.36, 0.02);
    F.letters(DK, fr, 'WOHLERS HALL', uc, BASE + 3.17, 0.3, 0.27, -0.37, 0.15);
    F.fbox(LS, fr, uc - 1.95, uc + 1.95, BASE + 3.65, BASE + 3.85, -0.45, 0.02);
    for (const s of [-1, 1]) F.beam(LS, fr.P(uc + s * 2.0, BASE + 3.95, -0.32), fr.P(uc + s * 0.75, BASE + 4.6, -0.32), 0.24, 0.5, fr.n);   // broken pediment
    F.fbox(DK, fr, uc - 0.16, uc + 0.16, BASE + 4.0, BASE + 4.6, -0.55, -0.25);           // lantern
    kit.lamp(...fr.P(uc, BASE + 4.3, -0.42), 0.34, 34);
    // a terrace before the door, granite steps down to the walk between cheek walls with urns, and two quadrant
    // limestone colonnades (Tuscan columns under a curved entablature) springing from the wall either side
    const SG = P('stone', '#b9b5ae'), TY = BASE - 0.2;
    F.fbox(SG, fr, uc - 5.8, uc + 5.8, 0, TY, -3.6, 0);
    F.fbox(SG, fr, uc - 1.3, uc + 1.3, 0, BASE, -0.5, 0);
    for (let i = 1; i <= 6; i++) F.fbox(SG, fr, uc - 3.0, uc + 3.0, 0, TY - i * TY / 7, -3.6 - i * 0.34, -3.6 - (i - 1) * 0.34 + 0.01);
    for (const s of [-1, 1]) {
      const cu = uc + s * 3.8;
      F.fbox(LS, fr, cu - 0.75, cu + 0.75, 0, TY + 0.9, -5.7, -3.4);
      const Q = fr.P(cu, 0, -4.55);
      F.lathe(LS, [[0, 0], [0.24, 0], [0.18, 0.16], [0.52, 0.46], [0.64, 0.64], [0.6, 0.72], [0, 0.72]], Q[0], TY + 0.9, Q[2], 14);
      F.shrub(Q[0], TY + 1.5, Q[2], 0.5, 1.0, [1.25, 0.65, 0.6]);
      const R = 3.3, arc = (a) => fr.P(uc + s * (1.9 + R * Math.cos(a)), 0, -R * Math.sin(a));
      for (let k = 0; k < 6; k++) { const A = arc(k / 6 * Math.PI / 2), B = arc((k + 1) / 6 * Math.PI / 2); F.beam(LS, [A[0], TY + 3.75, A[2]], [B[0], TY + 3.75, B[2]], 0.5, 0.6); }
      for (const a of [Math.PI / 6, Math.PI / 3, Math.PI / 2]) {
        const C = arc(a); F.cyl(LS, 0.19, 0.23, 3.2, C[0], TY, C[2], 12);
        F.box(LS, C[0] - 0.3, C[0] + 0.3, TY + 3.2, TY + 3.45, C[2] - 0.3, C[2] + 0.3);
        F.box(LS, C[0] - 0.3, C[0] + 0.3, TY, TY + 0.2, C[2] - 0.3, C[2] + 0.3);
      }
    }
    F.fbox(PAVE, fr, uc - 7, uc + 7, -0.12, 0.05, -7.5, 0);
  }
  yield;
  // returns of the pavilion
  F.wall(BR, F.frame(X0, PZ0, 0, -1), 0, X0 - PX, 0, EAVE);
  F.wall(BR, F.frame(PX, PZ1, 0, 1), 0, X0 - PX, 0, EAVE);
  // east side of the main bar (north and south of the wing), the wing, ends
  facade(F.frame(X1, -8.2, 1, 0), 0, -8.2 - Z0, 3.5);
  yield;
  facade(F.frame(X1, Z1, 1, 0), 0, Z1 - 10.2, 3.5);
  yield;
  facade(F.frame(X1, Z0, 0, -1), 0, X1 - X0, 3.6);
  yield;
  facade(F.frame(X0, Z1, 0, 1), 0, X1 - X0, 3.6);
  yield;
  // east wing (flat roof, four storeys)
  const WX1 = 19.8, WZ0 = -8.2, WZ1 = 10.2, WE = EAVE + 0.2;
  facade(F.frame(WX1, WZ1, 1, 0), 0, WZ1 - WZ0, 3.5, (u, k) => false, WE);
  yield;
  facade(F.frame(WX1, WZ0, 0, -1), 0, WX1 - X1, 3.5, () => false, WE);
  yield;
  facade(F.frame(X1, WZ1, 0, 1), 0, WX1 - X1, 3.5, () => false, WE);
  yield;
  F.flatRoof(F.rr(X1 - 0.5, WX1, WZ0, WZ1), WE - 0.2, WE + 0.9, { roofP: MEM, copeP: LS, wallP: BR });
  F.box(P('stone', '#a4a8aa'), 5, 12, WE - 0.2, WE + 1.8, -4, 4);
  // cornice round the main bar (white), then the slate gable roof with pedimented ends and dormers
  const main = F.rr(X0, X1, Z0, Z1);
  F.ext(WT, F.offset(main, 0.12), EAVE - 0.45, EAVE - 0.2);
  F.ext(WT, F.offset(main, 0.42), EAVE - 0.2, EAVE + 0.1);
  const pav = F.rr(PX, X0 + 0.2, PZ0, PZ1);
  F.ext(WT, F.offset(pav, 0.12), EAVE - 0.45, EAVE - 0.2);
  F.ext(WT, F.offset(pav, 0.42), EAVE - 0.2, EAVE + 0.1);
  const r = F.roof(SL, X0, X1, Z0, Z1, EAVE + 0.1, { pitch: 0.78, ov: 0.45, type: 'gable', axis: 'z', gableP: BR, soffit: WT });
  yield;
  // raking cornices on the gable ends
  for (const z of [Z0 - 0.05, Z1 + 0.05]) for (const s of [-1, 1]) {
    const xe = s < 0 ? X0 - 0.45 : X1 + 0.45, xm = (X0 + X1) / 2;
    F.beam(WT, [xe, r.yE + 0.05, z], [xm, r.yR - 0.05, z], 0.5, 0.3, [0, 0, 1]);
  }
  // the pavilion's cross gable toward Sixth Street
  F.roof(SL, PX, X0 + 6, PZ0 + 1.2, PZ1 - 1.2, EAVE + 0.1, { pitch: 0.78, ov: 0.45, type: 'gable', axis: 'x', gableP: BR, soffit: WT });
  {
    const fr = F.frame(PX, PZ1 - 1.2, -1, 0), L = PZ1 - PZ0 - 2.4, rise = (L / 2 + 0.45) * 0.78;
    F.ringBand(WT, fr, L / 2, EAVE + 0.1 + rise * 0.42, 0.55, 0.75, 0.08);
    F.fpoly(F.GL, fr, Array.from({ length: 12 }, (_, i) => [L / 2 + Math.cos(i / 12 * Math.PI * 2) * 0.56, EAVE + 0.1 + rise * 0.42 + Math.sin(i / 12 * Math.PI * 2) * 0.56]), 0.08);
    for (const s of [-1, 1]) F.beam(WT, [PX - 0.1, EAVE + 0.1, PZ0 + 1.2 + (s < 0 ? -0.45 : L + 0.45)], [PX - 0.1, EAVE + 0.1 + rise, PZ0 + 1.2 + L / 2], 0.3, 0.3, [1, 0, 0]);
  }
  yield;
  // dormers along both slopes
  for (const [fr, len] of [[F.frame(X0, Z0, -1, 0), Z1 - Z0], [F.frame(X1, Z1, 1, 0), Z1 - Z0]]) {
    for (let u = 5.25; u < len - 3; u += 7.0) {
      const pz = fr.P(u, 0)[2]; if (pz > PZ0 - 2.5 && pz < PZ1 + 2.5) continue;
      F.dormer(fr, u, EAVE + 1.1, 1.7, 1.9, 1.6, { wallP: WT, roofP: SL, trimP: WT, pitchBack: 0.78, yEave: EAVE + 0.1 });
    }
  }
  yield;
  for (const z of [Z0 + 4, Z1 - 4]) F.chimney(BR, LS, (X0 + X1) / 2, z, 1.4, 2.4, r.yR - 1.5, r.yR + 1.6);
  // street trees on Sixth Street and the lawn's crab apples
  for (let z = -40; z <= 42; z += 12) if (Math.abs(z) > 14) F.tree(-28.5, 0, z, 9.5, 'maple');
  for (const z of [-30, -18, 20, 32]) F.tree(-23.2, 0, z, 5.5, 'orn');
  for (let z = -45; z < 45; z += 2.1) if (Math.abs(z) > 13) F.shrub(-19.8, 0, z, 0.9, 1.3, [0.85, 0.95, 0.85]);
  yield;
}

// ================================================================================== Education Building
function education(F, P) {
  F.site(-208, 583, 0.00791);
  const BR = P('brick', '#7b3f30'), PC = P('stone', '#9e9587'), PCd = P('stone', '#8a8276'), PCl = P('stone', '#ada597');
  const DK = P('stone', '#2a2d30'), MUL = P('stone', '#55595c'), MEM = P('roof', '#8f9190'), CON = P('stone', '#bdb7ac');
  const X0 = -15.05, X1 = 15.7, Z0 = -44.2, Z1 = 44.3, IN = 3.0;     // outline = the cantilevered upper storey
  const Y1 = 5.4, Y2 = 9.9, Y3 = 11.3;                                // soffit, top of the precast band, roof
  const gx0 = X0 + IN, gx1 = X1 - IN, gz0 = Z0 + IN, gz1 = Z1 - IN;   // recessed ground floor
  // ground floor: alternating brick panels and full-height glazing
  const gr = F.rr(gx0, gx1, gz0, gz1);
  F.ringWalls(gr, (fr) => {
    const L = fr.L, n = Math.max(2, Math.round(L / 6.2)), b = L / n;
    for (let k = 0; k < n; k++) {
      const u0 = k * b, u1 = (k + 1) * b;
      if (k % 2 === 0) { F.fbox(BR, fr, u0, u1, 0, Y1, 0, 0.4); }
      else {
        F.fq(F.GL, fr, u0, u1, 0, Y1, 0.2);
        for (let j = 1; j < 4; j++) { const u = u0 + (u1 - u0) * j / 4; F.fbox(MUL, fr, u - 0.04, u + 0.04, 0, Y1, 0.05, 0.2); }
        F.fbox(MUL, fr, u0, u1, 2.7, 2.78, 0.05, 0.2);
      }
    }
  });
  // the north entrance: glazed bay with lettering over the doors
  {
    const fr = F.frame(gx1, gz0, 0, -1), L = gx1 - gx0, uc = L / 2;
    F.fbox(MUL, fr, uc - 3.3, uc + 3.3, 0, Y1, -0.08, 0.15);
    F.fq(F.GL, fr, uc - 3.2, uc + 3.2, 0.02, Y1 - 0.1, -0.1);
    for (const du of [-2.4, -1.2, 0, 1.2, 2.4]) F.fbox(DK, fr, uc + du - 0.05, uc + du + 0.05, 0, Y1, -0.16, -0.08);
    F.fbox(DK, fr, uc - 3.3, uc + 3.3, 2.55, 3.05, -0.2, -0.08);
    F.letters(P('stone', '#e9e6df'), fr, 'COLLEGE OF EDUCATION', uc, 2.68, 0.24, 0.24, -0.21, 0.16);
    // broad steps from the north walk up to the entry terrace
    for (let i = 0; i < 4; i++) F.fbox(CON, fr, uc - 7 - i * 0.3, uc + 7 + i * 0.3, 0, 0.6 - i * 0.15, -IN - 0.4 - i * 0.4, -0.01);
    F.fbox(CON, fr, -IN, L + IN, -0.1, 0.6, -IN, 0);
  }
  // cantilevered precast storey: soffit with ribs, deep fascia of panels, clerestory band, thin roof slab
  const up = F.rr(X0, X1, Z0, Z1);
  F.flatPoly(PCd, up, Y1, -1);
  F.ringWalls(gr, (fr) => {
    const L = fr.L; for (let u = 1.5; u < L - 0.5; u += 3.0) F.fbox(PCd, fr, u - 0.15, u + 0.15, Y1, Y1 + 0.55, -IN, 0);
  });
  F.ringWalls(up, (fr) => {
    const L = fr.L, n = Math.round(L / 3.0), b = L / n;
    F.fq(PC, fr, 0, L, Y1, Y2, 0);
    for (let k = 0; k <= n; k++) { const u = k * b; F.fbox(PCd, fr, u - 0.04, u + 0.04, Y1 + 0.02, Y2, -0.01, 0.02); }
    for (let k = 1; k < n; k++) { const u = k * b; F.fbox(PCl, fr, u - 0.22, u + 0.22, Y1 - 0.25, Y1 + 0.45, -0.28, 0); }   // corbel brackets
    F.fbox(PCl, fr, 0, L, Y1, Y1 + 0.22, -0.06, 0.01);
    F.fbox(PCl, fr, 0, L, Y2 - 0.2, Y2, -0.08, 0.01);
    // clerestory ribbon recessed under the roof slab
    F.fq(F.GL, fr, 0, L, Y2, Y3 - 0.3, 0.6);
    F.hq(PCd, fr, 0, L, Y2, 0, 0.6, 1);
    for (let k = 0; k <= n * 2; k++) { const u = k * b / 2; F.fbox(MUL, fr, u - 0.05, u + 0.05, Y2, Y3 - 0.3, 0.3, 0.6); }
  });
  F.ext(PCl, F.offset(up, 0.35), Y3 - 0.3, Y3);
  F.flatPoly(MEM, F.offset(up, 0.3), Y3 + 0.005);
  // a long rooftop monitor (seen in the aerial view) and a few units
  F.box(PCd, -4, 4.6, Y3, Y3 + 1.4, -36, 36);
  F.box(F.GL, -4.05, 4.65, Y3 + 0.4, Y3 + 1.15, -35.8, 35.8);
  F.box(PCl, -4.4, 5.0, Y3 + 1.4, Y3 + 1.6, -36.3, 36.3);
  // trees and the low post-and-chain fence along the lawn
  for (const [x, z] of [[-24, -20], [-25, 10], [-23, 34], [24, -30], [25, 2], [24, 30]]) F.tree(x, 0, z, 10, 'maple');
  F.tree(-22, 0, 50, 9, 'conifer'); F.tree(22, 0, 52, 8, 'orn');
}
