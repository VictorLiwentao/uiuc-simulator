// Signature interiors for the places everyone on campus knows. shop.js builds every storefront from its trade; these
// replace the palette and the fit-out for the famous ones, drawn from local reporting (the Daily Illini, LocalWiki,
// Smile Politely, Chambana Moms) where it exists and from each chain's house style where it doesn't. No logos: names
// appear as plain lettering, art is generic.
// Local frame as in shop.js: door at x = 0 on the street wall (z = 0), +z into the shop, +x to the left as you walk in.
// A wall picture faces the room with ry = PI/2 on the x0 wall, -PI/2 on the x1 wall, PI on the back wall.
import * as THREE from 'three';
import { importRetry } from '../net.js';

const G = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const STAFF = (top = 4, bottom = 1) => ({ top, bottom, style: 1, hairStyle: 3, backpack: false });
function staff(ik, x, z, ry, name, say, top, bottom) { ik.npc(x, z, { ry, pose: 'serve', name, say, look: STAFF(top, bottom) }); }
function neon(ik, str, x, y, z, ry, color, w, h, o = {}) { return ik.text(str, x, y, z, { w, h, ry, bg: null, fg: color, glow: o.glow ?? 3, weight: o.weight || 800, font: o.font, lines: o.lines }); }
// a framed picture or panel flat on a wall
function pic(ik, x, y, z, ry, w, h, o = {}) {
  const side = Math.abs(Math.sin(ry)) > 0.5, f = o.frame ?? 0.04, t = 0.02;
  if (f > 0) {
    if (side) ik.box('wood', x - t, y - h / 2 - f, z - w / 2 - f, x + t, y + h / 2 + f, z + w / 2 + f, { color: o.frameC || '#1c1a18' });
    else ik.box('wood', x - w / 2 - f, y - h / 2 - f, z - t, x + w / 2 + f, y + h / 2 + f, z + t, { color: o.frameC || '#1c1a18' });
  }
  return ik.text(o.str || '', x + Math.sin(ry) * 0.026, y, z + Math.cos(ry) * 0.026, { w, h, ry, bg: o.bg ?? '#f4ead8', fg: o.fg, lines: o.lines, size: o.size, draw: o.draw, glow: o.glow, px: o.px, font: o.font, weight: o.weight, align: o.align });
}
// lay a text plane flat (a table top, a floor graphic)
const flat = (me, y, rz = 0) => { me.rotation.set(-Math.PI / 2, 0, rz); me.position.y = y; return me; };
// a seeded random for canvas drawing
const srand = (seed) => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); };

// ---------------------------------------------------------------------------------------------- food and props
function drinkCup(ik, x, y, z, c = '#c8102e', h = 0.17) {
  ik.cyl('plastic', x, y, z, 0.047, 0.038, h, { color: c, seg: 12 });
  ik.cyl('plastic', x, y + h, z, 0.049, 0.049, 0.012, { color: '#f4f1ea', seg: 12 });
  ik.tube('plastic', [x + 0.01, y + h, z], [x + 0.02, y + h + 0.09, z], 0.005, 5, { color: '#f4f1ea' });
}
function fingersBox(ik, x, y, z, r) {
  ik.boxC('plastic', x, y, z, 0.24, 0.05, 0.17, { color: '#c8102e' });
  ik.boxC('matte', x, y + 0.05, z, 0.22, 0.004, 0.15, { color: '#f4f1ea' });
  for (let i = 0; i < 4; i++) ik.boxC('matte', x - 0.06 + i * 0.032, y + 0.054, z - 0.02, 0.026, 0.024, 0.11, { color: i % 2 ? '#d9a441' : '#c98f35', ry: (r() - 0.5) * 0.3 });
  for (let i = 0; i < 6; i++) ik.boxC('matte', x + 0.06 + (i % 3) * 0.014, y + 0.054, z - 0.03 + (i >> 1) * 0.018, 0.01, 0.012, 0.07, { color: '#f2c94c', ry: (r() - 0.5) * 0.8 });
  ik.boxC('matte', x + 0.02, y + 0.054, z + 0.05, 0.09, 0.025, 0.06, { color: '#e2b66b' });                 // toast
  ik.cyl('plastic', x - 0.08, y + 0.054, z + 0.05, 0.02, 0.017, 0.025, { color: '#e9a25f', seg: 10 });     // sauce
}
function burgerPlate(ik, x, y, z, r, plate = '#f4f1ea') {
  ik.cyl('matte', x, y, z, 0.13, 0.12, 0.014, { color: plate, seg: 18 });
  ik.cyl('matte', x - 0.03, y + 0.014, z, 0.055, 0.058, 0.03, { color: '#c98a45', seg: 14 });
  ik.cyl('matte', x - 0.03, y + 0.044, z, 0.06, 0.06, 0.016, { color: '#5a3320', seg: 14 });
  const t = new THREE.SphereGeometry(0.056, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); ik.geo('matte', t, x - 0.03, y + 0.06, z, { color: '#d39a52', scale: [1, 0.6, 1] });
  for (let i = 0; i < 9; i++) ik.boxC('matte', x + 0.06 + (r() - 0.5) * 0.05, y + 0.014, z + (r() - 0.5) * 0.12, 0.008, 0.008, 0.07, { color: '#e8b44a', ry: r() * 3 });
}
function pint(ik, x, y, z, beer = '#c47a1c') {
  ik.cyl('glass', x, y, z, 0.04, 0.032, 0.15, { seg: 12 });
  ik.cyl('matte', x, y + 0.005, z, 0.036, 0.03, 0.12, { color: beer, seg: 10 });
  ik.cyl('matte', x, y + 0.125, z, 0.037, 0.036, 0.02, { color: '#f4ead8', seg: 10 });
}
// a back bar on the x1 wall: lit shelves of bottles, a mirror, a liquor rail
function backBar(ik, x1, za, zb, r, glowC = '#ffb46a') {
  ik.box('wood', x1 - 0.45, 0, za, x1 - 0.05, 0.95, zb, { color: '#2b1b12', collide: true });
  for (let k = 0; k < 3; k++) {
    const y = 1.25 + k * 0.42;
    ik.box('glow', x1 - 0.42, y - 0.02, za + 0.1, x1 - 0.1, y, zb - 0.1, { color: G(glowC, 1.5) });
    for (let z = za + 0.2; z < zb - 0.15; z += 0.11 + r() * 0.05) {
      const hb = 0.18 + r() * 0.08, c = ['#6a3d12', '#2f6b34', '#b9d6dc', '#7a1c12', '#c9a04a', '#3a2a1a'][Math.floor(r() * 6)];
      ik.cyl('plastic', x1 - 0.26, y, z, 0.036, 0.036, hb, { color: c, seg: 8 });
      ik.cyl('plastic', x1 - 0.26, y + hb, z, 0.012, 0.036, 0.04, { color: c, seg: 8 });
      ik.cyl('plastic', x1 - 0.26, y + hb + 0.04, z, 0.012, 0.012, 0.07, { color: c, seg: 6 });
    }
    ik.box('chrome', x1 - 0.06, y - 0.02, za + 0.1, x1 - 0.04, y + 0.4, zb - 0.1, { color: '#8a8f94' });
  }
}
// a tap tower on a bar top running along z
function taps(ik, x, y, z, n, r) {
  ik.boxC('chrome', x, y, z, 0.1, 0.32, n * 0.12 + 0.1, { color: '#c9c9c9' });
  ik.boxC('steel', x - 0.12, y, z, 0.16, 0.02, n * 0.12 + 0.1, { color: '#7a7f86' });
  for (let i = 0; i < n; i++) {
    const zz = z - n * 0.06 + 0.06 + i * 0.12;
    ik.tube('chrome', [x, y + 0.26, zz], [x - 0.07, y + 0.26, zz], 0.008, 6);
    ik.cyl('plastic', x - 0.04, y + 0.31, zz, 0.016, 0.022, 0.17 + (i % 3) * 0.02, { color: ['#1c1c1f', '#2f6b34', '#ff5f05', '#f4ead8', '#7a1f2b', '#c9a04a', '#13294b'][Math.floor(r() * 7)], seg: 8 });
  }
}
// a TV on a wall bracket
function tv(ik, x, y, z, ry, w, kind = 'scores', seed = 0) {
  const h = w * 0.5625, side = Math.abs(Math.sin(ry)) > 0.5;
  if (side) ik.box('matte', x - 0.03, y - h / 2 - 0.03, z - w / 2 - 0.03, x + 0.03, y + h / 2 + 0.03, z + w / 2 + 0.03, { color: '#111' });
  else ik.box('matte', x - w / 2 - 0.03, y - h / 2 - 0.03, z - 0.03, x + w / 2 + 0.03, y + h / 2 + 0.03, z + 0.03, { color: '#111' });
  ik.screen(kind, x + Math.sin(ry) * 0.035, y, z + Math.cos(ry) * 0.035, w, h, { ry, seed });
}
// stylised portrait of a player: head and shoulders in a jersey, a nameplate under it
function portrait(ik, x, y, z, ry, name, num, kind, seed) {
  pic(ik, x, y, z, ry, 0.62, 0.8, { bg: '#e9dfc9', frameC: '#2b1b12', frame: 0.05, draw: (g, W, H) => {
    const R = srand(seed); g.fillStyle = ['#c7b99a', '#d8cbb0', '#b9a98a'][Math.floor(R() * 3)]; g.fillRect(W * 0.08, H * 0.06, W * 0.84, H * 0.72);
    g.fillStyle = kind ? '#ff5f05' : '#13294b'; g.beginPath(); g.ellipse(W / 2, H * 0.8, W * 0.36, H * 0.24, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#6e5642'; g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.13, H * 0.14, 0, 0, 7); g.fill();
    g.fillStyle = kind ? '#13294b' : '#f4ead8'; g.font = `900 ${H * 0.11}px Georgia, serif`; g.textAlign = 'center'; if (num) g.fillText(num, W / 2, H * 0.73);
    g.fillStyle = '#c9a04a'; g.fillRect(W * 0.12, H * 0.83, W * 0.76, H * 0.12);
    g.fillStyle = '#2b1b12'; g.font = `800 ${H * 0.055}px Georgia, serif`; g.fillText(name, W / 2, H * 0.905);
  } });
}

// ---------------------------------------------------------------------------------------------- the places
// Each spec: palette and shell switches read by shop.js build(), and trade(ik, T) for the fit-out.
//   floor, floorColor, wallC, accent, ceil ('open' with ducts, 'flat' painted, 'drop' tiles), ceilC, feat, featC,
//   wainscot { m, c, h } or false, prints, lights ('pendant' | 'panel' | 'none'), shade, bulb, lightK, sign { bg, fg, glow } or false,
//   ambient, keyK, exposure, H
const SPECS = [
  [/murphy/, () => ({ H: 3.6, floor: 'oak', floorColor: '#7a5a3c', wallC: '#6b4a34', accent: '#2f5d3a', ceil: 'flat', ceilC: '#1e1a17', feat: 'brick', featC: '#6e3a28',
    wainscot: { m: 'wood', c: '#3b2416', h: 1.3 }, prints: false, lights: 'pendant', shade: '#2f5d3a', lightK: 2.2, sign: { bg: '#1a1514', fg: '#7ed39a', glow: 1.8 },
    ambient: { sky: '#ffcf9a', ground: '#3a2a1e', k: 0.32, env: 0.3 }, keyK: 0.12, trade: pub })],
  [/^legends/, () => ({ H: 3.8, floor: 'oak', floorColor: '#8a6440', wallC: '#e9dcc6', accent: '#13294b', ceil: 'flat', ceilC: '#3a3f4c', feat: 'wood', featC: '#4a2e1b',
    wainscot: { m: 'wood', c: '#3b2416', h: 1.2 }, prints: false, lights: 'pendant', shade: '#13294b', lightK: 2.6, sign: { bg: '#13294b', fg: '#ff7a2a', glow: 1.6 },
    ambient: { sky: '#ffdcb0', ground: '#3a2e26', k: 0.36, env: 0.34 }, keyK: 0.15, trade: legends })],
  [/^target/, () => ({ H: 4.4, floor: 'concrete', floorColor: '#a9a7a2', wallC: '#f6f6f4', accent: '#cc0000', ceil: 'drop', feat: 'plaster', featC: '#f6f6f4',
    wainscot: false, prints: false, lights: 'panel', lightK: 3.0, sign: false, ambient: { sky: '#f6f9ff', ground: '#9a9a98', k: 0.52, env: 0.45 }, keyK: 0.4, trade: bigbox })],
  [/raising cane/, () => ({ H: 4.0, floor: 'concrete', floorColor: '#6f6a64', wallC: '#f3efe6', accent: '#c8102e', ceil: 'open', ceilC: '#2b2a29', feat: 'plaster', featC: '#c8102e',
    wainscot: { m: 'wood', c: '#7a5230', h: 1.1 }, prints: false, lights: 'pendant', shade: '#c8102e', lightK: 3.2, sign: { bg: '#c8102e', fg: '#ffffff' },
    ambient: { sky: '#fff1dc', ground: '#5e4f40', k: 0.45, env: 0.42 }, keyK: 0.3, trade: canes })],
  [/insomnia/, () => ({ H: 3.6, floor: 'oak', floorColor: '#a07a55', wallC: '#1f2d5c', accent: '#4a7bd0', ceil: 'open', ceilC: '#151b33', feat: 'wood', featC: '#b48a5a',
    wainscot: false, prints: false, lights: 'pendant', shade: '#f4ead8', bulb: '#ffcf8a', lightK: 3.6, sign: { bg: '#13204a', fg: '#ffd27a', glow: 1.6 },
    ambient: { sky: '#ffd9a8', ground: '#2a2a3a', k: 0.4, env: 0.36 }, keyK: 0.2, trade: cookies })],
  [/chipotle/, () => ({ H: 3.8, floor: 'concrete', floorColor: '#6f6b66', wallC: '#d6b98d', accent: '#7a1f12', ceil: 'open', ceilC: '#3a3d40', feat: 'matte', featC: '#d9bb8f',
    wainscot: { m: 'steel', c: '#a7acb1', h: 0.95 }, prints: false, lights: 'pendant', shade: '#9aa0a6', lightK: 3.0, sign: { bg: '#2b2a29', fg: '#f4ead8' },
    ambient: { sky: '#fff1dc', ground: '#5e5a52', k: 0.45, env: 0.45 }, keyK: 0.3, trade: line })],
  [/cocomero/, () => ({ H: 3.6, floor: 'terrazzo2', wallC: '#fbfbf6', accent: '#9cc63b', ceil: 'drop', feat: 'plaster', featC: '#9cc63b',
    wainscot: false, prints: false, lights: 'panel', lightK: 2.8, sign: { bg: '#9cc63b', fg: '#ffffff' }, ambient: { sky: '#fbfff4', ground: '#8a8f80', k: 0.6, env: 0.55 }, keyK: 0.45, trade: froyo })],
  [/joe'?s brew/, () => ({ H: 4.0, floor: 'oak', floorColor: '#5e4230', wallC: '#2a2224', accent: '#c8102e', ceil: 'flat', ceilC: '#141213', feat: 'brick', featC: '#5a2a22',
    wainscot: { m: 'wood', c: '#24160e', h: 1.1 }, prints: false, lights: 'pendant', shade: '#1b1b1b', lightK: 2.4, sign: false,
    ambient: { sky: '#ffc08a', ground: '#2a1a1e', k: 0.28, env: 0.26 }, keyK: 0.1, trade: joes })],
  [/red lion/, () => ({ H: 4.0, floor: 'oak', floorColor: '#4a3226', wallC: '#1e1416', accent: '#ff3030', ceil: 'flat', ceilC: '#0e0a0b', feat: 'brick', featC: '#4a1e1a',
    wainscot: { m: 'wood', c: '#1a100c', h: 1.1 }, prints: false, lights: 'pendant', shade: '#1b1b1b', lightK: 2.2, sign: false,
    ambient: { sky: '#ffb08a', ground: '#2a1416', k: 0.26, env: 0.24 }, keyK: 0.1, trade: (ik, T) => joes(ik, T, RED_LION) })],
  [/^kams/, () => ({ H: 4.0, floor: 'oak', floorColor: '#9a7552', wallC: '#e6dccb', accent: '#13294b', ceil: 'open', ceilC: '#23262c', feat: 'brick', featC: '#7a3e2c',
    wainscot: { m: 'wood', c: '#3b2416', h: 1.15 }, prints: false, lights: 'pendant', shade: '#ff5f05', lightK: 2.8, sign: { bg: '#13294b', fg: '#ff7a2a', glow: 1.5 },
    ambient: { sky: '#ffdcb0', ground: '#3a2e26', k: 0.38, env: 0.36 }, keyK: 0.16, trade: kams })],
  [/fat sandwich/, () => ({ H: 3.6, floor: 'checker', wallC: '#f2d16b', accent: '#c8102e', ceil: 'drop', feat: 'plaster', featC: '#c8102e',
    wainscot: { m: 'tile', c: '#f4f1ea', h: 1.2 }, prints: false, lights: 'panel', lightK: 2.6, sign: { bg: '#c8102e', fg: '#ffffff' },
    ambient: { sky: '#fff1dc', ground: '#6b5d4c', k: 0.5, env: 0.45 }, keyK: 0.35, trade: fatsand })],
  [/^cracked/, () => ({ H: 3.8, floor: 'concrete', floorColor: '#7d7973', wallC: '#f4f1ea', accent: '#f2b705', ceil: 'open', ceilC: '#2b2a29', feat: 'brick', featC: '#8f4f3a',
    wainscot: false, prints: false, lights: 'pendant', shade: '#f2b705', lightK: 3.2, sign: false,
    ambient: { sky: '#fff1dc', ground: '#5e5a52', k: 0.5, env: 0.46 }, keyK: 0.32, trade: truckCounter })],
  [/sushi ichiban/, () => ({ H: 3.4, floor: 'oak', floorColor: '#a8865c', wallC: '#efe6d6', accent: '#7a1f2b', ceil: 'flat', ceilC: '#3b2a1e', feat: 'wood', featC: '#6b4a2f',
    wainscot: { m: 'wood', c: '#4a2e1b', h: 0.95 }, prints: false, lights: 'pendant', shade: '#f4ead8', bulb: '#ffd9a0', lightK: 3.0, sign: { bg: '#7a1f2b', fg: '#ffffff' },
    ambient: { sky: '#fff0d8', ground: '#5e4f40', k: 0.45, env: 0.42 }, keyK: 0.25, trade: sushibar })],
  [/kung fu tea/, () => ({ H: 3.6, floor: 'oak', floorColor: '#b08a62', wallC: '#f3ede4', accent: '#c8102e', ceil: 'open', ceilC: '#1c1c1f', feat: 'wood', featC: '#8a5a36',
    wainscot: { m: 'wood', c: '#6b4a2f', h: 1.0 }, prints: false, lights: 'pendant', shade: '#1c1c1f', lightK: 3.2, sign: { bg: '#c8102e', fg: '#ffffff' },
    ambient: { sky: '#fff1dc', ground: '#5e4f40', k: 0.48, env: 0.45 }, keyK: 0.3, trade: boba })],
  [/mcdonald/, () => ({ H: 3.8, floor: 'tile', floorColor: '#6a6764', wallC: '#e7e4df', accent: '#ffbc0d', ceil: 'open', ceilC: '#2b2a29', feat: 'wood', featC: '#a07a4d',
    wainscot: false, prints: false, lights: 'pendant', shade: '#f1efe9', lightK: 3.2, sign: { bg: '#27251f', fg: '#ffbc0d' },
    ambient: { sky: '#fff6ea', ground: '#5e5a52', k: 0.5, env: 0.5 }, keyK: 0.35, trade: burgers })],
  [/mia za/, () => ({ H: 3.6, floor: 'checker', wallC: '#f0c46e', accent: '#2f5d3a', ceil: 'open', ceilC: '#34302c', feat: 'brick', featC: '#8f4f3a',
    wainscot: { m: 'wood', c: '#2f5d3a', h: 1.05 }, prints: false, lights: 'pendant', shade: '#2f5d3a', lightK: 3.2, sign: { bg: '#2f5d3a', fg: '#ffffff' },
    ambient: { sky: '#fff0d8', ground: '#5e4f40', k: 0.48, env: 0.44 }, keyK: 0.3, trade: calzone })],
  [/potbelly/, () => ({ H: 4.3, floor: 'oak', floorColor: '#7a5232', wallC: '#e6d4b0', accent: '#7a1f2b', ceil: 'flat', ceilC: '#3b2416', feat: 'wood', featC: '#4a2e1b',
    wainscot: { m: 'wood', c: '#3b2416', h: 1.2 }, prints: false, lights: 'pendant', shade: '#3b2416', bulb: '#ffcf8a', lightK: 3.0, sign: { bg: '#3b2416', fg: '#f2d16b' },
    ambient: { sky: '#ffe2bd', ground: '#4a3a2c', k: 0.42, env: 0.4 }, keyK: 0.22, trade: stove })],
];
// more places, in packs of their own (same spec shape; a pack exports SPECS = [[regex, () => spec], ...]). They load
// with the first shop and are tried before the list above, so a pack can also replace one of these.
const PACKS = [];
export const ready = Promise.all([() => import('./sig-a.js'), () => import('./sig-b.js')].map(f => importRetry(f, import.meta.url).then(m => { if (m.SPECS) PACKS.push(...m.SPECS); }).catch(e => console.warn('signature pack failed to load', e))));
export function signature(name) {
  const n = (name || '').toLowerCase();
  for (const [re, f] of PACKS) if (re.test(n)) return f();
  for (const [re, f] of SPECS) if (re.test(n)) return f();
  return null;
}

// ---- Murphy's Pub: dark, narrow, carved-up wooden tables and booths, a long bar with taps, the cellar stairs at the back
function pub(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const bx = x1 - 1.7, za = 1.8, zb = z1 - 1.6, zc = (za + zb) / 2;
  ik.counter(bx, zc, zb - za, Math.PI / 2, { body: 'wood', bodyColor: '#2b1a10', top: 'wood', topColor: '#4a2e1b', h: 1.08, d: 0.72, register: false });
  ik.tube('chrome', [bx - 0.42, 0.2, za], [bx - 0.42, 0.2, zb], 0.024, 8, { color: '#c9a04a' });
  for (let z = za + 0.4; z < zb - 0.2; z += 0.75) ik.stool(bx - 0.75, z, { color: '#1c1410', mat: 'wood', h: 0.78 });
  taps(ik, bx + 0.12, 1.08, zc, Math.min(12, Math.floor((zb - za) / 0.2)), r);
  backBar(ik, x1, za - 0.2, zb + 0.2, r);
  for (let i = 0; i < 5; i++) pint(ik, bx - 0.15, 1.08, za + 0.5 + i * 0.9 + r() * 0.3, ['#c47a1c', '#1a0f08', '#e0a640'][i % 3]);
  tv(ik, x1 - 0.04, 3.05, zc, -Math.PI / 2, 1.0, 'scores', 1);
  ik.npc(bx + 0.75, zc, { ry: -Math.PI / 2, pose: 'serve', name: 'Bartender', look: STAFF(3, 1), say: ['Order at the bar, hon. No table service.', 'Wednesday you keep the pint glass.', 'Trivia\'s Tuesday. Bring a team.', 'The cellar\'s got pool and skee-ball.'] });
  for (let z = za + 0.4; z < zb - 0.2; z += 1.5) if (r() < 0.75) ik.npc(bx - 0.75, z, { ry: Math.PI / 2, pose: 'sit' });
  // booths down the other wall: high wooden backs, carved table tops
  const carve = (seed) => (g, Wc, Hc) => {
    const R = srand(seed), words = ['J+K', 'ILL \'09', 'CLASS OF 98', 'M + E 4EVER', 'GO ILLINI', 'RUGBY', 'SAM WAS HERE', '21!', 'ALMA', 'B.R. 2014', 'T.J.', 'HAPPY BDAY', 'ACES', 'IL 77'];
    g.lineWidth = 3;
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(30,16,8,${0.12 + R() * 0.2})`; g.beginPath(); const y = R() * Hc; g.moveTo(0, y); g.bezierCurveTo(Wc * 0.3, y + (R() - 0.5) * 8, Wc * 0.6, y + (R() - 0.5) * 8, Wc, y + (R() - 0.5) * 6); g.stroke(); }
    for (let i = 0; i < 9; i++) {
      const x = Wc * (0.08 + R() * 0.84), y = Hc * (0.12 + R() * 0.76), a = (R() - 0.5) * 1.2;
      g.save(); g.translate(x, y); g.rotate(a); g.font = `700 ${Hc * (0.09 + R() * 0.07)}px "Courier New", monospace`; g.textAlign = 'center';
      g.fillStyle = 'rgba(160,120,80,0.55)'; g.fillText(words[Math.floor(R() * words.length)], 1.5, 1.5);
      g.fillStyle = 'rgba(28,14,6,0.85)'; g.fillText(words[Math.floor(R() * words.length) % words.length], 0, 0);
      if (R() < 0.35) { g.strokeStyle = 'rgba(28,14,6,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -30); g.bezierCurveTo(-30, -50, -44, -20, -14, 0); g.bezierCurveTo(16, -20, 2, -50, -14, -30); g.stroke(); }
      g.restore();
    }
  };
  let n = 0;
  for (let z = 2.2; z < z1 - 2.2; z += 1.95) {
    const x = x0 + 0.6;
    ik.table(x, z, 0.8, 0.9, { top: 'wood', topColor: '#5a3a22', leg: 'wood', legColor: '#2b1a10' });
    flat(ik.text('', x, 0, z, { w: 0.8, h: 0.9, bg: '#6b4528', draw: carve(31 + n * 7) }), 0.742);
    ik.booth(x, z - 0.75, 1.0, 0, { mat: 'wood', color: '#4a2e1b', frame: 'wood', frameColor: '#2b1a10' });
    ik.booth(x, z + 0.75, 1.0, Math.PI, { mat: 'wood', color: '#4a2e1b', frame: 'wood', frameColor: '#2b1a10' });
    if (r() < 0.7) { ik.npc(x, z - 0.72, { ry: 0, pose: 'sit' }); burgerPlate(ik, x + 0.1, 0.742, z - 0.2, r); pint(ik, x - 0.25, 0.742, z - 0.1); }
    if (r() < 0.5) { ik.npc(x, z + 0.72, { ry: Math.PI, pose: 'sit' }); pint(ik, x + 0.2, 0.742, z + 0.22, '#1a0f08'); }
    pic(ik, x0 + 0.03, 2.15, z, Math.PI / 2, 0.5, 0.38, { bg: '#b9a27e', frameC: '#2b1a10', draw: (g, Wc, Hc) => { const R = srand(77 + n); g.fillStyle = 'rgba(60,40,20,0.55)'; for (let k = 0; k < 6; k++) { const px = Wc * (0.12 + k * 0.15), ph = Hc * (0.3 + R() * 0.15); g.fillRect(px, Hc - ph - Hc * 0.1, Wc * 0.08, ph); g.beginPath(); g.arc(px + Wc * 0.04, Hc - ph - Hc * 0.16, Wc * 0.04, 0, 7); g.fill(); } } });
    n++;
  }
  // a long trestle table down the middle if there's room
  if (W > 7.2) for (let z = 3.0; z < z1 - 3.2; z += 3.2) {
    const x = (x0 + 1.3 + bx - 0.9) / 2;
    ik.table(x, z, 0.9, 2.0, { top: 'wood', topColor: '#5a3a22', leg: 'wood', legColor: '#2b1a10' });
    flat(ik.text('', x, 0, z, { w: 0.9, h: 2.0, px: 512, bg: '#6b4528', draw: carve(91 + z * 3) }), 0.742);
    for (const s of [-1, 1]) ik.boxC('wood', x + s * 0.65, 0, z, 0.32, 0.45, 1.9, { color: '#3b2416', collide: true });
    if (r() < 0.8) { ik.npc(x - 0.65, z - 0.4, { ry: Math.PI / 2, pose: 'sit' }); ik.npc(x + 0.65, z + 0.3, { ry: -Math.PI / 2, pose: 'sit' }); pint(ik, x - 0.2, 0.742, z - 0.4); pint(ik, x + 0.2, 0.742, z + 0.3, '#1a0f08'); burgerPlate(ik, x, 0.742, z - 0.05, r); }
  }
  // chalkboard specials, a dartboard, the cellar door, the trivia poster, a green neon
  pic(ik, x0 + W * 0.3, 1.9, z1 - 0.09, Math.PI, 1.3, 1.0, { bg: '#1f2a24', frameC: '#3b2416', draw: (g, Wc, Hc) => {
    g.fillStyle = '#efe9dc'; g.textAlign = 'left'; g.font = `700 ${Hc * 0.12}px "Chalkboard SE", "Comic Sans MS", cursive`; g.fillText('TODAY', Wc * 0.07, Hc * 0.17);
    g.font = `400 ${Hc * 0.085}px "Chalkboard SE", "Comic Sans MS", cursive`;
    ['Irish Nachos ........ 10', 'Reuben + shoestrings .. 12', 'Burger + fries ...... 11', 'Onion rings .......... 6', 'TUE  trivia at 9', 'WED  keep the pint glass'].forEach((s, i) => { g.fillStyle = i > 3 ? '#ffd27a' : '#efe9dc'; g.fillText(s, Wc * 0.07, Hc * (0.32 + i * 0.12)); });
  } });
  pic(ik, x0 + W * 0.55, 1.73, z1 - 0.09, Math.PI, 0.6, 0.6, { frame: 0.06, frameC: '#1c1410', bg: '#111', draw: (g, Wc, Hc) => { const c = Wc / 2; [[0.46, '#111'], [0.4, '#c8102e'], [0.37, '#f2e6c8'], [0.25, '#2f6b34'], [0.22, '#f2e6c8'], [0.06, '#c8102e'], [0.025, '#2f6b34']].forEach(([k, col]) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, Wc * k, 0, 7); g.fill(); }); g.strokeStyle = '#999'; g.lineWidth = 2; for (let a = 0; a < 20; a++) { g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a * Math.PI / 10) * Wc * 0.4, c + Math.sin(a * Math.PI / 10) * Wc * 0.4); g.stroke(); } } });
  const cdx = x0 + 0.9;
  ik.box('wood', cdx - 0.55, 0, z1 - 0.1, cdx + 0.55, 2.2, z1 - 0.06, { color: '#2b1a10' });
  ik.box('matte', cdx - 0.45, 0, z1 - 0.12, cdx + 0.45, 2.1, z1 - 0.1, { color: '#140c08' });
  pic(ik, cdx, 2.42, z1 - 0.1, Math.PI, 1.0, 0.26, { frame: 0, bg: '#2f5d3a', fg: '#f4ead8', str: 'CELLAR  ↓  POOL · SKEE-BALL', size: 0.5, weight: 800 });
  ik.poster(x0 + 0.03, 1.65, z1 - 1.2, 0.55, 0.75, Math.PI / 2, { title: 'TRIVIA', sub: 'Tuesdays 9pm', colors: ['#1c1410', '#2f5d3a', '#f4ead8'] });
  neon(ik, 'OPEN', -W / 2 + 0.9, 2.95, 0.07, 0, '#ff4a3a', 0.8, 0.3, { glow: 3.5 });
  neon(ik, 'Murphy\'s', W / 2 - 1.3, 2.95, 0.07, 0, '#7ed39a', 1.4, 0.42, { glow: 3.2, font: '"Brush Script MT", "Segoe Script", cursive' });
  ik.light(bx - 0.3, 2.4, zc, { color: '#ffc27a', k: 3.5, dist: 7 });
}

// ---- Legends: the Illini game-day bar. A wraparound bar, booths, Big Ten flags on the ceiling, Illini greats on the walls
const BIG_TEN = [['#ff5f05', '#13294b'], ['#ffcb05', '#00274c'], ['#bb0000', '#666666'], ['#041e42', '#ffffff'], ['#c5050c', '#ffffff'], ['#000000', '#ffcd00'], ['#7a0019', '#ffcc33'],
  ['#e41c38', '#fdf2d9'], ['#4e2a84', '#ffffff'], ['#000000', '#cfb991'], ['#990000', '#eeedeb'], ['#18453b', '#ffffff'], ['#e03a3e', '#ffd520'], ['#cc0033', '#000000'], ['#2d68c4', '#f2a900'], ['#990000', '#ffc72c'], ['#154733', '#fee123'], ['#4b2e83', '#b7a57a']];
function legends(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  // the wraparound bar: an island with stools on three sides, bartenders inside, a bottle gantry with TVs on top
  const bw = Math.min(3.2, W * 0.36), cx = x1 - 1.4 - bw / 2, zf = Math.max(4.2, D * 0.32), zb = z1 - 1.6, cz = (zf + zb) / 2;
  const bar = { body: 'wood', bodyColor: '#3b2416', top: 'wood', topColor: '#6b4a2f', h: 1.08, d: 0.62, register: false };
  ik.counter(cx, zf, bw + 0.62, Math.PI, bar);
  ik.counter(cx - bw / 2, (zf + zb) / 2 + 0.3, zb - zf - 0.6, -Math.PI / 2, bar);
  ik.counter(cx + bw / 2, (zf + zb) / 2 + 0.3, zb - zf - 0.6, Math.PI / 2, bar);
  ik.tube('chrome', [cx - bw / 2 - 0.4, 0.2, zf - 0.4], [cx + bw / 2 + 0.4, 0.2, zf - 0.4], 0.022, 8, { color: '#c9a04a' });
  for (let x = cx - bw / 2; x <= cx + bw / 2 + 0.01; x += 0.7) ik.stool(x, zf - 0.68, { color: '#13294b', h: 0.78 });
  for (let z = zf + 0.7; z < zb - 0.3; z += 0.75) { ik.stool(cx - bw / 2 - 0.68, z, { color: '#13294b', h: 0.78 }); if (cx + bw / 2 + 0.68 < x1 - 0.4) ik.stool(cx + bw / 2 + 0.68, z, { color: '#13294b', h: 0.78 }); }
  // the gantry: a dark core, backlit bottle shelves on both faces, TVs on top
  const g0 = zf + 1.3, g1 = zb - 0.5;
  ik.box('wood', cx - 0.25, 0, g0, cx + 0.25, 2.25, g1, { color: '#2b1b12', collide: true });
  for (const s of [-1, 1]) {
    ik.box('glow', cx + s * 0.25, 1.12, g0 + 0.1, cx + s * 0.262, 2.02, g1 - 0.1, { color: G('#ffb46a', 1.25) });
    for (let k = 0; k < 2; k++) {
      const y = 1.12 + k * 0.45;
      ik.box('wood', cx + s * 0.26, y - 0.03, g0 + 0.05, cx + s * 0.52, y, g1 - 0.05, { color: '#3b2416' });
      for (let z = g0 + 0.18; z < g1 - 0.15; z += 0.11 + r() * 0.05) { const c = ['#6a3d12', '#2f6b34', '#b9d6dc', '#7a1c12', '#c9a04a', '#3a2a1a'][Math.floor(r() * 6)], hb = 0.18 + r() * 0.08; ik.cyl('plastic', cx + s * 0.4, y, z, 0.034, 0.034, hb, { color: c, seg: 8 }); ik.cyl('plastic', cx + s * 0.4, y + hb, z, 0.011, 0.034, 0.04, { color: c, seg: 8 }); ik.cyl('plastic', cx + s * 0.4, y + hb + 0.04, z, 0.011, 0.011, 0.06, { color: c, seg: 6 }); }
    }
  }
  for (const s of [-1, 1]) tv(ik, cx + s * 0.27, 2.75, (g0 + g1) / 2, s * Math.PI / 2, 1.1, 'scores', s + 2);
  tv(ik, cx, 2.75, g0 - 0.04, Math.PI, 1.1, 'scores', 5);
  taps(ik, cx - 0.3, 1.08, zf + 0.25, 6, r);
  ik.npc(cx - 0.6, zf + 0.75, { ry: Math.PI, pose: 'serve', name: 'Bartender', look: STAFF(0, 1), say: ['Game\'s on all twelve screens. Pick a seat.', 'Chips are free. Burgers are the best on campus.', 'Fish sandwich is Fridays and Saturdays only.', 'Big Ten flag for every school up there. Count \'em.'] });
  ik.npc(cx + 0.6, zb - 1.0, { ry: Math.PI / 2, pose: 'serve', look: STAFF(1, 1) });
  for (let x = cx - bw / 2; x <= cx + bw / 2 + 0.01; x += 1.4) if (r() < 0.8) { ik.npc(x, zf - 0.68, { ry: Math.PI, pose: 'sit' }); pint(ik, x + 0.1, 1.08, zf - 0.22); }
  for (let z = zf + 0.7; z < zb - 0.3; z += 1.5) if (r() < 0.7) ik.npc(cx - bw / 2 - 0.68, z, { ry: -Math.PI / 2, pose: 'sit' });
  // booths along the other wall, high-tops between
  for (let z = 2.0; z < z1 - 1.8; z += 1.95) {
    const x = x0 + 0.6;
    ik.table(x, z, 0.8, 0.95, { top: 'wood', topColor: '#6b4a2f', leg: 'metal', legColor: '#1c1c1f' });
    ik.booth(x, z - 0.75, 1.0, 0, { color: '#13294b', frame: 'wood', frameColor: '#3b2416' }); ik.booth(x, z + 0.75, 1.0, Math.PI, { color: '#13294b', frame: 'wood', frameColor: '#3b2416' });
    if (r() < 0.75) { ik.npc(x, z - 0.72, { ry: 0, pose: 'sit' }); burgerPlate(ik, x + 0.12, 0.74, z - 0.18, r); pint(ik, x - 0.25, 0.74, z - 0.05); }
    ik.cyl('plastic', x, 0.74, z + 0.15, 0.1, 0.08, 0.06, { color: '#c8102e', seg: 12 }); ik.cyl('matte', x, 0.78, z + 0.15, 0.085, 0.085, 0.025, { color: '#e3c27a', seg: 12 });
  }
  const hx = (x0 + 1.4 + cx - bw / 2 - 0.9) / 2;
  if (cx - bw / 2 - 0.9 - (x0 + 1.4) > 1.0) for (let z = 2.6; z < z1 - 2.0; z += 2.3) { ik.roundTable(hx, z, 0.4, { h: 1.05, top: 'wood', topColor: '#4a2f1e', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(hx - 0.55, z, { h: 0.78, color: '#13294b' }); ik.stool(hx + 0.55, z, { h: 0.78, color: '#13294b' }); if (r() < 0.6) { ik.npc(hx - 0.55, z, { ry: Math.PI / 2, pose: 'stand' }); pint(ik, hx, 1.05, z); } }
  // Big Ten flags hung from the ceiling, two rows down the room
  BIG_TEN.slice(0, Math.min(BIG_TEN.length, Math.floor((D - 1.5) / 0.8) * 2)).forEach(([a, b], i) => {
    const z = 1.2 + Math.floor(i / 2) * 0.8, x = (i % 2 ? x0 + W * 0.28 : x0 + W * 0.68);
    if (z > z1 - 0.6) return;
    ik.tube('metal', [x - 0.5, H - 0.32, z], [x + 0.5, H - 0.32, z], 0.012, 6, { color: '#2b2d30' });
    ik.tube('metal', [x, H, z], [x, H - 0.3, z], 0.006, 4, { color: '#2b2d30' });
    ik.box('paint', x - 0.45, H - 0.62, z - 0.006, x + 0.45, H - 0.32, z + 0.006, { color: a });
    ik.box('paint', x - 0.45, H - 0.92, z - 0.006, x + 0.45, H - 0.62, z + 0.006, { color: b });
  });
  // Illini greats along the booth wall, a jersey in a case on the back wall
  const greats = [['RED GRANGE', '77', 1], ['DICK BUTKUS', '50', 0], ['RED KERR', '', 1], ['DIKE EDDLEMAN', '', 0], ['JIM GRABOWSKI', '', 1], ['RAY NITSCHKE', '', 0], ['LOU BOUDREAU', '', 1]];
  for (let i = 0; i < greats.length; i++) { const z = 1.6 + i * 1.95 * 0.5 + 0.5; if (z > z1 - 1.2) break; portrait(ik, x0 + 0.03, 2.25, z, Math.PI / 2, ...greats[i], 300 + i); }
  const jx = x0 + W * 0.25;
  ik.box('wood', jx - 0.6, 1.05, z1 - 0.4, jx + 0.6, 1.15, z1 - 0.06, { color: '#2b1b12' });
  pic(ik, jx, 1.85, z1 - 0.1, Math.PI, 1.0, 1.25, { bg: '#13294b', frameC: '#c9a04a', frame: 0.05, draw: (g, Wc, Hc) => {
    g.fillStyle = '#ff5f05'; g.beginPath(); g.moveTo(Wc * 0.3, Hc * 0.14); g.lineTo(Wc * 0.42, Hc * 0.1); g.quadraticCurveTo(Wc * 0.5, Hc * 0.17, Wc * 0.58, Hc * 0.1); g.lineTo(Wc * 0.7, Hc * 0.14); g.lineTo(Wc * 0.9, Hc * 0.3); g.lineTo(Wc * 0.8, Hc * 0.4); g.lineTo(Wc * 0.72, Hc * 0.34); g.lineTo(Wc * 0.72, Hc * 0.8); g.lineTo(Wc * 0.28, Hc * 0.8); g.lineTo(Wc * 0.28, Hc * 0.34); g.lineTo(Wc * 0.2, Hc * 0.4); g.lineTo(Wc * 0.1, Hc * 0.3); g.closePath(); g.fill();
    g.fillStyle = '#13294b'; g.font = `900 ${Hc * 0.26}px Georgia, serif`; g.textAlign = 'center'; g.fillText('77', Wc / 2, Hc * 0.58);
    g.fillStyle = '#c9a04a'; g.font = `700 ${Hc * 0.05}px Georgia, serif`; g.fillText('THE GALLOPING GHOST', Wc / 2, Hc * 0.91);
  } });
  ik.box('glass', jx - 0.56, 1.15, z1 - 0.36, jx + 0.56, 2.55, z1 - 0.34, {});
  // two big screens on the back wall, the pool room and beer garden doors
  tv(ik, x0 + W * 0.62, 2.55, z1 - 0.08, Math.PI, 1.9, 'scores', 7);
  ik.box('matte', x1 - 1.4, 0, z1 - 0.12, x1 - 0.4, 2.2, z1 - 0.09, { color: '#140c08' });
  pic(ik, x1 - 0.9, 2.42, z1 - 0.1, Math.PI, 1.1, 0.24, { frame: 0, bg: '#ff5f05', fg: '#13294b', str: 'POOL ROOM · BEER GARDEN', size: 0.5, weight: 900 });
  neon(ik, 'GO ILLINI', 0, 3.0, 0.08, 0, '#ff7a2a', 1.8, 0.45, { glow: 3.2 });
  ik.light(cx, 2.6, cz, { color: '#ffc27a', k: 4, dist: 8 });
}

// ---- Target (Campustown): small-format, bright and white, red signs, a fridge wall, self-checkout, Illini gear up front
function bigbox(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const RED = '#cc0000';
  for (const [a, b, c, d] of [[x0 + 0.01, 0, x0 + 0.03, z1], [x1 - 0.03, 0, x1 - 0.01, z1]]) ik.box('paint', a, H - 0.75, b, c, H - 0.35, d, { color: RED });
  ik.box('paint', x0, H - 0.75, z1 - 0.08, x1, H - 0.35, z1 - 0.06, { color: RED });
  pic(ik, 0, H - 0.55, z1 - 0.09, Math.PI, Math.min(W - 1, 6), 0.36, { frame: 0, bg: RED, fg: '#ffffff', str: 'GROCERY  ·  GRAB & GO  ·  DRINKS', size: 0.62, weight: 800 });
  // the fridge wall along the back
  for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.82) ik.fridge(x, z1 - 0.45, 0.8, Math.PI);
  // aisles running back from the front zone, endcaps facing the door, red aisle markers overhead
  const az = 4.6, aisles = Math.max(2, Math.floor((W - 1.2) / 2.0)), names = ['SNACKS', 'DORM', 'HEALTH & BEAUTY', 'CLEANING', 'DRINKS', 'PAPER & SCHOOL', 'PET', 'BABY'];
  for (let i = 0; i < aisles; i++) {
    const x = x0 + 1.0 + (W - 2.0) * (i + 0.5) / aisles;
    if (Math.abs(x) < 0.4 && aisles > 2) continue;
    const kind = ['grocery', 'drinks', 'boxes', 'grocery', 'drinks'][i % 5];
    for (let z = az; z < z1 - 2.2; z += 1.9) { ik.shelf(x - 0.24, z + 0.95, 1.9, -Math.PI / 2, { kind, h: 1.7, levels: 5, frame: '#f2f2f0' }); ik.shelf(x + 0.24, z + 0.95, 1.9, Math.PI / 2, { kind: kind === 'drinks' ? 'grocery' : 'drinks', h: 1.7, levels: 5, frame: '#f2f2f0', collide: false }); }
    ik.shelf(x, az - 0.25, 0.9, 0, { kind: 'drinks', h: 1.4, levels: 4, frame: RED, d: 0.4 });
    const tz = az + 0.5;
    ik.tube('metal', [x, H, tz], [x, H - 0.7, tz], 0.008, 4, { color: '#888' });
    pic(ik, x, H - 0.95, tz, Math.PI, 0.95, 0.42, { frame: 0, bg: RED, fg: '#ffffff', lines: [`${i + 1}`, names[i % names.length]], size: 0.36, weight: 800 });
    pic(ik, x, H - 0.95, tz + 0.02, 0, 0.95, 0.42, { frame: 0, bg: RED, fg: '#ffffff', lines: [`${i + 1}`, names[i % names.length]], size: 0.36, weight: 800 });
  }
  // front zone: self checkouts and a staffed lane on one side, Illini gear and dorm basics on the other
  for (let k = 0; k < 3; k++) {
    const x = x1 - 0.7, z = 1.4 + k * 1.0;
    ik.boxC('plastic', x, 0, z, 0.55, 0.95, 0.5, { color: '#f4f4f2', collide: true });
    ik.boxC('plastic', x + 0.05, 0.95, z, 0.3, 0.45, 0.42, { color: '#2b2c30' });
    ik.screen('web', x - 0.12, 1.25, z, 0.32, 0.24, { ry: -Math.PI / 2, title: 'Scan your first item' });
    ik.cyl('metal', x + 0.2, 0.95, z + 0.2, 0.015, 0.015, 0.9, { color: '#888' });
    ik.cyl('glow', x + 0.2, 1.85, z + 0.2, 0.05, 0.05, 0.12, { color: G(RED, 2.6) });
    pic(ik, x + 0.18, 2.0, z + 0.2, -Math.PI / 2, 0.22, 0.22, { frame: 0, bg: RED, fg: '#fff', str: `${k + 1}`, size: 0.8, weight: 900 });
  }
  ik.counter(x1 - 2.6, 2.4, 1.6, Math.PI / 2, { body: 'plastic', bodyColor: '#f4f4f2', top: 'steel' });
  ik.npc(x1 - 1.95, 2.4, { ry: -Math.PI / 2, pose: 'serve', name: 'Team member', look: STAFF(4, 4), say: ['Find everything okay?', 'Dorm stuff and clothes are upstairs.', 'Need a bag? It\'s ten cents.', 'Illini gear\'s right up front.'] });
  // basket stack by the door
  for (let k = 0; k < 6; k++) ik.boxC('plastic', -1.2, k * 0.08, 0.7, 0.45, 0.07, 0.32, { color: RED, skip: 't' });
  // Illini gear table and dorm basics
  const gx = x0 + 1.6;
  ik.roundTable(gx, 2.0, 0.6, { h: 0.8, top: 'wood', topColor: '#d8c8a8', leg: 'metal', legColor: '#ddd' });
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ik.boxC('fabric', gx + Math.cos(a) * 0.35, 0.8, 2.0 + Math.sin(a) * 0.35, 0.28, 0.05 + (k % 3) * 0.03, 0.22, { color: ['#ff5f05', '#13294b', '#f4ead8'][k % 3], ry: a }); }
  pic(ik, gx, 1.55, 2.0, Math.PI, 0.9, 0.3, { frame: 0, bg: '#13294b', fg: '#ff5f05', str: 'ILLINI GEAR', size: 0.6, weight: 900 });
  ik.cyl('metal', gx, 0.8, 2.0, 0.012, 0.012, 0.6, { color: '#aaa' });
  ik.table(gx, 3.6, 1.4, 0.8, { top: 'wood', topColor: '#d8c8a8', h: 0.8 });
  for (let k = 0; k < 6; k++) ik.boxC(k < 3 ? 'glass' : 'fabric', gx - 0.45 + (k % 3) * 0.45, 0.8, 3.6 + (k < 3 ? -0.18 : 0.18), 0.38, k < 3 ? 0.26 : 0.14, 0.3, { color: ['#cfe3ea', '#cfe3ea', '#cfe3ea', '#9cc4e4', '#f4ead8', '#e7a3b6'][k] });
  pic(ik, gx, 1.5, 3.6, Math.PI, 1.0, 0.26, { frame: 0, bg: RED, fg: '#fff', str: 'DORM ESSENTIALS', size: 0.6, weight: 800 });
  // the lift to level 2
  const ex = x0 + 0.03;
  ik.box('steel', ex, 0, z1 - 3.6, ex + 0.05, 2.3, z1 - 2.4, { color: '#b9bdc2' });
  ik.box('matte', ex + 0.05, 0, z1 - 3.0, ex + 0.06, 2.3, z1 - 2.99, { color: '#666' });
  pic(ik, ex, 2.65, z1 - 3.0, Math.PI / 2, 1.5, 0.4, { frame: 0, bg: RED, fg: '#fff', lines: ['LEVEL 2  ↑', 'Clothing · Home · Beauty'], size: 0.36, weight: 800 });
  // shoppers
  ik.npc(0, 6, { pose: 'walk', path: [[x0 + 0.9, 4.0], [x0 + 0.9, z1 - 1.6], [x1 - 0.9, z1 - 1.6], [x1 - 0.9, 4.0]], speed: 0.8 });
  ik.npc(0, 6, { pose: 'walk', path: [[x1 - 0.9, z1 - 1.6], [x0 + 0.9, z1 - 1.6], [x0 + 0.9, 4.0], [x1 - 0.9, 4.0]], speed: 0.7 });
  ik.npc(x1 - 1.2, 1.4, { ry: -Math.PI / 2, pose: 'stand' });
  ik.npc(gx + 0.8, 2.0, { ry: Math.PI / 2, pose: 'stand' });
  ik.npc(x1 - 0.95, z1 - 1.3, { ry: Math.PI, pose: 'serve', look: STAFF(4, 4) });
}

// ---- Raising Cane's (Green & Fourth): bright red and white, a big local mural, disco balls, memorabilia, a short menu
function canes(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const cz = z1 - 2.8, cw = W - 1.2;
  ik.counter(0, cz, cw, 0, { body: 'wood', bodyColor: '#7a5230', top: 'steel', topColor: '#d5d8dc' });
  ik.menuBoard(0, 2.5, z1 - 0.1, Math.min(cw, 4.2), 1.1, 'CHICKEN FINGER MEALS', [['THE BOX COMBO', '4 fingers'], ['3 FINGER COMBO', '3 fingers'], ['THE CANIAC COMBO', '6 fingers'], ['THE SANDWICH COMBO', ''], ['KIDS COMBO', ''], ['LEMONADE', 'squeezed'], ['SWEET TEA', ''], ['EXTRA SAUCE', '']], Math.PI, { bg: '#c8102e', accent: '#ffd200', glow: 1.15 });
  // the kitchen: fryers with hot oil, a toast grill, the heat-lamp pass
  for (let k = 0; k < Math.min(5, Math.floor(cw / 0.7)); k++) {
    const x = -cw / 2 + 0.5 + k * 0.7;
    ik.boxC('steel', x, 0, z1 - 0.55, 0.6, 0.92, 0.7, { color: '#b9bdc2', collide: true });
    ik.boxC('glow', x, 0.92, z1 - 0.6, 0.5, 0.01, 0.45, { color: G('#e08a2a', 0.9) });
  }
  ik.box('glow', -cw / 2 + 0.2, 1.62, cz + 0.05, cw / 2 - 0.2, 1.64, cz + 0.4, { color: G('#ff9a4a', 1.6) });
  for (let k = 0; k < 4; k++) fingersBox(ik, -cw / 2 + 0.6 + k * 0.5, 1.05, cz + 0.15, r);
  staff(ik, -cw / 4, cz + 0.75, Math.PI, 'Crew', ['Welcome to Cane\'s! What can I get you?', 'Box combo? Extra sauce is fifty cents.', 'Rooftop\'s open if it\'s nice out.'], 4, 1);
  staff(ik, cw / 4, z1 - 1.4, Math.PI, null, null, 2, 1);
  ik.npc(-cw / 4, cz - 0.9, { ry: 0, pose: 'stand' }); ik.npc(-cw / 4 - 0.15, cz - 1.75, { ry: 0.2, pose: 'stand' }); if (r() < 0.6) ik.npc(-cw / 4 + 0.1, cz - 2.6, { ry: -0.1, pose: 'stand' });
  // the mural down the long wall: the town in Illini colours, the Alma Mater, a yellow lab
  const ml = Math.max(3, cz - 2.5), mz = 1.2 + ml / 2;
  pic(ik, x0 + 0.03, 2.3, mz, Math.PI / 2, ml, 1.85, { frame: 0, px: 384, bg: '#f4ead8', draw: (g, Wc, Hc) => {
    g.fillStyle = '#13294b'; g.beginPath(); g.moveTo(0, Hc); g.lineTo(Wc * 0.55, 0); g.lineTo(Wc * 0.75, 0); g.lineTo(Wc * 0.2, Hc); g.fill();
    g.fillStyle = '#ff5f05'; g.beginPath(); g.moveTo(Wc * 0.25, Hc); g.lineTo(Wc * 0.78, 0); g.lineTo(Wc * 0.86, 0); g.lineTo(Wc * 0.33, Hc); g.fill();
    g.fillStyle = '#c8102e'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(Wc * (0.03 + i * 0.07), Hc * 0.08, Hc * 0.025, 0, 7); g.fill(); }
    g.font = `900 ${Hc * 0.34}px "Arial Black", Impact, sans-serif`; g.textAlign = 'left'; g.lineWidth = Hc * 0.03; g.strokeStyle = '#ff5f05'; g.fillStyle = '#f4ead8';
    g.strokeText('CHAMPAIGN', Wc * 0.04, Hc * 0.55); g.fillText('CHAMPAIGN', Wc * 0.04, Hc * 0.55);
    g.fillStyle = '#13294b'; g.font = `800 ${Hc * 0.09}px "Arial Black", sans-serif`; g.fillText('GREEN ST  ·  EST. 2023', Wc * 0.05, Hc * 0.72);
    // the Alma Mater
    const ax = Wc * 0.82, ay = Hc * 0.92; g.fillStyle = '#2f3b2a';
    g.fillRect(ax - Hc * 0.2, ay - Hc * 0.08, Hc * 0.4, Hc * 0.08); g.fillRect(ax - Hc * 0.06, ay - Hc * 0.42, Hc * 0.12, Hc * 0.34);
    g.beginPath(); g.arc(ax, ay - Hc * 0.48, Hc * 0.06, 0, 7); g.fill(); g.fillRect(ax - Hc * 0.24, ay - Hc * 0.42, Hc * 0.48, Hc * 0.04);
    // a sitting yellow lab
    const dx = Wc * 0.63, dy = Hc * 0.92; g.fillStyle = '#e3b264';
    g.beginPath(); g.ellipse(dx, dy - Hc * 0.14, Hc * 0.12, Hc * 0.15, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(dx + Hc * 0.07, dy - Hc * 0.34, Hc * 0.08, Hc * 0.07, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(dx + Hc * 0.14, dy - Hc * 0.32, Hc * 0.05, Hc * 0.035, 0, 0, 7); g.fill();
    g.fillStyle = '#b8863f'; g.beginPath(); g.ellipse(dx + Hc * 0.03, dy - Hc * 0.31, Hc * 0.03, Hc * 0.06, 0.3, 0, 7); g.fill();
    g.fillStyle = '#1c1c1f'; g.beginPath(); g.arc(dx + Hc * 0.18, dy - Hc * 0.33, Hc * 0.012, 0, 7); g.fill(); g.beginPath(); g.arc(dx + Hc * 0.09, dy - Hc * 0.36, Hc * 0.01, 0, 7); g.fill();
    g.fillStyle = '#c8102e'; g.fillRect(dx - Hc * 0.02, dy - Hc * 0.27, Hc * 0.12, Hc * 0.02);
  } });
  // memorabilia on the other wall: framed jerseys, old photos, a pennant; booths below
  for (let i = 0, z = 1.8; z < cz - 1.4; z += 1.25, i++) {
    if (i % 2 === 0) pic(ik, x1 - 0.03, 2.35, z, -Math.PI / 2, 0.75, 0.9, { bg: '#1c1c1f', frameC: '#c9a04a', draw: (g, Wc, Hc) => { g.fillStyle = i % 4 ? '#13294b' : '#ff5f05'; g.fillRect(Wc * 0.25, Hc * 0.18, Wc * 0.5, Hc * 0.64); g.fillRect(Wc * 0.1, Hc * 0.18, Wc * 0.8, Hc * 0.18); g.fillStyle = i % 4 ? '#ff5f05' : '#13294b'; g.font = `900 ${Hc * 0.26}px Georgia, serif`; g.textAlign = 'center'; g.fillText(`${[1, 11, 23, 4, 32, 10][i % 6]}`, Wc / 2, Hc * 0.64); g.fillStyle = '#f4ead8'; g.font = `italic 600 ${Hc * 0.06}px Georgia, serif`; g.fillText('signed', Wc / 2, Hc * 0.92); } });
    else pic(ik, x1 - 0.03, 2.4, z, -Math.PI / 2, 0.7, 0.5, { bg: '#b9a27e', frameC: '#2b1b12', draw: (g, Wc, Hc) => { g.fillStyle = 'rgba(60,40,20,0.6)'; g.fillRect(0, Hc * 0.7, Wc, Hc * 0.3); g.beginPath(); g.moveTo(Wc * 0.2, Hc * 0.7); g.lineTo(Wc * 0.35, Hc * 0.25); g.lineTo(Wc * 0.65, Hc * 0.25); g.lineTo(Wc * 0.8, Hc * 0.7); g.fill(); } });
    const bxx = x1 - 0.55;
    ik.table(bxx, z, 0.7, 0.9, { top: 'wood', topColor: '#d8c2a0', leg: 'metal', legColor: '#1c1c1f' });
    ik.booth(bxx, z - 0.72, 0.9, 0, { color: '#c8102e', frame: 'wood', frameColor: '#7a5230' }); ik.booth(bxx, z + 0.72, 0.9, Math.PI, { color: '#c8102e', frame: 'wood', frameColor: '#7a5230' });
    if (r() < 0.75) { ik.npc(bxx, z - 0.7, { ry: 0, pose: 'sit' }); fingersBox(ik, bxx, 0.74, z - 0.15, r); drinkCup(ik, bxx + 0.22, 0.74, z + 0.1); }
  }
  pic(ik, x1 - 0.03, 3.3, (1.8 + cz) / 2, -Math.PI / 2, 2.0, 0.45, { frame: 0, bg: null, draw: (g, Wc, Hc) => { g.fillStyle = '#ff5f05'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Wc, Hc / 2); g.lineTo(0, Hc); g.fill(); g.fillStyle = '#13294b'; g.font = `900 ${Hc * 0.5}px Georgia, serif`; g.textAlign = 'left'; g.fillText('ILLINOIS', Wc * 0.08, Hc * 0.68); } });
  // high-tops in the middle under two disco balls
  for (let z = 2.2; z < cz - 1.6; z += 1.9) { const x = x0 + 1.4; ik.roundTable(x, z, 0.38, { h: 1.02, top: 'wood', topColor: '#d8c2a0', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(x - 0.55, z, { h: 0.76, color: '#c8102e' }); ik.stool(x + 0.55, z, { h: 0.76, color: '#c8102e' }); if (r() < 0.65) { ik.npc(x - 0.55, z, { ry: Math.PI / 2, pose: 'sit' }); fingersBox(ik, x - 0.05, 1.02, z, r); drinkCup(ik, x + 0.2, 1.02, z + 0.12, '#ffd200'); } }
  for (const [x, z] of [[-0.6, D * 0.3], [0.8, D * 0.55]]) {
    ik.tube('metal', [x, H, z], [x, H - 0.5, z], 0.006, 4, { color: '#888' });
    ik.geo('chrome', new THREE.IcosahedronGeometry(0.22, 2), x, H - 0.72, z, { color: '#e8e8ee' });
  }
  ik.light(-0.6, H - 1.2, D * 0.3, { color: '#ffd6e6', k: 2.5, dist: 6 });
  neon(ik, 'CHICKEN FINGERS', 0, H - 0.65, 0.08, 0, '#ffd200', 2.6, 0.42, { glow: 3.2, font: '"Arial Black", sans-serif' });
  pic(ik, x0 + 0.03, 2.4, cz - 0.6, Math.PI / 2, 1.0, 0.26, { frame: 0, bg: '#c8102e', fg: '#fff', str: 'ROOFTOP SEATING  ↑', size: 0.55, weight: 900 });
  ik.bin(x0 + 0.4, cz - 1.4, { color: '#c8102e' });
}

// ---- Insomnia Cookies: deep blue, a warm glass case of cookies, ovens going, late-night window seats
function cookies(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const cz = z1 - 2.4, cw = Math.min(W - 1.4, 4.6), cx = 0;
  ik.counter(cx, cz, cw, 0, { body: 'wood', bodyColor: '#b48a5a', top: 'marble', topColor: '#f1efe9' });
  // the warm case: glass, glowing base, two trays of cookies
  const c0 = cx - cw / 2 + 0.1, c1 = c0 + Math.min(2.0, cw * 0.5);
  ik.box('glass', c0, 1.05, cz - 0.32, c1, 1.55, cz + 0.22, {});
  ik.box('glow', c0 + 0.03, 1.055, cz - 0.28, c1 - 0.03, 1.06, cz + 0.18, { color: G('#ffcf8a', 1.4) });
  ik.box('glass', c0 + 0.02, 1.29, cz - 0.3, c1 - 0.02, 1.3, cz + 0.2, {});
  for (const y of [1.065, 1.305]) for (let x = c0 + 0.12; x < c1 - 0.08; x += 0.15) for (const dz of [-0.14, 0.06]) ik.cyl('matte', x, y, cz + dz, 0.055, 0.06, 0.022, { color: ['#c58a4a', '#8a4b26', '#e8c48a', '#5a3320', '#d9a86a'][Math.floor(r() * 5)], seg: 12 });
  for (let k = 0; k < 4; k++) { ik.boxC('plastic', c1 + 0.35, 1.05 + k * 0.07, cz, 0.3, 0.065, 0.3, { color: '#f4f4f2' }); ik.boxC('plastic', c1 + 0.35, 1.08 + k * 0.07, cz, 0.302, 0.015, 0.302, { color: '#2d4fa0' }); }
  // ovens and a cooling rack behind
  for (let k = 0; k < 2; k++) for (const ox of [-0.8, 0.8]) {
    if (Math.abs(ox) + 0.7 > cw / 2 + 0.6) continue;
    ik.boxC('steel', ox, 0.75 + k * 0.62, z1 - 0.5, 1.2, 0.55, 0.8, { color: '#a7acb1', collide: k === 0 });
    ik.box('glow', ox - 0.4, 0.88 + k * 0.62, z1 - 0.91, ox + 0.4, 1.12 + k * 0.62, z1 - 0.9, { color: G('#ff8a3a', 2.2) });
  }
  ik.box('steel', -1.5, 0, z1 - 0.9, 1.5, 0.75, z1 - 0.1, { color: '#8d9298', collide: true });
  const rx = Math.min(x1 - 0.5, cw / 2 + 0.3);
  for (let k = 0; k < 8; k++) ik.boxC('steel', rx, 0.2 + k * 0.22, z1 - 1.2, 0.45, 0.015, 0.65, { color: '#c8ccd0' });
  for (const [ax, az] of [[-0.22, -0.32], [0.22, -0.32], [-0.22, 0.32], [0.22, 0.32]]) ik.cyl('steel', rx + ax, 0, z1 - 1.2 + az, 0.012, 0.012, 1.9, { color: '#c8ccd0' });
  ik.menuBoard(cx, H - 1.45, z1 - 0.1, Math.min(cw, 3.4), 1.05, 'WARM COOKIES', [['Classic cookie', '2.50'], ['Deluxe cookie', '3.75'], ['Brownie', '3.50'], ['Cookie sandwich', '5.95'], ['Cookie cake', '25.00'], ['Milk, by the pint', '2.75'], ['Six-pack', '14.00'], ['Delivery', 'till 3 am']], Math.PI, { bg: '#13204a', accent: '#ffd27a', glow: 1.1 });
  staff(ik, cx + 0.6, cz + 0.75, Math.PI, 'Baker', ['They\'re still warm. Seriously, touch the box.', 'We\'re open till three. Every night.', 'Milk\'s by the pint. Trust me on this.'], 1, 1);
  staff(ik, -0.8, z1 - 1.5, Math.PI, null, null, 1, 1);
  // a crescent-moon neon and lettering on the long wall
  ik.text('', x0 + 0.05, 2.3, D * 0.45, { w: 1.2, h: 1.2, ry: Math.PI / 2, bg: null, glow: 3.2, draw: (g, Wc, Hc) => { g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(Wc * 0.5, Hc * 0.5, Wc * 0.38, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(Wc * 0.68, Hc * 0.4, Wc * 0.32, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#8a4b26'; for (const [a, b] of [[0.3, 0.55], [0.38, 0.72], [0.25, 0.4]]) { g.beginPath(); g.arc(Wc * a, Hc * b, Wc * 0.03, 0, 7); g.fill(); } } });
  neon(ik, 'warm cookies, late', x0 + 0.05, 1.55, D * 0.45, Math.PI / 2, '#9cc4ff', 2.0, 0.34, { glow: 3, font: '"Brush Script MT", "Segoe Script", cursive' });
  // window counters with stools either side of the door; two small tables
  for (const [a, b] of [[x0 + 0.25, -0.9], [0.9, x1 - 0.25]]) {
    if (b - a < 0.8) continue;
    ik.box('wood', a, 1.02, 0.12, b, 1.06, 0.5, { color: '#b48a5a', collide: [0, 1.06] });
    for (let x = a + 0.35; x < b - 0.2; x += 0.65) { ik.stool(x, 0.85, { h: 0.76, color: '#13204a' }); if (r() < 0.45) { ik.npc(x, 0.85, { ry: Math.PI, pose: 'sit' }); ik.boxC('plastic', x, 1.06, 0.35, 0.28, 0.06, 0.28, { color: '#f4f4f2' }); } }
  }
  for (let z = 2.4; z < cz - 1.3; z += 1.8) for (const x of [x0 + 1.0, x1 - 1.0]) {
    ik.roundTable(x, z, 0.36, { top: 'wood', topColor: '#d8c2a0', leg: 'metal', legColor: '#1c1c1f' });
    ik.chair(x, z - 0.55, 0, { color: '#13204a', mat: 'plastic' }); ik.chair(x, z + 0.55, Math.PI, { color: '#13204a', mat: 'plastic' });
    if (r() < 0.6) { ik.npc(x, z - 0.55, { ry: 0, pose: 'sit' }); for (let k = 0; k < 3; k++) ik.cyl('matte', x - 0.1 + k * 0.1, 0.74, z + (k % 2) * 0.08, 0.05, 0.055, 0.02, { color: ['#c58a4a', '#8a4b26', '#e8c48a'][k], seg: 10 }); ik.cyl('matte', x + 0.18, 0.74, z - 0.12, 0.04, 0.035, 0.13, { color: '#f4f4f2', seg: 10 }); }
  }
  ik.fridge(x1 - 0.5, cz - 0.6, 0.8, -Math.PI / 2);
  ik.npc(-0.4, cz - 0.9, { ry: 0, pose: 'stand' });
}

// ---- Chipotle: one long serving line behind glass, plywood and steel, a black-and-white menu
function line(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const lx = x1 - 1.85, za = 2.4, zb = Math.max(za + 3, z1 - (W < 6 ? 4.6 : 2.2)), zc = (za + zb) / 2, len = zb - za;
  for (const [a, b] of [[x0, x0 + 0.03], [x1 - 0.03, x1]]) { ik.box('matte', a, 0.95, 0.3, b, H - 0.6, z1 - 0.1, { color: '#d9bb8f' }); for (let z = 1.5; z < z1 - 0.2; z += 1.22) ik.box('matte', a - 0.002, 0.95, z, b + 0.002, H - 0.6, z + 0.012, { color: '#a88a62' }); }
  ik.counter(lx, zc, len, Math.PI / 2, { body: 'wood', bodyColor: '#d2b48a', top: 'steel', topColor: '#c8ccd0', d: 0.85, register: false });
  const pans = ['#f4f1ea', '#e9e2c9', '#5a3320', '#2b1e18', '#c98a45', '#7a4a2c', '#d9b04a', '#c0392b', '#3c8d3a', '#f2d16b', '#e8e0b8', '#7fb04a', '#f4f1ea'];
  let k = 0;
  for (let z = za + 0.25; z < zb - 0.2; z += 0.34, k++) for (const dx of [-0.16, 0.16]) ik.boxC('matte', lx + dx, 1.02, z, 0.28, 0.035, 0.3, { color: pans[(k * 2 + (dx > 0)) % pans.length] });
  ik.box('glass', lx - 0.44, 1.1, za, lx - 0.42, 1.5, zb, {});
  ik.box('glass', lx - 0.44, 1.5, za, lx + 0.05, 1.52, zb, {});
  ik.box('steel', x1 - 0.7, 0, za - 0.2, x1 - 0.05, 0.95, zb, { color: '#a7acb1', collide: true });
  ik.box('matte', x1 - 0.68, 0.95, za, x1 - 0.08, 0.98, za + 1.2, { color: '#1c1c1f' });
  ik.boxC('steel', x1 - 0.38, 0.95, za + 1.7, 0.45, 0.25, 0.45, { color: '#cfd3d6' });
  ik.box('glow', x1 - 0.66, 0.99, za + 0.05, x1 - 0.1, 1.0, za + 1.15, { color: G('#ff6a2a', 0.5) });
  ik.menuBoard(x1 - 0.04, 2.55, zc, Math.min(3.2, len), 1.0, 'MENU', [['Burrito', '10.75'], ['Burrito bowl', '10.75'], ['Tacos', '9.95'], ['Salad', '10.75'], ['Quesadilla', '11.25'], ['Chips & guac', '5.25']], -Math.PI / 2, { bg: '#151515', accent: '#f4ead8', glow: 1.0 });
  const lines = [['Bowl or burrito?', 'White rice or brown?', 'Black or pinto?'], ['Which protein?', 'Mild, medium or hot salsa?'], ['Guac is extra, that okay?', 'Chips with that?']];
  for (let i = 0; i < 3; i++) staff(ik, x1 - 1.05, za + 0.6 + i * (len - 1.0) / 2, -Math.PI / 2, i === 0 ? 'Line crew' : null, i === 0 ? lines.flat() : null, 1, 1);
  for (let i = 0; i < 4; i++) if (i < 2 || r() < 0.6) ik.npc(lx - 0.95, za + 0.4 + i * 0.85, { ry: Math.PI / 2 - 0.1, pose: 'stand' });
  // a ledge with stools down the other wall, tables at the back
  ik.box('wood', x0, 1.0, 1.6, x0 + 0.38, 1.05, zb, { color: '#d2b48a', collide: [0, 1.05] });
  for (let z = 2.0; z < zb - 0.2; z += 0.7) { ik.stool(x0 + 0.62, z, { h: 0.74, color: '#7a7f86', mat: 'metal' }); if (r() < 0.4) { ik.npc(x0 + 0.62, z, { ry: -Math.PI / 2, pose: 'sit' }); ik.geo('chrome', new THREE.CylinderGeometry(0.042, 0.042, 0.19, 10), x0 + 0.2, 1.1, z, { rx: Math.PI / 2, color: '#d8d8dc' }); } }
  for (let z = zb + 1.2; z < z1 - 0.6; z += 1.7) for (let x = x0 + 1.0; x < x1 - 0.6; x += 2.0) {
    ik.table(x, z, 1.0, 0.75, { top: 'wood', topColor: '#d2b48a', leg: 'metal', legColor: '#4a4f57' });
    ik.chair(x, z - 0.55, 0, { mat: 'metal', color: '#9aa0a6' }); ik.chair(x, z + 0.55, Math.PI, { mat: 'metal', color: '#9aa0a6' });
    if (r() < 0.6) { ik.npc(x, z - 0.55, { ry: 0, pose: 'sit' }); ik.geo('chrome', new THREE.CylinderGeometry(0.042, 0.042, 0.19, 10), x - 0.1, 0.78, z - 0.12, { rz: Math.PI / 2, color: '#d8d8dc' }); ik.boxC('matte', x + 0.2, 0.74, z, 0.14, 0.05, 0.1, { color: '#b89466' }); drinkCup(ik, x + 0.32, 0.74, z + 0.15, '#f4f1ea'); }
  }
}

// ---- Cocomero (Wright St): white and chartreuse, a wall of self-serve yogurt, a long toppings bar, pay by weight
function froyo(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const LIME = '#9cc63b', FL = [['TARO', '#a98ad6'], ['TART', '#f6f4ee'], ['VANILLA', '#f3e3b8'], ['STRAWBERRY', '#f29bb0'], ['MANGO', '#f6c343'], ['CHOCOLATE', '#6b4226'], ['CAKE BATTER', '#f4dca0'], ['GREEN TEA', '#a8c97f']];
  const n = Math.min(FL.length, Math.floor((W - 1.2) / 0.62)), w0 = -n * 0.31;
  for (let i = 0; i < n; i++) {
    const x = w0 + 0.31 + i * 0.62, [nm, c] = FL[i];
    ik.box('steel', x - 0.28, 0.95, z1 - 0.42, x + 0.28, 1.75, z1 - 0.06, { color: '#d5d8dc', collide: [0, 1.75] });
    ik.box('steel', x - 0.26, 0.86, z1 - 0.5, x + 0.26, 0.88, z1 - 0.2, { color: '#9aa0a6' });
    for (const dx of [-0.14, 0, 0.14]) { ik.boxC('chrome', x + dx, 1.12, z1 - 0.47, 0.035, 0.12, 0.06, { color: '#c8ccd0' }); ik.boxC('plastic', x + dx, 1.28, z1 - 0.5, 0.03, 0.14, 0.03, { color: dx ? '#1c1c1f' : c }); }
    pic(ik, x, 1.95, z1 - 0.08, Math.PI, 0.56, 0.24, { frame: 0, bg: c, fg: ['#6b4226', '#a98ad6'].includes(c) ? '#fff' : '#2b2d30', str: nm, size: 0.42, weight: 900 });
  }
  pic(ik, 0, 2.45, z1 - 0.08, Math.PI, Math.min(W - 1, 4.4), 0.42, { frame: 0, bg: LIME, fg: '#ffffff', str: 'PULL YOUR OWN', size: 0.6, weight: 900 });
  // the toppings bar
  const tz = z1 - 2.5, tw = Math.min(W - 2.6, 4.4), tx = x0 + 0.9 + tw / 2;
  ik.counter(tx, tz, tw, 0, { body: 'plastic', bodyColor: LIME, top: 'steel', topColor: '#e3e5e7', register: false });
  const tops = ['#f6c343', '#f2e08a', '#e23b4a', '#6cbf4a', '#2b3d8a', '#f4f1ea', '#d9b98a', '#ff7aa8', '#7a4a2c', '#ff9a2a', '#b6e0f2', '#f4dca0'];
  for (let i = 0, x = tx - tw / 2 + 0.2; x < tx + tw / 2 - 0.15; x += 0.24, i++) for (const dz of [-0.12, 0.14]) ik.boxC('matte', x, 1.02, tz + dz, 0.2, 0.035, 0.2, { color: tops[(i * 2 + (dz > 0)) % tops.length] });
  ik.box('glass', tx - tw / 2, 1.42, tz - 0.3, tx + tw / 2, 1.44, tz + 0.3, {});
  // cups at the start
  for (let k = 0; k < 3; k++) ik.cyl('plastic', x1 - 0.5, 0.95 + k * 0.02, z1 - 0.7 - k * 0.18, 0.07, 0.055, 0.35, { color: [LIME, '#ff7aa8', '#f6c343'][k], seg: 12 });
  ik.boxC('wood', x1 - 0.5, 0, z1 - 0.88, 0.5, 0.95, 0.7, { color: '#f4f4f2', collide: true });
  // pay by weight
  ik.counter(x1 - 1.3, 2.6, 1.5, Math.PI / 2, { body: 'plastic', bodyColor: '#f4f4f2', top: 'wood', topColor: '#d8c8a8' });
  ik.boxC('steel', x1 - 1.38, 1.05, 2.2, 0.28, 0.04, 0.28, { color: '#cfd3d6' });
  ik.screen('web', x1 - 1.38, 1.22, 2.36, 0.2, 0.12, { ry: -Math.PI / 2, title: '0.42 lb' });
  staff(ik, x1 - 0.6, 2.6, -Math.PI / 2, 'Cashier', ['Put it on the scale. It\'s by weight.', 'Taro\'s the favourite. Just saying.', 'More seats upstairs, by the windows.'], 2, 1);
  ik.menuBoard(x1 - 0.04, 2.35, 2.6, 2.2, 1.05, 'COCOMERO', [['Frozen yogurt', 'by weight'], ['Bubble tea', 'taro!'], ['Mango waffle', ''], ['Taro pudding', ''], ['Cheesecake bites', ''], ['Fresh fruit + mochi', 'toppings']], -Math.PI / 2, { bg: '#1d1f21', accent: '#c6e86b', glow: 1.1 });
  // a big watermelon slice on the side wall (the name is Italian for watermelon)
  pic(ik, x0 + 0.03, 2.1, D * 0.42, Math.PI / 2, 2.4, 1.3, { frame: 0, bg: null, draw: (g, Wc, Hc) => {
    const cx = Wc / 2, cy = Hc * 0.08, R = Wc * 0.46;
    g.fillStyle = '#2f8a3a'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI); g.fill();
    g.fillStyle = '#f4f1d8'; g.beginPath(); g.arc(cx, cy, R * 0.92, 0, Math.PI); g.fill();
    g.fillStyle = '#ef4a5a'; g.beginPath(); g.arc(cx, cy, R * 0.86, 0, Math.PI); g.fill();
    g.fillStyle = '#1c1c1f'; for (let i = 0; i < 14; i++) { const a = 0.25 + i * 0.19, rr = R * (0.45 + (i % 3) * 0.12); g.beginPath(); g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, Wc * 0.012, Wc * 0.02, a, 0, 7); g.fill(); }
  } });
  // tables by the windows
  for (let z = 1.9; z < tz - 1.6; z += 1.7) for (let x = x0 + 1.0; x < x1 - 2.4; x += 1.9) {
    if (Math.abs(x) < 0.9 && z < 2.6) continue;
    ik.roundTable(x, z, 0.36, { top: 'plastic', topColor: '#fbfbf8', leg: 'metal', legColor: '#d5d8dc' });
    ik.chair(x, z - 0.55, 0, { color: LIME, mat: 'plastic' }); ik.chair(x, z + 0.55, Math.PI, { color: LIME, mat: 'plastic' });
    if (r() < 0.65) { ik.npc(x, z - 0.55, { ry: 0, pose: 'sit' }); const [, c] = FL[Math.floor(r() * FL.length)]; ik.cyl('plastic', x, 0.74, z - 0.1, 0.06, 0.045, 0.08, { color: LIME, seg: 12 }); ik.geo('matte', new THREE.ConeGeometry(0.055, 0.09, 12), x, 0.865, z - 0.1, { color: c }); }
  }
  ik.npc(tx, tz - 0.8, { ry: 0, pose: 'stand' }); ik.npc(-0.4, z1 - 1.2, { ry: Math.PI, pose: 'stand' });
  pic(ik, x0 + 0.03, 2.3, z1 - 1.0, Math.PI / 2, 1.2, 0.28, { frame: 0, bg: LIME, fg: '#fff', str: 'MORE SEATS UPSTAIRS  ↑', size: 0.5, weight: 900 });
}

// ---- Joe's Brewery: a sports bar up front, a lit dance floor with mirrors and a DJ at the back, the red neon
const JOES = { big: 'JOE\'S', small: 'BREWERY', col: '#ff2a3a', floor: '#c8102e',
  bar: ['Half-price burgers tonight. Tuesday, Thursday, Saturday.', 'Beer garden\'s out back. Bags boards are free.', 'Tuesday\'s 8th Grade Dance Night. You\'ll hear Sandstorm. Twice.'],
  dj: ['Requests? It\'s gonna be Sandstorm.', 'Thursday Night Joe\'s, baby.', 'Mr. Brightside in five.'],
  posters: [['TUE', '8th Grade Dance Night', '#ff3ad0'], ['THU', 'Thursday Night Joe\'s', '#c8102e']], garden: true };
const RED_LION = { big: 'RED LION', small: 'CHAMPAIGN · SINCE 1966', col: '#ff3030', floor: '#ff3030',
  bar: ['Wristband if you\'re over 21. No exceptions.', 'This used to be a rock club. REO Speedwagon played Wednesdays.', 'Dance floor\'s through there. Watch the step.'],
  dj: ['Top 40 till close. Don\'t ask for polka.', 'Hands UP, Red Lion!'],
  posters: [['WED', 'Throwback Night', '#ffb347'], ['1970s', 'Cheap Trick · The Ramones', '#ff3030']], garden: false };
function joes(ik, T, o = JOES) {
  const { x0, x1, z1, W, D, H, r } = T;
  const bx = x1 - 1.7, za = 1.6, zb = z1 - 1.4, zc = (za + zb) / 2;
  ik.counter(bx, zc, zb - za, Math.PI / 2, { body: 'wood', bodyColor: '#24160e', top: 'wood', topColor: '#3b2416', h: 1.08, d: 0.7, register: false });
  ik.box('glow', bx - 0.37, 0.12, za, bx - 0.36, 0.16, zb, { color: G('#ff2a3a', 2.4) });
  for (let z = za + 0.4; z < zb - 0.2; z += 0.75) ik.stool(bx - 0.72, z, { color: '#1c1c1f', h: 0.78 });
  backBar(ik, x1, za - 0.1, zb + 0.1, r, '#ff7a6a');
  taps(ik, bx + 0.12, 1.08, za + 1.2, 6, r);
  for (let i = 0; i < 3; i++) tv(ik, x1 - 0.04, 3.05, za + 1.0 + i * (zb - za - 2) / 2, -Math.PI / 2, 1.1, 'scores', 10 + i);
  ik.npc(bx + 0.75, zc, { ry: -Math.PI / 2, pose: 'serve', name: 'Bartender', look: STAFF(5, 1), say: o.bar });
  for (let z = za + 0.4; z < zb - 0.2; z += 1.5) if (r() < 0.75) { ik.npc(bx - 0.72, z, { ry: Math.PI / 2, pose: 'sit' }); pint(ik, bx - 0.18, 1.08, z); }
  // front: high-tops and TVs; back: the dance floor
  const fz = Math.max(4.2, D * 0.42), fx0 = x0 + 0.5, fx1 = bx - 1.3, fz1 = z1 - 1.7;
  for (let z = 1.6; z < fz - 0.8; z += 1.6) for (let x = x0 + 0.9; x < fx1 - 0.3; x += 1.7) { if (Math.abs(x) < 0.8 && z < 2.4) continue; ik.roundTable(x, z, 0.38, { h: 1.05, top: 'wood', topColor: '#3b2416', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(x - 0.55, z, { h: 0.78 }); ik.stool(x + 0.55, z, { h: 0.78 }); if (r() < 0.6) { ik.npc(x - 0.55, z, { ry: Math.PI / 2, pose: 'stand' }); pint(ik, x, 1.05, z); burgerPlate(ik, x + 0.12, 1.05, z + 0.12, r); } }
  tv(ik, x0 + 0.04, 2.6, 2.4, Math.PI / 2, 1.2, 'scores', 14);
  if (fz > 4.6) tv(ik, x0 + 0.04, 2.6, fz - 1.2, Math.PI / 2, 1.2, 'scores', 15);
  ik.railing(fx0, fz - 0.15, fx1 - 1.4, fz - 0.15, 0, { h: 1.0, mat: 'metal', color: '#1c1c1f' });
  const nx = Math.max(4, Math.round((fx1 - fx0) / 0.6)), nz = Math.max(4, Math.round((fz1 - fz) / 0.6)), px = 8;
  const cv = document.createElement('canvas'); cv.width = nx * px; cv.height = nz * px; const g2 = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(fx1 - fx0, fz1 - fz), new THREE.MeshBasicMaterial({ map: tex, color: G('#ffffff', 1.5) }));
  fm.rotation.x = -Math.PI / 2; fm.position.set((fx0 + fx1) / 2, 0.006, (fz + fz1) / 2); fm.name = 'dancefloor'; ik.root.add(fm);
  const hues = [350, 300, 200, 30, 270, 180];
  const paint = (b) => {
    g2.fillStyle = '#05040a'; g2.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const wave = Math.sin(i * 0.9 + j * 0.6 - b * 1.3), on = ((i + j + b) % 3 === 0) || wave > 0.6;
      g2.fillStyle = on ? `hsl(${hues[(b + (i >> 1) + (j >> 1)) % hues.length]}, 95%, ${48 + wave * 12}%)` : `hsl(${hues[b % hues.length]}, 60%, 9%)`;
      g2.fillRect(i * px + 1, j * px + 1, px - 2, px - 2);
    }
    tex.needsUpdate = true;
  };
  let acc = 0, beat = 0; paint(0);
  ik.onUpdate((dt) => { acc += dt; if (acc > 0.47) { acc = 0; paint(++beat); } });
  // mirrors along the wall, the DJ booth, the big red neon
  ik.box('chrome', x0 + 0.02, 0.3, fz + 0.2, x0 + 0.05, 2.6, fz1 - 0.1, { color: '#b8bcc4' });
  const djx = (fx0 + fx1) / 2;
  ik.boxC('matte', djx, 0, z1 - 0.8, 2.0, 1.05, 0.8, { color: '#141213', collide: true });
  ik.box('glow', djx - 0.95, 0.15, z1 - 1.21, djx + 0.95, 0.9, z1 - 1.2, { color: G(o.floor, 0.8) });
  for (const s of [-1, 1]) ik.cyl('matte', djx + s * 0.45, 1.05, z1 - 0.8, 0.16, 0.16, 0.03, { color: '#1c1c1f', seg: 18 });
  ik.boxC('matte', djx, 1.05, z1 - 0.8, 0.35, 0.05, 0.3, { color: '#2b2d30' });
  ik.npc(djx, z1 - 0.3, { ry: Math.PI, pose: 'serve', name: 'DJ', look: { top: 5, style: 1, hairStyle: 3, backpack: false }, say: o.dj });
  neon(ik, o.big, djx, 2.85, z1 - 0.09, Math.PI, o.col, Math.min(3.2, 0.55 * o.big.length + 0.4), 0.8, { glow: 4, font: '"Arial Black", Impact, sans-serif' });
  neon(ik, o.small, djx, 2.25, z1 - 0.09, Math.PI, o.col, Math.min(3, 0.2 * o.small.length + 0.4), 0.32, { glow: 3.4, font: '"Arial Black", sans-serif' });
  for (const [x, z, c] of [[fx0 + 1, fz + 1, '#ff3ad0'], [fx1 - 1, fz1 - 1, '#3ad7ff']]) { ik.geo('glow', new THREE.SphereGeometry(0.09, 10, 6), x, H - 0.4, z, { color: G(c, 3) }); ik.light(x, H - 0.6, z, { color: c, k: 4, dist: 6 }); }
  ik.geo('chrome', new THREE.IcosahedronGeometry(0.25, 2), djx, H - 0.6, (fz + fz1) / 2, { color: '#e8e8ee' });
  for (let k = 0; k < 7; k++) { const x = fx0 + 0.6 + r() * (fx1 - fx0 - 1.2), z = fz + 0.6 + r() * (fz1 - fz - 1.2); ik.npc(x, z, { ry: r() * 6.28, pose: 'stand' }); }
  o.posters.forEach(([t, sub, c], i) => ik.poster(x0 + 0.03, 1.65, 1.2 + i * 0.7, 0.55, 0.75, Math.PI / 2, { title: t, sub, colors: ['#1c1c1f', c, '#ffffff'] }));
  if (o.garden) pic(ik, x0 + 0.03, 2.4, fz - 0.6, Math.PI / 2, 1.2, 0.26, { frame: 0, bg: '#c8102e', fg: '#fff', str: 'BEER GARDEN  →', size: 0.55, weight: 900 });
}

// ---- Kung Fu Tea (Sixth St): red, black and wood; photo menus, shakers and sealers going, booths with board games
function boba(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const cz = z1 - 2.4, cw = Math.min(W - 1.2, 5);
  ik.counter(0, cz, cw, 0, { body: 'wood', bodyColor: '#1c1c1f', top: 'wood', topColor: '#b08a62' });
  ik.box('steel', -cw / 2, 0, z1 - 0.75, cw / 2, 0.95, z1 - 0.1, { color: '#b9bdc2', collide: true });
  for (let k = 0; k < Math.floor(cw / 0.9); k++) {
    const x = -cw / 2 + 0.45 + k * 0.9, kind = k % 4;
    if (kind === 0) { ik.boxC('plastic', x, 0.95, z1 - 0.42, 0.34, 0.42, 0.4, { color: '#f4f4f2' }); ik.cyl('plastic', x, 1.37, z1 - 0.42, 0.11, 0.11, 0.06, { color: '#c8102e', seg: 14 }); }
    else if (kind === 1) { ik.boxC('steel', x, 0.95, z1 - 0.42, 0.4, 0.3, 0.35, { color: '#9aa0a6' }); for (const dx of [-0.1, 0.1]) ik.cyl('glass', x + dx, 1.25, z1 - 0.45, 0.05, 0.05, 0.18, { seg: 10 }); }
    else if (kind === 2) { for (const dx of [-0.15, 0.15]) { ik.cyl('steel', x + dx, 0.95, z1 - 0.42, 0.13, 0.13, 0.48, { color: '#c8ccd0', seg: 16 }); ik.cyl('matte', x + dx, 1.43, z1 - 0.42, 0.135, 0.135, 0.03, { color: '#1c1c1f', seg: 16 }); } }
    else { ik.cyl('steel', x, 0.95, z1 - 0.42, 0.2, 0.18, 0.28, { color: '#9aa0a6', seg: 18 }); ik.cyl('matte', x, 1.2, z1 - 0.42, 0.17, 0.17, 0.02, { color: '#2a1a10', seg: 18 }); }
  }
  for (let k = 0; k < 6; k++) ik.cyl('plastic', -cw / 2 + 0.25 + k * 0.12, 1.05, cz + 0.1, 0.045, 0.04, 0.34, { color: '#f4f1ea', seg: 10 });
  // photo menus over the counter
  const drinks = [['Kung Fu Milk Tea', '#c99a6b'], ['Taro Milk Tea', '#b79ad6'], ['Mango Slush', '#f6b93b'], ['Honey Lemonade', '#f6e07a'], ['Strawberry Milk', '#f29bb0'], ['Wintermelon', '#d9b98a'], ['Passion Fruit QQ', '#f2a33a'], ['Matcha Latte', '#9cc46b'], ['Brown Sugar Pearl', '#8a5a36']];
  for (let b = 0; b < 3; b++) {
    const bw = Math.min(1.5, (cw - 0.4) / 3), x = -bw - 0.1 + b * (bw + 0.1);
    pic(ik, x, H - 1.25, z1 - 0.09, Math.PI, bw, 0.95, { frame: 0.03, frameC: '#1c1c1f', bg: '#c8102e', glow: 1.15, px: 320, draw: (g, Wc, Hc) => {
      for (let i = 0; i < 3; i++) {
        const [nm, c] = drinks[(b * 3 + i) % drinks.length], cx = Wc * (0.18 + i * 0.32), top = Hc * 0.14;
        g.fillStyle = '#fff4ea'; g.beginPath(); g.moveTo(cx - Wc * 0.1, top); g.lineTo(cx + Wc * 0.1, top); g.lineTo(cx + Wc * 0.08, Hc * 0.72); g.lineTo(cx - Wc * 0.08, Hc * 0.72); g.fill();
        g.fillStyle = c; g.fillRect(cx - Wc * 0.095, top + Hc * 0.08, Wc * 0.19, Hc * 0.5);
        g.fillStyle = '#2a1a10'; for (let p = 0; p < 9; p++) { g.beginPath(); g.arc(cx - Wc * 0.07 + (p % 5) * Wc * 0.035, Hc * (0.66 - (p >= 5) * 0.04), Wc * 0.014, 0, 7); g.fill(); }
        g.fillStyle = '#1c1c1f'; g.fillRect(cx + Wc * 0.02, top - Hc * 0.12, Wc * 0.025, Hc * 0.2);
        g.fillStyle = '#ffffff'; g.font = `800 ${Hc * 0.065}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(nm, cx, Hc * 0.82);
        g.fillStyle = '#ffd27a'; g.fillText(`$${(5.25 + ((b * 3 + i) % 4) * 0.5).toFixed(2)}`, cx, Hc * 0.92);
      }
    } });
  }
  pic(ik, x1 - 0.03, 2.3, cz - 0.4, -Math.PI / 2, 1.0, 0.56, { frame: 0.03, frameC: '#111', bg: '#111', glow: 1.3, draw: (g, Wc, Hc) => { g.fillStyle = '#ffd27a'; g.font = `800 ${Hc * 0.14}px system-ui`; g.textAlign = 'center'; g.fillText('NOW SERVING', Wc / 2, Hc * 0.22); g.fillStyle = '#7dffa0'; g.font = `900 ${Hc * 0.3}px system-ui`; g.fillText('214  215  218', Wc / 2, Hc * 0.62); g.fillStyle = '#aaa'; g.font = `600 ${Hc * 0.1}px system-ui`; g.fillText('preparing 219 220 221', Wc / 2, Hc * 0.86); } });
  staff(ik, -cw / 4, cz + 0.75, Math.PI, 'Tea maker', ['Sugar level? We do 0, 30, 50, 70, 100.', 'Number 219! ...219?', 'Pearls just came out, they\'re perfect right now.'], 5, 1);
  staff(ik, cw / 4, z1 - 1.3, Math.PI, null, null, 5, 1);
  ik.npc(-cw / 4, cz - 0.9, { ry: 0, pose: 'stand' }); ik.npc(x1 - 1.0, cz - 0.5, { ry: -Math.PI / 2, pose: 'stand' });
  // wooden booths with board games along the wall, a window bar
  for (let z = 1.9; z < cz - 1.4; z += 1.9) {
    const x = x0 + 0.6;
    ik.table(x, z, 0.75, 0.9, { top: 'wood', topColor: '#b08a62', leg: 'wood', legColor: '#3b2416' });
    ik.booth(x, z - 0.74, 0.95, 0, { mat: 'wood', color: '#8a5a36', frame: 'wood', frameColor: '#3b2416' }); ik.booth(x, z + 0.74, 0.95, Math.PI, { mat: 'wood', color: '#8a5a36', frame: 'wood', frameColor: '#3b2416' });
    if (r() < 0.7) {
      ik.npc(x, z - 0.72, { ry: 0, pose: 'sit' }); ik.npc(x, z + 0.72, { ry: Math.PI, pose: 'sit' });
      flat(ik.text('', x, 0, z, { w: 0.42, h: 0.42, bg: '#e8d9b0', draw: (g, Wc, Hc) => { g.strokeStyle = '#5a3a22'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * Wc / 8, 0); g.lineTo(i * Wc / 8, Hc); g.stroke(); g.beginPath(); g.moveTo(0, i * Hc / 8); g.lineTo(Wc, i * Hc / 8); g.stroke(); } const R = srand(z * 13); for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#1c1c1f' : '#f4f4f2'; g.beginPath(); g.arc((Math.floor(R() * 8) + 0.5) * Wc / 8, (Math.floor(R() * 8) + 0.5) * Hc / 8, Wc / 20, 0, 7); g.fill(); } } }), 0.746);
      for (const dz of [-0.33, 0.33]) { ik.cyl('glass', x + 0.25, 0.74, z + dz * 0.7, 0.045, 0.038, 0.16, { seg: 10 }); ik.cyl('matte', x + 0.25, 0.745, z + dz * 0.7, 0.04, 0.034, 0.12, { color: drinks[Math.floor(r() * drinks.length)][1], seg: 10 }); }
    }
  }
  for (const [a, b] of [[0.9, x1 - 0.25]]) if (b - a > 0.8) { ik.box('wood', a, 1.02, 0.12, b, 1.06, 0.5, { color: '#b08a62', collide: [0, 1.06] }); for (let x = a + 0.35; x < b - 0.2; x += 0.65) { ik.stool(x, 0.85, { h: 0.76, color: '#c8102e' }); if (r() < 0.4) ik.npc(x, 0.85, { ry: Math.PI, pose: 'sit' }); } }
  for (let k = 0; k < 3; k++) for (const dx of [-0.3, 0.3]) ik.pendant(dx + (k - 1) * 0.02, H, cz - 0.4, { shade: '#c8102e', drop: 0.9, r: 0.16, k: 3 });
  // two-tops down the middle, a couch corner by the window, red paper lanterns, the name in big characters on the wall
  const mx = (x0 + 1.4 + x1) / 2 + 0.3;
  for (let z = 2.6; z < cz - 1.4; z += 1.7) {
    ik.table(mx, z, 0.7, 0.7, { top: 'wood', topColor: '#b08a62', leg: 'metal', legColor: '#1c1c1f' });
    ik.chair(mx, z - 0.52, 0, { mat: 'wood', color: '#6b4a2f', leg: 'metal', legColor: '#1c1c1f' }); ik.chair(mx, z + 0.52, Math.PI, { mat: 'wood', color: '#6b4a2f', leg: 'metal', legColor: '#1c1c1f' });
    if (r() < 0.55) { ik.npc(mx, z - 0.52, { ry: 0, pose: r() < 0.5 ? 'type' : 'sit' }); ik.cyl('glass', mx + 0.15, 0.74, z - 0.1, 0.045, 0.038, 0.16, { seg: 10 }); ik.cyl('matte', mx + 0.15, 0.745, z - 0.1, 0.04, 0.034, 0.12, { color: drinks[Math.floor(r() * drinks.length)][1], seg: 10 }); }
  }
  if (W > 5.5) { ik.sofa(x1 - 0.55, 2.4, 1.8, -Math.PI / 2, { color: '#c8102e' }); ik.roundTable(x1 - 1.35, 2.4, 0.3, { h: 0.45, top: 'wood', topColor: '#3b2416' }); if (r() < 0.7) ik.npc(x1 - 0.6, 2.1, { ry: -Math.PI / 2, pose: 'sit' }); }
  for (let z = 2.2; z < cz - 0.8; z += 2.2) {
    const x = mx;
    ik.tube('metal', [x, H, z], [x, H - 0.55, z], 0.005, 4, { color: '#222' });
    ik.geo('matte', new THREE.SphereGeometry(0.22, 14, 10), x, H - 0.82, z, { color: '#d42a2a', scale: [1, 0.85, 1] });
    ik.cyl('matte', x, H - 0.64, z, 0.09, 0.09, 0.05, { color: '#c9a04a', seg: 10 }); ik.cyl('matte', x, H - 1.06, z, 0.09, 0.09, 0.05, { color: '#c9a04a', seg: 10 });
    ik.geo('glow', new THREE.SphereGeometry(0.06, 8, 6), x, H - 0.82, z, { color: G('#ffb070', 2) });
  }
  pic(ik, x1 - 0.03, 2.2, (2 + cz) / 2 + 0.6, -Math.PI / 2, Math.min(3.4, cz - 4), 1.0, { frame: 0, bg: '#c8102e', fg: '#ffffff', str: '功夫茶', size: 0.72, weight: 900, font: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", serif' });
}

// ---- McDonald's (Green & Sixth): grey and wood, order kiosks, digital boards, the late-night rush
function burgers(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const YEL = '#ffbc0d', cz = z1 - 2.6, cw = W - 1.0;
  ik.counter(0, cz, cw, 0, { body: 'plastic', bodyColor: '#4a4f57', top: 'steel', topColor: '#d5d8dc' });
  ik.box('steel', x0 + 0.3, 0, z1 - 0.9, x1 - 0.3, 0.95, z1 - 0.2, { color: '#a7acb1', collide: true });
  ik.box('glow', x0 + 0.5, 0.95, z1 - 0.8, x0 + 1.9, 0.96, z1 - 0.35, { color: G('#e8a23a', 0.8) });
  ik.box('glow', x0 + 0.4, 1.55, z1 - 0.7, x1 - 0.4, 1.58, z1 - 0.4, { color: G('#ff9a4a', 1.3) });
  for (let k = 0; k < 6; k++) ik.boxC('chrome', x1 - 1.6 + k * 0.18, 0.95, z1 - 0.5, 0.12, 0.5, 0.3, { color: '#c8ccd0' });
  const nScr = Math.max(2, Math.min(4, Math.floor(cw / 1.3)));
  for (let i = 0; i < nScr; i++) { const x = -cw / 2 + cw * (i + 0.5) / nScr; ik.boxC('matte', x, H - 1.42, z1 - 0.1, Math.min(1.25, cw / nScr - 0.1) + 0.04, 0.74, 0.04, { color: '#111' }); ik.screen('menu', x, H - 1.05, z1 - 0.13, Math.min(1.25, cw / nScr - 0.1), 0.7, { ry: Math.PI, title: ['BURGERS', 'CHICKEN', 'BREAKFAST', 'McCAFE'][i % 4], seed: i + 3 }); }
  staff(ik, -cw / 4, cz + 0.75, Math.PI, 'Crew', ['Order at the kiosk, it\'s faster.', 'Number on the screen when it\'s ready.', 'Yeah, it\'s always like this after 1 am.'], 5, 1);
  staff(ik, cw / 4, z1 - 1.3, Math.PI, null, null, 5, 1);
  // kiosks by the door, the order-status board
  for (let k = 0; k < 3; k++) { const z = 1.4 + k * 0.9; ik.boxC('plastic', x1 - 0.3, 0, z, 0.14, 1.85, 0.55, { color: '#f4f4f2', collide: true }); ik.boxC('matte', x1 - 0.38, 0.9, z, 0.02, 0.8, 0.46, { color: '#111' }); ik.screen('web', x1 - 0.395, 1.3, z, 0.42, 0.74, { ry: -Math.PI / 2, title: 'Tap to order' }); ik.boxC('plastic', x1 - 0.38, 1.72, z, 0.03, 0.1, 0.5, { color: YEL }); }
  ik.npc(x1 - 0.95, 1.4, { ry: Math.PI / 2, pose: 'stand' }); if (r() < 0.7) ik.npc(x1 - 0.95, 2.3, { ry: Math.PI / 2, pose: 'stand' });
  pic(ik, x1 - 0.03, 2.4, cz - 1.0, -Math.PI / 2, 1.3, 0.72, { frame: 0.03, frameC: '#111', bg: '#111', glow: 1.3, draw: (g, Wc, Hc) => { g.textAlign = 'center'; g.font = `800 ${Hc * 0.1}px system-ui`; g.fillStyle = '#ddd'; g.fillText('PREPARING', Wc * 0.27, Hc * 0.16); g.fillStyle = YEL; g.fillText('READY', Wc * 0.75, Hc * 0.16); g.font = `800 ${Hc * 0.15}px system-ui`; ['312', '315', '318'].forEach((s, i) => { g.fillStyle = '#ddd'; g.fillText(s, Wc * 0.27, Hc * (0.4 + i * 0.2)); }); ['309', '311'].forEach((s, i) => { g.fillStyle = YEL; g.fillText(s, Wc * 0.75, Hc * (0.4 + i * 0.2)); }); g.fillStyle = '#444'; g.fillRect(Wc * 0.5, Hc * 0.08, 2, Hc * 0.85); } });
  // wood slats on the long wall, grey booths in front of them, a high communal table
  for (let z = 1.2; z < cz - 0.6; z += 0.16) ik.box('wood', x0 + 0.02, 0.9, z, x0 + 0.08, H - 0.3, z + 0.07, { color: '#a07a4d' });
  for (let z = 2.0; z < cz - 1.2; z += 1.9) {
    const x = x0 + 0.62;
    ik.table(x, z, 0.75, 0.9, { top: 'plastic', topColor: '#e8e3d8', leg: 'metal' });
    ik.booth(x, z - 0.74, 0.95, 0, { color: '#5a5f66', frame: 'plastic', frameColor: '#3b3f46' }); ik.booth(x, z + 0.74, 0.95, Math.PI, { color: '#5a5f66', frame: 'plastic', frameColor: '#3b3f46' });
    if (r() < 0.8) { ik.npc(x, z - 0.72, { ry: 0, pose: 'sit' }); ik.boxC('plastic', x, 0.74, z - 0.15, 0.42, 0.015, 0.3, { color: '#7a5230' }); burgerPlate(ik, x - 0.05, 0.755, z - 0.15, r, '#f2e6c8'); drinkCup(ik, x + 0.25, 0.74, z + 0.12, '#c8102e'); }
  }
  const hx = (x0 + 1.4 + x1 - 1.0) / 2 - 0.3, hl = Math.max(1.6, cz - 4.2);
  ik.table(hx, 2.4 + hl / 2, 0.8, hl, { top: 'wood', topColor: '#a07a4d', h: 1.02, leg: 'metal', legColor: '#2b2d30' });
  for (let z = 2.6; z < 2.4 + hl - 0.1; z += 0.7) for (const s of [-1, 1]) { ik.stool(hx + s * 0.62, z, { h: 0.76, color: YEL, mat: 'plastic' }); if (r() < 0.35) { ik.npc(hx + s * 0.62, z, { ry: -s * Math.PI / 2, pose: 'sit' }); burgerPlate(ik, hx + s * 0.2, 1.02, z, r, '#f2e6c8'); } }
  for (let k = 0; k < 3; k++) ik.pendant(hx, H, 2.8 + k * (hl - 0.8) / 2, { shade: YEL, drop: 1.2, r: 0.2, k: 3.5 });
  ik.npc(-cw / 4, cz - 0.9, { ry: 0, pose: 'stand' }); ik.npc(-cw / 4 + 0.5, cz - 1.1, { ry: -0.3, pose: 'stand' });
}

// ---- Mia Za's: fill in an order slip, hand it in; ovens and the make line behind, tiramisu in the case
function calzone(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const cz = z1 - 2.7, cw = W - 1.0;
  ik.counter(0, cz, cw, 0, { body: 'wood', bodyColor: '#2f5d3a', top: 'steel', topColor: '#d5d8dc' });
  const ing = ['#c0392b', '#f2d16b', '#3c8d3a', '#7a1f12', '#f4f1ea', '#1c1c1f', '#e8a23a', '#a8c97f', '#8a4b26'];
  for (let i = 0, x = -cw / 2 + 0.3; x < cw / 2 - 1.4; x += 0.25, i++) ik.boxC('matte', x, 1.02, cz + 0.12, 0.2, 0.035, 0.22, { color: ing[i % ing.length] });
  ik.box('glass', -cw / 2 + 0.15, 1.25, cz - 0.3, cw / 2 - 1.3, 1.27, cz + 0.3, {});
  for (let k = 0; k < 2; k++) for (const ox of [-1.0, 1.0]) {
    if (Math.abs(ox) + 0.75 > cw / 2) continue;
    ik.boxC('steel', ox, 0.55 + k * 0.6, z1 - 0.55, 1.4, 0.52, 0.85, { color: '#8d9298', collide: k === 0 });
    ik.box('glow', ox - 0.55, 0.72 + k * 0.6, z1 - 0.985, ox + 0.55, 0.8 + k * 0.6, z1 - 0.975, { color: G('#ff7a2a', 2.6) });
  }
  ik.box('steel', -cw / 2, 0, z1 - 0.95, cw / 2, 0.55, z1 - 0.12, { color: '#8d9298', collide: true });
  ik.menuBoard(0, H - 1.35, z1 - 0.1, Math.min(cw, 3.8), 1.05, 'BUILD YOUR OWN', [['Za (pizza)', 'pick a crust'], ['Pasta', 'penne or spaghetti'], ['Salad', 'the big one'], ['Sandwich', 'toasted'], ['Garlic bread', 'the famous one'], ['Tiramisu', 'big squares']], Math.PI, { bg: '#1d1f21', accent: '#f2c46d', glow: 1.05 });
  // the tiramisu case at the register end
  const tx = cw / 2 - 0.7;
  ik.box('glass', tx - 0.55, 1.05, cz - 0.3, tx + 0.55, 1.45, cz + 0.25, {});
  ik.box('glow', tx - 0.52, 1.055, cz - 0.27, tx + 0.52, 1.06, cz + 0.22, { color: G('#fff1dc', 1.2) });
  for (let x = tx - 0.42; x < tx + 0.45; x += 0.2) { ik.boxC('matte', x, 1.065, cz - 0.05, 0.16, 0.05, 0.16, { color: '#efe2c4' }); ik.boxC('matte', x, 1.115, cz - 0.05, 0.16, 0.025, 0.16, { color: '#8a5a36' }); ik.boxC('matte', x, 1.14, cz - 0.05, 0.16, 0.02, 0.16, { color: '#5a3320' }); }
  staff(ik, tx, cz + 0.75, Math.PI, 'Counter', ['Grab a slip, tick your base and toppings, hand it to me.', 'Get the garlic bread. Everyone gets the garlic bread.', 'Tiramisu\'s by the square. It\'s a big square.'], 3, 1);
  staff(ik, -cw / 4, cz + 0.8, Math.PI, null, null, 2, 1);
  staff(ik, -0.9, z1 - 1.3, Math.PI, null, null, 2, 1);
  // the order-slip station
  const sx = x1 - 0.55, sz = 2.6;
  ik.boxC('wood', sx, 0, sz, 0.6, 1.08, 1.6, { color: '#2f5d3a', collide: true });
  ik.boxC('wood', sx, 1.08, sz, 0.66, 0.03, 1.66, { color: '#b48a5a' });
  for (let k = 0; k < 5; k++) { ik.boxC('matte', sx - 0.1, 1.11, sz - 0.6 + k * 0.3, 0.2, 0.02 + (k % 2) * 0.01, 0.14, { color: '#f4f1ea' }); ik.tube('plastic', [sx + 0.12, 1.12, sz - 0.65 + k * 0.3], [sx + 0.12, 1.12, sz - 0.5 + k * 0.3], 0.005, 5, { color: '#f2c94c' }); }
  pic(ik, x1 - 0.03, 1.95, sz, -Math.PI / 2, 1.5, 0.8, { frameC: '#2f5d3a', bg: '#f4f1ea', fg: '#2f5d3a', lines: ['1  GRAB A SLIP', '2  TICK A BASE + TOPPINGS', '3  HAND IT IN'], size: 0.2, weight: 800, align: 'left' });
  ik.npc(sx - 0.65, sz, { ry: Math.PI / 2, pose: 'stand' });
  // window bar and tables
  for (const [a, b] of [[x0 + 0.25, -0.9]]) if (b - a > 0.8) { ik.box('wood', a, 1.02, 0.12, b, 1.06, 0.5, { color: '#b48a5a', collide: [0, 1.06] }); for (let x = a + 0.35; x < b - 0.2; x += 0.65) { ik.stool(x, 0.85, { h: 0.76, color: '#2f5d3a' }); if (r() < 0.5) ik.npc(x, 0.85, { ry: Math.PI, pose: 'sit' }); } }
  const pizza = (x, y, z) => { ik.cyl('matte', x, y, z, 0.17, 0.17, 0.012, { color: '#d39a52', seg: 20 }); ik.cyl('matte', x, y + 0.012, z, 0.15, 0.15, 0.006, { color: '#c0392b', seg: 20 }); for (let k = 0; k < 7; k++) ik.cyl('matte', x + (r() - 0.5) * 0.2, y + 0.018, z + (r() - 0.5) * 0.2, 0.022, 0.022, 0.004, { color: k % 2 ? '#7a1f12' : '#f2e6a0', seg: 8 }); };
  for (let z = 2.0; z < cz - 1.3; z += 1.8) for (let x = x0 + 1.0; x < x1 - 1.4; x += 2.0) {
    ik.table(x, z, 0.8, 0.8, { top: 'wood', topColor: '#6b4a2f', leg: 'metal', legColor: '#1c1c1f' });
    ik.chair(x, z - 0.58, 0, { mat: 'wood', color: '#2f5d3a', leg: 'wood', legColor: '#3b2416' }); ik.chair(x, z + 0.58, Math.PI, { mat: 'wood', color: '#2f5d3a', leg: 'wood', legColor: '#3b2416' });
    if (r() < 0.65) { ik.npc(x, z - 0.58, { ry: 0, pose: 'sit' }); if (r() < 0.5) pizza(x, 0.74, z - 0.08); else { ik.cyl('matte', x, 0.74, z - 0.1, 0.12, 0.09, 0.06, { color: '#f4f1ea', seg: 14 }); ik.cyl('matte', x, 0.795, z - 0.1, 0.1, 0.1, 0.012, { color: '#e8b04a', seg: 14 }); } ik.boxC('matte', x + 0.24, 0.74, z + 0.1, 0.18, 0.03, 0.08, { color: '#e2b66b' }); }
  }
  for (const [i, t, c] of [[0, 'ROMA', '#c0392b'], [1, 'NAPOLI', '#1f6f78'], [2, 'FIRENZE', '#b5562a']]) ik.poster(x0 + 0.03, 1.85, 2.4 + i * 1.6, 0.6, 0.85, Math.PI / 2, { title: t, sub: 'per favore', colors: ['#f4ead8', c, '#2b2d30'] });
}

// ---- Potbelly: dark wood, the antique potbelly stove in the middle, old signs everywhere, a music loft at the back
function stove(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  // the counter down the side: you walk the line, they toast it in the oven behind
  const lx = x1 - 1.75, za = 2.2, zb = z1 - 1.4, zc = (za + zb) / 2;
  ik.counter(lx, zc, zb - za, Math.PI / 2, { body: 'wood', bodyColor: '#3b2416', top: 'wood', topColor: '#6b4a2f', register: false });
  ik.box('glass', lx - 0.36, 1.05, za + 0.2, lx + 0.1, 1.4, za + 1.8, {});
  for (let i = 0, z = za + 0.35; z < za + 1.7; z += 0.25, i++) ik.boxC('matte', lx - 0.1, 1.05, z, 0.25, 0.03, 0.2, { color: ['#c0392b', '#f2d16b', '#3c8d3a', '#f4f1ea', '#8a4b26', '#e9765a'][i % 6] });
  for (let k = 0; k < 3; k++) { ik.cyl('glass', lx - 0.12, 1.05, zb - 0.4 - k * 0.32, 0.1, 0.1, 0.3, { seg: 14 }); for (let j = 0; j < 4; j++) ik.cyl('matte', lx - 0.12, 1.07 + j * 0.05, zb - 0.4 - k * 0.32, 0.075, 0.075, 0.03, { color: '#b5803f', seg: 12 }); }
  ik.box('wood', x1 - 0.7, 0, za - 0.2, x1 - 0.05, 0.95, zb, { color: '#2b1b12', collide: true });
  ik.boxC('steel', x1 - 0.38, 0.95, za + 1.3, 0.55, 0.42, 1.2, { color: '#a7acb1' });
  ik.box('glow', x1 - 0.66, 1.05, za + 0.8, x1 - 0.65, 1.2, za + 1.8, { color: G('#ff6a1a', 2.6) });
  for (let k = 0; k < 3; k++) ik.cyl('steel', x1 - 0.38, 0.95, zb - 0.6 - k * 0.3, 0.07, 0.07, 0.45, { color: '#c8ccd0', seg: 12 });
  ik.menuBoard(x1 - 0.04, 2.5, zc, Math.min(3.4, zb - za), 1.15, 'SANDWICHES', [['A Wreck', 'four meats'], ['Italian', ''], ['Turkey Club', ''], ['Mediterranean', 'veggie'], ['Hand-dipped shakes', ''], ['Oatmeal choc. chip cookie', '']], -Math.PI / 2, { bg: '#1f2a24', accent: '#f2d16b', glow: 1.0 });
  staff(ik, x1 - 1.05, za + 0.6, -Math.PI / 2, 'Sandwich maker', ['Toasted, everything on it? Hot peppers?', 'Get a shake. The coffee one.', 'Cookie with that? They\'re warm.'], 1, 1);
  staff(ik, x1 - 1.05, zb - 0.8, -Math.PI / 2, null, null, 1, 1);
  for (let i = 0; i < 3; i++) if (i < 2 || r() < 0.6) ik.npc(lx - 0.9, za + 0.5 + i * 0.85, { ry: Math.PI / 2 - 0.1, pose: 'stand' });
  // the potbelly stove
  const sx = x0 + Math.max(1.6, W * 0.32), sz = Math.min(D * 0.42, zc);
  for (const [ax, az] of [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]]) ik.cyl('matte', sx + ax, 0, sz + az, 0.03, 0.04, 0.22, { color: '#151515', seg: 8 });
  ik.cyl('matte', sx, 0.2, sz, 0.3, 0.33, 0.12, { color: '#1a1a1a', seg: 20 });
  ik.geo('metal', new THREE.SphereGeometry(0.4, 22, 14), sx, 0.72, sz, { color: '#1d1d1d', scale: [1, 1.25, 1] });
  ik.cyl('chrome', sx, 0.62, sz, 0.41, 0.41, 0.04, { color: '#b9a06a', seg: 22 });
  ik.cyl('matte', sx, 1.18, sz, 0.24, 0.3, 0.12, { color: '#1a1a1a', seg: 20 });
  ik.cyl('chrome', sx, 1.3, sz, 0.27, 0.27, 0.04, { color: '#b9a06a', seg: 20 });
  ik.cyl('matte', sx, 1.34, sz, 0.08, 0.08, H - 1.34, { color: '#1a1a1a', seg: 12 });
  ik.boxC('glow', sx, 0.46, sz - 0.39, 0.16, 0.1, 0.01, { color: G('#ff7a2a', 2.4) });
  ik.solidCircle(sx, sz, 0.45, 0, 2);
  pic(ik, sx, 1.75, sz - 0.1, Math.PI, 0.5, 0.16, { frame: 0, bg: '#3b2416', fg: '#f2d16b', str: 'DON\'T TOUCH, IT\'S HOT', size: 0.5, weight: 800 });
  // old signs all over the long wall
  const signs = [['FRESH BREAD', '#7a1f2b', '#f4ead8'], ['MALTS & SHAKES', '#13294b', '#f2d16b'], ['HOT SANDWICHES', '#2f5d3a', '#f4ead8'], ['SINCE 1977', '#c9a04a', '#3b2416'], ['ICE COLD', '#1f6f78', '#ffffff'], ['GENERAL STORE', '#5b3a24', '#f2d16b'], ['CHAMPAIGN ILL.', '#7a1f2b', '#f4ead8'], ['TOASTY WARM', '#b5562a', '#ffffff']];
  for (let i = 0; i < signs.length; i++) {
    const z = 1.4 + i * ((z1 - 2) / signs.length), y = 1.6 + (i % 3) * 0.55; if (z > z1 - 0.8) break;
    const [t, bg, fg] = signs[i];
    pic(ik, x0 + 0.03, y + 0.2, z, Math.PI / 2, 0.85, 0.42, { frame: 0.025, frameC: '#2b1b12', bg, fg, lines: [t], size: 0.42, weight: 900, font: 'Georgia, serif', draw: (g, Wc, Hc) => { const R = srand(i * 31 + 5); g.fillStyle = 'rgba(120,80,40,0.35)'; for (let k = 0; k < 40; k++) g.fillRect(R() * Wc, R() * Hc, 2 + R() * 6, 2 + R() * 6); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(8, 8, Wc - 16, Hc - 16); } });
  }
  // tables and the music loft
  for (let z = 1.8; z < z1 - 3.0; z += 1.8) for (let x = x0 + 0.9; x < lx - 1.4; x += 1.9) {
    if (Math.hypot(x - sx, z - sz) < 1.4) continue;
    ik.table(x, z, 0.8, 0.8, { top: 'wood', topColor: '#5a3a22', leg: 'wood', legColor: '#2b1b12' });
    ik.chair(x, z - 0.58, 0, { mat: 'wood', color: '#3b2416', leg: 'wood', legColor: '#3b2416' }); ik.chair(x, z + 0.58, Math.PI, { mat: 'wood', color: '#3b2416', leg: 'wood', legColor: '#3b2416' });
    if (r() < 0.6) { ik.npc(x, z - 0.58, { ry: 0, pose: 'sit' }); ik.boxC('matte', x - 0.05, 0.74, z - 0.12, 0.22, 0.012, 0.16, { color: '#f4f1ea' }); ik.geo('matte', new THREE.CylinderGeometry(0.04, 0.04, 0.2, 10), x - 0.05, 0.79, z - 0.12, { rz: Math.PI / 2, color: '#d9a86a' }); ik.cyl('plastic', x + 0.22, 0.74, z + 0.1, 0.045, 0.035, 0.18, { color: '#f4f1ea', seg: 10 }); }
  }
  if (H >= 4.0) {
    const L0 = x0 + 0.1, L1 = Math.min(x0 + 2.6, lx - 1.2), Lz0 = z1 - 2.3, Ly = 2.55;
    ik.box('wood', L0, Ly - 0.15, Lz0, L1, Ly, z1 - 0.08, { color: '#3b2416', collide: [Ly - 0.15, Ly] });
    for (const px of [L1 - 0.06]) ik.boxC('wood', px, 0, Lz0 + 0.06, 0.12, Ly - 0.15, 0.12, { color: '#2b1b12', collide: true });
    ik.railing(L0, Lz0, L1, Lz0, Ly, { h: 0.9, mat: 'wood', color: '#2b1b12' });
    ik.railing(L1, Lz0, L1, z1 - 0.08, Ly, { h: 0.9, mat: 'wood', color: '#2b1b12' });
    ik.stool(L0 + 1.0, z1 - 1.0, { y: Ly, h: 0.7, color: '#3b2416', mat: 'wood' });
    ik.geo('wood', new THREE.SphereGeometry(0.17, 14, 8), L0 + 1.45, Ly + 0.4, z1 - 0.9, { color: '#c98a45', scale: [1, 1.3, 0.35] });
    ik.boxC('wood', L0 + 1.45, Ly + 0.58, z1 - 0.9, 0.05, 0.5, 0.03, { color: '#3b2416' });
    pic(ik, (L0 + L1) / 2, Ly - 0.4, Lz0 - 0.02, Math.PI, Math.min(2.2, L1 - L0 - 0.2), 0.26, { frame: 0, bg: '#3b2416', fg: '#f2d16b', str: 'LIVE MUSIC AT LUNCH', size: 0.55, weight: 900, font: 'Georgia, serif' });
  }
}


// ---- KAMS (First & Green, since 1933): the big modern bar, Campustown history on the walls, rooms named for old bars
function kams(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const bx = x1 - 1.7, za = 1.8, zb = z1 - 1.6, zc = (za + zb) / 2;
  ik.counter(bx, zc, zb - za, Math.PI / 2, { body: 'wood', bodyColor: '#2b1b12', top: 'wood', topColor: '#6b4a2f', h: 1.08, d: 0.72, register: false });
  ik.box('glow', bx - 0.37, 0.1, za, bx - 0.36, 0.14, zb, { color: G('#ff7a2a', 2.2) });
  for (let z = za + 0.4; z < zb - 0.2; z += 0.75) ik.stool(bx - 0.75, z, { color: '#13294b', h: 0.78 });
  backBar(ik, x1, za - 0.2, zb + 0.2, r);
  taps(ik, bx + 0.12, 1.08, zc, Math.min(14, Math.floor((zb - za) / 0.22)), r);
  for (let i = 0; i < 3; i++) tv(ik, x1 - 0.04, 3.1, za + 1.2 + i * (zb - za - 2.4) / 2, -Math.PI / 2, 1.1, 'scores', 20 + i);
  ik.npc(bx + 0.75, zc, { ry: -Math.PI / 2, pose: 'serve', name: 'Bartender', look: STAFF(1, 1), say: ['KAMS has been here since 1933. Well, the name has.', 'That room\'s the Second Chance. The other one\'s the Gridiron.', 'Home of the Drinking Illini. Since before your grandpa.'] });
  for (let z = za + 0.4; z < zb - 0.2; z += 1.5) if (r() < 0.75) { ik.npc(bx - 0.75, z, { ry: Math.PI / 2, pose: 'sit' }); pint(ik, bx - 0.15, 1.08, z); }
  // the photo wall: old Campustown in sepia, a grid of frames over the booths
  for (let i = 0, z = 1.6; z < z1 - 1.2; z += 0.75, i++) for (let k = 0; k < 2; k++) {
    pic(ik, x0 + 0.03, 1.75 + k * 0.72, z, Math.PI / 2, 0.58, 0.5, { bg: '#b9a27e', frameC: '#1c1410', draw: (g, Wc, Hc) => { const R = srand(i * 17 + k * 5 + 3); g.fillStyle = 'rgba(70,48,24,0.6)'; const kind = Math.floor(R() * 3); if (kind === 0) { for (let j = 0; j < 4; j++) g.fillRect(Wc * (0.08 + j * 0.23), Hc * (0.3 + R() * 0.15), Wc * 0.19, Hc * 0.7); } else if (kind === 1) { g.fillRect(0, Hc * 0.72, Wc, Hc * 0.28); for (let j = 0; j < 7; j++) { const px = Wc * (0.1 + j * 0.12); g.fillRect(px, Hc * 0.42, Wc * 0.05, Hc * 0.3); g.beginPath(); g.arc(px + Wc * 0.025, Hc * 0.37, Wc * 0.03, 0, 7); g.fill(); } } else { g.font = `900 ${Hc * 0.3}px Georgia, serif`; g.textAlign = 'center'; g.fillText(['1933', 'GREEN ST', 'KAMS', '1969'][Math.floor(R() * 4)], Wc / 2, Hc * 0.6); } } });
  }
  for (let z = 2.2; z < z1 - 2.0; z += 1.95) {
    const x = x0 + 0.62;
    ik.table(x, z, 0.8, 0.95, { top: 'wood', topColor: '#6b4a2f', leg: 'metal', legColor: '#1c1c1f' });
    ik.booth(x, z - 0.75, 1.0, 0, { color: '#13294b', frame: 'wood', frameColor: '#2b1b12' }); ik.booth(x, z + 0.75, 1.0, Math.PI, { color: '#13294b', frame: 'wood', frameColor: '#2b1b12' });
    if (r() < 0.7) { ik.npc(x, z - 0.72, { ry: 0, pose: 'sit' }); pint(ik, x - 0.2, 0.74, z - 0.1); pint(ik, x + 0.15, 0.74, z + 0.2, '#e0a640'); }
  }
  const mx = (x0 + 1.4 + bx - 0.9) / 2;
  for (let z = 2.6; z < z1 - 2.4; z += 2.0) { ik.roundTable(mx, z, 0.42, { h: 1.05, top: 'wood', topColor: '#3b2416', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(mx - 0.6, z, { h: 0.78, color: '#ff5f05' }); ik.stool(mx + 0.6, z, { h: 0.78, color: '#ff5f05' }); if (r() < 0.65) { ik.npc(mx - 0.6, z, { ry: Math.PI / 2, pose: 'stand' }); ik.npc(mx + 0.6, z, { ry: -Math.PI / 2, pose: 'stand' }); pint(ik, mx, 1.05, z); } }
  pic(ik, x0 + W * 0.3, 2.55, z1 - 0.09, Math.PI, 2.0, 0.34, { frame: 0, bg: '#13294b', fg: '#ff7a2a', str: 'THE SECOND CHANCE', size: 0.55, weight: 900, font: 'Georgia, serif' });
  pic(ik, x0 + W * 0.3, 1.6, z1 - 0.09, Math.PI, 1.6, 1.1, { frame: 0.04, frameC: '#2b1b12', bg: '#ff5f05', draw: (g, Wc, Hc) => { g.fillStyle = '#13294b'; g.fillRect(Wc * 0.04, Hc * 0.06, Wc * 0.92, Hc * 0.88); g.fillStyle = '#ff7a2a'; g.font = `900 ${Hc * 0.17}px Georgia, serif`; g.textAlign = 'center'; g.fillText('HOME OF THE', Wc / 2, Hc * 0.36); g.fillText('DRINKING ILLINI', Wc / 2, Hc * 0.58); g.fillStyle = '#f4ead8'; g.font = `700 ${Hc * 0.08}px Georgia, serif`; g.fillText('SINCE 1933', Wc / 2, Hc * 0.8); } });
  neon(ik, 'THE GRIDIRON  →', -W / 2 + 1.6, 3.15, 0.08, 0, '#ff7a2a', 2.2, 0.34, { glow: 3.2 });
  neon(ik, 'KAMS', W / 2 - 1.2, 3.0, 0.08, 0, '#5fa8ff', 1.3, 0.5, { glow: 3.4, font: '"Arial Black", sans-serif' });
}

// ---- Fat Sandwich Company: open till 3 am, subs stuffed with fries and mozz sticks, the Big Fat Ugly wall of fame
function fatsand(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const cz = z1 - 2.6, cw = W - 1.0;
  ik.counter(0, cz, cw, 0, { body: 'plastic', bodyColor: '#c8102e', top: 'steel', topColor: '#d5d8dc' });
  ik.box('steel', x0 + 0.3, 0, z1 - 0.9, x1 - 0.3, 0.95, z1 - 0.2, { color: '#a7acb1', collide: true });
  for (let k = 0; k < Math.min(4, Math.floor(cw / 0.8)); k++) { const x = -cw / 2 + 0.5 + k * 0.75; ik.boxC('steel', x, 0.95, z1 - 0.55, 0.6, 0.1, 0.6, { color: '#8d9298' }); ik.boxC('glow', x, 1.05, z1 - 0.55, 0.5, 0.005, 0.45, { color: G('#e8a23a', 1.0) }); }
  ik.menuBoard(0, H - 1.35, z1 - 0.1, Math.min(cw, 3.6), 1.05, 'FAT SANDWICHES', [['The Magnum', 'everything fried'], ['The Illini', ''], ['Fat Cheesesteak', ''], ['Big Fat Ugly', 'the challenge'], ['Fries', ''], ['Mozz sticks', ''], ['Open till', '3 am']], Math.PI, { bg: '#1d1f21', accent: '#f2d16b', glow: 1.05 });
  staff(ik, -cw / 4, cz + 0.75, Math.PI, 'Sandwich maker', ['Fries go IN the sandwich. That\'s the whole point.', 'Big Fat Ugly: finish it in fifteen, you go on the wall.', 'Open till three. We get busy at two.'], 4, 1);
  staff(ik, cw / 4, z1 - 1.3, Math.PI, null, null, 2, 1);
  // the wall of fame: polaroids of the people who finished it
  pic(ik, x0 + 0.03, 1.95, D * 0.4, Math.PI / 2, Math.min(4, D * 0.45), 1.2, { bg: '#2b2d30', frameC: '#c8102e', frame: 0.05, px: 320, draw: (g, Wc, Hc) => {
    g.fillStyle = '#f2d16b'; g.font = `900 ${Hc * 0.14}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.fillText('BIG FAT UGLY · WALL OF FAME', Wc / 2, Hc * 0.16);
    const R = srand(9); for (let i = 0; i < 18; i++) { const x = Wc * (0.06 + (i % 9) * 0.105), y = Hc * (0.26 + Math.floor(i / 9) * 0.36), a = (R() - 0.5) * 0.25; g.save(); g.translate(x + Wc * 0.04, y + Hc * 0.15); g.rotate(a); g.fillStyle = '#f4f1ea'; g.fillRect(-Wc * 0.045, -Hc * 0.15, Wc * 0.09, Hc * 0.3); g.fillStyle = ['#9cc4e4', '#e7a3b6', '#c9a35c', '#a8c97f'][i % 4]; g.fillRect(-Wc * 0.038, -Hc * 0.13, Wc * 0.076, Hc * 0.2); g.fillStyle = '#6e5642'; g.beginPath(); g.arc(0, -Hc * 0.05, Hc * 0.04, 0, 7); g.fill(); g.fillStyle = '#2b2d30'; g.font = `600 ${Hc * 0.035}px system-ui`; g.fillText(`${8 + Math.floor(R() * 7)}:${10 + Math.floor(R() * 49)}`, 0, Hc * 0.12); g.restore(); }
  } });
  for (let z = 2.0; z < cz - 1.4; z += 1.8) for (const sd of W > 5 ? [-1, 1] : [1]) {
    const x = sd * (W / 2 - 1.3);
    ik.table(x, z, 0.8, 0.8, { top: 'plastic', topColor: '#f4f1ea', leg: 'metal' });
    ik.chair(x, z - 0.58, 0, { color: '#c8102e', mat: 'plastic' }); ik.chair(x, z + 0.58, Math.PI, { color: '#c8102e', mat: 'plastic' });
    if (r() < 0.7) { ik.npc(x, z - 0.58, { ry: 0, pose: 'sit' }); ik.boxC('matte', x, 0.74, z - 0.1, 0.45, 0.012, 0.2, { color: '#f4f1ea' }); ik.geo('matte', new THREE.CylinderGeometry(0.06, 0.06, 0.4, 12), x, 0.81, z - 0.1, { rz: Math.PI / 2, color: '#d39a52' }); for (let k = 0; k < 6; k++) ik.boxC('matte', x - 0.15 + k * 0.06, 0.84, z - 0.1, 0.012, 0.03, 0.1, { color: '#f2c94c' }); }
  }
  ik.npc(-cw / 4, cz - 0.9, { ry: 0, pose: 'stand' }); ik.npc(-cw / 4 + 0.3, cz - 1.7, { ry: 0.3, pose: 'stand' });
}

// ---- Cracked (Green St, started as a food truck): you order at the truck window, walk round to pay and pick up
function truckCounter(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const YEL = '#f2b705', cz = z1 - 3.0, tw = Math.min(W - 1.4, 5.2);
  // the truck body as the counter: yellow box, rounded cab end, a serving window with an awning, wheels
  ik.box('plastic', -tw / 2, 0.35, cz, tw / 2, 2.6, cz + 2.0, { color: YEL, collide: [0, 2.6] });
  ik.box('matte', -tw / 2 + 0.6, 1.15, cz - 0.01, tw / 2 - 0.9, 2.05, cz, { color: '#2b2a29' });
  ik.box('glow', -tw / 2 + 0.65, 1.2, cz - 0.015, tw / 2 - 0.95, 2.0, cz - 0.012, { color: G('#ffe2b0', 0.7) });
  ik.box('steel', -tw / 2 + 0.5, 1.1, cz - 0.35, tw / 2 - 0.8, 1.15, cz, { color: '#cfd3d6' });
  ik.box('plastic', -tw / 2 + 0.5, 2.2, cz - 0.65, tw / 2 - 0.8, 2.25, cz, { color: '#1c1c1f', ry: 0 });
  for (const x of [-tw / 2 + 0.8, tw / 2 - 0.8]) ik.geo('matte', new THREE.CylinderGeometry(0.38, 0.38, 0.25, 18), x, 0.38, cz - 0.02, { rx: Math.PI / 2, color: '#1c1c1f' });
  ik.box('matte', -tw / 2, 0.35, cz - 0.02, tw / 2, 0.5, cz, { color: '#2b2a29' });
  pic(ik, 0, 2.42, cz, Math.PI, Math.min(tw - 0.4, 3.0), 0.36, { frame: 0, bg: null, fg: '#1c1c1f', str: 'CRACKED', size: 0.85, weight: 900, font: '"Arial Black", Impact, sans-serif' });
  ik.menuBoard(-tw / 2 - 0.02, 1.75, cz + 0.8, 1.3, 1.0, 'EGGS ALL DAY', [['The Rancher', 'egg sandwich'], ['Egg burrito', ''], ['Breakfast bowl', ''], ['Truffle tots', 'parmesan'], ['Cold brew', '']], -Math.PI / 2, { bg: '#1c1c1f', accent: YEL });
  staff(ik, -0.6, cz + 0.7, Math.PI, 'Truck window', ['Order here, then walk round the side to pay and pick up.', 'Get the tots. Truffle and parmesan. Trust me.', 'We started out as a truck. Then the truck moved in.'], 0, 1);
  staff(ik, tw / 2 + 0.5, cz + 1.0, -Math.PI / 2, 'Pickup', ['Order for... Alex? Alex!', 'Hot sauce is on the shelf.'], 0, 1);
  ik.npc(-0.6, cz - 0.9, { ry: 0, pose: 'stand' }); ik.npc(-0.3, cz - 1.8, { ry: 0.2, pose: 'stand' });
  // picnic tables and string lights: the food-truck yard feeling, inside
  for (let z = 2.0; z < cz - 1.6; z += 2.1) for (let x = x0 + 1.3; x < x1 - 1.0; x += 2.6) {
    if (Math.abs(x) < 1.0 && z < 2.6) continue;
    ik.table(x, z, 1.5, 0.75, { top: 'wood', topColor: '#b48a5a', leg: 'wood', legColor: '#7a5230' });
    for (const s of [-1, 1]) ik.boxC('wood', x, 0, z + s * 0.6, 1.5, 0.45, 0.3, { color: '#b48a5a', collide: true });
    if (r() < 0.7) { ik.npc(x - 0.3, z - 0.6, { ry: 0, pose: 'sit' }); ik.boxC('matte', x - 0.3, 0.74, z - 0.15, 0.2, 0.06, 0.14, { color: '#e8b44a' }); ik.cyl('plastic', x + 0.1, 0.74, z - 0.1, 0.045, 0.036, 0.15, { color: '#2b1e18', seg: 10 }); }
  }
  for (let k = 0; k < 2; k++) { const z0 = 1.5 + k * 2.6; for (let i = 0; i <= 10; i++) { const x = x0 + 0.3 + (W - 0.6) * i / 10, sag = Math.sin(Math.PI * i / 10) * 0.35; ik.geo('glow', new THREE.SphereGeometry(0.035, 6, 4), x, H - 0.3 - sag, z0, { color: G('#ffcf8a', 3) }); } }
  ik.box('paint', x0, 1.2, z1 - 0.09, x1, 1.22, z1 - 0.07, { color: YEL });
}

// ---- Sushi Ichiban (Green & Wright): small and quick; a sushi bar with the chefs, a cold case of fish, red lanterns
function sushibar(ik, T) {
  const { x0, x1, z1, W, D, H, r } = T;
  const bz = z1 - 2.4, bw = W - 1.6;
  ik.counter(0, bz, bw, 0, { body: 'wood', bodyColor: '#4a2e1b', top: 'wood', topColor: '#d8c2a0', h: 1.05, d: 0.7, register: false });
  ik.box('glass', -bw / 2 + 0.2, 1.05, bz + 0.05, bw / 2 - 0.2, 1.3, bz + 0.3, {});
  ik.box('glow', -bw / 2 + 0.25, 1.06, bz + 0.08, bw / 2 - 0.25, 1.065, bz + 0.27, { color: G('#eaf6ff', 1.2) });
  for (let x = -bw / 2 + 0.35; x < bw / 2 - 0.3; x += 0.22) ik.boxC('matte', x, 1.07, bz + 0.17, 0.16, 0.04, 0.12, { color: ['#e9765a', '#c0392b', '#f4c7a8', '#d9d4c4'][Math.floor(r() * 4)] });
  for (let x = -bw / 2 + 0.3; x < bw / 2 - 0.2; x += 0.62) { ik.stool(x, bz - 0.7, { h: 0.74, color: '#4a2e1b', mat: 'wood' }); if (r() < 0.6) { ik.npc(x, bz - 0.7, { ry: 0, pose: 'sit' }); ik.boxC('wood', x, 1.05, bz - 0.2, 0.3, 0.03, 0.14, { color: '#c9a36d' }); for (let k = 0; k < 4; k++) ik.cyl('matte', x - 0.09 + k * 0.06, 1.08, bz - 0.2, 0.024, 0.024, 0.03, { color: k % 2 ? '#1c2a1c' : '#f4f1ea', seg: 10 }); } }
  for (let i = 0; i < 2; i++) ik.npc(-bw / 4 + i * bw / 2, bz + 0.8, { ry: Math.PI, pose: 'serve', name: i ? null : 'Sushi chef', look: { top: 2, style: 1, hairStyle: 3, backpack: false }, say: i ? null : ['Irasshaimase! Sit anywhere at the bar.', 'Spicy tuna is out in two minutes.', 'No conveyor belt. Just us. Faster.'] });
  ik.menuBoard(0, H - 1.0, z1 - 0.1, Math.min(bw, 3.2), 0.8, 'SUSHI ICHIBAN', [['California roll', '6.50'], ['Spicy tuna roll', '7.50'], ['Salmon nigiri', '5.50'], ['Dragon roll', '13.95'], ['Miso soup', '2.50'], ['Edamame', '4.00']], Math.PI, { bg: '#1d1f21', accent: '#ff9a7a' });
  for (let z = 1.8; z < bz - 1.4; z += 1.7) for (const sd of W > 6 ? [-1, 1] : [1]) {
    const x = sd * (W / 2 - 1.0);
    ik.table(x, z, 0.75, 0.75, { top: 'wood', topColor: '#6b4a2f', leg: 'wood', legColor: '#2b1b12' });
    ik.chair(x, z - 0.55, 0, { mat: 'wood', color: '#4a2e1b', leg: 'wood', legColor: '#2b1b12' }); ik.chair(x, z + 0.55, Math.PI, { mat: 'wood', color: '#4a2e1b', leg: 'wood', legColor: '#2b1b12' });
    if (r() < 0.6) { ik.npc(x, z - 0.55, { ry: 0, pose: 'sit' }); ik.boxC('matte', x, 0.74, z - 0.1, 0.34, 0.015, 0.16, { color: '#1c1c1f' }); for (let k = 0; k < 6; k++) ik.cyl('matte', x - 0.13 + k * 0.052, 0.755, z - 0.1, 0.022, 0.022, 0.03, { color: k % 2 ? '#e9765a' : '#f4f1ea', seg: 10 }); }
  }
  for (let x = x0 + 1.0; x < x1 - 0.6; x += 1.6) { ik.tube('metal', [x, H, 1.4], [x, H - 0.4, 1.4], 0.005, 4, { color: '#222' }); ik.geo('matte', new THREE.SphereGeometry(0.15, 14, 10), x, H - 0.6, 1.4, { color: '#c0392b', scale: [1, 1.2, 1] }); ik.geo('glow', new THREE.SphereGeometry(0.05, 8, 6), x, H - 0.62, 1.4, { color: G('#ffb070', 2) }); }
}
