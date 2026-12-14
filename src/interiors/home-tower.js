// Apartment towers and walk-ups: the first homes you can go into. One generator for hundreds of buildings; everything
// follows from ctx.home (see home.js): name, kind ('tower' | 'walkup'), floors, width, seed, sub ('luxury', 'older'...).
//
// Storeys are stacked in one interior at different floor heights:
//   y = 0     tower: the lobby (leasing desk, mail wall, parcel lockers, lounge, community board, lift)
//             walk-up: a stair hall (mailboxes, a bike under the stairs) with real stairs up
//   y = Y1    one residential floor: corridor, numbered doors, two units you can walk into. The first is the model
//             unit until you press E on its key hook ("Make this my place"); from then on it is your home (flag
//             'home.place') with your things in it. The second throws a party after 21:00.
//   y = Y2    towers: the amenity floor (gym, study lounge, game room with Acorn Slide)
//   roof      towers with ctx.home.roof: the lift's top stop puts you out on the real roof.
// Local frame as in kit.js: the street door at the origin, +z into the building, +x on your left as you walk in.
import * as THREE from 'three';

const PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const PALS = [
  { wall: '#ece6da', accent: '#13294b', accent2: '#ff5f05', carpet: '#3f4d66', wood: '#b98d5e', sofa: '#4a5a70', door: '#3b4252', rug: '#c9b28a' },
  { wall: '#e6e9de', accent: '#2f5d3a', accent2: '#d9a441', carpet: '#4b5a4c', wood: '#8c6a45', sofa: '#5d6b52', door: '#34453a', rug: '#d8cfae' },
  { wall: '#f0e4d4', accent: '#b5562a', accent2: '#1f6f78', carpet: '#7a5546', wood: '#c79a6b', sofa: '#9c5b3f', door: '#6b4630', rug: '#e2c7a2' },
  { wall: '#ebe5ec', accent: '#5b3a7a', accent2: '#e0a33a', carpet: '#514263', wood: '#a37b56', sofa: '#6a557f', door: '#453457', rug: '#d6c7dc' },
  { wall: '#e2ebea', accent: '#1f6f78', accent2: '#e96f2c', carpet: '#35555a', wood: '#caa67a', sofa: '#3f6a70', door: '#27494e', rug: '#bfd6d2' },
  { wall: '#e9e9e7', accent: '#2b2d30', accent2: '#c7252c', carpet: '#4a4c50', wood: '#7b5a3c', sofa: '#55585e', door: '#232427', rug: '#b9b4ab' },
];
const OLD_PALS = [
  { wall: '#e9dfc2', accent: '#6b4a2c', accent2: '#a33b2a', carpet: '#6e5a44', wood: '#7a5433', sofa: '#7d6a4a', door: '#5a3e26', rug: '#a8573c' },
  { wall: '#dfe3d0', accent: '#4f5f3a', accent2: '#b98a2e', carpet: '#5b6048', wood: '#6f5034', sofa: '#6c7350', door: '#4a3a28', rug: '#8a7a4a' },
];
// unit types: w = width across the corridor, core = living/kitchen/bath part, the rest is the bedroom strip
const TYPES = {
  studio: { w: 6.2, label: 'studio' },
  flat: { w: 8.8, core: 5.6, label: 'one-bedroom flat' },
  two: { w: 9.5, core: 6.2, label: 'two-bedroom' },
  four: { w: 13.1, core: 6.6, left: 3.1, label: 'four-bedroom' },
};
const FLYERS = [
  ['LOST', 'One earbud (left).', 'Reward: the right one.'], ['SUBLEASE', 'My room, all summer.', 'Mini fridge included.'], ['POTLUCK', 'Friday, 7 pm.', 'Not only chips, please.'],
  ['QUIET HOURS', 'Start at 11 pm.', 'Yes, you too.'], ['FREE COUCH', 'Fourth floor.', 'You carry it.'], ['STUDY GROUP', 'ECE 110, Sundays.', 'Snacks and despair.'],
  ['THANK YOU', 'To whoever folded', 'my laundry.'], ['BROOMBALL', 'Two more players.', 'No skill needed.'], ['FOUND', 'A bike with no seat.', 'Claim it or it is art.'],
  ['TUTORING', 'Calc II. I passed', 'it eventually.'], ['MOVIE NIGHT', 'Rooftop, Saturday.', 'Bring a blanket.'], ['PLANT SITTER', 'Needed over break.', 'He is dramatic.'],
];
const MAIL = ['A pizza coupon, a credit card offer and a postcard from your grandma.', 'Jury duty. In a county you have never lived in.', 'A package slip. The package is, of course, in a locker.',
  'Three catalogs addressed to the last four tenants.', 'A birthday card with a crisp five in it. Grandma remembers.', 'Your I-Card replacement. You found the old one yesterday.',
  'Nothing. The mail carrier waves anyway.', 'A flyer for a new boba place on Green Street. That makes eleven.'];
const FRIDGE = ['Leftover pad thai. Still good. Probably.', 'Half a burrito wrapped in foil. A gift from past you.', 'Cold pizza. Breakfast of champions.', 'A jar of pickles and nothing else. You eat a pickle.',
  'Your roommate\'s yogurt, clearly labelled. You close the fridge. Slowly.', 'String cheese. You peel it properly, like a civilised person.', 'Oat milk, hot sauce and a lime. A meal, technically.',
  'Leftover dining hall cookies in a napkin. Jackpot.'];
const RECIPES = ['instant ramen with an egg', 'a grilled cheese', 'fried rice from last night\'s rice', 'pancakes at 2 pm', 'chili for the whole floor', 'dumplings from the freezer bag'];
const STUDY = ['Forty minutes of real focus. The problem set never saw it coming.', 'You outline the essay. The outline is beautiful. The essay can wait.', 'Flash cards, round three. You know what a monad is now. Sort of.',
  'You finish the lab report before midnight. Somewhere, a TA sheds a tear.', 'Two chapters read, one of them even the right one.'];
const KNOCKS = ['Hey, do you have a phone charger? Mine fell behind the bed and the bed won.', 'Is that your bike in the hall? It is very nice. It is also on my foot.', 'We are ordering pizza. In or out? Decide fast.',
  'Did the fire alarm just chirp at your place too? No? Just mine. Great.', 'Can I borrow a cup of rice? I will return it as fried rice.', 'Sorry, wrong door. Again. They all look the same.',
  'Quick question: is it trash day or recycling day? Nobody on this floor knows.'];
const COUCH = ['You flop. The couch accepts you completely.', 'Five-minute break. The couch has heard that one before.', 'You find a remote, two pens and 35 cents between the cushions.', 'You sink in. Standing up is tomorrow\'s problem.'];
const CHANNELS = [
  ['Channel 3 · Weather', 'Champaign-Urbana: windy. Tomorrow: windy, with corn.'], ['Channel 7 · Illini hoops', 'Illinois by eight with two minutes left. Do not get up.'],
  ['Channel 12 · Squirrel Cam', 'Live from the Main Quad. He has found an entire bagel.'], ['Channel 15 · Dorm Chef', 'Tonight: seven ways to improve instant noodles.'],
  ['Channel 22 · Lecture rerun', '"The proof is left as an exercise." It always is.'], ['Channel 31 · Late-night ad', 'The 3-in-1 rice cooker. It also plays the radio.'],
];

export function build(ik, ctx) {
  const H = ctx.home || {}, game = ctx.game, I = ctx.interiors, door = ctx.door || {};
  const tower = H.kind === 'tower';
  const seed = (((H.seed | 0) || 1) >>> 0), r = rng(seed * 2654435761 + 97);
  for (let i = 0; i < 5; i++) r();
  const pick = (a) => a[Math.floor(r() * a.length)];
  const sub = String(H.sub || '').toLowerCase(), lux = /lux/.test(sub), older = /old/.test(sub);
  const name = H.name || (tower ? 'The Tower' : 'Apartments');
  const floors = Math.max(tower ? 6 : 2, (H.floors | 0) || (tower ? 10 : 3));
  const PAL = older ? pick(OLD_PALS) : pick(PALS);
  const mx = r() < 0.5 ? 1 : -1;                                  // the lobby is mirrored in half the buildings

  // ---- shared sizes
  const C0 = tower ? 8.6 : 7.2, CW = tower ? 2.2 : 1.8, C1 = C0 + CW;   // corridor band on the residential floor
  const Y1 = tower ? 6 : 3.2, Y2 = 12, RH = 2.7;
  const NW = tower ? 2 : clamp(floors, 2, 6), YW = (k) => (k - 1) * Y1;   // walk-ups: every storey, up one stairwell
  const resN = tower ? clamp(3 + Math.floor(r() * (floors - 4)), 2, floors - 1) : 2;
  const amenName = pick(['Sky Lounge', 'The Loft', 'Club Level', 'The Commons']);
  const optsT = tower ? (lux ? ['four', 'two', 'four'] : ['two', 'studio', 'four']) : (older ? ['flat', 'flat', 'studio'] : ['flat', 'studio', 'two']);
  const typeA = pick(optsT), restT = optsT.filter(t => t !== typeA), typeB = restT.length ? pick(restT) : 'studio';
  const nA = 1 + Math.floor(r() * 4), numA = `${resN}0${nA}`, numB = `${resN}0${nA + 1}`;

  ik.ambient = older ? { sky: '#ffe9c4', ground: '#5e4f40', k: 0.6, env: 0.45 } : { sky: '#fff5e6', ground: '#6b5d4c', k: 0.68, env: 0.5 };
  ik.keyK = 0.3;

  // ---- game hooks
  const toast = (a, b, ms = 3400) => { try { game.hud.toast(a, b, ms); } catch { /* no hud */ } };
  const award = (n, why) => { try { game.fun && game.fun.award(n, why); } catch { /* no points */ } };
  const aud = () => (game.activities && game.activities.audio) || null;
  const hour = () => (game.env && typeof game.env.hour === 'number' ? game.env.hour : 14);
  const flag = (k) => I.flags[k];
  const once = (k, n, why) => { if (I.flags[k]) return false; I.setFlag(k, 1); award(n, why); return true; };
  const dayId = () => (I.flags['home.day'] || 0) + ':' + new Date().toDateString();
  const isHome = () => { const h = I.flags['home.place']; return !!h && h.key === door.key; };
  const cyc = {}; const next = (k, arr) => arr[(cyc[k] = ((cyc[k] ?? Math.floor(r() * arr.length)) + 1)) % arr.length];
  const loc = (it, P) => { const dx = P.pos.x - it.root.position.x, dz = P.pos.z - it.root.position.z, c = Math.cos(it.ry), s = Math.sin(it.ry); return [dx * c - dz * s, dx * s + dz * c]; };
  const tp = (it, x, y, z) => { const [wx, wz] = it.T([x, z]); const P = game.player; P.pos.set(wx, y, wz); P.vy = 0; it.coll.cur = y; };
  const spotOf = (it, id) => it.spotsW.find(s => s.id === id);
  const show = (it, id, on) => { const s = spotOf(it, id); if (s) s.hidden = !on; };

  // ---- building helpers
  const WIN = { preset: 'window', color: '#a9bccb' };              // glazing a little dimmer than the kit's, so rooms do not wash out
  const wallX = (z, xa, xb, y, h, ops = [], o = {}) => { if (xa > xb) [xa, xb] = [xb, xa]; ik.wall(o.m || 'plaster', xa, z, xb, z, y, y + h, { thick: o.t ?? 0.2, color: o.c ?? PAL.wall, window: WIN, collide: o.collide,
    openings: ops.map(p => ({ at: Math.min(p[0], p[1]) - xa, w: Math.abs(p[1] - p[0]), y0: y + (p[2] ?? 0), y1: y + (p[3] ?? 2.1) })) }); };
  const wallZ = (x, za, zb, y, h, ops = [], o = {}) => { if (za > zb) [za, zb] = [zb, za]; ik.wall(o.m || 'plaster', x, za, x, zb, y, y + h, { thick: o.t ?? 0.2, color: o.c ?? PAL.wall, window: WIN, collide: o.collide,
    openings: ops.map(p => ({ at: Math.min(p[0], p[1]) - za, w: Math.abs(p[1] - p[0]), y0: y + (p[2] ?? 0), y1: y + (p[3] ?? 2.1) })) }); };
  const dyn = (w, h, cw, ch, x, y, z, ry, k = 1.25) => {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(k, k, k) }));
    me.position.set(x, y, z); me.rotation.y = ry; ik.root.add(me);
    return { g, tex, me, W: cw, H: ch };
  };
  const glowM = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  const stdM = (c, rough = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
  const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const tagNpc = (x, z, o, tag) => { ik.npc(x, z, o); const d = ik.npcs[ik.npcs.length - 1]; d.tag = tag; return d; };
  // a closed apartment door on a wall facing (0, fz), with its number, a mat, and now and then something personal
  const closedDoor = (x, z, fz, y, num, deco) => {
    ik.boxC('wood', x, y, z + fz * 0.03, 0.92, 2.06, 0.05, { color: PAL.door });
    ik.boxC('metal', x, y, z + fz * 0.02, 1.04, 2.12, 0.03, { color: '#d9d5cc' });
    ik.geo('chrome', new THREE.SphereGeometry(0.035, 10, 8), x + 0.36, y + 1.0, z + fz * 0.09, { color: '#c9a35c' });
    ik.text(String(num), x, y + 1.62, z + fz * 0.062, { w: 0.26, h: 0.12, px: 64, ry: fz > 0 ? 0 : PI, bg: '#1d1f22', fg: '#e9d9a6' });
    ik.boxC('fabric', x, y, z + fz * 0.45, 0.8, 0.012, 0.5, { color: pick(['#5a4a3a', '#2f4a3a', '#3a3f58', '#6b2f2f', '#444']) });
    if (deco === 0) ik.geo('matte', new THREE.TorusGeometry(0.17, 0.045, 6, 14), x, y + 1.25, z + fz * 0.08, { color: '#2f6b34' });                    // a wreath
    else if (deco === 1) { ik.boxC('plastic', x - 0.2, y + 0.012, z + fz * 0.42, 0.11, 0.09, 0.27, { color: '#f2f2f2' }); ik.boxC('plastic', x - 0.05, y + 0.012, z + fz * 0.46, 0.11, 0.09, 0.27, { color: '#f2f2f2' }); }   // shoes
    else if (deco === 2) { for (let i = 0; i < 3; i++) ik.boxC('matte', x + 0.62, y + i * 0.045, z + fz * 0.3, 0.42, 0.04, 0.42, { color: i === 2 ? '#c9a36d' : '#b48a5a', ry: i * 0.2 }); }   // pizza boxes
    else if (deco === 3) ik.text('', x, y + 1.25, z + fz * 0.065, { w: 0.34, h: 0.26, px: 96, ry: fz > 0 ? 0 : PI, bg: '#f7f7f4', lines: [''], draw: (g, W, Hh) => { g.fillStyle = '#1f4fbf'; g.font = `600 ${Hh * 0.22}px "Marker Felt", "Comic Sans MS", cursive`; g.textAlign = 'center'; g.fillText('back at 5', W / 2, Hh * 0.35); g.fillStyle = '#c62828'; g.fillText(':)', W / 2, Hh * 0.72); } });
  };
  const bed = (x0, z0, x1, z1, y, color, headZ) => {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
    ik.box('wood', x0, y, z0, x1, y + 0.3, z1, { color: PAL.wood, collide: [y, y + 0.55] });
    ik.box('fabric', x0 + 0.04, y + 0.3, z0 + 0.04, x1 - 0.04, y + 0.5, z1 - 0.04, { color: '#f1eee8' });
    const hz = headZ === 'hi' ? z1 : z0, s = headZ === 'hi' ? -1 : 1;
    ik.box('fabric', x0 + 0.02, y + 0.5, hz + s * 0.75, x1 - 0.02, y + 0.56, hz + s * (z1 - z0 - 0.03), { color });
    ik.box('wood', x0, y, hz - s * 0.03, x1, y + 1.0, hz + s * 0.05, { color: PAL.wood });
    const n = x1 - x0 > 1.3 ? 2 : 1;
    for (let i = 0; i < n; i++) { const px = x0 + (x1 - x0) * (i + 0.5) / n; ik.boxC('fabric', px, y + 0.5, hz + s * 0.38, Math.min(0.62, (x1 - x0) / n - 0.1), 0.12, 0.4, { color: '#ffffff' }); }
  };

  // ================================================================== the lift (towers)
  const stops = [{ y: 0, n: 1, tag: 'L', name: 'Lobby' }];
  if (tower) { stops.push({ y: Y1, n: resN, tag: String(resN), name: `Floor ${resN} · Residences` }, { y: Y2, n: floors, tag: String(floors), name: `Floor ${floors} · ${amenName}` }); }
  // The roof: the lift's top stop (R) and the roof stairs on the top floor put you out on the building's real roof.
  // interiors.exitTo stands you on the drawn roof (the same roof data the Illini Suit and the board use) at the flat
  // spot nearest the roof point, in the air system's roof mode; no roof stop where no such spot is drawn.
  const ROOF_STOP = true;
  let roof = ROOF_STOP && tower && Array.isArray(H.roof) && H.roof.length >= 3 ? H.roof : null;
  if (roof && I && I.roofSpot) { try { const s = I.roofSpot(roof[0], roof[2], roof[1]); roof = s ? [s[0], s[1], s[2]] : null; } catch { roof = null; } }
  const goRoof = (how) => {
    if (!roof) return;
    toast('Roof', `${how} Top of ${name}. Mind the edge.`, 3600); once('home.roof:' + (door.key || name), 8, 'Made it to the roof');
    I.exitTo(roof[0], roof[1], roof[2]);   // (facing: the most open way across the roof)
  };
  const lift = { cur: 0, st: 'idle', t: 0, dest: 0, open: 1, dur: 1, shown: '' };
  let ind = null, panels = null;
  const drawInd = (txt) => { if (!ind || lift.shown === txt) return; lift.shown = txt; const g = ind.g; g.fillStyle = '#08080a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ff8a2a'; g.font = '800 42px ui-monospace, Menlo, Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 34); ind.tex.needsUpdate = true; };
  const callLift = (to) => { if (lift.st !== 'idle') return; lift.dest = to; lift.st = 'close'; lift.t = 0; const A = aud(); if (A) A.blip(740, 0.07, 'sine', 0.08); };
  if (tower) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    ind = { g: cv.getContext('2d'), tex, mat: new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.5, 1.5, 1.5) }) };
    const pm = new THREE.MeshStandardMaterial({ color: '#b4b8bd', roughness: 0.32, metalness: 0.85 });
    panels = [-1, 1].map(s => { const m = add(ik.root, new THREE.BoxGeometry(0.71, 2.2, 0.06), pm, s * 1.06, 1.1, C1 + 0.1); m.userData.s = s; return m; });
    stops.forEach((st, i) => {
      const y = st.y, z0 = C1 + 0.2, z1 = C1 + 2.2;
      ik.floor(lux ? 'marble' : 'terrazzo2', -1.1, C1 - 0.02, 1.1, z1, y);
      ik.ceiling('paint', -1.1, z0, 1.1, z1, y + 2.45, { color: '#ececee' });
      ik.lightPanel(0, y + 2.44, C1 + 1.2, 1.3, 1.0, { k: 2.4 });
      wallZ(-1.2, z0 - 0.1, z1 + 0.2, y, 2.6, [], { m: 'steel', c: '#b9bdc2' }); wallZ(1.2, z0 - 0.1, z1 + 0.2, y, 2.6, [], { m: 'steel', c: '#b9bdc2' });
      wallX(z1 + 0.1, -1.3, 1.3, y, 2.6, [], { m: 'steel', c: '#aeb2b8' });
      ik.box('wood', -1.09, y + 0.05, z1 - 0.02, 1.09, y + 1.0, z1, { color: PAL.wood });                    // wood wainscot at the back
      for (const s of [-1, 1]) ik.tube('chrome', [s * 1.04, y + 0.95, z0 + 0.15], [s * 1.04, y + 0.95, z1 - 0.15], 0.02);
      ik.tube('chrome', [-0.95, y + 1.02, z1 - 0.06], [0.95, y + 1.02, z1 - 0.06], 0.02);
      // frame and indicators (they all show the same counting display)
      for (const s of [-1, 1]) ik.box('steel', s * 0.7, y, C1 - 0.03, s * 0.82, y + 2.32, C1 + 0.0, { color: '#8f9499' });
      ik.box('steel', -0.82, y + 2.2, C1 - 0.03, 0.82, y + 2.32, C1 + 0.0, { color: '#8f9499' });
      const a = add(ik.root, new THREE.PlaneGeometry(0.42, 0.2), ind.mat, 0, y + 2.52, C1 - 0.012); a.rotation.y = PI;
      add(ik.root, new THREE.PlaneGeometry(0.42, 0.2), ind.mat, 0, y + 2.32, z0 + 0.012);
      ik.text('', 0.98, y + 1.25, z0 + 0.012, { w: 0.2, h: 0.62, px: 256, bg: '#2a2c30', lines: [''], draw: (g, W, Hh) => { const L = [roof ? 'R' : '', String(floors), String(resN), 'L'].filter(Boolean); L.forEach((t, k) => { const cy = Hh * (0.16 + k * 0.76 / L.length); g.fillStyle = stops[i].tag === t ? '#ffb347' : '#e8e8e8'; g.beginPath(); g.arc(W / 2, cy, W * 0.3, 0, PI * 2); g.fill(); g.fillStyle = '#1b1b1d'; g.font = `800 ${W * 0.3}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, cy + 2); }); } });
      ik.text('', -0.6, y + 1.5, z1 - 0.03, { w: 0.42, h: 0.3, px: 128, ry: PI, bg: '#f4f1e8', fg: '#333', lines: ['LIFT INSPECTED:', 'eventually'], size: 0.26 });
      // buttons: up on your left as you step in, down on your right
      const up = i < stops.length - 1 ? stops[i + 1] : null, dn = i > 0 ? stops[i - 1] : null;
      const both = (up || (roof && i === stops.length - 1)) && dn;
      if (up) ik.spot('ht-up' + i, both ? 0.55 : 0, C1 + 1.25, `Lift up: ${up.name}`, () => callLift(i + 1), { y, r: both ? 0.75 : 1.05 });
      else if (roof) ik.spot('ht-up' + i, both ? 0.55 : 0, C1 + 1.25, 'Lift up: Roof', () => callLift('roof'), { y, r: both ? 0.75 : 1.05 });
      if (dn) ik.spot('ht-dn' + i, both ? -0.55 : 0, C1 + 1.25, `Lift down: ${dn.name}`, () => callLift(i - 1), { y, r: both ? 0.75 : 1.05 });
    });
    drawInd('L');
    ik.onUpdate((dt, t, g, it) => {
      const P = g.player, A = aud();
      if (lift.st === 'idle') {      // the car is wherever you are (re-entering the building, say)
        let best = 0; stops.forEach((s, i) => { if (Math.abs(s.y - P.pos.y) < Math.abs(stops[best].y - P.pos.y)) best = i; });
        if (best !== lift.cur) { lift.cur = best; drawInd(stops[best].tag); }
      } else {
        lift.t += dt;
        const [lx, lz] = loc(it, P);                                   // stay in the car while it moves
        const cx = clamp(lx, -0.8, 0.8), cz = clamp(lz, C1 + 0.55, C1 + 1.9);
        if (lift.st !== 'open' && (cx !== lx || cz !== lz)) { if (lift.st === 'close' && lz < C1 - 0.1) { lift.st = 'open'; lift.t = 0; } else tp(it, cx, P.pos.y, cz); }
        if (lift.st === 'close') { lift.open = Math.max(0, 1 - lift.t / 0.55); if (lift.t >= 0.55) { lift.st = 'move'; lift.t = 0; const to = lift.dest === 'roof' ? floors + 1 : stops[lift.dest].n; lift.from = stops[lift.cur].n; lift.to = to; lift.dur = clamp(0.9 + 0.2 * Math.abs(to - lift.from), 1.2, 3.2); lift.moved = false; } }
        else if (lift.st === 'move') {
          const f = clamp(lift.t / lift.dur, 0, 1), n = Math.round(lift.from + (lift.to - lift.from) * f);
          const txt = (lift.to > lift.from ? '▲' : '▼') + (n <= 1 ? 'L' : n > floors ? 'R' : n);
          if (txt !== lift.shown) { drawInd(txt); if (A) A.tick(); }
          if (!lift.moved && f >= 0.5 && lift.dest !== 'roof') { lift.moved = true; const [x, z] = loc(it, P); tp(it, x, stops[lift.dest].y, z); for (const m of panels) m.position.y = stops[lift.dest].y + 1.1; }
          if (f >= 1) {
            if (A) A.bell(1046, 0.22);
            if (lift.dest === 'roof') { lift.st = 'idle'; lift.open = 1; lift.cur = 0; drawInd('L'); for (const m of panels) m.position.y = 1.1; goRoof('The lift doors open onto the roof.'); }
            else { lift.cur = lift.dest; lift.st = 'open'; lift.t = 0; drawInd(stops[lift.cur].tag); toast('Ding', stops[lift.cur].name, 2000); }
          }
        } else if (lift.st === 'open') { lift.open = Math.min(1, lift.t / 0.55); if (lift.t >= 0.55) lift.st = 'idle'; }
      }
      for (const m of panels) { m.position.x = m.userData.s * (0.355 + 0.7 * lift.open); if (lift.st === 'idle') m.position.y = stops[lift.cur].y + 1.1; }
    });
  }

  // ================================================================== ground floor
  let lightN = 0; const light = (x, y, z, o) => { ik.light(x, y, z, o); return lightN++; };
  if (tower) {
    const LW = clamp(H.width || 22, 18, 24), x0 = -LW / 2, x1 = LW / 2, LH = 4.2;
    light(0, 3.5, 5, { k: 10, dist: 18 });
    ik.floor(lux ? 'marble' : pick(['terrazzo', 'terrazzo2']), x0, 0, x1, C1, 0);
    ik.ceiling('ceiling', x0, 0, x1, C1, LH);
    wallX(-0.1, x0 - 0.2, x1 + 0.2, 0, LH, [[-1.0, 1.0, 0, 2.5], [x0 + 0.8, -2.2, 0.35, 3.5], [2.2, x1 - 0.8, 0.35, 3.5]]);
    for (let x = x0 + 2.4; x < x1 - 1; x += 1.9) if (Math.abs(x) > 2.4) ik.box('metal', x - 0.03, 0.35, -0.13, x + 0.03, 3.5, -0.07, { color: '#2b2d30' });
    wallZ(x0 - 0.1, -0.2, C1 + 0.2, 0, LH); wallZ(x1 + 0.1, -0.2, C1 + 0.2, 0, LH);
    wallX(C1 + 0.1, x0 - 0.2, x1 + 0.2, 0, LH, [[-0.7, 0.7, 0, 2.2]], { c: PAL.accent });
    ik.entrance({ w: 2.0, h: 2.5 });
    for (let x = x0 + 3; x < x1 - 1; x += 4.2) for (const z of [2.6, 7]) ik.lightPanel(x, LH - 0.01, z, 1.2, 0.5, { k: 2.6 });
    // the name over the lift
    ik.text(name.toUpperCase(), 0, 3.25, C1 - 0.02, { w: Math.min(7, 1.2 + name.length * 0.34), h: 0.62, ry: PI, bg: PAL.accent, fg: '#f1e2b8', weight: 800 });
    ik.box('metal', -3.6, 2.86, C1 - 0.03, 3.6, 2.89, C1 - 0.01, { color: '#c9a35c' });
    // a second lift that has been out of order all semester
    const ox = mx * 2.6;
    ik.boxC('steel', ox, 0, C1 - 0.02, 1.4, 2.2, 0.04, { color: '#a9adb2' }); ik.box('matte', ox - 0.005, 0, C1 - 0.045, ox + 0.005, 2.2, C1 - 0.04, { color: '#555' });
    ik.text('', ox, 1.45, C1 - 0.05, { w: 0.62, h: 0.42, px: 128, ry: PI, bg: '#f6e36b', fg: '#222', lines: ['OUT OF ORDER', 'since move-in day'], size: 0.24 });
    // leasing desk on one side
    const dx = -mx * (LW / 2 - 3.1);
    ik.counter(dx, 5.2, 3.6, mx > 0 ? -PI / 2 : PI / 2, { body: 'wood', bodyColor: PAL.wood, top: lux ? 'marble' : 'matte', topColor: lux ? '#ffffff' : '#2e3034', register: false });
    ik.boxC('plastic', dx - mx * 0.05, 1.05, 4.2, 0.03, 0.34, 0.5, { color: '#141518' });
    ik.cyl('glass', dx, 1.05, 6.3, 0.11, 0.08, 0.1, {}); ik.boxC('matte', dx + mx * 0.1, 1.05, 5.4, 0.22, 0.05, 0.3, { color: PAL.accent2 });
    ik.text('LEASING', -mx * (LW / 2 - 0.03), 2.75, 5.2, { w: 2.6, h: 0.5, ry: mx > 0 ? PI / 2 : -PI / 2, bg: PAL.accent, fg: '#ffffff', weight: 800 });
    ik.text('', -mx * (LW / 2 - 0.03), 1.75, 5.2, { w: 2.2, h: 1.1, ry: mx > 0 ? PI / 2 : -PI / 2, bg: '#f4f1e8', fg: '#222', lines: ['NOW LEASING FOR FALL', `Studios to four-bedrooms`, `Model unit: ${numA}`, 'Ask about the free tote bag'], size: 0.15 });
    ik.npc(dx - mx * 0.85, 5.2, { ry: mx > 0 ? PI / 2 : -PI / 2, pose: 'serve', name: 'Leasing agent', say: [
      `Welcome to ${name}. Tours on the hour, cookies on the half hour.`, `Unit ${numA} on floor ${resN} is the model unit. Take the lift up and try the couch.`,
      'Rent is due on the first. Excuses are due on the second.', 'The package room took in four hundred boxes today. Three were not instant noodles.',
      lux ? 'Yes, the rooftop is real. No, you may not grill up there.' : 'The lift is fast. The other lift is thinking about it.'] });
    ik.spot('ht-lease', dx + mx * 0.9, 6.3, 'Sign a lease', () => makeHome(true), { r: 1.1 });
    // mail wall and parcel lockers on the other side
    const wxm = mx * (LW / 2 - 0.02), wry = mx > 0 ? -PI / 2 : PI / 2;
    ik.text('', wxm, 1.35, 7.4, { w: 3.0, h: 1.5, ry: wry, bg: '#8d8f93', lines: [''], draw: (g, W, Hh) => { const cols = 12, rows = 6; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = 6 + i * (W - 12) / cols, y = 6 + j * (Hh - 12) / rows, w = (W - 12) / cols - 4, h = (Hh - 12) / rows - 4; g.fillStyle = (i + j) % 7 === 3 ? '#b9bcc0' : '#a7aaae'; g.fillRect(x, y, w, h); g.fillStyle = '#3a3c40'; g.font = `600 ${h * 0.34}px system-ui`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(String(200 + j * 100 + i + 1), x + 4, y + 3); g.fillStyle = '#55585d'; g.beginPath(); g.arc(x + w - 9, y + h / 2, 3.5, 0, PI * 2); g.fill(); } } });
    ik.text('MAIL', wxm, 2.35, 7.4, { w: 1.2, h: 0.32, ry: wry, bg: PAL.accent, fg: '#fff' });
    ik.spot('ht-mail', mx * (LW / 2 - 0.9), 7.4, 'Check the mail', () => checkMail(), { r: 1.3 });
    const pxm = mx * (LW / 2 - 0.3);
    ik.box('metal', Math.min(pxm - 0.28, pxm + 0.28), 0, 2.0, Math.max(pxm - 0.28, pxm + 0.28), 2.0, 5.0, { color: PAL.accent2, collide: true });
    ik.text('', mx * (LW / 2 - 0.59), 1.0, 3.5, { w: 2.9, h: 1.9, ry: wry, bg: '#d9dbde', lines: [''], draw: (g, W, Hh) => { let s = seed % 97 + 3; const q = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 6; i++) { let y = 4; while (y < Hh - 8) { const h = Math.min(Hh - 4 - y, Hh * (0.12 + q() * 0.2)); g.fillStyle = '#eceef0'; g.fillRect(4 + i * (W - 8) / 6, y, (W - 8) / 6 - 4, h - 4); g.fillStyle = '#9aa0a6'; g.fillRect(4 + i * (W - 8) / 6 + 6, y + h / 2 - 5, 14, 3); y += h; } } g.fillStyle = '#111'; g.fillRect(W * 0.43, Hh * 0.3, W * 0.14, Hh * 0.2); g.fillStyle = '#7fd0ff'; g.fillRect(W * 0.44, Hh * 0.31, W * 0.12, Hh * 0.12); } });
    ik.text('PARCELS', wxm, 2.35, 3.5, { w: 1.6, h: 0.32, ry: wry, bg: PAL.accent2, fg: '#fff' });
    ik.spot('ht-parcel', mx * (LW / 2 - 1.3), 3.5, 'Pick up a parcel', () => parcel(), { r: 1.3 });
    // lounge
    const lxc = mx * (LW / 2 - 5.6);
    ik.box('fabric', lxc - 2.3, 0, 2.3, lxc + 2.3, 0.014, 6.3, { color: PAL.rug });
    ik.sofa(lxc, 2.9, 2.4, 0, { color: PAL.sofa }); ik.sofa(lxc, 5.8, 2.4, PI, { color: PAL.sofa });
    ik.table(lxc, 4.35, 1.3, 0.7, { h: 0.42, topColor: PAL.wood });
    ik.boxC('matte', lxc - 0.2, 0.42, 4.3, 0.3, 0.03, 0.22, { color: PAL.accent2, ry: 0.3 });
    ik.plant(lxc - mx * 2.9, 6.6, { s: 1.4, pot: PAL.accent }); ik.plant(-mx * 1.6, C1 - 0.6, { s: 1.2 });
    for (const z of [3.2, 5.4]) ik.pendant(lxc, LH, z, { drop: 1.1, r: 0.3, shade: PAL.accent2 });
    ik.npc(lxc + 0.5, 5.75, { ry: PI, pose: 'read', name: 'Resident', say: ['I live on nine. I come down here for the good wifi.', 'Somebody microwaved fish on my floor again.', `Have you seen the ${amenName}? Take the lift to the top.`] });
    // community board
    board(-mx * 4.6, 1.75, C1 - 0.02, PI, -mx * 4.6, C1 - 1.0, 0);
    ik.bin(-mx * 1.2, 0.6);
  } else {
    // ---- walk-up stair hall
    const x0 = -2.6, x1 = 2.6, LH = 3.0, sz0 = C1 + 0.6, sz1 = C1 + 4.2, sz2 = C1 + 5.8, fm = older ? pick(['checker', 'tile']) : pick(['terrazzo2', 'tile', 'oak']);
    light(0, 2.6, 4.5, { k: 4.2, dist: 12 });
    const fmc = fm === 'oak' ? undefined : '#cfc8ba';
    ik.floor(fm, x0, 0, x1, C1, 0, { color: fmc }); ik.floor(fm, -1.5, C1, 1.5, sz2, 0, { color: fmc });
    ik.ceiling('ceiling', x0, 0, x1, C1, LH);
    wallX(-0.1, x0 - 0.2, x1 + 0.2, 0, LH, [[-0.65, 0.65, 0, 2.3], [1.1, 2.2, 0.9, 2.3]]);
    wallZ(x0 - 0.1, -0.2, C1 + 0.2, 0, LH); wallZ(x1 + 0.1, -0.2, C1 + 0.2, 0, LH);
    wallX(C1 + 0.1, x0 - 0.2, x1 + 0.2, 0, LH, [[-1.5, 1.5, 0, 2.75]]);
    ik.entrance({ w: 1.3, h: 2.3 });
    ik.box('wood', x0, 0, 0, x0 + 0.03, 1.0, C1, { color: PAL.wood }); ik.box('wood', x1 - 0.03, 0, 0, x1, 1.0, C1, { color: PAL.wood });      // wainscot
    ik.lightPanel(0, LH - 0.01, 2.6, 0.5, 0.5, { k: 2.0 }); ik.lightPanel(0, LH - 0.01, 6.2, 0.5, 0.5, { k: 2.0 });
    ik.text(name, 0, 2.55, C1 - 0.02, { w: Math.min(4.6, 1 + name.length * 0.22), h: 0.36, ry: PI, bg: PAL.accent, fg: '#f1e2b8' });
    // the stairwell: up along your left, a landing, back along your right; again on every storey up to the top floor
    const top = YW(NW) + RH;
    wallZ(-1.6, C1 + 0.2, sz2 + 0.2, 0, top); wallZ(1.6, C1 + 0.2, sz2 + 0.2, 0, top);
    wallX(sz2 + 0.1, -1.7, 1.7, 0, top, Array.from({ length: NW - 1 }, (_, i) => [-0.8, 0.8, YW(i + 1) + 2.5, YW(i + 1) + 4.3]));
    ik.ceiling('ceiling', -1.5, C1, 1.5, sz2, top);
    const sm = older ? 'wood' : 'terrazzo';
    ik.stairs(0.1, sz0, 1.5, sz1, 0, 1.6, '+z', { mat: sm, color: older ? PAL.wood : undefined, rail: 'right', under: NW >= 3 ? 0.4 : 0 });
    ik.floor(sm, -1.5, sz1, 1.5, sz2, 1.6, { thick: 0.16, color: older ? PAL.wood : undefined });
    ik.stairs(-1.5, sz0, -0.1, sz1, 1.6, Y1, '-z', { mat: sm, color: older ? PAL.wood : undefined, rail: 'left' });
    for (let k = 2; k < NW; k++) {        // the flights above floor 2
      ik.stairs(0.1, sz0, 1.5, sz1, YW(k), YW(k) + 1.6, '+z', { mat: sm, color: older ? PAL.wood : undefined, rail: 'right', under: 0.4 });
      ik.floor(sm, -1.5, sz1, 1.5, sz2, YW(k) + 1.6, { thick: 0.16, color: older ? PAL.wood : undefined });
      ik.stairs(-1.5, sz0, -0.1, sz1, YW(k) + 1.6, YW(k + 1), '-z', { mat: sm, color: older ? PAL.wood : undefined, rail: 'left' });
      ik.lightPanel(0.75, YW(k) + 1.6 - 0.17, sz2 - 0.8, 0.45, 0.45, { k: 2.0 });
    }
    ik.box('plaster', -0.1, 0, sz0, 0.1, YW(NW) + 1.0, sz1, { color: PAL.wall, collide: true });
    ik.box('wood', -0.13, YW(NW) + 1.0, sz0 - 0.03, 0.13, YW(NW) + 1.05, sz1 + 0.03, { color: PAL.wood });
    ik.solidBox(-1.5, sz0, -0.1, sz2, 0, 1.5);
    ik.pendant(0.8, top, sz2 - 0.9, { drop: 1.0, bulb: '#ffe2b0' });
    light(0, 3.6, sz1 + 0.6, { k: 5, dist: 9 });
    // a bike under the stairs
    const bxp = -0.8, bz = sz0 + 1.3, bc = pick(['#c7252c', '#1f63c6', '#2e9e5b', '#ff5f05', '#e8e8e8']);
    for (const s of [-0.52, 0.52]) ik.geo('plastic', new THREE.TorusGeometry(0.33, 0.024, 6, 20), bxp, 0.36, bz + s, { ry: PI / 2, color: '#151517' });
    ik.tube('metal', [bxp, 0.36, bz - 0.52], [bxp, 0.86, bz - 0.2], 0.02, 6, { color: bc }); ik.tube('metal', [bxp, 0.86, bz - 0.2], [bxp, 0.82, bz + 0.34], 0.02, 6, { color: bc });
    ik.tube('metal', [bxp, 0.36, bz + 0.0], [bxp, 0.86, bz - 0.2], 0.02, 6, { color: bc }); ik.tube('metal', [bxp, 0.36, bz + 0.0], [bxp, 0.82, bz + 0.34], 0.02, 6, { color: bc });
    ik.tube('metal', [bxp, 0.36, bz + 0.52], [bxp, 0.98, bz + 0.32], 0.018, 6, { color: '#888' }); ik.tube('metal', [bxp - 0.24, 0.98, bz + 0.32], [bxp + 0.24, 0.98, bz + 0.32], 0.014, 6, { color: '#222' });
    ik.boxC('leather', bxp, 0.9, bz - 0.22, 0.12, 0.05, 0.26, { color: '#1c1c1f' });
    ik.spot('ht-bike', -0.8, C1 + 0.25, 'Ring the bike bell', () => { const A = aud(); if (A && A.bikeBell) A.bikeBell(); toast('Ding ding', next('bike', ['It has been parked here since August. Nobody knows whose it is.', 'The bell works. The brakes are a rumour.', 'A note on the seat: "Please do not ring my bell." Too late.']), 3000); once('home.bell:' + door.key, 3, 'Rang the hall bike'); }, { r: 1.1 });
    // mailboxes, a radiator, the notice board
    const mxw = mx * 2.57, mry = mx > 0 ? -PI / 2 : PI / 2;
    ik.text('', mxw, 1.4, 2.6, { w: 1.7, h: 0.8, ry: mry, bg: '#8a6a2f', lines: [''], draw: (g, W, Hh) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = 5 + i * (W - 10) / 6, y = 5 + j * (Hh - 10) / 2, w = (W - 10) / 6 - 5, h = (Hh - 10) / 2 - 5; g.fillStyle = '#c9a35c'; g.fillRect(x, y, w, h); g.fillStyle = '#5a431c'; g.fillRect(x + 6, y + h * 0.62, w - 12, 5); g.font = `700 ${h * 0.26}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(1 + j * 6 + i), x + w / 2, y + h * 0.3); } } });
    ik.spot('ht-mail', mx * 1.8, 2.6, 'Check the mail', () => checkMail(), { r: 1.2 });
    for (let i = 0; i < 9; i++) ik.box('metal', -mx * 2.56 - 0.05, 0.12, 4.0 + i * 0.11, -mx * 2.56 + 0.05, 0.75, 4.08 + i * 0.11, { color: '#d8d4c8' });
    board(-mx * 2.57, 1.6, 2.2, mx > 0 ? PI / 2 : -PI / 2, -mx * 1.8, 2.2, 0);
    ik.plant(mx * 2.1, 8.3, { s: 0.9 });
  }

  // ---- lobby things to do
  function board(x, y, z, ry, sx, sz, sy) {
    const mine = []; for (let i = 0; i < 6; i++) mine.push(FLYERS[Math.floor(r() * FLYERS.length)]);
    ik.text('', x, y, z, { w: 2.2, h: 1.3, ry, bg: '#a67c52', lines: [''], draw: (g, W, Hh) => {
      g.strokeStyle = '#6b4a2c'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, Hh - 10);
      const cols = ['#fff7c9', '#ffd9d9', '#d9ecff', '#e2ffd9', '#ffffff', '#ffe3bd'];
      mine.forEach((f, i) => { const cx = W * (0.19 + (i % 3) * 0.31), cy = Hh * (0.29 + Math.floor(i / 3) * 0.45); g.save(); g.translate(cx, cy); g.rotate(((i * 37 + seed) % 11 - 5) * 0.012); g.fillStyle = cols[(i + seed) % 6]; g.fillRect(-W * 0.135, -Hh * 0.19, W * 0.27, Hh * 0.38);
        g.fillStyle = '#c62828'; g.beginPath(); g.arc(0, -Hh * 0.165, 5, 0, PI * 2); g.fill(); g.fillStyle = '#1b1b1d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Hh * 0.062}px system-ui, sans-serif`; g.fillText(f[0], 0, -Hh * 0.08); g.font = `500 ${Hh * 0.04}px system-ui, sans-serif`; g.fillText(f[1], 0, Hh * 0.02); g.fillText(f[2], 0, Hh * 0.085); g.restore(); });
    } });
    ik.spot('ht-board', sx, sz, 'Read the board', () => { const f = mine[(cyc.board = ((cyc.board ?? -1) + 1)) % mine.length]; toast(f[0], `${f[1]} ${f[2]}`, 3600); if (cyc.board === mine.length - 1) once('home.board:' + door.key, 4, 'Read every flyer'); }, { r: 1.2, y: sy });
  }
  function checkMail() {
    const d = dayId(), k = 'home.mail';
    if (flag(k) !== d) { I.setFlag(k, d); const A = aud(); if (A) A.blip(520, 0.06, 'square', 0.05); toast('Mail', next('mail', MAIL), 3800); award(2, 'Checked the mail'); }
    else toast('Mail', 'Empty. You already picked it up today. The junk mail misses you.', 3000);
  }
  function parcel() {
    if (once('home.parcel:' + door.key, 8, 'Picked up a parcel')) { const A = aud(); if (A) A.success(); toast('Locker 14 pops open', pick(['The textbook you ordered in week one. It is week twelve.', 'A care package from home: socks, snacks and a note that says "call me".', 'Forty packs of instant noodles. Past you was a visionary.']), 4600); }
    else toast('Parcel lockers', next('parcel', ['Nothing for you. The lockers hum smugly.', 'One locker is ajar. Inside: a single, enormous watermelon. Not yours.', 'Enter pickup code. You do not have a pickup code.']), 3200);
  }
  function makeHome(atDesk) {
    if (isHome()) { toast(name, atDesk ? `You already live here, in ${numA}. The agent gives you a second tote bag anyway.` : 'Your keys are on the hook. This is home.', 3400); return; }
    const first = !I.flags['home.place'], prev = I.flags['home.place'];
    I.setFlag('home.place', { key: door.key, name, unit: numA, bi: H.bi ?? null });
    const A = aud(); if (A) A.success();
    toast('Welcome home', `${name}, unit ${numA} is your place now.${prev && prev.name && prev.name !== name ? ` (You moved out of ${prev.name}.)` : ''} ${atDesk && tower ? `Take the lift to floor ${resN}.` : 'Your things are already in.'}`, 5200);
    if (first) award(15, 'Got a place of your own');
  }

  // ================================================================== the residential floor
  const UA = TYPES[typeA].w, UB = TYPES[typeB].w, Y = Y1;
  const rx0 = -UB - 0.3, rx1 = UA + 0.3;
  const unitA = unit(1, typeA, 'home'), unitB = unit(-1, typeB, 'party');
  // corridor
  ik.floor('carpet', rx0 + 0.1, C0, rx1 - 0.1, C1, Y, { color: PAL.carpet });
  if (!tower) ik.floor('carpet', -1.5, C1, 1.5, C1 + 0.6, Y, { thick: 0.2, color: PAL.carpet });
  ik.ceiling('paint', rx0, -0.2, rx1, C1 + 0.1, Y + RH, { color: '#f6f4ef' });
  wallX(C0, rx0, rx1, Y, RH, [[unitA.dx - 0.5, unitA.dx + 0.5, 0, 2.08], [unitB.dx - 0.5, unitB.dx + 0.5, 0, 2.08]]);
  wallX(C1 + 0.1, rx0, rx1, Y, RH, tower ? [[-0.7, 0.7, 0, 2.2]] : [[-1.5, 1.5, 0, 2.5]]);
  wallZ(rx0 + 0.1, -0.2, C1 + 0.2, Y, RH); wallZ(rx1 - 0.1, -0.2, C1 + 0.2, Y, RH);
  wallZ(0, -0.2, C0, Y, RH);
  ik.box('wood', rx0 + 0.2, Y, C1 - 0.02, -1.6, Y + 0.1, C1, { color: '#e8e4dc' }); ik.box('wood', 1.6, Y, C1 - 0.02, rx1 - 0.2, Y + 0.1, C1, { color: '#e8e4dc' });
  if (!tower && NW < 3) ik.railing(0.1, C1 + 0.6, 1.5, C1 + 0.6, Y, { glass: false });   // (with more storeys the next flight starts here)
  light(0, Y + 2.3, C0 + CW / 2, { k: 5, dist: 12 });
  for (let x = rx0 + 2; x < rx1 - 1; x += 3.6) ik.lightPanel(x, Y + RH - 0.01, C0 + CW / 2, 0.9, 0.3, { k: 2.2, color: '#ffe9cf' });
  ik.text(tower ? `FLOOR ${resN}` : '2', tower ? 1.9 : 2.2, Y + 1.7, C1 - 0.02, { w: tower ? 1.1 : 0.4, h: 0.3, ry: PI, bg: PAL.accent, fg: '#fff' });
  ik.text('EXIT', tower ? -1.6 : 0, Y + 2.45, C1 - 0.03, { w: 0.5, h: 0.2, ry: PI, bg: '#0d3b1e', fg: '#7dff9a', glow: 1.5 });
  ik.cyl('plastic', rx0 + 0.4, Y + 0.5, C1 - 0.2, 0.07, 0.07, 0.45, { color: '#c7252c' });
  ik.plant(rx1 - 0.6, C1 - 0.5, { y: Y, s: 0.9, pot: PAL.accent2 });
  // the two open doors (numbers, mats) and the neighbours' closed ones
  for (const [u, num] of [[unitA, numA], [unitB, numB]]) {
    ik.text(num, u.dx + u.dir * 0.82, Y + 1.6, C0 + 0.105, { w: 0.3, h: 0.14, px: 64, bg: '#1d1f22', fg: '#e9d9a6' });
    ik.boxC('fabric', u.dx, Y, C0 + 0.5, 0.85, 0.012, 0.5, { color: u === unitA ? PAL.accent : '#6b2f2f' });
  }
  let dn = nA + 2;
  for (let x = rx0 + 1.6; x < rx1 - 1; x += 3.1) { if (Math.abs(x) < (tower ? 2.9 : 2.4)) continue; closedDoor(x, C1, -1, Y, `${resN}${String(dn++).padStart(2, '0')}`, Math.floor(r() * 5)); }
  ik.poster(unitA.dx + 2.2 < rx1 - 0.8 ? unitA.dx + 2.2 : unitA.dx - 1.6, Y + 1.5, C0 + 0.105, 0.6, 0.8, 0, { title: pick(['QUAD DAY', 'GO ILLINI', 'RECYCLE', 'FLOOR ' + resN]), sub: pick(['every August', 'since 1867', 'it is not hard', 'best floor']), colors: [PAL.accent, PAL.accent2, '#f4ead8'] });

  // ---- walk-ups: the storeys above yours, as many as the building has. The stairs carry on to the top; each floor is
  // a corridor of the neighbours' doors (one of them answers if you knock); the top floor has the roof hatch.
  if (!tower && NW >= 3) {
    const sz0 = C1 + 0.6, sz1 = C1 + 4.2;
    const NEI = [
      ['"Who is it?" A long pause. "...Never mind. I do not want to know."', 'Silence. Then, very quietly, the TV goes off.', '"We already gave to the canvassers!"'],
      ['A dog barks. Then a person barks. Then a whispered argument about who started it.', 'The dog barks once, politely. It knows you now.', 'Scratching at the bottom of the door. A small paw appears. Then disappears.'],
      ['"If this is about the noise, it was the TV." It was not the TV.', 'A guitar stops mid-chord. "Sorry! Sorry. Last song." It is not the last song.', 'Someone starts the same song again, softer. Progress.'],
      ['The door opens. Someone hands you a slice of pizza and closes the door. No questions asked.', '"Out of pizza. Try again on Friday."', 'A note slides under the door: "pizza fridays. tell no one."'],
      ['"Is that the plumber? It has been three weeks." You are not the plumber.', '"Tell the landlord the radiator is doing the thing again."', 'From inside, the radiator does the thing. CLANK. CLANK. Hissss.'],
      ['Three people shout "COME IN!" at once. The door is locked. Nobody comes to open it.', '"It is open!" It is not open.', 'Laughter, then a board game crashing to the floor. Somebody flipped the table again.'],
    ];
    for (let k = 3; k <= NW; k++) {
      const y = YW(k), cast = NEI[(k + seed) % NEI.length];
      ik.floor('carpet', rx0 + 0.1, C0, rx1 - 0.1, C1, y, { thick: 0.3, skip: 'b', color: PAL.carpet });
      ik.floor('carpet', -1.5, C1, 1.5, sz0, y, { thick: 0.2, color: PAL.carpet });
      ik.ceiling('paint', rx0, C0 - 0.1, rx1, C1 + 0.1, y + RH, { color: '#f6f4ef' });
      wallX(C0, rx0, rx1, y, RH); wallX(C1 + 0.1, rx0, rx1, y, RH, [[-1.5, 1.5, 0, 2.5]]);
      wallZ(rx0 + 0.1, C0 - 0.1, C1 + 0.2, y, RH); wallZ(rx1 - 0.1, C0 - 0.1, C1 + 0.2, y, RH);
      ik.box('wood', rx0 + 0.2, y, C1 - 0.02, -1.6, y + 0.1, C1, { color: '#e8e4dc' }); ik.box('wood', 1.6, y, C1 - 0.02, rx1 - 0.2, y + 0.1, C1, { color: '#e8e4dc' });
      for (let x = rx0 + 2; x < rx1 - 1; x += 3.6) ik.lightPanel(x, y + RH - 0.01, C0 + CW / 2, 0.9, 0.3, { k: 2.2, color: '#ffe9cf' });
      ik.text(String(k), 2.2, y + 1.7, C1 - 0.02, { w: 0.4, h: 0.3, ry: PI, bg: PAL.accent, fg: '#fff' });
      ik.text('EXIT', 0, y + 2.45, C1 - 0.03, { w: 0.5, h: 0.2, ry: PI, bg: '#0d3b1e', fg: '#7dff9a', glow: 1.5 });
      let n = 1; const front = [];
      for (let x = rx0 + 1.4; x < rx1 - 1.0; x += 3.0) { const num = `${k}${String(n++).padStart(2, '0')}`; closedDoor(x, C0 + 0.1, 1, y, num, Math.floor(r() * 5)); front.push([x, num]); }
      for (let x = rx0 + 1.6; x < rx1 - 1; x += 3.1) { if (Math.abs(x) < 2.4) continue; closedDoor(x, C1, -1, y, `${k}${String(n++).padStart(2, '0')}`, Math.floor(r() * 5)); }
      if (k % 2) ik.plant(rx1 - 0.6, C1 - 0.5, { y, s: 0.9, pot: PAL.accent2 }); else ik.bin(rx0 + 0.5, C1 - 0.4, { y });
      // one neighbour answers
      const [kx, kn] = front[Math.floor(r() * front.length)] || [rx0 + 1.4, `${k}01`];
      let kc = 0;
      ik.spot('ht-knock' + k, kx, C0 + 0.75, `Knock on ${kn}`, () => {
        const A = aud(); if (A) { A.blip(140, 0.06, 'square', 0.08); setTimeout(() => A.blip(140, 0.06, 'square', 0.08), 140); }
        toast(`Apartment ${kn}`, cast[kc++ % cast.length], 4200);
        if (kc === 1 && cast === NEI[3]) once('home.pizza:' + door.key, 3, 'A neighbour\'s pizza');
        if (kc === cast.length) once('home.knock:' + door.key + ':' + k, 2, 'Met the neighbours');
      }, { y, r: 1.0 });
    }
    // the top floor: a railing where the stairs end, the roof hatch, and a little something for the climb
    const yt = YW(NW);
    ik.railing(0.1, sz0, 1.5, sz0, yt, { glass: false });
    ik.box('metal', -1.48, yt + RH - 0.05, C1 + 0.06, -0.62, yt + RH, sz0 - 0.04, { color: '#8a8f96' });               // the hatch, over the ladder
    ik.boxC('metal', -0.75, yt + RH - 0.15, C1 + 0.32, 0.06, 0.1, 0.05, { color: '#c9a35c' });                           // its padlock
    for (const lz of [C1 + 0.12, C1 + 0.5]) ik.box('metal', -1.47, yt, lz, -1.41, yt + RH, lz + 0.04, { color: '#6b6f75' });
    for (let i = 0; i < 8; i++) ik.box('metal', -1.47, yt + 0.3 + i * 0.3, C1 + 0.16, -1.42, yt + 0.33 + i * 0.3, C1 + 0.5, { color: '#6b6f75' });
    let hatch = 0;
    ik.spot('ht-hatch', -0.8, C1 + 0.3, 'Try the roof hatch', () => {
      hatch++; toast('Roof hatch', ['Padlocked. A note on the lock: "Landlord only. Yes, we know about the leak."', 'You give the padlock a tug. It has been locked since the building was new. It will outlive us all.', 'Through a crack in the hatch: a sliver of sky and one very interested pigeon.'][Math.min(2, hatch - 1)], 4200);
      if (hatch === 3) once('home.hatch:' + door.key, 2, 'Met the roof pigeon');
    }, { y: yt, r: 1.0 });
    let lastK = 0;
    ik.onUpdate((dt, t, g) => {
      const py = g.player.pos.y; let k = 1; for (let j = 2; j <= NW; j++) if (py > YW(j) - 0.3) k = j;
      if (k === lastK) return; const was = lastK; lastK = k; if (!was || k <= was) return;
      if (k === NW && once('home.top:' + door.key, 4, `Top floor of ${name}`)) toast(`Floor ${NW}: the top`, `${NW} floors and not a lift in sight. Rent is cheaper up here for a reason.`, 4200);
      else if (k >= 3) toast(`Floor ${k}`, k === NW ? 'The top floor. The roof hatch is right above you.' : 'Keep climbing, or knock and say hello.', 2200);
    });
  }

  // ---- one apartment. dir: +1 on your left of the party wall (x > 0), -1 on the right. u runs across the unit from
  // the party wall; z from the street windows (0) to the corridor (C0).
  function unit(dir, type, role) {
    const T = TYPES[type], w = T.w, home = role === 'home';
    const X = (u) => dir * (0.1 + u), zN = C0 - 0.1;
    const c0 = T.left ? T.left + 0.12 : 0, c1 = T.core ? c0 + T.core : w, strip = c1 < w - 0.5;
    const fc = (du, dz) => Math.atan2(dir * du, dz);                 // a facing given in unit coordinates
    const bx = (m, u0, y0, z0, u1, y1, z1, o) => ik.box(m, X(u0), Y + y0, z0, X(u1), Y + y1, z1, o);
    const xr = (u0, u1) => [Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1))];
    const R = {};
    { const [a, b] = xr(-0.1, w + 0.2); ik.floor('oak', a, -0.1, b, C0, Y, { color: older ? '#b8926a' : lux ? '#d9c9b0' : undefined }); }
    // street wall: balcony door, living window, bedroom windows
    const ops = [[X(c0 + 0.9), X(c0 + 2.5), 0.06, 2.2]];
    if (c1 - c0 > 4.4) ops.push([X(c0 + 3.0), X(c1 - 0.45), 0.85, 2.2]);
    if (strip) ops.push([X(c1 + 0.8), X(w - 0.6), 0.9, 2.1]);
    if (T.left) ops.push([X(0.6), X(c0 - 0.9), 0.9, 2.1]);
    { const [a, b] = xr(-0.1, w + 0.3); wallX(-0.1, a, b, Y, RH, ops); }
    for (const u of [c0 + 0.9, c0 + 1.7, c0 + 2.5]) bx('metal', u - 0.03, 0, -0.03, u + 0.03, 2.2, 0.03, { color: '#2b2d30' });
    bx('metal', c0 + 0.9, 2.17, -0.03, c0 + 2.5, 2.23, 0.03, { color: '#2b2d30' }); bx('chrome', c0 + 1.76, 0.95, 0.03, c0 + 1.79, 1.2, 0.06, {});
    bx('fabric', c0 + 0.55, 0.05, 0.02, c0 + 0.85, 2.45, 0.12, { color: PAL.accent }); bx('fabric', c0 + 2.55, 0.05, 0.02, c0 + 2.85, 2.45, 0.12, { color: PAL.accent });
    ik.spot('ht-balc-' + role, X(c0 + 1.7), 0.7, 'Step out on the balcony', () => toast('Balcony', next('balc', [
      tower ? `Floor ${resN}. You can see the Quad from here if you lean. You do not lean.` : 'A folding chair, a dead basil plant and a view of the parking lot. Home.',
      'The wind takes your napkin. It is in Urbana now.', (hour() >= 21 || hour() < 3) ? `Somebody in ${numB} has the bass turned all the way up.` : 'A bus sighs somewhere below. Someone practises trumpet, badly, with heart.',
      'You wave at a stranger on the next balcony. They wave back. Neighbours.']), 3800), { y: Y, r: 0.9 });
    // bathroom by the entry
    const b1 = c0 + 2.2, bz = zN - 2.5;
    { const [a, b] = xr(c0 - 0.02, b1 + 0.12); wallX(bz, a, b, Y, RH, [], { t: 0.12 }); }
    wallZ(X(b1 + 0.06), bz - 0.06, zN + 0.1, Y, RH, [[zN - 1.95, zN - 1.05, 0, 2.05]], { t: 0.12 });
    { const [a, b] = xr(c0, b1); ik.floor('tile', a, bz + 0.06, b, zN, Y + 0.006, { walk: false, ceilBelow: false }); }
    bx('plastic', c0 + 0.04, 0, zN - 0.95, c0 + 0.95, 0.09, zN - 0.02, { color: '#f4f4f2' });
    bx('glass', c0 + 0.95, 0.09, zN - 0.95, c0 + 0.97, 2.0, zN - 0.02, {}); bx('glass', c0 + 0.04, 0.09, zN - 0.97, c0 + 0.5, 2.0, zN - 0.95, {});
    ik.tube('chrome', [X(c0 + 0.5), Y + 2.0, zN - 0.04], [X(c0 + 0.5), Y + 2.05, zN - 0.3], 0.015); ik.cyl('chrome', X(c0 + 0.5), Y + 1.97, zN - 0.32, 0.07, 0.09, 0.05, {});
    ik.cyl('plastic', X(c0 + 0.5), Y, bz + 0.6, 0.19, 0.16, 0.4, { color: '#f6f6f4', seg: 14 }); bx('plastic', c0 + 0.28, 0.4, bz + 0.1, c0 + 0.72, 0.82, bz + 0.3, { color: '#f6f6f4' });
    bx('wood', c0 + 1.15, 0, bz + 0.08, c0 + 2.05, 0.8, bz + 0.55, { color: older ? '#d9d2bd' : '#f1efe9' }); bx('marble', c0 + 1.13, 0.8, bz + 0.07, c0 + 2.07, 0.84, bz + 0.57, {});
    bx('chrome', c0 + 1.22, 1.05, bz + 0.062, c0 + 1.98, 1.85, bz + 0.075, { color: '#dfe8ee' });
    bx('fabric', c0 + 2.1, 1.0, zN - 0.9, c0 + 2.14, 1.6, zN - 0.5, { color: PAL.accent2 });
    ik.lightPanel(X(c0 + 1.2), Y + RH - 0.01, zN - 1.2, 0.45, 0.45, { k: 2.2 });
    // kitchen along the party-side wall
    const klen = type === 'four' ? 1.95 : 2.65, kz1 = bz - 0.1, kz0 = kz1 - klen;
    const cabC = older ? '#d9d2bd' : lux ? '#30343a' : pick(['#f1efe9', '#dfe6ea', '#e9dcc8']);
    bx(older ? 'plastic' : 'steel', c0 + 0.03, 0, kz1 - 0.72, c0 + 0.72, 1.78, kz1, { color: older ? '#efece2' : '#c9ccd0', collide: true });
    bx('chrome', c0 + 0.73, 0.75, kz1 - 0.68, c0 + 0.75, 1.5, kz1 - 0.65, {}); bx('matte', c0 + 0.722, 1.18, kz1 - 0.72, c0 + 0.726, 1.19, kz1, { color: '#555' });
    bx('wood', c0 + 0.03, 0, kz0, c0 + 0.62, 0.88, kz1 - 0.74, { color: cabC, collide: true });
    bx(lux ? 'marble' : 'matte', c0 + 0.02, 0.88, kz0 - 0.01, c0 + 0.65, 0.92, kz1 - 0.74, { color: lux ? '#ffffff' : older ? '#b9a98a' : '#3a3c40' });
    const sz1 = kz1 - 0.8, sz0 = sz1 - 0.62;
    bx('plastic', c0 + 0.05, 0.921, sz0, c0 + 0.6, 0.932, sz1, { color: '#141416' }); bx('plastic', c0 + 0.62, 0.12, sz0 + 0.03, c0 + 0.634, 0.8, sz1 - 0.03, { color: '#1c1d20' });
    for (const [du, dz] of [[0.2, 0.16], [0.2, 0.46], [0.45, 0.16], [0.45, 0.46]]) ik.cyl('plastic', X(c0 + du), Y + 0.932, sz0 + dz, 0.085, 0.085, 0.004, { color: '#2e2e33', seg: 14 });
    ik.cyl('metal', X(c0 + 0.45), Y + 0.936, sz0 + 0.46, 0.13, 0.11, 0.05, { color: '#26262a', seg: 16 }); ik.tube('metal', [X(c0 + 0.56), Y + 0.97, sz0 + 0.46], [X(c0 + 0.8), Y + 0.99, sz0 + 0.5], 0.012, 5, { color: '#1b1b1d' });
    const kq1 = sz0 - 0.1, kq0 = kz0 + 0.1;
    if (kq1 - kq0 > 0.3) { bx('steel', c0 + 0.14, 0.9, kq0, c0 + 0.5, 0.925, kq1, { color: '#7f858b' }); ik.tube('chrome', [X(c0 + 0.08), Y + 0.92, (kq0 + kq1) / 2], [X(c0 + 0.08), Y + 1.2, (kq0 + kq1) / 2], 0.014); ik.tube('chrome', [X(c0 + 0.08), Y + 1.2, (kq0 + kq1) / 2], [X(c0 + 0.26), Y + 1.16, (kq0 + kq1) / 2], 0.012); }
    bx('wood', c0 + 0.03, 1.5, kz0, c0 + 0.38, 2.2, sz0 - 0.04, { color: cabC }); bx('steel', c0 + 0.03, 1.55, sz0, c0 + 0.45, 1.68, sz1, { color: '#9aa0a6' });
    bx('wood', c0 + 0.03, 1.85, sz0 - 0.04, c0 + 0.38, 2.2, kz1 - 0.74, { color: cabC });
    R.kz0 = kz0; R.fridge = [X(c0 + 1.25), kz1 - 0.36]; R.stove = [X(c0 + 1.2), (sz0 + sz1) / 2 - 0.25]; R.pan = [X(c0 + 0.45), Y + 1.0, sz0 + 0.46];
    // entry: an open door leaf, the key hook on the bathroom wall
    const uD = c0 + 3.3; R.dx = X(uD); R.dir = dir;
    bx('wood', uD + 0.5, 0, zN - 0.92, uD + 0.545, 2.06, zN, { color: PAL.door });
    bx('wood', b1 + 0.125, 1.35, zN - 0.75, b1 + 0.15, 1.5, zN - 0.3, { color: PAL.wood });
    for (let k = 0; k < 3; k++) ik.tube('chrome', [X(b1 + 0.15), Y + 1.4, zN - 0.66 + k * 0.14], [X(b1 + 0.2), Y + 1.4, zN - 0.66 + k * 0.14], 0.008, 5);
    R.keys = [X(b1 + 0.55), zN - 0.5];
    // living room
    const tvZ = type === 'studio' ? 3.8 : 1.5, sU = c1 - 2.6;
    bx('wood', c1 - 0.46, 0, tvZ - 0.9, c1 - 0.03, 0.46, tvZ + 0.9, { color: PAL.wood, collide: true });
    bx('plastic', c1 - 0.1, 0.62, tvZ - 0.62, c1 - 0.055, 1.36, tvZ + 0.62, { color: '#0c0c0e' });
    R.tv = [X(c1 - 0.112), Y + 0.99, tvZ, fc(-1, 0)]; R.tvSpot = [X(c1 - 1.3), tvZ];
    if (home) {
      bx('fabric', sU - 0.6, 0, tvZ - 1.25, c1 - 0.6, 0.012, tvZ + 1.25, { color: PAL.rug });
      ik.sofa(X(sU), tvZ, 1.9, fc(1, 0), { y: Y, color: PAL.sofa });
      ik.table(X(c1 - 1.45), tvZ, 0.5, 1.0, { y: Y, h: 0.4, topColor: PAL.wood });
      R.couch = [X(sU + 0.55), tvZ + (type === 'studio' ? -0.2 : 0.9)];
    } else {
      // the party flat keeps the floor clear: sofa under the window, speakers by the TV
      const su = Math.min(c1 - 1.5, c0 + 4.1);
      ik.sofa(X(su), 0.6, 1.9, 0, { y: Y, color: pick(['#5b3a7a', '#7a1f2b', '#1f6f78', '#444a55']) });
      for (const s of [-1, 1]) { bx('matte', c1 - 0.5, 0.46, tvZ + s * 0.86 - 0.16, c1 - 0.14, 1.15, tvZ + s * 0.86 + 0.16, { color: '#141416' }); ik.cyl('plastic', X(c1 - 0.51), Y + 0.95, tvZ + s * 0.86, 0.1, 0.1, 0.02, { rz: PI / 2, color: '#2e2e33' }); }
      R.sofa = [X(su), 0.6];
    }
    ik.pendant(X(c0 + 2.6), Y + RH, Math.max(2.2, tvZ), { drop: 0.45, r: 0.26, shade: PAL.accent2 });
    R.plant = [X(c0 + 0.42), 0.45];
    ik.cyl('matte', R.plant[0], Y, R.plant[1], 0.19, 0.15, 0.36, { color: '#e8e4dc', seg: 14 });
    R.live = [X(c0 + 2.3), Math.max(2.6, tvZ - 0.2)];
    ik.poster(X(c1 - 0.115), Y + 1.75, type === 'studio' ? 1.2 : tvZ + 1.25 > 2.6 ? 0.45 : tvZ + 1.5, 0.5, 0.7, fc(-1, 0), { title: pick(['CORN', 'CHAMBANA', 'QUAD', 'ILLINI', 'GREEN ST']), sub: pick(['est. 1867', 'a love story', 'home', 'forever']), colors: pick([['#13294b', '#ff5f05', '#f4ead8'], ['#f4ead8', '#2f5d3a', '#1b1b1d'], ['#7a1f2b', '#f6c343', '#fff'], ['#1f6f78', '#f4ead8', '#fff']]) });
    // bedrooms
    const strips = [];
    const desk = (u, z, ry, o = {}) => ik.desk(X(u), z, ry, { y: Y, w: 1.2, d: 0.6, topColor: PAL.wood, ...o });
    if (strip) {
      const zb = Math.round(zN * (type === 'flat' ? 0.62 : 0.52) * 10) / 10;
      wallZ(X(c1 + 0.06), -0.1, zN + 0.1, Y, RH, [[zb - 1.15, zb - 0.25, 0, 2.05], [zb + 0.35, zb + 1.25, 0, 2.05]], { t: 0.12 });
      { const [a, b] = xr(c1 + 0.06, w + 0.1); wallX(zb, a, b, Y, RH, [], { t: 0.12 }); }
      // yours: the one with the window
      bed(X(w - 1.55), 0.22, X(w - 0.08), 2.3, Y, home ? PAL.accent : '#8c8f96');
      bx('wood', w - 2.05, 0, 0.2, w - 1.65, 0.5, 0.6, { color: PAL.wood }); ik.cyl('matte', X(w - 1.85), Y + 0.5, 0.4, 0.05, 0.07, 0.22, { color: '#e8e4dc' }); ik.geo('glow', new THREE.SphereGeometry(0.09, 10, 8), X(w - 1.85), Y + 0.8, 0.4, { color: new THREE.Color('#ffd9a0').multiplyScalar(2.2) });
      desk(c1 + 0.5, 1.15, fc(-1, 0), { screen: 'code' });
      bx('wood', w - 1.7, 0, zb - 0.68, w - 0.08, 2.1, zb - 0.07, { color: older ? '#8a6a48' : '#f1efe9', collide: true }); bx('matte', w - 0.895, 0.05, zb - 0.69, w - 0.885, 2.05, zb - 0.68, { color: '#333' });
      for (const s of [-1, 1]) bx('chrome', w - 0.89 + s * 0.08, 0.95, zb - 0.71, w - 0.87 + s * 0.08, 1.2, zb - 0.69, {});
      bx('fabric', c1 + 1.2, 0, 0.5, w - 1.75, 0.012, 2.4, { color: PAL.rug });
      R.bed = [X(w - 0.8), 1.6]; R.desk = [X(c1 + 0.8), 1.15]; R.closet = [X(w - 0.9), zb - 1.0];
      strips.push([c1 + 0.12, w, 0, zb]);
      if (type === 'flat') {
        // the back room is the laundry and storage
        bx('plastic', w - 0.75, 0, zN - 0.72, w - 0.08, 0.9, zN - 0.05, { color: '#f2f2f2', collide: true }); bx('plastic', w - 1.48, 0, zN - 0.72, w - 0.8, 0.9, zN - 0.05, { color: '#f2f2f2', collide: true });
        for (const u of [w - 0.42, w - 1.14]) ik.cyl('plastic', X(u), Y + 0.45, zN - 0.735, 0.2, 0.2, 0.02, { rx: PI / 2, color: '#3a3f47' });
        ik.shelf(X(w - 0.3), zb + 0.9, 1.2, fc(-1, 0), { y: Y, kind: 'boxes', h: 1.7, d: 0.4 });
        R.laundry = [X(w - 1.1), zN - 1.3];
      } else {
        // the roommate's
        bed(X(w - 1.55), zN - 2.25, X(w - 0.08), zN - 0.12, Y, pick(['#7a1f2b', '#2f5d3a', '#444a55', '#b5562a']), 'hi');
        desk(c1 + 0.5, zN - 1.0, fc(-1, 0), { screen: 'terminal' });
        tagNpc(X(c1 + 0.7), zN - 1.0, { y: Y, ry: fc(-1, 0), pose: 'type', name: home ? 'Roommate' : 'Resident', say: home ? [
          'Did you eat my yogurt? It had my name on it. In marker.', 'I am on hour six of this problem set. Send help. Or dumplings.', 'It is your turn to take out the recycling. It has been your turn since October.',
          'If the fire alarm goes off tonight, it was the toast. It is always the toast.'] : ['Party is at nine. Until then I am a serious student.', 'The speakers? For studying. Obviously.'] }, 'room');
        ik.poster(X(w - 0.03), Y + 1.6, zN - 1.2, 0.6, 0.85, fc(-1, 0), { title: pick(['MARCHING ILLINI', 'HACK NIGHT', 'INTRAMURALS', 'OPEN MIC']), sub: pick(['fall season', 'bring a laptop', 'sign up now', 'thursdays']), colors: [PAL.accent2, PAL.accent, '#fff'] });
        strips.push([c1 + 0.12, w, zb + 0.1, zN]);
      }
    } else {
      // studio: bed in the window corner, desk on the outer wall, closet by the door
      bed(X(w - 1.55), 0.22, X(w - 0.08), 2.3, Y, home ? PAL.accent : '#8c8f96');
      desk(w - 0.42, zN - 1.75, fc(1, 0), { screen: 'code' });
      bx('wood', 4.0, 0, zN - 0.62, 5.25, 2.1, zN - 0.03, { color: '#f1efe9', collide: true }); bx('matte', 4.62, 0.05, zN - 0.63, 4.63, 2.05, zN - 0.62, { color: '#333' });
      R.bed = [X(w - 0.8), 1.6]; R.desk = [X(w - 1.0), zN - 1.75]; R.closet = [X(4.6), zN - 1.25];
    }
    if (T.left) {
      // the far pair of bedrooms: one open (the gamer's), one shut for finals
      wallZ(X(c0 - 0.06), -0.1, zN + 0.1, Y, RH, [[0.9, 1.8, 0, 2.05]], { t: 0.12 });
      { const [a, b] = xr(-0.02, c0 - 0.06); wallX(2.95, a, b, Y, RH, [], { t: 0.12 }); }
      bed(X(0.1), 0.22, X(1.5), 2.3, Y, '#3a3f58');
      ik.geo('fabric', new THREE.SphereGeometry(0.42, 12, 8), X(2.3), Y + 0.22, 2.3, { scale: [1, 0.6, 1], color: PAL.accent2 });
      ik.poster(X(0.03), Y + 1.6, 1.3, 0.6, 0.85, fc(1, 0), { title: 'LAN PARTY', sub: 'bring snacks', colors: ['#1b1b1d', '#3fd16a', '#fff'] });
      ik.boxC('wood', X(c0 + 0.02), Y, 3.5, 0.05, 2.06, 0.9, { color: PAL.door });
      ik.text('', X(c0 + 0.05), Y + 1.5, 3.5, { w: 0.5, h: 0.34, px: 128, ry: fc(1, 0), bg: '#f7f7f4', fg: '#c62828', lines: ['FINALS.', 'DO NOT KNOCK.'], size: 0.3 });
    }
    R.c0 = c0; R.c1 = c1; R.w = w; R.X = X; R.zN = zN; R.fc = fc; R.type = type;
    return R;
  }

  // ================================================================== home life (the first unit)
  {
    const U = unitA, yS = { y: Y };
    const li = light(U.live[0], Y + 2.3, U.live[1], { k: 5.5, dist: 11 }); void li;
    const partyLight = light(unitB.live[0], Y + 2.2, unitB.live[1], { k: 4.5, dist: 10, color: '#ffe2c0' });
    if (U.bed) light(U.bed[0], Y + 2.2, U.bed[1], { k: 3.5, dist: 7 });
    // -- your things / the staged model unit
    const mine = new THREE.Group(), staged = new THREE.Group(); ik.root.add(mine); ik.root.add(staged);
    const X = U.X, fc = U.fc;
    { // string lights over the sofa wall, a pennant, a photo wall, a backpack by the door
      const gl = glowM('#ffd27a', 2.4), g = new THREE.SphereGeometry(0.035, 6, 5), pz = U.type === 'four' ? 2.4 : 1.2, bzw = U.zN - 2.5;
      for (let i = 0; i < 12; i++) add(mine, g, gl, X(U.c0 + 1.0 + i * 0.32), Y + 2.38 - Math.sin(i / 11 * PI) * 0.16, 0.14);
      const pen = add(mine, new THREE.PlaneGeometry(0.9, 0.42), new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.9, side: THREE.DoubleSide }), X(U.c0 + 0.04), Y + 1.7, pz); pen.rotation.y = fc(1, 0);
      const txt = ik.text('', X(U.c0 + 0.045), Y + 1.7, pz, { w: 0.86, h: 0.38, px: 128, ry: fc(1, 0), bg: '#ff5f05', fg: '#13294b', lines: ['ILLINOIS'], weight: 800 }); ik.root.remove(txt); mine.add(txt); ik.textMeshes.splice(ik.textMeshes.indexOf(txt), 1);
      const ph = ik.text('', X(U.c0 + 1.45), Y + 1.5, bzw - 0.065, { w: 1.0, h: 0.7, px: 128, ry: PI, bg: PAL.wall, lines: [''], draw: (c, W, Hh) => { const cs = ['#9cc4e4', '#f6c343', '#e96f2c', '#2e9e5b', '#c7252c', '#7a3fa0']; for (let i = 0; i < 6; i++) { const x = W * (0.06 + (i % 3) * 0.32), y = Hh * (0.08 + Math.floor(i / 3) * 0.47); c.fillStyle = '#fff'; c.fillRect(x, y, W * 0.27, Hh * 0.4); c.fillStyle = cs[(i + seed) % 6]; c.fillRect(x + 5, y + 5, W * 0.27 - 10, Hh * 0.4 - 22); c.fillStyle = '#ffffffcc'; c.beginPath(); c.arc(x + W * 0.1, y + Hh * 0.2, 9, 0, PI * 2); c.arc(x + W * 0.17, y + Hh * 0.2, 9, 0, PI * 2); c.fill(); } } }); ik.root.remove(ph); mine.add(ph); ik.textMeshes.splice(ik.textMeshes.indexOf(ph), 1);
      add(mine, new THREE.BoxGeometry(0.32, 0.44, 0.2), stdM('#13294b', 0.9), U.desk[0], Y + 0.22, U.desk[1] + 0.85);
      add(mine, new THREE.BoxGeometry(0.34, 0.03, 0.24), stdM('#b9bcc0', 0.4), X(U.c1 - 1.45), Y + 0.415, (U.type === 'studio' ? 3.8 : 1.5) + 0.1);   // your laptop on the coffee table
      const st = ik.text('', X(U.c1 - 1.45), Y + 0.5, U.type === 'studio' ? 3.8 : 1.5, { w: 0.44, h: 0.22, px: 128, ry: fc(-1, 0), bg: '#ffffff', fg: '#222', lines: ['MODEL UNIT', 'fruit is not real'], size: 0.3 }); ik.root.remove(st); staged.add(st); ik.textMeshes.splice(ik.textMeshes.indexOf(st), 1);
      const fr = new THREE.SphereGeometry(0.05, 8, 6); ['#d9412b', '#f2b134', '#3d7d3a'].forEach((c, i) => add(staged, fr, stdM(c, 0.5), X(U.c1 - 1.45) + 0.05 * (i - 1), Y + 0.45, (U.type === 'studio' ? 3.8 : 1.5) - 0.3 + i * 0.03));
    }
    // -- the plant (it grows when you look after it)
    const leaves = new THREE.Group(); leaves.position.set(U.plant[0], Y + 0.36, U.plant[1]); ik.root.add(leaves);
    { const lm = stdM('#2f6b34', 0.8), lm2 = stdM('#3d7d3a', 0.8); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, g = new THREE.SphereGeometry(0.13, 7, 5); g.scale(1, 1.9, 0.45); g.rotateZ(0.5); g.rotateY(a); add(leaves, g, i % 2 ? lm : lm2, Math.cos(a) * 0.09, 0.2 + (i % 3) * 0.07, Math.sin(a) * 0.09); } }
    const plantName = pick(['Fernando', 'Leaf Erikson', 'Planty', 'Chief Sprout', 'Morrow']);
    // -- the TV
    const tv = dyn(1.18, 0.66, 256, 144, U.tv[0], U.tv[1], U.tv[2], U.tv[3], 1.3);
    let ch = Math.floor(r() * CHANNELS.length), tvOn = true, tvT = 9;
    const drawTV = (t) => {
      const g = tv.g, W = 256, Hh = 144; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (!tvOn) { g.fillStyle = '#060607'; g.fillRect(0, 0, W, Hh); tv.tex.needsUpdate = true; return; }
      if (ch === 0) { g.fillStyle = '#2b6cb0'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#f6c343'; g.beginPath(); g.arc(60, 52, 24, 0, PI * 2); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const x = (t * 30 + i * 90) % 300 - 30; g.beginPath(); g.arc(x, 40 + i * 14, 16, 0, PI * 2); g.arc(x + 18, 44 + i * 14, 13, 0, PI * 2); g.fill(); } g.font = '800 30px system-ui'; g.fillText('WINDY', 170, 60); g.font = '600 15px system-ui'; g.fillText('again', 170, 86); }
      else if (ch === 1) { g.fillStyle = '#0a1c3a'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#c98a4b'; g.fillRect(0, 96, W, 48); g.fillStyle = '#ff5f05'; g.font = '800 26px system-ui'; g.fillText('ILL ' + (71 + Math.floor(t / 7) % 9), 76, 34); g.fillStyle = '#fff'; g.fillText('VIS ' + (63 + Math.floor(t / 11) % 7), 186, 34); g.fillStyle = '#d0641e'; g.beginPath(); g.arc(128 + Math.sin(t * 2) * 80, 100 - Math.abs(Math.sin(t * 5)) * 34, 8, 0, PI * 2); g.fill(); }
      else if (ch === 2) { g.fillStyle = '#7fb069'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#bfe3ff'; g.fillRect(0, 0, W, 50); const x = (t * 40) % 300 - 20, y = 104 - Math.abs(Math.sin(t * 6)) * 14; g.fillStyle = '#8a5a2b'; g.beginPath(); g.ellipse(x, y, 13, 9, 0, 0, PI * 2); g.fill(); g.beginPath(); g.arc(x + 12, y - 7, 6, 0, PI * 2); g.fill(); g.beginPath(); g.ellipse(x - 14, y - 10, 6, 13, -0.5, 0, PI * 2); g.fill(); g.fillStyle = '#c62828'; g.fillRect(8, 8, 46, 16); g.fillStyle = '#fff'; g.font = '800 11px system-ui'; g.fillText('LIVE', 31, 17); }
      else if (ch === 3) { g.fillStyle = '#f4ead8'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#b5562a'; g.fillRect(0, 100, W, 44); g.fillStyle = '#333'; g.beginPath(); g.ellipse(128, 96, 46, 14, 0, 0, PI * 2); g.fill(); g.strokeStyle = '#f2b134'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(96 + i * 12, 94); g.quadraticCurveTo(100 + i * 12 + Math.sin(t * 3 + i) * 6, 70, 96 + i * 12, 52); g.stroke(); } g.fillStyle = '#222'; g.font = '800 17px system-ui'; g.fillText('DORM CHEF', 128, 24); }
      else if (ch === 4) { g.fillStyle = '#1f3d2b'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#e8f0e8'; g.font = '600 15px "Marker Felt", "Comic Sans MS", cursive'; g.fillText('lim  f(x) = L', 110, 40); g.fillText('x→a', 78, 56); g.fillText('proof: exercise', 130, 86); g.fillStyle = '#c9a35c'; g.fillRect(0, 128, W, 16); }
      else { g.fillStyle = (Math.floor(t * 2) % 2) ? '#c7252c' : '#f6c343'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#fff'; g.font = '800 24px system-ui'; g.fillText('ONLY $19.99', 128, 46); g.font = '700 15px system-ui'; g.fillStyle = '#111'; g.fillText('RICE COOKER + RADIO', 128, 84); g.fillText('call now', 128, 110); }
      tv.tex.needsUpdate = true;
    };
    drawTV(0);
    ik.spot('ht-tv', U.tvSpot[0], U.tvSpot[1], 'Change the channel', () => { const A = aud(); if (A) A.tick(); ch = (ch + 1) % (CHANNELS.length + 1); tvOn = ch < CHANNELS.length; if (!tvOn) { ch = -1; toast('TV', 'Off. The room is suddenly very quiet.', 2200); } else { toast(CHANNELS[ch][0], CHANNELS[ch][1], 3600); cyc.tvn = (cyc.tvn || 0) + 1; if (cyc.tvn === CHANNELS.length) once('home.tv', 4, 'Channel surfed the lot'); } drawTV(0); }, { ...yS, r: 0.8 });
    if (U.couch) ik.spot('ht-couch', U.couch[0], U.couch[1], 'Flop on the couch', () => toast('Couch', next('couch', COUCH), 3000), { ...yS, r: 0.75 });
    // -- keys: make it yours
    ik.spot('ht-keys', U.keys[0], U.keys[1], 'Make this my place', () => makeHome(false), { ...yS, r: 0.8 });
    // -- bed
    let asleep = false;
    ik.spot('ht-bed', U.bed[0], U.bed[1], 'Sleep', async () => {
      if (asleep) return;
      if (!isHome()) { toast('Model unit', 'The leasing agent would rather you did not nap in the model unit. Make it your place first (the key hook by the door).', 4200); return; }
      const h = hour();
      if (h >= 6 && h < 9.5) { toast('Snooze', 'You only just got up. Five more minutes turns into none: you are wide awake.', 3200); return; }
      asleep = true;
      try {
        await I.fadeTo(1); I.fadeMsg('Zzz…'); const A = aud(); if (A) { A.blip(330, 0.5, 'sine', 0.05); setTimeout(() => A.blip(262, 0.6, 'sine', 0.05), 500); }
        await wait(1500);
        if (game.env && game.env.setHour) game.env.setHour(7.5);
        I.setFlag('home.day', (I.flags['home.day'] || 0) + 1);
        I.fadeMsg(''); await I.fadeTo(0);
        toast('Good morning', `7:30 am at ${name}. ${pick(['You slept like a rock. A well-rested rock.', 'No alarm, no 8 am. Suspicious, but lovely.', 'You dreamed you forgot a final. You did not. Probably.'])}`, 4600);
        once('home.slept', 6, 'First night in your own place');
      } finally { asleep = false; I.fadeMsg(''); }
    }, { ...yS, r: 1.3 });
    // -- desk
    ik.spot('ht-desk', U.desk[0], U.desk[1], 'Study', () => {
      if (!isHome()) { toast('Model unit', 'The laptop is cardboard. The textbook is a box painted like a textbook.', 3400); return; }
      const d = dayId();
      if (flag('home.study') === d) { toast('Desk', next('nostudy', ['You already studied today. Sleep on it and come back tomorrow.', 'Your brain is full. Go touch grass on the Quad.', 'You open the notes. You close the notes. Tomorrow.']), 3200); return; }
      I.setFlag('home.study', d); const A = aud(); if (A) A.chirp();
      toast('Study session', next('study', STUDY), 4200); award(4, 'Studied at home');
    }, { ...yS, r: 0.8 });
    // -- closet
    ik.spot('ht-closet', U.closet[0], U.closet[1], 'Open the closet', () => {
      if (!isHome()) { toast('Model unit', 'Six empty hangers and one staged cardigan.', 2800); return; }
      try { game.hud.openCustomize(); } catch { toast('Closet', 'Orange, blue, or the hoodie you have worn all week?', 2800); }
    }, { ...yS, r: 0.7 });
    // -- fridge
    ik.spot('ht-fridge', U.fridge[0], U.fridge[1], 'Raid the fridge', () => {
      const A = aud(); if (A) A.blip(180, 0.1, 'sine', 0.1);
      if (!isHome()) { toast('Model unit', 'One plastic lemon and a bottle of water glued to the shelf.', 3000); return; }
      cyc.fr = (cyc.fr || 0) + 1;
      if (cyc.fr % 6 === 0) { toast('Fridge', 'Empty. Time for a County Market run.', 2800); return; }
      toast('Fridge', next('fridge', FRIDGE), 3600); if (A && A.crunch) A.crunch(); once('home.fridge', 3, 'Midnight snack');
    }, { ...yS, r: 0.75 });
    // -- stove: start cooking, then take it off the heat while the light is green
    const heat = add(ik.root, new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16), glowM('#ff5f05', 0.01), U.pan[0], U.pan[1] - 0.062, U.pan[2]);
    const lamp = add(ik.root, new THREE.SphereGeometry(0.045, 10, 8), glowM('#333333', 1), U.pan[0], U.pan[1] + 0.62, U.pan[2]);
    const steam = [0, 1, 2].map(i => { const m = add(ik.root, new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, depthWrite: false }), U.pan[0], U.pan[1], U.pan[2]); m.userData.ph = i / 3; return m; });
    const cook = { st: 'idle', t: 0, dish: '', ready: 4, burn: 6.2, smoke: 0 };
    const knock = { st: 'none', t: 20 + r() * 25, why: '' };
    ik.spot('ht-cook', U.stove[0], U.stove[1], 'Cook something', (g, s) => {
      const A = aud();
      if (cook.st === 'idle') { cook.st = 'hot'; cook.t = 0; cook.dish = next('dish', RECIPES); cook.ready = 3.2 + r() * 2; cook.burn = cook.ready + 1.5; s.label = 'Take it off the heat'; toast('Cooking', `You start ${cook.dish}. Take it off when the light over the stove turns green.`, 3600); if (A) A.blip(300, 0.2, 'sawtooth', 0.04); return; }
      const t = cook.t; cook.st = 'idle'; s.label = 'Cook something';
      if (t < cook.ready) toast('Undercooked', `That is ${cook.dish} in spirit only. You eat it anyway.`, 3400);
      else if (t < cook.burn) { if (A) A.success(); toast('Perfect', `${cook.dish[0].toUpperCase() + cook.dish.slice(1)}, done just right. The whole floor can smell it.`, 3800); cyc.cooked = (cyc.cooked || 0) + 1; if (!once('home.cook', 6, 'Cooked a real meal')) award(1, 'Home cooking'); }
    }, { ...yS, r: 0.75 });
    // -- shower
    const water = new THREE.Group(); water.visible = false; ik.root.add(water);
    { const wm = new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.55 }); for (let i = 0; i < 9; i++) add(water, new THREE.CylinderGeometry(0.006, 0.006, 1.7, 4), wm, X(U.c0 + 0.5) + ((i % 3) - 1) * 0.07, Y + 1.05, U.zN - 0.32 + (Math.floor(i / 3) - 1) * 0.07); }
    const shower = { t: -1, cold: false };
    ik.spot('ht-shower', X(U.c0 + 1.25), U.zN - 0.75, 'Take a shower', () => { if (shower.t >= 0) return; shower.t = 0; shower.cold = false; water.visible = true; toast('Shower', 'Hot water. Glorious. You begin a concert for one.', 2600); }, { ...yS, r: 0.8 });
    // -- plant
    ik.spot('ht-plant', U.plant[0] + U.dir * 0.5, U.plant[1] + 0.4, 'Water the plant', () => {
      if (!isHome()) { toast('Model unit', 'It is plastic. Very convincing plastic.', 2600); return; }
      const d = dayId();
      if (flag('home.water') === d) { toast(plantName, 'Already watered today. Any more and it files a complaint.', 3000); return; }
      I.setFlag('home.water', d); I.setFlag('home.plant', Math.min(12, (I.flags['home.plant'] || 0) + 1));
      const A = aud(); if (A) A.chirp();
      toast(plantName, `${plantName} perks up. ${['A new leaf is on the way.', 'It leans toward the window, pleased.', 'It has outgrown you emotionally.'][(I.flags['home.plant'] || 0) % 3]}`, 3600); award(2, 'Looked after ' + plantName);
    }, { ...yS, r: 0.8 });
    if (U.laundry) ik.spot('ht-laundry', U.laundry[0], U.laundry[1], 'Do laundry', () => toast('Laundry', next('laundry', ['Somebody\'s socks have been in the dryer for three days. You fold them. You are a good person.', 'One sock goes in. No socks come out. Science cannot explain it.', 'Warm towels straight from the dryer. Peak living.']), 3600), { ...yS, r: 0.85 });
    // -- the neighbour who knocks
    tagNpc(U.dx, C0 + 0.75, { y: Y, ry: PI, pose: 'stand', name: 'Neighbour' }, 'knock');
    ik.spot('ht-knock', U.dx, U.zN - 0.5, 'Answer the door', () => {
      if (knock.st !== 'wait') return; knock.st = 'talk'; knock.t = 5;
      toast('Neighbour', knock.why || next('knock', KNOCKS), 4600); if (!once('home.knock', 5, 'Met the neighbours')) award(1, 'Neighbourly');
    }, { ...yS, r: 1.3 });

    // ================================================================ the party (second unit, after 21:00)
    const V = unitB;
    const partyG = new THREE.Group(); partyG.visible = false; ik.root.add(partyG);
    const pc = [V.live[0], V.live[1]];
    const blobs = [], bulbs = [];
    { const cg = new THREE.CylinderGeometry(0.04, 0.03, 0.11, 10), cm = [stdM('#c7252c', 0.5), stdM('#1f63c6', 0.5), stdM('#f2f2f2', 0.5)];
      const kx = V.X(V.c0 + 0.57);
      for (let i = 0; i < 6; i++) add(partyG, cg, cm[i % 3], kx, Y + 0.975, V.kz0 + 0.08 + i * 0.1);
      for (let i = 0; i < 4; i++) add(partyG, cg, cm[(i + 1) % 3], V.X(V.c1 - 0.25), Y + 0.515, (V.type === 'studio' ? 3.8 : 1.5) - 0.3 + i * 0.2);
      const cols = ['#ff2d6f', '#2d9bff', '#49ff7a', '#ffd22d', '#b04dff'];
      for (let i = 0; i < 5; i++) { const m = add(partyG, new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.5, depthWrite: false }), pc[0], Y + 0.02, pc[1]); m.rotation.x = -PI / 2; blobs.push(m); }
      for (let i = 0; i < 4; i++) bulbs.push(add(partyG, new THREE.SphereGeometry(0.07, 10, 8), glowM(cols[i], 2.5), pc[0] + (i % 2 ? 0.25 : -0.25), Y + RH - 0.12, pc[1] + (i < 2 ? 0.25 : -0.25)));
      add(partyG, new THREE.BoxGeometry(0.6, 0.06, 0.6), stdM('#1b1b1d', 0.5), pc[0], Y + RH - 0.04, pc[1]);
    }
    const dancers = [[-0.9, -0.5], [0.8, -0.7], [0.1, 0.7], [-0.8, 1.0], [1.1, 0.6]];
    dancers.forEach(([dx2, dz2], i) => tagNpc(pc[0] + dx2 * 0.9, pc[1] + dz2 * 0.9, { y: Y, ry: Math.atan2(-dx2, -dz2), pose: 'stand' }, 'party'));
    tagNpc(V.sofa ? V.sofa[0] : pc[0], V.sofa ? V.sofa[1] + 0.05 : pc[1], { y: Y, ry: 0, pose: 'read', name: 'Resident' }, 'day');
    ik.spot('ht-day', V.sofa ? V.sofa[0] : pc[0], (V.sofa ? V.sofa[1] : pc[1]) + 0.9, 'Say hi', () => toast(`Unit ${numB}`, next('day', ['Come back after nine. We are having a few people over. Forty is a few.', 'It is quiet now because the speakers are charging. Emotionally.', 'You live next door? Then you are invited. That way you cannot complain.']), 4000), { ...yS, r: 1.2 });
    const dance = { combo: 0, best: 0 };
    let beat = 0, beatN = 0;
    ik.spot('ht-dance', pc[0], pc[1], 'Dance (press E on the beat)', () => {
      const A = aud(), ph = beat / 0.5, off = Math.min(ph, 1 - ph) * 0.5;      // seconds from the nearest beat
      if (off < 0.13) { dance.combo++; if (A) A.blip(880 + dance.combo * 40, 0.08, 'triangle', 0.1); if (dance.combo === 4) toast('Dance floor', 'On the beat! Keep going.', 1600); if (dance.combo === 8) { toast('Dance floor', 'Eight in a row. The room makes a circle around you.', 3600); if (!once('home.dance', 10, 'Life of the party')) award(2, 'Dance floor'); } if (dance.combo === 16) toast('Dance floor', 'Sixteen! Somebody is filming. You are the party now.', 3600); }
      else { if (dance.combo >= 2) toast('Dance floor', `Off the beat after ${dance.combo}. Listen for the kick drum.`, 2200); dance.combo = 0; if (A) A.blip(160, 0.12, 'square', 0.05); }
    }, { ...yS, r: 1.1 });
    ik.spot('ht-cup', V.fridge[0], V.kz0 + 0.4, 'Grab a cup', () => toast('Party', next('cup', ['Lemonade. Somebody\'s roommate made it from actual lemons.', 'Mystery punch. It is mostly fruit and optimism.', 'Water, because you have an 8 am. Responsible.']), 3000), { ...yS, r: 0.8 });

    // ================================================================ per-frame: home life and the party
    let wasParty = null, wasHome = null, lastY = -99;
    ik.onUpdate((dt, t, g, it) => {
      const P = g.player, A = aud(), onFloor = Math.abs(P.pos.y - Y) < 1.2;
      const hm = isHome(), h = hour(), party = h >= 21 || h < 3;
      if (hm !== wasHome) { wasHome = hm; mine.visible = hm; staged.visible = !hm; const s = spotOf(it, 'ht-keys'); if (s) s.label = hm ? 'Your keys' : 'Make this my place'; }
      { const k = 0.75 + 0.06 * (hm ? (I.flags['home.plant'] || 0) : 2); leaves.scale.setScalar(k); }
      if (party !== wasParty || it.spotsW !== lastY) {
        wasParty = party; lastY = it.spotsW; partyG.visible = party;
        show(it, 'ht-dance', party); show(it, 'ht-cup', party); show(it, 'ht-day', !party); show(it, 'ht-knock', knock.st === 'wait');
        const s = spotOf(it, 'ht-keys'); if (s) s.label = hm ? 'Your keys' : 'Make this my place';
        const cs = spotOf(it, 'ht-cook'); if (cs) cs.label = cook.st === 'hot' ? 'Take it off the heat' : 'Cook something';
      }
      for (const p of it.npcs) {
        const tag = p.def.tag; if (!tag) continue;
        if (tag === 'day') p.holder.visible = !party;
        else if (tag === 'knock') p.holder.visible = knock.st === 'wait' || knock.st === 'talk';
        else if (tag === 'party') {
          p.holder.visible = party; if (!party || !onFloor) continue;
          const c = p.ch, b = t * PI * 4 + p.ph * 3;
          p.holder.position.y = p.def.y + Math.abs(Math.sin(b * 0.5)) * 0.07; p.holder.rotation.y = p.def.ry + Math.sin(t * 0.8 + p.ph) * 0.7;
          for (const a of c.arms) { const up = Math.max(0, Math.sin(b * 0.5 + (a.s > 0 ? 0 : PI) + p.ph)); a.sh.rotation.x = -0.35 - 2.3 * up; a.sh.rotation.z = a.s * (0.25 + 0.25 * up); a.el.rotation.x = -1.3 + 0.9 * up; }
          if (c.chest) c.chest.rotation.y = Math.sin(b * 0.5) * 0.3; if (c.head) c.head.rotation.x = Math.sin(b) * 0.12;
        }
      }
      if (!onFloor) return;
      const [lx, lz] = loc(it, P);
      const inA = lx * unitA.dir > 0.1 && lz < C0, inB = lx * unitB.dir > 0.1 && lz < C0;
      // TV
      if (tvOn) { tvT += dt; if (tvT > 0.2 && inA) { tvT = 0; drawTV(t); } }
      // cooking
      if (cook.st === 'hot') {
        cook.t += dt;
        const c = cook.t < cook.ready ? '#ffb020' : cook.t < cook.burn ? '#35ff6a' : '#ff2a2a';
        lamp.material.color.set(c).multiplyScalar(2.4); heat.material.color.set('#ff5f05').multiplyScalar(1.2 + Math.sin(t * 9) * 0.3);
        steam.forEach(m => { const f = (t * 0.7 + m.userData.ph) % 1; m.position.y = U.pan[1] + f * 0.6; m.scale.setScalar(0.6 + f * 1.6); m.material.opacity = 0.28 * (1 - f); m.material.color.set(cook.t > cook.burn ? '#444444' : '#ffffff'); });
        if (cook.t > cook.burn + 2.2) {     // burnt: the smoke alarm, then the neighbour
          cook.st = 'idle'; const s = spotOf(it, 'ht-cook'); if (s) s.label = 'Cook something';
          toast('Smoke alarm!', `You burnt the ${cook.dish}. The alarm tells the entire building.`, 4200);
          if (A) for (let i = 0; i < 6; i++) setTimeout(() => A.blip(3100, 0.16, 'square', 0.07), i * 260);
          if (knock.st === 'none') { knock.t = 2.5; knock.why = 'Everything OK in here? I could smell that from the lift. I brought a towel to wave at the alarm.'; }
          once('home.burnt', 3, 'Set off the smoke alarm');
        }
      } else { lamp.material.color.set('#2a2a2a'); heat.material.color.set('#000000'); for (const m of steam) m.material.opacity = 0; }
      // shower
      if (shower.t >= 0) {
        shower.t += dt; water.children.forEach((m, i) => { m.position.y = Y + 1.05 + ((t * 3 + i * 0.37) % 0.12); });
        if (!shower.cold && shower.t > 3) { shower.cold = true; if (A) A.blip(1400, 0.3, 'sine', 0.08); toast('COLD!', next('cold', ['Somebody on the floor flushed. The water goes arctic.', 'The hot water runs out mid-chorus. You finish the song in a higher key.', 'The building\'s one water heater has made its choice. It was not you.']), 3800); once('home.shower', 3, 'Survived the shower'); }
        if (shower.t > 5) { shower.t = -1; water.visible = false; }
      }
      // the neighbour
      if (knock.st === 'none') { if (hm && inA) { knock.t -= dt; if (knock.t <= 0) { knock.st = 'wait'; knock.t = 25; show(it, 'ht-knock', true); toast('Knock knock', 'Somebody is at your door.', 2600); if (A) for (let i = 0; i < 3; i++) setTimeout(() => A.thud(), i * 190); } } else if (knock.why && inA) { knock.t -= dt; if (knock.t <= 0) { knock.st = 'wait'; knock.t = 25; show(it, 'ht-knock', true); toast('Knock knock', 'Somebody is at the door.', 2600); if (A) for (let i = 0; i < 3; i++) setTimeout(() => A.thud(), i * 190); } } }
      else { knock.t -= dt; if (knock.t <= 0) { if (knock.st === 'wait') toast('Neighbour', 'They gave up and slid a note under the door: "never mind :)"', 3000); knock.st = 'none'; knock.why = ''; knock.t = 45 + Math.random() * 40; show(it, 'ht-knock', false); } }
      // the party
      const pl = I.pool && I.pool[partyLight];
      if (party) {
        const near = inB ? 1 : (lz >= C0 || inA) ? 0.35 : 0.2;
        beat += dt;
        if (beat >= 0.5) { beat -= 0.5; beatN++; if (A) { A.blip(62, 0.16, 'sine', 0.3 * near); if (beatN % 2) A.blip(190, 0.05, 'square', 0.035 * near); A.blip([110, 110, 146.8, 98][Math.floor(beatN / 4) % 4] * (beatN % 4 === 3 ? 1.5 : 1), 0.14, 'sawtooth', 0.045 * near); } }
        else if (beat >= 0.25 && beat - dt < 0.25 && A) A.blip(5200, 0.025, 'square', 0.02 * near);
        blobs.forEach((m, i) => { const a = t * (0.7 + i * 0.13) + i * 1.3; m.position.x = pc[0] + Math.cos(a) * 1.4; m.position.z = pc[1] + Math.sin(a * 1.3) * 1.3; m.scale.setScalar(0.8 + 0.3 * Math.sin(t * 3 + i)); });
        const pulse = 1 - (beat / 0.5) * 0.6;
        bulbs.forEach((m, i) => m.scale.setScalar(0.8 + pulse * 0.7 * ((beatN + i) % 2 ? 1 : 0.4)));
        if (pl && pl.visible) { pl.color.setHSL((t * 0.22) % 1, 1, 0.55); pl.intensity = 5 + pulse * 5; }
      } else if (pl && pl.visible && pl.intensity !== 4.5) { pl.color.set('#ffe2c0'); pl.intensity = 4.5; }
    });
  }

  // ================================================================== the amenity floor (towers)
  if (tower) amenity();
  function amenity() {
    const y = Y2, AW = 22, x0 = -AW / 2, x1 = AW / 2, AH = 3.3, yS = { y };
    const gl = light(-6.5, y + 2.8, 5, { k: 8, dist: 14 }); void gl; light(6.5, y + 2.8, 5, { k: 8, dist: 14 });
    ik.floor('oak', x0, 0, x1, C1, y, { color: '#cdb893' });
    ik.ceiling('ceiling', x0, 0, x1, C1, y + AH);
    wallX(-0.1, x0 - 0.2, x1 + 0.2, y, AH, [[x0 + 0.5, -0.4, 0.3, 3.0], [0.4, x1 - 0.5, 0.3, 3.0]]);
    for (let x = x0 + 2.2; x < x1 - 1; x += 2.1) if (Math.abs(x) > 0.6) ik.box('metal', x - 0.03, y + 0.3, -0.13, x + 0.03, y + 3.0, -0.07, { color: '#2b2d30' });
    wallZ(x0 - 0.1, -0.2, C1 + 0.2, y, AH, [], { c: PAL.accent }); wallZ(x1 + 0.1, -0.2, C1 + 0.2, y, AH);
    wallX(C1 + 0.1, x0 - 0.2, x1 + 0.2, y, AH, [[-0.7, 0.7, 0, 2.2]]);
    ik.text(amenName.toUpperCase(), 3.2, y + 2.3, C1 - 0.02, { w: 3.2, h: 0.45, ry: PI, bg: PAL.accent, fg: '#f1e2b8', weight: 800 });
    for (let x = x0 + 2.5; x < x1 - 1; x += 4.2) for (const z of [2.6, 7.6]) ik.lightPanel(x, y + AH - 0.01, z, 1.2, 0.4, { k: 2.5 });
    // ---- game room (right as you step out): Acorn Slide
    const gx = -7.4, gz0 = 2.3, gz1 = 7.3, top = y + 0.84;
    ik.box('wood', gx - 0.42, y + 0.7, gz0 - 0.12, gx + 0.42, top - 0.01, gz1 + 0.12, { color: '#5a3d26', collide: [y, y + 0.9] });
    ik.box('wood', gx - 0.31, top - 0.01, gz0, gx + 0.31, top, gz1, { color: '#e2c79a' });
    for (const s of [-1, 1]) { ik.box('wood', gx + s * 0.31, top - 0.01, gz0 - 0.12, gx + s * 0.42, top + 0.05, gz1 + 0.12, { color: '#5a3d26' }); for (const z of [gz0 + 0.3, gz1 - 0.3]) ik.boxC('wood', gx + s * 0.34, y, z, 0.09, 0.7, 0.09, { color: '#3d2a1b' }); }
    ik.box('wood', gx - 0.42, top - 0.01, gz1 + 0.02, gx + 0.42, top + 0.05, gz1 + 0.12, { color: '#5a3d26' });
    const zone = ik.text('', gx, top + 0.003, gz0 + 0.85, { w: 0.62, h: 1.7, px: 256, bg: '#e2c79a', lines: [''], draw: (g, W, Hh) => { const B = [[0, 0.35 / 1.7, '#c7252c', '3'], [0.35 / 1.7, 0.9 / 1.7, '#f2b134', '2'], [0.9 / 1.7, 1, '#2e9e5b', '1']]; for (const [a, b, c, n] of B) { g.fillStyle = c; g.globalAlpha = 0.8; g.fillRect(0, Hh * a, W, Hh * (b - a)); g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = `800 ${W * 0.55}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, W / 2, Hh * (a + b) / 2); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(1, Hh * a, W - 2, Hh * (b - a)); } } });
    zone.rotation.x = -PI / 2;
    const aim = add(ik.root, new THREE.BoxGeometry(0.62, 0.006, 0.05), glowM('#35d6ff', 2.2), gx, top + 0.008, gz1); aim.visible = false;
    const pm = [stdM('#ff5f05', 0.35), stdM('#13294b', 0.35)], pg = new THREE.CylinderGeometry(0.05, 0.05, 0.024, 18);
    const pucks = [0, 1, 2, 3].map(i => add(ik.root, pg, pm[i % 2], gx + 0.365, top + 0.062, gz1 - 0.3 - i * 0.14));
    const sb = dyn(1.5, 0.75, 256, 128, gx, y + 2.35, gz0 - 0.9, 0, 1.3);
    ik.box('metal', gx - 0.8, y + 1.95, gz0 - 0.95, gx + 0.8, y + 2.75, gz0 - 0.91, { color: '#1b1b1d' });
    for (const s of [-1, 1]) ik.tube('metal', [gx + s * 0.7, y + 2.75, gz0 - 0.93], [gx + s * 0.7, y + AH, gz0 - 0.93], 0.012, 5);
    const G = { st: 'idle', n: 0, score: 0, t: 0, z: gz1, dir: -1, target: 0, from: 0 };
    const drawSB = (msg) => { const g = sb.g; g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, 256, 128); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb347'; g.font = '800 22px system-ui'; g.fillText('ACORN SLIDE', 128, 20); g.fillStyle = '#fff'; g.font = '800 44px ui-monospace, Menlo, monospace'; g.fillText(String(G.score), 70, 70); g.font = '600 13px system-ui'; g.fillStyle = '#9aa0a6'; g.fillText('SCORE', 70, 102); g.fillText('BEST', 186, 102); g.fillStyle = '#7dff9a'; g.font = '800 44px ui-monospace, Menlo, monospace'; g.fillText(String(I.flags['home.slide'] || 0), 186, 70); if (msg) { g.fillStyle = '#35d6ff'; g.font = '700 13px system-ui'; g.fillText(msg, 128, 119); } sb.tex.needsUpdate = true; };
    drawSB('press E to play');
    const zscore = (z) => z < gz0 ? 0 : z < gz0 + 0.35 ? 3 : z < gz0 + 0.9 ? 2 : z < gz0 + 1.7 ? 1 : 0;
    ik.spot('ht-slide', gx, gz1 + 0.75, 'Play Acorn Slide', (g, s) => {
      const A = aud();
      if (G.st === 'idle' || G.st === 'done') { G.st = 'aim'; G.n = 0; G.score = 0; G.z = gz1 - 0.6; G.dir = -1; pucks.forEach((p, i) => p.position.set(gx + 0.365, top + 0.062, gz1 - 0.3 - i * 0.14)); pucks[0].position.set(gx, top + 0.012, gz1 - 0.25); aim.visible = true; s.label = 'Let go (stop the blue line)'; drawSB('4 pucks: stop the line in the red'); toast('Acorn Slide', 'Four pucks. Press E to stop the blue line: the puck slides to it. Red is 3, off the end is 0.', 5200); return; }
      if (G.st === 'aim') { G.st = 'slide'; G.t = 0; G.from = gz1 - 0.25; G.target = G.z + (Math.random() - 0.5) * 0.14; aim.visible = false; if (A) A.blip(240, 0.25, 'sawtooth', 0.05); }
    }, { ...yS, r: 1.2 });
    ik.onUpdate((dt, t, g, it) => {
      if (Math.abs(g.player.pos.y - y) > 1.5) return;
      const A = aud();
      if (G.st === 'aim') { G.z += G.dir * dt * 2.9; if (G.z < gz0 - 0.45) { G.z = gz0 - 0.45; G.dir = 1; } if (G.z > gz1 - 0.7) { G.z = gz1 - 0.7; G.dir = -1; } aim.position.z = G.z; }
      else if (G.st === 'slide') {
        G.t += dt; const f = Math.min(1, G.t / 1.15), e = 1 - (1 - f) * (1 - f) * (1 - f), p = pucks[G.n];
        const z = G.from + (G.target - G.from) * e; p.position.z = z; p.position.y = z < gz0 - 0.06 ? top + 0.012 - Math.min(0.8, (gz0 - 0.06 - z) * 3) : top + 0.012;
        if (f >= 1) {
          const sc = zscore(G.target); G.score += sc; G.n++;
          if (A) { if (sc) A.blip(520 + sc * 180, 0.12, 'triangle', 0.1); else A.thud(); }
          if (G.n >= 4) {
            G.st = 'done'; const best = I.flags['home.slide'] || 0; if (G.score > best) I.setFlag('home.slide', G.score);
            const s = spotOf(it, 'ht-slide'); if (s) s.label = 'Play Acorn Slide again';
            toast('Acorn Slide', `${G.score} points${G.score > best ? ', a new best' : ''}. ${G.score >= 9 ? 'The regulars nod with respect.' : G.score >= 5 ? 'Solid. The table has seen worse.' : 'The pucks have feelings too, you know.'}`, 4600);
            if (G.score >= 6 && !once('home.slide6', 12, 'Acorn Slide: six or better')) award(2, 'Acorn Slide'); else if (G.score > 0 && G.score < 6) award(1, 'Acorn Slide');
            drawSB('press E to play again');
          } else { G.st = 'aim'; G.z = gz1 - 0.7; G.dir = -1; aim.visible = true; pucks[G.n].position.set(gx, top + 0.012, gz1 - 0.25); drawSB(sc ? `+${sc}!  ${4 - G.n} left` : `off the end!  ${4 - G.n} left`); }
        }
      }
    });
    // an arcade cabinet nobody can fix, a couch for spectators
    ik.box('matte', x0 + 0.1, y, 8.6, x0 + 0.9, y + 1.8, 9.4, { color: PAL.accent2, collide: true });
    ik.screen('terminal', x0 + 0.91, y + 1.25, 9.0, 0.6, 0.45, { ry: PI / 2, seed: seed });
    ik.text('CORN MAZE 3000', x0 + 0.91, y + 1.66, 9.0, { w: 0.74, h: 0.16, px: 64, ry: PI / 2, bg: '#1b1b1d', fg: '#f6c343' });
    ik.spot('ht-arcade', x0 + 1.6, 9.0, 'Try the arcade machine', () => toast('Corn Maze 3000', next('arc', ['INSERT COIN. Everyone used their quarters on laundry.', 'The high score is held by "AAA". It is always "AAA".', 'The joystick only goes left. So does the corn.']), 3200), { ...yS, r: 1.0 });
    ik.sofa(x0 + 1.4, 5.0, 2.0, PI / 2, { y, color: PAL.sofa });
    ik.npc(x0 + 1.4, 4.6, { y, ry: PI / 2, pose: 'sit', name: 'Regular', say: ['Stop the line in the red. Easy to say. I have been here since lunch.', `Best I ever got was eleven. Nobody saw it. Typical.`, 'The trick is to breathe out. Or so I tell myself.'] });
    // ---- table tennis and a lounge fill the middle
    ik.table(-3.4, 6.9, 2.74, 1.52, { y, h: 0.76, top: 'matte', topColor: '#1f5f8a', legColor: '#2b2d30' });
    ik.box('matte', -3.41, y + 0.761, 6.14, -3.39, y + 0.763, 7.66, { color: '#ffffff' }); ik.box('matte', -3.405, y + 0.76, 6.1, -3.395, y + 0.91, 7.7, { color: '#e8e8e8' });
    ik.boxC('wood', -4.2, y + 0.762, 6.6, 0.15, 0.02, 0.17, { color: '#c7252c', ry: 0.5 }); ik.boxC('wood', -2.5, y + 0.762, 7.2, 0.15, 0.02, 0.17, { color: '#1b1b1d', ry: -0.4 });
    ik.geo('plastic', new THREE.SphereGeometry(0.02, 8, 6), -2.9, y + 0.782, 6.7, { color: '#ffffff' });
    ik.spot('ht-pong', -3.4, 8.0, 'Play table tennis', () => { const A = aud(); if (A) for (let i = 0; i < 4; i++) setTimeout(() => A.blip(i % 2 ? 1500 : 1900, 0.03, 'square', 0.06), i * 260); toast('Table tennis', next('pong', ['You serve to nobody. It is your best serve ever. Nobody saw it.', 'The ball rolls under the couch. It lives there now, with the others.', 'A rally with yourself: 14 hits. A personal best and a cry for help.']), 3400); }, { ...yS, r: 0.9 });
    ik.box('fabric', 0.6, y, 5.0, 4.6, y + 0.012, 8.2, { color: PAL.rug });
    ik.sofa(2.6, 5.5, 2.4, 0, { y, color: PAL.sofa }); ik.sofa(4.3, 6.9, 1.8, -PI / 2, { y, color: PAL.sofa });
    ik.table(2.6, 6.9, 1.2, 0.6, { y, h: 0.42, topColor: PAL.wood });
    ik.boxC('matte', 2.4, y + 0.42, 6.9, 0.5, 0.02, 0.5, { color: '#f4ead8' }); for (let i = 0; i < 6; i++) ik.cyl('plastic', 2.25 + (i % 3) * 0.14, y + 0.44, 6.8 + Math.floor(i / 3) * 0.16, 0.035, 0.035, 0.012, { color: i % 2 ? '#c7252c' : '#1b1b1d', seg: 10 });
    ik.npc(2.1, 5.45, { y, ry: 0, pose: 'sit', name: 'Resident', say: ['Checkers night is Wednesday. I am undefeated, because nobody else comes.', 'Best view on campus and I am looking at my phone.'] });
    // ---- study tables by the windows
    for (const [tx, tz] of [[-2.2, 2.4], [1.6, 2.2]]) { ik.table(tx, tz, 1.8, 0.9, { y, topColor: '#e9e2d0' }); for (const s of [-1, 1]) { ik.chair(tx - 0.45, tz + s * 0.75, s > 0 ? PI : 0, { y, color: PAL.accent }); ik.chair(tx + 0.45, tz + s * 0.75, s > 0 ? PI : 0, { y, color: PAL.accent }); } }
    ik.npc(-2.65, 3.15, { y, ry: PI, pose: 'type', name: 'Student', say: ['The wifi is better up here. So is the view. I get nothing done.', 'Finals week turns this floor into a library with a treadmill.'] });
    ik.npc(2.05, 1.45, { y, ry: 0, pose: 'read' });
    ik.boxC('plastic', -2.65, y + 0.75, 2.7, 0.34, 0.02, 0.24, { color: '#b9bcc0' });
    ik.whiteboard(-3.4, y + 1.6, C1 - 0.03, 2.2, 1.1, PI, { lines: ['study room rules:', '1. no fish in the microwave', '2. see rule 1', 'free pizza thurs?'] });
    ik.counter(3.6, C1 - 0.45, 1.8, PI, { y, register: false, bodyColor: PAL.wood });
    ik.boxC('steel', 3.3, y + 1.05, C1 - 0.4, 0.3, 0.42, 0.3, { color: '#2b2d30' }); for (let i = 0; i < 4; i++) ik.cyl('plastic', 3.85 + (i % 2) * 0.1, y + 1.05, C1 - 0.5 + Math.floor(i / 2) * 0.1, 0.035, 0.03, 0.09, { color: '#f4f1e8', seg: 10 });
    ik.spot('ht-coffee', 3.5, C1 - 1.2, 'Get free coffee', () => { const A = aud(); if (A) A.blip(220, 0.5, 'sawtooth', 0.03); toast('Free coffee', next('coffee', ['It is free and it tastes free. You drink it anyway.', 'The machine gives you hot water and an apology.', 'Decaf only after 6 pm. The machine judges you.', 'A perfect cup. You will chase this feeling all semester.']), 3400); once('home.coffee', 2, 'Free coffee'); }, { ...yS, r: 1.0 });
    // ---- gym on the left
    ik.box('matte', 4.6, y, 0.3, x1 - 0.1, y + 0.012, C1 - 0.3, { color: '#2a2c30' });
    for (let i = 0; i < 3; i++) { const tx = 6 + i * 1.7; ik.box('matte', tx - 0.4, y, 0.9, tx + 0.4, y + 0.16, 2.7, { color: '#1b1b1d', collide: [y, y + 0.2] }); ik.box('plastic', tx - 0.33, y + 0.16, 1.0, tx + 0.33, y + 0.175, 2.6, { color: '#3a3c40' }); for (const s of [-1, 1]) ik.tube('metal', [tx + s * 0.38, y + 0.16, 1.0], [tx + s * 0.38, y + 1.15, 0.85], 0.02, 6, { color: '#9aa0a6' }); ik.box('plastic', tx - 0.38, y + 1.1, 0.75, tx + 0.38, y + 1.35, 0.9, { color: '#141518' }); ik.box('glow', tx - 0.2, y + 1.14, 0.9, tx + 0.2, y + 1.3, 0.905, { color: new THREE.Color('#7fd0ff').multiplyScalar(1.3) }); }
    tagNpc(6, 1.8, { y: y + 0.17, ry: PI, pose: 'stand' }, 'tread');
    ik.box('metal', x1 - 0.5, y, 4.4, x1 - 0.1, y + 0.9, 7.4, { color: '#2b2d30', collide: true });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) ik.cyl('metal', x1 - 0.3, y + 0.9 + 0.07, 4.7 + i * 0.48 + s * 0.11, 0.07 + i * 0.008, 0.07 + i * 0.008, 0.08, { rx: PI / 2, color: '#1b1b1d', seg: 10 });
    ik.box('chrome', x1 - 0.02, y + 0.95, 4.2, x1 - 0.005, y + 2.6, 8.6, { color: '#dfe8ee' });
    ik.box('fabric', 6.2, y + 0.012, 5.6, 8.0, y + 0.03, 6.3, { color: PAL.accent2 });
    const run = { t: -1, n: 0 };
    ik.spot('ht-tread', 7.7, 3.0, 'Sprint on the treadmill (mash E)', () => { const A = aud(); if (run.t < 0) { run.t = 0; run.n = 0; toast('Treadmill', 'Six seconds. Mash E. Go!', 1800); } run.n++; if (A) A.tick(); }, { ...yS, r: 1.0 });
    ik.spot('ht-weights', x1 - 1.2, 6.0, 'Lift weights', () => toast('Dumbbells', next('lift', ['You pick the 15s. You look at the 40s. You stay with the 15s.', 'Ten reps. You check the mirror. Nothing yet. Soon.', 'Someone left the 50s on the floor. As is tradition.']), 3000), { ...yS, r: 1.0 });
    ik.onUpdate((dt, t, g, it) => {
      if (Math.abs(g.player.pos.y - y) > 1.5) return;
      for (const p of it.npcs) if (p.def.tag === 'tread') { p.rp = (p.rp || 0) + dt * PI * 2 * 1.35; p.ch.pose(p.rp, p.ch.isAvatar ? 0.75 : 1.2, t); }
      if (run.t >= 0) { run.t += dt; if (run.t >= 6) { const n = run.n, best = I.flags['home.sprint'] || 0; run.t = -1; if (n > best) I.setFlag('home.sprint', n); toast('Treadmill', `${n} strides in six seconds${n > best && best ? ' (a new best)' : ''}. ${n >= 30 ? 'The belt is smoking. So are you.' : n >= 18 ? 'A proper sprint.' : 'A brisk walk, really.'}`, 4200); if (n >= 18 && !once('home.sprint18', 6, 'Treadmill sprint')) award(1, 'Treadmill'); const A = aud(); if (A) A.bell(880, 0.15); } }
    });
    ik.plant(x1 - 0.7, C1 - 0.6, { y, s: 1.2 }); ik.plant(-0.2 + 1.6, C1 - 0.5, { y, s: 1.0, pot: PAL.accent });
    // ---- the stair door to the roof, beside the game room (closed and dark where the building has no roof to stand on)
    const sx = -6.6;
    ik.boxC('metal', sx, y, C1 - 0.03, 0.96, 2.08, 0.05, { color: '#8f949a' });
    ik.boxC('metal', sx, y, C1 - 0.02, 1.08, 2.14, 0.03, { color: '#d9d5cc' });
    ik.box('chrome', sx - 0.36, y + 0.98, C1 - 0.12, sx + 0.36, y + 1.03, C1 - 0.07, { color: '#c9ccd0' });
    ik.text(roof ? 'ROOF' : 'NO ROOF ACCESS', sx, y + 1.55, C1 - 0.065, { w: roof ? 0.42 : 0.56, h: 0.16, px: 64, ry: PI, bg: '#b3261e', fg: '#ffffff', weight: 800 });
    ik.text('EXIT', sx, y + 2.35, C1 - 0.03, { w: 0.5, h: 0.2, ry: PI, bg: '#0d3b1e', fg: '#7dff9a', glow: 1.5 });
    let tried = 0;
    ik.spot('ht-roofstairs', sx, C1 - 0.85, roof ? 'Take the stairs to the roof' : 'Try the roof door', () => {
      if (roof) { const A = aud(); if (A) A.blip(180, 0.08, 'square', 0.05); goRoof('Two flights of concrete stairs, a heavy door, and wind.'); }
      else toast('Roof door', ['Locked. A sign says the roof is for the plant room, not for you.', 'Still locked. Somewhere above, a fan hums to itself.'][Math.min(1, tried++)], 3400);
    }, { ...yS, r: 1.0 });
  }
}
