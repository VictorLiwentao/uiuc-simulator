// Illini Union Bookstore (809 S Wright St, Wright Street at Daniel Street): the hero interior.
// The exterior is bookstore() in src/landmarks/armory-wright.js (a brick retail block with a two-storey glass corner
// entrance at Wright and Daniel). No floor plans were to hand, so this is the store as students know it, with the
// rest invented to be believable and fun: three levels joined by two flights of stairs and a lift.
//  - Street level: the glass corner atrium (Wright door, Daniel door), Illini gear on round racks and tee tables,
//    the wall of mugs, hats, the foam finger "#1 Fan Zone", checkout by the second Wright Street door, the Tech Zone.
//  - Upper level: general books, a reading nook at the windows, The Bookmark Cafe over the atrium, Grad Central
//    (caps, gowns and the photo backdrop).
//  - Lower level: textbooks shelved by course (twelve real rubrics), school supplies, blue books, textbook buyback.
// Local frame: door 0 (Wright Street, at the corner) at the origin, +z west into the store, +x south toward Daniel
// Street, so the store runs off to the right (-x, north) as you walk in.
//
// Things to do (spots): iub-price-<n> (check a textbook price; all twelve = "Sticker Shock"), iub-buyback (the offer
// shrinks every time you ask), iub-grad-photo (cap, flash, and you keep the cap on until you leave), iub-tee-bin
// (ten mystery tees to collect), iub-lost-book + the MATH 241 shelf (a misplaced book hides on another floor; carry
// it back down), iub-spinner (postcard rack), iub-foam (I-L-L / I-N-I), iub-cafe (order), iub-bluebook, iub-tower
// (the Leaning Tower of Textbooks: add books until it falls), iub-hats (try on a cap), iub-squirrel (hug the plush
// squirrel), iub-self (self-checkout), iub-picks (staff picks), iub-pickup (online orders), iub-lostfound, the lift
// (iub-lift-*). Flags: iub-prices, iub-tees (bit masks), iub-hunt (count), iub-tower (best height), iub-tower10,
// iub-grad, iub-buyback, iub-spin, iub-foam, iub-cafe, iub-hats, iub-squirrel, iub-picks, iub-pickup, iub-lostfound,
// iub-bluebook. The lower level is below street level, so the camera rig is wrapped while you are down there (the
// same fix as siebel-cs.js; removed again on exit).
import * as THREE from 'three';

export const meta = {
  id: 'union-bookstore', name: 'Illini Union Bookstore', osm: 'w138183450',
  doors: [
    { at: [-156.5, -86.7], n: [1, 0], half: 1.4, label: 'Enter the Illini Union Bookstore' },                                   // Wright Street, in the glass corner (main)
    { at: [-159.8, -83.2], n: [0, 1], half: 1.3, label: 'Enter the Illini Union Bookstore (Daniel Street)', local: [1.9, 3.36, -Math.PI / 2] },
    { at: [-156.7, -104.4], n: [1, 0], half: 1.2, label: 'Enter the Illini Union Bookstore (Wright Street checkout)', local: [-17.7, 1.3, 0] },
  ],
};

const OR = '#ff5f05', BL = '#13294b', CREAM = '#f4ead8', DK = '#2b2d30';
const XN = -32, XS = 3.2, ZW = 26, LL = -4.2, UL = 4.2, TOP = 8.1;
const AX = -5, AZ = 8;                                                          // the atrium: x AX..XS, z 0..AZ, open to the upper ceiling
const SX0 = -17.5, SX1 = -10, DZ0 = 20.8, DZ1 = 23.2, UZ0 = 23.4, UZ1 = 25.8;   // the two stair flights (down, up), side by side
const LX0 = -6.6, LX1 = -4.2, LZ = 23.8, LXC = (LX0 + LX1) / 2;                 // the lift

const COURSES = [
  ['CS 124', '#2f6fb0', 'Intro to Computer Science I', 'The textbook is free online! The clicker, lab kit and "optional" access code come to $127.49.'],
  ['CS 225', '#1d3f7a', 'Data Structures', '$214.99 new. Used: $209.99, with someone\'s tears dried onto the AVL tree chapter.'],
  ['ECE 110', '#c9a227', 'Introduction to Electronics', '$98.00 for the book and $64.50 for the lab kit. Resistors sold separately. Resistance is futile.'],
  ['ECE 120', '#7a4fa0', 'Introduction to Computing', '$156.75. It is last year\'s book with the chapters in a different order.'],
  ['MATH 241', '#b23a2e', 'Calculus III', '$289.75 for the 9th edition. The 8th edition is $6 and differs by one comma.'],
  ['MATH 231', '#d9772b', 'Calculus II', '$279.00. The series of payments converges to your whole bank balance.'],
  ['RHET 105', '#3d7d3a', 'Writing and Research', '$74.25. You may cite this price as a primary source of distress.'],
  ['CHEM 102', '#1f8a8a', 'General Chemistry I', '$312.10 with the access code. The code expires the moment you scratch it.'],
  ['PHYS 211', '#4a505c', 'University Physics: Mechanics', '$268.40. Neglecting air resistance, your wallet falls at 9.8 m/s².'],
  ['ECON 102', '#8a5a2b', 'Microeconomic Principles', '$245.00. Chapter 3 explains exactly why they can charge this.'],
  ['STAT 100', '#b0487a', 'Statistics', '$133.33. There is a 95% chance you will open it twice.'],
  ['PSYC 100', '#5b7fbf', 'Introduction to Psychology', '$199.99. Chapter 7 explains why that feels cheaper than $200.'],
];
const TEES = [
  ['I-L-L (your friend has the I-N-I one)', OR], ['I survived the CS 225 machine problems', BL], ['Corn: it is what is for dinner', '#e7c63a'],
  ['Ask me about my 8 a.m. across the Quad', OR], ['Quad Squirrel Appreciation Society', '#8a5a2b'], ['My other shirt is also orange', OR],
  ['Certified Green Street food critic', '#2e9e5b'], ['I crossed the Quad in February and lived', '#9cc4e4'], ['The bus tracker said two minutes', BL],
  ['Altgeld Chimes fan club', '#7a4fa0'],
];
const CARDS = ['Greetings from the Main Quad (squirrel not to scale)', 'Alma Mater says hi, arms wide open', 'The Morrow Plots: please do not shade the corn',
  'Wish you were here, in line at the bookstore', 'Altgeld Hall at noon, bells included', 'South Farms: the breeze says welcome home',
  'Foellinger steps at 3 a.m., finals week', 'Champaign-Urbana: two cities, one bus pass'];
const OFFERS = [
  ['Textbook buyback', 'You paid $289.75 in August? For this copy we can offer... $4.50.'],
  ['Textbook buyback', 'Hmm. Highlighting on page 12. That brings it to $3.25.'],
  ['Textbook buyback', 'Oh no. A new edition came out this morning. Seventy-five cents.'],
  ['Final offer', 'One acorn, a free bookmark, and our sincere thanks.'],
];
// where the misplaced MATH 241 book turns up: [x, y (book), z, floor level, where]
const LOST = [
  [-3.2, UL + 0.8, 13.5, UL, 'on a table at The Bookmark Cafe'],
  [-1.45, 0.85, 11.3, 0, 'in the foam finger display'],
  [-24.5, UL + 0.86, 19.6, UL, 'under a pile of graduation caps'],
  [0.9, 0.82, 20.8, 0, 'between the laptops in the Tech Zone'],
  [-12, UL + 0.5, 1.25, UL, 'on a sofa in the reading nook'],
];

let camPatch = null, camExit = false;   // the camera fix below street level (same approach as siebel-cs.js)

export function build(ik, ctx) {
  const flags = ctx.flags || {};
  ik.ambient = { sky: '#fff5e8', ground: '#8f8474', k: 0.82, env: 0.65 };
  ik.keyK = 0.3;
  const _c = new Map(), C = (h) => { let c = _c.get(h); if (!c) _c.set(h, c = new THREE.Color(h)); return c; };
  let seed = 4242; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const WIN = { preset: 'window', color: '#b4c2d0' };      // daylight glazing, toned down so big storefronts do not wash out
  const wallX = (z, xa, xb, y0, y1, ops = [], o = {}) => ik.wall(o.m || 'plaster', xa, z, xb, z, y0, y1, { thick: 0.2, window: WIN, ...o, openings: ops.map(([a, b, p, q]) => ({ at: a - xa, w: b - a, y0: p, y1: q })) });
  const wallZ = (x, za, zb, y0, y1, ops = [], o = {}) => ik.wall(o.m || 'plaster', x, za, x, zb, y0, y1, { thick: 0.2, window: WIN, ...o, openings: ops.map(([a, b, p, q]) => ({ at: a - za, w: b - a, y0: p, y1: q })) });
  const WG = '#efe7d8', WU = '#e8e4dc', WL = '#e3e6e9';     // wall colours: street, upper, lower

  // ================================================================================== shell
  // street level: a slab with the hole for the stair down; its underside is the lower level's ceiling
  for (const [a, b, c, d] of [[XN, 0, XS, DZ0], [XN, DZ0, SX0, ZW], [SX1, DZ0, XS, ZW], [SX0, DZ1, SX1, ZW]]) {
    ik.floor('oak', a, b, c, d, 0, { thick: 0.3, under: 'ceiling', skip: 'b' });
    ik.ceilZone([[a, b], [c, b], [c, d], [a, d]], -0.3);
  }
  ik.box('terrazzo', AX, 0, 0.05, XS, 0.008, AZ, { skip: 'b' });                    // the atrium's stone floor
  // upper level: round the atrium and the stair up
  for (const [a, b, c, d] of [[XN, 0, AX, AZ], [XN, AZ, XS, UZ0], [XN, UZ0, SX0, ZW], [SX1, UZ0, XS, ZW]])
    ik.floor('carpet', a, b, c, d, UL, { thick: 0.3, under: 'ceiling', color: '#5a6c8a', skip: 'b' });
  ik.floor('carpet', XN, 0, XS, ZW, LL, { color: '#8a94a3' });
  ik.ceiling('ceiling', XN, -0.2, XS + 0.2, ZW, TOP);

  // outer walls
  wallZ(XN - 0.1, 0, ZW, LL, 0, [], { color: WL }); wallZ(XN - 0.1, 0, ZW, 0, UL, [], { color: WG }); wallZ(XN - 0.1, 0, ZW, UL, TOP, [], { color: WU });
  wallX(ZW + 0.1, XN, XS, LL, 0, [], { color: WL }); wallX(ZW + 0.1, XN, XS, 0, UL, [], { color: WG }); wallX(ZW + 0.1, XN, XS, UL, TOP, [], { color: WU });
  wallX(-0.125, XN, XS + 0.25, LL, 0, [], { color: WL, thick: 0.25 }); wallZ(XS + 0.125, -0.25, ZW, LL, 0, [], { color: WL, thick: 0.25 });
  // Wright Street front: storefront windows by bay, the second door, then the glass corner
  wallX(-0.125, XN, -2.6, 0, UL, [[-31.2, -27.4, 0.5, 3.5], [-25.9, -21.5, 0.5, 3.5], [-18.7, -16.7, 0, 2.5], [-13.8, -9.4, 0.5, 3.5], [-7.8, -3.4, 0.5, 3.5]], { color: WG, thick: 0.25 });
  wallX(-0.125, XN, -2.6, UL, TOP, [-29.7, -23.7, -17.7, -11.6, -5.6].flatMap(c => [[c - 2.15, c - 0.45, UL + 0.9, UL + 3.3], [c + 0.45, c + 2.15, UL + 0.9, UL + 3.3]]), { color: WU, thick: 0.25 });
  // Daniel Street front past the corner
  wallZ(XS + 0.125, 6.3, ZW, 0, UL, [[7.2, 11.4, 0.5, 3.5], [13.2, 17.4, 0.5, 3.5], [19.2, 23.0, 0.5, 3.5]], { color: WG, thick: 0.25 });
  wallZ(XS + 0.125, 6.3, ZW, UL, TOP, [9.3, 15.3, 21.0].flatMap(c => [[c - 2.0, c - 0.35, UL + 0.9, UL + 3.3], [c + 0.35, c + 2.0, UL + 0.9, UL + 3.3]]), { color: WU, thick: 0.25 });
  for (const [a, b] of [[-31.2, -27.4], [-25.9, -21.5], [-13.8, -9.4], [-7.8, -3.4]]) {
    for (let k = 1; k < 4; k++) { const x = a + (b - a) * k / 4; ik.box('metal', x - 0.03, 0.5, -0.19, x + 0.03, 3.5, -0.06, { color: DK }); }
    ik.box('metal', a, 2.55, -0.19, b, 2.62, -0.06, { color: DK });
  }
  for (const [a, b] of [[7.2, 11.4], [13.2, 17.4], [19.2, 23.0]]) {
    for (let k = 1; k < 4; k++) { const z = a + (b - a) * k / 4; ik.box('metal', XS + 0.06, 0.5, z - 0.03, XS + 0.19, 3.5, z + 0.03, { color: DK }); }
    ik.box('metal', XS + 0.06, 2.55, a, XS + 0.19, 2.62, b, { color: DK });
  }
  // the two-storey glass corner: M(u, v) maps metres along the wall and metres outward to local (x, z)
  const glassBay = (M, u0, u1, d0, d1) => {
    const B = (m, a, y0, va, b, y1, vb, color) => { const p = M(a, va), q = M(b, vb); ik.box(m, p[0], y0, p[1], q[0], y1, q[1], { color }); };
    B('plaster', u0 - 0.3, 0, 0, u0, TOP, 0.25, WG); B('plaster', u1, 0, 0, u1 + 0.3, TOP, 0.25, WG);
    B(WIN, u0, 0.15, 0.1, d0 - 0.08, 2.55, 0.14); B(WIN, d1 + 0.08, 0.15, 0.1, u1, 2.55, 0.14); B(WIN, u0, 2.75, 0.1, u1, 7.7, 0.14);
    B('metal', u0, 0, 0, d0 - 0.08, 0.15, 0.25, DK); B('metal', d1 + 0.08, 0, 0, u1, 0.15, 0.25, DK); B('metal', u0, 2.55, 0, u1, 2.75, 0.25, DK);
    B('plaster', u0, 7.7, 0, u1, TOP, 0.25, WG);
    const n = Math.round((u1 - u0) / 1.3);
    for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n, overDoor = u > d0 - 0.2 && u < d1 + 0.2; B('metal', u - 0.04, overDoor ? 2.75 : 0.15, 0.02, u + 0.04, 7.7, 0.2, DK); }
    B('metal', u0, 5.16, 0.02, u1, 5.24, 0.2, DK);
    const S = (a, b, y0, y1, cam) => { const p = M(a, -0.05), q = M(b, 0.3); ik.solid([[p[0], p[1]], [q[0], p[1]], [q[0], q[1]], [p[0], q[1]]], y0, y1, cam); };
    S(u0 - 0.3, d0, 0, TOP); S(d1, u1 + 0.3, 0, TOP); S(d0, d1, 2.6, TOP, true);
  };
  glassBay((u, v) => [u, -v], -2.3, 3.0, -1.25, 1.25);
  glassBay((u, v) => [XS + v, u], 0.3, 6.0, 2.36, 4.36);
  ik.entrance({ x: 0, w: 2.5, h: 2.5 });                                           // door 0: Wright Street at the corner
  ik.entrance({ x: -17.7, w: 2.0, h: 2.5 }); ik.exits[ik.exits.length - 1].door = 2;   // door 2: Wright Street by the checkout
  { // door 1: Daniel Street, in the side of the corner
    const z = 3.36, w = 2.0, h = 2.5;
    ik.box('metal', XS - 0.03, 0, z - w / 2 - 0.08, XS + 0.25, h + 0.1, z - w / 2, { color: DK });
    ik.box('metal', XS - 0.03, 0, z + w / 2, XS + 0.25, h + 0.1, z + w / 2 + 0.08, { color: DK });
    for (const sd of [-1, 1]) ik.box('glass', XS + 0.27, 0.02, z + sd * (w / 2 - 0.03) - 0.02, XS + 0.8, h - 0.04, z + sd * (w / 2 - 0.03) + 0.02);
    ik.box('window', XS + 0.84, 0, z - w / 2 - 0.2, XS + 0.87, h + 0.2, z + w / 2 + 0.2);
    ik.box('concrete', XS, -0.05, z - w / 2 - 0.2, XS + 0.85, 0, z + w / 2 + 0.2, { color: '#8d8a84' });
    ik.box('matte', XS - 1.1, 0, z - w / 2 + 0.05, XS - 0.02, 0.014, z + w / 2 - 0.05, { color: '#2a2b2e' });
    ik.floorZone([[XS - 0.1, z - w / 2], [XS + 0.85, z - w / 2], [XS + 0.85, z + w / 2], [XS - 0.1, z + w / 2]], 0);
    ik.solidBox(XS + 0.7, z - w / 2 - 0.5, XS + 1.45, z + w / 2 + 0.5, 0, 3);
    ik.exit(XS + 0.35, z, { r: 1.0, door: 1 });
  }
  // the upper level's edge round the atrium
  ik.railing(AX, 0.05, AX, AZ, UL); ik.railing(AX, AZ, XS, AZ, UL);

  // ---- stairs: up along the west wall, down beside it
  ik.stairs(SX0, UZ0, SX1, UZ1, 0, UL, '-x', { rail: false, mat: 'terrazzo' });
  ik.stairs(SX0, DZ0, SX1, DZ1, LL, 0, '-x', { rail: false, mat: 'terrazzo' });
  wallX(23.3, SX0, SX1, LL, UL + 1.1, [], { color: WG });                           // between the flights (a parapet upstairs)
  wallX(DZ0 - 0.1, SX0, SX1, LL, -0.3, [], { color: WL });                          // the down flight's side, lower level
  wallZ(SX0 - 0.1, DZ0 - 0.2, 23.3, LL, -0.3, [], { color: WL });                   // behind the top of the down flight
  wallZ(SX1 - 0.1, 23.3, ZW, LL, -0.3, [], { color: WL }); ik.solidBox(SX0, 23.3, SX1, ZW, LL, -0.3);   // closed space under the up flight
  wallZ(SX0 + 0.1, UZ0, ZW, 0, UL - 0.3, [], { color: WG });                        // behind the top of the up flight, street level
  ik.railing(SX0, DZ0 - 0.1, SX1, DZ0 - 0.1, 0); ik.railing(SX1, DZ0 - 0.1, SX1, DZ1, 0);
  ik.railing(SX1, UZ0, SX1, UZ1, UL);
  for (const [x, y, z, ry, s] of [[SX1 + 0.3, 2.9, 24.6, Math.PI / 2, '↑  Books · Cafe · Graduation'], [SX0 - 0.3, 2.9, 22, -Math.PI / 2, '↓  Textbooks · Supplies · Buyback'],
    [SX1 + 0.3, LL + 2.9, 22, Math.PI / 2, '↑  Street level: Illini gear'], [SX0 - 0.3, UL + 2.9, 24.6, -Math.PI / 2, '↓  Street level: Illini gear']])
    ik.text(s, x, y, z, { w: 2.3, h: 0.42, ry, bg: BL, fg: '#ffffff', px: 128 });

  // ---- the lift
  ik.box('plaster', LX0, LL, LZ, LX1, TOP, ZW, { color: '#d3d6da', collide: true });
  [LL, 0, UL].forEach((y, i) => {
    ik.box('steel', LX0 + 0.3, y, LZ - 0.04, LX1 - 0.3, y + 2.25, LZ, { color: '#b9bec4' });
    ik.box('metal', LXC - 0.012, y, LZ - 0.05, LXC + 0.012, y + 2.25, LZ - 0.04, { color: DK });
    ik.box('metal', LX0 + 0.2, y + 2.25, LZ - 0.06, LX1 - 0.2, y + 2.4, LZ, { color: DK });
    ik.box('glow', LXC - 0.2, y + 2.28, LZ - 0.07, LXC + 0.2, y + 2.37, LZ - 0.06, { color: new THREE.Color(OR).multiplyScalar(2.2) });
    ik.text(['LL', '1', '2'][i], LX1 - 0.12, y + 1.3, LZ - 0.02, { w: 0.2, h: 0.2, ry: Math.PI, bg: '#1b1c1f', fg: '#ffb347', px: 64, glow: 1.4 });
    ik.text('LIFT', LXC, y + 2.62, LZ - 0.02, { w: 0.9, h: 0.26, ry: Math.PI, bg: BL, px: 64 });
  });
  const LV = [[LL, 'Lower Level', 'Textbooks, school supplies and buyback'], [0, 'Street Level', 'Illini gear, gifts, checkout and the Tech Zone'], [UL, 'Upper Level', 'Books, The Bookmark Cafe and Grad Central']];
  let riding = false;
  const ride = async (game, I, to) => {
    if (riding) return; riding = true;
    try {
      await I.fadeTo(1);
      const it = I.inside && I.inside.it;
      if (it) { const [X, Z] = it.T([LXC, LZ - 1.2]), P = game.player; P.pos.set(X, LV[to][0], Z); P.vy = 0; it.coll.cur = LV[to][0]; game.hud.toast('Ding! ' + LV[to][1], LV[to][2], 2800); }
      await I.fadeTo(0);
    } finally { riding = false; }
  };
  LV.forEach(([y], i) => [0, 1, 2].filter(k => k !== i).forEach((k, j) =>
    ik.spot('iub-lift-' + i + k, LXC + (j ? -0.8 : 0.8), LZ - 0.9, `Lift ${k > i ? 'up' : 'down'} to the ${LV[k][1].toLowerCase()}`, (g, s, I) => ride(g, I, k), { r: 0.95, y })));

  // ---- lights (the first three matter most: Low quality only gets those)
  ik.light(-1, 3.5, 4.5, { k: 7, dist: 18 }); ik.light(-16, 3.4, 10, { k: 7, dist: 20 }); ik.light(-15, LL + 3.3, 10, { k: 4.5, dist: 22 });
  ik.light(-1, UL + 3.3, 15, { k: 6, dist: 18, color: '#ffe2bd' }); ik.light(-20, UL + 3.3, 9, { k: 6, dist: 20 }); ik.light(-1, LL + 3.3, 12, { k: 4, dist: 18 });
  ik.light(-26, 3.4, 17, { k: 6, dist: 18 }); ik.light(-26, UL + 3.3, 21, { k: 6, dist: 16 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const x = -29 + i * 5.7, z = 3.5 + j * 6.2;
    if (x > SX0 - 1 && x < SX1 + 1 && z > 20) continue;
    if (!(x > LX0 - 0.5 && z > LZ - 0.5)) ik.lightPanel(x, -0.305, z, 1.2, 0.6);
    if (!(x > AX && z < AZ)) ik.lightPanel(x, 3.895, z, 1.2, 0.6);
    ik.lightPanel(x, TOP - 0.005, z, 1.2, 0.6, { k: 2.6 });
  }

  // ================================================================================== fixtures
  // a bookcase (shoppers on its +z side before ry); o.runs: several copies of each title side by side (textbooks)
  const bookcase = (x, z, w, ry, o = {}) => {
    const y = o.y || 0, h = o.h || 2.0, d = 0.42, n = o.levels || 4, pal = o.pal, wmin = o.wmin || 0.04, wvar = o.wvar || 0.04;
    const c = Math.cos(ry), s = Math.sin(ry), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const fr = C(o.frame || '#6b4a2f');
    let [px, pz] = L(0, -d / 2 + 0.015); ik.boxC('wood', px, y, pz, w, h, 0.03, { ry, color: fr });
    for (const sd of [-1, 1]) { [px, pz] = L(sd * (w / 2 - 0.015), 0); ik.boxC('wood', px, y, pz, 0.03, h, d, { ry, color: fr }); }
    ik.boxC('wood', x, y + h - 0.03, z, w, 0.03, d, { ry, color: fr });
    for (let i = 0; i < n; i++) {
      const sy = y + 0.1 + (h - 0.14) * i / n, top = (h - 0.14) / n - 0.07;
      ik.boxC('wood', x, sy - 0.025, z, w - 0.04, 0.025, d - 0.02, { ry, color: fr });
      let u = -w / 2 + 0.05;
      while (u < w / 2 - 0.1) {
        const run = o.runs ? 3 + Math.floor(rnd() * 6) : 1, col = C(pal[Math.floor(rnd() * pal.length)]), pw = wmin + rnd() * wvar, ph = top * (0.72 + rnd() * 0.26);
        for (let k = 0; k < run && u + pw < w / 2 - 0.04; k++) { [px, pz] = L(u + pw / 2, 0.03); ik.boxC('plastic', px, sy, pz, pw - 0.006, ph, d * 0.72, { ry, color: col, skip: 'bs' }); u += pw; }
        u += o.runs ? 0.03 : 0.002;
        if (rnd() < 0.08) u += 0.12;
      }
    }
    ik.solid([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)), y, y + h);
  };
  // a round rack of shirts
  const rack = (x, z, cols, n = 14) => {
    ik.cyl('chrome', x, 0, z, 0.03, 0.03, 1.5, { seg: 8 }); ik.cyl('chrome', x, 0, z, 0.3, 0.32, 0.03, { seg: 14 });
    ik.geo('chrome', new THREE.TorusGeometry(0.62, 0.015, 5, 22), x, 1.45, z, { rx: Math.PI / 2 });
    for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2; ik.tube('chrome', [x - Math.cos(a) * 0.62, 1.45, z - Math.sin(a) * 0.62], [x + Math.cos(a) * 0.62, 1.45, z + Math.sin(a) * 0.62], 0.012, 5); }
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, px = x + Math.cos(a) * 0.62, pz = z + Math.sin(a) * 0.62, col = C(cols[(i * 5 + Math.floor(rnd() * 2)) % cols.length]);
      ik.boxC('matte', px, 0.74, pz, 0.5, 0.56, 0.035, { ry: -a, color: col }); ik.boxC('matte', px, 1.22, pz, 0.76, 0.2, 0.035, { ry: -a, color: col });
    }
    ik.solidCircle(x, z, 0.8, 0, 1.5);
  };
  // a table of folded tees
  const teeTable = (x, z, ry, cols) => {
    ik.table(x, z, 1.9, 1.0, { ry, h: 0.8, top: 'wood', topColor: '#d9c7a6', legColor: DK });
    const c = Math.cos(ry), s = Math.sin(ry);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const n = 3 + ((i * 3 + j * 5) % 4), col = C(cols[(i + j * 2) % cols.length]), lx = -0.69 + i * 0.46, lz = -0.25 + j * 0.5, px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      for (let k = 0; k < n; k++) ik.boxC('matte', px, 0.8 + k * 0.045, pz, 0.36, 0.04, 0.3, { ry, color: col });
    }
  };
  const sign = (s, x, y, z, w, h, ry, o = {}) => ik.text(s, x, y, z, { w, h, ry, bg: BL, fg: '#ffffff', px: 128, ...o });

  // ================================================================================== street level: Illini gear and gifts
  const NV = '#1d3f7a', GEAR = [[OR, NV, OR, '#f4f1ea'], [NV, OR, NV, '#9aa0a8'], [OR, '#f4f1ea', NV, OR], ['#9aa0a8', NV, OR, OR]];
  [-8, -12.5, -17, -21.5, -26].forEach((x, i) => [6.5, 11.5, 16.5].forEach((z, j) => {
    if (i === 2 && j === 0) return;                                                 // open floor inside the second Wright Street door
    if ((i + j) % 3 === 2) teeTable(x, z, (i % 2) * Math.PI / 2, GEAR[(i + j) % 4]); else rack(x, z, GEAR[(i * 2 + j) % 4]);
  }));
  // banners over the aisles
  [[-10.2, 9, 'I-L-L'], [-19.2, 9, 'I-N-I'], [-10.2, 14, 'I-N-I'], [-19.2, 14, 'I-L-L'], [-26, 19.5, 'GO ILLINI']].forEach(([x, z, s], k) => {
    ik.box('matte', x - 0.03, 2.55, z - 0.75, x + 0.03, 3.75, z + 0.75, { color: k % 2 ? NV : OR });
    for (const sd of [-1, 1]) ik.text(s, x + sd * 0.035, 3.15, z, { w: 1.4, h: 0.7, ry: sd * Math.PI / 2, bg: null, fg: '#ffffff', px: 96, size: 0.5 });
    for (const dz of [-0.6, 0.6]) ik.tube('metal', [x, 3.75, z + dz], [x, 3.9, z + dz], 0.008, 4, { color: DK });
  });
  // hoodies and jerseys along the north wall
  for (let k = 0; k < 6; k++) ik.shelf(XN + 0.25, 2.0 + k * 3.1, 3, Math.PI / 2, { kind: 'clothes', h: 2.2, frame: '#3a3d44' });
  sign('ILLINI GEAR', XN + 0.12, 3.0, 9.8, 5, 0.7, Math.PI / 2, { bg: OR });
  // hats on the wall by the stairs
  ik.box('wood', XN, 0.9, 20.6, XN + 0.06, 2.7, 25.4, { color: '#2a3550' });
  for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) {
    const z = 21 + k * 0.5, y = 1.1 + r * 0.42, col = C([OR, BL, '#f4f1ea', '#8a8f98'][(r + k) % 4]);
    ik.geo('matte', new THREE.SphereGeometry(0.11, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), XN + 0.2, y, z, { color: col });
    ik.box('matte', XN + 0.22, y, z - 0.09, XN + 0.4, y + 0.015, z + 0.09, { color: col });
  }
  sign('HATS', XN + 0.12, 3.0, 23, 2, 0.5, Math.PI / 2, { bg: OR });
  // try one on: it stays on your head until you leave (or swap it for a graduation cap upstairs)
  let headItem = null;
  const wear = (g, obj) => { if (headItem && headItem.parent) headItem.parent.remove(headItem); headItem = obj; if (obj && g && g.player && g.player.obj) { obj.position.set(0, 1.72, 0); g.player.obj.add(obj); } };
  const ball = new THREE.Group(), ballM = new THREE.MeshStandardMaterial({ color: OR, roughness: 0.9 });
  { const d = new THREE.Mesh(new THREE.SphereGeometry(0.126, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), ballM); d.position.y = -0.075; d.scale.set(1, 0.95, 1.06); ball.add(d);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.012, 0.15), ballM); b.position.set(0, -0.065, 0.19); b.rotation.x = 0.12; ball.add(b); }
  const HATS = [[OR, 'Orange cap', 'Bold. Visible from the top of the stadium.'], ['#1d3f7a', 'Navy cap', 'Classic. Goes with every hoodie in the building.'], ['#f4f1ea', 'White cap', 'Brave, on a campus with this much mud.']];
  let hatN = 0;
  ik.spot('iub-hats', XN + 1.3, 23, 'Try on a hat', (g, s, I) => {
    const k = hatN++ % (HATS.length + 1);
    if (k === HATS.length) { wear(g, null); g.hud.toast('Hat off', 'Back on the wall it goes.', 2200); return; }
    ballM.color.set(HATS[k][0]); wear(g, ball); g.hud.toast(HATS[k][1], HATS[k][2] + ' It stays on until you leave the store.', 3200);
    if (!I.flags['iub-hats']) { I.setFlag('iub-hats'); give(g, 4, 'Hat person'); }
  }, { r: 1.5 });
  // tables in front of the mug wall and by the lift, and Quincy the giant plush Quad squirrel between them
  teeTable(-21.2, 21.4, 0, GEAR[0]); teeTable(-28.2, 21.4, 0, GEAR[2]); teeTable(-6.3, 16.8, Math.PI / 2, GEAR[1]);
  const SQ = [-24.6, 21.4];
  ik.cyl('matte', SQ[0], 0, SQ[1], 0.7, 0.75, 0.3, { color: NV, seg: 22, collide: [0, 1.6] });
  sign('QUINCY THE QUAD SQUIRREL  ·  hugs are free', SQ[0], 0.16, SQ[1] - 0.76, 1.25, 0.16, Math.PI, { bg: OR, px: 64 });
  const squirrel = new THREE.Group(); squirrel.position.set(SQ[0], 0.3, SQ[1]); squirrel.rotation.y = Math.PI;
  { const fur = new THREE.MeshStandardMaterial({ color: '#9a6a3a', roughness: 1 }), cream = new THREE.MeshStandardMaterial({ color: '#ead9bd', roughness: 1 }), dark = new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.4 }), tee2 = new THREE.MeshStandardMaterial({ color: OR, roughness: 0.95 });
    const add = (g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); squirrel.add(me); return me; };
    const sph = new THREE.SphereGeometry(1, 16, 12);
    add(sph, fur, 0, 0.52, 0, 0.45, 0.54, 0.42); add(sph, cream, 0, 0.5, 0.2, 0.3, 0.38, 0.26); add(sph, fur, 0, 1.22, 0.06, 0.3, 0.28, 0.29);
    add(sph, fur, 0, 0.95, -0.52, 0.26, 0.62, 0.24); add(sph, fur, 0, 1.55, -0.42, 0.2, 0.22, 0.26);
    for (const sd of [-1, 1]) { add(new THREE.ConeGeometry(0.08, 0.18, 8), fur, sd * 0.17, 1.5, 0.04); add(sph, dark, sd * 0.11, 1.28, 0.31, 0.035, 0.04, 0.03); add(sph, fur, sd * 0.36, 0.7, 0.22, 0.1, 0.2, 0.1); add(sph, fur, sd * 0.2, 0.08, 0.3, 0.13, 0.08, 0.2); }
    add(sph, dark, 0, 1.19, 0.345, 0.035, 0.028, 0.03); add(sph, cream, 0, 1.14, 0.3, 0.13, 0.1, 0.1);
    add(new THREE.CylinderGeometry(0.44, 0.47, 0.36, 18, 1, true), tee2, 0, 0.62, 0); }
  ik.root.add(squirrel);
  const SQL = ['You feel 4% better about midterms.', 'Softer than any Quad squirrel will ever let you find out.', 'The price tag says $349.99. You hug it a little harder.', 'A passing shopper nods. They understand.'];
  let hugT = 9, hugN = 0;
  ik.spot('iub-squirrel', SQ[0], SQ[1] - 1.25, 'Hug the giant plush squirrel', (g, s, I) => { hugT = 0; g.hud.toast('Squeak!', SQL[hugN++ % SQL.length], 3000); if (!I.flags['iub-squirrel']) { I.setFlag('iub-squirrel'); give(g, 6, 'Squirrel hugger'); } }, { r: 1.4 });
  // the wall of mugs (west wall)
  ik.box('wood', -30.6, 0.3, ZW - 0.08, -19.4, 2.75, ZW, { color: '#22304f' });
  for (let r = 0; r < 5; r++) {
    const y = 0.6 + r * 0.44; ik.box('wood', -30.5, y - 0.03, ZW - 0.36, -19.5, y, ZW - 0.06, { color: '#d8c8a8' });
    for (let k = 0; k < 32; k++) {
      const x = -30.3 + k * 0.345, col = C(['#f4f1ea', OR, BL, '#f4f1ea', '#e9c46a', OR][(k * 7 + r * 3) % 6]);
      ik.cyl('plastic', x, y, ZW - 0.21, 0.06, 0.052, 0.13, { seg: 9, color: col });
      ik.box('plastic', x + 0.055, y + 0.03, ZW - 0.22, x + 0.09, y + 0.1, ZW - 0.2, { color: col });
    }
  }
  sign('THE WALL OF MUGS', -25, 3.15, ZW - 0.02, 5.5, 0.6, Math.PI, { bg: OR });
  ik.solidBox(-30.6, ZW - 0.4, -19.4, ZW, 0, 2.8);
  // checkout by the second Wright Street door
  ik.counter(-9.6, 3.3, 5.2, Math.PI, { body: 'wood', bodyColor: '#22304f', top: 'wood', topColor: '#d9c7a6' });
  sign('CHECKOUT', -9.6, 3.2, 3.3, 3.2, 0.5, 0, { bg: OR });
  ik.box('metal', -11.2, 3.45, 3.28, -11.17, 3.9, 3.31, { color: DK }); ik.box('metal', -8.03, 3.45, 3.28, -8, 3.9, 3.31, { color: DK });
  ik.npc(-10.6, 2.4, { pose: 'serve', name: 'Cashier', say: ['Did you find everything? The book you need is always the one on backorder.', 'Want a bag? It is orange. Everything is orange.', 'Students get 0% off, but we say it with a smile.'] });
  ik.npc(-8.4, 2.4, { pose: 'serve', name: 'Cashier', say: ['Next in line! Oh, it is just you. Hi.', 'The spinning postcard rack is free to spin. People forget that.'] });
  // the self-checkout (it has opinions)
  ik.box('matte', -14.6, 0, 2.4, -13.9, 1.0, 2.95, { color: '#e9e9ea', collide: true }); ik.box('matte', -14.5, 1.0, 2.5, -14.0, 1.45, 2.56, { color: DK });
  ik.screen('web', -14.25, 1.23, 2.565, 0.44, 0.34, { seed: 3 }); ik.box('metal', -13.88, 0.55, 2.45, -13.3, 0.6, 2.9, { color: '#b9bec4' });
  sign('SELF-CHECKOUT', -14.25, 1.62, 2.53, 0.8, 0.16, 0, { bg: OR, px: 64 });
  const SELF = [['Unexpected item in the bagging area', 'It is a foam finger. It is always a foam finger.'], ['Please scan your i-card', 'Declined. That was your bus pass.'],
    ['Round up for the Quad squirrel fund?', 'You rounded up. Somewhere, a squirrel nods.'], ['Printing receipt...', 'It is four feet long and includes a coupon for more receipts.'], ['Please wait, help is on the way', 'Help is the cashier two metres away, waving.']];
  let selfN = 0;
  ik.spot('iub-self', -14.25, 3.9, 'Use the self-checkout', (g) => { const l = SELF[selfN++ % SELF.length]; g.hud.toast(l[0], l[1], 3400); }, { r: 1.2 });
  // gift gondolas and the front tables
  ik.shelf(-1.2, 15.6, 3, 0, { kind: 'grocery', h: 1.5, levels: 4 }); ik.shelf(-1.2, 15.15, 3, Math.PI, { kind: 'grocery', h: 1.5, levels: 4 });
  sign('GIFTS', -1.2, 1.75, 15.38, 1.4, 0.34, 0, { bg: OR }); sign('GIFTS', -1.2, 1.75, 15.37, 1.4, 0.34, Math.PI, { bg: OR });
  ik.plant(2.6, 7.2, { s: 1.3 }); ik.plant(-4.2, 0.8, { s: 1.2 });
  // the big sign you see walking in, under the edge of the upper floor
  ik.text('ILLINI UNION BOOKSTORE', -0.9, 3.42, AZ - 0.06, { w: 6.6, h: 0.78, ry: Math.PI, bg: BL, fg: '#ffffff', px: 160, size: 0.6, draw: (g, W, Hh) => { g.fillStyle = OR; g.fillRect(0, Hh - 14, W, 14); g.fillRect(0, 0, W, 8); } });
  ik.text('', -0.9, 2.82, AZ - 0.06, { w: 6.6, h: 0.36, ry: Math.PI, bg: CREAM, fg: BL, px: 96, lines: ['↑ Books · Cafe · Graduation        ↓ Textbooks · Supplies · Buyback'] });
  ik.npc(1.9, 6.6, { ry: Math.PI, name: 'Bookstore greeter', say: [
    'Welcome in! Let me guess what you are shopping for... one-shoulder backpack, a calculator you will not be allowed to use: MATH 241. Lower level.',
    'Wait, no. That look of quiet dread? CS 225. The machine problems are not in the book, sorry.',
    'Hmm, goggle tan line. CHEM 102! Access codes are downstairs, courage is not sold here.',
    'You have the eyes of someone with 1,500 words due at midnight. RHET 105, aisle three.',
    'You walked in humming the fight song. You are here for a hoodie, not a class. Respect.',
    'Honestly? No idea. PHYS 211. Everybody takes PHYS 211.'] });

  // ---- the Tech Zone (west wall, south end)
  ik.counter(-0.3, 24.4, 6.0, 0, { body: 'matte', bodyColor: '#f1f1f1', top: 'matte', topColor: '#2b2d30' });
  sign('TECH ZONE', -0.3, 3.1, ZW - 0.02, 4, 0.7, Math.PI, { bg: '#1b1c1f', fg: '#7fd0ff', glow: 1.3 });
  ik.table(-0.5, 20.8, 3.4, 0.95, { h: 0.78, top: 'matte', topColor: '#f1f1f1', legColor: DK });
  [-1.9, -0.95, 0.0].forEach((x, k) => {
    ik.boxC('metal', x, 0.78, 20.8, 0.34, 0.015, 0.24, { color: '#c9ccd1' }); ik.boxC('metal', x, 0.79, 20.93, 0.34, 0.23, 0.012, { color: '#c9ccd1' });
    ik.screen(['web', 'code', 'slides'][k], x, 0.905, 20.922, 0.31, 0.2, { ry: Math.PI, seed: k, title: 'CS 124: Hello, world' });
  });
  ik.npc(-0.5, 25.2, { ry: Math.PI, pose: 'serve', name: 'Tech Zone specialist', say: ['The charger you left at home is $79. The adapter for the charger is $29.', 'Student discount on laptops! It covers almost a whole textbook.', 'Have you tried turning your GPA off and on again?'] });

  // ---- the #1 Fan Zone: foam fingers
  ik.table(-1.6, 11.0, 1.6, 0.9, { h: 0.78, top: 'wood', topColor: '#d9c7a6', legColor: DK });
  const foamGeo = (g, x, y, z, s, ry, col) => {
    const cs = Math.cos(ry), sn = Math.sin(ry), P = (lx) => [x + lx * cs, z - lx * sn];
    let [px, pz] = P(0); g('matte', px, y, pz, 0.34 * s, 0.4 * s, 0.09 * s, { ry, color: col });
    [px, pz] = P(-0.05 * s); g('matte', px, y + 0.4 * s, pz, 0.1 * s, 0.34 * s, 0.09 * s, { ry, color: col });
    [px, pz] = P(0.2 * s); g('matte', px, y + 0.12 * s, pz, 0.1 * s, 0.2 * s, 0.09 * s, { ry, color: col });
  };
  for (let k = 0; k < 5; k++) foamGeo((...a) => ik.boxC(...a), -2.2 + k * 0.3, 0.78, 11.0 + (k % 2) * 0.2 - 0.1, 0.55, 0.3 * (k - 2), C(k % 2 ? BL : OR));
  ik.cyl('matte', 1.2, 0, 11.6, 0.42, 0.5, 0.5, { color: BL, seg: 20, collide: true });
  const foam = new THREE.Group(); foam.position.set(1.2, 0.5, 11.6); foam.rotation.y = -0.6;
  { const m = new THREE.MeshStandardMaterial({ color: OR, roughness: 0.95 });
    for (const [w, h, x, y] of [[0.8, 0.95, 0, 0.475], [0.24, 0.8, -0.12, 1.35], [0.22, 0.45, 0.48, 0.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), m); b.position.set(x, y, 0); foam.add(b); }
    const t = ik.text('#1', 0, 0.5, 0.105, { w: 0.6, h: 0.5, bg: null, fg: BL, px: 128, size: 0.8 }); ik.root.remove(t); foam.add(t);
  }
  ik.root.add(foam);
  sign('#1 FAN ZONE', 1.2, 2.5, 11.6, 1.8, 0.4, -Math.PI / 2, { bg: OR }); sign('#1 FAN ZONE', 1.19, 2.5, 11.6, 1.8, 0.4, Math.PI / 2, { bg: OR });
  let foamT = 9, chant = 0;
  ik.spot('iub-foam', 0.2, 11.4, 'Wave the giant foam finger', (g, s, I) => {
    foamT = 0; chant++;
    g.hud.toast(chant % 2 ? 'I-L-L!' : 'I-N-I!', chant % 2 ? 'Somewhere in the store, someone answers.' : ['The whole checkout line joined in.', 'A cashier pumped a fist.', 'Louder than Memorial Stadium (almost).'][chant % 3], 2200);
    if (chant >= 4 && !I.flags['iub-foam']) { I.setFlag('iub-foam'); give(g, 8, 'Number one fan'); }
  }, { r: 1.5 });

  // ---- the mystery tee bin (in the atrium)
  ik.box('wood', -4.1, 0, 5.4, -2.7, 0.85, 6.8, { color: '#c9a36d', collide: true });
  ik.box('matte', -4.02, 0.6, 5.48, -2.78, 0.86, 6.72, { color: '#1c1c1f', skip: 'b' });
  for (let k = 0; k < 14; k++) { const g = new THREE.SphereGeometry(0.2, 7, 5); g.scale(1, 0.5, 1); ik.geo('matte', g, -3.85 + (k % 4) * 0.3 + rnd() * 0.1, 0.86 + rnd() * 0.08, 5.65 + Math.floor(k / 4) * 0.3 + rnd() * 0.1, { color: C(TEES[k % TEES.length][1]) }); }
  ik.cyl('metal', -2.5, 0, 5.3, 0.02, 0.02, 1.7, { color: DK, seg: 6 });
  ik.text('', -2.5, 1.95, 5.3, { w: 1.1, h: 0.6, ry: Math.PI, bg: OR, fg: '#ffffff', px: 128, lines: ['MYSTERY TEE BIN', 'reach in, pull one out'] });
  ik.text('', -2.5, 1.95, 5.31, { w: 1.1, h: 0.6, ry: 0, bg: OR, fg: '#ffffff', px: 128, lines: ['MYSTERY TEE BIN', 'ten designs to find'] });
  const tee = new THREE.Group(); const teeM = new THREE.MeshStandardMaterial({ color: OR, roughness: 1 });
  for (const [w, h, y] of [[0.5, 0.55, 0], [0.86, 0.2, 0.2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), teeM); b.position.y = y; tee.add(b); }
  tee.position.set(-3.4, 0.5, 6.1); tee.visible = false; ik.root.add(tee);
  let teeT = 9;
  ik.spot('iub-tee-bin', -3.4, 7.3, 'Grab a mystery tee', (g, s, I) => {
    if (teeT < 1.2) return;
    const k = Math.floor(Math.random() * TEES.length), had = I.flags['iub-tees'] || 0, now = had | (1 << k);
    teeM.color.set(TEES[k][1]); teeT = 0; tee.visible = true;
    const count = (m) => { let n = 0; for (let i = 0; i < TEES.length; i++) if (m & (1 << i)) n++; return n; };
    if (now !== had) {
      I.setFlag('iub-tees', now);
      const n = count(now);
      g.hud.toast(`New tee! (${n} of ${TEES.length})`, `"${TEES[k][0]}"`, 3600);
      if (n === TEES.length) give(g, 25, 'Every mystery tee'); else give(g, 2, 'Mystery tee');
    } else g.hud.toast(`You already own this one (${count(now)} of ${TEES.length})`, `"${TEES[k][0]}". Back in the bin it goes.`, 3200);
  }, { r: 1.5 });

  // ---- the spinning postcard rack
  const spin = new THREE.Group(); spin.position.set(-5.9, 0, 5.3);
  { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, 128, 256);
    const P = [OR, BL, '#2e9e5b', '#e7c63a', '#9cc4e4', '#b23a2e', '#7a4fa0', '#f4ead8'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { g.fillStyle = P[(r * 2 + k) % 8]; g.fillRect(8 + k * 60, 8 + r * 62, 52, 54); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(14 + k * 60, 44 + r * 62, 40, 10); g.beginPath(); g.arc(34 + k * 60, 28 + r * 62, 11, 0, 7); g.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), mm = new THREE.MeshStandardMaterial({ color: '#30343a', metalness: 0.6, roughness: 0.4 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 8), mm); pole.position.y = 0.95; spin.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.05, 16), mm); base.position.y = 0.025; spin.add(base);
    const pg = new THREE.PlaneGeometry(0.5, 1.1);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, p = new THREE.Mesh(pg, pm); p.position.set(Math.sin(a) * 0.26, 1.2, Math.cos(a) * 0.26); p.rotation.y = a; spin.add(p); }
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.5), mm); core.position.y = 1.2; spin.add(core);
  }
  ik.root.add(spin); ik.solidCircle(-5.9, 5.3, 0.42, 0, 1.9);
  let spinV = 0;
  ik.spot('iub-spinner', -5.9, 6.3, 'Spin the postcard rack', (g, s, I) => { if (spinV > 0.5) return; spinV = 13 + Math.random() * 5; if (!I.flags['iub-spin']) { I.setFlag('iub-spin'); give(g, 5, 'Gave it a whirl'); } }, { r: 1.4 });

  // ---- shoppers
  ik.npc(-6.4, 9, { pose: 'walk', speed: 0.9, path: [[-6.4, 9], [-28.4, 9], [-28.4, 14], [-6.4, 14]] });
  ik.npc(-28.4, 14, { pose: 'walk', speed: 1.0, path: [[-28.4, 14], [-6.4, 14], [-6.4, 9], [-28.4, 9]] });
  ik.npc(-24.5, 24.3, { ry: 0, name: 'Mug enthusiast', say: ['I own eleven mugs from this wall. I drink from one.', 'The big orange one holds a whole finals week.'] });
  ik.npc(-29.6, 6.0, { ry: -Math.PI / 2, pose: 'stand' });
  ik.npc(-13.6, 7.6, { ry: 2.4, name: 'Proud parent', say: ['Do you think my kid would wear a hoodie that says ILLINI DAD? Too late, I bought four.', 'We toured the Quad this morning. A squirrel took my pretzel.'] });

  // ================================================================================== upper level: books, cafe, graduation
  const GEN = ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#4a4f57', '#a8763f', '#e7dcc4', '#b5532e', '#35627a'];
  const TOPICS = ['FICTION', 'ILLINI HISTORY', 'SCIENCE', 'COOKBOOKS', 'TRAVEL', 'STUDY GUIDES', 'POETRY', 'MYSTERY'];
  [-11, -16, -21, -26].forEach((x, i) => [[4, 7], [13, 16]].forEach((zs, j) => {
    for (const z of zs) { bookcase(x + 0.21, z, 3, Math.PI / 2, { y: UL, pal: GEN, wmin: 0.045, wvar: 0.05 }); bookcase(x - 0.21, z, 3, -Math.PI / 2, { y: UL, pal: GEN, wmin: 0.045, wvar: 0.05 }); }
    const ze = j ? 11.46 : 8.54;
    ik.box('wood', x - 0.42, UL, ze - 0.03, x + 0.42, UL + 2.0, ze + 0.03, { color: '#6b4a2f' });
    sign(TOPICS[i * 2 + j], x, UL + 1.6, ze + (j ? -0.04 : 0.04), 0.8, 0.3, j ? Math.PI : 0, { bg: j ? OR : BL, px: 64 });
  }));
  sign('BOOKS', XN + 0.12, UL + 2.9, 10, 3.6, 0.7, Math.PI / 2, { bg: BL });
  for (let k = 0; k < 4; k++) bookcase(XN + 0.25, 3.5 + k * 3.1, 3, Math.PI / 2, { y: UL, pal: GEN, h: 2.2, levels: 5 });
  // reading nook under the Wright Street windows
  ik.sofa(-12, 1.0, 2.0, 0, { y: UL, color: '#b5532e' }); ik.sofa(-20, 1.0, 2.0, 0, { y: UL, color: '#35627a' }); ik.sofa(-28, 1.0, 2.0, 0, { y: UL, color: '#b5532e' });
  ik.plant(-16, 0.7, { y: UL }); ik.plant(-24, 0.7, { y: UL });
  ik.npc(-20, 1.05, { y: UL, pose: 'sit', ry: 0, name: 'Reader', say: ['I came in for a pencil three hours ago.', 'Shh. Chapter twelve. The squirrel did it.'] });
  ik.npc(-18.3, 13, { y: UL, ry: -Math.PI / 2 }); ik.npc(-13.6, 5, { y: UL, ry: Math.PI / 2 });
  ik.npc(-9, 10, { y: UL, pose: 'walk', speed: 0.8, path: [[-8.5, 10], [-28.5, 10], [-28.5, 18.4], [-8.5, 18.4]] });

  // staff picks, between the shelves and the stairs
  ik.table(-13, 20.4, 2.2, 1.0, { y: UL, h: 0.8, top: 'wood', topColor: '#d9c7a6', legColor: DK });
  for (let k = 0; k < 8; k++) ik.boxC('plastic', -13.8 + (k % 4) * 0.53, UL + 0.8, 20.18 + Math.floor(k / 4) * 0.44, 0.3, 0.04 + (k % 3) * 0.035, 0.36, { ry: 0.08 * (k - 3), color: C(GEN[(k * 2 + 1) % GEN.length]) });
  sign('STAFF PICKS', -13, UL + 1.3, 20.4, 1.3, 0.3, 0, { bg: OR, px: 64 }); sign('STAFF PICKS', -13, UL + 1.3, 20.39, 1.3, 0.3, Math.PI, { bg: OR, px: 64 });
  const PICKS = [['"Corn: A Love Story"', 'Staff note: "I cried at the harvest."'], ['"The Squirrel Who Audited ECON 102"', 'Staff note: "He understood opportunity cost better than I did."'],
    ['"Where the Sidewalk Floods: The Quad in April"', 'Staff note: "Bring boots."'], ['"One Hundred Years of Construction on Green Street"', 'Staff note: "Magical realism. The cranes never leave."'],
    ['"The Bus Will Come: Meditations"', 'Staff note: "Two minutes, it says. Two minutes."'], ['"Orange Is the Only Color"', 'Staff note: "It is a paint catalogue. Still gripping."']];
  let pickN = 0;
  ik.spot('iub-picks', -13, 19.2, 'Browse the staff picks', (g, s, I) => { const l = PICKS[pickN++ % PICKS.length]; g.hud.toast(l[0], l[1], 3600); if (!I.flags['iub-picks']) { I.setFlag('iub-picks'); give(g, 4, 'Well read'); } }, { r: 1.4, y: UL });

  // ---- The Bookmark Cafe (over the atrium, west wall)
  ik.counter(-0.3, 24.3, 6.0, 0, { y: UL, body: 'wood', bodyColor: '#3a2a20', top: 'marble' });
  ik.box('glass', -3.1, UL + 1.05, 24.05, -1.5, UL + 1.45, 24.55); for (let k = 0; k < 5; k++) ik.cyl('plastic', -2.9 + k * 0.3, UL + 1.06, 24.3, 0.09, 0.09, 0.05, { seg: 10, color: C(['#c98b4a', '#e9c46a', '#8a5a2b'][k % 3]) });
  ik.box('metal', 1.2, UL + 1.05, 24.1, 1.9, UL + 1.5, 24.55, { color: '#b9bec4' }); ik.box('metal', 1.3, UL + 1.5, 24.2, 1.8, UL + 1.56, 24.5, { color: DK });
  ik.menuBoard(-0.3, UL + 2.75, ZW - 0.03, 4.4, 1.4, 'THE BOOKMARK CAFE', [['Finals Week Special (4 shots)', '5.25'], ['All-Nighter Americano', '3.75'], ['Syllabus Week Latte', '4.50'], ['Quad Day Lemonade', '3.25'], ['Dean\'s List Decaf', '3.50'], ['Curve-Buster Cold Brew', '4.25'], ['Blueberry muffin', '2.95'], ['Chimes-at-noon Chai', '4.25']], Math.PI);
  ik.npc(-0.5, 25.2, { y: UL, ry: Math.PI, pose: 'serve', name: 'Barista', say: ['Name for the order? I will spell it wrong with love.', 'The Finals Week Special is four shots and no questions asked.', 'Wi-Fi password is on the receipt. The receipt is $4.50.'] });
  const DRINKS = [['Finals Week Special', 'Four shots. Your eyelids file a complaint.'], ['Syllabus Week Latte', 'Tastes like optimism. It will not last.'], ['Curve-Buster Cold Brew', 'You can now see through time, or at least through lecture.'], ['Dean\'s List Decaf', 'All of the ambition, none of the caffeine.'], ['Quad Day Lemonade', 'Comes with three flyers and a free pen.']];
  let cup = 0;
  ik.spot('iub-cafe', -0.3, 23.2, 'Order at The Bookmark Cafe', (g, s, I) => { const d = DRINKS[cup++ % DRINKS.length]; g.hud.toast(d[0], d[1], 3200); if (!I.flags['iub-cafe']) { I.setFlag('iub-cafe'); give(g, 5, 'Study fuel'); } }, { r: 1.5, y: UL });
  [[-3.2, 10], [-0.4, 10.2], [2.0, 12.2], [-3.2, 13.5], [-0.3, 14.4], [2.0, 16.6], [-3.0, 17.4], [-0.4, 19.2]].forEach(([x, z], i) => {
    ik.roundTable(x, z, 0.42, { y: UL, topColor: '#d9c7a6' }); ik.chair(x - 0.72, z, Math.PI / 2, { y: UL, color: i % 2 ? '#b5532e' : '#35627a' }); ik.chair(x + 0.72, z, -Math.PI / 2, { y: UL, color: i % 2 ? '#35627a' : '#b5532e' });
  });
  ik.npc(-1.12, 10.2, { y: UL, pose: 'sit', ry: Math.PI / 2 }); ik.npc(2.72, 16.6, { y: UL, pose: 'sit', ry: -Math.PI / 2 });
  ik.npc(-3.72, 17.4, { y: UL, pose: 'sit', ry: Math.PI / 2, name: 'Student with a laptop', say: ['I have been "about to start" this paper since noon.', 'From up here you can watch people react to textbook prices. It is better than TV.'] });
  for (const [x, z] of [[-3.2, 11.8], [-0.4, 16], [1.6, 20.5]]) ik.pendant(x, TOP, z, { drop: 1.9, shade: OR, r: 0.26 });

  // ---- Grad Central (north-west corner)
  sign('GRAD CENTRAL: caps, gowns, tassels', -26, UL + 2.9, ZW - 0.02, 6, 0.6, Math.PI, { bg: BL });
  ik.tube('chrome', [-30.8, UL + 1.78, 25.3], [-21.2, UL + 1.78, 25.3], 0.02, 6);
  for (const x of [-30.8, -26, -21.2]) ik.tube('chrome', [x, UL, 25.3], [x, UL + 1.78, 25.3], 0.02, 6);
  for (let k = 0; k < 40; k++) { const x = -30.6 + k * 0.235, col = C(k % 9 === 4 ? '#f4f1ea' : k % 7 === 3 ? '#0d1b33' : BL); ik.box('fabric', x - 0.03, UL + 0.4, 25.02, x + 0.03, UL + 1.72, 25.58, { color: col }); if (k % 3 === 0) ik.box('fabric', x - 0.034, UL + 1.1, 25.0, x + 0.034, UL + 1.72, 25.08, { color: C(OR) }); }
  ik.solidBox(-30.9, 24.95, -21.1, 25.65, UL, UL + 1.8);
  ik.table(-24.5, 19.6, 2.0, 1.0, { y: UL, h: 0.8, top: 'wood', topColor: '#d9c7a6', legColor: DK });
  for (let k = 0; k < 6; k++) { const x = -25.25 + (k % 3) * 0.7, z = 19.35 + Math.floor(k / 3) * 0.5; ik.cyl('fabric', x, UL + 0.8, z, 0.09, 0.1, 0.07, { seg: 10, color: C('#0d1b33') }); ik.boxC('fabric', x, UL + 0.87, z, 0.26, 0.015, 0.26, { ry: 0.5 * k, color: C('#0d1b33') }); ik.boxC('fabric', x + 0.1, UL + 0.8, z + 0.1, 0.02, 0.085, 0.02, { color: C(OR) }); }
  // the photo spot: backdrop on the north wall, camera, softbox
  ik.text('', XN + 0.13, UL + 1.5, 22, { w: 3.6, h: 2.8, ry: Math.PI / 2, bg: BL, px: 384, lines: [''], draw: (g, W, Hh) => {
    g.fillStyle = OR; g.beginPath(); g.arc(W / 2, Hh * 1.05, Hh * 0.62, Math.PI, 0); g.fill();
    g.fillStyle = BL; g.beginPath(); g.arc(W / 2, Hh * 1.05, Hh * 0.52, Math.PI, 0); g.fill();
    const cf = [OR, '#ffffff', '#e7c63a', '#9cc4e4']; let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) { g.fillStyle = cf[i % 4]; g.save(); g.translate(r() * W, r() * Hh * 0.55); g.rotate(r() * 3); g.fillRect(-5, -2, 10, 4); g.restore(); }
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `800 ${Hh * 0.13}px system-ui, sans-serif`; g.fillText('CONGRATS, GRAD!', W / 2, Hh * 0.2);
    g.fillStyle = OR; g.font = `700 ${Hh * 0.075}px system-ui, sans-serif`; g.fillText('ILLINOIS  ·  CLASS OF 2027', W / 2, Hh * 0.33);
  } });
  ik.box('matte', XN, UL, 20.1, XN + 2.2, UL + 0.012, 23.9, { color: '#7a1f2b', skip: 'b' });      // the red carpet
  for (const z of [20.0, 24.0]) { ik.cyl('chrome', XN + 2.3, UL, z, 0.03, 0.03, 0.95, { seg: 8, color: C('#c9a35c') }); ik.cyl('chrome', XN + 2.3, UL, z, 0.16, 0.18, 0.03, { seg: 12, color: C('#c9a35c') }); }
  for (let k = 0; k < 3; k++) { const a = k * 2.1; ik.tube('metal', [-27.4, UL + 1.25, 22], [-27.4 + Math.cos(a) * 0.4, UL, 22 + Math.sin(a) * 0.4], 0.015, 5, { color: DK }); }
  ik.boxC('plastic', -27.4, UL + 1.25, 22, 0.22, 0.16, 0.16, { color: C('#1b1c1f') }); ik.cyl('plastic', -27.52, UL + 1.33, 22, 0.05, 0.05, 0.1, { rz: Math.PI / 2, seg: 10, color: C('#1b1c1f') });
  ik.tube('metal', [-28.2, UL, 19.7], [-28.2, UL + 2.2, 19.7], 0.02, 6, { color: DK });
  const flash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6ea').multiplyScalar(1.2) }));
  flash.position.set(-28.25, UL + 2.3, 19.75); flash.rotation.y = -0.6; ik.root.add(flash);
  ik.npc(-26.8, 23.2, { y: UL, ry: -1.9, name: 'Photographer', say: ['Stand on the red carpet and say "tuition"!', 'Tassel on the right until they hand you the diploma. Then left. Then nap.', 'The photo package is $74.98. The memories are free. The frame is $40.'] });
  ik.npc(-23.2, 20.6, { y: UL, ry: 2.6, name: 'Senior', say: ['Four years and it all comes down to whether this cap fits over my hair.', 'I still owe the library $2. Do you think they will check at commencement?'] });
  const cap = new THREE.Group();
  { const m = new THREE.MeshStandardMaterial({ color: '#0d1b33', roughness: 0.9 }), o = new THREE.MeshStandardMaterial({ color: OR, roughness: 0.8 });
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.09, 14), m); a.position.y = 0.045; cap.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.36), m); b.position.y = 0.1; b.rotation.y = Math.PI / 4; cap.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.02), o); t.position.set(0.17, 0.03, 0); cap.add(t);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), o); k.position.y = 0.115; cap.add(k); }
  let flashT = 9;
  ik.spot('iub-grad-photo', XN + 1.2, 22, 'Pose in a cap and gown', (g, s, I) => {
    flashT = 0;
    wear(g, cap);
    const first = !I.flags['iub-grad'];
    g.hud.toast(first ? 'Click! Class of 2027' : 'Click!', first ? 'The cap stays on until you leave the store. Tassel on the right, graduate.' : ['Eyes open this time. Probably.', 'That is the one for the fridge.', 'Your family has ordered 40 wallet prints.'][Math.floor(Math.random() * 3)], 3600);
    if (first) { I.setFlag('iub-grad'); give(g, 12, 'Cap and gown photo'); }
  }, { r: 1.3, y: UL });

  // ================================================================================== lower level: textbooks, supplies, buyback
  const ROWS = [-29.2, -25.6, -22.0, -18.4, -14.8, -11.2];
  ROWS.forEach((x, r) => {
    for (const sd of [-1, 1]) { const c = COURSES[r * 2 + (sd > 0 ? 1 : 0)], pal = [c[1], c[1], c[1], '#e7dcc4', '#2b2d30']; for (const z of [5, 8, 11, 14]) bookcase(x + sd * 0.21, z, 3, sd * Math.PI / 2, { y: LL, pal, runs: true, wmin: 0.06, wvar: 0.05, frame: '#8d9299' }); }
    ik.box('matte', x - 0.44, LL, 15.52, x + 0.44, LL + 2.0, 15.58, { color: BL });
    ik.text('', x, LL + 1.45, 15.6, { w: 0.84, h: 0.9, bg: BL, fg: '#ffffff', px: 160, lines: ['← ' + COURSES[r * 2][0], COURSES[r * 2 + 1][0] + ' →'], draw: (g, W, Hh) => { g.fillStyle = OR; g.fillRect(0, Hh / 2 - 2, W, 4); } });
    ik.box('matte', x - 0.44, LL, 3.42, x + 0.44, LL + 2.0, 3.48, { color: BL });
  });
  sign('TEXTBOOKS BY COURSE', XN + 0.12, LL + 2.9, 10, 5, 0.6, Math.PI / 2, { bg: OR });
  const orig = {};
  const upd = (I, id, o) => {   // change a spot now and for later visits (the manager works on copies in world coordinates)
    const a = orig[id]; Object.assign(a, o);
    const it = I && I.inside && I.inside.it, w = it && it.spotsW.find(s => s.id === id);
    if (w) { Object.assign(w, o); const [X, Z] = it.T([a.x, a.z]); w.x = X; w.z = Z; w.lx = a.x; w.lz = a.z; }
  };
  let carrying = false, huntAt = Math.floor(Math.random() * LOST.length);
  const lost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.21), new THREE.MeshStandardMaterial({ color: COURSES[4][1], emissive: OR, emissiveIntensity: 0.45, roughness: 0.6 }));
  lost.position.set(LOST[huntAt][0], LOST[huntAt][1], LOST[huntAt][2]); ik.root.add(lost);
  COURSES.forEach((c, i) => {
    const r = i >> 1, sd = i % 2 ? 1 : -1, x = ROWS[r], z = sd > 0 ? 7.5 : 11.5;
    ik.text('', x + sd * 0.435, LL + 2.14, z, { w: 1.3, h: 0.3, ry: sd * Math.PI / 2, bg: c[1], fg: '#ffffff', px: 64, lines: [c[0] + '  ' + c[2]] });
    orig['iub-price-' + i] = ik.spot('iub-price-' + i, x + sd * 1.05, z, `Check the price: ${c[0]}`, (g, s, I) => {
      if (i === 4 && carrying) {       // the misplaced book comes home
        carrying = false; const n = (I.flags['iub-hunt'] || 0) + 1; I.setFlag('iub-hunt', n);
        if (lost.parent) lost.parent.remove(lost); ik.root.add(lost); lost.rotation.set(0, 0, 0);
        huntAt = (huntAt + 1 + Math.floor(Math.random() * (LOST.length - 1))) % LOST.length;
        const L = LOST[huntAt]; lost.position.set(L[0], L[1], L[2]);
        upd(I, 'iub-lost-book', { x: L[0], z: L[2], y: L[3], hidden: false }); upd(I, 'iub-price-4', { label: 'Check the price: MATH 241' });
        g.hud.toast('Reshelved!', n === 1 ? 'MATH 241 is back where it belongs. The staff will never know it was you. (Another one has already wandered off.)' : `That is ${n} rescued. Another one has already wandered off somewhere in the store.`, 4200);
        give(g, n === 1 ? 18 : 4, 'Book rescuer');
        return;
      }
      const had = I.flags['iub-prices'] || 0, now = had | (1 << i);
      g.hud.toast(`${c[0]}: ${c[2]}`, c[3], 4600);
      if (now !== had) {
        I.setFlag('iub-prices', now);
        let n = 0; for (let k = 0; k < COURSES.length; k++) if (now & (1 << k)) n++;
        if (n === COURSES.length) { g.hud.toast('Sticker Shock', 'You checked every course. Total: $2,699.24. Please remain seated.', 5200); give(g, 25, 'Sticker Shock'); } else give(g, 1, 'Price check', true);
      }
    }, { r: 1.25, y: LL });
  });
  orig['iub-lost-book'] = ik.spot('iub-lost-book', LOST[huntAt][0], LOST[huntAt][2], 'Pick up the misplaced MATH 241 book', (g, s, I) => {
    carrying = true; upd(I, 'iub-lost-book', { hidden: true }); upd(I, 'iub-price-4', { label: 'Reshelve the MATH 241 book' });
    if (g.player && g.player.obj) { ik.root.remove(lost); lost.position.set(0.3, 1.02, 0.12); lost.rotation.set(1.3, 0, 0.2); g.player.obj.add(lost); } else lost.visible = false;
    g.hud.toast('A misplaced textbook!', `Calculus III, hiding ${LOST[huntAt][4]}. Carry it down to the MATH 241 shelf on the lower level.`, 4600);
  }, { r: 1.5, y: LOST[huntAt][3] });

  // ---- buyback (south-west corner, behind it a stock room)
  wallX(20.4, -3.9, XS, LL, -0.3, [], { color: WL }); wallZ(-3.9, 20.4, ZW, LL, -0.3, [], { color: WL });
  ik.counter(-0.3, 18.7, 5.8, 0, { y: LL, body: 'wood', bodyColor: '#22304f', top: 'wood', topColor: '#d9c7a6' });
  ik.text('', -0.3, LL + 2.75, 20.28, { w: 5.6, h: 1.0, ry: Math.PI, bg: OR, fg: '#ffffff', px: 160, lines: ['TEXTBOOK BUYBACK', 'top dollar* for your books      *up to one (1) dollar'], draw: () => {} });
  for (let k = 0; k < 7; k++) ik.boxC('plastic', -2.4 + (k % 2) * 0.03, LL + 1.05 + k * 0.05, 18.7, 0.26, 0.048, 0.2, { ry: 0.2 * (k % 3), color: C(COURSES[(k * 5) % 12][1]) });
  ik.npc(-0.3, 19.6, { y: LL, ry: Math.PI, pose: 'serve' });
  let offer = 0;
  ik.spot('iub-buyback', -0.3, 17.6, 'Sell back your textbooks', (g, s, I) => {
    const o = OFFERS[offer % OFFERS.length]; g.hud.toast(o[0], o[1], 3800);
    if (offer % OFFERS.length === OFFERS.length - 1) { if (!I.flags['iub-buyback']) { I.setFlag('iub-buyback'); give(g, 6, 'Buyback (with bookmark)'); } else give(g, 1, 'Buyback'); }
    offer++;
  }, { r: 1.6, y: LL });

  // ---- the Leaning Tower of Textbooks: add a book and hope
  const TW = [-7.2, 6.0];
  ik.box('wood', TW[0] - 0.5, LL, TW[1] - 0.5, TW[0] + 0.5, LL + 0.14, TW[1] + 0.5, { color: '#c9a36d' }); ik.solidCircle(TW[0], TW[1], 0.55, LL, LL + 1.6);
  ik.cyl('metal', TW[0] - 0.85, LL, TW[1] - 0.7, 0.02, 0.02, 1.5, { color: DK, seg: 6 });
  for (const ry of [0, Math.PI]) ik.text('', TW[0] - 0.85, LL + 1.78, TW[1] - 0.7 + (ry ? -0.006 : 0.006), { w: 1.4, h: 0.6, ry, bg: OR, fg: '#ffffff', px: 128, lines: ['THE LEANING TOWER', 'OF TEXTBOOKS: add one'] });
  const tower = [], tGeo = new THREE.BoxGeometry(0.3, 0.07, 0.23);
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ color: COURSES[(k * 5) % 12][1], roughness: 0.7 })); ik.root.add(m); tower.push({ m, ox: 0, oz: 0, ry: 0, v: [0, 0, 0] }); }
  let tN = 3, tFall = -1;
  const tRest = (b, k) => { b.m.position.set(TW[0] + b.ox, LL + 0.175 + k * 0.07, TW[1] + b.oz); b.m.rotation.set(0, b.ry, 0); };
  const tReset = () => { tN = 3; tower.forEach((b, k) => { b.m.visible = k < 3; b.ox = (Math.random() - 0.5) * 0.04; b.oz = (Math.random() - 0.5) * 0.04; b.ry = (Math.random() - 0.5) * 0.5; tRest(b, k); }); };
  tReset();
  ik.spot('iub-tower', TW[0], TW[1] + 1.25, 'Add a book to the tower', (g, s, I) => {
    if (tFall >= 0 || tN >= tower.length) return;
    const b = tower[tN]; b.ox = (Math.random() - 0.5) * 0.028 * tN; b.oz = (Math.random() - 0.5) * 0.028 * tN; b.ry = (Math.random() - 0.5) * 0.7; b.m.visible = true; tRest(b, tN); tN++;
    const best = I.flags['iub-tower'] || 0;
    if (Math.random() < Math.max(0, tN - 6) * 0.11 || tN >= tower.length) {
      tFall = 0; const a = Math.random() * 6.28;
      tower.forEach((bk, k) => { bk.v = [Math.cos(a) * (0.3 + k * 0.2) + Math.random() - 0.5, 0.5 + Math.random(), Math.sin(a) * (0.3 + k * 0.2) + Math.random() - 0.5]; });
      g.hud.toast('TIMBER!', `It fell at ${tN} books (your best standing tower: ${Math.max(best, tN - 1)}). A staff member sighs and restacks three.`, 4400);
    } else {
      if (tN > best) I.setFlag('iub-tower', tN);
      g.hud.toast(`${tN} books high`, ['Steady...', 'It leans like a certain tower in Italy.', 'Do not breathe.', 'The top one is CHEM 102. Of course it is.', 'Structural engineering majors are taking notes.'][tN % 5], 2600);
      if (tN >= 10 && !I.flags['iub-tower10']) { I.setFlag('iub-tower10'); give(g, 15, 'Tower of ten'); }
    }
  }, { r: 1.5, y: LL });
  // the chart on the stair wall
  ik.text('', -13.75, LL + 1.85, DZ0 - 0.215, { w: 5.2, h: 2.2, ry: Math.PI, bg: '#f7f5ef', px: 320, lines: [''], draw: (g, W, Hh) => {
    g.fillStyle = BL; g.textAlign = 'center'; g.font = `800 ${Hh * 0.1}px system-ui, sans-serif`; g.fillText('TEXTBOOK PRICES vs. EVERYTHING ELSE', W / 2, Hh * 0.11);
    g.strokeStyle = '#8a8f98'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.08, Hh * 0.2); g.lineTo(W * 0.08, Hh * 0.88); g.lineTo(W * 0.95, Hh * 0.88); g.stroke();
    g.strokeStyle = '#3d7d3a'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; g[i ? 'lineTo' : 'moveTo'](W * (0.08 + 0.85 * u), Hh * (0.8 - 0.05 * u + Math.sin(i * 1.7) * 0.012)); } g.stroke();
    g.strokeStyle = OR; g.lineWidth = 7; g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; g[i ? 'lineTo' : 'moveTo'](W * (0.08 + 0.85 * u), Hh * (0.84 - 0.62 * Math.pow(u, 2.6))); } g.stroke();
    g.font = `700 ${Hh * 0.065}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillStyle = OR; g.fillText('textbooks', W * 0.66, Hh * 0.36); g.fillStyle = '#3d7d3a'; g.fillText('your budget', W * 0.6, Hh * 0.7);
    g.fillStyle = '#8a8f98'; g.font = `500 ${Hh * 0.05}px system-ui, sans-serif`; g.fillText('first year', W * 0.09, Hh * 0.95); g.textAlign = 'right'; g.fillText('senior year', W * 0.95, Hh * 0.95);
  } });

  // ---- west end: online order pickup with the stock behind it, pallets of new editions
  ik.counter(-25, 23.4, 6.4, 0, { y: LL, body: 'wood', bodyColor: '#22304f', top: 'wood', topColor: '#d9c7a6' });
  for (const x of [-28.2, -25.1, -22]) ik.shelf(x, ZW - 0.25, 3, Math.PI, { y: LL, kind: 'boxes', h: 2.2 });
  sign('ONLINE ORDER PICKUP  ·  COURSE PACKETS', -25, LL + 2.9, ZW - 0.02, 6.4, 0.6, Math.PI, { bg: BL });
  ik.npc(-25.6, 24.4, { y: LL, ry: Math.PI, pose: 'serve' });
  const ORDERS = [['Order #4471', 'One (1) pencil, shipped in a box the size of a mini fridge.'], ['Order #4472', 'Your CHEM 102 goggles. They fog up the moment you look at them.'],
    ['Order #4473', 'A course packet: 300 loose pages and one heroic staple.'], ['Order #4474', 'The clicker you ordered in August. It is December.']];
  let orderN = 0;
  ik.spot('iub-pickup', -25, 22.3, 'Pick up an online order', (g, s, I) => { const l = ORDERS[orderN++ % ORDERS.length]; g.hud.toast(l[0], l[1], 3600); if (!I.flags['iub-pickup']) { I.setFlag('iub-pickup'); give(g, 4, 'Order collected'); } }, { r: 1.5, y: LL });
  for (const [x, z, n] of [[-20.3, 19.6, 3], [-19.3, 24.7, 2], [-30.7, 20.2, 3]]) {
    ik.box('wood', x - 0.6, LL, z - 0.5, x + 0.6, LL + 0.12, z + 0.5, { color: '#b48a5a' });
    for (let k = 0; k < n; k++) ik.boxC('matte', x, LL + 0.12 + k * 0.42, z, 1.0 - k * 0.1, 0.4, 0.8 - k * 0.06, { ry: 0.12 * k, color: C(['#b48a5a', '#c9a36d', '#a07a4d'][k % 3]) });
    ik.solidBox(x - 0.6, z - 0.5, x + 0.6, z + 0.5, LL, LL + 1.4);
  }
  sign('NEW EDITIONS (again)', -20.3, LL + 0.32, 19.6 - 0.405, 0.9, 0.2, Math.PI, { bg: '#f4f1ea', fg: DK, px: 64 });
  // the lost and found, in the farthest corner
  ik.box('wood', XN + 0.3, LL, 0.4, XN + 1.4, LL + 0.6, 1.2, { color: '#c9a36d', collide: true });
  for (let k = 0; k < 7; k++) { const g = new THREE.SphereGeometry(0.16, 7, 5); g.scale(1, 0.6, 1); ik.geo('matte', g, XN + 0.5 + (k % 4) * 0.23, LL + 0.62 + (k % 2) * 0.05, 0.62 + Math.floor(k / 4) * 0.3, { color: C(['#1c1c1f', '#b23a2e', '#1c1c1f', '#e7c63a', '#2f6fb0', '#1c1c1f', '#3d7d3a'][k]) }); }
  sign('LOST AND FOUND', XN + 0.12, LL + 1.5, 0.8, 1.3, 0.3, Math.PI / 2, { bg: '#7a4fa0', px: 64 });
  const FOUND = ['37 umbrellas, all black. Good luck finding yours.', 'A single clicker, still faithfully voting "C".', 'Somebody\'s motivation. It has been here since week six.', 'A water bottle with 14 stickers. Its owner is known by reputation only.', 'One left mitten, waiting. It has seen four winters.'];
  let foundN = 0;
  ik.spot('iub-lostfound', XN + 1.5, 1.9, 'Look through the lost and found', (g, s, I) => { g.hud.toast('Lost and found', FOUND[foundN++ % FOUND.length], 3600); if (!I.flags['iub-lostfound']) { I.setFlag('iub-lostfound'); give(g, 6, 'Far corner explorer'); } }, { r: 1.4, y: LL });
  // dorm essentials along the Wright Street wall, and a stripe round the room
  [-8, -4.9, -1.8].forEach((x, k) => ik.shelf(x, 0.25, 3, 0, { y: LL, kind: ['grocery', 'drinks', 'grocery'][k], h: 2.0 }));
  ik.fridge(0.9, 0.45, 0.8, 0, { y: LL });
  sign('DORM ESSENTIALS', -4.9, LL + 2.9, 0.02, 4.4, 0.6, 0, { bg: OR });
  ik.box('matte', XN, LL + 2.3, 0, XN + 0.012, LL + 2.42, ZW, { color: OR }); ik.box('matte', XN, LL + 2.3, 0, XS, LL + 2.42, 0.012, { color: OR });
  ik.box('matte', XS - 0.012, LL + 2.3, 0, XS, LL + 2.42, 20.3, { color: OR }); ik.box('matte', XN, LL + 2.3, ZW - 0.012, SX0 - 0.2, LL + 2.42, ZW, { color: OR });

  // ---- school supplies and blue books
  for (let k = 0; k < 5; k++) ik.shelf(XS - 0.25, 2.0 + k * 3.1, 3, -Math.PI / 2, { y: LL, kind: k % 2 ? 'boxes' : 'grocery', h: 2.0 });
  for (const z of [5, 8.1, 11.2]) { ik.shelf(-3.6 + 0.23, z, 3, Math.PI / 2, { y: LL, kind: 'grocery', h: 1.6, levels: 4 }); ik.shelf(-3.6 - 0.23, z, 3, -Math.PI / 2, { y: LL, kind: 'boxes', h: 1.6, levels: 4 }); }
  sign('SCHOOL SUPPLIES', XS - 0.02, LL + 2.9, 8, 4.4, 0.6, -Math.PI / 2, { bg: OR });
  ik.table(-7.2, 12.6, 1.6, 0.9, { y: LL, h: 0.8, top: 'wood', topColor: '#d9c7a6', legColor: DK });
  for (let k = 0; k < 6; k++) for (let j = 0; j < 3 + (k % 3); j++) ik.boxC('plastic', -7.75 + (k % 3) * 0.55, LL + 0.8 + j * 0.022, 12.4 + Math.floor(k / 3) * 0.4, 0.2, 0.02, 0.26, { color: C(j % 4 === 3 ? '#8fb3d9' : '#a9c8ea') });
  sign('BLUE BOOKS', -7.2, LL + 1.25, 12.6, 1.0, 0.24, Math.PI / 2, { bg: '#2f6fb0', px: 64 }); sign('BLUE BOOKS', -7.21, LL + 1.25, 12.6, 1.0, 0.24, -Math.PI / 2, { bg: '#2f6fb0', px: 64 });
  ik.spot('iub-bluebook', -7.2, 13.6, 'Pick up a blue book', (g, s, I) => { g.hud.toast('One blue book', ['Sixteen blank pages of pure dread. Thirty-five cents.', 'Bring a pen that works. Bring two.', 'The proctor will ask you to hold it up. Nobody knows why.'][Math.floor(Math.random() * 3)], 3400); if (!I.flags['iub-bluebook']) { I.setFlag('iub-bluebook'); give(g, 3, 'Exam ready'); } }, { r: 1.4, y: LL });
  ik.npc(-8.4, 17.6, { y: LL, ry: Math.PI, name: 'Textbook staff', say: [
    'Someone keeps leaving a MATH 241 book on another floor. If you spot it, bring it back to the MATH 241 shelf, would you?',
    'Walk up to any shelf and check the price. Maybe sit down first.',
    'Course packets are behind the counter. No, I cannot tell you what is on the exam.',
    'Buyback is in the corner. Lower your expectations before you get there.'] });
  ik.npc(-27.4, 8, { y: LL, ry: -Math.PI / 2 }); ik.npc(-20.2, 12, { y: LL, ry: -Math.PI / 2 });
  ik.npc(-16.6, 6.5, { y: LL, ry: Math.PI / 2, name: 'First-year', say: ['It says "required". Is it actually required? Nobody will tell me.', 'I am holding $800 of books and one of them is a workbook.'] });
  ik.npc(-6, 17.8, { y: LL, pose: 'walk', speed: 0.9, path: [[-6, 17.8], [-30.5, 17.8], [-30.5, 2.2], [-6, 2.2]] });

  // ================================================================================== animation and clean-up
  function give(g, n, why, quiet) { try { if (g.fun && g.fun.award) g.fun.award(n, why, quiet ? { quiet: true, noFx: true } : undefined); } catch { /* no points system */ } }
  ik.onUpdate((dt, t) => {
    // postcard rack: spins down, then tells you what it stopped on
    if (spinV > 0) {
      spin.rotation.y += spinV * dt; spinV *= Math.exp(-0.9 * dt);
      if (spinV < 0.4) { spinV = 0; const g = ctx.game; if (g && g.hud) g.hud.toast('The rack stops on...', `"${CARDS[Math.floor(Math.random() * CARDS.length)]}"`, 3600); }
    }
    // foam finger wave
    foamT += dt; foam.rotation.z = foamT < 1.6 ? Math.sin(foamT * 12) * 0.35 * (1 - foamT / 1.6) : 0; foam.position.y = 0.5 + (foamT < 1.6 ? Math.abs(Math.sin(foamT * 6)) * 0.12 * (1 - foamT / 1.6) : 0);
    // a tee flies out of the bin
    teeT += dt; if (tee.visible) { const u = Math.min(1, teeT / 1.2); tee.position.y = 0.6 + Math.sin(u * Math.PI) * 1.5; tee.rotation.y = u * 9; tee.rotation.z = Math.sin(u * 14) * 0.3; if (u >= 1) tee.visible = false; }
    // the tower of textbooks: sways, and now and then comes down
    if (tFall >= 0) {
      tFall += dt;
      for (let k = 0; k < tN; k++) {
        const b = tower[k], p = b.m.position; b.v[1] -= 9.8 * dt; p.x += b.v[0] * dt; p.y += b.v[1] * dt; p.z += b.v[2] * dt;
        if (p.y < LL + 0.04) { p.y = LL + 0.04; b.v[0] *= 0.8; b.v[2] *= 0.8; b.v[1] = 0; b.m.rotation.x = 0; b.m.rotation.z = 0; } else { b.m.rotation.x += dt * (2 + k * 0.4); b.m.rotation.z += dt * (1 + k * 0.3); }
      }
      if (tFall > 2.8) { tFall = -1; tReset(); }
    } else for (let k = 3; k < tN; k++) tower[k].m.position.x = TW[0] + tower[k].ox + Math.sin(t * 1.7) * 0.0035 * k * (tN / 6);
    // the plush squirrel squashes when hugged, and breathes a little otherwise
    hugT += dt; { const u = Math.min(1, hugT / 0.7), k = u < 1 ? Math.sin(u * Math.PI) : 0, b = Math.sin(t * 1.8) * 0.012; squirrel.scale.set(1 + k * 0.14, 1 - k * 0.22 + b, 1 + k * 0.14); }
    // camera flash
    flashT += dt; flash.material.color.setScalar(flashT < 0.35 ? 9 * (1 - flashT / 0.35) + 1.2 : 1.2);
    // the misplaced book glints
    if (!carrying) { lost.rotation.y = t * 1.2; lost.position.y = LOST[huntAt][1] + 0.06 + Math.sin(t * 2.4) * 0.03; }
  });
  const I = ctx.game && ctx.game.interiors;
  // The camera below street level: the game's rig keeps the camera above y 0.3 (the ground outdoors), so on the lower
  // level it would pop up into the shop above. While you are down there the rig runs with everything raised by LIFT
  // and the camera is lowered again afterwards (the same fix as the basement in siebel-cs.js).
  ik.onUpdate((dt, t, game, it) => {
    const rig = game.rig;
    if (camPatch || !rig || typeof rig.update !== 'function' || !it || !it.coll) return;
    const LIFT = 20, orig = rig.update, own = Object.prototype.hasOwnProperty.call(rig, 'update');
    const proxy = { inside: (x, z, yy) => it.coll.inside(x, z, yy - LIFT) };
    camPatch = { rig, orig, own };
    rig.update = function (dt2, input, player, sprinting) {
      if (game.indoors !== it || !player || player.pos.y > -0.3 || (this.ext && this.ext.override)) return orig.call(this, dt2, input, player, sprinting);
      const coll = this.collision; this.collision = proxy; player.pos.y += LIFT; if (this.hasHead) this.headS.y += LIFT;
      try { return orig.call(this, dt2, input, player, sprinting); }
      finally { player.pos.y -= LIFT; this.headS.y -= LIFT; this.cam.position.y -= LIFT; this.collision = coll; }
    };
    if (!camExit && I && I.on) { camExit = true; I.on('exit', () => { if (!camPatch) return; const p = camPatch; camPatch = null; if (p.own) p.rig.update = p.orig; else delete p.rig.update; }); }
  });
  if (I && I.on) I.on('exit', () => {
    wear(null, null);
    if (carrying) {   // you cannot take it out of the store: it goes back where you found it
      carrying = false; if (lost.parent) lost.parent.remove(lost); ik.root.add(lost); lost.rotation.set(0, 0, 0);
      const L = LOST[huntAt]; lost.position.set(L[0], L[1], L[2]); orig['iub-lost-book'].hidden = false; orig['iub-price-4'].label = 'Check the price: MATH 241';
    }
  });
  void flags;
}
