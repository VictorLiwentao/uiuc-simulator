// Every storefront in town opens: an interior generated from the shop's trade, name and frontage (seeded, so a shop is
// the same every visit). Trades (street data): 0 cafe 1 restaurant 2 fast food 3 bar 4 retail 5 grocery/pharmacy
// 6 service 7 venue. Names refine it (pizza, sushi, boba, books, bikes, salon, tattoo, phones, bank...).
// Local frame as in kit.js: the door is at x = 0 on the street wall (z = 0), the shop runs back along +z.
import * as THREE from 'three';
import { signature } from './signature.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }

// what kind of place this is, from the trade and the name
function flavour(cat, name) {
  const n = name.toLowerCase(), has = (...k) => k.some(w => n.includes(w));
  if (has('tattoo', 'ink')) return 'tattoo';
  if (has('hair', 'salon', 'barber', 'nail', 'beauty', 'spa', 'brow', 'lash')) return 'salon';
  if (has('bank', 'credit union', 'chase', 'busey', 'pnc')) return 'bank';
  if (has('urgent care', 'clinic', 'dental', 'optometr', 'eye', 'health')) return 'clinic';
  if (has('mobile', 'phone', 'computer', 'repair', 'tech', 'apple', 'electronic')) return 'tech';
  if (has('book')) return 'books';
  if (has('bike', 'cycle')) return 'bikes';
  if (has('pizza', 'za\'s', 'papa', 'domino')) return 'pizza';
  if (has('sushi', 'ramen', 'poke', 'japanese', 'ichiban', 'izakaya')) return 'sushi';
  if (has('boba', 'tea', 'matcha', 'bubble', 'teamoji', 'moge', 'kung fu')) return 'boba';
  if (has('cookie', 'bakery', 'donut', 'dunkin', 'insomnia', 'crepe', 'dessert', 'cream', 'yogurt', 'cocomero')) return 'sweets';
  if (has('coffee', 'cafe', 'café', 'espresso', 'brew', 'starbucks', 'latte', 'roast')) return 'coffee';
  if (has('malatang', 'noodle', 'wonton', 'dim sum', 'pho', 'thai', 'china', 'chinese', 'hot pot', 'korean', 'bbq', 'cuisine', 'kitchen', 'yunnan')) return 'asian';
  if (has('taco', 'burrito', 'chipotle', 'mexican', 'cantina')) return 'mexican';
  if (has('pub', 'bar', 'tavern', 'brew', 'grille', 'saloon', 'inn', 'kam', 'murphy')) return cat === 3 ? 'bar' : null;
  if (has('pharmacy', 'cvs', 'walgreens')) return 'pharmacy';
  if (has('market', 'grocery', 'mart', 'foods', 'h mart', 'county market')) return 'grocery';
  if (has('cloth', 'apparel', 'boutique', 'outfit', 'illini', 'gear', 'shop', 'store')) return cat === 4 ? 'apparel' : null;
  return null;
}
const KIND = ['cafe', 'restaurant', 'fastfood', 'bar', 'retail', 'grocery', 'service', 'venue'];

const MENUS = {
  coffee: [['Drip coffee', '2.45'], ['Latte', '4.65'], ['Cappuccino', '4.25'], ['Cold brew', '4.10'], ['Chai latte', '4.75'], ['Mocha', '4.95'], ['Croissant', '3.25'], ['Bagel', '2.95']],
  boba: [['Classic milk tea', '5.25'], ['Brown sugar boba', '6.25'], ['Taro milk tea', '5.75'], ['Mango green tea', '5.50'], ['Matcha latte', '5.95'], ['Lychee jelly', '5.50'], ['Thai tea', '5.50'], ['Add pearls', '0.75']],
  sweets: [['Chocolate chunk', '2.25'], ['Snickerdoodle', '2.25'], ['Sugar cookie', '2.25'], ['Six-pack', '12.50'], ['Cookie cake', '24.00'], ['Milk', '2.00']],
  pizza: [['Cheese slice', '3.75'], ['Pepperoni slice', '4.25'], ['Veggie slice', '4.25'], ['Garlic knots', '4.50'], ['Whole pie', '18.00'], ['Fountain drink', '2.25']],
  sushi: [['California roll', '7.50'], ['Spicy tuna roll', '8.50'], ['Salmon nigiri', '6.00'], ['Tonkotsu ramen', '13.50'], ['Poke bowl', '13.95'], ['Miso soup', '3.00'], ['Edamame', '4.50'], ['Gyoza', '6.50']],
  asian: [['Malatang (by weight)', '12.99'], ['Beef noodle soup', '13.50'], ['Wonton soup', '9.95'], ['Fried rice', '11.50'], ['Dumplings (12)', '10.95'], ['Mapo tofu', '12.50'], ['Pad thai', '13.25'], ['Bubble tea', '5.50']],
  mexican: [['Burrito', '10.75'], ['Burrito bowl', '10.75'], ['Tacos (3)', '9.95'], ['Quesadilla', '9.50'], ['Chips & guac', '5.25'], ['Horchata', '3.50']],
  fastfood: [['Combo #1', '9.99'], ['Combo #2', '10.49'], ['Chicken sandwich', '6.79'], ['Fries', '3.29'], ['Nuggets (10)', '6.49'], ['Shake', '4.59'], ['Fountain drink', '2.29'], ['Late-night deal', '5.00']],
  restaurant: [['Soup of the day', '6.50'], ['House salad', '9.00'], ['Burger & fries', '14.50'], ['Chicken plate', '16.00'], ['Pasta', '15.50'], ['Steak', '24.00'], ['Dessert', '7.00'], ['Iced tea', '3.00']],
  bar: [['Draft beer', '5.00'], ['Pitcher', '14.00'], ['House cocktail', '9.00'], ['Wings', '12.00'], ['Fries', '6.00'], ['Soda', '2.50'], ['Trivia Tue', ''], ['Must be 21+', '']],
};

export function build(ik, ctx) {
  const S = ctx.shop, r = rng(S.seed);
  const fl = flavour(S.cat, S.name) || KIND[S.cat] || 'retail';
  const sg = signature(S.name);          // the famous ones have their own look
  const W = clamp(S.width, 4.2, 14), D = clamp(S.depth, 7, 16), H = sg?.H ?? (fl === 'grocery' || fl === 'venue' ? 4.2 : 3.5);
  const x0 = -W / 2, x1 = W / 2, z0 = 0, z1 = D;
  const pick = (a) => a[Math.floor(r() * a.length)];
  // ---- palette per trade
  const warm = ['cafe', 'coffee', 'sweets', 'restaurant', 'bar', 'pizza', 'asian', 'sushi', 'mexican', 'books'].includes(fl);
  let floorM = { coffee: pick(['oak', 'terrazzo2', 'concrete']), cafe: pick(['oak', 'terrazzo2']), boba: pick(['terrazzo2', 'tile']), sweets: pick(['checker', 'terrazzo2']),
    pizza: pick(['checker', 'tile']), sushi: 'oak', asian: pick(['tile', 'oak', 'terrazzo']), mexican: pick(['tile', 'terrazzo']), fastfood: pick(['tile', 'terrazzo']),
    restaurant: pick(['oak', 'checker']), bar: 'oak', retail: pick(['concrete', 'oak']), apparel: pick(['oak', 'concrete']), books: 'oak', bikes: 'concrete',
    grocery: 'tile', pharmacy: 'tile', salon: pick(['checker', 'terrazzo2']), tattoo: 'concrete', bank: 'marble', clinic: 'tile', tech: 'concrete', service: pick(['carpet', 'oak']), venue: 'concrete' }[fl] || 'oak';
  if (sg?.floor) floorM = sg.floor;
  const wallC = sg?.wallC ?? (warm ? pick(['#efe4d2', '#e9dccb', '#d9c3a3', '#c9d3c2', '#e6d2bd', '#f0e8dc']) : pick(['#eef0f1', '#e9ecee', '#f3f1ec', '#dfe6ea']));
  const accent = sg?.accent ?? pick(['#13294b', '#2f5d3a', '#7a1f2b', '#ff5f05', '#1f6f78', '#5b3a7a', '#b5562a', '#2b2d30']);
  const dark = fl === 'bar' || fl === 'tattoo';
  ik.ambient = dark ? { sky: '#ffcf9a', ground: '#3a2a1e', k: 0.3, env: 0.3 } : warm ? { sky: '#ffeccf', ground: '#5e4f40', k: 0.45, env: 0.42 } : { sky: '#f4f8ff', ground: '#7a7f86', k: 0.55, env: 0.5 };
  ik.keyK = dark ? 0.15 : warm ? 0.3 : 0.45;
  if (sg) { if (sg.ambient) ik.ambient = sg.ambient; if (sg.keyK != null) ik.keyK = sg.keyK; if (sg.exposure) ik.exposure = sg.exposure; }

  // ---- shell: street wall with the door and display windows, side walls, back wall (feature finish), ceiling
  const dw = 1.2, lenS = W + 0.4, at = (lenS - dw) / 2;
  const wins = [];
  if (at > 1.0) wins.push({ at: 0.35, w: at - 0.65, y0: 0.45, y1: H - 0.7 }, { at: at + dw + 0.3, w: at - 0.65, y0: 0.45, y1: H - 0.7 });
  // food and drink places mostly have the open industrial ceiling (painted dark, ducts and track lights showing);
  // shops, offices and clinics a drop ceiling
  let openCeil = dark || ['coffee', 'restaurant', 'pizza', 'asian', 'sushi', 'mexican', 'boba', 'sweets', 'tattoo', 'bikes'].includes(fl) || (fl === 'fastfood' && r() < 0.5) || (fl === 'apparel' && r() < 0.5);
  let ceilC = dark ? '#211d1b' : pick(['#2b2a29', '#34302c', '#3a3d40', '#f1efe9']);
  if (sg) { openCeil = sg.ceil === 'open' || sg.ceil === 'flat'; if (sg.ceilC) ceilC = sg.ceilC; }
  ik.room(x0, z0, x1, z1, { h: H, floor: floorM, floorColor: sg?.floorColor, walls: 'plaster', wallColor: wallC, ceil: openCeil ? 'paint' : 'ceiling', ceilColor: openCeil ? ceilC : '#ffffff',
    doors: { s: [{ at, w: dw, h: 2.4 }] }, windows: { s: wins } });
  if (openCeil && (!sg || sg.ceil === 'open')) exposedCeiling(ik, x0, x1, z1, H, ceilC, r);
  ik.entrance({ w: dw, h: 2.4, frameColor: '#202225' });
  // feature back wall
  const feat = sg?.feat ?? (warm ? pick(['brick', 'wood', 'plaster']) : 'plaster');
  ik.box(feat, x0, 0, z1 - 0.06, x1, H, z1, { color: sg?.featC ?? (feat === 'brick' ? '#8f4f3a' : feat === 'wood' ? '#b48a5a' : accent) });
  // skirting; in food places a wainscot (wood boards or white subway tile) with a cap rail
  for (const [ax, az, bx, bz] of [[x0, z0, x0, z1], [x1, z0, x1, z1]]) ik.box('paint', Math.min(ax, bx) - 0.01, 0, az, Math.max(ax, bx) + 0.01, 0.1, bz, { color: '#3a3937' });
  const wsc = sg ? sg.wainscot : (warm || fl === 'boba' || fl === 'fastfood') ? { m: pick(['wood', 'tile', 'wood']), h: 1.05 } : null;
  if (wsc) {
    const wm = wsc.m, wc = wsc.c ?? (wm === 'tile' ? '#f3f1ec' : pick(['#6b4a2f', '#8a6a48', '#3b3f46', accent])), wh = wsc.h ?? 1.05;
    for (const sd of [-1, 1]) {
      const xw = sd < 0 ? x0 : x1, xi = xw - sd * 0.03;
      ik.box(wm, Math.min(xw, xi), 0.1, 0.25, Math.max(xw, xi), wh, z1 - 0.1, { color: wc });
      ik.box('wood', Math.min(xw, xi - sd * 0.03), wh, 0.25, Math.max(xw, xi - sd * 0.03), wh + 0.04, z1 - 0.1, { color: '#3a2a1c' });
    }
  }
  // framed prints down the side walls: campus scenes in flat colour (the Alma Mater, the Quad, Altgeld, a game day)
  if (sg ? sg.prints : !['grocery', 'pharmacy', 'tech', 'bikes', 'books'].includes(fl)) {
    const side = r() < 0.5 ? -1 : 1, xw = side < 0 ? x0 + 0.03 : x1 - 0.03, nArt = Math.max(1, Math.min(4, Math.floor((D - 4) / 2.4)));
    for (let i = 0; i < nArt; i++) campusPrint(ik, xw, 1.75, 2.6 + i * 2.4, side < 0 ? Math.PI / 2 : -Math.PI / 2, Math.floor(r() * 6), accent);
  }
  // the shop's name on the back wall
  const signY = H - 0.55, sgn = sg ? sg.sign : { bg: dark ? '#1a1514' : accent, fg: dark ? '#ffb347' : '#ffffff', glow: dark ? 1.8 : false };
  if (sgn) ik.text(S.name, 0, signY, z1 - 0.08, { w: Math.min(W - 0.8, 4.6), h: 0.55, ry: Math.PI, bg: sgn.bg, fg: sgn.fg, glow: sgn.glow || false });
  // lights
  const lightsN = Math.max(2, Math.round(D / 4));
  for (let i = 0; i < lightsN; i++) {
    const z = (i + 0.5) * D / lightsN;
    const pend = sg ? sg.lights === 'pendant' : dark || fl === 'coffee' || fl === 'restaurant' || fl === 'bar' || fl === 'sushi';
    if (sg?.lights === 'none') {}
    else if (pend) {
      for (const x of W > 6 ? [-W / 4, W / 4] : [0]) ik.pendant(x, H, z, { drop: dark ? 1.1 : 0.9, shade: sg?.shade ?? (dark ? '#1b1b1b' : accent), k: sg?.lightK ? sg.lightK * 1.4 : dark ? 5 : 3.5, bulb: sg?.bulb ?? '#ffcf8a' });
    } else for (const x of W > 6 ? [-W / 4, W / 4] : [0]) ik.lightPanel(x, H, z, 1.2, 0.6, { k: sg?.lightK ?? 2.6 });
    ik.light(0, H - 1.0, z, { color: (sg ? pend : dark || warm) ? '#ffd6a0' : '#f3f6ff', k: sg?.lightK ?? (dark ? 2.5 : 3.5), dist: 9 });
  }

  // ---- the trade
  const T = { x0, x1, z0, z1, W, D, H, r, pick, accent, fl, name: S.name };
  if (sg) return sg.trade(ik, T);
  ({ coffee: cafe, cafe, boba: cafe, sweets: cafe, pizza: quick, mexican: quick, fastfood: quick, asian: diner, sushi: diner, restaurant: diner,
    bar, retail: store, apparel: store, books: store, bikes: store, tech: store, grocery: grocer, pharmacy: grocer,
    salon, tattoo: salon, bank: office, clinic: office, service: office, venue }[fl] || store)(ik, T);
}

// a menu board for this flavour
function menu(ik, T, x, y, z, w, h) {
  const items = MENUS[T.fl] || MENUS[{ cafe: 'coffee', diner: 'restaurant' }[T.fl]] || MENUS.restaurant;
  ik.menuBoard(x, y, z, w, h, T.name.length > 22 ? 'MENU' : T.name, items, Math.PI, { accent: T.fl === 'boba' ? '#ff9ec7' : '#ffb347' });
}
// people: customers at seats, someone serving
function seat(ik, x, z, ry, pose = 'sit', say) { ik.npc(x, z, { ry, pose, say }); }

function cafe(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  // counter across the back third, pastry case, espresso machine, menu above
  const cz = z1 - 2.2, cw = Math.min(W - 1.6, 4.2), cx = W > 6 ? x0 + 0.8 + cw / 2 : 0;
  ik.counter(cx, cz, cw, 0, { body: 'wood', bodyColor: '#6b4a2f', top: 'marble' });
  ik.box('glass', cx - cw / 2 + 0.1, 1.05, cz - 0.3, cx - cw / 2 + 1.3, 1.45, cz + 0.2, {});
  ik.box('glow', cx - cw / 2 + 0.15, 1.06, cz - 0.25, cx - cw / 2 + 1.25, 1.07, cz + 0.15, { color: new THREE.Color('#ffe4b8').multiplyScalar(1.3) });
  for (let i = 0; i < 6; i++) ik.cyl('matte', cx - cw / 2 + 0.3 + i * 0.17, 1.08, cz - 0.05, 0.06, 0.07, 0.05, { color: ['#c58a4a', '#8a4b26', '#e8c48a'][i % 3], seg: 10 });
  ik.boxC('chrome', cx + cw / 2 - 0.7, 1.05, cz + 0.05, 0.7, 0.45, 0.45, { color: '#cfd3d6' });
  ik.boxC('metal', cx + cw / 2 - 0.7, 1.5, cz + 0.05, 0.7, 0.06, 0.45, { color: '#2b2d30' });
  menu(ik, T, cx, H - 1.35, z1 - 0.1, Math.min(cw, 3), 1.1);
  ik.npc(cx, cz + 0.75, { ry: Math.PI, pose: 'serve', name: 'Barista', say: T.fl === 'boba' ? ['Less ice, half sugar? Got it.', 'The brown sugar one is the best, honestly.'] : T.fl === 'sweets' ? ['Fresh out of the oven, they\'re still warm.', 'We deliver until 3 am, you know.'] : ['What can I get started for you?', 'Midterms? Try the cold brew.', 'Name for the order?'] });
  // seating: round tables in the front room, a bench along one wall
  const rows = Math.max(1, Math.floor((cz - 2.2) / 1.9)), cols = Math.max(1, Math.floor((W - 1.2) / 2.0));
  let n = 0;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const x = x0 + 1.0 + (W - 2.0) * (cols === 1 ? 0.5 : j / (cols - 1)), z = 2.0 + i * 1.9;
    if (Math.abs(x) < 0.9 && z < 2.6) continue;              // keep the door path clear
    ik.roundTable(x, z, 0.38, { top: 'wood', topColor: '#d8c2a0' });
    ik.chair(x, z - 0.6, 0, { color: T.accent, mat: 'plastic' }); ik.chair(x, z + 0.6, Math.PI, { color: T.accent, mat: 'plastic' });
    if (r() < 0.6) tableTop(ik, x, 0.75, z, T.fl === 'boba' ? 'boba' : T.fl === 'sweets' ? 'sweets' : 'coffee', r);
    if (r() < 0.55 && n < 4) { seat(ik, x, z - 0.6, 0, r() < 0.5 ? 'read' : 'type'); n++; if (r() < 0.4) { const lx = x - 0.05, lz = z - 0.2; ik.boxC('metal', lx, 0.74, lz, 0.34, 0.015, 0.24, { color: '#9aa0a6' }); ik.screen('code', lx, 0.86, lz + 0.11, 0.32, 0.2, { ry: Math.PI + 0.2 }); } }
  }
  ik.plant(x1 - 0.45, 0.6); if (W > 6) ik.plant(x0 + 0.45, 0.6);
  ik.poster(x0 + 0.02, 1.7, D * 0.45, 0.7, 0.95, Math.PI / 2, { title: 'OPEN MIC', sub: 'Thursdays 8pm', colors: ['#2b2d30', T.accent, '#f4ead8'] });
}

function quick(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const cz = z1 - 2.6, cw = W - 1.0;
  ik.counter(0, cz, cw, 0, { body: 'steel', bodyColor: '#b9bdc2', top: 'steel', topColor: '#d5d8dc' });
  // kitchen behind: stainless line, a heat lamp glow, menu screens over the counter
  ik.box('steel', x0 + 0.3, 0, z1 - 0.9, x1 - 0.3, 0.95, z1 - 0.2, { color: '#a7acb1', collide: true });
  ik.box('glow', x0 + 0.4, 1.55, z1 - 0.7, x1 - 0.4, 1.58, z1 - 0.4, { color: new THREE.Color('#ff9a4a').multiplyScalar(1.4) });
  const nScr = Math.max(1, Math.min(4, Math.floor(cw / 1.4)));
  for (let i = 0; i < nScr; i++) { const x = -cw / 2 + cw * (i + 0.5) / nScr; ik.screen('menu', x, H - 1.0, cz + 0.6, Math.min(1.3, cw / nScr - 0.1), 0.72, { ry: Math.PI, title: T.name.toUpperCase().slice(0, 18), seed: i }); }
  if (T.fl === 'pizza') { ik.box('brick', x1 - 1.6, 0, z1 - 1.4, x1 - 0.2, 1.6, z1 - 0.1, { color: '#8f4f3a', collide: true }); ik.box('glow', x1 - 1.3, 0.6, z1 - 1.41, x1 - 0.5, 1.0, z1 - 1.40, { color: new THREE.Color('#ff7a2a').multiplyScalar(2.5) }); }
  ik.fridge(x0 + 0.5, cz - 1.0, 0.9, -Math.PI / 2 + Math.PI);
  ik.npc(-cw / 4, cz + 0.75, { ry: Math.PI, pose: 'serve', name: 'Cashier', say: ['Next guest!', 'For here or to go?', 'Want to make it a combo?'] });
  if (cw > 3) ik.npc(cw / 4, z1 - 1.3, { ry: Math.PI, pose: 'serve' });
  // queue and seating: booths along the side walls, small tables down the middle
  ik.npc(-cw / 4, cz - 0.9, { ry: 0, pose: 'stand' }); if (r() < 0.6) ik.npc(-cw / 4 - 0.2, cz - 1.8, { ry: 0.2, pose: 'stand' });
  for (let z = 1.8; z < cz - 2.0; z += 1.7) {
    for (const sd of W > 5 ? [-1, 1] : [1]) {
      const bx = sd * (W / 2 - 0.5);
      ik.table(bx, z, 0.7, 1.0, { top: 'plastic', topColor: '#e8e3d8', leg: 'metal' });
      ik.booth(bx, z - 0.75, 1.0, 0, { color: T.accent, frame: 'plastic', frameColor: '#2b2d30' });
      ik.booth(bx, z + 0.75, 1.0, Math.PI, { color: T.accent, frame: 'plastic', frameColor: '#2b2d30' });
      if (r() < 0.5) { ik.npc(bx, z - 0.72, { ry: 0, pose: 'sit' }); tableTop(ik, bx, 0.72, z, T.fl, r); }
    }
  }
  ik.bin(x0 + 0.4, 1.0, { color: '#2b2d30' });
}

function diner(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  // kitchen pass at the back: a wall with a long hatch, warm light behind
  const kz = z1 - 2.4;
  ik.wall('plaster', x0, kz, x1, kz, 0, H, { thick: 0.15, color: '#e9e2d6', openings: [{ at: 0.6, w: Math.min(2.6, W - 2.6), y0: 1.05, y1: 1.6, glass: null }, { at: W - 1.4, w: 0.9, y0: 0, y1: 2.2 }] });
  ik.box('glow', x0 + 0.5, 0.2, z1 - 0.15, x1 - 0.5, 2.6, z1 - 0.1, { color: new THREE.Color('#ffe0b0').multiplyScalar(0.9) });
  ik.box('steel', x0 + 0.6, 1.02, kz - 0.25, x0 + 0.6 + Math.min(2.6, W - 2.6), 1.06, kz + 0.1, { color: '#cfd3d6' });
  menu(ik, T, (x0 + x1) / 2 + 0.6, 2.35, kz - 0.09, Math.min(2.6, W - 1.8), 0.9);
  // host stand
  ik.boxC('wood', x1 - 0.8, 0, 1.4, 0.6, 1.1, 0.45, { color: '#5b3a24', collide: true });
  ik.npc(x1 - 0.8, 1.95, { ry: Math.PI, pose: 'stand', name: 'Host', say: ['Table for one? Right this way.', 'The specials are on the board.'] });
  // dining room: two-tops and four-tops; booths down one wall if it's wide enough
  const booths = W > 6.5;
  if (booths) for (let z = 2.6; z < kz - 1.2; z += 1.8) {
    const bx = x0 + 0.55;
    ik.table(bx, z, 0.75, 0.9, { top: 'wood', topColor: '#8a5a36', leg: 'metal' });
    ik.booth(bx, z - 0.72, 1.0, 0, { color: '#7a1f2b' }); ik.booth(bx, z + 0.72, 1.0, Math.PI, { color: '#7a1f2b' });
    if (r() < 0.6) ik.npc(bx, z - 0.7, { ry: 0, pose: 'sit' }); if (r() < 0.4) ik.npc(bx, z + 0.7, { ry: Math.PI, pose: 'sit' });
    if (r() < 0.7) tableTop(ik, bx, 0.75, z, T.fl, r);
  }
  const xa = booths ? x0 + 2.0 : x0 + 1.0;
  for (let z = 2.6; z < kz - 1.0; z += 2.0) for (let x = xa; x < x1 - 0.8; x += 2.1) {
    if (Math.abs(x) < 0.8 && z < 3) continue;
    ik.table(x, z, 0.8, 0.8, { top: T.fl === 'sushi' ? 'wood' : 'wood', topColor: T.fl === 'sushi' ? '#c9a36d' : '#6b4a2f', leg: 'metal', legColor: '#2b2d30' });
    ik.chair(x, z - 0.58, 0, { mat: 'wood', color: '#5b3a24', leg: 'wood', legColor: '#5b3a24' }); ik.chair(x, z + 0.58, Math.PI, { mat: 'wood', color: '#5b3a24', leg: 'wood', legColor: '#5b3a24' });
    // place settings
    if (r() < 0.45) { ik.npc(x, z - 0.58, { ry: 0, pose: 'sit' }); tableTop(ik, x, 0.75, z - 0.18, T.fl, r); }
    else for (const dz of [-0.22, 0.22]) ik.cyl('matte', x, 0.75, z + dz, 0.12, 0.12, 0.012, { color: '#f4f1ea', seg: 18 });
  }
  ik.npc(0, kz - 1.0, { pose: 'walk', path: [[x0 + 1.4, kz - 0.9], [x1 - 1.2, kz - 0.9], [x1 - 1.2, 2.2], [x0 + 1.4, 2.2]], speed: 0.9, name: 'Server', say: ['I\'ll be right with you!', 'Can I get you started with something to drink?'] });
  ik.plant(x0 + 0.45, 0.6);
  if (T.fl === 'sushi' || T.fl === 'asian') { ik.text('', 0, H - 0.25, kz - 0.1, { w: Math.min(W - 1, 5), h: 0.18, ry: Math.PI, bg: '#7a1f2b', lines: [''] }); for (let x = x0 + 1; x < x1 - 0.5; x += 1.5) ik.pendant(x, H, 1.2, { shade: '#b5302a', r: 0.18, drop: 0.6, k: 3 }); }
}

function bar(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  // the bar along the left (+x) wall, back bar with lit bottle shelves, TVs
  const bx = x1 - 1.6, len = D - 3.2;
  ik.counter(bx, 1.6 + len / 2, len, Math.PI / 2, { body: 'wood', bodyColor: '#3b2416', top: 'wood', topColor: '#5b3a24', h: 1.08, d: 0.7, register: false });
  for (let z = 2.0; z < 1.6 + len - 0.3; z += 0.75) ik.stool(bx - 0.7, z, { color: '#1c1c1f' });
  ik.box('wood', x1 - 0.45, 0, 1.4, x1 - 0.05, 0.95, 1.6 + len, { color: '#2b1b12', collide: true });
  for (let k = 0; k < 3; k++) {
    const y = 1.25 + k * 0.42;
    ik.box('glow', x1 - 0.42, y - 0.02, 1.5, x1 - 0.1, y, 1.5 + len, { color: new THREE.Color('#ffb46a').multiplyScalar(1.6) });
    for (let z = 1.6; z < 1.5 + len - 0.1; z += 0.11 + r() * 0.05) {      // bottles: body, shoulder, neck
      const hb = 0.18 + r() * 0.08, c = ['#6a3d12', '#2f6b34', '#b9d6dc', '#7a1c12', '#c9a04a', '#3a2a1a'][Math.floor(r() * 6)];
      ik.cyl('plastic', x1 - 0.26, y, z, 0.036, 0.036, hb, { color: c, seg: 8 });
      ik.cyl('plastic', x1 - 0.26, y + hb, z, 0.012, 0.036, 0.04, { color: c, seg: 8 });
      ik.cyl('plastic', x1 - 0.26, y + hb + 0.04, z, 0.012, 0.012, 0.07, { color: c, seg: 6 });
    }
    ik.box('chrome', x1 - 0.06, y - 0.02, 1.5, x1 - 0.04, y + 0.4, 1.5 + len, { color: '#8a8f94' });   // mirror behind
  }
  for (const z of [2.5, Math.max(3.5, D - 3)]) ik.screen('scores', x1 - 0.05, 2.65, z, 1.2, 0.68, { ry: -Math.PI / 2 });
  ik.npc(x1 - 0.95, 1.6 + len / 2, { ry: Math.PI / 2 + Math.PI, pose: 'serve', name: 'Bartender', say: ['ID, please.', 'Trivia starts at nine. You in?', 'What are you having?'] });
  for (let z = 2.2; z < 1.6 + len - 0.5; z += 1.5) if (r() < 0.6) ik.npc(bx - 0.7, z, { ry: -Math.PI / 2 + Math.PI, pose: 'sit' });
  // high tops on the other side, a neon sign
  for (let z = 2.2; z < D - 1.2; z += 1.8) { const x = x0 + 1.0; ik.roundTable(x, z, 0.4, { h: 1.05, top: 'wood', topColor: '#4a2f1e', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(x - 0.6, z, { h: 0.78 }); ik.stool(x + 0.6, z, { h: 0.78 }); if (r() < 0.5) ik.npc(x - 0.6, z, { ry: Math.PI / 2, pose: 'stand' }); }
  ik.text(T.name, x0 + 0.04, 2.3, D / 2, { w: Math.min(3, D - 2), h: 0.5, ry: Math.PI / 2, bg: null, fg: '#ff5fa2', glow: 3.2, weight: 800, font: '"Brush Script MT", "Segoe Script", cursive' });
  ik.poster(x0 + 0.03, 1.6, 1.4, 0.6, 0.85, Math.PI / 2, { title: 'TRIVIA', sub: 'Tuesdays', colors: ['#1c1c1f', '#ff5f05', '#ffffff'] });
}

function store(ik, T) {
  const { x0, x1, z1, W, D, H, r, fl } = T;
  const kind = fl === 'books' ? 'books' : fl === 'apparel' ? 'clothes' : fl === 'tech' ? 'boxes' : r() < 0.5 ? 'clothes' : 'boxes';
  // wall shelving down both sides, display tables in the middle, checkout by the door
  for (const sd of [-1, 1]) for (let z = 1.8; z < z1 - 1.0; z += 1.9) ik.shelf(sd * (W / 2 - 0.25), z + 0.9, 1.8, sd > 0 ? -Math.PI / 2 : Math.PI / 2, { kind, h: 2.1, frame: fl === 'books' ? '#6b4a2f' : '#e7e5e0' });
  if (fl === 'bikes') {
    for (let z = 2.5; z < z1 - 1.2; z += 1.2) bike(ik, 0, z);
    ik.box('steel', -1.2, 0, z1 - 1.4, 1.2, 0.95, z1 - 0.6, { color: '#6c7176', collide: true });
  } else for (let z = 2.6; z < z1 - 1.6; z += 2.2) if (W > 5.5) {
    ik.table(0, z, Math.min(1.8, W - 3.4), 1.0, { top: 'wood', topColor: '#c9b79a', h: 0.82 });
    for (let k = 0; k < 8; k++) ik.boxC(kind === 'books' ? 'plastic' : 'fabric', -0.6 + (k % 4) * 0.4, 0.82, z - 0.25 + Math.floor(k / 4) * 0.5, 0.3, 0.04 + r() * 0.06, 0.38, { color: ['#13294b', '#ff5f05', '#f4ead8', '#7a1f2b', '#2f5d3a'][k % 5] });
  }
  ik.counter(x1 - 1.4, 1.6, 1.6, Math.PI / 2, { body: 'wood', bodyColor: '#3b3f46', top: 'wood', topColor: '#c9b79a' });
  ik.npc(x1 - 0.7, 1.6, { ry: -Math.PI / 2, pose: 'stand', name: 'Clerk', say: fl === 'books' ? ['Course books are upstairs... well, they would be.', 'Looking for anything in particular?'] : fl === 'bikes' ? ['Flat tire? Bring it in.', 'U-locks are on the wall. Get a good one, trust me.'] : ['Let me know if you need a size.', 'Everything with the Block I is 20% off.'] });
  if (r() < 0.7) ik.npc(-W / 4, z1 * 0.6, { ry: Math.PI / 2, pose: 'stand' });
  ik.plant(x0 + 0.45, 0.6);
}
function bike(ik, x, z) {
  for (const dz of [-0.52, 0.52]) ik.geo('matte', new THREE.TorusGeometry(0.33, 0.025, 6, 20), x, 0.35, z + dz, { ry: Math.PI / 2, color: '#151515' });
  ik.tube('metal', [x, 0.35, z - 0.52], [x, 0.85, z - 0.15], 0.02); ik.tube('metal', [x, 0.36, z - 0.05], [x, 0.85, z - 0.15], 0.02);
  ik.tube('metal', [x, 0.85, z - 0.15], [x, 0.9, z + 0.38], 0.02); ik.tube('metal', [x, 0.36, z - 0.05], [x, 0.9, z + 0.38], 0.02); ik.tube('metal', [x, 0.9, z + 0.38], [x, 0.35, z + 0.52], 0.016);
  ik.boxC('matte', x, 0.88, z - 0.2, 0.1, 0.04, 0.22, { color: '#1c1c1f' });
}

function grocer(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  // fridges along the back, aisles of shelving, checkouts by the door
  for (let x = x0 + 0.6; x < x1 - 0.5; x += 0.85) ik.fridge(x, z1 - 0.45, 0.8, Math.PI);
  const aisles = Math.max(1, Math.floor((W - 1.5) / 2.1));
  for (let i = 0; i < aisles; i++) {
    const x = x0 + 1.3 + (W - 2.6) * (aisles === 1 ? 0.5 : i / (aisles - 1));
    for (let z = 3.2; z < z1 - 2.4; z += 2.0) { ik.shelf(x - 0.24, z, 1.9, -Math.PI / 2, { kind: 'grocery', h: 1.6, levels: 4 }); ik.shelf(x + 0.24, z, 1.9, Math.PI / 2, { kind: 'grocery', h: 1.6, levels: 4, collide: false }); }
  }
  ik.counter(x1 - 1.2, 1.5, 1.4, Math.PI / 2, { body: 'plastic', bodyColor: '#e3e1dc', top: 'steel' });
  ik.npc(x1 - 0.55, 1.5, { ry: -Math.PI / 2, pose: 'serve', name: 'Cashier', say: ['Do you need a bag?', 'Instant noodles are two for three today.'] });
  ik.npc(0, 4, { pose: 'walk', path: [[x0 + 0.9, 3], [x0 + 0.9, z1 - 1.5], [x1 - 0.9, z1 - 1.5], [x1 - 0.9, 3]], speed: 0.7 });
  ik.text(T.fl === 'pharmacy' ? 'PHARMACY' : 'FRESH', 0, H - 0.4, z1 - 0.95, { w: 2.4, h: 0.4, ry: Math.PI, bg: T.accent });
}

function salon(ik, T) {
  const { x0, x1, z1, W, D, H, r, fl } = T;
  const tattoo = fl === 'tattoo';
  // reception, waiting chairs by the window, stations with mirrors down one wall
  ik.counter(x1 - 1.2, 1.7, 1.4, Math.PI / 2, { body: 'wood', bodyColor: tattoo ? '#1c1c1f' : '#f4f1ea', top: 'marble' });
  ik.npc(x1 - 0.55, 1.7, { ry: -Math.PI / 2, pose: 'stand', name: 'Front desk', say: tattoo ? ['Got a design in mind? Flash is on the wall.', 'Walk-ins after four.'] : ['Do you have an appointment?', 'It\'ll be about ten minutes.'] });
  for (let i = 0; i < 3; i++) ik.chair(x0 + 0.6 + i * 0.6, 0.9, 0, { color: '#2b2d30', mat: 'leather' });
  for (let z = 3.0; z < z1 - 1.0; z += 1.8) {
    ik.text('', x0 + 0.04, 1.55, z, { w: 0.8, h: 1.1, ry: Math.PI / 2, bg: '#b9c8d2', lines: [''] });          // mirror
    ik.boxC('wood', x0 + 0.25, 0, z, 0.4, 0.8, 0.9, { color: tattoo ? '#1c1c1f' : '#f4f1ea', collide: true });
    if (tattoo) { ik.boxC('leather', x0 + 1.4, 0, z, 0.7, 0.7, 1.8, { color: '#1c1c1f', collide: true }); }
    else { ik.cyl('chrome', x0 + 1.15, 0, z, 0.25, 0.28, 0.06, { color: '#999' }); ik.cyl('chrome', x0 + 1.15, 0.06, z, 0.04, 0.04, 0.35); ik.officeChair(x0 + 1.15, z, -Math.PI / 2, { color: '#1c1c1f' }); }
    if (r() < 0.6) { ik.npc(x0 + 1.15, z, { ry: -Math.PI / 2, pose: 'sit' }); ik.npc(x0 + 1.75, z + 0.3, { ry: -Math.PI / 2 + 0.4, pose: 'serve' }); }
  }
  if (tattoo) for (let k = 0; k < 6; k++) ik.poster(x1 - 0.03, 1.4 + (k % 2) * 0.7, 3 + Math.floor(k / 2) * 0.8, 0.5, 0.6, -Math.PI / 2, { colors: ['#f4ead8', ['#7a1f2b', '#13294b', '#2f5d3a'][k % 3], '#1c1c1f'] });
  ik.plant(x1 - 0.45, 0.6);
}

function office(ik, T) {
  const { x0, x1, z1, W, D, H, r, fl } = T;
  // a teller / reception line across, desks behind, waiting area by the door
  const lz = Math.min(z1 - 2.5, 4.5);
  ik.counter(0, lz, W - 2.2, 0, { body: fl === 'bank' ? 'wood' : 'plastic', bodyColor: fl === 'bank' ? '#5b3a24' : '#e3e1dc', top: fl === 'bank' ? 'marble' : 'wood', topColor: '#c9b79a' });
  ik.npc(0, lz + 0.7, { ry: Math.PI, pose: 'serve', name: fl === 'bank' ? 'Teller' : fl === 'clinic' ? 'Reception' : 'Front desk', say: fl === 'clinic' ? ['Please fill out the form and have a seat.', 'Insurance card?'] : fl === 'bank' ? ['How can I help you today?', 'Student accounts are no-fee.'] : ['Hi! How can I help?', 'Have a seat, someone will be right with you.'] });
  for (let x = x0 + 1.2; x < x1 - 1.0; x += 1.8) if (lz + 2.0 < z1 - 0.6) ik.desk(x, lz + 2.0, Math.PI, { monitors: 1 });
  for (let i = 0; i < Math.floor((W - 2) / 0.6); i++) { const x = x0 + 0.6 + i * 0.6; if (Math.abs(x) < 0.9) continue; ik.chair(x, 0.75, 0, { color: '#4a4f57', mat: 'fabric' }); if (r() < 0.25) ik.npc(x, 0.75, { ry: 0, pose: 'read' }); }
  ik.screen(fl === 'clinic' ? 'web' : 'slides', x0 + 0.03, 1.8, lz - 1.2, 1.1, 0.62, { ry: Math.PI / 2, title: T.name });
  ik.plant(x1 - 0.45, 0.6);
}

function venue(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  ik.box('wood', x0 + 0.3, 0, z1 - 3, x1 - 0.3, 0.6, z1 - 0.1, { color: '#3b2416', collide: [0, 0.6] });
  ik.floorZone([[x0 + 0.3, z1 - 3], [x1 - 0.3, z1 - 3], [x1 - 0.3, z1 - 0.1], [x0 + 0.3, z1 - 0.1]], 0.6);
  ik.stairs(x1 - 1.3, z1 - 3.9, x1 - 0.4, z1 - 3.0, 0, 0.6, '+z', { mat: 'wood', color: '#3b2416', rail: false });
  for (let z = 1.8; z < z1 - 4; z += 1.0) for (let x = x0 + 0.8; x < x1 - 0.6; x += 0.6) { if (Math.abs(x) < 0.7) continue; ik.chair(x, z, 0, { color: '#7a1f2b', mat: 'fabric' }); if (r() < 0.25) ik.npc(x, z, { pose: 'sit' }); }
  ik.light(0, H - 0.3, z1 - 1.5, { color: '#ffd9a0', k: 10, dist: 8 });
  ik.text(T.name, 0, H - 0.6, z1 - 0.12, { w: Math.min(W - 1, 5), h: 0.6, ry: Math.PI, bg: '#1c1c1f', fg: '#ffcf8a', glow: 1.6 });
}

// ---------------------------------------------------------------------------------------------- shared details
// the open ceiling: a big round supply duct down the room with branches and diffusers, a cable tray, track lights
function exposedCeiling(ik, x0, x1, z1, H, ceilC, r) {
  const W = x1 - x0, dx = (r() < 0.5 ? -1 : 1) * W * 0.22, dc = r() < 0.5 ? '#6f747a' : ceilC;
  ik.geo('paint', new THREE.CylinderGeometry(0.22, 0.22, z1 - 0.6, 18, 1, true).rotateX(Math.PI / 2), dx, H - 0.42, z1 / 2, { color: dc });
  for (let z = 1.2; z < z1 - 1; z += 3.2) {
    ik.tube('paint', [dx, H - 0.42, z], [dx * -0.9, H - 0.42, z], 0.1, 10, { color: dc });
    ik.cyl('paint', dx * -0.9, H - 0.72, z, 0.16, 0.16, 0.22, { color: dc, seg: 14 });
  }
  for (let k = 0; k < Math.ceil(z1 / 1.5); k++) ik.boxC('metal', dx, H - 0.2, 0.4 + k * 1.5, 0.03, 0.22, 0.03, { color: '#5a5e63' });   // hangers
  // a black track down the other side with spots aimed at the tables
  const tx = -dx * 0.6;
  ik.boxC('matte', tx, H - 0.06, z1 / 2, 0.05, 0.04, z1 - 1, { color: '#151515' });
  for (let z = 1.4; z < z1 - 0.8; z += 1.6) { ik.cyl('matte', tx, H - 0.26, z, 0.06, 0.05, 0.18, { color: '#151515', seg: 10 }); ik.cyl('glow', tx, H - 0.27, z, 0.04, 0.04, 0.01, { color: new THREE.Color('#ffe2b0').multiplyScalar(5), seg: 10 }); }
}
// a framed flat-colour print of a campus scene (drawn on a canvas)
function campusPrint(ik, x, y, z, ry, kind, accent) {
  const w = 0.75, h = 0.95, pal = [['#13294b', '#ff5f05', '#f4ead8'], ['#f4ead8', '#13294b', '#ff5f05'], ['#2f5d3a', '#f4ead8', '#c9a35c'], ['#7a1f2b', '#f4ead8', '#ff9a52']][kind % 4];
  const titles = ['ALMA MATER', 'THE QUAD', 'ALTGELD', 'GAME DAY', 'GREEN ST', 'ILLINI'];
  ik.box('wood', x - (Math.abs(Math.sin(ry)) > 0.5 ? 0.015 : w / 2 + 0.04), y - h / 2 - 0.04, z - (Math.abs(Math.sin(ry)) > 0.5 ? w / 2 + 0.04 : 0.015), x + (Math.abs(Math.sin(ry)) > 0.5 ? 0.015 : w / 2 + 0.04), y + h / 2 + 0.04, z + (Math.abs(Math.sin(ry)) > 0.5 ? w / 2 + 0.04 : 0.015), { color: '#1c1a18' });
  ik.text('', x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02, { w, h, ry, bg: pal[0], lines: [''], draw: (g, W, H) => {
    g.fillStyle = pal[1];
    const k = kind % 6;
    if (k === 0) {   // a seated figure with arms out on a plinth
      g.fillRect(W * 0.3, H * 0.62, W * 0.4, H * 0.08); g.beginPath(); g.arc(W * 0.5, H * 0.3, W * 0.06, 0, 7); g.fill();
      g.fillRect(W * 0.44, H * 0.36, W * 0.12, H * 0.26); g.fillRect(W * 0.2, H * 0.38, W * 0.6, H * 0.035);
    } else if (k === 1) {   // a dome over a long lawn with trees
      g.beginPath(); g.arc(W * 0.5, H * 0.42, W * 0.16, Math.PI, 0); g.fill(); g.fillRect(W * 0.3, H * 0.42, W * 0.4, H * 0.12);
      g.fillStyle = pal[2]; g.beginPath(); g.moveTo(W * 0.1, H * 0.85); g.lineTo(W * 0.42, H * 0.56); g.lineTo(W * 0.58, H * 0.56); g.lineTo(W * 0.9, H * 0.85); g.fill();
    } else if (k === 2) {   // a tower with a steep roof
      g.fillRect(W * 0.42, H * 0.3, W * 0.16, H * 0.5); g.beginPath(); g.moveTo(W * 0.4, H * 0.3); g.lineTo(W * 0.5, H * 0.12); g.lineTo(W * 0.6, H * 0.3); g.fill(); g.fillRect(W * 0.15, H * 0.55, W * 0.7, H * 0.25);
    } else if (k === 3) {   // stadium arches
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(W * (0.18 + i * 0.16), H * 0.55, W * 0.06, Math.PI, 0); g.fill(); g.fillRect(W * (0.12 + i * 0.16), H * 0.55, W * 0.12, H * 0.2); }
    } else if (k === 4) {   // a street of storefronts
      for (let i = 0; i < 4; i++) g.fillRect(W * (0.1 + i * 0.21), H * (0.3 + (i % 2) * 0.12), W * 0.17, H * (0.48 - (i % 2) * 0.12));
    } else { g.font = `900 ${H * 0.38}px Georgia, serif`; g.textAlign = 'center'; g.fillText('I', W * 0.5, H * 0.58); }
    g.fillStyle = pal[2]; g.font = `800 ${H * 0.065}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(titles[k], W / 2, H * 0.9);
  } });
}
// what's on a table where people eat: plates with food, cups, a napkin holder
export function tableTop(ik, x, y, z, kind, r) {
  const food = { coffee: ['#c58a4a', '#e8c48a'], sweets: ['#8a4b26', '#c58a4a'], pizza: ['#e8b04a', '#c0392b'], sushi: ['#f4f1ea', '#e9765a'], asian: ['#f2d16b', '#b5562a'], mexican: ['#c9a36d', '#3c8d3a'], fastfood: ['#d9a441', '#c0392b'], restaurant: ['#8a5a36', '#3c8d3a'] }[kind] || ['#c9a36d', '#7a1f2b'];
  const n = 1 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const px = x + (i - (n - 1) / 2) * 0.32, pz = z + (r() - 0.5) * 0.15;
    if (kind === 'coffee' || kind === 'boba' || r() < 0.3) {
      const boba = kind === 'boba';
      ik.cyl(boba ? 'glass' : 'matte', px, y, pz, boba ? 0.045 : 0.04, boba ? 0.04 : 0.035, boba ? 0.16 : 0.11, { color: boba ? '#e8d3b0' : '#f4f1ea', seg: 12 });
      if (boba) { ik.cyl('matte', px, y + 0.005, pz, 0.038, 0.034, 0.05, { color: '#2a1a10', seg: 10 }); ik.tube('plastic', [px + 0.01, y + 0.1, pz], [px + 0.02, y + 0.24, pz], 0.006, 5); }
      else ik.cyl('matte', px, y + 0.11, pz, 0.042, 0.042, 0.012, { color: kind === 'coffee' ? '#3b2416' : '#f4f1ea', seg: 12 });
    } else {
      ik.cyl('matte', px, y, pz, 0.13, 0.12, 0.015, { color: '#f4f1ea', seg: 18 });
      const g = new THREE.SphereGeometry(0.07, 10, 6); g.scale(1.2, 0.45, 1);
      ik.geo('matte', g, px, y + 0.03, pz, { color: food[0] });
      ik.geo('matte', new THREE.SphereGeometry(0.035, 8, 5), px + 0.05, y + 0.035, pz + 0.03, { color: food[1] });
    }
  }
  if (r() < 0.5) ik.boxC('chrome', x + 0.25, y, z - 0.18, 0.1, 0.1, 0.05, { color: '#c8ccd0' });
}
