// Campus buildings, central and east (round 9): the 29 halls in this part of campus that were still procedural
// boxes, each fitted to its OSM outline and dressed from street photos (Google Street View, the university's own
// pages) and the satellite view:
//  - University YMCA on Wright Street (1907): Tudor Revival red brick with limestone bands, stone-mullioned window
//    groups, a gabled entrance bay with a Tudor-arched limestone doorway, a gabled south pavilion, a grey slate roof
//    with shed dormers and a tall chimney; a paved forecourt with benches, planters and a name sign before the lawn.
//  - Spurlock Museum (2002): a pinwheel of four steep-gabled red brick pavilions (standing-seam roofs, limestone base
//    and eave bands, tall slot windows) round a glass and steel atrium with a skylight; the glass entrance with its
//    canopy and a limestone name wall in a paved court; gardens.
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
//  - Speech and Hearing, Harding Band, Child Development, Admissions and Records, LER, Chez Veterans Center, Irwin
//    Doctoral Study Hall, Nuclear Radiation and Optical Physics labs and the unnamed university buildings: post-war
//    campus modern in brick with precast bands, ribbon or punched windows, canopied entrances and rooftop plant.
// Every hall gets its entrance steps, an entry walk out to the nearest path, foundation planting and a few trees
// (all placed only where the map has no street, path, wall or tree). The map footprints keep their collision.
import { makeFacadeKit } from './facade-kit.js';
import { makeParts } from './campus-fill-east-parts.js';

export const meta = {
  name: 'Campus buildings, central and east (round 9)',
  osm: [
    'r10267841', 'w507664136', 'w175637436', 'w142439018', 'w175628230', 'w229945850', 'w138183446', 'w225864307',
    'w1370732651', 'w175637438', 'w1374253572', 'w138484186', 'w175628220', 'w175628223', 'w562607689', 'w623506584',
    'w137918177', 'w175637443', 'w899247176', 'w138183408', 'w52158246', 'w622465048', 'w207772316', 'w138183424',
    'w562609204', 'w628934113', 'w175621681', 'w137475332', 'w175621685', 'w137475336',
  ],
};

export function build(kit) {
  const F = makeFacadeKit(kit);
  const G = makeParts(F, kit);
  const C = G.C;
  const jobs = [ymca, spurlock, buseyEvans, campusCenter, music, swanlund, georgians, greeks, moderns];
  const cnt = () => { let n = 0; for (const B of Object.values(F.BK)) { for (const T of B.t.values()) n += T.length / 9; for (const g of B.g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; } return n; };
  const dbg = {}; let last = 0;
  for (const j of jobs) {
    try { j(F, G, C, kit); } catch (e) { console.error('campus-fill-east:', j.name, e); }
    const n = cnt(); dbg[j.name] = Math.round(n - last); last = n;
  }
  if (typeof window !== 'undefined' && /[?&]debug/.test(window.location.search)) window.__feStats = dbg;
  return { object: F.finish() };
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
function spurlock(F, G, C, kit) {
  const id = 'w175637436', fp = kit.footprint(id); if (!fp) return;
  F.site(fp.cx, fp.cz, F.phiOf(id));
  const { P } = F;
  const BR = P('brick', '#8f4330'), LS = P('stone', '#ddd3bd'), SEAM = P('roof', '#5f666b'), MT = P('stone', '#3d4246');
  const E = 6.4, CT = 12.4;
  const ring = F.wind(F.fp(id));
  const core = [[-3.4, -16.0], [17.5, -16.0], [17.5, -12.7], [9.7, -12.7], [9.7, 8.6], [1.65, 8.6], [1.65, 9.65], [-3.4, 9.65], [-3.4, -3.6]];
  // the pavilions and which gable ends face out (get the tall window)
  const wings = [
    { x0: -7.3, x1: 17.5, z0: -29.7, z1: -16.0, axis: 'x', out: [-1, 1] },
    { x0: 9.7, x1: 24.0, z0: -12.7, z1: 14.7, axis: 'z', out: [1] },
    { x0: -17.8, x1: 1.6, z0: 9.65, z1: 29.0, axis: 'z', out: [1] },
    { x0: -24.4, x1: -3.4, z0: -3.6, z1: 9.65, axis: 'x', out: [-1] },
  ];
  const isGlass = (a, b) => { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; return (Math.abs(mx + 3.4) < 0.2 && mz < -3.6 && mz > -16) || (Math.abs(mz - 8.6) < 0.2 && mx > 1.6 && mx < 9.8); };
  let entry = null;
  F.ringWalls(ring, (fr, i, a, b) => {
    const L = fr.L;
    if (isGlass(a, b)) {
      G.curtain(fr, 0, L, 0, CT, { mw: 1.6, mh: 3.1, mull: MT });
      if (Math.abs((a[1] + b[1]) / 2 - 8.6) < 0.2) entry = fr;
      return;
    }
    // brick: tall slot windows in limestone frames, a limestone base and eave band
    const holes = [];
    if (L > 9) { const n = Math.max(1, Math.round(L / 6.5)); for (let k = 0; k < n; k++) { const u = L * (k + 0.5) / n; F.win(holes, fr, u, 1.0, 5.3, 0.85, { trim: LS, frameP: MT, sashOpt: { cols: 1, rows: 3, t: 0.06, meet: false }, sillD: 0.1 }); } }
    F.wall(BR, fr, 0, L, 0, E, holes);
    F.fbox(LS, fr, -0.06, L + 0.06, 0, 0.85, -0.08, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, E - 0.45, E, -0.08, 0.02);
  });
  // the atrium: glass clerestory above the pavilion roofs, a flat roof with a pyramid skylight
  F.ringWalls(core, (fr, i, a, b) => { if (isGlass(a, b)) return; G.curtain(fr, 0, fr.L, E - 0.3, CT, { mw: 1.6, mh: 3.0, mull: MT, dep: 0.08 }); });
  F.flatRoof(core, CT, CT + 0.55, { roofP: P('roof', '#7a7c7c'), copeP: MT, wallP: MT });
  F.roof(F.GL, 0.0, 6.5, -9.5, 3.5, CT + 0.55, { pitch: 0.55, ov: 0.1, type: 'hip', soffit: false });
  F.box(MT, -0.1, 6.6, CT + 0.45, CT + 0.62, -9.6, 3.6);
  // the pavilions: steep standing-seam gables with limestone copings and a tall window in each outer gable
  for (const w of wings) {
    const r = F.roof(SEAM, w.x0, w.x1, w.z0, w.z1, E, { pitch: 0.82, ov: 0.35, type: 'gable', axis: w.axis, gableP: BR, soffit: LS });
    const ends = w.axis === 'x' ? [[w.x0, -1], [w.x1, 1]] : [[w.z0, -1], [w.z1, 1]];
    for (const [s, sd] of ends) {
      const half = r.half - r.ov;
      if (!w.out.includes(sd)) continue;
      // standing seams over the gable (a raised rib along the ridge) and the window
      const fr = w.axis === 'x' ? (sd > 0 ? F.frame(s, w.z1, 1, 0) : F.frame(s, w.z0, -1, 0)) : (sd > 0 ? F.frame(w.x0, s, 0, 1) : F.frame(w.x1, s, 0, -1));
      const L = w.axis === 'x' ? w.z1 - w.z0 : w.x1 - w.x0, uc = L / 2;
      for (const k of [-1, 1]) F.beam(LS, fr.P(uc + k * (half + 0.35), r.yE + 0.1, -0.1), fr.P(uc, r.yR + 0.08, -0.1), 0.4, 0.3, fr.n);
      F.fq(F.GL, fr, uc - 0.75, uc + 0.75, E + 0.4, r.yR - 2.4, -0.02);
      for (const du of [-0.85, 0, 0.85]) F.fbox(LS, fr, uc + du - 0.1, uc + du + 0.1, E + 0.3, r.yR - 2.3, -0.1, 0.02);
      F.fbox(LS, fr, uc - 0.95, uc + 0.95, r.yR - 2.4, r.yR - 2.2, -0.1, 0.02);
    }
    // ridge rib
    if (w.axis === 'x') F.box(SEAM, w.x0 - 0.35, w.x1 + 0.35, r.yR - 0.05, r.yR + 0.12, r.tc - 0.12, r.tc + 0.12);
    else F.box(SEAM, r.tc - 0.12, r.tc + 0.12, r.yR - 0.05, r.yR + 0.12, w.z0 - 0.35, w.z1 + 0.35);
  }
  // the entrance: glass doors under a steel canopy, a paved court, a limestone name wall and gardens
  if (entry) {
    const fr = entry, L = fr.L, uc = L / 2;
    F.fq(MT, fr, uc - 1.6, uc + 1.6, 0, 2.9, -0.02);
    F.fq(F.GL, fr, uc - 1.45, uc - 0.05, 0.05, 2.75, -0.04); F.fq(F.GL, fr, uc + 0.05, uc + 1.45, 0.05, 2.75, -0.04);
    F.fbox(MT, fr, uc - 3.2, uc + 3.2, 3.3, 3.55, -3.0, 0.02);
    for (const s of [-1, 1]) F.cyl(MT, 0.09, 0.09, 3.3, ...(() => { const p = fr.P(uc + s * 2.9, 0, -2.8); return [p[0], 0, p[2]]; })(), 8);
    for (const s of [-1, 1]) { const p = fr.P(uc + s * 2.9, 0, -2.8); const [wx, wz] = F.W(p[0], p[2]); kit.collideCircle(wx, wz, 0.15, 3.3); }
    G.pad(C.pave, fr, -0.2, L + 0.2, 0, -6.0, 0.045);
    for (let d = -1.2; d > -6; d -= 1.2) G.pad(C.paveDk, fr, -0.2, L + 0.2, d - 0.06, d + 0.06, 0.047);
    G.walk(fr, uc, 3.2, -6.0, 18);
    G.sign(fr, uc + 6.5, -7.5, ['SPURLOCK', 'MUSEUM'], { w: 2.8, h: 1.3 });
    for (const [u, d] of [[-3, -8.5], [L + 3.5, -9.5], [-6, -4]]) { const q = fr.P(u, 0, d); G.tree(q[0], q[2], 5.5, 'orn', { wall: 2.2, gap: 4 }); }
  }
  // gardens round the pavilions: planting beds along the walls and specimen trees
  F.ringWalls(ring, (fr, i, a, b) => { if (isGlass(a, b) || fr.L < 8) return; G.hedge(fr, 1.0, fr.L - 1.0, [], { step: 2.1, h: 0.8, t: G.BOXW }); });
  for (const [x, z, h, k] of [[-32, 2, 10, 'oak'], [32, 2, 10, 'maple'], [-24, 36, 9, 'maple'], [10, 37, 7, 'orn'], [28, -24, 9, 'maple'], [-14, -36, 9, 'oak'], [26, 22, 7, 'orn'], [-30, -12, 7, 'conifer']]) G.tree(x, z, h, k);
}

// ================================================================================== Busey and Evans Halls
function buseyEvans(F, G, C, kit) {
  const { P } = F;
  const BR = P('brick', '#8e3f2f'), WT = P('stone', '#f2f0ea'), WTd = P('stone', '#dcd9d0');
  const yb = 0.9, E = 13.2;
  const rows = storeys(yb, 4, 3.05, 1.95, 1.25, { trim: WT, frameP: WT, sashOpt: { cols: 2, rows: 3 }, sill: false, ledge: { p: WT }, cap: { p: WT, h: 0.22 } });
  rows[0] = { ...rows[0], y1: rows[0].y0 + 1.6, o: { trim: WT, frameP: WT, sashOpt: { cols: 2, rows: 4, meet: false }, arch: true, sill: false, ledge: { p: WT } } };   // round-headed ground floor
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
  hall('w175628223', [0, -16.3], [0, -4.4]);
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
    doors: [{ at: [-2.9, 29.6], w: 3.6, h: 3.0, style: 'canopy', dp: 2.6, name: 'MUSIC BUILDING', canP: CO }],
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
    if (d) { G.pad(C.pave, d.e.fr, d.u - 7, d.u + 7, -0.3, -6.5, 0.045); for (const s of [-1, 1]) { const q = d.e.fr.P(d.u + s * 5.5, 0, -4.5); G.planter(q[0], q[2], 1.5, 0.5); const b = d.e.fr.P(d.u + s * 3.2, 0, -5.6); G.bench(b[0], b[2], Math.atan2(d.e.fr.n[0], d.e.fr.n[2]) + Math.PI); } }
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
function georgians(F, G, C, kit) {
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
      doors: [{ at: o.front, w: 1.9, h: 2.8, style: 'georgian' }, ...(o.doors || [])],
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
  if (lv) { dormers(lv, 20, 4.6); chimneys(lv, [[-9, 0], [9, 0]]); const d = lv.doors[0]; if (d) G.portico(d.e.fr, d.u, 5.6, 2.2, 4, 0.9, 4.4, { name: 'LEVIS FACULTY CENTER', pediment: false, r: 0.22, nameH: 0.24 }); }
  // Coble Hall on Wright Street: L-shaped, hipped
  const cb = geo('w138183408', { front: [13.7, -2], floors: 3, yb: 0.8, E: 11.2, inset: 5.5, pitch: 0.6, wall: P('brick', '#8f4636'),
    trees: [[20, -16, 10, 'maple'], [20, 12, 10, 'oak']] });
  if (cb) { dormers(cb, 24, 4.8); chimneys(cb, [[6.5, -15], [6.5, 12]]); }
  // Turner Student Services on John Street: three storeys, flat roof behind a white cornice
  geo('w52158246', { front: [-2.0, 13.6], floors: 3, yb: 0.6, E: 11.4, roof: 'flat', wall: P('brick', '#93473a'), plant: [[-6, 6, 4, 3, 1.5]],
    trees: [[-14, 20, 9, 'maple'], [10, 20, 9, 'locust']] });
  // School of Information Sciences on Daniel Street
  const is = geo('w225864307', { front: [-23, -14.8], floors: 3, yb: 0.75, E: 11.8, inset: 4.6, pitch: 0.6, wall: P('brick', '#8c4232'),
    doors: [{ at: [18.8, -14.4], w: 1.9, h: 2.8, style: 'georgian', pediment: false }], trees: [[-34, -20, 10, 'maple'], [5, -22, 9, 'oak'], [32, 0, 9, 'maple']] });
  if (is) dormers(is, 26, 4.6);
  // International Studies Building on Fifth Street: a former house, hipped, its entrance in the west porch block
  const isb = geo('w899247176', { front: [-8.9, 0], floors: 3, yb: 0.8, E: 11.2, inset: 8, pitch: 0.6, wall: P('brick', '#95503b'),
    trees: [[-15, -12, 9, 'maple'], [-15, 14, 9, 'oak']] });
  if (isb) { dormers(isb, 28, 4.6); chimneys(isb, [[12, -11.5]]); }
  // the former Atmospheric Sciences Building on Gregory Street: two storeys
  geo('w207772316', { front: [15.9, 8.2], floors: 2, yb: 0.6, E: 8.0, roof: 'flat', wall: P('brick', '#87452f'), trees: [[-20, 0, 9, 'maple']] });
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
  house('w622465048', [9.8, 18.8], { name: 'SIGMA DELTA TAU', inset: 5.0, chim: [[-12, -8]], trees: [[18, 26, 9, 'maple'], [-6, 14, 7, 'orn']] });
  house('w628934113', [-6.2, 4.7], { name: 'ALPHA OMICRON PI', inset: 4.2, wall: P('brick', '#9a5340'), chim: [[8, -8]], trees: [[-14, 12, 9, 'maple'], [-22, -8, 8, 'orn']] });
  house('w175621681', [5.2, -9.1], { name: 'DELTA GAMMA', inset: 4.0, wall: P('brick', '#c2a07a'), slate: C.slate, chim: [[14, 5]], trees: [[-8, -16, 9, 'oak'], [16, -16, 8, 'orn']] });
  house('w175621685', [5.2, 0.9], { name: 'ALPHA DELTA PI', inset: 3.6, pw: 7.6, chim: [[-2, -15]], trees: [[12, -14, 8, 'maple'], [12, 12, 7, 'orn']] });
}

// ================================================================================== post-war campus modern
function moderns(F, G, C, kit) {
  const { P } = F;
  // brick with precast spandrel bands at each floor and long windows between brick piers
  const mod = (id, o) => {
    const yb = o.yb ?? 0.3, n = o.floors ?? 3, fh = o.fh ?? 3.9, bay = o.bay ?? 3.4;
    const E = o.E ?? yb + n * fh + 0.3;
    const wo = o.win || G.W.modern(o.cols ?? 2, 1, { trim: o.band || C.conc });
    const rows = storeys(yb, n, fh, o.wh ?? 1.9, o.ww ?? bay - 0.9, wo, o.sill ?? 1.0, o.first);
    const bands = [];
    if (o.bands !== false) for (let k = 1; k < n; k++) bands.push({ y0: yb + k * fh - 0.35, y1: yb + k * fh + 0.35, p: o.band || C.conc, out: 0.06 });
    return G.hall({
      id, E, yb, wall: o.wall || C.brickBr, rows, bay, margin: o.margin ?? 0.7,
      base: { h: yb + 0.25, p: o.band || C.conc, out: 0.03 }, bands,
      doors: [{ at: o.front, w: o.dw ?? 3.0, h: 2.8, style: 'canopy', dp: 2.0, name: o.name || null, canP: o.canP || C.metal }, ...(o.doors || [])],
      glass: o.glass, glassOpt: o.glassOpt,
      roof: { type: 'flat', par: o.par ?? 0.7, cope: o.cope || C.metal, wallP: o.wall || C.brickBr, plant: o.plant || [[0, 0, 4, 3, 1.6]] },
      after: (ctx) => { for (const t of o.trees || []) G.tree(...t); if (o.after) o.after(ctx); },
    });
  };
  mod('w229945850', { name: 'SPEECH AND HEARING SCIENCE', front: [17.0, 0], floors: 3, fh: 4.4, wall: P('brick', '#8a4836'), ww: 3.1, bay: 3.4, cols: 3, wh: 1.6, sill: 1.3, plant: [[-4, -6, 5, 4, 1.8], [6, 8, 3, 3, 1.4]],
    trees: [[24, -14, 10, 'maple'], [24, 14, 10, 'locust'], [-24, 0, 9, 'oak']] });
  mod('w138183446', { name: 'HARDING BAND BUILDING', front: [18.6, 0.1], floors: 3, fh: 4.0, wall: P('brick', '#91503a'), first: 2.6, ww: 1.3, bay: 2.4, cols: 1, wh: 2.3, sill: 0.8, bands: false,
    trees: [[25, -16, 10, 'maple'], [25, 16, 10, 'oak'], [-22, -20, 8, 'orn']] });
  mod('w175628230', { name: 'CHILD DEVELOPMENT LABORATORY', front: [-16.4, -14.0], floors: 3, fh: 4.6, wall: P('brick', '#8f4c37'), ww: 3.3, bay: 3.6, cols: 3, wh: 1.7, plant: [[-10, 0, 5, 3, 1.6]],
    trees: [[-30, -22, 9, 'maple'], [6, -24, 9, 'oak'], [-36, 10, 7, 'orn']] });
  mod('w175637438', { name: 'ADMISSIONS AND RECORDS', front: [0, -23.8], floors: 4, fh: 3.5, wall: P('brick', '#7f4a3a'), band: P('stone', '#d3cdc0'), ww: 2.6, bay: 3.2, cope: P('stone', '#d3cdc0'),
    plant: [[0, -6, 6, 4, 2.0], [0, 10, 4, 4, 1.4]], trees: [[-20, -30, 10, 'maple'], [20, -30, 10, 'maple'], [-20, 14, 9, 'oak']] });
  mod('w562607689', { name: 'LABOR AND EMPLOYMENT RELATIONS', front: [11.0, 10.6], floors: 3, fh: 4.3, wall: P('brick', '#8a4635'), ww: 2.3, bay: 3.2,
    trees: [[18, 18, 9, 'maple'], [-14, 12, 9, 'locust']] });
  mod('w623506584', { name: 'CHEZ VETERANS CENTER', front: [-1.8, 37.1], floors: 3, fh: 4.3, wall: P('brick', '#7c3f31'), ww: 2.4, bay: 3.3,
    glass: (e) => (e.fr.n[2] > 0.9 && e.L > 12 ? [e.L / 2 - 4.5, e.L / 2 + 4.5] : null), glassOpt: { mw: 1.5, mh: 4.3, mull: P('stone', '#33373a') },
    trees: [[-18, 30, 9, 'maple'], [14, 44, 8, 'orn']] });
  mod('w137918177', { name: 'NUCLEAR RADIATION LABORATORY', front: [34.6, 2.6], floors: 3, fh: 4.4, wall: P('brick', '#b08a63'), band: P('stone', '#cfc7b7'), ww: 1.8, bay: 3.0, cols: 2,
    plant: [[-8, 2, 5, 4, 2.2], [14, 0, 3, 3, 1.6]], trees: [[40, -10, 9, 'maple']] });
  mod('w562609204', { name: 'OPTICAL PHYSICS AND ENGINEERING', front: [0, -11.6], floors: 3, fh: 4.0, wall: P('brick', '#8d4a36'), ww: 1.6, bay: 2.8 });
  mod('w137475332', { name: 'IRWIN DOCTORAL STUDY HALL', front: [7.0, -11.1], floors: 2, fh: 4.4, wall: P('brick', '#93513b'), ww: 2.2, bay: 3.0, trees: [[20, 0, 9, 'maple']] });
  // the long unnamed brick lab north of Daniels Hall
  mod('w142439018', { front: [-6.7, -12.8], floors: 4, fh: 3.75, wall: P('brick', '#8b4a38'), ww: 2.4, bay: 3.2, plant: [[-30, -3, 5, 4, 2.0], [0, -3, 5, 4, 2.0], [22, -4, 3, 3, 1.4]],
    doors: [{ at: [35.4, -3.9], w: 2.0, h: 2.7, style: 'plain' }], trees: [[-56, -2, 10, 'maple'], [44, 14, 9, 'oak']] });
  // a one-storey brick pavilion with a hipped roof
  G.hall({ id: 'w137475336', E: 4.4, yb: 0.3, wall: P('brick', '#8f4a37'), bay: 3.2, rows: [{ y0: 1.2, y1: 3.1, w: 1.5, o: G.W.sash(2, 2) }],
    base: { h: 0.45, p: C.ls }, cornice: { y0: 4.05, y1: 4.4, p: C.white, out: 0.2 }, doors: [{ at: [0, 10.9], w: 1.6, h: 2.5, style: 'plain' }],
    roof: { type: 'hip', pitch: 0.5, inset: 5.3, ov: 0.5, p: C.slate, soffit: C.white } });
}
