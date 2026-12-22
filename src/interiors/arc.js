// Activities and Recreation Center (ARC, 201 E Peabody Dr): the hero interior. In by the north doors under the vault.
//
// Local frame: the door sits on the vault's glass wall (world -750.8, 671.95) facing north, so local x = world x + 750.8
// (east), local z = world z - 671.95 (south) and y = 0 is the entrance level (1.12 m above the Peabody plaza).
// Laid out from the OSM indoor data (Gym 2, Gym 3, the climbing wall, the indoor pool, the lift) and the Campus Rec
// descriptions; the rest is assumed in the same spirit:
//  - The Winter Garden: the 24 m spine under a white ribbed barrel vault (translucent panels: daylight), the arched
//    glass entrance wall with radiating ribs, polished grey concrete with a tan inlaid stripe, white round columns,
//    red-brick accents. The Well-Being Lounge (sofas, study pods, TV wall), the orange Block I, the curved line of eight
//    turnstiles, Member Services on the east side.
//  - The upper level: a ring of decks round the central void at 5 m (cardio and weights), the three-lane running track
//    round the outside, glass railings with navy rails looking down at the Block I, TVs over the treadmills; open stairs
//    up from the concourse, bridges across the void at both ends.
//  - The climbing wall at the semicircular south end: sculpted grey-tan rock with coloured holds, top ropes, climbers
//    on the wall and belayers at the foot, white shaft, dark mesh rails on the bridge above.
//  - Gym 2 (east) and Gym 3 (west): two basketball courts each, maple with black and orange lines, glass backboards
//    hung from black steel trusses, linear LEDs, tall narrow windows between buff pilasters; pickup games and shooters.
//  - The indoor pool (concourse level, 4.5 m down, west wing): a 50 m, eight-lane pool and a diving well with 1 m and
//    3 m springboards, buff brick walls, white ceiling with a wood-slat soffit, clerestory windows, the flag over the
//    scoreboard between tall banners, a glazed spectator gallery with bleachers at entrance level; swimmers doing laps.
//    Reached along the corridor behind the outdoor pool's curtain wall (lockers off it).
// Spots: 'arc-blocki', 'arc-gates', 'arc-pool' (look and read), and the playable ones (see "things to do" at the end):
// 'arc-gym2' free throws, 'arc-gym3' the three-point rack, 'arc-track' a timed lap, 'arc-climb' the wall and its bell,
// 'arc-bench' bench press, 'arc-dive' the 3 m board, 'arc-smoothie' the Recovery Bar.
import * as THREE from 'three';
import { touchWords } from '../input.js';

export const meta = {
  id: 'arc', name: 'Activities and Recreation Center', osm: 'w137367429',
  doors: [
    { at: [-750.8, 671.95], half: 2.6, n: [0, -1], pin: true, label: 'Enter the ARC' },
  ],
};

const PI = Math.PI;
const ORANGE = '#ff5f05', NAVY = '#13294b';

export function build(ik, ctx) {
  ik.ambient = { sky: '#f4f6fa', ground: '#8e8a82', k: 1.25, env: 0.14 };
  ik.keyK = 0.16;
  ik.exposure = 1.0;
  const glowC = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  // a quad facing `h` (flips the winding if needed)
  const quadH = (m, a, b, c, d, h, color) => {
    const n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    if (n[0] * h[0] + n[1] * h[1] + n[2] * h[2] < 0) ik.quad(m, a, d, c, b, color); else ik.quad(m, a, b, c, d, color);
  };
  const triH = (m, a, b, c, h, color) => quadH(m, a, b, c, c, h, color);
  // a flat strip on the floor from (x0, z0) to (x1, z1), w wide, at height y
  const strip = (m, x0, z0, x1, z1, w, y, color) => {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 1e-4) return;
    const nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2;
    quadH(m, [x0 + nx, y, z0 + nz], [x1 + nx, y, z1 + nz], [x1 - nx, y, z1 - nz], [x0 - nx, y, z0 - nz], [0, 1, 0], color);
  };
  const arcStrip = (m, cx, cz, r, a0, a1, w, y, color, seg = 24) => { for (let i = 0; i < seg; i++) { const a = a0 + (a1 - a0) * i / seg, b = a0 + (a1 - a0) * (i + 1) / seg; strip(m, cx + r * Math.cos(a), cz + r * Math.sin(a), cx + r * Math.cos(b), cz + r * Math.sin(b), w, y, color); } };
  // a rectangle minus rectangular holes, as rectangles (grid cut)
  const rectMinus = (x0, z0, x1, z1, holes) => {
    const xs = [...new Set([x0, x1, ...holes.flatMap(h => [h[0], h[2]]).filter(v => v > x0 && v < x1)])].sort((a, b) => a - b);
    const zs = [...new Set([z0, z1, ...holes.flatMap(h => [h[1], h[3]]).filter(v => v > z0 && v < z1)])].sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
      if (!holes.some(h => cx > h[0] && cx < h[2] && cz > h[1] && cz < h[3])) out.push([xs[i], zs[j], xs[i + 1], zs[j + 1]]);
    }
    return out;
  };
  // a two-sided hanging banner / sign
  const banner = (str, x, y, z, w, h, ry, o = {}) => { ik.text(str, x, y, z, { w, h, ry, ...o }); ik.text(str, x, y, z, { w, h, ry: ry + PI, ...o }); };
  // a wall in two storeys (the kit's wall needs openings that don't overlap along it): openings below ys go in the lower
  // wall, the rest in the upper one
  const wallS = (m, x0, z0, x1, z1, y0, ys, y1, o) => {
    const ops = o.openings || [], lo = ops.filter(p => (p.y1 ?? y0 + 2.2) <= ys + 1e-6), hi = ops.filter(p => !lo.includes(p));
    ik.wall(m, x0, z0, x1, z1, y0, ys, { ...o, openings: lo }); ik.wall(m, x0, z0, x1, z1, ys, y1, { ...o, openings: hi });
  };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const npc = (x, z, o = {}, anim = null) => { ik.npc(x, z, o); const d = ik.npcs[ik.npcs.length - 1]; if (anim) d.anim = anim; return d; };
  const ATH = (seedN) => ({ style: 1, lower: [1, 4, 1, 0][seedN % 4], backpack: false, bag: 0, extra: 0 });

  // ================================================================== the Winter Garden: shell
  const W = 12, ZN = 0, ZS = 88, UY = 5.0, UC = 10.0, RV = 6.4, YS = 11.6, VD = 5.0, TW = 2.7;   // half width, ends, deck, deck ceiling, vault
  const C = { wall: '#f3f2ee', conc: '#a7a39b', tan: '#c8a67a', brick: '#9a4b36', navy: NAVY, rail: '#22355e', track: '#b4503a', white: '#fbfbf8' };
  // floor: polished grey concrete with a tan inlaid stripe down the axis and across under the gates
  ik.floor({ preset: 'concrete', color: C.conc, rough: 0.62 }, -W, ZN, W, ZS, 0);
  ik.box({ preset: 'matte', rough: 0.8 }, -0.45, 0.002, 1.2, 0.45, 0.006, ZS - 1, { color: '#cdb38a' });
  for (const z of [24.0, 36.5]) ik.box({ preset: 'matte', rough: 0.8 }, -W + 0.3, 0.002, z - 0.3, W - 0.3, 0.006, z + 0.3, { color: '#cdb38a' });
  // the front: arched glass (daylight), white mullions and ribs radiating from the arch's centre; the entrance doors
  {
    const n = 24, zg = -0.35;
    for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n; triH('window', [0, YS, zg], [RV * Math.cos(a), YS + RV * Math.sin(a), zg], [RV * Math.cos(b), YS + RV * Math.sin(b), zg], [0, 0, 1], '#b9c5cf'); }
    quadH('window', [-RV, 0, zg], [RV, 0, zg], [RV, YS, zg], [-RV, YS, zg], [0, 0, 1], '#b9c5cf');
    for (let k = -4; k <= 4; k++) { const x = k * 1.6, top = YS + Math.sqrt(Math.max(0, RV * RV - x * x)); if (Math.abs(k) < 4) ik.box('paint', x - 0.05, 0, -0.3, x + 0.05, k === 0 ? YS : Math.min(top, YS), -0.15, { color: C.white }); }
    for (const y of [3.05, 4.1, 6.6, 9.2]) ik.box('paint', -RV, y - 0.05, -0.3, RV, y + 0.05, -0.15, { color: C.white });
    ik.box('paint', -RV, 3.05, -0.3, RV, 4.1, -0.17, { color: '#e4e7e8' });
    for (let i = 0; i <= 12; i++) {   // radiating ribs in the arch head
      const a = PI * i / 12; ik.tube('paint', [Math.cos(a) * 0.4, YS + Math.sin(a) * 0.4, -0.22], [Math.cos(a) * RV, YS + Math.sin(a) * RV, -0.22], 0.07, 6, { color: C.white });
    }
    for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n; ik.tube('paint', [RV * Math.cos(a), YS + RV * Math.sin(a), -0.22], [RV * Math.cos(b), YS + RV * Math.sin(b), -0.22], 0.12, 6, { color: C.white }); }
    ik.cyl('paint', 0, YS, -0.22, 0.45, 0.45, 0.2, { color: C.white, rx: PI / 2 });
    ik.entrance({ w: 3.2, h: 2.75, frame: 'metal', frameColor: '#2b2f33', thick: 0.3, r: 1.7 });
    // side walls of the front (white, curtain glass beside the vault on both levels) up to the deck ceiling
    for (const s of [-1, 1]) {
      const x0 = s * RV, x1 = s * W;
      wallS('plaster', x1, 0.1, x0, 0.1, 0, UY, UC, { thick: 0.25, color: C.wall, window: { preset: 'window', color: '#b9c5cf' }, openings: [{ at: 0.5, w: 4.4, y0: 0.6, y1: 4.2 }, { at: 0.5, w: 4.4, y0: 5.8, y1: 9.4 }] });
    }
    // solid behind the arched glass (the entrance keeps its own gap)
    ik.solidBox(-RV, -0.6, -1.7, -0.25, 0, 20); ik.solidBox(1.7, -0.6, RV, -0.25, 0, 20); ik.solidBox(-1.7, -0.6, 1.7, -0.25, 2.8, 20);
  }
  // long walls (both levels): white plaster, a red-brick accent panel, openings into the gyms and the corridor
  const WIN_G = [{ at: 70.5, w: 15.0, y0: 1.2, y1: 3.8 }, { at: 56.5, w: 30.5, y0: 6.0, y1: 9.4 }];
  wallS('plaster', -W, 0, -W, ZS, 0, UY, UC, { thick: 0.3, color: C.wall, window: 'glass', openings: [{ at: 42.8, w: 6.0, y0: 0, y1: 3.4 }, { at: 61.5, w: 3.6, y0: 0, y1: 3.2 }, ...WIN_G] });
  wallS('plaster', W, ZS, W, 0, 0, UY, UC, { thick: 0.3, color: C.wall, window: 'glass', openings: [{ at: ZS - 65.3, w: 3.6, y0: 0, y1: 3.2 }, ...WIN_G.map(o => ({ ...o, at: ZS - o.at - o.w }))] });
  for (const s of [-1, 1]) {
    ik.box('paint', s * (W - 0.16), 0, 8.0, s * (W - 0.2), 4.5, 19.0, { color: C.brick });                 // brick accent behind the lounge
    ik.box('paint', s * (W - 0.16), 0, 50.0, s * (W - 0.2), 4.5, 60.4, { color: C.brick });
  }
  // the decks: a ring round the void at UY (west, east, north and south bridges)
  const VX = VD, VZ0 = 6.8, VZ1 = 85.0;
  const deckM = { preset: 'carpet', color: '#6d737b' };
  ik.floor(deckM, -W, 3.6, -VX, ZS, UY, { thick: 0.45, under: 'ceiling', underColor: '#f2f2ef' });
  ik.floor(deckM, VX, 3.6, W, ZS, UY, { thick: 0.45, under: 'ceiling', underColor: '#f2f2ef' });
  ik.floor(deckM, -VX, 3.6, VX, VZ0, UY, { thick: 0.45, under: 'ceiling', underColor: '#f2f2ef' });
  ik.floor(deckM, -VX, VZ1, VX, ZS, UY, { thick: 0.45, under: 'ceiling', underColor: '#f2f2ef' });
  // slab edges: white fascias round the void with a navy line
  ik.box('paint', -VX - 0.02, UY - 0.75, VZ0, -VX + 0.02, UY - 0.45, VZ1, { color: NAVY });
  ik.box('paint', VX - 0.02, UY - 0.75, VZ0, VX + 0.02, UY - 0.45, VZ1, { color: NAVY });
  ik.box('paint', -VX, UY - 0.75, VZ0 - 0.02, VX, UY - 0.45, VZ0 + 0.02, { color: NAVY });
  ik.box('paint', -VX, UY - 0.75, VZ1 - 0.02, VX, UY - 0.45, VZ1 + 0.02, { color: NAVY });
  // deck ceilings outside the vault, the clerestory strip under the springing
  for (const s of [-1, 1]) {
    ik.ceiling('ceiling', s > 0 ? RV : -W, 0, s > 0 ? W : -RV, ZS, UC, { color: '#f4f4f1' });
    ik.box('paint', s * RV - 0.15, UC - 0.3, 0, s * RV + 0.15, UC, ZS, { color: C.white });
    // daylight strip: glazing between the deck ceiling and the vault
    const x = s * (RV + 0.1);
    quadH('window', [x, UC, 0], [x, UC, ZS], [x, YS, ZS], [x, YS, 0], [-s, 0, 0], '#cfd9e2');
    for (let z = 0; z <= ZS; z += 2.75) ik.box('paint', x - 0.06, UC, z - 0.05, x + 0.06, YS, z + 0.05, { color: C.white });
    // round white columns under the deck edges (lower level) and on the deck (upper)
    for (let z = 12; z < ZS - 2; z += 12.5) { ik.cyl('paint', s * (VX + 0.45), 0, z, 0.3, 0.3, UY - 0.45, { color: C.white, seg: 20, collide: true }); ik.cyl('paint', s * RV, UY, z, 0.25, 0.25, UC - UY, { color: C.white, seg: 16, collide: true }); }
  }
  // the vault: translucent panels (daylight) between white ribs, half-disc ends
  {
    const n = 20, pts = (a, z) => [RV * Math.cos(a), YS + RV * Math.sin(a), z];
    for (let i = 0; i < n; i++) {
      const a = PI * i / n, b = PI * (i + 1) / n, hm = [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0];
      quadH('window', pts(a, 0), pts(b, 0), pts(b, ZS), pts(a, ZS), hm, i % 2 ? '#a9b0b7' : '#a2a9b0');
    }
    for (let z = 0; z <= ZS + 0.01; z += 2.75) for (let i = 0; i < n; i++) {
      const a = PI * i / n, b = PI * (i + 1) / n;
      ik.tube('paint', [(RV - 0.12) * Math.cos(a), YS + (RV - 0.12) * Math.sin(a), z], [(RV - 0.12) * Math.cos(b), YS + (RV - 0.12) * Math.sin(b), z], 0.075, 5, { color: '#f6f6f3' });
    }
    for (const i of [3, 7, 10, 13, 17]) { const a = PI * i / n; ik.tube('paint', [(RV - 0.12) * Math.cos(a), YS + (RV - 0.12) * Math.sin(a), 0], [(RV - 0.12) * Math.cos(a), YS + (RV - 0.12) * Math.sin(a), ZS], 0.05, 5, { color: '#f6f6f3' }); }
    for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n; for (const h of [[0, 0, -1], [0, 0, 1]]) triH('paint', [0, YS, ZS + h[2] * 0.05], [RV * Math.cos(a), YS + RV * Math.sin(a), ZS + h[2] * 0.05], [RV * Math.cos(b), YS + RV * Math.sin(b), ZS + h[2] * 0.05], h, '#eeeeea'); }
    ik.ceilZone([[-RV, 0], [RV, 0], [RV, ZS], [-RV, ZS]], YS + RV - 0.3);
    // a navy banner pair and the Block I banner hanging in the vault
    banner('', -2.6, 9.4, 30.0, 1.4, 4.2, 0, { px: 900, bg: NAVY, draw: (g, w, h) => { g.fillStyle = ORANGE; g.fillRect(0, h * 0.86, w, h * 0.05); g.fillStyle = '#fff'; g.font = `800 ${w * 0.2}px system-ui`; g.textAlign = 'center'; g.save(); g.translate(w / 2, h * 0.45); g.rotate(-PI / 2); g.fillText('CAMPUS REC', 0, w * 0.07); g.restore(); } });
    banner('', 2.6, 9.4, 30.0, 1.4, 4.2, 0, { px: 900, bg: NAVY, draw: (g, w, h) => { g.fillStyle = ORANGE; g.fillRect(0, h * 0.86, w, h * 0.05); g.fillStyle = '#fff'; g.font = `800 ${w * 0.2}px system-ui`; g.textAlign = 'center'; g.save(); g.translate(w / 2, h * 0.45); g.rotate(-PI / 2); g.fillText('ILLINOIS', 0, w * 0.07); g.restore(); } });
    banner('', 0, 11.2, 46.0, 3.0, 3.6, 0, { bg: ORANGE, draw: (g, w, h) => blockI(g, w / 2, h * 0.5, h * 0.78, NAVY, '#ffffff') });
  }

  // ================================================================== ground floor: lounge, Block I, gates, Member Services
  // the Well-Being Lounge
  {
    ik.box('fabric', -8.5, 0.006, 6.5, 8.5, 0.016, 20.5, { color: '#7d8794' });                               // big rug
    const sofa = (x, z, w, ry, c) => ik.sofa(x, z, w, ry, { color: c });
    sofa(-6.5, 9.0, 2.4, 0, '#2b3d63'); sofa(-6.5, 13.2, 2.4, PI, '#2b3d63'); ik.table(-6.5, 11.1, 1.4, 0.7, { h: 0.42, top: 'wood', topColor: '#c8a476' });
    sofa(-1.8, 9.2, 2.2, 0, '#d4662a'); sofa(1.8, 9.2, 2.2, 0, '#5d6b78'); ik.roundTable(0, 11.4, 0.55, { h: 0.45, topColor: '#c8a476' });
    sofa(-2.0, 16.4, 2.0, PI / 2, '#5d6b78'); sofa(2.0, 16.4, 2.0, -PI / 2, '#2b3d63'); ik.table(0, 16.4, 1.2, 0.7, { h: 0.42, ry: PI / 2, topColor: '#c8a476' });
    sofa(6.5, 9.0, 2.4, 0, '#d4662a'); sofa(6.5, 13.2, 2.4, PI, '#5d6b78'); ik.table(6.5, 11.1, 1.4, 0.7, { h: 0.42, topColor: '#c8a476' });
    // study pods along the east wall, a TV wall on the west
    for (const z of [7.0, 10.5, 14.0, 17.5]) { ik.booth(10.4, z - 0.75, 1.5, 0, { color: '#2b3d63' }); ik.booth(10.4, z + 0.75, 1.5, PI, { color: '#2b3d63' }); ik.table(10.4, z, 1.2, 0.7, { topColor: '#e8e4dc' }); }
    for (const z of [7.0, 10.5, 14.0, 17.5]) ik.box('paint', 9.4, 0, z + 1.45, 11.7, 1.6, z + 1.55, { color: '#d9d4c8' });
    ik.box('paint', -11.8, 1.0, 9.6, -11.7, 3.7, 15.4, { color: '#16181b' });
    ik.screen('scores', -11.66, 2.35, 12.5, 5.4, 2.5, { ry: PI / 2, k: 1.25 });
    ik.text('Well-Being Lounge', -11.64, 4.05, 12.5, { w: 4.2, h: 0.45, ry: PI / 2, bg: null, fg: '#ffffff', weight: 600 });
    for (const [x, z] of [[-10.6, 7.0], [-10.6, 18.5], [4.4, 6.0], [-4.4, 6.0], [4.4, 20.0], [-4.4, 20.0]]) ik.plant(x, z, { s: 1.25 });
    banner('Well-Being Lounge', 0, 4.15, 5.2, 3.6, 0.55, PI, { bg: NAVY, fg: '#ffffff' });
  }
  // the Block I: orange, white outline, on a low plinth in the middle of the concourse
  {
    const I = blockIShape(2.5, 0);
    const g = new THREE.ExtrudeGeometry(I, { depth: 0.5, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
    g.translate(0, 0, -0.25); ik.geo({ preset: 'plastic', rough: 0.35 }, g, 0, 0.36, 26.0, { color: ORANGE });
    const o = new THREE.ExtrudeGeometry(blockIShape(2.5, 0.09), { depth: 0.42, bevelEnabled: false });
    o.translate(0, 0, -0.21); ik.geo({ preset: 'plastic', rough: 0.35 }, o, 0, 0.36, 26.0, { color: '#ffffff' });
    ik.box('concrete', -1.35, 0, 25.35, 1.35, 0.36, 26.65, { color: '#8f8c86', collide: true });
    ik.solidBox(-1.0, 25.7, 1.0, 26.3, 0.3, 3.0);
    ik.spot('arc-blocki', 0, 24.2, 'Pose with the Block I', (game) => game.hud.toast('The Block I', 'Click. Orange, two and a half metres tall, and the most photographed thing in the building. Tag it #ARCLife.', 4600), { r: 2.2 });
  }
  // the curved line of eight turnstiles (card readers glowing), glass gates out to the walls
  const GATE = { cx: 0, cz: 43.0, r: 10.0 };
  {
    const a0 = -PI / 2 - 0.56, a1 = -PI / 2 + 0.56, n = 8, P = (a) => [GATE.cx + GATE.r * Math.cos(a), GATE.cz + GATE.r * Math.sin(a)];
    const posts = [];
    for (let i = 0; i <= n; i++) posts.push(a0 + (a1 - a0) * i / n);
    for (let i = 0; i <= n; i++) {
      const [x, z] = P(posts[i]), ry = -(posts[i] + PI / 2);
      ik.boxC('steel', x, 0, z, 0.34, 1.0, 1.1, { ry, color: '#b9bec4', collide: true });
      ik.boxC('plastic', x, 1.0, z, 0.38, 0.04, 1.14, { ry, color: '#202327' });
      ik.boxC('glow', x, 1.045, z, 0.1, 0.01, 0.16, { ry, color: glowC('#4cff9a', 2.2) });
      if (i < n) { // a glass flap from each post into the lane, closed
        const [x2, z2] = P(posts[i] + (a1 - a0) / n * 0.32); ik.boxC('glass', x2, 0.35, z2, 0.02, 0.6, 0.7, { ry: ry + PI / 2 - 0.0 });
      }
    }
    // glass barriers from the end posts to the walls, swing gate at the east end (staff)
    const [xa, za] = P(a0), [xb, zb] = P(a1);
    for (const [x0, z0, x1] of [[xa, za, -W], [xb, zb, W]]) {
      ik.box('glass', Math.min(x0, x1), 0.05, z0 - 0.02, Math.max(x0, x1), 1.1, z0 + 0.02, {});
      ik.box('steel', Math.min(x0, x1), 1.08, z0 - 0.03, Math.max(x0, x1), 1.12, z0 + 0.03, { color: '#b9bec4' });
      ik.solidBox(Math.min(x0, x1), z0 - 0.15, Math.max(x0, x1), z0 + 0.15, 0, 1.2);
    }
    ik.spot('arc-gates', 0, 31.6, 'Swipe your i-card', (game) => game.hud.toast('ARC gates', 'Beep. Green light. Welcome in: cardio and weights upstairs, gyms either side, the pool down the west corridor, climbing at the far end.', 5200), { r: 2.6 });
    banner('Welcome to the ARC', 0, 4.1, 32.8, 4.4, 0.62, PI, { bg: ORANGE, fg: '#ffffff' });
  }
  // Member Services: a long counter on the east side in front of the gates, screens behind
  {
    ik.counter(8.6, 27.0, 8.0, PI / 2, { body: 'wood', bodyColor: '#e9e6df', top: 'marble', topColor: '#f4f2ee', h: 1.08, d: 0.8 });
    ik.box('paint', 8.15, 0.05, 23.0, 8.2, 0.95, 31.0, { color: ORANGE });
    ik.box('paint', 11.75, 0, 21.5, 11.82, 4.5, 32.5, { color: NAVY });
    ik.text('Member Services', 11.7, 3.75, 27.0, { w: 5.0, h: 0.6, ry: -PI / 2, bg: null, fg: '#ffffff' });
    for (const z of [24.0, 27.0, 30.0]) ik.screen(['web', 'slides', 'scores'][Math.round(z) % 3], 11.7, 2.35, z, 2.2, 1.25, { ry: -PI / 2, title: 'Group Fitness Today' });
    ik.text('Member Services', 6.1, 4.1, 27.0, { w: 3.8, h: 0.5, ry: -PI / 2, bg: NAVY, fg: '#ffffff' });
    ik.text('Member Services', 6.1, 4.1, 27.0, { w: 3.8, h: 0.5, ry: PI / 2, bg: NAVY, fg: '#ffffff' });
    for (const z of [22.4, 31.6]) ik.plant(10.6, z, { s: 1.1 });
  }
  // the west side in front of the gates: a hydration station, a campus map, benches
  {
    ik.box('steel', -11.8, 0, 26.0, -11.4, 1.1, 27.4, { color: '#c3c8cc', collide: true });
    ik.box('glow', -11.39, 0.75, 26.3, -11.38, 0.95, 27.1, { color: glowC('#7fd0ff', 1.3) });
    ik.text('', -11.7, 2.4, 30.0, { w: 3.2, h: 1.9, ry: PI / 2, bg: '#f7f5ef', draw: (g, w, h) => { g.fillStyle = NAVY; g.fillRect(0, 0, w, h * 0.16); g.fillStyle = '#fff'; g.font = `700 ${h * 0.1}px system-ui`; g.fillText('ARC Directory', w * 0.05, h * 0.11); g.fillStyle = '#333'; g.font = `500 ${h * 0.065}px system-ui`; ['Upper level  Cardio · Weights · Track', 'Entrance level  Gyms 1-3 · Climbing', 'Concourse  Indoor Pool · Lockers', 'Lower level  Strength · Racquetball'].forEach((s, i) => g.fillText(s, w * 0.05, h * (0.32 + i * 0.17))); g.fillStyle = ORANGE; g.fillRect(0, h * 0.95, w, h * 0.05); } });
    for (const z of [22.0, 33.0]) { ik.box('wood', -11.4, 0.42, z - 1.0, -10.8, 0.48, z + 1.0, { color: '#b98a5a' }); ik.box('steel', -11.3, 0, z - 0.9, -10.9, 0.42, z + 0.9, { color: '#555' }); }
  }

  // ================================================================== upper level: rails, stairs, track, cardio, weights
  {
    const railX = (x, z0, z1) => ik.railing(x, z0, x, z1, UY, { mat: 'steel', h: 1.1 });
    const railZ = (z, x0, x1) => ik.railing(x0, z, x1, z, UY, { mat: 'steel', h: 1.1 });
    // navy top rails over the glass (kit railing draws steel; a navy cap rides on it)
    const cap = (x0, z0, x1, z1) => ik.box('paint', Math.min(x0, x1) - 0.04, UY + 1.08, Math.min(z0, z1) - 0.04, Math.max(x0, x1) + 0.04, UY + 1.16, Math.max(z0, z1) + 0.04, { color: C.rail });
    const SZ0 = 38.0, SZ1 = SZ0 + 8.8, SL = 2.2;                  // the open stairs: up along +z inside the void edges
    for (const s of [-1, 1]) {
      const x = s * VX;
      railX(x, VZ0, SZ1); railX(x, SZ1 + SL, VZ1); cap(x, VZ0, x, SZ1); cap(x, SZ1 + SL, x, VZ1);
      const xs0 = s > 0 ? VX - 2.0 : -VX, xs1 = s > 0 ? VX : -VX + 2.0;
      ik.stairs(xs0, SZ0, xs1, SZ1, 0, UY, '+z', { mat: { preset: 'concrete', color: '#d8d6d0' }, railMat: 'steel' });
      ik.floor({ preset: 'concrete', color: '#d8d6d0' }, xs0, SZ1, xs1, SZ1 + SL, UY, { thick: 0.3 });
      ik.railing(s > 0 ? xs0 : xs1, SZ1, s > 0 ? xs0 : xs1, SZ1 + SL, UY, { mat: 'steel', h: 1.1 });
      ik.railing(xs0, SZ1 + SL, xs1, SZ1 + SL, UY, { mat: 'steel', h: 1.1 });
      ik.box('paint', xs0, 0, SZ0 + 0.3, xs1, 0.02, SZ1, { color: '#cdb38a' });
      ik.text('Upper Level  Cardio · Weights · Track', s * (VX - 1.0), 2.7, SZ0 - 0.4, { w: 2.0, h: 0.45, ry: PI, bg: NAVY, fg: '#fff', lines: ['Upper Level', 'Cardio · Weights · Track'] });
    }
    railZ(VZ0, -VX, VX); cap(-VX, VZ0, VX, VZ0);
    // the south bridge looks over the climbing shaft through dark mesh
    railZ(VZ1, -VX, VX); cap(-VX, VZ1, VX, VZ1);
    ik.railing(-W + 0.3, ZS - 0.05, W - 0.3, ZS - 0.05, UY, { mat: { preset: 'metal', color: '#2a2d31' }, h: 1.15, glass: false });
    // the running track: three lanes round the outside of the ring
    const tr = { preset: 'matte', color: C.track, rough: 0.9 }, line = '#f3efe6';
    const trackRects = [[-W, 3.6, -W + TW, ZS], [W - TW, 3.6, W, ZS], [-W + TW, 3.6, W - TW, 3.6 + TW], [-W + TW, ZS - TW, W - TW, ZS]];
    for (const [x0, z0, x1, z1] of trackRects) ik.box(tr, x0, UY + 0.002, z0, x1, UY + 0.012, z1, {});
    for (const k of [0.9, 1.8]) {
      strip('paint', -W + k, 3.6 + k, -W + k, ZS - k, 0.05, UY + 0.014, line); strip('paint', W - k, 3.6 + k, W - k, ZS - k, 0.05, UY + 0.014, line);
      strip('paint', -W + k, 3.6 + k, W - k, 3.6 + k, 0.05, UY + 0.014, line); strip('paint', -W + k, ZS - k, W - k, ZS - k, 0.05, UY + 0.014, line);
    }
    for (const s of [-1, 1]) strip('paint', s * (W - TW), 3.6 + TW, s * (W - TW), ZS - TW, 0.08, UY + 0.014, line);
    strip('paint', -W + TW, 3.6 + TW, W - TW, 3.6 + TW, 0.08, UY + 0.014, line); strip('paint', -W + TW, ZS - TW, W - TW, ZS - TW, 0.08, UY + 0.014, line);
    ik.text('', -W + TW / 2, UY + 0.016, 60.0, { w: TW * 0.9, h: 1.6, ry: 0, bg: null, draw: (g, w, h) => { g.fillStyle = '#fff'; g.font = `800 ${h * 0.3}px system-ui`; g.textAlign = 'center'; g.fillText('9 LAPS', w / 2, h * 0.45); g.font = `600 ${h * 0.16}px system-ui`; g.fillText('= 1 MILE', w / 2, h * 0.72); } }).rotation.set(-PI / 2, 0, PI);
    // the outer walls up here: glass into the gyms (WIN_G), a navy band
    for (const s of [-1, 1]) ik.box('paint', s * (W - 0.17), UY, 3.6, s * (W - 0.2), UY + 0.6, ZS, { color: NAVY });
    // west deck: treadmills facing the void; east deck: bikes and ellipticals, then the weights
    const treadmill = (x, z) => {
      ik.box('plastic', x - 0.95, UY, z - 0.4, x + 0.95, UY + 0.2, z + 0.4, { color: '#2a2c30', collide: [UY, UY + 0.2] });
      ik.box('matte', x - 0.85, UY + 0.2, z - 0.25, x + 0.85, UY + 0.215, z + 0.25, { color: '#111214' });
      for (const s of [-1, 1]) { ik.tube('metal', [x + 0.7, UY + 0.2, z + s * 0.36], [x + 0.85, UY + 1.35, z + s * 0.33], 0.03, 6, { color: '#9aa0a6' }); ik.tube('metal', [x + 0.2, UY + 1.0, z + s * 0.36], [x + 0.78, UY + 1.15, z + s * 0.34], 0.022, 6, { color: '#9aa0a6' }); }
      ik.boxC('plastic', x + 0.86, UY + 1.3, z, 0.12, 0.34, 0.66, { color: '#222', ry: 0 });
      ik.boxC('glow', x + 0.795, UY + 1.36, z, 0.01, 0.22, 0.4, { color: glowC('#5fb4ff', 1.3) });
      ik.solidBox(x - 0.95, z - 0.42, x + 0.95, z + 0.42, UY + 0.2, UY + 1.5);
    };
    const bike = (x, z, face) => {   // face: +1 rider faces +x
      ik.box('steel', x - 0.55, UY, z - 0.28, x + 0.55, UY + 0.06, z + 0.28, { color: '#33363b' });
      ik.cyl('metal', x + face * 0.35, UY + 0.3, z, 0.24, 0.24, 0.06, { color: '#b9bec4', rx: PI / 2 });
      ik.tube('metal', [x - face * 0.25, UY + 0.06, z], [x - face * 0.15, UY + 0.95, z], 0.04, 6, { color: '#2a2c30' });
      ik.tube('metal', [x + face * 0.3, UY + 0.06, z], [x + face * 0.4, UY + 1.15, z], 0.04, 6, { color: '#2a2c30' });
      ik.boxC('leather', x - face * 0.15, UY + 0.95, z, 0.28, 0.06, 0.2, { color: '#1d1d1f' });
      ik.boxC('metal', x + face * 0.42, UY + 1.15, z, 0.1, 0.04, 0.5, { color: '#2a2c30' });
      ik.boxC('glow', x + face * 0.46, UY + 1.25, z, 0.02, 0.12, 0.18, { color: glowC(ORANGE, 1.4) });
      ik.solidBox(x - 0.55, z - 0.3, x + 0.55, z + 0.3, UY, UY + 1.2);
    };
    for (let i = 0; i < 22; i++) treadmill(-7.75, 10.0 + i * 1.25);
    for (let i = 0; i < 12; i++) { const z = 41.0 + (i < 5 ? 0 : 3.6) + i * 1.25; if (Math.abs(z - 49.5) < 0.7) continue; treadmill(-7.75, z); }
    for (let i = 0; i < 20; i++) bike(7.6, 10.0 + i * 1.3, -1);
    // weights: rubber floor, dumbbell racks along the wall, benches, squat racks
    ik.box('matte', W - TW - 4.4, UY + 0.003, 50.5, W - TW - 0.1, UY + 0.02, 83.5, { color: '#25272a' });
    ik.box('matte', -W + TW + 0.1, UY + 0.003, 66.0, -W + TW + 4.4, UY + 0.02, 83.5, { color: '#25272a' });
    const rack = (x, z0, z1) => {
      ik.box('steel', x - 0.3, UY, z0, x + 0.3, UY + 0.75, z1, { color: '#3a3d42', collide: true });
      for (let z = z0 + 0.25; z < z1 - 0.1; z += 0.34) { const r = 0.06 + ((z * 7) % 3) * 0.015; for (const y of [UY + 0.8, UY + 0.45]) { ik.cyl('metal', x - 0.18, y, z, r, r, 0.08, { color: '#1b1c1e', rz: PI / 2 }); ik.cyl('metal', x + 0.18, y, z, r, r, 0.08, { color: '#1b1c1e', rz: PI / 2 }); ik.tube('chrome', [x - 0.15, y, z], [x + 0.15, y, z], 0.015, 5); } }
    };
    rack(W - TW - 0.5, 52.0, 63.0); rack(W - TW - 0.5, 66.0, 76.0);
    const bench = (x, z, ry = 0) => { ik.boxC('leather', x, UY + 0.4, z, 0.32, 0.08, 1.2, { ry, color: '#16181b' }); ik.boxC('steel', x, UY, z, 0.08, 0.4, 1.0, { ry, color: '#4a4e54' }); };
    for (const z of [54.0, 57.5, 66.0, 70.0, 78.0]) bench(W - TW - 2.9, z);
    const squat = (x, z) => {
      for (const [dx, dz] of [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55]]) ik.boxC('steel', x + dx, UY, z + dz, 0.08, 2.3, 0.08, { color: '#c24a1e' });
      ik.boxC('steel', x, UY + 2.27, z, 1.3, 0.06, 1.2, { color: '#c24a1e' });
      ik.tube('chrome', [x - 1.1, UY + 1.45, z - 0.55], [x + 1.1, UY + 1.45, z - 0.55], 0.02, 6);
      for (const s of [-1, 1]) ik.cyl('metal', x + s * 0.95, UY + 1.45, z - 0.55, 0.22, 0.22, 0.06, { color: '#1b1c1e', rz: PI / 2 });
      ik.solidBox(x - 0.7, z - 0.65, x + 0.7, z + 0.65, UY, UY + 2.3);
    };
    for (const z of [68.5, 72.5, 76.5, 80.5]) squat(-W + TW + 2.3, z);
    for (const z of [80.5]) squat(W - TW - 2.3, z);
    // TVs over the cardio rows, facing the machines
    for (let i = 0; i < 6; i++) {
      const z = 12.0 + i * 5.6;
      const tx = RV + 0.25;
      ik.box('plastic', -tx - 0.05, UY + 2.35, z - 0.9, -tx, UY + 3.4, z + 0.9, { color: '#111' });
      ik.screen(['scores', 'web', 'slides'][i % 3], -tx - 0.06, UY + 2.88, z, 1.7, 0.95, { ry: -PI / 2, seed: i, title: 'Big Ten Network' });
      ik.box('plastic', tx, UY + 2.35, z - 0.9, tx + 0.05, UY + 3.4, z + 0.9, { color: '#111' });
      ik.screen(['web', 'scores', 'slides'][i % 3], tx + 0.06, UY + 2.88, z, 1.7, 0.95, { ry: PI / 2, seed: i + 3, title: 'Spin class 5:30 pm' });
      ik.tube('metal', [-tx + 0.02, UY + 3.4, z], [-tx + 0.02, UC, z], 0.02, 4); ik.tube('metal', [tx - 0.02, UY + 3.4, z], [tx - 0.02, UC, z], 0.02, 4);
    }
    // glowing ceiling strips over the decks
    for (const s of [-1, 1]) for (let z = 8; z < ZS - 2; z += 7) ik.lightPanel(s * 9.3, UC - 0.02, z + 2.5, 0.25, 5.0, { k: 2.6 });
    for (const s of [-1, 1]) for (let z = 8; z < ZS - 2; z += 7) ik.lightPanel(s * 8.6, UY - 0.47, z + 2.5, 0.22, 4.5, { k: 2.4 });
  }

  // ================================================================== the climbing wall at the semicircular south end
  const AP = { cz: ZS, r: W };                         // apse: centre (0, 88), radius 12, back at z = 100
  const climb = { surf: null };
  {
    const H = 13.2, nA = 26, nY = 9, a0 = 0.0, a1 = PI;
    // floor (rubber), the shaft's white walls above the rock, a flat white ceiling at 14 with skylights
    ik.floor({ preset: 'matte', color: '#33435a' }, -W, ZS, W, ZS + W, 0);
    ik.ceiling('paint', -W, ZS, W, ZS + W, 14.2, { color: '#f4f4f1' });
    for (const [x, z] of [[-4, 94], [4, 94], [0, 97.5]]) ik.lightPanel(x, 14.18, z, 2.2, 2.2, { k: 3.0 });
    // the end of the vault and the deck ceilings above the shaft opening
    ik.box('paint', -W, UC, ZS - 0.1, -RV, 14.2, ZS + 0.1, { color: C.white }); ik.box('paint', RV, UC, ZS - 0.1, W, 14.2, ZS + 0.1, { color: C.white });
    // the sculpted rock: a grid on the half circle, pushed in and out (seeded), grey and tan facets
    const disp = []; for (let j = 0; j <= nY; j++) { disp.push([]); for (let i = 0; i <= nA; i++) disp[j].push(j === 0 || i === 0 || i === nA ? 0 : 0.15 + rnd() * 0.75); }
    const surf = (i, j) => { const a = a0 + (a1 - a0) * i / nA, y = H * j / nY, r = AP.r - 0.2 - disp[j][i]; return [r * Math.cos(a), y, AP.cz + r * Math.sin(a)]; };
    climb.surf = (a, y) => {   // a point on the rock at angle a, height y (bilinear in the grid), and the inward normal
      const fi = (a - a0) / (a1 - a0) * nA, fj = y / H * nY, i = Math.max(0, Math.min(nA - 1, Math.floor(fi))), j = Math.max(0, Math.min(nY - 1, Math.floor(fj))), u = fi - i, v = fj - j;
      const d = disp[j][i] * (1 - u) * (1 - v) + disp[j][i + 1] * u * (1 - v) + disp[j + 1][i] * (1 - u) * v + disp[j + 1][i + 1] * u * v, r = AP.r - 0.2 - d;
      return [r * Math.cos(a), y, AP.cz + r * Math.sin(a)];
    };
    const ROCK = ['#8f8a82', '#9c968c', '#a89f90', '#857f77', '#b3a690', '#7c7871'];
    for (let j = 0; j < nY; j++) for (let i = 0; i < nA; i++) {
      const p00 = surf(i, j), p10 = surf(i + 1, j), p11 = surf(i + 1, j + 1), p01 = surf(i, j + 1), a = a0 + (a1 - a0) * (i + 0.5) / nA, h = [-Math.cos(a), 0, -Math.sin(a)];
      const c1 = ROCK[Math.floor(rnd() * ROCK.length)], c2 = ROCK[Math.floor(rnd() * ROCK.length)];
      // two triangles, each its own tone (reads as facets)
      triH('concrete', p00, p01, p11, h, c1);
      triH('concrete', p00, p11, p10, h, c2);
    }
    // the shaft wall behind and above the rock
    for (let i = 0; i < nA; i++) {
      const a = a0 + (a1 - a0) * i / nA, b = a0 + (a1 - a0) * (i + 1) / nA, r = AP.r, h = [-Math.cos((a + b) / 2), 0, -Math.sin((a + b) / 2)];
      quadH('paint', [r * Math.cos(a), H - 0.05, AP.cz + r * Math.sin(a)], [r * Math.cos(b), H - 0.05, AP.cz + r * Math.sin(b)], [r * Math.cos(b), 14.2, AP.cz + r * Math.sin(b)], [r * Math.cos(a), 14.2, AP.cz + r * Math.sin(a)], h, C.white);
      // collision: the wall's chord
      const ra = AP.r - 1.0, pa = [ra * Math.cos(a), AP.cz + ra * Math.sin(a)], pb = [ra * Math.cos(b), AP.cz + ra * Math.sin(b)], o = 0.6;
      ik.solid([pa, pb, [pb[0] * (1 + o / ra), AP.cz + (pb[1] - AP.cz) * (1 + o / ra)], [pa[0] * (1 + o / ra), AP.cz + (pa[1] - AP.cz) * (1 + o / ra)]], 0, 14);
    }
    // holds: bright resin blobs in route colours
    const HOLD = ['#ff3b6b', '#2fd06b', '#ffd400', '#ff8a1c', '#2f8bff', '#a05cff', '#111111', '#ffffff'];
    for (let k = 0; k < 220; k++) {
      const a = 0.12 + rnd() * (PI - 0.24), y = 0.4 + rnd() * (H - 1.2), p = climb.surf(a, y), s = 0.06 + rnd() * 0.1;
      const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.7 + rnd() * 0.5, 1);
      ik.geo('plastic', g, p[0] - Math.cos(a) * 0.04, p[1], p[2] - Math.sin(a) * 0.04, { color: HOLD[k % HOLD.length] });
    }
    // top anchors along the rim
    for (const a of [0.55, 0.95, 1.35, 1.75, 2.15, 2.55]) { const p = climb.surf(a, H - 0.3); ik.box('chrome', p[0] - 0.08, p[1], p[2] - 0.08, p[0] + 0.08, p[1] + 0.12, p[2] + 0.08, {}); }
    ik.text('Climbing Wall', 0, 12.6, ZS - 0.12, { w: 3.6, h: 0.55, ry: PI, bg: NAVY, fg: '#ffffff' });
    // crash pads under the bouldering end
    for (const [x, z] of [[-8.6, 93.0], [8.6, 93.0]]) ik.box('fabric', x - 1.6, 0, z - 1.2, x + 1.6, 0.35, z + 1.2, { color: '#2d3f73' });
  }

  // ================================================================== a basketball gym (two courts across, running along z)
  function gym(x0, z0, x1, z1, o = {}) {
    const H = 10.0, inner = o.inner;   // inner: the side facing the spine (no windows)
    ik.floor({ preset: 'oak', color: '#e6c08f' }, x0, z0, x1, z1, 0);
    ik.ceiling('paint', x0, z0, x1, z1, H, { color: '#f3f3f0' });
    const buff = '#cdb48c', block = '#d9c9a6';
    // walls: block wainscot, buff brick above, tall narrow windows between pilasters on the outside walls
    const sides = o.walls || {};
    for (const [k, ax, az, bx, bz] of [['s', x0, z0, x1, z0], ['n', x1, z1, x0, z1], ['w', x1, z0, x1, z1], ['e', x0, z1, x0, z0]]) {
      const sd = sides[k] || {}; if (sd.skip) continue;
      const L = Math.hypot(bx - ax, bz - az), ops = (sd.doors || []).map(d => ({ at: d.at, w: d.w, y0: 0, y1: d.h || 3.2 }));
      if (sd.windows) for (let u = 3.0; u < L - 2.5; u += 4.5) ops.push({ at: u, w: 1.2, y0: 3.0, y1: 8.6 });
      for (const wv of sd.view || []) ops.push(wv);
      const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx, off = 0.18;
      (sd.view ? (...a) => wallS(a[0], a[1], a[2], a[3], a[4], a[5], 5.0, a[6], a[7]) : (...a) => ik.wall(...a))('plaster', ax + nx * off, az + nz * off, bx + nx * off, bz + nz * off, 0, H, { thick: 0.3, color: buff, window: sd.view ? 'glass' : { preset: 'window', color: '#aeb9c2' }, openings: ops });
      // wainscot and pilasters on the inner face
      const P = (u, d) => [ax + dx * u - nx * d, az + dz * u - nz * d];
      for (let u = 0; u < L; u += 4.5) {
        const [px, pz] = P(u + 0.75, 0.0); if (u + 0.75 > L - 0.5) break;
        ik.boxC('plaster', px - nx * 0.08, 0, pz - nz * 0.08, Math.abs(dx) > 0.5 ? 0.5 : 0.2, H - 0.6, Math.abs(dz) > 0.5 ? 0.5 : 0.2, { color: '#c3a87f' });
      }
      const [w0x, w0z] = P(0, 0.05), [w1x, w1z] = P(L, 0.05);
      const skipDoors = (sd.doors || []).length || (sd.view || []).some(v => v.y0 < 2.4);
      if (!skipDoors) ik.box('plaster', Math.min(w0x, w1x), 0, Math.min(w0z, w1z), Math.max(w0x, w1x) + (Math.abs(dz) > 0.5 ? 0.04 : 0), 2.4, Math.max(w0z, w1z) + (Math.abs(dx) > 0.5 ? 0.04 : 0), { color: block });
    }
    // black steel trusses across x, ducts along z, linear LEDs
    const nT = Math.max(2, Math.round((z1 - z0) / 6.5));
    for (let i = 1; i < nT; i++) {
      const z = z0 + (z1 - z0) * i / nT;
      ik.box('metal', x0, 8.55, z - 0.08, x1, 8.7, z + 0.08, { color: '#1d1f22' }); ik.box('metal', x0, 9.65, z - 0.08, x1, 9.8, z + 0.08, { color: '#1d1f22' });
      const nd = Math.round((x1 - x0) / 1.6);
      for (let k = 0; k < nd; k++) { const xa = x0 + (x1 - x0) * k / nd, xb = x0 + (x1 - x0) * (k + 1) / nd; ik.tube('metal', [xa, k % 2 ? 9.65 : 8.7, z], [xb, k % 2 ? 8.7 : 9.65, z], 0.035, 4, { color: '#1d1f22' }); }
      for (let k = 0; k < 3; k++) ik.lightPanel(x0 + (x1 - x0) * (k + 0.5) / 3, 8.5, z, 4.2, 0.18, { k: 3.4 });
    }
    for (const fx of [0.3, 0.7]) ik.cyl('metal', x0 + (x1 - x0) * fx, 9.1, (z0 + z1) / 2, 0.42, 0.42, z1 - z0 - 0.6, { color: '#55595e', rx: PI / 2, seg: 12 });
    // two courts: maple with black lines and orange keys
    const CL = 28.65, CW = 15.24, gap = 1.8, cw = 2 * CW + gap, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
    const hoops = [];
    for (const k of [-1, 1]) {
      const cx = xm + k * (CW + gap) / 2, cz = zm, B = '#1a1a1a', Or = '#e2581b', y = 0.004, lw = 0.05;
      strip('matte', cx - CW / 2, cz - CL / 2, cx + CW / 2, cz - CL / 2, lw, y, B); strip('matte', cx - CW / 2, cz + CL / 2, cx + CW / 2, cz + CL / 2, lw, y, B);
      strip('matte', cx - CW / 2, cz - CL / 2, cx - CW / 2, cz + CL / 2, lw, y, B); strip('matte', cx + CW / 2, cz - CL / 2, cx + CW / 2, cz + CL / 2, lw, y, B);
      strip('matte', cx - CW / 2, cz, cx + CW / 2, cz, lw, y, B); arcStrip('matte', cx, cz, 1.83, 0, 2 * PI, lw, y, B, 28);
      ik.cyl('matte', cx, 0.001, cz, 0.6, 0.6, 0.003, { color: Or, seg: 24 });
      for (const e of [-1, 1]) {
        const bz = cz + e * CL / 2, hz = bz - e * 1.575, ftz = bz - e * 5.79;
        ik.box('matte', cx - 2.44, 0.002, Math.min(bz, ftz), cx + 2.44, 0.003, Math.max(bz, ftz), { color: Or });
        for (const sx of [-2.44, 2.44]) strip('matte', cx + sx, bz, cx + sx, ftz, lw, y, B);
        strip('matte', cx - 2.44, ftz, cx + 2.44, ftz, lw, y, B);
        arcStrip('matte', cx, ftz, 1.83, 0, 2 * PI, lw, y, B, 24);
        const r3 = 6.75, sx3 = 6.6, ang = Math.asin(Math.min(1, sx3 / r3)), zc = hz - e * r3 * Math.cos(ang);
        for (const s of [-1, 1]) strip('matte', cx + s * sx3, bz, cx + s * sx3, zc, lw, y, B);
        arcStrip('matte', cx, hz, r3, e > 0 ? -PI / 2 - ang : PI / 2 - ang, e > 0 ? -PI / 2 + ang : PI / 2 + ang, lw, y, B, 28);
        // the ceiling-hung glass backboard, orange rim and net, struts to the truss
        const bbz = bz - e * 1.22;
        ik.box('glass', cx - 0.915, 2.9, bbz - 0.015, cx + 0.915, 3.97, bbz + 0.015, {});
        for (const [xa, ya, xb, yb] of [[-0.915, 2.9, 0.915, 2.95], [-0.915, 3.92, 0.915, 3.97], [-0.915, 2.9, -0.87, 3.97], [0.87, 2.9, 0.915, 3.97], [-0.3, 3.05, 0.3, 3.08], [-0.3, 3.4, 0.3, 3.43], [-0.3, 3.05, -0.28, 3.43], [0.28, 3.05, 0.3, 3.43]]) ik.box('paint', cx + xa, ya, bbz - 0.02, cx + xb, yb, bbz + 0.02, { color: xa === -0.3 || xa === 0.28 || ya === 3.05 || ya === 3.4 ? '#ffffff' : '#1d1f22' });
        const rz = bbz - e * 0.38;
        ik.geo('metal', new THREE.TorusGeometry(0.23, 0.012, 6, 20), cx, 3.05, rz, { rx: PI / 2, color: '#ff5a14' });
        ik.geo('fabric', new THREE.CylinderGeometry(0.23, 0.14, 0.42, 12, 1, true), cx, 2.84, rz, { color: '#f4f4f4' });
        ik.box('metal', cx - 0.04, 3.0, Math.min(bbz, rz), cx + 0.04, 3.06, Math.max(bbz, rz), { color: '#ff5a14' });
        for (const s of [-1, 1]) ik.tube('metal', [cx + s * 0.8, 3.97, bbz], [cx + s * 1.6, 8.6, bbz + e * 1.6], 0.05, 6, { color: '#1d1f22' });
        ik.tube('metal', [cx, 3.97, bbz], [cx, 8.6, bbz], 0.06, 6, { color: '#1d1f22' });
        // navy wall pads behind the basket
        ik.box('fabric', cx - 3.2, 0.3, e > 0 ? z1 - 0.12 : z0 + 0.06, cx + 3.2, 2.1, e > 0 ? z1 - 0.06 : z0 + 0.12, { color: NAVY });
        hoops.push({ x: cx, y: 3.05, z: rz, e });
      }
    }
    void cw;
    // a navy divider curtain, rolled up between the courts; a shot clock on each end wall
    ik.box('fabric', xm - 0.15, 8.0, z0 + 0.5, xm + 0.15, 8.5, z1 - 0.5, { color: NAVY });
    if (o.name) {
      ik.text(o.name, o.signX ?? xm, 7.2, o.signZ ?? z0 + 0.12, { w: 4.2, h: 1.0, ry: o.signRy ?? 0, bg: NAVY, fg: '#ffffff', lines: [o.name] });
      ik.screen('scores', xm, 6.0, z1 - 0.15, 3.2, 1.6, { ry: PI, k: 1.3 });
    }
    return { hoops };
  }
  // Gym 2 (east, OSM), Gym 3 (west, moved a little north of OSM so the pool corridor passes in front)
  const G2 = { x0: W + 0.3, x1: 52.0, z0: 57.0, z1: 93.4 }, G3 = { x0: -49.6, x1: -W - 0.3, z0: 49.6, z1: 88.0 };
  const g2 = gym(G2.x0, G2.z0, G2.x1, G2.z1, { name: 'GYM 2', signZ: G2.z0 + 0.12, walls: {
    e: { doors: [{ at: G2.z1 - 65.3, w: 3.6 }], view: [{ at: G2.z1 - 85.5, w: 15.0, y0: 1.2, y1: 3.8 }, { at: G2.z1 - 87.0, w: 30.0, y0: 6.0, y1: 9.4 }] },
    w: { windows: true }, n: { windows: true }, s: {} } });
  const g3 = gym(G3.x0, G3.z0, G3.x1, G3.z1, { name: 'GYM 3', signZ: G3.z0 + 0.12, walls: {
    w: { doors: [{ at: 61.5 - G3.z0, w: 3.6 }], view: [{ at: 70.5 - G3.z0, w: 15.0, y0: 1.2, y1: 3.8 }, { at: 56.5 - G3.z0, w: 30.5, y0: 6.0, y1: 9.4 }] },
    e: {}, n: { windows: true }, s: { view: [{ at: 4.0, w: 9.0, y0: 1.0, y1: 3.2 }, { at: 15.0, w: 9.0, y0: 1.0, y1: 3.2 }, { at: 26.0, w: 9.0, y0: 1.0, y1: 3.2 }] } } });

  // ================================================================== the corridor to the pool, behind the outdoor pool's curtain wall
  const CZ0 = 42.6, CZ1 = 49.3, CX0 = -67.0, CH = 3.6;
  {
    ik.floor({ preset: 'terrazzo', color: '#b4afa6', rough: 0.55 }, CX0, CZ0, -W, CZ1, 0);
    for (const z of [CZ0 + 1.2, CZ1 - 1.2]) ik.box('paint', CX0, 0.002, z - 0.06, -W, 0.005, z + 0.06, { color: '#2b3d63' });
    ik.ceiling('ceiling', CX0, CZ0, -W, CZ1, CH, { color: '#f2f2ee' });
    // north: the blue-tinted curtain wall (the outdoor pool beyond)
    quadH('window', [CX0, 0.3, CZ0 - 0.15], [-W, 0.3, CZ0 - 0.15], [-W, CH, CZ0 - 0.15], [CX0, CH, CZ0 - 0.15], [0, 0, 1], '#a9c8e6');
    for (let x = CX0; x <= -W; x += 1.55) ik.box('paint', x - 0.05, 0, CZ0 - 0.14, x + 0.05, CH, CZ0, { color: '#e6e8e8' });
    ik.box('paint', CX0, 0, CZ0 - 0.15, -W, 0.3, CZ0, { color: '#e6e8e8' }); ik.box('paint', CX0, 2.2, CZ0 - 0.14, -W, 2.3, CZ0, { color: '#e6e8e8' });
    ik.solidBox(CX0, CZ0 - 0.5, -W, CZ0, 0, CH);
    // south: lockers and the view into Gym 3; plain wall west of the gym
    ik.wall('plaster', CX0, CZ1 + 0.15, G3.x0 - 0.3, CZ1 + 0.15, 0, CH, { thick: 0.3, color: '#f2f1ec' });
    for (const [x, t] of [[CX0 + 4.8, "Women's Locker Room"], [CX0 + 11.8, "Men's Locker Room"]]) {
      ik.box('wood', x - 0.85, 0, CZ1 - 0.04, x + 0.85, 2.45, CZ1 - 0.01, { color: '#7a5a3c' });
      ik.box('metal', x - 0.95, 2.45, CZ1 - 0.05, x + 0.95, 2.55, CZ1 - 0.01, { color: '#9aa0a6' });
      ik.box('chrome', x - 0.05, 0.95, CZ1 - 0.1, x + 0.05, 1.25, CZ1 - 0.04, {});
      ik.text(t, x, 2.75, CZ1, { w: 2.2, h: 0.34, ry: PI, bg: NAVY, fg: '#ffffff' });
    }
    // lockers along the wall between the doors
    for (let x = CX0 + 6.0; x < CX0 + 10.4; x += 0.45) ik.box('metal', x, 0, CZ1 - 0.45, x + 0.43, 1.9, CZ1 - 0.02, { color: x % 0.9 < 0.45 ? '#2d4f8a' : '#335a99', collide: true });
    for (let x = -60; x < -W - 2; x += 6.2) ik.lightPanel(x, CH - 0.01, (CZ0 + CZ1) / 2, 0.3, 4.0, { k: 3.0 });
    ik.text('Indoor Pool', -W + 0.17, 4.0, 45.8, { w: 3.4, h: 0.5, ry: PI / 2, bg: NAVY, fg: '#ffffff', lines: ['Indoor Pool · Lockers  →'] });
    ik.fridge(-36.1, CZ1 - 0.4, 0.9, PI); ik.fridge(-35.1, CZ1 - 0.4, 0.9, PI);
    ik.text('Campus Rec', -51.5, 2.0, CZ1 - 0.02, { w: 3.0, h: 1.4, ry: PI, bg: ORANGE, fg: '#fff', lines: ['Intramurals', 'sign-ups open'] });
  }

  // ================================================================== the indoor pool hall (concourse level)
  const PD = -4.5, PX0 = -104.0, PX1 = -67.0, PZ0 = 33.0, PZ1 = 109.0, PH = 9.0, GX = -74.0;
  const POOL = { x0: -100.0, x1: -77.0, z0: 46.0, z1: 96.0 }, WELL = { x0: -98.0, x1: -80.0, z0: 97.6, z1: 107.4 };
  const WY = PD - 0.22;
  const swimmers = [];
  {
    const buffW = '#e0b584', tileD = '#dfe3e2';
    // deck (light tile) round the two basins, the basins themselves (tiled walls, lane stripes), the water
    for (const [x0, z0, x1, z1] of rectMinus(PX0, PZ0, GX, PZ1, [[POOL.x0, POOL.z0, POOL.x1, POOL.z1], [WELL.x0, WELL.z0, WELL.x1, WELL.z1]])) ik.floor({ preset: 'tile', color: tileD }, x0, z0, x1, z1, PD, { ceilBelow: false });
    ik.floorZone([[PX0, PZ0], [GX, PZ0], [GX, PZ1], [PX0, PZ1]], PD);
    for (const [B, depth] of [[POOL, 1.9], [WELL, 3.8]]) {
      const fy = PD - depth;
      ik.quad({ preset: 'tile', color: '#5fb3c4', rough: 0.7 }, [B.x0, fy, B.z0], [B.x0, fy, B.z1], [B.x1, fy, B.z1], [B.x1, fy, B.z0]);
      quadH({ preset: 'tile', color: '#8fcfdb' }, [B.x0, fy, B.z0], [B.x1, fy, B.z0], [B.x1, PD, B.z0], [B.x0, PD, B.z0], [0, 0, 1]);
      quadH({ preset: 'tile', color: '#8fcfdb' }, [B.x0, fy, B.z1], [B.x1, fy, B.z1], [B.x1, PD, B.z1], [B.x0, PD, B.z1], [0, 0, -1]);
      quadH({ preset: 'tile', color: '#8fcfdb' }, [B.x0, fy, B.z0], [B.x0, fy, B.z1], [B.x0, PD, B.z1], [B.x0, PD, B.z0], [1, 0, 0]);
      quadH({ preset: 'tile', color: '#8fcfdb' }, [B.x1, fy, B.z0], [B.x1, fy, B.z1], [B.x1, PD, B.z1], [B.x1, PD, B.z0], [-1, 0, 0]);
      // a dark tile line at the waterline, a gutter lip
      for (const [a, b, h] of [[[B.x0, B.z0], [B.x1, B.z0], [0, 0, 1]], [[B.x0, B.z1], [B.x1, B.z1], [0, 0, -1]], [[B.x0, B.z0], [B.x0, B.z1], [1, 0, 0]], [[B.x1, B.z0], [B.x1, B.z1], [-1, 0, 0]]]) {
        const o = 0.01;
        quadH('tile', [a[0] + h[0] * o, PD - 0.18, a[1] + h[2] * o], [b[0] + h[0] * o, PD - 0.18, b[1] + h[2] * o], [b[0] + h[0] * o, PD - 0.04, b[1] + h[2] * o], [a[0] + h[0] * o, PD - 0.04, a[1] + h[2] * o], h, '#1f3d74');
      }
      ik.solid([[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]], PD - 6, PD + 1.2);
      ik.quad({ clear: 0.55, rough: 0.22, color: '#3aa9c0' }, [B.x0, WY, B.z0], [B.x0, WY, B.z1], [B.x1, WY, B.z1], [B.x1, WY, B.z0]);
    }
    // eight lanes along z: floor stripes with T's, lane ropes, starting blocks, backstroke flags
    const LX0 = POOL.x0 + 1.5, LW = 2.5;
    for (let k = 0; k < 8; k++) {
      const cx = LX0 + LW * (k + 0.5), fy = PD - 1.9 + 0.004;
      strip('matte', cx, POOL.z0 + 2.0, cx, POOL.z1 - 2.0, 0.25, fy, '#1d2f5a');
      for (const z of [POOL.z0 + 2.0, POOL.z1 - 2.0]) strip('matte', cx - 0.5, z, cx + 0.5, z, 0.25, fy, '#1d2f5a');
      ik.text(String(k + 1), cx, PD + 0.38, POOL.z0 - 0.62, { w: 0.4, h: 0.3, ry: PI, bg: NAVY, fg: '#ffffff' });
      ik.box('plastic', cx - 0.25, PD, POOL.z0 - 0.75, cx + 0.25, PD + 0.7, POOL.z0 - 0.2, { color: '#f2f2f2', collide: true });
      ik.box('plastic', cx - 0.27, PD + 0.7, POOL.z0 - 0.8, cx + 0.27, PD + 0.76, POOL.z0 - 0.15, { color: k % 2 ? ORANGE : NAVY });
    }
    const RC = ['#1d3a7a', '#ffffff', '#f26a21', '#ffffff'];
    for (let k = 1; k < 8; k++) {
      const x = LX0 + LW * k, n = 30;
      for (let i = 0; i < n; i++) { const za = POOL.z0 + 0.2 + (POOL.z1 - POOL.z0 - 0.4) * i / n, zb = POOL.z0 + 0.2 + (POOL.z1 - POOL.z0 - 0.4) * (i + 1) / n; ik.box('plastic', x - 0.06, WY - 0.03, za, x + 0.06, WY + 0.06, zb, { color: i < 3 || i >= n - 3 ? '#f26a21' : RC[i % 4] }); }
    }
    for (const z of [POOL.z0 + 5, POOL.z1 - 5]) {
      for (const x of [POOL.x0 - 0.8, POOL.x1 + 0.8]) ik.cyl('steel', x, PD, z, 0.04, 0.04, 2.3, { seg: 6 });
      ik.tube('paint', [POOL.x0 - 0.8, PD + 2.2, z], [POOL.x1 + 0.8, PD + 2.2, z], 0.012, 4, { color: '#ffffff' });
      for (let i = 0; i < 30; i++) { const x = POOL.x0 - 0.5 + (POOL.x1 - POOL.x0 + 1.0) * i / 30; ik.geo({ preset: 'fabric', side: 'double' }, new THREE.CircleGeometry(0.28, 3), x, PD + 1.98, z, { color: i % 2 ? ORANGE : NAVY, rz: PI / 2 * 3 }); }
    }
    // the diving well: 1 m and 3 m springboards from the south deck
    for (const [x, h] of [[-92.5, 1.0], [-85.5, 3.0]]) {
      ik.box('concrete', x - 0.9, PD, WELL.z1 + 0.2, x + 0.9, PD + h - 0.08, PZ1, { color: '#e8e6e0', collide: true });
      const g = new THREE.BoxGeometry(0.52, 0.08, 4.9); g.rotateX(-0.02); ik.geo('plastic', g, x, PD + h, WELL.z1 - 1.9, { color: '#f4f4f2' });
      ik.box('plastic', x - 0.3, PD + h - 0.08, WELL.z1 - 0.8, x + 0.3, PD + h - 0.02, WELL.z1 + 0.4, { color: '#2b3a5a' });
      for (const s of [-1, 1]) { ik.tube('steel', [x + s * 0.5, PD + h, WELL.z1 + 0.3], [x + s * 0.5, PD + h + 1.0, WELL.z1 + 0.3], 0.03); ik.tube('steel', [x + s * 0.5, PD + h + 1.0, WELL.z1 + 0.3], [x + s * 0.5, PD + h + 1.0, PZ1 - 0.3], 0.03); }
      if (h > 2) for (let k = 0; k < 11; k++) ik.box('steel', x - 0.45, PD + 0.27 * k, PZ1 - 0.25 - 0.0, x + 0.45, PD + 0.27 * k + 0.04, PZ1 - 0.05, { color: '#c3c8cc' });
    }
    // the shell: buff brick walls (a darker wainscot), clerestory windows on the west, a white ceiling with a wood-slat soffit
    ik.ceiling('paint', PX0, PZ0, PX1, PZ1, PH, { color: '#f4f4f1' });
    const wins = []; for (let u = 4.0; u < PZ1 - PZ0 - 6; u += 7.5) wins.push({ at: u, w: 5.6, y0: 1.0, y1: 7.0 });
    ik.wall('plaster', PX0 - 0.15, PZ0, PX0 - 0.15, PZ1, PD, PH, { thick: 0.3, color: buffW, window: { preset: 'window', color: '#b8c4cc' }, openings: wins });
    ik.wall('plaster', PX0, PZ0 - 0.15, PX1, PZ0 - 0.15, PD, PH, { thick: 0.3, color: buffW });
    ik.wall('plaster', PX1, PZ1 + 0.15, PX0, PZ1 + 0.15, PD, PH, { thick: 0.3, color: buffW });
    ik.wall('plaster', PX1 + 0.15, PZ1, PX1 + 0.15, PZ0, 0, PH, { thick: 0.3, color: buffW, openings: [{ at: PZ1 - CZ1, w: CZ1 - CZ0, y0: 0, y1: CH }] });
    for (const [x0, z0, x1, z1] of [[PX0 + 0.02, PZ0, PX0 + 0.06, PZ1], [PX0, PZ0 + 0.02, PX1, PZ0 + 0.06], [PX0, PZ1 - 0.06, PX1, PZ1 - 0.02]]) ik.box('plaster', x0, PD, z0, x1, PD + 1.4, z1, { color: '#a8714a' });
    for (let x = PX0 + 1.0; x < PX1 - 0.5; x += 1.0) ik.box('wood', x, PH - 0.5, PZ0, x + 0.12, PH - 0.02, PZ1, { color: '#c08a55' });
    ik.box('paint', PX0 + 6.0, PH - 0.55, PZ0 + 6.0, PX1 - 6.0, PH - 0.5, PZ1 - 6.0, { color: '#f4f4f1' });
    for (let z = PZ0 + 9; z < PZ1 - 6; z += 8) for (const x of [-95.0, -88.5, -82.0]) ik.lightPanel(x, PH - 0.56, z, 0.3, 5.5, { k: 3.0 });
    // the south wall: the flag over the scoreboard, tall banners either side
    ik.text('', -88.5, 4.6, PZ1 - 0.04, { w: 6.2, h: 3.3, ry: PI, bg: '#ffffff', draw: (g, w, h) => {
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b31942'; g.fillRect(0, h * i / 13, w, h / 13 + 1); }
      g.fillStyle = '#0a3161'; g.fillRect(0, 0, w * 0.4, h * 7 / 13); g.fillStyle = '#ffffff';
      for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { g.beginPath(); g.arc(w * 0.4 * ((c + (r % 2 ? 1 : 0.5)) / 6), h * 7 / 13 * ((r + 0.5) / 9), h * 0.018, 0, PI * 2); g.fill(); }
    } });
    ik.text('', -88.5, 0.9, PZ1 - 0.04, { w: 7.6, h: 2.4, ry: PI, bg: '#0b0d10', glow: 1.2, draw: (g, w, h) => {
      g.fillStyle = ORANGE; g.font = `800 ${h * 0.16}px system-ui`; g.textAlign = 'center'; g.fillText('ILLINOIS', w / 2, h * 0.17);
      g.font = `700 ${h * 0.085}px ui-monospace, Menlo, monospace`; g.textAlign = 'left';
      ['1  2:04.31', '2  2:06.88', '3  2:01.92', '4  1:59.47'].forEach((s, i) => { g.fillStyle = '#ffd34d'; g.fillText('LANE ' + s, w * 0.05, h * (0.36 + i * 0.15)); });
      ['5  2:03.10', '6  2:08.55', '7  2:05.73', '8  2:10.02'].forEach((s, i) => { g.fillStyle = '#ffd34d'; g.fillText('LANE ' + s, w * 0.53, h * (0.36 + i * 0.15)); });
    } });
    for (const x of [-99.5, -77.5]) ik.text('', x, 3.2, PZ1 - 0.05, { w: 1.8, h: 9.5, ry: PI, px: 1600, bg: x < -88 ? NAVY : ORANGE, draw: (g, w, h) => { g.fillStyle = '#fff'; g.font = `800 ${w * 0.3}px system-ui`; g.textAlign = 'center'; g.save(); g.translate(w / 2, h / 2); g.rotate(PI / 2); g.fillText(x < -88 ? 'FIGHTING ILLINI' : 'CAMPUS REC', 0, w * 0.1); g.restore(); } });
    // the spectator gallery at entrance level along the east side: glass front, three tiers of bleachers, stairs down
    const SX0 = GX, SX1 = GX + 2.2, SZa = 34.6, SZb = 42.0;
    ik.box('plaster', GX, PD, SZb, PX1, -0.06, PZ1, { color: buffW, collide: true });
    ik.box('plaster', SX1, PD, PZ0, PX1, -0.06, SZb, { color: buffW, collide: true });
    ik.box('plaster', GX + 0.01, PD, SZb, GX + 0.05, PD + 1.4, PZ1, { color: '#a8714a' });
    ik.floor({ preset: 'concrete', color: '#c9c5bc' }, GX, SZb, PX1, PZ1, 0);
    ik.floor({ preset: 'concrete', color: '#c9c5bc' }, SX1, PZ0, PX1, SZb, 0);
    ik.stairs(SX0, SZa, SX1, SZb, PD, 0, '+z', { mat: { preset: 'concrete', color: '#c9c5bc' } });
    ik.floor({ preset: 'tile', color: tileD }, SX0, PZ0, SX1, SZa, PD, { ceilBelow: false });
    ik.railing(GX + 0.05, SZb, GX + 0.05, PZ1 - 0.3, 0, { mat: 'steel', h: 1.1 });
    ik.box('paint', GX - 0.02, 1.08, SZb, GX + 0.12, 1.16, PZ1 - 0.3, { color: NAVY });
    ik.railing(SX1 + 0.05, SZa, SX1 + 0.05, SZb, 0, { mat: 'steel', h: 1.1 });
    for (let k = 0; k < 3; k++) {
      const x0 = GX + 1.6 + k * 1.0, h = 0.42 * (k + 1);
      ik.box('concrete', x0, 0, 52.0, PX1, h, 102.0, { color: '#9d9a94' });
      for (let z = 52.4; z < 101.8; z += 0.55) ik.box('plastic', x0 + 0.12, h, z, x0 + 0.58, h + 0.07, z + 0.46, { color: (Math.floor((z - 52) / 0.55) % 9 === 4) ? '#ffffff' : (k === 1 ? ORANGE : NAVY) });
      ik.floorZone([[x0, 52.0], [PX1, 52.0], [PX1, 102.0], [x0, 102.0]], h);
    }
    ik.text('Indoor Pool', PX1 - 0.03, 4.4, 45.9, { w: 3.0, h: 0.6, ry: -PI / 2, bg: NAVY, fg: '#ffffff' });
    ik.spot('arc-pool', GX + 1.0, 70.0, 'Watch the pool', (game) => game.hud.toast('ARC indoor pool', 'Fifty metres, eight lanes, a diving well with 1 m and 3 m boards. Lap swim is fast lane on the left, and the backstroke flags are five metres out.', 5200), { r: 2.4 });
    // the lifeguard's tall chair on the west deck
    { const x = -102.4, z = 70.0;
      for (const [dx, dz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) ik.tube('paint', [x + dx * 1.3, PD, z + dz * 1.3], [x + dx, PD + 1.6, z + dz], 0.04, 6, { color: '#ffffff' });
      ik.box('paint', x - 0.45, PD + 1.6, z - 0.4, x + 0.45, PD + 1.68, z + 0.4, { color: '#ffffff' }); ik.box('paint', x - 0.5, PD + 1.68, z - 0.4, x - 0.42, PD + 2.4, z + 0.4, { color: '#ffffff' });
      ik.box('plastic', x + 0.9, PD + 0.3, z - 0.15, x + 1.3, PD + 0.4, z + 0.15, { color: '#d6281f' });
      ik.solidBox(x - 0.7, z - 0.7, x + 0.7, z + 0.7, PD, PD + 2.4); }
    // swimmers: simple figures doing laps (animated below)
    const capC = [ORANGE, NAVY, '#ffffff', '#e8d23a', ORANGE, '#d6281f'], suit = ['#14213d', '#111111', '#7a1f2b', '#13294b', '#222831', '#0b3954'];
    for (const [lane, sp, ph] of [[0, 1.25, 0.1], [1, 1.05, 0.45], [3, 1.45, 0.7], [4, 0.95, 0.25], [6, 1.35, 0.85], [7, 0.8, 0.55]]) {
      const grp = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: ['#e0ac85', '#9a6643', '#f1c9a5', '#c68b62', '#6e4630', '#f1c9a5'][lane % 6], roughness: 0.6 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.0, 4, 8), new THREE.MeshStandardMaterial({ color: suit[lane % 6], roughness: 0.6 }));
      body.rotation.x = PI / 2; body.position.set(0, 0, 0); grp.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: capC[lane % 6], roughness: 0.4 })); head.position.set(0, 0.05, 0.78); grp.add(head);
      const arms = [];
      for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.22, 0.02, 0.45); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.55, 3, 6), skin); arm.position.set(0, 0, 0.32); arm.rotation.x = PI / 2; piv.add(arm); grp.add(piv); arms.push(piv); }
      const legs = [];
      for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.7, 3, 6), skin); leg.rotation.x = PI / 2; leg.position.set(s * 0.09, -0.02, -0.95); grp.add(leg); legs.push(leg); }
      grp.position.set(LX0 + LW * (lane + 0.5), WY - 0.06, POOL.z0 + 2);
      ik.root.add(grp);
      swimmers.push({ grp, arms, legs, sp, ph, lane });
    }
  }

  // ================================================================== people (stylised), staff with lines
  // lounge
  npc(-6.5, 9.05, { pose: 'sit', ry: 0, look: { backpack: true } });
  npc(1.8, 9.25, { pose: 'sit', ry: 0, name: 'Maya', say: ['Best nap spot on campus is this couch. Do not tell anyone.', 'I came to work out. I have been "warming up" on this sofa for forty minutes.'] });
  npc(10.4, 10.5 + 0.75, { pose: 'type', ry: PI });
  // the Block I photo op
  npc(0.9, 24.6, { pose: 'stand', ry: PI * 0.9, look: { style: 1, top: 0 } });
  npc(0.4, 21.4, { pose: 'stand', ry: 0.1, name: 'Jordan', say: ['Okay one more. Arms up like the I! No, the other I.', 'Every orientation tour stops here. Every single one.'] }, 'photo');
  // Member Services
  npc(10.2, 25.6, { pose: 'serve', ry: -PI / 2, name: 'Member Services', look: { top: 1, style: 1 }, say: ['Welcome to the ARC! Swipe your i-card at the gates and you are in.', 'Towels and locks at the equipment desk. Group fitness schedule is on the screens behind me.', 'Climbing wall needs a quick belay check first: ask at the wall.'] });
  npc(7.4, 26.8, { pose: 'stand', ry: PI / 2, look: { backpack: true } });
  // walkers through the gates and along the concourse
  npc(-1.0, 4.0, { pose: 'walk', path: [[-1.0, 4.0], [-0.9, 30.0], [-0.55, 33.2], [-0.5, 37.0], [-3.0, 60.0], [-3.0, 80.0], [3.0, 80.0], [3.0, 60.0], [0.6, 37.0], [0.55, 33.2], [1.0, 30.0], [1.0, 4.0]], speed: 1.2, look: { backpack: true } });
  npc(-W + 2.0, 50.0, { pose: 'walk', path: [[-W + 2.0, 50.0], [-W + 2.0, 82.0], [-8.0, 82.0], [-8.0, 50.0]], speed: 1.05 });
  // upper level: runners on treadmills, cyclists, lifters, joggers on the track
  for (const [i, s] of [[2, 3], [9, 19], [16, 35]]) npc(-7.9, 10.0 + i * 1.25, { pose: 'stand', ry: PI / 2, y: UY + 0.21, seed: s * 131, look: ATH(s) }, 'tread');
  for (const [i, s] of [[3, 5], [10, 23]]) npc(7.75, 10.0 + i * 1.3, { pose: 'sit', ry: -PI / 2, y: UY + 0.52, seed: s * 97, look: ATH(s) }, 'bike');
  const trainerDef = npc(W - TW - 2.9, 58.4, { pose: 'stand', ry: -PI / 2, y: UY, seed: 401, look: ATH(2), name: 'Trainer', say: ['Three more. Breathe out on the way up.', 'Wipe the bench when you are done: ARC rule number one.', 'Lie down on the bench in front of me and I will spot you. Press when the bar touches your chest.'] }, 'curl');
  npc(-W + TW + 2.3, 76.5 + 0.3, { pose: 'stand', ry: 0, y: UY, seed: 409, look: ATH(1) }, 'press');
  const loop = [[-W + 1.35, 6.0], [-W + 1.35, ZS - 1.4], [W - 1.35, ZS - 1.4], [W - 1.35, 4.95], [-W + 1.35, 4.95]];
  npc(-W + 1.35, 30.0, { pose: 'walk', path: [[-W + 1.35, 30.0], ...loop.slice(1), [-W + 1.35, 6.0]], speed: 3.1, y: UY + 0.012, seed: 503, look: ATH(0) }, 'jog');
  npc(W - 0.45, 50.0, { pose: 'walk', path: [[W - 0.45, 50.0], [W - 0.45, 4.15], [-W + 0.45, 4.15], [-W + 0.45, ZS - 0.5], [W - 0.45, ZS - 0.5]], speed: 1.4, y: UY + 0.012, seed: 509, look: ATH(3) });
  // the climbing wall: climbers on the rock (animated), belayers, the wall staff
  const climbers = [[0.75, 3.0, 0.0, 1], [1.55, 6.5, 0.35, 2], [2.35, 2.0, 0.7, 3]];
  for (const [a, y, ph, s] of climbers) { const p = climb.surf(a, y), r = 0.42; npc(p[0] - Math.cos(a) * r, p[2] - Math.sin(a) * r, { pose: 'stand', ry: Math.atan2(Math.cos(a), Math.sin(a)), y, seed: s * 977, look: ATH(s) }, { kind: 'climb', a, ph }); }
  for (const [a, s] of [[0.75, 4], [1.55, 5]]) { const p = climb.surf(a, 0.0), r = 2.6; npc(p[0] - Math.cos(a) * r, p[2] - Math.sin(a) * r, { pose: 'stand', ry: Math.atan2(Math.cos(a), Math.sin(a)), seed: s * 613, look: ATH(s) }, 'belay'); }
  npc(-3.5, 91.0, { pose: 'stand', ry: PI * 0.8, name: 'Climbing staff', look: { top: 1, style: 1, lower: 0 }, say: ['On belay? Belay on. Climbing? Climb on. That is the whole language.', 'Chalk is in the bucket. Please do not eat the chalk.', 'Bouldering cave is downstairs if you would rather fall a shorter distance.'] });
  // Gym 2: a pickup game on the north court, a shooter on the south court; Gym 3: two shooters
  const c2 = { x: (G2.x0 + G2.x1) / 2 - (15.24 + 1.8) / 2, z: (G2.z0 + G2.z1) / 2 };
  for (const [k, s] of [[0, 1], [1, 2], [2, 3], [3, 4]]) {
    const r = 2.5 + k * 1.2, pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + k; pts.push([c2.x + Math.cos(a) * r * 0.55, c2.z + 6 + Math.sin(a) * r]); }
    npc(pts[0][0], pts[0][1], { pose: 'walk', path: pts, speed: 2.6 + k * 0.2, seed: 701 + s * 17, look: ATH(s) }, 'jog');
  }
  const shooters = [];
  const sh = (x, z, hoop, s) => { const d = npc(x, z, { pose: 'stand', ry: Math.atan2(hoop.x - x, hoop.z - z), seed: s, look: ATH(s) }, 'shoot'); shooters.push({ d, hoop, x, z }); return d; };
  const hS = g2.hoops.find(h => h.x > (G2.x0 + G2.x1) / 2 && h.e < 0) || g2.hoops[0];
  sh(hS.x + 1.2, hS.z + 5.0, hS, 811);
  const h3 = g3.hoops.find(h => h.e > 0) || g3.hoops[0];
  sh(h3.x - 2.0, h3.z - 5.6, h3, 823);
  // the pool: lifeguard, coach, a spectator
  npc(-102.4, 70.05, { pose: 'sit', ry: PI / 2, y: PD + 1.2, name: 'Lifeguard', look: { top: 5, style: 1, lower: 1, extra: 2 }, say: ['Walk, please! Deck is wet.', 'Lap lanes: slow on the right, fast on the left. Circle swim if there are three of you.', 'The 3 m board opens at four. Feet first the first time.'] });
  npc(-75.5, 47.5, { pose: 'stand', ry: -PI / 2, y: PD, name: 'Coach', look: { top: 1, style: 3 }, say: ['Ten hundreds on the 1:30. Go on the top.', 'Streamline off every wall! Every wall!'] });
  npc(-71.0, 74.0, { pose: 'sit', ry: -PI / 2, y: 0.42 });

  // ================================================================== lights (eight)
  ik.light(0, 9.0, 14.0, { color: '#fff1de', k: 8, dist: 26 });
  ik.light(0, 9.0, 34.0, { color: '#fff6ea', k: 7, dist: 26 });
  ik.light(0, 8.5, 52.0, { color: '#f4f8ff', k: 9, dist: 34 });
  ik.light(0, 9.0, 93.0, { color: '#fff4e6', k: 9, dist: 24 });
  ik.light((G2.x0 + G2.x1) / 2, 8.0, (G2.z0 + G2.z1) / 2, { color: '#fff6ea', k: 10, dist: 34 });
  ik.light((G3.x0 + G3.x1) / 2, 8.0, (G3.z0 + G3.z1) / 2, { color: '#fff6ea', k: 9, dist: 32 });
  ik.light(-80.0, 3.5, 78.0, { color: '#eef8ff', k: 15, dist: 52 });
  ik.light(-40.0, 3.0, 46.0, { color: '#fff6ea', k: 4, dist: 22 });

  // ================================================================== animation: runners, cyclists, climbers, shooters, swimmers
  // basketballs and climbing ropes are their own meshes
  const ballM = new THREE.MeshStandardMaterial({ color: '#d0641e', roughness: 0.75 });
  for (const s of shooters) { s.ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), ballM); s.ball.castShadow = true; ik.root.add(s.ball); s.t = rnd() * 3; }
  const ropeM = new THREE.MeshStandardMaterial({ color: '#e8e2d0', roughness: 0.8 });
  const ropes = climbers.map(([a]) => { const top = climb.surf(a, 13.0); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4, 1, true), ropeM); ik.root.add(m); const m2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4, 1, true), ropeM); ik.root.add(m2); return { a, top: [top[0] - Math.cos(a) * 0.25, 13.0, top[2] - Math.sin(a) * 0.25], m, m2 }; });
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  const setRope = (m, a, b) => { _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), L = d.length(); m.position.copy(_a).addScaledVector(d, 0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(_up, d.normalize()); };
  ik.onUpdate((dt, t, g, it) => {
    const people = it ? it.npcs : [];
    for (const p of people) {
      const A = p.def.anim; if (!A) continue;
      const ch = p.ch;
      if (A === 'tread') { p.rp = (p.rp || p.ph) + dt * 2.6 * PI * 2 / 1.9; ch.pose(p.rp, 1.45, t); }
      else if (A === 'jog') { p.rp = (p.rp || 0) + dt * p.def.speed / 2.2 * PI * 2; ch.pose(p.rp, 1.0 + Math.min(0.8, p.def.speed / 4), t); }
      else if (A === 'bike') {
        const c = t * 5.0 + p.ph; ch.pose(0, 0, t, 0, 1);
        for (const l of ch.legs) { const q = c + (l.s > 0 ? PI : 0); l.hip.rotation.x = -1.15 + Math.sin(q) * 0.35; l.knee.rotation.x = 1.25 + Math.cos(q) * 0.45; }
        for (const a of ch.arms) { a.sh.rotation.x = -0.9; a.el.rotation.x = -0.3; }
        ch.chest.rotation.x = 0.35;
      } else if (A === 'curl') { const c = (Math.sin(t * 2.2 + p.ph) + 1) / 2; for (const a of ch.arms) { a.sh.rotation.x = -0.1; a.el.rotation.x = -0.2 - 1.9 * c; } }
      else if (A === 'press') { const c = (Math.sin(t * 1.6 + p.ph) + 1) / 2; for (const a of ch.arms) { a.sh.rotation.x = -2.9 + 0.9 * (1 - c); a.sh.rotation.z = a.s * 0.5; a.el.rotation.x = -1.4 * (1 - c); } }
      else if (A === 'belay') { for (const a of ch.arms) { a.sh.rotation.x = a.s > 0 ? -1.6 : -0.5; a.el.rotation.x = -0.6; } ch.head.rotation.x = -0.6; }
      else if (A === 'photo') { for (const a of ch.arms) { a.sh.rotation.x = -1.35; a.sh.rotation.z = a.s * -0.25; a.el.rotation.x = -0.5; } }
      else if (A === 'shoot') {
        const S = shooters.find(q => q.d === p.def); if (!S) continue; const ph = (S.t % 3.0) / 3.0;
        if (ph < 0.18) { const k = ph / 0.18; for (const a of ch.arms) { a.sh.rotation.x = -1.0 - 1.9 * k; a.el.rotation.x = -1.5 * (1 - k); } ch.hips.position.y = 0.95 + Math.sin(k * PI) * 0.12; }
        else { for (const a of ch.arms) { a.sh.rotation.x = -0.15; a.el.rotation.x = -0.3; } }
      } else if (A.kind === 'climb') {
        const per = 46, u = ((t / per + A.ph) % 1);
        const y = u < 0.8 ? 0.4 + 8.8 * (u / 0.8) : 9.2 - 8.8 * ((u - 0.8) / 0.2);
        const s = climb.surf(A.a, Math.min(12.4, y + 1.0)), r = 0.42;
        p.holder.position.set(s[0] - Math.cos(A.a) * r, y, s[2] - Math.sin(A.a) * r);
        const c = t * 2.4 + A.ph * 10;
        ch.pose(0, 0, t);
        if (u < 0.8) { for (const a of ch.arms) { const q = c + (a.s > 0 ? PI : 0); a.sh.rotation.x = -2.5 - 0.35 * Math.sin(q); a.sh.rotation.z = a.s * 0.35; a.el.rotation.x = -0.4 - 0.3 * Math.max(0, Math.cos(q)); } for (const l of ch.legs) { const q = c + (l.s > 0 ? 0 : PI); l.hip.rotation.x = -0.7 - 0.4 * Math.max(0, Math.sin(q)); l.knee.rotation.x = 0.9 + 0.5 * Math.max(0, Math.sin(q)); } }
        else { for (const a of ch.arms) { a.sh.rotation.x = -1.2; a.el.rotation.x = -1.0; } for (const l of ch.legs) { l.hip.rotation.x = -1.1; l.knee.rotation.x = 1.2; } }
        const R = ropes.find(q => q.a === A.a); if (R) { const hp = p.holder.position; setRope(R.m, R.top, [hp.x, hp.y + 1.0, hp.z]); }
      }
    }
    // belay ropes: from the anchor down to the floor by the belayer
    for (const R of ropes) { const b = climb.surf(R.a, 0), r = 2.3; setRope(R.m2, R.top, [b[0] - Math.cos(R.a) * r, 1.0, b[2] - Math.sin(R.a) * r]); }
    // basketballs: shot from the hands, arc to the rim, drop through, bounce back
    for (const S of shooters) {
      S.t += dt; const ph = (S.t % 3.0) / 3.0, h = S.hoop, hx = S.x, hz = S.z;
      let x, y, z;
      if (ph < 0.18) { x = hx; z = hz; y = 1.4 + 0.9 * (ph / 0.18); }
      else if (ph < 0.5) { const k = (ph - 0.18) / 0.32; x = hx + (h.x - hx) * k; z = hz + (h.z - hz) * k; y = 2.3 + (3.25 - 2.3) * k + 2.4 * Math.sin(k * PI); }
      else if (ph < 0.62) { const k = (ph - 0.5) / 0.12; x = h.x; z = h.z; y = 3.25 - 3.1 * k * k; }
      else { const k = (ph - 0.62) / 0.38; x = h.x + (hx - h.x) * k; z = h.z + (hz - h.z) * k; y = 0.12 + Math.abs(Math.sin(k * PI * 3)) * 1.1 * (1 - k); }
      S.ball.position.set(x, y, z); S.ball.rotation.x += dt * 6;
    }
    // swimmers: laps up and down their lanes, freestyle arms, a flutter kick
    for (const s of swimmers) {
      const L = POOL.z1 - POOL.z0 - 3.4, per = 2 * L / s.sp, u = ((t + s.ph * per) % per) / per, fwd = u < 0.5;
      const k = fwd ? u * 2 : (1 - u) * 2, z = POOL.z0 + 1.7 + L * k;
      s.grp.position.z = z; s.grp.rotation.y = fwd ? 0 : PI; s.grp.position.y = WY - 0.05 + Math.sin(t * 6 + s.ph * 9) * 0.015;
      const c = t * 4.2 * s.sp + s.ph * 20;
      s.arms[0].rotation.x = c % (2 * PI); s.arms[1].rotation.x = (c + PI) % (2 * PI);
      s.legs[0].rotation.x = PI / 2 + Math.sin(t * 14 + s.ph) * 0.22; s.legs[1].rotation.x = PI / 2 - Math.sin(t * 14 + s.ph) * 0.22;
      s.grp.rotation.z = Math.sin(c) * 0.25;
    }
  });
  // ================================================================== things to do (walking and E only)
  // Free throws with a shot meter and a streak (Gym 2), the three-point rack (Gym 3), a timed lap of the track, the climb
  // to the bell, bench press with the Trainer spotting, the 3 m springboard with three judges, a smoothie in the lounge.
  // Bests are kept in interiors.flags ('arc.*'); acorns for first times and records.
  const I = ctx && ctx.interiors;
  const HUD = playHud();
  const flag = (k, d = 0) => (I && I.flags && I.flags[k] !== undefined ? I.flags[k] : d);
  const setFlag = (k, v) => { if (I) I.setFlag(k, v); };
  const award = (g, n, why) => { try { if (g.fun && g.fun.award) g.fun.award(n, why); } catch { /* points are optional */ } };
  const once = (g, k, n, why) => { if (flag(k)) return false; setFlag(k, 1); award(g, n, why); return true; };
  const snd = (g, fn) => { try { const a = g.acts && g.acts.audio; if (a) fn(a); } catch { /* silent */ } };
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vD = new THREE.Vector3();
  let IT = null;                                              // the live interior (root, spots, collision)
  const live = (ints) => { if (ints && ints.inside && ints.inside.it) IT = ints.inside.it; return IT; };
  const toW = (x, y, z, out = vA) => IT.root.localToWorld(out.set(x, y, z));
  const locP = (g) => IT.root.worldToLocal(vB.copy(g.player.pos));
  const faceW = (dx, dz) => { toW(0, 0, 0, vC); toW(dx, 0, dz, vD); return Math.atan2(vD.x - vC.x, -(vD.z - vC.z)); };
  // keep the player at a local point, facing a local direction (the game's own movement is overridden while a game runs)
  const hold = (g, x, y, z, fdx, fdz) => {
    const PL = g.player; toW(x, y, z); PL.pos.copy(vA); PL.vy = 0; PL.speed = 0; PL.stun = 0.25; PL.sitting = false;
    PL.facing = faceW(fdx, fdz); PL.obj.position.copy(PL.pos); PL.obj.rotation.set(0, PI - PL.facing, 0);
    if (IT.coll) IT.coll.cur = PL.pos.y;
  };
  const release = (g, x, y, z, fdx, fdz) => { hold(g, x, y, z, fdx, fdz); g.player.stun = 0; };
  // the E prompt of a running game follows the player (so it works up the wall or out on the board)
  const spotW = (id) => (IT && IT.spotsW ? IT.spotsW.find(s => s.id === id) : null);
  const follow = (id, g, label) => { const s = spotW(id); if (!s) return; if (!s._o) s._o = [s.x, s.z, s.y, s.label]; s.x = g.player.pos.x; s.z = g.player.pos.z; s.y = g.player.pos.y; if (label) s.label = label; };
  const unfollow = (id) => { const s = spotW(id); if (s && s._o) { [s.x, s.z, s.y, s.label] = s._o; s._o = null; } };
  const relabel = (id, label) => { const s = spotW(id); if (s && s.label !== label) s.label = label; };
  const cam = { on: false, prev: null };
  const camSet = (g, px, py, pz, lx, ly, lz, fov = 55) => { const R = g.rig; R.ext = R.ext || {}; if (!cam.on) { cam.prev = R.ext.override || null; cam.on = true; } R.ext.override = { pos: toW(px, py, pz, new THREE.Vector3()), look: toW(lx, ly, lz, new THREE.Vector3()), fov }; };
  const camOff = (g) => { if (!cam.on) return; cam.on = false; const R = g.rig; if (R.ext) R.ext.override = cam.prev; R.hasHead = false; };
  const GAMES = [];                                            // { update(dt, t, g, people), reset(g) }
  const fmt = (s) => s.toFixed(1) + ' s';

  // ---------------------------------------------------------------- hoops: a meter you stop with E, the ball's arc, swish or clank
  function hoopGame(c) {
    const S = { mode: 'idle', ph: 0, t: 0, streak: 0, n: 0, score: 0, from: [0, 0, 0], to: [0, 0, 0], res: 0, T: 1, arc: 1, d: 4, sd: 1, msg: '' };
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), ballM); ball.visible = false; ball.castShadow = true; ik.root.add(ball);
    const h = c.hoop, C0 = 0.7;
    const zoneOf = (d) => { const w = c.balls ? Math.max(0.07, 0.1 - S.streak * 0.004) : Math.max(0.055, 0.13 - S.streak * 0.006 - Math.max(0, d - 4.8) * 0.012); return [C0 - w, C0 + w]; };
    const best = () => flag(c.key + '.best');
    const sub = () => (c.balls ? `Ball ${Math.min(S.n + 1, c.balls)} of ${c.balls}${S.n === c.balls - 1 ? ' (money ball: 2 pts)' : ''}  ·  ${S.score} pts  ·  best ${best()}` : `Streak ${S.streak}  ·  best ${best()}`);
    const stop = () => { S.mode = 'idle'; S.n = 0; S.streak = 0; ball.visible = false; HUD.hide(); relabel(c.id, c.label); };
    ik.spot(c.id, c.x, c.z, c.label, (g, s, ints) => {
      if (!live(ints)) return;
      if (S.mode === 'idle') { S.mode = 'aim'; S.ph = -1.0; S.msg = ''; if (c.balls) { S.n = 0; S.score = 0; S.streak = 0; } snd(g, a => a.tick()); return; }
      if (S.mode !== 'aim') return;
      const p = locP(g), d = Math.hypot(p.x - h.x, p.z - h.z), v = 0.5 - 0.5 * Math.cos(S.ph), [z0, z1] = zoneOf(d), err = Math.abs(v - C0) / ((z1 - z0) / 2);
      S.res = err < 0.4 ? 3 : err <= 1 ? 2 : err < 2.3 ? 1 : 0;                       // swish, rattles in, off the iron, way off
      S.sd = Math.random() < 0.5 ? -1 : 1; S.long = v > C0;
      S.from = [ball.position.x, ball.position.y, ball.position.z];
      S.to = S.res >= 2 ? [h.x, h.y + 0.14, h.z] : S.res === 1 ? [h.x + S.sd * 0.19, h.y + 0.1, h.z - h.e * (S.long ? -0.15 : 0.2)] : S.long ? [h.x + S.sd * 0.5, h.y + 0.55, h.z + h.e * 0.33] : [h.x + S.sd * 0.3, h.y - 0.9, h.z - h.e * 0.9];
      S.T = 0.8 + d * 0.04; S.arc = 0.9 + d * 0.14; S.d = d; S.mode = 'fly'; S.t = 0;
      snd(g, a => a.blip(520, 0.07, 'triangle', 0.08));
    }, { r: c.r });
    const result = (g) => {
      const made = S.res >= 2;
      if (made) { S.streak++; snd(g, a => { a.blip(1900, 0.06, 'sine', 0.07); setTimeout(() => a.blip(2500, 0.1, 'sine', 0.06), 70); }); }
      else { S.streak = 0; snd(g, a => (S.res === 1 ? a.bell(392, 0.22) : a.thud())); }
      S.msg = S.res === 3 ? 'SWISH! Nothing but net.' : S.res === 2 ? 'Rattles in. They all count.' : S.res === 1 ? 'CLANK. Off the iron.' : S.long ? 'Off the glass, way long.' : 'Airball. Nobody saw that.';
      if (c.balls) { if (made) S.score += S.n === c.balls - 1 ? 2 : 1; return; }
      if (!made) return;
      once(g, c.key + '.first', 10, 'First bucket at the ARC');
      if (S.d > 6.3) once(g, c.key + '.deep', 5, 'From downtown');
      if (S.streak > best()) { setFlag(c.key + '.best', S.streak); if (S.streak >= 3) g.hud.toast(`${S.streak} in a row`, 'A new best streak at the ARC line. The meter gets quicker every make.', 3200); }
      if (S.streak === 3) once(g, c.key + '.s3', 3, 'Three in a row'); if (S.streak === 5) once(g, c.key + '.s5', 5, 'Five in a row'); if (S.streak === 10) once(g, c.key + '.s10', 12, 'Ten straight free throws');
    };
    const rackDone = (g) => {
      const sc = S.score, max = c.balls + 1, pb = best();
      if (sc > pb) setFlag(c.key + '.best', sc);
      g.hud.toast(`Rack done: ${sc} of ${max}`, sc === max ? 'A perfect rack. Somebody in Gym 3 starts a slow clap.' : sc >= 4 ? 'Shooter. The pickup game wants you on their team now.' : sc >= 2 ? 'Respectable. The money ball is worth two: save your best release for it.' : 'The rim was unkind. Rack them up again.', 5200);
      if (!once(g, c.key + '.first', 8, 'Three-point rack at the ARC') && sc > pb && pb > 0) award(g, 3, 'Three-point best');
      if (sc >= 4) once(g, c.key + '.four', 5, 'Four from the arc'); if (sc === max) once(g, c.key + '.perfect', 15, 'Perfect rack');
      if (sc >= 4) snd(g, a => a.success());
    };
    GAMES.push({
      reset: stop,
      update(dt, t, g) {
        if (S.mode === 'idle') return;
        const p = locP(g), px = p.x, py = p.y, pz = p.z;
        if (Math.hypot(px - c.x, pz - c.z) > c.r + 0.9) { stop(); return; }
        const d = Math.max(0.5, Math.hypot(px - h.x, pz - h.z)), dx = (h.x - px) / d, dz = (h.z - pz) / d;
        if (S.mode === 'aim') {
          S.ph += dt * Math.min(6.0, (c.balls ? 3.9 : 3.3) + S.streak * (c.balls ? 0.2 : 0.3));
          const [z0, z1] = zoneOf(d), v = 0.5 - 0.5 * Math.cos(S.ph);
          ball.visible = true; ball.position.set(px + dx * 0.3, py + 1.72 + v * 0.42, pz + dz * 0.3);
          HUD.show(c.title, (S.msg ? S.msg + '  ·  ' : '') + sub()); HUD.bar(v, z0, z1);
          relabel(c.id, 'Release the shot');
          if (g.player.speed < 0.4) g.player.facing = faceW(dx, dz);
          return;
        }
        S.t += dt;
        if (S.mode === 'fly') {
          const f = Math.min(1, S.t / S.T), a = S.from, b = S.to;
          ball.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + S.arc * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f); ball.rotation.x -= dt * 9;
          HUD.bar(null);
          if (f >= 1) { S.mode = 'after'; S.t = 0; result(g); HUD.show(c.title, S.msg + '  ·  ' + sub()); }
          return;
        }
        // after: through the net and two bounces, or off the iron and away
        const k = S.t;
        if (S.res >= 2) { const y = h.y + 0.1 - 5.5 * k * k - 1.2 * k, kb = Math.max(0, k - 0.64); ball.position.set(h.x, y > 0.12 ? y : 0.12 + Math.abs(Math.sin(kb * 7.5)) * 0.85 * Math.max(0, 1 - kb * 1.4), h.z - h.e * kb * 1.6); }
        else { const y = S.to[1] + (S.res === 1 ? 2.4 : 0.6) * k - 4.9 * k * k; ball.position.set(S.to[0] + S.sd * k * 1.5, y > 0.12 ? y : 0.12 + Math.abs(Math.sin(k * 8)) * 0.45 * Math.max(0, 1.5 - k), S.to[2] - h.e * k * 1.9); }
        ball.rotation.x -= dt * 6;
        if (k > 1.15) {
          if (c.balls && ++S.n >= c.balls) { rackDone(g); stop(); return; }
          S.mode = 'aim'; S.ph = -0.9;
        }
      },
    });
  }
  {
    const xm2 = (G2.x0 + G2.x1) / 2, xm3 = (G3.x0 + G3.x1) / 2;
    const hA = g2.hoops.find(q => q.x < xm2 && q.e < 0) || g2.hoops[0], hB = g3.hoops.find(q => q.x > xm3 && q.e < 0) || g3.hoops[0];
    hoopGame({ id: 'arc-gym2', key: 'arc.ft', hoop: hA, x: hA.x, z: hA.z + 4.4, r: 2.7, label: 'Shoot free throws', title: 'Gym 2 · free throws' });
    const tz = hB.z + 7.2;
    hoopGame({ id: 'arc-gym3', key: 'arc.three', hoop: hB, x: hB.x, z: tz, r: 1.7, balls: 5, label: 'Start the three-point rack', title: 'Gym 3 · three-point rack' });
    // the ball rack at the top of the arc, and a floor sign
    const rx = hB.x + 1.5;
    for (const y of [0.42, 0.82]) ik.box('steel', rx - 0.75, y, tz - 0.16, rx + 0.75, y + 0.03, tz + 0.16, { color: '#30343a' });
    for (const sx of [-0.75, 0.75]) for (const sz of [-0.16, 0.16]) ik.tube('steel', [rx + sx, 0, tz + sz], [rx + sx, 0.95, tz + sz], 0.018, 6, { color: '#30343a' });
    for (let i = 0; i < 5; i++) ik.geo({ preset: 'plastic', rough: 0.7 }, new THREE.SphereGeometry(0.12, 12, 8), rx - 0.56 + i * 0.28, i < 3 ? 0.97 : 0.57, tz, { color: i === 4 ? '#f1ece0' : '#d0641e' });
    ik.solidBox(rx - 0.8, tz - 0.2, rx + 0.8, tz + 0.2, 0, 1.1);
    ik.text('', hB.x, 0.012, tz + 1.3, { w: 3.0, h: 0.5, bg: null, draw: (g, w, hh) => { g.fillStyle = '#13294b'; g.font = `800 ${hh * 0.62}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3-POINT RACK', w / 2, hh / 2); } }).rotation.set(-PI / 2, 0, PI);
    ik.text('', hA.x, 0.012, hA.z + 6.6, { w: 3.0, h: 0.5, bg: null, draw: (g, w, hh) => { g.fillStyle = '#13294b'; g.font = `800 ${hh * 0.62}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FREE THROWS', w / 2, hh / 2); } }).rotation.set(-PI / 2, 0, PI);
  }

  // ---------------------------------------------------------------- the track: a timed lap through orange gates, best time kept
  {
    const X = W - 1.35, HOME = [-X, 57.6];
    const CPS = [[-X, ZS - 1.4, 'the south turn'], [X, ZS - 1.4, 'the east straight'], [X, 4.95, 'the north turn'], [-X, 4.95, 'the home straight'], [HOME[0], HOME[1], 'the line']];
    const L = { on: false, t: 0, cp: 0 };
    const gate = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.07, 8, 28, PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(ORANGE).multiplyScalar(1.7) }));
    gate.visible = false; ik.root.add(gate);
    const setGate = () => { const c = CPS[L.cp], q = L.cp ? CPS[L.cp - 1] : HOME; gate.position.set(c[0], UY, c[1]); gate.rotation.y = Math.atan2(c[0] - q[0], c[1] - q[1]); gate.visible = true; };
    const stop = () => { L.on = false; gate.visible = false; HUD.hide(); relabel('arc-track', 'Run a timed lap'); };
    // the start line and a record board on the wall
    strip('paint', -W + 0.1, HOME[1], -W + TW - 0.1, HOME[1], 0.22, UY + 0.016, '#ffffff');
    ik.spot('arc-track', HOME[0], HOME[1], 'Run a timed lap', (g, s, ints) => {
      if (!live(ints)) return;
      if (L.on) { stop(); g.hud.toast('ARC track', 'Clock stopped. The line will be here when you are ready.', 2600); return; }
      L.on = true; L.t = 0; L.cp = 0; setGate(); relabel('arc-track', 'Stop the clock'); snd(g, a => a.blip(880, 0.25, 'square', 0.07));
      const b = flag('arc.lap.best');
      g.hud.toast('ARC track: go!', `One lap, south first: follow the orange gates round the upper level and back to this line. ${b ? 'Your best is ' + fmt(b) + '.' : 'Sprint for a medal time.'}`, 4600);
    }, { y: UY, r: 1.9 });
    GAMES.push({
      reset: stop,
      update(dt, t, g) {
        if (!L.on) return;
        const p = locP(g); L.t += dt;
        if (p.y < UY - 1.2 || L.t > 400) { stop(); g.hud.toast('ARC track', 'You left the track. Clock stopped.', 2600); return; }
        const c = CPS[L.cp];
        gate.scale.setScalar(1 + Math.sin(t * 6) * 0.05);
        if (Math.hypot(p.x - c[0], p.z - c[1]) < 2.5) {
          L.cp++; snd(g, a => a.blip(1320, 0.08, 'sine', 0.09));
          if (L.cp === CPS.length) {
            const s = L.t, b = flag('arc.lap.best'), rec = !b || s < b, mile = s * 9, medal = s < 33 ? 'Gold' : s < 45 ? 'Silver' : s < 70 ? 'Bronze' : '';
            if (rec) setFlag('arc.lap.best', Math.round(s * 100) / 100);
            stop();
            g.hud.toast(`Lap: ${fmt(s)}${medal ? '  ·  ' + medal : ''}`, `${rec && b ? 'A new best (was ' + fmt(b) + '). ' : rec ? 'On the board. ' : 'Best is still ' + fmt(b) + '. '}Nine of those make a mile: that is ${Math.floor(mile / 60)}:${String(Math.floor(mile % 60)).padStart(2, '0')} pace.`, 5600);
            snd(g, a => a.success());
            if (!once(g, 'arc.lap.first', 10, 'First lap of the ARC track') && rec && b) award(g, 4, 'ARC lap record');
            if (medal === 'Gold') once(g, 'arc.lap.gold', 10, 'Gold lap at the ARC');
            return;
          }
          setGate();
        }
        const b = flag('arc.lap.best');
        HUD.show('ARC track · timed lap', `${fmt(L.t)}  ·  next: ${CPS[L.cp][2]}  ·  best ${b ? fmt(b) : 'none yet'}`); HUD.bar(null);
      },
    });
  }

  // ---------------------------------------------------------------- the climbing wall: tap E to climb, ring the bell at the top
  {
    const A = 1.95, TOP = 10.7, K = { on: false, y: 0, t: 0, idle: 0, down: 0, bell: 9 };
    const at = (y) => { const s = climb.surf(A, Math.min(12.4, y + 1.0)); return [s[0] - Math.cos(A) * 0.42, s[2] - Math.sin(A) * 0.42]; };
    const tp = climb.surf(A, 12.6), bx = tp[0] - Math.cos(A) * 0.35, bz = tp[2] - Math.sin(A) * 0.35;
    const bell = new THREE.Group(); bell.position.set(bx, 12.95, bz);
    const brass = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.85, roughness: 0.28 });
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.17, 0.26, 16), brass); bm.position.y = -0.16; bell.add(bm);
    const cl = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), brass); cl.position.y = -0.31; bell.add(cl);
    ik.root.add(bell);
    ik.tube('steel', [tp[0], 12.95, tp[2]], [bx, 12.95, bz], 0.02, 6, { color: '#3a3d42' });
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4, 1, true), ropeM); rope.visible = false; ik.root.add(rope);
    const stop = (g) => { K.on = false; K.down = 0; rope.visible = false; unfollow('arc-climb'); HUD.hide(); if (g) { const a = at(0); release(g, a[0] - Math.cos(A) * 1.5, 0, a[1] - Math.sin(A) * 1.5, Math.cos(A), Math.sin(A)); } };
    ik.spot('arc-climb', 0, 93.0, 'Climb the wall', (g, s, ints) => {
      if (!live(ints)) return;
      if (!K.on) {
        K.on = true; K.y = 0.3; K.t = 0; K.idle = 0; K.down = 0; K.top = false; rope.visible = true;
        const b = flag('arc.climb.best');
        g.hud.toast('On belay!', `Tap E to climb, hand over hand. Stop and you slide. Ring the bell at the top${b ? ' (best ' + fmt(b) + ')' : ''}.`, 4200);
        return;
      }
      if (K.down) return;
      K.y = Math.min(TOP, K.y + 0.32); K.idle = 0; if (K.y >= TOP - 0.05) K.top = true; snd(g, a => a.tick());
    }, { r: 2.6 });
    GAMES.push({
      reset: () => { K.on = false; K.down = 0; rope.visible = false; unfollow('arc-climb'); },
      update(dt, t, g) {
        if (K.bell < 4) { K.bell += dt; bell.rotation.z = Math.sin(K.bell * 15) * 0.7 * Math.exp(-K.bell * 1.6); }
        if (!K.on) return;
        const PL = g.player;
        if (K.down) {
          K.down += dt; K.y = TOP * Math.max(0, 1 - Math.max(0, K.down - 1.0) / 2.6);
          if (K.y <= 0.02) { stop(g); return; }
        } else {
          K.t += dt; K.idle += dt; if (K.y > 0.3 && !K.top) K.y = Math.max(0.3, K.y - dt * 0.6);
          if (K.idle > 5 && K.y <= 0.31) { stop(g); g.hud.toast('Off belay', 'You step off the wall. The pink route is not going anywhere.', 2800); return; }
          if (K.top) {
            K.top = false; K.y = TOP; K.down = 0.001; K.bell = 0; snd(g, a => { a.bell(1318, 0.5); a.bell(1760, 0.3, 0.16); });
            const s = K.t, b = flag('arc.climb.best'), rec = !b || s < b;
            if (rec) setFlag('arc.climb.best', Math.round(s * 100) / 100);
            g.hud.toast(`DING! Top in ${fmt(s)}`, `${rec && b ? 'A new best (was ' + fmt(b) + '). ' : ''}Eleven metres up, the whole concourse below you, and somebody at the Block I just took your picture. Lowering!`, 5200);
            if (!once(g, 'arc.climb.first', 15, 'Rang the bell on the ARC wall') && rec && b) award(g, 4, 'ARC wall record');
            if (s < 9) once(g, 'arc.climb.fast', 8, 'Speed climber');
          }
        }
        const a = at(K.y);
        hold(g, a[0], K.y, a[1], Math.cos(A), Math.sin(A));
        const ch = PL.char;
        if (ch && ch.arms) {
          ch.pose(0, 0, t);
          const c = K.y * 8.5;
          if (K.down > 1.0) { for (const m of ch.arms) { m.sh.rotation.x = -1.2; m.el.rotation.x = -1.0; } for (const l of ch.legs) { l.hip.rotation.x = -1.1; l.knee.rotation.x = 1.2; } }
          else if (K.down) { for (const m of ch.arms) { m.sh.rotation.x = m.s > 0 ? -2.9 : -0.6; m.sh.rotation.z = m.s * 0.2; m.el.rotation.x = -0.2; } }
          else { for (const m of ch.arms) { const q = c + (m.s > 0 ? PI : 0); m.sh.rotation.x = -2.5 - 0.35 * Math.sin(q); m.sh.rotation.z = m.s * 0.35; m.el.rotation.x = -0.4 - 0.3 * Math.max(0, Math.cos(q)); } for (const l of ch.legs) { const q = c + (l.s > 0 ? 0 : PI); l.hip.rotation.x = -0.7 - 0.4 * Math.max(0, Math.sin(q)); l.knee.rotation.x = 0.9 + 0.5 * Math.max(0, Math.sin(q)); } }
        }
        setRope(rope, [tp[0] - Math.cos(A) * 0.25, 13.0, tp[2] - Math.sin(A) * 0.25], [a[0], K.y + 1.05, a[1]]);
        follow('arc-climb', g, K.down ? 'Lowering...' : 'Climb!');
        HUD.show('Climbing wall', K.down ? 'Bell rung. Lowering: enjoy the view.' : `${K.y.toFixed(1)} m of ${TOP}  ·  ${fmt(K.t)}  ·  tap E to climb`); HUD.bar(K.y / TOP, 0.96, 1);
      },
    });
  }

  // ---------------------------------------------------------------- bench press: press E as the bar touches your chest; the Trainer spots
  {
    const bx = W - TW - 2.9, bz = 57.5, RY = UY + 1.04, LB = [95, 135, 185, 225, 275, 315];
    const B = { on: false, mode: 'down', c: 1, t: 0, reps: 0, strain: 0, lvl: 0, clean: true, say: '', cheer: 0, end: 0 };
    // the rack: two uprights with hooks at the head of the bench, and the bar
    for (const s of [-1, 1]) { ik.boxC('steel', bx + s * 0.62, UY, bz + 0.42, 0.07, 1.12, 0.07, { color: '#c24a1e' }); ik.boxC('steel', bx + s * 0.62, RY - 0.06, bz + 0.36, 0.07, 0.04, 0.14, { color: '#2a2c30' }); ik.boxC('steel', bx + s * 0.62, UY, bz + 0.42, 0.3, 0.03, 0.5, { color: '#2a2c30' }); }
    const bar = new THREE.Group(), steelM = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.9, roughness: 0.25 }), plateM = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.6 }), plate2 = new THREE.MeshStandardMaterial({ color: '#c24a1e', roughness: 0.55 });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.1, 8), steelM); rod.rotation.z = PI / 2; bar.add(rod);
    const plates = [];     // [mesh, kind] per side: three 45s and a 25
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.045, 20), plateM); m.rotation.z = PI / 2; m.position.x = s * (0.74 + k * 0.05); bar.add(m); plates.push([m, k]); } const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 18), plate2); m.rotation.z = PI / 2; bar.add(m); plates.push([m, 3, s]); }
    const load = (lb) => { const n45 = lb >= 315 ? 3 : lb >= 225 ? 2 : lb >= 135 ? 1 : 0, q = lb === 95 || lb === 185 || lb === 275; for (const [m, k, s] of plates) { if (k < 3) m.visible = k < n45; else { m.visible = q; m.position.x = s * (0.74 + n45 * 0.05); } } };
    load(135); bar.position.set(bx, RY, bz + 0.36); ik.root.add(bar);
    const CHEER = ['Light weight!', 'All you!', 'Drive!', 'One more!', 'Breathe out!', 'Easy money!'];
    const stop = (g, quiet) => { B.on = false; bar.position.set(bx, RY, bz + 0.36); unfollow('arc-bench'); HUD.hide(); if (g) { camOff(g); g.player.obj.rotation.set(0, 0, 0); release(g, bx - 0.95, UY, bz - 0.2, 1, 0); } void quiet; };
    const finish = (g, ok) => {
      const lb = LB[B.lvl];
      stop(g);
      if (ok) {
        const pr = flag('arc.bench.pr');
        if (lb > pr) setFlag('arc.bench.pr', lb);
        snd(g, a => a.success());
        g.hud.toast(`${lb} lb for five`, lb >= 315 ? 'Three plates. The whole upper level stopped to watch. The Trainer is telling people he coaches you.' : `Racked clean. The Trainer nods: "${LB[Math.min(5, B.lvl + 1)]} next time." ${lb > pr && pr ? 'A new personal record.' : ''}`, 5200);
        if (!once(g, 'arc.bench.first', 10, 'First set on the ARC bench') && lb > pr) award(g, 5, `Bench PR: ${lb} lb`);
        if (lb >= 225) once(g, 'arc.bench.225', 10, 'Two plates');
      } else g.hud.toast('Racked it', `The Trainer guides the bar home. "${lb} was moving well until it was not. Press as it touches your chest, not before."`, 4600);
    };
    ik.spot('arc-bench', bx - 0.95, bz - 0.2, 'Bench press (the Trainer spots)', (g, s, ints) => {
      if (!live(ints)) return;
      if (!B.on) {
        const pr = flag('arc.bench.pr'); B.lvl = Math.min(5, Math.max(0, LB.indexOf(pr) + 1)); load(LB[B.lvl]);
        B.on = true; B.mode = 'rest'; B.c = 1; B.t = -0.9; B.reps = 0; B.strain = 0; B.say = 'Trainer: "I have got you. Five reps."'; B.cheer = 0; B.end = 0;
        g.hud.toast(`Bench press: ${LB[B.lvl]} lb`, 'Five reps. The bar comes down on its own: press E as it touches your chest (the green end of the meter).', 4600);
        return;
      }
      if (B.end) return;
      const zone = 0.3 - B.lvl * 0.025;
      if (B.mode === 'bottom' || (B.mode === 'down' && B.c <= zone)) { B.mode = 'up'; B.clean = true; B.t = 0; B.c0 = B.c; B.reps++; B.cheer = 0.6; B.say = `Trainer: "${CHEER[(B.reps + B.lvl) % CHEER.length]}"  ·  rep ${B.reps} of 5`; snd(g, a => a.blip(660 + B.reps * 60, 0.09, 'triangle', 0.09)); }
      else if (B.mode === 'down' && !B.spoiled) { B.spoiled = true; B.strain++; B.say = 'Too early: wait for the chest.  ·  strain ' + B.strain + ' of 3'; snd(g, a => a.thud()); }
    }, { y: UY, r: 1.5 });
    GAMES.push({
      reset: () => { B.on = false; bar.position.set(bx, RY, bz + 0.36); unfollow('arc-bench'); },
      update(dt, t, g, people) {
        const tr = people.find(p => p.def === trainerDef);
        if (!B.on) { if (tr && tr.holder.rotation.y !== trainerDef.ry) tr.holder.rotation.y = trainerDef.ry; return; }
        const PL = g.player, Td = 1.1 - B.lvl * 0.1;
        B.t += dt;
        if (B.end) { B.c = Math.min(1, B.c + dt * 1.2); if (B.t > 0.9) { finish(g, B.end === 1); return; } }
        else if (B.mode === 'rest') { B.c = 1; if (B.t > 0.4) { B.mode = 'down'; B.t = 0; B.spoiled = false; } }
        else if (B.mode === 'down') { B.c = Math.max(0, 1 - B.t / Td); if (B.c <= 0) { B.mode = 'bottom'; B.t = 0; } }
        else if (B.mode === 'bottom') {
          B.c = 0;
          if (B.spoiled || B.t > 0.42) { if (!B.spoiled) { B.strain++; B.say = 'Stuck! The Trainer helps it up.  ·  strain ' + B.strain + ' of 3'; snd(g, a => a.thud()); } B.mode = 'up'; B.clean = false; B.t = 0; B.c0 = 0; }
        } else if (B.mode === 'up') {
          const d = B.clean ? 0.42 : 0.95; B.c = Math.min(1, B.c0 + (1 - B.c0) * (B.t / d));
          if (B.t >= d) { if (B.reps >= 5) { B.end = 1; B.t = 0; } else if (B.strain >= 3) { B.end = 2; B.t = 0; } else { B.mode = 'rest'; B.t = 0; } }
        }
        if (B.strain >= 3 && !B.end && B.mode !== 'up') { B.end = 2; B.t = 0; }
        // the lifter on the bench (head toward the rack), the bar in the hands, the Trainer over the bar
        const c = B.c, by = UY + 0.9 + 0.36 * c;
        toW(bx, UY + 0.6, bz - 1.08); PL.pos.copy(vA); PL.vy = 0; PL.speed = 0; PL.stun = 0.25; PL.obj.position.copy(PL.pos); PL.obj.rotation.set(-PI / 2, 0, PI);
        const ch = PL.char;
        if (ch && ch.arms) {
          ch.pose(0, 0, t);
          for (const m of ch.arms) { m.sh.rotation.x = -1.05 - 0.52 * c; m.sh.rotation.z = m.s * (0.85 - 0.7 * c); m.el.rotation.x = -1.75 * (1 - c); }
          for (const l of ch.legs) { l.hip.rotation.x = -0.3; l.knee.rotation.x = 1.5; }
        }
        bar.position.set(bx, by, bz + 0.3);
        if (tr) { tr.holder.rotation.y = PI; B.cheer = Math.max(0, B.cheer - dt); for (const m of tr.ch.arms) { m.sh.rotation.x = B.cheer > 0 ? -2.7 : -0.75 - 0.25 * c; m.sh.rotation.z = m.s * 0.2; m.el.rotation.x = B.cheer > 0 ? -0.3 : -0.5; } }
        camSet(g, bx - 0.9, UY + 2.1, bz - 2.5, bx, UY + 0.85, bz + 0.25, 52);
        follow('arc-bench', g, 'Press!');
        HUD.show(`Bench press · ${LB[B.lvl]} lb`, B.say || `rep ${B.reps} of 5`); HUD.bar(c, 0, 0.3 - B.lvl * 0.025);
      },
    });
  }

  // ---------------------------------------------------------------- the 3 m springboard: time the bounce, three judges
  {
    const dx0 = -85.5, by = PD + 3.04, z0 = WELL.z1 + 0.25, z1 = WELL.z1 - 4.25;
    const D = { mode: 'idle', t: 0, ph: 0, q: 0, v0: 0, T: 1, rot: 0, cz: 0 };
    const N = 70, sp = new Float32Array(N * 3), sv = new Float32Array(N * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const dot = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const q = cv.getContext('2d'), gr = q.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })();
    const splash = new THREE.Points(sg, new THREE.PointsMaterial({ map: dot, size: 0.16, color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false })); splash.visible = false; splash.frustumCulled = false; ik.root.add(splash);
    let splT = -1;
    const doSplash = (x, z, k) => { for (let i = 0; i < N; i++) { const a = Math.random() * 2 * PI, s = (0.5 + Math.random() * 1.6) * k; sp.set([x, WY, z], i * 3); sv.set([Math.cos(a) * s, (2.5 + Math.random() * 3.5) * k, Math.sin(a) * s], i * 3); } splash.visible = true; splT = 0; };
    const stop = (g) => { D.mode = 'idle'; unfollow('arc-dive'); HUD.hide(); if (g) { camOff(g); g.player.obj.rotation.set(0, 0, 0); release(g, -89.0, PD, WELL.z1 + 0.9, 0, -1); } };
    ik.spot('arc-dive', -89.0, WELL.z1 + 0.9, 'Dive off the 3 m board', (g, s, ints) => {
      if (!live(ints)) return;
      if (D.mode === 'idle') { D.mode = 'walk'; D.t = 0; const b = flag('arc.dive.best'); g.hud.toast('3 m springboard', `Up the ladder and out to the end. Press E at the top of the bounce (the green end of the meter) for height.${b ? ' Best score: ' + b.toFixed(1) + '.' : ''}`, 4600); return; }
      if (D.mode !== 'bounce') return;
      const v = 0.5 - 0.5 * Math.cos(D.ph);
      D.q = Math.max(0, Math.min(1, 1 - Math.max(0, 0.84 - v) / 0.6)); D.v0 = 3.2 + 2.5 * D.q;
      D.T = (D.v0 + Math.sqrt(D.v0 * D.v0 + 19.6 * (by + 0.9 - WY - 0.3))) / 9.8;
      D.rot = D.q >= 0.8 ? -3 * PI : D.q >= 0.42 ? -PI : -PI / 2;
      D.mode = 'air'; D.t = 0; snd(g, a => a.blip(300, 0.2, 'sine', 0.12));
    }, { y: PD, r: 2.0 });
    GAMES.push({
      reset: () => { D.mode = 'idle'; unfollow('arc-dive'); },
      update(dt, t, g) {
        if (splT >= 0) { splT += dt; for (let i = 0; i < N; i++) { sv[i * 3 + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) sp[i * 3 + k] += sv[i * 3 + k] * dt; if (sp[i * 3 + 1] < WY) { sp[i * 3 + 1] = WY; sv[i * 3] *= 0.5; sv[i * 3 + 2] *= 0.5; sv[i * 3 + 1] = 0; } } sg.attributes.position.needsUpdate = true; splash.material.opacity = Math.max(0, 0.9 - splT * 0.55); if (splT > 1.8) { splT = -1; splash.visible = false; } }
        if (D.mode === 'idle') return;
        const PL = g.player, ch = PL.char; D.t += dt;
        let look = [dx0, by + 0.9, z1];
        if (D.mode === 'walk') {
          const f = Math.min(1, D.t / 1.5); hold(g, dx0, by, z0 + (z1 - z0) * f, 0, -1);
          if (ch) ch.pose(D.t * 7, 0.4, t);
          HUD.show('3 m springboard', 'Walking out to the end. It looks a lot higher from up here.'); HUD.bar(null);
          if (f >= 1) { D.mode = 'bounce'; D.t = 0; D.ph = 0; }
        } else if (D.mode === 'bounce') {
          D.ph += dt * 4.4; const v = 0.5 - 0.5 * Math.cos(D.ph);
          hold(g, dx0, by - 0.1 + v * 0.3, z1, 0, -1);
          if (ch && ch.arms) { ch.pose(0, 0, t); for (const m of ch.arms) { m.sh.rotation.x = -0.3 - 2.3 * v; m.el.rotation.x = -0.2; } for (const l of ch.legs) { l.hip.rotation.x = -0.5 * (1 - v); l.knee.rotation.x = 0.9 * (1 - v); } }
          HUD.show('3 m springboard', 'Press E at the top of the bounce'); HUD.bar(v, 0.84, 1);
          look = [dx0, by + 0.9, z1];
          if (D.t > 14) { stop(g); g.hud.toast('3 m springboard', 'You walk back down the ladder. The line behind you applauds politely.', 3200); return; }
        } else if (D.mode === 'air') {
          const k = D.t, cy = by + 0.9 + D.v0 * k - 4.9 * k * k, cz = z1 - 1.25 * k, f = Math.min(1, k / D.T), th = D.rot * Math.pow(f, 1.15);
          D.cz = cz;
          toW(dx0, cy - 0.9 * Math.cos(th), cz - 0.9 * Math.sin(th)); PL.pos.copy(vA); PL.vy = 0; PL.speed = 0; PL.stun = 0.25; PL.obj.position.copy(PL.pos); PL.obj.rotation.set(th, PI - faceW(0, -1), 0);
          if (ch && ch.arms) {
            ch.pose(0, 0, t);
            const tuck = D.q >= 0.8 && f > 0.15 && f < 0.72;
            for (const m of ch.arms) { m.sh.rotation.x = tuck ? -1.0 : -3.0; m.sh.rotation.z = m.s * 0.1; m.el.rotation.x = tuck ? -1.7 : 0; }
            for (const l of ch.legs) { l.hip.rotation.x = tuck ? -1.9 : 0; l.knee.rotation.x = tuck ? 2.0 : 0; }
          }
          look = [dx0, cy, cz];
          HUD.show('3 m springboard', D.q >= 0.8 ? 'Forward one and a half, tucked!' : D.q >= 0.42 ? 'A clean forward dive...' : 'Not much height on that...'); HUD.bar(null);
          if (k >= D.T) {
            D.mode = 'under'; D.t = 0; doSplash(dx0, cz, D.q < 0.42 ? 1.5 : 0.75 + (1 - D.q) * 0.5); snd(g, a => { a.thud(); if (a.whoosh) a.whoosh(); });
            const sc = [0, 1, 2].map(() => Math.max(1, Math.min(10, Math.round((D.q < 0.42 ? 1.5 + D.q * 5 : 3.3 + 6.5 * D.q + (Math.random() - 0.5) * 0.9) * 2) / 2)));
            const tot = sc[0] + sc[1] + sc[2], b = flag('arc.dive.best'), rec = tot > b;
            if (rec) setFlag('arc.dive.best', tot);
            setTimeout(() => {
              g.hud.toast(`Judges: ${sc.map(v => v.toFixed(1)).join(' · ')}`, (D.q < 0.42 ? 'SMACK. A belly flop off the three metre. The Lifeguard winces; the Coach pretends to write something down. ' : D.q >= 0.8 ? 'One and a half somersaults and barely a ripple. The Coach asks if you have a free period at 6 am. ' : 'In clean, a bit short of height. Jump at the very top of the bounce. ') + `Total ${tot.toFixed(1)}${rec && b ? ', a new best' : ''}.`, 6000);
              if (!once(g, 'arc.dive.first', 10, 'Off the 3 m board') && rec && b) award(g, 3, 'Diving best');
              if (tot >= 27) { once(g, 'arc.dive.27', 10, 'Three nines from the judges'); snd(g, a => a.success()); }
            }, 900);
          }
        } else if (D.mode === 'under') {
          toW(dx0, WY - 1.3 - Math.sin(Math.min(1, D.t / 1.4) * PI) * 1.2, D.cz - D.t * 0.8); PL.pos.copy(vA); PL.vy = 0; PL.speed = 0; PL.stun = 0.25; PL.obj.position.copy(PL.pos); PL.obj.rotation.set(-PI / 2, PI - faceW(0, -1), 0);
          look = [dx0, WY, D.cz]; HUD.hide();
          if (D.t > 1.9) { stop(g); return; }
        }
        camSet(g, -95.2, PD + 3.6, WELL.z0 + 1.2, look[0], look[1] * 0.6 + (PD + 1.2) * 0.4, look[2], 50);
        follow('arc-dive', g, D.mode === 'bounce' ? 'Jump!' : 'Steady...');
      },
    });
  }

  // ---------------------------------------------------------------- the lounge: a smoothie cart (3 acorns), with a reason to drink it
  {
    const sx = -10.0, sz = 3.7;
    ik.counter(sx, sz, 2.6, -PI / 2, { body: 'wood', bodyColor: '#e9e6df', top: 'wood', topColor: '#c8a476', h: 1.05, d: 0.7 });
    ik.box('paint', sx + 0.36, 0.08, sz - 1.3, sx + 0.38, 0.95, sz + 1.3, { color: ORANGE });
    for (const [k, c] of [[-0.8, '#e8457a'], [-0.3, '#58b947'], [0.2, '#f2a31b']]) { ik.cyl('glass', sx, 1.05, sz + k, 0.11, 0.09, 0.34, { seg: 12 }); ik.cyl('plastic', sx, 1.06, sz + k, 0.095, 0.08, 0.24, { seg: 12, color: c }); ik.cyl('plastic', sx, 1.39, sz + k, 0.12, 0.12, 0.05, { seg: 12, color: '#2a2c30' }); }
    ik.text('', -11.64, 2.3, sz, { w: 2.4, h: 1.3, ry: PI / 2, bg: '#fff8ec', draw: (g, w, h) => { g.fillStyle = ORANGE; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#fff'; g.font = `800 ${h * 0.13}px system-ui`; g.textAlign = 'center'; g.fillText('RECOVERY BAR', w / 2, h * 0.14); g.fillStyle = NAVY; g.font = `600 ${h * 0.085}px system-ui`; g.textAlign = 'left'; ['Leg Day Regret  ·  berry, banana', 'Green Street Green  ·  spinach, mango', 'The Alma Mater  ·  orange, vanilla', 'Any smoothie: 3 acorns'].forEach((s, i) => g.fillText(s, w * 0.06, h * (0.36 + i * 0.16))); } });
    const baristaDef = npc(sx - 0.95, sz, { pose: 'serve', ry: PI / 2, seed: 947, look: { style: 1, top: 1, backpack: false }, name: 'Recovery Bar', say: ['Protein is extra. Advice is free: stretch.', 'The Alma Mater is our best seller. It tastes like graduating.'] });
    void baristaDef;
    const NAMES = ['Leg Day Regret', 'Green Street Green', 'The Alma Mater'];
    ik.spot('arc-smoothie', sx + 1.1, sz, 'Order a smoothie (3 acorns)', (g) => {
      const f = g.fun;
      if (f && f.s && f.s.pts < 3) { g.hud.toast('Recovery Bar', 'Three acorns a smoothie, and you are short. Go earn some: the free-throw line is in Gym 2.', 4200); return; }
      if (f && f.s) { f.s.pts = Math.max(0, f.s.pts - 3); if (f.save) f.save(); if (f.ui && f.ui.setPoints) f.ui.setPoints(f.s.pts, true); }
      const n = flag('arc.smoothies') + 1, nm = NAMES[(n - 1) % 3]; setFlag('arc.smoothies', n);
      snd(g, a => a.chirp());
      g.hud.toast(nm, ['Cold, thick, and gone in four sips. You feel faster already (you are not, but you feel it).', 'Brain freeze. Worth it. The blender drowns out the whole lounge for six seconds.', 'It tastes like a workout you did not do. Excellent.'][(n - 1) % 3] + (n === 3 ? ' That is the whole menu: the barista stamps your card.' : ''), 4800);
      if (n === 3) award(g, 12, 'Tried the whole Recovery Bar menu');
    }, { r: 1.5 });
  }

  const G0 = ctx && ctx.game;
  if (I && I.on) I.on('exit', () => {
    for (const G of GAMES) { try { G.reset(); } catch { /* already gone */ } }
    if (G0 && G0.player) { if (cam.on && G0.rig) camOff(G0); if (G0.player.obj && Math.abs(G0.player.obj.rotation.x) > 0.01) G0.player.obj.rotation.x = 0; }
    cam.on = false; HUD.kill();
  });
  ik.onUpdate((dt, t, g, it) => {
    if (!it || !it.root || !g || !g.player) return;
    IT = it;
    const people = it.npcs || [];
    for (const G of GAMES) G.update(dt, t, g, people);
  });
}

// a small on-screen panel for the mini-games: a title, a meter (a marker and a green zone) and one line of text
function playHud() {
  let el = null, T = null, B = null, Z = null, M = null, S = null, lt = '', ls = '';
  const make = () => {
    el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:13%;transform:translateX(-50%);z-index:30;pointer-events:none;box-sizing:border-box;width:min(380px,86vw);padding:10px 16px 12px;border-radius:14px;background:rgba(13,22,42,.86);border:1px solid rgba(255,255,255,.16);border-left:4px solid #ff5f05;box-shadow:0 8px 28px rgba(0,0,0,.35);color:#fff;font:600 14px system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;text-align:center';
    el.innerHTML = '<div style="font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#ffb27a"></div><div style="position:relative;height:16px;margin:8px 0 7px;border-radius:8px;background:rgba(255,255,255,.16);overflow:hidden"><div style="position:absolute;top:0;bottom:0;background:#35d07f"></div><div style="position:absolute;top:0;bottom:0;width:6px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 8px rgba(255,255,255,.9)"></div></div><div style="line-height:1.35"></div>';
    [T, B, S] = el.children; [Z, M] = B.children; lt = ls = '';
    document.body.appendChild(el);
  };
  return {
    show(title, sub) { if (!el) make(); el.style.display = 'block'; if (title !== lt) T.textContent = lt = title; if (sub !== ls) { ls = sub; S.textContent = touchWords(sub); } },
    bar(v, z0 = 0, z1 = 0) { if (!el) return; if (v === null) { B.style.display = 'none'; return; } B.style.display = 'block'; Z.style.left = (z0 * 100) + '%'; Z.style.width = ((z1 - z0) * 100) + '%'; M.style.left = (Math.max(0, Math.min(1, v)) * 100) + '%'; },
    hide() { if (el) el.style.display = 'none'; },
    kill() { if (el) { el.remove(); el = null; } },
  };
}

// the Block I as a 2D shape (h tall, centred on x = 0, standing on y = 0), grown by `o` for the outline
function blockIShape(h, o) {
  const s = h / 2.4, sw = 0.85 * s + o, st = 0.375 * s + o, sh = 0.55 * s, y0 = -o, y1 = h + o;
  const p = [[-sw, y0], [sw, y0], [sw, sh + o], [st, sh + o], [st, h - sh - o], [sw, h - sh - o], [sw, y1], [-sw, y1], [-sw, h - sh - o], [-st, h - sh - o], [-st, sh + o], [-sw, sh + o]];
  return new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
}
// the Block I drawn on a canvas (banners)
function blockI(g, cx, cy, h, fill, line) {
  const s = h / 2.4, P = [[-0.85, 0], [0.85, 0], [0.85, 0.55], [0.375, 0.55], [0.375, 1.85], [0.85, 1.85], [0.85, 2.4], [-0.85, 2.4], [-0.85, 1.85], [-0.375, 1.85], [-0.375, 0.55], [-0.85, 0.55]];
  g.beginPath(); P.forEach(([x, y], i) => { const X = cx + x * s, Y = cy + h / 2 - y * s; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath();
  g.lineWidth = h * 0.05; g.strokeStyle = line; g.stroke(); g.fillStyle = fill; g.fill();
}
