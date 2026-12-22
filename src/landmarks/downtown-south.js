// Downtown Champaign from Church / Main Street south to University Avenue (round 12).
// Photo refs and notes: scratchpad r12/dts/refs/NOTES.md (Commons photos of the Virginia Theatre, Illinois Terminal, City
// Building, the Inman, First National Bank, Lincoln Building, the IC depot (The Station), Emmanuel Episcopal, Hyatt Place,
// Church Street Square and the brick rows of N Neil, N Walnut, Taylor and Chester).
// Buildings: every map building whose centroid lies south of the Church / Main centreline, north of z -870 and between
// x -1700 and -1100 is claimed and rebuilt here; the everyday fabric (downtown-south-parts.js) and the landmarks below.
// Streets (south side of Church / Main only): paved yards and alleys in the core, sidewalks out to the building line,
// street trees in iron grates, striped surface lots with wheel stops, parked cars, lot lights, pay stations and signs, the
// Virginia's brick plaza and bollards, the Blind Pig alley (brick, string lights, bistro tables), the terminal's pylon
// plaza and flagpoles, benches, planters and alley dumpsters. Kerbs, meters, bins, stops and lamps stay StreetLife's.
import { makeEnv, makeFabric, BR, FR, AW, rnd, signText } from './downtown-south-parts.js';
import { parkedCars } from './car-kit.js';
import { GROUND } from '../layers.js';

// generic fabric specs (block = brick commercial front, modern = office/clinic/bank, house)
const S = (o) => o;
const FAB = {
  // Church Street, west of Neil
  w613815105: S({ t: 'block', brick: BR.brown, trim: '#cfc6b2', cornice: 'corbel', win: 'seg', sign: ['#1d1d1d', '#7e1e2a'], awn: [AW.black, AW.maroon], frame: FR.cream }),
  w613815108: S({ t: 'block', brick: BR.dark, cornice: 'metal', win: 'flat', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.cream }),        // Watson's Shack and Rail
  w613815109: S({ t: 'block', brick: BR.cream, trim: '#e6dcc6', cornice: 'stone', win: 'chicago', sign: ['#2b2b2b'], frame: FR.black, shop: FR.black }),   // Spritz Jewelers
  w613815110: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'top-arch', sign: ['#1f3a2e'], awn: [AW.green], frame: FR.green, bands: true }),   // Hamilton Walker's
  // Main Street, south side, Neil to Walnut
  w556063144: S({ t: 'block', brick: BR.cream, trim: '#efe7d4', cornice: 'stone', win: 'chicago', gh: 5.2, floors: 1, sign: ['#1d1d1d'], awn: [AW.black], frame: FR.bronze, shop: FR.bronze }),   // Chophouse on Main (the 1927 Kresge)
  w613809530: S({ t: 'block', brick: BR.orange, cornice: 'corbel', win: 'seg', sign: ['#2a2a2a'], frame: FR.cream }),
  w556546620: S({ t: 'block', brick: BR.deep, cornice: 'metal', win: 'flat', sign: ['#7e1e2a'], awn: [AW.maroon], frame: FR.cream }),
  w556546621: S({ t: 'block', brick: BR.paintCream, trim: '#f0ebe0', cornice: 'stone', win: 'flat', sign: ['#203040'], awn: [AW.navy], frame: FR.black, metal: '#2a2a2a' }),
  // Neil Street, east side (the 100 block N Neil row)
  w556062724: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'seg', sign: ['#1f3a2e'], awn: [AW.green], frame: FR.cream }),                  // Jane Addams Book Shop
  w556544332: S({ t: 'block', brick: BR.brownBuff, cornice: 'metal', win: 'flat', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.cream }),             // Nando Milano
  w556544333: S({ t: 'block', brick: BR.dark, cornice: 'corbel', win: 'arch', sign: ['#5a1f22'], awn: [AW.rust], frame: FR.black }),                 // Cowboy Monkey
  w613546696: S({ t: 'block', brick: BR.paintRed, trim: '#c9c0ae', cornice: 'metal', win: 'flat', sign: ['#1d1d1d'], awn: [AW.maroon], frame: FR.cream, bands: true }),   // The Literary
  w613546695: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'flat', sign: ['#2a2a2a'], awn: [AW.black], frame: FR.cream }),               // Dandy Hound
  w613546693: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'seg', sign: ['#1d1d1d'], awn: [AW.teal], frame: FR.cream }),                    // Hound's Court
  w613546692: S({ t: 'block', brick: BR.tan, cornice: 'stone', win: 'flat', sign: ['#7e1e2a'], awn: [AW.maroon], frame: FR.wood }),                  // Casablanca
  w613546690: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'pair', sign: ['#1d1d1d'], frame: FR.cream }),
  w613546689: S({ t: 'block', brick: BR.brown, cornice: 'flat', win: 'flat', sign: ['#b98c7a'], letter: '#1c1c1c', shop: FR.black, frame: FR.cream }),   // Circles Boutique
  w613546688: S({ t: 'block', brick: BR.dark, cornice: 'corbel', win: 'flat', sign: ['#2a2a2a'], awn: [AW.grey], frame: FR.cream }),                  // Quality
  // between Neil and Walnut, Taylor / Chester
  w613546679: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'pair', sign: ['#1d1d1d'], frame: FR.cream }),
  w613546686: S({ t: 'block', brick: BR.paintGrey, cornice: 'stone', win: 'flat', frame: FR.black }),
  w1433090097: S({ t: 'block', brick: BR.orange, cornice: 'corbel', win: 'seg', sign: ['#1f3a2e'], awn: [AW.green], frame: FR.cream }),               // Blue Ethiopian
  w613546680: S({ t: 'block', brick: BR.tan, cornice: 'flat', floors: 0, gh: 5.2, h: 6.4, sign: ['#c8492a'], letter: '#f6f0e0', frame: FR.cream }),      // Sam's Cafe (one storey, tan brick)
  w613546682: S({ t: 'block', brick: BR.dark, cornice: 'corbel', win: 'seg', sign: ['#1d1d1d'], awn: [AW.maroon], frame: FR.cream }),                // Les Gourmets
  w613546687: S({ t: 'block', brick: BR.red, cornice: 'metal', win: 'flat', sign: ['#1d1d1d'], awn: [AW.red], frame: FR.cream }),                   // Pizzeria Antica
  w613546684: S({ t: 'block', brick: BR.paintCream, trim: '#efe8da', cornice: 'stone', win: 'flat', sign: ['#2b4a3a'], awn: [AW.green], frame: FR.black }),   // The Caffeine Rx
  w613546685: S({ t: 'block', brick: BR.brown, cornice: 'flat', win: 'flat', sign: ['#2a2a2a'], frame: FR.cream }),                                 // Village Roots
  // Walnut / Market / Taylor / Chester east of Walnut
  w245487838: S({ t: 'block', brick: BR.orange, cornice: 'corbel', win: 'seg', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.cream }),               // Barrelhouse 34
  w613809524: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'seg', unit: 8, sign: ['#2a2a2a'], frame: FR.cream, ghost: 'REFRIGERATION' }),
  w546428377: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'pair', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.cream }),                 // Dark Tower Comics
  w613809523: S({ t: 'block', brick: BR.tan, cornice: 'flat', win: 'flat', frame: FR.cream }),
  w613802803: S({ t: 'block', brick: BR.paintGreen, trim: '#d8d1c0', cornice: 'metal', win: 'flat', sign: ['#efe7d2'], letter: '#1f3a2e', frame: FR.cream }),   // Fleurish
  w613802809: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'flat', frame: FR.cream }),
  w613802802: S({ t: 'block', brick: BR.dark, cornice: 'corbel', win: 'arch', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.cream }),               // Hound's Rest
  w613802808: S({ t: 'block', brick: BR.red, cornice: 'metal', win: 'flat', sign: ['#1f5e45'], awn: [AW.green], frame: FR.cream }),                 // Haypenny Market
  w613802807: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'seg', sign: ['#2a2a2a'], frame: FR.cream }),                                // WEFT 90.1
  w613802801: S({ t: 'block', brick: BR.paintCream, trim: '#efe8da', cornice: 'stone', win: 'flat', sign: ['#a8343c'], awn: [AW.red], frame: FR.black }),   // Suzu's Bakery
  w613809527: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'pair', sign: ['#2a2a2a'], frame: FR.cream, bands: true }),
  w613802806: S({ t: 'block', brick: BR.deep, cornice: 'metal', win: 'flat', sign: ['#22324a'], awn: [AW.navy], frame: FR.cream }),                 // Live Action Games
  w613809528: S({ t: 'block', brick: BR.brown, cornice: 'flat', win: 'flat', frame: FR.cream }),
  w613802799: S({ t: 'block', brick: BR.cream, trim: '#efe6d2', cornice: 'stone', win: 'flat', sign: ['#1d1d1d'], awn: [AW.maroon], frame: FR.wood }),  // Esquire Lounge (tan stucco, striped awning)
  w613802805: S({ t: 'block', brick: BR.dark, cornice: 'corbel', win: 'flat', frame: FR.cream, ghost: 'JEWELRY' }),
  w613809529: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'chicago', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.black }),           // Pour Bros. Taproom
  w613802800: S({ t: 'block', brick: BR.tan, cornice: 'flat', floors: 0, gh: 3.4, h: 3.6, sign: ['#7e1e2a'], frame: FR.cream }),                     // Robert's (a kiosk)
  w613802804: S({ t: 'block', brick: BR.orange, cornice: 'corbel', win: 'arch', sign: ['#1d1d1d'], awn: [AW.black, AW.maroon], awnP: 1, frame: FR.cream }),   // Seven Saints
  w284332678: S({ t: 'block', brick: BR.red, cornice: 'metal', win: 'flat', sign: ['#3d2a1f'], awn: [AW.tan], frame: FR.cream }),                   // Jon's Pipe Shop
  // University Avenue, south side, and S Neil / S Walnut
  w585465885: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'pair', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.cream, bands: true }),  // Ratio (corner of Neil and University)
  w614483586: S({ t: 'block', brick: BR.dark, cornice: 'metal', win: 'flat', sign: ['#7e1e2a'], frame: FR.cream }),                                // Brass Rail
  w614483584: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'flat', sign: ['#2a2a2a'], frame: FR.cream }),
  w614483585: S({ t: 'block', brick: BR.tan, cornice: 'flat', win: 'flat', sign: ['#1d1d1d'], frame: FR.cream }),                                   // Furniture Lounge
  w614483581: S({ t: 'block', brick: '#c9c6be', trim: '#d9d6ce', cornice: 'stone', win: 'arch', gh: 4.6, floors: 1, sign: ['#a8222c'], awn: [AW.red], frame: FR.black, shop: FR.black }),   // Atkinson Building (carved grey stone)
  w585465884: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'seg', sign: ['#2a2a2a'], frame: FR.cream }),
  w614483582: S({ t: 'block', brick: BR.paintCream, trim: '#efe8da', cornice: 'stone', win: 'flat', sign: ['#2b4a3a'], awn: [AW.green], frame: FR.black }),   // Greener Goods
  w1432599368: S({ t: 'block', brick: BR.brown, cornice: 'corbel', win: 'flat', sign: ['#1d1d1d'], frame: FR.cream }),                              // JJ's Luggage
  w585465882: S({ t: 'block', brick: BR.dark, cornice: 'corbel', win: 'pair', sign: ['#1d1d1d'], awn: [AW.black], frame: FR.cream }),              // The Axe Bar
  w614483579: S({ t: 'block', brick: BR.red, cornice: 'metal', win: 'seg', sign: ['#1f3a2e'], frame: FR.cream }),                                   // Walnut Street Tea Company / Gold Nugget
  w614483580: S({ t: 'block', brick: BR.orange, cornice: 'corbel', win: 'flat', sign: ['#2a2a2a'], frame: FR.cream }),
  w284332671: S({ t: 'block', brick: BR.brown, cornice: 'flat', win: 'flat', sign: ['#22324a'], frame: FR.cream }),                                 // Clutch Cuts
  w1122513293: S({ t: 'block', brick: BR.red, cornice: 'corbel', win: 'flat', sign: ['#1d1d1d'], frame: FR.cream }),                                // The Den Hair Emporium
  w613546677: S({ t: 'block', brick: '#9c3a32', trim: '#ede8de', cornice: 'stone', win: 'chicago', sign: ['#1f5e45'], awn: [AW.green], frame: FR.cream, bands: true, beltP: '#ede8de' }),   // Illinois Traction Station
  w1081236429: S({ t: 'block', brick: BR.tan, cornice: 'flat', floors: 0, h: 4.2, gh: 4.0, frame: FR.cream, noShop: true }),
  w546353353: S({ t: 'block', brick: BR.paintGrey, cornice: 'flat', floors: 0, h: 6.5, gh: 5.0, frame: FR.cream, ghost: 'TWIN CITY EQUIPMENT', ghostBg: '#6f6a62' }),
  w451470503: S({ t: 'block', brick: BR.tan, cornice: 'flat', floors: 0, h: 5.2, gh: 4.6, sign: ['#a8222c'], frame: FR.cream }),                    // University Food and Liquor
  w585465890: S({ t: 'house', wall: '#d6d0c0', roof: '#4b4744', h: 5.8 }),
  // modern offices, banks and clinics (west of Neil)
  w284332674: S({ t: 'modern', wall: '#6f4a36', band: '#c8b99d', mull: '#2c241d', ribbon: 1, floors: 3 }),            // Executive Center
  w284332668: S({ t: 'modern', wall: '#8a5a44', band: '#d9cfbd', mull: '#3a3530', ribbon: 1, floors: 2 }),            // Busey Bank
  w451470504: S({ t: 'modern', wall: '#e3dfd5', wallM: 'stone', band: '#e9e5dc', mull: '#2d3135', ribbon: 0, pitch: 2.2, winW: 1.2, floors: 2 }),   // Chase
  w585465889: S({ t: 'block', brick: BR.brown, cornice: 'stone', win: 'chicago', pitch: 3.6, gh: 4.4, sign: ['#2a2a2a'], frame: FR.black, shop: FR.black, bands: true }),   // Stipes Publishing (a brick loft)
  w554957800: S({ t: 'modern', wall: '#8b5442', band: '#d8cdb8', mull: '#e8e4da', ribbon: 0, pitch: 3.2, winW: 1.3, floors: 3 }),   // Eden Supportive Living
  w613898713: S({ t: 'modern', wall: '#9c6a4f', band: '#e0d6c2', mull: '#2c2f33', ribbon: 1, floors: 2 }),            // Hickory Point Bank
  w284332677: S({ t: 'modern', wall: '#b9a98a', band: '#e0d8c6', mull: '#3a3530', ribbon: 1, floors: 2 }),            // Housing Authority
  w585465888: S({ t: 'modern', wall: '#8c4b38', band: '#d9d1c1', mull: '#30353a', ribbon: 1, floors: 2, sign: '#3a4a5a' }),   // Christie Clinic Radiation Oncology
};
// landmarks drawn by their own builders below
const HERO = ['w275860063', 'w139208786', 'w139208787', 'r8508316', 'w284332673', 'w275859973', 'w546428378', 'w275859779', 'w144003022', 'w613815106', 'w585465887'];

export const meta = { name: 'Downtown Champaign from Main Street to University Avenue', osm: [...Object.keys(FAB), ...HERO], detail: false };

export function* build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group(); group.name = 'downtown-south';
  const env = makeEnv(kit);
  yield;
  // one set of buckets for everything: the loader cuts big meshes into 240 m cells, so every extra bucket costs a draw
  // call per cell
  const fab = makeFabric(kit, env), hero = fab;
  yield;
  const recOf = (id) => { const B = env.byId.get(id); return B ? { id, r: B.r, h: B.h } : null; };
  const tops = new Map();
  for (const [id, sp] of Object.entries(FAB)) {
    const rec = recOf(id); if (!rec) continue;
    yield;
    try {
      if (sp.t === 'modern') tops.set(id, fab.modern(rec, sp).H);
      else if (sp.t === 'house') { fab.house(rec, sp); tops.set(id, (sp.h ?? 5.6) + 2); }
      else tops.set(id, fab.block(rec, sp).H);
    } catch (e) { console.warn('downtown-south: building failed', id, e); }
  }
  for (const [id, h] of yield* landmarks(hero, kit, env, fab)) tops.set(id, h);
  try { yield* streets(kit, env, hero, group); } catch (e) { console.warn('downtown-south: streets failed', e); }
  yield;
  // collision: the footprint blockers carry the map height; reset them to the drawn height
  for (const [id, h] of tops) { const rec = recOf(id); if (!rec) continue; kit.uncollideFootprint(id); kit.collidePoly(rec.r, h); yield; }
  yield;
  const g1 = yield* fab.finish(); g1.name = 'dts-buildings'; group.add(g1);
  return { object: group };
}

// ================================================================ landmarks
// helpers: a volume (walls + flat top) from a ring; the edge of a wound ring nearest a point
function vol(F, p, ring, y0, y1, top = p) {
  F.ringWalls(ring, (fr) => { if (fr.L > 0.05) F.wall(p, fr, 0, fr.L, y0, y1, []); });
  if (top) F.flatPoly(top, F.wind(ring), y1);
}
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
// local rectangle (site frame of F) to world ring
const lrect = (F, x0, x1, z0, z1) => rect(x0, x1, z0, z1).map(([x, z]) => F.W(x, z));

// ---------------------------------------------------------------- Virginia Theatre (1921), 203 W Park Ave
// cream terra-cotta street block: a three-arch centre pavilion under a deep bracketed eave with a red tile edge, one-storey
// wings with storefronts, a rosette frieze and urn-topped balustrades; the long tan-brick auditorium behind with its
// curved parapet and tall chimney; the restored marquee (teal frame, cream letter boards, chasing bulbs, VIRGINIA cap).
function virginia(fab, kit) {
  const { F, C } = fab, P = F.P;
  const TC = P('stone', '#d9b98a'), TC2 = P('stone', '#c9a678'), TAN = P('brick', '#b89a70'), TEAL = P('stone', '#2f6e62'), COP = P('stone', '#4f8070');
  const TILE = P('roof', '#9a4a35'), BLUE = P('stone', '#4a6fb0'), GOLD = P('stone', '#c9a24a'), BASE = P('stone', '#5e6e62'), BOARD = P('stone', '#f1ead6');
  const zF = -1086.45, xE = -1540.4, xW = -1583.1, zB = -1072.5, W = xE - xW;   // street front line, east and west ends, back of the street block
  const fr = F.frame(xE, zF, 0, -1);            // u runs west from the east end
  const pv0 = 14, pv1 = 28.7, pvC = (pv0 + pv1) / 2, PD = 0.55;
  const frP = F.frame(xE, zF - PD, 0, -1);      // the pavilion face, proud of the wings
  // auditorium: tan brick box with a segmental parapet on its front, chimney at the rear east corner
  const aud = rect(-1579.7, -1541.2, -1072.5, -1047.2);
  F.ringWalls(aud, (f) => {
    if (f.n[2] < -0.9) {   // front: rises above the street block, curved top
      const L = f.L, out = [[0, 7.2], [L, 7.2]];
      for (let i = 0; i <= 12; i++) { const t = i / 12, u = L - t * L; out.push([u, 15.6 + Math.sin(t * Math.PI) * 2.4]); }
      F.wall(TAN, f, 0, L, 7.2, 18, [], 0.2, 0, out);
      for (let i = 0; i < 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12; F.quad(TC2, f.P(L - t0 * L, 15.6 + Math.sin(t0 * Math.PI) * 2.4, -0.1), f.P(L - t1 * L, 15.6 + Math.sin(t1 * Math.PI) * 2.4, -0.1), f.P(L - t1 * L, 15.85 + Math.sin(t1 * Math.PI) * 2.4, -0.1), f.P(L - t0 * L, 15.85 + Math.sin(t0 * Math.PI) * 2.4, -0.1), [0, 1, 0]); }
      return;
    }
    F.wall(TAN, f, 0, f.L, 0, 15.6, []);
    // brick pilasters along the long sides
    if (f.L > 30) for (let u = 3; u < f.L - 1; u += 5) fab.fb(TAN, f, u - 0.35, u + 0.35, 0, 15.4, -0.22, 0);
    fab.fb(TC2, f, 0, f.L, 15.35, 15.6, -0.12, 0);
  });
  // a low barrel roof
  {
    const x0 = -1579.6, x1 = -1541.3, z0 = -1072.4, z1 = -1047.3, n = 8;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI, xa = (x0 + x1) / 2 - Math.cos(a0) * (x1 - x0) / 2, xb = (x0 + x1) / 2 - Math.cos(a1) * (x1 - x0) / 2;
      const ya = 15.4 + Math.sin(a0) * 2.2, yb = 15.4 + Math.sin(a1) * 2.2;
      F.quad(C.roof, [xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1], [0, 1, 0]);
      for (const [z, s] of [[z0 + 0.02, -1], [z1 - 0.02, 1]]) F.quad(TAN, [xa, 15.4, z], [xb, 15.4, z], [xb, yb, z], [xa, ya, z], [0, 0, s]);   // its two round ends
    }
  }
  F.chimney(TAN, TC2, -1543.6, -1049.8, 2.4, 2.4, 0, 22.5);
  // street block volume: wings to 7.6, the pavilion to 11
  F.ringWalls(rect(xW, xE, zF, zB), (f) => {
    if (f.n[2] < -0.9) return;          // the front is drawn below
    if (f.n[2] > 0.9) { F.wall(TC, f, 0, f.L, 0, 7.6, []); return; }   // back (behind the auditorium line)
    // east and west returns: terra cotta with a storefront on the east (Randolph side)
    const holes = [];
    if (f.n[0] > 0.9) {
      holes.push({ u: f.L / 2, w: f.L - 3, y0: 0.7, y1: 3.6, D: 0.3, rev: COP });
      for (let u = 1.5 + 1.4; u < f.L - 1.6; u += 1.4) F.fq(COP, f, u - 0.04, u + 0.04, 0.7, 3.6, 0.28);
      F.fq(COP, f, 1.5, f.L - 1.5, 2.9, 2.98, 0.28);
    }
    F.wall(TC, f, 0, f.L, 0, 7.6, holes, 0.3);
    fab.fb(BASE, f, 0, f.L, 0, 0.7, -0.03, 0);
    fab.fb(TC2, f, 0, f.L, 4.5, 5.1, -0.08, 0); fab.fb(TC2, f, -0.1, f.L + 0.1, 7.1, 7.6, -0.3, 0);
    balustrade(f, 0.2, f.L - 0.2, 7.6);
  });
  F.flatPoly(C.roof, F.wind(rect(xW + 0.2, xE - 0.2, zF + 0.2, zB)), 7.5);
  // wings (front)
  for (const [u0, u1] of [[0, pv0], [pv1, W]]) {
    const holes = [{ u: (u0 + u1) / 2, w: u1 - u0 - 2.4, y0: 0.7, y1: 3.6, D: 0.32, rev: COP }];
    F.wall(TC, fr, u0, u1, 0.7, 7.6, holes, 0.32);
    F.wall(BASE, fr, u0, u1, 0, 0.7, []);
    const a = u0 + 1.2, b = u1 - 1.2;
    for (let k = 1; k < 6; k++) { const u = a + (b - a) * k / 6; F.fq(COP, fr, u - 0.05, u + 0.05, 0.7, 3.6, 0.3); }
    F.fq(COP, fr, a, b, 2.85, 2.95, 0.3); F.fq(COP, fr, a, b, 0.7, 0.85, 0.3);
    // anthemion cresting over the storefront, frieze, rosette, cornice, balustrade with urns
    for (let u = a + 0.2; u < b; u += 0.5) F.fpoly(TC2, fr, [[u - 0.18, 3.75], [u + 0.18, 3.75], [u, 4.15]], -0.05);
    fab.fb(TC2, fr, u0, u1, 3.6, 3.75, -0.08, 0);
    fab.fb(TC2, fr, u0, u1, 4.6, 5.2, -0.1, 0);
    for (let u = u0 + 0.3; u < u1 - 0.2; u += 0.45) fab.fb(TC, fr, u - 0.1, u + 0.1, 5.2, 5.38, -0.14, 0);
    const rc = (u0 + u1) / 2;
    F.ringBand(TC2, fr, rc, 6.2, 0.38, 0.62, 0.08, 14); F.fpoly(TEAL, fr, Array.from({ length: 12 }, (_, i) => [rc + Math.cos(i / 12 * Math.PI * 2) * 0.38, 6.2 + Math.sin(i / 12 * Math.PI * 2) * 0.38]), -0.04);
    fab.fb(TC2, fr, u0 - 0.1, u1 + 0.1, 7.1, 7.6, -0.32, 0);
    balustrade(fr, u0 + 0.2, u1 - 0.2, 7.6);
  }
  function balustrade(f, u0, u1, y) {
    fab.fb(TC2, f, u0, u1, y, y + 0.18, -0.12, 0.08);
    for (let u = u0 + 0.35; u < u1 - 0.3; u += 0.36) fab.fb(TC, f, u - 0.07, u + 0.07, y + 0.18, y + 0.85, -0.06, 0.02);
    fab.fb(TC2, f, u0, u1, y + 0.85, y + 1.02, -0.13, 0.09);
    for (const u of [u0 + 0.25, u1 - 0.25]) {
      fab.fb(TC2, f, u - 0.28, u + 0.28, y, y + 1.1, -0.2, 0.3);
      const c = f.P(u, 0, 0.05);
      F.lathe(TC, [[0, 0], [0.22, 0.05], [0.3, 0.3], [0.2, 0.55], [0.12, 0.62], [0.16, 0.7], [0, 0.72]], c[0], y + 1.1, c[2], 8);
    }
  }
  // pavilion: returns, front face with the door bank and three arches, medallions, eave
  F.sq(TC, fr, pv0, 0, 11, -PD, 0, -1); F.sq(TC, fr, pv1, 0, 11, -PD, 0, 1);
  const ph = [{ u: pvC, w: pv1 - pv0 - 2.6, y0: 0.05, y1: 3.1, D: 0.4, rev: COP }];
  const ar = [pvC - 4.3, pvC, pvC + 4.3], aw = 2.7;
  for (const u of ar) ph.push({ u, w: aw, y0: 5.0, y1: 8.0, arch: true, D: 0.35, noGlass: false });
  F.wall(TC, frP, pv0, pv1, 0.7, 11, ph.map(h => h.y0 < 0.1 ? { ...h, y0: 0.75 } : h), 0.4);
  F.wall(BASE, frP, pv0, pv1, 0, 0.7, []);
  // door bank (five pairs) behind the marquee
  { const a = pv0 + 1.3, b = pv1 - 1.3; F.fq(COP, frP, a, b, 0.75, 3.1, 0.39); for (let k = 0; k < 5; k++) { const u = a + (b - a) * (k + 0.5) / 5; F.fq(GLp(F), frP, u - 1.0, u - 0.05, 0.75, 2.6, 0.37); F.fq(GLp(F), frP, u + 0.05, u + 1.0, 0.75, 2.6, 0.37); F.fq(C.alu, frP, u - 0.85, u + 0.85, 1.4, 1.46, 0.36); } }
  for (const u of ar) {
    F.sash(P('stone', '#3e5a4a'), frP, { u, w: aw, y0: 5.0, y1: 8.0 }, 0.35, { cols: 3, rows: 3, t: 0.08, bar: 0.04, meet: false });
    // polychrome lunette in the arch head: blue ground, gold cartouche
    const r = aw / 2 - 0.04, pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; pts.push([u + Math.cos(t) * r, 8.0 + Math.sin(t) * r]); }
    F.fpoly(BLUE, frP, pts, 0.3);
    F.fpoly(GOLD, frP, Array.from({ length: 8 }, (_, i) => [u + Math.cos(i / 8 * Math.PI * 2) * 0.3, 8.55 + Math.sin(i / 8 * Math.PI * 2) * 0.38]), 0.28);
    F.archBand(TC2, frP, u, 8.0, aw / 2, aw / 2 + 0.22, 0.08, 10);
    fab.fb(TC2, frP, u - aw / 2 - 0.12, u + aw / 2 + 0.12, 4.82, 5.0, -0.1, 0);
  }
  // twisted colonnettes between and beside the arches
  for (const u of [ar[0] - 2.0, (ar[0] + ar[1]) / 2, (ar[1] + ar[2]) / 2, ar[2] + 2.0]) {
    const c = frP.P(u, 0, -0.14);
    F.cyl(TC2, 0.15, 0.15, 3.2, c[0], 4.95, c[2], 8);
    fab.fb(TC, frP, u - 0.24, u + 0.24, 8.1, 8.35, -0.32, 0); fab.fb(TC, frP, u - 0.22, u + 0.22, 4.8, 4.98, -0.32, 0);
  }
  // four medallions over the arches
  for (const u of [ar[0] - 2.0, (ar[0] + ar[1]) / 2, (ar[1] + ar[2]) / 2, ar[2] + 2.0]) {
    F.fpoly(BLUE, frP, Array.from({ length: 12 }, (_, i) => [u + Math.cos(i / 12 * Math.PI * 2) * 0.42, 9.9 + Math.sin(i / 12 * Math.PI * 2) * 0.42]), -0.04);
    F.ringBand(GOLD, frP, u, 9.9, 0.42, 0.55, 0.07, 12);
  }
  // eave: teal soffit, modillion brackets, red tile edge, pavilion roof
  fab.fb(TC2, frP, pv0 - 0.6, pv1 + 0.6, 10.55, 11.0, -1.15, 0.2);
  F.hq(TEAL, frP, pv0 - 0.6, pv1 + 0.6, 10.54, -1.14, 0, -1);
  for (let u = pv0 - 0.3; u <= pv1 + 0.35; u += 0.75) fab.fb(TC, frP, u - 0.09, u + 0.09, 10.15, 10.55, -0.95, 0);
  F.quad(TILE, frP.P(pv0 - 0.6, 11.0, -1.15), frP.P(pv1 + 0.6, 11.0, -1.15), frP.P(pv1 + 0.6, 11.9, 1.6), frP.P(pv0 - 0.6, 11.9, 1.6), [0, 1, -1]);
  for (let u = pv0 - 0.4; u < pv1 + 0.6; u += 0.4) fab.fb(TILE, frP, u - 0.05, u + 0.05, 11.0, 11.08, -1.2, 1.4);
  vol(F, TC, rect(-1569.1, -1554.4, zF + 1.0, zB - 1.5).map(([x, z]) => [x, z]), 7.6, 11.9, C.roof);
  // marquee: teal frame, cream letter boards, chasing bulbs, VIRGINIA cap sign
  {
    const a = pv0 + 0.9, b = pv1 - 0.9, y0 = 3.35, y1 = 4.75, d0 = -PD, d1 = -PD - 2.6;
    fab.fb(TEAL, frP, a, b, y0, y1, d1, -PD);
    F.fq(BOARD, frP, a + 0.25, b - 0.25, y0 + 0.2, y1 - 0.2, d1 - 0.015);
    F.letters(C.letterD, frP, 'CLASSIC FILM SERIES', (a + b) / 2, y0 + 0.78, 0.3, 0.36, d1 - 0.03, 0.14);
    F.letters(C.letterD, frP, 'LIVE ON STAGE FRI & SAT', (a + b) / 2, y0 + 0.3, 0.3, 0.36, d1 - 0.03, 0.14);
    for (const [u, s] of [[a, -1], [b, 1]]) F.sq(BOARD, frP, u + s * 0.015, y0 + 0.2, y1 - 0.2, d1 + 0.25, d0 - 0.25, s);
    // bulbs: along the front bottom edge and the soffit
    for (let u = a + 0.15; u < b - 0.1; u += 0.32) {
      const p = frP.P(u, y0 - 0.06, d1 - 0.02); fab.glowBox('#ffe3a0', kit.box(0.09, 0.09, 0.09, p[0], p[1], p[2]));
      const q = frP.P(u, y0 - 0.05, d1 * 0.5 + d0 * 0.5); fab.glowBox('#ffd884', kit.box(0.08, 0.05, 0.08, q[0], q[1], q[2]));
    }
    // cap sign
    const uc = (a + b) / 2, cap = [[uc - 2.3, y1], [uc + 2.3, y1]];
    for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; cap.push([uc + Math.cos(t) * 2.3, y1 + 0.55 + Math.sin(t) * 0.75]); }
    F.fpoly(P('stone', '#22302b'), frP, cap, d1 + 0.3);
    F.letters(GOLD, frP, 'VIRGINIA', uc, y1 + 0.32, 0.55, 0.52, d1 + 0.28, 0.16);
    for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI, p = frP.P(uc + Math.cos(t) * 2.38, y1 + 0.55 + Math.sin(t) * 0.83, d1 + 0.28); fab.glowBox('#ffe3a0', kit.box(0.1, 0.1, 0.06, p[0], p[1], p[2])); }
    // poster cases either side of the doors
    for (const u of [pv0 + 0.55, pv1 - 0.55]) { fab.fb(TEAL, frP, u - 0.45, u + 0.45, 0.9, 2.5, -0.1, 0); const p = frP.P(u, 1.0, -0.11); fab.glowBox('#efe6cf', new kit.THREE.PlaneGeometry(0.7, 1.3).rotateY(Math.PI).translate(p[0], 1.7, p[2])); }
  }
  // collision: the street block, pavilion and auditorium separately
  kit.uncollideFootprint('w275860063');
  kit.collidePoly(rect(xW, xE, zF, zB), 8.6); kit.collidePoly(rect(-1569.1, -1554.4, zF - 0.1, zB), 11.9);   // the door bank: keep the game's door point reachable
  kit.collidePoly(aud, 17.8);
  kit.collideBox(-1543.6, -1049.8, 2.6, 2.6, 0, 22.5);
  return null;
}
const GLp = (F) => F.GL;

// ---------------------------------------------------------------- Illinois Terminal (1999), 45 E University Ave
// Photos illinois_terminal_2/3/4: a pale limestone ground floor; two storeys of maroon brick with tall round-arched
// windows (white grids) in pairs between brick pilasters, three wide arches on each end; a stone band; a recessed glass
// clerestory behind white square piers under a white architrave and a grey standing-seam fascia. The west front has the
// stone clock bay and a flat entrance canopy on round columns. The east front is an arcade over the walk to the bus lane
// (the map's footway runs under it) with sloped metal canopies cantilevered over the kerb; a detached flat bus-bay canopy
// on square white columns stands on the bay road to the south.
function terminal(fab, kit, env) {
  const { F, C } = fab, P = F.P;
  const BRK = P('brick', '#74302d'), LIM = P('stone', '#d9d4c6'), WHT = P('stone', '#f1efe8'), MET = P('stone', '#a7aaab');
  const MULL = P('stone', '#33373a'), CAN = P('roof', '#c4c7c6'), SEAM = P('stone', '#8f9394');
  const id = 'w139208786', rec = env.byId.get(id); if (!rec) return;
  const R = F.wind(rec.r);
  const G = 4.3, SILL = 5.3, BAND = 12.9, H3 = 13.7, H4 = 16.8, ARC = 17.3, HT = 18.5, REC = 3.9;
  const piersOf = new Map();   // edge index -> clerestory pier positions
  // one tall round-arched window: stone sill, white grid, a stone archivolt
  const arch = (fr, u, w, spring, holes, cols) => {
    const h = { u, w, y0: SILL, y1: spring, arch: true, D: 0.3, rev: LIM };
    holes.push(h);
    F.sash(WHT, fr, h, 0.3, { cols, rows: 4, t: 0.08, bar: 0.05, meet: false });
    F.archBand(LIM, fr, u, spring, w / 2, w / 2 + 0.26, 0.07, 8);
    fab.fb(LIM, fr, u - w / 2 - 0.18, u + w / 2 + 0.18, SILL - 0.22, SILL, -0.1, 0);
  };
  const pair = (fr, c, holes) => { for (const s of [-1, 1]) arch(fr, c + s * 1.3, 2.0, 10.2, holes, 2); };
  // brick pilaster with a stone cap (and its stone pier below on the ground floor)
  const pilaster = (fr, p, w = 1.1) => { fab.fb(BRK, fr, p - w / 2, p + w / 2, G, BAND, -0.14, 0); fab.fb(LIM, fr, p - w / 2 - 0.1, p + w / 2 + 0.1, BAND - 0.55, BAND, -0.22, 0); };
  // the stone ground floor: a bay of white-gridded windows, or a storefront where the map has a shop
  const ground = (fr, bays, spans, holes, gh = G, hang = null) => {   // hang(name, u0, u1): the shop's name goes elsewhere than over its window
    // each map shop goes to the bay it overlaps most (its door at that bay's centre)
    const pick = new Map();
    for (const q of spans) { let best = -1, bo = 0.8; bays.forEach(([u0, u1], k) => { const o = Math.min(u1, q[1]) - Math.max(u0, q[0]); if (o > bo && !pick.has(k)) { bo = o; best = k; } }); if (best >= 0) pick.set(best, q); }
    for (const [k, [u0, u1]] of bays.entries()) {
      if (u1 - u0 < 1.4) continue;
      const s = pick.get(k);
      if (s) { fab.storefront(fr, u0, u1, { gh, frameP: MULL, bulkP: LIM, signP: s[2] && !hang ? P('stone', '#5a1f22') : null, name: s[2] || '', letterP: WHT, door: 'c', transom: false }, holes); if (hang && s[2]) hang(s[2], u0, u1); }
      else { const h = { u: (u0 + u1) / 2, w: u1 - u0, y0: 0.75, y1: 3.3, D: 0.3, rev: LIM }; holes.push(h); F.sash(WHT, fr, h, 0.3, { cols: Math.max(2, Math.round((u1 - u0) / 1.4)), rows: 2, t: 0.08, bar: 0.06, meet: false }); }
    }
  };
  let eastA = null, eastB = null;
  F.ringWalls(rec.r, (fr, i, a, b) => { if (fr.n[0] > 0.8 && fr.L > 40) { eastA = a; eastB = b; } });
  const same = (p, q) => q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  F.ringWalls(rec.r, (fr, i, a, b) => {
    const L = fr.L, spans = fab.spansOn(rec, a, b, fr);
    const east = fr.n[0] > 0.8 && L > 40, west = fr.n[0] < -0.8 && L > 40, end = !east && !west && L > 10;
    if (east) {
      // eight pairs between pilasters (u runs north from the south end)
      const n = 8, m = (L - 2.8) / n, piers = [];
      for (let k = 0; k <= n; k++) piers.push(1.4 + k * m);
      const uh = [];
      for (let k = 0; k < n; k++) pair(fr, 1.4 + (k + 0.5) * m, uh);
      F.wall(BRK, fr, 0, L, G, BAND, uh, 0.3);
      for (const p of piers) { pilaster(fr, p); fab.fb(LIM, fr, p - 0.65, p + 0.65, G - 0.45, G + 1.0, -0.2, 0); }   // (a stone foot, so no brick shows through the canopies)
      piersOf.set(i, [0.45, ...piers.slice(1, -1), L - 0.45]);
      // the arcade: square stone columns on the face line, the shop wall 3.9 m back, a stone soffit and beam
      for (const p of [0.45, ...piers.slice(1, -1), L - 0.45]) F.fbox(LIM, fr, p - 0.45, p + 0.45, 0, G, 0, 0.9);
      F.hq(LIM, fr, 0, L, G - 0.45, 0, REC, -1);
      fab.fb(LIM, fr, -0.05, L + 0.05, G - 0.45, G, -0.12, 0.25);
      const fi = F.frame(fr.P(0, 0, REC)[0], fr.P(0, 0, REC)[2], fr.n[0], fr.n[2]); fi.L = L;
      const gh = [];
      ground(fi, piers.slice(0, -1).map((p, k) => [p + 0.35, piers[k + 1] - 0.35]), spans, gh, 4.2, (name, u0, u1) => {
        // the shops' names stand on the arcade's beam: 3.9 m back behind its columns, one always hid some of the letters
        const txt = signText(name), pitch = Math.min(0.28, (u1 - u0 - 0.7) / Math.max(1, txt.length)); if (pitch < 0.13) return;
        const hgt = Math.min(0.28, pitch * 1.3); F.letters(P('stone', '#5a1f22'), fr, txt, (u0 + u1) / 2, G - 0.225 - hgt / 2, hgt, pitch, -0.13, 0.18);
      });
      F.wall(LIM, fi, 0, L, 0, G - 0.45, gh, 0.34);
      // sloped canopies over the bus kerb, one per bay, on tie rods
      for (let k = 0; k < n; k++) {
        const u0 = piers[k] + (k ? 0 : 0.1), u1 = piers[k + 1] - (k < n - 1 ? 0 : 0.1), yi = G + 0.55, yo = G + 0.12, o = -3.3;
        F.quad(CAN, fr.P(u0, yi, 0), fr.P(u1, yi, 0), fr.P(u1, yo, o), fr.P(u0, yo, o), [fr.n[0], 1, fr.n[2]]);
        F.quad(CAN, fr.P(u1, yi - 0.07, 0), fr.P(u0, yi - 0.07, 0), fr.P(u0, yo - 0.07, o), fr.P(u1, yo - 0.07, o), [0, -1, 0]);
        fab.fb(WHT, fr, u0, u1, yo - 0.32, yo + 0.03, o - 0.06, o + 0.05);
        for (const u of [u0 + 0.6, u1 - 0.6]) F.beam(MET, fr.P(u, yi + 1.5, -0.05), fr.P(u, yo + 0.05, o + 0.35), 0.06, 0.06);
      }
    } else if (west) {
      // from the north end (u = 0): a pair, the clock bay, a blank stair bay, five pairs
      const CB0 = 7.6, CB1 = 15.6, PB = 19.6, n = 5, m = (L - 1.4 - PB) / n;
      const piers = [PB]; for (let k = 1; k <= n; k++) piers.push(PB + k * m);
      const uh = [];
      pair(fr, (1.4 + CB0) / 2, uh);
      for (let k = 0; k < n; k++) pair(fr, PB + (k + 0.5) * m, uh);
      F.wall(BRK, fr, 0, CB0, G, BAND, uh.filter(h => h.u < CB0), 0.3);
      F.wall(BRK, fr, CB1, L, G, BAND, uh.filter(h => h.u > CB1), 0.3);
      for (const p of [1.4, ...piers]) pilaster(fr, p);
      piersOf.set(i, [0.45, CB0, CB1, ...piers.slice(0, -1), L - 0.45]);
      const gh = [];
      ground(fr, [[1.9, CB0 - 0.3], [CB1 + 0.5, PB - 0.5], ...piers.slice(0, -1).map((p, k) => [p + 0.5, piers[k + 1] - 0.5])], spans, gh);
      F.wall(LIM, fr, 0, CB0, 0, G, gh.filter(h => h.u < CB0), 0.34);
      F.wall(LIM, fr, CB1, L, 0, G, gh.filter(h => h.u > CB1), 0.34);
      for (const p of [1.4, ...piers]) fab.fb(LIM, fr, p - 0.5, p + 0.5, 0, G, -0.12, 0);
      // the clock bay: stone, 0.6 m proud, one tall arch with the clock, the entrance doors below
      const cb = F.frame(fr.P(CB0, 0, -0.6)[0], fr.P(CB0, 0, -0.6)[2], fr.n[0], fr.n[2]), CL = CB1 - CB0, cu = CL / 2;
      const ch = { u: cu, w: 4.6, y0: G + 0.45, y1: 10.5, arch: true, D: 0.35, rev: LIM };
      F.wall(LIM, cb, 0, CL, G, BAND, [ch], 0.35);
      F.sash(WHT, cb, ch, 0.35, { cols: 4, rows: 5, t: 0.1, bar: 0.05, meet: false });
      F.archBand(LIM, cb, cu, 10.5, 2.3, 2.75, 0.12, 10);
      const dh = [];
      for (const du of [cu - 1.7, cu + 1.7]) {
        dh.push({ u: du, w: 2.3, y0: 0.05, y1: 3.05, D: 0.4, rev: LIM, noGlass: true });
        F.fq(F.GL, cb, du - 1.05, du + 1.05, 0.05, 2.95, 0.38);
        F.fq(MULL, cb, du - 0.03, du + 0.03, 0.05, 2.95, 0.36); F.fq(MULL, cb, du - 1.15, du + 1.15, 2.3, 2.38, 0.36);
      }
      F.wall(LIM, cb, 0, CL, 0, G, dh, 0.4);
      F.sq(LIM, fr, CB0, 0, BAND, -0.6, 0, -1); F.sq(LIM, fr, CB1, 0, BAND, -0.6, 0, 1);
      fab.fb(LIM, fr, CB0 - 0.2, CB1 + 0.2, BAND, H3, -0.82, 0);
      // the clock in the glazing
      const cy = 8.7, rr = 1.05, ring = [];
      for (let k = 0; k < 20; k++) ring.push([cu + Math.cos(k / 20 * Math.PI * 2) * rr, cy + Math.sin(k / 20 * Math.PI * 2) * rr]);
      const face = new kit.THREE.ShapeGeometry(new kit.THREE.Shape(ring.map(([x, y]) => new kit.THREE.Vector2(x, y)))); face.translate(0, 0, 0.3); face.applyMatrix4(cb.m);
      fab.glowBox('#f6f2e4', face);
      F.ringBand(P('stone', '#1f1f1f'), cb, cu, cy, rr, rr + 0.12, 0.06, 16);
      F.beam(P('stone', '#1a1a1a'), cb.P(cu, cy, -0.33), cb.P(cu + 0.45, cy + 0.5, -0.33), 0.07, 0.03, [cb.n[0], 0, cb.n[2]]);
      F.beam(P('stone', '#1a1a1a'), cb.P(cu, cy, -0.34), cb.P(cu - 0.18, cy + 0.85, -0.34), 0.06, 0.03, [cb.n[0], 0, cb.n[2]]);
      for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); F.fq(P('stone', '#1a1a1a'), cb, cu + c * 0.88 - 0.04, cu + c * 0.88 + 0.04, cy + s * 0.88 - 0.1, cy + s * 0.88 + 0.1, -0.31); }
      // flat entrance canopy on round white columns
      fab.fb(MET, fr, 1.2, CB1 + 0.4, 3.5, 4.1, -4.6, 0);
      for (const u of [2.4, 8.0, 13.6]) { const p = fr.P(u, 0, -4.15); F.cyl(WHT, 0.27, 0.27, 3.5, p[0], 0, p[2], 10); kit.collideCircle(p[0], p[2], 0.3, 3.6); }
    } else if (end) {
      // the ends: three wide arches in brick
      const n = 3, m = (L - 1.6) / n, uh = [], gh = [];
      for (let k = 0; k < n; k++) arch(fr, 0.8 + (k + 0.5) * m, 3.0, 9.9, uh, 3);
      F.wall(BRK, fr, 0, L, G, BAND, uh, 0.3);
      for (const p of [0.45, L - 0.45]) fab.fb(BRK, fr, p - 0.45, p + 0.45, G, BAND, -0.14, 0);
      piersOf.set(i, [0.45, 0.8 + m, 0.8 + 2 * m, L - 0.45]);
      ground(fr, [0, 1, 2].map(k => [0.8 + k * m + 0.35, 0.8 + (k + 1) * m - 0.35]), spans, gh);
      F.wall(LIM, fr, 0, L, 0, G, gh, 0.34);
    } else {
      // jogs: brick over the stone ground floor; the two by the east front open onto the arcade
      F.wall(BRK, fr, 0, L, G, BAND, []);
      let g0 = 0, g1 = L;
      if (same(a, eastB)) g0 = Math.min(L, REC); else if (same(b, eastA)) g1 = Math.max(0, L - REC);
      if (g1 - g0 > 0.1) F.wall(LIM, fr, g0, g1, 0, G, []);
      if (g0 > 0 || g1 < L) fab.fb(LIM, fr, g0 > 0 ? -0.05 : g1, g0 > 0 ? g0 : L + 0.05, G - 0.45, G, -0.12, 0.25);
      if (L > 3) F.fpoly(LIM, fr, [[L / 2, 7.6], [L / 2 + 0.5, 8.1], [L / 2, 8.6], [L / 2 - 0.5, 8.1]], -0.03);
      piersOf.set(i, [0.45, L - 0.45]);
    }
    // the sill course over the ground floor and the stone band under the clerestory
    fab.fb(LIM, fr, -0.05, L + 0.05, G - 0.05, G + 0.3, -0.12, 0);
    fab.fb(LIM, fr, -0.05, L + 0.05, BAND, H3, -0.2, 0);
    fab.fb(LIM, fr, -0.1, L + 0.1, H3 - 0.22, H3, -0.36, 0);
  });
  // clerestory: glass 0.8 m back behind white square piers, a white architrave, the sloped standing-seam fascia
  const inner = kit.offset(R, -0.8);
  F.flatPoly(LIM, R, H3, 1, [inner]);
  F.ringWalls(inner, (fr) => { F.wall(F.GL, fr, 0, fr.L, H3, H4, []); for (let u = 1.2; u < fr.L - 0.3; u += 1.6) F.fq(MULL, fr, u - 0.04, u + 0.04, H3, H4, -0.01); });
  const Rw = F.ringWalls(R, () => {}), N = Rw.length;
  const dir = (k) => { const a = Rw[(k + N) % N], b = Rw[(k + 1 + N) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const convex = (dp, dn) => dn[0] * -dp[1] + dn[1] * dp[0] < 0;   // the next edge turns away from the previous edge's outward normal
  F.ringWalls(R, (fr, i) => {
    const L = fr.L;
    for (const p of piersOf.get(i) || [0.45, L - 0.45]) fab.fb(WHT, fr, p - 0.45, p + 0.45, H3, H4, -0.04, 0.8);
    fab.fb(WHT, fr, -0.06, L + 0.06, H4, ARC, -0.1, 0.8);
    const e0 = convex(dir(i - 1), dir(i)) ? 0.57 : -0.57, e1 = convex(dir(i), dir(i + 1)) ? 0.57 : -0.57;
    F.quad(MET, fr.P(-0.1, ARC, -0.1), fr.P(L + 0.1, ARC, -0.1), fr.P(L + 0.1 + e1, HT, -0.67), fr.P(-0.1 - e0, HT, -0.67), [fr.n[0], 0.5, fr.n[2]]);
    F.quad(MET, fr.P(L + 0.1, ARC, -0.1), fr.P(-0.1, ARC, -0.1), fr.P(-0.1 - e0, HT, -0.67), fr.P(L + 0.1 + e1, HT, -0.67), [-fr.n[0], -0.5, -fr.n[2]]);
    for (let u = 0.7; u < L - 0.3; u += 1.4) F.quad(SEAM, fr.P(u - 0.025, ARC + 0.02, -0.13), fr.P(u + 0.025, ARC + 0.02, -0.13), fr.P(u + 0.025, HT - 0.02, -0.7), fr.P(u - 0.025, HT - 0.02, -0.7), [fr.n[0], 0.5, fr.n[2]]);
  });
  F.flatPoly(C.roof, F.wind(kit.offset(R, 0.6)), HT - 0.04);
  for (const [x, z, h] of [[-1185, -930, 4], [-1190, -945, 5.5], [-1193, -925, 3.2]]) F.cyl(MET, 0.06, 0.06, h, x, HT, z, 6);
  // collision: the footprint less the arcade strip, the arcade columns
  {
    const ia = eastA && [eastA[0] - 0.955 * REC, eastA[1] - 0.297 * REC], ib = eastB && [eastB[0] - 0.955 * REC, eastB[1] - 0.297 * REC];
    const ring = Rw.map(p => same(p, eastA) ? ia : same(p, eastB) ? ib : p);
    kit.uncollideFootprint(id); kit.collidePoly(ring, HT);
    if (eastA && eastB) { const L = Math.hypot(eastB[0] - eastA[0], eastB[1] - eastA[1]), tx = (eastB[0] - eastA[0]) / L, tz = (eastB[1] - eastA[1]) / L, ang = Math.atan2(tz, tx); for (let k = 0; k <= 8; k++) { const u = k === 0 ? 0.45 : k === 8 ? L - 0.45 : 1.4 + k * (L - 2.8) / 8; kit.collideBox(eastA[0] + tx * u - 0.955 * 0.45, eastA[1] + tz * u - 0.297 * 0.45, 0.9, 0.9, ang, G); } }
  }
  // the detached bus-bay canopy on the bay road south of the terminal
  {
    const P0 = [-1209.6, -885.5], P1 = [-1179.7, -901.9], l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), t = [(P1[0] - P0[0]) / l, (P1[1] - P0[1]) / l];
    const nb = [t[1], -t[0]];   // toward the terminal
    const o = [P0[0] + t[0] * 2.5 + nb[0] * 7.4, P0[1] + t[1] * 2.5 + nb[1] * 7.4];
    const fr = F.frame(o[0], o[1], -nb[0], -nb[1]), LC = 18.5;   // faces the road; u runs east along it
    F.fbox(P('stone', '#e4e2dc'), fr, 0, LC, 4.35, 4.95, -4.9, 0);
    F.hq(CAN, fr, 0.08, LC - 0.08, 4.97, -4.82, -0.08, 1);
    for (let u = 0.6; u < LC; u += 5.75) for (const d of [-4.25, -0.65]) {
      F.fbox(WHT, fr, u - 0.22, u + 0.22, 0, 4.35, d - 0.22, d + 0.22);
      const p = fr.P(u, 0, d); kit.collideBox(p[0], p[2], 0.44, 0.44, Math.atan2(fr.d[2], fr.d[0]), 4.4);
    }
  }
}

// ---------------------------------------------------------------- Champaign City Building (1937), 102 N Neil St
// Art Deco in buff brick and limestone: three-storey wings along Neil and University and the corner tower, its piers
// stepping back in stages, vertical window strips with carved spandrels, a green copper pyramid, lantern and mast.
function cityBuilding(fab, kit, env) {
  const { F, C } = fab, P = F.P;
  const BUF = P('brick', '#d8c7a6'), LIM = P('stone', '#e0d6c0'), FRM = P('stone', '#6f8c86'), COPR = P('roof', '#6fa592'), SPN = P('stone', '#c9bd9f');
  const rec = env.byId.get('w139208787'); if (!rec) return;
  const H = 14.1;
  // wings (the whole footprint): vertical strips of paired windows between brick piers
  F.ringWalls(rec.r, (fr, i, a, b) => {
    const L = fr.L, gh = 4.4, holes = [], ua = fr.n[2] > 0.9 ? 11.5 : 0, ub = fr.n[0] < -0.9 ? L - 11.5 : L;   // not where the corner tower stands: its walls are its own
    const cl = fab.classify(rec, a, b, fr);
    if (cl.kind === 'party') { F.wall(BUF, fr, 0, L, 0, H, []); return; }
    const n = Math.max(1, Math.round((L - 1) / 3.0)), bw = (L - 1) / n;
    for (let k = 0; k < n; k++) {
      const u = 0.5 + bw * (k + 0.5); if (u - bw / 2 < ua - 0.6 || u + bw / 2 > ub + 0.6) continue;
      for (let f = 0; f < 3; f++) {
        const y0 = f === 0 ? 1.1 : gh + (f - 1) * 3.6 + 0.8, y1 = f === 0 ? 3.5 : y0 + 2.3;
        holes.push({ u, w: Math.min(1.7, bw * 0.6), y0, y1, D: 0.25, rev: LIM });
        F.sash(FRM, fr, { u, w: Math.min(1.7, bw * 0.6), y0, y1 }, 0.25, { cols: 2, rows: 3, meet: false });
        if (f > 0) F.fq(SPN, fr, u - Math.min(1.7, bw * 0.6) / 2, u + Math.min(1.7, bw * 0.6) / 2, y0 - 0.8, y0 - 0.05, -0.02);
      }
      fab.fb(BUF, fr, u + bw / 2 - 0.25, u + bw / 2 + 0.25, 0, H - 0.6, -0.15, 0);
    }
    F.wall(BUF, fr, ua, ub, 0, H, holes, 0.25);
    fab.fb(LIM, fr, ua, ub, 0, 0.9, -0.08, 0); fab.fb(LIM, fr, ua, ub, H - 0.9, H - 0.6, -0.12, 0); fab.fb(LIM, fr, ua ? ua : -0.05, ub < L ? ub : L + 0.05, H - 0.15, H, -0.1, 0.3);
  });
  F.flatRoof(rec.r, H - 0.7, H, { roofP: C.roof, copeP: LIM, wallP: BUF, t: 0.3 });
  // tower on the Neil / University corner
  const x0 = -1378.9, z1 = -1000.5, S0 = 11.6;
  const stages = [[0, 26.5, 0], [26.5, 29.6, 0.9], [29.6, 32.2, 1.8]];
  for (const [y0, y1, ins] of stages) {
    const r = rect(x0 + ins, x0 + S0 - ins, z1 - S0 + ins, z1 - ins);
    F.ringWalls(r, (fr) => {
      const L = fr.L, holes = [];
      if (y0 === 0) {
        // three vertical window strips per face between corner piers, a door on the Neil face
        for (const u of [L * 0.28, L * 0.5, L * 0.72]) {
          for (let y = 4.6; y < y1 - 2.5; y += 3.4) { holes.push({ u, w: 1.3, y0: y, y1: y + 2.3, D: 0.3, rev: LIM }); F.sash(FRM, fr, { u, w: 1.3, y0: y, y1: y + 2.3 }, 0.3, { cols: 2, rows: 3, meet: false }); F.fq(SPN, fr, u - 0.65, u + 0.65, y + 2.32, y + 3.38, 0.12); }
          fab.fb(BUF, fr, u + L * 0.11 - 0.2, u + L * 0.11 + 0.2, 4.2, y1 - 0.3, -0.25, 0);
        }
        if (fr.n[0] < -0.9) {   // Neil front: stone door surround, balcony slab, CITY BUILDING
          holes.push({ u: L / 2, w: 2.0, y0: 0.05, y1: 3.0, D: 0.45, rev: LIM, noGlass: true });
          F.door(fr, L / 2, 0.44, { w: 2.0, h: 2.95, y0: 0.05, frameP: P('stone', '#2e2a24'), pull: 'bar' });
          for (const s of [-1, 1]) fab.fb(LIM, fr, L / 2 + s * 1.4 - 0.4, L / 2 + s * 1.4 + 0.4, 0, 3.0, -0.35, 0);
          fab.fb(LIM, fr, L / 2 - 1.8, L / 2 + 1.8, 3.0, 4.2, -0.35, 0);
          fab.fb(LIM, fr, L / 2 - 1.6, L / 2 + 1.6, 4.2, 4.45, -0.9, 0);
          F.letters(P('stone', '#5f574a'), fr, 'CITY BUILDING', L / 2, 3.35, 0.38, 0.27, -0.37, 0.14);
        } else for (const u of [L * 0.28, L * 0.5, L * 0.72]) { holes.push({ u, w: 1.3, y0: 1.1, y1: 3.4, D: 0.3, rev: LIM }); }
        for (const [a, b] of F.beside(L, fr.n[0] < -0.9 && { u: L / 2, w: 2.0, y0: 0, y1: 3 }, 0, 0.9, 0.1)) fab.fb(LIM, fr, a, b, 0, 0.9, -0.1, 0);
      } else for (const u of [L * 0.35, L * 0.65]) { holes.push({ u, w: 0.9, y0: y0 + 0.6, y1: y1 - 0.5, D: 0.25, rev: LIM }); F.sash(FRM, fr, { u, w: 0.9, y0: y0 + 0.6, y1: y1 - 0.5 }, 0.25, { cols: 1, rows: 2 }); }
      // stepping corner piers
      F.wall(BUF, fr, 0, L, y0, y1, holes, 0.3);
      fab.fb(BUF, fr, -0.25, 0.9, y0, y1 + 0.5, -0.25, 0); fab.fb(BUF, fr, L - 0.9, L + 0.25, y0, y1 + 0.5, -0.25, 0);
      fab.fb(LIM, fr, -0.1, L + 0.1, y1 - 0.25, y1, -0.15, 0);
    });
    F.flatPoly(C.roof, F.wind(r), y1);
  }
  // copper pyramid, lantern, mast
  { const ins = 2.0, y = 32.2, cx = x0 + S0 / 2, cz = z1 - S0 / 2, h = S0 / 2 - ins, top = 37.8;
    const c = [[cx - h, cz - h], [cx + h, cz - h], [cx + h, cz + h], [cx - h, cz + h]];
    for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4]; F.tri(COPR, [p[0], y, p[1]], [q[0], y, q[1]], [cx, top, cz], [(p[0] + q[0]) / 2 - cx, 1, (p[1] + q[1]) / 2 - cz]); }
    F.cyl(COPR, 0.5, 0.6, 1.6, cx, top - 0.8, cz, 8); F.cyl(COPR, 0.05, 0.55, 1.2, cx, top + 0.8, cz, 8);
    F.cyl(C.steel, 0.07, 0.09, 9, cx, top + 2.0, cz, 6);
    for (let k = 0; k < 3; k++) F.cyl(C.steel, 0.6 - k * 0.15, 0.6 - k * 0.15, 0.05, cx, top + 4 + k * 2, cz, 6);
  }
  kit.collideBox(x0 + S0 / 2, z1 - S0 / 2, S0, S0, 0, 38);
}

// ---------------------------------------------------------------- First National Bank Building (1910), 30 E Main St
// Jenney & Mundie in grey Bedford limestone; OSM gives five levels and the photos (first_national_bank_1/2, measured
// against the doors and a passer-by) about 26 m to the cornice on a front only 16 m wide. A tall rusticated base (the
// banking hall): five round-arched windows under radiating voussoirs on Walnut, the arched entrance between two windows
// with carved panels on Main, and a balcony on consoles over it. Above, a giant Corinthian order (flat pilasters on
// Walnut, two fluted columns between corner piers on Main) frames bays of windows: the lowest row set in stone under a
// band, the three above in one bronze frame with spandrel panels. An entablature with dentils, a deep cornice, antefixes
// and corner acroteria. The tower is the Main / Walnut corner (16 x 29 m) of the map's footprint; a metal-clad annex
// fills the rest on Main and a low pale block the rest on Walnut.
function firstNational(fab, kit, env) {
  const { F, C } = fab, P = F.P, { THREE } = kit;
  const LS = P('stone', '#d3cec3'), LSD = P('stone', '#bfb9ad'), GRV = P('stone', '#9d978b'), BRZ = P('stone', '#3d4842'), FRM = P('stone', '#e8e5de');
  const id = 'w275859973', rec = env.byId.get(id); if (!rec) return;
  const B = [-1277.3, -1145.1], dW = [-0.95, -0.3125], uS = [-0.314, 0.949], WT = 16, DT = 29;
  const Bw = [B[0] + dW[0] * WT, B[1] + dW[1] * WT], Se = [B[0] + uS[0] * DT, B[1] + uS[1] * DT], Sw = [Bw[0] + uS[0] * DT, Bw[1] + uS[1] * DT];
  const tower = [B, Bw, Sw, Se];
  const BASE = 9.0, CAP0 = 22.1, CAP1 = 23.3, CT = 26.3;
  // horizontal rustication joints, broken round the openings
  const joints = (fr, L, y0, y1, holes) => {
    for (let y = y0; y < y1; y += 0.62) {
      const cuts = [];
      for (const h of holes) {
        const r = h.w / 2, top = h.arch ? h.y1 + r + 0.45 : h.y1 + 0.1;
        if (y < h.y0 - 0.05 || y > top) continue;
        const hw = h.arch && y > h.y1 ? Math.sqrt(Math.max(0, (r + 0.45) ** 2 - (y - h.y1) ** 2)) : r + (h.arch ? 0.45 : 0.12);
        cuts.push([h.u - hw, h.u + hw]);
      }
      cuts.sort((p, q) => p[0] - q[0]);
      let u0 = 0.05;
      for (const [c0, c1] of cuts) { if (c0 > u0 + 0.1) F.fq(GRV, fr, u0, c0, y, y + 0.045, -0.005); u0 = Math.max(u0, c1); }
      if (L - 0.05 > u0 + 0.1) F.fq(GRV, fr, u0, L - 0.05, y, y + 0.045, -0.005);
    }
  };
  // an archivolt with radiating voussoir joints fanning into the rustication
  const vous = (fr, h, r1 = 1.5) => {
    const r = h.w / 2;
    F.archBand(LSD, fr, h.u, h.y1, r, r + 0.42, 0.1, 9);
    for (let k = 0; k < 9; k++) {
      const t = (k + 0.5) / 9 * Math.PI, c = Math.cos(t), s = Math.sin(t), px = -s * 0.025, py = c * 0.025;
      const a = [h.u + c * (r + 0.42), h.y1 + s * (r + 0.42)], b = [h.u + c * (r + r1), h.y1 + s * (r + r1)];
      F.quad(GRV, fr.P(a[0] + px, a[1] + py, -0.006), fr.P(a[0] - px, a[1] - py, -0.006), fr.P(b[0] - px, b[1] - py, -0.006), fr.P(b[0] + px, b[1] + py, -0.006), fr.n);
    }
    F.fq(LS, fr, h.u - 0.3, h.u + 0.3, h.y1 + r - 0.1, h.y1 + r + 0.62, -0.16);   // keystone
  };
  // a tall bronze frame through rows 2-4: spandrel panels and mullions in the slot
  const slot = (fr, u, w, y0, y1, mull, holes) => {
    holes.push({ u, w, y0, y1, D: 0.45, rev: LSD });
    for (const [s0, s1] of [[15.0, 16.1], [18.2, 19.3]]) { F.fq(BRZ, fr, u - w / 2, u + w / 2, s0, s1, 0.42); F.fq(GRV, fr, u - w / 2 + 0.15, u + w / 2 - 0.15, s0 + 0.3, s0 + 0.38, 0.415); }
    for (let k = 1; k < mull; k++) { const m = u - w / 2 + w * k / mull; F.fq(BRZ, fr, m - 0.07, m + 0.07, y0, y1, 0.42); }
    F.fq(BRZ, fr, u - w / 2, u + w / 2, y1 - 0.12, y1, 0.42); F.fq(BRZ, fr, u - w / 2, u + w / 2, y0, y0 + 0.1, 0.42);
  };
  // the lowest upper row: windows set in the stone with a band over them
  const row1 = (fr, u, w, holes) => { const h = { u, w, y0: 9.65, y1: 11.6, D: 0.35, rev: LSD }; holes.push(h); F.sash(BRZ, fr, h, 0.35, { cols: 1, rows: 2, t: 0.07, bar: 0.05 }); };
  F.ringWalls(tower, (fr, i, a, b) => {
    const L = fr.L, main = fr.n[2] < -0.8, walnut = fr.n[0] > 0.8;
    if (!main && !walnut) {
      // the south and west walls stand clear above the annexes: plain stone, flat windows
      const n = Math.max(1, Math.round((L - 4.6) / 3.4));
      for (const [y0, y1] of [[9.6, 11.6], [12.9, 15.0], [16.1, 18.2], [19.3, 21.4]]) for (let k = 0; k < n; k++) F.flatWin(fr, 2.3 + (L - 4.6) * (k + 0.5) / n, y0, y1, 1.4, BRZ, LSD);
      F.wall(LS, fr, 0, L, 7.0, CAP1, []);
      fab.fb(LSD, fr, -0.05, L + 0.05, BASE - 0.5, BASE, -0.12, 0);
    } else {
      // ---- base
      const bh = [];
      if (main) {
        // u runs west from the Walnut corner: the entrance arch between two windows with carved panels over them
        const eu = 8.0, ew = 3.6;
        bh.push({ u: eu, w: ew, y0: 0.05, y1: 5.0, arch: true, D: 0.6, rev: LSD, noGlass: true });
        F.fq(F.GL, fr, eu - ew / 2, eu + ew / 2, 0.05, 5.0, 0.55);
        F.fpoly(F.GL, fr, Array.from({ length: 11 }, (_, k) => [eu + Math.cos(k / 10 * Math.PI) * ew / 2, 5.0 + Math.sin(k / 10 * Math.PI) * ew / 2]), 0.55);
        F.fq(FRM, fr, eu - ew / 2, eu + ew / 2, 2.95, 3.1, 0.52); F.fq(FRM, fr, eu - 0.04, eu + 0.04, 0.05, 2.95, 0.52);
        for (const s of [-1, 1]) F.fq(FRM, fr, eu + s * 1.25 - 0.04, eu + s * 1.25 + 0.04, 0.05, 2.95, 0.52);
        F.archBand(LSD, fr, eu, 5.0, ew / 2, ew / 2 + 0.6, 0.18, 10);
        F.fq(LS, fr, eu - 0.35, eu + 0.35, 6.3, 7.5, -0.3); F.hq(LS, fr, eu - 0.35, eu + 0.35, 7.5, -0.3, 0, 1);
        for (const s of [-1, 1]) fab.fb(LSD, fr, eu + s * (ew / 2 + 0.3) - 0.3, eu + s * (ew / 2 + 0.3) + 0.3, 0.6, 5.0, -0.16, 0);
        for (const wu of [3.45, 12.55]) {
          const h = { u: wu, w: 1.45, y0: 1.5, y1: 4.6, D: 0.45, rev: LSD }; bh.push(h);
          F.sash(BRZ, fr, h, 0.45, { cols: 1, rows: 2, t: 0.08, bar: 0.05 });
          fab.fb(LSD, fr, wu - 0.95, wu + 0.95, 1.2, 1.5, -0.14, 0);
          fab.fb(LSD, fr, wu - 0.8, wu + 0.8, 5.5, 6.5, -0.1, 0); F.fq(GRV, fr, wu - 0.55, wu + 0.55, 5.7, 6.3, -0.105);
        }
      } else {
        // Walnut: five round-arched windows under radiating voussoirs
        for (let k = 0; k < 5; k++) {
          const uc = 2.3 + 1.92 + k * 5.14, h = { u: uc, w: 3.1, y0: 1.0, y1: 5.4, arch: true, D: 0.5, rev: LSD };
          bh.push(h);
          F.sash(FRM, fr, h, 0.5, { cols: 2, rows: 3, t: 0.09, bar: 0.05, meet: false });
          vous(fr, h);
          fab.fb(LSD, fr, uc - 1.75, uc + 1.75, 0.75, 1.0, -0.12, 0);
        }
      }
      F.wall(LS, fr, 0, L, 0, BASE, bh, 0.5);
      joints(fr, L, 0.65, 7.9, bh);
      fab.fb(LSD, fr, main ? -0.12 : 0, L + (main ? 0 : 0.12), 0, 0.6, -0.12, 0);
      fab.fb(LSD, fr, main ? -0.25 : 0, L + (main ? 0 : 0.25), 7.95, 8.4, -0.25, 0);
      fab.fb(LS, fr, main ? -0.5 : 0, L + (main ? 0 : 0.5), 8.4, BASE, -0.5, 0);
      // ---- the giant order
      const uh = [];
      if (main) {
        const bays = [[2.3, 4.65], [5.85, 10.15], [11.35, 13.7]];
        for (const [b0, b1] of bays) {
          const c = (b0 + b1) / 2, wide = b1 - b0 > 3;
          if (wide) { for (const du of [-1.35, 0, 1.35]) row1(fr, c + du, 1.0, uh); } else row1(fr, c, 1.5, uh);
          fab.fb(LSD, fr, b0 + 0.05, b1 - 0.05, 11.95, 12.45, -0.15, 0);
          slot(fr, c, b1 - b0 - 0.6, wide ? 13.3 : 12.85, 21.6, wide ? 3 : 1, uh);
        }
        // the pediment over the middle window of the balcony row
        F.tri(LSD, fr.P(6.4, 12.45, -0.2), fr.P(9.6, 12.45, -0.2), fr.P(8.0, 13.15, -0.2), fr.n);
        F.wall(LS, fr, 0, L, BASE, CAP1, uh, 0.45);
        // corner piers and the two fluted columns
        for (const [p0, p1] of [[0, 2.3], [13.7, 16]]) { fab.fb(LS, fr, p0, p1, BASE, CAP0, -0.35, 0); fab.fb(LSD, fr, p0 - 0.12, p1 + 0.12, BASE, BASE + 0.55, -0.45, 0); fab.fb(LSD, fr, p0 - 0.15, p1 + 0.15, CAP0, CAP0 + 0.7, -0.5, 0); fab.fb(LS, fr, p0 - 0.25, p1 + 0.25, CAP0 + 0.7, CAP1, -0.6, 0); }
        for (const cu of [5.25, 10.75]) {
          const p = fr.P(cu, 0, -0.78);
          F.cyl(LSD, 0.78, 0.78, 0.6, p[0], BASE, p[2], 12);
          F.geo(LS, kit.cyl(0.58, 0.62, CAP0 - BASE - 0.6, p[0], BASE + 0.6, p[2], 14, true));
          for (let k = 0; k < 9; k++) {   // flutes on the street half
            const t = Math.atan2(fr.n[2], fr.n[0]) + (k - 4) * 0.33, c = Math.cos(t), s = Math.sin(t), tx = -s * 0.03, tz = c * 0.03, r0 = 0.626, r1 = 0.588;
            F.quad(GRV, [p[0] + c * r0 - tx, BASE + 1.0, p[2] + s * r0 - tz], [p[0] + c * r0 + tx, BASE + 1.0, p[2] + s * r0 + tz], [p[0] + c * r1 + tx, CAP0 - 0.3, p[2] + s * r1 + tz], [p[0] + c * r1 - tx, CAP0 - 0.3, p[2] + s * r1 - tz], [c, 0, s]);
          }
          F.fbox(LSD, fr, cu - 0.7, cu + 0.7, CAP0, CAP0 + 0.7, -1.48, -0.08);
          F.fbox(LS, fr, cu - 0.9, cu + 0.9, CAP0 + 0.7, CAP1, -1.68, -0.08);
        }
        // the balcony on consoles over the entrance
        F.fbox(LS, fr, 4.2, 11.8, 9.0, 9.3, -1.55, 0);
        fab.fb(LS, fr, 4.2, 11.8, 9.3, 10.35, -1.55, -1.32);
        for (const e of [4.2, 11.58]) F.fbox(LS, fr, e, e + 0.22, 9.3, 10.35, -1.55, 0);
        for (let k = 0; k < 6; k++) { const q0 = 4.55 + k * 1.15; F.fq(GRV, fr, q0, q0 + 0.9, 9.45, 10.1, -1.56); F.fq(LS, fr, q0 + 0.3, q0 + 0.6, 9.62, 9.93, -1.565); }
        for (const cu of [4.6, 6.4, 9.6, 11.4]) fab.fb(LSD, fr, cu - 0.22, cu + 0.22, 7.9, 9.0, -1.35, 0);
      } else {
        // Walnut: corner piers, four pilasters, five bays of paired windows
        const pil = [[0, 2.3], [6.14, 7.44], [11.28, 12.58], [16.42, 17.72], [21.56, 22.86], [26.7, 29]];
        for (let k = 0; k < 5; k++) {
          const b0 = pil[k][1], b1 = pil[k + 1][0], c = (b0 + b1) / 2;
          for (const s of [-1, 1]) row1(fr, c + s * 0.85, 1.35, uh);
          fab.fb(LSD, fr, c - 0.17, c + 0.17, 9.65, 11.6, -0.12, 0);
          fab.fb(LSD, fr, b0 + 0.05, b1 - 0.05, 11.95, 12.45, -0.15, 0);
          slot(fr, c, b1 - b0 - 0.55, 12.85, 21.6, 2, uh);
        }
        F.wall(LS, fr, 0, L, BASE, CAP1, uh, 0.45);
        for (const [p0, p1] of pil) {
          const pr = p1 - p0 > 2 ? -0.35 : -0.3;
          fab.fb(LS, fr, p0, p1, BASE, CAP0, pr, 0);
          fab.fb(LSD, fr, p0 - 0.12, p1 + 0.12, BASE, BASE + 0.55, pr - 0.1, 0);
          fab.fb(LSD, fr, p0 - 0.15, p1 + 0.15, CAP0, CAP0 + 0.7, pr - 0.15, 0);
          fab.fb(LS, fr, p0 - 0.25, p1 + 0.25, CAP0 + 0.7, CAP1, pr - 0.25, 0);
        }
      }
    }
    // ---- entablature (all four sides; the dentils and antefixes on the two street fronts)
    fab.fb(LS, fr, -0.4, L + 0.4, CAP1, CAP1 + 0.7, -0.4, 0);
    fab.fb(LS, fr, -0.25, L + 0.25, CAP1 + 0.7, 24.9, -0.25, 0);
    if (main || walnut) for (let q = 0.3; q < L - 0.1; q += 0.5) { F.fq(LSD, fr, q - 0.11, q + 0.11, 24.9, 25.2, -0.6); F.hq(LSD, fr, q - 0.11, q + 0.11, 24.9, -0.6, -0.25, -1); }
    fab.fb(LSD, fr, -0.3, L + 0.3, 24.9, 25.2, -0.3, 0);
    fab.fb(LS, fr, -1.25, L + 1.25, 25.2, 25.85, -1.25, 0);
    fab.fb(LSD, fr, -1.08, L + 1.08, 25.85, CT, -1.08, 0.3);
    if (main || walnut) for (let q = 0.9; q < L - 0.5; q += 1.6) { F.fq(LS, fr, q - 0.15, q + 0.15, CT, CT + 0.42, -0.98); F.hq(LS, fr, q - 0.15, q + 0.15, CT + 0.42, -0.98, -0.8, 1); }
  });
  // acroteria on the cornice corners
  { const N = [0.3125, -0.95], E = [0.949, 0.314], ry = Math.atan2(-dW[1], dW[0]);
    for (const [p, a, b] of [[B, N, E], [Bw, N, [-E[0], -E[1]]], [Sw, [-N[0], -N[1]], [-E[0], -E[1]]], [Se, [-N[0], -N[1]], E]]) F.boxr(LS, p[0] + (a[0] + b[0]) * 0.75, p[1] + (a[1] + b[1]) * 0.75, 0.9, 0.9, CT, CT + 0.95, ry); }
  F.flatPoly(C.roof, F.wind(tower), CT - 0.3);
  { const c = [(B[0] + Sw[0]) / 2, (B[1] + Sw[1]) / 2]; F.boxr(C.rtu, c[0], c[1], 4.2, 3.4, CT - 0.3, CT + 2.2, -Math.atan2(dW[1], dW[0])); }
  // ---- the annexes
  const wAnn = [[-1300.1, -1152.6], Bw, Sw, [-1303.2, -1120.2], [-1310.1, -1122.5]];
  const sAnn = [Sw, Se, [-1294.4, -1093.4], [-1310.4, -1098.6], [-1303.2, -1120.2]];
  const shared = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (let k = 0; k < 4; k++) { const p = tower[k], q = tower[(k + 1) % 4]; if (env.segD(m[0], m[1], [p[0], p[1], q[0], q[1]]) < 0.3) return true; } return false; };
  const MT = P('stone', '#b5b8b8'), SEAMP = P('stone', '#9a9d9e'), PALE = P('stone', '#dad7cf'), MULL = P('stone', '#2f3336');
  F.ringWalls(wAnn, (fr, i, a, b) => {
    if (shared(a, b)) return;
    const L = fr.L;
    if (fr.n[2] < -0.8) {
      // Main: corrugated metal with a glass door and a window
      const holes = [{ u: L * 0.28, w: 1.1, y0: 0.05, y1: 2.4, D: 0.25, rev: MULL, noGlass: true }, { u: L * 0.68, w: 2.6, y0: 0.9, y1: 2.6, D: 0.25, rev: MULL }];
      F.fq(F.GL, fr, L * 0.28 - 0.5, L * 0.28 + 0.5, 0.05, 2.35, 0.24);
      F.wall(MT, fr, 0, L, 0, 8.4, holes, 0.25);
      for (let q = 0.45; q < L - 0.2; q += 0.9) { const low = holes.some(h => Math.abs(q - h.u) < h.w / 2 + 0.05); F.fq(SEAMP, fr, q - 0.03, q + 0.03, low ? 2.8 : 0.3, 8.1, -0.01); }
    } else F.wall(MT, fr, 0, L, 0, 8.4, []);
    fab.fb(P('stone', '#8f9292'), fr, -0.05, L + 0.05, 8.1, 8.4, -0.08, 0);
  });
  F.flatPoly(C.roof, F.wind(wAnn), 8.3);
  F.ringWalls(sAnn, (fr, i, a, b) => {
    if (shared(a, b)) return;
    const L = fr.L, holes = [];
    if (fr.n[0] > 0.8 && L > 8) {
      // Walnut: three windows and a door below, a ribbon of windows above
      for (let k = 0; k < 4; k++) { const u = 2.5 + (L - 5) * (k + 0.5) / 4; if (k === 1) { holes.push({ u, w: 1.2, y0: 0.05, y1: 2.5, D: 0.2, rev: MULL, noGlass: true }); F.fq(F.GL, fr, u - 0.55, u + 0.55, 0.05, 2.45, 0.19); } else holes.push({ u, w: 2.4, y0: 0.9, y1: 2.7, D: 0.2, rev: MULL }); }
      holes.push({ u: L / 2, w: L - 4, y0: 4.2, y1: 5.8, D: 0.18, rev: MULL });
      for (let u = 2 + 1.6; u < L - 2.2; u += 1.6) F.fq(MULL, fr, u - 0.04, u + 0.04, 4.2, 5.8, 0.17);
    }
    F.wall(PALE, fr, 0, L, 0, 7.2, holes, 0.2);
    fab.fb(P('stone', '#c4c1b8'), fr, -0.05, L + 0.05, 6.9, 7.2, -0.08, 0);
  });
  F.flatPoly(C.roof, F.wind(sAnn), 7.1);
  kit.uncollideFootprint(id); kit.collidePoly(tower, CT); kit.collidePoly(wAnn, 8.4); kit.collidePoly(sAnn, 7.2);
}

// ---------------------------------------------------------------- Emmanuel Memorial Episcopal Church, 208 W University
// red brick Gothic with limestone quoins: the steep slate gable to University with its big pointed tracery window and
// red door, the square crenellated tower set back to the west, low slate-roofed wings.
function emmanuel(fab, kit, env) {
  const { F, C } = fab, P = F.P;
  const RB = P('brick', '#9a4a3a'), LS = P('stone', '#dcd6c6'), SL = P('roof', '#4e5157'), RED = P('stone', '#c8182a');
  const id = 'w284332673', rec = env.byId.get(id); if (!rec) return;
  // nave: the east block of the footprint, gable to University (south, +z); tower set back to its west
  const x0 = -1620.6, x1 = -1604.1, zS = -1008.3, zN = -1040.2, eave = 9.0, ridge = 16.6, xm = (x0 + x1) / 2, L = x1 - x0;
  const tx0 = -1631.7, tx1 = -1620.6, tz0 = -1021.6, tz1 = -1010.8, TH = 24.5;
  const inNave = (x, z) => x > x0 - 0.3 && x < x1 + 0.3 && z > zN - 0.3 && z < zS + 0.3;
  // low parish wings: every other footprint edge to 6.2 m, stone coping, slate pent edge, quoins
  F.ringWalls(rec.r, (fr, i, a, b) => {
    let u0 = 0, u1 = fr.L;
    if (inNave(a[0], a[1]) && inNave(b[0], b[1])) return;
    if (Math.abs(a[1] - tz1) < 0.3 && Math.abs(b[1] - tz1) < 0.3) return;          // the tower's own front
    // an edge running into the nave (the north edge): stop at the nave's west wall
    if (inNave(a[0], a[1])) u0 = Math.abs(a[0] - x0); if (inNave(b[0], b[1])) u1 = fr.L - Math.abs(b[0] - x0);
    if (u1 - u0 < 0.3) return;
    const holes = [];
    if (u1 - u0 > 6) for (let u = u0 + 2; u < u1 - 1.5; u += 3.2) { holes.push({ u, w: 0.8, y0: 1.6, y1: 4.0, arch: true, D: 0.25, rev: LS }); F.sash(P('stone', '#5b4a3a'), fr, { u, w: 0.8, y0: 1.6, y1: 4.0, arch: true }, 0.25, { cols: 1, rows: 3, meet: false }); }
    F.wall(RB, fr, u0, u1, 0, 6.2, holes, 0.25);
    fab.fb(LS, fr, u0 - 0.05, u1 + 0.05, 0, 0.5, -0.06, 0);
    F.sheet(SL, fr.P(u0 - 0.3, 6.2, -0.4), fr.P(u1 + 0.3, 6.2, -0.4), fr.P(u1 + 0.3, 7.4, 1.2), fr.P(u0 - 0.3, 7.4, 1.2), [fr.n[0], 1, fr.n[2]]);
    for (const [u, s] of [[u0, -1], [u1, 1]]) F.tri(RB, fr.P(u, 6.2, 0), fr.P(u, 6.2, 1.15), fr.P(u, 7.36, 1.15), [fr.d[0] * s, 0, fr.d[2] * s]);   // the shed roof's ends
    F.hq(LS, fr, u0 - 0.3, u1 + 0.3, 6.19, -0.4, 0.02, -1);
    for (const q of [u0 + 0.3, u1 - 0.3]) for (let y = 0.6; y < 6; y += 1.1) fab.fb(LS, fr, q - 0.35, q + 0.35, y, y + 0.5, -0.04, 0);
  });
  F.flatPoly(C.roof, F.wind(kit.offset(rec.r, -1.1)), 7.3);
  // the south gable: big pointed tracery window, carved panel, red door in a pointed stone arch, lanterns
  const g = F.frame(x0, zS, 0, 1);   // faces south; u runs east from the west corner
  const wh = [{ u: L / 2, w: 4.4, y0: 5.6, y1: 10.6, arch: true, D: 0.4, rev: LS }, { u: L / 2, w: 2.0, y0: 0.05, y1: 2.6, arch: true, D: 0.5, rev: LS, noGlass: true }];
  F.wall(RB, g, 0, L, 0, ridge, wh, 0.4, 0, [[0, 0], [L, 0], [L, eave], [L / 2, ridge], [0, eave]]);
  F.sash(LS, g, wh[0], 0.4, { cols: 3, rows: 4, t: 0.14, bar: 0.1, meet: false });
  F.fq(RED, g, L / 2 - 1.0, L / 2 + 1.0, 0.05, 3.6, 0.49); F.door(g, L / 2, 0.47, { w: 2.0, h: 2.6, y0: 0.05, leaf: 2.45, wood: true, frameP: RED, pullP: P('stone', '#2a2a2a') });
  F.archBand(LS, g, L / 2, 10.6, 2.2, 2.65, 0.1, 10); F.archBand(LS, g, L / 2, 2.6, 1.0, 1.45, 0.12, 8);
  fab.fb(LS, g, L / 2 - 1.6, L / 2 + 1.6, 4.1, 5.2, -0.06, 0);
  for (const u of [L / 2 - 1.85, L / 2 + 1.85]) { const p = g.P(u, 2.2, -0.15); fab.glowBox('#ffd98a', kit.box(0.22, 0.32, 0.22, p[0], p[1], p[2])); fab.fb(P('stone', '#1c1c1c'), g, u - 0.14, u + 0.14, 2.52, 2.6, -0.3, 0); }
  for (const q of [0.35, L - 0.35]) for (let y = 0.6; y < eave; y += 1.1) fab.fb(LS, g, q - 0.4, q + 0.4, y, y + 0.5, -0.05, 0);
  F.beam(LS, g.P(-0.25, eave, -0.15), g.P(L / 2, ridge + 0.25, -0.15), 0.5, 0.35, [0, 0, 1]);
  F.beam(LS, g.P(L + 0.25, eave, -0.15), g.P(L / 2, ridge + 0.25, -0.15), 0.5, 0.35, [0, 0, 1]);
  fab.fb(P('stone', '#2a2a2a'), g, L / 2 - 0.06, L / 2 + 0.06, ridge, ridge + 1.6, -0.12, 0); fab.fb(P('stone', '#2a2a2a'), g, L / 2 - 0.45, L / 2 + 0.45, ridge + 0.95, ridge + 1.07, -0.12, 0);
  // nave sides (lancets above the wing roofs on the west, full height on the east) and the plain north gable
  F.ringWalls(rect(x0, x1, zN, zS), (f) => {
    if (f.n[2] > 0.9) return;
    const h = [], east = f.n[0] > 0.9; if (east) for (let u = 3; u < f.L - 2; u += 4.2) h.push({ u, w: 1.0, y0: 3.0, y1: 7.0, arch: true, D: 0.3, rev: LS });
    if (f.n[2] < -0.9) { F.wall(RB, f, 0, f.L, 0, ridge, [{ u: f.L / 2, w: 2.4, y0: 6.0, y1: 9.5, arch: true, D: 0.35, rev: LS }], 0.35, 0, [[0, 0], [f.L, 0], [f.L, eave], [f.L / 2, ridge], [0, eave]]); return; }
    F.wall(RB, f, 0, f.L, 0, eave, h, 0.3);
    for (const hh of h) F.sash(P('stone', '#5b4a3a'), f, hh, 0.3, { cols: 1, rows: 3, meet: false });
    fab.fb(LS, f, -0.1, f.L + 0.1, eave - 0.3, eave, -0.12, 0);
    if (east) for (let u = 1; u < f.L; u += 4.2) fab.fb(RB, f, u - 0.35, u + 0.35, 0, eave - 1.2, -0.45, 0);   // buttresses
  });
  F.sheet(SL, [x0 - 0.5, eave - 0.45, zN - 0.3], [xm, ridge, zN - 0.3], [xm, ridge, zS + 0.3], [x0 - 0.5, eave - 0.45, zS + 0.3], [-1, 1, 0]);
  F.sheet(SL, [xm, ridge, zN - 0.3], [x1 + 0.5, eave - 0.45, zN - 0.3], [x1 + 0.5, eave - 0.45, zS + 0.3], [xm, ridge, zS + 0.3], [1, 1, 0]);
  // tower: set back left of the gable, crenellated, louvred pointed belfry openings, thin lancets lower down
  F.ringWalls(rect(tx0, tx1, tz0, tz1), (f) => {
    const Lt = f.L, h = [];
    for (const uu of [Lt * 0.32, Lt * 0.68]) { h.push({ u: uu, w: 1.1, y0: TH - 6.0, y1: TH - 3.2, arch: true, D: 0.3, rev: LS, noGlass: true }); for (let y = TH - 5.9; y < TH - 2.7; y += 0.32) F.fq(P('stone', '#3a3530'), f, uu - 0.52, uu + 0.52, y, y + 0.12, 0.28); }
    if (f.n[0] < 0.9) h.push({ u: Lt / 2, w: 0.55, y0: 9.0, y1: 11.8, arch: true, D: 0.25, rev: LS });
    if (f.n[2] > 0.9) h.push({ u: Lt / 2, w: 0.55, y0: 3.0, y1: 5.6, arch: true, D: 0.25, rev: LS });
    F.wall(RB, f, 0, Lt, 0, TH, h, 0.3);
    for (const q of [0.35, Lt - 0.35]) for (let y = 0.6; y < TH - 1; y += 1.1) fab.fb(LS, f, q - 0.4, q + 0.4, y, y + 0.5, -0.05, 0);
    for (const y of [7.2, 14.5]) fab.fb(LS, f, -0.08, Lt + 0.08, y, y + 0.3, -0.1, 0);
    fab.fb(LS, f, -0.1, Lt + 0.1, TH - 0.3, TH, -0.15, 0);
    for (let k = 0; k < 4; k++) { const uu = (k + 0.5) * Lt / 4; fab.fb(RB, f, uu - 0.6, uu + 0.6, TH, TH + 1.1, 0, 0.5); fab.fb(LS, f, uu - 0.66, uu + 0.66, TH + 1.1, TH + 1.28, -0.06, 0.56); }
  });
  F.flatPoly(C.roof, F.wind(rect(tx0, tx1, tz0, tz1)), TH - 0.2);
  kit.uncollideFootprint(id); kit.collidePoly(rec.r, 7.4); kit.collidePoly(rect(x0, x1, zN, zS), ridge); kit.collidePoly(rect(tx0, tx1, tz0, tz1), TH + 1.3);
}

// ---------------------------------------------------------------- The Station (the Illinois Central depot, 1924)
// Two-storey brick wings with a round-arched ground-floor arcade under hipped red tile, a stone-trimmed central pavilion
// that rises a storey higher (quoins, giant pilasters, cornice, attic), and a limestone porte-cochere on the Chestnut
// front: three arches on Ionic pilasters, one arch on each side, an entablature with dentils and a panelled parapet
// (the_station_ic_depot_1/2/4.jpg). The porch is 4 m deep so it stops short of the kerbside meters.
function station(fab, kit, env) {
  const { F } = fab, P = F.P, THREE = kit.THREE;
  const BRK = P('brick', '#7a372c'), LS = P('stone', '#d8d2c4'), LSD = P('stone', '#c3bcab'), TILE = P('roof', '#9a4a3a');
  const SASH = P('stone', '#e4dccb'), CU = P('stone', '#8d9c93'), RUST = P('stone', '#7b3a1c'), DARK = P('stone', '#2b2925');
  const id = 'w275859779', rec = env.byId.get(id); if (!rec) return;
  const GH = 5.1, H = 9.5, PH = 13.1, SP = 3.15, AW = 2.15, PR = 0.5, DP = 4.0, T = 0.9;
  let frW = null, frE = null; const ends = [];
  F.ringWalls(rec.r, (fr) => { if (fr.L > 60) { if (fr.n[0] < 0) frW = fr; else frE = fr; } else if (fr.L > 8) ends.push(fr); });
  if (!frW || !frE) return;
  const xz = (p) => [p[0], p[2]];
  const shift = (fr, d) => { const o = fr.P(0, 0, d), f = F.frame(o[0], o[2], fr.n[0], fr.n[2]); f.L = fr.L; return f; };
  const spans = (fr) => fab.spansOn(rec, [fr.px, fr.pz], null, fr);
  // the pavilion: u 38.5..54.5 on the west front (from the north end; the porch then clears the map's tree at its
  // south corner); the same section on the east face (u from the south)
  const PU0 = 38.5, PU1 = 54.5, LW = frW.L, LE = frE.L;
  const uE = (u) => { const p = frW.P(u, 0, 0); return (p[0] - frE.px) * frE.d[0] + (p[2] - frE.pz) * frE.d[2]; };
  const EU0 = uE(PU1), EU1 = uE(PU0);
  const pe = frE.P((EU0 + EU1) / 2, 0, 0), DEP = -((pe[0] - frW.px) * frW.n[0] + (pe[2] - frW.pz) * frW.n[2]);

  // ---- brick wings: an arcade below (pitch ~pitch), a window over each arch, stone courses; a shop's door is the arch
  // nearest the middle of its span, its other arches shop windows with low sills
  const plaque = (fr, c, name) => {
    const t = name.toUpperCase().replace(/[^A-Z0-9'.& ]/g, '').slice(0, 20), w = Math.min(3.1, 0.5 + t.length * 0.15);
    fab.fb(LSD, fr, c - w / 2, c + w / 2, 4.62, 4.93, -0.05, 0);
    F.letters(DARK, fr, t, c, 4.68, 0.2, Math.min(0.15, (w - 0.3) / Math.max(1, t.length)), -0.065, 0.11);
  };
  const wing = (fr, u0, u1, pitch, front, e0, e1, sp) => {
    const n = Math.max(1, Math.round((u1 - u0 - 2.4) / pitch)), m = (u1 - u0 - 2.4) / n, holes = [], cuts = [];
    const cs = []; for (let k = 0; k < n; k++) cs.push(u0 + 1.2 + (k + 0.5) * m);
    const doorAt = new Map();
    for (const s of sp) {
      let best = -1, bd = 1e9;
      cs.forEach((c, k) => { if (c < s[0] - 0.3 || c > s[1] + 0.3 || doorAt.has(k)) return; const d = Math.abs(c - (s[0] + s[1]) / 2); if (d < bd) { bd = d; best = k; } });
      if (best >= 0) doorAt.set(best, s);
    }
    cs.forEach((c, k) => {
      const door = doorAt.get(k), shop = !!door || sp.some(s => c > s[0] - 0.3 && c < s[1] + 0.3);
      const y0 = door ? 0.05 : shop ? 0.55 : 0.9;
      holes.push({ u: c, w: AW, y0, y1: SP, arch: true, D: 0.3, rev: LS });
      F.sash(SASH, fr, { u: c, w: AW, y0, y1: SP }, 0.3, { cols: 2, rows: door ? 1 : 2, t: 0.07, bar: 0.05, meet: false });
      if (door && door[2]) plaque(fr, c, door[2]);
      if (shop) cuts.push([c, y0]);
      F.archBand(LS, fr, c, SP, AW / 2, AW / 2 + 0.28, 0.06, front ? 8 : 6);
      if (front) {
        fab.fb(LS, fr, c - 0.16, c + 0.16, SP + AW / 2 - 0.1, SP + AW / 2 + 0.34, -0.1, 0);
        const w = 1.15, ya = 6.3, yb = 8.05;
        holes.push({ u: c, w, y0: ya, y1: yb, D: 0.2, rev: LS });
        F.sash(SASH, fr, { u: c, w, y0: ya, y1: yb }, 0.2, { cols: 1, rows: 2, t: 0.07, bar: 0.04, meet: true });
        F.fq(LS, fr, c - w / 2 - 0.17, c - w / 2, ya, yb + 0.17, -0.03); F.fq(LS, fr, c + w / 2, c + w / 2 + 0.17, ya, yb + 0.17, -0.03);
        F.fq(LS, fr, c - w / 2, c + w / 2, yb, yb + 0.17, -0.03);
      } else F.flatWin(fr, c, 6.3, 8.0, 1.1, SASH, LS);
    });
    // stone piers between the arches, with imposts at the springing
    for (let k = 0; k <= n; k++) {
      const p = u0 + 1.2 + k * m, hw = Math.min(0.75, (m - AW) / 2);
      fab.fb(LS, fr, p - hw, p + hw, 0.9, SP - 0.2, -0.05, 0);
      fab.fb(LS, fr, p - hw - 0.07, p + hw + 0.07, SP - 0.2, SP, -0.1, 0);
    }
    F.wall(BRK, fr, u0, u1, 0, H, holes, 0.3);
    // base course (cut round doors and shop windows: stone up to a shop window's sill), belt, sill course, frieze, cornice
    const x = (e, d) => (e ? d : 0);
    let a = u0 - x(e0, 0.08);
    for (const [c, y] of cuts) { fab.fb(LS, fr, a, c - AW / 2, 0, 0.9, -0.08, 0); if (y > 0.1) fab.fb(LS, fr, c - AW / 2, c + AW / 2, 0, y, -0.08, 0); a = c + AW / 2; }
    fab.fb(LS, fr, a, u1 + x(e1, 0.08), 0, 0.9, -0.08, 0);
    fab.fb(LS, fr, u0 - x(e0, 0.1), u1 + x(e1, 0.1), GH - 0.15, GH + 0.15, -0.1, 0);
    fab.fb(LS, fr, u0 - x(e0, 0.08), u1 + x(e1, 0.08), 6.12, 6.3, -0.08, 0);
    fab.fb(LS, fr, u0 - x(e0, 0.04), u1 + x(e1, 0.04), 8.7, 9.15, -0.04, 0);
    fab.fb(LS, fr, u0 - x(e0, 0.3), u1 + x(e1, 0.3), 9.15, H, -0.3, 0);
  };
  const spW = spans(frW), spE = spans(frE);
  wing(frW, 0, PU0, 3.3, true, 1, 0, spW); wing(frW, PU1, LW, 3.3, true, 0, 1, spW);
  wing(frE, 0, EU0, 4.4, false, 1, 0, spE); wing(frE, EU1, LE, 4.4, false, 0, 1, spE);
  for (const fr of ends) wing(fr, 0, fr.L, 4.6, true, 1, 1, spans(fr));
  // the pavilion's 0.5 m projection: stone returns at its corners
  for (const [fr, u, s] of [[frW, PU0, -1], [frW, PU1, 1], [frE, EU0, -1], [frE, EU1, 1]]) F.sq(LS, fr, u, 0, 9.2, -PR, 0, s);

  // ---- the central pavilion, front and back: stone ground floor and rusticated quoins, three windows between giant
  // pilasters, the main cornice, an attic of four windows between stone piers, coping
  const pav = (fr, p0, p1, front) => {
    const q0 = p0 + 1.5, q1 = p1 - 1.5, mid = (p0 + p1) / 2, gH = [], uH = [];
    for (const c of [mid - 3.85, mid, mid + 3.85]) {
      const h = front ? { u: c, w: 1.7, y0: 0.05, y1: 3.0, D: 0.3, rev: LS } : { u: c, w: 1.5, y0: 1.0, y1: 3.7, D: 0.25, rev: LS };
      gH.push(h); F.sash(SASH, fr, h, h.D, { cols: 2, rows: front ? 1 : 2, t: 0.08, bar: 0.05, meet: false });
      if (front) F.fq(SASH, fr, c - 0.85, c + 0.85, 2.3, 2.4, 0.27);
      fab.fb(LS, fr, c - h.w / 2 - 0.2, c + h.w / 2 + 0.2, h.y1, h.y1 + 0.32, -0.08, 0);
    }
    F.wall(LS, fr, p0, p1, 0, GH, gH, 0.3);
    fab.fb(LS, fr, p0 - 0.1, p1 + 0.1, GH - 0.15, GH + 0.15, -0.12, 0);
    for (const c of [mid - 3.6, mid, mid + 3.6]) {
      const h = { u: c, w: 1.3, y0: 6.5, y1: 8.4, D: 0.22, rev: LS }; uH.push(h);
      F.sash(SASH, fr, h, 0.22, { cols: 1, rows: 2, t: 0.07, bar: 0.04, meet: true });
      fab.fb(LS, fr, c - 0.75, c + 0.75, 6.32, 6.5, -0.08, 0);
    }
    F.wall(BRK, fr, q0, q1, GH, 8.7, uH, 0.22);
    for (const c of [mid - 5.4, mid - 1.8, mid + 1.8, mid + 5.4]) { fab.fb(LS, fr, c - 0.4, c + 0.4, GH + 0.15, 8.45, -0.16, 0); fab.fb(LS, fr, c - 0.5, c + 0.5, 8.45, 8.7, -0.22, 0); }
    // quoins: long and short blocks from the corners, on a stone backing
    for (const [a, b, s] of [[p0, q0, 1], [q1, p1, -1]]) {
      F.fq(LS, fr, a, b, GH + 0.15, 8.7, 0);
      for (let y = 0, k = 0; y < 8.6; y += 0.62, k++) { const w = k % 2 ? 1.5 : 1.12; fab.fb(LS, fr, s > 0 ? a : b - w, s > 0 ? a + w : b, y + 0.05, Math.min(8.7, y + 0.6), -0.12, 0); }
    }
    fab.fb(LS, fr, p0 - 0.1, p1 + 0.1, 8.7, 8.98, -0.1, 0);
    F.fq(LS, fr, p0, p1, 8.98, 9.2, 0);
    fab.fb(LS, fr, p0 - 0.5, p1 + 0.5, 9.2, 9.65, -0.5, 0);
    F.fq(BRK, fr, q0, q1, 9.65, 12.7, 0);
    for (const c of [mid - 4.5, mid - 1.5, mid + 1.5, mid + 4.5]) F.flatWin(fr, c, 10.25, 11.5, 0.95, SASH, LS);
    for (const c of [mid - 3, mid, mid + 3]) fab.fb(LS, fr, c - 0.35, c + 0.35, 9.65, 12.7, -0.1, 0);
    for (const [a, b] of [[p0, q0], [q1, p1]]) fab.fb(LS, fr, a, b, 9.65, 12.7, -0.14, 0);
    fab.fb(LS, fr, p0 - 0.22, p1 + 0.22, 12.7, PH, -0.22, 0);
  };
  pav(shift(frW, -PR), PU0, PU1, true);
  pav(shift(frE, -PR), EU0, EU1, false);
  // its sides above the wing roof
  for (const s of [F.frame(...xz(frW.P(PU0, 0, DEP + PR)), -frW.d[0], -frW.d[2]), F.frame(...xz(frW.P(PU1, 0, -PR)), frW.d[0], frW.d[2])]) {
    const L = DEP + 2 * PR;
    fab.fb(LS, s, 0, L, 9.2, 9.65, -0.5, 0);
    F.fq(BRK, s, 1.5, L - 1.5, 9.65, 12.7, 0);
    for (const [a, b] of [[0, 1.5], [L - 1.5, L]]) fab.fb(LS, s, a, b, 9.65, 12.7, -0.14, 0);
    fab.fb(LS, s, 0, L, 12.7, PH, -0.22, 0);
  }

  // ---- the porte-cochere: walls with arches to the ground (no holes: the outline runs round each opening), outer
  // and inner faces and the soffits between
  const arcade = (fr, u0, u1, yo, yi, ops) => {
    const pts = [[u0, 0]];
    for (const o of ops) { const r = o.w / 2; pts.push([o.c - r, 0]); for (let k = 0; k <= 10; k++) { const t = Math.PI - k / 10 * Math.PI; pts.push([o.c + Math.cos(t) * r, o.s + Math.sin(t) * r]); } pts.push([o.c + r, 0]); }
    F.fpoly(LS, fr, [...pts, [u1, 0], [u1, yo], [u0, yo]], 0);
    const o = fr.P(u1, 0, T), fi = F.frame(o[0], o[2], -fr.n[0], -fr.n[2]);
    F.fpoly(LS, fi, [...pts, [u1, 0], [u1, yi], [u0, yi]].map(([u, y]) => [u1 - u, y]), 0);
    for (const op of ops) {
      const r = op.w / 2, seq = [[op.c - r, 0]];
      for (let k = 0; k <= 10; k++) { const t = Math.PI - k / 10 * Math.PI; seq.push([op.c + Math.cos(t) * r, op.s + Math.sin(t) * r]); }
      seq.push([op.c + r, 0]);
      for (let k = 0; k + 1 < seq.length; k++) {
        const [ua, ya] = seq[k], [ub, yb] = seq[k + 1], mu = (ua + ub) / 2, my = (ya + yb) / 2, nu = op.c - mu, ny = my > op.s + 0.01 ? op.s - my : 0;
        F.quad(LSD, fr.P(ua, ya, 0), fr.P(ub, yb, 0), fr.P(ub, yb, T), fr.P(ua, ya, T), [fr.d[0] * nu, ny, fr.d[2] * nu]);
      }
      F.archBand(LS, fr, op.c, op.s, r, r + 0.26, 0.07, 8);
      fab.fb(LS, fr, op.c - 0.18, op.c + 0.18, op.s + r - 0.1, Math.min(op.s + r + 0.4, 4.6), -0.12, 0);
    }
  };
  // pilaster with an Ionic capital and a base on a pier centred at c; impost blocks at the springing either side
  const pilaster = (fr, c) => {
    fab.fb(LS, fr, c - 0.43, c + 0.43, 0.3, 0.55, -0.18, 0);
    fab.fb(LS, fr, c - 0.33, c + 0.33, 0.55, 4.25, -0.12, 0);
    fab.fb(LS, fr, c - 0.48, c + 0.48, 4.25, 4.6, -0.22, 0);
  };
  const W0 = (PU0 + PU1) / 2 - 6.5, W1 = W0 + 13, SPP = 2.95;
  const pf = shift(frW, -PR - DP);
  const fops = [2.65, 6.5, 10.35].map(c => ({ c: W0 + c, w: 2.7, s: SPP }));
  arcade(pf, W0, W1, 5.2, 4.95, fops);
  const piers = [[W0, W0 + 1.3], [W0 + 4.0, W0 + 5.15], [W0 + 7.85, W0 + 9.0], [W0 + 11.7, W1]];
  for (const [a, b] of piers) { pilaster(pf, (a + b) / 2); fab.fb(LS, pf, a - 0.06, b + 0.06, SPP - 0.22, SPP, -0.08, 0); fab.fb(LS, pf, a - 0.08, b + 0.08, 0, 0.3, -0.08, 0); }
  // the sides: north frame runs from the pavilion out to the front, south from the front back to the pavilion
  const sN = F.frame(...xz(frW.P(W0, 0, -PR)), -frW.d[0], -frW.d[2]), sS = F.frame(...xz(frW.P(W1, 0, -PR - DP)), frW.d[0], frW.d[2]);
  arcade(sN, 0, DP, 5.2, 4.95, [{ c: 1.55, w: 2.3, s: SPP }]);
  arcade(sS, 0, DP, 5.2, 4.95, [{ c: 2.45, w: 2.3, s: SPP }]);
  pilaster(sN, 3.35); pilaster(sS, 0.65);
  for (const [s, a, b] of [[sN, 2.7, DP], [sS, 0, 1.3], [sN, 0, 0.4], [sS, 3.6, DP]]) { fab.fb(LS, s, a - 0.06, b + 0.06, SPP - 0.22, SPP, -0.08, 0); fab.fb(LS, s, a - 0.08, b + 0.08, 0, 0.3, -0.08, 0); }
  // entablature: architrave, dentils under the cornice, cornice; a panelled parapet with a raised centre
  for (const [fr, a, b, e0, e1, front] of [[pf, W0, W1, 1, 1, true], [sN, 0, DP, 0, 1, false], [sS, 0, DP, 1, 0, false]]) {
    fab.fb(LS, fr, a - e0 * 0.1, b + e1 * 0.1, 4.6, 4.92, -0.1, 0);
    fab.fb(LS, fr, a - e0 * 0.42, b + e1 * 0.42, 5.2, 5.5, -0.42, 0);
    if (front) for (let u = a + 0.15; u < b - 0.1; u += 0.36) F.fq(LS, fr, u, u + 0.17, 5.02, 5.2, -0.14);
    // parapet: the front one runs corner to corner, the side ones stop at its back
    F.fbox(LS, fr, front ? a : a + (e0 ? 0.45 : 0), front ? b : b - (e1 ? 0.45 : 0), 5.5, 6.25, 0, 0.45);
  }
  for (let k = 0; k < 4; k++) { const a = W0 + 0.5 + k * 3.1; fab.fb(LSD, pf, a, a + 2.5, 5.62, 6.12, -0.04, 0); }
  F.fbox(LS, pf, W0 + 4.1, W0 + 8.9, 6.25, 6.5, -0.02, 0.45);
  F.quad(LSD, pf.P(W0, 5.5, 0), pf.P(W1, 5.5, 0), pf.P(W1, 5.5, DP), pf.P(W0, 5.5, DP), [0, 1, 0]);
  F.quad(LSD, pf.P(W0, 4.95, 0), pf.P(W1, 4.95, 0), pf.P(W1, 4.95, DP), pf.P(W0, 4.95, DP), [0, -1, 0]);
  // its piers block; the arches are open
  {
    const ang = Math.atan2(pf.d[2], pf.d[0]), box = (u, dep, w, d) => { const p = pf.P(u, 0, dep); kit.collideBox(p[0], p[2], w, d, ang, 6.3); };
    box(W0 + 0.65, 0.65, 1.3, 1.3); box(W1 - 0.65, 0.65, 1.3, 1.3); box(W0 + 4.575, T / 2, 1.15, T); box(W0 + 8.425, T / 2, 1.15, T);
    box(W0 + T / 2, DP - 0.2, T, 0.4); box(W1 - T / 2, DP - 0.2, T, 0.4);
  }

  // ---- roofs: one hip over the wings (the pavilion stands proud of its eaves), the pavilion's own hip, small dormers
  const phi = F.phiOf(id), c = Math.cos(phi), s = Math.sin(phi), loc = (p) => [p[0] * c - p[2] * s, p[0] * s + p[2] * c];
  const bb = (pts) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { const [u, v] = loc(p); x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); } return [x0, x1, z0, z1]; };
  const [x0, x1, z0, z1] = bb(rec.r.map(([x, z]) => [x, 0, z]));
  const [px0, px1, pz0, pz1] = bb([frW.P(PU0, 0, -PR), frW.P(PU1, 0, -PR), frW.P(PU0, 0, DEP + PR), frW.P(PU1, 0, DEP + PR)]);
  F.site(0, 0, phi);
  F.roof(TILE, x0, x1, z0, z1, H + 0.19, { pitch: 0.42, ov: 0.45, type: 'hip', soffit: LSD });
  F.roof(TILE, px0, px1, pz0, pz1, PH + 0.11, { pitch: 0.36, ov: 0.3, type: 'hip', soffit: LSD });
  F.site(0, 0, 0);
  for (const u of [14, 30, 72]) {
    const d0 = 2.0, d1 = 4.55;
    F.fbox(CU, frW, u - 0.5, u + 0.5, 10.3, 11.1, d0, d1);
    const g = new THREE.CylinderGeometry(0.5, 0.5, d1 - d0, 8, 1, false, Math.PI / 2, Math.PI);
    g.rotateX(Math.PI / 2); g.translate(u, 11.1, -(d0 + d1) / 2); g.applyMatrix4(frW.m); F.geo(CU, g);
    const ring = []; for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2; ring.push([u + Math.cos(t) * 0.24, 10.95 + Math.sin(t) * 0.24]); }
    F.fpoly(DARK, frW, ring, d0 - 0.01);
  }
  // a rusted steel sculpture by the porch
  {
    const S = (u, y, d) => frW.P(PU0 - 2.2 + u, y, -2.7 + d);
    for (const [a, b, w, h] of [[S(-0.8, 0, 0), S(-0.2, 2.6, 0.1), 0.14, 0.32], [S(-0.2, 2.6, 0.1), S(0.7, 1.4, -0.1), 0.14, 0.3], [S(0.7, 1.4, -0.1), S(0.2, 0.05, 0.2), 0.14, 0.3],
      [S(-1.0, 1.0, 0.2), S(1.0, 2.1, -0.2), 0.12, 0.22], [S(0.3, 2.2, 0), S(1.2, 3.3, 0.15), 0.12, 0.26], [S(-0.6, 3.0, -0.1), S(0.4, 3.6, 0.1), 0.12, 0.2], [S(-1.1, 0.04, -0.3), S(1.0, 0.04, 0.3), 0.2, 0.08]]) F.beam(RUST, a, b, w, h);
    const p = S(0, 0, 0); kit.collideCircle(p[0], p[2], 1.0, 3.6);
  }
  kit.uncollideFootprint(id);
  kit.collidePoly(rec.r, 11.0);
  kit.collidePoly([frW.P(PU0, 0, -PR), frW.P(PU1, 0, -PR), frW.P(PU1, 0, DEP + PR), frW.P(PU0, 0, DEP + PR)].map(xz), PH);
}

// ---------------------------------------------------------------- all landmarks; returns drawn heights for collision
function* landmarks(fab, kit, env, gen) {
  // the block-built heroes go in the generic fabric's buckets (they are made by the parts file's block/modern builders)
  const tops = new Map();
  const run = (name, fn) => { try { fn(); } catch (e) { console.warn('downtown-south: landmark failed', name, e); } };
  const rec = (id) => { const B = env.byId.get(id); return B ? { id, r: B.r, h: B.h } : null; };
  run('virginia', () => virginia(fab, kit));
  yield;
  run('terminal', () => terminal(fab, kit, env));
  yield;
  run('city', () => cityBuilding(fab, kit, env));
  yield;
  run('fnb', () => firstNational(fab, kit, env));
  yield;
  run('emmanuel', () => emmanuel(fab, kit, env));
  yield;
  run('station', () => station(fab, kit, env));
  yield;
  // block-based heroes
  run('inman', () => { const r = rec('r8508316'); if (r) tops.set(r.id, gen.block(r, { h: 24.6, gh: 4.4, floors: 6, flatFrom: 1, brick: '#cdb57e', trim: '#e3d9c0', cornice: 'stone', win: 'pair', pitch: 3.1, sideWin: true, bands: true, sign: ['#7e1e2a'], awn: [AW.black], awnP: 1, stripe: '#f2f2f2', frame: '#efe9da', shop: '#8e2a2e', bulk: '#8e2a2e', groundP: '#c7ae76' }).H); });
  yield;
  run('lincoln', () => { const r = rec('w546428378'); if (r) tops.set(r.id, gen.block(r, { h: 21.5, gh: 4.6, floors: 4, brick: '#87412f', trim: '#b8705c', cornice: 'metal', metal: '#3e8a73', win: 'pair', win2: 'chicago', pitch: 5.4, groundP: '#9b5a48', beltP: '#a8604c', sign: ['#2a2a2a'], frame: '#2f4f3f', shop: '#2a2a2a', sideWin: true }).H); });
  yield;
  run('hyatt', () => {
    const r = rec('w144003022'); if (!r) return;
    tops.set(r.id, gen.block(r, { h: 34.5, gh: 5.2, floors: 9, flatFrom: 1, brick: '#8a4a38', trim: '#d9c9a8', cornice: 'stone', win: 'pair', pitch: 3.4, surround: '#d9c9a8', sideWin: true, sign: ['#3a3f46'], frame: '#d9c9a8', shop: '#3a3f46', unit: 9 }).H);
    // the glass corner tower at Neil and Church, HYATT PLACE down its face
    const { F } = gen, P = F.P, x0 = -1412.5, x1 = -1402.5, z0 = -1197.1, z1 = -1186.5;
    F.ringWalls(rect(x0, x1, z0, z1), (fr) => {
      F.wall(F.GL, fr, 0, fr.L, 0, 36.2, []);
      for (let u = 0; u <= fr.L + 0.01; u += fr.L / 4) F.fq(P('stone', '#c9d2da'), fr, u - 0.05, u + 0.05, 0, 36.2, -0.02);
      for (let y = 1.2; y < 36.2; y += 3.3) F.fq(P('stone', '#c9d2da'), fr, 0, fr.L, y - 0.05, y + 0.05, -0.02);
      if (fr.n[0] > 0.9) { const t = 'HYATT PLACE'; for (let k = 0; k < t.length; k++) if (t[k] !== ' ') F.letters(P('stone', '#ffffff'), fr, t[k], fr.L * 0.25, 30 - k * 1.25, 0.95, 0.9, -0.06, 0.14); }
    });
    F.flatPoly(gen.C.roof, F.wind(rect(x0, x1, z0, z1)), 36.2);
    kit.collidePoly(rect(x0, x1, z0, z1), 36.2);
  });
  yield;
  run('css', () => { const r = rec('w613815106'); if (r) tops.set(r.id, gen.block(r, { h: 21.5, gh: 4.5, floors: 4, brick: '#8e4433', trim: '#d2cab8', cornice: 'stone', win: 'flat', pitch: 2.5, groundP: '#bdb5a6', bands: true, sideWin: true, sign: ['#c8202a'], letter: '#ffffff', awn: [AW.black], awnP: 1, stripe: '#c8202a', frame: '#2a2a2a', shop: '#2a2a2a' }).H); });
  yield;
  run('christie', () => { const r = rec('w585465887'); if (r) tops.set(r.id, gen.modern(r, { h: 16.6, wall: '#8c4b38', band: '#d9d1c1', mull: '#30353a', ribbon: 1, floors: 3, sign: '#2c4a6a' }).H); });
  yield;
  return tops;
}

// ================================================================ streets
// Lamp posts lamps.js plants here (sampled from the running game): new trees and props keep clear of them.
const LAMPS = [-12849,-9989,-12348,-9986,-11490,-11229,-12206,-10636,-12201,-10972,-13810,-11852,-13669,-11808,-13869,-12190,-13949,-12189,-13925,-12284,-13549,-8956,-13472,-9184,-13396,-9411,-13323,-9638,-16776,-9660,-16776,-9300,-16775,-8940,-14699,-9967,-14937,-9811,-15177,-9808,-14017,-9818,-14377,-9814,-13825,-9759,-13822,-9519,-13819,-9279,-13816,-9039,-13396,-11834,-13168,-11758,-12975,-11577,-13771,-8768,-12019,-11151,-12325,-10494,-12325,-10240,-13140,-12065,-13063,-12292,-11704,-9809,-11637,-10397,-11565,-10626,-11494,-10855,-12631,-9575,-12746,-9225,-15371,-10478,-15372,-10718,-15374,-11198,-15245,-11920,-15373,-10056,-15216,-11496,-13182,-10073,-13984,-11867,-13981,-11627,-13978,-11387,-13974,-11147,-13840,-10909,-13968,-10667,-13833,-10189,-13968,-10357,-14243,-11036,-14577,-11037,-15057,-11034,-14058,-12012,-14287,-12022,-14527,-12020,-14767,-12019,-15007,-12017,-15248,-12126,-13536,-9827,-13778,-9978,-11964,-9992,-12509,-11529,-12280,-11456,-12052,-11383,-11849,-11227,-16778,-11821,-16777,-11461,-12486,-11815,-12882,-8786,-13478,-8643,-16775,-10215,-16637,-10808,-16774,-10448,-15626,-10948,-15866,-10948,-16429,-10944,-12537,-10709,-12766,-10782,-13013,-9449,-11400,-9527,-15556,-11995,-15916,-11994,-16276,-11992,-15227,-8640,-15364,-9076,-15227,-9436,-16984,-9776,-15631,-9806,-15871,-9805,-16158,-9961,-16518,-9960,-13217,-10250,-13470,-10240,-13678,-10385,-16545,-12140,-12628,-9834,-15435,-8859,-15915,-8857,-16395,-8855,-14015,-8767,-14255,-8765,-14495,-8763,-14802,-8876,-11022,-9838,-10800,-8708,-16637,-8662,-16904,-12140,-11665,-10231,-11472,-10008,-11332,-9834,-13111,-8740,-13314,-8823,-13048,-10492,-12975,-10720,-12902,-10948,-12828,-11177,-12755,-11406,-13752,-11097,-13504,-11018,-17092,-11624,-17082,-10971,-17048,-10297,-16894,-10090,-16869,-10896,-16860,-11090,-11072,-11089,-10902,-11038,-17008,-11994,-13545,-10632,-12028,-9008,-11853,-9665,-17040,-11136,-17195,-10660,-17024,-11792,-13024,-10013,-12643,-8934,-12395,-8853,-14081,-9364,-14341,-9358,-11995,-9762,-15124,-8965,-13156,-9319,-11313,-11015,-11798,-9990];
// Core blocks that the map leaves as lawn but are paved in town (alleys, back lots, service yards): east of Neil from
// Main to University, and south of University between Neil and the terminal. OSM lawns inside stay lawn.
// open frontages kept clear of new street trees: the Virginia's marquee and plaza, the terminal's pylon plaza
const NO_TREE = [[-1586, -1537, -1101, -1085], [-1175, -1153, -990, -963], [-1163, -1146, -1066, -1036]];
const CORE = [
  [[-1385.5, -1192], [-1150, -1116], [-1138, -1101], [-1171, -993], [-1385.5, -994]],
  [[-1385.5, -986], [-1172, -986], [-1162, -962], [-1182, -904], [-1262, -880], [-1385.5, -876]],
];
function* streets(kit, env, hero, group) {
  const { THREE } = kit, F = hero.F, P = F.P, W = env.W, S = W.street;
  const R = rnd('dts-streets'), t0 = performance.now();
  const localR = new Set(env.segs.map(sg => sg[6]));
  const deco = [];   // ground decals: [geometry tinted]
  // the terrain warp is applied per vertex, so a long flat triangle would sag under the denser road ribbons: split every
  // decal triangle until no edge is longer than 5 m (longest-edge bisection keeps the winding)
  const fine = (g0, maxL = 5) => {
    const src = (g0.index ? g0.toNonIndexed() : g0).attributes.position.array, out = [], st = [], M2 = maxL * maxL;
    for (let i = 0; i < src.length; i += 9) st.push(Array.prototype.slice.call(src, i, i + 9));
    while (st.length) {
      const t = st.pop(), d0 = (t[0] - t[3]) ** 2 + (t[2] - t[5]) ** 2, d1 = (t[3] - t[6]) ** 2 + (t[5] - t[8]) ** 2, d2 = (t[6] - t[0]) ** 2 + (t[8] - t[2]) ** 2, m = Math.max(d0, d1, d2);
      if (m <= M2) { for (const v of t) out.push(v); continue; }
      const k = m === d0 ? 0 : m === d1 ? 3 : 6, a = t.slice(k, k + 3), b = t.slice((k + 3) % 9, (k + 3) % 9 + 3), c = t.slice((k + 6) % 9, (k + 6) % 9 + 3);
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      st.push([...a, ...mid, ...c], [...mid, ...b, ...c]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    const n = new Float32Array(out.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    return g;
  };
  const col = (g, hex, maxL = 5) => { deco.push(kit.tint(fine(g, maxL), hex)); return g; };
  const flat = (ring, y, hex, holes = [], maxL = 5) => { const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))); for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return col(g, hex, maxL); };
  const quadG = (a, b, c, d, y, hex, maxL = 5) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]], 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; } g.computeVertexNormals(); } return col(g, hex, maxL); };
  const rectG = (cx, cz, w, d, ang, y, hex) => { const c = Math.cos(ang), s = Math.sin(ang), hw = w / 2, hd = d / 2; const P4 = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + u * c - v * s, cz + u * s + v * c]); return quadG(P4[0], P4[1], P4[2], P4[3], y, hex); };
  const lamps = []; for (let i = 0; i < LAMPS.length; i += 2) lamps.push([LAMPS[i] / 10, LAMPS[i + 1] / 10]);
  const doors = []; for (const list of env.shops.values()) for (const s of list) doors.push([(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]);
  const taken = [];   // props placed here
  const clear = (x, z, r = 1.6) => !env.near(env.pts, x, z, r) && !env.near(lamps, x, z, r) && !env.near(env.mapTrees, x, z, r) && !env.near(taken, x, z, r);
  const myBox = (x, z) => x > -1700 && x < -1100 && z < -870 && z > -1215;
  // south of the Church / Main centreline (the north side is dtn's)
  const mainZ = (x) => { const p = [[-1392, -1201], [-1370, -1188], [-1265, -1153], [-1149, -1116], [-1146, -1113]]; if (x <= -1392) return -1207; for (let i = 0; i + 1 < p.length; i++) if (x <= p[i + 1][0]) return p[i][1] + (p[i + 1][1] - p[i][1]) * (x - p[i][0]) / (p[i + 1][0] - p[i][0]); return -1113 + (x + 1146) * 0.32; };
  const mine = (x, z) => myBox(x, z) && z > mainZ(x) + 0.5;

  // ---------------------------------------------------------------- 1. core hardscape (alleys and yards), under everything
  const grass = W.areas.filter(([c]) => c === 'grass').map(([, f]) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]); return r; });
  yield;
  for (const ring of CORE) {
    const holes = grass.filter(g => g.every(([x, z]) => env.pip(x, z, ring)));
    flat(ring, GROUND.under - GROUND.step, '#5b5a57', holes, 9);   // 12 mm under the sidewalks
  }
  yield;

  // ---------------------------------------------------------------- 2. sidewalks out to the building line along every street
  // (beyond StreetLife's kerb and parking lane; up to the wall when one stands within 10 m, else a 3.2 m walk)
  const lines = new Map();
  const line = (ri) => { let L = lines.get(ri); if (L) return L; const f = W.roads[ri][2], p = []; for (let i = 0; i < f.length; i += 2) p.push([f[i] / 10, f[i + 1] / 10]); const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); L = { p, cum, hw: W.roads[ri][1] / 20, cls: W.roads[ri][0] }; lines.set(ri, L); return L; };
  const at = (L, s) => { let k = 0; while (k < L.p.length - 2 && L.cum[k + 1] < s) k++; const seg = (L.cum[k + 1] - L.cum[k]) || 1e-6, t = Math.max(0, Math.min(1, (s - L.cum[k]) / seg)); const tx = (L.p[k + 1][0] - L.p[k][0]) / seg, tz = (L.p[k + 1][1] - L.p[k][1]) / seg; return { x: L.p[k][0] + (L.p[k + 1][0] - L.p[k][0]) * t, z: L.p[k][1] + (L.p[k + 1][1] - L.p[k][1]) * t, tx, tz }; };
  const kerbs = [];   // [x, z, nx, nz, off (kerb back from the centre), ri, s, park]
  for (let i = 0; S && i < S.curbs.length; i += 5) {
    if ((i / 5) % 512 === 511) yield;
    const ri = S.curbs[i], side = S.curbs[i + 1], s0 = S.curbs[i + 2] / 10, s1 = S.curbs[i + 3] / 10, park = S.curbs[i + 4];
    if (W.roads[ri][0] > 1) continue;
    const L = line(ri), o = (park ? L.hw + 2.4 : L.hw) + 0.17;
    for (let s = s0 + 0.01; s < s1; s += 1.5) {
      const a = at(L, s), nx = -a.tz * side, nz = a.tx * side, x = a.x + nx * o, z = a.z + nz * o;
      if (!mine(x, z)) continue;
      kerbs.push([x, z, nx, nz, o, ri, s, park, a.tx * side, a.tz * side]);
    }
  }
  yield;
  const depthAt = (x, z, nx, nz) => {
    for (let d = 0.25; d <= 10; d += 0.25) {
      const px = x + nx * d, pz = z + nz * d;
      if (env.bldAt(px, pz)) return d - 0.05;
      if (env.roadDist(px, pz, 0, 2) < 0 || env.roadDist(px, pz, 8, 8) < 0) return d > 3.2 ? 3.2 : d - 0.1;
    }
    return 3.2;
  };
  {
    let prev = null, n = 0;
    for (const k of kerbs) {
      const [x, z, nx, nz, , ri, s] = k, d = Math.min(10, depthAt(x, z, nx, nz));
      if (prev && prev.ri === ri && Math.abs(prev.s - s) < 1.6 && prev.nx * nx + prev.nz * nz > 0.9 && d > 0.4 && prev.d > 0.4) {
        quadG([prev.x, prev.z], [x, z], [x + nx * d, z + nz * d], [prev.x + prev.nx * prev.d, prev.z + prev.nz * prev.d], GROUND.under, '#b2ada3', 12);   // under every ribbon: drives, parking rows and shop aprons cross it
      }
      prev = { x, z, nx, nz, d, ri, s };
      if (++n % 64 === 0) yield;
    }
  }
  yield;

  // ---------------------------------------------------------------- 3. street trees in iron grates along the kerbs
  const nearDoor = (x, z, r) => env.near(doors, x, z, r);
  let nT = 0;
  const inCore = (x, z) => CORE.some(r => env.pip(x, z, r));
  const grate = (x, z, ang) => { if (!inCore(x, z)) return; rectG(x, z, 1.5, 1.5, ang, 0.08, '#2e2d2b'); rectG(x, z, 0.62, 0.62, ang, 0.092, '#4a3a2c'); };   // over the footway ribbons (0.06), soil 12 mm over the iron
  for (const [x, z] of env.mapTrees) {
    if (!mine(x, z)) continue;
    if (env.roadDist(x, z, 0, 1) < 4.5 && env.roadDist(x, z, 0, 1) > 0.3 && env.bldDist(x, z, 3) > 1.2) grate(x, z, 0);
  }
  yield;
  {
    let last = null, n = 0;
    for (const k of kerbs) {
      if (++n % 64 === 0) yield;
      const [kx, kz, nx, nz, , ri, s, , tx, tz] = k;
      if (last && last.ri === ri && Math.abs(s - last.s) < 9.5) continue;
      const x = kx + nx * 1.05, z = kz + nz * 1.05;
      if (nT >= 220) break;
      if (env.roadDist(x, z, 0, 1) < 0.9 || env.roadDist(x, z, 2, 2) < 2 || env.roadDist(x, z, 8, 8) < 3 || env.roadDist(x, z, 3, 7) < 0.6) continue;
      if (env.bldDist(x, z, 4) < 1.8 || !clear(x, z, 2.2) || env.near(env.mapTrees, x, z, 7) || nearDoor(x, z, 1.8)) continue;
      if (NO_TREE.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
      // a crossing street just ahead or behind: keep trees out of the sight triangle
      if (env.roadDist(x + tx * 6, z + tz * 6, 0, 1) < 0 || env.roadDist(x - tx * 6, z - tz * 6, 0, 1) < 0) continue;
      kit.tree(x, 0, z, 7.5 + R() * 3, R() < 0.55 ? 'locust' : R() < 0.6 ? 'maple' : 'orn');
      grate(x, z, Math.atan2(tz, tx));
      taken.push([x, z]); nT++; last = { ri, s };
    }
  }
  yield;

  // ---------------------------------------------------------------- 4. surface lots: stalls, wheel stops, cars, lights, pay stations, signs
  const lots = W.areas.filter(([c]) => c === 'parking').map(([, f]) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]); return r; }).filter(r => r.some(([x, z]) => mine(x, z)));
  const inLot = (x, z) => lots.some(r => env.pip(x, z, r));
  const cars = [], lights = [], stalls = []; let nGrp = 0;
  // a concrete wheel stop: top and the two long faces (6 triangles)
  const SP = P('stone', '#b0aba0');
  const wheelStop = (x, z, nx, nz) => { const tx = -nz, tz = nx, p = (s, t, y) => [x + nx * s + tx * t, y, z + nz * s + tz * t]; F.quad(SP, p(-0.075, -0.85, 0.12), p(0.075, -0.85, 0.12), p(0.075, 0.85, 0.12), p(-0.075, 0.85, 0.12), [0, 1, 0]); F.quad(SP, p(0.075, -0.85, 0), p(0.075, 0.85, 0), p(0.075, 0.85, 0.12), p(0.075, -0.85, 0.12), [nx, 0, nz]); F.quad(SP, p(-0.075, 0.85, 0), p(-0.075, -0.85, 0), p(-0.075, -0.85, 0.12), p(-0.075, 0.85, 0.12), [-nx, 0, -nz]); };
  for (const [ri, [cls, wdm, fl]] of W.roads.entries()) {
    if (cls !== 2 || wdm < 50 || !localR.has(ri)) continue;
    const L = line(ri), hw = L.hw, total = L.cum[L.cum.length - 1];
    if (!L.p.some(([x, z]) => mine(x, z))) continue;
    yield;
    for (const side of [1, -1]) {
      let run = 0; const stops = R() < 0.55, grp = nGrp++;   // about half the lots have wheel stops
      for (let s = 1.6; s < total - 1.6; s += 2.75) {
        const a = at(L, s), nx = -a.tz * side, nz = a.tx * side;
        const cx = a.x + nx * (hw + 2.7), cz = a.z + nz * (hw + 2.7);
        const far = [a.x + nx * (hw + 5.3), a.z + nz * (hw + 5.3)];
        const ok = mine(cx, cz) && inLot(cx, cz) && inLot(far[0], far[1]) && env.bldDist(cx, cz, 4) > 2.9 && !env.bldAt(far[0], far[1]) &&
          env.roadDist(cx, cz, 0, 1) > 2.9 && env.roadDist(far[0], far[1], 0, 1) > 0.3 && !env.near(env.mapTrees, cx, cz, 2.2) && !env.near(lamps, cx, cz, 1.6) &&
          env.roadDist(cx, cz, 2, 2, ri) > 2.6;
        if (!ok) { run = 0; continue; }
        const ang = Math.atan2(nz, nx);
        // stripes on both sides of the stall, wheel stop at the back
        for (const e of [-1.375, 1.375]) { const ex = cx + a.tx * e, ez = cz + a.tz * e; rectG(ex, ez, 5.0, 0.1, ang, 0.055, '#e9e6dc'); }
        if (stops) wheelStop(cx + nx * 2.15, cz + nz * 2.15, nx, nz);
        stalls.push({ x: cx + nx * 0.1, y: 0, z: cz + nz * 0.1, ang, grp });
        run++;
        if (run % 11 === 5) lights.push([a.x + nx * (hw + 5.65), a.z + nz * (hw + 5.65)]);
      }
    }
  }
  // ~100 cars for the phone triangle budget (each car is ~450 triangles): some rows busy, some nearly empty
  {
    const w = []; for (let g = 0; g < nGrp; g++) { const r = R(); w.push(0.08 + r * r); }
    let sum = 0; for (const st of stalls) sum += w[st.grp];
    const k = 96 / Math.max(1e-6, sum);
    for (const st of stalls) if (R() < Math.min(0.85, w[st.grp] * k) && cars.length < 100) { const { x, y, z, ang } = st; cars.push({ x, y, z, ang }); }
  }
  yield;
  const pc = parkedCarsSafe(kit, cars);
  if (pc) group.add(pc.mesh);
  yield;
  // lot lights: tall poles with shoebox heads on a concrete base
  for (const [x, z] of lights) {
    if (!clear(x, z, 2) || env.roadDist(x, z, 0, 2) < 0.4 || env.bldAt(x, z)) continue;
    F.cyl(P('stone', '#b8b3a8'), 0.32, 0.36, 0.7, x, 0, z, 6);
    F.geo(P('stone', '#3a3c3e'), kit.cyl(0.08, 0.1, 8.2, x, 0.7, z, 5, true));
    F.boxr(P('stone', '#3a3c3e'), x, z, 0.9, 0.45, 8.85, 9.1, 0);
    hero.glowBox('#fff1cf', kit.box(0.7, 0.03, 0.32, x, 8.83, z));
    kit.collideCircle(x, z, 0.36, 9); taken.push([x, z]);
  }
  yield;
  // pay stations and PUBLIC PARKING signs where a lot aisle meets a street
  const signs = [];
  for (const [ri, [cls, wdm]] of W.roads.entries()) {
    if (cls !== 2 || !localR.has(ri)) continue;
    yield;
    const L = line(ri);
    for (const end of [0, L.p.length - 1]) {
      const [x, z] = L.p[end]; if (!mine(x, z)) continue;
      if (env.roadDist(x, z, 0, 1) > 3) continue;
      const q = L.p[end === 0 ? 1 : end - 1], dx = q[0] - x, dz = q[1] - z, dl = Math.hypot(dx, dz) || 1, tx = dx / dl, tz = dz / dl;
      if (!lots.some(r => env.pip(x + tx * 9, z + tz * 9, r))) continue;
      for (const side of [1, -1]) {
        const px = x + tx * 5.5 - tz * side * (L.hw + 1.1), pz = z + tz * 5.5 + tx * side * (L.hw + 1.1);
        if (!clear(px, pz, 1.4) || env.roadDist(px, pz, 0, 2) < 0.3 || env.bldDist(px, pz, 3) < 0.6 || signs.some(([a, b]) => Math.hypot(a - px, b - pz) < 25)) continue;
        signs.push([px, pz]); taken.push([px, pz]);
        const ang = Math.atan2(tz, tx);
        // sign: brown panel on a post, facing the street
        F.cyl(P('stone', '#5a5d60'), 0.04, 0.04, 2.9, px, 0, pz, 6);
        const fr = F.frame(px + (-tz) * 0.6, pz + tx * 0.6, -tx, -tz);   // facing back along the aisle toward the street
        fab_box(F, P('stone', '#5b3a26'), fr, 0, 1.2, 2.0, 2.9, -0.03, 0.03);
        F.letters(P('stone', '#f4efe2'), fr, 'PUBLIC', 0.6, 2.5, 0.22, 0.19, -0.04, 0.15);
        F.letters(P('stone', '#f4efe2'), fr, 'PARKING', 0.6, 2.14, 0.22, 0.165, -0.04, 0.15);
        kit.collideCircle(px, pz, 0.1, 3);
        // pay station beside it
        const sx = px + tx * 1.4, sz = pz + tz * 1.4;
        F.boxr(P('stone', '#2d3134'), sx, sz, 0.42, 0.3, 0, 1.55, -ang);
        F.boxr(P('stone', '#ffcc33'), sx, sz, 0.44, 0.32, 1.42, 1.5, -ang);
        hero.glowBox('#8fd0ff', kit.box(0.02, 0.16, 0.22, sx - tx * 0.215, 1.02, sz - tz * 0.215, -ang));
        kit.collideBox(sx, sz, 0.42, 0.3, -ang, 1.6);
        break;
      }
    }
  }

  // ---------------------------------------------------------------- 5. places: Virginia plaza, the alley lights, terminal plaza, benches, planters, dumpsters
  // Virginia Theatre: red-brick pavers, five black ball-top bollards, a round concrete planter
  flat(rect(-1583, -1540.5, -1093.2, -1086.6), 0.085, '#9c4e3c');   // over the crossing ribbons (0.07)
  for (let k = 0; k < 6; k++) { const x = -1547 - k * 3.6; bollard(F, P, x, -1092.4); kit.collideCircle(x, -1092.4, 0.15, 1.0); }
  planter(F, P, kit, -1577.5, -1091.2, 0.9);
  yield;
  // the Neil-Walnut alley (Blind Pig beer garden): brick floor, string lights, bistro tables
  {
    const path = [[-1386, -1116.8], [-1338.6, -1102.3], [-1355, -1052]];
    for (let i = 0; i + 1 < path.length; i++) {
      const [ax, az] = path[i], [bx, bz] = path[i + 1], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;
      // brick pavers wall to wall (the game's footway ribbons sit at 0.05-0.07, so this goes just above them)
      const side = (px, pz, sx, sz) => { for (let d = 1.5; d <= 6; d += 0.25) if (env.bldAt(px + sx * d, pz + sz * d)) return d - 0.05; return 2.9; };
      for (let s0 = i === 0 ? 4 : 0; s0 < L - 0.01; s0 += 2) {
        const s1 = Math.min(L, s0 + 2), mx = ax + tx * (s0 + s1) / 2, mz = az + tz * (s0 + s1) / 2, dl = side(mx, mz, nx, nz), dr = side(mx, mz, -nx, -nz);
        const p0 = [ax + tx * s0, az + tz * s0], p1 = [ax + tx * s1, az + tz * s1];
        quadG([p0[0] + nx * dl, p0[1] + nz * dl], [p1[0] + nx * dl, p1[1] + nz * dl], [p1[0] - nx * dr, p1[1] - nz * dr], [p0[0] - nx * dr, p0[1] - nz * dr], 0.085, '#8f4a3a');
      }
      for (let s = 2; s < L - 1; s += 4.2) {
        const s2 = s + 2.1, y = 4.4;
        // find the walls on both sides (strung wall to wall only)
        const wallAt = (px, pz, sx, sz) => { for (let d = 1; d <= 9; d += 0.25) if (env.bldAt(px + sx * d, pz + sz * d)) return d - 0.2; return 0; };
        const dA = wallAt(ax + tx * s, az + tz * s, nx, nz), dB = wallAt(ax + tx * s2, az + tz * s2, -nx, -nz);
        if (!dA || !dB) continue;
        const A = [ax + tx * s + nx * dA, az + tz * s + nz * dA], B = [ax + tx * s2 - nx * dB, az + tz * s2 - nz * dB];
        const wl = (p, q, k) => { for (let j = 0; j < k; j++) { const t0 = j / k, t1 = (j + 1) / k, sag = (t) => y - Math.sin(t * Math.PI) * 0.45; F.beam(P('stone', '#1c1c1c'), [p[0] + (q[0] - p[0]) * t0, sag(t0), p[1] + (q[1] - p[1]) * t0], [p[0] + (q[0] - p[0]) * t1, sag(t1), p[1] + (q[1] - p[1]) * t1], 0.02, 0.02); const t = (t0 + t1) / 2; hero.glowBox('#ffd27a', kit.box(0.07, 0.09, 0.07, p[0] + (q[0] - p[0]) * t, sag(t) - 0.07, p[1] + (q[1] - p[1]) * t)); } };
        wl(A, B, 9);
      }
      for (let s = 4; s < L - 3; s += 7) {
        const x = ax + tx * s + nx * 1.2 * (s % 14 < 7 ? 1 : -1), z = az + tz * s + nz * 1.2 * (s % 14 < 7 ? 1 : -1);
        if (env.bldDist(x, z, 3) < 0.9 || !clear(x, z, 1.2)) continue;
        bistro(F, P, x, z, R() * Math.PI); kit.collideCircle(x, z, 0.45, 1.0); taken.push([x, z]);
      }
    }
  }
  yield;
  // Illinois Terminal plaza (north-east corner): brick pavers, the maroon pylon sign, three flagpoles, benches, planters
  {
    flat([[-1171, -969.5], [-1160.5, -966.0], [-1157, -976], [-1167.5, -983]], 0.085, '#9c4e3c');
    const px = -1163.5, pz = -974.2, ang = 0.3;
    const fr = F.frame(px + 0.954 * 0.95, pz + 0.3 * 0.95, 0.3, -0.954);   // faces University Avenue; u runs west
    const MAR = P('stone', '#6e2328');
    fab_box(F, MAR, fr, 0, 1.9, 0, 5.2, 0, 0.5);
    for (let i = 0; i < 8; i++) { const u0 = i * 1.9 / 8, u1 = u0 + 1.9 / 8, t = ((u0 + u1) / 2 - 0.95) / 0.95; fab_box(F, MAR, fr, u0, u1, 5.19, 5.2 + Math.sqrt(1 - t * t) * 0.55, 0, 0.5); }   // rounded cap
    F.letters(P('stone', '#f1e7cf'), fr, 'ILLINOIS', 0.95, 4.35, 0.22, 0.2, -0.02, 0.15);
    F.letters(P('stone', '#f1e7cf'), fr, 'TERMINAL', 0.95, 3.98, 0.22, 0.2, -0.02, 0.15);
    for (let k = 0; k < 5; k++) { F.fq(P('stone', '#efe9da'), fr, 0.2, 1.7, 1.2 + k * 0.48, 1.58 + k * 0.48, -0.015); }
    F.letters(P('stone', '#3a2a24'), fr, 'MTD', 0.95, 3.18, 0.2, 0.2, -0.03, 0.15);
    F.letters(P('stone', '#3a2a24'), fr, 'AMTRAK', 0.95, 2.7, 0.2, 0.2, -0.03, 0.15);
    F.letters(P('stone', '#3a2a24'), fr, 'GREYHOUND', 0.95, 2.22, 0.2, 0.17, -0.03, 0.15);
    kit.collideBox(px, pz, 1.9, 0.6, ang, 6);
    for (let k = 0; k < 3; k++) { const x = -1159.5 + k * 1.3 * 0.3, z = -970 - k * 1.3; F.cyl(P('stone', '#dcdcd8'), 0.06, 0.09, 10.5, x, 0, z, 6); F.sphere(P('stone', '#c9a24a'), 0.12, x, 10.55, z, 6, 4); kit.collideCircle(x, z, 0.12, 10); flag(F, P, x, z, 10.2, k); }
    benchAt(F, P, kit, -1167.8, -979.0, 0.3 + Math.PI / 2); planter(F, P, kit, -1170.5, -972.3, 1.1);
  }
  yield;
  // benches and planters on the busy corners (where clear)
  for (const [x, z, a] of [[-1290.0, -983.6, 0], [-1312.5, -983.7, 0], [-1408.6, -1135.2, -Math.PI / 2], [-1237.4, -1061.0, -1.27], [-1297.6, -1081.7, 1.87]]) {
    if (!clear(x, z, 1.4) || env.bldDist(x, z, 3) < 0.5 || env.roadDist(x, z, 0, 2) < 0.6) continue;
    benchAt(F, P, kit, x, z, a); taken.push([x, z]);
  }
  for (const [x, z, r] of [[-1383.2, -1187.0, 0.8], [-1383.0, -1003.5, 0.8], [-1383.3, -984.5, 0.8], [-1302.5, -1088.5, 0.7], [-1263.0, -1006.0, 0.7], [-1229.5, -1006.0, 0.7], [-1410.6, -1148.5, 0.8]]) {
    if (!clear(x, z, r + 0.8) || env.bldDist(x, z, 3) < 0.4 || env.roadDist(x, z, 0, 2) < 0.5) continue;
    planter(F, P, kit, x, z, r); taken.push([x, z]);
  }
  yield;
  // dumpsters against back walls along the alleys
  {
    let nD = 0;
    const DC = ['#2f4a3a', '#2a3a55', '#4a3b2b', '#3a3c3e'];
    W.roads.forEach(([cls, wdm], ri) => {
      if (cls !== 2 || wdm > 50 || !localR.has(ri)) return;
      const L = line(ri), total = L.cum[L.cum.length - 1];
      for (let s = 3; s < total - 3 && nD < 16; s += 13) {
        const a = at(L, s);
        for (const side of [1, -1]) {
          const nx = -a.tz * side, nz = a.tx * side, off = L.hw + 1.1, x = a.x + nx * off, z = a.z + nz * off;
          if (!mine(x, z)) continue;
          const bd = env.bldDist(x + nx * 1.0, z + nz * 1.0, 3);
          if (bd > 0.8 || bd < -0.2 || env.bldAt(x, z) || env.roadDist(x, z, 0, 2) < 0.15 || !clear(x, z, 2.4) || nearDoor(x, z, 3)) continue;
          dumpster(F, P, x, z, Math.atan2(a.tz, a.tx), DC[nD % 4]); kit.collideBox(x, z, 1.9, 1.3, Math.atan2(a.tz, a.tx), 1.3);
          taken.push([x, z]); nD++; break;
        }
      }
    });
  }
  yield;
  // decals: one mesh, no shadow
  // the game's road mesh is pulled forward (polygonOffset -2/-4); match it so height alone decides which decal shows
  // (a key of our own gets a material instance of our own from the cache)
  const dm = kit.material({ color: '#ffffff', kind: 2, rough: 0.92, vertexColors: true, side: THREE.DoubleSide, decal: 'dts' });
  dm.polygonOffset = true; dm.polygonOffsetFactor = -2; dm.polygonOffsetUnits = -4;
  yield;
  if (deco.length) { const m = yield* kit.mergeSteps(deco, dm, { shadow: false }); m.castShadow = false; m.name = 'dts-ground'; group.add(m); }
  group.userData.stats = { trees: nT, stalls: stalls.length, cars: cars.length, lights: lights.length, signs: signs.length, ms: Math.round(performance.now() - t0) };
}
function parkedCarsSafe(kit, spots) { try { return parkedCars(kit, spots, { seed: 12 }); } catch (e) { console.warn('downtown-south: cars failed', e); return null; } }
function fab_box(F, p, fr, u0, u1, y0, y1, d0, d1) { F.fbox(p, fr, u0, u1, y0, y1, d0, d1); }
function bollard(F, P, x, z) { const B = P('stone', '#1c1c1c'); F.cyl(B, 0.11, 0.13, 0.85, x, 0, z, 8); F.sphere(B, 0.13, x, 0.92, z, 8, 5); F.cyl(B, 0.15, 0.15, 0.06, x, 0.7, z, 8); }
function planter(F, P, kit, x, z, r) {
  F.cyl(P('stone', '#bdb6a8'), r, r * 0.9, 0.62, x, 0, z, 12); F.cyl(P('stone', '#4a3a2c'), r - 0.08, r - 0.08, 0.04, x, 0.6, z, 12);   // mounded 2 cm over the rim (flush, it fought the rim's cap)
  kit.shrub(x, 0.6, z, 0.8 + r * 0.3, r * 1.5, [1.05, 1.0, 0.8]); kit.collideCircle(x, z, r, 0.8);
}
function benchAt(F, P, kit, x, z, a) {
  const B = P('stone', '#1f2321'), c = Math.cos(a), s = Math.sin(a);
  const fr = F.frame(x - c * 0.9 + s * 0.3, z - s * 0.9 - c * 0.3, -s, c);   // u along the seat, faces +n
  for (let k = 0; k < 4; k++) F.fbox(B, fr, 0.05, 1.75, 0.44, 0.48, 0.05 + k * 0.12, 0.13 + k * 0.12);
  for (let k = 0; k < 3; k++) F.beam(B, fr.P(0.05, 0.55 + k * 0.13, 0.55), fr.P(1.75, 0.55 + k * 0.13, 0.55), 0.04, 0.08);
  for (const u of [0.15, 1.65]) { F.fbox(B, fr, u - 0.03, u + 0.03, 0, 0.45, 0.05, 0.5); F.beam(B, fr.P(u, 0.45, 0.5), fr.P(u, 0.85, 0.6), 0.05, 0.05); }
  kit.collideBox(x, z, 1.8, 0.65, a, 0.9);
}
function bistro(F, P, x, z, a) {
  const B = P('stone', '#1c1c1c');
  F.cyl(B, 0.32, 0.32, 0.03, x, 0.72, z, 10); F.cyl(B, 0.03, 0.03, 0.72, x, 0, z, 6); F.cyl(B, 0.22, 0.22, 0.02, x, 0.01, z, 8);
  for (const k of [0, 1]) { const ang = a + k * Math.PI, cx = x + Math.cos(ang) * 0.62, cz = z + Math.sin(ang) * 0.62; F.cyl(B, 0.2, 0.2, 0.03, cx, 0.45, cz, 8); F.cyl(B, 0.02, 0.02, 0.45, cx, 0, cz, 4); F.boxr(B, cx + Math.cos(ang) * 0.2, cz + Math.sin(ang) * 0.2, 0.04, 0.36, 0.45, 0.85, -ang); }
}
function dumpster(F, P, x, z, a, hex) {
  const B = P('stone', hex), c = Math.cos(a), s = Math.sin(a);
  F.boxr(B, x, z, 1.9, 1.3, 0.12, 1.2, -a);
  F.boxr(P('stone', '#1c1c1c'), x + s * 0.12, z - c * 0.12, 1.95, 1.15, 1.2, 1.3, -a);
  for (const k of [-0.8, 0.8]) F.cyl(P('stone', '#1c1c1c'), 0.06, 0.06, 0.12, x + c * k, 0, z + s * k, 6);
}
function flag(F, P, x, z, y, k) {
  const cols = [['#b22234', '#ffffff', '#3c3b6e'], ['#f4f1e8', '#2a3f7a', '#2a3f7a'], ['#e84a27', '#13294b', '#e84a27']][k];
  const fr = F.frame(x + 0.05, z, 0, 1);
  for (let j = 0; j < 5; j++) F.fq(P('stone', cols[j % 2 === 0 ? 0 : 1]), fr, 0, 1.6, y - 1.0 + j * 0.2, y - 0.8 + j * 0.2, 0);
  F.fq(P('stone', cols[2]), fr, 0, 0.65, y - 0.4, y, -0.005);
  const fb2 = F.frame(x + 0.05 + 1.6, z, 0, -1);
  for (let j = 0; j < 5; j++) F.fq(P('stone', cols[j % 2 === 0 ? 0 : 1]), fb2, 0, 1.6, y - 1.0 + j * 0.2, y - 0.8 + j * 0.2, 0);
}
