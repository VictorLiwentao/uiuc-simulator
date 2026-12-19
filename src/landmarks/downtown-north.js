// Downtown Champaign north of Church Street and Main Street (round 12): every building between State Street and
// Market Street from the north side of Church / Main up to Columbia, and the streets round them. Matched to Street
// View (May 2026) and Commons photos (scratchpad r12/dtn/refs/NOTES.md maps each building to its photo):
//  - One Main (1 E Main): red brick over a cream precast base with round-topped parapet panels, dark awnings and the
//    sidewalk cafes of The Space, Ladro Enoteca and Big Grove Tavern on Main; Serene Crown Spa on Fremont.
//  - M2 on Neil: the nine-storey red brick tower with its white service spine on Church, the five-storey brick
//    office wing at the Neil corner with the Blind Pig Brewpub and Neil Street Blues, cafe tables on Church.
//  - The former News-Gazette building (15 Main): dark brown granite cladding, ribbon windows, the name across the top,
//    two flagpoles on the corner plaza by the Walnut drive.
//  - The Orpheum (Rapp & Rapp, 1914): red brick hall, a front of buff quoined piers round a recessed bay with an
//    Ionic column, wooden doors and the vertical ORPHEUM marquee with its bulbs and letter board.
//  - Main Street's 1880s row: Jos. Kuhn & Co. (four storeys of brick piers, grey name band, striped awning), the red
//    Jupiter's front, the cream Gold Rush block with its green band, Fire Doll Studio, The Venue, Mad Goat Coffee.
//  - Springer Cultural Center (the old post office): red brick on a limestone basement, stone window surrounds and a
//    heavy cornice; First United Methodist: grey rock-faced Gothic stone with the great traceried gable window, the
//    stair tower with its pointed door, the tall education wing with its stone bay on a corbel, the bronze-framed
//    glass vestibule and the white pointed entrance canopy; First Mid Bank; the Church St strip.
//  - The Hill Street parking deck (precast spandrels on red brick piers, cars on every level), the Organ Loft
//    (red brick, arched top windows, green awning, brick planters) and its half-timbered neighbour, Washington Square
//    (six storeys of brick with white window stacks), the Neil 400 block (zig-zag corbelled brick, grey fronts),
//    the Fremont row (Smith Burger, Collective Pour, Meyer Drapery in white-painted and red brick), Rogers Supply,
//    500 N Market, PACA, Signarama, Trudo, the warehouses by Walnut and the houses and walk-ups west of Randolph.
//  - Streets: concrete walks with a red brick band at the kerb and iron tree grates on Neil, Main, Church and
//    Washington; post-and-ring bike racks, benches, bins, planters; sidewalk cafe seating where the shops have it;
//    the Neil Street lot behind its black iron fence and hedge, pay stations, striped stalls with wheel stops and cars
//    in every surface lot; the Downtown Plaza by One Main (concrete, steel pergola posts, planters, benches, trees).
// Every shop door the game has gets a storefront, a lit name board and its awning. The map footprints keep their
// collision. Draw calls: brick, stone, glass, roof (facade kit), rock-faced stone, signs (lit at night), ground
// decals, parked cars (two bodies) = 9.
import { makeFacadeKit } from './facade-kit.js';
import { makeBlocks, makeStreets } from './downtown-north-parts.js';
import { parkedCars } from './car-kit.js';

// the area: x -1700..-1100, z -1480 up to Church Street (z -1205, west of Neil) and Main Street (east of Neil)
const BOX = [-1700, -1480, -1100, -1100];
const southZ = (x) => (x < -1392 ? -1205 : -1201 + (x + 1392) * ((-1113 + 1201) / (-1146 + 1392)));
const mine = (x, z, m = 0) => x > BOX[0] + m && x < BOX[2] - m && z > BOX[1] + m && z < southZ(x) - m;

const IDS = [
  'w1550433546', 'w613881398', 'w613881396', 'w332304370', 'w1550710810', 'w332304427', 'w332304490', 'w614479526',
  'w850381888', 'w850381887', 'w850381885', 'w1549091485', 'w284559544', 'w850381886', 'w850381889', 'w850381883',
  'w1550710808', 'w614479527', 'w1549107189', 'w613881397', 'w284559540', 'w284559538', 'w284559539', 'w332304172',
  'w614479503', 'w614479502', 'w614481841', 'w614481843', 'w614479501', 'w614481839', 'w332304369', 'w614481840',
  'w614481844', 'w1548483550', 'w614481842', 'w614481855', 'w614479500', 'w614481854', 'w614479515', 'w614481838',
  'w614481846', 'w332303642', 'w614481845', 'w332303829', 'w613881370', 'w849916672', 'w332304312', 'w284559537',
  'w613881371', 'w613892710', 'w613881369', 'w143923785', 'w613881368', 'w613892709', 'w284559536', 'w613881367',
  'w144003024', 'w284559545', 'w613892708', 'w284559534', 'w911416467', 'w284559548', 'w613892707', 'w613815104',
  'w284559535', 'w620916019', 'w620916020', 'r18243721', 'w144003021', 'w620916018', 'w613809519', 'w1548485439',
  'w376569021', 'w1548485440', 'w1548485441', 'w613809518', 'w1548485438',
];
export const meta = { name: 'Downtown Champaign north of Main Street', osm: IDS };

export function* build(kit) {
  const F = makeFacadeKit(kit); F.site(0, 0, 0);
  const X = makeBlocks(kit, F);
  yield;
  const T = makeStreets(kit, F, X, BOX);
  yield;
  const { S, R, E } = X.paints;
  const B0 = X.paints.B;
  // brick reads brighter in game than in photos: red bricks go deeper and browner (as green-street-edge.js)
  const deepen = (c) => {
    const n = parseInt(c.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    if (r < g * 1.22 || r < 0.25) return c;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0; if (d > 0) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    const s0 = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const L2 = l * 0.86, S2 = s0 * 0.7, H2 = Math.min(h + 3, 22);
    const C2 = (1 - Math.abs(2 * L2 - 1)) * S2, X2 = C2 * (1 - Math.abs((H2 / 60) % 2 - 1)), m = L2 - C2 / 2;
    const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return '#' + to(C2) + to(X2) + to(0);
  };
  const B = (c) => B0(deepen(c));
  // a fifth bucket for rock-faced (rusticated) stone, landmark material kind 7: First United Methodist
  F.BK.rock = { t: new Map(), g: [], vc: true };
  const RK = (c) => F.P('rock', c);
  const GL = F.GL;
  const H = X.h;
  const world = kit.world;
  const carSpots = [];
  const log = (id, err) => { console.warn('downtown-north', id, err); F.site(0, 0, 0); };

  // ---------------------------------------------------------------- shared paints
  const P = {
    cream: S('#e2dccb'), creamDk: S('#cfc6b2'), ls: S('#d6ccb5'), lsDk: S('#bfb49c'), white: S('#eeece6'), offW: S('#e5e1d6'),
    dark: S('#232528'), bronze: S('#3b332c'), frame: S('#2a2c2f'), alu: S('#a9adb0'), grey: S('#8f9294'), greyDk: S('#5d6164'),
    conc: S('#b7b2a7'), concDk: S('#9c978c'), panel: S('#a7a39a'), roofM: R('#77797a'), roofDk: R('#5e6062'), shingle: R('#55524f'),
    shingleBr: R('#66574a'), slate: R('#4f5459'), woodDk: S('#4a3424'), green: S('#2f4a3a'), tan: S('#c9b48f'),
  };
  const BRICKS = ['#8c4434', '#93412f', '#7c4a38', '#a2563c', '#713a2e', '#9a4a36', '#86503d', '#6e3d36'];
  const AWN = [S('#1f2a24'), S('#5b1f22'), S('#1d2b3f'), S('#2b2b2d'), S('#6b2a1d'), S('#2d4a35'), S('#3a2f4a')];
  const BOARD = [S('#1b1d20'), S('#2b3a2f'), S('#4a1f1f'), S('#22324a'), S('#3a3029'), S('#e9e4d8')];
  const GLOW = E('#e9cd98');

  // ---------------------------------------------------------------- map lookups
  // (a measuring hook: globalThis.__dtnSkip, a Set of ids / section names to leave out; unset in the game)
  const SKIP = globalThis.__dtnSkip || null;
  const fp = (id) => { if (SKIP && SKIP.has(id)) return null; try { return kit.footprint(id); } catch (err) { return null; } };
  const names = (world.street && world.street.names) || [];
  const doorsOf = new Map();
  for (const s of (world.street && world.street.shops) || []) {
    const b = world.b[s[9]]; if (!b) continue;
    const id = b[7]; let L = doorsOf.get(id); if (!L) doorsOf.set(id, L = []);
    L.push({ x: (s[0] + s[2]) / 20, z: (s[1] + s[3]) / 20, half: Math.hypot(s[2] - s[0], s[3] - s[1]) / 20, name: names[s[5]] || '', cat: s[4], flags: s[6], front: s[8] / 10 });
  }
  const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  // how far out from an edge's middle the nearest through street is (cls 0-1), or 99
  const facing = (e, max = 30, c1 = 1) => { const key = '_f' + max + '_' + c1; if (e[key] !== undefined) return e[key]; return (e[key] = facing0(e, max, c1)); };
  const facing0 = (e, max, c1) => { for (let d = 1; d <= max; d += 1) { const x = e.mx + e.nx * d, z = e.mz + e.nz * d; if (T.roadDist(x, z, 0, c1) < 0) return d; if (T.bldDist(x, z) < -0.5) return 99; } return 99; };
  const shopEdge = (id) => { const ds = doorsOf.get(id) || []; return (e) => !e.inner && ds.some(d => segDist(d.x, d.z, e.a, e.b) < 2.5); };

  // ---------------------------------------------------------------- the generic block, with shop doors
  // o: X.block spec additions; o.wallP(e, k, f, nf) / o.wall paint; o.retail(e) extra retail edges; o.board/awn picks
  const shopDone = new Set();
  function blk(id, o = {}) {
    const f = fp(id); if (!f || !f.outer || f.outer.length < 3) return null;
    try {
      F.site(0, 0, 0);
      const ds = doorsOf.get(id) || [];
      const isShop = shopEdge(id);
      const wallFn = o.wallP || (() => o.wall || B(BRICKS[0]));
      const spec = Object.assign({
        ring: o.ring || f.outer, holes: o.ring ? [] : (f.holes || []), H: o.H ?? f.h, gf: 4.2, fh: 3.3, par: 0.8, bay: 3.4,
        rev: o.rev || P.ls, D: 0.2,
        ground: (e) => (isShop(e) || (o.retail && o.retail(e)) ? 'retail' : 'units'),
        shopGlow: GLOW, baseP: o.baseP || P.concDk, copeP: o.copeP || P.lsDk, roofP: o.roofP || P.roofM, coreP: S('#2a2b2c'),
        rtu: o.rtu, pent: o.pent ?? false,
        // cheap windows on faces with no street within 30 m and above the fourth floor
        flat: (e, k, f2) => f2 >= 4 || facing(e, 30) >= 30,
      }, o);
      delete spec.wallP; spec.wall = wallFn;
      const info = X.block(spec);
      info.id = id;
      // shop doors: a door in the glass, a lit board with the name, an awning
      if (o.doors !== false) ds.forEach((d, i) => {
        const r = H(i + 3, Math.round(d.x * 3), Math.round(d.z * 7));
        const board = o.board ? o.board(d, i) : BOARD[Math.floor(r * BOARD.length)];
        const awn = o.awn !== undefined ? (typeof o.awn === 'function' ? o.awn(d, i) : o.awn) : (H(i + 9, Math.round(d.x), 5) < 0.55 ? AWN[Math.floor(H(i, Math.round(d.z), 11) * AWN.length)] : null);
        const half = Math.max(1.6, Math.min(3.4, d.half + 0.4));
        const res = X.shopDoor(info, d.x, d.z, d.name, board, awn, { half, textP: board === BOARD[5] ? S('#2a2a2a') : undefined, ...(o.doorOpt || {}) });
        shopDone.add(d.name + d.x.toFixed(1));
        if (res) { const p = res.e.fr.P(res.u, 0, -1.2); T.keepOut(p[0], p[2], 2.2); d.e = res.e; d.u = res.u; }
      });
      if (o.cornice) cornice(info, o.cornice);
      return info;
    } catch (err) { log(id, err); return null; }
  }
  // a bracketed cornice along the street edges at the wall top (c: { p, out, h, brk (bracket pitch, 0 = none), all })
  function cornice(info, c) {
    const y = info.wallTop;
    for (const e of info.edges) {
      if (e.inner || e.L < 3) continue;
      if (!c.all && facing(e, 26) > 25) continue;
      const fr = e.fr, out = c.out ?? 0.45, h = c.h ?? 0.55;
      F.fbox(c.p, fr, -out * 0.6, e.L + out * 0.6, y - 0.05, y + 0.18, -out, 0.05);
      F.fbox(c.p, fr, -0.06, e.L + 0.06, y - h - 0.32, y - h - 0.12, -0.12, 0.02);
      const pitch = c.brk ?? 1.2;
      if (pitch > 0) for (let u = 0.5; u < e.L - 0.3; u += pitch) F.fbox(c.p, fr, u - 0.08, u + 0.08, y - h - 0.12, y - 0.05, -out + 0.08, 0.0);
      if (c.frieze) F.fq(c.frieze, fr, 0, e.L, y - h - 0.12, y - 0.05, -0.01);
    }
  }
  // a pitched-roof house or garage: walls by X.block, a gable or hip roof squared to the outline, a porch and a door
  function house(id, o = {}) {
    const f = fp(id); if (!f) return null;
    try {
      const eave = o.eave ?? (f.h <= 4 ? 2.8 : f.h >= 8 ? 6.2 : 5.6);
      const wall = o.wall || S('#e3ded2');
      const garage = f.h <= 4 && !o.notGarage;
      const info = X.block({
        ring: f.outer, H: eave, gf: 3.0, fh: 2.9, par: 0.02, bay: 3.0, minBay: 2.4, wall: () => wall, rev: o.trim || P.white, D: 0.12,
        win: { w: 0.95, h: 1.4, sill: 0.85 }, ground: () => 'units', cell: (e, k, f2) => (garage ? 'solid' : o.cell ? o.cell(e, k, f2) : 'win'),
        baseP: o.base || P.concDk, copeP: o.trim || P.white, roofP: P.roofDk, pent: false, rtu: 0, lit: 0.1, sill: o.trim || P.white,
        flat: (e) => facing(e, 40, 2) >= 40,
      });
      const q = X.frameOf(f.outer);
      const lb = q.bb;
      const ax = (lb.x1 - lb.x0) >= (lb.z1 - lb.z0) ? 'x' : 'z';
      const rf = X.roofFit(o.roof || (garage ? P.shingleBr : P.shingle), f.outer, info.wallTop, { type: o.hip ? 'hip' : 'gable', pitch: o.pitch ?? (garage ? 0.4 : 0.72), ov: garage ? 0.25 : 0.4, axis: o.axis || (o.cross ? (ax === 'x' ? 'z' : 'x') : ax), gableP: wall, soffit: o.trim || P.white, fascia: o.trim || P.white }, q);
      // the street face: door, porch (houses) or a garage door
      let best = null, bd = 99;
      for (const e of info.edges) { if (e.inner || e.L < 3) continue; const d = facing(e, 40, 2); if (d < bd) { bd = d; best = e; } }
      if (best) {
        const fr = best.fr, u = best.L / 2;
        if (garage) { F.fq(o.door || S('#e9e6df'), fr, u - Math.min(1.4, best.L / 2 - 0.4), u + Math.min(1.4, best.L / 2 - 0.4), 0.02, 2.2, -0.03); for (let y = 0.5; y < 2.2; y += 0.55) F.fq(S('#c9c5bc'), fr, u - Math.min(1.4, best.L / 2 - 0.4), u + Math.min(1.4, best.L / 2 - 0.4), y, y + 0.04, -0.04); }
        else {
          const du = Math.min(best.L - 1.2, u + (o.doorOff ?? 0));
          F.fq(o.trim || P.white, fr, du - 0.62, du + 0.62, 0.3, 2.55, -0.02); F.fq(o.door || S('#3f2d22'), fr, du - 0.48, du + 0.48, 0.3, 2.4, -0.035);
          if (o.porch !== false && best.L > 6 && bd < 30) X.porch(fr, du, Math.min(best.L - 1.0, o.porchW ?? 5.2), 2.0, 2.9, { deckH: 0.45, colP: o.trim || P.white, roofP: o.roof || P.shingle, rail: false, gable: !!o.porchGable, cols: 3 });
          T.keepOut(...(() => { const p = fr.P(du, 0, -2.6); return [p[0], p[2]]; })(), 2);
        }
      }
      if (o.chimney !== false && !garage && eave > 4) { const p = q.W(lb.x0 + (lb.x1 - lb.x0) * 0.25, lb.z0 + 0.6); F.chimney(B('#7c4a38'), P.ls, p[0], p[1], 0.7, 0.6, rf.y - 1, rf.yR + 0.9); }
      return info;
    } catch (err) { log(id, err); return null; }
  }
  // clip a world ring by an oriented half-plane through (px, pz) keeping the side the normal (nx, nz) points to
  const keepSide = (ring, px, pz, nx, nz) => X.clip(ring, -nx, -nz, -(nx * px + nz * pz));

  // =================================================================================================== buildings
  // ------------------------------------------------ One Main (1 E Main)
  const brickOM = B('#9a4a36');
  const om = blk('r18243721', {
    H: 18.6, gf: 4.6, fh: 4.0, bay: 4.2, par: 0.9, wallP: (e, k, f) => (f === 0 ? P.cream : brickOM), rev: P.cream, baseP: P.creamDk, copeP: P.cream,
    win: { w: 2.3, h: 2.3, sill: 0.7 }, cell: (e, k, f) => (f >= 1 ? 'pair' : 'win'), sill: P.cream,
    bands: (e, f) => (f === 1 ? P.cream : null), shopFrame: S('#1e2023'),
    retail: (e) => facing(e, 12) < 10, awn: () => S('#26282b'), board: () => S('#e3dccb'),
  });
  if (om) try {
    // round-topped parapet panels over the cream band at the second-floor sill, with the round "ONE MAIN" medallions
    for (const e of om.edges) {
      if (e.inner || e.L < 8 || facing(e, 25) > 24) continue;
      const fr = e.fr, y = om.ys[1];
      for (let u = 2.2; u < e.L - 1.5; u += 8.4) { F.fpoly(P.cream, fr, Array.from({ length: 9 }, (_, i) => [u + Math.cos(i / 8 * Math.PI) * 1.6, y + 0.15 + Math.sin(i / 8 * Math.PI) * 0.55]).concat([[u - 1.6, y + 0.15]]), -0.04); F.cyl(S('#cfc6b0'), 0.32, 0.32, 0.05, ...(() => { const p = fr.P(u, 0, -0.06); return [p[0], y + 0.3, p[2]]; })(), 10); }
    }
  } catch (err) { log('onemain-panels', err); }
  yield;

  // ------------------------------------------------ M2 on Neil: nine-storey tower on Church, five-storey wing at the corner
  {
    const f = fp('w144003024');
    if (f) {
      const towerRing = X.clipBox(f.outer, null, -1423, -1250, null);
      const wingRing = keepSide(X.clipBox(f.outer, null, null, null, null), -1423, -1250, 1, 0);
      const restRing = X.clipBox(f.outer, null, -1423, null, -1250);
      const brickT = B('#8e3f2e'), brickW = B('#a35a3f'), tanT = S('#cdb894');
      if (towerRing.length >= 3) blk('w144003024', {
        ring: towerRing, H: 36.5, gf: 4.4, fh: 3.25, bay: 3.3, par: 1.0, wallP: (e, k, f2, nf) => (k === 2 && e.L > 20 ? P.white : brickT), rev: P.offW,
        win: { w: 1.6, h: 1.9, sill: 0.75 }, cell: (e, k, f2) => (k === 2 && e.L > 20 ? (f2 > 0 ? 'door' : 'win') : 'win'), copeP: P.white, rail: S('#2a2c2f'), balcD: 1.2,
        bands: (e, f2) => (f2 === 1 ? P.cream : null), doors: false, pent: { w: 7, d: 5, h: 3.2, p: brickT },
        retail: (e) => facing(e, 10) < 9, lobby: { bays: 2 }, front: [0, 1],
      });
      if (wingRing.length >= 3) blk('w144003024', {
        ring: wingRing, H: 20.2, gf: 4.6, fh: 3.85, bay: 3.6, par: 1.0, wallP: (e, k, f2) => (f2 === 0 ? tanT : brickW), rev: tanT, copeP: tanT,
        win: { w: 2.1, h: 2.0, sill: 0.8 }, cell: () => 'pair', sill: tanT, bands: (e, f2) => (f2 === 1 || f2 === 4 ? tanT : null),
        retail: (e) => facing(e, 10) < 9, shopFrame: S('#1f2124'),
      });
      if (restRing.length >= 3) blk('w144003024', {
        ring: restRing, H: 20.2, gf: 4.6, fh: 3.85, bay: 3.6, par: 1.0, wallP: (e, k, f2) => (f2 === 0 ? tanT : brickW), rev: tanT, copeP: tanT,
        win: { w: 2.1, h: 2.0, sill: 0.8 }, cell: () => 'pair', sill: tanT, doors: false,
      });
    }
  }
  yield;

  // ------------------------------------------------ the former News-Gazette (15 Main): dark granite, ribbon windows
  const ng = blk('w144003021', {
    H: 16.5, gf: 5.2, fh: 5.2, bay: 6, par: 1.2, wallP: () => S('#4b3d36'), rev: S('#3a2f2a'), copeP: S('#3f332d'), baseP: S('#3a2f2a'),
    win: { w: 5.4, h: 1.5, sill: 1.9 }, cell: (e, k, f) => (f === 0 ? 'solid' : 'wide'), doors: false, lit: 0.05,
  });
  if (ng) try {
    for (const e of ng.edges) {
      if (e.inner) continue;
      if (Math.abs(e.nx * -0.3 + e.nz * 0.95) > 0.9 && e.L > 20) { const hgt = 1.0; X.text(S('#d9d2c2'), e.fr, 'THE NEWS GAZETTE', e.L / 2, ng.wallTop - 2.0, hgt, hgt * 0.9, -0.03); }
      if (e.nx > 0.9 && e.L > 25) { X.text(S('#d9d2c2'), e.fr, 'THE NEWS GAZETTE', e.L / 2, ng.wallTop - 2.0, 0.9, 0.82, -0.03); }
    }
    // entrance on Main and the two flagpoles on the corner plaza
    const em = ng.edges.find(e => !e.inner && e.nz > 0.85 && e.L > 20);
    if (em) { const fr = em.fr; F.fbox(S('#2d2622'), fr, em.L * 0.3 - 1.4, em.L * 0.3 + 1.4, 0, 3.0, -0.05, 0.25); F.fq(GL, fr, em.L * 0.3 - 1.1, em.L * 0.3 + 1.1, 0.1, 2.6, -0.06); }
    for (const [x, z] of [[-1262.5, -1186], [-1259.5, -1184]]) if (T.bldDist(x, z) > 0.8 && T.roadDist(x, z, 0, 2) > 1) { F.cyl(S('#8e9296'), 0.07, 0.11, 13, x, 0, z, 8); F.sphere(S('#c9a54a'), 0.14, x, 13.1, z, 8, 5); kit.collideCircle(x, z, 0.15, 13); }
  } catch (err) { log('ng-detail', err); }
  yield;

  // ------------------------------------------------ the Orpheum (Rapp & Rapp, 1914)
  // Its front faces west, across the lot to Neil Street: buff rusticated corner pilasters, a cream stone frame round three
  // tall windows with two engaged columns, wooden doors under a projecting marquee with letter boards and bulbs, and the
  // tall vertical ORPHEUM blade above it. The map's shop door is on the north side: plain doors and a stone surround there.
  const orpBrick = B0('#9c5238'), buff = S('#e0d5bd'), buffDk = S('#cbbd9f'), chrome = S('#c4c8cc');
  const orp = blk('w613881370', {
    H: 14.5, gf: 5.0, fh: 4.5, bay: 4.5, par: 0.8, wallP: () => orpBrick, rev: buff, copeP: buffDk,
    win: { w: 1.4, h: 2.2, sill: 1.2 }, cell: () => 'solid', doors: false, lit: 0.05, rtu: 2,
  });
  const orpFore = [];
  if (orp) try {
    const edges = orp.edges.filter(e => !e.inner && e.L > 6);
    const y = orp.wallTop;
    const q = (fr, uu, o) => { const p = fr.P(uu, 0, o); return [p[0], p[2]]; };
    const quoins = (fr, pu, w) => { F.fbox(orpBrick, fr, pu - w / 2, pu + w / 2, 0, y, -0.22, 0.02); for (let yy = 0.5, k = 0; yy < y - 0.9; yy += 0.86, k++) F.fbox(buff, fr, pu - w / 2 - (k % 2 ? 0.12 : 0.02), pu + w / 2 + (k % 2 ? 0.12 : 0.02), yy, yy + 0.74, -0.27, 0.0); F.fbox(buffDk, fr, pu - w / 2 - 0.15, pu + w / 2 + 0.15, 0, 0.5, -0.3, 0.0); };
    // ---- the west front
    const wf = edges.reduce((a, e) => (!a || e.nx < a.nx ? e : a), null);
    if (wf) {
      const fr = wf.fr, L = wf.L, c = L / 2, W = Math.min(9.6, L - 4.4), a = c - W / 2, b = c + W / 2;
      quoins(fr, 0.75, 1.5); quoins(fr, L - 0.75, 1.5);
      // cornice and frieze across the front
      F.fbox(buff, fr, -0.1, L + 0.1, y - 1.1, y - 0.75, -0.18, 0.02); F.fbox(buffDk, fr, -0.25, L + 0.25, y - 0.1, y + 0.2, -0.45, 0.02);
      for (let uu = 0.4; uu < L - 0.2; uu += 0.7) F.fbox(buff, fr, uu - 0.09, uu + 0.09, y - 0.75, y - 0.1, -0.36, 0.0);
      // the cream stone frame, three tall windows, two engaged columns with capitals, a sill course
      F.fbox(buff, fr, a - 0.6, b + 0.6, 5.3, y - 1.1, -0.14, 0.02);
      F.fq(S('#ece6d6'), fr, a, b, 5.9, y - 1.7, -0.152);   // stone frame 1.2 cm off the buff panel, the glass and its bars 1.4 cm steps out
      const ww = (W - 1.2) / 3;
      for (let k = 0; k < 3; k++) {
        const u0 = a + 0.3 + k * (ww + 0.3), u1 = u0 + ww;
        F.fq(GL, fr, u0, u1, 6.2, y - 2.0, -0.166);
        for (const yy of [7.9, 9.6]) F.fq(S('#f2eee4'), fr, u0, u1, yy, yy + 0.08, -0.18);
        F.fq(S('#f2eee4'), fr, (u0 + u1) / 2 - 0.05, (u0 + u1) / 2 + 0.05, 6.2, y - 2.0, -0.18);
        F.fbox(buffDk, fr, u0 - 0.1, u1 + 0.1, 5.95, 6.2, -0.3, 0.0);
      }
      const ang = -Math.atan2(fr.d[2], fr.d[0]);
      for (let k = 1; k < 3; k++) { const uu = a + 0.15 + k * (ww + 0.3); const pp = fr.P(uu, 0, -0.32); F.cyl(S('#efe9da'), 0.2, 0.23, y - 2.0 - 6.2, pp[0], 6.2, pp[2], 8); F.boxr(buff, pp[0], pp[2], 0.6, 0.6, y - 2.0, y - 1.7, ang); }
      // brick panels either side with a small stone-framed window each, and a datestone
      for (const uu of [(1.5 + a - 0.6) / 2, (b + 0.6 + L - 1.5) / 2]) { if (a - 2.1 < 1.6) break; F.fbox(buff, fr, uu - 0.85, uu + 0.85, 7.0, 10.2, -0.1, 0.02); F.fq(GL, fr, uu - 0.6, uu + 0.6, 7.25, 9.95, -0.11); F.fbox(buff, fr, uu - 1.0, uu + 1.0, 10.2, 10.55, -0.22, 0.0); }
      // the ground storey: stone base, four pairs of wooden doors with transoms, poster cases either side
      F.fbox(buff, fr, 1.5, L - 1.5, 0, 0.55, -0.12, 0.02);
      F.fbox(buffDk, fr, a - 0.6, b + 0.6, 0, 3.6, -0.08, 0.02);
      const nd = 4, dw = (W - 0.8) / nd;
      for (let k = 0; k < nd; k++) {
        const u0 = a + 0.4 + k * dw + 0.12, u1 = u0 + dw - 0.24, um = (u0 + u1) / 2;
        F.fq(S('#5c3b25'), fr, u0, u1, 0.02, 2.55, -0.1);
        F.fq(GL, fr, u0 + 0.12, um - 0.06, 0.9, 2.35, -0.11); F.fq(GL, fr, um + 0.06, u1 - 0.12, 0.9, 2.35, -0.11);
        F.fq(S('#c9a45a'), fr, um - 0.3, um + 0.3, 1.0, 1.05, -0.12);
        F.fq(GL, fr, u0, u1, 2.7, 3.35, -0.1);
      }
      for (const uu of [a - 1.6, b + 1.6]) { if (uu < 1.8 || uu > L - 1.8) continue; F.fbox(S('#2b2622'), fr, uu - 0.6, uu + 0.6, 0.9, 2.6, -0.12, 0.02); F.fq(E('#f1e6c6'), fr, uu - 0.48, uu + 0.48, 1.0, 2.5, -0.13); }
      // the marquee: a box 3 m out over the doors, chrome trim, white letter boards on three faces, bulbs in the soffit
      const m0 = a - 0.3, m1 = b + 0.3, my0 = 3.75, my1 = 5.25, mo = 3.1;
      F.fbox(S('#8c1f1d'), fr, m0, m1, my0, my1, -mo, -0.02);
      F.fbox(chrome, fr, m0 - 0.08, m1 + 0.08, my1, my1 + 0.14, -mo - 0.08, -0.02); F.fbox(chrome, fr, m0 - 0.08, m1 + 0.08, my0 - 0.12, my0, -mo - 0.08, -0.02);
      F.fq(E('#f6f2e6'), fr, m0 + 0.25, m1 - 0.25, my0 + 0.12, my1 - 0.12, -mo - 0.01);
      X.text(S('#1b1b1b'), fr, 'SCIENCE MUSEUM', c, my0 + 0.78, 0.46, 0.46, -mo - 0.03);
      X.text(S('#1b1b1b'), fr, 'OPEN DAILY', c, my0 + 0.24, 0.38, 0.4, -mo - 0.03);
      for (const [uu, dir] of [[m0, -1], [m1, 1]]) {
        const sf = F.frame(...q(fr, uu, -mo / 2), fr.d[0] * dir, fr.d[2] * dir);
        F.fq(E('#f6f2e6'), sf, -mo / 2 + 0.2, mo / 2 - 0.2, my0 + 0.12, my1 - 0.12, -0.01);
        X.text(S('#1b1b1b'), sf, 'ORPHEUM', 0, my0 + 0.45, 0.5, 0.36, -0.03);
      }
      F.hq(E('#fff0c8'), fr, m0 + 0.1, m1 - 0.1, my0 - 0.01, -mo + 0.1, -0.1, -1);
      for (let uu = m0 + 0.4; uu < m1 - 0.2; uu += 0.55) { const pp = fr.P(uu, 0, -mo - 0.1); F.sphere(E('#ffd98a'), 0.07, pp[0], my0 - 0.05, pp[2], 5, 3); }
      for (const uu of [m0 + 0.6, m1 - 0.6]) F.beam(chrome, [...(() => { const pp = fr.P(uu, 0, -mo + 0.2); return [pp[0], my1 + 0.1, pp[2]]; })()], [...(() => { const pp = fr.P(uu, 0, -0.05); return [pp[0], my1 + 2.6, pp[2]]; })()], 0.06, 0.06);
      // the ORPHEUM sign: a tall V of two cream panels standing out from the wall at 45 degrees (so both faces read
      // from the street in front), red letters down each, a red crown, bulbs up the nose
      {
        const bu = a + 0.15 + (ww + 0.3), half = 1.15, nose = 1.15, by0 = 5.7, by1 = Math.min(y + 2.4, 16.4);
        const W2 = (uu, o) => { const pp = fr.P(uu, 0, o); return [pp[0], pp[2]]; };
        const V = W2(bu, -0.3 - nose), A0 = W2(bu - half, -0.3), B0p = W2(bu + half, -0.3);
        const C = [(V[0] + A0[0] + B0p[0]) / 3, (V[1] + A0[1] + B0p[1]) / 3];
        const pitch = Math.min(1.1, (by1 - by0 - 0.6) / 7);
        for (const foot of [A0, B0p]) {
          let pf = F.edge(foot, V); const mid = [(foot[0] + V[0]) / 2, (foot[1] + V[1]) / 2];
          if (pf.n[0] * (mid[0] - C[0]) + pf.n[2] * (mid[1] - C[1]) < 0) pf = F.edge(V, foot);
          const PL = pf.L;
          F.fbox(S('#f1ead8'), pf, 0, PL, by0, by1, -0.12, 0.0);
          F.fbox(S('#8c1f1d'), pf, -0.04, PL + 0.04, by0 - 0.15, by0, -0.16, 0.02); F.fbox(S('#8c1f1d'), pf, -0.04, PL + 0.04, by1, by1 + 0.22, -0.16, 0.02);
          F.fq(S('#8c1f1d'), pf, 0.06, 0.16, by0, by1, -0.13); F.fq(S('#8c1f1d'), pf, PL - 0.16, PL - 0.06, by0, by1, -0.13);
          X.vtext(E('#d8322a'), pf, 'ORPHEUM', PL / 2, by1 - 0.3, pitch * 0.8, pitch, -0.14);
        }
        F.fpoly(S('#8c1f1d'), F.frame(V[0], V[1], fr.n[0], fr.n[2]), [[-0.5, by1 + 0.2], [0.5, by1 + 0.2], [0, by1 + 1.0]], 0);
        for (let yy = by0 + 0.2; yy < by1; yy += 0.42) F.sphere(E('#ffd98a'), 0.075, V[0] + fr.n[0] * 0.08, yy, V[1] + fr.n[2] * 0.08, 5, 3);
      }
      X.collideWall(fr, 1.5, L - 1.5, -0.35, 0, 4);
      // a concrete forecourt out to the lot, kept clear of stalls
      T.dq(q(fr, -1, -0.05), q(fr, L + 1, -0.05), q(fr, L + 1, -6.5), q(fr, -1, -6.5), '#c6c1b6', 0.04);
      orpFore.push([q(fr, -2, 0), q(fr, L + 2, 0), q(fr, L + 2, -8), q(fr, -2, -8)]);
      T.keepOut(...q(fr, c, -3.5), 5);
    }
    // ---- the north side, where the map's door is: stone pilasters, a stone surround, double doors, a small canopy
    const ds = doorsOf.get('w613881370') || [];
    const d = ds[0];
    if (d) {
      const { e, u } = X.edgeAt(orp, d.x, d.z);
      if (e && e !== wf) {
        const fr = e.fr, w0 = Math.max(0.8, u - 3.2), w1 = Math.min(e.L - 0.8, u + 3.2);
        quoins(fr, w0, 1.2); quoins(fr, w1, 1.2);
        F.fbox(buff, fr, u - 2.0, u + 2.0, 0, 3.5, -0.12, 0.02);
        F.fq(S('#5c3b25'), fr, u - 1.4, u + 1.4, 0.02, 2.7, -0.13);
        F.fq(GL, fr, u - 1.25, u - 0.08, 0.9, 2.55, -0.14); F.fq(GL, fr, u + 0.08, u + 1.25, 0.9, 2.55, -0.14);
        F.fbox(chrome, fr, u - 2.3, u + 2.3, 3.3, 3.5, -1.6, 0.0);
        X.text(S('#7a1d1b'), fr, 'ORPHEUM', u, 4.0, 0.55, 0.55, -0.14);
        T.dq(q(fr, u - 4, -0.05), q(fr, u + 4, -0.05), q(fr, u + 4, -5), q(fr, u - 4, -5), '#c6c1b6', 0.04);
        orpFore.push([q(fr, u - 5, 0), q(fr, u + 5, 0), q(fr, u + 5, -7), q(fr, u - 5, -7)]);
        T.keepOut(...q(fr, u, -2), 3);
      }
    }
  } catch (err) { log('orpheum-front', err); }
  yield;

  // ------------------------------------------------ Main Street's 1880s row
  const kuhn = blk('w1548485439', {   // Jos. Kuhn & Co.: four storeys of brick piers, big windows, grey name band, green striped awning
    H: 16.8, gf: 4.4, fh: 3.8, bay: 3.8, par: 0.8, wall: B('#8c4434'), rev: S('#c9c1b0'), copeP: S('#9a968c'),
    win: { w: 2.6, h: 2.4, sill: 0.7 }, cell: (e, k, f) => (f === 2 && k === 1 && e.L > 25 ? 'loggia' : 'pair'),
    fins: (e) => (facing(e, 16) < 15 ? B('#7b3a2c') : null), finY0: 4.4,
    awn: () => null, board: () => null,
    cornice: { p: S('#6d3226'), out: 0.35, h: 0.45, brk: 0 },
  });
  if (kuhn) try {
    // the full-width grey name band and the green-and-white striped awning along Main
    const e = kuhn.edges.filter(q => !q.inner && q.nz > 0.8).sort((p2, q) => q.L - p2.L)[0];
    if (e) {
      const fr = e.fr, L = e.L;
      F.fbox(S('#a7a399'), fr, 0.15, L - 0.15, 3.75, 4.95, -0.24, 0.02);
      X.text(S('#2b2b2b'), fr, 'JOS. KUHN & CO.', L / 2, 3.98, 0.78, 0.8, -0.26);
      const y = 3.7, out = 1.7, drop = 0.75;
      for (let uu = 0.4, k = 0; uu < L - 0.4; uu += 0.55, k++) {
        const ub = Math.min(L - 0.4, uu + 0.55), pc = k % 2 ? S('#ece8dc') : S('#2f5a3a');
        F.quad(pc, fr.P(uu, y, -0.24), fr.P(ub, y, -0.24), fr.P(ub, y - drop, -out), fr.P(uu, y - drop, -out), [fr.n[0], 1.5, fr.n[2]]);
        F.fq(pc, fr, uu, ub, y - drop - 0.32, y - drop, -out);
      }
      F.quad(S('#2f5a3a'), fr.P(0.4, y, -0.24), fr.P(0.4, y - drop, -out), fr.P(0.4, y - drop - 0.32, -out), fr.P(0.4, y - 0.3, -0.24), [-fr.d[0], 0, -fr.d[2]]);
      F.quad(S('#2f5a3a'), fr.P(L - 0.4, y, -0.24), fr.P(L - 0.4, y - 0.3, -0.24), fr.P(L - 0.4, y - drop - 0.32, -out), fr.P(L - 0.4, y - drop, -out), fr.d);
    }
  } catch (err) { log('kuhn', err); }
  yield;
  blk('w1548485440', {   // Jupiter's: three storeys of red brick, corbelled cornice, the red front
    H: 12.4, gf: 4.4, fh: 3.6, bay: 4.4, par: 0.9, wall: B('#8a3b2b'), rev: P.ls, win: { w: 1.7, h: 2.5, sill: 0.6 }, cell: () => 'wide', transom: true,
    board: () => S('#8f1e22'), awn: () => S('#9d1f22'), cornice: { p: B('#7a3527'), out: 0.4, h: 0.6, brk: 0.7 },
  });
  yield;
  blk('w1548485441', {   // Gold Rush: cream brick with pilasters, cornice, green band and a red awning
    H: 12.4, gf: 4.4, fh: 3.6, bay: 2.9, par: 0.9, wall: B('#cdc6b4'), rev: S('#e6e0d0'), win: { w: 1.25, h: 2.2, sill: 0.8 }, cell: () => 'tall',
    board: () => S('#2f5a3d'), awn: () => S('#a3262a'), cornice: { p: S('#e6dfcd'), out: 0.45, h: 0.6, brk: 0.8 },
    fins: (e) => (facing(e, 16) < 15 ? S('#e8e1cf') : null), finY0: 4.4,
  });
  yield;
  blk('w613809519', {   // Fire Doll Studio: two storeys of brick
    H: 8.4, gf: 4.0, fh: 3.4, bay: 3.0, par: 0.7, wall: B('#7c4a38'), rev: P.ls, win: { w: 1.3, h: 1.9, sill: 0.8 }, cell: () => 'tall',
    cornice: { p: B('#6b3e2e'), out: 0.3, h: 0.4, brk: 0.9 },
  });
  yield;
  blk('w613809518', {   // The Venue: two storeys, painted brick, a venue board
    H: 9.0, gf: 4.4, fh: 3.6, bay: 3.6, par: 0.8, wall: S('#3d3f43'), rev: S('#2a2b2e'), win: { w: 1.6, h: 1.8, sill: 0.9 }, board: () => S('#1a1a1c'), awn: null,
  });
  yield;
  blk('w1548485438', {   // Mad Goat Coffee: a one-storey brick front
    H: 5.6, gf: 4.4, par: 0.9, wall: B('#9a5a40'), rev: P.ls, board: () => S('#e9e4d8'), awn: () => S('#2d4a35'),
  });
  yield;

  // ------------------------------------------------ Springer Cultural Center (the old post office)
  // a rusticated limestone basement, a brick main storey with tall stone-framed windows (round-arched with keystones on
  // the Randolph front, hooded on the sides), a stone frieze and a deep bracketed cornice, the pedimented entrance
  const sprStreet = (e) => !e.inner && e.L > 4 && facing(e, 30) < 30;
  const spr = blk('w613892708', {
    H: 12.6, gf: 3.4, fh: 7.2, bay: 3.6, par: 1.6, wallP: (e, k, f) => (f === 0 ? P.ls : B0('#9a4a33')), rev: P.ls, copeP: P.ls,
    baseP: P.ls, win: { w: 1.4, h: 1.2, sill: 1.5 }, cell: (e, k, f) => (f === 0 ? 'win' : sprStreet(e) ? 'solid' : 'tall'), sill: P.ls, lit: 0.08,
    bands: (e, f) => (f === 1 ? P.ls : null), cornice: { p: P.ls, out: 0.75, h: 0.75, brk: 0.55, all: true, frieze: S('#c4b89e') },
  });
  if (spr) try {
    const yT = spr.wallTop, lsDk = S('#c4b89e'), sash = S('#f1eee6'), groove = S('#b2a78e');
    for (const e of spr.edges) {
      if (e.inner || e.L < 4) continue;
      const fr = e.fr;
      F.fbox(P.ls, fr, -0.08, e.L + 0.08, 0, 0.6, -0.14, 0.02);
      if (!sprStreet(e)) continue;
      const front = e.nx > 0.9 && e.L > 20, uE = e.L / 2;
      // the stone frieze under the cornice, and the water table over the basement
      F.fbox(P.ls, fr, -0.04, e.L + 0.04, yT - 2.0, yT - 0.75, -0.06, 0.02);
      F.fbox(lsDk, fr, -0.1, e.L + 0.1, 3.3, 3.6, -0.2, 0.02);
      for (let k = 0; k < e.n; k++) {
        const uc = (k + 0.5) * e.bw;
        if (front && Math.abs(uc - uE) < 3.3) continue;
        // basement rustication either side of its little window
        for (let yy = 0.95; yy < 3.25; yy += 0.48) { if (yy > 1.45 && yy < 3.1) { F.fq(groove, fr, uc - e.bw / 2 + 0.02, uc - 0.85, yy, yy + 0.04, -0.005); F.fq(groove, fr, uc + 0.85, uc + e.bw / 2 - 0.02, yy, yy + 0.04, -0.005); } else F.fq(groove, fr, uc - e.bw / 2 + 0.02, uc + e.bw / 2 - 0.02, yy, yy + 0.04, -0.005); }
        // the main-storey window: stone architrave, white sash, sill on brackets
        const w = Math.min(1.7, e.bw - 1.0), ya = 4.3, yb = Math.min(8.3, yT - 2.6);
        F.fbox(P.ls, fr, uc - w / 2 - 0.32, uc + w / 2 + 0.32, ya - 0.1, yb, -0.1, 0.02);
        F.fq(GL, fr, uc - w / 2, uc + w / 2, ya, yb, -0.11);
        F.fq(sash, fr, uc - 0.04, uc + 0.04, ya, yb, -0.12);
        for (const t of [0.36, 0.68]) F.fq(sash, fr, uc - w / 2, uc + w / 2, ya + (yb - ya) * t - 0.04, ya + (yb - ya) * t + 0.04, -0.12);
        F.fq(sash, fr, uc - w / 2, uc + w / 2, ya, ya + 0.08, -0.12); F.fq(sash, fr, uc - w / 2, uc - w / 2 + 0.08, ya, yb, -0.12); F.fq(sash, fr, uc + w / 2 - 0.08, uc + w / 2, ya, yb, -0.12);
        F.fbox(lsDk, fr, uc - w / 2 - 0.45, uc + w / 2 + 0.45, ya - 0.32, ya - 0.1, -0.28, 0.0);
        for (const sg of [-1, 1]) F.fbox(lsDk, fr, uc + sg * (w / 2 + 0.2) - 0.09, uc + sg * (w / 2 + 0.2) + 0.09, ya - 0.62, ya - 0.32, -0.2, 0.0);
        if (front) {
          // a round arch over the window: fanlight, stone voussoirs, keystone
          const r = w / 2;
          F.fpoly(GL, fr, Array.from({ length: 9 }, (_, i) => [uc + Math.cos(i / 8 * Math.PI) * r, yb + Math.sin(i / 8 * Math.PI) * r]), -0.11);
          F.fq(sash, fr, uc - 0.04, uc + 0.04, yb, yb + r, -0.12);
          F.archBand(P.ls, fr, uc, yb, r, r + 0.34, 0.1, 8);
          F.fbox(lsDk, fr, uc - 0.18, uc + 0.18, yb + r - 0.05, yb + r + 0.45, -0.2, 0.0);
        } else {
          // a flat cornice hood on two consoles
          F.fbox(lsDk, fr, uc - w / 2 - 0.55, uc + w / 2 + 0.55, yb + 0.25, yb + 0.5, -0.32, 0.0);
          F.fbox(P.ls, fr, uc - w / 2 - 0.4, uc + w / 2 + 0.4, yb, yb + 0.25, -0.16, 0.0);
          for (const sg of [-1, 1]) F.fbox(lsDk, fr, uc + sg * (w / 2 + 0.25) - 0.1, uc + sg * (w / 2 + 0.25) + 0.1, yb - 0.35, yb + 0.25, -0.26, 0.0);
        }
      }
      if (front) {
        // the pedimented entrance: stone frame, columns, pediment with its cornice, steps, doors, name
        const fr2 = fr, u = uE;
        F.fbox(P.ls, fr2, u - 2.8, u + 2.8, 0, 9.0, -0.3, 0.02);
        F.fq(S('#3b2e24'), fr2, u - 1.1, u + 1.1, 1.25, 4.6, -0.31); F.fq(GL, fr2, u - 0.95, u + 0.95, 4.8, 6.4, -0.31);
        F.fq(sash, fr2, u - 0.04, u + 0.04, 4.8, 6.4, -0.32);
        F.fbox(lsDk, fr2, u - 3.3, u + 3.3, 8.7, 9.1, -0.55, 0.02);
        F.fpoly(P.ls, fr2, [[u - 3.2, 9.1], [u + 3.2, 9.1], [u, 10.6]], -0.4);
        F.fpoly(lsDk, fr2, [[u - 3.4, 9.0], [u - 3.2, 9.0], [u, 10.5], [u, 10.75]], -0.42); F.fpoly(lsDk, fr2, [[u + 3.2, 9.0], [u + 3.4, 9.0], [u, 10.75], [u, 10.5]], -0.42);
        for (const sg of [-1, 1]) { const pp = fr2.P(u + sg * 2.15, 0, -0.62); F.cyl(P.ls, 0.3, 0.34, 7.2, pp[0], 1.25, pp[2], 8); F.boxr(lsDk, pp[0], pp[2], 0.8, 0.8, 8.3, 8.7, X.colAng(fr2)); F.boxr(lsDk, pp[0], pp[2], 0.8, 0.8, 1.25, 1.55, X.colAng(fr2)); }
        F.steps(P.ls, fr2, u - 2.6, u + 2.6, 1.25, 7, 0.32, -0.3);
        X.collideWall(fr2, u - 2.7, u + 2.7, -2.6, -0.3, 1.2);
        X.text(S('#3a3a3a'), fr2, 'SPRINGER CULTURAL CENTER', u, 7.75, 0.3, 0.27, -0.33);
        T.keepOut(...(() => { const pp = fr2.P(u, 0, -3.5); return [pp[0], pp[2]]; })(), 3);
      }
    }
  } catch (err) { log('springer', err); }
  yield;

  // ------------------------------------------------ First United Methodist: grey rock-faced Gothic stone
  // rough-faced grey limestone (the rock bucket) laid in courses, dressed-stone sills, lintels, mullions and string
  // courses, deep-set paired windows, a stone bay on a corbelled base over the glass vestibule, and the great
  // traceried window in the sanctuary gable
  const stoneUMC = RK('#817f7a'), dressUMC = S('#a8a399'), dressDk = S('#948f86');
  // a canted plan (bay or corbel course) on wall frame fr: half-width hw0 at the wall, hw1 at the front, 'out' proud,
  // y0..y1; caps 1 = top, 2 = underside. Returns the three face frames.
  const canted = (p, fr, uc, hw0, hw1, out, y0, y1, caps = 0) => {
    const pl = [fr.P(uc - hw0, 0, 0), fr.P(uc - hw1, 0, -out), fr.P(uc + hw1, 0, -out), fr.P(uc + hw0, 0, 0)];
    const at = (q, y) => [q[0], y, q[2]], faces = [];
    for (let i = 0; i < 3; i++) {
      const a = pl[i], b = pl[i + 1], g = F.edge([a[0], a[2]], [b[0], b[2]]);
      faces.push(g);
      if (p) F.quad(p, at(a, y0), at(b, y0), at(b, y1), at(a, y1), g.n);
    }
    if (p && (caps & 1)) F.quad(p, at(pl[0], y1), at(pl[1], y1), at(pl[2], y1), at(pl[3], y1), [0, 1, 0]);
    if (p && (caps & 2)) F.quad(p, at(pl[0], y0), at(pl[1], y0), at(pl[2], y0), at(pl[3], y0), [0, -1, 0]);
    return faces;
  };
  // a two-centred pointed arch over the springing line ys: [[u, y]] from the left foot over the apex to the right foot
  const pArch = (uc, ys, span, a, seg = 8) => {
    const r = span / 2 + a, th = Math.acos(-a / r), L = [];
    for (let i = 0; i <= seg; i++) { const t = Math.PI - (Math.PI - th) * i / seg; L.push([uc + a + r * Math.cos(t), ys + r * Math.sin(t)]); }
    const R = []; for (let i = seg - 1; i >= 0; i--) R.push([2 * uc - L[i][0], L[i][1]]);
    return L.concat(R);
  };
  // a tracery bar or moulding along a pointed arch, t thick
  const archBar = (p, fr, uc, ys, span, k, t, dep, seg = 8) => {
    const o = pArch(uc, ys, span + t, (span + t) * k, seg), i = pArch(uc, ys, span - t, (span - t) * k, seg).reverse();
    F.fpoly(p, fr, o.concat(i), dep);
  };
  // a lancet: glass with a pointed head in a dressed surround, laid on the wall
  const lancet = (fr, uc, w, ya, ysp, gp) => {
    F.fpoly(gp, fr, [[uc - w / 2, ya], [uc + w / 2, ya]].concat(pArch(uc, ysp, w, w * 0.1, 5).reverse()), -0.03);
    archBar(dressUMC, fr, uc, ysp, w + 0.18, 0.1, 0.18, -0.08, 5);
    F.fbox(dressUMC, fr, uc - w / 2 - 0.18, uc - w / 2, ya, ysp, -0.08, 0.0); F.fbox(dressUMC, fr, uc + w / 2, uc + w / 2 + 0.18, ya, ysp, -0.08, 0.0);
    F.fbox(dressUMC, fr, uc - w / 2 - 0.25, uc + w / 2 + 0.25, ya - 0.16, ya, -0.12, 0.0);
  };
  const umcGlass = S('#8496a3'), umcGlassDk = S('#738592');
  {
    const f = fp('w613892707');
    if (f) {
      // the education wing (east, five floors) and the sanctuary (west, a steep slate roof and the great window on Church)
      const eduRing = X.clipBox(f.outer, -1621.0, null, null, null), sanRing = X.clipBox(f.outer, null, -1621.0, null, null);
      // the faces seen from Church and State streets get real deep-set windows; the rest cheap ones
      const umcFront = (e) => !e.inner && e.L > 4 && (e.nz > 0.9 || e.nx > 0.9 || (e.nx < -0.9 && e.mz > -1240));
      const bayEdge = (e) => !e.inner && e.nz > 0.9 && e.mz > -1231 && e.L > 6;
      const win = { w: 0.92, h: 1.75, sill: 0.85 }, par = 0.9;
      const eduCell = (e, k, f2, nf) => {
        if (!umcFront(e)) return 'pair';
        if (f2 === nf - 1) return 'solid';                       // the short top-floor pairs are laid on below
        if (f2 === 0 && e.nx < 0.5) return 'solid';              // behind the vestibule
        if (bayEdge(e) && k === 1 && (f2 === 1 || f2 === 2)) return 'solid';
        return 'pair';
      };
      const ei = eduRing.length >= 3 ? blk('w613892707', {
        ring: eduRing, H: 16.4, gf: 3.8, fh: 3.1, bay: 3.3, par, wall: stoneUMC, rev: dressDk, copeP: dressUMC, D: 0.34, sill: dressUMC,
        win, cell: eduCell, lit: 0.1, doors: false, flat: (e) => !umcFront(e),
      }) : null;
      if (ei) try {
        const { ys, nf, wallTop, fh } = ei;
        for (const e of ei.edges) {
          if (!umcFront(e) || !e.n) continue;
          const fr = e.fr;
          // a string course under the top floor and a deep band under the parapet
          F.fbox(dressUMC, fr, -0.06, e.L + 0.06, ys[nf - 1] - 0.05, ys[nf - 1] + 0.2, -0.1, 0.02);
          F.fbox(dressUMC, fr, -0.08, e.L + 0.08, wallTop - par - 0.32, wallTop - par, -0.16, 0.02);
          for (let f2 = 0; f2 < nf; f2++) for (let k = 0; k < e.n; k++) {
            const uc = (k + 0.5) * e.bw, w = Math.min(e.bw - 0.45, win.w * 1.45), y0 = ys[f2];
            if (f2 === nf - 1) {
              // the top floor: shorter pairs laid on the wall, with their sill and lintel
              const ya = y0 + 0.6, yb = Math.min(wallTop - par - 0.75, ya + 1.3);
              F.fq(GL, fr, uc - w / 2, uc + w / 2, ya, yb, -0.015);
              F.fbox(dressUMC, fr, uc - w / 2 - 0.12, uc - w / 2, ya, yb, -0.06, 0.0); F.fbox(dressUMC, fr, uc + w / 2, uc + w / 2 + 0.12, ya, yb, -0.06, 0.0);
              F.fbox(dressUMC, fr, uc - 0.08, uc + 0.08, ya, yb, -0.06, 0.0);
              F.fbox(dressUMC, fr, uc - w / 2 - 0.16, uc + w / 2 + 0.16, yb, yb + 0.26, -0.08, 0.0);
              F.fbox(dressUMC, fr, uc - w / 2 - 0.12, uc + w / 2 + 0.12, ya - 0.14, ya, -0.1, 0.0);
              continue;
            }
            if (eduCell(e, k, f2, nf) !== 'pair') continue;
            const y1 = ys[f2 + 1], ya = y0 + win.sill, yb = Math.min(y1 - 0.35, ya + win.h + (f2 === 0 ? 0.25 : 0));
            F.fbox(dressUMC, fr, uc - w / 2 - 0.16, uc + w / 2 + 0.16, yb, yb + 0.3, -0.07, 0.02);   // lintel
            F.fbox(dressUMC, fr, uc - 0.09, uc + 0.09, ya, yb, 0.0, 0.34);                           // stone mullion
          }
          if (!bayEdge(e)) continue;
          // the bay: dark glass on three sides between stone apron and parapet, on four corbelled courses
          const uc = 1.5 * e.bw, yB = ys[2] + 0.2, ya = yB + 0.55, yb = Math.min(ys[3] - 0.15, ya + 1.75), yt = ys[3] + 0.35;
          let y = yB;
          [[1.5, 1.05, 0.9, 0.26], [1.28, 0.88, 0.66, 0.3], [1.04, 0.7, 0.42, 0.3], [0.78, 0.5, 0.2, 0.3]].forEach(([a, b, o, hh], i) => { canted(i % 2 ? dressDk : dressUMC, fr, uc, a, b, o, y - hh, y, 2); y -= hh; });
          F.fbox(dressUMC, fr, uc - 0.3, uc + 0.3, y - 0.3, y, -0.12, 0.0);
          canted(stoneUMC, fr, uc, 1.45, 1.0, 0.85, yB, ya, 0);
          canted(dressUMC, fr, uc, 1.52, 1.06, 0.93, ya - 0.14, ya, 1);
          canted(null, fr, uc, 1.45, 1.0, 0.85, ya, yb).forEach((g, i) => {
            F.fq(GL, g, 0, g.L, ya, yb, 0.08);
            const nm = i === 1 ? 2 : 0;
            for (let j = 0; j <= nm + 1; j++) { const u = g.L * j / (nm + 1), hw = j === 0 || j === nm + 1 ? 0.13 : 0.07; F.fbox(dressUMC, g, u - hw, u + hw, ya, yb, -0.02, 0.08); }
            F.fbox(dressUMC, g, 0, g.L, yb - 0.5, yb - 0.42, -0.01, 0.08);
          });
          canted(stoneUMC, fr, uc, 1.45, 1.0, 0.85, yb, yt, 2);
          canted(dressUMC, fr, uc, 1.53, 1.07, 0.94, yt, yt + 0.16, 3);
          // a small window under the corbel
          const wa = 4.4, wb = y - 0.55;
          if (wb > wa + 0.6) lancet(fr, uc, 0.55, wa, wb - 0.2, GL);
        }
      } catch (err) { log('umc-wing', err); }
      if (sanRing.length >= 3) {
        // the gable on Church and the side over the vestibule are solid stone; the great window and lancets go on them
        const sanCell = (e) => (!e.inner && ((e.nz > 0.9 && e.L > 12) || e.nx > 0.9) ? 'solid' : 'tall');
        const si = blk('w613892707', { ring: sanRing, H: 11.0, gf: 11.0, par: 0.3, bay: 4.2, wall: stoneUMC, rev: dressDk, copeP: dressUMC, win: { w: 1.4, h: 5.0, sill: 2.4 }, cell: sanCell, doors: false, lit: 0 });
        if (si) try {
          const q = X.frameOf(sanRing, 0);
          X.roofFit(P.slate, sanRing, si.wallTop, { type: 'gable', pitch: 1.0, ov: 0.3, axis: 'z', gableP: stoneUMC, soffit: dressUMC }, q);
          // the gable stands on the bounding line: bring the Church walls set back behind it forward to meet it
          const zG = q.oz + q.bb.z1;
          for (const e of si.edges) {
            if (e.inner || e.nz < 0.9) continue;
            const g = -(zG - e.fr.P(0, 0, 0)[2]);
            e.dG = g < -0.3 ? g : 0;
            if (e.dG) { F.fbox(stoneUMC, e.fr, 0, e.L, 0, si.wallTop + 0.02, e.dG, 0.05); X.collideWall(e.fr, 0, e.L, e.dG, 0, si.wallTop); }
          }
          // the great window in the Church Street gable: a wide pointed arch in a moulded surround, six lights under a
          // transom, and branching tracery in the head (two big sub-arches, three small ones and a roundel)
          const ge = si.edges.filter(e => !e.inner && e.nz > 0.9).sort((a, b) => b.L - a.L)[0];
          if (ge) {
            const fr0 = ge.fr, dG = ge.dG || 0, fr = Object.assign({}, fr0, { P: (u, y, dep = 0) => fr0.P(u, y, dep + dG), m: fr0.m.clone().multiply(new kit.THREE.Matrix4().makeTranslation(0, 0, -dG)) }), uc = ge.L > 14 ? ge.L - 5.9 : ge.L / 2, w = Math.min(ge.L - 4, 8.4), yb = 3.4, ysp = 8.2, k = 0.12;
            const top = pArch(uc, ysp, w, w * k, 10);
            F.fpoly(umcGlassDk, fr, [[uc - w / 2, yb], [uc + w / 2, yb], [uc + w / 2, ysp], [uc - w / 2, ysp]], -0.03);
            F.fpoly(umcGlass, fr, top, -0.03);
            // the moulded surround and hood, and the sill
            const W = w + 0.9, outer = [[uc - W / 2, yb - 0.3]].concat(pArch(uc, ysp, W, W * k, 10), [[uc + W / 2, yb - 0.3]]);
            const inner = [[uc + w / 2, yb]].concat(top.slice().reverse(), [[uc - w / 2, yb]]);
            F.fpoly(dressUMC, fr, outer.concat(inner), -0.2);
            archBar(dressDk, fr, uc, ysp, W + 0.3, k, 0.22, -0.26, 10);
            F.fbox(dressUMC, fr, uc - W / 2 - 0.1, uc + W / 2 + 0.1, yb - 0.5, yb - 0.25, -0.3, 0.02);
            // six lights: mullions to the springing, a transom
            for (let j = 1; j < 6; j++) { const u = uc - w / 2 + w * j / 6; F.fbox(dressUMC, fr, u - 0.1, u + 0.1, yb, ysp, -0.12, -0.03); }
            F.fbox(dressUMC, fr, uc - w / 2, uc + w / 2, ysp - 0.09, ysp + 0.09, -0.12, -0.03);
            F.fbox(dressUMC, fr, uc - w / 2, uc + w / 2, yb + 1.9, yb + 2.0, -0.1, -0.03);
            // the head: big sub-arches over three lights each, small ones over pairs, a roundel at the top
            for (const s of [-1, 1]) archBar(dressUMC, fr, uc + s * w / 4, ysp, w / 2, k, 0.24, -0.1, 7);
            for (const s of [-1, 0, 1]) archBar(dressUMC, fr, uc + s * w / 3, ysp, w / 3, k, 0.17, -0.08, 6);
            const rc = ysp + w * 0.43, r0 = w * 0.085, r1 = r0 + 0.22;
            for (let j = 0; j < 12; j++) { const t0 = j / 12 * Math.PI * 2, t1 = (j + 1) / 12 * Math.PI * 2; F.fpoly(dressUMC, fr, [[uc + Math.cos(t0) * r0, rc + Math.sin(t0) * r0], [uc + Math.cos(t0) * r1, rc + Math.sin(t0) * r1], [uc + Math.cos(t1) * r1, rc + Math.sin(t1) * r1], [uc + Math.cos(t1) * r0, rc + Math.sin(t1) * r0]], -0.1); }
            // the sanctuary's modern porch: a dark flat roof on slim posts over a screen of dark vertical fins
            F.fbox(S('#3a3836'), fr, uc - 4.5, uc + 4.5, 2.8, 3.15, -3.0, 0.02);
            for (const s of [-4.3, -1.5, 1.5, 4.3]) F.fbox(S('#3a3836'), fr, uc + s - 0.1, uc + s + 0.1, 0, 2.8, -2.9, -2.7);
            for (let uu = uc - 4.2; uu < uc + 4.2; uu += 0.35) F.fbox(S('#2b2622'), fr, uu - 0.05, uu + 0.05, 0.1, 2.75, -0.35, -0.12);
            T.keepOut(...(() => { const p = fr.P(uc, 0, -4); return [p[0], p[2]]; })(), 4);
          }
        } catch (err) { log('umc-sanctuary', err); }
      }
    }
  }
  yield;

  // the notch between the sanctuary and the education wing: a rock-faced stair tower against the sanctuary (a pointed
  // doorway on Church, lancets, string courses), then the glass vestibule with dark bronze frames and mullions under
  // a pale fascia, and the white pointed canopy over its doors
  if (fp('w613892707')) try {
    const x0 = -1621.0, xt = -1615.6, x1 = -1601.4, zF = -1222.2, zW = -1236.2, zE = -1227.2, xs = -1610.9, h = 3.4;
    const zT = -1221.4, hT = 15.4;
    const tr = F.wind([[x0, -1236.4], [xt, -1236.4], [xt, zT], [x0, zT]]);
    F.ext(stoneUMC, tr, 0, hT);
    const tf = F.edge([x0, zT], [xt, zT]), ef = F.edge([xt, zT], [xt, -1236.4]);
    for (const g of [tf, ef]) {
      for (const y of [4.3, 10.0]) F.fbox(dressUMC, g, -0.05, g.L + 0.05, y, y + 0.22, -0.1, 0.02);
      F.fbox(dressUMC, g, -0.12, g.L + 0.12, hT - 0.1, hT + 0.22, -0.14, 0.3);
    }
    {
      const uc = tf.L / 2;
      F.fpoly(S('#1e1b18'), tf, [[uc - 0.9, 0], [uc + 0.9, 0]].concat(pArch(uc, 2.4, 1.8, 0.18, 6).reverse()), -0.02);
      F.fq(S('#4a3323'), tf, uc - 0.8, uc - 0.03, 0.02, 2.35, -0.03); F.fq(S('#4a3323'), tf, uc + 0.03, uc + 0.8, 0.02, 2.35, -0.03);
      archBar(dressUMC, tf, uc, 2.4, 2.15, 0.12, 0.34, -0.12, 6);
      for (const s of [-1, 1]) F.fbox(dressUMC, tf, uc + s * 1.07 - 0.17, uc + s * 1.07 + 0.17, 0, 2.4, -0.12, 0.0);
      lancet(tf, uc, 0.7, 5.6, 8.2, GL);
      for (const s of [-1, 1]) lancet(tf, uc + s * 0.5, 0.48, 11.0, 13.0, GL);
    }
    for (const u of [4.0, 11.0]) { lancet(ef, u, 0.6, 5.6, 8.2, GL); for (const s of [-1, 1]) lancet(ef, u + s * 0.45, 0.42, 11.0, 13.0, GL); }
    kit.collidePoly(tr, hT);
    const white = S('#eeede8'), fascia = S('#dcd8ce'), bronze = S('#2b2723');
    const ring = F.wind([[xt, zW], [xs, zW], [xs, zE], [x1, zE], [x1, zF], [xt, zF]]);
    F.ext(fascia, ring, h, h + 0.35);
    F.flatPoly(S('#9d9c98'), kit.offset(ring, -0.15), h + 0.36, 1);
    const front = F.edge([x1, zF], [xt, zF]);   // faces Church (south)
    const fr = front.n[2] > 0 ? front : F.edge([xt, zF], [x1, zF]);
    const L = fr.L;
    // glass, then the bronze frame: posts, head and sill rails, a transom
    F.fq(GL, fr, 0, L, 0.05, h, 0);
    for (let uu = 0; uu <= L + 0.01; uu += L / 6) F.fbox(bronze, fr, uu - 0.08, uu + 0.08, 0.2, h, -0.08, 0.08);
    F.fbox(bronze, fr, 0, L, h - 0.16, h, -0.07, 0.07);
    F.fbox(bronze, fr, 0, L, 0.2, 0.34, -0.07, 0.07);
    F.fbox(bronze, fr, 0, L, 2.62, 2.7, -0.05, 0.05);
    F.fbox(S('#a7a399'), fr, -0.05, L + 0.05, 0, 0.2, -0.12, 0.08);
    for (const [ex, z0e, z1e] of [[x1, zE, zF]]) {
      const se = F.edge([ex, z0e], [ex, z1e]);
      F.fq(GL, se, 0, se.L, 0.05, h, 0); F.fq(GL, F.edge([ex, z1e], [ex, z0e]), 0, se.L, 0.05, h, 0);
      for (const t of [0, 0.5, 1]) F.fbox(bronze, se, se.L * t - 0.08, se.L * t + 0.08, 0.2, h, -0.08, 0.08);
      F.fbox(bronze, se, 0, se.L, h - 0.16, h, -0.07, 0.07); F.fbox(bronze, se, 0, se.L, 0.2, 0.34, -0.07, 0.07);
    }
    // doors and the canopy, between the bay and the east end
    const cu = L * 0.8;
    F.fq(S('#2a2c2f'), fr, cu - 1.0, cu + 1.0, 0.05, 2.5, -0.1); F.fq(GL, fr, cu - 0.9, cu - 0.05, 0.12, 2.4, -0.11); F.fq(GL, fr, cu + 0.05, cu + 0.9, 0.12, 2.4, -0.11);
    F.fbox(white, fr, cu - 1.9, cu + 1.9, h + 0.1, h + 0.4, -2.6, 0.0);
    F.fpoly(white, fr, [[cu - 1.9, h + 0.4], [cu + 1.9, h + 0.4], [cu, h + 2.0]], -2.6);
    F.fpoly(white, fr, [[cu - 1.6, h + 0.4], [cu + 1.6, h + 0.4], [cu, h + 1.7]], -0.4);
    for (const sg of [-1, 1]) { F.fbox(white, fr, cu + sg * 1.75 - 0.14, cu + sg * 1.75 + 0.14, 0, h + 0.1, -2.55, -2.27); F.quad(white, fr.P(cu, h + 2.0, -2.6), fr.P(cu, h + 1.7, -0.4), fr.P(cu + sg * 1.6, h + 0.4, -0.4), fr.P(cu + sg * 1.9, h + 0.4, -2.6), [fr.n[0] * 0.2 + fr.d[0] * sg, 0.9, fr.n[2] * 0.2 + fr.d[2] * sg]); }
    kit.collidePoly(ring, h + 0.4);
    T.keepOut(...(() => { const pp = fr.P(cu, 0, -3); return [pp[0], pp[2]]; })(), 3);
    T.dq(...[fr.P(-0.5, 0, 0), fr.P(L + 0.5, 0, 0), fr.P(L + 0.5, 0, -4), fr.P(-0.5, 0, -4)].map(pp => [pp[0], pp[2]]), '#c6c1b6', 0.04);
  } catch (err) { log('umc-vestibule', err); }
  yield;

  // ------------------------------------------------ First Mid Bank, the Church Street strip
  blk('w613815104', {
    H: 9.4, gf: 4.4, fh: 3.8, bay: 3.2, par: 0.9, wall: B('#b38d68'), rev: S('#2a2c2f'), copeP: S('#d7cdb8'), win: { w: 2.2, h: 1.9, sill: 0.8 },
    board: () => S('#1d3b6a'), awn: null, retail: (e) => e.nz > 0.9,
  });
  yield;
  blk('w284559548', { H: 5.6, gf: 4.6, par: 1.0, wall: B('#86503d'), rev: P.ls, copeP: P.lsDk, retail: (e) => facing(e, 8) < 7, cornice: { p: B('#6e3d30'), out: 0.25, h: 0.35, brk: 0 } });
  yield;
  blk('w911416467', { H: 13.4, gf: 4.4, fh: 3.6, bay: 3.2, par: 0.9, wall: B('#9a5c42'), rev: P.ls, win: { w: 1.3, h: 2.0, sill: 0.8 }, cell: () => 'tall', cornice: { p: P.ls, out: 0.4, h: 0.5, brk: 0.9 } });
  yield;

  // ------------------------------------------------ the Hill Street parking deck
  const deckCars = [];
  {
    const id = 'w143923785', f = fp(id);
    if (f) try {
      const ring = F.wind(X.simplify(f.outer, 0.4)), levels = [0, 3.15, 6.3, 9.45, 12.6, 15.75], top = 16.8;
      const spand = S('#b9b7b0'), pier = B('#8a4636'), slab = S('#8e8d88'), core = S('#26272a');
      const edges = X.edgesOf(ring, false);
      // floor slabs (visible through the openings), a dark core, the roof deck
      for (let i = 1; i < levels.length; i++) F.flatPoly(slab, kit.offset(ring, -0.2), levels[i] - 0.02, 1);
      for (let i = 1; i < levels.length; i++) F.flatPoly(S('#3a3b3d'), kit.offset(ring, -0.2), levels[i] - 0.3, -1);
      F.ext(core, kit.offset(ring, -9), 0, levels[levels.length - 1] - 0.05);
      for (const e of edges) {
        const fr = e.fr, n = Math.max(1, Math.round(e.L / 9));
        for (let i = 1; i < levels.length; i++) { F.fbox(spand, fr, 0, e.L, levels[i] - 0.3, levels[i] + 1.05, -0.05, 0.25); F.fq(S('#2b2c2e'), fr, 0.3, e.L - 0.3, levels[i] + 1.1, levels[i] + 1.14, 0.1); }
        F.fbox(spand, fr, 0, e.L, top - 0.1, top + 0.05, -0.08, 0.25);
        for (let k = 0; k <= n; k++) { const u = Math.min(e.L - 0.45, Math.max(0.45, e.L * k / n)); F.fbox(pier, fr, u - 0.45, u + 0.45, 0, top + 0.25, -0.12, 0.35); F.fbox(P.ls, fr, u - 0.5, u + 0.5, top + 0.25, top + 0.4, -0.16, 0.38); }
        // the ground floor: glazed office corner at the Neil end, open bays elsewhere with a low wall
        F.fbox(spand, fr, 0, e.L, 0, 0.9, -0.02, 0.2);
        if (e.nx > 0.9) { F.fq(GL, fr, 0.6, e.L - 0.6, 0.9, 2.9, 0.05); F.fq(S('#26292c'), fr, 0.6, e.L - 0.6, 2.85, 3.0, 0.04); }
        // inner face of the open floors (so the openings show the deck inside, not the sky)
        F.quad(core, fr.P(0, 0, 9), fr.P(e.L, 0, 9), fr.P(e.L, levels[levels.length - 1], 9), fr.P(0, levels[levels.length - 1], 9), [-e.nx, 0, -e.nz]);
      }
      F.flatPoly(S('#7d7e7d'), kit.offset(ring, -0.2), top - 1.05, 1);
      // stair and lift tower at the west end, a sign on Hill
      const bb = X.bbox(ring);
      F.boxr(B('#8a4636'), bb.x0 + 4, bb.z0 + 4, 6, 6, 0, top + 3.2);
      F.boxr(P.ls, bb.x0 + 4, bb.z0 + 4, 6.3, 6.3, top + 3.2, top + 3.45);
      F.fq(GL, F.frame(bb.x0 + 1, bb.z0 + 0.98, 0, -1), 0, 6 - 0.0, 1, top + 2.6, -0.01);
      const he = edges.find(e => e.nz < -0.9 && e.L > 40);
      if (he) { const fr = he.fr; F.fbox(S('#1d3f72'), fr, 5, 13, 3.6, 4.6, -0.4, -0.25); X.text(S('#f1f1f1'), fr, 'PUBLIC PARKING', 9, 3.88, 0.45, 0.48, -0.42); }
      // light poles and cars on the roof, cars on the levels
      for (let t = 0, n = 0; t < 120 && n < 16; t++) {
        const x = bb.x0 + 3 + (bb.x1 - bb.x0 - 6) * H(t, 3, 7), z = bb.z0 + 3 + (bb.z1 - bb.z0 - 6) * H(t, 5, 9);
        const row = Math.round((z - bb.z0 - 6) / 15.5);
        const zz = bb.z0 + 6 + row * 15.5;
        if (!X.inside(ring, x, zz) || T.bldDist(x, zz) > -3) continue;
        const xx = bb.x0 + 4 + Math.round((x - bb.x0 - 4) / 2.7) * 2.7;
        if (deckCars.some(c => Math.hypot(c.x - xx, c.z - zz) < 2.5)) continue;
        deckCars.push({ x: xx, y: top - 1.05, z: zz + (row % 2 ? -2.6 : 2.6) * 0.5, ang: Math.PI / 2 }); n++;
      }
      for (let i = 1; i < 5; i++) for (let t = 0; t < 14; t++) {
        const zz = (H(i, t, 1) < 0.5 ? bb.z0 + 3.5 : bb.z1 - 3.5), x = bb.x0 + 8 + t * 5.6;
        if (x > bb.x1 - 4 || H(i, t, 2) < 0.6) continue;
        if (!X.inside(ring, x, zz)) continue;
        deckCars.push({ x, y: levels[i], z: zz, ang: Math.PI / 2 });
      }
      for (let k = 0; k < 4; k++) { const x = bb.x0 + 12 + k * (bb.x1 - bb.x0 - 24) / 3, z = (bb.z0 + bb.z1) / 2; if (X.inside(ring, x, z)) { F.cyl(S('#3a3c3f'), 0.08, 0.1, 7, x, top - 1.05, z, 6); F.boxr(S('#3a3c3f'), x, z, 1.4, 0.35, top + 5.9, top + 6.1); F.boxr(E('#f8f1dd'), x, z, 1.2, 0.3, top + 5.86, top + 5.9); } }
    } catch (err) { log(id, err); }
  }
  yield;

  // ------------------------------------------------ the Organ Loft and its half-timbered neighbour (Hill Street)
  blk('w332303642', {
    H: 13.4, gf: 3.6, fh: 3.1, bay: 3.0, par: 0.8, wall: B('#8c4434'), rev: P.ls, win: { w: 1.2, h: 1.7, sill: 0.85 },
    cell: (e, k, f, nf) => 'win', awn: () => S('#2b5a3e'), board: () => S('#2b5a3e'), cornice: { p: B('#6e3328'), out: 0.25, h: 0.45, brk: 0.5 },
  });
  yield;
  {
    const f = fp('w332303642');
    if (f) try {
      // round-arched windows in the top floor of the Hill Street front, brick planter walls with lattice before it
      const ring = F.wind(f.outer), es = X.edgesOf(ring, false);
      const he = es.find(e => e.nz > 0.9 && e.L > 8);
      if (he) {
        const fr = he.fr;
        for (const u of [he.L * 0.25, he.L * 0.75]) { F.archBand(P.ls, fr, u, 11.2, 0.75, 0.95, 0.06, 8); F.fpoly(GL, fr, Array.from({ length: 9 }, (_, i) => [u + Math.cos(i / 8 * Math.PI) * 0.75, 11.2 + Math.sin(i / 8 * Math.PI) * 0.75]), -0.01); }
        for (const [u0, u1] of [[0.2, he.L * 0.36], [he.L * 0.64, he.L - 0.2]]) { F.fbox(B('#7a3c2e'), fr, u0, u1, 0, 0.75, -2.2, -1.6); F.fbox(S('#5a3a2a'), fr, u0 + 0.1, u1 - 0.1, 0.75, 0.8, -2.15, -1.65); X.collideWall(fr, u0, u1, -2.2, -1.6, 0.8); }
        for (let i = 0; i < 4; i++) T.keepOut(...(() => { const p = fr.P(he.L / 2, 0, -2); return [p[0], p[2]]; })(), 2);
      }
    } catch (err) { log('organ-loft', err); }
  }
  yield;
  blk('w332303829', {
    H: 10.3, gf: 3.4, fh: 3.0, bay: 3.0, par: 0.6, wallP: (e, k, f) => (f === 0 ? B('#7c3e30') : S('#ece4d2')), rev: P.white, win: { w: 1.1, h: 1.5, sill: 0.85 },
    fins: (e) => (facing(e, 30) < 30 ? S('#4a3426') : null), finY0: 3.4, bands: (e, f) => (f >= 1 ? S('#4a3426') : null), copeP: S('#4a3426'),
  });
  yield;

  // ------------------------------------------------ Washington Square (108 W Washington): brick slab, white window stacks
  blk('w332304370', {
    H: 19.6, gf: 3.4, fh: 2.95, bay: 3.2, par: 0.7, wallP: (e, k, f, nf) => ((k % 3 === 1 && e.L > 20 && f > 0) ? P.white : B('#8e4433')), rev: P.white,
    win: { w: 1.9, h: 1.4, sill: 0.8 }, copeP: P.lsDk, lobby: { bays: 1 }, front: [0, 1], pent: { w: 6, d: 4, h: 3, p: B('#8e4433') },
  });
  yield;

  // ------------------------------------------------ the Fremont row (east of the Neil lot)
  blk('w613881371', {   // Smith Burger, Collective Pour, Allure: white-painted brick with a stepped parapet
    H: 11.8, gf: 4.4, fh: 3.4, bay: 3.6, par: 1.0, wall: S('#e9e5da'), rev: S('#cfcabe'), win: { w: 1.2, h: 1.9, sill: 0.9 }, copeP: S('#d9d4c8'),
    board: () => S('#23262a'), awn: () => S('#2f5a3a'),
  });
  yield;
  {
    const f = fp('w613881371');
    if (f) try { const es = X.edgesOf(F.wind(f.outer), false); for (const e of es) if (e.L > 18 && e.L < 30) { const fr = e.fr; F.fbox(S('#e9e5da'), fr, e.L * 0.3, e.L * 0.7, 11.8, 13.0, 0, 0.3); F.fbox(S('#e9e5da'), fr, e.L * 0.4, e.L * 0.6, 13.0, 13.7, 0, 0.3); } } catch (err) { log('fremont-parapet', err); }
  }
  yield;
  blk('w613881369', { H: 12.4, gf: 4.4, fh: 3.6, bay: 3.4, par: 0.9, wall: B('#8a3f30'), rev: P.ls, win: { w: 1.3, h: 2.0, sill: 0.8 }, cell: () => 'tall', cornice: { p: B('#6e3328'), out: 0.3, h: 0.45, brk: 0.8 } });
  yield;
  blk('w613881368', { H: 11.6, gf: 4.2, fh: 3.4, bay: 3.4, par: 0.9, wall: B('#9a6248'), rev: P.ls, win: { w: 1.3, h: 1.9, sill: 0.8 }, cell: () => 'tall', retail: (e) => facing(e, 6) < 5 });
  yield;
  blk('w613881367', { H: 13.6, gf: 4.6, fh: 3.8, bay: 3.8, par: 0.9, wall: B('#6e3d36'), rev: P.ls, win: { w: 1.5, h: 2.1, sill: 0.8 }, board: () => S('#141416'), awn: null, cornice: { p: P.ls, out: 0.35, h: 0.5, brk: 0, all: true } });
  yield;

  // ------------------------------------------------ the Neil 400 block and its neighbours
  const zigzag = (info, p) => { if (!info) return; for (const e of info.edges) { if (e.inner || facing(e, 10) > 9) continue; const fr = e.fr, y = info.wallTop - 0.9; for (let u = 0.3; u < e.L - 0.6; u += 0.6) { F.tri(p, fr.P(u, y, -0.04), fr.P(u + 0.6, y, -0.04), fr.P(u + 0.3, y + 0.35, -0.04), fr.n); F.tri(p, fr.P(u + 0.3, y + 0.35, -0.04), fr.P(u + 0.6, y, -0.04), fr.P(u + 0.9, y + 0.35, -0.04), fr.n); } F.fbox(p, fr, 0, e.L, y + 0.35, y + 0.45, -0.06, 0); } };
  zigzag(blk('w1548483550', { H: 8.2, gf: 4.0, fh: 3.4, bay: 2.8, par: 0.9, wall: B('#7c3a2c'), rev: P.white, win: { w: 1.0, h: 1.7, sill: 0.8 }, board: () => S('#e9e4d8'), awn: null, shopFrame: S('#4a4f55') }), B('#6a3125'));
  yield;
  zigzag(blk('w332304369', { H: 8.2, gf: 4.0, fh: 3.4, bay: 2.8, par: 0.9, wall: B('#8a4434'), rev: P.white, win: { w: 1.0, h: 1.7, sill: 0.8 }, board: () => S('#1f3a2b'), awn: () => S('#1f3a2b') }), B('#743628'));
  yield;
  blk('w614479527', { H: 10.6, gf: 4.2, fh: 3.3, bay: 3.0, par: 0.8, wall: B('#a2563c'), rev: P.ls, win: { w: 1.2, h: 1.8, sill: 0.8 }, cell: () => 'tall', board: () => S('#1b1d20'), cornice: { p: P.ls, out: 0.35, h: 0.45, brk: 0.8 } });
  yield;
  blk('w614479526', { H: 11.8, gf: 4.2, fh: 3.4, bay: 3.2, par: 0.8, wall: B('#7c4a38'), rev: P.ls, win: { w: 1.3, h: 1.8, sill: 0.8 }, cell: () => 'tall', retail: (e) => e.nx > 0.9, cornice: { p: B('#6b3e2e'), out: 0.35, h: 0.45, brk: 0.9 } });
  yield;
  blk('w614479503', { H: 5.4, gf: 4.4, par: 0.9, wall: S('#d7d1c3'), rev: S('#2a2c2f'), retail: (e) => facing(e, 8) < 7, copeP: S('#b9b2a2') });
  yield;
  blk('w284559544', { H: 8.6, gf: 4.0, fh: 3.4, bay: 3.2, par: 0.8, wall: B('#93412f'), rev: P.ls, win: { w: 1.2, h: 1.7, sill: 0.8 }, retail: (e) => e.nx < -0.9 });
  yield;
  house('w332304427', { wall: S('#cfc9bb'), roof: P.shingle, eave: 5.8 });
  house('w332304172', { wall: S('#b9c0c4'), roof: P.slate });
  yield;

  // ------------------------------------------------ 500 N Market and the blocks east of Walnut
  blk('w613881397', {
    H: 17.6, gf: 4.6, fh: 3.25, bay: 3.4, par: 0.9, wallP: (e, k, f) => (f === 0 ? B('#6e3d36') : (k % 4 === 3 ? S('#b9b6ae') : B('#9a5c42'))), rev: S('#2b2d30'),
    win: { w: 1.7, h: 1.8, sill: 0.8 }, cell: (e, k, f) => (k % 4 === 3 && facing(e, 30) < 30 ? 'door' : 'win'), rail: S('#26282b'), balcD: 1.1, copeP: S('#c9c6bf'),
    bands: (e, f) => (f === 1 ? S('#c9c6bf') : null), shopFrame: S('#1d1f22'),
  });
  yield;
  blk('w284559537', {   // Rogers Supply: a long low tan-block warehouse with its showroom on Walnut
    H: 7.2, gf: 7.2, par: 0.6, bay: 6, wall: S('#cdbf9f'), rev: S('#2b2d30'), win: { w: 3.2, h: 2.0, sill: 1.0 }, copeP: S('#8d4a2f'),
    cell: (e) => (facing(e, 8) < 7 ? 'wide' : 'solid'), board: () => S('#8d2a22'), awn: null, rtu: 2,
    bands: () => null,
  });
  yield;
  {
    const f = fp('w284559537');
    if (f) try { const es = X.edgesOf(F.wind(f.outer), false); for (const e of es) if (e.nz < -0.9 && e.L > 40) { const fr = e.fr; for (let u = 6; u < e.L - 5; u += 7) { F.fq(S('#9ea3a6'), fr, u - 1.6, u + 1.6, 0.05, 3.8, -0.03); for (let y = 0.5; y < 3.8; y += 0.5) F.fq(S('#7e8386'), fr, u - 1.6, u + 1.6, y, y + 0.05, -0.04); F.fbox(S('#2a2b2c'), fr, u - 1.8, u + 1.8, 0, 1.2, -0.5, 0.02); } F.fbox(S('#8d4a2f'), fr, 0, e.L, 5.6, 6.4, -0.05, 0.02); X.text(S('#f1ece0'), fr, 'ROGERS SUPPLY', e.L / 2, 5.75, 0.55, 0.55, -0.07); } } catch (err) { log('rogers', err); }
  }
  yield;
  blk('w284559538', { H: 13.2, gf: 4.6, fh: 4.3, bay: 4.0, par: 0.9, wall: B('#8a5a44'), rev: P.ls, win: { w: 2.2, h: 2.4, sill: 0.9 }, cell: () => 'pair', board: () => S('#33302c'), awn: null, cornice: { p: B('#6e4534'), out: 0.3, h: 0.4, brk: 0 } });
  yield;
  blk('w284559540', { H: 8.8, gf: 4.2, fh: 3.6, bay: 3.2, par: 0.8, wall: B('#7c4a38'), rev: P.ls, win: { w: 1.3, h: 1.8, sill: 0.8 }, cell: () => 'tall', cornice: { p: P.ls, out: 0.3, h: 0.4, brk: 0.8 } });
  yield;
  blk('w284559539', { H: 11.8, gf: 4.0, fh: 3.6, bay: 4.0, par: 0.8, wall: B('#9a6248'), rev: P.ls, win: { w: 2.4, h: 2.0, sill: 0.9 }, cell: () => 'pair' });
  yield;
  blk('w1549107189', { H: 8.8, gf: 4.0, fh: 3.4, bay: 3.2, par: 0.7, wall: S('#c9bfa8'), rev: P.white, win: { w: 1.4, h: 1.6, sill: 0.9 } });
  yield;
  blk('w613881396', {   // Signarama: a one-storey metal-clad shop
    H: 5.6, gf: 5.6, par: 0.5, bay: 4, wall: S('#b9bec2'), rev: S('#2b2d30'), cell: (e) => (facing(e, 8) < 7 ? 'wide' : 'solid'), win: { w: 2.6, h: 1.8, sill: 0.9 },
    copeP: S('#1f3f72'), board: () => S('#1f3f72'), awn: null, rtu: 3,
  });
  yield;
  blk('w332304490', {   // Trudo Auto Repair: block garage with overhead doors
    H: 5.2, gf: 5.2, par: 0.5, bay: 4, wall: S('#e2dcc9'), rev: S('#2b2d30'), cell: () => 'solid', copeP: S('#8d2a22'), board: () => S('#8d2a22'), awn: null,
  });
  yield;
  {
    const f = fp('w332304490');
    if (f) try { const es = X.edgesOf(F.wind(f.outer), false); for (const e of es) if (e.nx > 0.9 && e.L > 15) { const fr = e.fr; for (const u of [4, 8.5]) { F.fq(S('#c9ccce'), fr, u - 1.7, u + 1.7, 0.02, 3.6, -0.03); for (let y = 0.6; y < 3.6; y += 0.6) F.fq(S('#a7abae'), fr, u - 1.7, u + 1.7, y, y + 0.05, -0.04); } } } catch (err) { log('trudo', err); }
  }
  yield;
  blk('w613881398', { H: 7.4, gf: 3.2, fh: 3.0, bay: 3.2, par: 0.6, wallP: (e, k, f) => (f === 0 ? B('#86503d') : S('#8e9ea8')), rev: P.white, win: { w: 1.3, h: 1.4, sill: 0.85 }, lobby: { bays: 1 }, front: [1, 0], copeP: P.white });
  yield;
  blk('w1549091485', { H: 7.0, gf: 3.2, fh: 3.0, bay: 3.0, par: 0.6, wallP: (e, k, f) => (f === 0 ? B('#86503d') : S('#cdbf9f')), rev: P.white, win: { w: 1.2, h: 1.4, sill: 0.85 }, copeP: P.white });
  yield;

  // ------------------------------------------------ warehouses and houses south of Washington, east of Walnut
  blk('w284559536', { H: 12.0, gf: 4.4, fh: 3.8, bay: 4.2, par: 0.8, wall: B('#86503d'), rev: P.ls, win: { w: 2.0, h: 2.2, sill: 1.0 }, cell: (e, k) => (k % 3 === 1 ? 'solid' : 'win'), cornice: { p: B('#6b3e2e'), out: 0.25, h: 0.35, brk: 0 } });
  yield;
  blk('w284559534', { H: 12.0, gf: 4.4, fh: 3.8, bay: 4.2, par: 0.8, wall: B('#9a6248'), rev: P.ls, win: { w: 2.0, h: 2.2, sill: 1.0 } });
  yield;
  blk('w284559535', { H: 11.2, gf: 4.2, fh: 3.5, bay: 3.8, par: 0.8, wall: B('#7c4a38'), rev: P.ls, win: { w: 1.6, h: 2.0, sill: 0.9 }, cell: () => 'tall' });
  yield;
  blk('w376569021', {   // Black Dog: the old brick depot
    H: 9.8, gf: 4.6, fh: 4.2, bay: 3.6, par: 0.6, wall: B('#8c4434'), rev: P.ls, win: { w: 1.3, h: 2.4, sill: 0.9 }, cell: () => 'tall', copeP: P.ls,
    board: () => S('#1b1d20'), awn: () => S('#1b1d20'), bands: (e, f) => (f === 1 ? P.ls : null),
  });
  yield;
  house('w284559545', { wall: S('#d7d0bd'), roof: P.shingle });
  house('w620916018', { wall: S('#e6e2d8'), roof: P.shingle });
  yield;
  house('w620916019', { wall: S('#9fb0a3'), roof: P.shingleBr });
  house('w620916020', { wall: S('#e6e2d8') });
  yield;

  // ------------------------------------------------ west of Randolph: walk-ups, the school, houses and garages
  blk('w614481838', { H: 13.0, gf: 3.6, fh: 3.0, bay: 3.2, par: 0.7, wall: B('#a2563c'), rev: P.white, win: { w: 1.5, h: 1.5, sill: 0.85 }, lobby: { bays: 1 }, front: [1, 0], copeP: P.lsDk });
  blk('w332304312', { H: 5.2, gf: 5.2, par: 0.6, bay: 3.6, wall: B('#b38d68'), rev: S('#2b2d30'), win: { w: 2.2, h: 1.6, sill: 0.9 }, lobby: { bays: 1 }, front: [0, 1], copeP: S('#7c4a38') });
  yield;
  blk('w614481846', { H: 11.6, gf: 3.4, fh: 3.0, bay: 3.0, par: 0.6, wall: B('#86503d'), rev: P.white, win: { w: 1.2, h: 1.5, sill: 0.85 }, lobby: { bays: 1 }, front: [-1, 0] });
  blk('w614481844', { H: 11.8, gf: 3.4, fh: 3.0, bay: 3.0, par: 0.6, wall: B('#c6ab86'), rev: P.white, win: { w: 1.2, h: 1.5, sill: 0.85 }, lobby: { bays: 1 }, front: [-1, 0] });
  yield;
  blk('w613892709', { H: 9.6, gf: 3.2, fh: 3.0, bay: 3.0, par: 0.6, wall: B('#93412f'), rev: P.white, win: { w: 1.2, h: 1.5, sill: 0.85 }, lobby: { bays: 1 }, front: [-1, 0] });
  blk('w613892710', { H: 9.6, gf: 3.2, fh: 3.0, bay: 3.0, par: 0.6, wall: B('#b38d68'), rev: P.white, win: { w: 1.2, h: 1.5, sill: 0.85 }, lobby: { bays: 1 }, front: [-1, 0] });
  yield;
  blk('w850381883', { H: 9.8, gf: 3.2, fh: 3.0, bay: 3.0, par: 0.6, wallP: (e, k, f) => (f === 0 ? B('#7c4a38') : S('#d8cfb9')), rev: P.white, win: { w: 1.2, h: 1.4, sill: 0.85 }, lobby: { bays: 1 }, front: [0, 1] });
  blk('w850381885', { H: 10.4, gf: 3.2, fh: 3.0, bay: 3.0, par: 0.6, wall: B('#8c4434'), rev: P.white, win: { w: 1.2, h: 1.4, sill: 0.85 }, lobby: { bays: 1 }, front: [0, 1] });
  yield;
  house('w849916672', { wall: S('#cfc6b0'), roof: P.shingleBr, eave: 6.0 });
  house('w614481845', { wall: S('#e6e2d8'), roof: P.shingle, eave: 6.0 });
  yield;
  const HOUSE = [['w850381886', '#e3ded2', 0], ['w850381887', '#b9c0c4', 1], ['w850381888', '#d9cfae', 0], ['w850381889', '#8f9e8c', 1], ['w1550710808', '#e6e2d8', 0], ['w1550710810', '#c7b8a0', 1],
    ['w614481841', '#a7b3bd', 0], ['w614481843', '#e3ded2', 1], ['w614481839', '#d4c49e', 0], ['w614481840', '#b5a48e', 1], ['w614479500', '#e6e2d8', 0], ['w614479501', '#9eaab0', 1]];
  HOUSE.forEach(([id, c, k], i) => house(id, { wall: S(c), roof: i % 3 === 0 ? P.shingleBr : P.shingle, hip: i % 4 === 3, cross: !!k && i % 2 === 1, porchGable: i % 3 === 1 }));
  yield;
  for (const id of ['w614481842', 'w614481855', 'w614481854', 'w614479515', 'w614479502', 'w1550433546']) house(id, { wall: S(['#e6e2d8', '#cfc6b0', '#b9c0c4'][Math.floor(H(id.length, parseInt(id.slice(-4), 10)) * 3)]) });
  yield;

  // ---------------------------------------------------------------- shop doors still without a storefront (safety net)
  // (every door belongs to a building drawn above; nothing to do here unless one failed)

  // =================================================================================================== streets
  if (!(SKIP && SKIP.has('streets'))) try { yield* streets(); } catch (err) { log('streets', err); }
  function* streets() {
    const COMMERCIAL = new Set(['North Neil Street', 'Main Street', 'West Church Street', 'East Washington Street', 'West Washington Street', 'North Walnut Street', 'West Hill Street', 'North Market Street', 'North Randolph Street']);
    const CONC = '#bdb8ad', CONC2 = '#b3ae a3'.replace(' ', ''), BRICK = '#8b4a3a', JOINT = '#a39e94', GRATE = '#2c2d2e';
    const spotsTaken = [];
    const free = (x, z, r) => !spotsTaken.some(([a, b, rr]) => Math.hypot(a - x, b - z) < r + rr) && T.clear(x, z, r);
    const take = (x, z, r) => spotsTaken.push([x, z, r]);
    // which kerb runs: commercial streets, the side that is ours, the core blocks only
    const core = (x, z) => {
      if (!mine(x, z, 0.5)) return false;
      if (x < -1545) return z > -1225;   // Church Street west of Randolph (the church and Springer fronts)
      if (x < -1450) return z > -1225 || (z > -1335 && z < -1300);   // Church; Hill by the deck
      return z > -1440;                  // Neil, Main, Walnut, Washington, Hill east of Randolph
    };
    for (const K of T.kerbs) {
      if (SKIP && SKIP.has('kerb')) break;
      if (!COMMERCIAL.has(K.name)) continue;
      yield;
      for (let i = 0; i + 1 < K.pts.length; i += 2) {
        const A = K.pts[i], Bp = K.pts[i + 1];
        const L = Math.hypot(Bp.x - A.x, Bp.z - A.z); if (L < 1) continue;
        const n = Math.ceil(L / 3);
        for (let j = 0; j < n; j++) {
          const t0 = j / n, t1 = (j + 1) / n, tm = (t0 + t1) / 2;
          const ax = A.x + (Bp.x - A.x) * t0, az = A.z + (Bp.z - A.z) * t0, bx = A.x + (Bp.x - A.x) * t1, bz = A.z + (Bp.z - A.z) * t1;
          const mx = (ax + bx) / 2, mz = (az + bz) / 2;
          if (!core(mx, mz)) continue;
          // the walk runs from the kerb back to the building line (or 4.6 m, or a lot / path)
          let D = 0;
          for (let d = 0.3; d <= 5.6; d += 0.3) {
            const x = mx + A.nx * d, z = mz + A.nz * d;
            if (T.bldDist(x, z) < 0.05 || T.roadDist(x, z, 0, 2) < -0.2 || !mine(x, z)) break;
            D = d;
          }
          if (D < 1.2) continue;
          D = Math.min(D, 4.8);
          void tm;
          T.dstrip([ax, az], [bx, bz], A.nx, A.nz, -0.2, 1.15, BRICK);
          T.dstrip([ax, az], [bx, bz], A.nx, A.nz, 1.15, D, CONC);
          // tooled joints across the concrete every 1.5 m, and the line between brick and concrete
          T.dstrip([ax, az], [bx, bz], A.nx, A.nz, 1.15, 1.22, JOINT, 0.04);
          const segL = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / segL, tz = (bz - az) / segL;
          for (let s = 0.75; s < segL; s += 1.5) { const px = ax + tx * s, pz = az + tz * s; T.dstrip([px - tx * 0.03, pz - tz * 0.03], [px + tx * 0.03, pz + tz * 0.03], A.nx, A.nz, 1.22, D, JOINT, 0.04); }
        }
      }
    }
    yield;
    void CONC2;
    // tree grates round the map's street trees that stand in the paved band
    for (const [x, z] of T.mapTrees) {
      if (!core(x, z)) continue;
      yield;
      let K = null, best = 99;
      for (const k of T.kerbs) { if (!COMMERCIAL.has(k.name)) continue; for (let i = 0; i + 1 < k.pts.length; i += 2) { const a = k.pts[i], b = k.pts[i + 1]; const d = segDist(x, z, [a.x, a.z], [b.x, b.z]); if (d < best) { best = d; K = a; } } }
      if (!K || best > 2.6) continue;
      if ((x - K.x) * K.nx + (z - K.z) * K.nz < 0.4) {
        // a tree out in the parking lane: a kerbed square pit (the Neil Street bump-outs) instead of a grate
        const ang = Math.atan2(K.nz, K.nx);
        F.boxr(S('#b9b5ab'), x, z, 1.9, 1.9, 0, 0.16, -ang); F.boxr(S('#4a3a2c'), x, z, 1.6, 1.6, 0.16, 0.18, -ang);
        take(x, z, 1.0); continue;
      }
      const round = Math.abs(K.nx * -0.3 + K.nz * 0.95) > 0.92 && x > -1392;   // Main Street has round grates
      if (round) { const pts = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * Math.PI * 2) * 0.9, z + Math.sin(i / 12 * Math.PI * 2) * 0.9]); T.dpoly(pts, GRATE, 0.045); const in2 = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * Math.PI * 2) * 0.32, z + Math.sin(i / 12 * Math.PI * 2) * 0.32]); T.dpoly(in2, '#4a3a2c', 0.05); }
      else {
        const tx = -K.nz, tz = K.nx, h = 0.8;
        T.dq([x - tx * h - K.nx * h, z - tz * h - K.nz * h], [x + tx * h - K.nx * h, z + tz * h - K.nz * h], [x + tx * h + K.nx * h, z + tz * h + K.nz * h], [x - tx * h + K.nx * h, z - tz * h + K.nz * h], GRATE, 0.045);
        for (let k = -2; k <= 2; k++) T.dstrip([x - tx * h + K.nx * k * 0.3, z - tz * h + K.nz * k * 0.3], [x + tx * h + K.nx * k * 0.3, z + tz * h + K.nz * k * 0.3], K.nx, K.nz, -0.03, 0.03, '#45474a', 0.05);
        T.dq([x - tx * 0.3 - K.nx * 0.3, z - tz * 0.3 - K.nz * 0.3], [x + tx * 0.3 - K.nx * 0.3, z + tz * 0.3 - K.nz * 0.3], [x + tx * 0.3 + K.nx * 0.3, z + tz * 0.3 + K.nz * 0.3], [x - tx * 0.3 + K.nx * 0.3, z - tz * 0.3 + K.nz * 0.3], '#4a3a2c', 0.055);
      }
      take(x, z, 1.0);
    }
    yield;

    // ---------------------------------------------------------------- street furniture along the core walks
    // benches, bins, post-and-ring racks and planters, in the brick band, clear of trees, StreetLife's furniture,
    // doors, crossings and each other
    const nearCross = (x, z) => T.roadDist(x, z, 0, 1) < 0.2;
    let nB = 0, nR = 0, nP = 0, nBin = 0;
    for (const K of T.kerbs) {
      if (!COMMERCIAL.has(K.name) || !['North Neil Street', 'Main Street', 'West Church Street', 'East Washington Street', 'North Walnut Street'].includes(K.name)) continue;
      for (let i = 0; i + 1 < K.pts.length; i += 2) {
        const A = K.pts[i], Bp = K.pts[i + 1], L = Math.hypot(Bp.x - A.x, Bp.z - A.z);
        const tx = (Bp.x - A.x) / L, tz = (Bp.z - A.z) / L, ang = Math.atan2(tz, tx);
        for (let s = 9; s < L - 9; s += 11) {
          const x = A.x + tx * s + A.nx * 0.65, z = A.z + tz * s + A.nz * 0.65;
          if (!core(x, z) || !free(x, z, 1.4) || T.nearFurn(x, z, 1.6) || nearCross(x, z)) continue;
          if (T.bldDist(x + A.nx * 2.2, z + A.nz * 2.2) < 0.3) continue;   // walk too narrow
          // keep 8 m off the cross streets
          if (T.roadDist(x - tx * 8, z - tz * 8, 0, 1) < 0.5 || T.roadDist(x + tx * 8, z + tz * 8, 0, 1) < 0.5) { if (T.roadDist(x + A.nx * -2, z + A.nz * -2, 0, 1) >= -99) { const rA = T.roadDist(x - tx * 8, z - tz * 8, 0, 1), rB = T.roadDist(x + tx * 8, z + tz * 8, 0, 1); if (Math.min(rA, rB) < 3.5) continue; } }
          const r = H(Math.round(x), Math.round(z), 3);
          if (r < 0.3 && nR < 26) { T.ringRack(x, z, ang); T.ringRack(x + tx * 1.4, z + tz * 1.4, ang); nR += 2; take(x + tx * 0.7, z + tz * 0.7, 1.4); }
          else if (r < 0.55 && nB < 22) { T.bench(x + A.nx * 0.15, z + A.nz * 0.15, ang + Math.PI); nB++; take(x, z, 1.5); }
          else if (r < 0.72 && nP < 18) { T.planter(x, z, 0.7, 0.62); kit.shrub(x, 0.6, z, 0.8, 1.1, [1.0, 1.0, 0.85]); nP++; take(x, z, 1.0); }
          else if (nBin < 16) { T.bin(x, z); nBin++; take(x, z, 0.6); }
        }
      }
    }
    yield;

    // ---------------------------------------------------------------- sidewalk cafes (the shops StreetLife no longer dresses)
    let nCafe = 0;
    for (const id of IDS) {
      if (SKIP && SKIP.has('cafe')) break;
      for (const d of doorsOf.get(id) || []) {
        if (d.cat > 3 || !d.e) continue;
        const outdoor = (d.flags & 1) || /Space|Big Grove|Ladro|Blind Pig Brewpub|Jupiter|Collective Pour|Smith Burger|Mezza|Himalayan|Neil Street Blues|Bentley|Black Dog|Pekara|Mad Goat/.test(d.name);
        if (!outdoor) continue;
        const fr = d.e.fr;
        for (const du of [-3.4, -1.9, 1.9, 3.4]) {
          const uu = d.u + du; if (uu < 0.8 || uu > d.e.L - 0.8) continue;
          const p = fr.P(uu, 0, -1.25);
          if (!mine(p[0], p[2]) || T.roadDist(p[0], p[2], 0, 2) < 1.1 || T.bldDist(p[0], p[2]) < 0.6 || T.nearFurn(p[0], p[2], 1.2) || !free(p[0], p[2], 0.7) || nCafe > 46) continue;
          const umb = /Space|Big Grove|Ladro/.test(d.name) ? null : (H(Math.round(uu * 3), d.name.length) < 0.5 ? AWN[(d.name.length + Math.round(du)) % AWN.length] : null);
          T.cafe(p[0], p[2], Math.atan2(fr.d[2], fr.d[0]) + du * 0.2, umb, /Space/.test(d.name) ? S(du < 0 ? '#3f8f6a' : '#d0582f') : undefined);
          take(p[0], p[2], 0.8); nCafe++;
        }
        if (H(d.name.length, 77) < 0.6) { const p = fr.P(d.u + 1.6, 0, -1.9); if (mine(p[0], p[2]) && T.roadDist(p[0], p[2], 0, 2) > 0.8 && free(p[0], p[2], 0.4)) { T.aframe(p[0], p[2], Math.atan2(fr.d[2], fr.d[0])); take(p[0], p[2], 0.5); } }
      }
    }
    yield;

    // ---------------------------------------------------------------- surface lots: stalls, wheel stops, cars, pay stations
    const lots = [];
    for (const a of world.areas || []) {
      if (a[0] !== 'parking') continue;
      const f = a[1], ring = []; for (let i = 0; i < f.length; i += 2) ring.push([f[i] / 10, f[i + 1] / 10]);
      let cx = 0, cz = 0; for (const q of ring) { cx += q[0]; cz += q[1]; } cx /= ring.length; cz /= ring.length;
      if (!mine(cx, cz, 2) || ring.length < 3) continue;
      lots.push({ ring, cx, cz });
    }
    yield;
    const stallOk = (pts) => pts.every(([x, z]) => T.roadDist(x, z, 0, 1) > 4.6 && T.bldDist(x, z) > 1.5 && mine(x, z, 0.5) && !doorPts.some(([a, b]) => Math.hypot(a - x, b - z) < 6.5) && !orpFore.some(r => X.inside(r, x, z)));
    const doorPts = []; for (const ds of doorsOf.values()) for (const d of ds) doorPts.push([d.x, d.z]);
    // the map's service roads near the area, once
    const service = [];
    for (const r of world.roads || []) {
      if (r[0] !== 2) continue;
      const fl = r[2]; const hw = r[1] / 20;
      for (let i = 0; i + 3 < fl.length; i += 2) { const ax = fl[i] / 10, az = fl[i + 1] / 10, bx = fl[i + 2] / 10, bz = fl[i + 3] / 10; if (T.inBox(ax, az, 30) || T.inBox(bx, bz, 30)) service.push([ax, az, bx, bz, hw]); }
    }
    yield;
    let nStall = 0;
    for (const lot of lots) {
      if (SKIP && SKIP.has('lots')) break;
      const inLot = (x, z) => X.inside(lot.ring, x, z);
      // aisles: the map's service roads inside the lot; stalls both sides, 2.7 m pitch, 5.4 m deep
      const placed = [];
      const aisleSegs = [];
      for (const [ax, az, bx, bz, hw] of service) if (inLot(ax, az) || inLot(bx, bz) || inLot((ax + bx) / 2, (az + bz) / 2)) aisleSegs.push([ax, az, bx, bz, hw]);
      if (!aisleSegs.length) {
        // no aisle mapped: rows along the lot's long axis through its middle
        const q = X.frameOf(lot.ring), b = q.bb, W = b.z1 - b.z0;
        if (W >= 14 && b.x1 - b.x0 > 8) { const zc = (b.z0 + b.z1) / 2; const a = q.W(b.x0 + 1, zc), c = q.W(b.x1 - 1, zc); aisleSegs.push([a[0], a[1], c[0], c[1], 3.4]); }
        else if (W >= 8) { const zc = b.z0 + 1.0; const a = q.W(b.x0 + 1, zc), c = q.W(b.x1 - 1, zc); aisleSegs.push([a[0], a[1], c[0], c[1], -1.2]); }
      }
      for (const [ax, az, bx, bz, hw] of aisleSegs) {
        const L = Math.hypot(bx - ax, bz - az); if (L < 6) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;
        for (const side of [-1, 1]) {
          const o0 = Math.abs(hw) + 0.15, o1 = o0 + 5.4;
          for (let s = 1.6; s < L - 1.4; s += 2.7) {
            const cx = ax + tx * s + nx * side * (o0 + o1) / 2, cz = az + tz * s + nz * side * (o0 + o1) / 2;
            const c4 = [[-1.3, o0], [1.3, o0], [1.3, o1], [-1.3, o1]].map(([u, o]) => [ax + tx * (s + u) + nx * side * o, az + tz * (s + u) + nz * side * o]);
            if (!c4.every(([x, z]) => inLot(x, z) || T.roadDist(x, z, 2, 2) < 6) || !stallOk(c4) || !c4.every(([x, z]) => X.inside(lot.ring, x, z))) continue;
            if (placed.some(([x, z]) => Math.hypot(x - cx, z - cz) < 2.5) || T.mapTrees.some(([x, z]) => Math.hypot(x - cx, z - cz) < 2.2)) continue;
            if (T.roadDist(cx, cz, 2, 2) < 0 && Math.abs(hw) > 0) { /* overlapping another aisle */ continue; }
            placed.push([cx, cz]); nStall++;
            // stripes on both sides, a wheel stop at the head, a car on most
            for (const u of [-1.35, 1.35]) { const p0 = [ax + tx * (s + u) + nx * side * (o0 + 0.3), az + tz * (s + u) + nz * side * (o0 + 0.3)], p1 = [ax + tx * (s + u) + nx * side * o1, az + tz * (s + u) + nz * side * o1]; T.dstrip(p0, p1, tx, tz, -0.05, 0.05, '#e9e7e0', 0.045); }
            const ws = [ax + tx * s + nx * side * (o1 - 0.6), az + tz * s + nz * side * (o1 - 0.6)];
            T.wheelStop(ws[0], ws[1], Math.atan2(tz, tx));
            if (H(Math.round(cx * 7), Math.round(cz * 3), 5) < 0.27) carSpots.push({ x: cx - nx * side * 0.25, y: 0, z: cz - nz * side * 0.25, ang: Math.atan2(nz * side, nx * side) });
          }
        }
        yield;
      }
      // a pay station by the lot mouth (the stall nearest a street)
      if (placed.length > 8) {
        let best = null, bd = 99; for (const [x, z] of placed) { const d = T.roadDist(x, z, 0, 1); if (d < bd) { bd = d; best = [x, z]; } }
        if (best) {
          for (let t = 0; t < 12; t++) {
            const a = t / 12 * Math.PI * 2, x = best[0] + Math.cos(a) * 3.6, z = best[1] + Math.sin(a) * 3.6;
            if (inLot(x, z) || T.roadDist(x, z, 0, 2) < 0.6 || T.bldDist(x, z) < 0.5 || !free(x, z, 0.6) || placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 2.6)) continue;
            T.payStation(x, z, a); T.sign(x + Math.cos(a + 1.5) * 0.9, z + Math.sin(a + 1.5) * 0.9, a, '#1d3f72'); take(x, z, 1); break;
          }
        }
      }
      yield;
    }

    // ---------------------------------------------------------------- the Neil Street lot frontage: black iron fence and hedge
    {
      const fx = -1381.6, z0 = -1373, z1 = -1268;
      for (let z = z0; z < z1 - 0.1; z += 6) {
        const a = [fx, z], b = [fx, Math.min(z1, z + 6)];
        if (T.roadDist(fx, (a[1] + b[1]) / 2, 0, 2) < 0.3 || T.roadDist(fx + 4, (a[1] + b[1]) / 2, 2, 2) < 0) continue;   // lot entrances
        if (T.bldDist(fx, z) < 0.5) continue;
        T.fence(a, b, 1.15);
        for (let s = 0.8; s < 6; s += 1.6) kit.shrub(fx - 0.9, 0, a[1] + s, 0.95, 1.3, [0.82, 0.92, 0.8]);
      }
    }
    yield;

    // ---------------------------------------------------------------- the Downtown Plaza between Neil and One Main
    {
      const bx0 = -1386, bx1 = -1330, bz0 = -1268, bz1 = -1206;
      const cells = [];
      for (let x = bx0; x < bx1; x += 2) for (let z = bz0; z < bz1; z += 2) {
        const cx = x + 1, cz = z + 1;
        if (!mine(cx, cz, 0.5) || T.bldDist(cx, cz) < 0.2 || T.roadDist(cx, cz, 0, 2) < 0.3 || lots.some(l => X.inside(l.ring, cx, cz))) continue;
        if (T.roadDist(cx, cz, 0, 1) < 3.0) continue;   // leave the street walks to the kerb strips
        cells.push([x, z]);
      }
      for (const [x, z] of cells) T.dq([x, z], [x + 2, z], [x + 2, z + 2], [x, z + 2], ((x / 2 + z / 2) & 1) ? '#c9c3b6' : '#c2bcae', 0.03);
      // steel pergola posts in a row, planters with grasses, benches and trees
      const ok = (x, z, r) => cells.some(([cx, cz]) => x >= cx && x < cx + 2 && z >= cz && z < cz + 2) && T.bldDist(x, z) > r && free(x, z, r);
      const posts = [];
      for (let k = 0; k < 7; k++) { const x = -1376 + k * 0.0, z = -1258 + k * 4.2; if (ok(x, z, 0.5)) posts.push([x, z]); }
      for (const [x, z] of posts) { F.boxr(S('#3c4044'), x, z, 0.3, 0.3, 0, 5.2); kit.collideBox(x, z, 0.32, 0.32, 0, 5); take(x, z, 0.6); }
      if (posts.length > 1) { const a = posts[0], b = posts[posts.length - 1]; F.beam(S('#3c4044'), [a[0], 5.15, a[1]], [b[0], 5.15, b[1]], 0.25, 0.3); for (const [x, z] of posts) F.beam(S('#3c4044'), [x - 1.8, 5.0, z], [x + 1.8, 5.0, z], 0.12, 0.18); }
      let nt = 0;
      for (const [x, z] of [[-1366, -1250], [-1362, -1236], [-1368, -1222], [-1355, -1244], [-1350, -1228]]) if (ok(x, z, 2.5) && nt < 5) { kit.tree(x, 0, z, 9 + nt % 3, nt % 2 ? 'locust' : 'maple'); T.dpoly(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i / 10 * Math.PI * 2) * 1.6, z + Math.sin(i / 10 * Math.PI * 2) * 1.6]), '#4a3a2c', 0.04); F.cyl(S('#a9a39a'), 1.75, 1.75, 0.45, x, 0, z, 12); kit.collideCircle(x, z, 1.75, 0.45); take(x, z, 2); nt++; }
      for (const [x, z, a] of [[-1372, -1246, Math.PI / 2], [-1372, -1232, Math.PI / 2], [-1360, -1214, 0], [-1347, -1236, Math.PI / 2]]) if (ok(x, z, 1.2)) { T.bench(x, z, a); take(x, z, 1.4); }
      for (const [x, z] of [[-1366, -1268], [-1379, -1216], [-1356, -1258]]) if (ok(x, z, 1.2)) { T.boxPlanter(x, z, 2.4, 1.2, 0, 0.6); for (const s of [-0.7, 0, 0.7]) kit.shrub(x + s, 0.6, z, 0.7, 0.8, [1.08, 1.05, 0.8]); take(x, z, 1.6); }
    }
    yield;

    // ---------------------------------------------------------------- dumpsters by the alley backs of the commercial blocks
    let nD = 0;
    for (const id of ['r18243721', 'w613881371', 'w613881369', 'w613881367', 'w1548485439', 'w613809518', 'w613881397', 'w284559540', 'w284559538', 'w614479526', 'w911416467', 'w284559548', 'w144003021']) {
      const f = fp(id); if (!f) continue;
      const es = X.edgesOf(F.wind(f.outer), false);
      for (const e of es) {
        if (e.L < 6 || nD > 14) continue;
        const p = e.fr.P(e.L * 0.3, 0, -1.0);
        if (!mine(p[0], p[2]) || T.roadDist(p[0], p[2], 0, 1) < 6 || T.roadDist(p[0] + e.nx * 2, p[2] + e.nz * 2, 2, 2) > 1.5 || T.roadDist(p[0], p[2], 2, 2) < 0.2 || !free(p[0], p[2], 1.5) || T.bldDist(p[0], p[2]) < 0.4) continue;
        T.dumpster(p[0], p[2], Math.atan2(e.fr.d[2], e.fr.d[0]), H(nD, 3) < 0.5 ? '#2f4f3a' : '#2b4a6e'); take(p[0], p[2], 1.6); nD++; break;
      }
    }
    T.stats = { nB, nR, nP, nBin, nCafe, nStall, nD, lots: lots.length };
  }

  // =================================================================================================== output
  const emis = X.finishEmis();
  yield;
  const rockBk = F.BK.rock; delete F.BK.rock;
  const group = yield* F.finishSteps();
  yield;
  {
    const gs = rockBk.g.slice();
    for (const [c, T2] of rockBk.t) { if (!T2.length) continue; const g = new kit.THREE.BufferGeometry(); g.setAttribute("position", new kit.THREE.Float32BufferAttribute(T2, 3)); g.computeVertexNormals(); kit.tint(g, c); gs.push(g); }
    if (gs.length) group.add(kit.merge(gs, kit.material({ color: '#ffffff', kind: 7, rough: 0.9, vertexColors: true })));
  }
  yield;
  group.name = 'downtown-north';
  if (emis) group.add(emis);
  const dec = T.finishDecals(); if (dec) group.add(dec);
  yield;
  const cars = parkedCars(kit, carSpots.concat(deckCars), { seed: 1205 });
  if (cars) group.add(cars.mesh);
  group.userData.stats = T.stats;
  return { object: group, update: emis ? emis.userData.night : undefined };
}
