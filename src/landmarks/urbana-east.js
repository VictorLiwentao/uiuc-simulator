// Urbana east of campus (rounds 10-11): the 121 buildings east of Goodwin and around Lincoln Avenue, from Gregory Drive
// up to University Avenue, that were still procedural boxes. Each is fitted to its OSM outline and, in round 11, dressed
// building by building from photos (leasing and management sites, Wikimedia Commons, UIUC Housing, news photos; the
// notes are kept with the round's references):
//  - Gregory Place West and East (JSM, 701 and 700 S Gregory St): four storeys of red brick over cream cast-stone
//    storefronts, paired white windows, cream bands, a grey shingle roof broken by white-trimmed brick gables.
//  - The Goodwin Avenue row: The Bread Company, 710 Mart and the Canopy Club (its shingled front, marquee and hall).
//  - St. Patrick Catholic Church, the Central Illinois Mosque, Doris Kelley Christopher Hall, the Early Child
//    Development Laboratory, the churches, Yugo Urbana and the F29 and University Avenue decks (round 10).
//  - Campus Circle (1010 W University): a five-storey perimeter block of light grey panels and navy bays over red brick,
//    the navy box with its two-storey window over the drive-through portal, louvred sunshades at the corners.
//  - Goodwin-Green: the University's two six-storey red-brick graduate slabs, paired windows with AC units.
//  - 804 W Illinois in its blue, orange, yellow and green stripes with the two leaping dancers on its gable ends;
//    Busey Court's red panels, sawtooth cream quoins and grey ribbon bands; Urbana Commons' sage and taupe siding over
//    tan brick; Europa House with its flags; The Nevadan's stone pilasters and drive-through arches; the dark wood
//    Carriage Lane and Carriage Way; 1010 W Stoughton on its parking level; 901 Western's blue siding.
//  - The walk-ups north of Springfield, typed from their photos: 1960s brick walk-ups with sliders, AC sleeves and open
//    steel galleries; 1970s-80s brick-and-siding blocks with recessed balconies; 1990s-2010s vinyl siding over
//    split-face block, often raised over tuck-under parking, with white picket balconies and cross gables; and the new
//    flat-roofed infill (707 W Springfield, 1009 W Stoughton).
//  - The Lincoln Avenue houses from their photos: Kappa Kappa Gamma's rough limestone Tudor with six dormers and the
//    lettered bay, Alpha Gamma Delta's pale brick and slate with its central round stair tower, Delta Zeta's Tudor entry
//    bay and copper oriel, Alpha Xi Delta's oxblood half-timber over brick, Gamma Phi Beta's nine-bay Georgian block,
//    the arcaded porch of 1204 S Lincoln; the Tudor shop row at 805 S Lincoln and 808 S Lincoln's twin gables.
//  - University Avenue and Carle: 901 W University, Burger King, DQ, Pawn King, the Subway strip, ECHO's brick drum,
//    the Anderson Building, the Carle Center for Quality Excellence; Circle K at Green and Lincoln.
// Every building gets its entrance, an entry walk out to the street, foundation planting and lawn trees (placed only
// where the map has no street, path, wall or tree). The map footprints keep their collision.
// Draw calls: brick, stone, glass, roof (facade kit) + parked cars.
import { makeFacadeKit } from './facade-kit.js';
import { makeParts } from './urbana-east-parts.js';
import { parkedCars } from './car-kit.js';
import { playYard } from './play-yard.js';
import { makeDecals } from './ground-decal.js';
import { FACE } from '../layers.js';
import * as THREE from 'three';
import { U, fogify } from '../env.js';

const HOUSES = ['w406509765', 'w402039739', 'w406509763', 'r18933808', 'w406509766', 'w175621712', 'w387284196', 'w387284200', 'w175628240'];
const SPECIAL = ['w137480117', 'w713544481', 'w1172331580', 'r19645296', 'w175621720', 'w175628227', 'r8636142', 'w175621724', 'w643166264', 'w643166263', 'w175621688',
  'w358727577', 'w138383866', 'r18885570', 'w742732549', 'w507635518', 'w361073577'];
// every other id is built by a spec in specs() below
const GENERIC = ['r9918015', 'w616022090', 'r7950437', 'w849292769', 'r7950438', 'w651220235', 'r17691263', 'w245375043', 'w1455284410', 'r7963484',
  'w138520012', 'w1318801410', 'w512612026', 'w1312435598', 'r7950222', 'w556890515', 'w557146413', 'w556894845', 'w904628467', 'w651220233', 'w651220230',
  'r3317417', 'w556860504', 'w138519997', 'r7953024', 'w556865777', 'w175628244', 'w651220226', 'w245375051', 'w1275406727', 'w1433942349', 'w620401498',
  'w264252194', 'w622465047', 'w651220121', 'w556894860', 'r8603977', 'w556890518', 'w616176653', 'w207763836', 'w716908818', 'r8603978', 'w556894846',
  'w556894847', 'w651220118', 'w175628246', 'w284332680', 'w1433942350', 'w1396004708', 'w556890508', 'w245375023', 'w616176654', 'w651220228', 'w175628242',
  'w556890524', 'w556894858', 'w651220218', 'w1433942352', 'w556894859', 'w175637437', 'w651220217', 'w175637449', 'w651220216', 'w557146410', 'w175628233',
  'w556890507', 'w1549475898', 'w406509750', 'w245375050', 'w556865779', 'w556865772', 'w651220133', 'w1549475899', 'w557571002', 'w245375048', 'w897350467',
  'w1396004709', 'w557571035', 'w175637440', 'w651220130', 'w1312435597', 'w557571031', 'w556890523', 'w556865776', 'w1221802127', 'w175637444', 'w265352287',
  'w245487852', 'w1312435595', 'w556865787', 'w1549475896', 'w1275406723', 'w556894867', 'w620401496', 'w512612025', 'w557570971'];

export const meta = {
  name: 'Urbana east of campus (round 10)',
  osm: [...new Set([...GENERIC, ...HOUSES, ...SPECIAL])],
};

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };

export function* build(kit) {
  const F = makeFacadeKit(kit);
  const G = makeParts(F, kit);
  const C = G.C;
  const cars = []; G.cars = cars;
  const dbgOn = typeof window !== 'undefined' && /[?&]debug/.test(window.location.search), cntOn = dbgOn && /uecount/.test(window.location.search);
  const cnt = () => { if (!cntOn) return 0; let n = 0; for (const B of Object.values(F.BK)) { for (const T of B.t.values()) n += T.length / 9; for (const g of B.g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; } return n; };
  const dbg = {}, ms = {}; let last = 0;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : 0);
  // (a generator: a part that is a generator itself, the houses, is stepped through, so it can pause too)
  const run = function* (name, fn) { const t0 = now(); try { const r = fn(); if (r && typeof r.next === 'function') yield* r; } catch (e) { console.error('urbana-east: ' + name + ' ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); } ms[name] = (ms[name] || 0) + now() - t0; const n = cnt(); dbg[name] = Math.round(n - last); last = n; };
  const prof = {};
  if (cntOn) for (const k of Object.keys(F).concat(Object.keys(G))) { const O = F[k] ? F : G, f = O[k]; if (typeof f !== 'function' || k === 'P' || k === 'frame') continue; O[k] = function (...a) { const t = now(); const r = f.apply(this, a); const q = prof[k] || (prof[k] = [0, 0]); q[0] += now() - t; q[1]++; return r; }; }
  G.hfr = dbgOn ? {} : null;
  const t0 = now();
  yield* run('houses', () => houses(F, G, C, kit));
  yield;
  yield* run('gregoryPlace', () => gregoryPlace(F, G, C, kit));
  yield;
  yield* run('goodwinRow', () => goodwinRow(F, G, C, kit));
  yield;
  yield* run('stPatrick', () => stPatrick(F, G, C, kit));
  yield;
  yield* run('mosque', () => mosque(F, G, C, kit));
  yield;
  yield* run('christopher', () => christopher(F, G, C, kit));
  yield;
  yield* run('ecdl', () => ecdl(F, G, C, kit));
  yield;
  yield* run('welcome', () => welcomeCorner(F, kit));
  yield;
  yield* run('yugo', () => yugo(F, G, C, kit));
  yield;
  yield* run('churches', () => churches(F, G, C, kit));
  yield;
  yield* run('decks', () => { deck(F, G, C, kit, 'w137480117', 5, cars, 'F29'); deck(F, G, C, kit, 'w713544481', 5, cars, null); });
  yield;
  const SP = specs(F, G, C, kit);
  yield;
  let gsum = 0; const nc0 = cars.length;
  for (const id of GENERIC) { const f = SP[id]; if (!f) { console.warn('urbana-east: no spec', id); continue; } yield* run('g:' + id, () => f(id)); gsum += dbg['g:' + id]; yield; }
  dbg.generic = gsum;
  const t1 = now();
  const group = yield* F.finishSteps(); const t2 = now();
  yield;
  const pc = parkedCars(kit, cars, { seed: 29, collide: false });
  if (pc) group.add(pc.mesh);
  const lit = goodwinRow.lit; goodwinRow.lit = null; if (lit) group.add(lit);
  if (ecdl.ground) { group.add(ecdl.ground); ecdl.ground = null; }
  if (dbgOn) {
    dbg.total = Math.round(cnt()); dbg.shopF = G.nShopF || 0; dbg.trees = G.nTree; dbg.shrubs = G.nShrub; dbg.cars = cars.length;
    dbg.msBuild = Math.round(t1 - t0); dbg.msFinish = Math.round(now() - t1); dbg.msMerge = Math.round(t2 - t1);
    dbg.msTop = Object.entries(ms).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ':' + v.toFixed(1));
    dbg.triTop = Object.entries(dbg).filter(([k, v]) => k.startsWith('g:') && typeof v === 'number').sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ':' + v);
    dbg.hms = G.hms; dbg.hfr = G.hfr; dbg.carsGen = cars.length - nc0; dbg.carTri = pc && pc.mesh ? (() => { let n = 0; pc.mesh.traverse(o => { if (o.isMesh) { const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; n += o.isInstancedMesh ? t * o.count : t; } }); return n; })() : 0;
    dbg.prof = Object.entries(prof).sort((a, b) => b[1][0] - a[1][0]).slice(0, 25).map(([k, v]) => k + ':' + v[0].toFixed(1) + '/' + v[1]);
    for (const k of Object.keys(dbg)) if (k.startsWith('g:')) delete dbg[k];
    window.__ueStats = dbg;
  }
  return { object: group, update: lit ? () => { lit.material.emissiveIntensity = 0.03 + 0.85 * U.uNight.value; } : undefined };
}

// ================================================================================== building specs
// Each spec draws one footprint. The shared types follow the four kinds of walk-up found in the photos north of
// Springfield (see the module header); the others are drawn from their own photos.
function specs(F, G, C, kit) {
  const P = F.P;
  // paints from the photos
  const K = {
    splitF: P('stone', '#c2b59d'), splitG: P('stone', '#a8a39a'), splitC: P('stone', '#d6cfbd'),
    sBeige: P('stone', '#d6cdb8'), sGreige: P('stone', '#b3a993'), sKhaki: P('stone', '#b9ae8f'), sGrey: P('stone', '#8a9097'), sGreyLt: P('stone', '#bfc3c7'),
    sSage: P('stone', '#9aa37e'), sBlueG: P('stone', '#5f7585'), sTan: P('stone', '#c9a980'), sCream: P('stone', '#e6dccb'), sWhite: P('stone', '#eeeeea'),
    sGreyW: P('stone', '#b9b4aa'), sGreyBl: P('stone', '#a9b8c6'), sPale: P('stone', '#ddd3c6'), sWarmG: P('stone', '#9e9a90'), sLtG: P('stone', '#b7b4b8'),
    sSageDk: P('stone', '#5e6a58'), sTaupe: P('stone', '#7d6e5f'), sSlate: P('stone', '#5a6c86'), sNavy: P('stone', '#2b3346'), sTanCl: P('stone', '#d9cba0'),
    bBuff: P('brick', '#c49a62'), bBuff2: P('brick', '#c09a6c'), bOrange: P('brick', '#b5523a'), bRedBr: P('brick', '#8a4a32'), bTan: P('brick', '#b89870'),
    bTan2: P('brick', '#b8935e'), bTaupe: P('brick', '#a89a88'), bMix: P('brick', '#8a5a44'), bChoc: P('brick', '#4f3426'), bRed: P('brick', '#8f3e2e'),
    bDkRed: P('brick', '#6e3a2e'), bGreyCr: P('brick', '#c8bba8'), bOrRed: P('brick', '#b4573c'), bCharc: P('brick', '#4f4846'), bBrown: P('brick', '#7d6754'),
    bBuff3: P('brick', '#c9b28e'), bRedOr: P('brick', '#a4503a'), bTanBase: P('brick', '#b89f78'), bEurop: P('brick', '#8a4a3a'), bCarle: P('brick', '#a8604a'),
    bCarleB: P('brick', '#c9b08a'), bEcho: P('brick', '#b5654a'), bRed2: P('brick', '#9a4434'),
    woodDk: P('stone', '#85725c'), woodRd: P('stone', '#7a3a30'), woodT: P('stone', '#8f8a80'), woodRail: P('stone', '#a8865e'), cedar: P('stone', '#8b4a2b'),
    maroon: P('stone', '#8e2a2a'), teal: P('stone', '#2f9c95'), tealBk: P('stone', '#3f6d86'), navy: P('stone', '#1f2d4f'), grey: P('stone', '#c9ccd0'),
    greyLt: P('stone', '#e4e6e8'), eifs: P('stone', '#dccbb4'), mauve: P('stone', '#c9b0a4'), stucco: P('stone', '#cfc5b6'), stuccoG: P('stone', '#c8c9c8'),
    redP: P('brick', '#8f3a2c'), quoin: P('stone', '#e0d2b0'), spand: P('stone', '#8f8f8a'), ribbon: P('stone', '#2d3236'), creamBal: P('stone', '#e2d3b0'),
    stone: P('stone', '#c8b9a0'), stoneDk: P('stone', '#7a6a5a'), castSt: P('stone', '#e4dccb'), peach: P('stone', '#d9a07a'), blue: P('stone', '#3aa0e0'),
    orange: P('stone', '#f08c1e'), yellow: P('stone', '#f5c400'), green: P('stone', '#5cc84a'), bkRed: P('stone', '#b8402e'), eifsTan: P('stone', '#d8c39a'),
    bkBrown: P('stone', '#6a4a36'), dqRed: P('stone', '#c8202a'), ckRed: P('stone', '#d52b1e'), ckOr: P('stone', '#f28c28'), pawnY: P('stone', '#f2c230'),
    roofMar: P('roof', '#6a2a2a'), roofBr: P('roof', '#7a4a35'), roofGr: P('roof', '#6e7177'), roofDk: P('roof', '#4a4a4c'), shakeBr: P('roof', '#6b5040'),
    copper: P('stone', '#5f8f7a'), tileSh: P('roof', '#7a3a2c'), slateP: P('roof', '#5b4c55'), slateG: P('roof', '#4a4d52'), roofDZ: P('roof', '#6b5a4e'),
    roofGP: P('roof', '#6d6e6a'),
  };
  const dotN = (a, b) => a.fr.n[0] * b.fr.n[0] + a.fr.n[2] * b.fr.n[2];
  const back = (e, c) => e.L > 8 && dotN(e, c.front) < -0.8;          // the long face opposite the front
  const isFront = (e, c) => e === c.front;
  const longE = (e, c) => !e.court && e.L > 0.6 * Math.max(...c.edges.map(q => q.L));
  const shortE = (e, c) => !e.court && e.L < 0.6 * Math.max(...c.edges.map(q => q.L)) && e.L > 6;
  // the edge whose outward normal is closest to (nx, nz) among the longer ones
  const facing = (nx, nz, minL = 6) => (edges) => { const c = edges.filter(e => e.L >= minL && !e.court), d = (e) => e.fr.n[0] * nx + e.fr.n[2] * nz, best = c.reduce((a, e) => (!a || d(e) > d(a) ? e : a), null); if (!best) return null; const ok = c.filter(e => d(e) > Math.min(0.7, d(best) - 0.05)); return ok.reduce((a, e) => (!a || G.frontDist(e) - e.L * 0.02 < G.frontDist(a) - a.L * 0.02 ? e : a), null); };
  const toward = G.toward;
  const B = (id, s) => { const c = G.block({ id, ...s }); if (c && c.front && G.hfr) { const a = F.W(...c.front.a), b = F.W(...c.front.b); G.hfr[id] = [+c.front.L.toFixed(1), Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2), ...((o, w) => [+(w[0] - o[0]).toFixed(2), +(w[1] - o[1]).toFixed(2)])(F.W(0, 0), F.W(c.front.fr.n[0], c.front.fr.n[2])), c.door ? +c.door.u.toFixed(1) : null]; } return c; };

  // ---------------------------------------------------------------- the shared walk-up types
  // 1960s brick walk-up: brick on every face, small aluminium sliders with AC sleeves, a thin fascia or a very low
  // gable; optional open steel gallery on the back or front
  const w60 = (id, o = {}) => B(id, {
    n: o.n ?? 3, fh: 2.7, yb: 0.4, gh: 2.7, wall: o.brick || K.bBuff, E: o.E,
    win: { w: o.ww ?? 1.25, h: 1.05, s: 1.0, bay: o.bay ?? 3.3, frame: C.alu, mull: true, sill: C.conc, ac: o.ac ?? 0.55, pair: o.pair },
    base: { h: 0.45, p: C.concDk },
    roof: o.roof === 'low' ? { type: 'gable', pitch: 0.2, ov: 0.7, p: o.roofP || C.shingle, fascia: o.fascia || C.white, gableP: o.gableP || K.sWhite, axis: o.axis } : { type: 'fascia', cope: o.fascia || C.white, fh: 0.32, ov: 0.14, plant: false },
    gallery: o.gal ? { on: o.gal === 'front' ? isFront : back, p: C.conc, rail: o.galRail || C.black, doorP: o.galDoor || C.black } : null,
    door: o.gal === 'front' ? false : { style: o.ds || 'plain' }, frontFn: o.frontFn,
    after: o.after,
  });
  // 1970s-80s brick-and-siding block: brick piers or blocks and siding bays, recessed stacked balconies, a low gable
  const bs = (id, o = {}) => B(id, {
    n: o.n ?? 3, fh: 2.8, yb: 0.5, gh: 2.8, wall: o.wall || K.sCream, lap: o.lap !== false,
    accent: { every: o.ae ?? 3, off: o.ao ?? 1, p: o.acc || K.bRedBr, y0: 0, top: 0.02, w: o.aw },
    win: { w: 1.15, h: 1.25, s: 0.9, bay: o.bay ?? 3.0, frame: o.frame || C.white, mull: true, sill: C.white, ac: o.ac ?? 0.35 },
    base: { h: 0.5, p: C.concDk },
    balc: o.balc === false ? null : { every: o.be ?? o.ae ?? 3, off: o.bo ?? ((o.ao ?? 1) + 1) % (o.be ?? o.ae ?? 3), recess: true, rail: o.rail || C.white, picket: !o.solid, panel: o.solid ? (o.rail || C.white) : undefined, back: o.recessP, w: 2.4, from: 0, edges: o.bedges || 'long' },
    roof: o.flat ? { type: 'fascia', cope: o.fascia || K.bkBrown, fh: 0.35, ov: 0.3, plant: false } : { type: 'gable', pitch: o.pitch ?? 0.3, p: o.roofP || K.roofBr, fascia: o.fascia || C.white, xg: o.xg, xgw: o.xgw, vent: 'none', axis: o.axis },
    door: { style: o.ds || 'hood' }, roofP: o.roofP || K.roofBr, frontFn: o.frontFn, after: o.after,
  });
  // 1990s-2010s vinyl siding over split-face block, often over tuck-under parking; white picket balconies, cross gables
  const s90 = (id, o = {}) => {
    const op = o.open, gh = op ? 2.55 : 2.85, n = (o.n ?? 3) + (op ? 1 : 0);
    return B(id, {
      n, fh: 2.85, yb: 0.3, gh, wall: o.block || K.splitF, upper: { y: op ? 0.3 + gh : (o.baseH ?? 1.15), p: o.sid || K.sBeige }, lap: true,
      open: op ? { h: 0.3 + gh, on: op === 'front' ? isFront : op === 'back' ? back : op === 'long' ? longE : op === 'all' ? (e) => !e.court : op, pier: o.block || K.splitF } : null,
      win: { w: o.ww ?? 1.15, h: 1.3, s: 0.85, bay: o.bay ?? 3.1, frame: C.white, mull: true, sill: C.white, ac: o.ac ?? 0.4, pair: o.pair },
      accent: o.acc ? { every: o.ae ?? 3, off: o.ao ?? 1, p: o.acc, y0: op ? 0.3 + gh : (o.baseH ?? 1.15), top: 0.02 } : null,
      balc: o.balc === false ? null : { every: o.be ?? 3, off: o.bo ?? 1, edges: o.bedges || 'front', fn: o.bfn, p: o.balP || C.white, rail: o.rail || C.white, picket: true, recess: o.recess, back: o.recessP, w: 2.4, d: 1.25, posts: op ? null : (o.balP || C.white) },
      bands: o.bands, roof: { type: o.hip ? 'hip2' : 'gable', pitch: o.pitch ?? 0.42, ov: 0.5, p: o.roofP || C.shingle, xg: o.xg, xgw: o.xgw, vent: o.vent || 'round', axis: o.axis },
      gallery: o.gal ? { on: o.gal, p: o.galP || C.conc, rail: o.galRail || C.white, from: 1 } : null,
      door: op === 'front' || op === 'all' ? false : { style: o.ds || (o.gal ? 'plain' : 'gable'), u: o.du }, base: op ? null : { h: 0.45, p: o.block || K.splitF }, roofP: o.roofP || C.shingle,
      frontFn: o.frontFn, after: o.after, hedgeStep: 2.6,
    });
  };
  // new flat-roofed infill: brick or panels, black frames, a dark canopy
  const nw = (id, o = {}) => B(id, {
    n: o.n ?? 3, fh: 3.05, yb: 0.25, gh: 3.4, wall: o.wall || K.bOrRed, upper: o.upper,
    win: { w: o.ww ?? 1.4, h: 1.55, s: 0.75, bay: o.bay ?? 3.5, frame: o.frame || C.black, t: 0.06, sill: o.sill, lintel: o.lintel, mull: o.mull, pair: o.pair },
    accent: o.acc ? { every: o.ae ?? 3, off: o.ao ?? 1, p: o.acc, y0: o.ay0 ?? 0, top: -0.4 } : null,
    roof: { type: 'flat', par: 0.8, cope: o.cope || C.dark, p: C.membDk, wallP: o.wall || K.bOrRed },
    balc: o.balc, door: { style: 'canopy', name: o.name }, canopyP: C.dark, frontFn: o.frontFn, after: o.after,
  });
  // low flat-roofed office / clinic (the Carle campus): brick, dark ribbon windows, a canopy with the name
  const off = (id, o = {}) => B(id, {
    n: o.n ?? 1, fh: 3.6, yb: 0.15, gh: o.gh ?? 3.9, E: o.E, wall: o.brick || K.bCarle,
    win: { w: o.ww ?? 2.9, h: 1.55, s: 0.95, bay: o.bay ?? 3.3, frame: C.bronze, mull: true, t: 0.07, sill: C.conc },
    bands: [{ y0: 0.0, y1: 0.55, p: C.conc }, ...(o.n > 1 ? [{ y0: 4.0, y1: 4.25, p: C.conc }] : [])],
    roof: { type: 'flat', par: 0.55, cope: o.cope || C.conc, wallP: o.brick || K.bCarle },
    door: { style: 'canopy', name: o.cname, sign: o.sign }, canopyP: o.canopy || C.metal, frontFn: o.frontFn, treeKinds: ['locust', 'orn', 'maple'], after: o.after,
  });

  const S = {};
  // ================================================================ big blocks
  // Campus Circle, 1010 W University (2016): five storeys round a garage and a pool court. Light grey panels with navy
  // bays and strips over a red-brick ground floor; on University the navy box with its two-storey glass window over the
  // drive-through portal; louvred sunshades at the top corners.
  S.r9918015 = (id) => {
    let pu = 0;
    B(id, {
      n: 5, fh: 3.05, yb: 0.2, gh: 4.2, E: 0.2 + 4.2 + 4 * 3.05 + 0.4, wall: K.bRed, upper: { y: 4.4, pOf: (e) => (e.court ? K.greyLt : e.L < 11 ? K.bRed : K.grey) }, frontFn: facing(0, 1, 30),
      win: { w: 1.5, h: 1.75, s: 0.6, bay: 3.4, frame: C.black, mull: true, t: 0.06, pair: false },
      winG: { w: 2.8, h: 2.9, s: 0.35, frame: C.black },
      accent: { every: 5, off: 2, p: K.navy, y0: 4.4, top: -0.1 },
      bands: [{ y0: 4.2, y1: 4.45, p: C.white, out: 0.1 }],
      roof: { type: 'flat', par: 0.6, cope: C.metal, p: C.membDk, wallP: K.grey },
      balc: { every: 4, off: 1, edges: 'court', rail: C.white, glass: true, w: 2.2, d: 0.35 },
      door: false, treeKinds: ['oak', 'locust', 'maple'],
      skip: (e, k, f, u) => e === pu.e && Math.abs(u - pu.u) < 8.5,
      edge: (e, c) => { if (!pu) pu = { e: c.front, u: c.front.L / 2 }; return false; },
      after: (c) => {
        const fe = c.front, fr = fe.fr, u = fe.L / 2, E = c.E;
        // the navy box over the portal, standing proud, with the two-storey amenity window
        G.fb(K.navy, fr, u - 8.2, u + 8.2, 4.4, E + 1.4, -0.6, 0.35, true);
        G.fb(C.black, fr, u - 5.4, u + 5.4, 4.7, 10.8, -2.0, -0.6);                      // the glazed lounge box, standing out
        F.fq(P('stone', '#f3dfae'), fr, u - 5.1, u + 5.1, 4.95, 7.6, -2.0 - FACE.step);   // warm lit room behind the glass
        F.fq(F.GL, fr, u - 5.2, u + 5.2, 4.9, 10.6, -2.0 - 2 * FACE.step);
        for (let k = 0; k <= 6; k++) F.fq(C.black, fr, u - 5.2 + k * 10.4 / 6 - 0.05, u - 5.2 + k * 10.4 / 6 + 0.05, 4.9, 10.6, -2.0 - 3 * FACE.step);
        F.fq(C.black, fr, u - 5.2, u + 5.2, 7.7, 7.8, -2.02);
        for (let r = 0; r < 2; r++) for (const s of [-1, 1]) G.fw(fr, u + s * 6.7, 11.6 + r * 3.05, 13.3 + r * 3.05, 1.6, { frame: C.black, lite: true, dep: -0.6 });
        // the portal: a dark drive-through opening with the address on its fascia
        F.fq(C.black, fr, u - 4.0, u + 4.0, 0, 4.0, -0.62); F.hq(C.shadow, fr, u - 4.0, u + 4.0, 4.0, -0.62, 6, -1);
        G.fb(K.navy, fr, u - 4.8, u + 4.8, 4.0, 4.6, -3.2, -0.6);                      // the deep entry canopy
        for (let k = 0; k < 4; k++) F.hq(P('stone', '#f6e7c0'), fr, u - 3.6 + k * 2.4 - 0.3, u - 3.6 + k * 2.4 + 0.3, 3.99, -2.8, -2.2, -1);
        F.letters(C.white, fr, '1010 W. UNIVERSITY AVE.', u, 4.13, 0.3, 0.33, -3.21, 0.13);
        for (const s of [-1, 1]) G.fb(C.brickRd, fr, u + s * 4.3 - 0.3, u + s * 4.3 + 0.3, 0, 4.0, -0.9, -0.6);
        G.pad(C.conc, fr, u - 4.0, u + 4.0, -0.6, -9, 0.04);
        // storefront glazing and the leasing door either side
        for (const s of [-1, 1]) { G.fdoor(fr, u + s * 10.5, 0.2, 1.9, 2.5, { frame: C.black }); G.walk(fr, u + s * 10.5, 2.0, 0, 12); }
        // louvred sunshades cantilevered off the corners of the long fronts
        for (const e of c.edges) {
          if (e.L < 30 || e.court) continue;
          for (const ua of [3.0, e.L - 3.0]) {
            G.fb(C.metal, e.fr, ua - 2.8, ua + 2.8, E + 0.9, E + 1.05, -2.4, 0, true);
            for (let k = 0; k < 9; k++) G.fb(C.metal, e.fr, ua - 2.8 + k * 0.7, ua - 2.6 + k * 0.7, E + 1.05, E + 1.25, -2.4, 0, true);
          }
        }
        // the pool court: deck, L-shaped pool, a white cabana
        if (c.holes[0]) {
          const h = c.holes[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of h) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          F.flatPoly(C.pave, F.offset(h, -1.0), 0.06);
          F.hpave(P('stone', '#3fa3c8'), cx - 8, cx + 4, cz - 3, cz + 1, 0.08); F.hpave(P('stone', '#3fa3c8'), cx + 1, cx + 4, cz + 1, cz + 7, 0.08);
          F.box(C.white, cx - 9, cx - 6.5, 2.9, 3.0, cz + 2, cz + 8); for (const [x, z] of [[cx - 9, cz + 2], [cx - 6.5, cz + 2], [cx - 9, cz + 8], [cx - 6.5, cz + 8]]) G.bx(C.white, x, z, 0.12, 0.12, 0, 2.9);
        }
      },
    });
  };
  // Goodwin-Green (UIUC graduate housing, 300 S Goodwin and 1107 W Green): two plain six-storey red-brick slabs, paired
  // aluminium windows with AC units, flat roofs with a brick penthouse, a flat metal canopy over the glass doors
  const gg = (id, sign) => B(id, {
    n: 6, fh: 2.9, yb: 0.45, gh: 2.9, wall: K.bRed, E: 0.45 + 6 * 2.9 + 0.5,
    win: { w: 1.05, h: 1.4, s: 0.9, bay: 3.0, frame: C.alu, pair: true, sill: C.conc, ac: 0.45 },
    base: { h: 0.5, p: C.concDk }, roof: { type: 'flat', par: 0.5, cope: C.conc, wallP: K.bRed },
    door: { style: 'canopy', sign }, canopyP: C.alu, treeKinds: ['oak', 'oak', 'maple'],
    after: (c) => { let cx = 0, cz = 0; for (const [x, z] of c.ring) { cx += x; cz += z; } cx /= c.ring.length; cz /= c.ring.length; G.bx(K.bRed, cx, cz, 7, 5, c.E, c.E + 3.0); G.bx(C.conc, cx, cz, 7.3, 5.3, c.E + 3.0, c.E + 3.2); },
  });
  S.w138520012 = (id) => gg(id, ['GOODWIN-GREEN', 'APARTMENTS']);
  S.w138519997 = (id) => gg(id, null);
  // 804 W Illinois: two gabled wings in bold blue, orange, yellow and green stripes, a leaping dancer on each gable end,
  // big balconies in the recessed link, an open carport passage
  S.w245375043 = (id) => B(id, {
    n: 3, fh: 2.9, yb: 0.4, gh: 2.9, wall: K.blue, stripes: { h: 1.05, ps: [K.blue, K.orange, K.blue, K.yellow, K.green, K.yellow] }, frontFn: toward('West Illinois Street', 10),
    win: { w: 1.2, h: 1.3, s: 0.9, bay: 3.4, frame: C.white, mull: true, sill: C.white },
    roof: { type: 'gable', pitch: 0.75, ov: 0.35, p: C.slateDk, gableP: K.blue, fascia: C.white },
    balc: { every: 3, off: 1, edges: 'fn', fn: (e, c) => longE(e, c), p: C.white, rail: C.white, glass: true, w: 3.2, d: 1.6 },
    door: { style: 'plain', u: 0.3 },
    after: (c) => {
      for (const e of c.edges) {
        if (e.L > 30) continue;
        const k = dotN(e, c.front) > 0 ? 0 : 1, rise = e.L / 2 * 0.75, ps = [K.blue, K.orange, K.blue, K.yellow, K.green, K.yellow];
        for (let y = c.E, j = Math.round((c.E - 0.4) / 1.05); y < c.E + rise - 0.05; y += 1.05, j++) { const ya = y - c.E, yb = Math.min(rise, ya + 1.05), wa = e.L / 2 * (1 - ya / rise), wb = e.L / 2 * (1 - yb / rise); F.fpoly(ps[j % 6], e.fr, [[e.L / 2 - wa, y], [e.L / 2 + wa, y], [e.L / 2 + wb, c.E + yb], [e.L / 2 - wb, c.E + yb]], -0.09); }
        G.figure(e.fr, e.L * 0.5 - (k ? -1 : 1) * e.L * 0.06, 0.5, c.E + rise * 0.9, k ? { fit: { E: c.E, rise, L: e.L }, dep: -0.1, pose: 1, top: P('stone', '#f2efe8'), legs: P('stone', '#e07a2a'), hair: P('stone', '#2b2420'), skin: P('stone', '#8a5a3c') } : { fit: { E: c.E, rise, L: e.L }, dep: -0.1 - FACE.step, pose: 0, top: P('stone', '#6c7177'), legs: P('stone', '#5a5f66'), hair: P('stone', '#d8b060') });
      }
    },
  });
  // Busey Court (805 and 803 W Green, 303 S Busey): red panels framed by cream sawtooth quoins at every corner, long grey
  // spandrel bands alternating with dark ribbon windows, flat roofs; the brick planter sign on Green Street
  const busey = (id, sign) => B(id, {
    n: 3, fh: 2.9, yb: 0.4, gh: 2.9, wall: K.redP, door: { style: 'plain' },
    roof: { type: 'flat', par: 0.5, cope: K.quoin, wallP: K.redP },
    edge: (e, c) => {
      const fr = e.fr, L = e.L;
      for (const u of [0.0, L]) for (let y = 0.2, k = 0; y < c.E - 0.4; y += 0.6, k++) { const w = k % 2 ? 0.75 : 0.45; F.fq(K.quoin, fr, u < 1 ? 0 : L - w, u < 1 ? w : L, y, y + 0.52, -0.04); }
      if (L < 7) return true;
      for (let f = 0; f < 3; f++) { const y = 0.4 + f * 2.9; F.fq(K.spand, fr, 0.9, L - 0.9, y + 0.2, y + 0.95, -0.01); F.fq(K.ribbon, fr, 0.9, L - 0.9, y + 0.95, y + 2.2, -0.012); F.fq(F.GL, fr, 1.0, L - 1.0, y + 1.0, y + 2.15, -0.018); for (let u = 1.0 + 1.3; u < L - 1.0; u += 1.3) F.fq(C.alu, fr, u - 0.03, u + 0.03, y + 1.0, y + 2.15, -0.02); }
      return true;
    },
    after: (c) => { if (!sign) return; const fr = c.front.fr, u = c.front.L * 0.3; const ok = G.sign(fr, u, -3.5, sign, { panel: P('stone', '#2f6db0'), base: K.redP }); if (ok) { const q = fr.P(u, 0, -4.2); G.bx(K.quoin, q[0], q[2], 4.0, 1.6, 0, 0.5, -Math.atan2(fr.d[2], fr.d[0])); } },
  });
  S.w1433942349 = (id) => busey(id, ['BUSEY COURT', 'ONE BEDROOM APARTMENTS']);
  S.w1433942352 = (id) => busey(id, null);
  S.w1433942350 = (id) => busey(id, null);
  // Urbana Commons (105 N Busey, 813 and 809 W Springfield): sage-green (809: taupe) siding over a tan-brick ground
  // floor, tall saltbox gables, stacked recessed balconies with cream rails, 105 N Busey part on posts over carports
  const uc = (id, sid, o = {}) => B(id, {
    n: 3, fh: 2.9, yb: 0.3, gh: 2.9, wall: K.bTanBase, upper: { y: 3.1, p: sid }, lap: true,
    open: o.open ? { h: 3.0, on: o.open, pier: K.bTanBase } : null,
    win: { w: 1.1, h: 1.3, s: 0.85, bay: 3.2, frame: C.white, mull: true, sill: C.white, pair: true, ac: 0.3 },
    balc: { every: 3, off: 1, edges: 'long', recess: true, rail: K.creamBal, panel: K.creamBal, back: G.shade(sid, 0.6), w: 2.8, from: 1 },
    roof: { type: 'gable', pitch: 0.55, ov: 0.35, p: K.roofDk, xg: o.xg || [0.18, 0.82], xgPitch: 1.5, xgw: 6.5, vent: 'win', xgTrim: K.creamBal },
    door: { style: 'plain' }, frontFn: o.frontFn,
  });
  S.r3317417 = (id) => uc(id, K.sSageDk, { open: (e, c) => back(e, c) });
  S.w245375051 = (id) => uc(id, K.sSageDk, {});
  S.w245375050 = (id) => uc(id, K.sTaupe, { xg: [0.25, 0.75] });
  // Eastview (806 W Green, 2004): four storeys of warm grey siding, dark hips, a stacked balcony column on the end gable
  S.w620401498 = (id) => s90(id, { n: 4, sid: P('stone', '#8e8b85'), block: K.splitG, pitch: 0.62, roofP: K.roofDk, xg: [0.3, 0.7], bedges: 'fn', bfn: shortE, be: 1, bo: 0, frontFn: toward('West Green Street', 10),
    after: (c) => { const fr = c.front.fr; G.sign(fr, 2.5, -4, ['EASTVIEW', 'APARTMENTS']); } });
  // Europa House (802 W Oregon): red-brown brick, cream solid balconies on every bay, a flat roof with a light fascia;
  // a row of flagpoles flying international flags, a split-rail fence
  S.w264252194 = (id) => B(id, {
    n: 3, fh: 2.9, yb: 0.4, gh: 2.9, wall: K.bEurop, win: { w: 1.3, h: 1.4, s: 0.85, bay: 4.0, frame: C.white, mull: true, sill: C.conc },
    balc: { every: 2, off: 1, edges: 'long', p: K.creamBal, rail: K.creamBal, panel: K.creamBal, w: 3.0, d: 1.2, from: 1 },
    roof: { type: 'fascia', cope: K.creamBal, fh: 0.45, ov: 0.2 }, door: { style: 'canopy', name: 'EUROPA HOUSE' }, canopyP: K.creamBal,
    after: (c) => {
      const fr = c.front.fr, cols = [['#c8202a', '#ffffff'], ['#1f3a8a', '#c8202a'], ['#0f7a3a', '#ffffff'], ['#f2c230', '#1c1d1f'], ['#c8202a', '#f2c230']];
      cols.forEach(([a, b], k) => {
        const u = c.front.L * 0.15 + k * 2.2, q = fr.P(u, 0, -3.2), [wx, wz] = F.W(q[0], q[2]);
        if (G.roadDist(wx, wz, 0, 8) < 0.6) return;
        F.cyl(C.white, 0.05, 0.06, 8.0, q[0], 0, q[2], 6); F.sphere(P('stone', '#c8a24a'), 0.1, q[0], 8.05, q[2], 6, 4);
        const f0 = fr.P(u, 7.9, -3.2), f1 = fr.P(u + 1.5, 7.9, -3.2), f2 = fr.P(u + 1.5, 6.95, -3.2), f3 = fr.P(u, 6.95, -3.2), m0 = fr.P(u, 7.42, -3.2), m1 = fr.P(u + 1.5, 7.42, -3.2);
        F.quad(P('stone', a), f0, f1, m1, m0, fr.n); F.quad(P('stone', b), m0, m1, f2, f3, fr.n); F.quad(P('stone', a), f1, f0, m0, m1, [-fr.n[0], 0, -fr.n[2]]); F.quad(P('stone', b), m1, m0, f3, f2, [-fr.n[0], 0, -fr.n[2]]);
        kit.collideCircle(wx, wz, 0.15, 8);
      });
      for (const ua of [1, c.front.L * 0.1]) void ua;
    },
  });
  // The Nevadan (903 W Nevada): red-brick flanks, a sage siding centre bay framed by stacked stone pilasters with French
  // doors and Juliet rails, a stone ground floor with two arched drive-through garage openings, a street gable
  S.w175628242 = (id) => B(id, {
    n: 4, fh: 2.95, yb: 0.3, gh: 3.1, wall: K.stone, upper: { y: 3.4, p: K.bRed2 }, frontFn: facing(0, -1, 10),
    win: { w: 1.15, h: 1.45, s: 0.85, bay: 3.0, frame: C.white, mull: true, sill: C.conc },
    roof: { type: 'gable', pitch: 0.75, ov: 0.4, p: C.slateDk, gableP: P('stone', '#b9bfa6'), axis: 'z' },
    door: false,
    skip: (e, k, f, u) => e === S._nev && Math.abs(u - e.L / 2) < 3.4,
    edge: (e, c) => {
      if (e !== c.front) return false;
      S._nev = e; const fr = e.fr, u = e.L / 2;
      F.fq(P('stone', '#b9bfa6'), fr, u - 2.6, u + 2.6, 3.4, c.E, FACE.lap); G.lap(fr, u - 2.6, u + 2.6, 3.4, c.E, P('stone', '#b9bfa6'), 0.45, FACE.lap);
      for (const s of [-1, 1]) G.fb(K.stone, fr, u + s * 2.9 - 0.45, u + s * 2.9 + 0.45, 0, c.E + 0.2, -0.35, 0.02);
      for (let f = 1; f < 4; f++) { const y = 0.3 + 3.1 + (f - 1) * 2.95; G.fw(fr, u, y + 0.1, y + 2.35, 1.6, { frame: C.white, mull: true }); F.fq(C.dark, fr, u - 1.0, u + 1.0, y + 0.95, y + 1.0, -0.12); for (let uu = u - 0.95; uu < u + 1.0; uu += 0.16) F.fq(C.dark, fr, uu - 0.015, uu + 0.015, y + 0.1, y + 0.97, -0.12); }
      for (const s of [-1, 1]) { const ua = u + s * 2.0; F.fpoly(C.black, fr, [[ua - 1.5, 0], [ua + 1.5, 0], [ua + 1.5, 2.4], ...Array.from({ length: 7 }, (_, k) => [ua + Math.cos(k / 6 * Math.PI) * 1.5, 2.4 + Math.sin(k / 6 * Math.PI) * 0.8])], -0.02); }
      G.pad(C.conc, fr, u - 3.6, u + 3.6, 0, -8, 0.04);
      F.letters(P('stone', '#c8a24a'), fr, 'THE NEVADAN', u + 6.3, 4.3, 0.3, 0.3, -0.02, 0.14);
      G.fdoor(fr, e.L - 2.0, 0.3, 1.2, 2.3, { frame: C.dark }); G.walk(fr, e.L - 2.0, 1.4, 0, 12);
      return false;
    },
  });
  // Carriage Lane (709 W Green) and Carriage Way (302 S Busey): 1970s walk-ups in weathered dark-brown cedar boards,
  // part laid diagonally, small dark windows, a recessed open stair slot with the house number, steep shed slopes
  const carriage = (id, num) => B(id, {
    n: 3, fh: 2.8, yb: 0.35, gh: 2.8, wall: K.woodDk, lap: true, lapStep: 0.3,
    win: { w: 1.5, h: 1.05, s: 1.1, bay: 3.6, frame: P('stone', '#a48e70'), sill: null },
    roof: { type: 'gable', pitch: 0.85, ov: 0.25, p: C.shingle, gableP: K.woodDk, fascia: C.bronze, soffit: C.bronze },
    door: false, grounds: true, hedgeT: G.GOLD,
    edge: (e, c) => {
      if (e !== c.front) return false;
      const fr = e.fr, u = e.L * 0.5;
      F.fq(C.black, fr, u - 1.4, u + 1.4, 0, c.E - 0.4, -0.006);
      F.fq(P('stone', '#e0a050'), fr, u - 0.6, u + 0.6, 3.6, 5.6, -0.008);                        // the lit stair behind
      for (let y = 0; y < c.E; y += 2.8) G.fb(K.woodDk, fr, u - 1.4, u + 1.4, y + 2.7, y + 2.85, -0.1, 0);
      F.letters(C.white, fr, num, u, c.E - 1.6, 0.45, 0.42, -0.012, 0.15);
      // diagonal board panels either side of the slot
      for (const s of [-1, 1]) { const a = u + s * 2.2, b = u + s * 6.0; for (let k = 0; k < 9; k++) { const y0 = 3.4 + k * 0.55; F.fpoly(G.shade(K.woodDk, 0.8), fr, s < 0 ? [[b, y0], [b, y0 + 0.06], [a, y0 + 0.06 + 2.0], [a, y0 + 2.0]] : [[a, y0], [a, y0 + 0.06], [b, y0 + 0.06 + 2.0], [b, y0 + 2.0]], -0.006); } }
      G.walk(fr, u, 2.2, 0, 14);
      return false;
    },
    skip: (e, k, f, u) => e === S._car && Math.abs(u - e.L / 2) < 2.4,
    frontFn: (edges) => { const f = G.front(edges); S._car = f; return f; },
    after: (c) => { const fr = c.front.fr; const q = fr.P(c.front.L * 0.5 + 2.4, 0, -1.6); G.bx(C.metal, q[0], q[2], 2.0, 0.6, 0, 0.9, -Math.atan2(fr.d[2], fr.d[0])); },
  });
  S.w616176653 = (id) => carriage(id, '709');
  S.w616176654 = (id) => carriage(id, '302');
  // 1010 W Stoughton (Smile): five floors of beige stucco over an open parking level, full-height glass corner bays,
  // grey perforated balconies, a ribbed metal stair strip, a thin cantilevered eave, a glass stair box on the roof
  S.r17691263 = (id) => B(id, {
    n: 6, fh: 2.95, yb: 0.3, gh: 2.9, wall: K.stucco, open: { h: 3.2, on: (e) => !e.court && e.L > 20, pier: P('stone', '#9c968c'), back: 5 },
    win: { w: 0.7, h: 1.6, s: 0.6, bay: 3.2, frame: P('stone', '#3a3530'), t: 0.06 },
    accent: { every: 4, off: 1, p: F.GL, y0: 3.2, top: 0.5 },
    balc: { every: 4, off: 3, edges: 'long', p: C.metal, rail: C.metal, panel: P('stone', '#8d8f91'), w: 2.4, d: 1.2, from: 2 },
    roof: { type: 'flat', par: 0.3, cope: C.metal, wallP: K.stucco }, door: false, lap: false,
    edge: (e) => { if (!e.court) for (let y = 3.2 + 2.95; y < 0.3 + 2.9 + 5 * 2.95; y += 2.95) F.fq(G.shade(K.stucco, 0.9), e.fr, 0, e.L, y - 0.03, y, -0.01); return false; },
    after: (c) => {
      F.ext(C.metal, F.offset(c.ring, 1.1), c.E + 0.25, c.E + 0.45, [F.offset(c.ring, -0.1)]);
      const fr = c.front.fr, u = c.front.L / 2;
      G.fb(P('stone', '#8d8f91'), fr, u - 1.6, u + 1.6, 3.2, c.E + 0.3, -0.25, 0.02);
      for (let uu = u - 1.5; uu < u + 1.6; uu += 0.3) F.fq(G.shade(C.metal, 0.8), fr, uu - 0.03, uu + 0.03, 3.2, c.E + 0.3, -0.26);
      const q = fr.P(u, 0, 6); G.bx(F.GL, q[0], q[2], 5, 4, c.E, c.E + 3.2); G.bx(C.metal, q[0], q[2], 5.3, 4.3, c.E + 3.2, c.E + 3.45);
      G.fdoor(fr, u + 3.5, 0.15, 1.6, 2.4); G.walk(fr, u + 3.5, 1.8, 0, 12);
    },
  });
  // 106 S Gregory (Smile, 1990): dark chocolate brick on the steep Gregory gable, white siding on the wings, a side lot
  S.w1455284410 = (id) => B(id, {
    n: 3, fh: 2.85, yb: 0.35, gh: 2.85, wallOf: (e) => (S._g106 && e === S._g106 ? K.bChoc : K.sWhite), lap: true,
    frontFn: (edges) => (S._g106 = facing(-1, 0, 8)(edges)),
    win: { w: 1.1, h: 1.3, s: 0.85, bay: 3.4, frame: C.white, mull: true, sill: C.white, ac: 0.3 },
    roof: { type: 'gable', pitch: 0.95, ov: 0.35, p: C.slateDk, gableP: K.bChoc },
    door: { style: 'plain' }, base: { h: 0.45, p: C.concDk },
  });
  // 901 Western (2019): slate-blue lap siding, navy board-and-batten corner volumes, a dark brick ground floor, stacked
  // black steel balconies, a flat roof
  S.w616022090 = (id) => B(id, {
    n: 5, fh: 2.95, yb: 0.25, gh: 3.4, wall: K.bDkRed, upper: { y: 3.65, p: K.sSlate }, lap: true,
    accent: { every: 4, off: 0, p: K.sNavy, y0: 3.65, top: -0.6 },
    win: { w: 1.2, h: 1.55, s: 0.75, bay: 3.2, frame: C.white, mull: true, pair: false },
    winG: { w: 2.2, h: 2.2, s: 0.4, frame: C.black },
    balc: { every: 4, off: 2, edges: 'long', p: C.black, rail: C.black, picket: true, w: 2.6, d: 1.3, from: 1 },
    roof: { type: 'flat', par: 0.6, cope: C.white, wallP: K.sSlate }, door: { style: 'canopy', name: '901 WESTERN' }, canopyP: C.dark,
  });
  // 1010 W Main (University Group): a long tan vinyl walk-up over a split-face garden level, AC sleeves in pairs, little
  // gabled porches along Main Street
  S.r7950437 = (id) => B(id, {
    n: 4, fh: 2.75, yb: 0.0, gh: 2.5, wall: K.splitG, upper: { y: 1.3, p: K.sTanCl }, lap: true,
    win: { w: 1.2, h: 1.0, s: 1.0, bay: 3.4, frame: C.white, mull: true, sill: C.white, ac: 0.75 },
    roof: { type: 'fascia', cope: C.white, fh: 0.3, ov: 0.4, plant: false }, door: { style: 'gable', u: 0.5 }, roofP: C.shingle,
    bands: [{ y0: 2.55, y1: 2.75, p: C.white, out: 0.35 }],
    after: (c) => {
      const fr = c.front.fr, L = c.front.L;
      for (const t of [0.18, 0.82]) { const u = L * t, hw = 1.6, y2 = 2.75; F.fq(C.door, fr, u - 0.5, u + 0.5, 0.05, 2.2, -0.02); F.fpoly(C.white, fr, [[u - hw, y2], [u + hw, y2], [u, y2 + 0.9]], -1.4); for (const sd of [-1, 1]) F.sheet(C.shingle, fr.P(u + sd * (hw + 0.1), y2, -1.5), fr.P(u + sd * (hw + 0.1), y2, 0.1), fr.P(u, y2 + 0.95, 0.1), fr.P(u, y2 + 0.95, -1.5), [fr.d[0] * sd, 1, fr.d[2] * sd]); for (const sd of [-1, 1]) { const q = fr.P(u + sd * (hw - 0.15), 0, -1.3); F.cyl(C.white, 0.08, 0.08, y2, q[0], 0, q[2], 6); } G.walk(fr, u, 1.6, 0, 12); }
    },
  });
  // 1004-1008 W Main (University Group): buff brick street faces, grey siding in the court, stacked balcony towers with
  // maroon railings under small gables, galleries round the court, covered parking under the back wing
  S.r7950438 = (id) => B(id, {
    n: 3, fh: 2.9, yb: 0.4, gh: 2.9, wallOf: (e) => (e.court ? P('stone', '#c4c6c4') : K.bGreyCr),
    win: { w: 1.0, h: 1.25, s: 0.9, bay: 3.0, frame: C.white, mull: true, sill: C.conc },
    balc: { every: 4, off: 1, edges: 'long', p: P('stone', '#8a8a86'), rail: K.maroon, picket: true, w: 2.6, d: 1.4, from: 0, posts: P('stone', '#8a8a86') },
    gallery: { on: (e) => e.court && e.L > 10, p: P('stone', '#8a8a86'), rail: K.maroon, from: 1 },
    roof: { type: 'hip', pitch: 0.38, cap: 5, p: C.shingle, fascia: C.white }, door: { style: 'plain' },
  });
  // 904 W Stoughton: a long beige walk-up over a raised garden level with two cross gables; 1005 W Stoughton: tan siding
  // over split-face block with a gabled entry canopy
  S.r7963484 = (id) => s90(id, { n: 4, sid: P('stone', '#c9c2b0'), block: K.splitG, balc: false, xg: [0.3, 0.7], ac: 0.6, bands: [{ y0: 1.1, y1: 1.2, p: C.white }] });
  S.r7950222 = (id) => s90(id, { n: 4, sid: K.sTan, block: P('stone', '#9a948a'), baseH: 2.9, balc: false, pitch: 0.5, ds: 'gable' });
  // Busey Terrace (505 S Busey): dark brick ends and piers, cream siding infill, recessed balconies with white pickets
  S.w1275406727 = (id) => B(id, {
    n: 5, fh: 2.85, yb: 0.2, gh: 2.8, wallOf: (e, y) => (e.L < 20 ? K.bDkRed : K.sCream), lap: true,
    accent: { every: 3, off: 0, p: K.bDkRed, y0: 0, top: 0.02, w: 1.4 },
    win: { w: 1.1, h: 1.35, s: 0.85, bay: 3.2, frame: C.white, mull: true, sill: C.white, ac: 0.4 },
    winG: { w: 2.0, h: 2.1, s: 0.15 },
    balc: { every: 3, off: 1, edges: 'fn', fn: (e) => e.L > 20, recess: true, rail: C.white, picket: true, w: 2.4, from: 1 },
    roof: { type: 'fascia', cope: C.white, fh: 0.4, ov: 0.25, plant: false }, door: { style: 'canopy', name: 'BUSEY TERRACE' }, canopyP: C.white,
  });
  // 808 W Illinois: warm grey siding, an open carport through the middle, stacked wood balconies, deep-boxed gables
  S.w716908818 = (id) => s90(id, { sid: K.sWarmG, block: K.splitG, open: 'front', balP: K.woodRail, rail: K.woodRail, be: 2, bo: 0, xg: [0.5], xgw: 8, pitch: 0.55, roofP: K.roofDk, vent: 'win', frontFn: toward('West Illinois Street', 10) });
  // 802 W Green: red-brown brick blocks and vertical red-stained boards, boxy plank balconies, a flat roof, a tall wood fence
  S.r8603978 = (id) => B(id, {
    n: 3, fh: 2.8, yb: 0.35, gh: 2.8, wall: P('brick', '#8b4a3c'), accent: { every: 3, off: 1, p: K.woodRd, y0: 0, top: 0.02 },
    win: { w: 0.8, h: 1.5, s: 0.7, bay: 3.0, frame: C.dark },
    balc: { every: 3, off: 1, edges: 'long', p: K.woodRd, rail: K.woodRd, panel: K.woodRd, w: 2.6, d: 1.0, from: 1 },
    roof: { type: 'fascia', cope: C.dark, fh: 0.4, ov: 0.15, plant: false }, door: { style: 'plain' },
    after: (c) => { const fr = c.front.fr, L = c.front.L; for (const [a, b] of [[1.0, L * 0.4], [L * 0.6, L - 1.0]]) { G.fb(P('stone', '#c7a77a'), fr, a, b, 0, 1.8, -3.2, -3.1); G.fcol(fr, a, b, -3.25, -3.05, 1.8); } },
  });
  // 102 S Lincoln (MHM): tan siding over a brown brick base, a peach band under the eave, teal balcony rails, galleries
  // round the gravel court, part of the ground floor on posts over parking
  S.r8603977 = (id) => B(id, {
    n: 3, fh: 2.85, yb: 0.3, gh: 2.85, wall: P('brick', '#7a4a38'), upper: { y: 1.4, p: P('stone', '#d8c7a4') }, lap: true,
    open: { h: 3.0, on: (e, c) => back(e, c), pier: C.white },
    win: { w: 1.1, h: 1.3, s: 0.85, bay: 3.1, frame: C.white, mull: true, sill: C.white },
    balc: { every: 3, off: 0, edges: 'long', p: C.conc, rail: K.teal, glass: true, w: 2.4, d: 1.2, from: 1 },
    gallery: { on: (e) => e.court, p: C.conc, rail: K.teal, from: 1 }, bands: [{ y0: 8.9, y1: 9.3, p: K.peach }],
    roof: { type: 'fascia', cope: C.white, fh: 0.35, ov: 0.2, plant: false }, door: { style: 'plain', sign: ['102 S. LINCOLN'] }, frontFn: facing(-1, 0, 10),
  });
  // 805 S Lincoln: a Tudor-revival shop row. Brick shopfronts under steep half-timbered cross gables and a wood-shingle
  // roof with shed dormers; a round-arched passage
  S.w175628244 = (id) => B(id, {
    n: 2, fh: 3.0, yb: 0.15, gh: 3.9, wall: P('brick', '#7a3e2e'), upper: { y: 4.05, p: P('stone', '#e6d8b0') },
    win: { w: 0.8, h: 1.3, s: 0.8, bay: 2.6, frame: P('stone', '#3b2a20'), pair: true },
    shopOpt: { band: P('stone', '#3b2a20'), letter: P('stone', '#e6d8b0'), frame: P('stone', '#3b2a20'), awning: P('stone', '#2a4f8a'), y1: 3.2, bandH: 0.55 },
    roof: { type: 'gable', pitch: 1.0, ov: 0.35, p: K.shakeBr, xg: [0.2, 0.55, 0.85], xgw: 6.0, xgPitch: 1.25, xgWall: P('stone', '#e6d8b0'), xgTrim: P('stone', '#3b2a20'), vent: 'win' },
    door: false, frontFn: facing(1, 0, 10),
    edge: (e, c) => {
      if (e.court) return false;
      const fr = e.fr, tp = P('stone', '#3b2a20');
      F.fq(tp, fr, 0, e.L, 4.05, 4.3, -0.007); F.fq(tp, fr, 0, e.L, c.E - 0.3, c.E, -0.007);
      for (let u = 0.3; u < e.L; u += 0.9) F.fq(tp, fr, u - 0.07, u + 0.07, 4.3, c.E - 0.3, -0.006);
      if (e === c.front) { const u = e.L * 0.38; F.fpoly(C.black, fr, [[u - 1.2, 0], [u + 1.2, 0], [u + 1.2, 2.2], ...Array.from({ length: 7 }, (_, k) => [u + Math.cos(k / 6 * Math.PI) * 1.2, 2.2 + Math.sin(k / 6 * Math.PI) * 1.2])], -0.015); F.archBand(C.ls, fr, u, 2.2, 1.2, 1.5, 0.08); }
      return false;
    },
  });
  // 808 S Lincoln: a 1920s three-storey brick walk-up, two projecting bays under white half-timbered gables, a tile strip
  // on the parapet, the door under an arched stone surround
  S.w245487852 = (id) => B(id, {
    n: 4, fh: 2.9, yb: -0.2, gh: 2.4, wall: P('brick', '#6a3a2e'), frontFn: facing(-1, 0, 8),
    win: { w: 0.85, h: 1.45, s: 0.8, bay: 3.0, frame: C.white, mull: true, pair: true, sill: C.ls },
    roof: { type: 'flat', par: 0.8, cope: C.ls, wallP: P('brick', '#6a3a2e') }, door: false,
    skip: (e, k, f, u) => e === S._808,
    edge: (e, c) => { if (e === c.front) S._808 = e; return false; },
    after: (c) => {
      const fe = c.front, fr = fe.fr, L = fe.L, E = c.E;
      for (const t of [0.22, 0.78]) {
        const u = L * t, bw = 5.4, bd = 0.9;
        G.fb(P('brick', '#6a3a2e'), fr, u - bw / 2, u + bw / 2, 0, E - 0.4, -bd, 0.02);
        for (let f = 1; f < 4; f++) { const y = -0.2 + 2.4 + (f - 1) * 2.9; for (const s of [-1, 0, 1]) G.fw(fr, u + s * 1.25, y + 0.75, y + 2.25, 1.0, { frame: C.white, mull: true, sill: C.ls, dep: -bd }); }
        const g0 = fr.P(u - bw / 2, 0, -bd), gf = F.frame(g0[0], g0[2], fr.n[0], fr.n[2]);
        for (let f = 1; f < 4; f++) { const y = -0.2 + 2.4 + (f - 1) * 2.9; for (const s of [-1, 0, 1]) G.fw(gf, bw / 2 + s * 1.25, y + 0.75, y + 2.25, 1.0, { frame: C.white, mull: true, sill: C.ls }); }
        const rise = G.xgable(gf, bw / 2, bw + 0.4, E - 0.4, { pitch: 0.9, mainPitch: 0.6, wallP: C.white, roofP: C.slateDk, trimP: C.white, vent: 'none' });
        for (const s of [-0.8, 0, 0.8]) F.fq(P('stone', '#3b2a20'), gf, bw / 2 + s - 0.06, bw / 2 + s + 0.06, E - 0.4, E - 0.4 + rise * (1 - Math.abs(s) / (bw / 2 + 0.2)) - 0.1, -0.02);
      }
      G.fb(K.tileSh, fr, L * 0.36, L * 0.64, E + 0.5, E + 0.9, -0.3, 0.3);
      const u = L / 2; F.fq(C.door, fr, u - 0.6, u + 0.6, 0.3, 2.5, -0.02); F.archBand(C.ls, fr, u, 2.5, 0.6, 1.0, 0.12); for (const s of [-1, 1]) G.fb(C.ls, fr, u + s * 0.8 - 0.2, u + s * 0.8 + 0.2, 0.3, 2.5, -0.12, 0.02);
      F.steps(C.conc, fr, u - 1.0, u + 1.0, 0.3, 2, 0.3, 0); G.walk(fr, u, 1.6, -0.6, 14);
      for (let f = 1; f < 4; f++) { const y = -0.2 + 2.4 + (f - 1) * 2.9; G.fw(fr, u, y + 0.75, y + 2.25, 0.9, { frame: C.white, mull: true, sill: C.ls }); }
    },
  });
  // 809 W Nevada (2018): brown brick with buff brick bays over a light cast-stone ground floor, tall paired white windows
  S.w904628467 = (id) => B(id, {
    n: 3, fh: 3.0, yb: 0.3, gh: 3.2, wall: K.castSt, upper: { y: 3.5, p: K.bBrown }, accent: { every: 3, off: 1, p: K.bBuff3, y0: 3.5, top: -0.3 },
    win: { w: 0.8, h: 1.75, s: 0.7, bay: 3.2, frame: C.white, rail: 0.5, pair: true, sill: K.castSt },
    bands: [{ y0: 3.35, y1: 3.55, p: K.castSt, out: 0.1 }],
    roof: { type: 'flat', par: 0.6, cope: K.castSt, wallP: K.bBrown }, door: { style: 'canopy' }, canopyP: C.dark,
  });
  // 812 W Nevada: light grey siding with white bands at each floor over parking along Lincoln, recessed balconies, steep
  // front gables with round vents
  S.w245375048 = (id) => s90(id, { sid: K.sLtG, block: K.splitG, open: (e) => e.fr.n[0] > 0.7, recess: true, rail: C.dark, be: 3, bo: 1, xg: [0.25, 0.75], xgw: 7, pitch: 0.7, roofP: C.slateDk, bands: [{ y0: 5.7, y1: 5.85, p: C.white }, { y0: 8.55, y1: 8.7, p: C.white }], frontFn: toward('West Nevada Street', 8) });
  // 905 and 907 W Oregon (and the two small blocks by Lincoln): beige EIFS panels with reveals, small single windows, a
  // mauve stair volume, flat roofs; 905's stair tower carries a glass pyramid skylight
  const eifs = (id, o = {}) => B(id, {
    n: o.n ?? 4, fh: 2.85, yb: 0.1, gh: 2.7, wall: o.wall || K.eifs, lap: true, lapStep: 1.45,
    accent: { every: 4, off: 2, p: K.mauve, y0: 0, top: -0.8 },
    win: { w: 0.95, h: 1.15, s: 1.0, bay: 3.6, frame: C.white, sill: null },
    balc: { every: 4, off: 0, edges: 'fn', fn: (e, c) => e !== c.front && e.L > 10, p: C.metal, rail: C.dark, picket: true, w: 2.2, d: 1.1, from: 1 },
    roof: { type: 'flat', par: 0.4, cope: G.shade(o.wall || K.eifs, 0.92), wallP: o.wall || K.eifs }, door: { style: 'canopy' }, canopyP: C.white, frontFn: o.frontFn,
    after: (c) => {
      if (!o.pyramid) return;
      const fr = c.front.fr, q = fr.P(c.front.L * 0.5, 0, 3.5);
      G.bx(K.mauve, q[0], q[2], 4, 4, c.E, c.E + 1.2);
      const g = new F.THREE.ConeGeometry(2.9, 3.0, 4, 1); g.rotateY(Math.PI / 4); g.translate(q[0], c.E + 1.2 + 1.5, q[2]); F.geo(F.GL, g);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) F.beam(C.white, [q[0] + a * 2.0, c.E + 1.2, q[2] + b * 2.0], [q[0], c.E + 4.2, q[2]], 0.08, 0.08);
    },
  });
  S.w175637437 = (id) => eifs(id, { pyramid: true });
  S.w175637449 = (id) => eifs(id, {});
  S.w175637440 = (id) => eifs(id, { frontFn: toward('South Lincoln Avenue', 8), n: 3, wall: P('stone', '#d4c6b2') });
  S.w175637444 = (id) => eifs(id, { n: 3, wall: P('stone', '#e0d3bd') });
  // 811 W Oregon: red-orange brick, recessed balconies with red vertical-board fronts, a low hip, a red wood fence
  S.w1221802127 = (id) => B(id, {
    n: 3, fh: 2.85, yb: 0.35, gh: 2.85, wall: K.bRedOr, win: { w: 1.2, h: 1.3, s: 0.85, bay: 3.2, frame: C.white, mull: true, sill: C.conc },
    balc: { every: 2, off: 1, edges: 'long', recess: true, rail: P('stone', '#b04a36'), panel: P('stone', '#b04a36'), w: 2.6, from: 0 },
    roof: { type: 'hip', pitch: 0.28, ov: 0.9, p: K.roofBr, fascia: C.bronze }, door: { style: 'plain' },
  });
  // 1108 S Lincoln: a 1930s red-brick block, limestone belt course, multi-pane steel windows, a glass-block stair strip and
  // a maroon flat canopy
  S.w897350467 = (id) => B(id, {
    n: 4, fh: 2.9, yb: -0.3, gh: 2.5, wall: K.bRed2, frontFn: facing(-1, 0, 8),
    win: { w: 1.9, h: 1.55, s: 0.75, bay: 3.4, frame: P('stone', '#e8e8e8'), mull: true, rail: 0.5, sill: C.ls },
    bands: [{ y0: 2.05, y1: 2.35, p: C.ls, out: 0.08 }], roof: { type: 'flat', par: 0.7, cope: C.ls, wallP: K.bRed2 },
    door: { style: 'canopy' }, canopyP: K.maroon,
    after: (c) => { const fr = c.front.fr, u = c.door ? c.door.u : c.front.L / 2; F.fq(P('glass', '-'), fr, u - 0.6, u + 0.6, 3.2, c.E - 0.6, -0.01); for (let y = 3.2; y < c.E - 0.6; y += 0.3) F.fq(C.alu, fr, u - 0.6, u + 0.6, y - 0.02, y + 0.02, -0.015); for (const s of [-0.2, 0.2]) F.fq(C.alu, fr, u + s - 0.02, u + s + 0.02, 3.2, c.E - 0.6, -0.015); },
    skip: (e, k, f, u) => e === S._1108 && f > 0 && Math.abs(u - e.L / 2) < 1.8,
    edge: (e, c) => { if (e === c.front) S._1108 = e; return false; },
  });
  S.w1275406723 = (id) => bs(id, { wall: K.sGreige, acc: K.bTan, roofP: C.shingle });
  S.w622465047 = (id) => w60(id, { brick: K.bBuff3, ac: 0.3, frontFn: facing(-1, 0, 8) });

  // ================================================================ the walk-ups north of Springfield
  S.w556860504 = (id) => s90(id, { sid: K.sBlueG, block: K.bTan2, open: 'back', recess: true, recessP: K.tealBk, be: 3, bo: 1, roofP: C.shingle, pitch: 0.12, frontFn: facing(0, 1, 10),
    after: (c) => G.sign(c.front.fr, 3, -3.5, ['BAILEY', 'APARTMENTS']) });                                                         // 1010 W Springfield
  S.w556865777 = (id) => s90(id, { n: 2, sid: K.sGrey, block: K.splitC, open: 'all', balc: false, pitch: 0.3, gal: (e, c) => back(e, c), galP: K.woodT, galRail: K.woodT });   // 905 W Springfield
  S.w556865779 = (id) => s90(id, { sid: K.sGreige, block: K.splitG, balc: false, pitch: 0.45 });                                     // 903 W Springfield
  S.w556865772 = (id) => s90(id, { sid: K.sTan, block: K.bTan2, open: 'back', recess: true, recessP: K.tealBk, pitch: 0.15 });           // 911 W Springfield
  S.w1318801410 = (id) => nw(id, { wall: K.bOrRed, frame: C.bronze, ww: 1.35, bay: 3.5, lintel: G.shade(K.bOrRed, 0.85), name: '707' });   // 707 W Springfield
  S.w1396004709 = (id) => s90(id, { sid: K.sKhaki, block: K.bTan, baseH: 3.1, balc: false, pitch: 0.4 });
  S.w556865776 = (id) => w60(id, { frontFn: toward('South Gregory Street', 8), brick: K.bBuff, roof: 'low', ac: 0.7, axis: 'x',
    after: (c) => { const fr = c.front.fr; const u = c.front.L * 0.5; F.fq(P('glass', '-'), fr, u - 0.45, u + 0.45, 1.2, c.E - 0.6, -0.01); for (let y = 1.2; y < c.E - 0.6; y += 0.3) F.fq(C.alu, fr, u - 0.45, u + 0.45, y - 0.02, y + 0.02, -0.015); } });  // 102 N Gregory
  S.w556890523 = (id) => w60(id, { brick: K.bTaupe, roof: 'low', gal: 'front', galRail: C.black, gableP: K.sWhite });               // 1004 W Stoughton
  S.w557570971 = (id) => s90(id, { sid: K.sBeige, block: K.bMix, baseH: 3.25, balc: false, ds: 'hood', pitch: 0.42 });                // 908 W Stoughton
  S.w556865787 = (id) => s90(id, { sid: K.sGreyLt, block: K.splitG, balc: false, pitch: 0.5, ds: 'hood' });                          // 907 W Stoughton
  S.w556894867 = (id) => nw(id, { n: 4, wall: K.sWhite, acc: K.cedar, ae: 3, ao: 1, frame: C.black, ww: 1.1, pair: true, name: '1009',
    after: (c) => { const fr = c.front.fr, L = c.front.L; F.fq(K.bCharc, fr, L * 0.38, L * 0.62, 0, c.E, FACE.accent); } });            // 1009 W Stoughton
  S.w557571002 = (id) => w60(id, { brick: K.bRedBr, ac: 0.5, fascia: C.bronze });                                                   // 1102 W Stoughton
  // 1110 W Stoughton ("Stoughton-Goodwin Apartments"): buff brick end walls with raised letters, the long faces in bands
  // of aluminium ribbon windows and white spandrels, a thin dark fascia, a glass stair tower, solid-panel corner balconies
  S.w207763836 = (id) => B(id, {
    n: 3, fh: 2.75, yb: 0.2, gh: 2.75, wall: K.bBuff2, frontFn: toward('West Stoughton Street', 20),
    roof: { type: 'fascia', cope: P('stone', '#5a4535'), fh: 0.35, ov: 0.3, plant: false }, door: false,
    edge: (e, c) => {
      const fr = e.fr, L = e.L;
      if (L < 22) { if (dotN(e, c.edges.find(q => q.fr.n[0] < -0.7) || e) > 0.7) F.letters(P('stone', '#8a8580'), fr, 'STOUGHTON - GOODWIN', L / 2, 6.3, 0.32, 0.36, -0.02, 0.14); return true; }
      const u = L / 2;
      for (let f = 0; f < 3; f++) { const y = 0.2 + f * 2.75; for (const [a, b] of [[0.6, u - 1.6], [u + 1.6, L - 0.6]]) { F.fq(C.white, fr, a, b, y, y + 0.95, FACE.lap); G.lap(fr, a, b, y, y + 0.95, C.white, 0.3, FACE.lap); F.fq(F.GL, fr, a, b, y + 0.95, y + 2.5, -0.015); for (let uu = a + 1.5; uu < b; uu += 1.5) F.fq(C.alu, fr, uu - 0.04, uu + 0.04, y + 0.95, y + 2.5, -0.027); F.fq(C.alu, fr, a, b, y + 2.5, y + 2.6, -0.02); } }
      if (e === c.front) {
        F.fq(F.GL, fr, u - 1.5, u + 1.5, 0.2, c.E - 0.4, -0.015); for (let y = 0.2; y < c.E; y += 1.375) F.fq(C.dark, fr, u - 1.5, u + 1.5, y - 0.04, y + 0.04, -0.02); for (const s of [-1.5, 0, 1.5]) F.fq(C.dark, fr, u + s - 0.05, u + s + 0.05, 0.2, c.E - 0.4, -0.02);
        G.fb(C.alu, fr, u - 2, u + 2, 2.7, 2.85, -1.4, 0); F.steps(C.conc, fr, u - 1.2, u + 1.2, 0.6, 4, 0.3, 0); G.walk(fr, u, 2.0, -1.2, 14);
        for (const ua of [1.6, L - 1.6]) for (let f = 1; f < 3; f++) { const y = 0.2 + f * 2.75; G.fb(C.white, fr, ua - 1.4, ua + 1.4, y - 0.1, y + 1.0, -1.4, 0); }
      }
      return true;
    },
  });
  S.w1396004708 = (id) => s90(id, { sid: K.sBeige, block: K.bRedBr, baseH: 3.1, balc: false, xg: [0.5], pitch: 0.4 });
  S.w556890515 = (id) => s90(id, { n: 4, sid: K.sPale, block: K.splitF, balc: false, xg: [0.2, 0.8], xgw: 7, ac: 0.6, ds: 'canopy', pitch: 0.4, frontFn: toward('West Main Street', 10) });   // 1007 W Main
  S.w556890518 = (id) => s90(id, { frontFn: toward('West Main Street', 8), n: 4, sid: K.sGrey, block: K.stoneDk, baseH: 1.0, be: 2, bo: 0, hip: true, pitch: 0.4, roofP: C.slateDk });  // 1003 W Main
  S.w557571035 = (id) => w60(id, { brick: K.bOrange, roof: 'low', ac: 0.5 });                                                       // 1103 W Main
  S.w557571031 = (id) => w60(id, { n: 3, brick: K.bOrange, roof: 'low', gal: 'back', galRail: C.white, ac: 0.4 });                   // 1105 W Main
  // Lincoln Place (305 N Lincoln and its two sister buildings): cream siding with dark red-brown brick piers, recessed
  // balconies with white rails, dark bronze window walls, a low dark-brown fascia
  const lp = (id) => bs(id, { wall: K.sCream, acc: K.bRedBr, ae: 3, ao: 1, flat: true, frame: C.bronze, rail: C.white, frontFn: toward({ w556894847: 'North Lincoln Avenue', w556894846: 'West Main Street', w556894845: 'North Gregory Street' }[id], 10) });
  S.w556894847 = lp; S.w556894846 = lp; S.w556894845 = lp;
  S.w557146413 = (id) => s90(id, { sid: K.sGreyLt, block: K.sGreyLt, balc: false, xg: [0.12, 0.5, 0.88], xgw: 6.5, pitch: 0.4, roofP: K.roofGr });    // 1002 W Clark
  S.r7953024 = (id) => bs(id, { wall: K.bRedBr, acc: K.sWhite, ae: 1, ao: 0, aw: 1.9, lap: false, balc: false, xg: [0.22, 0.78], xgw: 9, pitch: 0.28, roofP: C.shingle,
    after: (c) => { const fr = c.front.fr, u = c.front.L / 2; F.fq(C.shadow, fr, u - 2.2, u + 2.2, 0, c.E - 0.3, -0.006); for (let f = 1; f < 3; f++) { const y = 0.5 + f * 2.8; G.fb(P('stone', '#8b2c22'), fr, u - 2.0, u + 2.0, y - 0.1, y + 1.0, -0.9, 0); } } });   // 1010 W Clark
  S.w556894858 = (id) => bs(id, { wall: K.sWhite, acc: K.bTan, ae: 3, ao: 1, roofP: K.roofBr, rail: P('stone', '#9aa0a6'), solid: true });   // 1007 W Clark
  S.w556894859 = (id) => bs(id, { wall: K.sWhite, acc: K.bTan, ae: 2, ao: 0, roofP: K.roofBr, fascia: K.roofBr, rail: P('stone', '#9aa0a6'), solid: true });   // 1009 W Clark
  S.w557146410 = (id) => bs(id, { wall: K.bTan, acc: K.sGreyBl, ae: 2, ao: 1, roofP: K.roofBr, rail: K.sGreyBl, solid: true });      // 1012 W Clark
  S.w651220121 = (id) => w60(id, { n: 2, brick: K.bRedBr, roof: 'low', gal: 'front', galRail: C.white });                          // "817"
  S.w651220118 = (id) => w60(id, { n: 2, brick: K.bTan, roof: 'low', ac: 0.4 });                                                   // "819"
  S.w651220218 = (id) => B(id, {
    n: 1, fh: 2.8, yb: 0, gh: 2.8, E: 3.0, wall: P('stone', '#e6e0d0'), door: false, grounds: false, roof: { type: 'fascia', cope: C.white, fh: 0.3, plant: false },
    edge: (e) => { if (e.L > 8) { const nd = Math.floor(e.L / 3.2); for (let k = 0; k < nd; k++) { const u = (k + 0.5) * e.L / nd; F.fq(C.white, e.fr, u - 1.3, u + 1.3, 0, 2.2, -0.015); for (let y = 0.45; y < 2.1; y += 0.45) F.fq(C.alu, e.fr, u - 1.25, u + 1.25, y - 0.02, y + 0.02, -0.02); } } return true; },
  });
  S.w651220130 = (id) => w60(id, { n: 2, brick: K.bTan, roof: 'low', ac: 0.3 });
  S.w556894860 = (id) => s90(id, { sid: K.sTan, acc: K.sSage, ae: 2, ao: 0, block: K.splitF, open: 'all', be: 2, bo: 1, pair: true, pitch: 0.3 });   // 306 N Harvey
  S.w556890508 = (id) => s90(id, { n: 2, sid: K.sGrey, block: K.bRedBr, open: 'long', balc: false, pitch: 0.3 });                   // 208 N Harvey
  S.w556890507 = (id) => s90(id, { sid: K.sKhaki, block: P('stone', '#c8bea8'), open: 'back', balc: false, xg: [0.3], pitch: 0.4, roofP: P('roof', '#6a5e52') });   // 204 N Harvey
  // 402 N Gregory (CPM): light grey stucco, two steep front gable wings either side of a maroon-roofed centre with a
  // shed dormer, an arched drive tunnel to the back lot
  S.w245375023 = (id) => B(id, {
    n: 3, fh: 2.9, yb: 0.35, gh: 2.9, wall: K.stuccoG, lap: true, lapStep: 2.9, frontFn: facing(-1, 0, 20),
    win: { w: 0.9, h: 1.3, s: 0.85, bay: 2.7, frame: C.white, sill: C.white, pair: true },
    balc: { every: 4, off: 0, edges: 'front', recess: true, rail: P('stone', '#4a5a58'), picket: true, w: 2.0, from: 1 },
    roof: { type: 'gable', pitch: 0.7, p: K.roofMar, xg: [0.13, 0.87], xgw: 8.5, xgPitch: 1.5, xgTrim: C.white, vent: 'win' }, door: false,
    skip: (e, k, f, u) => e === S._402 && f === 0 && Math.abs(u - e.L / 2) < 2.6,
    edge: (e, c) => { if (e === c.front) { S._402 = e; const u = e.L / 2; F.fpoly(C.black, e.fr, [[u - 2.0, 0], [u + 2.0, 0], [u + 2.0, 2.4], ...Array.from({ length: 7 }, (_, k) => [u + Math.cos(k / 6 * Math.PI) * 2.0, 2.4 + Math.sin(k / 6 * Math.PI) * 1.2])], -0.01); F.letters(C.dark, e.fr, 'CPM', u, 4.0, 0.4, 0.45, -0.02, 0.15); G.pad(C.conc, e.fr, u - 2.2, u + 2.2, 0, -10, 0.04); } return false; },
  });
  S.w556890524 = (id) => s90(id, { frontFn: toward('North Gregory Street', 8), sid: K.sGreige, block: P('stone', '#bcb3a3'), open: 'long', balc: false, pitch: 0.42, roofP: C.shingle });   // 203 N Gregory
  S.w1312435595 = (id) => s90(id, { sid: K.sGreyLt, block: K.bTan, baseH: 3.1, balc: false, pitch: 0.4 });
  S.w1312435597 = (id) => w60(id, { brick: K.bRedBr, roof: 'low', gal: 'back', galRail: C.black });
  S.w1312435598 = (id) => bs(id, { wall: K.sBeige, acc: K.bTan, ae: 4, ao: 1, roofP: C.shingle, xg: [0.25, 0.5, 0.75], xgw: 6 });

  // ================================================================ shops, offices, Carle
  // 901 W University (2009 office): red-brown brick with cast-stone bands, a glazed corner, dark ribbon windows; the
  // bagel shop on the ground floor at Lincoln
  S.w512612026 = (id) => B(id, {
    n: 3, fh: 3.8, yb: 0.15, gh: 4.4, wall: P('brick', '#8a4636'),
    win: { w: 2.8, h: 1.9, s: 0.85, bay: 3.4, frame: C.dark, mull: true, t: 0.07 }, winG: { w: 2.6, h: 2.8, s: 0.4 },
    bands: [{ y0: 4.4, y1: 4.75, p: C.ls, out: 0.08 }, { y0: 0.0, y1: 0.6, p: C.ls }], cornice: { h: 0.6, p: C.ls, out: 0.25 },
    shopOpt: { band: P('stone', '#5a3a22'), letter: P('stone', '#f28c28'), frame: C.dark },
    roof: { type: 'flat', par: 0.9, cope: C.ls, wallP: P('brick', '#8a4636') }, door: { style: 'canopy', name: '901' }, canopyP: C.dark,
  });
  // Burger King (1106 W University): brown brick base, tan upper walls, a red parapet band with the name, big windows,
  // a drive-through lane round the back with a menu board
  S.w265352287 = (id) => B(id, {
    n: 1, fh: 4.8, yb: 0.1, gh: 4.8, E: 5.4, wall: K.bkBrown, upper: { y: 3.0, p: K.eifsTan },
    win: { w: 2.4, h: 1.9, s: 0.7, bay: 3.2, frame: C.dark, mull: true }, shopOpt: { band: K.bkRed, letter: C.white, frame: C.dark, y1: 2.9 },
    roof: { type: 'flat', par: 0.8, cope: K.bkRed, wallP: K.eifsTan }, door: false,
    skip: (e, k, f) => G.shops(id).length > 0 && e === S._bk,
    edge: (e, c) => { if (G.shops(id).length && !S._bk) { const sp = G.shops(id)[0]; const M = F.L((sp.a[0] + sp.b[0]) / 2, (sp.a[1] + sp.b[1]) / 2); S._bk = G.nearest(c.edges, M)[0]; } F.fq(K.bkRed, e.fr, 0, e.L, c.E - 0.9, c.E, -0.01); return false; },
    after: (c) => {
      const fr = (S._bk || c.front).fr; F.letters(C.white, fr, 'BURGER KING', (S._bk || c.front).L / 2, c.E - 0.75, 0.55, 0.6, -0.02, 0.15);
      const bk = c.edges.find(e => dotN(e, S._bk || c.front) < -0.7) || c.edges[0];
      G.pad(C.asph, bk.fr, -3, bk.L + 3, -0.3, -4.2, 0.035);
      const q = bk.fr.P(bk.L * 0.25, 0, -4.8); G.bx(C.dark, q[0], q[2], 1.6, 0.3, 0.4, 2.2, -Math.atan2(bk.fr.d[2], bk.fr.d[0])); G.bx(C.metal, q[0], q[2], 0.2, 0.2, 0, 0.4); const [wx, wz] = F.W(q[0], q[2]); kit.collideCircle(wx, wz, 0.5, 2.2);
      F.fq(C.dark, bk.fr, bk.L * 0.6 - 0.7, bk.L * 0.6 + 0.7, 1.0, 2.0, -0.02);
    },
  });
  // DQ Grill & Chill (911 W University): stone base, tan and white walls, a red tower with the name, red awning band
  S.w512612025 = (id) => B(id, {
    n: 1, fh: 4.6, yb: 0.1, gh: 4.6, E: 5.0, wall: K.stone, upper: { y: 1.0, p: K.eifsTan },
    win: { w: 2.2, h: 1.9, s: 0.8, bay: 3.0, frame: C.dark, mull: true }, shopOpt: { band: K.dqRed, letter: C.white, frame: C.dark, awning: K.dqRed, y1: 2.9 },
    roof: { type: 'flat', par: 0.6, cope: C.white, wallP: K.eifsTan }, door: false,
    after: (c) => {
      const fr = c.front.fr, u = c.front.L * 0.25;
      G.fb(K.dqRed, fr, u - 2.2, u + 2.2, 3.5, c.E + 2.2, -0.3, 2.0, true); G.fb(C.white, fr, u - 2.3, u + 2.3, c.E + 2.2, c.E + 2.4, -0.4, 2.1, true);
      F.letters(C.white, fr, 'DQ', u, c.E + 0.2, 1.3, 1.25, -0.32, 0.17); F.letters(C.white, fr, 'GRILL & CHILL', c.front.L * 0.65, 3.95, 0.4, 0.42, -0.02, 0.14);
    },
  });
  // Pawn King (1004 W University): a one-storey box, a storefront band behind security bars, the yellow-on-red sign
  S.w284332680 = (id) => B(id, {
    n: 1, fh: 4.6, yb: 0.1, gh: 4.6, E: 5.0, wall: P('stone', '#d9cfbc'), win: { w: 1.6, h: 1.4, s: 1.0, bay: 4.0, frame: C.dark },
    shopOpt: { band: K.dqRed, letter: K.pawnY, frame: C.dark, y1: 3.0, bandH: 1.0 }, base: { h: 0.6, p: C.concDk },
    roof: { type: 'flat', par: 0.9, cope: K.dqRed, wallP: P('stone', '#d9cfbc') }, door: false,
    edge: (e) => { if (G.shops(id).length && G.nearest([e], F.L(...G.shops(id)[0].a))[2] < 3) for (let u = 0.5; u < e.L - 0.4; u += 0.25) F.fq(C.dark, e.fr, u - 0.02, u + 0.02, 0.5, 2.9, -0.08); return false; },
  });
  // the Subway strip (802-810 W University): a one-storey strip of three storefronts under a parapet
  S.w651220228 = (id) => B(id, {
    n: 1, fh: 4.0, yb: 0.1, gh: 4.0, E: 4.6, wall: P('brick', '#9a6a52'), win: { w: 2.6, h: 2.2, s: 0.5, bay: 3.0, frame: C.dark, mull: true },
    shopOpt: { band: P('stone', '#2f3a33'), letter: P('stone', '#f2c230'), frame: C.dark, y1: 3.0 },
    roof: { type: 'flat', par: 0.8, cope: C.ls, wallP: P('brick', '#9a6a52') }, door: false,
    skip: (e, k, f, u) => e === S._sub,
    edge: (e, c) => {
      if (e !== c.front) return false;
      S._sub = e; const us = G.shops(id).map(sp => G.nearest([e], F.L((sp.a[0] + sp.b[0]) / 2, (sp.a[1] + sp.b[1]) / 2))[1]);
      const slots = [0.17, 0.5, 0.83].map(t => e.L * t).filter(u => us.every(q => Math.abs(q - u) > 6)).slice(0, 2);
      for (const u of slots) G.storefront(e.fr, u - 4.8, u + 4.8, null, { y1: 3.0, frame: C.dark });
      return false;
    },
    frontFn: facing(0, 1, 20),
  });
  // Circle K (810 W Green): a light grey box with a red band, full glass front, ice chest and propane cage by the door
  S.w620401496 = (id) => B(id, {
    n: 1, fh: 4.4, yb: 0.1, gh: 4.4, E: 5.0, wall: P('stone', '#e8e8e4'), win: { w: 2.4, h: 2.4, s: 0.4, bay: 3.0, frame: C.dark },
    shopOpt: { band: K.ckRed, letter: C.white, frame: C.dark, y1: 3.1 }, roof: { type: 'flat', par: 0.6, cope: K.ckRed, wallP: P('stone', '#e8e8e4') }, door: false,
    edge: (e, c) => { F.fq(K.ckRed, e.fr, 0, e.L, c.E - 0.7, c.E - 0.25, -0.02); F.fq(K.ckOr, e.fr, 0, e.L, c.E - 0.25, c.E - 0.1, -0.02); return false; },
    after: (c) => {
      const sp = G.shops(id)[0]; if (!sp) return;
      const [e, u] = G.nearest(c.edges, F.L((sp.a[0] + sp.b[0]) / 2, (sp.a[1] + sp.b[1]) / 2)); if (!e) return;
      for (const [du, p, w, h] of [[-3.2, C.white, 1.8, 1.9], [3.2, C.metal, 1.4, 1.6]]) { if (u + du < 0.5 || u + du > e.L - 0.5) continue; G.fb(p, e.fr, u + du - w / 2, u + du + w / 2, 0, h, -0.9, -0.05); G.fcol(e.fr, u + du - w / 2, u + du + w / 2, -0.95, -0.05, h); }
      F.letters(C.white, e.fr, 'ICE', u - 3.2, 1.3, 0.3, 0.32, -0.91, 0.15);
    },
  });
  // ECHO (Carle's pediatric hearing centre): red-orange brick, a two-storey glass corner, the brick drum (the "ear")
  // rising over the parapet, the name on the entry canopy
  S.w651220226 = (id) => off(id, { n: 2, E: 8.6, brick: K.bEcho, cname: 'ECHO', sign: ['CARLE', 'EXPANDING CHILDREN\'S', 'HEARING OPPORTUNITIES'], frontFn: toward('West Park Street', 8),
    after: (c) => {
      const fe = c.front, fr = fe.fr;
      F.fq(F.GL, fr, 0.4, 7.4, 0.5, 8.0, FACE.proud); for (let u = 0.4; u <= 7.5; u += 1.4) F.fq(C.alu, fr, u - 0.05, u + 0.05, 0.5, 8.0, FACE.proud - FACE.step); for (const y of [0.5, 4.2, 8.0]) F.fq(C.alu, fr, 0.4, 7.4, y - 0.06, y + 0.06, FACE.proud - FACE.step);   // over the block's own windows
      const q = fr.P(fe.L - 1.0, 0, 3.2); F.cyl(K.bEcho, 4.0, 4.0, 11.2, q[0], 0, q[2], 14); F.cyl(C.conc, 4.15, 4.15, 0.35, q[0], 11.2, q[2], 14); F.cyl(C.memb, 3.9, 3.9, 0.02, q[0], 11.5, q[2], 14);
      for (const y of [8.62, 9.2]) F.cyl(G.shade(K.bEcho, 0.82), 4.03, 4.03, 0.25, q[0], y, q[2], 14);
      for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + k * 0.5 - 0.6, cx = Math.cos(a), sn = Math.sin(a), g = F.frame(q[0] + cx * 4.02 - sn * 0.3, q[2] + sn * 4.02 + cx * 0.3, cx, sn); F.fq(F.GL, g, 0, 0.6, 2.0, 6.5, -0.01); }
      const [wx, wz] = F.W(q[0], q[2]); kit.collideCircle(wx, wz, 4.0, 11);
    } });
  S.w651220217 = (id) => off(id, { brick: K.bCarle, cname: 'ANDERSON BUILDING' });
  S.w651220216 = (id) => off(id, { brick: K.bCarleB, cname: 'CENTER FOR QUALITY EXCELLENCE', sign: ['CARLE CENTER FOR', 'QUALITY EXCELLENCE'], canopy: P('stone', '#1f4f8a') });
  S.w651220235 = (id) => off(id, { n: 2, E: 8.6, brick: P('brick', '#8e4a3a'), cname: 'CARLE', canopy: P('stone', '#1f4f8a') });
  S.w651220233 = (id) => off(id, { n: 2, E: 7.0, brick: K.bCarleB, gh: 3.4, cname: 'CARLE', canopy: P('stone', '#1f4f8a') });
  S.w651220230 = (id) => off(id, { E: 5.6, brick: P('brick', '#b07a5a'), ww: 1.6, bay: 2.6 });
  // St. Patrick's parish centre (1965): one storey of red brick to match the church, a paved plaza between them
  S.w651220133 = (id) => off(id, { E: 4.6, brick: P('brick', '#8b3a2b'), ww: 1.2, bay: 2.6, cname: 'PARISH CENTER', canopy: C.ls, cope: C.ls });
  // the Department of Dance's Nevada studios: tall single-storey halls under gables, a ribbon of windows down one side,
  // square clerestory lights in the ends
  const dance = (id, sign) => B(id, {
    n: 1, fh: 5.0, yb: 0.2, gh: 5.0, E: 5.6, wall: P('brick', '#c8b8a0'),
    win: { w: 1.1, h: 1.6, s: 0.9, bay: 1.6, frame: P('stone', '#7a5a3c') },
    roof: { type: 'gable', pitch: 0.5, ov: 0.5, p: C.slateDk, gableP: P('brick', '#c8b8a0') }, door: { style: 'canopy', sign }, canopyP: C.dark,
    skip: (e, k) => e.L < 22 && k % 2 === 1,
  });
  S.w175628246 = (id) => dance(id, ['NEVADA DANCE STUDIOS']);
  S.w175628233 = (id) => dance(id, null);
  // Elm & Busey (Lincolnshire): white vinyl siding over tuck-under parking, white exterior stairs and walkways, round
  // porthole windows in the gables, blue awnings
  const elm = (id) => s90(id, { n: 2, sid: K.sWhite, block: K.splitF, open: (e, c) => back(e, c), balc: false, pitch: 0.35, gal: isFront, galP: C.white, galRail: C.white, roofP: K.roofGr });
  S.w1549475898 = elm; S.w1549475899 = elm;
  S.w1549475896 = (id) => s90(id, { n: 2, sid: K.sWhite, block: K.splitF, open: 'back', be: 2, bo: 0, pitch: 0.4, roofP: K.roofGr });
  // Nabor House (1002 S Lincoln, a 2012 modular build): plain beige siding over a brick base, a hip roof, a small porch
  S.w406509750 = (id) => s90(id, { sid: K.sBeige, block: K.bRedBr, baseH: 1.0, balc: false, hip: true, pitch: 0.45, ds: 'gable', frontFn: facing(-1, 0, 10) });
  // The Den on University (Green Street Realty, 2020s): panels over brick with balconies (round 10)
  S.w849292769 = (id) => B(id, {
    n: 5, fh: 3.0, yb: 0.3, gh: 4.0, wall: P('stone', '#3e4246'), upper: { y: 4.3, p: P('stone', '#3e4246') },
    win: { w: 1.8, h: 1.75, s: 0.55, bay: 3.8, frame: C.black, mull: true, t: 0.06 }, winG: { w: 2.6, h: 2.6, s: 0.3 },
    accent: { every: 3, off: 1, p: C.panW, y0: 4.3, top: 0.2 }, bands: [{ y0: 4.1, y1: 4.35, p: C.panC }],
    roof: { type: 'flat', par: 0.9, cope: C.metal, p: C.membDk }, balc: { every: 3, off: 1, edges: 'long', p: C.panC, rail: C.black, glass: true, w: 2.6, d: 1.4 },
    door: { style: 'canopy', name: 'THE DEN' }, canopyP: C.panC,
  });
  return S;
}

// ================================================================================== the Lincoln Avenue houses
function* houses(F, G, C, kit) {
  const P = F.P;
  const facing = (nx, nz, minL = 6) => (edges) => { const c = edges.filter(e => e.L >= minL && !e.court), d = (e) => e.fr.n[0] * nx + e.fr.n[2] * nz, best = c.reduce((a, e) => (!a || d(e) > d(a) ? e : a), null); if (!best) return null; const ok = c.filter(e => d(e) > Math.min(0.7, d(best) - 0.05)); return ok.reduce((a, e) => (!a || G.frontDist(e) - e.L * 0.02 < G.frontDist(a) - a.L * 0.02 ? e : a), null); };
  const tryH = (s, extra) => { const t0 = performance.now(); try { const h = G.house(s); if (h && h.front && G.hfr) { const a = F.W(...h.front.a), b = F.W(...h.front.b), o = F.W(0, 0), w = F.W(h.front.fr.n[0], h.front.fr.n[2]); G.hfr[s.id] = [+h.front.L.toFixed(1), Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2), +(w[0] - o[0]).toFixed(2), +(w[1] - o[1]).toFixed(2), 0]; } if (h && extra) extra(h); } catch (e) { console.error('urbana-east house', s.id, e); } (G.hms || (G.hms = {}))[s.id] = +(performance.now() - t0).toFixed(1); };
  const ang = (fr) => -Math.atan2(fr.d[2], fr.d[0]);
  // Kappa Kappa Gamma (1102 S Lincoln, 1928): rough coursed limestone Collegiate Tudor, a steep side-gabled red-brown
  // roof with six gabled dormers, stone-mullioned casement groups, a pointed-arch entry, the curved two-storey bay at the
  // south end with KKG between its floors, a stone end chimney
  const stoneK = P('brick', '#bdb29c');
  tryH({ id: 'w406509766', wall: stoneK, blocks: [P('brick', '#b3a58a'), P('brick', '#d8cdb5'), P('brick', '#a89a80')], trim: P('stone', '#e8e2d4'), sill: P('stone', '#d8cfbd'), lintelP: P('stone', '#d8cfbd'),
    roofType: 'gable', roofP: P('roof', '#6b3a30'), pitch: 1.0, E: 7.4, yb: 0.3, front: 'bay', frontFn: G.toward('West Ohio Street', 20), doorcase: false, doorArch: true, doorArchP: P('stone', '#d8cfbd'),
    rows: [{ y0: 1.3, y1: 2.7, w: 0.7, triple: true }, { y0: 4.3, y1: 5.7, w: 0.7, triple: true }], bay: 4.6, fu: 0.42, bayU: 0.84, dormers: 6, dormerW: 1.7, dormerH: 1.45, dormerWall: P('stone', '#e8e2d4'),
    bayW: 4.2, bayH: 6.8, bayLetters: 'KKG', letterP: P('stone', '#8a6a3a'), bayCapP: P('stone', '#5f8f7a'), chimneys: [], chimFront: [[1.0, 4.35]], chimP: stoneK, gableP: stoneK },
  (h) => {
    if (!h.front) return;
    const fr = h.front.fr;
    F.letters(P('stone', '#8a6a3a'), fr, '1102', 3.0, 3.2, 0.3, 0.32, -0.02, 0.14);
    const q = fr.P(4.6, 0, -4.5); F.cyl(C.black, 0.06, 0.07, 2.2, q[0], 0, q[2], 6); G.bx(P('stone', '#f3dfae'), q[0], q[2], 0.3, 0.3, 2.2, 2.6);
  });
  yield;
  // Alpha Gamma Delta (1106 S Lincoln, 1928, French Eclectic): pale grey-cream brick with stone quoins, a steep flared slate
  // hip, rows of round-arched French doors on the ground floor, the round stair tower at the centre of the front with its
  // conical slate roof, a small steep entry gable, an iron fence round the front beds
  const pale = P('brick', '#b3a993');
  tryH({ id: 'w402039739', wall: pale, trim: P('stone', '#3b2a20'), sill: P('stone', '#e2dccd'), lintelP: P('stone', '#e2dccd'), quoins: P('stone', '#cdc5b2'), roofP: K2(P).slateG, roofType: 'hip', blocks: [P('brick', '#a39985'), P('brick', '#c2b9a5'), P('brick', '#9a917e')], E: 10.4, yb: 0.4, frontFn: G.toward('South Lincoln Avenue', 9),
    rows: [{ y0: 0.6, y1: 2.6, w: 1.1, o: { arch: true } }, { y0: 4.2, y1: 5.9, w: 0.95 }, { y0: 7.3, y1: 8.9, w: 0.95 }], front: 'door', doorcase: false, pitch: 1.15, dormers: 3, shut: P('stone', '#3b2a20'), shutFrom: 1, fu: 0.64,
    chimneys: [[0.1, 0.5]], chimP: pale, turretW: [703.3, 460.9], turretR: 2.3, turretH: 13.6, coneH: 6.2, turretRows: [[1.2, 2.8], [4.6, 6.0], [8.0, 9.4], [11.0, 12.6]] },
  (h) => {
    if (!h.front) return;
    const fr = h.front.fr, L = h.front.L, u = h.fu;
    // small steep entry gable beside the tower
    G.fb(pale, fr, u - 1.6, u + 1.6, 0, 3.4, -1.4, 0.02); F.fq(C.door, fr, u - 0.7, u + 0.7, 0.4, 2.7, -1.42);
    G.xgable(fr, u, 3.4, 3.4, { pitch: 1.3, mainPitch: 0.6, wallP: pale, roofP: K2(P).slateG, trimP: P('stone', '#3b2a20'), vent: 'none', dep: -1.4 });
    F.hq(K2(P).slateG, fr, u - 1.8, u + 1.8, 3.4, -1.6, 0, 1);
    for (let k = 0; k < 4; k++) { const q = fr.P(0.8 + k * (L - 1.6) / 3, 0, -3.2); void q; }
    // iron fence along the front beds
    const a = fr.P(1.0, 0, -3.0), b = fr.P(L - 1.0, 0, -3.0); F.beam(C.black, [a[0], 1.0, a[2]], [b[0], 1.0, b[2]], 0.04, 0.04); F.beam(C.black, [a[0], 0.15, a[2]], [b[0], 0.15, b[2]], 0.04, 0.04);
    for (let t = 0; t <= L - 2; t += 0.35) { const p = fr.P(1.0 + t, 0, -3.0); if (Math.abs(1.0 + t - L * 0.5) < 1.2) continue; G.bx(C.black, p[0], p[2], 0.03, 0.03, 0, 1.0); }
    G.sign(fr, L * 0.25, -5.0, ['ALPHA GAMMA DELTA']);
  });
  yield;
  // Alpha Chi Omega (904 S Lincoln): no photo found; Georgian red brick with a white pedimented portico (round 10's guess)
  tryH({ id: 'r18933808', frontFn: G.toward('South Lincoln Avenue', 6), wall: C.brickRd, trim: C.white, roofP: C.slate, E: 7.6, front: 'portico', pcols: 4, letters: 'AXW', shut: C.dark });
  yield;
  // Delta Zeta (710 W Ohio, Tudor): dark red brick with ragged limestone quoins, a steep hip-and-gable roof, a tall front
  // brick gable with an oculus, the projecting entry bay (white stucco and dark timbers below, a glazed oriel under a
  // copper cap above, DZ on the band between), a huge stepped chimney on the front
  const dzB = P('brick', '#6f3c30'), lsR = P('stone', '#d9d2c2');
  tryH({ id: 'w387284196', wall: dzB, trim: P('stone', '#e8e2d4'), sill: lsR, lintelP: lsR, roofP: K2(P).roofDZ, roofType: 'hipgable', pitch: 1.05, E: 9.6, yb: 0.5,
    rows: [{ y0: 1.4, y1: 2.9, w: 0.75, pair: true }, { y0: 4.5, y1: 5.9, w: 0.7, pair: true }, { y0: 7.4, y1: 8.7, w: 0.65 }], front: 'none', dormers: 4, dormerW: 1.3, dormerWall: dzB, fu: 0.45, chimneys: [] },
  (h) => {
    if (!h.front) return;
    const fr = h.front.fr, L = h.front.L, u = h.fu, sw = P('stone', '#efe9dc'), tb = P('stone', '#3b2a20'), cu = P('stone', '#5f8f7a');
    // entry bay
    G.fb(sw, fr, u - 2.0, u + 2.0, 0, 3.6, -1.6, 0.02);
    for (const s of [-1.9, -0.7, 0.7, 1.9]) F.fq(tb, fr, u + s - 0.09, u + s + 0.09, 0.4, 3.5, -1.62);
    F.fpoly(C.door, fr, [[u - 0.6, 0.5], [u + 0.6, 0.5], [u + 0.6, 2.3], ...Array.from({ length: 7 }, (_, k) => [u + Math.cos(k / 6 * Math.PI) * 0.6, 2.3 + Math.sin(k / 6 * Math.PI) * 0.6])], -1.63);
    F.fq(sw, fr, u - 2.0, u + 2.0, 3.6, 4.4, -1.61); G.greek(C.black, fr, 'DZ', u, 3.75, 0.5, 0.65, -1.63, 0.15);
    G.fb(G.shade(sw, 0.95), fr, u - 1.7, u + 1.7, 4.4, 7.0, -1.9, 0.02);
    for (let k = 0; k < 5; k++) { const uu = u - 1.4 + k * 0.7; F.fq(F.GL, fr, uu - 0.27, uu + 0.27, 4.7, 6.7, -1.92); }
    const q = fr.P(u, 0, -0.9); F.cyl(cu, 0.05, 2.3, 1.8, q[0], 7.0, q[2], 8);
    F.steps(C.conc, fr, u - 1.2, u + 1.2, 0.5, 3, 0.3, -1.6); G.walk(fr, u, 1.6, -2.5, 16);
    // the tall front gable left of centre
    G.xgable(fr, L * 0.25, 6.4, h.E, { pitch: 1.1, mainPitch: 1.05, wallP: dzB, roofP: K2(P).roofDZ, trimP: lsR, vent: 'round' });
    // the stepped chimney
    const cq = fr.P(L * 0.66, 0, -0.5); G.bx(lsR, cq[0], cq[2], 2.4, 1.2, 0, 1.6, ang(fr)); G.bx(dzB, cq[0], cq[2], 2.0, 1.0, 1.6, 6.0, ang(fr)); F.chimney(dzB, lsR, cq[0], cq[2], 1.3, 0.8, 6.0, h.roof.top + 1.6, ang(fr));
    const [wx, wz] = F.W(cq[0], cq[2]); kit.collideCircle(wx, wz, 1.2, 4);
  });
  yield;
  // Alpha Xi Delta (715 W Michigan, 1915, Tudor): red brick below, a white stucco upper floor with close-set oxblood timbers,
  // a purplish slate roof with two front cross gables at the ends and three dormers between, a recessed porch at the centre
  const ox = P('stone', '#7b1e1e');
  tryH({ id: 'w387284200', wall: P('brick', '#8a3d30'), upper: { y: 3.5, p: P('stone', '#f1efe9'), timber: ox, stud: 0.55, cross: true }, trim: ox, sill: ox, lintel: false,
    roofType: 'gable', roofP: K2(P).slateP, pitch: 1.0, E: 6.9, yb: 0.4, frontFn: facing(0, -1, 12), rows: [{ y0: 1.2, y1: 2.6, w: 0.6, triple: true }, { y0: 4.3, y1: 5.6, w: 0.55, triple: true }],
    front: 'none', dormers: 3, dormerW: 1.2, dormerWall: P('stone', '#f1efe9'), chimneys: [[0.6, 0.7]], gableP: P('stone', '#f1efe9') },
  (h) => {
    if (!h.front) return;
    const fr = h.front.fr, L = h.front.L, u = h.fu;
    for (const t of [0.12, 0.88]) {
      const gu = L * t, gw = Math.min(6.5, L * 0.24);
      const rise = G.xgable(fr, gu, gw, h.E, { pitch: 1.2, mainPitch: 1.0, wallP: P('stone', '#f1efe9'), roofP: K2(P).slateP, trimP: ox, vent: 'none' });
      for (let s = -gw / 2 + 0.4; s < gw / 2 - 0.2; s += 0.55) F.fq(ox, fr, gu + s - 0.07, gu + s + 0.07, h.E, h.E + rise * (1 - Math.abs(s) / (gw / 2)) - 0.15, -0.02);
      G.fw(fr, gu, h.E + 0.4, h.E + 1.5, 1.8, { frame: ox, mull: true, dep: -0.01 });
    }
    F.fq(C.shadow, fr, u - 2.4, u + 2.4, 0.4, 3.2, -0.01); F.fpoly(C.door, fr, [[u - 0.6, 0.45], [u + 0.6, 0.45], [u + 0.6, 2.2], [u, 2.7], [u - 0.6, 2.2]], -0.02);
    F.letters(C.white, fr, '715', u, 3.25, 0.2, 0.22, -0.035, 0.14);
    // a low brick terrace wall across the front
    for (const [a, b] of [[1.0, u - 2.5], [u + 2.5, L - 1.0]]) { G.fb(P('brick', '#8a3d30'), fr, a, b, 0, 0.7, -3.4, -3.0); G.fcol(fr, a, b, -3.45, -2.95, 0.7); }
  });
  yield;
  // Gamma Phi Beta (1110 W Nevada): a three-storey, nine-bay Georgian block of red brick, white cornice, black shutters on
  // the upper floors, a low grey hip with end chimneys, a small two-column entry porch, white glazed sunrooms at both ends
  tryH({ id: 'w175621712', wall: P('brick', '#7c3529'), trim: C.white, roofP: K2(P).slateG, roofType: 'hip', E: 10.0, yb: 0.6, pitch: 0.75, dormers: 5, dormerW: 1.2, dormerH: 1.2, bay: 3.0,
    rows: [{ y0: 1.1, y1: 3.0, w: 1.1 }, { y0: 4.3, y1: 5.9, w: 0.95 }, { y0: 7.2, y1: 8.7, w: 0.95 }], shut: C.black, shutFrom: 1, front: 'porch', pcols: 2, pw: 2.6, pd: 1.6, pbalc: false, letters: 'GFB',
    chimneys: [[0.0, 0.5], [0.5, 0.5]] },
  (h) => {
    if (!h.front) return;
    const fr = h.front.fr, L = h.front.L;
    for (const ua of [3.2, L - 3.2]) {
      G.fb(C.white, fr, ua - 2.6, ua + 2.6, 0, 3.4, -3.2, 0.02); G.fb(C.white, fr, ua - 2.75, ua + 2.75, 3.4, 3.65, -3.35, 0.02);
      for (let k = 0; k < 4; k++) { const uu = ua - 1.95 + k * 1.3; F.fq(F.GL, fr, uu - 0.5, uu + 0.5, 0.9, 2.9, -3.21); for (const y of [1.55, 2.2]) F.fq(C.white, fr, uu - 0.5, uu + 0.5, y - 0.025, y + 0.025, -3.22); }
      G.fcol(fr, ua - 2.6, ua + 2.6, -3.2, 0, 3.4);
    }
    const u = h.fu; F.archBand(C.white, fr, u, 5.9, 0.55, 0.75, 0.08);
  });
  yield;
  // 1204 S Lincoln (the former Kappa Delta house, 1918): red brick below an arcaded brick porch and a section of grey
  // square posts, a half-timbered cream upper floor with taupe boards
  tryH({ id: 'w406509765', wall: P('brick', '#8c3b30'), upper: { y: 6.6, p: P('stone', '#ece8dc'), timber: P('stone', '#8a8576'), stud: 1.2, cross: true }, trim: P('stone', '#8a8576'), sill: C.ls, lintel: false,
    roofP: C.slateDk, E: 10.0, yb: 0.6, pitch: 0.8, frontFn: facing(-1, 0, 12), rows: [{ y0: 1.4, y1: 3.1, w: 1.0, pair: true }, { y0: 4.3, y1: 5.8, w: 0.9, pair: true }, { y0: 7.3, y1: 8.8, w: 0.85, pair: true }], front: 'none', dormers: 2 },
  (h) => {
    if (!h.front) return;
    const fr = h.front.fr, L = h.front.L, br = P('brick', '#8c3b30'), dp = 3.0;
    G.fb(br, fr, 0.8, L - 0.8, 0, 0.7, -dp, 0.02); F.hq(C.slateDk, fr, 0.6, L - 0.6, 3.75, -dp - 0.2, 0.05, 1); G.fb(br, fr, 0.6, L - 0.6, 3.3, 3.75, -dp - 0.1, -dp + 0.35);
    F.hq(C.white, fr, 0.6, L - 0.6, 3.3, -dp + 0.35, 0.05, -1); F.hq(C.slateDk, fr, 0.6, L - 0.6, 3.72, -dp - 0.2, -dp - 0.1, -1);   // the porch ceiling, the roof's edge
    for (const [u, s] of [[0.6, -1], [L - 0.6, 1]]) F.sq(br, fr, u, 3.3, 3.75, -dp + 0.35, 0.05, s);
    const arcEnd = L * 0.62;
    for (let u = 0.8; u <= arcEnd + 0.01; u += (arcEnd - 0.8) / 4) { G.fb(br, fr, u - 0.4, u + 0.4, 0.7, 3.3, -dp, -dp + 0.5); const p = fr.P(u, 0, -dp + 0.25), [wx, wz] = F.W(p[0], p[2]); kit.collideCircle(wx, wz, 0.45, 3.3); }
    for (let k = 0; k < 4; k++) { const u = 0.8 + (k + 0.5) * (arcEnd - 0.8) / 4; F.archBand(br, fr, u, 2.2, (arcEnd - 0.8) / 8 - 0.4, (arcEnd - 0.8) / 8 + 0.05, 0.5); }
    for (let u = arcEnd + 1.0; u < L - 0.8; u += 1.3) { const p = fr.P(u, 0, -dp + 0.2); G.bx(P('stone', '#8a8a86'), p[0], p[2], 0.25, 0.25, 0.7, 3.3, ang(fr)); }
    F.steps(C.conc, fr, h.fu - 1.2, h.fu + 1.2, 0.6, 3, 0.3, -dp); G.walk(fr, h.fu, 1.6, -dp - 0.9, 16);
  });
  yield;
  // 805 W Ohio (historic, behind Kappa Kappa Gamma): no photo found; red brick with cream trim, a slate hip and a porch
  tryH({ id: 'w406509763', wall: C.brickRd, trim: C.cream, roofP: C.slate, E: 7.2, front: 'porch', pcols: 4 });
  yield;
  // Institute of Government and Public Affairs (1007 W Nevada): no photo found; a three-storey Georgian house
  tryH({ id: 'w175628240', wall: C.brickRd, trim: C.white, roofP: C.slate, E: 10.4, front: 'porch', pcols: 4, rows: [{ y0: 1.5, y1: 3.1 }, { y0: 4.5, y1: 6.0 }, { y0: 7.4, y1: 8.8 }] });
  yield;
}
const K2c = new Map();
function K2(P) { if (!K2c.size) { K2c.set('slateG', P('roof', '#4a4d52')); K2c.set('roofDZ', P('roof', '#4a3f39')); K2c.set('slateP', P('roof', '#5b4c55')); K2c.set('roofGP', P('roof', '#6d6e6a')); } return Object.fromEntries(K2c); }

// ================================================================================== Gregory Place West and East
function gregoryPlace(F, G, C, kit) {
  for (const [id, west] of [['w175621720', true], ['r19645296', false]]) {
    const yb = 0.2, gh = 4.3, fh = 3.05, n = 4, E = yb + gh + (n - 1) * fh + 0.3;
    const ctx = G.block({
      id, n, fh, yb, gh, E, wall: C.brickRd, phi: 0,
      win: { w: 2.0, h: 1.55, s: 0.75, bay: 3.0, frame: C.white, mull: true, sill: C.cream, lintel: C.cream, lh: 0.2 },
      winG: { w: 1.7, h: 2.3, s: 0.6, pair: false, frame: C.cream, lintel: null },
      bands: [{ y0: yb + gh - 0.45, y1: yb + gh + 0.15, p: C.cream, out: 0.12 }], upper: { y: yb + gh - 0.45, p: C.brickRd }, wallOf: () => C.cream,
      cornice: { h: 0.45, p: C.white, out: 0.25 },
      roof: { type: 'hip', pitch: 0.75, cap: 4.5, p: C.shingle, fascia: C.white, soffit: C.white },
      shopOpt: { band: C.cream, letter: C.brickDk, frame: C.dark, y1: 3.6, bandH: 0.6 },
      door: { style: 'plain', name: west ? null : null, sign: west ? null : 'GREGORY PLACE' },
      treeKinds: ['locust', 'orn', 'maple'],
    });
    if (!ctx) continue;
    // white-trimmed brick gables over the long street fronts
    for (const e of ctx.edges) {
      if (e.L < 30) continue;
      const fd = G.frontDist(e, 2); if (fd > 20) continue;
      const pitch = 0.75;
      for (let u = 9; u < e.L - 6; u += 22) {
        const gw = 6.4, rise = gw / 2 * 1.0, fr = e.fr, back = rise / pitch + 1.2;
        F.fpoly(C.brickRd, fr, [[u - gw / 2, E], [u + gw / 2, E], [u, E + rise]], FACE.accent);   // under the gable window
        for (const s of [-1, 1]) F.sheet(C.shingle, fr.P(u + s * (gw / 2 + 0.35), E - 0.25, -0.35), fr.P(u + s * (gw / 2 + 0.35), E - 0.25 + back * 0.0, back), fr.P(u, E + rise + 0.15, back), fr.P(u, E + rise + 0.15, -0.35), [fr.d[0] * s, 1, fr.d[2] * s]);
        for (const s of [-1, 1]) F.beam(C.white, fr.P(u + s * (gw / 2 + 0.3), E - 0.15, -0.3), fr.P(u, E + rise + 0.05, -0.3), 0.32, 0.22, fr.n);
        G.fw(fr, u, E + 0.3, E + 1.9, 1.0, { frame: C.white, sill: C.cream, rail: 0.6 });
        F.fpoly(C.cream, fr, [[u - 0.5, E + 2.25], [u + 0.5, E + 2.25], [u, E + 2.6]], -0.03);
        // the gable's brick pier down the facade, cream quoins at its edges
        F.fq(C.brickDk, fr, u - gw / 2 + 0.2, u - gw / 2 + 0.55, yb + gh + 0.15, E, FACE.proud); F.fq(C.brickDk, fr, u + gw / 2 - 0.55, u + gw / 2 - 0.2, yb + gh + 0.15, E, FACE.proud);   // over the window edges
      }
    }
    // corner quoins in cream
    for (const e of ctx.edges) if (e.L > 6) for (const u of [0.3, e.L - 0.3]) for (let y = yb + gh + 0.2, k = 0; y < E - 0.7; y += 0.6, k++) F.fq(C.cream, e.fr, u - (k % 2 ? 0.34 : 0.22), u + (k % 2 ? 0.34 : 0.22), y, y + 0.5, -0.025);
  }
}

// ================================================================================== Goodwin Avenue: Bread Company, 710 Mart, Canopy Club
function goodwinRow(F, G, C, kit) {
  const P = F.P;
  // The Bread Company: white stucco, crenellated parapet, dark awning, red doors, a patio of tables on Goodwin
  G.block({
    id: 'w175621688', n: 1, fh: 4.4, yb: 0.1, gh: 4.4, E: 5.6, wall: C.stuccoW, phi: 0, door: false, grounds: false,
    win: { w: 1.3, h: 1.6, s: 1.0, bay: 3.0, frame: C.red }, shopOpt: { band: C.dark, letter: C.white, frame: C.red, awning: C.black, y1: 3.0 },
    roof: { type: 'flat', par: 0.5, cope: C.stuccoW, wallP: C.stuccoW },
    after: (ctx) => {
      for (const e of ctx.edges) { if (e.L < 6) continue; for (let u = 0.3; u < e.L - 0.5; u += 1.2) G.fb(C.stuccoW, e.fr, u, u + 0.55, 6.1, 6.4, 0, 0.3, true); }
      // patio tables on the Goodwin sidewalk, clear of the door at z 73.7
      F.site(0, 0, 0);
      for (const z of [65.6, 68.9, 79.6]) { const x = 292.3; F.cyl(C.dark, 0.45, 0.45, 0.05, x, 0.72, z, 8); F.cyl(C.dark, 0.04, 0.04, 0.72, x, 0, z, 6); for (const s of [-1, 1]) G.bx(C.wood, x, z + s * 0.75, 0.42, 0.42, 0.44, 0.48); kit.collideCircle(x, z, 0.5, 0.8); }
    },
  });
  // The Canopy Club and 710 Mart (Commons photo "Thunderbird Theatre, Urbana", 2026): one long front on Goodwin of brown
  // brick under a deep wood-shake mansard. The marquee stands out of the mansard over the gap between the two outlines,
  // where the way in to the hall behind lies back from the pavement; to its south a big dark window wall under a triangular
  // dormer, to its north the shop's windows.
  const brown = P('brick', '#8f6a4c'), SH = P('roof', '#857c70'), BOARD = P('stone', '#4a2a22'), RED = P('stone', '#6b2226');
  const front = (e) => e.L > 9 && Math.abs(e.fr.n[0] + 1) < 0.1;
  const mans = { type: 'mansard', pitch: 2.6, inset: 1.3, ov: 0.3, p: SH, deck: C.membDk, soffit: C.wood };
  G.block({
    id: 'w643166263', n: 1, fh: 3.8, yb: 0.1, gh: 3.8, E: 4.2, wall: brown, phi: 0, grounds: false, door: false,
    win: { w: 1.4, h: 1.2, s: 1.2, bay: 4.5, frame: C.dark }, roof: mans,
    edge: (e) => {
      if (!front(e)) return false;
      const fr = e.fr;                                  // u runs south along Goodwin, 10 m to the club's way in
      for (const u of [1.7, 3.9]) G.fw(fr, u, 0.9, 2.75, 1.8, { frame: C.dark, mull: true, sill: C.conc });
      G.fdoor(fr, 6.1, 0.1, 1.2, 2.5, { frame: C.dark });
      G.fb(C.black, fr, 1.0, 4.6, 2.95, 3.45, -0.1, 0);
      F.letters(C.white, fr, ' 10 MART', 2.8, 3.06, 0.28, 0.32, -0.11, 0.17);
      F.fpoly(C.white, fr, [[1.555, 3.316], [1.73, 3.316], [1.63, 3.05], [1.68, 3.03], [1.805, 3.33], [1.805, 3.364], [1.555, 3.364]], -0.11);   // (the stroke font has no 7)
      return true;
    },
  });
  G.block({
    id: 'w643166264', n: 1, fh: 3.8, yb: 0.1, gh: 3.8, E: 4.2, wall: brown, phi: 0, grounds: false, door: false,
    win: { w: 1.6, h: 1.4, s: 1.0, bay: 3.4, frame: C.dark, mull: true }, roof: mans,
    edge: (e) => {
      if (!front(e)) return false;
      const fr = e.fr, ud = 12.6;
      // the window wall: dark glass in a dark grid, a low brick sill
      G.fb(C.dark, fr, ud - 4.2, ud + 4.2, 0.35, 3.45, -0.05, 0);
      for (let k = 0; k < 6; k++) for (const [y0, y1] of [[0.45, 2.3], [2.4, 3.35]]) F.fq(F.GL, fr, ud - 4.1 + k * 1.375, ud - 2.8 + k * 1.375, y0, y1, -0.06);
      G.fw(fr, 18.9, 1.0, 2.7, 1.8, { frame: C.dark, sill: C.conc });
      // the dormer: a dark glazed triangle upright in the slope, shingled cheeks running back to it
      const hw = 3.0, y0 = 4.35, y1 = 7.2, dv = -0.34, at = (y) => (y - 4.2) / 2.6 + 0.12;
      F.fpoly(C.dark, fr, [[ud - hw, y0], [ud + hw, y0], [ud, y1]], dv); F.fpoly(F.GL, fr, [[ud - hw + 0.5, y0 + 0.16], [ud + hw - 0.5, y0 + 0.16], [ud, y1 - 0.36]], dv - 0.01);
      for (const u of [-1, 0, 1]) F.fq(C.dark, fr, ud + u - 0.04, ud + u + 0.04, y0 + 0.16, y0 + (u ? 1.6 : 2.4), dv - 0.02);
      for (const s of [-1, 1]) F.tri(SH, fr.P(ud + s * (hw + 0.12), y0 - 0.1, dv - 0.12), fr.P(ud, y1 + 0.12, dv - 0.12), fr.P(ud, y1 + 0.12, at(y1 + 0.12)), [fr.d[0] * s, 1, fr.d[2] * s]);
      return true;
    },
  });
  // the way in: u runs south from z 91 along the pavement's edge of the two fronts
  F.site(0, 0, 0);
  {
    const fr = F.frame(295.05, 91.0, -1, 0), U0 = 0.2, U1 = 6.8, Y0 = 3.75, Y1 = 6.75, D0 = -1.1, uc = 3.32, BD = 2.3;
    // the recess: a brick wall 2.3 m back with the glass doors, red leaves under the marquee's soffit
    F.wall(brown, fr, 2.05, 4.62, 0, Y0, [{ u: uc, w: 1.9, y0: 0.05, y1: 2.75, D: 0.16, noGlass: true }], 0.16, BD);
    F.door(fr, uc, BD + 0.14, { w: 1.9, h: 2.7, y0: 0.05, leaf: 2.2, frameP: C.dark, leafP: P('stone', '#8f2a2c'), pull: 'bar' });
    G.pad(C.paveDk, fr, 2.1, 4.5, BD, -1.5, 0.045);
    { const c = fr.P(uc, 0, BD + 0.5); kit.collideBox(c[0], c[2], 0.8, 2.6, 0, 3.7); }
    { const p = fr.P(uc, 0, 0.4); kit.entrance(p[0], p[2], -1, 0); }
    // the marquee: a brown-boarded box run back into both mansards, its shingled hood, and the sign on its face
    F.fbox(BOARD, fr, U0, U1, Y0, Y1, D0, 4.0);
    const yh = 7.65, dh = 1.5, tilt = [fr.n[0], 2, fr.n[2]];
    F.quad(SH, fr.P(U0 - 0.12, Y1, D0 - 0.15), fr.P(U1 + 0.12, Y1, D0 - 0.15), fr.P(U1 + 0.12, yh, dh), fr.P(U0 - 0.12, yh, dh), tilt);
    for (const [u, s] of [[U0 - 0.12, -1], [U1 + 0.12, 1]]) F.tri(BOARD, fr.P(u, Y1, D0 - 0.15), fr.P(u, yh, dh), fr.P(u, Y1, dh), [fr.d[0] * s, 0, fr.d[2] * s]);
    F.quad(BOARD, fr.P(U0 - 0.12, Y1, dh), fr.P(U1 + 0.12, Y1, dh), fr.P(U1 + 0.12, yh, dh), fr.P(U0 - 0.12, yh, dh), [-fr.n[0], 0, -fr.n[2]]);
    F.hq(BOARD, fr, U0 - 0.12, U1 + 0.12, Y1 - 0.01, D0 - 0.15, D0, -1);
    G.fb(C.black, fr, U0, U1, Y0, Y1 - 0.02, D0 - 0.06, D0);
    F.fq(RED, fr, U0 + 0.12, U1 - 0.12, Y0 + 0.1, Y0 + 0.4, D0 - 0.07);
    const um = (U0 + U1) / 2, d = D0 - 0.07;
    F.letters(RED, fr, 'THE CANOPY CLUB', um, 5.93, 0.46, 0.41, d - 0.01, 0.18);
    F.letters(C.black, fr, 'LIVE MUSIC', um, 4.72, 0.5, 0.46, d - 0.01, 0.17);
    for (const y of [4.52, 5.42]) F.fq(P('stone', '#a9a88a'), fr, U0 + 0.12, U1 - 0.12, y - 0.012, y + 0.012, d - 0.006);
    // the boards and the two poster cases beside the way in are lit from behind after dark: one small mesh of their own
    const pane = [], lite = (hex, u0, u1, y0, y1, dd) => {
      const g = new THREE.BufferGeometry(), q = [fr.P(u0, y0, dd), fr.P(u1, y0, dd), fr.P(u1, y1, dd), fr.P(u0, y1, dd)];
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => q[i]), 3)); g.computeVertexNormals(); kit.tint(g, hex); pane.push(g);
    };
    lite('#e9ebe6', U0 + 0.12, U1 - 0.12, 5.7, Y1 - 0.14, d); lite('#dcdfb0', U0 + 0.12, U1 - 0.12, Y0 + 0.5, 5.6, d);
    for (const u of [1.1, 5.5]) {
      F.fbox(C.black, fr, u - 0.62, u + 0.62, 0.75, 2.55, -0.07, 0.06); lite('#d9d2c2', u - 0.52, u + 0.52, 0.85, 2.45, -0.08);
      for (const [a, b, y0, y1, c] of [[-0.42, 0.42, 1.75, 2.33, '#3b5a78'], [-0.42, -0.05, 1.0, 1.62, '#9a4a35'], [0.05, 0.42, 1.0, 1.62, '#4a5a3a']]) F.fq(P('stone', c), fr, u + a, u + b, y0, y1, -0.09);
    }
    const mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.03 }), (sh) => { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); });
    goodwinRow.lit = kit.merge(pane, mat, { shadow: false });
  }
  // the hall behind them: dark brown brick between piers, a band under the coping, high windows, steel doors out to
  // Nevada Street and the yard behind, plant on the roof
  const hall = P('brick', '#76503f'), pierP = P('brick', '#694536');
  G.block({
    id: 'w175621724', n: 2, fh: 4.2, yb: 0.1, gh: 4.2, E: 9.2, wall: hall, phi: 0, door: false, grounds: false,
    win: { w: 1.6, h: 1.0, s: 2.0, bay: 4.6, frame: C.dark, mull: true, sill: C.conc }, skip: (e, k, f) => f === 0,
    base: { p: C.concDk, h: 0.5 }, cornice: { p: pierP, h: 0.5, out: 0.12 },
    roof: { type: 'flat', par: 0.6, cope: C.dark, wallP: hall },
    edge: (e) => {
      const fr = e.fr, L = e.L; if (L < 8) return false;
      const nb = Math.max(1, Math.round((L - 2) / 4.6)), b = (L - 2) / nb;
      for (let k = 0; k <= nb; k++) G.fb(pierP, fr, 1 + b * k - 0.3, 1 + b * k + 0.3, 0.5, 8.7, -0.12, 0);
      if (fr.n[0] < -0.5) return false;                 // (the shops stand before it on that side)
      for (const k of L > 30 ? [1, nb - 2] : [Math.floor(nb / 2)]) {
        const u = 1 + b * (k + 0.5);
        F.fbox(C.concDk, fr, u - 1.2, u + 1.2, 0, 0.12, -1.3, 0);
        G.fdoor(fr, u, 0.12, 1.9, 2.2, { frame: C.dark, wood: true, leaf: 2.13 });
        F.fbox(C.dark, fr, u - 1.3, u + 1.3, 2.75, 2.9, -1.1, 0.02);
        { const p = fr.P(u, 2.6, -0.5), [x, z] = F.W(p[0], p[2]); kit.lamp(x, 2.6, z, 0.18, 14); }
      }
      if (L > 30) {                                     // the yard side: the club's name over the stage door
        const u = 1 + b * 1.5; G.fb(C.black, fr, u - 1.7, u + 1.7, 3.15, 3.95, -0.14, 0);
        F.letters(C.white, fr, 'CANOPY CLUB', u, 3.58, 0.26, 0.27, -0.15, 0.17); F.letters(C.white, fr, 'STAGE DOOR', u, 3.24, 0.18, 0.2, -0.15, 0.17);
      }
      return false;
    },
  });
}
const GLp = (F) => F.GL;

// ================================================================================== St. Patrick Catholic Church
function stPatrick(F, G, C, kit) {
  const fp = kit.footprint('w358727577'); if (!fp) return;
  F.site(0, 0, 0);
  const P = F.P;
  const BR = P('brick', '#8b3a2b'), BRd = P('brick', '#7a3226'), LS = P('stone', '#d9cfb8'), SL = C.slate;
  const PAR = P('stone', '#cfc6b4'), PARW = P('brick', '#b8a88c');
  // nave: x 844.1..859.7, z -828.5..-794.8 (gable front on Main Street to the south); tower at the SW corner
  const nx0 = 844.1, nx1 = 859.7, nz0 = -828.5, nz1 = -794.8, E = 9.2;
  const tx0 = 844.1, tx1 = 851.3, tz0 = -802.3, tz1 = -794.8;     // tower base
  const pointed = { trim: LS, frameP: P('stone', '#5a4a3a'), sashOpt: { cols: 2, rows: 4, t: 0.08, bar: 0.05, meet: false }, lintel: null, arch: true, D: 0.3 };
  // nave long walls with lancet windows between buttresses
  const side = (fr, L, u0, u1, gables) => {
    const holes = [];
    for (let u = u0 + 2.2; u < u1 - 1.5; u += 4.2) F.win(holes, fr, u, 2.2, 6.0, 1.5, pointed);
    F.wall(BR, fr, 0, L, 0, E, holes, 0.3);
    for (let u = u0 + 0.1; u < u1; u += 4.2) { G.fb(BRd, fr, u - 0.35, u + 0.35, 0, E - 1.2, -0.7, 0.02); G.fb(LS, fr, u - 0.4, u + 0.4, E - 1.4, E - 1.1, -0.8, 0.02); G.fb(LS, fr, u - 0.4, u + 0.4, 3.0, 3.2, -0.78, 0.02); }
    G.fb(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02);
    G.fb(LS, fr, -0.05, L + 0.05, E - 0.3, E, -0.2, 0.02);
    for (const u of gables) { const gw = 3.6; F.fpoly(BR, fr, [[u - gw / 2, E], [u + gw / 2, E], [u, E + 2.2]], -0.02); for (const s of [-1, 1]) F.beam(LS, fr.P(u + s * (gw / 2 + 0.15), E - 0.05, -0.2), fr.P(u, E + 2.3, -0.2), 0.3, 0.22, fr.n); for (const s of [-1, 1]) F.quad(SL, fr.P(u + s * (gw / 2 + 0.2), E, -0.3), fr.P(u + s * (gw / 2 + 0.2), E, 2.0), fr.P(u, E + 2.3, 2.0), fr.P(u, E + 2.3, -0.3), [fr.d[0] * s, 1, fr.d[2] * s]); }
  };
  // west side along Busey: from the tower's north face to the north end
  { const fr = F.frame(nx0, nz0 + 0, -1, 0); /* u runs south from the north corner */ const L = (tz0 - nz0); side(fr, L, 0, L, [6.4, 14.8, 23.2]); }
  // east side of the nave north of the transept, and south of it
  { const fr = F.frame(nx1, -794.8, 1, 0), L = -794.8 - (-802.6); side(fr, L, 0, L, []); }
  { const fr = F.frame(nx1, -819.9, 1, 0), L = -819.9 - nz0; side(fr, L, 0, L, []); }
  // north (altar) end: a plain gable wall with a rose window
  { const fr = F.frame(nx1, nz0, 0, -1), L = nx1 - nx0, h = []; h.push({ circle: true, u: L / 2, y: E + 1.6, r: 1.5 }); F.wall(BR, fr, 0, L, 0, E, []); F.wall(BR, fr, 0, L, E, E + L / 2, h, 0.3, 0, [[0, E], [L, E], [L / 2, E + L / 2]]); F.ringBand(LS, fr, L / 2, E + 1.6, 1.5, 1.8, 0.1); G.fb(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02); }
  // south front on Main Street: east of the tower, the gable front with the great window and doors
  {
    const fr = F.frame(tx1, nz1, 0, 1), L = nx1 - tx1, h = [];
    F.win(h, fr, L / 2, 4.4, 9.8, 3.0, { ...pointed, sashOpt: { cols: 3, rows: 5, t: 0.1, bar: 0.06, meet: false } });
    h.push({ u: L / 2, w: 2.2, y0: 0.4, y1: 2.9, arch: true, noGlass: true });
    const ax = (nx0 + nx1) / 2 - tx1, half = (nx1 - nx0) / 2;
    F.wall(BR, fr, 0, L, 0, E + half, h, 0.35, 0, [[0, 0], [L, 0], [L, E], [ax, E + half], [0, E + half * (1 - ax / half)]]);
    F.fq(P('stone', '#4a3424'), fr, L / 2 - 1.1, L / 2 + 1.1, 0.4, 2.9 + 1.1, 0.35);
    F.archBand(LS, fr, L / 2, 2.9, 1.1, 1.5, 0.14);
    F.archBand(LS, fr, L / 2, 9.8, 1.5, 1.85, 0.12);
    F.beam(LS, fr.P(L + 0.25, E - 0.1, -0.25), fr.P(ax, E + half + 0.15, -0.25), 0.5, 0.3, fr.n);
    G.fb(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02);
    G.fb(BRd, fr, L - 0.7, L + 0.05, 0, E + 0.8, -0.75, 0.02); G.fb(LS, fr, L - 0.75, L + 0.1, E + 0.8, E + 1.6, -0.8, 0.06);
    F.steps(LS, fr, L / 2 - 2.2, L / 2 + 2.2, 0.4, 3, 0.32, 0);
    F.box(LS, tx1 + ax - 0.1, tx1 + ax + 0.1, E + half, E + half + 1.8, nz1 - 0.1, nz1 + 0.1);   // the gable cross
    F.box(LS, tx1 + ax - 0.55, tx1 + ax + 0.55, E + half + 1.1, E + half + 1.3, nz1 - 0.1, nz1 + 0.1);
    G.walk(fr, L / 2, 3.0, -1.0, 14);
    G.hedge(fr, 0.8, L / 2 - 2.6, []); G.hedge(fr, L / 2 + 2.6, L - 0.8, []);
  }
  // nave roof: steep slate gable (ridge north-south)
  {
    const ov = 0.35, half = (nx1 - nx0) / 2, xc = (nx0 + nx1) / 2, yE = E - ov, yR = E + half;
    for (const s of [-1, 1]) {
      const xe = s < 0 ? nx0 - ov : nx1 + ov;
      F.sheet(SL, [xe, yE, nz0 - ov], [xe, yE, nz1 + ov], [xc, yR, nz1 + ov], [xc, yR, nz0 - ov], [s, 1, 0], 0.15);
      F.quad(SL, [xe, yE - 0.2, nz0 - ov], [xe, yE - 0.2, nz1 + ov], [xe, yE, nz1 + ov], [xe, yE, nz0 - ov], [s, 0, 0]);
      for (const z of [nz0 - ov, nz1 + ov]) F.quad(SL, [xe, yE - 0.2, z], [xc, yR - 0.2, z], [xc, yR, z], [xe, yE, z], [0, 0, z < nz0 ? -1 : 1]);
    }
    F.box(SL, xc - 0.12, xc + 0.12, yR - 0.05, yR + 0.12, nz0 - ov, nz1 + ov);
  }
  // transept / chapel wing x 859.7..879, z -819.9..-802.6 with a cross gable (ridge east-west)
  {
    const x0 = 859.7, x1 = 879.0, z0 = -819.9, z1 = -802.6, Et = 8.0;
    for (const [fr, L, gable] of [[F.frame(x0, z1, 0, 1), x1 - x0, false], [F.frame(x1, z0, 0, -1), x1 - x0, false], [F.frame(x1, z1, 1, 0), z1 - z0, true]]) {
      const h = []; for (let u = 2.5; u < L - 1.5; u += 4.0) F.win(h, fr, u, 2.0, 5.0, 1.3, pointed);
      F.wall(BR, fr, 0, L, 0, Et, h, 0.3);
      G.fb(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02); G.fb(LS, fr, -0.05, L + 0.05, Et - 0.3, Et, -0.18, 0.02);
    }
    F.roof(SL, x0 - 7.6, x1, z0, z1, Et, { pitch: 0.95, ov: 0.3, type: 'gable', axis: 'x', gableP: BR, soffit: LS });   // (runs on into the nave's roof)
  }
  // the parish wing x 879..900.7: low, rock-faced stone and buff brick, a grey hipped roof (the modern addition)
  {
    const ring = [[879.0, -818.4], [897.5, -818.5], [897.5, -815.5], [900.7, -815.5], [900.7, -807.6], [897.2, -807.6], [897.2, -804.6], [895.2, -804.7], [895.2, -803.9], [879.0, -803.3]];
    const r = F.wind(ring);
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) continue;
      const fr = F.edge(a, b), L = fr.L; if (Math.abs(a[0] - 879) < 0.2 && Math.abs(b[0] - 879) < 0.2) continue;
      F.wall(PARW, fr, 0, L, 0, 3.8);
      F.fq(PAR, fr, 0, L, 0, 1.3, FACE.accent);   // under the window frames
      if (L > 4) for (let u = 1.6; u < L - 1; u += 2.6) G.fw(fr, u, 1.0, 2.8, 1.6, { frame: C.bronze, mull: true });
    }
    G.slopeRoof(ring, 3.8, { ov: 0.8, inset: 3.5, pitch: 0.45, p: P('roof', '#6d7074'), soffit: C.white, fascia: C.white });
  }
  // the bell tower: brick shaft with stone bands, corner buttresses, belfry with louvred pointed openings, pinnacles,
  // an octagonal slate spire and a cross
  {
    const cx = (tx0 + tx1) / 2, cz = (tz0 + tz1) / 2, w = tx1 - tx0, d = tz1 - tz0, H = 22.5;
    const tring = F.rr(tx0, tx1, tz0, tz1);
    F.ext(BR, tring, 0, H);
    for (const y of [0.9, 9.6, 15.6]) F.ext(LS, F.offset(F.wind(tring), 0.12), y - 0.25, y);
    F.ext(LS, F.offset(F.wind(tring), 0.25), H - 0.6, H);
    // corner buttresses stepping back
    for (const [x, z] of [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]]) {
      G.bx(BRd, x, z, 1.1, 1.1, 0, 9.4); G.bx(LS, x, z, 1.2, 1.2, 9.4, 9.7); G.bx(BRd, x, z, 0.8, 0.8, 9.7, 18.0); G.bx(LS, x, z, 0.9, 0.9, 18.0, 18.3);
      // pinnacle
      G.bx(BR, x, z, 0.7, 0.7, H, H + 1.6); F.cyl(LS, 0.02, 0.5, 2.2, x, H + 1.6, z, 4);
      const [wx, wz] = F.W(x, z); kit.collideCircle(wx, wz, 0.6, 9);
    }
    // faces: door on the south, lancets on the shaft, the belfry openings
    for (const [fr, L] of [[F.frame(tx0, tz1, 0, 1), w], [F.frame(tx0, tz0, -1, 0), d], [F.frame(tx1, tz0, 0, -1), w], [F.frame(tx1, tz1, 1, 0), d]]) {
      const u = L / 2;
      F.fq(C.dark, fr, u - 0.95, u + 0.95, 16.3, 20.3, -0.01);
      F.fpoly(C.dark, fr, Array.from({ length: 9 }, (_, k) => [u + Math.cos(k / 8 * Math.PI) * 0.95, 20.3 + Math.sin(k / 8 * Math.PI) * 0.95]), -0.01);
      for (let y = 16.6; y < 20.4; y += 0.38) F.fq(PAR, fr, u - 0.9, u + 0.9, y, y + 0.1, -0.03);
      F.archBand(LS, fr, u, 20.3, 0.95, 1.3, 0.12);
      F.fq(GLp(F), fr, u - 0.45, u + 0.45, 10.6, 14.0, -0.01); F.archBand(LS, fr, u, 14.0, 0.45, 0.7, 0.08);
    }
    { const fr = F.frame(tx0, tz1, 0, 1), u = w / 2; F.fq(P('stone', '#4a3424'), fr, u - 0.9, u + 0.9, 0.3, 2.9, -0.01); F.fpoly(P('stone', '#4a3424'), fr, Array.from({ length: 9 }, (_, k) => [u + Math.cos(k / 8 * Math.PI) * 0.9, 2.9 + Math.sin(k / 8 * Math.PI) * 0.9]), -0.01); F.archBand(LS, fr, u, 2.9, 0.9, 1.3, 0.14); F.steps(LS, fr, u - 1.6, u + 1.6, 0.3, 2, 0.32, 0); G.walk(fr, u, 2.2, -0.7, 10); }
    // spire
    const sp = new F.THREE.ConeGeometry(w * 0.5, 13.5, 8, 1, true); sp.rotateY(Math.PI / 8); sp.translate(cx, H + 6.75, cz); F.geo(SL, sp);
    F.box(LS, cx - 0.07, cx + 0.07, H + 13.3, H + 15.2, cz - 0.07, cz + 0.07); F.box(LS, cx - 0.5, cx + 0.5, H + 14.4, H + 14.56, cz - 0.07, cz + 0.07);
  }
  // lawn trees along Busey and Main
  F.site(0, 0, 0);
  for (const [x, z] of [[838, -820], [838, -808], [866, -788], [884, -788], [892, -797]]) G.tree(x, z, 10, 'oak');
  G.sign(F.frame(870, -797.5, 0, 1), 0, -1.5, ["ST. PATRICK'S", 'CATHOLIC CHURCH']);
}

// ================================================================================== Central Illinois Mosque
function mosque(F, G, C, kit) {
  const id = 'w138383866', fp = kit.footprint(id); if (!fp) return;
  const P = F.P;
  const ST = P('stone', '#e9e1cf'), RF = P('stone', '#c9a77f'), MAR = P('stone', '#6a2a2a');
  const arched = { trim: ST, sash: false, lintel: null, arch: true, D: 0.18 };
  F.site(0, 0, 0);
  const ring = F.wind(F.fp(id));
  const E1 = 5.0;
  for (const e of G.edges(ring)) {
    const fr = e.fr, L = e.L, h = [];
    const west = Math.abs(e.a[0] - 684.3) < 0.5 && Math.abs(e.b[0] - 684.3) < 0.5;
    if (L > 3) for (let u = 2.4; u < L - 1.6; u += 4.4) {
      const q = fr.P(u, 0, 0); if (west && q[2] > -483 && q[2] < -474) continue;
      for (const s of [-0.48, 0.48]) F.win(h, fr, u + s, 1.3, 3.1, 0.75, arched);
    }
    F.wall(ST, fr, 0, L, 0, E1, h, 0.18);
    G.fb(P('stone', '#d5ccb7'), fr, -0.04, L + 0.04, 0, 0.6, -0.05, 0.02);
    G.fb(P('stone', '#d5ccb7'), fr, -0.12, L + 0.12, E1 - 0.3, E1, -0.15, 0.02, true);
    if (L > 3) for (let u = 2.4; u < L - 1.6; u += 4.4) { const q = fr.P(u, 0, 0); if (west && q[2] > -483 && q[2] < -474) continue; G.fb(P('stone', '#d5ccb7'), fr, u - 1.05, u + 1.05, 1.1, 1.3, -0.06, 0.02); }
  }
  F.flatPoly(C.memb, ring, E1 - 0.05);
  // the two-storey north block (x 684.1..700.6, z -497.3..-481)
  {
    const x0 = 684.1, x1 = 700.6, z0 = -497.3, z1 = -481.0, E2 = 8.8;
    const r = F.rr(x0, x1, z0, z1);
    for (const e of G.edges(F.wind(r))) {
      const fr = e.fr, L = e.L, h = [];
      for (let u = 2.2; u < L - 1.5; u += 3.6) for (const s of [-0.42, 0.42]) F.win(h, fr, u + s, 5.9, 7.4, 0.62, arched);
      F.wall(ST, fr, 0, L, E1 - 0.3, E2, h.map(q => q), 0.18);
      G.fb(P('stone', '#d5ccb7'), fr, -0.12, L + 0.12, E2 - 0.3, E2, -0.15, 0.02, true);
    }
    F.flatPoly(C.memb, r, E2 - 0.05);
    for (let k = 0; k < 2; k++) G.plant(x0 + 5 + k * 6, (z0 + z1) / 2, E2, 2.2, 1.6, 1.0);
  }
  // the rock-faced entrance tower on Lincoln Avenue, with a tiled panel and a crescent finial
  {
    const fr = F.frame(684.1, -482.0, -1, 0), u0 = 0, u1 = 7.2, H = 9.6;   // u runs south from z -482
    G.fb(RF, fr, u0, u1, 0, H, -1.4, 0.3, true);
    for (let y = 0.5; y < H - 0.4; y += 0.55) F.fq(P('stone', '#b8946c'), fr, u0, u1, y, y + 0.05, -1.41);
    G.fb(ST, fr, u0 - 0.1, u1 + 0.1, H - 0.4, H, -1.55, 0.32, true);
    const um = (u0 + u1) / 2;
    F.fq(C.dark, fr, um - 1.0, um + 1.0, 0.45, 3.0, -1.42); F.fq(GLp(F), fr, um - 0.85, um + 0.85, 0.5, 2.8, -1.43); F.fq(C.dark, fr, um - 0.03, um + 0.03, 0.5, 2.8, -1.44);
    G.fb(C.metal, fr, um - 1.6, um + 1.6, 3.1, 3.3, -2.8, -1.4);
    F.fq(P('stone', '#2f5f8a'), fr, um - 1.0, um + 1.0, 4.4, 7.4, -1.42); F.fq(P('stone', '#e6dfc9'), fr, um - 0.8, um + 0.8, 4.6, 7.2, -1.425);
    F.fq(P('stone', '#2f5f8a'), fr, um - 0.55, um + 0.55, 5.0, 6.8, -1.43);
    // crescent on a short mast
    const q = fr.P(um, 0, -0.4); F.cyl(C.alu, 0.04, 0.04, 1.6, q[0], H, q[2], 6); F.sphere(P('stone', '#c8a24a'), 0.22, q[0], H + 1.6, q[2], 8, 6);
    F.steps(C.conc, fr, um - 2.2, um + 2.2, 0.45, 3, 0.32, -1.4);
    G.walk(fr, um, 2.4, -2.4, 14);
    G.sign(fr, um + 6.0, -4.5, ['CENTRAL ILLINOIS MOSQUE', '& ISLAMIC CENTER']);
    G.hedge(fr, -14, -2, [], { t: G.BOXW });
  }
  for (const [x, z] of [[676, -500], [676, -462], [730, -470]]) G.tree(x, z, 10, 'maple');
}

// ================================================================================== Doris Kelley Christopher Hall
function christopher(F, G, C, kit) {
  const LS = F.P('stone', '#e2dac6');
  G.block({
    id: 'r8636142', n: 2, fh: 3.8, yb: 0.5, gh: 4.1, E: 8.6, wall: C.brickRd, phi: 0,
    win: { w: 1.25, h: 2.0, s: 0.75, bay: 3.2, frame: LS, t: 0.22, mull: true, rail: 0.62, sill: LS },
    base: { h: 0.9, p: LS }, bands: [{ y0: 4.25, y1: 4.5, p: LS }], cornice: { h: 0.4, p: LS, out: 0.2 },
    roof: { type: 'hip', pitch: 0.5, cap: 5.5, p: C.slateDk, fascia: LS, soffit: LS },
    door: false, treeKinds: ['oak', 'maple', 'orn'],
    after: (ctx) => {
      // the glass entrance bay on Nevada Street: a full-height curtain wall with a metal canopy and the name
      const fe = ctx.edges.filter(e => e.mz > 3).reduce((a, e) => (e.L > a.L ? e : a));   // the Nevada Street (south) front
      const fr = fe.fr, u = fe.L * 0.5, w = 6.0;
      G.fb(C.brickRd, fr, u - w / 2 - 0.4, u + w / 2 + 0.4, 0, 9.4, -1.2, 0.35, true);
      F.fq(GLp(F), fr, u - w / 2, u + w / 2, 0.5, 9.0, -1.21);
      for (let k = 0; k <= 5; k++) G.fb(C.dark, fr, u - w / 2 + k * w / 5 - 0.05, u - w / 2 + k * w / 5 + 0.05, 0.5, 9.0, -1.32, -1.2);
      for (const y of [2.9, 4.4, 7.0]) G.fb(C.dark, fr, u - w / 2, u + w / 2, y - 0.05, y + 0.05, -1.3, -1.2);
      G.fb(LS, fr, u - w / 2 - 0.5, u + w / 2 + 0.5, 9.4, 9.8, -1.4, 0.4, true);
      G.fb(C.metal, fr, u - 2.6, u + 2.6, 3.0, 3.2, -3.4, -1.2);
      F.letters(C.dark, fr, 'CHRISTOPHER HALL', u, 9.47, 0.26, 0.3, -1.41, 0.14);
      F.steps(LS, fr, u - 2.4, u + 2.4, 0.5, 3, 0.32, -1.2);
      G.walk(fr, u, 3.0, -2.2, 16);
      G.sign(fr, u - 6.5, -4, ['DORIS KELLEY', 'CHRISTOPHER HALL']);
      for (const c of [0.2, 0.75]) { const q = fr.P(fe.L * c, 0, 6); F.chimney(C.brickRd, LS, q[0], q[2], 1.2, 0.8, 8, 12.3); }
    },
  });
}

// ================================================================================== Early Child Development Laboratory
// ================================================================================== the Welcome Corner sign
// The brick monument sign at the south-west corner of Green Street and Lincoln Avenue, put up in June 2025 (Facilities
// and Services Insider, 7 Oct 2025, "New hellos": "large brick monument signs" with bright white letters at Green and
// Lincoln, the Hallene Gateway and University and Wright; its photo of this one looks west along Green with Hendrick
// House across the street). A long low wall of red-brown brick on a concrete base course under a concrete coping,
// square brick piers with concrete caps at the ends (the far pier in the photo; the near one as at University and
// Wright), the name ILLINOIS in white letters on the face to Green Street, and a mulched bed of salvia, white and
// orange annuals in front of it between the wall and the sidewalk, big trees behind. The block I beside the name is
// left off (no logos). Placed behind the Green Street sidewalk, west of the corner walk to Lincoln (inferred from the
// photo: wall about 4 m back from the walk, parallel to the street).
function welcomeCorner(F, kit) {
  F.site(0, 0, 0);
  const { P } = F;
  const brick = P('brick', '#94503c'), conc = P('stone', '#b9b4aa'), base = P('stone', '#a9a49a'), white = P('stone', '#f1f1ec');
  const mulch = P('stone', '#4a3426');
  const xE = 658.6, xW = 645.4, zF = -339.8, T = 0.42, L = xE - xW;
  const fr = F.frame(xE, zF, 0, -1);          // the face to Green Street (north); u runs west from the east end
  const H = 1.36, PW = 0.72;                    // brick top of the wall, pier width
  // wall between the piers: base course, brick, coping overhanging both faces
  F.fbox(base, fr, PW, L - PW, 0, 0.16, -0.03, T + 0.03);
  F.fbox(brick, fr, PW, L - PW, 0.16, H, 0, T);
  F.fbox(conc, fr, PW - 0.02, L - PW + 0.02, H, H + 0.2, -0.06, T + 0.06);
  // end piers, a touch proud of the wall on both faces, with thicker caps
  for (const u0 of [0, L - PW]) {
    F.fbox(base, fr, u0 - 0.03, u0 + PW + 0.03, 0, 0.16, -0.12, T + 0.12);
    F.fbox(brick, fr, u0, u0 + PW, 0.16, H + 0.3, -0.09, T + 0.09);
    F.fbox(conc, fr, u0 - 0.05, u0 + PW + 0.05, H + 0.3, H + 0.46, -0.14, T + 0.14);
    F.fbox(conc, fr, u0 + 0.06, u0 + PW - 0.06, H + 0.46, H + 0.52, -0.08, T + 0.08);
  }
  // the name, white, centred on the wall, standing a few centimetres off the brick
  F.letters(white, fr, 'ILLINOIS', L / 2, 0.48, 0.54, 0.5, -0.035, 0.21);
  kit.collideBox((xE + xW) / 2, zF + T / 2, L, T + 0.2, 0, 1.8);
  // the bed: mulch from the wall to within a step of the sidewalk, its east end cut back from the corner walk
  F.flatPoly(mulch, [[xW - 0.4, zF + 0.05], [xE + 0.4, zF + 0.05], [xE - 0.3, zF - 3.0], [xW - 0.4, zF - 3.0]], 0.035);
  const tints = [[0.72, 0.62, 1.25], [1.35, 1.32, 1.25], [1.45, 0.95, 0.55], [1.4, 0.75, 0.5], [0.72, 0.62, 1.25]];
  let k = 0;
  for (let x = xW + 0.2; x < xE - 0.6; x += 0.75) for (const dz of [-0.75, -1.6, -2.4]) {
    const j = (k * 7 + Math.round(x * 3)) % tints.length; k++;
    kit.shrub(x + ((k * 37) % 5) * 0.06, 0, zF + dz + ((k * 13) % 3) * 0.08, 0.45 + (k % 3) * 0.06, 0.7, tints[j]);
  }
  // dark yews against the piers and a big tree behind the wall
  for (const x of [xE + 0.9, xW - 0.9]) kit.shrub(x, 0, zF - 0.2, 1.3, 1.4, [0.75, 0.85, 0.78]);
  kit.tree(652.5, 0, -334.0, 13, 'oak');
}

function ecdl(F, G, C, kit) {
  const ctx = G.block({
    id: 'w175628227', n: 2, fh: 3.4, yb: 0.2, gh: 3.6, E: 7.6, wall: C.brickOr, phi: 0,
    win: { w: 1.6, h: 1.5, s: 0.8, bay: 3.3, frame: C.white, mull: true, sill: C.ls },
    winG: { w: 2.2, h: 1.7, s: 0.6 },
    base: { h: 0.6, p: C.ls }, bands: [{ y0: 3.7, y1: 3.9, p: C.ls }],
    roof: { type: 'hip', pitch: 0.4, cap: 5, p: C.seamGn, deck: C.seamGn, fascia: C.white, soffit: C.white },
    door: { style: 'gable', sign: ['EARLY CHILD', 'DEVELOPMENT LAB'] }, roofP: C.seamGn,
  });
  if (!ctx) return;
  // the whole fenced yard behind (OSM playground w1374456686, satellite): a picket fence closing on the building, rubber
  // pads under a play tower and a swing frame, a sandbox under a shade sail, and the looping trike path on the lawn
  const D = makeDecals(kit);
  playYard(F, kit, D, {
    fence: [[[518.2, 211.7], [499.6, 211.8], [499.7, 224.4], [519.2, 242.2], [553.2, 241.7], [561.7, 235.1], [561.8, 222.2]]],
    gates: [[536.0, 241.95], [509.0, 211.75]],
    turf: [[518.1, 222.1], [518.2, 211.7], [499.6, 211.8], [499.7, 224.4], [519.2, 242.2], [553.2, 241.7], [561.7, 235.1], [561.8, 222.2]],
    pads: [[[521.0, 225.4], [534.4, 225.4], [534.4, 237.6], [521.0, 237.6]], [[507.2, 219.4], [514.8, 219.4], [514.8, 224.6], [507.2, 224.6]]],
    loop: { cx: 547.5, cz: 231.8, rx: 9.5, rz: 4.6 },
    items: [
      { k: 'tower', x: 527.8, z: 231.4, r: 0 }, { k: 'swing', x: 511.0, z: 222.0, r: 0 },
      { k: 'sandbox', x: 515.0, z: 230.6 }, { k: 'sail', x: 515.2, z: 230.4, r: 0.2 },
      { k: 'spring', x: 522.6, z: 236.4, r: 0.3, c: 'red' }, { k: 'bench', x: 540.0, z: 224.0, r: 0 },
    ],
  });
  ecdl.ground = D.mesh('ecdl-yard-ground');
}

// ================================================================================== Yugo Urbana Illinois
function yugo(F, G, C, kit) {
  G.block({
    id: 'w1172331580', n: 5, fh: 3.0, yb: 0.2, gh: 4.4, wall: C.panC, phi: 0,
    upper: { y: 4.6, pOf: (e) => (e.L > 30 ? C.panW : C.panG) },
    win: { w: 1.7, h: 1.8, s: 0.55, bay: 3.3, frame: C.black, mull: true, t: 0.06 },
    winG: { w: 2.8, h: 3.0, s: 0.3, frame: C.black },
    accent: { every: 4, off: 2, p: C.panWd, y0: 4.6, top: 0.1 },
    bands: [{ y0: 4.4, y1: 4.7, p: C.panC, out: 0.15 }],
    roof: { type: 'flat', par: 1.0, cope: C.panC, p: C.membDk },
    balc: { every: 4, off: 0, edges: 'long', p: C.panC, rail: C.black, glass: true, w: 2.8, d: 1.5 },
    door: { style: 'canopy', name: 'YUGO URBANA' }, canopyP: C.panC,
    shopOpt: { band: C.panC, letter: C.white, frame: C.black },
  });
}

// ================================================================================== churches
function churches(F, G, C, kit) {
  const P = F.P;
  // a brick church with a gabled sanctuary: footprint walls, tall windows, a gable roof on the oriented box
  const church = (id, { wall, E, pitch = 0.9, roofP = C.slateDk, steeple = null, name = null, wing = null }) => {
    const fp = kit.footprint(id); if (!fp) return;
    const phi = F.phiOf(id);
    F.site(fp.cx, fp.cz, phi);
    const ring = F.wind(F.fp(id)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const edges = G.edges(ring), front = G.front(edges, 4);
    for (const e of edges) {
      const h = [], door = e === front && { u: e.L / 2, w: 2.2, y0: 0.3, y1: 2.8, noGlass: true };
      if (e.L > 4) for (let u = 2; u < e.L - 1.5; u += 3.4) if (!door || Math.abs(u - door.u) > 2.2) F.win(h, e.fr, u, 1.2, E - 1.4, 1.1, { trim: C.ls, sash: false, lintel: null, arch: true, D: 0.2 });
      if (door) h.push(door);
      F.wall(wall, e.fr, 0, e.L, 0, E, h, 0.2);
      for (const [a, b] of F.beside(e.L, door, 0, 0.6, 0.05)) G.fb(C.ls, e.fr, a, b, 0, 0.6, -0.08, 0.02);
      if (e === front) {
        const u = e.L / 2; F.door(e.fr, u, 0.18, { w: 2.2, h: 2.5, y0: 0.3, wood: true, frameP: C.door }); G.fb(C.white, e.fr, u - 1.8, u + 1.8, 2.9, 3.15, -1.6, 0.02);
        G.walk(e.fr, u, 2.4, -0.3, 16); G.hedge(e.fr, 1, e.L - 1, [[u - 3, u + 3]]);
        if (name) G.sign(e.fr, u + 5, -3.5, name);
      }
    }
    // an L-shaped plan gets a hip that follows the walls (a box hip would overhang the notch)
    let area = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
    const rect = Math.abs(area / 2) > 0.9 * (x1 - x0) * (z1 - z0);
    let top;
    if (rect) top = F.roof(roofP, x0, x1, z0, z1, E, { pitch, ov: 0.4, type: 'hip', soffit: C.white, fascia: C.white }).yR;
    else top = G.slopeRoof(ring, E, { ov: 0.4, inset: G.safeInset(ring, 6), pitch, p: roofP, soffit: C.white, fascia: C.white }).yT;
    if (steeple) {
      // the steeple rides the ridge at the plan's middle, its shaft run down into the roof so it never floats
      const sx = (x0 + x1) / 2, sz = (z0 + z1) / 2;
      G.bx(C.white, sx, sz, 2.0, 2.0, E, top + 3.0); G.bx(C.white, sx, sz, 2.3, 2.3, top + 3.0, top + 3.3);
      F.cyl(roofP, 0.05, 1.3, 7, sx, top + 3.3, sz, 6);
    }
    if (wing) wing(F, edges, front);
  };
  church('r18885570', { wall: P('brick', '#9a6a4f'), E: 6.2, pitch: 0.75, roofP: C.shingle, name: ['TWIN CITY', 'BIBLE CHURCH'], steeple: [0, 0] });
  // the Twin City Bible Church's small detached building (first OSM part)
  { const fp = kit.footprint('r18885570'); const p0 = fp && fp.parts.find(q => Math.abs(q.cx - fp.cx) > 3); if (p0) { F.site(0, 0, 0); const r = F.wind(p0.outer); for (const e of G.edges(r)) F.wall(P('brick', '#9a6a4f'), e.fr, 0, e.L, 0, 3.2); G.slopeRoof(r, 3.2, { ov: 0.4, inset: 2.0, pitch: 0.6, p: C.shingle }); } }
  church('w742732549', { wall: C.brickRd, E: 5.8, pitch: 0.8, roofP: C.slateDk, steeple: [0, 0], name: ['INSTITUTE OF RELIGION'] });
  church('w507635518', { wall: C.brickBr, E: 6.4, pitch: 1.2, roofP: C.shingle, name: ['FIRST MENNONITE', 'CHURCH'] });
  church('w361073577', { wall: C.brickTan, E: 5.6, pitch: 0.7, roofP: C.shingleBr, name: ['STONE CREEK CHURCH'] });
}

// ================================================================================== parking decks
function deck(F, G, C, kit, id, levels, cars, name) {
  const fp = kit.footprint(id); if (!fp) return;
  F.site(fp.cx, fp.cz, F.phiOf(id));
  const P = F.P;
  const CO = P('stone', '#bdb8ad'), COd = P('stone', '#9d988e'), IN = P('stone', '#3b3d3f');
  const ring = F.wind(F.fp(id)), lh = 3.05;
  const top = levels * lh - lh;   // the roof deck level
  const cores = kit.inset(ring, 5.5), inner = cores[0] || F.offset(ring, -3);
  for (const q of cores) F.ext(IN, q, 0, top - 0.3);   // the shadowed interior seen through the open sides
  for (let k = 0; k < levels; k++) {
    const y = k * lh;
    if (k > 0) F.ext(CO, F.offset(ring, -0.02), y - 0.32, y);
    F.ext(COd, ring, y, y + 1.05, [F.offset(ring, -0.25)]);
    F.ext(CO, F.offset(ring, 0.03), y + 0.9, y + 1.08, [F.offset(ring, -0.28)]);
    if (k > 0 && k < levels - 1) F.flatPoly(IN, F.offset(ring, -0.3), y - 0.33, -1);
  }
  F.flatPoly(P('stone', '#6b6d6e'), F.offset(ring, -0.25), top + 0.01);
  // columns round the edge
  for (const e of G.edges(ring)) {
    const nC = Math.max(1, Math.round(e.L / 8.5));
    for (let k = 0; k <= nC; k++) { const u = Math.min(e.L - 0.4, Math.max(0.4, e.L * k / nC)); G.fb(CO, e.fr, u - 0.3, u + 0.3, 0, top, 0.25, 0.85, true); }   // 10 cm in from the corner: flush there, a side fought the next edge's wall
    // cars nose-in along the inside of each edge, on every level
    if (e.L > 10) for (let k = 0; k < levels; k++) for (let u = 3; u < e.L - 3; u += 2.7) {
      if (hash(id + k + ':' + e.i + ':' + Math.round(u)) > (k === levels - 1 ? 0.45 : 0.68)) continue;
      const q = e.fr.P(u, 0, 3.0), [wx, wz] = F.W(q[0], q[2]);
      const a = Math.atan2(e.fr.n[2], e.fr.n[0]);
      const [ox, oz] = F.W(0, 0), [nx, nz] = F.W(e.fr.n[0], e.fr.n[2]);
      cars.push({ x: wx, y: k * lh + 0.02, z: wz, ang: Math.atan2(nz - oz, nx - ox) });
      void a;
    }
  }
  // a stair tower with a glazed front at the corner nearest the street, light poles on the roof
  const edges = G.edges(ring), fe = G.front(edges);
  if (fe) {
    const fr = fe.fr;
    G.fb(CO, fr, 0.8, 6.2, 0, top + 3.6, -1.5, 3.5, true);
    F.fq(GLp(F), fr, 1.4, 5.6, 0.4, top + 2.8, -1.51);
    for (let y = lh; y < top + 3; y += lh) F.fq(CO, fr, 1.4, 5.6, y - 0.15, y + 0.15, -1.52);
    G.fcol(fr, 0.8, 6.2, -1.5, 3.5, top + 3.6);
    if (name) { G.fb(P('stone', '#1f4f8a'), fr, 2.2, 4.8, top + 1.4, top + 3.2, -1.62, -1.5); F.letters(C.white, fr, name, 3.5, top + 1.75, 1.0, 1.0, -1.63, 0.16); F.letters(C.white, fr, 'PARKING', 3.5, top - 0.5, 0.5, 0.52, -1.52, 0.14); }
    G.walk(fr, 3.5, 2.0, -1.5, 10);
  }
  for (let k = 0; k < 4; k++) { const p = inner[Math.floor(k * inner.length / 4)]; if (!p) continue; F.cyl(C.metal, 0.08, 0.1, 6.5, p[0], top, p[1], 6); G.bx(C.dark, p[0], p[1], 0.9, 0.35, top + 6.5, top + 6.75); }
}
