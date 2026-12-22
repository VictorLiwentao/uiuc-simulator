// Four more buildings round the campus, modelled from the satellite view, one architect's photo (Presby Hall) and
// descriptions; where no photo was found the walls are inferred and say so:
//  - Presby Hall (private residence hall by McKinley Presbyterian, Collegiate Gothic revival): four storeys of warm
//    red-orange brick over a limestone base, limestone window heads, sills and belt course, steep grey slate gable
//    roofs with stone-coped parapet gables (twin gables on the north end of the west wing, as in the photo), a tall
//    stone-framed glass stair bay, a gabled entrance on Fourth Street.
//  - Hub Champaign Daniel (2021, Antunovich): a five-storey podium (parking behind louvred screens, ground-floor
//    lobbies on Sixth Street and Daniel Street) under an eight-storey U-shaped tower of dark grey metal panels and
//    glass with white panel accents; the rooftop pool terrace in the tower's court (podium roof). Cladding inferred.
//  - Animal Sciences Laboratory: four storeys of red brick between limestone piers, paired windows, a ribbed metal
//    mechanical penthouse and ducts on the roof (the satellite shows a lab roof crowded with duct runs). Inferred.
//  - Art and Design Building (1959; two photos on R-BARC's project page, from Peabody Drive and past the museum's front):
//    a three-storey block with red brick ends; its long fronts are strip windows over grey panels between white steel
//    posts, under a white roof edge; a glazed stair strip and a louvred shaft in the east end. From it the Link Gallery
//    runs to Krannert Art Museum: one tall glass storey under a thin white roof on slim white columns. The OSM ring
//    holds all three; east of x -379.4 it is krannert-art-museum.js's. (The west end and the north front are inferred.)
export const meta = { name: 'Presby Hall, Hub Champaign Daniel, Animal Sciences Laboratory, Art and Design', osm: ['w275079819', 'w900185290', 'w137475359', 'w104433868'] };
import { makeHall } from './hall-kit.js';

export function* build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const fp = (id) => { const f = kit.footprint(id); return f ? f.outer : null; };
  const C = { lime: '#d7ccb3', slate: '#5f6569', white: '#eceae4', conc: '#c3bdb2', glass: '#1d262b', glassT: '#24343f', dark: '#3b3f43', darkP: '#4a4f54' };
  yield;

  // ================================================================ PRESBY HALL
  {
    const ring = fp('w275079819');
    if (ring) {
      const top = 13.2, PB = '#99512f';
      H.hall(ring, { floors: [0, 3.7, 6.85, 10.0], top, base: 1.0, gSill: 1.0, brick: PB, heads: true, ww: 1.3, bay: 3.0, sill: 0.8, head: 0.45, noRoof: true, noCope: true,
        C: { stone: C.lime, frame: '#e9e6dc' }, glass: [[-488, -478, -177, -170, 1.0, 15.5]], doors: [[-426.8, -93], [-475, -84.6]], seed: 61 });
      yield;
      for (const e of H.ringFrames(ring)) { H.slab(TR, C.lime, e.F, 0, e.L, 3.35, 3.65, -0.06, 0); H.slab(TR, C.lime, e.F, -0.05, e.L + 0.05, top - 0.3, top, -0.12, 0); }
      yield;
      // steep slate gables, each over its own wing of the outline (the courts north and south of the cross bar stay open):
      // the west wing's twin ridges, the east wing, the cross bar, and the two blocks south of it, the eastern one's gable
      // facing Fourth Street
      H.gable(-485.8, -474.9, -174.7, -113.5, top, 1.0, false, C.slate, PB, C.lime);
      H.gable(-474.9, -464.0, -174.7, -108.0, top, 1.0, false, C.slate, PB, C.lime);
      H.gable(-448.7, -437.05, -137.55, -112.6, top, 0.95, false, C.slate, PB, C.lime);
      H.gable(-477.1, -431.2, -106.1, -93.4, top, 0.85, true, C.slate, PB, C.lime);
      H.gable(-480.5, -469.05, -97.9, -84.65, top, 0.9, false, C.slate, PB, C.lime);
      H.gable(-446.0, -426.8, -101.4, -84.4, top, 0.62, true, C.slate, PB, C.lime);
      yield;
      // fill under the gables where the outline steps (flat roofs between the gable blocks)
      H.ext(RF, '#6a6e70', kit.offset(ring, -0.2), top - 0.4, top + 0.05);
      // cross gables on the long west front and the courtyard side
      for (const z of [-160, -138, -122]) H.gable(-485.9, -479.5, z - 3.5, z + 3.5, top, 1.0, true, C.slate, PB, C.lime);
    }
  }
  yield;

  // ================================================================ HUB CHAMPAIGN DANIEL
  {
    const ring = fp('w900185290');
    if (ring) {
      const PT = 17.2;     // podium top
      // podium: masonry, a glazed lobby floor, louvred parking screens above
      for (const e of H.ringFrames(ring)) {
        const { F, L } = e; if (L < 1) continue;
        const n = Math.max(1, Math.round(L / 7.5)), st = L / n, holes = [];
        for (let k = 0; k < n; k++) holes.push({ u0: k * st + 0.5, u1: (k + 1) * st - 0.5, y0: 0.3, y1: 4.6, D: 0.25, rc: '#9c9488', g: C.glassT });
        for (let f = 0; f < 4; f++) for (let k = 0; k < n; k++) holes.push({ u0: k * st + 0.6, u1: (k + 1) * st - 0.6, y0: 5.9 + f * 2.85, y1: 7.9 + f * 2.85, D: 0.3, rc: '#9c9488', g: '#2b2f33' });
        H.wall(BR, '#a2968a', F, 0, L, 0, PT, 0, holes);
        for (const h of holes) {
          if (h.y0 < 1) { H.sash(MT, '#2f3336', F, h, h.D - 0.03, 0.08, [(h.u0 + h.u1) / 2], [3.4], 0.06); continue; }
          for (let y = h.y0 + 0.2; y < h.y1; y += 0.25) H.fbx(MT, '#6a6f73', F, h.u0, h.u1, y - 0.04, y, 0.02, 0.12);   // louvres
        }
        H.slab(TR, '#c9c2b6', F, -0.05, L + 0.05, 4.9, 5.3, -0.1, 0);
        H.cope(TR, '#c9c2b6', F, -0.08, L + 0.08, PT - 0.1, PT + 0.35, -0.15, 0.3);
        yield;
      }
      H.ext(RF, '#8c8f90', kit.offset(ring, -0.2), PT - 0.3, PT + 0.05);
      yield;
      // the tower: a U open to the north, the pool terrace in its court
      const TT = 44.6, bars = [[-247.6, -231.0, -129.5, -83.2], [-206.5, -193.6, -129.5, -83.4], [-231.0, -206.5, -97.5, -83.3]];
      const gridFace = (F, L, y0, y1) => {
        const nf = Math.round((y1 - y0) / 3.05), fh = (y1 - y0) / nf, nb = Math.max(1, Math.round(L / 2.9)), bw = L / nb, holes = [];
        for (let f = 0; f < nf; f++) for (let b = 0; b < nb; b++) holes.push({ u0: b * bw + 0.45, u1: (b + 1) * bw - 0.45, y0: y0 + f * fh + 0.75, y1: y0 + f * fh + 2.75, D: 0.15, rc: '#2f3236', g: C.glass });
        H.wall(MT, C.dark, F, 0, L, y0, y1, 0, holes);
        for (const h of holes) H.sash(MT, '#4d5256', F, h, h.D - 0.02, 0.05, [h.u0 + (h.u1 - h.u0) * 0.4], [], 0.04);   // (dark: light bars this thin break into dashes from the air)
        for (let b = 0; b <= nb; b += 3) { const u = Math.min(L, b * bw); H.fbx(MT, C.white, F, Math.max(0, u - 0.35), Math.min(L, u + 0.35), y0, y1, -0.25, 0); }
        for (let f = 0; f <= nf; f += 1) H.fbx(MT, C.darkP, F, 0, L, y0 + f * fh - 0.05, y0 + f * fh + 0.08, -0.08, 0);
        H.cope(MT, C.white, F, -0.1, L + 0.1, y1, y1 + 0.6, -0.3, 0.4);
      };
      for (const [x0, x1, z0, z1] of bars) {
        const R = H.rectFrames(x0, x1, z0, z1);
        for (const k of ['N', 'S', 'E', 'W']) gridFace(R[k][0], R[k][1], PT, TT);
        H.ext(RF, '#7d8082', H.rr(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2), TT - 0.3, TT + 0.1);
        yield;
      }
      H.bx(MT, '#a3a7a8', -244, -235, TT + 0.1, TT + 3.2, -120, -100); H.bx(MT, '#a3a7a8', -204, -196, TT + 0.1, TT + 3.2, -120, -104);
      // the pool terrace: deck, pool, loungers, planters
      H.bx(TR, '#cdc6b8', -231, -206.5, PT + 0.05, PT + 0.2, -129.5, -97.5);
      H.bx(GL, '#3fa3b5', -226, -212, PT + 0.2, PT + 0.24, -122, -110);
      H.bx(TR, '#e9e7e1', -226.4, -211.6, PT + 0.2, PT + 0.45, -122.4, -121.9); H.bx(TR, '#e9e7e1', -226.4, -211.6, PT + 0.2, PT + 0.45, -110.1, -109.6);
      H.bx(TR, '#e9e7e1', -226.4, -225.9, PT + 0.2, PT + 0.45, -122.4, -109.6); H.bx(TR, '#e9e7e1', -212.1, -211.6, PT + 0.2, PT + 0.45, -122.4, -109.6);
      for (let z = -121; z < -110; z += 2.2) { H.bx(MT, C.white, -229.5, -227.5, PT + 0.2, PT + 0.55, z, z + 0.7); H.bx(MT, C.white, -210.5, -208.5, PT + 0.2, PT + 0.55, z, z + 0.7); }
      for (const [x, z] of [[-229, -127], [-209, -127], [-229, -101], [-209, -101]]) { H.bx(TR, '#8c857a', x - 1, x + 1, PT + 0.2, PT + 0.9, z - 1, z + 1); kit.shrub(x, PT + 0.9, z, 1.4, 1.6); }
      yield;
      // name over the Sixth Street lobby
      const F = H.frame(-247.6, -129.5, -1, 0);
      H.letters(MT, C.white, F, 'HUB', 23, 19.2, 2.2, -0.3, 0.12);
    }
  }
  yield;

  // ================================================================ ANIMAL SCIENCES LABORATORY
  {
    const ring = fp('w137475359');
    if (ring) {
      const top = 16.6, doors = [[175.7, 409.85], [135.45, 378]];
      H.hall(ring, { floors: [0, 4.2, 8.3, 12.4], top, base: 0.9, gSill: 0.9, brick: '#7e3d2c', ww: 2.3, bay: 3.6, head: 0.6, pairEvery: 0, C: { stone: C.lime, frame: '#d8d6cf' }, cope: C.lime, roofCol: '#77797b',
        doors, seed: 67 });
      const overDoor = (F, u) => { const p = F.P(u, 0); return doors.some(([x, z]) => Math.hypot(p[0] - x, p[2] - z) < 1.95); };   // a pier over a door stops at its canopy
      for (const e of H.ringFrames(ring)) {
        const { F, L } = e; if (L < 8) continue;
        const n = Math.floor((L - 1.2) / 3.6), st = (L - 0.4) / n;
        for (let k = 0; k <= n; k++) { const u = 0.2 + st * k; H.slab(TR, C.lime, F, Math.max(0, u - 0.3), Math.min(L, u + 0.3), overDoor(F, u) ? 3.55 : 0.9, top, -0.12, 0); }
        for (const y of [4.2, 8.3, 12.4]) H.slab(TR, C.lime, F, 0, L, y + 0.55, y + 0.75, -0.06, 0);
      }
      // the mechanical penthouse, duct runs and exhaust stacks
      const px0 = 150, px1 = 200, pz0 = 376, pz1 = 392;
      H.bx(MT, '#9ea2a4', px0, px1, top, top + 4.2, pz0, pz1); H.bx(MT, '#878b8d', px0 - 0.2, px1 + 0.2, top + 4.2, top + 4.45, pz0 - 0.2, pz1 + 0.2);
      for (let x = px0 + 0.6; x < px1; x += 1.2) { H.fq(MT, '#8c9092', H.frame(x - 0.05, pz1, 0, 1), 0, 0.1, top, top + 4.2, -0.03); H.fq(MT, '#8c9092', H.frame(x + 0.05, pz0, 0, -1), 0, 0.1, top, top + 4.2, -0.03); }
      for (const z of [372.5, 395.5]) H.beam(MT, '#b8bcbe', [140, top + 1.2, z], [208, top + 1.2, z], 1.0, 1.0);
      for (const x of [145, 160, 190, 205]) H.beam(MT, '#b8bcbe', [x, top + 1.2, 372.5], [x, top + 1.2, 376], 0.8, 0.8);
      for (const [x, z] of [[142, 380], [142, 388], [208, 380], [208, 388], [175, 398]]) { H.cyl(MT, '#c4c7c8', 0.45, 0.45, 5.5, x, top, z, 10); H.cyl(MT, '#55595b', 0.38, 0.38, 0.05, x, top + 5.5, z, 10); }
    }
  }
  yield;

  // ================================================================ ART AND DESIGN BUILDING, LINK GALLERY
  {
    const { fq, fbx, slab, wall, sash } = H;
    const X0 = -494.1, X1 = -413.8, Z0 = 598.1, Z1 = 619.0, TOP = 13.6, FA = 12.75;      // the block; roof top, foot of its white edge
    const D = { brick: '#7a4034', post: '#e6e5e0', panel: '#85858e', base: '#b9b4a9', edge: '#eceae4', frame: '#d5d6d2' };
    const RET = 4.9, NB = 13, floors = [[1.65, 4.25], [5.75, 8.3], [9.8, 12.25]];         // brick at each end of a front, bays, window strips
    const R = H.rectFrames(X0, X1, Z0, Z1);
    for (const key of ['S', 'N']) {
      const [F, L] = R[key], bw = (L - 2 * RET) / NB, du = L / 2;                          // (a door pair in the middle bay)
      fq(BR, D.brick, F, 0, RET, 0, FA, 0); fq(BR, D.brick, F, L - RET, L, 0, FA, 0);
      for (let k = 0; k < NB; k++) {
        const u0 = RET + k * bw, u1 = u0 + bw, door = Math.abs((u0 + u1) / 2 - du) < 0.1, low = [];
        if (door) low.push({ u0: du - 1.6, u1: du + 1.6, y0: 0, y1: 1.5, D: 0.3, rc: D.base, skip: [2], g: null });
        else for (let j = 0; j < 2; j++) low.push({ u0: u0 + bw * (0.08 + 0.5 * j), u1: u0 + bw * (0.42 + 0.5 * j), y0: 0.45, y1: 1.1, D: 0.18, rc: D.base, g: C.glass });
        wall(TR, D.base, F, u0, u1, 0, 1.5, 0, low);
        for (const h of low) if (h.g !== null) sash(MT, D.frame, F, h, h.D - 0.03, 0.05, [(h.u0 + h.u1) / 2]);
        floors.forEach(([y0, y1], f) => {
          fq(TR, D.panel, F, u0, u1, y1 + 0.02, f < 2 ? floors[f + 1][0] : FA, 0.06);
          if (door && f === 0) { fq(TR, D.panel, F, u0, du - 1.6, 1.5, y1 + 0.02, 0.06); fq(TR, D.panel, F, du + 1.6, u1, 1.5, y1 + 0.02, 0.06); fq(TR, D.panel, F, du - 1.6, du + 1.6, 3.0, y1 + 0.02, 0.06); return; }
          const h = { u0: u0 + 0.12, u1: u1 - 0.12, y0, y1 };
          fq(GL, C.glass, F, h.u0, h.u1, y0, y1, 0.14);
          sash(MT, D.frame, F, h, 0.1, 0.07, [1, 2, 3].map(q => h.u0 + (h.u1 - h.u0) * q / 4), [y0 + (y1 - y0) * 0.36]);
        });
        slab(TR, D.base, F, u0, u1, 1.5, 1.65, -0.05, 0.14);
      }
      for (let k = 0; k <= NB; k++) { const u = RET + k * bw; fbx(MT, D.post, F, u - 0.12, u + 0.12, 0, FA, -0.1, 0.12); }
      const d = { u0: du - 1.6, u1: du + 1.6, y0: 0, y1: 3.0 };
      fq(GL, C.glassT, F, d.u0, d.u1, 0, 3.0, 0.3); sash(MT, '#2c3034', F, d, 0.27, 0.09, [d.u0 + 0.8, du, d.u1 - 0.8], [2.35], 0.07);
      slab(MT, D.edge, F, d.u0 - 0.8, d.u1 + 0.8, 3.2, 3.5, -2.2, 0);
      H.hq(TR, C.conc, F, d.u0 - 1.0, d.u1 + 1.0, 0.07, -2.8, 0.3, 1);
    }
    yield;
    // the brick ends: a glazed strip over the stairs, a louvred shaft beside it
    for (const key of ['E', 'W']) {
      const [F, L] = R[key], s = { u0: 9.0, u1: 11.0, y0: 5.6, y1: 12.0, D: 0.16, rc: D.frame, rM: MT, g: C.glass };
      wall(BR, D.brick, F, 0, L, 0, FA, 0, [s]);
      sash(MT, D.frame, F, s, 0.13, 0.07, [10], [6.7, 8.4, 9.5, 10.6]); fq(TR, D.panel, F, s.u0 + 0.07, s.u1 - 0.07, 8.4, 9.5, 0.145);
      slab(MT, D.edge, F, 13.0, 13.9, 5.6, 12.3, -0.06, 0);
      for (let y = 5.75; y < 12.2; y += 0.3) slab(MT, '#c9cac6', F, 13.05, 13.85, y, y + 0.12, -0.11, -0.06);
    }
    for (const [F, L] of Object.values(R)) slab(MT, D.edge, F, -0.25, L + 0.25, FA, TOP, -0.25, 0.4);
    H.ext(RF, '#6f7173', H.rr(X0 + 0.1, X1 - 0.1, Z0 + 0.1, Z1 - 0.1), FA + 0.05, TOP - 0.18);
    for (const [x, z] of [[-470, 606], [-440, 612]]) H.rtu(x, z, 3, 2.4, TOP - 0.18, 1.4);
    yield;
    // the Link Gallery, from the block to the museum
    const G0 = 596.1, G1 = 611.4, GX = -379.4, GT = 4.55, N = 9, OV = 1.0;
    for (const [F, L] of [H.rectFrames(X1, GX, G0, G1).S, H.rectFrames(X1, GX, G0, G1).N]) {
      const st = L / (N * 3), south = F.n[2] > 0, west = (u) => (south ? u : L - u);     // (west: metres from the block)
      fq(TR, D.base, F, 0, L, 0, 0.14, 0);
      fq(GL, C.glassT, F, 0, L, 0.14, GT, 0.1);
      for (let i = 0; i <= N * 3; i++) fbx(MT, D.post, F, Math.max(0, i * st - 0.035), Math.min(L, i * st + 0.035), 0.14, GT, 0, 0.1);
      for (const [y, t] of [[0.14, 0.1], [2.72, 0.09], [GT - 0.1, 0.1]]) fbx(MT, D.post, F, 0, L, y, y + t, 0.02, 0.1);
      for (let i = 0; i < N; i++) { const p = F.P((i + 0.5) * st * 3, 0, -0.6); H.bx(MT, D.post, p[0] - 0.09, p[0] + 0.09, 0, GT, p[2] - 0.09, p[2] + 0.09); }
      for (const a of [1, 24]) {                                                            // its doors: by the block, by the museum
        const u = Math.min(west(a * st), west((a + 1) * st)), h = { u0: u + 0.035, u1: u + st - 0.035, y0: 0.02, y1: 2.72 };
        fq(GL, '#33444f', F, h.u0, h.u1, h.y0, h.y1, 0.03); sash(MT, '#8d9192', F, h, 0.01, 0.07, [(h.u0 + h.u1) / 2]);
        for (const s of [-0.12, 0.12]) fbx(MT, '#c9c6bd', F, (h.u0 + h.u1) / 2 + s - 0.015, (h.u0 + h.u1) / 2 + s + 0.015, 0.9, 1.5, -0.06, -0.02);
      }
      fq(MT, D.edge, F, 0, L, GT, GT + 0.55, -OV);
      H.hq(MT, '#d9d7d0', F, 0, L, GT, -OV, 0.1, -1);
    }
    H.hpave(RF, '#bdbab2', X1, GX, G0 - OV, G1 + OV, GT + 0.55);
  }

  return { object: yield* H.finishSteps({ roofKind: 6 }) };
}
