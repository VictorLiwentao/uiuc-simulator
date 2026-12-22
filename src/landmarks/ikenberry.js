// Ikenberry Commons, the new halls and the dining centre (2008-2016, KSQ / Booth Hansen / Nagle Hartray), modelled from
// architects' and University Housing photos and the satellite view:
//  - Nugent Hall (2012) on Gregory Drive: an L of red-brown brick, a buff cast-stone ground storey and a buff top
//    storey, thin stone bands at every floor, white-framed punched windows on stone sills under stone heads; at the
//    north-west corner a six-storey glass tower in a silver mullion grid, wrapping the corner, with a plain brick top
//    standing a storey above the roof; a second glazed stair at the east end of the Gregory front.
//  - Wassaja Hall (2016): four storeys of darker purple-brown brick over a low buff base, a buff cornice band, glazed
//    corner stair/lounge towers on the chamfered corners that glow at night (the court's basket vessels are in
//    south-art.js).
//  - Bousfield Hall (2016): six storeys, an L round a court, red brick with a buff ground storey and top storey, buff
//    stone corner piers, multi-storey glass lounge bays in the long fronts and a glazed public corner at the east end.
//  - Ikenberry Dining Center / Student Dining and Residential Programs Building (2010): two storeys, a semicircular
//    dining room facing the Commons lawn with a full-height glass wall under two sweeping white metal eaves (the lower
//    one on slender round white columns), a clerestory band between them; brick wings with punched windows; a
//    clerestory monitor over the servery on the north block; a paved terrace and prairie planting.
export const meta = { name: 'Ikenberry Commons: Nugent, Wassaja, Bousfield and the Dining Center', osm: ['w265726376', 'w526844623', 'w265723529', 'w265726375'] };
import { makeHall } from './hall-kit.js';

export function* build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const fp = (id) => { const f = kit.footprint(id); return f ? f.outer : null; };
  const C = { stone: '#c9b693', stoneD: '#b8a582', frame: '#ecebe6', mull: '#c9cdcf', glass: '#1d262b', glassT: '#24343f', roof: '#a9aaa7',
    roofW: '#d9d9d4', door: '#2c3034', soil: '#463a2e', conc: '#c3bdb2', white: '#eeeeea', whiteS: '#d6d6d2', rust: '#9a4a24', flag: '#b9ac94' };
  yield;

  // a box-shaped stair/lounge tower top or a raised volume: brick, buff coping
  function volume(ring, y0, y1, col, cope = C.stone) {
    H.ext(BR, col, ring, y0, y1);
    H.ext(TR, cope, kit.offset(ring, 0.12), y1, y1 + 0.38, [kit.offset(ring, -0.3)]);
    H.ext(RF, C.roof, kit.offset(ring, -0.25), y1 - 0.3, y1 + 0.1);
  }

  // ================================================================ NUGENT HALL (2012), 6 storeys
  {
    const ring = fp('w265726376');
    if (ring) {
      const fl = [0, 4.3, 7.5, 10.7, 13.9, 17.1];
      H.hall(ring, { floors: fl, top: 20.9, base: 4.3, stoneTop: 17.1, brick: '#713a2c', bands: true, heads: true, piers: false, pairEvery: 5,
        glass: [[-866, -854.5, 373, 387, 4.3, 20.9], [-802, -790, 374, 380, 0.2, 20.9]],
        doors: [[-812, 393.9], [-850, 425], [-773, 389.2]],
        rtus: [[-830, 383, 4, 2.5], [-780, 382, 3, 2], [-857, 420, 3, 3]] });
      // the corner tower's brick top, a storey above the roof
      volume([[-864.4, 375.8], [-853.5, 375.6], [-853.5, 386.5], [-864.0, 386.5]], 20.9, 24.6, '#713a2c');
    }
  }
  yield;

  // ================================================================ WASSAJA HALL (2016), 4 storeys
  {
    const ring = fp('w526844623');
    if (ring) {
      const fl = [0, 4.0, 7.15, 10.3];
      H.hall(ring, { floors: fl, top: 13.9, base: 1.0, gSill: 1.0, stoneTop: null, brick: '#5a302b', bands: false, heads: false, corniceBand: true, pairEvery: 4, ww: 1.4,
        glass: [[-953, -940, 374, 383, 0.2, 13.9], [-953, -938, 471, 480, 0.2, 13.9], [-884, -878, 426, 438.5, 0.2, 13.9], [-934, -927, 396, 409, 1.0, 13.9], [-934, -927, 445, 458, 1.0, 13.9]],
        doors: [[-929.3, 388], [-928.4, 466], [-899, 416]],
        rtus: [[-940, 430, 3, 3], [-905, 428, 3, 2]] });
    }
    // (the court's Cor-ten basket vessels, The Long Way Home, are in south-art.js)
  }
  yield;

  // ================================================================ BOUSFIELD HALL (2016), 6 storeys
  {
    const ring = fp('w265723529');
    if (ring) {
      const fl = [0, 4.2, 7.35, 10.5, 13.65, 16.8];
      H.hall(ring, { floors: fl, top: 20.6, base: 4.2, stoneTop: 16.8, brick: '#74392b', bands: false, heads: false, piers: true, pairEvery: 0, ww: 1.6, sill: 0.7, head: 0.4,
        glass: [[-934, -925, 578, 590, 4.2, 16.8], [-896, -886, 603, 609, 4.2, 16.8], [-896, -886, 620, 626, 4.2, 16.8], [-856, -850, 604, 625, 0.2, 20.6], [-950, -944, 585, 597, 4.2, 16.8]],
        doors: [[-905, 606], [-928.3, 575], [-870, 622.9]],
        rtus: [[-938, 575, 3, 3], [-875, 614, 4, 2.5], [-905, 615, 3, 2]] });
    }
  }
  yield;

  // ================================================================ IKENBERRY DINING CENTER (SDRP), 2 storeys
  {
    const ring = fp('w265726375');
    const CX = -702.4, CZ = 414.6, R = 35.6, A0 = 19 * Math.PI / 180, A1 = 165 * Math.PI / 180;
    const onArc = (x, z) => { const r = Math.hypot(x - CX, z - CZ), a = Math.atan2(z - CZ, x - CX); return r > 32 && r < 37.4 && a > A0 - 0.08 && a < A1 + 0.08; };
    const TOP = 10.2;
    if (ring) {
      // brick everywhere except the arc: two storeys of punched windows (tall on the ground floor)
      const edges = H.ringFrames(ring);
      for (const e of edges) {
        const { F, L } = e, m = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
        if (onArc(m[0], m[1])) continue;
        const n = Math.floor((L - 1.0) / 3.6), hs = [];
        if (L > 4.5) for (let k = 0; k < n; k++) {
          const u = (L - n * 3.6) / 2 + 3.6 * (k + 0.5);
          hs.push({ u0: u - 1.1, u1: u + 1.1, y0: 0.6, y1: 3.9, D: 0.22, rc: C.stone });
          hs.push({ u0: u - 1.1, u1: u + 1.1, y0: 5.6, y1: 8.2, D: 0.22, rc: C.stone });
        }
        H.wall(BR, '#7a3e2f', F, 0, L, 0, TOP, 0, hs.map(h => ({ ...h, g: C.glass, rM: TR })));
        for (const h of hs) { H.sash(MT, C.mull, F, h, h.D - 0.03, 0.08, [(h.u0 + h.u1) / 2], [h.y0 + (h.y1 - h.y0) * 0.7]); H.slab(TR, C.stone, F, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.14, h.y0, -0.06, 0.2); }
        H.slab(TR, C.stone, F, 0, L, 0, 0.55, -0.05, 0);
        H.slab(TR, C.stone, F, 0, L, 4.6, 5.0, -0.04, 0);
        H.slab(MT, C.white, F, -0.1, L + 0.1, TOP, TOP + 0.45, -0.25, 0.3);
      }
      H.ext(RF, C.roofW, kit.offset(ring, -0.1), TOP - 0.5, TOP + 0.15);
      // the servery's clerestory monitor on the north block, rooftop units
      H.bx(GL, C.glassT, -722, -646, TOP + 0.15, TOP + 2.3, 379.5, 384.5);
      for (let x = -722; x <= -646; x += 2.0) H.bx(MT, C.mull, x - 0.06, x + 0.06, TOP + 0.15, TOP + 2.3, 379.4, 384.6);
      H.bx(MT, C.white, -723, -645, TOP + 2.3, TOP + 2.65, 378.8, 385.2);
      for (const [x, z, w, d] of [[-700, 395, 5, 3], [-668, 396, 4, 3], [-635, 400, 3, 3], [-635, 425, 3, 2.5]]) H.rtu(x, z, w, d, TOP + 0.15, 1.6);
    }
    // the dining room's glass drum under two sweeping white eaves
    {
      const N = 40, pts = (r, y) => { const out = []; for (let i = 0; i <= N; i++) { const a = A0 + (A1 - A0) * i / N; out.push([CX + r * Math.cos(a), y, CZ + r * Math.sin(a)]); } return out; };
      const band = (M, c, r, y0, y1) => { const a = pts(r, y0), b = pts(r, y1); for (let i = 0; i < N; i++) { const mx = (a[i][0] + a[i + 1][0]) / 2 - CX, mz = (a[i][2] + a[i + 1][2]) / 2 - CZ; H.quad(M, c, a[i], a[i + 1], b[i + 1], b[i], [mx, 0, mz]); } };
      const ann = (M, c, r0, r1, y, dir) => { const a = pts(r0, y), b = pts(r1, y); for (let i = 0; i < N; i++) H.quad(M, c, a[i], a[i + 1], b[i + 1], b[i], [0, dir, 0]); };
      const Rg = R - 1.2;
      // glass: lower storey and clerestory, with mullions
      band(GL, C.glassT, Rg, 0.05, 4.4); band(GL, C.glassT, Rg - 1.5, 5.2, 8.6);
      const ga = pts(Rg + 0.05, 0), gb = pts(Rg - 1.45, 0);
      for (let i = 0; i <= N; i++) {
        H.bx(MT, C.mull, ga[i][0] - 0.06, ga[i][0] + 0.06, 0.05, 4.4, ga[i][2] - 0.06, ga[i][2] + 0.06);
        H.bx(MT, C.mull, gb[i][0] - 0.05, gb[i][0] + 0.05, 5.2, 8.6, gb[i][2] - 0.05, gb[i][2] + 0.05);
      }
      band(MT, C.mull, Rg + 0.04, 2.6, 2.7);
      // lower eave: a deep white fascia band, soffit back to the glass, slender round columns
      band(MT, C.white, R + 2.0, 4.4, 5.25); ann(MT, C.whiteS, Rg, R + 2.0, 4.4, -1); ann(MT, C.white, Rg - 1.5, R + 2.0, 5.25, 1);
      band(MT, C.whiteS, R + 2.05, 4.75, 4.8);
      // upper eave: the roof edge sweeping out over the clerestory
      band(MT, C.white, R + 0.9, 8.6, TOP + 0.6); ann(MT, C.whiteS, Rg - 1.5, R + 0.9, 8.6, -1); ann(MT, C.white, R - 0.5, R + 0.9, TOP + 0.6, 1);
      const cols = pts(R + 1.2, 0);
      for (let i = 2; i < N; i += 4) { H.cyl(TR, C.white, 0.2, 0.2, 4.4, cols[i][0], 0, cols[i][2], 12); kit.collideCircle(cols[i][0], cols[i][2], 0.22, 4.4); }
      // terrace paving under the eave, a low limestone wall and prairie planting in front
      const pa = pts(Rg, 0), pb = pts(R + 2.6, 0);
      for (let i = 0; i < N; i++) H.quad(TR, C.conc, [pa[i][0], 0.07, pa[i][2]], [pa[i + 1][0], 0.07, pa[i + 1][2]], [pb[i + 1][0], 0.07, pb[i + 1][2]], [pb[i][0], 0.07, pb[i][2]], [0, 1, 0]);
      // prairie planting along the terrace edge (not solid: paths cross it)
      const wa = pts(R + 3.6, 0);
      for (let i = 1; i < N; i += 2) kit.shrub(wa[i][0], 0, wa[i][2], 0.7 + 0.3 * ((i * 7) % 3) / 2, 1.4, i % 4 === 1 ? [1.05, 1.0, 0.7] : [0.95, 1.05, 0.85]);
    }
    // a monument sign on the lawn in front of the dining room
    {
      const x = -748, z = 452.5, F = H.frame(x - 2.6, z, 0, 1);
      H.fbx(BR, '#7a3e2f', F, 0, 5.2, 0, 1.25, -0.25, 0.25); H.fbx(TR, C.stone, F, -0.08, 5.28, 1.25, 1.38, -0.32, 0.32);
      H.fbx(TR, C.stone, F, 0.3, 4.9, 0.3, 1.05, -0.28, -0.25);
      H.letters(MT, '#13294b', F, 'IKENBERRY', 2.6, 0.66, 0.28, -0.28, 0.03);
      H.letters(MT, '#13294b', F, 'DINING CENTER', 2.6, 0.38, 0.18, -0.28, 0.03);
      kit.collideBox(x, z, 5.2, 0.5, 0, 1.4); kit.signLight(x, z, 0, 1);
    }
  }
  yield;

  const group = yield* H.finishSteps();
  return { object: group };
}
