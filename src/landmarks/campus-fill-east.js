// Campus buildings, central and east (round 9): the 29 halls in this part of campus that were still procedural
// boxes, each fitted to its OSM outline and dressed from street photos (Google Street View, the university's own
// pages) and the satellite view:
//  - University YMCA on Wright Street (1907): Tudor Revival red brick with limestone bands, stone-mullioned window
//    groups, a gabled entrance bay with a Tudor-arched limestone doorway, a gabled south pavilion, a grey slate roof
//    with shed dormers and a tall chimney; a paved forecourt with benches, planters and a name sign before the lawn.
//  - Spurlock Museum (2002): a pinwheel of four steep-gabled deep red-brown brick pavilions (light grey-green
//    standing-seam roofs, limestone base, limestone diamonds in the gables, a few wide low windows) round a brick
//    atrium core, glazed low down between the pavilions; the glass entrance under a dark canopy and the name carved
//    in limestone beside it, in a paved court; gardens (round 15 photo pass, see spurlock()).
//  - Busey and Evans Halls (1918, 1912): Georgian red brick women's residence halls, four storeys of white-framed sash
//    windows between giant white pilasters, a white cornice and balustraded parapet, white pedimented doorcases.
//  - Campus Center apartments (601 S Sixth, the unnamed relation r10267841 and its west part w507664136): a
//    seven-storey orange-red brick block over a shop podium on Sixth Street and Healey Street, paired white windows,
//    a buff brick stair bay, a tan cornice, a courtyard deck over the podium.
//  - Music Building (1972) and the Music and Performing Arts Library: brown-red brick with rows of tall narrow slot
//    windows over a deep-set glazed ground floor, a windowless brick tower, a concrete band and parapet.
//  - Swanlund Administration Building: six storeys of red brick with a close grid of deep-set bronze windows and a
//    glazed corner on John Street, a limestone name sign and planters at its entrance.
//  - Levis Faculty Center, Coble Hall, Turner Student Services, the School of Information Sciences, International
//    Studies: Georgian red brick with limestone trim, white cornices and slate hip roofs or parapets.
//  - Sigma Delta Tau, Alpha Omicron Pi, Delta Gamma and Alpha Delta Pi: Greek Revival houses with giant white
//    columned porticoes under pediments, slate hip roofs with dormers.
//  - Speech and Hearing, Harding Band, Child Development (and its two fenced play yards), Admissions and Records, LER, Chez Veterans Center, Irwin
//    Doctoral Study Hall, Nuclear Radiation and Optical Physics labs and the unnamed university buildings: post-war
//    campus modern in brick with precast bands, ribbon or punched windows, canopied entrances and rooftop plant.
// Every hall gets its entrance steps, an entry walk out to the nearest path, foundation planting and a few trees
// (all placed only where the map has no street, path, wall or tree). The map footprints keep their collision.
// Round 11 (photo pass, from Street View captures listed in the r11 refs notes):
//  - Nevada Street, the cultural centres and ethnic studies houses: the Asian American Studies foursquare (shingled
//    upper storey over white, hipped roof and dormer) and the Asian American Cultural Center behind it in the same
//    dress; the Bruce D. Nesbitt African American Cultural Center (2019: a striped multi-tone brick upper storey
//    cantilevered over a glass ground floor, slot windows); Native American House (a brick front-gabled bungalow);
//    American Indian Studies (brick, hipped, a two-storey glazed sun porch); Gender and Women's Studies (grey siding,
//    the timber access ramp); La Casa Cultural Latina (cream siding, twin front gables, columned porch); African
//    American Studies (white stucco Tudor, steep gables, end chimneys); the Nevada Building computer lab. Navy
//    university post signs with each centre's name and address.
//  - Oregon Street: Channing-Murray Foundation (Tudor, brick under half-timbering, the Red Herring's door), the
//    Campus Honors Program house (pale yellow siding, front gable, side porch, picnic tables), Latina/Latino Studies.
//  - Goodwin Avenue: Espresso Royale (white Mission stucco, red frames, the awning, the arched carriage door, patio)
//    and 710 Mart; Krannert View 2 and 3 apartments; the Chemistry Annex on Mathews; the Dance Administration house;
//    St. John's Rectory (limestone Tudor Gothic, brick-pier fence).
//  - The post-war halls redone from photos: Speech and Hearing (cantilevered ribbon-window storeys over brick piers),
//    Harding Band (Georgian), LER (brick and white precast, glass stair tower), Chez Veterans Center (brick under a
//    metal-panel top floor and deep eaves), Optical Physics (cream painted block), Nuclear Radiation Lab (windowless
//    brick box and office wing), Child Development, Admissions and Records (dark brick mass), Irwin (Georgian with
//    quoins), the unnamed 1970s lab on Springfield (brick towers), the cream-sided house on Gregory Street and the
//    small cafe pavilion by the library. Sigma Delta Tau, Alpha Omicron Pi and Alpha Delta Pi are the Tudor houses
//    they are, Delta Gamma the white colonial.
import { makeFacadeKit } from './facade-kit.js';
import { makeParts } from './campus-fill-east-parts.js';
import { playYard } from './play-yard.js';
import { makeDecals } from './ground-decal.js';

export const meta = {
  name: 'Campus buildings, central and east (round 9)',
  osm: [
    'r10267841', 'w507664136', 'w175637436', 'w142439018', 'w175628230', 'w229945850', 'w138183446', 'w225864307',
    'w1370732651', 'w175637438', 'w1374253572', 'w138484186', 'w175628220', 'w175628223', 'w562607689', 'w623506584',
    'w137918177', 'w175637443', 'w899247176', 'w138183408', 'w52158246', 'w622465048', 'w207772316', 'w138183424',
    'w562609204', 'w628934113', 'w175621681', 'w137475332', 'w175621685', 'w137475336',
    // round 11
    'w175621704', 'w175621683', 'w175621718', 'w175621693', 'w175621701', 'w175621699', 'w175621702', 'w175621691',
    'w175621722', 'w175621705', 'w175621710', 'w622152788', 'w220347992', 'w175621697', 'w157803092', 'w358729401',
    'w643166263', 'w175628236', 'w618395460',
  ],
};

export function* build(kit) {
  const t00 = performance.now();
  const F = makeFacadeKit(kit);
  const G = makeParts(F, kit);
  const tSetup = Math.round(performance.now() - t00);
  yield;
  const C = G.C;
  const jobs = [ymca, spurlock, buseyEvans, campusCenter, music, swanlund, georgians, greeks, moderns, nevada, oregonRow, goodwin, misc, cdlYards];
  const cnt = () => { let n = 0; for (const B of Object.values(F.BK)) { for (const T of B.t.values()) n += T.length / 9; for (const g of B.g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; } return n; };
  const dbg = {}; let last = 0;
  for (const j of jobs) {
    const t0 = performance.now();
    // (a job that is a generator is stepped through, so it can pause too)
    try { const r = j(F, G, C, kit); if (r && typeof r.next === 'function') yield* r; } catch (e) { console.error('campus-fill-east:', j.name, e); }
    const n = cnt(); dbg[j.name] = [Math.round(n - last), Math.round(performance.now() - t0)]; last = n;
    yield;
  }
  const t1 = performance.now(); dbg.setup = tSetup; const obj = yield* G.finish(); if (cdlYards.ground) { obj.add(cdlYards.ground); cdlYards.ground = null; } dbg.finish = Math.round(performance.now() - t1);
  if (typeof window !== 'undefined' && /[?&]debug/.test(window.location.search)) window.__feStats = dbg;
  return { object: obj };
}

// ------------------------------------------------------------------ shared row builders
// n storeys from yb, storey height fh, window height wh starting s above each floor
const storeys = (yb, n, fh, wh, w, o, s = 0.9, first = null) => {
  const r = [];
  for (let k = 0; k < n; k++) { const y0 = yb + s + k * fh; r.push({ y0, y1: y0 + (k === 0 && first ? first : wh), w, o }); }
  return r;
};

// ================================================================================== University YMCA
function ymca(F, G, C, kit) {
  const id = 'w138484186', fp = kit.footprint(id); if (!fp) return;
  F.site(fp.cx, fp.cz, F.phiOf(id));
  const { P } = F;
  const BR = P('brick', '#8f4532'), LS = P('stone', '#dcd2bd'), LSd = P('stone', '#c7bca5');
  const E = 8.6, YB = 0.9, XR = 7.5;            // eave, ground floor, back of the front range
  const ring = F.wind(F.fp(id));
  const mullion = { trim: LS, frameP: LS, sashOpt: { cols: 3, rows: 2, t: 0.12, bar: 0.1, meet: false }, lintel: { p: LS, h: 0.26, x: 0.14 } };
  const mull2 = { ...mullion, sashOpt: { cols: 2, rows: 2, t: 0.11, bar: 0.09, meet: false } };
  const sash = { trim: LS, frameP: P('stone', '#f0eee8'), sashOpt: { cols: 2, rows: 2 }, lintel: { p: LS, h: 0.24 } };
  let front = null;
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L, mx = (a[0] + b[0]) / 2;
    const holes = [];
    if (mx > 19) {           // the Wright Street front: u runs north from the south corner
      front = fr;
      const ud = 17.6;
      holes.push({ u: ud, w: 2.0, y0: YB, y1: 2.95, arch: true, noGlass: true });
      for (const u of [3.25]) for (const [y0, y1] of [[1.55, 3.55], [4.75, 6.75]]) F.win(holes, fr, u, y0, y1, 2.7, mullion);
      F.win(holes, fr, ud, 4.75, 6.75, 2.7, mullion);
      for (const u of [8.8, 12.4, 23.4, 27.6, 31.8]) for (const [y0, y1] of [[1.55, 3.55], [4.75, 6.75]]) F.win(holes, fr, u, y0, y1, 2.3, mull2);
      F.wall(BR, fr, 0, L, 0, E, holes);
      // the Tudor-arched doorway: oak doors in a limestone surround, a name panel over it
      F.fq(P('stone', '#6b4a2e'), fr, ud - 1.0, ud + 1.0, YB, 2.95 + 1.0, 0.3);
      F.fpoly(P('stone', '#6b4a2e'), fr, Array.from({ length: 11 }, (_, k) => [ud + Math.cos(k / 10 * Math.PI), 2.95 + Math.sin(k / 10 * Math.PI)]), 0.3);
      F.fq(P('stone', '#4e3522'), fr, ud - 0.03, ud + 0.03, YB, 3.95, 0.29);
      F.archBand(LS, fr, ud, 2.95, 1.0, 1.42, 0.12);
      for (const s of [-1, 1]) F.fbox(LS, fr, ud + s * 1.21 - 0.21, ud + s * 1.21 + 0.21, YB, 2.95, -0.12, 0.02);
      F.fbox(LS, fr, ud - 1.9, ud + 1.9, 4.42, 4.7, -0.14, 0.02);
      F.letters(P('stone', '#3a332b'), fr, 'UNIVERSITY YMCA', ud, 4.47, 0.19, 0.22, -0.15, 0.14);
      // quoins on the pavilion and the entrance bay
      for (const u of [6.5, 14.6, 20.6]) for (let y = YB, k = 0; y < E - 0.3; y += 0.6, k++) F.fbox(LSd, fr, u - (k % 2 ? 0.45 : 0.28), u + (k % 2 ? 0.45 : 0.28), y, y + 0.52, -0.06, 0.02);
      // gable windows (pavilion and entrance bay): limestone-framed two-light windows over the eave
      for (const [u, w, y0, y1] of [[3.25, 1.5, 9.2, 10.9], [ud, 1.2, 9.3, 10.7]]) {
        F.fq(F.GL, fr, u - w / 2, u + w / 2, y0, y1, -0.02);
        F.fbox(LS, fr, u - w / 2 - 0.16, u + w / 2 + 0.16, y0 - 0.18, y0, -0.1, 0.02); F.fbox(LS, fr, u - w / 2 - 0.16, u + w / 2 + 0.16, y1, y1 + 0.2, -0.1, 0.02);
        for (const s of [-1, 0, 1]) F.fbox(LS, fr, u + s * (w / 2 + 0.06) - 0.08, u + s * (w / 2 + 0.06) + 0.08, y0, y1, -0.08, 0.02);
      }
    } else {
      // the sides and back: two storeys of plain sash windows (the back hall lower, a flat roof behind a parapet)
      if (L > 4) {
        const n = Math.max(1, Math.round((L - 1.6) / 3.6)), st = (L - 1.6) / n;
        for (let k = 0; k < n; k++) { const u = 0.8 + st * (k + 0.5); for (const [y0, y1] of [[1.55, 3.5], [4.75, 6.7]]) F.win(holes, fr, u, y0, y1, 1.35, sash); }
      }
      F.wall(BR, fr, 0, L, 0, E, holes);
      // parapet along the back hall's walls
      let u0 = 0, u1 = L;
      if (Math.abs(fr.d[0]) > 0.9) { const uX = (XR - fr.px) * fr.d[0]; if (fr.d[0] > 0) u1 = Math.min(L, uX); else u0 = Math.max(0, uX); }
      if (u1 - u0 > 0.3) { F.fbox(BR, fr, u0, u1, E, E + 0.55, 0, 0.3); F.fbox(LS, fr, u0 - 0.04, u1 + 0.04, E + 0.55, E + 0.72, -0.05, 0.35); }
    }
    F.fbox(LS, fr, -0.06, L + 0.06, 0, YB + 0.05, -0.08, 0.02);
    for (const [u0, u1] of G.spans(L, mx > 19 ? [[16.0, 19.2]] : [])) F.fbox(LS, fr, u0 - (u0 ? 0 : 0.05), u1 + (u1 < L ? 0 : 0.05), 4.12, 4.32, -0.07, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, E - 0.3, E, -0.08, 0.02);
  });
  // roofs: the front range (ridge along Wright), the south pavilion and entrance bay cross-gables, the back hall flat
  const SL = P('roof', '#585c61');
  const rM = F.roof(SL, XR, 19.9, -16.7, 18.6, E, { pitch: 0.92, ov: 0.4, type: 'gable', axis: 'z', gableP: BR, soffit: LSd });
  const rP = F.roof(SL, 3.5, 19.9, 12.1, 18.6, E, { pitch: 0.92, ov: 0.35, type: 'gable', axis: 'x', gableP: BR, soffit: LSd });
  const rC = F.roof(SL, 11.0, 19.9, -2.0, 4.0, E, { pitch: 1.25, ov: 0.3, type: 'gable', axis: 'x', gableP: BR, soffit: LSd });
  // limestone copings on the gable rakes
  const rake = (x, zc, half, r, nx) => { for (const k of [-1, 1]) F.beam(LS, [x + nx * 0.08, r.yE + 0.1, zc + k * (half + 0.3)], [x + nx * 0.08, r.yR + 0.05, zc], 0.42, 0.3, [nx, 0, 0]); };
  rake(19.9, 15.35, 3.25, rP, 1); rake(19.9, 1.0, 3.0, rC, 1); rake(3.5, 15.35, 3.25, rP, -1);
  for (const [z, nz] of [[-16.7, -1], [18.6, 1]]) for (const k of [-1, 1]) F.beam(LS, [13.7 + k * (6.2 + 0.3), rM.yE + 0.1, z + nz * 0.08], [13.7, rM.yR + 0.05, z + nz * 0.08], 0.42, 0.3, [0, 0, nz]);
  for (const x of [19.9]) for (const zc of [15.35, 1.0]) F.box(LS, x - 0.2, x + 0.25, (zc > 10 ? rP : rC).yR, (zc > 10 ? rP : rC).yR + 0.6, zc - 0.2, zc + 0.2);
  F.flatPoly(P('roof', '#77797a'), [[XR, -16.65], [XR, 18.65], [-7.8, 18.7], [-7.9, -2.0], [-12.1, -1.9], [-12.1, -16.6]], E + 0.05);
  F.chimney(BR, LS, 14.2, -16.0, 1.8, 1.1, 9.0, 16.6);
  F.chimney(BR, LS, 9.0, 18.0, 1.4, 0.9, 9.0, 13.6);
  F.rtu(P('stone', '#a7abab'), -2, 6, 4, 3, E, 1.4);
  if (front) {
    for (const u of [10.6, 26.0, 31.4]) G.shedDormer(front, u, E + 0.85, 2.8, 1.25, 0.95, { wallP: P('stone', '#efece4'), roofP: SL, trimP: P('stone', '#efece4') });
    // forecourt: steps, red brick pavers bordered in concrete, benches, planters, the walk to Wright and a name sign
    const ud = 17.6;
    F.steps(LS, front, ud - 2.1, ud + 2.1, YB, 5, 0.32, 0);
    for (const s of [-1, 1]) { F.fbox(LS, front, ud + s * 2.35 - 0.25, ud + s * 2.35 + 0.25, 0, YB + 0.3, -1.65, 0.02); }
    G.pad(C.paveRd, front, ud - 5.2, ud + 5.2, -1.6, -6.4, 0.045);
    for (const [a, b, c, d] of [[ud - 5.4, ud - 5.2, -1.6, -6.6], [ud + 5.2, ud + 5.4, -1.6, -6.6], [ud - 5.4, ud + 5.4, -6.4, -6.6]]) G.pad(C.paveDk, front, a, b, c, d, 0.047);
    G.walk(front, ud, 3.0, -6.6, 16);
    for (const [u, a] of [[ud - 4.3, Math.PI], [ud + 4.3, 0]]) { const q = front.P(u, 0, -4.0); G.bench(q[0], q[2], a); }
    for (const u of [ud - 4.4, ud + 4.4]) { const q = front.P(u, 0, -5.7); G.planter(q[0], q[2], 1.3, 0.5); }
    for (const [u, d] of [[25.2, -9.0], [9.5, -6.0], [25.5, -5.2], [3.0, -7.0]]) if (G.sign(front, u, d, ['UNIVERSITY', 'YMCA'], { w: 2.4, h: 1.25 })) break;
    for (const s of [-1, 1]) { const q = front.P(ud + s * 2.35, 0, -0.82); G.col(q[0], q[2], front.d[0], front.d[2], 0.5, 1.65, YB + 0.3); }
    G.hedge(front, 1.0, 34.3, [[ud - 5.8, ud + 5.8]], { h: 0.85 });
    for (const [u, d, h, k] of [[5.0, -9.0, 9, 'maple'], [30.0, -8.5, 10, 'oak'], [2.0, -5.5, 6, 'orn'], [34, -5.0, 6, 'orn']]) { const q = front.P(u, 0, d); G.tree(q[0], q[2], h, k); }
  }
}

// ================================================================================== Spurlock Museum
// Photo pass (round 15, Commons "Spurlock museum IMG 1304/1306.jpg" and the satellite view): the pavilions' standing-seam
// roofs are a light weathered grey-green over a dark brown gutter band; the walls are deep red-brown brick, mostly
// blind, banded with darker brick, over a limestone base course, with a few wide low windows in limestone frames;
// each outer gable carries a stepped diamond of limestone squares under the apex instead of a window. The atrium core
// is glass only low down, between the pavilions (silver mullions, the entrance), brick above; its flat roof carries
// plant, not a skylight. The name is carved in the limestone panel beside the doors.
function spurlock(F, G, C, kit) {
  const id = 'w175637436', fp = kit.footprint(id); if (!fp) return;
  F.site(fp.cx, fp.cz, F.phiOf(id));
  const { P } = F;
  const BR = P('brick', '#5e2b25'), BRd = P('brick', '#4a221d'), LS = P('stone', '#ddd3bd'), LSd = P('stone', '#cbc0a8');
  const SEAM = P('roof', '#8f9c98'), MT = P('stone', '#c3c7c8'), DK = P('stone', '#3a302b'), PL = P('stone', '#a6aaab');
  const E = 6.4, CT = 12.4, GT = E - 0.3;
  const ring = F.wind(F.fp(id));
  const core = [[-3.4, -16.0], [17.5, -16.0], [17.5, -12.7], [9.7, -12.7], [9.7, 8.6], [1.65, 8.6], [1.65, 9.65], [-3.4, 9.65], [-3.4, -3.6]];
  // the pavilions and which gable ends face out (get the limestone diamond)
  const wings = [
    { x0: -7.3, x1: 17.5, z0: -29.7, z1: -16.0, axis: 'x', out: [-1, 1] },
    { x0: 9.7, x1: 24.0, z0: -12.7, z1: 14.7, axis: 'z', out: [1] },
    { x0: -17.8, x1: 1.6, z0: 9.65, z1: 29.0, axis: 'z', out: [1] },
    { x0: -24.4, x1: -3.4, z0: -3.6, z1: 9.65, axis: 'x', out: [-1] },
  ];
  const isGlass = (a, b) => { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; return (Math.abs(mx + 3.4) < 0.2 && mz < -3.6 && mz > -16) || (Math.abs(mz - 8.6) < 0.2 && mx > 1.6 && mx < 9.8); };
  let entry = null;
  const bands = (fr, u0, u1, y0, y1) => { for (let y = 1.9; y < y1 - 0.3; y += 1.45) if (y > y0 + 0.2) F.fbox(BRd, fr, u0, u1, y, y + 0.16, -0.012, 0.02); };
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (isGlass(a, b)) {
      // glass between the pavilions up to the eaves (silver mullions), brick above to the core's parapet
      G.curtain(fr, 0, L, 0, GT, { mw: 1.6, mh: 3.0, mull: MT });
      F.wall(BR, fr, 0, L, GT, CT);
      F.fbox(LS, fr, -0.04, L + 0.04, GT - 0.05, GT + 0.3, -0.1, 0.02);
      if (Math.abs((a[1] + b[1]) / 2 - 8.6) < 0.2) entry = fr;
      return;
    }
    // brick: mostly blind, darker brick bands, one or two wide low windows in limestone frames on the long walls
    const holes = [];
    if (L > 11) {
      const n = L > 20 ? 2 : 1;
      for (let k = 0; k < n; k++) { const u = L * (k + 0.5) / n; F.win(holes, fr, u, 1.0, 2.9, 2.4, { trim: LS, frameP: P('stone', '#55585a'), sashOpt: { cols: 2, rows: 1, t: 0.06, meet: false }, sillD: 0.12, sillH: 0.18, D: 0.3 }); F.fbox(LS, fr, u - 1.45, u - 1.2, 1.0, 3.15, -0.1, 0.02); F.fbox(LS, fr, u + 1.2, u + 1.45, 1.0, 3.15, -0.1, 0.02); F.fbox(LS, fr, u - 1.45, u + 1.45, 2.9, 3.15, -0.1, 0.02); }
    }
    F.wall(BR, fr, 0, L, 0, E, holes);
    bands(fr, -0.01, L + 0.01, 3.2, E);
    F.fbox(BRd, fr, -0.03, L + 0.03, 0, 0.35, -0.04, 0.02);
    F.fbox(LS, fr, -0.06, L + 0.06, 0.35, 0.95, -0.08, 0.02);
    F.fbox(DK, fr, -0.05, L + 0.05, E - 0.3, E, -0.12, 0.02);
  });
  // the atrium core above the pavilion roofs: brick with darker bands, a limestone coping, plant on the flat roof
  F.ringWalls(core, (fr, i, a, b) => { if (isGlass(a, b)) return; F.wall(BR, fr, 0, fr.L, E - 0.3, CT); bands(fr, 0, fr.L, E, CT); });
  F.flatRoof(core, CT, CT + 0.55, { roofP: P('roof', '#8a8c8c'), copeP: LS, wallP: BR });
  for (const [x, z, w, d, h] of [[2.5, -9, 3.2, 2.2, 1.5], [6.5, -3, 2.4, 2.4, 1.2], [13, -14.2, 3.6, 1.6, 1.3]]) F.rtu(PL, x, z, w, d, CT + 0.45, h);
  for (const [x, z] of [[1.0, 1.5], [3.6, 2.6]]) { F.cyl(PL, 0.06, 0.06, 1.0, x, CT + 0.45, z, 6); F.cyl(PL, 0.6, 0.6, 0.12, x, CT + 1.4, z, 12); }
  // the pavilions: standing-seam gables over a dark gutter band, limestone shoulder blocks and copings, and a stepped
  // diamond of limestone squares under each outer gable's apex
  for (const w of wings) {
    const r = F.roof(SEAM, w.x0, w.x1, w.z0, w.z1, E, { pitch: 0.82, ov: 0.35, type: 'gable', axis: w.axis, gableP: BR, soffit: DK });
    const ends = w.axis === 'x' ? [[w.x0, -1], [w.x1, 1]] : [[w.z0, -1], [w.z1, 1]];
    for (const [s, sd] of ends) {
      const half = r.half - r.ov;
      if (!w.out.includes(sd)) continue;
      const fr = w.axis === 'x' ? (sd > 0 ? F.frame(s, w.z1, 1, 0) : F.frame(s, w.z0, -1, 0)) : (sd > 0 ? F.frame(w.x0, s, 0, 1) : F.frame(w.x1, s, 0, -1));
      const L = w.axis === 'x' ? w.z1 - w.z0 : w.x1 - w.x0, uc = L / 2;
      for (const k of [-1, 1]) {
        F.beam(LS, fr.P(uc + k * (half + 0.35), r.yE + 0.1, -0.1), fr.P(uc, r.yR + 0.08, -0.1), 0.4, 0.3, fr.n);
        F.fbox(LS, fr, uc + k * (half + 0.1) - 0.45, uc + k * (half + 0.1) + 0.45, E - 0.55, E + 0.35, -0.18, 0.02);
      }
      // the diamond: rows of 0.3 m limestone squares, 1-2-3-2-1 checker under the apex
      const yA = r.yR - 1.5, sz = 0.3;
      [1, 2, 3, 2, 1].forEach((n, j) => { for (let q = 0; q < n; q++) { const u = uc + (q - (n - 1) / 2) * sz * 2; const y = yA - j * sz; F.fbox(LS, fr, u - sz / 2, u + sz / 2, y - sz / 2, y + sz / 2, -0.04, 0.02); } });
      // the darker brick bands cross the gable too, cut to its slopes
      for (let y = 1.9; y < r.yR - 2.4; y += 1.45) if (y > E + 0.2) { const hw = half * (r.yR - y - 0.2) / (r.yR - E); F.fbox(BRd, fr, uc - hw, uc + hw, y, y + 0.16, -0.012, 0.02); }
    }
    if (w.axis === 'x') F.box(SEAM, w.x0 - 0.35, w.x1 + 0.35, r.yR - 0.05, r.yR + 0.12, r.tc - 0.12, r.tc + 0.12);
    else F.box(SEAM, r.tc - 0.12, r.tc + 0.12, r.yR - 0.05, r.yR + 0.12, w.z0 - 0.35, w.z1 + 0.35);
    // standing seams down the slopes
    const s0 = (w.axis === 'x' ? w.x0 : w.z0) - 0.3, s1 = (w.axis === 'x' ? w.x1 : w.z1) + 0.3, tc = r.tc, hh = r.half;
    for (let sv = s0 + 0.6; sv < s1 - 0.3; sv += 0.6) for (const sd of [-1, 1]) {
      const A = w.axis === 'x' ? [sv, r.yE + 0.04, tc + sd * hh] : [tc + sd * hh, r.yE + 0.04, sv], B = w.axis === 'x' ? [sv, r.yR + 0.04, tc] : [tc, r.yR + 0.04, sv];
      F.beam(P('roof', '#9aa7a3'), A, B, 0.05, 0.05);
    }
  }
  // the entrance: glass doors under a dark brown flat canopy, the name carved in a limestone panel, a paved court
  if (entry) {
    const fr = entry, L = fr.L, uc = L / 2;
    F.door(fr, uc, -0.08, { w: 4.8, h: 2.94, frameP: MT, pull: 'bar', pullP: DK });
    F.fbox(DK, fr, uc - 3.2, uc + 3.2, 3.3, 3.6, -3.0, 0.02);
    for (const s of [-1, 1]) F.cyl(DK, 0.09, 0.09, 3.3, ...(() => { const p = fr.P(uc + s * 2.9, 0, -2.8); return [p[0], 0, p[2]]; })(), 8);
    for (const s of [-1, 1]) { const p = fr.P(uc + s * 2.9, 0, -2.8); const [wx, wz] = F.W(p[0], p[2]); kit.collideCircle(wx, wz, 0.15, 3.3); }
    G.pad(C.pave, fr, -0.2, L + 0.2, 0, -6.0, 0.045);
    for (let d = -1.2; d > -6; d -= 1.2) G.pad(C.paveDk, fr, -0.2, L + 0.2, d - 0.06, d + 0.06, 0.047);
    G.walk(fr, uc, 3.2, -6.0, 18);
  }
  // the carved name panel on the limestone base of the pavilion beside the entrance (its wall facing the court)
  {
    const fr = F.frame(1.6, 9.65 + 6.2, 1, 0);      // the east face of the south-west pavilion, facing the entrance court
    F.fbox(LS, fr, -0.2, 4.6, 0.6, 2.9, -0.12, 0.02); F.fbox(LSd, fr, -0.2, 4.6, 1.95, 1.98, -0.13, -0.11);
    F.letters(DK, fr, 'WILLIAM R. AND CLARICE V.', 2.2, 2.25, 0.16, 0.17, -0.125, 0.16);
    F.letters(DK, fr, 'SPURLOCK MUSEUM', 2.2, 1.4, 0.32, 0.29, -0.125, 0.16);
  }
  // gardens round the pavilions: river-rock strips along the walls (photo), beds and specimen trees
  F.ringWalls(ring, (fr, i, a, b) => { if (isGlass(a, b) || fr.L < 8) return; G.pad(P('stone', '#a49c8e'), fr, 0.3, fr.L - 0.3, 0, -1.1, 0.03); G.hedge(fr, 1.0, fr.L - 1.0, [], { step: 2.6, h: 0.7, t: G.BOXW, dep: -1.8 }); });
  for (const [x, z, h, k] of [[-32, 2, 10, 'oak'], [32, 2, 10, 'maple'], [-24, 36, 9, 'maple'], [10, 37, 7, 'orn'], [28, -24, 9, 'maple'], [-14, -36, 9, 'oak'], [26, 22, 7, 'orn'], [-30, -12, 7, 'conifer']]) G.tree(x, z, h, k);
}

// ================================================================================== Child Development play yards
// The two fenced preschool yards on either side of the Child Development Building (1105 W Nevada; OSM playgrounds
// w1320412259 / w1320412260, access private), dressed from the satellite view: blue poured-rubber surfacing inside a
// black picket fence, a two-deck play tower with a slide, a swing frame, a sandbox under a shade sail, spring riders
// and a bench (see play-yard.js). The yards' fences close against the building's walls.
function cdlYards(F, G, C, kit) {
  const D = makeDecals(kit);
  // east yard
  playYard(F, kit, D, {
    fence: [[[471.7, 209.3], [471.7, 216.8], [485.0, 216.9], [485.1, 199.8], [476.0, 183.5], [471.6, 183.5]]],
    gates: [[478.0, 216.85]],
    rubber: [[472.0, 184.0], [475.7, 184.0], [484.6, 199.9], [484.6, 216.4], [472.0, 216.4]],
    items: [
      { k: 'tower', x: 478.4, z: 198.6, r: Math.PI / 2 }, { k: 'swing', x: 481.2, z: 210.0, r: 0 },
      { k: 'sandbox', x: 475.2, z: 212.2 }, { k: 'sail', x: 475.6, z: 211.6, r: 0.3 },
      { k: 'spring', x: 474.4, z: 190.5, r: 0.4 }, { k: 'spring', x: 474.8, z: 204.5, r: -0.3, c: 'yel' },
      { k: 'bench', x: 483.6, z: 214.8, r: Math.PI / 2 },
    ],
  });
  // west yard
  playYard(F, kit, D, {
    fence: [[[425.8, 187.1], [422.0, 187.2], [411.5, 192.7], [411.7, 217.1], [428.3, 217.0], [428.2, 209.4], [425.9, 209.4], [425.9, 206.9]]],
    gates: [[420.0, 217.05]],
    rubber: [[411.95, 192.95], [422.1, 187.65], [425.4, 187.6], [425.45, 209.85], [427.8, 209.85], [427.85, 216.6], [412.15, 216.65]],
    items: [
      { k: 'tower', x: 418.4, z: 200.8, r: Math.PI / 2 }, { k: 'swing', x: 415.4, z: 211.6, r: 0 },
      { k: 'sandbox', x: 422.6, z: 212.4 }, { k: 'sail', x: 422.4, z: 212.2, r: -0.4 },
      { k: 'spring', x: 414.2, z: 197.0, r: 0.5, c: 'red' }, { k: 'spring', x: 422.6, z: 192.0, r: -0.2 },
      { k: 'bench', x: 426.6, z: 214.6, r: Math.PI / 2 },
    ],
  });
  cdlYards.ground = D.mesh('cdl-yards-ground');
}

// ================================================================================== Busey and Evans Halls
function* buseyEvans(F, G, C, kit) {
  const { P } = F;
  const BR = P('brick', '#8e3f2f'), WT = P('stone', '#f2f0ea'), WTd = P('stone', '#dcd9d0');
  const yb = 0.9, E = 13.2;
  const rows = storeys(yb, 4, 3.05, 1.95, 1.25, { trim: WT, frameP: WT, sashOpt: { cols: 2, rows: 3 }, sill: false, ledge: { p: WT }, cap: { p: WT, h: 0.22 } });
  rows[0] = { ...rows[0], y1: rows[0].y0 + 1.6, o: { trim: WT, frameP: WT, sashOpt: { cols: 2, rows: 4, meet: false }, arch: true, sill: false, ledge: { p: WT } } };   // round-headed ground floor
  yield;
  const pilasters = (e, us) => {
    if (e.fr.n[2] > -0.8 || e.L < 8) return;      // the north fronts on Nevada Street
    const at = [0.35, e.L - 0.35]; for (let k = 0; k + 1 < us.length; k += 2) at.push((us[k] + us[k + 1]) / 2);
    for (const u of at) {
      F.fbox(WT, e.fr, u - 0.3, u + 0.3, yb + 0.1, E - 0.95, -0.14, 0.02);
      F.fbox(WT, e.fr, u - 0.42, u + 0.42, E - 1.2, E - 0.95, -0.22, 0.02);
      F.fbox(WT, e.fr, u - 0.4, u + 0.4, yb, yb + 0.45, -0.2, 0.02);
    }
    // balustrade on the parapet: balusters read as light ribs on the white parapet
    for (let u = 0.6; u < e.L - 0.4; u += 0.36) F.fq(WTd, e.fr, u - 0.06, u + 0.06, E + 0.18, E + 0.82, -0.012);
  };
  const hall = (id, door, court) => G.hall({
    id, E, yb, wall: BR, rows, bay: 2.9, margin: 0.9,
    base: { h: yb + 0.15, p: P('stone', '#d9cfba') }, bands: [{ y0: yb + 2.75, y1: yb + 2.95, p: WT, out: 0.05 }],
    cornice: { y0: E - 0.55, y1: E, p: WT, out: 0.38 },
    doors: [{ at: door, w: 1.9, h: 2.75, style: 'georgian', walk: true }, { at: court, w: 1.8, h: 2.6, style: 'georgian', pediment: false, hedge: false }],
    post: pilasters,
    roof: { type: 'flat', par: 1.0, cope: WT, wallP: WT, p: P('roof', '#6f7170'), plant: [[0, 0, 3, 3, 1.2]] },
    after: (ctx) => {
      for (const e of ctx.edges) if (e.L > 20 && e.fr.n[2] < -0.8) {
        for (const [u, d] of [[4, -7], [e.L - 4, -7], [e.L / 2 - 12, -8], [e.L / 2 + 12, -8]]) { const q = e.fr.P(u, 0, d); G.tree(q[0], q[2], 11, 'maple'); }
      }
    },
  });
  hall('w175628220', [0.3, -17.9], [0, -7.4]);
  yield;
  hall('w175628223', [0, -16.3], [0, -4.4]);
  yield;
}

// ================================================================================== Campus Center apartments
function campusCenter(F, G, C, kit) {
  const id = 'r10267841', fp = kit.footprint(id); if (!fp) return;
  F.site(fp.cx, fp.cz, F.phiOf(id));
  const { P } = F;
  const BR = P('brick', '#a4533a'), TAN = P('stone', '#cdb898'), BUFF = P('brick', '#c8ad88'), DK = C.dark, WF = P('stone', '#f0eee8');
  const Y0 = 5.0, ET = 23.7, FH = 3.1;
  const ring = F.wind(F.fp(id));
  const hole = fp.holes && fp.holes[0] ? F.ringL(fp.holes[0]) : null;
  const upper = (fr, L, court) => {
    F.wall(BR, fr, 0, L, Y0, ET);
    const n = Math.max(1, Math.round((L - 1.4) / 3.7)), st = (L - 1.4) / n;
    for (let k = 0; k < n; k++) {
      const c = 0.7 + st * (k + 0.5);
      for (let f = 0; f < 6; f++) {
        const y0 = Y0 + 0.9 + f * FH, y1 = y0 + 1.6;
        if (court) G.fwin(fr, c, y0, y1, 1.6, WF, null, true);
        else for (const s of [-1, 1]) G.fwin(fr, c + s * 0.7, y0, y1, 1.02, WF, TAN, true);
      }
    }
    // a brick band at every other floor line
    for (let f = 2; f < 6; f += 2) F.fbox(BR, fr, -0.03, L + 0.03, Y0 + f * FH + 0.1, Y0 + f * FH + 0.3, -0.05, 0.02);
  };
  let east = null, north = null;
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const street = mx > 25 || mz < -20;
    if (street) {
      // shop podium: tan precast piers, deep glazing with mullions and a dark sign fascia
      const n = Math.max(1, Math.round(L / 6.4)), st = L / n, holes = [];
      for (let k = 0; k < n; k++) holes.push({ u: st * (k + 0.5), w: st - 1.1, y0: 0.4, y1: 3.55, D: 0.35 });
      F.wall(TAN, fr, 0, L, 0, Y0, holes, 0.35);
      for (const h of holes) {
        for (const t of [-1 / 6, 1 / 6]) F.fq(DK, fr, h.u + t * h.w * 2 - 0.04, h.u + t * h.w * 2 + 0.04, 0.4, 3.55, 0.33);
        F.fq(DK, fr, h.u - h.w / 2, h.u + h.w / 2, 2.75, 2.82, 0.33);
        F.fq(DK, fr, h.u - h.w / 2, h.u + h.w / 2, 0.4, 0.55, 0.33);
      }
      F.fbox(DK, fr, 0.3, L - 0.3, 3.8, 4.5, -0.08, 0.02);
      if (mx > 25) east = fr; else if (L > 30) north = fr;
    } else {
      // the alley and parking sides: brick with louvred garage openings and service doors
      const n = Math.max(1, Math.round(L / 7)), st = L / n, holes = [];
      for (let k = 0; k < n; k++) holes.push({ u: st * (k + 0.5), w: 3.2, y0: 0.0, y1: 3.0, noGlass: true });
      F.wall(BR, fr, 0, L, 0, Y0, holes);
      for (const h of holes) { F.fq(P('stone', '#55585b'), fr, h.u - 1.6, h.u + 1.6, 0, 3.0, 0.2); for (let y = 0.25; y < 3; y += 0.3) F.fq(P('stone', '#6f7275'), fr, h.u - 1.6, h.u + 1.6, y, y + 0.06, 0.19); }
    }
    F.fbox(TAN, fr, -0.12, L + 0.12, Y0 - 0.4, Y0, -0.2, 0.02);
    upper(fr, L, false);
    F.fbox(TAN, fr, -0.3, L + 0.3, ET, ET + 0.55, -0.35, 0.02);
    F.fbox(TAN, fr, -0.1, L + 0.1, ET - 0.3, ET, -0.12, 0.02);
  });
  // the courtyard over the podium: walls with plain windows, a paved deck with planters
  if (hole) {
    const hr = F.wind(hole).reverse();
    for (let i = 0; i < hr.length; i++) {
      const a = hr[i], b = hr[(i + 1) % hr.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) continue;
      const fr = F.edge(a, b); upper(fr, fr.L, true);
      F.fbox(TAN, fr, -0.05, fr.L + 0.05, ET, ET + 0.55, -0.1, 0.02);
    }
    F.flatPoly(P('stone', '#b4ada0'), F.wind(hole), Y0 + 0.02);
    let cx = 0, cz = 0; for (const [x, z] of hole) { cx += x; cz += z; } cx /= hole.length; cz /= hole.length;
    for (const [dx, dz] of [[-8, 0], [8, 0], [0, 5.5], [0, -5.5]]) { F.boxr(TAN, cx + dx, cz + dz, 1.6, 1.6, Y0, Y0 + 0.6); const [wx, wz] = F.W(cx + dx, cz + dz); kit.shrub(wx, Y0 + 0.6, wz, 1.0, 1.4, G.YEW); }
  }
  G.flatRoofH(ring, hole ? [hole] : [], ET, ET + 0.95, { roofP: P('roof', '#646665'), copeP: TAN, wallP: BR });
  G.plant(-12, 22, ET, 5, 3.5, 1.8); G.plant(12, -14, ET, 3, 3, 2.4);
  // the buff brick stair bay on Sixth Street and the residents' entrance under a canopy
  if (east) {
    const L = east.L, u = L * 0.34;
    F.fbox(BUFF, east, u - 2.0, u + 2.0, Y0 - 0.4, ET + 1.4, -0.35, 0.02);
    const q = east.P(0, 0, -0.35), fb = F.frame(q[0], q[2], east.n[0], east.n[2]);
    for (let f = 0; f < 6; f++) G.fwin(fb, u, Y0 + 0.7 + f * FH, Y0 + 2.6 + f * FH, 1.6, P('stone', '#d8d4cc'), null, false);
    F.fbox(TAN, east, u - 2.15, u + 2.15, ET + 1.4, ET + 1.7, -0.5, 0.05);
    F.letters(C.white, east, 'CAMPUS CENTER', L * 0.7, 4.0, 0.36, 0.36, -0.09, 0.13);
    F.fbox(C.metal, east, u - 2.2, u + 2.2, 3.7, 3.95, -2.0, 0.02);
    G.walk(east, u, 2.4, 0, 6);
  }
  if (north) F.letters(C.white, north, 'CAMPUS CENTER', north.L * 0.5, 4.0, 0.36, 0.36, -0.09, 0.13);
}

// ================================================================================== Music Building and Music Library
function music(F, G, C, kit) {
  const { P } = F;
  const BR = P('brick', '#7d4433'), CO = P('stone', '#bdb6a8'), DK = C.dark;
  const slit = { trim: CO, frameP: DK, sashOpt: { cols: 1, rows: 2, t: 0.05, meet: false }, sill: false, ledge: { p: CO, x: 0.03, out: 0.05, h: 0.1 }, D: 0.35 };
  const shop = { trim: null, frameP: DK, sashOpt: { cols: 3, rows: 1, t: 0.07, meet: false }, sill: false, D: 0.9 };
  const T = { x0: -3.6, x1: 9.4, z0: -18.2, z1: -5.75 };
  const inT = (e) => e.mx > T.x0 - 0.3 && e.mx < T.x1 + 0.3 && e.mz < T.z1 + 0.1 && !(Math.abs(e.mz - T.z1) < 0.3 && e.mx > T.x1 - 0.2);
  const ctx = G.hall({
    id: 'w1370732651', E: 16.2, yb: 0.15, wall: BR, bay: 2.6, margin: 0.9,
    rows: [{ y0: 0.4, y1: 3.6, w: 2.1, o: shop }, { y0: 5.3, y1: 8.1, w: 0.75, o: slit }, { y0: 9.1, y1: 11.9, w: 0.75, o: slit }, { y0: 12.8, y1: 15.2, w: 0.75, o: slit }],
    bands: [{ y0: 4.25, y1: 4.75, p: CO, out: 0.12 }],
    doors: [{ at: [-2.9, 29.6], w: 3.6, h: 3.0, style: 'canopy', dp: 2.6, name: 'MUSIC BUILDING', canP: CO, nameP: DK }],
    edge: (e) => inT(e),
    post: (e, us, c) => { for (let k = 0; k + 1 < us.length; k++) { const u = (us[k] + us[k + 1]) / 2; if (c.doors.some(d => d.e === e && Math.abs(u - d.u) < d.w / 2 + 0.5)) continue; F.fbox(BR, e.fr, u - 0.25, u + 0.25, 0, 4.25, -0.12, 0.02); } },
    roof: { type: 'flat', par: 0.9, cope: CO, wallP: BR, plant: [[-8, 10, 5, 4, 1.8], [4, 20, 3, 3, 1.4]] },
  });
  if (ctx) {
    // the windowless brick tower (stairs and organ studios), lettered on the north
    const tr = F.rr(T.x0, T.x1, T.z0, T.z1);
    F.ringWalls(tr, (fr, i, a, b) => {
      const L = fr.L; F.wall(BR, fr, 0, L, 0, 20.0);
      F.fbox(CO, fr, -0.05, L + 0.05, 4.25, 4.75, -0.12, 0.02);
      if (fr.n[2] < -0.9) { F.fq(F.GL, fr, L / 2 - 0.6, L / 2 + 0.6, 5.5, 17.5, -0.02); F.fbox(CO, fr, L / 2 - 0.75, L / 2 + 0.75, 5.3, 5.5, -0.08, 0.02); F.letters(CO, fr, 'SCHOOL OF MUSIC', L / 2, 2.6, 0.42, 0.42, -0.03, 0.14); }
    });
    F.flatRoof(tr, 20.0, 20.7, { roofP: P('roof', '#6f7170'), copeP: CO, wallP: BR });
    // plaza before the south entrance
    const d = ctx.doors[0];
    if (d) { G.pad(C.pave, d.e.fr, d.u - 7, d.u + 7, -0.3, -6.5, 0.045); for (const s of [-1, 1]) { const q = d.e.fr.P(d.u + s * 5.5, 0, -4.5); G.planter(q[0], q[2], 1.5, 0.5); const b = d.e.fr.P(d.u + s * 3.4, 0, -1.6); G.bench(b[0], b[2], Math.atan2(d.e.fr.n[0], d.e.fr.n[2]) + Math.PI); } }
    for (const [x, z, h, k] of [[-26, 34, 10, 'maple'], [18, 36, 9, 'locust'], [-26, -8, 10, 'oak'], [-25, 20, 8, 'orn']]) G.tree(x, z, h, k);
  }
  // the Music and Performing Arts Library
  G.hall({
    id: 'w1374253572', E: 14.2, yb: 0.15, wall: BR, bay: 3.6, margin: 0.8,
    rows: [{ y0: 0.4, y1: 3.5, w: 2.8, o: shop }, { y0: 5.4, y1: 8.0, w: 2.6, o: G.W.bronze(2, 1) }, { y0: 9.4, y1: 12.0, w: 2.6, o: G.W.bronze(2, 1) }],
    bands: [{ y0: 4.25, y1: 4.75, p: CO, out: 0.12 }, { y0: 8.45, y1: 8.75, p: CO, out: 0.06 }],
    doors: [{ at: [10.7, -20.0], w: 3.2, h: 3.0, style: 'canopy', dp: 2.2, canP: CO }],
    skipBay: (e) => e.mx < -11 || (e.mz > 12 && e.mx < -10),
    roof: { type: 'flat', par: 0.8, cope: CO, wallP: BR, plant: [[8, -2, 4, 4, 1.6]] },
    after: (ctx2) => { const d = ctx2.doors[0]; if (d) F.letters(CO, d.e.fr, 'MUSIC AND PERFORMING ARTS LIBRARY', d.u, 4.9, 0.3, 0.3, -0.02, 0.14); for (const [x, z, h, k] of [[30, -26, 9, 'maple'], [-2, -27, 8, 'orn']]) G.tree(x, z, h, k); },
  });
}

// ================================================================================== Swanlund Administration Building
function swanlund(F, G, C, kit) {
  const { P } = F;
  const BR = P('brick', '#8d4532'), BZ = P('stone', '#3e352d'), CO = P('stone', '#cfc8ba');
  const rows = [{ y0: 0.75, y1: 3.5, w: 1.9, o: { frameP: BZ, sashOpt: { cols: 1, rows: 2, t: 0.07, meet: false }, sill: false, D: 0.5 } }];
  for (let k = 0; k < 4; k++) rows.push({ y0: 4.85 + k * 3.35, y1: 7.15 + k * 3.35, w: 1.15, o: { frameP: BZ, sashOpt: { cols: 1, rows: 1, t: 0.06 }, sill: false, D: 0.48 } });
  G.hall({
    id: 'w138183424', E: 18.3, yb: 0.3, wall: BR, bay: 2.1, margin: 0.6, D: 0.48,
    rows, base: { h: 0.35, p: CO, out: 0.04 }, bands: [{ y0: 4.1, y1: 4.35, p: CO, out: 0.04 }],
    doors: [{ at: [3.0, -17.2], w: 3.4, h: 2.9, style: 'plain', walkW: 4.0 }],
    glass: (e) => (e.fr.n[2] < -0.9 && e.L > 20 ? [0, 5.6] : e.fr.n[0] > 0.9 && e.L > 20 ? [e.L - 5.6, e.L] : null),
    glassOpt: { mw: 1.4, mh: 3.35, mull: BZ, dep: 0.1 },
    roof: { type: 'flat', par: 0.8, cope: P('stone', '#7b8084'), wallP: BR, plant: [[-3, -4, 6, 4, 2.2], [6, 0, 3, 3, 1.4]] },
    after: (ctx) => {
      const d = ctx.doors[0]; if (!d) return;
      const fr = d.e.fr;
      G.pad(C.paveRd, fr, d.u - 6, d.u + 6, 0, -4.2, 0.045);
      G.sign(fr, d.u - 5.0, -3.2, ['LESTER H. SWANLUND', 'ADMINISTRATION BUILDING'], { w: 4.6, h: 1.25 });
      for (const s of [-1, 1]) { const q = fr.P(d.u + s * 4.2 + (s > 0 ? 1.2 : 0), 0, -2.0); if (s > 0) G.planter(q[0], q[2], 1.6, 0.6); }
      for (const [x, z, h, k] of [[-20, -24, 10, 'maple'], [20, -24, 10, 'locust'], [-18, 14, 9, 'oak']]) G.tree(x, z, h, k);
    },
  });
}

// ================================================================================== Georgian halls
function* georgians(F, G, C, kit) {
  const { P } = F;
  // a Georgian hall: brick, limestone base and belt, white six-over-six sashes with stone flat arches, white cornice
  const geo = (id, o) => {
    const yb = o.yb ?? 0.75, n = o.floors ?? 3, fh = o.fh ?? 3.35;
    const E = o.E ?? yb + n * fh + 0.35;
    const rows = storeys(yb, n, fh, fh - 1.3, o.ww ?? 1.2, G.W.georgian(2, 3, { frameP: C.white }), 0.85);
    const roof = o.roof === 'flat' ? { type: 'flat', par: o.par ?? 0.9, cope: C.white, wallP: o.wall || C.brick, plant: o.plant || [] }
      : { type: 'hip', pitch: o.pitch ?? 0.62, inset: o.inset ?? 5, ov: 0.45, p: o.slate || C.slate, soffit: C.white };
    return G.hall({
      id, E, yb, wall: o.wall || C.brick, rows, bay: o.bay ?? 3.3, margin: 1.0,
      base: { h: yb + 0.1, p: C.ls }, bands: [{ y0: yb + fh - 0.2, y1: yb + fh, p: C.ls, out: 0.04 }],
      cornice: { y0: E - 0.42, y1: E, p: C.white, out: o.roof === 'flat' ? 0.3 : 0.25 },
      doors: [{ at: o.front, atW: o.atW, w: 1.9, h: 2.8, style: 'georgian' }, ...(o.doors || [])],
      roof, after: (ctx) => { if (o.after) o.after(ctx); for (const t of o.trees || []) G.tree(...t); },
    });
  };
  const dormers = (ctx, minL = 14, step = 4.2) => {
    if (!ctx || !ctx.roof) return;
    for (const e of ctx.edges) if (e.L >= minL) for (let u = 3.5; u < e.L - 3.4; u += step) F.dormer(e.fr, u, ctx.E + 0.55, 1.4, 1.5, 0.9, { wallP: C.white, roofP: C.slate, trimP: C.white, pitchBack: ctx.roof.pitch, yEave: ctx.E });
  };
  const chimneys = (ctx, pts) => { if (ctx && ctx.roof) for (const [x, z] of pts) F.chimney(C.brick, C.ls, x, z, 1.8, 1.1, ctx.E, ctx.roof.yT + 1.4); };
  // Levis Faculty Center: three storeys, slate hip roof with dormers, a white portico on Illinois Street
  const lv = geo('w175637443', { front: [0, -16.6], floors: 3, yb: 0.9, E: 11.4, inset: 9.5, pitch: 0.55, wall: P('brick', '#8a3f30'),
    trees: [[-20, -22, 11, 'oak'], [20, -22, 10, 'maple'], [22, 20, 10, 'maple']] });
  yield;
  if (lv) { dormers(lv, 20, 4.6); chimneys(lv, [[-9, 0], [9, 0]]); const d = lv.doors[0]; if (d) G.portico(d.e.fr, d.u, 5.6, 2.2, 4, 0.9, 4.4, { name: 'LEVIS FACULTY CENTER', pediment: false, r: 0.22, nameH: 0.24 }); }
  yield;
  // Coble Hall on Wright Street: L-shaped, hipped
  const cb = geo('w138183408', { front: [13.7, -2], floors: 3, yb: 0.8, E: 11.2, inset: 5.5, pitch: 0.6, wall: P('brick', '#8f4636'),
    trees: [[20, -16, 10, 'maple'], [20, 12, 10, 'oak']] });
  yield;
  if (cb) { dormers(cb, 24, 4.8); chimneys(cb, [[6.5, -15], [6.5, 12]]); }
  yield;
  // Turner Student Services on John Street: three storeys, flat roof behind a white cornice
  geo('w52158246', { front: [-2.0, 13.6], floors: 3, yb: 0.6, E: 11.4, roof: 'flat', wall: P('brick', '#93473a'), plant: [[-6, 6, 4, 3, 1.5]],
    trees: [[-14, 20, 9, 'maple'], [10, 20, 9, 'locust']] });
  yield;
  // School of Information Sciences on Daniel Street
  const is = geo('w225864307', { front: [-23, -14.8], floors: 3, yb: 0.75, E: 11.8, inset: 4.6, pitch: 0.6, wall: P('brick', '#8c4232'),
    doors: [{ at: [18.8, -14.4], w: 1.9, h: 2.8, style: 'georgian', pediment: false }], trees: [[-34, -20, 10, 'maple'], [5, -22, 9, 'oak'], [32, 0, 9, 'maple']] });
  yield;
  if (is) dormers(is, 26, 4.6);
  yield;
  // International Studies Building on Fifth Street: a former house, hipped, its entrance in the west porch block
  const isb = geo('w899247176', { front: [-8.9, 0], floors: 3, yb: 0.8, E: 11.2, inset: 8, pitch: 0.6, wall: P('brick', '#95503b'),
    trees: [[-15, -12, 9, 'maple'], [-15, 14, 9, 'oak']] });
  yield;
  if (isb) { dormers(isb, 28, 4.6); chimneys(isb, [[12, -11.5]]); }
  yield;
  // Harding Band Building on Sixth Street (photo: three storeys of red brick over a limestone base, white sashes in
  // stone sills and flat arches, a flat roof behind a limestone cornice; the long front faces Sixth under big trees)
  geo('w138183446', { front: [0, 0], doors: [], floors: 3, yb: 0.7, fh: 3.7, E: 12.2, roof: 'flat', wall: P('brick', '#8f4836'), bay: 3.0, plant: [[-4, 0, 4, 3, 1.4]],
    after: (ctx) => { const d = ctx.doors[0]; if (d) G.postSign(d.e.fr, d.u + 6, -5, ['HARDING BAND BUILDING']); },
    trees: [[25, -16, 10, 'maple'], [25, 16, 10, 'oak'], [-22, -20, 8, 'orn']], atW: [-284.4, 285.5] });
  yield;
  // Irwin Doctoral Study Hall on Gregory Drive (photo: red brick, limestone quoins and base, a grey slate hipped roof;
  // a one-storey wing between taller blocks). Its north end stands at the Gregory Drive kerb behind a narrow strip
  // (Shive-Hattery's renovation photos: no door on that side, the entrance with its steps faces the east lawn), so the
  // door is on the east face, not out onto the kerb.
  const ir = geo('w137475332', { front: [0, 0], floors: 2, yb: 0.6, fh: 3.8, E: 8.6, inset: 2.6, pitch: 0.55, wall: P('brick', '#8d4433'), bay: 3.2,
    trees: [[20, 0, 9, 'maple']], atW: [-184.45, 371.8] });
  yield;
  if (ir) for (const e of ir.edges) if (e.L > 4) for (const u of [0.2, e.L - 0.2]) for (let y = 0.6, k = 0; y < 8.2; y += 0.55, k++) F.fbox(C.ls, e.fr, u - (k % 2 ? 0.42 : 0.26), u + (k % 2 ? 0.42 : 0.26), y, y + 0.48, -0.05, 0.02);
  yield;
}

// ================================================================================== Greek Revival sorority houses
function greeks(F, G, C, kit) {
  const { P } = F;
  const house = (id, front, o = {}) => {
    const yb = 0.75, E = o.E ?? 8.4;
    const rows = storeys(yb, 2, 3.4, 2.0, 1.15, G.W.sash(2, 3, { frameP: C.white, trim: C.white, cap: { p: C.white, h: 0.2 } }), 0.75);
    const ctx = G.hall({
      id, E, yb, wall: o.wall || C.brickRd, rows, bay: o.bay ?? 3.0, margin: 1.0,
      base: { h: yb + 0.1, p: C.ls }, cornice: { y0: E - 0.5, y1: E, p: C.white, out: 0.3 },
      doors: [{ at: front, w: 1.8, h: 2.6, style: 'georgian', pediment: false, steps: false, walk: false, hedge: false }],
      roof: { type: 'hip', pitch: o.pitch ?? 0.75, inset: o.inset ?? 5, ov: 0.5, p: o.slate || C.slateDk, soffit: C.white },
    });
    if (!ctx) return;
    const d = ctx.doors[0];
    if (d) {
      const w = Math.min(o.pw ?? 9.0, d.e.L - 1.0), u = Math.max(w / 2 + 0.4, Math.min(d.e.L - w / 2 - 0.4, d.u));
      const foot = G.portico(d.e.fr, u, w, 2.8, o.cols ?? 4, yb, 7.4, { name: o.name || null, roofP: o.slate || C.slateDk });
      G.walk(d.e.fr, d.u, 2.2, foot, 16);
      G.hedge(d.e.fr, 1.0, d.e.L - 1.0, [[u - w / 2 - 0.8, u + w / 2 + 0.8]], { dep: -0.9 });
      // a balcony door over the entrance
      F.fq(F.GL, d.e.fr, d.u - 0.6, d.u + 0.6, 4.25, 6.5, -0.02); F.fbox(C.white, d.e.fr, d.u - 0.75, d.u + 0.75, 6.5, 6.75, -0.1, 0.02);
    }
    for (const e of ctx.edges) if (e.L >= 12) for (let k = 1; k <= Math.floor(e.L / 6); k++) { const u = e.L * k / (Math.floor(e.L / 6) + 1); if (d && e === d.e && Math.abs(u - d.u) < 5.5) continue; F.dormer(e.fr, u, E + 0.6, 1.35, 1.4, 0.95, { wallP: C.white, roofP: o.slate || C.slateDk, trimP: C.white, pitchBack: ctx.roof.pitch, yEave: E }); }
    for (const [x, z] of o.chim || []) F.chimney(o.wall || C.brickRd, C.ls, x, z, 1.4, 0.9, E, ctx.roof.yT + 1.3);
    for (const t of o.trees || []) G.tree(...t);
  };
  // Delta Gamma on Nevada Street (photo: a white painted colonial, a giant columned portico, dormers in a grey roof)
  house('w175621681', [5.2, -9.1], { name: 'DELTA GAMMA', inset: 4.0, wall: P('siding', '#efeee8'), slate: C.slate, chim: [[14, 5]], trees: [[-8, -16, 9, 'oak'], [16, -16, 8, 'orn']] });
  // (Sigma Delta Tau, Alpha Omicron Pi and Alpha Delta Pi are Tudor houses: see nevada() and misc())
}

// ================================================================================== post-war campus modern
// Round 11: each hall from its own photo (refs notes) instead of one generic brick-and-band style.
function* moderns(F, G, C, kit) {
  const { P } = F;
  const sp = (o) => ({ frameP: o.f || C.bronze, sashOpt: { cols: o.c ?? 1, rows: o.r ?? 1, t: 0.06, meet: false }, sill: false, D: o.D ?? 0.3, ...(o.x || {}) });
  const tree = (ts) => { for (const t of ts) G.tree(...t); };

  // Speech and Hearing Science on Sixth Street: three storeys of red brick; the upper two are long bands of bronze
  // ribbon windows between brick spandrels, cantilevered over a recessed glazed ground floor on brick piers; the
  // entrance in the middle of the Sixth Street front up a few steps between low brick planters.
  {
    const BR = P('brick', '#8e4b3a');
    G.hall({
      id: 'w229945850', E: 12.6, yb: 0.45, wall: BR, bay: 3.3, margin: 0.4, D: 0.35,
      rows: [{ y0: 0.6, y1: 3.4, w: 2.6, o: sp({ c: 2, D: 1.1 }) }, { y0: 5.0, y1: 6.95, w: 3.05, o: sp({ c: 2 }) }, { y0: 8.9, y1: 10.85, w: 3.05, o: sp({ c: 2 }) }],
      doors: [{ atW: [-284.2, -33], w: 3.2, h: 2.8, style: 'plain', walkW: 4.0 }],
      post: (e, us, c) => {
        // the cantilever: brick piers standing proud of the recessed ground floor carry a deep brick fascia
        const gaps = c.doors.filter(d => d.e === e).map(d => [d.u - d.w / 2 - 0.2, d.u + d.w / 2 + 0.2]);
        for (let k = 0; k + 1 < us.length; k++) { const u = (us[k] + us[k + 1]) / 2; if (gaps.some(([a, b]) => u > a && u < b)) continue; F.fbox(BR, e.fr, u - 0.32, u + 0.32, 0, 4.0, -0.75, -0.05); }
        F.fbox(BR, e.fr, -0.75, e.L + 0.75, 4.0, 4.65, -0.75, 0.02);
        F.fbox(BR, e.fr, -0.1, e.L + 0.1, 12.0, 12.6, -0.12, 0.02);
      },
      roof: { type: 'flat', par: 0.6, cope: P('stone', '#6d5a4d'), wallP: BR, plant: [[-6, 4, 6, 4, 2.0], [8, -8, 3, 3, 1.4]] },
      after: (ctx) => {
        const d = ctx.doors[0]; if (!d) return;
        for (const s of [-1, 1]) { F.fbox(BR, d.e.fr, d.u + s * 4.2 - 1.6, d.u + s * 4.2 + 1.6, 0, 0.75, -3.2, -1.0); const q = d.e.fr.P(d.u + s * 4.2, 0, -2.1); kit.shrub(...(() => { const [x, z] = F.W(q[0], q[2]); return [x, 0.75, z]; })(), 0.8, 2.2, G.YEW); G.col(q[0], q[2], d.e.fr.d[0], d.e.fr.d[2], 3.2, 2.2, 0.75); }
        G.sign(d.e.fr, d.u - 9, -6.5, ['SPEECH AND HEARING', 'SCIENCE BUILDING'], { w: 3.6, h: 1.2 });
        tree([[24, -14, 10, 'maple'], [24, 14, 10, 'locust'], [-24, 0, 9, 'oak']]);
      },
    });
  }
  yield;

  // School of Labor and Employment Relations on Armory Avenue: two tall storeys of red brick with long ribbon windows,
  // a deep white precast band across the top, and a glass stair and entrance tower at the east end.
  {
    const BR = P('brick', '#93503c'), WP = P('stone', '#e9e6dd'), MT = P('stone', '#7d8488');
    G.hall({
      id: 'w562607689', E: 9.4, yb: 0.3, wall: BR, bay: 3.2, margin: 0.5, D: 0.25,
      rows: [{ y0: 0.9, y1: 3.4, w: 2.9, o: sp({ c: 2, f: MT }) }, { y0: 4.9, y1: 7.1, w: 2.9, o: sp({ c: 2, f: MT }) }],
      bands: [{ y0: 3.9, y1: 4.3, p: WP, out: 0.04 }],
      cornice: { y0: 7.75, y1: 9.4, p: WP, out: 0.06 },
      glass: (e) => (G.wn(e.fr.n)[1] > 0.8 && F.W(e.mx, e.mz)[0] > -366 ? [e.L - 8.5, e.L - 1.5] : null), glassOpt: { mw: 1.4, mh: 3.1, mull: MT, dep: 0.06 },
      doors: [{ atW: [-352.5, 201.2], w: 2.4, h: 2.7, style: 'plain', walkW: 3.0 }],
      roof: { type: 'flat', par: 0.4, cope: WP, wallP: BR, plant: [[-8, -4, 5, 4, 1.8]] },
      after: (ctx) => {
        // the stair tower rising a storey above the roof over the glass bay
        for (const e of ctx.edges) if (G.wn(e.fr.n)[1] > 0.8 && F.W(e.mx, e.mz)[0] > -366) {
          F.fbox(F.GL, e.fr, e.L - 8.5, e.L - 1.5, 9.4, 12.2, 0.05, 6.0);
          for (let u = e.L - 8.5; u <= e.L - 1.4; u += 1.4) F.fbox(MT, e.fr, u - 0.05, u + 0.05, 9.4, 12.2, -0.05, 0.08);
          F.fbox(WP, e.fr, e.L - 8.8, e.L - 1.2, 12.2, 12.7, -0.3, 6.2);
          F.fbox(WP, e.fr, e.L - 10.5, e.L - 0.2, 3.0, 3.25, -2.2, 0.02);
          G.text(C.dark, e.fr, 'LABOR AND EMPLOYMENT RELATIONS', e.L * 0.42, 8.2, 0.42, 0.42, -0.08, 0.13);
        }
        tree([[18, 18, 9, 'maple'], [-14, 12, 9, 'locust'], [-20, 16, 7, 'orn']]);
      },
    });
  }
  yield;

  // Chez Veterans Center on Nevada Street (2015): two storeys of brown-red brick with big windows in precast surrounds,
  // a recessed top floor of grey metal panels with a band of windows, and a deep flat roof overhang.
  {
    const BR = P('brick', '#6a4535'), PC = P('stone', '#ddd5c3'), MP = P('stone', '#7b8388'), DK = P('stone', '#2e3134'), WF = P('stone', '#c9c6bd');
    const ctx = G.hall({
      id: 'w623506584', E: 7.6, yb: 0.3, wall: BR, bay: 3.1, margin: 0.8, D: 0.28,
      rows: [{ y0: 0.75, y1: 3.7, w: 2.5, o: sp({ c: 3, r: 1, f: WF, D: 0.2, x: { trim: PC } }) }, { y0: 4.6, y1: 6.7, w: 1.85, o: sp({ c: 2, r: 1, f: WF, D: 0.2, x: { trim: PC } }) }],
      post: (e, us) => { for (const u of us) { F.fbox(PC, e.fr, u - 1.42, u + 1.42, 0.55, 0.75, -0.1, 0.02); F.fbox(PC, e.fr, u - 1.42, u + 1.42, 3.7, 3.92, -0.1, 0.02); for (const sg of [-1, 1]) { F.fbox(PC, e.fr, u + sg * 1.25 - 0.17, u + sg * 1.25 + 0.17, 0.75, 3.7, -0.1, 0.02); F.fbox(PC, e.fr, u + sg * 0.93 - 0.15, u + sg * 0.93 + 0.15, 4.6, 6.7, -0.1, 0.02); } F.fbox(PC, e.fr, u - 1.08, u + 1.08, 4.42, 4.6, -0.1, 0.02); F.fbox(PC, e.fr, u - 1.08, u + 1.08, 6.7, 6.9, -0.1, 0.02); } },
      doors: [{ atW: [579.5, 141.2], w: 2.4, h: 2.9, style: 'plain', walkW: 3.0 }],
      roof: { type: 'none' },
    });
    if (ctx) {
      F.ringWalls(ctx.ring, (fr) => { F.punch(MP, fr, 0, fr.L, 7.6, 10.9, { bay: 3.1, margin: 0.8, rows: [{ y0: 8.2, y1: 10.2, w: 2.0, o: sp({ c: 2, f: DK }) }], D: 0.2 }); F.fbox(PC, fr, -0.05, fr.L + 0.05, 7.45, 7.7, -0.08, 0.02); });
      F.flatPoly(C.membDk, ctx.ring, 10.9);
      const out = kit.offset(F.wind(ctx.ring), 2.4);
      F.ext(P('stone', '#9da2a3'), out, 10.95, 11.3, [kit.offset(F.wind(ctx.ring), -0.02)]);
      F.flatPoly(P('stone', '#5f6468'), out, 10.94, -1, [kit.offset(F.wind(ctx.ring), -0.02)]);
      const d = ctx.doors[0];
      if (d) { G.postSign(d.e.fr, d.u + 6.5, -5, ['CHEZ VETERANS CENTER']); F.fbox(PC, d.e.fr, d.u - 2.4, d.u + 2.4, 3.4, 3.6, -1.6, 0.02); }
      tree([[-18, 30, 9, 'maple'], [14, 44, 8, 'orn'], [-16, -20, 9, 'oak']]);
    }
  }
  yield;

  // Optical Physics and Engineering Building on Healey Street: two storeys of cream-painted block with paired white
  // windows, a centre entrance under a diamond plaque, a flat roof with a plain coping.
  {
    const CR = P('stone', '#e2dac8'), WF = P('stone', '#f4f2ec');
    G.hall({
      id: 'w562609204', E: 8.0, yb: 0.25, wall: CR, bay: 3.6, margin: 1.0, D: 0.16,
      rows: [{ y0: 1.1, y1: 2.6, w: 2.2, o: sp({ c: 2, r: 2, f: WF, D: 0.16 }) }, { y0: 4.5, y1: 6.0, w: 2.2, o: sp({ c: 2, r: 2, f: WF, D: 0.16 }) }],
      doors: [{ atW: [-195, -450.8], w: 1.9, h: 2.6, style: 'plain', walkW: 2.4 }],
      roof: { type: 'flat', par: 0.35, cope: P('stone', '#cfc6b3'), wallP: CR, plant: [[2, 2, 3, 2.5, 1.3]] },
      after: (ctx) => {
        const d = ctx.doors[0]; if (!d) return;
        F.fpoly(P('stone', '#5d6266'), d.e.fr, [[d.u, 4.4], [d.u + 0.75, 5.15], [d.u, 5.9], [d.u - 0.75, 5.15]], -0.04);
        F.fbox(P('stone', '#6b3d2c'), d.e.fr, d.u - 2.9, d.u - 1.3, 1.1, 2.1, -0.06, 0.0);
        G.text(C.white, d.e.fr, 'OPTICAL PHYSICS', d.u - 2.1, 1.75, 0.09, 0.095, -0.07, 0.15);
        G.text(C.white, d.e.fr, 'ENGINEERING', d.u - 2.1, 1.5, 0.09, 0.095, -0.07, 0.15);
      },
    });
  }
  yield;

  // Nuclear Radiation Laboratory on Goodwin: a tall, nearly windowless brick box (it held the accelerators) on a
  // grey concrete base, a few windows and the door on Goodwin, a plain concrete coping.
  {
    const BR = P('brick', '#8a4a3a'), CO = P('stone', '#a9a6a0');
    G.hall({
      id: 'w137918177', E: 12.8, yb: 0.2, wall: BR, bay: 7.5, margin: 2.0, D: 0.2,
      rows: [{ y0: 1.4, y1: 2.9, w: 1.6, o: sp({ c: 2, r: 1, f: C.alu }) }],
      base: { h: 1.0, p: CO, out: 0.03 },
      doors: [{ atW: [262.2, -427], w: 1.8, h: 2.5, style: 'plain', walkW: 2.2 }],
      roof: { type: 'flat', par: 0.5, cope: CO, wallP: BR, plant: [[-10, 2, 4, 3, 2.2], [12, 0, 5, 4, 2.6]] },
      after: (ctx) => { const d = ctx.doors[0]; if (d) G.sign(d.e.fr, d.u + 4.5, -3.5, ['NUCLEAR RADIATION', 'LABORATORY'], { w: 3.3 }); tree([[40, -10, 9, 'maple']]); },
    });
  }
  yield;

  // Child Development Laboratory on Nevada: two storeys of brown brick with long horizontal window bands and precast
  // sills, a flat roof; its play yard fence behind.
  G.hall({
    id: 'w175628230', E: 8.6, yb: 0.3, wall: P('brick', '#7f4a3b'), bay: 3.0, margin: 0.6, D: 0.22,
    rows: [{ y0: 1.1, y1: 3.0, w: 2.75, o: sp({ c: 3, f: C.alu, x: { ledge: { p: C.conc, x: 0.02, out: 0.05, h: 0.12 } } }) }, { y0: 5.0, y1: 6.8, w: 2.75, o: sp({ c: 3, f: C.alu, x: { ledge: { p: C.conc, x: 0.02, out: 0.05, h: 0.12 } } }) }],
    bands: [{ y0: 4.1, y1: 4.5, p: C.conc, out: 0.04 }],
    doors: [{ atW: [440, 175.8], w: 2.4, h: 2.7, style: 'canopy', dp: 2.2, name: 'CHILD DEVELOPMENT LABORATORY', canP: C.metal }],
    roof: { type: 'flat', par: 0.5, cope: C.metal, wallP: P('brick', '#7f4a3b'), plant: [[-10, 0, 5, 3, 1.6]] },
    after: () => tree([[-30, -22, 9, 'maple'], [6, -24, 9, 'oak'], [-36, 10, 7, 'orn']]),
  });
  yield;

  // Admissions and Records on Illinois Street: a big dark brown brick mass with almost no windows on its long sides,
  // tall slot windows in groups of three between flat brick piers, a deep glazed entrance on Illinois Street.
  {
    const BR = P('brick', '#74483c'), ST = P('stone', '#b5aa98');
    G.hall({
      id: 'w175637438', E: 14.4, yb: 0.2, wall: BR, bay: 1.72, margin: 1.6, D: 0.35, skipBay: (e, k) => k % 4 === 3, base: { p: ST, h: 0.75 }, bands: [{ y0: 13.05, y1: 13.4, p: ST }],
      post: (e, us) => us.forEach((u, k) => { if (k % 4 === 3) F.fbox(BR, e.fr, u - 0.55, u + 0.55, 0.75, 13.05, -0.16, 0.02); }),
      rows: [{ y0: 1.3, y1: 12.4, w: 0.8, o: sp({ c: 1, r: 4, f: C.dark }) }],
      doors: [{ atW: [555.5, -138.2], w: 4.2, h: 3.0, style: 'canopy', dp: 2.6, name: 'ADMISSIONS AND RECORDS', canP: P('stone', '#4a4440') }],
      roof: { type: 'flat', par: 0.6, cope: ST, wallP: BR, plant: [[0, -6, 6, 4, 2.0], [0, 10, 4, 4, 1.4]] },
      after: () => tree([[-20, -30, 10, 'maple'], [20, -30, 10, 'maple'], [-20, 14, 9, 'oak']]),
    });
  }
  yield;

  // the unnamed long brick service building north-east of campus (Plant Services yard; no clear photo): three storeys
  // of brown brick with strip windows, a few brick stair towers standing proud, loading doors at the ends.
  {
    const BR = P('brick', '#7f4a3a');
    G.hall({
      id: 'w142439018', E: 12.4, yb: 0.2, wall: BR, bay: 3.4, margin: 0.8, D: 0.25,
      rows: [{ y0: 1.2, y1: 3.0, w: 2.9, o: sp({ c: 2, f: C.alu }) }, { y0: 5.2, y1: 6.9, w: 2.9, o: sp({ c: 2, f: C.alu }) }, { y0: 9.1, y1: 10.8, w: 2.9, o: sp({ c: 2, f: C.alu }) }],
      skipBay: (e, k, u, ri, n) => e.L > 30 && (k % 6 === 2),
      post: (e, us) => { if (e.L < 30) return; us.forEach((u, k) => { if (k % 6 === 2) { F.fbox(BR, e.fr, u - 1.6, u + 1.6, 0, 14.2, -1.4, 0.02); F.fq(F.GL, e.fr, u - 0.3, u + 0.3, 2.0, 12.6, -1.42); F.fbox(C.concDk, e.fr, u - 1.7, u + 1.7, 14.2, 14.45, -1.5, 0.05); } }); },
      doors: [{ atW: [440, -483.8], w: 2.0, h: 2.7, style: 'plain' }, { atW: [475.8, -496], w: 3.6, h: 3.6, style: 'plain', walk: false, hedge: false }],
      roof: { type: 'flat', par: 0.5, cope: C.concDk, wallP: BR, plant: [[-30, -3, 5, 4, 2.0], [0, -3, 5, 4, 2.0], [22, -4, 3, 3, 1.4]] },
      after: () => tree([[-56, -2, 10, 'maple'], [44, 14, 9, 'oak']]),
    });
  }
  yield;

  // the cream-sided house on Gregory Street (photo: two storeys of pale lap siding, a front gable with a tall window
  // and a long two-storey wing; white trim)
  G.house('w207772316', {
    face: [1, 0], floors: 2, fh: 3.0, yb: 0.35, wall: P('siding', '#e6dfc4'), win: { w: 0.9, h: 1.45, bay: 2.6 },
    roof: { type: 'rect', rects: [{ s: [0, 1], d: [0.6, 1], form: 'gable', ridge: 'along', pitch: 0.55 }, { s: [0, 0.42], d: [0, 0.6], form: 'gable', ridge: 'across', pitch: 0.55 }], p: C.shingleGr, pitch: 0.55 },
    trees: [[0.1, -6, 10, 'maple']], walkW: 1.4,
  });
  yield;

  // the small cafe pavilion by the library (its door is the Espresso Royale here): brick, a hipped roof, a glazed shop
  // front with an awning on the south side
  {
    const ctx = G.hall({ id: 'w137475336', E: 4.4, yb: 0.15, wall: P('brick', '#8f4a37'), bay: 3.2, rows: [{ y0: 1.1, y1: 3.1, w: 1.6, o: G.W.sash(2, 2) }],
      base: { h: 0.45, p: C.ls }, cornice: { y0: 4.05, y1: 4.4, p: C.white, out: 0.2 }, doors: [{ atW: [-30.7, 300.7], w: 1.8, h: 2.5, style: 'plain' }],
      skipBay: (e) => G.wn(e.fr.n)[1] > 0.8,
      roof: { type: 'hip', pitch: 0.5, inset: 5.3, ov: 0.5, p: C.slate, soffit: C.white } });
    const d = ctx && ctx.doors[0];
    if (d) {
      const fr = d.e.fr;
      for (const s of [-1, 1]) { F.fq(F.GL, fr, d.u + s * 1.0 + (s < 0 ? -3.0 : 0), d.u + s * 1.0 + (s > 0 ? 3.0 : 0), 0.5, 3.0, -0.01); }
      F.fbox(P('stone', '#2b2f33'), fr, d.u - 4.2, d.u + 4.2, 3.1, 3.4, -1.6, 0.02);
      F.quad(P('stone', '#2b2f33'), fr.P(d.u - 4.2, 3.4, -1.6), fr.P(d.u + 4.2, 3.4, -1.6), fr.P(d.u + 4.2, 3.9, 0), fr.P(d.u - 4.2, 3.9, 0), [-fr.n[0], 1, -fr.n[2]]);
      G.text(C.white, fr, 'ESPRESSO ROYALE', d.u, 3.15, 0.17, 0.18, -1.62, 0.14);
    }
  }
  yield;
}

// ================================================================================== Nevada Street houses
function* nevada(F, G, C, kit) {
  const { P } = F;
  const SID = (c) => P('siding', c);
  const SHING = SID('#a6927a'), WHITE = SID('#efefea');
  // a picnic table at local (x, z), turned a
  const picnic = (x, z, a = 0) => { F.boxr(C.wood, x, z, 1.9, 0.8, 0.72, 0.78, a); for (const s of [-1, 1]) { const c = Math.cos(a), sn = Math.sin(a); F.boxr(C.wood, x + s * 0.62 * sn, z + s * 0.62 * c, 1.9, 0.26, 0.42, 0.47, a); } F.boxr(C.wood, x, z, 0.12, 1.5, 0, 0.72, a); G.col(x, z, Math.cos(a), -Math.sin(a), 1.9, 1.6, 0.8); };
  G.picnic = picnic;

  // Asian American Studies, 1208 W Nevada: an American foursquare, white below and tan cedar shingles above, a grey
  // hipped roof with a hipped dormer, the entrance to the right under a small gable hood with steps between white
  // cheek walls; the shared navy sign for the department and the cultural center on the walk.
  // (second look: the upper storey reads as tan brick-coloured shingle; the lower storey is pale grey-white render)
  const TAN = P('brick', '#ad8f6c'), RENDER = P('stone', '#dcd8cd');
  G.house('w175621710', {
    face: [0, 1], floors: 2, fh: 3.0, yb: 0.75, walls: [[3.75, RENDER], [9, TAN]], E: 6.75,
    win: { w: 1.0, h: 1.45, bay: 2.2, w0: 1.15 }, doorT: 0.8, doorW: 1.0,
    roof: { type: 'hip', pitch: 0.55, ov: 0.85, p: C.shingleGr }, corner: C.white, bandAt: 3.75,
    steps: false, walk: false, dormers: [{ s: 0.45, w: 2.8, h: 1.25, rp: 0.55 }], chim: [[0.15, 0.7, 0.8, 0.6]],
    sign: { lines: ['ASIAN AMERICAN STUDIES', '1208 W NEVADA ST', 'ASIAN AMERICAN', 'CULTURAL CENTER', '1210 W NEVADA ST'], s: 1.05, d: -7.5 },
    trees: [[0.55, -6.5, 5, 'orn']],
    after: (ctx) => {
      // the enclosed entry porch: a white vestibule under a small front gable, its door facing the street, steps down
      const fr = ctx.front.fr, u = ctx.du, D = -1.9, yE = 3.05, yR = 4.0, n = [-fr.n[0], 0, -fr.n[2]];
      F.fbox(C.white, fr, u - 1.3, u + 1.3, 0, yE, D, 0.02);
      F.fq(C.door, fr, u - 0.48, u + 0.48, 0.75, 2.95, D - 0.02); F.fq(F.GL, fr, u - 0.36, u + 0.36, 1.9, 2.8, D - 0.03);
      for (const s of [-1, 1]) F.sq(F.GL, fr, u + s * 1.31, 1.6, 2.6, D + 0.4, D + 1.4, s);
      F.fbox(C.navy, fr, u - 1.0, u + 1.0, 3.0, 3.3, D - 0.06, D + 0.1);
      for (const s of [-1, 1]) {
        const a = fr.P(u + s * 1.6, yE - 0.12, D - 0.45), b = fr.P(u, yR, D - 0.45), c = fr.P(u, yR, 0.02), d = fr.P(u + s * 1.6, yE - 0.12, 0.02);
        F.quad(C.shingleGr, a, b, c, d, [fr.d[0] * s, 1.2, fr.d[2] * s]);
        F.quad(C.white, [a[0], a[1] - 0.08, a[2]], [b[0], b[1] - 0.08, b[2]], [c[0], c[1] - 0.08, c[2]], [d[0], d[1] - 0.08, d[2]], [-fr.d[0] * s, -1.2, -fr.d[2] * s]);
        F.beam(C.white, fr.P(u + s * 1.6, yE - 0.16, D - 0.47), fr.P(u, yR - 0.04, D - 0.47), 0.18, 0.06, [-fr.n[0], 0, -fr.n[2]]);
        F.fbox(C.ls, fr, u + s * 1.3 - 0.09, u + s * 1.3 + 0.09, 0.4, yE, D - 0.05, D + 0.12);
      }
      F.fpoly(C.white, fr, [[u - 1.3, yE], [u + 1.3, yE], [u, yR - 0.15]], D - 0.01);
      for (let k = 0; k < 3; k++) F.fbox(C.conc, fr, u - 0.8, u + 0.8, 0, 0.75 - 0.25 * k, D - 0.3 * (k + 1), D - 0.3 * k);
      for (const s of [-1, 1]) F.fbox(C.white, fr, u + s * 0.95 - 0.12, u + s * 0.95 + 0.12, 0, 0.95, D - 0.95, D);
      const q = fr.P(u, 0, D / 2); G.col(q[0], q[2], fr.d[0], fr.d[2], 2.6, -D, 3.0);
      G.walk(fr, u, 1.5, D - 0.9, 30);
    },
  });
  yield;
  // Asian American Cultural Center, 1210 W Nevada (2005), behind and beside the foursquare and dressed to match it:
  // two storeys, white below and cedar shingles above, a grey hipped roof; its entrance on the lawn court to the
  // west, glass french doors in a white one-storey entry block with a flat roof and the centre's name.
  G.house('w175621683', {
    doorAt: [197.2, 122.5], floors: 2, fh: 3.0, yb: 0.35, walls: [[3.35, WHITE], [9, SHING]], E: 6.4,
    win: { w: 1.05, h: 1.45, bay: 2.4, w0: 1.4, h0: 1.7 }, doorW: 1.6, doorH: 2.3, corner: C.white, bandAt: 3.35,
    roof: { type: 'hip', pitch: 0.42, ov: 0.6, inset: 2.1, p: C.shingleGr }, walk: false,
    after: (ctx) => {
      const fr = ctx.front.fr, u = ctx.du;
      // the white entry block: french doors with side lights under a flat canopy roof
      F.fbox(C.stucco, fr, u - 2.6, u + 2.6, 0, 3.4, -2.4, 0.02);
      F.fbox(C.white, fr, u - 2.75, u + 2.75, 3.4, 3.65, -2.55, 0.05);
      F.door(fr, u, -2.42, { w: 2.0, h: 2.4, y0: 0.14, leaf: 2.3, pull: 'bar', frameP: C.dark });
      { const q = fr.P(u, 0, -1.2); G.col(q[0], q[2], fr.d[0], fr.d[2], 5.2, 2.4, 3.4); }
      for (const s of [-1, 1]) F.fq(F.GL, fr, u + s * 1.7 - 0.45, u + s * 1.7 + 0.45, 0.9, 2.55, -2.42);
      G.text(C.navy, fr, 'ASIAN AMERICAN CULTURAL CENTER', u, 2.85, 0.16, 0.16, -2.44, 0.14);
      G.walk(fr, u, 2.0, -2.4, 12);
      // the lawn court: a paved patio, tables and planters
      const q0 = fr.P(u, 0, -6.5); G.pad(C.pave, fr, u - 4.5, u + 4.5, -2.4, -9.5, 0.045);
      for (const [du, dd] of [[-3.0, -5.0], [3.0, -5.0], [-3.0, -7.6]]) { const q = fr.P(u + du, 0, dd); picnic(q[0], q[2], Math.atan2(fr.d[0], fr.d[2])); }
      for (const du of [-4.2, 4.2]) { const q = fr.P(u + du, 0, -9.3); G.planter(q[0], q[2], 1.2, 0.5); }
      void q0;
    },
    trees: [[0.15, -11, 8, 'maple']],
  });
  yield;

  // Bruce D. Nesbitt African American Cultural Center, 1212 W Nevada (2019): two storeys; the upper storey is a box of
  // striped brick (long runs of charcoal, brown, tan and grey) with tall slot windows, cantilevered over a ground floor
  // glazed full height on Nevada Street; brick at the back; a flat roof with a dark metal coping; low shrubs in a gravel
  // bed along the sidewalk and bike racks at the west entrance.
  {
    const id = 'w175621718', fp = kit.footprint(id);
    if (fp) {
      F.site(fp.cx, fp.cz, F.phiOf(id));
      const ring = F.wind(F.fp(id)), E = 8.6, Y1 = 3.9, MT = P('stone', '#2f3336');
      const tones = ['#5b5755', '#6e5040', '#8a6b52', '#a38668', '#4d4a49', '#7b6a5e'].map(c => P('brick', c));
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      let front = null;
      F.ringWalls(ring, (fr, i, a, b) => {
        const L = fr.L, wn = G.wn(fr.n), street = wn[1] > 0.7 || (wn[0] < -0.7 && L > 4);
        if (street && L > 3) {
          if (wn[1] > 0.7 && (!front || L > front.L)) front = fr;
          G.curtain(fr, 0, L, 0, Y1, { mw: 1.55, mh: 2.4, mull: MT, dep: 0.9 });
          for (const s of [0, L]) F.fbox(tones[4], fr, s - 0.01, s + 0.01, 0, Y1, 0, 0.9);
          F.hq(P('stone', '#3d3f41'), fr, 0, L, Y1, 0, 0.9, -1);
        } else {
          const holes = []; const n = Math.floor(L / 6);
          for (let k = 0; k < n; k++) F.win(holes, fr, L * (k + 0.5) / n, 0.9, 2.9, 1.6, { frameP: MT, sashOpt: { cols: 2, rows: 1, t: 0.06, meet: false }, sill: false });
          F.wall(tones[1], fr, 0, L, 0, Y1, holes, 0.2);
        }
        // the striped upper storey with slot windows
        const slots = []; const ns = Math.max(0, Math.floor(L / 3.4));
        for (let k = 0; k < ns; k++) { const u = (k + 0.3 + rnd() * 0.4) * L / ns; slots.push({ u, w: 0.55, y0: Y1 + 0.6 + (k % 3 === 1 ? 0.8 : 0), y1: E - 0.9 }); }
        F.wall(tones[0], fr, 0, L, Y1, E, slots.map(h => ({ ...h })), 0.2);
        for (const h of slots) F.fq(MT, fr, h.u - h.w / 2, h.u + h.w / 2, h.y0, h.y1, 0.17);
        for (let y = Y1 + 0.1; y < E - 0.3; y += 0.3) {
          let u = rnd() * 1.5;
          while (u < L - 0.2) {
            const len = 1.2 + rnd() * 3.2, c = tones[Math.floor(rnd() * tones.length)];
            let a0 = u, a1 = Math.min(L, u + len);
            for (const h of slots) if (h.y0 < y + 0.3 && h.y1 > y && a1 > h.u - h.w / 2 - 0.05 && a0 < h.u + h.w / 2 + 0.05) { if (h.u - h.w / 2 - 0.05 - a0 > 0.2) F.fq(c, fr, a0, h.u - h.w / 2 - 0.05, y, y + 0.22, -0.006); a0 = h.u + h.w / 2 + 0.05; }
            if (a1 - a0 > 0.2) F.fq(c, fr, a0, a1, y, y + 0.22, -0.006);
            u += len + 0.4 + rnd() * 2.0;
          }
        }
        F.fbox(MT, fr, -0.05, L + 0.05, E, E + 0.35, -0.06, 0.25);
      });
      F.flatPoly(C.membDk, ring, E + 0.05);
      G.plant(2, 0, E, 3, 2.5, 1.2);
      if (front) {
        const L = front.L;
        // entrance at the west end of the front: glass doors, the walk, the bike racks and the gravel shrub bed
        F.door(front, 2.325, 0.76, { w: 3.2, h: 2.46, frameP: MT, pull: 'bar' });
        G.walk(front, 2.1, 2.4, 0, 14);
        G.pad(P('stone', '#b9b3a6'), front, 4.0, L - 0.3, -0.3, -3.2, 0.035);
        for (let u = 4.8; u < L - 0.8; u += 1.9) { const q = front.P(u, 0, -1.6 - (u % 2) * 0.5); G.shrub(q[0], q[2], 0.85, 1.3, G.BOXW); }
        G.postSign(front, L * 0.76, -4.0, ['BRUCE D. NESBITT', 'AFRICAN AMERICAN', 'CULTURAL CENTER', '1212 W NEVADA ST']);
        for (const du of [-1.6, -3.0]) { const q = front.P(du, 0, -2.0); F.boxr(C.alu, q[0], q[2], 0.06, 0.9, 0, 0.85, Math.atan2(front.d[0], front.d[2])); }
        for (const [s, d, h, k] of [[0.35, -6.5, 6, 'orn'], [0.85, -6.5, 6, 'orn']]) { const q = front.P(s * L, 0, d); G.tree(q[0], q[2], h, k, { gap: 4 }); }
      }
    }
  }
  yield;

  // Native American House, 1206 W Nevada: a red-brown brick bungalow, one and a half storeys under a steep front gable
  // with a paired attic window, a small shed-roofed porch on brick piers.
  G.house('w622152788', {
    face: [0, 1], floors: 1, fh: 3.0, yb: 0.6, E: 3.75, wall: P('brick', '#8a4a39'), win: { w: 1.0, h: 1.5, bay: 2.4 }, doorT: 0.62,
    roof: { type: 'gable', ridge: 'across', pitch: 0.95, ov: 0.45, p: C.shingleBr, gableP: P('brick', '#8a4a39') },
    porch: { s: [0.42, 0.88], dp: 2.0, h: 2.4, n: 2, colP: P('brick', '#7e4434'), type: 'shed', rail: false, pitch: 0.3 },
    chim: [[0.1, 0.7, 0.8, 0.6]],
    sign: { lines: ['NATIVE AMERICAN HOUSE', '1206 W NEVADA ST'], s: 0.2, d: -6.5 },
  });
  yield;
  // American Indian Studies, 1204 W Nevada: two storeys of red brick under a low hipped roof, the front a two-storey
  // sun porch glazed all round with white frames.
  G.house('w175621722', {
    face: [0, 1], floors: 2, fh: 3.0, yb: 0.6, E: 6.85, wall: P('brick', '#8c4d3a'), win: { w: 1.0, h: 1.5, bay: 2.6 },
    edgeWin: (e, isF) => (e.L < 6.5 && G.wn(e.fr.n)[1] > -0.3 ? { w: isF ? 1.25 : 0.95, bay: 1.45, m: 0.3, h: 1.6, sill: 0.8 } : null),
    roof: { type: 'rect', rects: [{ s: [0, 1], d: [0.12, 1], form: 'hip', pitch: 0.35 }], p: C.shingle, ov: 0.55 },
    stoop: { p: C.white }, chim: [[0.85, 0.6, 0.8, 0.6]],
    sign: { lines: ['AMERICAN INDIAN STUDIES', '1204 W NEVADA ST'], s: 0.15, d: -6.5 },
  });
  yield;

  // Gender and Women's Studies, 1205 W Nevada: a small two-storey house in grey lap siding with white trim under a
  // front gable, deep in trees; a timber access ramp zig-zags up from the walk, a dark low sign by the lawn.
  G.house('w175621705', {
    face: [0, -1], floors: 2, fh: 2.9, yb: 0.7, E: 6.55, wall: SID('#8e9598'), win: { w: 0.9, h: 1.45, bay: 2.3 }, doorT: 0.3,
    roof: { type: 'gable', ridge: 'across', pitch: 0.8, ov: 0.4, p: C.shingle }, corner: C.white,
    porch: { s: [0.08, 0.55], dp: 1.8, h: 2.3, n: 2, type: 'shed', rail: true, su: 0.45 }, walk: false,
    sign: { lines: ["GENDER & WOMEN'S STUDIES"], s: 0.85, d: -6.0, kind: 'mono', h: 0.9 },
    after: (ctx) => {
      // the ramp: two timber runs with posts and handrails from the walk up to the porch deck
      const fr = ctx.front.fr, L = ctx.front.L, W = P('stone', '#9b8467');
      const run = (u0, u1, d, y0, y1) => {
        const n = 8;
        for (let k = 0; k < n; k++) { const a = u0 + (u1 - u0) * k / n, b = u0 + (u1 - u0) * (k + 1) / n, ya = y0 + (y1 - y0) * k / n; F.fbox(W, fr, Math.min(a, b), Math.max(a, b), 0, ya + 0.08, d - 0.6, d + 0.6); }
        for (const dd of [d - 0.62, d + 0.62]) { F.beam(W, fr.P(u0, y0 + 0.9, dd), fr.P(u1, y1 + 0.9, dd), 0.07, 0.09); for (let k = 0; k <= 4; k++) { const u = u0 + (u1 - u0) * k / 4, q = fr.P(u, 0, dd); F.cyl(W, 0.05, 0.05, y0 + (y1 - y0) * k / 4 + 0.9, q[0], 0, q[2], 6); } }
        const q = fr.P((u0 + u1) / 2, 0, d); G.col(q[0], q[2], fr.d[0], fr.d[2], Math.abs(u1 - u0), 1.3, y1 + 0.9);
      };
      run(0.55 * L + 0.3, L + 1.5, -2.6, 0.62, 0.3); run(L + 1.5, 0.2 * L, -4.2, 0.3, 0.0);
      G.walk(fr, 0.2 * L, 1.4, -4.9, 30);
    },
    trees: [[0.6, -9, 13, 'oak'], [1.2, -5, 11, 'maple']],
  });
  yield;

  // La Casa Cultural Latina, 1203 W Nevada: a big house in cream lap siding, two and a half storeys, two front gables
  // over the two halves of the front with paired attic windows, a columned one-storey porch between them, white trim.
  G.house('w175621693', {
    face: [0, -1], floors: 2, fh: 3.1, yb: 0.8, E: 7.25, wall: SID('#ebe5d2'), win: { w: 1.0, h: 1.55, bay: 2.4 }, corner: C.white,
    roof: { type: 'hip', pitch: 0.55, ov: 0.5, p: C.shingle },
    gables: [{ s: [0.02, 0.4], d: [0, 0.45], pitch: 0.95 }, { s: [0.6, 0.98], d: [0, 0.45], pitch: 0.95 }],
    porch: { s: [0.36, 0.64], dp: 2.3, h: 2.7, n: 3, type: 'shed', round: true },
    chim: [[0.05, 0.7, 0.8, 0.6]],
    sign: { lines: ['LA CASA CULTURAL LATINA', '1203 W NEVADA ST'], s: 0.15, d: -7.5 },
    trees: [[0.88, -9, 7, 'orn']],
  });
  yield;
  // Department of African American Studies, 1201 W Nevada: a white stucco Tudor revival house, steep roofs, a tall
  // front gable over the entrance, brick chimneys at both ends, dark multi-pane casements.
  G.house('w175621691', {
    face: [0, -1], floors: 2, fh: 2.9, yb: 0.6, E: 6.3, wall: C.stucco, win: { w: 1.1, h: 1.4, bay: 2.4, cols: 2, rows: 3, frame: P('stone', '#3c3a37'), trim: C.stucco, head: C.stucco },
    doorT: 0.42, doorP: P('stone', '#4b3326'),
    roof: { type: 'gable', ridge: 'along', pitch: 1.0, ov: 0.35, p: C.slateDk, gableP: C.stucco },
    gables: [{ s: [0.28, 0.58], d: [0, 0.55], pitch: 1.3 }],
    stoop: { p: C.stucco }, chim: [[0.02, 0.5, 1.0, 0.8, 12.6], [0.98, 0.5, 1.0, 0.8, 12.6]], chimP: P('brick', '#8a4535'),
    sign: { lines: ['DEPARTMENT OF', 'AFRICAN AMERICAN STUDIES', '1201 W NEVADA ST'], s: 0.8, d: -7.0 },
    trees: [[0.1, -8, 9, 'maple']],
  });
  yield;
  // the Nevada Building computer lab behind La Casa (no clear photo; a glimpse of brick and glass behind La Casa):
  // two storeys of red brick with wide aluminium windows, a glazed entrance on the parking side, a flat roof.
  G.house('w175621699', {
    face: [0, 1], floors: 2, fh: 3.6, yb: 0.2, E: 7.8, wall: P('brick', '#8b4b3a'), win: { w: 2.4, h: 1.6, bay: 3.2, cols: 3, rows: 1, frame: C.alu, trim: C.conc, lintel: false },
    doorW: 1.9, doorH: 2.5, doorP: C.dark, roof: { type: 'flat', par: 0.45, p: C.membDk, cope: C.conc }, cornice: C.conc, hedge: false,
    after: (ctx) => G.text(C.white, ctx.front.fr, 'NEVADA BUILDING', ctx.du, 3.1, 0.24, 0.25, -0.03, 0.14),
  });
  yield;

  // Alpha Omicron Pi (1106? on Mathews and Nevada): a Tudor house of brown-red brick below and half-timbering above,
  // steep slate gables and a tall chimney.
  G.house('w628934113', {
    face: [-1, 0], floors: 2, fh: 3.2, yb: 0.6, E: 7.0, walls: [[3.8, P('brick', '#7c4433')], [9, C.stucco]], timber: 3.8,
    win: { w: 1.1, h: 1.5, bay: 2.5, cols: 2, rows: 3, frame: P('stone', '#efe9dc'), trim: P('stone', '#cdbfa6') },
    roof: { type: 'rect', rects: [{ s: [0, 1], d: [0.32, 0.82], form: 'gable', ridge: 'along', pitch: 1.05 }, { s: [0, 0.31], d: [0, 0.42], form: 'gable', ridge: 'across', pitch: 1.05 }], p: C.slateDk, gableP: C.stucco },
    chim: [[0.5, 0.8, 1.0, 0.8, 13.2]], chimP: P('brick', '#7c4433'),
    after: (ctx) => G.text(C.dark, ctx.front.fr, 'ALPHA OMICRON PI', ctx.du, 3.15, 0.28, 0.28, -0.06, 0.13),
    trees: [[0.2, -8, 9, 'maple']],
  });
  yield;
  // Alpha Delta Pi on Nevada and Goodwin: brick Tudor, two storeys and attics under steep gables, a tall stone-capped
  // chimney on the front, stone-trimmed windows.
  G.house('w175621685', {
    face: [0, 1], floors: 2, fh: 3.2, yb: 0.6, E: 7.1, wall: P('brick', '#8d5a43'), win: { w: 1.1, h: 1.55, bay: 2.5, cols: 2, rows: 3, frame: P('stone', '#efe9dc'), trim: C.ls },
    roof: { type: 'rect', rects: [{ s: [0.15, 0.82], d: [0.11, 1], form: 'gable', ridge: 'across', pitch: 1.05 }, { s: [0, 1], d: [0.69, 1], form: 'gable', ridge: 'along', pitch: 1.05 }], p: C.slateDk },
    chim: [[0.78, 0.14, 1.2, 0.8, 13.5]], chimP: P('brick', '#8d5a43'), stoop: { p: C.ls },
    after: (ctx) => G.text(C.dark, ctx.front.fr, 'ALPHA DELTA PI', ctx.du, 3.15, 0.28, 0.28, -0.06, 0.13),
    trees: [[0.15, -7, 8, 'orn']],
  });
  yield;
}

// ================================================================================== Oregon Street row
function oregonRow(F, G, C, kit) {
  const { P } = F;
  const SID = (c) => P('siding', c);
  // Channing-Murray Foundation, 1209 W Oregon: a Tudor house, dark brick below and cream stucco with half-timbers
  // above, a steep side-gabled roof with a front gable, a tall brick chimney; the Red Herring's door on Oregon.
  G.house('w175621701', {
    doorAt: [174.5, 56.5], floors: 2, fh: 3.1, yb: 0.45, walls: [[3.55, P('brick', '#6f4234')], [9, P('stone', '#e6dcc4')]], E: 6.6, timber: 3.55,
    win: { w: 1.15, h: 1.45, bay: 2.6, cols: 3, rows: 2, frame: P('stone', '#3a2c24'), trim: P('stone', '#b9a98c') },
    doorP: P('stone', '#5a2a22'),
    roof: { type: 'gable', ridge: 'along', pitch: 1.05, ov: 0.4, p: C.slateDk, gableP: P('stone', '#e6dcc4') },
    gables: [{ s: [0.6, 0.9], d: [0, 0.5], pitch: 1.2 }],
    chim: [[0.15, 0.45, 1.1, 0.8, 12.4]], chimP: P('brick', '#6f4234'),
    sign: { lines: ['CHANNING-MURRAY FOUNDATION', 'THE RED HERRING'], s: 0.92, d: -5.5, kind: 'mono', h: 1.0 },
    trees: [[0.05, -6, 10, 'oak']],
  });
  // Campus Honors Program, 1205 W Oregon: a two-and-a-half storey house in pale yellow siding with white trim, its
  // front gable to Oregon, a hip-roofed porch across the east half of the front, picnic tables in the garden.
  G.house('w175621702', {
    face: [0, -1], floors: 2, fh: 3.0, yb: 0.7, E: 6.75, wall: SID('#e7ddb3'), win: { w: 0.95, h: 1.5, bay: 2.4 }, doorT: 0.72, corner: C.white,
    roof: { type: 'gable', ridge: 'across', pitch: 0.9, ov: 0.4, p: C.shingle },
    porch: { s: [0.5, 1.0], dp: 2.2, h: 2.5, n: 3, type: 'hip', rail: true },
    sign: { lines: ['CAMPUS HONORS PROGRAM', '1205 W OREGON ST'], s: 0.1, d: -6.0 },
    after: (ctx) => { const fr = ctx.front.fr; for (const [u, d] of [[-3.0, -4.0], [-3.2, -7.2]]) { const q = fr.P(u, 0, d); G.picnic(q[0], q[2], Math.atan2(fr.d[0], fr.d[2]) + 0.2); } G.pad(C.mulch, fr, -5.0, -0.6, -1.0, -8.6, 0.03); },
  });
  // Department of Latina/Latino Studies, 1207 W Oregon: three storeys of red brick with white sashes in stone sills,
  // a white-sided gable over the centre of the Oregon front, a low hipped roof behind.
  G.house('w175621704', {
    face: [0, -1], floors: 3, fh: 3.1, yb: 0.6, E: 10.1, wall: P('brick', '#8d4936'), win: { w: 1.1, h: 1.6, bay: 2.8, trim: C.ls, frame: C.white },
    roof: { type: 'hip', pitch: 0.38, ov: 0.45, p: C.shingle, soffit: C.white },
    gables: [{ s: [0.3, 0.7], d: [0, 0.35], pitch: 0.7, gableP: SID('#f0efe9') }],
    stoop: { p: C.white }, cornice: C.white,
    sign: { lines: ['DEPARTMENT OF', 'LATINA/LATINO STUDIES', '1207 W OREGON ST'], s: 0.15, d: -5.5 },
    trees: [[0.95, -6, 8, 'maple']],
  });
}

// ================================================================================== Goodwin Avenue: Espresso Royale, 710 Mart
function goodwin(F, G, C, kit) {
  const { P } = F;
  const ST = P('stone', '#efebe1'), RED = P('stone', '#8f2e24'), AW = P('stone', '#26292c');
  // an awning on frame fr from u0 to u1: a sloped dark fabric with a valance carrying the text
  const awning = (fr, u0, u1, y, dp, text) => {
    F.quad(AW, fr.P(u0, y, -dp), fr.P(u1, y, -dp), fr.P(u1, y + 0.9, 0.02), fr.P(u0, y + 0.9, 0.02), [-fr.n[0], 1, -fr.n[2]]);
    F.fbox(AW, fr, u0, u1, y - 0.42, y, -dp - 0.03, -dp + 0.03);
    for (const [u, s] of [[u0, -1], [u1, 1]]) F.tri(AW, fr.P(u, y, -dp), fr.P(u, y + 0.9, 0.02), fr.P(u, y, 0.02), [fr.d[0] * s, 0, fr.d[2] * s]);
    if (text) G.text(C.white, fr, text, (u0 + u1) / 2, y - 0.34, 0.26, 0.27, -dp - 0.05, 0.15);
  };
  // Espresso Royale, 702 S Goodwin at Oregon: two storeys of white Mission stucco, red-framed windows, a dark awning
  // with the name over the cafe windows on Goodwin, a juliet balcony with french doors, a tall arched carriage door
  // in heavy timber; the door on Oregon under its own awning; cafe tables on the Goodwin sidewalk.
  G.house('w358729401', {
    doorAt: [304.3, 52.2], floors: 2, fh: 3.4, yb: 0.1, E: 7.3, wall: ST, win: { w: 1.1, h: 1.5, bay: 3.2, cols: 2, rows: 2, frame: RED, trim: null, lintel: false },
    doorW: 1.6, doorH: 2.5, doorP: RED, roof: { type: 'flat', par: 0.7, p: C.membDk, cope: P('stone', '#d9d3c6') }, cornice: P('stone', '#e2ddd2'), base: P('stone', '#d4cfc4'),
    winSkip: (e, k, u, f) => f === 0 && G.wn(e.fr.n)[0] < -0.8,
    hedge: false, walk: false,
    after: (ctx) => {
      awning(ctx.front.fr, ctx.du - 1.6, ctx.du + 1.6, 2.9, 1.3, 'ESPRESSO ROYALE');
      for (const e of ctx.edges) if (G.wn(e.fr.n)[0] < -0.8 && e.L > 8) {
        const fr = e.fr, L = e.L;
        // cafe windows in red frames under the awning (north two thirds), the arched carriage door to the south
        for (let k = 0; k < 3; k++) { const u = 1.0 + k * 2.3; F.fq(RED, fr, u, u + 2.1, 0.45, 2.75, -0.01); F.fq(F.GL, fr, u + 0.1, u + 2.0, 0.55, 2.65, -0.02); F.fq(RED, fr, u + 1.0, u + 1.1, 0.55, 2.65, -0.025); }
        awning(fr, 0.5, 7.6, 3.05, 1.6, 'ESPRESSO ROYALE COFFEE');
        const ua = L - 3.2;
        F.fpoly(P('stone', '#6a4a30'), fr, [[ua - 1.3, 0.05], [ua + 1.3, 0.05], ...Array.from({ length: 9 }, (_, i) => [ua + Math.cos(i / 8 * Math.PI) * 1.3, 3.0 + Math.sin(i / 8 * Math.PI) * 1.3])], -0.02);
        F.fq(P('stone', '#4b3322'), fr, ua - 0.04, ua + 0.04, 0.05, 4.2, -0.03);
        // juliet balcony and french doors over the cafe
        const ub = 4.3; F.fq(RED, fr, ub - 0.75, ub + 0.75, 3.9, 6.3, -0.01); F.fq(F.GL, fr, ub - 0.65, ub - 0.04, 4.0, 6.2, -0.02); F.fq(F.GL, fr, ub + 0.04, ub + 0.65, 4.0, 6.2, -0.02);
        F.fbox(C.dark, fr, ub - 0.95, ub + 0.95, 3.85, 3.95, -0.45, 0.0); F.fbox(C.dark, fr, ub - 0.95, ub + 0.95, 4.85, 4.92, -0.45, -0.38);
        for (let u = ub - 0.9; u <= ub + 0.91; u += 0.15) F.fq(C.dark, fr, u - 0.015, u + 0.015, 3.95, 4.85, -0.42);
        // the cafe patio: tables and chairs under the awning, clear of the Goodwin Ave walk
        for (let k = 0; k < 3; k++) for (const dd of [-1.2]) {
          const q = fr.P(1.6 + k * 2.4, 0, dd); F.cyl(C.dark, 0.38, 0.38, 0.04, q[0], 0.72, q[2], 10); F.cyl(C.dark, 0.04, 0.04, 0.72, q[0], 0, q[2], 6);
          for (const s of [-1, 1]) { const c = fr.P(1.6 + k * 2.4 + s * 0.65, 0, dd); F.boxr(C.dark, c[0], c[2], 0.42, 0.42, 0.42, 0.46, 0); F.boxr(C.dark, c[0], c[2], 0.05, 0.05, 0, 0.42, 0); }
          G.col(q[0], q[2], fr.d[0], fr.d[2], 1.9, 0.9, 0.8);
        }
      }
    },
  });
  // 710 Mart on Goodwin: a one-storey white stucco shop, a dark awning with the name, red door and window frames.
  G.house('w643166263', {
    face: [-1, 0], floors: 1, fh: 3.4, yb: 0.1, E: 4.4, wall: ST, win: { w: 1.6, h: 1.6, bay: 3.0, cols: 2, rows: 1, frame: RED, trim: null, lintel: false },
    doorW: 1.4, doorH: 2.4, doorP: RED, roof: { type: 'flat', par: 0.6, p: C.membDk, cope: P('stone', '#d9d3c6') }, cornice: P('stone', '#e2ddd2'), base: P('stone', '#d4cfc4'),
    hedge: false, walk: false,
    after: (ctx) => awning(ctx.front.fr, 0.4, ctx.front.L - 0.4, 2.95, 1.3, '710 MART'),
  });
}

// ================================================================================== Chemistry Annex, Krannert View, Dance, Rectory, SDT
function* misc(F, G, C, kit) {
  const { P } = F;
  // Chemistry Annex on Mathews: four storeys of dark brown-red brick over a limestone base, tall paired windows, a limestone belt
  // over the ground floor and a cornice; the Mathews end has a modern glass stair and entrance bay on its south side.
  {
    const BRC = P('brick', '#6c3a2c'), MT = P('stone', '#3d4246'), LS = C.ls;
    G.hall({
      id: 'w220347992', E: 14.6, yb: 0.6, wall: BRC, bay: 3.3, margin: 1.2,
      rows: [{ y0: 1.4, y1: 3.4, w: 1.5, o: G.W.sash(2, 3, { frameP: P('stone', '#efece4') }) }, { y0: 4.9, y1: 7.2, w: 1.5, o: G.W.sash(2, 3, { frameP: P('stone', '#efece4') }) }, { y0: 8.2, y1: 10.5, w: 1.5, o: G.W.sash(2, 3, { frameP: P('stone', '#efece4') }) }, { y0: 11.5, y1: 13.3, w: 1.5, o: G.W.sash(2, 3, { frameP: P('stone', '#efece4') }) }],
      base: { h: 1.3, p: LS }, bands: [{ y0: 4.1, y1: 4.4, p: LS, out: 0.06 }], cornice: { y0: 14.0, y1: 14.6, p: LS, out: 0.3 },
      doors: [],
      roof: { type: 'flat', par: 0.9, cope: LS, wallP: BRC, plant: [[0, 0, 4, 3, 1.6]] },
    });
    // the modern entrance addition on the south side (photo from Mathews: a full-height glass curtain wall set a metre
    // back from the old front, a brick pier at its far end, a flat white canopy over glass doors, a thin roof slab)
    F.site(0, 0, 0);
    const X0 = 116.2, X1 = 126.0, Z0 = -43.25, Z1 = -36.0, ZT = -37.7, YT = 15.2;
    F.box(LS, X0, X1 + 0.25, 0, 0.4, Z0, Z1);
    F.box(BRC, X0, X1 + 0.3, 0.4, YT + 0.4, ZT, Z1);
    F.box(F.GL, X0 + 0.5, X1, 0.4, YT, Z0 + 0.02, ZT);
    for (let z = Z0 + 0.05; z <= ZT + 0.01; z += (ZT - Z0) / 4) F.box(MT, X1 - 0.02, X1 + 0.1, 0.4, YT, z - 0.06, z + 0.06);
    for (const y of [0.45, 4.2, 7.6, 11.0, YT - 0.1]) F.box(MT, X1 - 0.02, X1 + 0.1, y - 0.08, y + 0.08, Z0, ZT);
    F.box(MT, X0 + 0.3, X1 + 0.35, YT, YT + 0.4, Z0 - 0.1, ZT + 0.1);
    F.box(C.dark, X1 + 0.02, X1 + 0.12, 0.4, 2.9, -42.3, -39.2);
    F.door(F.frame(X1, -39.2, 1, 0), 1.55, -0.13, { w: 3.1, h: 2.5, y0: 0.4, frameP: C.dark, pull: 'bar' });
    F.box(LS, X1 + 0.2, X1 + 1.7, 0, 0.4, -42.8, -38.7); F.box(LS, X1 + 1.7, X1 + 2.05, 0, 0.2, -42.8, -38.7);   // a landing and a step up to it
    F.box(C.white, X1 - 0.5, X1 + 2.6, 3.5, 3.78, Z0 - 0.3, ZT + 0.3);
    const fr = F.frame(X1 + 2.6, ZT + 0.3, 1, 0);
    G.text(C.dark, fr, 'CHEMISTRY ANNEX', (ZT + 0.3 - (Z0 - 0.3)) / 2, 3.55, 0.17, 0.19, -0.02, 0.14);
    kit.collideBox((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0 + 0.3, Z1 - Z0, 0, YT + 0.4);
  }
  yield;
  // Krannert View 2 on Oregon: three storeys of tan brick walk-up apartments, white windows, a red awning at the door.
  G.house('w157803092', {
    face: [0, -1], floors: 3, fh: 2.9, yb: 0.3, E: 9.2, wall: P('brick', '#c39a78'), win: { w: 1.4, h: 1.3, bay: 3.0, cols: 2, rows: 1, trim: C.conc },
    roof: { type: 'flat', par: 0.4, p: C.membDk, cope: C.conc }, cornice: C.conc,
    after: (ctx) => { const fr = ctx.front.fr, u = ctx.du; F.quad(P('stone', '#8f2a24'), fr.P(u - 1.0, 2.6, -1.3), fr.P(u + 1.0, 2.6, -1.3), fr.P(u + 1.0, 3.2, 0), fr.P(u - 1.0, 3.2, 0), [-fr.n[0], 1, -fr.n[2]]); G.text(C.dark, fr, 'KRANNERT VIEW', u, 3.42, 0.28, 0.3, -0.03, 0.13); },
  });
  yield;
  // Krannert View 3 on Nevada: three storeys of red-brown brick, a small entrance porch with a flat canopy on posts.
  G.house('w175621697', {
    face: [0, 1], floors: 3, fh: 2.9, yb: 0.4, E: 9.3, wall: P('brick', '#8a4c3a'), win: { w: 1.4, h: 1.3, bay: 3.0, cols: 2, rows: 1, trim: C.conc },
    roof: { type: 'flat', par: 0.4, p: C.membDk, cope: C.conc }, cornice: C.conc, stoop: { p: C.white },
  });
  yield;
  // the Dance Administration Building on Nevada (photo blurred): a white-sided one-and-a-half storey house under a
  // low hipped roof.
  G.house('w175628236', {
    face: [0, -1], floors: 1, fh: 3.0, yb: 0.5, E: 3.8, wall: P('siding', '#efeee8'), win: { w: 1.3, h: 1.5, bay: 2.6, cols: 2 }, corner: C.white,
    roof: { type: 'hip', pitch: 0.45, ov: 0.6, p: C.shingle }, dormers: [{ s: 0.5, w: 1.8, h: 1.0 }],
    porch: { s: [0.3, 0.7], dp: 1.8, h: 2.3, n: 2, type: 'gable', rail: false },
    sign: { lines: ['DANCE ADMINISTRATION'], s: 0.15, d: -6 },
  });
  yield;
  // St. John's Rectory on Sixth Street: three storeys of buff limestone in a Tudor Gothic dress, stone-mullioned
  // windows, a projecting centre bay rising into a coped gable over the pointed-arch doorway, smaller gables over the
  // end bays and battlements on the parapet, two chimneys; a brick-pier fence with iron
  // panels and a red brick walk to the door.
  G.house('w618395460', {
    face: [1, 0], floors: 3, fh: 3.2, yb: 0.5, E: 10.4, wall: P('stone', '#c9b894'), steps: false, win: { w: 1.25, h: 1.7, bay: 2.6, cols: 2, rows: 2, frame: P('stone', '#3b3934'), trim: P('stone', '#b5a37e') },
    doorW: 1.5, doorH: 2.6, doorP: P('stone', '#4a3122'), roof: { type: 'flat', par: 0.9, p: C.membDk, cope: P('stone', '#b5a37e') }, cornice: P('stone', '#b5a37e'), base: P('stone', '#b3a37f'),
    chim: [[0.25, 0.5, 1.0, 0.8, 13.0], [0.75, 0.5, 1.0, 0.8, 13.0]], chimP: P('stone', '#c4b38f'), walk: false, hedge: false,
    after: (ctx) => {
      const fr = ctx.front.fr, u = ctx.du, L = ctx.front.L;
      // the gabled Gothic front: a projecting centre bay of buff stone rising into a steep coped gable over the pointed
      // doorway, smaller coped gables over the end bays, battlements between and round the other sides
      const ST = P('stone', '#c9b894'), TR = P('stone', '#b5a37e'), TOP = 11.3, BW = 2.6, BP = 0.8, AP = TOP + 2.6;
      const p0 = fr.P(0, 0, -BP), fb = F.frame(p0[0], p0[2], fr.n[0], fr.n[2]);
      const q0 = fr.P(0, 0, 0), bk = F.frame(q0[0], q0[2], -fr.n[0], -fr.n[2]);
      const wins = [1, 2].map(k => ({ u, w: 1.7, y0: 0.5 + k * 3.2 + 0.85, y1: 0.5 + k * 3.2 + 2.55 }));
      F.wall(ST, fb, u - BW, u + BW, 0, AP, [{ u, w: 1.5, y0: 0.5, y1: 2.45, arch: true, noGlass: true }, ...wins, { u, w: 0.7, y0: TOP + 0.2, y1: TOP + 1.2, arch: true }], 0.22, 0,
        [[u - BW, 0], [u + BW, 0], [u + BW, TOP], [u, AP], [u - BW, TOP]]);
      for (const w of wins) { F.fbox(TR, fb, u - 0.07, u + 0.07, w.y0, w.y1, 0.02, 0.2); F.fbox(TR, fb, u - 1.0, u + 1.0, w.y0 - 0.14, w.y0, -0.08, 0.02); F.fbox(TR, fb, u - 1.0, u + 1.0, w.y1, w.y1 + 0.16, -0.06, 0.02); }
      F.fq(P('stone', '#4a3122'), fb, u - 0.75, u + 0.75, 0.5, 2.45, 0.24);
      { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; pts.push([u + Math.cos(t) * 0.75, 2.45 + Math.sin(t) * 0.75]); } F.fpoly(P('stone', '#4a3122'), fb, pts, 0.24); }
      F.archBand(TR, fb, u, 2.45, 0.75, 1.05, 0.06);
      for (const sg of [-1, 1]) F.sq(ST, fr, u + sg * BW, 0, TOP, -BP, 0, sg);
      F.fpoly(ST, bk, [[-(u + BW), TOP - 0.9], [-(u - BW), TOP - 0.9], [-u, AP]], 0);
      // stone coping along both rakes of a gable over u a..b with apex height ap, between depths d0..d1
      const gable = (a, b, ap, d0, d1) => {
        const m = (a + b) / 2;
        for (const x0 of [a - 0.12, b + 0.12]) F.beam(TR, fr.P(x0, TOP - 0.06, (d0 + d1) / 2), fr.P(m, ap + 0.1, (d0 + d1) / 2), 0.32, d1 - d0 + 0.16, fr.n);
        F.fbox(TR, fr, m - 0.2, m + 0.2, ap, ap + 0.55, d0 - 0.04, d1 + 0.04);
      };
      gable(u - BW, u + BW, AP, -BP, 0);
      for (const sg of [-1, 1]) F.fbox(TR, fr, u + sg * BW - 0.25, u + sg * BW + 0.25, TOP - 0.2, TOP + 0.75, -BP - 0.08, 0.05);
      const ends = [[0.2, 3.2], [L - 3.2, L - 0.2]];
      for (const [a, b] of ends) {
        F.fpoly(ST, fr, [[a, TOP - 0.1], [b, TOP - 0.1], [(a + b) / 2, TOP + 1.5]], -0.02);
        F.fpoly(ST, bk, [[-b, TOP - 0.9], [-a, TOP - 0.9], [-(a + b) / 2, TOP + 1.5]], -0.32);
        gable(a, b, TOP + 1.5, -0.02, 0.32);
      }
      // the battlements, skipping the gables on the front
      const skip = [[u - BW - 0.3, u + BW + 0.3], ...ends.map(([a, b]) => [a - 0.2, b + 0.2])];
      for (const e of ctx.edges) {
        if (e.fr.L < 3) continue;
        const isF = e === ctx.front, n = Math.max(1, Math.round(e.fr.L / 1.5)), st = e.fr.L / n;
        for (let k = 0; k < n; k++) { const a = k * st + st * 0.25, b = k * st + st * 0.75; if (isF && skip.some(([x, y]) => b > x && a < y)) continue; F.fbox(TR, e.fr, a, b, TOP, TOP + 0.5, -0.04, 0.34); }
      }
      F.steps(TR, fr, u - 1.2, u + 1.2, 0.5, 3, 0.3, -BP);
      { const q = fr.P(u, 0, -BP / 2); G.col(q[0], q[2], fr.d[0], fr.d[2], BW * 2, BP, 11); }
      G.pad(C.paveRd, fr, u - 0.9, u + 0.9, -BP - 0.9, -9.5, 0.045);
      // the fence: brick piers with stone caps and dark iron panels, gate piers either side of the walk
      const piers = [-1.4, 1.4, -5.5, 5.5, -9.6, 9.6].map(du => u + du).filter(x => x > -2 && x < L + 2);
      for (const pu of piers) { const q = fr.P(pu, 0, -9.0); F.boxr(P('brick', '#8a3e30'), q[0], q[2], 0.55, 0.55, 0, 1.6, Math.atan2(fr.d[0], fr.d[2])); F.boxr(C.ls, q[0], q[2], 0.68, 0.68, 1.6, 1.72, Math.atan2(fr.d[0], fr.d[2])); G.col(q[0], q[2], 1, 0, 0.6, 0.6, 1.7); }
      for (const [a, b] of [[u - 5.5, u - 1.4], [u + 1.4, u + 5.5], [u - 9.6, u - 5.5], [u + 5.5, u + 9.6]]) {
        F.fbox(C.dark, fr, a + 0.3, b - 0.3, 1.3, 1.36, -9.03, -8.97); F.fbox(C.dark, fr, a + 0.3, b - 0.3, 0.12, 0.18, -9.03, -8.97);
        for (let x = a + 0.4; x < b - 0.3; x += 0.16) F.fq(C.dark, fr, x - 0.012, x + 0.012, 0.18, 1.3, -9.0);
        const q = fr.P((a + b) / 2, 0, -9.0); G.col(q[0], q[2], fr.d[0], fr.d[2], b - a, 0.15, 1.4);
      }
      for (const s of [-1, 1]) G.hedge(fr, u + s * 2.2, u + s * 8.5, [], { dep: -2.2, step: 1.4, h: 0.9 });
      G.sign(fr, u + 3.8, -10.8, ["ST. JOHN'S RECTORY"], { h: 0.9 });
    },
  });
  yield;
  // Sigma Delta Tau on Nevada: a Tudor house of tan rough stone, a steep front gable with a tall stone chimney beside
  // it, leaded casements in stone frames, slate roofs.
  G.house('w622465048', {
    doorAt: [443.5, 134], floors: 2, fh: 3.3, yb: 0.6, E: 7.3, wall: P('brick', '#9a7a5c'), win: { w: 1.2, h: 1.6, bay: 2.6, cols: 2, rows: 3, frame: P('stone', '#3d3a35'), trim: C.ls },
    roof: { type: 'rect', rects: [{ s: [0.67, 1], d: [0, 0.87], form: 'gable', ridge: 'across', pitch: 1.2 }, { s: [0, 0.67], d: [0.47, 1], form: 'gable', ridge: 'along', pitch: 0.95 }], p: C.slateDk },
    chim: [[0.655, 0.55, 1.2, 0.9, 13.6]], chimP: P('brick', '#8c6d50'), stoop: { p: C.ls },
    after: (ctx) => G.text(C.dark, ctx.front.fr, 'SIGMA DELTA TAU', ctx.du, 3.25, 0.28, 0.28, -0.06, 0.13),
    trees: [[0.1, -8, 9, 'maple'], [0.9, -7, 7, 'orn']],
  });
  yield;
}
