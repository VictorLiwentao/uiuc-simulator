// The Peabody Drive "Six Pack" halls of Ikenberry Commons that still stand: Scott, Snyder and Weston (1960-61) and
// Hopkins (1958, the same design). Modelled from Commons photos of Hopkins and Scott and the satellite view:
//  - each hall is a four-storey hollow square round a lawn court (OSM outlines with the court as an inner ring);
//  - the long north and south fronts and the court walls are three bands of continuous ribbon windows over silver
//    ribbed aluminium spandrel panels, the windows split by dark mullions into narrow and wide panes, window air
//    conditioners in many of them; the bands stand a little proud of the brick;
//  - the corners are plain red-brown brick blocks with a thin white metal coping, a step in the parapet over the
//    stair; brick stair towers stand out of the east and west ends (the small bumps in the outlines) and rise above
//    the roof as penthouses;
//  - under the ribbon bands the ground floor is open on round concrete columns, the entrance glass and dark brick
//    tucked in behind with the hall's name in small letters on the fascia over the doors;
//  - flat dark roofs with a light metal edge, small vents.
export const meta = { name: 'Scott, Snyder, Weston and Hopkins Halls', osm: ['r1954674', 'r1956136', 'r1860883', 'r3166284'] };
import { makeHall } from './hall-kit.js';

export function build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const C = { brick: '#673b31', brickD: '#56322a', cope: '#d9dbd9', span: '#bcc1c4', spanD: '#959ba0', mull: '#3a3d40', col: '#d8d5cd',
    roof: '#4a4c4f', conc: '#bdb8ae', ac: '#dcdcd6', door: '#2b2e31', letter: '#2c2e31', soffit: '#c9c7c0', glass: '#1d262b' };
  const Y = { g1: 3.25, top: 12.35, par: 13.05 };        // ground floor head, ribbon top, brick parapet top
  const BANDS = [[3.25, 4.2, 5.75], [5.75, 7.2, 8.75], [8.75, 10.2, 11.75]];   // [spandrel bottom, window sill, window head]
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // a ribbon-window band zone on face F from u0 to u1 (all three upper floors), proud by 0.18 m
  function ribbon(F, u0, u1, ac = true) {
    const P = -0.18;
    for (const [s0, w0, w1] of BANDS) {
      // spandrel: ribbed aluminium, proud, with grooves
      H.slab(MT, C.span, F, u0, u1, s0, w0, P, 0);
      for (let y = s0 + 0.25; y < w0 - 0.1; y += 0.32) H.fq(MT, C.spanD, F, u0, u1, y, y + 0.03, P - 0.005);
      for (let u = u0 + 1.2; u < u1 - 0.3; u += 1.2) H.fq(MT, C.spanD, F, u - 0.02, u + 0.02, s0, w0, P - 0.006);
      // glass and mullions, set 0.12 behind the spandrel face; room dividers every ~3.6 m are wide enough to split the panes
      const n = Math.max(1, Math.round((u1 - u0) / 3.6)), rw = (u1 - u0) / n;
      for (let i = 0; i < n; i++) {
        const a = u0 + i * rw, b = a + rw;
        H.fq(GL, C.glass, F, a + 0.17, b - 0.17, w0, w1, P + 0.12);
        H.fq(MT, C.mull, F, a, a + 0.17, w0, w1, P + 0.1); H.fq(MT, C.mull, F, b - 0.17, b, w0, w1, P + 0.1);
        const um = a + rw * 0.38; H.fq(MT, C.mull, F, um - 0.035, um + 0.035, w0, w1, P + 0.1);
        H.fq(MT, C.mull, F, a + 0.17, b - 0.17, w0 + 0.55, w0 + 0.6, P + 0.1);
        H.fq(MT, C.mull, F, a + 0.17, b - 0.17, w1 - 0.06, w1, P + 0.1);
        // reveals top and bottom of the strip
        if (ac && rnd() < 0.45) { const ua = a + 0.35 + rnd() * (rw - 1.2); H.fbx(MT, C.ac, F, ua, ua + 0.62, w0 + 0.02, w0 + 0.45, P - 0.28, P + 0.12); H.fbx(MT, '#a9aaa5', F, ua + 0.05, ua + 0.57, w0 + 0.08, w0 + 0.4, P - 0.29, P - 0.28); }
      }
      H.hq(MT, C.span, F, u0, u1, w1, P, P + 0.12, -1); H.hq(MT, C.spanD, F, u0, u1, w0, P, P + 0.12, 1);
    }
    // top fascia over the last band, with a thin cap
    H.slab(MT, C.span, F, u0, u1, BANDS[2][2], Y.top, P, 0);
    H.slab(MT, C.cope, F, u0 - 0.02, u1 + 0.02, Y.top, Y.top + 0.12, P - 0.04, 0.3);
  }
  // open ground floor under a ribbon zone: soffit, round columns on the face line, recessed brick/glass wall
  function pilotis(F, u0, u1, name, rec = 2.6) {
    H.hq(TR, C.soffit, F, u0, u1, Y.g1, -0.18, rec, -1);
    const n = Math.max(2, Math.round((u1 - u0) / 4.6)), st = (u1 - u0) / n;
    for (let i = 0; i <= n; i++) { const u = u0 + i * st; if (i === 0 || i === n) continue; H.fcyl(TR, C.col, F, u, 0.25, 0.22, 0, Y.g1, 12); }
    // back wall: brick with glass panels and a pair of door sets in the middle
    const mid = (u0 + u1) / 2, holes = [];
    for (let u = u0 + 1.2; u + 2.4 < u1 - 1.0; u += 4.6) if (Math.abs(u + 1.2 - mid) > 3.4) holes.push({ u0: u, u1: u + 2.4, y0: 0.9, y1: 2.6, D: 0.1 });
    holes.push({ u0: mid - 2.6, u1: mid + 2.6, y0: 0, y1: 2.75, D: 0.12 });
    H.wall(BR, C.brickD, F, u0, u1, 0, Y.g1, rec, holes);
    for (const h of holes) if (h.y0 === 0) { H.sash(MT, C.door, F, h, rec + 0.1, 0.08, [mid - 1.3, mid, mid + 1.3], [2.3]); H.fbx(MT, C.door, F, mid - 0.9, mid - 0.86, 0.9, 1.1, rec + 0.02, rec + 0.08); }
    else H.sash(MT, C.mull, F, h, rec + 0.08, 0.06, [h.u0 + 1.2]);
    // end returns of the recess
    H.sq(BR, C.brick, F, u0, 0, Y.g1, -0.02, rec, 1); H.sq(BR, C.brick, F, u1, 0, Y.g1, -0.02, rec, -1);
    H.hpave(TR, C.conc, ...(() => { const a = F.P(u0, 0, -0.2), b = F.P(u1, 0, rec); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])]; })(), 0.06);
    if (name) {
      H.letters(MT, C.letter, F, name, mid, BANDS[0][0] + 0.28, 0.38, -0.19, 0.03);
      H.fbx(MT, '#8c2a1f', F, mid + 4.2, mid + 4.5, BANDS[0][0] + 0.3, BANDS[0][0] + 0.6, -0.22, -0.18);   // the little red fire-department sign
    }
  }
  // plain brick zone on face F
  const brick = (F, u0, u1, y1 = Y.par, holes = []) => { H.wall(BR, C.brick, F, u0, u1, 0, y1, 0, holes); H.bq(BR, C.brick, F, u0, u1, Y.par - 0.5, y1, 0.28); };   // (and the parapet's back)
  const coping = (F, u0, u1, y) => H.slab(MT, C.cope, F, u0 - 0.06, u1 + 0.06, y, y + 0.16, -0.08, 0.3);

  function hall(o) {
    const { x0, x1, z0, z1, cx0, cx1, cz0, cz1, name, bumps } = o;
    const R = H.rectFrames(x0, x1, z0, z1);
    const wW = cx0 - x0, wE = x1 - cx1;     // west and east wing widths
    // long fronts: brick corner blocks, ribbon over pilotis between
    for (const k of ['N', 'S']) {
      const [F, L] = R[k], a = k === 'S' ? wW : wE, b = L - (k === 'S' ? wE : wW);
      brick(F, 0, a); brick(F, b, L);
      for (const u of [a - 1.4, b + 1.4]) { H.fbx(MT, '#7d7f80', F, u - 0.07, u + 0.07, 0.2, Y.par - 0.2, -0.16, -0.02); H.fbx(MT, '#7d7f80', F, u - 0.1, u + 0.1, 0, 0.25, -0.4, -0.02); }
      H.slab(BR, C.brick, F, b + 2.5, L - 2.0, Y.par, Y.par + 0.7, -0.001, 0.4); H.slab(MT, C.cope, F, b + 2.44, L - 1.94, Y.par + 0.7, Y.par + 0.86, -0.08, 0.46);
      ribbon(F, a, b);
      pilotis(F, a, b, k === o.front ? name : null);
      coping(F, 0, a, Y.par); coping(F, b, L, Y.par);
      // the parapet behind the ribbon fascia
      H.fq(BR, C.brick, F, a, b, Y.top, Y.par - 0.3, 0.3); H.slab(MT, C.cope, F, a, b, Y.par - 0.3, Y.par - 0.18, 0.2, 0.5);
    }
    // ends: brick with a short ribbon zone between the two stair towers
    for (const k of ['E', 'W']) {
      const [F, L] = R[k], bs = bumps ? bumps[k] : null;
      const a = bs ? bs[0][1] + 1.0 : 11, b = bs ? bs[1][0] - 1.0 : L - 11;
      brick(F, 0, a); brick(F, b, L);
      ribbon(F, a, b);
      H.fq(BR, C.brick, F, a, b, Y.top, Y.par - 0.3, 0.3); H.slab(MT, C.cope, F, a, b, Y.par - 0.3, Y.par - 0.18, 0.2, 0.5);
      coping(F, 0, a, Y.par); coping(F, b, L, Y.par);
      // ground floor windows in the brick under the ribbon
      const gh = []; for (let u = a + 1.5; u + 1.6 < b - 1; u += 3.6) gh.push({ u0: u, u1: u + 1.6, y0: 0.95, y1: 2.45, D: 0.15 });
      H.wall(BR, C.brick, F, a, b, 0, BANDS[0][0], 0, gh); gh.forEach(h => H.sash(MT, C.mull, F, h, 0.12, 0.06, [(h.u0 + h.u1) / 2]));
      // stair towers: proud brick piers with a slot of glass on each landing, rising above the roof
      if (bs) for (const [s0, s1] of bs) {
        const d = o.bumpD, yt = Y.par + 2.4, um = (s0 + s1) / 2;
        const sl = []; for (let i = 0; i < 4; i++) { const y = 1.6 + i * 3.0; sl.push({ u0: um - 0.35, u1: um + 0.35, y0: y, y1: y + 1.4, D: 0.15 }); }
        sl[0] = { u0: um - 0.55, u1: um + 0.55, y0: 0, y1: 2.25, D: 0.12, g: null };
        H.wall(BR, C.brick, F, s0, s1, 0, yt, -d, sl);
        H.fbx(MT, C.door, F, um - 0.55, um + 0.55, 0, 2.25, -d + 0.1, -d + 0.14);
        H.sq(BR, C.brick, F, s0, 0, yt, -d, 0.3, -1); H.sq(BR, C.brick, F, s1, 0, yt, -d, 0.3, 1);
        for (const [s, e] of [[s0, -1], [s1, 1]]) H.sq(BR, C.brick, F, s, Y.par - 0.5, yt, 0.3, 2.5, e);   // over the roof: its sides and back
        H.bq(BR, C.brick, F, s0, s1, Y.par - 0.5, yt, 2.5);
        H.hq(BR, C.brick, F, s0, s1, yt, -d, 2.5, 1);
        H.slab(MT, C.cope, F, s0 - 0.06, s1 + 0.06, yt, yt + 0.15, -d - 0.06, 2.6);
      }
    }
    // court walls: ribbons on all four sides over a glazed ground floor
    const CR = H.rectFrames(cx0, cx1, cz0, cz1);
    for (const k of ['N', 'S', 'E', 'W']) {
      const [F0, L] = CR[k];
      const F = H.frame(...(() => { const p = F0.P(L, 0, 0); return [p[0], p[2]]; })(), -F0.n[0], -F0.n[2]);   // the inner face looks into the court
      brick(F, 0, 1.2); brick(F, L - 1.2, L);
      ribbon(F, 1.2, L - 1.2, false);
      const gh = []; for (let u = 2.0; u + 2.2 < L - 1.6; u += 3.6) gh.push({ u0: u, u1: u + 2.2, y0: 0.8, y1: 2.7, D: 0.12 });
      H.wall(BR, C.brick, F, 1.2, L - 1.2, 0, BANDS[0][0], 0, gh); gh.forEach(h => H.sash(MT, C.mull, F, h, 0.1, 0.06, [(h.u0 + h.u1) / 2]));
      H.fq(BR, C.brick, F, 1.2, L - 1.2, Y.top, Y.par - 0.3, 0.3); H.slab(MT, C.cope, F, 1.2, L - 1.2, Y.par - 0.3, Y.par - 0.18, 0.2, 0.5);
    }
    // roof: dark membrane over the wings, light coping already on the faces; corner caps; vents
    const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], court = [[cx0, cz0], [cx0, cz1], [cx1, cz1], [cx1, cz0]];
    H.ext(RF, C.roof, kit.offset(ring, -0.25), Y.par - 0.9, Y.par - 0.35, [kit.offset(court, -0.25)]);
    for (const [x, z] of [[(x0 + cx0) / 2, (z0 + cz0) / 2], [(x1 + cx1) / 2, (z1 + cz1) / 2], [(x0 + cx0) / 2, (z1 + cz1) / 2], [(x1 + cx1) / 2, (z0 + cz0) / 2]]) {
      H.bx(MT, '#a7abad', x - 1.2, x + 1.2, Y.par - 0.35, Y.par + 0.9, z - 1.0, z + 1.0); H.bx(MT, '#7e8385', x - 1.3, x + 1.3, Y.par + 0.9, Y.par + 1.0, z - 1.1, z + 1.1);
    }
    for (let x = cx0 + 4; x < cx1 - 2; x += 9) { H.cyl(MT, '#9da2a4', 0.3, 0.3, 0.7, x, Y.par - 0.35, (z0 + cz0) / 2, 8); H.cyl(MT, '#9da2a4', 0.3, 0.3, 0.7, x + 3, Y.par - 0.35, (z1 + cz1) / 2, 8); }
    // a concrete apron at the pilotis, shrubs along the brick ends
    for (const [x, z] of o.shrubs || []) kit.shrub(x, 0, z, 1.1, 1.6, [0.85, 0.95, 0.85]);
  }

  // OSM outlines (x0,x1,z0,z1 outer; court inner; stair bumps along the east and west ends, u measured along that face)
  // u on the east face runs north -> south... frame E origin is the south-east corner (x1, z1) running north.
  const bumpsOf = (z0, z1, e, w) => ({ E: e.map(([a, b]) => [z1 - b, z1 - a]).sort((p, q) => p[0] - q[0]), W: w.map(([a, b]) => [a - z0, b - z0]).sort((p, q) => p[0] - q[0]) });
  hall({ name: 'Snyder Hall', front: 'S', x0: -707.0, x1: -644.2, z0: 545.6, z1: 588.6, cx0: -694.0, cx1: -656.8, cz0: 557.0, cz1: 576.6,
    bumps: bumpsOf(545.6, 588.6, [[553.0, 556.6], [577.4, 581.2]], [[553.0, 556.6], [577.4, 581.2]]), bumpD: 0.05 });
  hall({ name: 'Weston Hall', front: 'N', x0: -720.6, x1: -657.9, z0: 460.2, z1: 504.2, cx0: -708.0, cx1: -671.0, cz0: 472.4, cz1: 491.8,
    bumps: bumpsOf(460.2, 504.2, [[467.6, 471.1], [492.1, 496.5]], [[468.1, 471.7], [492.9, 496.7]]), bumpD: 1.7 });
  hall({ name: 'Hopkins Hall', front: 'S', x0: -930.3, x1: -867.5, z0: 509.6, z1: 553.7, cx0: -917.5, cx1: -880.4, cz0: 521.8, cz1: 541.5,
    bumps: bumpsOf(509.6, 553.7, [[517.2, 520.9], [541.8, 545.7]], [[517.6, 521.3], [542.7, 546.1]]), bumpD: 1.6 });
  hall({ name: 'Scott Hall', front: 'N', x0: -837.2, x1: -775.4, z0: 563.2, z1: 607.0, cx0: -825.8, cx1: -787.5, cz0: 575.0, cz1: 594.0,
    bumps: bumpsOf(563.2, 607.0, [[570.4, 574.0], [595.1, 599.0]], [[571.0, 574.5], [595.2, 599.1]]), bumpD: 1.5 });

  const group = H.finish();
  return { object: group };
}
