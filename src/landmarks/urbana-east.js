// Urbana east of campus (round 10): the 121 buildings east of Goodwin and around Lincoln Avenue, from Gregory Drive
// up to University Avenue, that were still procedural boxes. Each is fitted to its OSM outline and dressed from
// Google Street View and the satellite view:
//  - Gregory Place West and East (JSM, 701 and 700 S Gregory St): four storeys of red brick over cream cast-stone
//    storefronts (Kaja, Rosati's, Basil Thai, Subway, Dubai Grill on the west block), paired white windows, cream
//    bands, a grey shingle roof broken by white-trimmed brick gables; the east block round its courtyard.
//  - The Goodwin Avenue row: The Bread Company (white stucco, a crenellated parapet, a dark awning, red doors and a
//    patio), the old Timpone's (painted brick under a wood-shake mansard with a big dormer) and the Canopy Club:
//    a painted-brick music hall behind the white marquee board ("THE CANOPY CLUB / LIVE MUSIC") over its dark entry.
//  - St. Patrick Catholic Church (708 W Main): red brick Gothic Revival, a nave with steep slate roof and limestone-
//    capped buttresses, pointed windows and side gables, the corner bell tower with its louvred belfry, pinnacles
//    and spire, the transept, and the low stone parish wing.
//  - Central Illinois Mosque and Islamic Center: a cream stucco two-storey block with paired arched windows, a rock-
//    faced stone entrance tower with a tiled panel, and the prayer hall turned toward the qibla.
//  - Doris Kelley Christopher Hall: Georgian-modern red brick with limestone window surrounds, a dark hipped roof and
//    a glass entrance bay; the Early Child Development Laboratory with its green roof and fenced playground; IGPA.
//  - The Lincoln Avenue Greek houses: Kappa Kappa Gamma (white brick, red tile roof, the lettered bay), Alpha Gamma
//    Delta (cream stucco chateau with its turret), Alpha Chi Omega, Delta Zeta, Alpha Xi Delta, Gamma Phi Beta and
//    the other historic houses: brick under slate hips with dormers and giant white columned porticos.
//  - Yugo Urbana, The Den on University, 1010 W University, 901 Western and the other new student blocks: panel
//    and brick facades with accent bays and balconies; the 1960s-80s walk-ups (Urbana Commons, Eastview, Europa
//    House, Carriage Lane and Way, CPM Illinois Court and the unnamed ones) in red, tan and buff brick with
//    aluminium windows, fascia or mansard roofs, canopied entries and balconies; storefronts on University Avenue.
//  - F29 and the private deck on University: open concrete parking decks with parked cars.
// Every building gets its entrance, an entry walk out to the street, foundation planting and lawn trees (placed only
// where the map has no street, path, wall or tree). The map footprints keep their collision.
// Draw calls: brick, stone, glass, roof (facade kit) + parked cars = 5.
import { makeFacadeKit } from './facade-kit.js';
import { makeParts } from './urbana-east-parts.js';
import { parkedCars } from './car-kit.js';

// generic blocks: id -> [style, floors, options]
//  w: post-war walk-up (brick, aluminium windows, metal fascia), t: 70s tan brick with a shingle mansard,
//  s: 2000s student block (brick ground floor, siding above, shingle hip), m: new panel-and-brick block,
//  o: low office / clinic, r: retail with the map's storefronts, g: garage row, h: small gabled house
const GEN = {
  r9918015: ['m', 5, { brickBase: 2, acc: 'panW' }], w616022090: ['m', 4, { brickBase: 1, acc: 'panWd', body: 'panG' }],
  r7950437: ['s', 4], w849292769: ['m', 5, { body: 'panC', acc: 'panW' }], r7950438: ['s', 4, { sid: 'sidG' }],
  w651220235: ['o', 2], r17691263: ['m', 4, { brickBase: 1, body: 'panS', acc: 'panC' }], w245375043: ['w', 3, { brick: 'brickTan', balc: true }],
  w1455284410: ['m', 4, { body: 'panG', acc: 'panOr' }], r7963484: ['s', 4, { sid: 'sidBl' }], w138520012: ['w', 6, { brick: 'brickBuff', balc: true }],
  w1318801410: ['w', 3, { brick: 'brickRd' }], w512612026: ['r', 2, { brick: 'brickBr' }], w1312435598: ['w', 3, { brick: 'brickBr' }],
  r7950222: ['s', 4, { sid: 'sidB' }], w556890515: ['t', 3], w557146413: ['w', 3, { brick: 'brickOr' }], w556894845: ['t', 3, { brick: 'brickBr' }],
  w904628467: ['s', 4, { sid: 'sidY' }], w651220233: ['o', 2], w651220230: ['o', 1], r3317417: ['w', 3, { brick: 'brickTan', balc: true }],
  w556860504: ['t', 3, { brick: 'brickTan' }], w138519997: ['w', 6, { brick: 'brickRd', balc: true }], r7953024: ['s', 3, { sid: 'sidW' }],
  w556865777: ['w', 3, { brick: 'brickPale' }], w175628244: ['r', 3, { brick: 'brickRd', hip: true }], w651220226: ['o', 2, { brick: 'brickTan', name: 'ECHO' }],
  w245375051: ['w', 3, { brick: 'brickTan', balc: true }], w1275406727: ['m', 5, { brickBase: 1, body: 'panW', acc: 'panC' }], w1433942349: ['s', 4, { sid: 'sidW' }],
  w620401498: ['w', 3, { brick: 'brickBuff', balc: true }], w264252194: ['t', 3, { brick: 'brickBr' }], w622465047: ['w', 3, { brick: 'brickDk' }],
  w651220121: ['g', 1], w556894860: ['w', 3, { brick: 'brickOr' }], r8603977: ['w', 3, { brick: 'brickRd', balc: true }], w556890518: ['t', 3, { brick: 'brickPale' }],
  w616176653: ['t', 3, { brick: 'brickCh' }], w207763836: ['w', 3, { brick: 'brickTan' }], w716908818: ['s', 4, { sid: 'sidB' }],
  r8603978: ['w', 3, { brick: 'brickDk' }], w556894846: ['w', 3, { brick: 'brickBuff' }], w556894847: ['w', 3, { brick: 'brickRd' }],
  w651220118: ['g', 1], w175628246: ['o', 2, { brick: 'brickRd', name: 'DANCE STUDIO' }], w284332680: ['r', 1, { brick: 'brickTan' }],
  w1433942350: ['s', 4, { sid: 'sidG' }], w1396004708: ['w', 3, { brick: 'brickOr', balc: true }], w556890508: ['w', 3, { brick: 'brickPale' }],
  w245375023: ['w', 3, { brick: 'brickTan' }], w616176654: ['t', 3, { brick: 'brickCh' }], w651220228: ['r', 1, { brick: 'brickBuff' }],
  w175628242: ['w', 3, { brick: 'brickRd', name: 'THE NEVADAN' }], w556890524: ['w', 3, { brick: 'brickBr' }], w556894858: ['w', 3, { brick: 'brickTan' }],
  w651220218: ['g', 1], w1433942352: ['s', 3, { sid: 'sidBl' }], w556894859: ['w', 3, { brick: 'brickDk' }], w175637437: ['w', 3, { brick: 'brickBuff' }],
  w651220217: ['o', 1, { name: 'ANDERSON BUILDING' }], w175637449: ['w', 3, { brick: 'brickBuff' }], w651220216: ['o', 1, { brick: 'brickTan' }],
  w557146410: ['w', 3, { brick: 'brickRd' }], w175628233: ['o', 2, { brick: 'brickRd' }], w556890507: ['w', 3, { brick: 'brickOr' }],
  w1549475898: ['s', 2, { sid: 'sidW' }], w245375050: ['w', 3, { brick: 'brickTan', balc: true }], w556865779: ['w', 3, { brick: 'brickBr' }],
  w556865772: ['w', 3, { brick: 'brickPale' }], w651220133: ['o', 1], w1549475899: ['s', 2, { sid: 'sidB' }], w557571002: ['w', 3, { brick: 'brickDk' }],
  w245375048: ['w', 3, { brick: 'brickBuff' }], w897350467: ['s', 3, { sid: 'sidG' }], w1396004709: ['w', 3, { brick: 'brickTan' }],
  w557571035: ['o', 2, { brick: 'brickBr' }], w175637440: ['o', 2, { brick: 'brickRd' }], w651220130: ['w', 2, { brick: 'brickTan' }],
  w1312435597: ['w', 3, { brick: 'brickOr' }], w557571031: ['w', 3, { brick: 'brickBuff' }], w556890523: ['w', 3, { brick: 'brickRd' }],
  w556865776: ['w', 3, { brick: 'brickTan' }], w1221802127: ['w', 3, { brick: 'brickBr' }], w175637444: ['h', 2, { sid: 'sidW' }],
  w265352287: ['r', 1, { brick: 'brickBr', name: 'BURGER KING' }], w245487852: ['w', 3, { brick: 'brickRd' }], w1312435595: ['w', 3, { brick: 'brickPale' }],
  w556865787: ['w', 3, { brick: 'brickOr' }], w1549475896: ['h', 2, { sid: 'sidY' }], w1275406723: ['s', 3, { sid: 'sidW' }],
  w556894867: ['w', 3, { brick: 'brickBuff' }], w620401496: ['r', 1, { brick: 'brickRd' }], w512612025: ['r', 1, { brick: 'brickTan', red: true }],
  w557570971: ['w', 3, { brick: 'brickTan' }], w406509750: null,
};
const HOUSES = ['w406509765', 'w402039739', 'w406509763', 'r18933808', 'w406509766', 'w175621712', 'w406509750', 'w387284196', 'w387284200', 'w175628240'];
const SPECIAL = ['w137480117', 'w713544481', 'w1172331580', 'r19645296', 'w175621720', 'w175628227', 'r8636142', 'w175621724', 'w643166264', 'w175621688',
  'w358727577', 'w138383866', 'r18885570', 'w742732549', 'w507635518', 'w361073577'];

export const meta = {
  name: 'Urbana east of campus (round 10)',
  osm: [...new Set([...Object.keys(GEN).filter(k => GEN[k]), ...HOUSES, ...SPECIAL])],
};

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };

export function build(kit) {
  const F = makeFacadeKit(kit);
  const G = makeParts(F, kit);
  const C = G.C;
  const cars = [];
  const cnt = () => { let n = 0; for (const B of Object.values(F.BK)) { for (const T of B.t.values()) n += T.length / 9; for (const g of B.g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; } return n; };
  const dbg = {}; let last = 0;
  const run = (name, fn) => { try { fn(); } catch (e) { console.error('urbana-east:', name, e); } const n = cnt(); dbg[name] = Math.round(n - last); last = n; };
  run('houses', () => houses(F, G, C, kit));
  run('gregoryPlace', () => gregoryPlace(F, G, C, kit));
  run('goodwinRow', () => goodwinRow(F, G, C, kit));
  run('stPatrick', () => stPatrick(F, G, C, kit));
  run('mosque', () => mosque(F, G, C, kit));
  run('christopher', () => christopher(F, G, C, kit));
  run('ecdl', () => ecdl(F, G, C, kit));
  run('yugo', () => yugo(F, G, C, kit));
  run('churches', () => churches(F, G, C, kit));
  run('decks', () => { deck(F, G, C, kit, 'w137480117', 5, cars, 'F29'); deck(F, G, C, kit, 'w713544481', 5, cars, null); });
  let gsum = 0; for (const [id, spec] of Object.entries(GEN)) if (spec) { run(id, () => generic(F, G, C, kit, id, spec)); gsum += dbg[id]; delete dbg[id]; }
  dbg.generic = gsum;
  const group = F.finish();
  const pc = parkedCars(kit, cars, { seed: 29, collide: false });
  if (pc) group.add(pc.mesh);
  dbg.total = Math.round(cnt()); dbg.shopF = G.nShopF || 0; dbg.trees = G.nTree; dbg.shrubs = G.nShrub; dbg.cars = cars.length;
  if (typeof window !== 'undefined' && /[?&]debug/.test(window.location.search)) window.__ueStats = dbg;
  return { object: group };
}

// ================================================================================== generic blocks
function generic(F, G, C, kit, id, [sty, n, o = {}]) {
  const v = hash(id);
  const brick = C[o.brick] || [C.brickRd, C.brickTan, C.brickBuff, C.brickBr, C.brickOr][Math.floor(v * 5)];
  if (sty === 'w') {
    const frame = v < 0.5 ? C.alu : C.white;
    G.block({
      id, n, fh: 2.85, yb: 0.45, gh: 2.85, wall: brick,
      win: { w: 1.55, h: 1.35, s: 0.95, bay: 3.3, frame, mull: v > 0.5, sill: C.conc },
      bands: v > 0.7 ? [{ y0: 0.45 + 2.85 - 0.3, y1: 0.45 + 2.85 - 0.1, p: C.conc }] : [],
      base: { h: 0.5, p: C.concDk },
      roof: { type: 'fascia', cope: v < 0.35 ? C.white : v < 0.7 ? C.dark : C.bronze },
      balc: o.balc ? { every: 2, off: 1, edges: 'long', p: C.conc, rail: v < 0.5 ? C.dark : C.white, from: 1, w: 2.4, d: 1.2 } : null,
      door: { style: 'canopy', name: o.name },
    });
  } else if (sty === 't') {
    G.block({
      id, n, fh: 2.9, yb: 0.45, wall: brick,
      win: { w: 1.25, h: 1.4, s: 0.9, bay: 3.0, frame: C.bronze, pair: v > 0.5, sill: C.lsd },
      base: { h: 0.5, p: C.concDk },
      roof: { type: 'mansard', pitch: 2.4, inset: 0.75, ov: 0.25, p: v < 0.5 ? C.shingleBr : C.shingle, soffit: C.bronze },
      door: { style: 'canopy' }, canopyP: C.bronze,
    });
  } else if (sty === 's') {
    const sid = C[o.sid] || C.sidB;
    G.block({
      id, n, fh: 2.95, yb: 0.45, wall: brick, upper: { y: 0.45 + 2.95 + 0.1, p: sid },
      win: { w: 1.1, h: 1.45, s: 0.9, bay: 2.8, frame: C.white, rail: 0.5, sill: C.white, shut: v > 0.6 ? C.green : null },
      bands: [{ y0: 0.45 + 2.95 - 0.05, y1: 0.45 + 2.95 + 0.12, p: C.white }],
      base: { h: 0.5, p: C.concDk },
      roof: { type: 'hip', pitch: 0.42, cap: 4.5, p: v < 0.5 ? C.shingle : C.slateDk, soffit: C.white, fascia: C.white },
      balc: n >= 3 ? { every: 3, off: 1, edges: 'front', p: C.white, rail: C.white, w: 2.2, d: 1.1 } : null,
      door: { style: 'gable' }, roofP: C.shingle,
    });
  } else if (sty === 'm') {
    const body = C[o.body] || C.panG, acc = C[o.acc] || C.panW;
    const by = o.brickBase ? 0.3 + 4.0 + (o.brickBase - 1) * 3.0 : 0;
    G.block({
      id, n, fh: 3.0, yb: 0.3, gh: 4.0, wall: o.brickBase ? (v < 0.5 ? C.brickRd : C.brickCh) : body,
      upper: o.brickBase ? { y: by, p: body } : null,
      win: { w: 1.8, h: 1.75, s: 0.55, bay: 3.8, frame: C.black, mull: true, t: 0.06 },
      winG: { w: 2.6, h: 2.6, s: 0.3 },
      accent: { every: 3, off: 1, p: acc, y0: by || 4.3, top: 0.2 },
      bands: [{ y0: 4.1, y1: 4.35, p: C.panC }],
      roof: { type: 'flat', par: 0.9, cope: C.metal, p: C.membDk },
      balc: { every: 3, off: 1, edges: 'long', p: C.panC, rail: C.black, glass: true, w: 2.6, d: 1.4 },
      door: { style: 'canopy', name: o.name }, canopyP: C.panC,
    });
  } else if (sty === 'o') {
    G.block({
      id, n, fh: 3.6, yb: 0.15, gh: 3.8, wall: brick,
      win: { w: 2.6, h: 1.7, s: 0.9, bay: 3.6, frame: C.bronze, mull: true, t: 0.07, sill: C.conc },
      bands: [{ y0: 3.75, y1: 4.0, p: C.conc }], base: { h: 0.4, p: C.conc },
      roof: { type: 'flat', par: 0.6, cope: C.conc },
      door: { style: 'canopy', name: o.name, sign: o.name ? o.name : null },
    });
  } else if (sty === 'r') {
    G.block({
      id, n, fh: 3.2, yb: 0.12, gh: 4.4, wall: brick,
      win: { w: 1.5, h: 1.6, s: 0.9, bay: 3.2, frame: C.white, sill: C.conc, lintel: o.hip ? C.ls : null },
      winG: { w: 2.6, h: 2.4, s: 0.5, frame: C.dark },
      bands: [{ y0: 4.4, y1: 4.6, p: C.ls }],
      roof: o.hip ? { type: 'hip', pitch: 0.45, p: C.slate, fascia: C.white } : { type: 'flat', par: n > 1 ? 0.6 : 1.2, cope: o.red ? C.red : C.lsd },
      shopOpt: { band: o.red ? C.red : C.dark, awning: o.hip ? C.green : null },
      door: G.shops(id).length ? false : { style: 'plain', name: o.name },
      skip: (e, k, f) => f === 0 && n === 1 && G.shops(id).length > 0,
    });
  } else if (sty === 'g') {
    // a garage / carport row: a low flat-roofed block of overhead doors
    G.block({
      id, n: 1, fh: 2.8, yb: 0, gh: 2.8, E: 3.0, wall: C.brickTan, door: false, grounds: false,
      roof: { type: 'fascia', cope: C.white },
      edge: (e) => { if (e.L > 8) { const nd = Math.floor(e.L / 3.2); for (let k = 0; k < nd; k++) { const u = (k + 0.5) * e.L / nd; F.fq(C.white, e.fr, u - 1.3, u + 1.3, 0, 2.2, -0.015); for (let y = 0.45; y < 2.1; y += 0.45) F.fq(C.alu, e.fr, u - 1.25, u + 1.25, y - 0.02, y + 0.02, -0.02); } } return true; },
    });
  } else if (sty === 'h') {
    const sid = C[o.sid] || C.sidW;
    G.block({
      id, n: 2, fh: 2.8, yb: 0.6, gh: 2.8, E: 6.4, wall: sid,
      win: { w: 0.95, h: 1.45, s: 0.85, bay: 2.8, frame: C.white, rail: 0.5, shut: C.dark },
      base: { h: 0.6, p: C.concDk },
      roof: { type: 'hip', pitch: 0.8, cap: 6, p: C.shingle, fascia: C.white },
      door: { style: 'gable' },
    });
  }
}

// ================================================================================== Greek and Georgian houses
function houses(F, G, C, kit) {
  const tryH = (s) => { try { G.house(s); } catch (e) { console.error('urbana-east house', s.id, e); } };
  // Kappa Kappa Gamma (1102 S Lincoln): white-painted brick, a red tile hip roof with gabled dormers, the two-storey
  // lettered bay beside the door
  tryH({ id: 'w406509766', wall: C.stuccoW, trim: C.white, sill: C.white, lintelP: C.white, roofP: C.tile, E: 7.6, front: 'bay', bayLetters: 'KKG', letterP: C.green, chimneys: [[0.2, 0.5]], chimP: C.stuccoW, pitch: 0.75, shut: C.green });
  // Alpha Gamma Delta (1106 S Lincoln): cream stucco chateau, grey slate, the round corner turret with its cone
  tryH({ id: 'w402039739', wall: C.stucco, trim: C.white, sill: C.ls, roofP: C.slate, E: 8.0, front: 'door', letters: 'AGD', pitch: 1.0, chimneys: [[0.1, 0.4], [0.6, 0.5]], chimP: C.stucco, turretAt: 0.97 });
  // Alpha Chi Omega (904 S Lincoln): Georgian red brick, giant white portico under a pediment
  tryH({ id: 'r18933808', wall: C.brickRd, trim: C.white, roofP: C.slate, E: 7.6, front: 'portico', pcols: 4, letters: 'AXW', shut: C.dark });
  // Delta Zeta (710 W Ohio), Alpha Xi Delta (715 W Michigan), Gamma Phi Beta (1110 W Nevada)
  tryH({ id: 'w387284196', wall: C.brickDk, trim: C.white, roofP: C.slateDk, E: 7.4, front: 'portico', pcols: 6, letters: 'DZ', quoins: C.white });
  tryH({ id: 'w387284200', wall: C.brickOr, trim: C.white, roofP: C.slate, E: 7.6, front: 'portico', pcols: 4, letters: 'AQD', shut: C.green });
  tryH({ id: 'w175621712', wall: C.brickRd, trim: C.white, roofP: C.slateDk, E: 7.4, front: 'portico', pcols: 4, letters: 'GFB', pediment: false, pbalc: true });
  // the other historic houses on Lincoln and Ohio
  tryH({ id: 'w406509765', wall: C.brickBr, trim: C.white, roofP: C.slate, E: 7.4, front: 'portico', pcols: 4, shut: C.dark });
  tryH({ id: 'w406509763', wall: C.brickRd, trim: C.cream, roofP: C.tile, E: 7.2, front: 'porch', pcols: 4 });
  tryH({ id: 'w406509750', wall: C.brickTan, trim: C.white, roofP: C.slateDk, E: 7.4, front: 'portico', pcols: 4, pediment: false, pbalc: true, quoins: C.ls });
  // Institute of Government and Public Affairs (1007 W Nevada): a three-storey Georgian house
  tryH({ id: 'w175628240', wall: C.brickRd, trim: C.white, roofP: C.slate, E: 10.4, front: 'porch', pcols: 4, rows: [{ y0: 1.5, y1: 3.1 }, { y0: 4.5, y1: 6.0 }, { y0: 7.4, y1: 8.8 }] });
}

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
        F.fpoly(C.brickRd, fr, [[u - gw / 2, E], [u + gw / 2, E], [u, E + rise]], -0.02);
        for (const s of [-1, 1]) F.quad(C.shingle, fr.P(u + s * (gw / 2 + 0.35), E - 0.25, -0.35), fr.P(u + s * (gw / 2 + 0.35), E - 0.25 + back * 0.0, back), fr.P(u, E + rise + 0.15, back), fr.P(u, E + rise + 0.15, -0.35), [fr.d[0] * s, 1, fr.d[2] * s]);
        for (const s of [-1, 1]) F.beam(C.white, fr.P(u + s * (gw / 2 + 0.3), E - 0.15, -0.3), fr.P(u, E + rise + 0.05, -0.3), 0.32, 0.22, fr.n);
        G.fw(fr, u, E + 0.3, E + 1.9, 1.0, { frame: C.white, sill: C.cream, rail: 0.6 });
        F.fpoly(C.cream, fr, [[u - 0.5, E + 2.25], [u + 0.5, E + 2.25], [u, E + 2.6]], -0.03);
        // the gable's brick pier down the facade, cream quoins at its edges
        F.fq(C.brickDk, fr, u - gw / 2 + 0.2, u - gw / 2 + 0.55, yb + gh + 0.15, E, -0.03); F.fq(C.brickDk, fr, u + gw / 2 - 0.55, u + gw / 2 - 0.2, yb + gh + 0.15, E, -0.03);
      }
    }
    // corner quoins in cream
    for (const e of ctx.edges) if (e.L > 6) for (const u of [0.3, e.L - 0.3]) for (let y = yb + gh + 0.2, k = 0; y < E - 0.7; y += 0.6, k++) F.fq(C.cream, e.fr, u - (k % 2 ? 0.34 : 0.22), u + (k % 2 ? 0.34 : 0.22), y, y + 0.5, -0.025);
  }
}

// ================================================================================== Goodwin Avenue: Bread Company, Timpone's, Canopy Club
function goodwinRow(F, G, C, kit) {
  const P = F.P;
  const paint = P('brick', '#c9b89a');
  // The Bread Company: white stucco, crenellated parapet, dark awning, red doors, a patio of tables on Goodwin
  G.block({
    id: 'w175621688', n: 1, fh: 4.4, yb: 0.1, gh: 4.4, E: 5.6, wall: C.stuccoW, phi: 0, door: false, grounds: false,
    win: { w: 1.3, h: 1.6, s: 1.0, bay: 3.0, frame: C.red }, shopOpt: { band: C.dark, letter: C.white, frame: C.red, awning: C.black, y1: 3.0 },
    roof: { type: 'flat', par: 0.5, cope: C.stuccoW, wallP: C.stuccoW },
    after: (ctx) => {
      for (const e of ctx.edges) { if (e.L < 6) continue; for (let u = 0.3; u < e.L - 0.5; u += 1.2) F.fbox(C.stuccoW, e.fr, u, u + 0.55, 6.1, 6.4, 0, 0.3); }
      // patio tables on the Goodwin sidewalk, clear of the door at z 73.7
      F.site(0, 0, 0);
      for (const z of [65.6, 68.9, 79.6]) { const x = 292.3; F.cyl(C.dark, 0.45, 0.45, 0.05, x, 0.72, z, 8); F.cyl(C.dark, 0.04, 0.04, 0.72, x, 0, z, 6); for (const s of [-1, 1]) F.boxr(C.wood, x, z + s * 0.75, 0.42, 0.42, 0.44, 0.48); kit.collideCircle(x, z, 0.5, 0.8); }
    },
  });
  // The Canopy Club's front on Goodwin (the old Timpone's outline): cream painted brick under a wood-shake mansard, the
  // white marquee board with red bands across the front, a dark recessed entry with red doors
  const cream = P('brick', '#d8cab0');
  G.block({
    id: 'w643166264', n: 1, fh: 3.8, yb: 0.1, gh: 3.8, E: 4.2, wall: cream, phi: 0, grounds: false, door: false,
    win: { w: 1.6, h: 1.4, s: 1.0, bay: 3.4, frame: C.dark, mull: true },
    roof: { type: 'mansard', pitch: 2.6, inset: 1.3, ov: 0.3, p: C.shake, deck: C.membDk, soffit: C.dark },
    edge: (e) => {
      if (e.L < 15 || Math.abs(e.fr.n[0] + 1) > 0.1) return false;
      const fr = e.fr, L = e.L, a = 6.0, b = 14.5;      // u runs south along Goodwin
      F.fq(C.black, fr, a, b, 0, 3.7, -0.01);
      for (const u of [8.2, 12.3]) { F.fq(C.red, fr, u - 0.9, u + 0.9, 0.05, 2.4, -0.02); F.fq(F.GL, fr, u - 0.35, u + 0.35, 1.2, 2.0, -0.03); }
      F.fbox(C.black, fr, a - 0.3, b + 0.3, 3.5, 3.75, -1.6, 0);
      G.fw(fr, 2.8, 1.0, 2.7, 2.8, { frame: C.dark, mull: true, sill: C.conc });
      G.fw(fr, 17.6, 1.0, 2.7, 2.8, { frame: C.dark, mull: true, sill: C.conc });
      // the marquee
      F.fbox(C.white, fr, 1.2, L - 1.2, 3.9, 7.2, -0.75, -0.2);
      F.fq(C.red, fr, 1.2, L - 1.2, 3.9, 4.35, -0.76); F.fq(C.red, fr, 1.2, L - 1.2, 6.7, 7.2, -0.76);
      F.letters(C.red, fr, 'THE CANOPY CLUB', L / 2, 6.0, 0.5, 0.62, -0.77, 0.14);
      F.letters(C.black, fr, 'LIVE MUSIC', L / 2, 4.75, 0.72, 0.95, -0.77, 0.15);
      F.letters(C.white, fr, 'TONIGHT', L / 2, 4.02, 0.22, 0.3, -0.77, 0.13);
      for (const u of [1.2, L - 1.2]) F.sq(C.white, fr, u, 3.9, 7.2, -0.75, -0.2, u < L / 2 ? -1 : 1);
      F.hq(C.white, fr, 1.2, L - 1.2, 7.2, -0.75, -0.2, 1); F.hq(C.white, fr, 1.2, L - 1.2, 3.9, -0.75, -0.2, -1);
      G.pad(C.paveDk, fr, a, b, 0, -1.6, 0.045);
      return true;
    },
  });
  // the Canopy Club's hall behind: painted brick, a few small windows, rooftop plant
  G.block({
    id: 'w175621724', n: 2, fh: 4.0, yb: 0.1, gh: 4.0, E: 8.6, wall: P('brick', '#8a8378'), phi: 0, door: false, grounds: false,
    win: { w: 1.0, h: 1.0, s: 2.2, bay: 9.0, frame: C.dark },
    roof: { type: 'flat', par: 0.6, cope: C.dark, wallP: P('brick', '#8a8378') },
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
    for (let u = u0 + 0.1; u < u1; u += 4.2) { F.fbox(BRd, fr, u - 0.35, u + 0.35, 0, E - 1.2, -0.7, 0.02); F.fbox(LS, fr, u - 0.4, u + 0.4, E - 1.4, E - 1.1, -0.8, 0.02); F.fbox(LS, fr, u - 0.4, u + 0.4, 3.0, 3.2, -0.78, 0.02); }
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02);
    F.fbox(LS, fr, -0.05, L + 0.05, E - 0.3, E, -0.2, 0.02);
    for (const u of gables) { const gw = 3.6; F.fpoly(BR, fr, [[u - gw / 2, E], [u + gw / 2, E], [u, E + 2.2]], -0.02); for (const s of [-1, 1]) F.beam(LS, fr.P(u + s * (gw / 2 + 0.15), E - 0.05, -0.2), fr.P(u, E + 2.3, -0.2), 0.3, 0.22, fr.n); for (const s of [-1, 1]) F.quad(SL, fr.P(u + s * (gw / 2 + 0.2), E, -0.3), fr.P(u + s * (gw / 2 + 0.2), E, 2.0), fr.P(u, E + 2.3, 2.0), fr.P(u, E + 2.3, -0.3), [fr.d[0] * s, 1, fr.d[2] * s]); }
  };
  // west side along Busey: from the tower's north face to the north end
  { const fr = F.frame(nx0, nz0 + 0, -1, 0); /* u runs south from the north corner */ const L = (tz0 - nz0); side(fr, L, 0, L, [6.4, 14.8, 23.2]); }
  // east side of the nave north of the transept, and south of it
  { const fr = F.frame(nx1, -794.8, 1, 0), L = -794.8 - (-802.6); side(fr, L, 0, L, []); }
  { const fr = F.frame(nx1, -819.9, 1, 0), L = -819.9 - nz0; side(fr, L, 0, L, []); }
  // north (altar) end: a plain gable wall with a rose window
  { const fr = F.frame(nx1, nz0, 0, -1), L = nx1 - nx0, h = []; h.push({ circle: true, u: L / 2, y: E + 1.6, r: 1.5 }); F.wall(BR, fr, 0, L, 0, E, []); F.wall(BR, fr, 0, L, E, E + L / 2, h, 0.3, 0, [[0, E], [L, E], [L / 2, E + L / 2]]); F.ringBand(LS, fr, L / 2, E + 1.6, 1.5, 1.8, 0.1); F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02); }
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
    F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02);
    F.fbox(BRd, fr, L - 0.7, L + 0.05, 0, E + 0.8, -0.75, 0.02); F.fbox(LS, fr, L - 0.75, L + 0.1, E + 0.8, E + 1.6, -0.8, 0.06);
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
      F.quad(SL, [xe, yE, nz0 - ov], [xe, yE, nz1 + ov], [xc, yR, nz1 + ov], [xc, yR, nz0 - ov], [s, 1, 0]);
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
      F.fbox(LS, fr, -0.05, L + 0.05, 0, 0.9, -0.12, 0.02); F.fbox(LS, fr, -0.05, L + 0.05, Et - 0.3, Et, -0.18, 0.02);
    }
    F.roof(SL, x0 - 0.5, x1, z0, z1, Et, { pitch: 0.95, ov: 0.3, type: 'gable', axis: 'x', gableP: BR, soffit: LS });
  }
  // the parish wing x 879..900.7: low, rock-faced stone and buff brick, a grey hipped roof (the modern addition)
  {
    const ring = [[879.0, -818.4], [897.5, -818.5], [897.5, -815.5], [900.7, -815.5], [900.7, -807.6], [897.2, -807.6], [897.2, -804.6], [895.2, -804.7], [895.2, -803.9], [879.0, -803.3]];
    const r = F.wind(ring);
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) continue;
      const fr = F.edge(a, b), L = fr.L; if (Math.abs(a[0] - 879) < 0.2 && Math.abs(b[0] - 879) < 0.2) continue;
      F.wall(PARW, fr, 0, L, 0, 3.8);
      F.fq(PAR, fr, 0, L, 0, 1.3, -0.02);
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
      F.boxr(BRd, x, z, 1.1, 1.1, 0, 9.4); F.boxr(LS, x, z, 1.2, 1.2, 9.4, 9.7); F.boxr(BRd, x, z, 0.8, 0.8, 9.7, 18.0); F.boxr(LS, x, z, 0.9, 0.9, 18.0, 18.3);
      // pinnacle
      F.boxr(BR, x, z, 0.7, 0.7, H, H + 1.6); F.cyl(LS, 0.02, 0.5, 2.2, x, H + 1.6, z, 4);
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
    F.fbox(P('stone', '#d5ccb7'), fr, -0.04, L + 0.04, 0, 0.6, -0.05, 0.02);
    F.fbox(P('stone', '#d5ccb7'), fr, -0.12, L + 0.12, E1 - 0.3, E1, -0.15, 0.02);
    if (L > 3) for (let u = 2.4; u < L - 1.6; u += 4.4) { const q = fr.P(u, 0, 0); if (west && q[2] > -483 && q[2] < -474) continue; F.fbox(P('stone', '#d5ccb7'), fr, u - 1.05, u + 1.05, 1.1, 1.3, -0.06, 0.02); }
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
      F.fbox(P('stone', '#d5ccb7'), fr, -0.12, L + 0.12, E2 - 0.3, E2, -0.15, 0.02);
    }
    F.flatPoly(C.memb, r, E2 - 0.05);
    for (let k = 0; k < 2; k++) G.plant(x0 + 5 + k * 6, (z0 + z1) / 2, E2, 2.2, 1.6, 1.0);
  }
  // the rock-faced entrance tower on Lincoln Avenue, with a tiled panel and a crescent finial
  {
    const fr = F.frame(684.1, -482.0, -1, 0), u0 = 0, u1 = 7.2, H = 9.6;   // u runs south from z -482
    F.fbox(RF, fr, u0, u1, 0, H, -1.4, 0.3);
    for (let y = 0.5; y < H - 0.4; y += 0.55) F.fq(P('stone', '#b8946c'), fr, u0, u1, y, y + 0.05, -1.41);
    F.fbox(ST, fr, u0 - 0.1, u1 + 0.1, H - 0.4, H, -1.55, 0.3);
    const um = (u0 + u1) / 2;
    F.fq(C.dark, fr, um - 1.0, um + 1.0, 0.45, 3.0, -1.42); F.fq(GLp(F), fr, um - 0.85, um + 0.85, 0.5, 2.8, -1.43); F.fq(C.dark, fr, um - 0.03, um + 0.03, 0.5, 2.8, -1.44);
    F.fbox(C.metal, fr, um - 1.6, um + 1.6, 3.1, 3.3, -2.8, -1.4);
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
      F.fbox(C.brickRd, fr, u - w / 2 - 0.4, u + w / 2 + 0.4, 0, 9.4, -1.2, 0.02);
      F.fq(GLp(F), fr, u - w / 2, u + w / 2, 0.5, 9.0, -1.21);
      for (let k = 0; k <= 5; k++) F.fbox(C.dark, fr, u - w / 2 + k * w / 5 - 0.05, u - w / 2 + k * w / 5 + 0.05, 0.5, 9.0, -1.32, -1.2);
      for (const y of [2.9, 4.4, 7.0]) F.fbox(C.dark, fr, u - w / 2, u + w / 2, y - 0.05, y + 0.05, -1.3, -1.2);
      F.fbox(LS, fr, u - w / 2 - 0.5, u + w / 2 + 0.5, 9.4, 9.8, -1.4, 0.02);
      F.fbox(C.metal, fr, u - 2.6, u + 2.6, 3.0, 3.2, -3.4, -1.2);
      F.letters(C.dark, fr, 'CHRISTOPHER HALL', u, 9.47, 0.26, 0.3, -1.41, 0.14);
      F.steps(LS, fr, u - 2.4, u + 2.4, 0.5, 3, 0.32, -1.2);
      G.walk(fr, u, 3.0, -2.2, 16);
      G.sign(fr, u - 6.5, -4, ['DORIS KELLEY', 'CHRISTOPHER HALL']);
      for (const c of [0.2, 0.75]) { const q = fr.P(fe.L * c, 0, 6); F.chimney(C.brickRd, LS, q[0], q[2], 1.2, 0.8, 8, 12.3); }
    },
  });
}

// ================================================================================== Early Child Development Laboratory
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
  // a fenced playground on the lawn behind (away from Nevada): rubber surface, climbing frame, slide, swings
  const okAt = (fr, u, d) => { const q = fr.P(u, 0, d), [wx, wz] = F.W(q[0], q[2]); return G.roadDist(wx, wz, 0, 8) > 0.8 && G.bldDist(wx, wz) > 1.0; };
  let fr = null, u0 = 0, u1 = 0; const d0 = -2.5, d1 = -12;
  for (const e of ctx.edges.filter(q => q.L > 14).sort((a, b) => G.frontDist(b, 2) - G.frontDist(a, 2))) {
    const a = e.L * 0.5 - 7, b = e.L * 0.5 + 7;
    if ([[a, d0 - 0.5], [b, d0 - 0.5], [a, d1], [b, d1], [(a + b) / 2, (d0 + d1) / 2]].every(([u, d]) => okAt(e.fr, u, d))) { fr = e.fr; u0 = a; u1 = b; break; }
  }
  if (!fr) return;
  G.pad(F.P('stone', '#5f7a55'), fr, u0, u1, d0, d1, 0.035);
  const fp = (u, d) => fr.P(u, 0, d);
  // fence posts and rails
  const pts = [[u0, d0], [u0, d1], [u1, d1], [u1, d0]];
  for (let i = 0; i < 3; i++) { const a = fp(...pts[i]), b = fp(...pts[i + 1]); F.beam(C.dark, [a[0], 1.15, a[2]], [b[0], 1.15, b[2]], 0.05, 0.05); F.beam(C.dark, [a[0], 0.15, a[2]], [b[0], 0.15, b[2]], 0.04, 0.04); const L = Math.hypot(b[0] - a[0], b[2] - a[2]); for (let t = 0; t <= L; t += 2.4) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[2] + (b[2] - a[2]) * t / L; F.cyl(C.dark, 0.035, 0.035, 1.2, x, 0, z, 5); } const m = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2]; G.col(m[0], m[1], (b[0] - a[0]) / L, (b[2] - a[2]) / L, L, 0.1, 1.2); }
  // climbing frame with a slide
  const um = (u0 + u1) / 2, dm = (d0 + d1) / 2;
  F.fbox(C.playB, fr, um - 1.2, um + 1.2, 1.4, 1.55, dm - 1.2, dm + 1.2);
  for (const [a, b] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) F.fbox(C.play, fr, um + a - 0.06, um + a + 0.06, 0, 2.6, dm + b - 0.06, dm + b + 0.06);
  F.quad(C.playR, fr.P(um + 1.2, 1.5, dm - 0.4), fr.P(um + 1.2, 1.5, dm + 0.4), fr.P(um + 3.6, 0.3, dm + 0.4), fr.P(um + 3.6, 0.3, dm - 0.4), [0, 1, 0]);
  F.quad(C.playR, fr.P(um - 1.2, 2.6, dm - 1.2), fr.P(um + 1.2, 2.6, dm - 1.2), fr.P(um + 1.2, 3.3, dm), fr.P(um - 1.2, 3.3, dm), [0, 1, 0]);
  F.quad(C.playR, fr.P(um + 1.2, 2.6, dm + 1.2), fr.P(um - 1.2, 2.6, dm + 1.2), fr.P(um - 1.2, 3.3, dm), fr.P(um + 1.2, 3.3, dm), [0, 1, 0]);
  { const q = fr.P(um, 0, dm); G.col(q[0], q[2], fr.d[0], fr.d[2], 2.6, 2.6, 2.6); }
  // swing set
  const su = um - (u1 - u0) * 0.3;
  for (const s of [-1.8, 1.8]) { F.beam(C.playB, fr.P(su + s, 0, dm - 1.0), fr.P(su + s, 2.4, dm), 0.08, 0.08); F.beam(C.playB, fr.P(su + s, 0, dm + 1.0), fr.P(su + s, 2.4, dm), 0.08, 0.08); }
  F.beam(C.playB, fr.P(su - 1.9, 2.4, dm), fr.P(su + 1.9, 2.4, dm), 0.1, 0.1);
  for (const s of [-0.8, 0.8]) { F.beam(C.dark, fr.P(su + s - 0.2, 2.4, dm), fr.P(su + s - 0.2, 0.55, dm), 0.02, 0.02); F.beam(C.dark, fr.P(su + s + 0.2, 2.4, dm), fr.P(su + s + 0.2, 0.55, dm), 0.02, 0.02); F.fbox(C.black, fr, su + s - 0.25, su + s + 0.25, 0.5, 0.56, dm - 0.12, dm + 0.12); }
  { const q = fr.P(su, 0, dm); G.col(q[0], q[2], fr.d[0], fr.d[2], 4, 2, 2.4); }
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
      const h = [];
      if (e.L > 4) for (let u = 2; u < e.L - 1.5; u += 3.4) F.win(h, e.fr, u, 1.2, E - 1.4, 1.1, { trim: C.ls, sash: false, lintel: null, arch: true, D: 0.2 });
      if (e === front) { const u = e.L / 2; h.splice(0, h.length, ...h.filter(q => Math.abs(q.u - u) > 2.2)); h.push({ u, w: 2.2, y0: 0.3, y1: 2.8, noGlass: true }); }
      F.wall(wall, e.fr, 0, e.L, 0, E, h, 0.2);
      F.fbox(C.ls, e.fr, -0.05, e.L + 0.05, 0, 0.6, -0.08, 0.02);
      if (e === front) {
        const u = e.L / 2; F.fq(C.door, e.fr, u - 1.1, u + 1.1, 0.3, 2.8, 0.2); F.fbox(C.white, e.fr, u - 1.8, u + 1.8, 2.9, 3.15, -1.6, 0.02);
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
      F.boxr(C.white, sx, sz, 2.0, 2.0, E, top + 3.0); F.boxr(C.white, sx, sz, 2.3, 2.3, top + 3.0, top + 3.3);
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
  const inner = F.offset(ring, -5.5);
  F.ext(IN, inner, 0, top - 0.3);   // the shadowed interior seen through the open sides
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
    for (let k = 0; k <= nC; k++) { const u = Math.min(e.L - 0.3, Math.max(0.3, e.L * k / nC)); F.fbox(CO, e.fr, u - 0.3, u + 0.3, 0, top, 0.25, 0.85); }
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
    F.fbox(CO, fr, 0.8, 6.2, 0, top + 3.6, -1.5, 3.5);
    F.fq(GLp(F), fr, 1.4, 5.6, 0.4, top + 2.8, -1.51);
    for (let y = lh; y < top + 3; y += lh) F.fq(CO, fr, 1.4, 5.6, y - 0.15, y + 0.15, -1.52);
    G.fcol(fr, 0.8, 6.2, -1.5, 3.5, top + 3.6);
    if (name) { F.fbox(P('stone', '#1f4f8a'), fr, 2.2, 4.8, top + 1.4, top + 3.2, -1.62, -1.5); F.letters(C.white, fr, name, 3.5, top + 1.75, 1.0, 1.0, -1.63, 0.16); F.letters(C.white, fr, 'PARKING', 3.5, top - 0.5, 0.5, 0.52, -1.52, 0.14); }
    G.walk(fr, 3.5, 2.0, -1.5, 10);
  }
  for (let k = 0; k < 4; k++) { const p = inner[Math.floor(k * inner.length / 4)]; if (!p) continue; F.cyl(C.metal, 0.08, 0.1, 6.5, p[0], top, p[1], 6); F.boxr(C.dark, p[0], p[1], 0.9, 0.35, top + 6.5, top + 6.75); }
}
