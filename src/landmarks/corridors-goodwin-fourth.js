// Goodwin Avenue (Urbana) and Fourth Street (Champaign) corridors (round 12): the buildings earlier street rounds left
// as procedural boxes, each fitted to its OSM outline and dressed from Google Street View (May 2026 / Aug 2019; notes
// and photos in scratchpad r12/gf/refs). Streets, walks, lamps, street trees, kerb parking, bus stops, hydrants and
// meters were already there (ground.js, lamps.js, streetlife.js and the earlier street modules), so this adds:
//  - Urbana, north of Springfield between Goodwin and Gregory Street: the 1970s walk-ups of Clark, Main, Stoughton and
//    Springfield (1003 W Clark in ochre siding over a stone base under a low hip with cedar balconies, 1001 W Clark in
//    white brick with grey stair bays, 1009 W Main brick with a recessed siding bay of stacked cedar balconies, 1006 W
//    Stoughton's brick gable end and side stair, 1106 W Stoughton's cream panel bays and gabled porch, 1003 W
//    Stoughton's pale siding and twin gabled window towers, the new 1011 W Stoughton townhouses in white panel and dark
//    and red brick, the Springfield trio: a sage two-storey with steel galleries, a brick gable, a grey painted box);
//    the houses on North Gregory and Stoughton (the blue-grey foursquare with brick porch piers, the dark shingled
//    foursquare with its sun porch, the beige bungalow with red shutters, the cream bungalow, the white colonial with
//    green shutters), their garages;
//  - the two rusty Quonset huts of Plant Services storage by Boneyard Creek, the brick service building on College
//    Court, 1105 W Oregon's orange brick walk-up, the brick carriage house behind the Nevada Street houses;
//  - Champaign, on and off Fourth Street: the Clark Street walk-ups (the narrow blue-and-tan infill, the beige gable,
//    the white porch house, the twin brick-gabled 303 / 305 with cedar galleries), the White Street "black and blue"
//    rentals (black-painted brick, navy siding with white balcony boxes, brick with stacked white balconies), the Third
//    Street and Healey Street houses (blue-grey and grey front gables, the white foursquare on brick porch piers), 601
//    S Fourth's three stacked porches, the mansard carport block, the Sakayana storefront on Green, 311 E John's buff
//    brick, 903 S Fourth's 1920s brick and limestone apartments, 1010 S Third's stone Tudor, 1107 S Euclid's sandstone
//    block under its floating roof slab; the corner lot at Fourth and Stoughton is lawn now (the houses are gone, so
//    their footprints lose their collision);
//  - striped lots behind the apartments with wheel stops and parked cars, dumpsters, board and picket fences.
// Draw calls: brick, stone, glass, roof (facade kit) = 4 per 240 m cell; the lot cars (a lighter build of car-kit's
// bodies, ~335 triangles each) are baked into the stone bucket, so they cost no calls of their own.
import { makeFacadeKit } from './facade-kit.js';
import { makeParts } from './corridors-goodwin-fourth-parts.js';

const IDS = [
  // Urbana (Goodwin box)
  'w556894861', 'w556894863', 'w556890519', 'w556890512', 'w556890522', 'w556890520', 'w556890521', 'w245487812', 'w557571005',
  'w557571009', 'w556894869', 'w556874147', 'w556894866', 'w556860489', 'w556894868', 'w556874142', 'w556874143', 'w556874144',
  'w1314950067', 'w1318799337', 'w1318799336', 'w175621690', 'w642760859', 'w560843198',
  // Champaign (Fourth box)
  'w546353375', 'w521304740', 'w521304739', 'w546353383', 'w546353381', 'w513425586', 'w513425587', 'w513425588', 'w513425591',
  'w245487831', 'w245375021', 'w513425590', 'w513425589', 'w245487834', 'w520407399', 'w520407398', 'w513183613', 'w513183612',
  'w513183611', 'w523946037', 'w523946031', 'w523946032', 'w523946033', 'w523946034', 'w523946038', 'w908837197', 'w523946035',
  'w908837196', 'w910047733', 'w910047732', 'w556871042', 'w562917816', 'w899342495', 'w899342482', 'w245487817',
];
export const meta = { name: 'Goodwin Avenue and Fourth Street corridors', osm: IDS, detail: true };

export function* build(kit) {
  const F = makeFacadeKit(kit);
  yield;
  const G = yield* makeParts(F, kit);
  yield;
  const C = G.C, P = F.P;
  const K = {
    ochre: P('stone', '#c7a465'), ochreLap: P('stone', '#a98a50'), stack: P('brick', '#7d6f62'), fasciaBr: P('stone', '#4a3828'),
    cedar: P('stone', '#9a6a42'), cedarDk: P('stone', '#6e4a2e'),
    whiteBr: P('brick', '#e4e0d8'), greyBay: P('stone', '#7a7f85'),
    blueGrey: P('stone', '#8797a3'), blueGreyLap: P('stone', '#6f7d88'), shingleBrn: P('stone', '#3d3431'), shingleLap: P('stone', '#2c2523'),
    beige: P('stone', '#d8ccb0'), beigeLap: P('stone', '#bcae90'), cream: P('stone', '#e6dcc0'), creamLap: P('stone', '#cdbf9f'),
    paleGrey: P('stone', '#c8cbc8'), paleGreyLap: P('stone', '#aeb2b0'), sage: P('stone', '#9a9f8a'), sageLap: P('stone', '#80856f'),
    greyBlue: P('stone', '#8e99a5'), panelW: P('stone', '#ecebe6'), brickDk: P('brick', '#4b3d37'), brickRed: P('brick', '#93412f'),
    black: P('stone', '#26282b'), blackBr: P('brick', '#2c2e31'), navy: P('stone', '#2f3a4e'), navyLap: P('stone', '#232c3c'),
    rust: P('roof', '#8a4a30'), rust2: P('roof', '#9b5838'), buff: P('brick', '#c9a879'), sandst: P('brick', '#c6a46c'),
    brick20s: P('brick', '#7a3d2e'), ashlar: P('brick', '#8f8a82'), brownBr: P('brick', '#523329'), brownDk: P('brick', '#47302a'), yellow: P('stone', '#e2d39a'), yellowLap: P('stone', '#c8b878'),
    green: P('stone', '#2f4a3a'), redSh: P('stone', '#8e2f2a'), stucco: P('stone', '#d9c9a6'), mansard: P('roof', '#4a3a30'),
    brownSid: P('stone', '#6a4a36'), white: P('stone', '#f2f1ec'), tanBrick: P('brick', '#b8916a'),
  };
  const cars = [];
  const ctx = { F, G, C, K, kit, cars, P };
  // G.block with the street front given as a world direction (fd 'n' | 's' | 'e' | 'w')
  ctx.blk = (spec) => {
    if (spec.fd) {
      const fp = kit.footprint(spec.id); if (!fp) return null;
      F.site(fp.cx, fp.cz, spec.phi ?? F.phiOf(spec.id));
      const e = G.faceEdge(G.edges(F.wind(F.fp(spec.id))), spec.fd);
      if (e) spec = { ...spec, frontEdge: e.i };
    }
    return G.block(spec);
  };
  const run = (name, fn) => { try { fn(ctx); } catch (e) { console.error('corridors-goodwin-fourth:', name, e); } };
  yield;
  for (const [name, fn] of Object.entries(BUILD)) { run(name, fn); yield; }
  // (the lots and their cars pause as they go: generators, delegated to here)
  try { const st = yield* lots(ctx); if (typeof window !== 'undefined' && st) window.__gfLots = st; } catch (e) { console.error('corridors-goodwin-fourth:', 'lots', e); }
  yield;
  try { yield* G.bakeCars(cars, undefined, 57); } catch (e) { console.error('corridors-goodwin-fourth:', 'cars', e); }
  yield;
  const group = yield* F.finishSteps();
  return { object: group };
}

// window presets
const W3 = (C, o = {}) => ({ w: 1.25, h: 1.35, s: 0.95, bay: 3.2, frame: C.white, mull: true, sill: C.lsd, ...o });

// ====================================================================================== the buildings
const BUILD = {
  // ================================================================ Urbana: Clark, Main, Stoughton, Springfield
  // 1003 W Clark: ochre siding over a stacked-stone ground floor, low hip with a deep brown fascia, cedar balconies
  clark1003({ C, K, blk, G, F }) {
    blk({
      id: 'w556894861', fd: 'n', n: 3, fh: 2.85, yb: 0.35, wall: K.stack, upper: { y: 1.5, p: K.ochre }, win: W3(C, { frame: C.white }),
      roof: { type: 'hip', pitch: 0.3, ov: 0.8, p: C.shingleBr, fascia: K.fasciaBr, soffit: K.fasciaBr },
      balc: { every: 2, off: 1, edges: 'fn', fn: (e, x) => e !== x.front && e.L > 12, p: K.cedar, rail: K.cedarDk, glass: true, d: 1.4, from: 0 },
      door: { style: 'plain' },
      after: (x) => { for (const e of x.edges) if (e.L > 3 && e.fr) G.laps(e.fr, 0, e.L, 1.6, x.E - 0.2, K.ochreLap, 0.34); },
    });
  },
  // 1001 W Clark: white-painted brick, grey recessed stair bays, flat roof with a little centre gable
  clark1001({ C, K, blk, G, F }) {
    blk({
      id: 'w556894863', fd: 'n', n: 3, fh: 2.85, yb: 0.35, wall: K.whiteBr, win: W3(C, { frame: C.white, w: 1.15 }),
      accent: { every: 3, off: 1, p: K.greyBay, y0: 0.4, top: 0.4 }, roof: { type: 'flat', par: 0.5, cope: C.white },
      balc: { every: 2, edges: 'fn', fn: (e, x) => e !== x.front && e.L > 14, p: C.conc, rail: C.dark, glass: true, d: 1.2 },
      door: { style: 'canopy' }, canopyP: C.white,
      after: (x) => { const fr = x.front.fr, L = x.front.L, E = x.E; F.fpoly(C.white, fr, [[L / 2 - 2.4, E + 0.5], [L / 2 + 2.4, E + 0.5], [L / 2, E + 1.9]], -0.03); F.fbox(C.white, fr, L / 2 - 2.5, L / 2 + 2.5, E + 0.4, E + 0.55, -0.12, 0.3); },
    });
  },
  // 1009 W Main: brick, a recessed centre bay of beige siding with two stacks of cedar balconies, flat roof and fascia
  main1009({ C, K, blk, G, F }) {
    blk({
      id: 'w556890512', fd: 'n', n: 3, fh: 2.85, yb: 0.35, wall: C.brickBr, win: W3(C, { frame: C.white, w: 1.2 }),
      roof: { type: 'fascia', p: C.memb, cope: K.beige }, door: { style: 'plain' },
      after: (x) => {
        const fr = x.front.fr, L = x.front.L, a = L * 0.3, b = L * 0.7;
        F.fq(K.beige, fr, a, b, 0.4, x.E - 0.5, -0.006); G.laps(fr, a, b, 0.4, x.E - 0.6, K.beigeLap, 0.32, -0.004);   // wall, siding, laps and window frames 6-8 mm apart (they were 4)
        for (const f of [1, 2]) { const y = 0.35 + 2.85 * f; for (const [u0, u1] of [[a + 0.2, L / 2 - 0.5], [L / 2 + 0.5, b - 0.2]]) { F.fbox(K.cedar, fr, u0, u1, y - 0.15, y, -1.3, 0); F.fbox(K.cedarDk, fr, u0, u1, y + 0.95, y + 1.02, -1.3, -1.24); for (let u = u0 + 0.1; u < u1; u += 0.13) F.fbox(K.cedarDk, fr, u - 0.015, u + 0.015, y, y + 0.95, -1.29, -1.26); for (const uu of [u0 + 0.05, u1 - 0.05]) F.fbox(K.cedarDk, fr, uu - 0.06, uu + 0.06, 0, y, -1.3, -1.18); } }
      },
    });
  },
  // 1006 W Stoughton: brick walk-up, its gable end to the street, a wood stair up the east side
  stough1006({ C, K, blk, G, F }) {
    blk({
      id: 'w245487812', fd: 's', n: 3, fh: 2.8, yb: 0.3, wall: K.brownDk, win: W3(C, { frame: C.white, w: 1.0, h: 1.2 }),
      roof: { type: 'gable', axis: 'front', pitch: 0.42, ov: 0.35, p: C.shingle }, door: { style: 'plain', u: 3.2 },
      after: (x) => { const e = G.faceEdge(x.edges, 'e'); if (e) G.gallery(e.fr, e.L * 0.42, e.L * 0.62, [3.1, 5.9], { deck: K.cedar, rail: K.cedarDk, post: K.cedar }); },
    });
  },
  // 1106 W Stoughton: brick with cream panel bays, a small gabled entry porch
  stough1106({ C, K, blk, G, F }) {
    blk({
      id: 'w557571005', fd: 's', n: 3, fh: 2.8, yb: 0.4, wall: C.brickOr, win: W3(C, { frame: C.white, w: 1.3 }),
      accent: { every: 2, off: 0, p: K.cream, y0: 0.4, top: 0.3 }, roof: { type: 'flat', par: 0.45, cope: C.lsd },
      door: { style: 'gable' }, roofP: C.shingle,
    });
  },
  // 1108 W Stoughton: white colonial, dark green shutters, pedimented door, side-gabled
  stough1108({ C, K, G }) {
    G.houseR({ id: 'w557571009', fd: 's', E: 5.7, yb: 0.6, wall: K.white, laps: K.paleGreyLap, shut: K.green, trim: C.white, pediment: true,
      roof: { type: 'gable', axis: 'side', pitch: 0.6, p: C.slateDk }, chimney: [0.15, 'right'], chimP: C.brickRd,
      rows: [{ y0: 1.5, y1: 2.9, w: 0.95 }, { y0: 3.9, y1: 5.1, w: 0.9 }] });
  },
  // 1001 W Stoughton: cream bungalow, dark shutters, low side gable
  stough1001({ C, K, G }) {
    G.houseR({ id: 'w556894869', fd: 'n', E: 3.3, yb: 0.55, wall: K.cream, laps: K.creamLap, shut: K.shingleBrn, trim: C.white,
      roof: { type: 'gable', axis: 'side', pitch: 0.55, p: C.shingle }, rows: [{ y0: 1.35, y1: 2.65, w: 0.95 }], attic: false,
      porch: { u0: 0.3, u1: 0.62, dp: 1.6, h: 2.85, roof: 'shed', cols: 2 } });
  },
  // 1003 W Stoughton: pale grey siding, two gabled window towers on the front, white trim
  stough1003({ C, K, blk, G, F }) {
    blk({
      id: 'w556874147', fd: 'n', n: 3, fh: 2.8, yb: 0.5, wall: K.paleGrey, base: { p: C.concDk, h: 0.5 }, win: W3(C, { frame: C.white, w: 1.1 }),
      roof: { type: 'flat', par: 0.4, cope: C.white }, door: { style: 'plain', u: 2.0 },
      after: (x) => {
        const fr = x.front.fr, L = x.front.L, E = x.E;
        for (const u of [L * 0.4, L * 0.72]) {
          const w = 2.6, d = 0.7;
          const q0 = fr.P(u - w / 2, 0, -d), bf = F.frame(q0[0], q0[2], fr.n[0], fr.n[2]);
          F.wall(K.paleGrey, bf, 0, w, 0, E + 0.3);
          for (let f = 0; f < 3; f++) { const y = 0.5 + 2.8 * f + 0.6; G.fw(bf, w / 2 - 0.55, y, y + 1.6, 0.8, { frame: C.white, mull: true }); G.fw(bf, w / 2 + 0.55, y, y + 1.6, 0.8, { frame: C.white, mull: true }); }
          for (const sd of [0, 1]) { const q = fr.P(u + (sd ? w / 2 : -w / 2), 0, sd ? -d : 0), g = F.frame(q[0], q[2], sd ? fr.d[0] : -fr.d[0], sd ? fr.d[2] : -fr.d[2]); F.wall(K.paleGrey, g, 0, d, 0, E + 0.3); }
          F.fpoly(C.white, bf, [[-0.1, E + 0.3], [w + 0.1, E + 0.3], [w / 2, E + 1.3]], -0.02);
          F.quad(C.shingle, fr.P(u - w / 2 - 0.2, E + 0.25, -d - 0.2), fr.P(u - w / 2 - 0.2, E + 0.25, 0.5), fr.P(u, E + 1.35, 0.5), fr.P(u, E + 1.35, -d - 0.2), [-fr.d[0], 1, -fr.d[2]]);
          F.quad(C.shingle, fr.P(u + w / 2 + 0.2, E + 0.25, 0.5), fr.P(u + w / 2 + 0.2, E + 0.25, -d - 0.2), fr.P(u, E + 1.35, -d - 0.2), fr.P(u, E + 1.35, 0.5), [fr.d[0], 1, fr.d[2]]);
          G.fcol(fr, u - w / 2, u + w / 2, -d, 0, E);
        }
        F.letters(C.dark, fr, '1003', L * 0.72, E - 1.4, 0.45, 0.42, -0.72);
      },
    });
  },
  // 1011 W Stoughton: new townhouses: white panel bays between dark brick, red brick ends, recessed entries
  stough1011({ C, K, blk, G, F }) {
    blk({
      id: 'w556894866', fd: 'n', n: 3, fh: 3.1, yb: 0.3, wall: K.panelW, win: { w: 1.5, h: 1.6, s: 0.8, bay: 3.4, frame: C.dark, mull: true },
      accent: { every: 2, off: 1, p: K.brickDk, y0: 0, top: 0 }, roof: { type: 'flat', par: 0.6, cope: C.dark, wallP: K.panelW },
      wallOf: (e) => (e.L < 8 ? K.brickRed : K.panelW), door: { style: 'canopy' }, canopyP: C.dark,
    });
  },
  // 1109 W Stoughton: two-storey brick with a gable roof, parking beside it
  stough1109({ C, K, blk }) {
    blk({ id: 'w556860489', fd: 'n', n: 2, fh: 2.8, yb: 0.3, wall: C.brickDk, win: W3(C, { frame: C.white, w: 1.1, h: 1.2 }),
      roof: { type: 'hip', pitch: 0.45, ov: 0.4, p: C.shingle }, door: { style: 'plain' } });
  },
  // the Springfield trio: 1006 sage siding with steel stair and galleries, 1004 brick gable end, 1002 grey-blue painted box
  spring1006({ C, K, blk, G }) {
    blk({ id: 'w556874142', fd: 's', n: 2, fh: 2.8, yb: 0.3, wall: K.sage, win: W3(C, { frame: C.white, w: 1.2 }),
      roof: { type: 'gable', axis: 'side', pitch: 0.35, ov: 0.45, p: C.shingle }, door: false,
      after: (x) => { G.laps(x.front.fr, 0, x.front.L, 0.4, x.E - 0.2, K.sageLap); const e = G.faceEdge(x.edges, 'w') || x.front; G.gallery(e.fr, 1.2, e.L - 1.0, [3.1], { deck: C.conc, rail: C.dark, post: C.metal }); G.gallery(x.front.fr, 1.4, x.front.L - 1.4, [3.1], { deck: C.conc, rail: C.dark, post: C.metal, stairs: false, dp: 1.2, mid: true }); } });
  },
  spring1004({ C, K, blk }) {
    blk({ id: 'w556874143', fd: 's', n: 3, fh: 2.8, yb: 0.35, wall: K.brownBr, win: W3(C, { frame: C.white, w: 1.0, h: 1.2 }),
      roof: { type: 'gable', axis: 'front', pitch: 0.55, ov: 0.35, p: C.shingle }, door: { style: 'plain' } });
  },
  spring1002({ C, K, blk }) {
    blk({ id: 'w556874144', fd: 's', n: 3, fh: 2.8, yb: 0.4, wall: K.greyBlue, win: W3(C, { frame: C.white, w: 0.95, h: 1.2 }),
      roof: { type: 'flat', par: 0.35, cope: C.white }, door: { style: 'plain' } });
  },

  // ================================================================ Urbana: North Gregory Street houses
  // 207 N Gregory: blue-grey clapboard foursquare, hip roof, a full front porch on brick piers with white columns
  greg207({ C, K, G }) {
    G.houseR({ id: 'w556890519', fd: 'e', E: 6.0, yb: 0.7, wall: K.blueGrey, laps: K.blueGreyLap, trim: C.white,
      roof: { type: 'hip', pitch: 0.5, p: C.shingle, ov: 0.6 }, dormers: 1, chimney: [0.7, 'left'],
      rows: [{ y0: 1.6, y1: 3.0, w: 1.0 }, { y0: 4.1, y1: 5.4, w: 0.95 }],
      porch: { u0: 0.03, u1: 0.97, dp: 2.6, h: 3.4, piers: C.brickRd, cols: 3, roof: 'hip', deckP: C.brickRd } });
  },
  // 205 N Gregory: dark-stained shingle foursquare, enclosed sun porch across the front, hip roof, chimney
  greg205({ C, K, G }) {
    G.houseR({ id: 'w556890520', fd: 'e', E: 5.9, yb: 0.6, wall: K.shingleBrn, laps: K.shingleLap, trim: C.cream, sill: C.cream,
      roof: { type: 'hip', pitch: 0.5, p: C.slate, ov: 0.55 }, dormers: 1, chimney: [0.25, 'left'], chimP: C.brickBr,
      rows: [{ y0: 1.5, y1: 2.9, w: 0.95 }, { y0: 4.0, y1: 5.2, w: 1.0 }],
      porch: { u0: 0.04, u1: 0.96, dp: 2.4, h: 3.0, enclosed: true, wallP: K.shingleBrn, trim: C.cream, roof: 'flat', cols: 4, su: 0.62 }, door: { u: 0.62 } });
  },
  greg205garage({ C, K, G }) { G.garage({ id: 'w556890521', fd: 'e', wall: K.paleGrey, laps: K.paleGreyLap }); },
  greg207garage({ C, K, G }) { G.garage({ id: 'w556890522', fd: 'e', wall: C.sidW, laps: K.paleGreyLap }); },
  // 105 N Gregory: beige vinyl bungalow, front gable, red shutters, a small stoop porch
  greg105({ C, K, G }) {
    G.houseR({ id: 'w556894868', fd: 'e', E: 3.2, yb: 0.6, wall: K.beige, laps: K.beigeLap, shut: K.redSh, trim: C.white,
      roof: { type: 'gable', axis: 'side', pitch: 0.5, p: C.shingle }, rows: [{ y0: 1.4, y1: 2.6, w: 1.0, pair: false }], door: { u: 0.3 },
      cross: { u0: 0.5, u1: 0.95, pitch: 0.75, back: 4 }, porch: { u0: 0.12, u1: 0.46, dp: 1.5, h: 3.0, cols: 2, roof: 'shed' } });
  },

  // ================================================================ Urbana: south of Springfield
  // the two Quonset huts north of Boneyard Creek (Plant Services storage)
  quonsetE({ C, K, G }) { G.quonset({ id: 'w1318799337', p: K.rust, p2: K.rust2, endP: C.concDk }); },
  quonsetW({ C, K, G }) { G.quonset({ id: 'w1318799336', p: K.rust2, p2: K.rust, endP: C.sidW }); },
  shed239({ C, K, G }) { G.garage({ id: 'w1314950067', wall: C.metal, E: 2.3, roofP: C.seam, trim: C.alu }); },
  // 1105 W Oregon: orange-brown brick walk-up, glass-block lights, flat roof
  oregon1105({ C, K, blk, F }) {
    blk({ id: 'w175621690', fd: 'n', n: 3, fh: 2.8, yb: 0.4, wall: C.brickOr, win: W3(C, { frame: C.alu, w: 1.4, h: 1.25, mull: true }),
      roof: { type: 'flat', par: 0.4, cope: C.lsd }, door: { style: 'plain' },
      after: (x) => { for (const e of x.edges) if (e.L > 18) for (let f = 0; f < 3; f++) for (const u of [e.L * 0.33, e.L * 0.67]) F.fq(C.panW, e.fr, u - 0.25, u + 0.25, 1.4 + f * 2.8, 2.0 + f * 2.8, -0.012); } });
  },
  // brick carriage house behind the Nevada Street houses
  nevadaAnnex({ C, K, G }) {
    G.houseR({ id: 'w642760859', fd: 's', E: 5.4, yb: 0.2, wall: C.brick, trim: C.white, sill: C.lsd, door: { u: 0.3 }, walk: false, hedge: false,
      roof: { type: 'hip', pitch: 0.5, p: C.slateDk }, rows: [{ y0: 1.0, y1: 2.3, w: 0.9 }, { y0: 3.4, y1: 4.6, w: 0.9 }], garage: { u: 0.7, w: 2.8 } });
  },
  // College Court: the long red-brick service building, flat roof, grey doors
  collegeCt({ C, K, blk, F }) {
    blk({ id: 'w560843198', fd: 's', n: 1, gh: 6.4, yb: 0.1, wall: C.brick, win: { w: 1.6, h: 0.9, s: 4.2, bay: 6.5, frame: C.alu }, lite: false,
      bands: [{ y0: 4.0, y1: 4.15, p: C.lsd }], roof: { type: 'flat', par: 0.5, cope: C.lsd }, door: { style: 'plain' }, grounds: false,
      after: (x) => { const fr = x.front.fr; F.fq(C.panG, fr, x.front.L * 0.72 - 1.4, x.front.L * 0.72 + 1.4, 0.1, 3.4, -0.03); } });
  },

  // ================================================================ Champaign: Clark Street
  // 308 1/2 E Clark: the tall narrow infill: tan brick front bay, navy siding, flat roof
  clark308h({ C, K, blk, G, F }) {
    blk({ id: 'w521304740', fd: 's', n: 3, fh: 3.0, yb: 0.6, wallOf: (e) => (e.L < 8 ? K.tanBrick : K.navy), win: W3(C, { frame: C.white, w: 1.0, h: 1.4, bay: 3.0 }),
      winG: { w: 1.6 }, roof: { type: 'flat', par: 0.5, cope: C.white, wallP: K.navy }, door: { style: 'canopy' }, canopyP: C.white, grounds: false,
      after: (x) => { for (const e of x.edges) if (e.L > 8) G.laps(e.fr, 0, e.L, 0.7, x.E - 0.3, K.navyLap); } });
  },
  // 310 E Clark: beige siding walk-up under a side gable, balconies at the back
  clark310({ C, K, blk, G }) {
    blk({ id: 'w521304739', fd: 's', n: 3, fh: 2.8, yb: 0.4, wall: K.beige, win: W3(C, { frame: C.white, w: 1.0 }),
      roof: { type: 'gable', axis: 'side', pitch: 0.4, p: C.shingle }, door: { style: 'gable' }, roofP: C.shingle,
      after: (x) => { for (const e of x.edges) if (e.L > 6) G.laps(e.fr, 0, e.L, 0.5, x.E - 0.2, K.beigeLap); } });
  },
  // 306 E Clark: the white porch house (deep rear addition): front gable, full porch over a lattice skirt
  clark306({ C, K, G }) {
    G.houseR({ id: 'w546353383', fd: 's', E: 6.2, yb: 0.8, wall: K.white, laps: K.paleGreyLap, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.8, p: C.shingle }, door: { u: 0.62, p: K.redSh },
      porch: { u0: 0.05, u1: 0.95, dp: 2.4, h: 3.5, cols: 4, lattice: C.white, roof: 'shed' } });
  },
  // 302 E Clark: pale yellow front-gable house with a porch
  clark302({ C, K, G }) {
    G.houseR({ id: 'w546353381', fd: 's', E: 5.8, yb: 0.6, wall: K.yellow, laps: K.yellowLap, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.85, p: C.shingleBr }, chimney: [0.7, 'left'],
      porch: { u0: 0.08, u1: 0.7, dp: 2.2, h: 3.2, cols: 3, roof: 'hip' }, door: { u: 0.4 } });
  },
  // 303 / 305 E Clark: brick gable fronts, tan siding behind, cedar galleries down one side
  clark305({ C, K, blk, G }) { clarkTwin({ C, K, blk, G }, 'w513425586', 'e'); },
  clark303({ C, K, blk, G }) { clarkTwin({ C, K, blk, G }, 'w513425587', 'w'); },

  // ================================================================ Champaign: Third Street (Clark to White)
  third206({ C, K, G }) {
    G.houseR({ id: 'w513425588', fd: 'w', E: 5.6, yb: 0.6, wall: K.blueGrey, laps: K.blueGreyLap, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.85, p: C.shingle }, porch: { u0: 0.05, u1: 0.55, dp: 2.0, h: 3.1, cols: 2, roof: 'shed' }, door: { u: 0.3 } });
  },
  third208({ C, K, G }) {
    G.houseR({ id: 'w513425589', fd: 'w', E: 4.0, yb: 0.55, wall: C.sidW, laps: K.paleGreyLap, trim: C.white,
      roof: { type: 'gable', axis: 'side', pitch: 0.8, p: C.shingleBr }, dormers: 2, rows: [{ y0: 1.4, y1: 2.7, w: 0.95 }],
      porch: { u0: 0.15, u1: 0.85, dp: 2.0, h: 3.0, cols: 3, roof: 'shed' } });
  },
  // the outbuilding behind 206: a gabled two-car garage with a loft
  third206rear({ C, K, G }) { G.garage({ id: 'w513425591', fd: 'n', E: 3.2, wall: K.blueGrey, laps: K.blueGreyLap, pitch: 0.7 }); },
  // 304 E White: cream front-gable house
  white304({ C, K, G }) {
    G.houseR({ id: 'w513425590', fd: 's', E: 5.6, yb: 0.6, wall: K.cream, laps: K.creamLap, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.8, p: C.shingle }, porch: { u0: 0.06, u1: 0.94, dp: 2.2, h: 3.1, cols: 3, roof: 'shed' } });
  },

  // ================================================================ Champaign: White Street ("black and blue")
  white308({ C, K, blk, G }) {
    blk({ id: 'w245487831', fd: 's', n: 3, fh: 2.8, yb: 0.4, wall: K.navy, win: W3(C, { frame: C.white, w: 1.1 }),
      roof: { type: 'flat', par: 0.4, cope: C.white }, door: { style: 'plain' },
      balc: { every: 2, edges: 'front', p: C.white, rail: C.white, panel: C.white, d: 1.3, w: 2.6 },
      after: (x) => { for (const e of x.edges) G.laps(e.fr, 0, e.L, 0.5, x.E - 0.2, K.navyLap); } });
  },
  white312({ C, K, blk, G, F }) {
    blk({ id: 'w245375021', fd: 's', n: 3, fh: 2.8, yb: 0.4, wall: K.blackBr, win: W3(C, { frame: C.white, w: 1.05, sill: null }),
      roof: { type: 'flat', par: 0.5, cope: K.black }, door: false,
      after: (x) => {
        const fr = x.front.fr, u = x.front.L / 2;
        F.fq(C.white, fr, u - 0.55, u + 0.55, 2.8, x.E - 0.6, -0.012); F.fq(F.GL, fr, u - 0.42, u + 0.42, 2.9, x.E - 0.7, -0.025);
        G.door(fr, u, 0.4, { w: 1.0, h: 2.2, p: C.white, frame: C.white });
        F.fpoly(C.white, fr, [[u - 1.1, 2.75], [u + 1.1, 2.75], [u, 3.35]], -0.9); F.fbox(C.white, fr, u - 1.15, u + 1.15, 2.6, 2.78, -1.0, 0.02);
        for (const sd of [-1, 1]) F.fbox(C.white, fr, u + sd * 0.95 - 0.08, u + sd * 0.95 + 0.08, 0.4, 2.6, -0.95, -0.8);
        F.steps(C.conc, fr, u - 0.9, u + 0.9, 0.4, 2, 0.3, 0); G.walk(fr, u, 1.4, -0.6, 20);
      } });
  },
  white309({ C, K, blk, G, F }) {
    blk({ id: 'w245487834', fd: 'n', n: 3, fh: 2.8, yb: 0.4, wall: K.blackBr, win: W3(C, { frame: C.white, w: 1.05, sill: null }),
      roof: { type: 'flat', par: 0.5, cope: K.black }, door: { style: 'gable' }, roofP: K.black });
  },
  // 305 E White: brick under a low hipped roof that follows its notched outline (a gable over the whole box hung over
  // the open court), a stack of white balconies in the middle
  white305({ C, K, blk, G, F }) {
    blk({ id: 'w520407398', fd: 'n', n: 3, fh: 2.8, yb: 0.35, wall: C.brickBr, win: W3(C, { frame: C.white, w: 1.1 }),
      roof: { type: 'hip', pitch: 0.35, ov: 0.4, p: C.shingle }, door: { style: 'plain', u: 2.5 },
      balc: { every: 9, off: 1, edges: 'front', p: C.white, rail: C.white, panel: C.white, d: 1.2, w: 2.6 } });
  },
  // 303 E White: tan siding with a brown balcony gallery
  white303({ C, K, blk, G }) {
    blk({ id: 'w520407399', fd: 'n', n: 3, fh: 2.8, yb: 0.35, wall: K.beige, win: W3(C, { frame: C.white, w: 1.1 }),
      roof: { type: 'gable', axis: 'front', pitch: 0.35, ov: 0.4, p: C.shingleBr }, door: false,
      after: (x) => { for (const e of x.edges) G.laps(e.fr, 0, e.L, 0.4, x.E - 0.2, K.beigeLap); const e = G.faceEdge(x.edges, 'e'); if (e) G.gallery(e.fr, 2.0, e.L - 1.5, [3.15, 5.95], { deck: K.cedarDk, rail: K.cedarDk, post: K.cedarDk }); } });
  },
  // the corner of Fourth and Stoughton: the two houses and the garage are gone, the lot is lawn
  fourthStoughton({ kit }) { for (const id of ['w513183613', 'w513183611', 'w513183612']) kit.uncollideFootprint(id); },

  // ================================================================ Champaign: Healey and Third (south of Springfield)
  // 601 S Fourth: brick ground floor, grey siding, front gable, three stacked porches on brick piers facing Fourth
  fourth601({ C, K, G, F }) {
    G.houseR({ id: 'w523946037', fd: 'e', E: 8.8, yb: 0.8, wall: C.brick, upper: { y: 3.4, p: K.paleGrey, laps: K.paleGreyLap }, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.75, p: C.shingle }, door: { u: 0.5 }, hedge: false,
      rows: [{ y0: 1.6, y1: 2.9, w: 1.0 }, { y0: 4.3, y1: 5.6, w: 1.0 }, { y0: 6.9, y1: 8.1, w: 0.95 }],
      fn: (x) => {
        const fr = x.front.fr, L = x.front.L, dp = 2.6;
        for (const [y, top] of [[0.8, 3.4], [3.6, 6.2], [6.4, 8.9]]) {
          F.fbox(C.conc, fr, 0.4, L - 0.4, y - 0.2, y, -dp, 0);
          F.fbox(C.dark, fr, 0.6, L - 0.6, y + 0.95, y + 1.0, -dp, -dp + 0.05);
          for (let u = 0.7; u < L - 0.6; u += 0.13) F.fbox(C.dark, fr, u - 0.012, u + 0.012, y, y + 0.95, -dp + 0.01, -dp + 0.03);
          void top;
        }
        for (const u of [0.55, L / 2, L - 0.55]) { F.fbox(C.brick, fr, u - 0.3, u + 0.3, 0, 8.9, -dp - 0.05, -dp + 0.5); }
        F.fbox(C.white, fr, 0.2, L - 0.2, 8.9, 9.2, -dp - 0.1, 0.02);
        F.hq(C.membDk, fr, 0.2, L - 0.2, 9.21, -dp - 0.1, 0, 1);
        for (const u of [0.55, L / 2, L - 0.55]) { const q = fr.P(u, 0, -dp + 0.2); G.colAt(q, 0.4, 8.9); }
        F.steps(C.conc, fr, L / 2 + 0.5, L / 2 + 1.9, 0.8, 4, 0.3, -dp);
      } });
  },
  healey305({ C, K, G }) {
    G.houseR({ id: 'w523946031', fd: 'n', E: 3.4, yb: 0.6, wall: C.brickBr, trim: C.cream, sill: C.lsd,
      roof: { type: 'gable', axis: 'side', pitch: 0.6, p: C.shingleBr }, rows: [{ y0: 1.4, y1: 2.7, w: 1.0 }], dormers: 1,
      porch: { u0: 0.08, u1: 0.6, dp: 2.2, h: 3.0, piers: C.brickBr, cols: 2, roof: 'shed', trim: C.cream } });
  },
  healey303({ C, K, G }) {
    G.houseR({ id: 'w523946032', fd: 'n', E: 6.0, yb: 0.7, wall: K.white, laps: K.paleGreyLap, trim: C.white,
      roof: { type: 'hip', pitch: 0.5, p: C.slate, ov: 0.6 }, dormers: 1, chimney: [0.3, 'left'],
      rows: [{ y0: 1.6, y1: 3.0, w: 1.0 }, { y0: 4.1, y1: 5.4, w: 0.95 }], porch: { u0: 0.04, u1: 0.96, dp: 2.4, h: 3.4, cols: 4, roof: 'hip' } });
  },
  healey301({ C, K, G }) {
    G.houseR({ id: 'w523946033', fd: 'n', E: 5.6, yb: 0.6, wall: K.yellow, laps: K.yellowLap, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.9, p: C.shingle }, porch: { u0: 0.05, u1: 0.95, dp: 2.2, h: 3.1, cols: 3, roof: 'shed' }, door: { u: 0.35 } });
  },
  // 604 S Third: white foursquare on brick porch piers; 604 1/2: grey clapboard front gable with a full porch
  third604({ C, K, G }) {
    G.houseR({ id: 'w523946034', fd: 'w', E: 6.0, yb: 0.7, wall: K.white, laps: K.paleGreyLap, trim: C.white,
      roof: { type: 'hip', pitch: 0.45, p: C.shingle, ov: 0.7 }, dormers: 1, chimney: [0.5, 'back'],
      rows: [{ y0: 1.6, y1: 3.0, w: 1.0, pair: true }, { y0: 4.1, y1: 5.3, w: 0.9 }],
      porch: { u0: 0.03, u1: 0.97, dp: 2.6, h: 3.4, piers: C.brickRd, cols: 3, roof: 'hip', deckP: C.brickRd }, door: { u: 0.72 } });
  },
  third604h({ C, K, G }) {
    G.houseR({ id: 'w523946035', fd: 'w', E: 6.0, yb: 0.8, wall: K.paleGrey, laps: K.paleGreyLap, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.85, p: C.shingle }, chimney: [0.6, 'left'],
      porch: { u0: 0.03, u1: 0.97, dp: 2.4, h: 3.4, cols: 4, roof: 'shed', su: 0.85 }, door: { u: 0.82 } });
  },
  // the rear duplex behind them and its two garages
  thirdRear({ C, K, G }) {
    G.houseR({ id: 'w523946038', fd: 'w', E: 5.6, yb: 0.4, wall: C.brickBr, upper: { y: 2.9, p: K.beige, laps: K.beigeLap }, trim: C.white,
      roof: { type: 'gable', axis: 'side', pitch: 0.45, p: C.shingle }, walk: false, door: { u: 0.35 },
      porch: { u0: 0.2, u1: 0.5, dp: 1.4, h: 2.7, cols: 2, roof: 'shed' } });
  },
  thirdGarageA({ C, K, G }) { G.garage({ id: 'w908837197', fd: 's', wall: K.white, laps: K.paleGreyLap }); },
  thirdGarageB({ C, K, G }) { G.garage({ id: 'w908837196', fd: 'w', wall: C.brickBr, roofP: C.shingleBr }); },
  // east of Fourth: the beige front-gable house and the brown mansard carport block
  fourthHouse({ C, K, G }) {
    G.houseR({ id: 'w910047733', fd: 'w', E: 5.6, yb: 0.6, wall: K.beige, laps: K.beigeLap, trim: C.white,
      roof: { type: 'gable', axis: 'front', pitch: 0.9, p: C.shingle }, porch: { u0: 0.08, u1: 0.62, dp: 1.8, h: 3.0, cols: 2, roof: 'shed' }, door: { u: 0.35 } });
  },
  fourthCarport({ C, K, G, F, kit, cars }) {
    const fp = kit.footprint('w910047732'); if (!fp) return;
    F.site(fp.cx, fp.cz, F.phiOf('w910047732'));
    const ring = F.wind(F.fp('w910047732')), edges = G.edges(ring), front = G.faceEdge(edges, 'w') || edges[0];
    const y1 = 2.7, E = 5.6;
    for (const e of edges) {
      const fr = e.fr, L = e.L, open = e === front;
      if (!open) F.wall(K.brownSid, fr, 0, L, 0, y1);
      F.wall(K.brownSid, fr, 0, L, y1, E);
      G.laps(fr, 0, L, y1, E - 0.1, C.door);
      if (L > 3) { const nb = Math.max(1, Math.round(L / 3.2)); for (let k = 0; k < nb; k++) G.fw(fr, L * (k + 0.5) / nb, y1 + 0.8, y1 + 2.1, 0.9, { frame: C.white, mull: true }); }
      if (open) {
        F.hq(C.wood, fr, 0, L, y1 - 0.01, 0, 3.0, -1);
        const n = Math.max(2, Math.round(L / 3.2)) + 1;
        for (let k = 0; k < n; k++) { const u = 0.15 + k * (L - 0.3) / (n - 1); F.fbox(C.wood, fr, u - 0.12, u + 0.12, 0, y1, 0.05, 0.3); const q = fr.P(u, 0, 0.18); G.colAt(q, 0.18, y1); }
        F.fq(C.shadow, fr, 0.3, L - 0.3, 0.05, y1 - 0.05, 3.0);
        for (let k = 0; k < n - 1; k++) { const q = fr.P(0.15 + (k + 0.5) * (L - 0.3) / (n - 1), 0, 2.6); if (k !== 1) cars.push({ x: F.W(q[0], q[2])[0], y: 0.02, z: F.W(q[0], q[2])[1], ang: Math.atan2(-G.wn(fr)[1], -G.wn(fr)[0]) + Math.PI }); }
        G.pad(C.asph, fr, 0.2, L - 0.2, 0, -6, 0.035);
      }
    }
    // the mansard: steep shingle slopes all round, a flat deck
    G.slopeRoof(ring, E, { ov: 0.3, inset: 1.4, pitch: 1.6, p: K.mansard, soffit: C.white, deck: C.membDk, fascia: C.white });
  },
  // 403 E Green: one-storey brick-pier storefront, tan stucco fascia, brown awning; the Sakayana door on Green
  green403({ C, K, G, F, kit }) {
    const fp = kit.footprint('w556871042'); if (!fp) return;
    F.site(fp.cx, fp.cz, F.phiOf('w556871042'));
    const ring = F.wind(F.fp('w556871042')), edges = G.edges(ring), front = G.faceEdge(edges, 'n') || edges[0];
    const E = 4.6;
    for (const e of edges) {
      const fr = e.fr, L = e.L;
      F.wall(e === front ? K.stucco : C.brickBr, fr, 0, L, 0, E);
      F.fbox(C.lsd, fr, -0.05, L + 0.05, E - 0.2, E, -0.08, 0.02);
      if (e === front) {
        for (const u of [0.25, L - 0.25]) F.fbox(C.brickBr, fr, u - 0.3, u + 0.3, 0, E + 0.1, -0.12, 0.02);
        G.storefront(fr, 0.6, L - 0.6, 'SAKAYANA', { y1: 3.0, band: K.stucco, letter: C.dark, frame: C.dark, awning: C.door, bandH: 0.9, door: L * 0.5 });
      } else if (L > 15) { G.fdoor(fr, L - 2.5, 0, 1.0, 2.2, { frame: C.dark }); }
    }
    F.flatPoly(C.memb, kit.offset(ring, -0.1), E - 0.05);
    G.plant(0, 4, E - 0.05, 1.6, 1.4, 1.0);
  },
  // 311 E John: buff brick walk-up with glass-block insets, flat roof
  john311({ C, K, blk, F }) {
    blk({ id: 'w562917816', fd: 'n', n: 3, fh: 2.8, yb: 0.9, wall: K.buff, win: W3(C, { frame: C.alu, w: 0.9, h: 1.0, s: 1.1, bay: 3.0 }),
      roof: { type: 'flat', par: 0.4, cope: C.lsd }, door: { style: 'plain' },
      after: (x) => { for (const e of x.edges) if (e.L > 4) { const nb = Math.max(1, Math.round((e.L - 2) / 3.0)); for (let k = 0; k < nb; k++) for (let f = 0; f < 3; f++) { const u = 1 + (e.L - 2) * (k + 0.5) / nb + 0.75, y = 0.9 + f * 2.8 + 1.5; F.fq(C.panW, e.fr, u - 0.12, u + 0.12, y - 0.12, y + 0.12, -0.012); } } } });
  },
  // 903 S Fourth: 1920s red-brown brick with limestone trim, central arched entry bay, parapet with stone coping
  fourth903({ C, K, blk, G, F }) {
    blk({ id: 'w899342495', fd: 'e', n: 3, fh: 3.0, yb: 0.9, wall: K.brick20s, win: { w: 1.25, h: 1.6, s: 0.8, bay: 2.6, frame: C.white, mull: true, sill: C.ls, lintel: C.ls },
      bands: [{ y0: 0.0, y1: 0.95, p: C.lsd, out: 0.04 }, { y0: 9.75, y1: 9.95, p: C.ls }], cornice: { h: 0.3, p: C.ls, out: 0.12 },
      roof: { type: 'flat', par: 0.9, cope: C.ls }, door: false,
      skip: (e, k, f, u, nb) => e.L > 12 && Math.abs(u - e.L / 2) < 1.4 && f === 0,
      after: (x) => {
        const fr = x.front.fr, u = x.front.L / 2;
        F.fbox(C.ls, fr, u - 1.5, u + 1.5, 0.9, 3.6, -0.15, 0.02);
        F.archBand(C.ls, fr, u, 3.0, 0.9, 1.25, 0.15);
        F.fq(C.door, fr, u - 0.85, u + 0.85, 0.9, 3.0, -0.16); F.fpoly(F.GL, fr, Array.from({ length: 9 }, (_, k) => [u + Math.cos(k / 8 * Math.PI) * 0.85, 3.0 + Math.sin(k / 8 * Math.PI) * 0.85]), -0.16);
        F.fq(F.GL, fr, u - 0.65, u + 0.65, 1.0, 2.8, -0.17);
        for (let f = 1; f < 3; f++) { F.fbox(C.ls, fr, u - 0.8, u + 0.8, 0.9 + f * 3.0 + 0.5, 0.9 + f * 3.0 + 2.5, -0.06, 0.02); G.fw(fr, u, 0.9 + f * 3.0 + 0.65, 0.9 + f * 3.0 + 2.35, 1.1, { frame: C.white, mull: true }); }
        F.fpoly(C.ls, fr, [[u - 1.0, x.E + 0.5], [u + 1.0, x.E + 0.5], [u, x.E + 1.2]], -0.05);
        F.fbox(C.ls, fr, u - 1.1, u + 1.1, x.E + 0.35, x.E + 0.5, -0.1, 0.02);
        for (const uu of [0.4, x.front.L - 0.4]) F.fbox(C.ls, fr, uu - 0.35, uu + 0.35, x.E - 0.6, x.E + 0.95, -0.08, 0.02);
        F.steps(C.ls, fr, u - 1.2, u + 1.2, 0.9, 5, 0.3, 0);
        for (const sd of [-1, 1]) F.rail(C.dark, fr.P(u + sd * 1.15, 0, -1.5).filter((_, i) => i !== 1), fr.P(u + sd * 1.15, 0, -0.05).filter((_, i) => i !== 1), [0.05, 0.95], 0.9);
        G.walk(fr, u, 1.8, -1.5, 20);
      } });
  },
  // 1010 S Third: grey coursed-stone Tudor (stone right up into the gables), steep slate roof, white bay window, chimneys
  third1010({ C, K, G }) {
    G.houseR({ id: 'w899342482', fd: 'w', E: 5.4, yb: 0.9, wall: K.ashlar, trim: C.white, sill: C.ls, base: K.ashlar, corner: false, frieze: K.ashlar,
      roof: { type: 'gable', axis: 'side', pitch: 1.05, p: C.slateDk }, chimney: [0.2, 'back'], chimP: C.brickRd,
      rows: [{ y0: 1.8, y1: 3.1, w: 1.0 }, { y0: 4.0, y1: 5.0, w: 0.9 }], door: { u: 0.3 },
      cross: { u0: 0.5, u1: 0.95, pitch: 1.3, back: 4.5, p: K.ashlar }, bay: { u: 0.72, w: 3.4, h: 3.4, p: K.ashlar, roofP: C.slateDk } });
  },
  // 1107 S Euclid: buff split-face sandstone block, three storeys, a deep floating flat roof slab
  euclid1107({ C, K, blk, F, kit }) {
    blk({ id: 'w245487817', fd: 'e', n: 3, fh: 2.8, yb: 0.6, wall: K.sandst, win: { w: 1.1, h: 1.1, s: 1.0, bay: 3.0, frame: C.dark, mull: false },
      roof: { type: 'flat', par: 0.15, cope: C.white }, door: { style: 'plain' },
      after: (x) => { F.ext(C.white, kit.offset(x.ring, 1.6), x.E + 0.05, x.E + 0.45); F.flatPoly(C.membDk, kit.offset(x.ring, 1.55), x.E + 0.46); } });
  },
  // the garage by University and Fourth
  univGarage({ C, K, G }) { G.garage({ id: 'w546353375', fd: 'n', wall: C.brickBr, roofP: C.shingle, E: 2.8 }); },
};

// 303 / 305 E Clark: two-storey walk-ups, the brick gable end on Clark, tan siding behind, a cedar gallery on one side
function clarkTwin({ C, K, blk, G }, id, galSide) {
  blk({ id, fd: 'n', n: 2, fh: 2.9, yb: 0.4, wallOf: (e) => (G.wn(e.fr)[1] < -0.7 ? C.brickBr : K.beige), win: W3(C, { frame: C.white, w: 1.1 }),
    roof: { type: 'gable', axis: 'front', pitch: 0.55, ov: 0.4, p: C.shingle, gableP: C.brickBr }, door: false,
    after: (x) => {
      for (const e of x.edges) if (e !== x.front) G.laps(e.fr, 0, e.L, 0.5, x.E - 0.2, K.beigeLap);
      const e = G.faceEdge(x.edges, galSide); if (e) G.gallery(e.fr, 1.5, e.L - 2.0, [3.3], { deck: K.cedar, rail: K.cedarDk, post: K.cedar, dp: 1.6 });
    } });
}

// ====================================================================================== lots behind the apartments
// Every mapped lot in the Goodwin box that no other module dresses gets stalls, stops, islands, a sign, a dumpster and
// cars. Skipped: the lots South campus streets and grounds and North engineering campus grounds already stripe (a point
// inside each), and the whole Fourth Street box, whose lots Campustown side streets dresses.
const LOT_SKIP = [[232, -634], [240, -650], [481, 383], [340, 504], [206, 658], [282, 695], [395, 697], [473, 840], [341, 917], [417, 617],
  [352, 404], [172, 550], [238, 338], [328, 278], [403, 809], [387, 848]];
// Round 15: the two big lots on Lincoln Avenue were bare asphalt (the box stopped at x 560): the Illinois Street
// Residence Halls lot between Townsend Hall and Lincoln (N-S rows off the map's aisles, tree islands) and the lot at
// Lincoln and Oregon behind Spurlock and the Alumni Center. The satellite view (Esri World Imagery) shows both about
// half full on a weekday, so they get a busier fill than the campus lots further west.
const LINCOLN_LOTS = [[560, -360, 670, -190, 0.4, 0.48], [550, -45, 670, 40, 0.38, 0.45]];
function* lots({ G, cars }) {
  return yield* G.autoLots(cars, { skip: LOT_SKIP, seed: 12, maxCars: 470, smallFill: 0.22, bigFill: [0.12, 0.15], trees: 52, fillAt: LINCOLN_LOTS,
    lotBoxes: [[150, -1000, 560, 1000], [560, -360, 670, 40]] });
}
