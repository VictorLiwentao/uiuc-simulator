// University of Illinois Ice Arena (Holabird & Root, 1931), Armory Avenue: "the Big Pond".
//
// Local frame: door 0 is the middle of the glazed Armory Avenue front (z = 0), +z runs north down the rink and +x is
// WEST (your left as you walk in). The plan follows the real footprint: the main hall 41 m wide and 61 m long with the
// lobby across its south end, and the two-storey west wing (skate rental at the street end, the locker room, and the
// Zamboni garage further north). The hall is one big room under steel trusses: the ice (wider than a normal rink, as the
// real one is), the boards and glass, and the steep balconies along both sides that hang right over the boards.
//
// Things to do: rent skates and glide (momentum on the ice, see the skating block in the updater), a slap-shot
// challenge against a moving goalie, a Zamboni that comes out every so often and honks, broomball, the penalty box,
// the snack bar, and a few corners worth finding.
import * as THREE from 'three';
import { InteriorKit, mergeGeometries } from './kit.js';

export const meta = {
  id: 'ice-arena', name: 'University of Illinois Ice Arena', osm: 'w138183417',
  doors: [
    { at: [-446.45, 194.95], n: [0, 1], half: 1.7, label: 'Enter the Ice Arena' },
    { at: [-475.5, 194.9], n: [0, 1], half: 1.0, label: 'Enter the Ice Arena (skate rental)', local: [29.05, 1.2, 0] },
    { at: [-446.45, 133.0], n: [0, -1], half: 1.1, label: 'Enter the Ice Arena (north doors)', local: [0, 59.9, Math.PI] },
  ],
};

let offExit = null;

export function build(ik, ctx) {
  const PI = Math.PI, HW = 20.6, LOB = 8.0, RZ0 = 8.3, RZ1 = 61.2;
  const IX = 13.6, IZ0 = 12.4, IZ1 = 57.4, IR = 5.5, ICZ = (IZ0 + IZ1) / 2, IHZ = (IZ1 - IZ0) / 2;
  const GS = IZ0 + 3.4, GN = IZ1 - 3.4, SLAPZ = 25.6;
  const EAVE = 9.6, RIDGE = 12.6, BY = 3.3, BX = 14.3, NT = 8, TR = (HW - BX - 1.1) / NT, TH = 0.36;   // (a tier rise well under the 0.45 m step limit)
  const BLUE = '#13294b', ORANGE = '#ff5f05', CREAM = '#ebe4d2', WALLC = '#e3ddcf', STEELC = '#27466e';
  const I = ctx.interiors;
  const flag = (k) => !!(I && I.flags && I.flags[k]);
  const setFlag = (k) => { if (I && I.setFlag) I.setFlag(k, true); };
  ik.ambient = { sky: '#f3f7fc', ground: '#8f959c', k: 1.15, env: 0.3 };
  ik.keyK = 0.2; ik.exposure = 1.0;
  let seed = 90210; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  const wallX = (m, z, xa, xb, y0, y1, ops = [], o = {}) => ik.wall(m, xa, z, xb, z, y0, y1, { thick: 0.3, ...o, openings: ops.map(p => ({ at: p.c - p.w / 2 - xa, w: p.w, y0: p.y0, y1: p.y1, glass: p.glass })) });
  const wallZ = (m, x, za, zb, y0, y1, ops = [], o = {}) => ik.wall(m, x, za, x, zb, y0, y1, { thick: 0.3, ...o, openings: ops.map(p => ({ at: p.c - p.w / 2 - za, w: p.w, y0: p.y0, y1: p.y1, glass: p.glass })) });
  const npc = (x, z, o = {}, anim = null) => { ik.npc(x, z, o); const d = ik.npcs[ik.npcs.length - 1]; if (anim) d.anim = anim; return d; };
  const flat = (me, y) => { me.rotation.x = -PI / 2; me.position.y = y; return me; };

  // ================================================================== shell
  ik.floorZone([[-21, -0.4], [37.4, -0.4], [37.4, 61.6], [-21, 61.6]], 0);
  ik.floor('terrazzo', -HW, 0, HW, RZ0, 0, { walk: false });
  ik.floor({ preset: 'concrete' }, -HW, RZ0, HW, RZ1 + 0.3, 0, { walk: false, color: '#565a61' });
  ik.floor({ preset: 'matte' }, HW, -0.1, 37.05, 9.4, 0.002, { walk: false, color: '#30343a' });
  ik.floor({ preset: 'matte' }, HW, 14.8, 21.0, 17.2, 0.002, { walk: false, color: '#30343a' });
  ik.floor('concrete', HW, 36.3, 21.0, 40.9, 0.002, { walk: false });

  const cl = []; for (let z = 13.5; z < 60; z += 5.2) cl.push({ c: z, w: 2.3, y0: 7.4, y1: 9.1 });
  // south (Armory Avenue) front: the glazed entrance band, transoms of the tall windows over the lobby
  wallX('plaster', -0.15, -20.9, 37.35, 0, 3.4, [
    { c: 0, w: 3.2, y1: 2.6 }, { c: 2.5, w: 1.5, y0: 0.25, y1: 2.6 }, { c: -2.5, w: 1.5, y0: 0.25, y1: 2.6 },
    ...[-12, -7.2, 7.2, 12].map(c => ({ c, w: 2.2, y0: 2.1, y1: 3.1 })),
    { c: 29.05, w: 1.8, y1: 2.4 }, { c: 24.4, w: 2.0, y0: 1.0, y1: 2.6 }, { c: 33.7, w: 2.0, y0: 1.0, y1: 2.6 },
  ], { window: 'window', color: CREAM });
  wallZ('plaster', -20.75, -0.3, 61.5, 0, EAVE, cl, { window: 'window', color: WALLC });
  wallZ('plaster', 20.75, -0.3, 61.5, 0, EAVE, [{ c: 4.0, w: 4.4, y1: 2.7 }, { c: 16.0, w: 1.6, y1: 2.3 }, { c: 38.6, w: 4.2, y1: 3.0 }, ...cl.filter(p => Math.abs(p.c - 38.6) > 3.4)], { window: 'window', color: WALLC });
  wallX('plaster', 61.35, -20.9, 20.9, 0, EAVE, [{ c: 0, w: 2.0, y1: 2.4 }, ...[-15.6, -10.4, -5.2, 5.2, 10.4, 15.6].map(c => ({ c, w: 2.3, y0: 2.4, y1: 8.8 }))], { window: 'window', color: WALLC });
  wallX('plaster', 8.15, -HW, HW, 0, EAVE, [{ c: -4.5, w: 2.6, y1: 2.5 }, { c: 4.5, w: 2.6, y1: 2.5 }, { c: 0, w: 5.0, y0: 1.0, y1: 2.5, glass: 'glass' }], { color: WALLC });
  // sashes in the tall north windows
  for (const c of [-15.6, -10.4, -5.2, 5.2, 10.4, 15.6]) { for (let y = 3.2; y < 8.8; y += 1.07) ik.box('metal', c - 1.15, y - 0.03, 61.3, c + 1.15, y + 0.03, 61.38, { color: '#4d555a' }); for (const dx of [-0.38, 0.38]) ik.box('metal', c + dx - 0.025, 2.4, 61.3, c + dx + 0.025, 8.8, 61.38, { color: '#4d555a' }); }
  // gables and the roof deck on steel trusses
  const gable = (z, ry) => { const sh = new THREE.Shape([new THREE.Vector2(-20.9, 0), new THREE.Vector2(20.9, 0), new THREE.Vector2(0, RIDGE - EAVE + 0.05)]); ik.geo('plaster', new THREE.ShapeGeometry(sh), 0, EAVE, z, { ry, color: WALLC }); };
  gable(RZ0 + 0.002, 0); gable(RZ1 - 0.002, PI);
  const DECK = { ...ik._spec('paint'), noShadow: true };
  ik.quad(DECK, [0, RIDGE, RZ0], [HW + 0.2, EAVE, RZ0], [HW + 0.2, EAVE, RZ1], [0, RIDGE, RZ1], '#d8d2c4');
  ik.quad(DECK, [-HW - 0.2, EAVE, RZ0], [0, RIDGE, RZ0], [0, RIDGE, RZ1], [-HW - 0.2, EAVE, RZ1], '#d8d2c4');
  ik.ceilZone([[-HW, RZ0], [HW, RZ0], [HW, RZ1], [-HW, RZ1]], 11.2);
  const ytop = (x) => RIDGE - 0.12 - (RIDGE - EAVE) * Math.abs(x) / HW;
  for (let z = 12.5; z < 59; z += 7.5) {
    ik.box('steel', -HW, 9.44, z - 0.09, HW, 9.62, z + 0.09, { color: STEELC });
    for (const s of [-1, 1]) {
      ik.tube('steel', [s * HW, EAVE + 0.02, z], [0, RIDGE - 0.12, z], 0.1, 6, { color: STEELC });
      for (let k = 1; k <= 5; k++) { const x = s * k * HW / 6, x2 = s * (k - 1) * HW / 6; ik.tube('steel', [x, 9.6, z], [x, ytop(x), z], 0.05, 5, { color: STEELC }); ik.tube('steel', [x, 9.6, z], [x2, ytop(x2), z], 0.05, 5, { color: STEELC }); }
    }
    ik.tube('steel', [0, 9.6, z], [0, RIDGE - 0.12, z], 0.06, 5, { color: STEELC });
  }
  for (const x of [-17.2, -13.7, -10.3, -6.9, -3.4, 3.4, 6.9, 10.3, 13.7, 17.2]) ik.box('steel', x - 0.06, ytop(x) + 0.0, RZ0, x + 0.06, ytop(x) + 0.12, RZ1, { color: '#b9b4a8' });
  for (const x of [-8.5, 0, 8.5]) for (const z of [16.2, 23.7, 31.2, 38.7, 46.2, 53.7]) { if (x === 0 && z > 31 && z < 39) continue; ik.lightPanel(x, 9.42, z, 1.1, 1.1, { k: 4.2, color: '#f4f8ff' }); }
  // lights: the first three matter most (Low quality uses only those)
  ik.light(0, 8.6, ICZ, { color: '#f2f7ff', k: 16, dist: 48 });
  ik.light(0, 2.9, 4.0, { color: '#fff1dc', k: 5, dist: 18 });
  ik.light(0, 8.6, 19, { color: '#f2f7ff', k: 12, dist: 38 });
  ik.light(0, 8.6, 51, { color: '#f2f7ff', k: 12, dist: 38 });
  ik.light(29, 2.8, 4.5, { color: '#fff1dc', k: 5, dist: 15 });
  ik.light(29, 2.6, 16, { color: '#fff4e6', k: 5, dist: 14 });
  ik.light(24.5, 3.3, 38.6, { color: '#f4f8ff', k: 5, dist: 12 });
  ik.light(-17.5, 2.3, ICZ, { color: '#f4f8ff', k: 4, dist: 20 });

  // ================================================================== lobby
  ik.entrance({ w: 3.2, h: 2.6, thick: 0.3 });
  ik.ceiling('ceiling', -HW, 0, HW, LOB, 3.4);
  for (const x of [-14, -7, 0, 7, 14]) ik.lightPanel(x, 3.39, 4, 1.2, 0.6);
  ik.box('matte', -1.5, 0, 1.15, 1.5, 0.012, 6.0, { color: '#26282b' });
  ik.box('matte', -5.8, 0, 6.0, 5.8, 0.012, 8.3, { color: '#26282b' });
  for (const sx of [-1.7, 1.7]) ik.box('metal', sx - 0.04, 0, -0.3, sx + 0.04, 2.6, 0, { color: '#2b2d30' });
  ik.text('THE BIG POND', 0, 2.95, 7.98, { w: 4.6, h: 0.55, ry: PI, bg: BLUE, fg: ORANGE, weight: 800 });
  ik.text('RINK', -4.5, 2.78, 7.98, { w: 1.3, h: 0.34, ry: PI, bg: '#1d1f21', fg: '#ffffff' });
  ik.text('RINK', 4.5, 2.78, 7.98, { w: 1.3, h: 0.34, ry: PI, bg: '#1d1f21', fg: '#ffffff' });
  ik.text('SKATE RENTAL', 20.57, 2.98, 4.0, { w: 3.2, h: 0.42, ry: -PI / 2, bg: ORANGE, fg: '#ffffff', weight: 800 });
  // snack bar (east end)
  ik.counter(-14.4, 4.0, 5.0, -PI / 2, { bodyColor: BLUE, top: 'steel' });
  ik.box('steel', -20.55, 0, 1.4, -19.85, 0.92, 6.6, { color: '#b8bcc0', collide: true });
  ik.box('glass', -20.45, 0.92, 1.7, -19.95, 1.62, 2.5); ik.box('glow', -20.4, 0.93, 1.75, -20.0, 1.2, 2.45, { color: new THREE.Color('#ffd25a').multiplyScalar(1.5) });
  ik.box('metal', -20.47, 1.62, 1.68, -19.93, 1.72, 2.52, { color: '#c8102e' });
  for (const z of [3.3, 3.75]) { ik.cyl('steel', -20.2, 0.92, z, 0.16, 0.16, 0.55, { color: '#d9dcdf' }); ik.cyl('plastic', -20.2, 1.47, z, 0.17, 0.17, 0.05, { color: '#3b2a20' }); }
  ik.box('glass', -20.45, 0.92, 4.5, -19.95, 1.5, 5.4); ik.box('glow', -20.42, 0.93, 4.55, -20.0, 0.97, 5.35, { color: new THREE.Color('#ff9a3c').multiplyScalar(1.6) });
  for (let k = 0; k < 4; k++) ik.geo('matte', new THREE.TorusGeometry(0.07, 0.025, 6, 12), -20.2, 1.15 + (k % 2) * 0.16, 4.7 + k * 0.17, { color: '#a8763f', ry: PI / 2 });
  ik.fridge(-20.2, 7.25, 0.8, PI / 2);
  ik.menuBoard(-20.57, 2.45, 4.0, 3.8, 1.3, 'BIG POND SNACK BAR', [['Hot chocolate', '2'], ['Soft pretzel', '2'], ['Rink nachos', '3'], ['Blue slush', '2'], ['Popcorn', '1'], ['Coffee', '1']], PI / 2, { accent: '#ffb347' });
  npc(-16.4, 4.0, { ry: PI / 2, pose: 'serve', name: 'Snack bar', say: ['Hot chocolate is the best seller in July and in January.', 'The pretzels are warm. The rink is not. That is the whole business model.', 'Blue slush turns your tongue the colour of the Zamboni.'] });
  for (const [tx, tz] of [[-9, 2.3], [-9, 5.6]]) { ik.roundTable(tx, tz, 0.45, { topColor: '#d9d4c8' }); ik.chair(tx - 0.8, tz, PI / 2, { color: BLUE }); ik.chair(tx + 0.8, tz, -PI / 2, { color: ORANGE }); }
  npc(-9.8, 2.3, { ry: PI / 2, pose: 'sit', name: 'Skater on a break', say: ['My ankles need ten minutes and a pretzel.', 'They call it the Big Pond because the ice is wider than a regular rink. More room to fall.'] });
  // trophy case and notices on the street wall
  ik.box('wood', -11.6, 0, 0.02, -8.3, 0.75, 0.55, { color: '#6b4a32', collide: true });
  ik.box('glass', -11.6, 0.75, 0.05, -8.3, 2.0, 0.55); ik.box('wood', -11.65, 2.0, 0.02, -8.25, 2.08, 0.6, { color: '#6b4a32' });
  for (let k = 0; k < 5; k++) { const x = -11.2 + k * 0.62, h = 0.28 + (k % 3) * 0.12; ik.cyl('chrome', x, 0.76, 0.3, 0.07, 0.09, 0.06, { color: '#3a2a1a' }); ik.cyl('metal', x, 0.82, 0.3, 0.02, 0.03, h, { color: '#e2b53a' }); ik.geo('metal', new THREE.SphereGeometry(0.09, 10, 8), x, 0.86 + h + 0.05, 0.3, { color: '#e2b53a', scale: [1, 1.2, 1] }); }
  ik.text('ILLINI HOCKEY', -9.95, 1.82, 0.08, { w: 2.4, h: 0.22, bg: BLUE, fg: ORANGE });
  ik.text('', 9.6, 1.55, 0.02, { w: 2.6, h: 1.5, bg: '#f4f1e8', lines: [''], draw: (g, W, H) => {
    g.fillStyle = BLUE; g.fillRect(0, 0, W, H * 0.2); g.fillStyle = '#fff'; g.font = `800 ${H * 0.12}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('THIS WEEK ON THE ICE', W / 2, H * 0.11);
    g.textAlign = 'left'; g.font = `600 ${H * 0.075}px system-ui, sans-serif`;
    [['Public skate', 'daily 12:30 and 7:30'], ['Learn to Skate', 'Sat 10:00'], ['Illini Hockey', 'Fri and Sat 7:30'], ['Broomball league', 'Thu 9:00 pm'], ['Figure skating club', 'Tue 6:00'], ['Zamboni', 'whenever it feels like it']].forEach(([a, b], i) => { g.fillStyle = '#1d1f21'; g.fillText(a, W * 0.06, H * (0.32 + i * 0.11)); g.fillStyle = '#b3470a'; g.fillText(b, W * 0.5, H * (0.32 + i * 0.11)); });
  } });
  ik.text('', 4.7, 1.6, 0.02, { w: 0.8, h: 0.56, bg: '#6a4b22', fg: '#f1dca0', lines: ['UNIVERSITY OF ILLINOIS', 'ICE ARENA', '1931'], size: 0.2 });
  ik.spot('plaque', 4.7, 0.9, 'Read the plaque', (g) => g.hud.toast('Ice Arena, 1931', ['Designed by Holabird and Root of Chicago and opened in 1931, one of the oldest college rinks in the country.', 'The ice sheet is wider than a standard rink, so everyone calls it the Big Pond.', 'The balconies hang right over the boards: the front row can look straight down on the ice.'][(plaqueN++) % 3], 5200), { r: 1.4 });
  let plaqueN = 0;
  // benches for lacing up
  const bench = (x0, z0, x1, z1, col = '#8a6a48') => { ik.box('wood', x0, 0.4, z0, x1, 0.46, z1, { color: col }); const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, lx = x1 - x0 > z1 - z0; for (const s of [-0.8, 0.8]) { if (lx) ik.box('metal', mx + s * (x1 - x0) / 2 - 0.03, 0, z0 + 0.04, mx + s * (x1 - x0) / 2 + 0.03, 0.4, z1 - 0.04, { color: '#2b2d30' }); else ik.box('metal', x0 + 0.04, 0, mz + s * (z1 - z0) / 2 - 0.03, x1 - 0.04, 0.4, mz + s * (z1 - z0) / 2 + 0.03, { color: '#2b2d30' }); } ik.solidBox(x0, z0, x1, z1, 0, 0.5); };
  bench(11.0, 2.2, 14.4, 2.62); bench(11.0, 5.4, 14.4, 5.82);
  npc(12.2, 2.4, { ry: 0, pose: 'sit', name: 'First-timer', say: ['How tight is too tight? I can no longer feel my toes, so: this tight.', 'I was told the wall is my friend. I plan to be very friendly.'] });
  npc(2.3, 6.2, { ry: PI, pose: 'stand', name: 'Rink guard', say: ['Welcome to the Big Pond. Skate rental is through the west doors, the ice is straight ahead.', 'When the Zamboni comes out, give it room. It does not brake for anybody.', 'Slap-shot challenge is at the orange dot. The goalie has not had a day off since 1931.', 'Skate a full lap round the outside and the scoreboard times you.'] });
  for (const [x0, x1] of [[-HW, -5.9], [-3.1, -2.6], [2.6, 3.1], [5.9, HW]]) { ik.box('paint', x0, 0, 7.965, x1, 1.0, 8.0, { color: BLUE }); ik.box('paint', x0, 1.0, 7.96, x1, 1.07, 8.0, { color: ORANGE }); }
  [[9, 'PUBLIC SKATE', 'every day · all welcome', [BLUE, '#9cc4e4', '#ffffff']], [11.6, 'HOCKEY NIGHT', 'Fridays 7:30', [ORANGE, BLUE, '#ffffff']], [14.2, 'SINCE 1931', 'the Big Pond', ['#3b2a20', '#e2b53a', '#f4ead8']],
    [-9, 'ICE SHOW', 'figure skating club · spring', ['#5a2a6b', '#f6c343', '#ffffff']], [-11.6, 'BROOMBALL', 'sign up at the rental desk', ['#1f5d3a', '#f6c343', '#ffffff']], [-14.2, 'LEARN TO SKATE', 'six weeks · you will fall less', [BLUE, ORANGE, '#ffffff']]]
    .forEach(([x, title, sub, colors]) => ik.poster(x, 2.0, 7.955, 1.1, 1.5, PI, { title, sub, colors }));
  [[16, 'SECTION A', 'east balcony'], [27, 'HOME BENCH', 'Illini'], [48, 'VISITORS', 'good luck'], [56, 'BROOMBALL', 'sticks in the corner']].forEach(([z, title, sub]) => ik.poster(-HW + 0.02, 2.1, z, 1.3, 1.5, PI / 2, { title, sub, colors: [BLUE, ORANGE, '#ffffff'] }));
  [[12, 'SECTION B', 'west balcony'], [26, 'LOCKER ROOMS', 'players only (and you)'], [32, 'ZAMBONI', 'crossing ahead'], [50, 'THE BIG POND', 'wider than your rink']].forEach(([z, title, sub]) => ik.poster(HW - 0.07, 2.1, z, 1.3, 1.5, -PI / 2, { title, sub, colors: [ORANGE, BLUE, '#ffffff'] }));
  ik.plant(18.6, 0.8); ik.plant(-18.9, 0.8); ik.bin(6.6, 7.6); ik.bin(-6.6, 7.6);

  // ================================================================== west wing: skate rental
  ik.entrance({ x: 29.05, w: 1.8, h: 2.4, thick: 0.3 }); ik.exits[ik.exits.length - 1].door = 1;
  wallZ('plaster', 37.2, -0.3, 9.7, 0, 3.2, [], { color: CREAM });
  wallX('plaster', 9.55, 20.9, 37.35, 0, 3.2, [], { color: CREAM });
  ik.ceiling('ceiling', HW + 0.3, 0, 37.05, 9.4, 3.2);
  for (const x of [24.5, 29, 33.5]) ik.lightPanel(x, 3.19, 3.6, 1.2, 0.6);
  ik.counter(30.5, 6.3, 9.0, 0, { bodyColor: '#3a4f73', top: 'wood' });
  ik.box('paint', 26.0, 2.1, 5.97, 35.0, 3.2, 6.25, { color: '#f4f1e8' });
  ik.text('SKATE RENTAL', 30.5, 2.75, 5.95, { w: 4.0, h: 0.5, ry: PI, bg: BLUE, fg: '#ffffff', weight: 800 });
  ik.text('Sizes 4 to 15  ·  hockey or figure  ·  free with a smile', 30.5, 2.33, 5.95, { w: 4.0, h: 0.24, ry: PI, bg: '#f4f1e8', fg: '#1d1f21', weight: 600 });
  // the wall of skates
  for (let r = 0; r <= 5; r++) ik.box('wood', 22.0, 0.36 + r * 0.42, 9.0, 36.6, 0.39 + r * 0.42, 9.4, { color: '#8f7350' });
  for (let c = 0; c <= 21; c++) ik.box('wood', 22.0 + c * 0.695 - 0.015, 0.36, 9.0, 22.0 + c * 0.695 + 0.015, 2.49, 9.4, { color: '#8f7350' });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 21; c++) {
    if (rnd() < 0.18) continue;
    const x = 22.35 + c * 0.695, y = 0.42 + r * 0.42, col = ['#1c1d20', '#f1eee6', '#5a3b26', '#1c1d20'][Math.floor(rnd() * 4)];
    ik.box('leather', x - 0.13, y + 0.04, 9.08, x + 0.13, y + 0.2, 9.3, { color: col }); ik.box('leather', x - 0.13, y + 0.2, 9.2, x + 0.02, y + 0.3, 9.3, { color: col });
    ik.box('chrome', x - 0.15, y, 9.1, x + 0.15, y + 0.04, 9.13);
  }
  ik.box('metal', 35.3, 0, 7.3, 36.6, 0.95, 8.5, { color: '#51606e', collide: true }); ik.cyl('steel', 35.95, 0.95, 7.9, 0.22, 0.22, 0.12, { color: '#c9ccd0' }); ik.text('SHARPENING', 35.95, 0.6, 7.28, { w: 1.1, h: 0.2, ry: PI, bg: '#1d1f21', fg: '#ffd25a' });
  bench(22.3, 2.0, 25.9, 2.42); bench(22.3, 4.2, 25.9, 4.62); bench(32.2, 2.0, 35.8, 2.42); bench(32.2, 4.2, 35.8, 4.62);
  npc(30.5, 7.45, { ry: PI, pose: 'serve', name: 'Skate rental', say: ['Size? No, your SHOE size. Skates run small, feelings run large.', 'Hockey skates turn quicker. Figure skates have the toe pick. Ask me how I know about the toe pick.', 'Bring them back in one piece. You too.'] });
  npc(24.1, 2.2, { ry: PI, pose: 'sit', name: 'Hockey parent', say: ['Six a.m. ice time builds character. Mostly mine.'] });
  ik.poster(37.03, 1.7, 2.2, 0.9, 1.25, -PI / 2, { title: 'LEARN TO SKATE', sub: 'Saturdays · all ages', colors: [BLUE, '#9cc4e4', '#ffffff'] });
  ik.poster(37.03, 1.7, 4.4, 0.9, 1.25, -PI / 2, { title: 'ILLINI HOCKEY', sub: 'Friday 7:30 · the Big Pond', colors: [ORANGE, BLUE, '#ffffff'] });
  ik.poster(37.03, 1.7, 6.6, 0.9, 1.25, -PI / 2, { title: 'BROOMBALL', sub: 'IM league · shoes only', colors: ['#1f5d3a', '#f6c343', '#ffffff'] });

  // ================================================================== the rink
  // ice sheet: one canvas (lines, circles, creases, the orange dot for the slap-shot challenge)
  {
    const cv = document.createElement('canvas'), S = 20; cv.width = Math.round(2 * IX * S); cv.height = Math.round((IZ1 - IZ0) * S);
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, X = (x) => (x + IX) * S, Z = (z) => (z - IZ0) * S, r = IR * S;
    g.beginPath(); g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.closePath();
    g.fillStyle = '#eef5fa'; g.fill(); g.clip();
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, rr = 40 + rnd() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.5)' : 'rgba(190,212,228,0.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    g.strokeStyle = 'rgba(140,168,190,0.22)'; g.lineWidth = 1;
    for (let i = 0; i < 320; i++) { const x = rnd() * W, y = rnd() * H, rr = 30 + rnd() * 160, a = rnd() * 6.28; g.beginPath(); g.arc(x, y, rr, a, a + 0.3 + rnd() * 0.9); g.stroke(); }
    const line = (z, col, w) => { g.fillStyle = col; g.fillRect(0, Z(z) - w / 2, W, w); };
    const RED = '#d2212d', BL = '#1f4fa8';
    line(GS, RED, 2); line(GN, RED, 2); line(ICZ - 7.6, BL, 6); line(ICZ + 7.6, BL, 6); line(ICZ, RED, 6);
    g.lineWidth = 3;
    g.strokeStyle = BL; g.beginPath(); g.arc(X(0), Z(ICZ), 4.5 * S, 0, 6.2832); g.stroke();
    for (const sx of [-6.6, 6.6]) for (const zz of [GS + 6.2, GN - 6.2]) { g.strokeStyle = RED; g.beginPath(); g.arc(X(sx), Z(zz), 4.5 * S, 0, 6.2832); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(X(sx), Z(zz), 0.3 * S, 0, 6.2832); g.fill(); }
    for (const sx of [-6.6, 6.6]) for (const zz of [ICZ - 6.2, ICZ + 6.2]) { g.fillStyle = RED; g.beginPath(); g.arc(X(sx), Z(zz), 0.3 * S, 0, 6.2832); g.fill(); }
    g.fillStyle = 'rgba(70,140,220,0.4)'; g.strokeStyle = RED; g.lineWidth = 2;
    g.beginPath(); g.arc(X(0), Z(GS), 1.8 * S, 0, PI); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(X(0), Z(GN), 1.8 * S, PI, 2 * PI); g.closePath(); g.fill(); g.stroke();
    blockI(g, X(0), Z(ICZ), 3.4 * S, ORANGE, BLUE);
    g.strokeStyle = ORANGE; g.lineWidth = 4; g.beginPath(); g.arc(X(0), Z(SLAPZ), 0.55 * S, 0, 6.2832); g.stroke(); g.fillStyle = 'rgba(255,95,5,0.25)'; g.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const ice = new THREE.Mesh(new THREE.PlaneGeometry(2 * IX, IZ1 - IZ0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0, alphaTest: 0.5, envMapIntensity: 1.1 }));
    ice.rotation.x = -PI / 2; ice.position.set(0, 0.012, ICZ); ice.receiveShadow = true; ice.name = 'ice'; ik.root.add(ice);
  }
  // signed distance to the edge of the ice (negative on it): a rounded rectangle
  const sd = (x, z) => { const qx = Math.abs(x) - (IX - IR), qz = Math.abs(z - ICZ) - (IHZ - IR); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - IR; };
  const GATES = [[-1, 18.6, 20.8], [1, 18.6, 20.8], [1, 36.8, 40.4]];        // [side (sign of x), z0, z1] openings in the boards
  const inGate = (x, z) => GATES.some(([s, a, b]) => x * s > IX - 1.2 && z > a + 0.38 && z < b - 0.38);
  // boards, kick plate, cap rail, glass, and a fat collider behind them
  const board = (ax, az, bx, bz, top) => {
    ik.wall('plastic', ax, az, bx, bz, 0, 1.07, { thick: 0.14, color: '#f5f7f9', collide: false });
    ik.wall('plastic', ax, az, bx, bz, 0, 0.2, { thick: 0.17, color: '#f2c230', collide: false });
    ik.wall('plastic', ax, az, bx, bz, 1.07, 1.13, { thick: 0.19, color: BLUE, collide: false });
    ik.wall('glass', ax, az, bx, bz, 1.13, top, { thick: 0.03, collide: false });
    const mx = (ax + bx) / 2, mz = (az + bz) / 2; let nx = -(bz - az), nz = bx - ax; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    if (nx * mx + nz * (mz - ICZ) < 0) { nx = -nx; nz = -nz; }
    ik.solid([[ax - nx * 0.08, az - nz * 0.08], [bx - nx * 0.08, bz - nz * 0.08], [bx + nx * 0.5, bz + nz * 0.5], [ax + nx * 0.5, az + nz * 0.5]], 0, 2.4);
  };
  for (const s of [-1, 1]) {
    const cuts = [IZ0 + IR]; for (const [gs, a, b] of GATES) if (gs === s) cuts.push(a, b); cuts.push(IZ1 - IR);
    for (let i = 0; i < cuts.length; i += 2) board(s * IX, cuts[i], s * IX, cuts[i + 1], 2.3);
    for (const [gs, a, b] of GATES) if (gs === s) for (const z of [a, b]) ik.cyl('steel', s * IX, 0, z, 0.06, 0.06, 2.3, { color: '#9aa0a6', seg: 8 });
    for (const zc of [IZ0 + IR, IZ1 - IR]) for (let k = 0; k < 8; k++) {
      const a0 = k / 8 * PI / 2, a1 = (k + 1) / 8 * PI / 2, dz = zc < ICZ ? -1 : 1;
      board(s * (IX - IR + IR * Math.cos(a0)), zc + dz * IR * Math.sin(a0), s * (IX - IR + IR * Math.cos(a1)), zc + dz * IR * Math.sin(a1), 3.0);
    }
  }
  board(-(IX - IR), IZ0, IX - IR, IZ0, 3.0); board(-(IX - IR), IZ1, IX - IR, IZ1, 3.0);
  for (const s of [-1, 1]) for (let z = IZ0 + IR + 2.4; z < IZ1 - IR; z += 2.4) { if (GATES.some(([gs, a, b]) => gs === s && z > a - 0.2 && z < b + 0.2)) continue; ik.box('steel', s * IX - 0.03, 1.13, z - 0.03, s * IX + 0.03, 2.3, z + 0.03, { color: '#c4c8cc' }); }
  // board adverts (plain lettering, all made up or the arena's own)
  const AD = [['ILLINI HOCKEY', BLUE, ORANGE], ['THE BIG POND', '#ffffff', BLUE], ['QUAD SQUIRREL ACORN CO.', '#f6c343', '#3b2a20'], ['GO ILLINI', ORANGE, '#ffffff'], ['CAMPUSTOWN SKATE SHARPENING', '#ffffff', '#c8102e'], ['LEARN TO SKATE', '#9cc4e4', BLUE], ['BROOMBALL THURSDAYS', '#1f5d3a', '#f6c343'], ['HOT CHOCOLATE IN THE LOBBY', '#3b2a20', '#ffe9c4']];
  let adN = 0;
  for (const s of [-1, 1]) for (const z of [24.5, 29.5, 34.3, 43.6, 48.4]) { const [t, bg, fg] = AD[adN++ % AD.length]; ik.text(t, s * (IX - 0.075), 0.64, z, { w: 3.6, h: 0.62, px: 96, ry: -s * PI / 2, bg, fg, weight: 800 }); }
  for (const [x, z, ry] of [[-4.5, IZ0 + 0.075, 0], [4.5, IZ0 + 0.075, 0], [-4.5, IZ1 - 0.075, PI], [4.5, IZ1 - 0.075, PI]]) { const [t, bg, fg] = AD[adN++ % AD.length]; ik.text(t, x, 0.64, z, { w: 3.6, h: 0.62, px: 96, ry, bg, fg, weight: 800 }); }
  // goals
  const NET = { clear: 0.42, rough: 0.9, color: '#ffffff' };
  const goal = (gz, d) => {
    const bz = gz - d * 1.0, R = '#c8102e';
    for (const sx of [-0.915, 0.915]) { ik.tube('plastic', [sx, 0, gz], [sx, 1.22, gz], 0.04, 8, { color: R }); ik.tube('plastic', [sx, 1.22, gz], [sx * 0.85, 0.95, bz], 0.025, 6, { color: '#e9e9e9' }); ik.tube('plastic', [sx, 0.03, gz], [sx * 0.85, 0.03, bz], 0.025, 6, { color: '#e9e9e9' }); ik.quad(NET, [sx, 0, gz], [sx * 0.85, 0, bz], [sx * 0.85, 0.95, bz], [sx, 1.22, gz]); }
    ik.tube('plastic', [-0.915, 1.22, gz], [0.915, 1.22, gz], 0.04, 8, { color: R }); ik.tube('plastic', [-0.78, 0.03, bz], [0.78, 0.03, bz], 0.025, 6, { color: '#e9e9e9' }); ik.tube('plastic', [-0.78, 0.95, bz], [0.78, 0.95, bz], 0.025, 6, { color: '#e9e9e9' });
    ik.quad(NET, [-0.78, 0, bz], [0.78, 0, bz], [0.78, 0.95, bz], [-0.78, 0.95, bz]); ik.quad(NET, [-0.915, 1.22, gz], [0.915, 1.22, gz], [0.78, 0.95, bz], [-0.78, 0.95, bz]);
    ik.solidBox(-1.0, Math.min(gz, bz), 1.0, Math.max(gz, bz), 0, 1.3);
  };
  goal(GS, 1); goal(GN, -1);
  const lampM = () => new THREE.MeshBasicMaterial({ color: '#3a0d0d' });
  const lampS = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), lampM()); lampS.position.set(0, 3.25, IZ0 + 0.05); ik.root.add(lampS);
  const lampN = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), lampM()); lampN.position.set(0, 3.25, IZ1 - 0.05); ik.root.add(lampN);
  for (const z of [IZ0, IZ1]) ik.cyl('steel', 0, 3.0, z, 0.03, 0.03, 0.12, { color: '#777' });
  // pucks waiting at the orange dot
  for (let k = 0; k < 5; k++) ik.cyl('plastic', -1.1 + k * 0.18, 0.013, SLAPZ + 0.9, 0.038, 0.038, 0.026, { color: '#111214', seg: 10 });

  // ---- balconies: steep bleachers hanging over both sides, stairs up from the south end
  const tierY = (k) => BY + k * TH, tierX = (k) => BX + 1.1 + k * TR;      // tier k (1..NT) runs tierX(k-1)..tierX(k)
  for (const s of [-1, 1]) {
    const X = (a, b) => s > 0 ? [a, b] : [-b, -a];
    { const [a, b] = X(13.5, HW); ik.floor('concrete', a, RZ0, b, 10.6, BY, { thick: 0.3, color: '#b3b0a8' }); }
    { const [a, b] = X(BX, BX + 1.1); ik.floor('concrete', a, 10.6, b, RZ1, BY, { thick: 0.7, color: '#b3b0a8' }); }
    for (let k = 1; k <= NT; k++) { const [a, b] = X(tierX(k - 1), tierX(k)); ik.floor('concrete', a, 10.6, b, RZ1, tierY(k), { thick: 0.75, color: k % 2 ? '#a9a69e' : '#b6b3ab' }); const [pa, pb] = X(tierX(k - 1), tierX(k - 1) + 0.3); ik.box('wood', pa, tierY(k), 10.7, pb, tierY(k) + 0.08, RZ1 - 0.1, { color: k % 2 ? '#2a4f86' : '#d8641a' }); }
    { const [a, b] = X(BX + 1.1, HW); ik.solidBox(a, 10.45, b, 10.75, BY - 0.3, 7.6); ik.box('plaster', a, BY, 10.55, b, tierY(NT) + 1.0, 10.65, { color: WALLC }); }
    // front: fascia in blue and orange, pipe rail
    { const [a, b] = X(BX - 0.08, BX); ik.box('paint', a, BY - 0.7, 10.6, b, BY + 0.45, RZ1, { color: BLUE }); const [c, d] = X(BX - 0.09, BX - 0.07); ik.box('paint', c, BY - 0.12, 10.6, d, BY + 0.05, RZ1, { color: ORANGE }); }
    ik.tube('steel', [s * (BX - 0.04), BY + 1.05, 10.6], [s * (BX - 0.04), BY + 1.05, RZ1], 0.03, 8); ik.tube('steel', [s * (BX - 0.04), BY + 0.75, 10.6], [s * (BX - 0.04), BY + 0.75, RZ1], 0.02, 6);
    for (let z = 10.6; z <= RZ1; z += 2.3) ik.tube('steel', [s * (BX - 0.04), BY + 0.45, z], [s * (BX - 0.04), BY + 1.05, z], 0.022, 6);
    ik.solid([[s * (BX - 0.2), 10.6], [s * (BX + 0.1), 10.6], [s * (BX + 0.1), RZ1], [s * (BX - 0.2), RZ1]], BY - 0.3, BY + 1.1);
    ik.railing(s * 13.5, 10.6, s * BX, 10.6, BY, { glass: false }); ik.railing(s * 13.5, 10.1, s * 13.5, 10.6, BY, { glass: false });
    // stairs along the lobby wall, with blocks under the high part so nobody walks through them
    { const [a, b] = X(7.0, 13.5); ik.stairs(a, RZ0 + 0.1, b, 10.05, 0, BY, s > 0 ? '+x' : '-x', { mat: 'concrete', color: '#9d9a93', rail: 'right' }); }
    for (let x = 7.0; x < 13.5; x += 0.5) { const y1 = (x - 7.0) / 6.5 * BY - 0.15; if (y1 > 0.4) { const [a, b] = X(x, x + 0.5); ik.solidBox(a, RZ0, b, 10.05, 0, y1); } }
    // columns under the balcony front, light strips on its underside
    for (const z of [14, 23, 30, 35, 42.5, 50, 57]) ik.cyl('steel', s * 14.9, 0, z, 0.11, 0.11, BY - 0.7, { color: STEELC, seg: 10, collide: true });
    for (let z = 15; z < 60; z += 7.5) ik.lightPanel(s * 17.6, BY - 0.76, z, 0.3, 1.6, { k: 2.6 });
    ik.box('paint', s * (HW - 0.03) - 0.02, 0, RZ0, s * (HW - 0.03) + 0.02, 1.1, s > 0 ? 15.2 : RZ1, { color: BLUE });
    if (s > 0) { ik.box('paint', HW - 0.05, 0, 16.8, HW - 0.01, 1.1, 36.5, { color: BLUE }); ik.box('paint', HW - 0.05, 0, 40.7, HW - 0.01, 1.1, RZ1, { color: BLUE }); }
  }
  // people in the stands (they cheer when anybody scores)
  const fan = (s, k, z, say) => npc(s * (tierX(k - 1) + 0.2), z, { y: tierY(k - 1), ry: -s * PI / 2, pose: 'sit', name: say ? 'Fan in the balcony' : undefined, say }, 'fan');
  fan(1, 2, 22.0, ['Best seats on campus: lean forward and you are basically on the ice.', 'The balcony is so steep my knees are in row one and my ears are in row two.']);
  fan(1, 3, 23.2); fan(1, 1, 36.4); fan(-1, 2, 30.0, ['I come for the hockey and stay for the Zamboni.', 'If you score on that goalie I will personally start the wave.']);
  fan(-1, 4, 31.1); fan(-1, 1, 45.0);
  ik.spot('nosebleed', -20.0, 59.6, 'Sit in the top row', (g) => {
    if (!flag('ice.top')) { setFlag('ice.top'); g.fun.award(8, 'Top row of the Big Pond'); g.hud.toast('Row 8, seat 1', 'The whole rink at your feet, and a pigeon nesting in truss six. You found the far corner.', 4600); }
    else g.hud.toast('Row 8, seat 1', ['From up here the Zamboni looks like a very slow, very determined toaster.', 'You can see every line on the ice and exactly one lost glove.'][topN++ % 2], 3800);
  }, { y: tierY(NT), r: 1.8 });
  let topN = 0;

  // centre-hung scoreboard (drawn again when a number changes), banners
  const sbCv = document.createElement('canvas'); sbCv.width = 512; sbCv.height = 256;
  const sbTex = new THREE.CanvasTexture(sbCv); sbTex.colorSpace = THREE.SRGBColorSpace;
  { const faces = [0, 1, 2, 3].map(i => { const g = new THREE.PlaneGeometry(3.6, 1.8); g.translate(0, 0, 1.93); g.rotateY(i * PI / 2); return g; });
    const sb = new THREE.Mesh(mergeGeometries(faces), new THREE.MeshBasicMaterial({ map: sbTex, color: new THREE.Color(1.25, 1.25, 1.25) })); sb.position.set(0, 7.45, ICZ); sb.name = 'scoreboard'; ik.root.add(sb);
    ik.box('matte', -1.9, 6.4, ICZ - 1.9, 1.9, 8.5, ICZ + 1.9, { color: '#14161a' });
    for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) ik.tube('steel', [x, 8.5, ICZ + z], [x * 0.3, 9.5, ICZ + 0.1], 0.025, 5); }
  const SB = { you: 0, goalie: 0, msg: 'PUBLIC SKATE', clock: 20 * 60, pen: 0, last: '' };
  const drawSB = () => {
    const mm = SB.pen > 0 ? Math.ceil(SB.pen * 6) : Math.floor(SB.clock), key = [SB.you, SB.goalie, SB.msg, mm, SB.pen > 0].join('|'); if (key === SB.last) return; SB.last = key;
    const g = sbCv.getContext('2d'); g.fillStyle = '#07090c'; g.fillRect(0, 0, 512, 256); g.strokeStyle = ORANGE; g.lineWidth = 6; g.strokeRect(3, 3, 506, 250);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ORANGE; g.font = '800 26px system-ui, sans-serif'; g.fillText('THE BIG POND', 256, 28);
    g.fillStyle = '#e8ecf2'; g.font = '700 24px system-ui, sans-serif'; g.fillText('YOU', 96, 70); g.fillText('GOALIE', 416, 70);
    g.fillStyle = '#ff4d3d'; g.font = '800 92px system-ui, sans-serif'; g.fillText(String(SB.you), 96, 138); g.fillText(String(SB.goalie), 416, 138);
    g.fillStyle = SB.pen > 0 ? '#ff4d3d' : '#ffd25a'; g.font = '800 58px system-ui, sans-serif'; g.fillText(`${Math.floor(mm / 60)}:${String(mm % 60).padStart(2, '0')}`, 256, 124);
    g.fillStyle = '#9fb2c9'; g.font = '700 18px system-ui, sans-serif'; g.fillText(SB.pen > 0 ? 'PENALTY' : 'PERIOD 2', 256, 78);
    g.fillStyle = '#7fd0ff'; g.font = '800 30px system-ui, sans-serif'; g.fillText(SB.msg, 256, 216);
    sbTex.needsUpdate = true;
  };
  drawSB();
  const banner = (lines, x, y, z, ry, bg, fg, w = 1.7, h = 2.3) => ik.text('', x, y, z, { w, h, ry, bg, fg, lines, px: 256, weight: 800, size: 0.5 / lines.length });
  banner(['ILLINI', 'HOCKEY', 'NATIONAL', 'CHAMPIONS', '2005'], -9.5, 8.15, 49.8, PI, BLUE, ORANGE);
  banner(['ILLINI', 'HOCKEY', 'NATIONAL', 'CHAMPIONS', '2008'], -5.6, 8.15, 49.8, PI, BLUE, ORANGE);
  banner(['FIGURE', 'SKATING', 'CLUB'], 5.6, 8.15, 49.8, PI, ORANGE, '#ffffff');
  banner(['BROOMBALL', 'SHOES ONLY', 'SINCE', 'FOREVER'], 9.5, 8.15, 49.8, PI, '#1f5d3a', '#f6c343');
  ik.text('ILLINOIS', 0, 6.3, RZ0 + 0.02, { w: 15, h: 2.4, bg: BLUE, fg: ORANGE, weight: 900, px: 160 });
  ik.text('HOME OF FIGHTING ILLINI HOCKEY  ·  THE BIG POND  ·  EST. 1931', 0, 4.75, RZ0 + 0.02, { w: 15, h: 0.5, bg: ORANGE, fg: '#ffffff', weight: 800, px: 64 });

  // team benches and the penalty box (east side), coach
  bench(-16.0, 24.0, -15.55, 30.0, '#2a4f86'); bench(-16.0, 39.6, -15.55, 45.6, '#d8641a');
  ik.box('plastic', -16.6, 0, 33.3, -13.75, 1.1, 33.4, { color: '#f5f7f9', collide: true }); ik.box('plastic', -16.6, 0, 36.4, -13.75, 1.1, 36.5, { color: '#f5f7f9', collide: true });
  ik.box('glass', -16.6, 1.1, 33.34, -13.75, 2.1, 33.36); ik.box('glass', -16.6, 1.1, 36.44, -13.75, 2.1, 36.46);
  bench(-15.9, 33.7, -15.5, 36.1, '#c8102e');
  ik.text('PENALTY BOX', -16.62, 2.35, 34.9, { w: 2.6, h: 0.4, ry: -PI / 2, bg: '#c8102e', fg: '#ffffff', weight: 800 });
  ik.text('PENALTY BOX', -13.9, 2.35, 34.9, { w: 2.6, h: 0.4, ry: PI / 2, bg: '#c8102e', fg: '#ffffff', weight: 800 });
  ik.box('metal', -16.62, 2.1, 33.55, -13.88, 2.14, 33.6, { color: '#555' }); ik.box('metal', -16.62, 2.1, 36.2, -13.88, 2.14, 36.25, { color: '#555' });
  for (const z of [33.57, 36.22]) for (const x of [-16.6, -13.9]) ik.tube('metal', [x, 0, z], [x, 2.56, z], 0.025, 6, { color: '#555' });
  npc(-17.2, 27.0, { ry: PI / 2, pose: 'stand', name: 'Coach', say: ['Short shifts! Thirty seconds, then off. You too, visitor.', 'Keep your head up through the middle. The Zamboni keeps its head up for nobody.', 'We skate hard, we finish checks, we return the rental skates.'] });
  // broomball corner (north-east) and a few things along the north end
  for (let k = 0; k < 4; k++) { const x = -19.9 + k * 0.22, z = 60.9 - k * 0.1; ik.tube('wood', [x, 0.02, z - 0.5], [x - 0.1, 1.35, z + 0.15], 0.018, 6, { color: '#c9a36d' }); ik.box('plastic', x - 0.09, 0, z - 0.62, x + 0.09, 0.07, z - 0.4, { color: ['#ff5f05', '#1f63c6', '#2e9e5b', '#ff5f05'][k] }); }
  ik.text('', -18.4, 1.75, 61.18, { w: 2.2, h: 0.9, ry: PI, bg: '#1f5d3a', fg: '#f6c343', lines: ['BROOMBALL', 'grab a stick · shoes only', 'either net counts'], size: 0.2 });
  bench(-6, 60.4, -1.6, 60.8); bench(1.6, 60.4, 6, 60.8);
  ik.text('EXIT', 0, 2.62, 61.18, { w: 0.9, h: 0.3, ry: PI, bg: '#0f6b2f', fg: '#ffffff', glow: 1.3 });
  // north doors (door 2): daylight beyond, the way out
  ik.quad('window', [1.2, 0, 61.75], [-1.2, 0, 61.75], [-1.2, 2.5, 61.75], [1.2, 2.5, 61.75]);
  ik.solidBox(-1.6, 61.85, 1.6, 62.4, 0, 3); for (const sx of [-1, 1]) ik.box('metal', sx * 1.0 - 0.06, 0, 61.5, sx * 1.0 + 0.06, 2.5, 61.78, { color: '#2b2d30' }); ik.box('metal', -1.06, 2.4, 61.5, 1.06, 2.52, 61.78, { color: '#2b2d30' }); ik.floorZone([[-1, 61.1], [1, 61.1], [1, 61.9], [-1, 61.9]], 0);
  ik.exit(0, 61.55, { r: 0.95, door: 2 });

  // ================================================================== locker room
  ik.room(20.9, 10.0, 36.9, 21.8, { floor: { preset: 'matte' }, floorColor: '#2b2f35', ceil: 'ceiling', walls: 'plaster', wallColor: '#e6e1d4', h: 3.0, noWalls: 'e' });
  for (const x of [25, 31.5]) for (const z of [13, 18.8]) ik.lightPanel(x, 2.99, z, 1.2, 0.6);
  const stall = (x, z, d, i) => {       // d: +1 stalls on the south wall (open to +z), -1 on the north wall
    const zb = z, zf = z + d * 0.55, col = [ORANGE, BLUE, '#f4f1e8'][i % 3];
    ik.box('wood', x - 0.44, 0, Math.min(zb, zf), x - 0.4, 1.95, Math.max(zb, zf), { color: '#9a7b56' });
    ik.box('wood', x - 0.42, 1.6, Math.min(zb, zf), x + 0.42, 1.64, Math.max(zb, zf), { color: '#9a7b56' });
    ik.box('wood', x - 0.42, 0.4, Math.min(zb, zf), x + 0.42, 0.46, Math.max(zb, zf), { color: '#8a6a48' });
    if (i % 4 !== 3) { ik.box('fabric', x - 0.27, 0.95, zb + d * 0.1, x + 0.27, 1.55, zb + d * 0.16, { color: col }); ik.box('fabric', x - 0.12, 1.25, zb + d * 0.165, x + 0.12, 1.4, zb + d * 0.17, { color: col === BLUE ? ORANGE : BLUE }); }
    if (i % 3 !== 1) ik.geo('plastic', new THREE.SphereGeometry(0.13, 10, 8), x, 1.77, zb + d * 0.28, { color: i % 2 ? BLUE : '#f4f1e8' });
    if (i % 2) { ik.box('leather', x - 0.2, 0.02, zb + d * 0.15, x - 0.08, 0.26, zb + d * 0.42, { color: '#1c1d20' }); ik.box('leather', x + 0.06, 0.02, zb + d * 0.15, x + 0.18, 0.26, zb + d * 0.42, { color: '#1c1d20' }); }
  };
  for (let i = 0; i < 16; i++) stall(23.0 + i * 0.86, 21.8, -1, i);
  for (let i = 0; i < 16; i++) stall(23.0 + i * 0.86, 10.0, 1, i + 1);
  ik.solidBox(22.5, 21.2, 36.9, 21.8, 0, 2); ik.solidBox(22.5, 10.0, 36.9, 10.6, 0, 2);
  flat(ik.text('', 29.5, 0, 15.9, { w: 3.4, h: 3.4, bg: BLUE, lines: [''], px: 256, draw: (g, W, H) => { g.strokeStyle = ORANGE; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16); blockI(g, W / 2, H / 2, H * 0.62, ORANGE, '#ffffff'); } }), 0.02).rotation.z = -PI / 2;
  ik.whiteboard(36.86, 1.6, 15.9, 3.2, 1.4, -PI / 2, { lines: ['WIN THE FIRST SHIFT', 'F1 hard on the puck', 'D: gap up at the blue line', 'NO PENALTIES  (you know who you are)', 'Puck drop 7:30  ·  be dressed by 7:00'] });
  ik.text('PROTECT THE POND', 20.93, 2.62, 16.0, { w: 1.9, h: 0.4, ry: PI / 2, bg: ORANGE, fg: BLUE, weight: 900 });
  ik.box('plastic', 34.6, 0, 11.2, 35.9, 0.8, 12.2, { color: '#2a4f86', collide: true }); for (let k = 0; k < 5; k++) ik.geo('fabric', new THREE.SphereGeometry(0.22, 8, 6), 34.85 + (k % 3) * 0.4, 0.85, 11.45 + (k % 2) * 0.45, { color: [ORANGE, '#f4f1e8', BLUE][k % 3], scale: [1, 0.6, 1] });
  for (let k = 0; k < 6; k++) ik.tube('wood', [21.5 + k * 0.14, 0.02, 20.9], [21.45 + k * 0.14, 1.5, 21.6], 0.016, 5, { color: k % 2 ? '#1c1d20' : '#c9a36d' });
  npc(30.3, 21.3, { ry: PI, pose: 'sit', name: 'Illini defenseman', say: ['Tape goes heel to toe. Anyone who says toe to heel is on the other team.', 'The Big Pond is wider than any rink we visit. Other teams run out of legs by the third.', 'Tap the sign on your way out. It has never once not worked.'] });
  ik.spot('luck', 21.9, 16.0, 'Tap the sign for luck', (g) => { S.luck = true; g.hud.toast('PROTECT THE POND', flag('ice.luck') ? 'Tapped. The green zone on your slap shot just got a little wider.' : 'Tapped. Legend says the green zone on your slap shot gets a little wider.', 4200); if (!flag('ice.luck')) { setFlag('ice.luck'); g.fun.award(5, 'Tapped the sign'); } sfx('blip', 660); }, { r: 1.3 });
  ik.spot('gearbag', 34.4, 12.6, 'Sniff the laundry cart', (g) => g.hud.toast('Laundry cart', ['A locker, a wet dog and a long winter walk into a cart.', 'Notes of rubber, ambition and eleven road trips.', 'You have smelled worse. You cannot remember when.'][gearN++ % 3], 3600), { r: 1.4 });
  ik.spot('gameplan', 35.9, 15.9, 'Read the game plan', (g) => g.hud.toast('Whiteboard', 'Somebody has added in small letters: "also please stop feeding the goalie nachos between periods."', 4600), { r: 1.6 });
  let gearN = 0;

  // ================================================================== Zamboni garage
  ik.room(20.9, 33.2, 27.9, 44.0, { floor: 'concrete', ceil: 'paint', ceilColor: '#c9c6bf', walls: 'plaster', wallColor: '#cfcac0', h: 3.8, noWalls: 'e' });
  ik.lightPanel(24.4, 3.79, 36.0, 1.6, 0.4); ik.lightPanel(24.4, 3.79, 41.4, 1.6, 0.4);
  ik.table(25.6, 33.65, 2.6, 0.7, { topColor: '#7b6a55' }); ik.box('metal', 24.6, 0.74, 33.4, 25.2, 0.98, 33.8, { color: '#c8102e' }); ik.box('steel', 25.6, 0.74, 33.45, 26.6, 0.78, 33.6, { color: '#c9ccd0' });
  for (let k = 0; k < 3; k++) ik.cyl('metal', 27.45, 0, 34.4 + k * 0.5, 0.17, 0.17, 0.9, { color: '#e9e9e4', seg: 12, collide: true });
  ik.text('', 24.4, 2.75, 43.98, { w: 3.6, h: 0.8, ry: PI, bg: '#f2c230', fg: '#1d1f21', lines: ['ZAMBONI PARKING ONLY', 'violators will be resurfaced'], size: 0.3 });
  for (let k = 0; k < 7; k++) { const a = rnd() * 6.28, r = rnd() * 0.8; ik.geo('matte', new THREE.SphereGeometry(0.55 + rnd() * 0.45, 9, 7), 26.3 + Math.cos(a) * r, 0.1 + rnd() * 0.25, 42.5 + Math.sin(a) * r * 0.7, { color: '#f4f8fb', scale: [1, 0.62, 1] }); }
  ik.solidCircle(26.5, 42.7, 1.0, 0, 1.2);
  ik.shelf(27.62, 36.9, 2.6, -PI / 2, { kind: 'boxes', h: 2.0 });
  for (let k = 0; k < 5; k++) ik.cyl('plastic', 21.5 + (k % 3) * 0.42, 0, 34.0 + Math.floor(k / 3) * 0.45, 0.17, 0.15, 0.36, { color: ['#c8102e', '#1f4fa8', '#f4f6f8', '#c8102e', '#1f4fa8'][k], seg: 12 });
  ik.text('', 21.9, 1.5, 33.22, { w: 1.5, h: 0.6, bg: '#f4f1e8', fg: '#1d1f21', lines: ['LINE PAINT', 'red · blue · very white'], size: 0.28 });
  for (let k = 0; k < 3; k++) ik.geo('plastic', new THREE.TorusGeometry(0.3, 0.13, 8, 16), 22.0, 0.13 + k * 0.26, 43.2, { color: '#17181a', rx: PI / 2 });
  ik.solidCircle(22.0, 43.2, 0.45, 0, 0.9);
  ik.box('steel', 23.4, 1.4, 43.9, 25.6, 1.5, 43.98, { color: '#c9ccd0' }); ik.text('SPARE BLADE: SHARP. ASK FIRST.', 24.5, 1.75, 43.97, { w: 2.2, h: 0.2, ry: PI, bg: '#c8102e', fg: '#ffffff' });
  ik.geo('plastic', new THREE.TorusGeometry(0.35, 0.05, 6, 16), 21.2, 1.5, 42.6, { color: '#2e9e5b', ry: PI / 2 });
  ik.spot('snow', 25.2, 42.0, 'Make a snowball', (g) => {
    g.hud.toast('Zamboni snow', ['Shaved off the rink ten minutes ago. Best snowball on campus, any month of the year.', 'You pack one and lob it at the pile. The pile wins.', 'Fun fact: this heap is the only snow on campus in August.'][snowN++ % 3], 4000);
    if (!flag('ice.snow')) { setFlag('ice.snow'); g.fun.award(5, 'Snowball in the Zamboni garage'); }
  }, { r: 1.7 });
  let snowN = 0;

  // the Zamboni itself: its own little kit so it can drive around as one group
  const zam = new THREE.Group(); zam.name = 'zamboni';
  {
    const zk = new InteriorKit({ quality: ik.quality });
    zk.box('paint', -1.02, 0.34, -1.9, 1.02, 1.22, 1.75, { color: '#f4f6f8' });
    zk.box('paint', -1.035, 1.1, -1.9, 1.035, 1.24, 1.75, { color: ORANGE }); zk.box('plastic', -0.95, 1.24, -1.85, 0.95, 1.26, -0.3, { color: '#3a3f46' });
    zk.box('paint', -1.02, 1.24, -0.25, 1.02, 2.02, 1.75, { color: '#1d3f78' });
    zk.box('metal', -0.9, 2.02, -0.1, 0.9, 2.08, 1.6, { color: '#0e1f3a' });
    zk.box('paint', -1.0, 0.5, 1.75, 1.0, 1.5, 2.0, { color: '#e6eaee' });
    zk.box('metal', -1.08, 0.05, -2.38, 1.08, 0.42, -1.86, { color: '#3a3f46' }); zk.box('plastic', -1.1, 0.0, -2.42, 1.1, 0.07, -2.3, { color: '#1c1d20' });
    zk.box('leather', 0.15, 1.24, -1.55, 0.75, 1.36, -0.95, { color: '#1c1d20' }); zk.box('leather', 0.15, 1.36, -1.62, 0.75, 1.9, -1.5, { color: '#1c1d20' });
    zk.tube('metal', [0.45, 1.24, -0.55], [0.45, 1.75, -0.8], 0.025, 6, { color: '#333' }); zk.geo('plastic', new THREE.TorusGeometry(0.19, 0.022, 6, 14), 0.45, 1.76, -0.81, { color: '#1c1d20', rx: -0.9 });
    for (const [x, z] of [[-0.98, 1.05], [0.98, 1.05], [-0.98, -1.05], [0.98, -1.05]]) { zk.cyl('plastic', x, 0.27, z, 0.42, 0.42, 0.3, { color: '#17181a', seg: 14, rz: PI / 2 }); }
    zk.geo('glow', new THREE.SphereGeometry(0.1, 10, 8), -0.6, 2.2, -0.05, { color: new THREE.Color('#ff9a1f').multiplyScalar(2.2) }); zk.cyl('metal', -0.6, 2.08, -0.05, 0.05, 0.05, 0.06, { color: '#333' });
    for (const sx of [-0.6, 0.6]) zk.geo('glow', new THREE.SphereGeometry(0.09, 8, 6), sx, 1.0, 2.0, { color: new THREE.Color('#fff4d0').multiplyScalar(2.4), scale: [1, 1, 0.4] });
    zk.text('ILLINI ICE', 1.03, 1.63, 0.75, { w: 1.9, h: 0.5, ry: PI / 2, bg: BLUE, fg: ORANGE, weight: 900 });
    zk.text('ILLINI ICE', -1.03, 1.63, 0.75, { w: 1.9, h: 0.5, ry: -PI / 2, bg: BLUE, fg: ORANGE, weight: 900 });
    zk.finish(); zam.add(zk.root);
  }
  // (the wheel cylinders above are rotated about the origin before they are placed, so they sit right)
  const PARK = [24.7, 38.6];
  zam.position.set(PARK[0], 0, PARK[1]); zam.rotation.y = -PI / 2; ik.root.add(zam);
  npc(PARK[0], PARK[1], { y: 0.9, ry: -PI / 2, pose: 'sit' }, 'zam');
  // its route: out of the garage, through the gate, a lap of the ice, back in
  const ZP = [];
  {
    const XL = 9.6, Z0 = 19.6, Z1 = 50.2, R = 4.2;
    const lineTo = (x, z) => { const [ax, az] = ZP[ZP.length - 1], L = Math.hypot(x - ax, z - az), n = Math.max(1, Math.round(L / 0.3)); for (let i = 1; i <= n; i++) ZP.push([ax + (x - ax) * i / n, az + (z - az) * i / n]); };
    const arc = (cx, cz, r, a0, a1) => { const n = Math.max(2, Math.round(Math.abs(a1 - a0) * r / 0.3)); for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; ZP.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
    ZP.push([PARK[0], PARK[1]]); lineTo(12.6, 38.6); arc(12.6, 41.6, 3.0, -PI / 2, -PI);
    for (let lap = 0; lap < 1; lap++) {
      lineTo(XL, Z1 - R); arc(XL - R, Z1 - R, R, 0, PI / 2); lineTo(-(XL - R), Z1); arc(-(XL - R), Z1 - R, R, PI / 2, PI);
      lineTo(-XL, Z0 + R); arc(-(XL - R), Z0 + R, R, PI, 1.5 * PI); lineTo(XL - R, Z0); arc(XL - R, Z0 + R, R, 1.5 * PI, 2 * PI); lineTo(XL, 35.6);
    }
    arc(12.6, 35.6, 3.0, PI, PI / 2); lineTo(PARK[0], PARK[1]);
  }
  ik.spot('horn', 24.7, 36.7, 'Honk the Zamboni', (g) => {
    if (Z.st !== 'park') { g.hud.toast('Zamboni garage', 'Empty. It is out making the ice shiny.', 2600); return; }
    honk(); g.hud.toast('HONK', ['It shaves the ice, washes it and lays down hot water, all in one pass. Then it honks.', 'Top speed: about nine miles an hour. Top confidence: unlimited.', 'The driver gives you a slow nod. You are one of them now.'][hornN++ % 3], 4200);
  }, { r: 1.5 });
  let hornN = 0;

  // ================================================================== skaters
  const goalieDef = npc(0, GS + 0.85, { ry: 0, pose: 'stand' }, 'goalie');
  const SCRN = 6, scrHome = [[-5, 42], [5, 42], [0, 45], [-4.5, 47.5], [4.5, 47.5], [0, 41]];
  for (let i = 0; i < SCRN; i++) npc(scrHome[i][0], scrHome[i][1], { ry: rnd() * 6, pose: 'stand' }, { k: 'scrim', i });
  npc(-4.4, 31.2, { pose: 'stand' }, { k: 'fig', i: 0 }); npc(4.6, 30.6, { pose: 'stand' }, { k: 'fig', i: 1 });
  // lap skaters go round the outside of the ice
  const LP = [];
  {
    const hx = IX - 1.5, z0 = IZ0 + 1.5, z1 = IZ1 - 1.5, R = IR - 1.5;
    const arc = (cx, cz, a0, a1) => { for (let i = 0; i < 10; i++) { const a = a0 + (a1 - a0) * i / 10; LP.push([cx + R * Math.cos(a), cz + R * Math.sin(a)]); } };
    arc(hx - R, z1 - R, 0, PI / 2); arc(-(hx - R), z1 - R, PI / 2, PI); arc(-(hx - R), z0 + R, PI, 1.5 * PI); arc(hx - R, z0 + R, 1.5 * PI, 2 * PI);
  }
  const lpLen = []; { let L = 0; for (let i = 0; i < LP.length; i++) { lpLen.push(L); const b = LP[(i + 1) % LP.length]; L += Math.hypot(b[0] - LP[i][0], b[1] - LP[i][1]); } lpLen.push(L); }
  const lpAt = (s) => { const L = lpLen[LP.length]; s = ((s % L) + L) % L; let i = 0; while (i < LP.length - 1 && lpLen[i + 1] < s) i++; const a = LP[i], b = LP[(i + 1) % LP.length], u = (s - lpLen[i]) / Math.max(1e-6, lpLen[i + 1] - lpLen[i]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  [[3.4, 10], [4.6, 55], [1.7, 92]].forEach(([v, s0], i) => { const p = lpAt(s0); npc(p[0], p[1], { pose: 'stand' }, { k: 'lap', i, v, s: s0 }); });

  // dynamic bits: pucks, sticks, the broomball
  const puckG = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 12), puckM = new THREE.MeshStandardMaterial({ color: '#0d0e10', roughness: 0.5 });
  const scrPuck = new THREE.Mesh(puckG, puckM); scrPuck.position.set(0, 0.03, 44); ik.root.add(scrPuck);
  const myPuck = new THREE.Mesh(puckG, puckM); myPuck.position.set(0, 0.03, SLAPZ); ik.root.add(myPuck);
  const stickG = (() => { const a = new THREE.BoxGeometry(0.03, 0.03, 1.45); a.rotateX(0.72); a.translate(0.22, 0.52, 0.72); const b = new THREE.BoxGeometry(0.26, 0.07, 0.025); b.translate(0.1, 0.045, 1.26); return mergeGeometries([a, b]); })();
  const stickM = [new THREE.MeshStandardMaterial({ color: '#1f4fa8', roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#e0661a', roughness: 0.6 })];
  const padG = (() => { const l = new THREE.BoxGeometry(0.27, 0.86, 0.11); l.translate(-0.16, 0.43, 0.15); const r = new THREE.BoxGeometry(0.27, 0.86, 0.11); r.translate(0.16, 0.43, 0.15); return mergeGeometries([l, r], false); })();
  const mittG = (() => { const bl = new THREE.BoxGeometry(0.2, 0.36, 0.07); bl.translate(-0.56, 0.98, 0.16); const gl = new THREE.SphereGeometry(0.13, 10, 8); gl.scale(1.1, 1.15, 0.55); gl.translate(0.56, 1.0, 0.16); const s1 = new THREE.BoxGeometry(0.28, 0.07, 0.115); s1.translate(-0.16, 0.6, 0.15); const s2 = new THREE.BoxGeometry(0.28, 0.07, 0.115); s2.translate(0.16, 0.6, 0.15); return mergeGeometries([bl, gl, s1, s2], false); })();
  const mittM = new THREE.MeshStandardMaterial({ color: '#1f4fa8', roughness: 0.7 });
  const padM = new THREE.MeshStandardMaterial({ color: '#f1f3f5', roughness: 0.7 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.55 })); ball.visible = false; ball.castShadow = true; ik.root.add(ball);

  // ================================================================== state and helpers for the games
  const S = { skates: false, luck: false, turbo: 0, cheer: 0, gx: 0, lampS: 0, lampN: 0, onIce: false, G: [0, 0], bonk: 0, hint: false };
  const Z = { st: 'park', t: 24, i: 0, x: PARK[0], z: PARK[1], h: -PI / 2, honk: 0, hit: false, near: false, runs: 0 };
  const SL = { st: 0, t: 0, p: 0, aim: 0, shots: 0, goals: 0, x: 0, y: 0.03, z: SLAPZ, vx: 0, vy: 0, vz: 0, res: '', cool: 0, sweet: false };
  const BB = { on: false, x: 0, z: ICZ, vx: 0, vz: 0, pz: ICZ };
  const PEN = { t: 0 };
  const LAP = { a: null, sum: 0, t: 0, v: 0 };
  const SC = { c: 0, t: 1.5, n: 0, pass: null, x: 0, z: 44, score: [0, 0] };
  const audio = () => ctx.game && ctx.game.activities && ctx.game.activities.audio;
  const sfx = (kind, a, b, c, d) => { try { const A = audio(); if (A && A[kind]) A[kind](a, b, c, d); } catch { /* no sound */ } };
  const honk = () => { sfx('blip', 233, 0.32, 'sawtooth', 0.11); setTimeout(() => sfx('blip', 233, 0.42, 'sawtooth', 0.11), 380); };
  const horn = () => { sfx('blip', 147, 0.9, 'sawtooth', 0.13); sfx('blip', 196, 0.9, 'square', 0.06); };
  // the shot meter: a small overlay (aim across the goal mouth with the goalie on it, and power)
  let hud = null;
  const meter = (on) => {
    if (!on) { if (hud) hud.el.style.display = 'none'; return; }
    if (!hud) {
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;left:50%;top:15%;transform:translateX(-50%);z-index:30;pointer-events:none;background:rgba(9,14,24,.82);border:2px solid #ff5f05;border-radius:14px;padding:10px 14px 12px;color:#fff;font:700 13px system-ui,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.4);max-width:86vw;box-sizing:border-box';
      el.innerHTML = '<div style="letter-spacing:.08em;margin-bottom:6px">SLAP SHOT &nbsp;·&nbsp; press again to shoot</div>'
        + '<div style="position:relative;width:280px;height:26px;background:#1b2a44;border-radius:6px;overflow:hidden"><div style="position:absolute;left:15%;width:70%;top:0;bottom:0;background:#2c4a7c;border-left:3px solid #e33;border-right:3px solid #e33"></div><div data-k="g" style="position:absolute;top:2px;bottom:2px;width:80px;margin-left:-40px;background:#f1f3f5;border-radius:5px;color:#13294b;font-size:10px;line-height:22px">GOALIE</div><div data-k="a" style="position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:#ff5f05;border-radius:3px"></div></div>'
        + '<div style="position:relative;width:280px;height:16px;margin-top:8px;background:#1b2a44;border-radius:6px;overflow:hidden"><div data-k="s" style="position:absolute;top:0;bottom:0;background:#2e9e5b"></div><div style="position:absolute;top:0;bottom:0;left:92%;right:0;background:#c8102e"></div><div data-k="p" style="position:absolute;top:0;bottom:0;left:0;width:0;background:rgba(255,255,255,.85)"></div></div>'
        + '<div style="margin-top:5px;font-weight:600;opacity:.85">aim past the goalie · stop the power in the green</div>';
      document.body.appendChild(el);
      hud = { el, g: el.querySelector('[data-k=g]'), a: el.querySelector('[data-k=a]'), p: el.querySelector('[data-k=p]'), s: el.querySelector('[data-k=s]') };
    }
    hud.el.style.display = 'block';
  };
  const sweet = () => [S.luck ? 0.48 : 0.56, 0.92];
  ik.iceDbg = { S, SL, Z, BB, LAP, SB };
  if (offExit) offExit();
  offExit = I && I.on ? I.on('exit', (e) => {
    if (!e || e.id !== 'ice-arena') return;
    meter(false); S.G[0] = S.G[1] = 0; S.onIce = false; SL.st = 0; PEN.t = 0; SB.pen = 0;
    S.skates = false; BB.on = false; ball.visible = false;
  }) : null;

  ik.spot('skates', 30.5, 5.2, 'Rent skates', (g, sp) => {
    S.skates = !S.skates; sp.label = S.skates ? 'Return your skates' : 'Rent skates';
    if (S.skates) { g.hud.toast('Skates on', 'Laced up. On the ice you will glide: lean into turns early, and let it run.', 4200); sfx('blip', 880, 0.1); if (!flag('ice.skates')) { setFlag('ice.skates'); g.fun.award(5, 'Rented skates at the Ice Arena'); } }
    else g.hud.toast('Skates returned', 'Back in shoes. The ice is still open to you, it is just a lot less dignified.', 3600);
  }, { r: 2.0 });
  const MENU = [['Hot chocolate', 2, 'Hands thawed, heart full. You skate faster for the next minute.'], ['Soft pretzel', 2, 'Warm, salty, shaped like a figure eight gone wrong.'], ['Rink nachos', 3, 'The cheese is a colour not found in nature. Perfect.'], ['Blue slush', 2, 'Your tongue is now Zamboni blue.']];
  let menuN = 0;
  ik.spot('snack', -13.2, 4.0, 'Order at the snack bar', (g) => {
    const [name, price, line] = MENU[menuN++ % MENU.length], F = g.fun;
    if (F && F.s && F.s.pts >= price) { F.s.pts -= price; if (F.save) F.save(); g.hud.toast(`${name} (${price} acorns)`, line, 4200); }
    else g.hud.toast(`${name} (on the house)`, line, 4200);
    if (name === 'Hot chocolate') S.turbo = 60;
    sfx('blip', 520, 0.12);
  }, { r: 1.7 });
  ik.spot('broom', -19.0, 59.7, 'Grab a broomball stick', (g, sp) => {
    BB.on = !BB.on; sp.label = BB.on ? 'Put the broomball stick back' : 'Grab a broomball stick'; ball.visible = BB.on;
    if (BB.on) { BB.x = 0; BB.z = ICZ + 3; BB.vx = BB.vz = 0; g.hud.toast('Broomball!', 'The orange ball is at centre ice. Run or skate into it to knock it along, and put it in either net.', 5200); sfx('blip', 440, 0.15); }
    else g.hud.toast('Broomball', 'Stick back in the corner. The ball rolls off to sulk.', 2800);
  }, { r: 1.7 });
  const PENS = ['skating like you own the place', 'excessive celebration', 'hooking, allegedly', 'too many snacks on the ice', 'looking at the Zamboni funny', 'unsportsmanlike puns'];
  let penN = 0;
  ik.spot('penalty', -15.0, 34.9, 'Serve two minutes', (g) => {
    if (PEN.t > 0) { g.hud.toast('Penalty box', 'You are already serving one. Watch the scoreboard clock.', 2600); return; }
    PEN.t = 20; g.hud.toast(`Two minutes for ${PENS[penN++ % PENS.length]}`, 'Stay in the box until the scoreboard clock runs out (rink minutes are short).', 4600); sfx('blip', 330, 0.3, 'square', 0.08);
  }, { r: 1.5 });
  const slapSpot = ik.spot('slap', 0, SLAPZ, 'Take a slap shot', (g, sp) => {
    if (SL.st === 0) { SL.st = 1; SL.t = 0; meter(true); sp.label = 'Shoot!'; if (!S.hint) { S.hint = true; g.hud.toast('Slap shot', 'Press again to shoot. Aim away from the goalie and stop the power in the green.', 4200); } }
    else if (SL.st === 1) { fire(g); sp.label = 'Take a slap shot'; }
  }, { r: 2.6 });
  void slapSpot;
  const GOALS = ['Top shelf, where the hot chocolate lives.', 'Bar down! The goalie is checking the net for holes.', 'He never saw it. Neither did the pigeon in truss six.', 'Clean. The balcony is on its feet.'];
  const SAVES = ['Robbed! What a glove.', 'Kick save, and a beauty.', 'Swallowed up. He does this for fun.', 'Right in the logo. Pick a corner next time.'];
  let lineN = 0;
  const fire = (g) => {
    const [lo, hi] = sweet(); SL.st = 2; SL.sweet = SL.p >= lo && SL.p <= hi; SL.res = '';
    const sp = 12 + 22 * SL.p, tx = SL.aim, dz = GS - SLAPZ, L = Math.hypot(tx, dz);
    SL.x = 0; SL.z = SLAPZ; SL.y = 0.03; SL.vx = tx / L * sp; SL.vz = dz / L * sp; SL.vy = SL.p > hi ? 7.5 : SL.sweet ? 3.4 : 0.4;
    sfx('thud'); meter(false); SL.shots++;
    void g;
  };
  const settle = (g, res) => {
    SL.res = res; SL.st = 3; SL.cool = 1.6;
    if (res === 'goal') {
      SL.goals++; SB.you++; S.lampS = 2.2; S.cheer = 3; horn(); SL.vx = SL.vz = 0;
      g.hud.toast('GOAL!', GOALS[lineN++ % GOALS.length], 3800);
      if (!flag('ice.goal')) { setFlag('ice.goal'); g.fun.award(15, 'First goal at the Big Pond'); } else if (SB.you <= 12) g.fun.award(2, 'Goal', { quiet: true });
    } else if (res === 'save') { SB.goalie++; SL.vz = Math.abs(SL.vz) * 0.25; SL.vx = (rnd() - 0.5) * 6; SL.vy = 1.5; sfx('thud'); g.hud.toast('Save!', SAVES[lineN++ % SAVES.length], 3200); }
    else if (res === 'weak') { SB.goalie++; SL.vz = 0; SL.vx = 0; g.hud.toast('Save', 'A gentle one. The goalie stops it with a yawn: more power next time.', 3200); }
    else if (res === 'wide') g.hud.toast('Wide!', 'Off the end boards. The glass says thank you.', 2800);
    else if (res === 'over') g.hud.toast('Over the glass!', 'Too much power. Somebody in the lobby just caught a souvenir.', 3200);
    else if (res === 'zam') { SL.vz = -SL.vz * 0.4; SL.vx = 4; g.hud.toast('CLANK', 'Off the Zamboni. That is a two-minute minor for delaying the resurfacing.', 3600); sfx('bell', 620, 0.2); }
    SB.msg = `SHOTS ${SL.shots % 5 || 5}/5  ·  GOALS ${SL.goals}`;
    if (SL.shots % 5 === 0) {
      const n = SL.goals; SL.goals = 0;
      setTimeout(() => {
        if (n >= 5) { g.hud.toast('Five for five!', 'A perfect round. The goalie would like a word with whoever sharpened your skates.', 5200); if (!flag('ice.perfect')) { setFlag('ice.perfect'); g.fun.award(25, 'Perfect slap-shot round'); } }
        else if (n >= 3) { g.hud.toast(`Hat trick: ${n} of 5`, 'Somebody throw a hat. Any hat.', 4600); if (!flag('ice.hat')) { setFlag('ice.hat'); g.fun.award(12, 'Slap-shot hat trick'); } }
        else g.hud.toast(`Round over: ${n} of 5`, n ? 'Not bad. Three or more in a round is a hat trick.' : 'The goalie pitched a shutout. He will be insufferable.', 4200);
        SB.msg = 'PUBLIC SKATE'; if (I && I.flags && (I.flags['ice.best'] || 0) < n) I.setFlag('ice.best', n);
      }, 2200);
    }
  };

  // ================================================================== every frame
  const T2 = { x: 0, z: 0 };
  ik.onUpdate((dt, t, g, it) => {
    if (!it) return; dt = Math.min(dt, 0.05);
    const P = g.player, c = Math.cos(it.ry), s = Math.sin(it.ry);
    const dxw = P.pos.x - it.root.position.x, dzw = P.pos.z - it.root.position.z;
    let lx = dxw * c - dzw * s, lz = dxw * s + dzw * c;
    const setP = (x, z) => { const w = it.T([x, z]); const r = it.coll.resolve(w[0], w[1], P.radius || 0.35, P.pos.y); P.pos.x = r[0]; P.pos.z = r[1]; P.obj.position.x = r[0]; P.obj.position.z = r[1]; const ax = r[0] - it.root.position.x, az = r[1] - it.root.position.z; lx = ax * c - az * s; lz = ax * s + az * c; };

    // ---- the Zamboni
    if (Z.st === 'park') { Z.t -= dt; if (Z.t <= 0) { Z.st = 'turn'; honk(); if (lz > RZ0) g.hud.toast('Zamboni on the ice', 'Here it comes. Give it room: it does not brake for anybody.', 3800); } }
    else if (Z.st === 'turn') { let d = -PI / 2 - Z.h; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 0.03) { Z.h = -PI / 2; Z.st = 'run'; Z.i = 0; Z.hit = false; Z.near = false; } else Z.h += Math.sign(d) * Math.min(Math.abs(d), dt * 1.3); }
    else {
      Z.i += dt * 3.5 / 0.3; const n = ZP.length - 1;
      if (Z.i >= n) {
        Z.i = n; Z.st = 'park'; Z.t = 70; Z.runs++; Z.x = PARK[0]; Z.z = PARK[1];
        if (Z.near && !Z.hit) { if (!flag('ice.zam')) { setFlag('ice.zam'); g.fun.award(10, 'Dodged the Zamboni'); g.hud.toast('Zamboni dodged', 'You shared the ice with it and lived. Fresh sheet, too.', 3800); } else g.fun.award(1, 'Zamboni dodged', { quiet: true }); }
      } else {
        const k = Math.floor(Z.i), u = Z.i - k, a = ZP[k], b = ZP[k + 1]; Z.x = a[0] + (b[0] - a[0]) * u; Z.z = a[1] + (b[1] - a[1]) * u;
        const want = Math.atan2(b[0] - a[0], b[1] - a[1]); let d = want - Z.h; d = Math.atan2(Math.sin(d), Math.cos(d)); Z.h += d * Math.min(1, dt * 5);
      }
    }
    zam.position.set(Z.x, 0, Z.z); zam.rotation.y = Z.h;
    const zfx = Math.sin(Z.h), zfz = Math.cos(Z.h);
    {   // nobody walks through it; if it is moving it shoves you aside and honks
      const rx = lx - Z.x, rz = lz - Z.z, lon = rx * zfx + rz * zfz, lat = rx * zfz - rz * zfx;
      if (P.pos.y < 2 && Math.abs(lon) < 2.55 && Math.abs(lat) < 1.4) {
        const side = lat >= 0 ? 1 : -1, push = side * 1.42 - lat;
        setP(lx + zfz * push, lz - zfx * push);
        if (Z.st === 'run') { Z.hit = true; if (S.onIce) { S.G[0] += zfz * side * 3.5 + zfx * 2.5; S.G[1] += -zfx * side * 3.5 + zfz * 2.5; } if (S.bonk <= 0) { S.bonk = 3; sfx('thud'); g.hud.toast('Bonk', ['The Zamboni did not notice.', 'You have been gently resurfaced.', 'It has the right of way. It has always had the right of way.'][Z.runs % 3], 2800); } }
      } else if (Z.st === 'run' && S.onIce) {
        if (Math.hypot(rx, rz) < 3.6) Z.near = true;
        if (lon > 0 && lon < 7.5 && Math.abs(lat) < 2.2 && Z.honk <= 0) { Z.honk = 2.6; honk(); }
      }
      Z.honk -= dt; S.bonk -= dt;
    }

    // ---- skating: on the ice your walking is swapped for a glide that keeps its momentum
    if (S.px !== undefined && Math.hypot(lx - S.px, lz - S.pz) > 2.5) { S.G[0] = S.G[1] = 0; LAP.a = null; }   // moved by something else (a teleport)
    const dIce = sd(lx, lz), on = dIce < 0 && P.pos.y < 2.5;
    if (on) {
      const sp = P.speed || 0, owx = Math.sin(P.facing) * sp, owz = -Math.cos(P.facing) * sp;
      const olx = owx * c - owz * s, olz = owx * s + owz * c;
      if (!S.onIce) { S.G[0] = olx; S.G[1] = olz; if (!S.skates && !S.shoeHint) { S.shoeHint = true; g.hud.toast('On the ice in shoes', 'Slippery! Skate rental is in the west wing off the lobby if you want to do this properly.', 4200); } }
      const K = (S.skates ? 1.7 : 0.85) * (S.turbo > 0 ? 1.25 : 1), grip = SL.st === 1 ? 5 : S.skates ? 1.5 : 0.75;
      if (SL.st === 1) { const f = Math.exp(-dt * 5); S.G[0] *= f; S.G[1] *= f; }
      else if (sp > 0.4) { let tx = olx * K, tz = olz * K; const m = Math.hypot(tx, tz), cap = S.skates ? 10 : 5; if (m > cap) { tx *= cap / m; tz *= cap / m; } const a = 1 - Math.exp(-dt * grip); S.G[0] += (tx - S.G[0]) * a; S.G[1] += (tz - S.G[1]) * a; }
      else { const f = Math.exp(-dt * (S.skates ? 0.24 : 0.55)); S.G[0] *= f; S.G[1] *= f; }
      // take back this frame's walking step, then move by the glide in small steps, kept inside the boards
      let nx = lx - olx * dt, nz = lz - olz * dt;
      const gm = Math.hypot(S.G[0], S.G[1]), steps = Math.max(1, Math.ceil(gm * dt / 0.12));
      for (let i = 0; i < steps; i++) {
        nx += S.G[0] * dt / steps; nz += S.G[1] * dt / steps;
        const d = sd(nx, nz);
        if (d > -0.45 && !inGate(nx, nz)) {
          const e = 0.02, gx = (sd(nx + e, nz) - sd(nx - e, nz)) / (2 * e), gz = (sd(nx, nz + e) - sd(nx, nz - e)) / (2 * e), gl = Math.hypot(gx, gz) || 1, ux = gx / gl, uz = gz / gl;
          nx -= ux * (d + 0.45); nz -= uz * (d + 0.45);
          const vn = S.G[0] * ux + S.G[1] * uz;
          if (vn > 0) { S.G[0] -= 1.45 * vn * ux; S.G[1] -= 1.45 * vn * uz; if (vn > 3.2) { sfx('thud'); if (vn > 6 && S.bonk <= 0) { S.bonk = 4; g.hud.toast('Into the boards', 'Two minutes for boarding. Yourself.', 2400); } } }
        }
      }
      setP(nx, nz);
    } else if (S.onIce) { S.G[0] = S.G[1] = 0; }
    S.onIce = on; if (S.turbo > 0) S.turbo -= dt; S.px = lx; S.pz = lz;
    // ---- laps: skate all the way round the outside of the rink and the lap is timed
    if (on) {
      LAP.t += dt;
      const rx = lx, rz = lz - ICZ;            // a lap has to pass both sides and both ends
      if (rx > 8) LAP.v |= 1; else if (rx < -8) LAP.v |= 2; if (rz > 14) LAP.v |= 4; else if (rz < -14) LAP.v |= 8;
      if (Math.hypot(rx, rz) > 3) { const a = Math.atan2(rx, rz); if (LAP.a !== null) { let d = a - LAP.a; d = Math.atan2(Math.sin(d), Math.cos(d)); LAP.sum += d; } LAP.a = a; } else LAP.a = null;
      if (Math.abs(LAP.sum) >= 2 * PI) {
        const tm = LAP.t, ok = LAP.v === 15, best = (I && I.flags && I.flags['ice.lap']) || 0; LAP.sum = 0; LAP.t = 0; LAP.v = 0;
        if (ok && tm < 120) {
          if (!best || tm < best) { if (I && I.setFlag) I.setFlag('ice.lap', Math.round(tm * 10) / 10); }
          g.hud.toast(`Lap of the Big Pond: ${tm.toFixed(1)} s`, !best ? 'Your first timed lap. Under 11 seconds makes you a speed skater (skates and hot chocolate help).' : tm < best ? `A new best, down from ${best.toFixed(1)} s.` : `Your best is ${best.toFixed(1)} s.`, 4200);
          SB.msg = `LAP ${tm.toFixed(1)} S`; sfx('blip', 990, 0.12);
          if (!flag('ice.lap1')) { setFlag('ice.lap1'); g.fun.award(5, 'First lap of the Big Pond'); }
          if (tm < 11 && !flag('ice.fast')) { setFlag('ice.fast'); g.fun.award(12, 'Speed skater: a lap under 11 seconds'); }
        }
      }
    } else { LAP.a = null; LAP.sum = 0; LAP.t = 0; LAP.v = 0; }

    // ---- slap shot
    if (SL.st !== 2) S.gt = (S.gt || 0) + dt;        // (the goalie holds his ground while a shot is in the air: what the meter showed is what counts)
    S.gx = 0.62 * Math.sin(S.gt * 1.9) + 0.16 * Math.sin(S.gt * 3.3 + 1);
    if (SL.st === 1) {
      SL.t += dt; SL.p = 1 - Math.abs(((SL.t / 0.85) % 2) - 1); SL.aim = 1.22 * Math.sin(SL.t * 2.7 + 0.6);
      if (hud) { const [lo, hi] = sweet(); hud.a.style.left = (50 + SL.aim / 0.87 * 35).toFixed(1) + '%'; hud.g.style.left = (50 + S.gx / 0.87 * 35).toFixed(1) + '%'; hud.p.style.width = (SL.p * 100).toFixed(1) + '%'; hud.s.style.left = (lo * 100) + '%'; hud.s.style.width = ((hi - lo) * 100) + '%'; }
      if (Math.hypot(lx, lz - SLAPZ) > 3.4) { SL.st = 0; meter(false); const sp2 = it.spotsW.find(q => q.id === 'slap'); if (sp2) sp2.label = 'Take a slap shot'; g.hud.toast('Slap shot', 'You drifted off the orange dot. Plant your feet and try again.', 2600); }
    } else if (SL.st === 2) {
      const pz = SL.z; SL.x += SL.vx * dt; SL.z += SL.vz * dt; SL.vy -= 9.8 * dt; SL.y = Math.max(0.03, SL.y + SL.vy * dt);
      const [, hi] = sweet();
      if (Z.st === 'run' && Math.abs(SL.z - Z.z) < 1.3 && Math.abs(SL.x - Z.x) < 2.3 && SL.y < 2) settle(g, 'zam');
      else if (pz > GS && SL.z <= GS) {
        if (SL.p > hi) { SL.res = 'over'; }
        else if (Math.abs(SL.aim) > 0.87) { SL.res = 'wide'; }
        else if (Math.abs(SL.aim - S.gx) < (SL.sweet ? 0.36 : 0.8)) settle(g, SL.sweet ? 'save' : 'weak');
        else { SL.z = GS - 0.45; settle(g, 'goal'); }
      }
      if (SL.st === 2 && SL.z <= IZ0 + 0.2) settle(g, SL.res || 'wide');
    } else if (SL.st === 3) {
      SL.x += SL.vx * dt; SL.z += SL.vz * dt; SL.vy -= 9.8 * dt; SL.y = Math.max(0.03, SL.y + SL.vy * dt); const f = Math.exp(-dt * 2.5); SL.vx *= f; SL.vz *= f;
      SL.cool -= dt; if (SL.cool <= 0) { SL.st = 0; SL.x = 0; SL.z = SLAPZ; SL.y = 0.03; }
    }
    myPuck.position.set(SL.x, SL.y, SL.z);

    // ---- broomball
    if (BB.on) {
      const dx = BB.x - lx, dz = BB.z - lz, d = Math.hypot(dx, dz);
      if (d < 0.62 && P.pos.y < 1) {
        const pvx = S.onIce ? S.G[0] : 0, pvz = S.onIce ? S.G[1] : 0, ps = Math.max(Math.hypot(pvx, pvz), P.speed || 0), n = d || 1;
        const k = Math.max(3, ps * 1.35 + 1.5); BB.vx = dx / n * k; BB.vz = dz / n * k; BB.x = lx + dx / n * 0.64; BB.z = lz + dz / n * 0.64; sfx('thud');
      }
      BB.pz = BB.z; BB.x += BB.vx * dt; BB.z += BB.vz * dt; const f = Math.exp(-dt * 0.5); BB.vx *= f; BB.vz *= f;
      const dd = sd(BB.x, BB.z);
      if (dd > -0.22) { const e = 0.02, gx = (sd(BB.x + e, BB.z) - sd(BB.x - e, BB.z)) / (2 * e), gz = (sd(BB.x, BB.z + e) - sd(BB.x, BB.z - e)) / (2 * e), gl = Math.hypot(gx, gz) || 1, ux = gx / gl, uz = gz / gl; BB.x -= ux * (dd + 0.22); BB.z -= uz * (dd + 0.22); const vn = BB.vx * ux + BB.vz * uz; if (vn > 0) { BB.vx -= 1.7 * vn * ux; BB.vz -= 1.7 * vn * uz; } }
      const score = (north) => {
        (north ? (S.lampN = 2.2) : (S.lampS = 2.2)); S.cheer = 3; horn(); SB.you++;
        g.hud.toast('BROOMBALL GOAL!', ['Intramural champion shirt pending.', 'Shoes: 1. Skates: 0.', 'The broomball league would like your phone number.'][lineN++ % 3], 3800);
        if (!flag('ice.broom')) { setFlag('ice.broom'); g.fun.award(15, 'Broomball goal at the Big Pond'); } else if (SB.you <= 12) g.fun.award(2, 'Broomball goal', { quiet: true });
        BB.x = 0; BB.z = ICZ + 3; BB.vx = BB.vz = 0;
      };
      if (Math.abs(BB.x) < 0.8) {
        if (BB.pz >= GS && BB.z < GS) { if (Math.abs(BB.x - S.gx) < 0.55) { BB.z = GS + 0.3; BB.vz = Math.abs(BB.vz) * 0.6 + 1.5; BB.vx += (rnd() - 0.5) * 3; g.hud.toast('Kick save!', 'The goalie plays broomball too, apparently. Try the other net: nobody is home.', 3000); sfx('thud'); } else score(false); }
        else if (BB.pz <= GN && BB.z > GN) score(true);
      } else if (Math.abs(BB.x) < 1.05 && ((BB.z < GS && BB.z > GS - 1.1) || (BB.z > GN && BB.z < GN + 1.1))) { BB.vx = -BB.vx * 0.6; BB.x += Math.sign(BB.x) * 0.1; }
      ball.position.set(BB.x, 0.2, BB.z); ball.rotation.x += BB.vz * dt * 4; ball.rotation.z -= BB.vx * dt * 4;
    }

    // ---- penalty box
    if (PEN.t > 0) {
      if (Math.hypot(lx + 15.0, lz - 34.9) > 2.3) { PEN.t = 0; g.hud.toast('Penalty box', 'Leaving early? That is another two minutes. In spirit.', 3000); }
      else { PEN.t -= dt; if (PEN.t <= 0) { PEN.t = 0; sfx('success'); if (!flag('ice.pen')) { setFlag('ice.pen'); g.fun.award(10, 'Served the full two minutes'); g.hud.toast('Penalty served', 'You are free. The team killed it off without you, which stings a little.', 4200); } else { g.fun.award(1, 'Penalty served', { quiet: true }); g.hud.toast('Penalty served', 'Back on the ice. Try to behave.', 2800); } } }
    }
    SB.pen = PEN.t; SB.clock -= dt; if (SB.clock <= 0) SB.clock = 20 * 60; drawSB();

    // ---- goal lamps
    S.lampS = Math.max(0, S.lampS - dt); S.lampN = Math.max(0, S.lampN - dt); S.cheer = Math.max(0, S.cheer - dt);
    lampS.material.color.setRGB(...(S.lampS > 0 && Math.sin(t * 20) > -0.3 ? [3.2, 0.2, 0.15] : [0.23, 0.05, 0.05]));
    lampN.material.color.setRGB(...(S.lampN > 0 && Math.sin(t * 20) > -0.3 ? [3.2, 0.2, 0.15] : [0.23, 0.05, 0.05]));

    // ---- the scrimmage puck
    SC.t -= dt;
    const scr = it.npcs.filter(p => p.def.anim && p.def.anim.k === 'scrim');
    const tip = (p) => [p.holder.position.x + Math.sin(p.holder.rotation.y) * 1.2 + Math.cos(p.holder.rotation.y) * 0.1, p.holder.position.z + Math.cos(p.holder.rotation.y) * 1.2 - Math.sin(p.holder.rotation.y) * 0.1];
    if (scr.length) {
      const car = scr[SC.c % scr.length];
      if (SC.pass) {
        SC.pass.u += dt / SC.pass.dur; const u = Math.min(1, SC.pass.u), to = SC.pass.shot ? SC.pass.to : tip(scr[SC.pass.i]);
        SC.x = SC.pass.from[0] + (to[0] - SC.pass.from[0]) * u; SC.z = SC.pass.from[1] + (to[1] - SC.pass.from[1]) * u;
        if (u >= 1) { if (SC.pass.shot) { S.lampN = 1.6; SC.score[SC.c % 2]++; SC.c = Math.floor(rnd() * scr.length); SC.t = 2.2; } else SC.c = SC.pass.i; SC.pass = null; }
      } else {
        const tp = tip(car); SC.x += (tp[0] - SC.x) * Math.min(1, dt * 12); SC.z += (tp[1] - SC.z) * Math.min(1, dt * 12);
        if (SC.t <= 0) { SC.n++; SC.t = 1.3 + rnd() * 1.9; if (SC.n % 7 === 0) SC.pass = { u: 0, dur: 0.45, from: [SC.x, SC.z], to: [(rnd() - 0.5) * 1.2, GN + 0.4], shot: true }; else { let j = Math.floor(rnd() * scr.length); if (j === SC.c % scr.length) j = (j + 1) % scr.length; SC.pass = { u: 0, dur: 0.5, from: [SC.x, SC.z], i: j }; } }
      }
      scrPuck.position.set(SC.x, 0.03, SC.z);
    }

    // ---- people on the ice
    const glide = (p, x, z, lean = 0.26) => {
      const h = p.holder, dx = x - h.position.x, dz = z - h.position.z, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
      if (v > 0.25) { const want = Math.atan2(dx, dz); let dr = want - h.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); h.rotation.y += dr * Math.min(1, dt * 5); }
      h.position.x = x; h.position.z = z;
      p.sk = (p.sk ?? p.ph) + dt * (1.4 + Math.min(v, 6) * 0.55);
      p.ch.pose(p.sk, Math.min(0.85, 0.2 + v * 0.1), t); p.ch.chest.rotation.x = lean;
      return v;
    };
    for (const p of it.npcs) {
      const A = p.def.anim; if (!A) continue; const ch = p.ch;
      if (A === 'goalie') {
        if (!p.gear) { p.gear = new THREE.Mesh(padG, padM); p.holder.add(p.gear); p.holder.add(new THREE.Mesh(mittG, mittM)); const st = new THREE.Mesh(stickG, stickM[0]); st.position.set(-0.75, 0, -0.1); st.rotation.y = 0.5; p.holder.add(st); }
        p.holder.position.x = S.gx; p.holder.position.z = GS + 0.85; p.holder.rotation.y = 0;
        ch.pose(0, 0, t + p.ph); for (const a of ch.arms) { a.sh.rotation.x = -0.35; a.sh.rotation.z = a.s * 0.75; a.el.rotation.x = -0.5; } ch.chest.rotation.x = 0.22;
        if (SL.st === 3 && (SL.res === 'save' || SL.res === 'weak') && SL.cool > 0.9) for (const a of ch.arms) { a.sh.rotation.x = -1.6; a.sh.rotation.z = a.s * 1.0; }
      } else if (A === 'fan') {
        if (S.cheer > 0) for (const a of ch.arms) { a.sh.rotation.x = -2.8 + Math.sin(t * 11 + p.ph + a.s) * 0.3; a.sh.rotation.z = a.s * 0.3; a.el.rotation.x = -0.3; }
      } else if (A === 'zam') {
        p.holder.position.set(Z.x + zfz * 0.45 - zfx * 1.25, 0.9, Z.z - zfx * 0.45 - zfz * 1.25); p.holder.position.y = 0.9; p.holder.rotation.y = Z.h;
        for (const a of ch.arms) { a.sh.rotation.x = -1.0; a.sh.rotation.z = a.s * 0.12; a.el.rotation.x = -0.6; }
      } else if (A.k === 'scrim') {
        if (!p.gear) { p.gear = new THREE.Mesh(stickG, stickM[A.i % 2]); p.holder.add(p.gear); p.cx = p.def.x; p.cz = p.def.z; }
        const w = 0.42 + A.i * 0.05, ph = A.i * 1.9, hm = scrHome[A.i];
        let tx = hm[0] + 4.2 * Math.cos(t * w + ph), tz = hm[1] + 2.6 * Math.sin(t * w * 1.3 + ph * 2);
        const k = A.i === SC.c % SCRN ? 0 : 0.42; tx += (SC.x - tx) * k; tz += (SC.z - tz) * k;
        tx = Math.max(-7.4, Math.min(7.4, tx)); tz = Math.max(39.6, Math.min(48.6, tz));
        p.cx += (tx - p.cx) * Math.min(1, dt * 1.5); p.cz += (tz - p.cz) * Math.min(1, dt * 1.5);
        glide(p, p.cx, p.cz, 0.42);
        for (const a of ch.arms) { a.sh.rotation.x = -0.7; a.sh.rotation.z = a.s * -0.1; a.el.rotation.x = -0.5; }
      } else if (A.k === 'fig') {
        if (A.i === 0) {      // a figure eight with a spiral down one side
          const u = t * 0.5, x = -4.4 + 3.3 * Math.sin(u), z = 31.4 + 3.6 * Math.sin(u) * Math.cos(u);
          glide(p, x, z, 0.12); const um = u % (2 * PI);
          for (const a of ch.arms) { a.sh.rotation.x = 0; a.sh.rotation.z = a.s * 1.25; a.el.rotation.x = -0.1; }
          if (um > 0.6 && um < 2.4) { ch.chest.rotation.x = 0.75; ch.legs[0].hip.rotation.x = 1.25; ch.legs[0].knee.rotation.x = 0.05; ch.legs[1].hip.rotation.x = -0.1; ch.legs[1].knee.rotation.x = 0.1; }
        } else {              // loops, then a spin
          const cyc = t % 11; if (cyc < 8) p.fa = (p.fa || 0) + dt * 1.05;
          const x = 4.8 + 2.5 * Math.cos(p.fa || 0), z = 30.4 + 2.5 * Math.sin(p.fa || 0);
          glide(p, x, z, cyc < 8 ? 0.15 : 0);
          if (cyc >= 8) { p.holder.rotation.y += dt * (cyc < 10.4 ? 15 : 4); ch.pose(0, 0, t); for (const a of ch.arms) { a.sh.rotation.x = -3.0; a.sh.rotation.z = a.s * 0.15; a.el.rotation.x = -0.2; } ch.legs[0].hip.rotation.x = -0.5; ch.legs[0].knee.rotation.x = 1.5; }
          else for (const a of ch.arms) { a.sh.rotation.x = 0; a.sh.rotation.z = a.s * 1.1; a.el.rotation.x = -0.2; }
        }
      } else if (A.k === 'lap') {
        const hp = p.holder.position, near = Z.st === 'run' && Math.hypot(hp.x - Z.x, hp.z - Z.z) < 4.2;
        if (!near) A.s += dt * A.v;
        const q = lpAt(A.s), wob = A.i === 2 ? Math.sin(t * 2.2) * 0.25 : 0;
        glide(p, q[0] + wob, q[1], A.i === 2 ? 0.05 : 0.3);
        if (A.i === 2) for (const a of ch.arms) { a.sh.rotation.x = -0.3; a.sh.rotation.z = a.s * (0.95 + 0.35 * Math.sin(t * 7 + a.s)); a.el.rotation.x = -0.3; }
      }
    }
    void T2;
  });
}

// the Block I drawn on a canvas (centre ice, the locker room rug)
function blockI(g, cx, cy, h, fill, line) {
  const s = h / 2.4, P = [[-0.85, 0], [0.85, 0], [0.85, 0.55], [0.375, 0.55], [0.375, 1.85], [0.85, 1.85], [0.85, 2.4], [-0.85, 2.4], [-0.85, 1.85], [-0.375, 1.85], [-0.375, 0.55], [-0.85, 0.55]];
  g.beginPath(); P.forEach(([x, y], i) => { const X = cx + x * s, Y = cy + h / 2 - y * s; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath();
  g.lineWidth = h * 0.06; g.strokeStyle = line; g.stroke(); g.fillStyle = fill; g.fill();
}
