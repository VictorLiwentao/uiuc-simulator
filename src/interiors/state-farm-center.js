// State Farm Center (the Assembly Hall, 1963): the round basketball arena under the folded concrete dome.
//
// Layout (local frame: door 0 is the east lobby door at the origin, +z runs west into the building, +x is south):
//   - east lobby (team store on the right, trophy case on the left), opening into
//   - the concourse, a ring right round the building (r 40..50 m about centre court at (0, CZ)) with glass on the
//     outside and concession stands on the inside; the two west entrances open into its far side
//   - eight portals through the upper bowl to the cross aisle (r 31.6..34.6) that looks down into the bowl
//   - the lower bowl steps down 5.1 m to the event floor: aisle stairs at the east, south and west portals
//   - Lou Henson Court on the floor (long axis north-south, i.e. along x), a centre-hung scoreboard above it
//   - the players' tunnel at the north end, under the seats, to the locker room; a service ladder there climbs to
//     the catwalk over the court
// Angles: a = 0 points from centre court back to the east door, growing toward +x (south): pt(r, a).
//
// Things to do: shoot from five marked spots (a shot meter: E starts it, E releases), a ten-shot free-throw
// challenge, the I-L-L / I-N-I chant with the Orange Krush (answer on the beat), the T-shirt launcher, the halftime
// light show, a courtside seat, a lucky sign in the locker room, and a ball drop from the catwalk.
import * as THREE from 'three';
import { ShotView } from './shotview.js';
import { touchWords } from '../input.js';
import { mergeGeometries } from './kit.js';

const PI = Math.PI, D2R = PI / 180;
const CXW = -751.4, CZW = 1222.6;                                   // the dome's centre in the world
const wp = (r, deg) => [CXW + r * Math.cos(deg * D2R), CZW + r * Math.sin(deg * D2R)];
const CZ = 60;                                                       // centre court, local z
const pt = (r, a) => [r * Math.sin(a), CZ - r * Math.cos(a)];
const YF = 0, YC = 5.1, RF = 20.5, NL = 14, DL = 11.1 / NL, RISE = YC / NL;   // event floor, concourse level, lower bowl rows
// (the event floor is the zero level and the concourse is 5.1 m up: the game's camera never goes below y = 0.3)
const RA0 = RF + NL * DL, RA1 = 34.6, RC0 = 40, RC1 = 50, HC = YC + 4.2;    // cross aisle, concourse
const NU = 13, DU = 0.92, RU = 0.5, YU = YC + 3.0, RUP = 34.75;             // upper bowl rows
const WZ = CZ + RC1;                                                 // the west stair hall starts here
const ORANGE = '#ff5f05', NAVY = '#13294b', WALLC = '#e6e2d8';
const BX = 12.75;                                                    // rim centres at x = +-BX

export const meta = {
  id: 'state-farm-center', name: 'State Farm Center', osm: 'w899034633',
  doors: [
    { at: [-661.0, 1222.6], n: [1, 0], half: 3, label: 'Enter State Farm Center' },
    // the two west doors are on the glass pavilions' outer faces (r 76 and 73), which stand out past the deck's outline:
    // pinned there, so the prompt is not inside the pavilion's collision and leaving does not put you in it
    { at: wp(76, 148.5), n: [Math.cos(148.5 * D2R), Math.sin(148.5 * D2R)], pin: true, half: 3, label: 'Enter State Farm Center (west entrance)', local: [5.5, WZ + 12.4, PI] },
    { at: wp(73, -156.5), n: [Math.cos(-156.5 * D2R), Math.sin(-156.5 * D2R)], pin: true, half: 3, label: 'Enter State Farm Center (west entrance)', local: [-5.5, WZ + 12.4, PI] },
  ],
};

export function build(ik, ctx) {
  const game = ctx.game, I = ctx.interiors, flags = ctx.flags || {};
  const low = ik.quality.key === 'low';
  ik.ambient = { sky: '#f4f1ea', ground: '#8d8982', k: 1.15, env: 0.18 };
  ik.keyK = 0.45; ik.exposure = 1.0; ik.range = 260;
  let seed = 4242; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const wrap = (d) => Math.atan2(Math.sin(d), Math.cos(d));
  const uv = (a) => ({ u: [Math.sin(a), -Math.cos(a)], v: [Math.cos(a), Math.sin(a)] });      // radial out, tangent
  const P2 = (a, r, w) => { const { u, v } = uv(a); return [u[0] * r + v[0] * w, CZ + u[1] * r + v[1] * w]; };
  const STEP = { rough: 0.9, side: 'double' }, TINT = { clear: 0.62, rough: 0.15, color: '#1c2a3a' };
  const audio = () => (game.acts && game.acts.audio) || null;
  const snd = (fn) => { try { const a = audio(); if (a) fn(a); } catch { /* silent */ } };
  const award = (n, why, o) => { try { if (game.fun && game.fun.award) game.fun.award(n, why, o); } catch { /* no points */ } };
  const flag = (k) => !!(I && I.flags && I.flags[k]);
  const setFlag = (k) => { if (I && I.setFlag) I.setFlag(k, true); };

  // ================================================================== shell: east lobby (ground level) and its grand stair
  const LW = 12, LZ = CZ - Math.sqrt(RC1 * RC1 - LW * LW), LA = Math.asin(LW / RC1), SW = 3.5;
  ik.floor('terrazzo2', -LW, 0, LW, LZ + 0.4, 0);
  ik.ceiling('ceiling', -LW, 0, LW, LZ + 1.0, HC - 0.03);
  ik.wall('plaster', LW, -0.1, -LW, -0.1, 0, HC, { color: WALLC, window: 'window', openings: [{ at: 1.0, w: 7.4, y0: 0.5, y1: 8.2 }, { at: LW - 1.7, w: 3.4, y0: 0, y1: 2.6 }, { at: 2 * LW - 8.4, w: 7.4, y0: 0.5, y1: 8.2 }] });
  ik.entrance({ w: 3.4, h: 2.6 });
  for (const sx of [-1, 1]) ik.quad(TINT, [sx * 3.6, 0.5, 0.06], [sx * 11, 0.5, 0.06], [sx * 11, 8.2, 0.06], [sx * 3.6, 8.2, 0.06]);
  ik.wall('plaster', LW + 0.1, LZ + 0.3, LW + 0.1, -0.2, 0, HC, { color: WALLC });
  ik.wall('plaster', -LW - 0.1, -0.2, -LW - 0.1, LZ + 0.3, 0, HC, { color: WALLC });
  for (const x of [-7, 0, 7]) for (const z of [3, 8]) ik.lightPanel(x, HC - 0.04, z, 1.4, 1.4);
  // a stair hall: ground floor at y = 0, a wide stair up to the concourse (used at the east lobby and the west doors)
  const stairHall = (zLow, zHigh, dir, aMid, halfW, rail) => {
    ik.stairs(-SW, Math.min(zLow, zHigh), SW, Math.max(zLow, zHigh), 0, YC, dir, { mat: 'terrazzo', color: '#d9d6cf' });
    for (const sd of [-1, 1]) {
      ik.solidBox(Math.min(sd * (SW + 0.02), sd * (SW + 0.3)), Math.min(zLow, zHigh) + 0.3, Math.max(sd * (SW + 0.02), sd * (SW + 0.3)), Math.max(zLow, zHigh), 0, YC + 1.1);
      for (const off of [0, 0.16]) { const x = sd * (SW + off), A = [x, 0, zLow], B = [x, 0, zHigh], C = [x, YC + 1.0, zHigh], D = [x, 1.0, zLow]; ik.quad('plaster', A, B, C, D, NAVY); ik.quad('plaster', B, A, D, C, NAVY); }
    }
    // the wall under the concourse edge either side of the stair, and a rail along the edge above it
    const a0 = Math.asin((SW + 0.3) / (RC1 + 0.25)), a1 = Math.asin((halfW + 0.4) / (RC1 + 0.25));
    for (const sd of [-1, 1]) {
      arcWall('plaster', RC1 + 0.25, aMid + sd * a0, aMid + sd * a1, 0, YC, { color: NAVY, seg: 5 });
      if (rail) for (let k = 0; k < 2; k++) { const p = pt(RC1 + 0.1, aMid + sd * (a0 + (a1 - a0) * k / 2)), q = pt(RC1 + 0.1, aMid + sd * (a0 + (a1 - a0) * (k + 1) / 2)); ik.railing(p[0], p[1], q[0], q[1], YC); }
    }
  };

  // ================================================================== shell: ring walls, floors, ceilings
  const arcWall = (m, r, a0, a1, y0, y1, o = {}) => {
    const n = Math.max(1, Math.round(Math.abs(a1 - a0) * r / (o.seg || 4.6)));
    for (let i = 0; i < n; i++) {
      const p = pt(r, a0 + (a1 - a0) * i / n), q = pt(r, a0 + (a1 - a0) * (i + 1) / n), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      ik.wall(m, p[0], p[1], q[0], q[1], y0, y1, { thick: o.thick ?? 0.3, color: o.color, window: 'window', openings: o.win ? [{ at: 0.22, w: L - 0.44, y0: y0 + o.win[0], y1: y0 + o.win[1] }] : undefined });
      if (o.win) { const k = (r - 0.1) / r, a = [p[0] * k, CZ + (p[1] - CZ) * k], b = [q[0] * k, CZ + (q[1] - CZ) * k]; ik.quad(TINT, [a[0], y0 + o.win[0], a[1]], [b[0], y0 + o.win[0], b[1]], [b[0], y0 + o.win[1], b[1]], [a[0], y0 + o.win[1], a[1]]); }
    }
  };
  const sectorRing = (r0, r1, a0, a1, n = 5) => { const R = []; for (let i = 0; i <= n; i++) R.push(pt(r1, a0 + (a1 - a0) * i / n)); for (let i = n; i >= 0; i--) R.push(pt(r0, a0 + (a1 - a0) * i / n)); return R; };
  stairHall(1.7, CZ - RC1 + 0.25, '+z', 0, LW, true);
  ik.text('STATE FARM CENTER', 0, YC + 3.6, CZ - RC1 - 0.2, { w: 7.5, h: 0.8, ry: PI, bg: NAVY, fg: '#ffffff', glow: 1.3 });
  // floors at concourse level: one terrazzo ring to look at, sectors to walk on
  ik.geo('terrazzo', new THREE.RingGeometry(RA0, RC1 + 0.3, 96, 1), 0, YC, CZ, { rx: -PI / 2, uvScale: 2 * (RC1 + 0.3) });
  for (let k = 0; k < 16; k++) {
    const a0 = k * PI / 8, a1 = (k + 1) * PI / 8;
    ik.floorZone(sectorRing(RA0 - 0.05, RA1 + 0.1, a0, a1), YC);
    ik.floorZone(sectorRing(RC0 - 0.3, RC1 + 0.6, a0, a1), YC);
    ik.ceilZone(sectorRing(RC0 - 0.3, RC1 + 0.6, a0, a1), HC);
  }
  ik.geo({ preset: 'ceiling', noShadow: true }, new THREE.RingGeometry(37.4, RC1 + 0.3, 96, 1), 0, HC, CZ, { rx: PI / 2, uvScale: 2 * (RC1 + 0.3) });
  // outer wall: glass all the way round, open over the east lobby and over the west stair hall
  const WA = Math.asin((SW + 0.5) / RC1);
  arcWall('plaster', RC1, LA, PI - WA, YC, HC, { color: WALLC, win: [0.45, 3.7], seg: 5.2 });
  arcWall('plaster', RC1, PI + WA, 2 * PI - LA, YC, HC, { color: WALLC, win: [0.45, 3.7], seg: 5.2 });
  // the west stair hall: both west entrances come in at ground level here and climb to the concourse
  {
    const VW = 9, Z1 = WZ + 14;
    ik.floor('terrazzo2', -VW, WZ - 0.6, VW, Z1, 0);
    ik.ceiling('ceiling', -VW, WZ - 0.4, VW, Z1, HC - 0.03);
    stairHall(WZ + 8.6, WZ - 0.25, '-z', PI, VW, false);
    ik.wall('plaster', VW + 0.1, WZ - 0.3, VW + 0.1, Z1 + 0.2, 0, HC, { color: WALLC });
    ik.wall('plaster', -VW - 0.1, Z1 + 0.2, -VW - 0.1, WZ - 0.3, 0, HC, { color: WALLC });
    ik.wall('plaster', -VW, Z1 + 0.1, VW, Z1 + 0.1, 0, HC, { color: WALLC, window: 'window', openings: [{ at: VW - 6.9, w: 2.8, y0: 0, y1: 2.6 }, { at: VW - 3.2, w: 6.4, y0: 0.5, y1: 8.2 }, { at: VW + 4.1, w: 2.8, y0: 0, y1: 2.6 }] });
    ik.quad(TINT, [-3.2, 0.5, Z1 - 0.06], [3.2, 0.5, Z1 - 0.06], [3.2, 8.2, Z1 - 0.06], [-3.2, 8.2, Z1 - 0.06]);
    [[5.5, 1], [-5.5, 2]].forEach(([x, di]) => {
      ik.quad('window', [x + 1.7, 0, Z1 + 0.8], [x - 1.7, 0, Z1 + 0.8], [x - 1.7, 2.8, Z1 + 0.8], [x + 1.7, 2.8, Z1 + 0.8]);
      ik.box('matte', x - 1.3, 0, Z1 - 1.2, x + 1.3, 0.012, Z1 - 0.05, { color: '#2a2b2e' });
      ik.floorZone([[x - 1.4, Z1 - 0.1], [x + 1.4, Z1 - 0.1], [x + 1.4, Z1 + 0.7], [x - 1.4, Z1 + 0.7]], 0);
      ik.solidBox(x - 2.2, Z1 + 0.6, x + 2.2, Z1 + 1.6, 0, 3);
      ik.exit(x, Z1 + 0.1, { r: 1.5, door: di });
      ik.text('EXIT', x, 2.95, Z1 - 0.06, { w: 1.2, h: 0.34, ry: PI, bg: '#1d6b3a', fg: '#ffffff', glow: 1.3 });
    });
    ik.text('', 0, YC + 3.4, WZ + 0.2, { w: 6.4, h: 1.5, ry: 0, bg: null, fg: ORANGE, glow: 1.5, lines: ['WEST ENTRANCE', 'Up the stairs to the concourse'], size: 0.3 });
    for (const x of [-5.5, 0, 5.5]) for (const z of [WZ + 4, WZ + 10]) ik.lightPanel(x, HC - 0.04, z, 1.4, 1.4);
    ik.plant(-8.2, Z1 - 0.8); ik.plant(8.2, Z1 - 0.8);
  }
  // portals: eight ways through the upper bowl from the concourse to the cross aisle
  const PORT = 1.6;
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4, a2 = a + PI / 4;
    for (const sd of [-1, 1]) {
      const A = P2(a, RA1 - 0.15, sd * PORT), B = P2(a, 37.4, sd * PORT), C = P2(a, RC0 + 0.15, sd * PORT);
      ik.wall('plaster', A[0], A[1], B[0], B[1], YC, YC + 3.0, { thick: 0.3, color: NAVY });
      ik.wall('plaster', B[0], B[1], C[0], C[1], YC, HC, { thick: 0.3, color: NAVY });
    }
    const ring = [P2(a, RA1 - 0.3, -PORT), P2(a, RC0 + 0.3, -PORT), P2(a, RC0 + 0.3, PORT), P2(a, RA1 - 0.3, PORT)];
    ik.floorZone(ring, YC); ik.ceilZone(ring, YC + 3.0);
    const l0 = P2(a, RC0, -PORT), l1 = P2(a, RC0, PORT);
    ik.wall('plaster', l0[0], l0[1], l1[0], l1[1], YC + 3.0, HC, { thick: 0.3, color: ORANGE, collide: false });
    const sg = P2(a, RC0 + 0.2, 0);
    ik.text('', sg[0], YC + 3.6, sg[1], { w: 3.0, h: 0.7, ry: PI - a, bg: ORANGE, fg: '#ffffff', lines: [`SECTIONS ${101 + k * 3} - ${103 + k * 3}`, ['EAST', 'SOUTHEAST', 'SOUTH', 'SOUTHWEST', 'WEST', 'NORTHWEST', 'NORTH', 'NORTHEAST'][k] + ' PORTAL'], size: 0.3 });
    // the walls between this portal and the next: the bowl front (cross aisle side) and the concourse's inner wall
    arcWall('plaster', RA1, a + Math.asin((PORT + 0.1) / RA1), a2 - Math.asin((PORT + 0.1) / RA1), YC, YC + 2.6, { color: NAVY });
    arcWall('plaster', RC0, a + Math.asin((PORT + 0.1) / RC0), a2 - Math.asin((PORT + 0.1) / RC0), YC, HC, { color: WALLC });
  }
  for (let k = 0; k < 8; k++) {
    const d = Math.asin((PORT + 0.3) / RC0);
    ik.geo('matte', new THREE.CylinderGeometry(RC0 + 0.2, RC0 + 0.2, 0.36, 24, 1, true, PI - (k + 1) * PI / 4 + d, PI / 4 - 2 * d), 0, YC + 1.2, CZ, { color: ORANGE });
    ik.geo('matte', new THREE.CylinderGeometry(RC0 + 0.19, RC0 + 0.19, 0.9, 24, 1, true, PI - (k + 1) * PI / 4 + d, PI / 4 - 2 * d), 0, YC + 0.45, CZ, { color: NAVY });
  }
  // light fixtures round the concourse
  for (let k = 0; k < 32; k++) { const a = (k + 0.5) / 32 * 2 * PI; const p = pt(45, a); ik.boxC('glow', p[0], HC - 0.03, p[1], 1.4, 0.02, 1.4, { ry: -a, color: new THREE.Color('#fff3df').multiplyScalar(2.6) }); }

  // ================================================================== the bowl: stepped concrete, seats, people
  const lathe = (P, seg, phi0, phiLen, color) => { const g = new THREE.LatheGeometry(P, seg, phi0, phiLen).toNonIndexed(); g.deleteAttribute('normal'); g.computeVertexNormals(); ik.geo(STEP, g, 0, 0, CZ, { color }); };
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const lowerProfile = (i0, i1, top) => {
    const P = []; if (top !== undefined) P.push(V2(RF + (i1 + 1) * DL, top));
    for (let i = i1; i >= i0; i--) { P.push(V2(RF + (i + 1) * DL, YF + i * RISE)); P.push(V2(RF + i * DL, YF + i * RISE)); }
    if (i0 > 0) P.push(V2(RF + i0 * DL, YF + (i0 - 1) * RISE));
    return P;
  };
  const TUN = 5 * D2R, TROW = 8;                                 // the players' tunnel cuts rows 0..7 at the north end
  lathe(lowerProfile(TROW, NL - 1, YC), 96, 0, 2 * PI, '#8f8c86');
  lathe(lowerProfile(0, TROW - 1), 96, 1.5 * PI + TUN, 2 * PI - 2 * TUN, '#8f8c86');
  {
    const P = [V2(48.4, YC + 11.9), V2(47.3, YC + 11.9), V2(47.3, YU + (NU - 1) * RU)];
    for (let i = NU - 1; i >= 0; i--) { P.push(V2(RUP + (i + 1) * DU, YU + i * RU)); P.push(V2(RUP + (i ? i * DU : 0.2), YU + i * RU)); }
    P.push(V2(RUP + 0.2, YU + 0.9), V2(RUP, YU + 0.9), V2(RUP, YC + 2.6));
    lathe(P, 96, 0, 2 * PI, '#8a8781');
  }
  // event floor
  ik.geo('concrete', new THREE.CircleGeometry(RF, 64), 0, YF, CZ, { rx: -PI / 2, color: '#23324f' });
  { const R = []; for (let i = 0; i < 40; i++) R.push(pt(RF + 0.15, i / 40 * 2 * PI)); ik.floorZone(R, YF); }
  // aisle stairs down from the east, south and west portals
  ik.stairs(-1, CZ - RA0 - 0.05, 1, CZ - RF, YF, YC, '-z', { mat: 'concrete', color: '#a5a29b', rail: false });
  ik.stairs(-1, CZ + RF, 1, CZ + RA0 + 0.05, YF, YC, '+z', { mat: 'concrete', color: '#a5a29b', rail: false });
  ik.stairs(RF, CZ - 1, RA0 + 0.05, CZ + 1, YF, YC, '+x', { mat: 'concrete', color: '#a5a29b', rail: false });
  // the seats themselves are solid: you keep to the aisles
  const par = (w) => (r) => Math.asin(w / r), radial = (d) => () => d;
  const bowlSolid = (aS, aE, offS, offE) => {
    const R = [], n = 9, r0 = RF + 0.05, r1 = RA0 - 0.12;
    const s0 = aS + offS(r0), e0 = aE - offE(r0), s1 = aS + offS(r1), e1 = aE - offE(r1);
    for (let i = 0; i <= n; i++) R.push(pt(r0, s0 + (e0 - s0) * i / n));
    for (let i = n; i >= 0; i--) R.push(pt(r1, s1 + (e1 - s1) * i / n));
    ik.solid(R, YF, YC + 1.0);
  };
  bowlSolid(0, PI / 2, par(1.12), par(1.12)); bowlSolid(PI / 2, PI, par(1.12), par(1.12));
  bowlSolid(PI, 1.5 * PI, par(1.12), radial(TUN + 0.004)); bowlSolid(1.5 * PI, 2 * PI, radial(TUN + 0.004), par(1.12));
  ik.solid(sectorRing(RF + TROW * DL, RA0 - 0.12, 1.5 * PI - TUN - 0.01, 1.5 * PI + TUN + 0.01, 2), YC - 2.0, YC + 1.0);   // over the tunnel
  // a rail along the top of the lower bowl
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * 2 * PI, a2 = (k + 1) / 72 * 2 * PI, p = pt(RA0 - 0.05, a), q = pt(RA0 - 0.05, a2);
    if (![0, PI / 2, PI].some(al => Math.abs(wrap((a + a2) / 2 - al)) < 0.05)) ik.tube('steel', [p[0], YC + 0.95, p[1]], [q[0], YC + 0.95, q[1]], 0.03, 5);
    if (![0, PI / 2, PI].some(al => Math.abs(wrap(a - al)) < 0.02)) ik.tube('steel', [p[0], YC, p[1]], [p[0], YC + 0.95, p[1]], 0.025, 5);
  }

  // seats (one instanced mesh) and the crowd (instanced bodies and heads; the Orange Krush bobs in four groups)
  const seats = [], krush = [[], [], [], []], others = [];
  const lowerAisle = (r, a, i) => {
    for (const al of [0, PI / 2, PI]) { const d = wrap(a - al); if (Math.cos(d) > 0 && Math.abs(r * Math.sin(d)) < 1.32) return true; }
    if (i < TROW && Math.abs(wrap(a - 1.5 * PI)) < TUN + 0.02) return true;
    for (const al of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) { const d = wrap(a - al); if (Math.cos(d) > 0 && Math.abs(r * Math.sin(d)) < 0.6) return true; }
    return false;
  };
  for (let i = 0; i < NL; i++) {
    const r = RF + i * DL + DL * 0.6, y = YF + i * RISE, n = Math.floor(2 * PI * r / 0.56);
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) / n * 2 * PI; if (lowerAisle(r, a, i)) continue;
      seats.push([r, a, y]);
      const dk = wrap(a - PI);
      if (Math.abs(dk) < 42 * D2R && i >= 1) krush[(dk < 0 ? 0 : 2) + ((k + i) & 1)].push([r, a, y]);
      else if (i < NL - 2 && rnd() < (i === 0 ? 0.5 : 0.2)) others.push([r, a, y]);
    }
  }
  for (let i = 0; i < NU; i++) {
    const r = RUP + i * DU + 0.58, y = YU + i * RU, n = Math.floor(2 * PI * r / 0.58);
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) / n * 2 * PI; let skip = false;
      for (let q = 0; q < 16; q++) { const d = wrap(a - q * PI / 8); if (Math.cos(d) > 0 && Math.abs(r * Math.sin(d)) < 0.55) { skip = true; break; } }
      if (skip) continue;
      seats.push([r, a, y]);
      if (i > 0 && rnd() < (low ? 0.06 : 0.11)) others.push([r, a, y]);
    }
  }
  // instanced, a quarter of the bowl to a mesh (with its own bounds: from the concourse the far quarters are not drawn); colours
  // are picked along the whole list first, so the split does not change who wears what
  const inst1 = (geo, mat, list, cols) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), o = new THREE.Object3D(), c = new THREE.Color();
    m.count = list.length;
    list.forEach((s, i) => { const [x, z] = pt(s[0], s[1]); o.position.set(x, s[2], z); o.rotation.y = -s[1]; o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (cols) m.setColorAt(i, c.set(cols[i])); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = false; m.receiveShadow = false; m.computeBoundingSphere(); m.frustumCulled = true; return m;
  };
  const inst = (geo, mat, list, colorOf) => {
    const cols = colorOf ? list.map((s, i) => colorOf(s, i)) : null, Q = [], QC = [];
    for (let q = 0; q < 4; q++) { Q.push([]); QC.push([]); }
    list.forEach((s, i) => { const q = Math.floor((((s[1] % (2 * PI)) + 2 * PI) % (2 * PI)) / (PI / 2)) & 3; Q[q].push(s); if (cols) QC[q].push(cols[i]); });
    const g = new THREE.Group();
    for (let q = 0; q < 4; q++) if (Q[q].length) g.add(inst1(geo, mat, Q[q], cols ? QC[q] : null));
    return g;
  };
  // faces nobody sees (the undersides of seat backs and seated bodies) are left out
  const noBottoms = (g) => {
    const p = g.attributes.position, I = g.index.array, keep = [];
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], ux = p.getX(b) - p.getX(a), uy = p.getY(b) - p.getY(a), uz = p.getZ(b) - p.getZ(a), vx = p.getX(c) - p.getX(a), vy = p.getY(c) - p.getY(a), vz = p.getZ(c) - p.getZ(a);
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (ny < -0.99 * Math.hypot(nx, ny, nz)) continue;
      keep.push(a, b, c);
    }
    g.setIndex(keep); return g;
  };
  const seatG = (() => { const top = new THREE.PlaneGeometry(0.46, 0.42); top.rotateX(-PI / 2); top.translate(0, 0.46, 0.06); const front = new THREE.PlaneGeometry(0.46, 0.1); front.translate(0, 0.41, 0.27); const b = new THREE.BoxGeometry(0.46, 0.56, 0.07); b.translate(0, 0.64, -0.17); return noBottoms(mergeGeometries([top, front, b])); })();
  const seatM = new THREE.MeshStandardMaterial({ color: '#f0661a', roughness: 0.72 });
  const seatMesh = inst(seatG, seatM, seats); seatMesh.traverse(m => { m.receiveShadow = true; }); seatMesh.name = 'sfc:seats'; ik.root.add(seatMesh);
  const bodyG = (() => { const a = new THREE.BoxGeometry(0.42, 0.56, 0.24); a.translate(0, 0.76, 0.02); const b = new THREE.BoxGeometry(0.4, 0.15, 0.42); b.translate(0, 0.53, 0.24); return noBottoms(mergeGeometries([a, b])); })();
  const headG = new THREE.SphereGeometry(0.115, 6, 4); headG.translate(0, 1.19, 0.03);
  const hairG = new THREE.SphereGeometry(0.122, 6, 2, 0, 2 * PI, 0, PI * 0.52); hairG.translate(0, 1.2, 0.015);
  const HAIR = ['#1d1713', '#2a1e16', '#4a3222', '#6b4a2a', '#111111', '#8a6a3c', '#3a2a20', '#c9a25c'];
  const bodyM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), headM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });
  const SKIN = ['#f1c9a5', '#e0ac7e', '#c68d5e', '#a5704a', '#7a4f33', '#f5d6b8'];
  const SHIRT = [ORANGE, ORANGE, ORANGE, '#f47a2a', NAVY, NAVY, '#f1f1ee', '#6b7078'];
  const armsG = (() => { const a = new THREE.BoxGeometry(0.1, 0.52, 0.1); a.translate(-0.27, 1.22, 0.04); const b = new THREE.BoxGeometry(0.1, 0.52, 0.1); b.translate(0.27, 1.22, 0.04); const c = new THREE.BoxGeometry(0.42, 0.72, 0.24); c.translate(0, 0.68, 0.02); return noBottoms(mergeGeometries([a, b, c])); })();
  const crowd = (list, shirt, up) => { const g = new THREE.Group(); g.add(inst(up ? armsG : bodyG, bodyM, list, shirt), inst(headG, headM, list, (s, i) => SKIN[(i * 7 + Math.round(s[0] * 13)) % SKIN.length]), inst(hairG, bodyM, list, (s, i) => HAIR[(i * 11 + Math.round(s[1] * 53)) % HAIR.length])); ik.root.add(g); return g; };
  const krushG = krush.map((l) => crowd(l.map(s => [s[0] - 0.14, s[1], s[2] + 0.36]), (s, i) => ['#ff7a14', '#ff8f2e', '#ff6a00', '#ffa040', '#ff7a14', '#f4f1ea'][(i * 7 + Math.round(s[1] * 211)) % 6], true));   // the Krush stands all game
  const othersG = crowd(others, (s, i) => SHIRT[(i * 5 + Math.round(s[1] * 97)) % SHIRT.length]);

  // ================================================================== the dome (folded plates) and the catwalk
  let domeMesh = null;
  {
    const N = 48, M = N * 2, RD = 48.6, Y0 = YC + 11.9, YA = YC + 27, H = YA - Y0, Rs = (RD * RD + H * H) / (2 * H);
    const yb = (r) => YA - Rs + Math.sqrt(Rs * Rs - r * r), rings = [0, 5, 10, 16, 22, 28, 34, 40, 45, RD];
    const V = (ri, j) => { const r = rings[ri], a = j / M * 2 * PI; return [r * Math.sin(a), yb(r) + (j % 2 ? 1.6 * r / RD : 0), r * Math.cos(a)]; };
    const pos = [], colr = [], cA = new THREE.Color('#dedbd3'), cB = new THREE.Color('#aeaba4');
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < M; j++) {
      const j2 = (j + 1) % M, a = V(i - 1, j), b = V(i, j), c = V(i, j2), d = V(i - 1, j2), C = j % 2 ? cA : cB;
      pos.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) colr.push(C.r, C.g, C.b);
      if (i > 1) { pos.push(...a, ...c, ...d); for (let q = 0; q < 3; q++) colr.push(C.r, C.g, C.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, emissive: '#55524c' }));
    m.position.set(0, 0, CZ); m.castShadow = false; m.receiveShadow = false; m.name = 'sfc:dome'; ik.root.add(m); domeMesh = m;
  }
  ik.geo(STEP, new THREE.CylinderGeometry(48.75, 48.75, 2.1, 96, 1, true), 0, YC + 12.9, CZ, { color: '#a9a69f' });
  const CY = YC + 10;                                                    // catwalk deck
  ik.floor('metal', -19, CZ - 1.1, 19, CZ + 1.1, CY, { thick: 0.1, color: '#3a3d42', ceilBelow: false });
  ik.railing(-19, CZ - 1.1, 19, CZ - 1.1, CY, { glass: true }); ik.railing(-19, CZ + 1.1, 19, CZ + 1.1, CY, { glass: true });
  ik.railing(-19, CZ - 1.1, -19, CZ + 1.1, CY, { glass: true }); ik.railing(19, CZ - 1.1, 19, CZ + 1.1, CY, { glass: true });
  for (const x of [-18, -9, 0, 9, 18]) for (const sz of [-1.1, 1.1]) ik.tube('steel', [x, CY, CZ + sz], [x, YC + 25.4, CZ + sz], 0.03, 5);
  for (let x = -17; x <= 17; x += 3.4) for (const sz of [-1.5, 1.5]) { ik.boxC('matte', x, CY - 0.5, CZ + sz, 0.9, 0.4, 0.5, { color: '#1b1c1f' }); ik.boxC('glow', x, CY - 0.53, CZ + sz, 0.76, 0.03, 0.4, { color: new THREE.Color('#fff6e6').multiplyScalar(3.4) }); }

  // ================================================================== the court
  ik.quad('oak', [-17.2, YF + 0.02, CZ - 9.7], [-17.2, YF + 0.02, CZ + 9.7], [17.2, YF + 0.02, CZ + 9.7], [17.2, YF + 0.02, CZ - 9.7], '#e2c08a');
  {
    const CW = 34.4, CD = 19.4, cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * CD / CW);
    const g = cv.getContext('2d'), s = 1024 / CW, X = (m) => (m + CW / 2) * s, Y = (m) => (m + CD / 2) * s, HL = 14.325, HW = 7.62;
    g.fillStyle = NAVY; g.fillRect(0, 0, cv.width, cv.height); g.clearRect(X(-HL), Y(-HW), 2 * HL * s, 2 * HW * s);
    g.fillStyle = 'rgba(255,95,5,0.92)';
    for (const sx of [-1, 1]) g.fillRect(Math.min(X(sx * HL), X(sx * (HL - 5.79))), Y(-2.44), 5.79 * s, 4.88 * s);
    g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    g.strokeRect(X(-HL), Y(-HW), 2 * HL * s, 2 * HW * s);
    g.beginPath(); g.moveTo(X(0), Y(-HW)); g.lineTo(X(0), Y(HW)); g.stroke();
    g.fillStyle = 'rgba(19,41,75,0.9)'; g.beginPath(); g.arc(X(0), Y(0), 1.83 * s, 0, 2 * PI); g.fill(); g.stroke();
    for (const sx of [-1, 1]) {
      g.strokeRect(Math.min(X(sx * HL), X(sx * (HL - 5.79))), Y(-2.44), 5.79 * s, 4.88 * s);
      g.beginPath(); g.arc(X(sx * (HL - 5.79)), Y(0), 1.83 * s, 0, 2 * PI); g.stroke();
      const th = Math.asin(6.6 / 6.75);
      g.beginPath(); g.moveTo(X(sx * HL), Y(-6.6)); g.lineTo(X(sx * (BX - 6.75 * Math.cos(th))), Y(-6.6));
      if (sx > 0) g.arc(X(BX), Y(0), 6.75 * s, PI + th, PI - th, true); else g.arc(X(-BX), Y(0), 6.75 * s, -th, th, false);
      g.lineTo(X(sx * HL), Y(6.6)); g.stroke();
      g.beginPath(); g.arc(X(sx * BX), Y(0), 1.22 * s, 0, 2 * PI); g.stroke();
    }
    // lettering: a plain block I at centre, the name on the baselines and sidelines
    g.fillStyle = ORANGE; g.textAlign = 'center'; g.textBaseline = 'middle';
    const I0 = 1.15 * s; g.fillRect(X(0) - I0 * 0.62, Y(0) - I0, I0 * 1.24, I0 * 0.5); g.fillRect(X(0) - I0 * 0.62, Y(0) + I0 * 0.5, I0 * 1.24, I0 * 0.5); g.fillRect(X(0) - I0 * 0.3, Y(0) - I0, I0 * 0.6, I0 * 2);
    g.fillStyle = '#ffffff'; g.font = `800 ${1.25 * s}px system-ui, sans-serif`;
    for (const sx of [-1, 1]) { g.save(); g.translate(X(sx * 15.75), Y(0)); g.rotate(sx * PI / 2); g.fillText('ILLINOIS', 0, 0); g.restore(); }
    g.font = `800 ${0.8 * s}px system-ui, sans-serif`;
    g.fillStyle = ORANGE; g.fillText('STATE FARM CENTER', X(0), Y(8.7)); g.fillText('LOU HENSON COURT', X(-7.5), Y(-8.7)); g.fillText('FIGHTING ILLINI', X(7.5), Y(-8.7));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    me.rotation.x = -PI / 2; me.rotation.z = PI; me.position.set(0, YF + 0.035, CZ); me.receiveShadow = true; me.name = 'sfc:court'; ik.root.add(me);
  }
  // baskets
  const netM = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
  const nets = {};
  for (const sx of [-1, 1]) {
    ik.boxC('glass', sx * 13.1, YF + 2.9, CZ, 0.04, 1.07, 1.83);
    ik.boxC('matte', sx * 13.12, YF + 2.88, CZ, 0.05, 0.05, 1.86, { color: '#f2f2f2' }); ik.boxC('matte', sx * 13.12, YF + 3.95, CZ, 0.05, 0.05, 1.86, { color: '#f2f2f2' });
    ik.boxC('matte', sx * 13.11, YF + 3.05, CZ, 0.05, 0.46, 0.6, { color: '#f2f2f2' });
    ik.geo('metal', new THREE.TorusGeometry(0.23, 0.014, 6, 20), sx * BX, YF + 3.05, CZ, { rx: PI / 2, color: ORANGE });
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.13, 0.42, 12, 3, true), netM); net.position.set(sx * BX, YF + 2.84, CZ); ik.root.add(net); nets[sx] = net;
    ik.tube('matte', [sx * 13.15, YF + 3.3, CZ], [sx * 16.3, YF + 2.3, CZ], 0.09, 6, { color: NAVY });
    ik.boxC('matte', sx * 16.6, YF, CZ, 1.5, 2.4, 1.2, { color: NAVY, collide: true });
    ik.boxC('matte', sx * 15.8, YF, CZ, 0.25, 1.9, 1.3, { color: ORANGE });
    ik.text('30', sx * 13.2, YF + 4.35, CZ, { w: 0.6, h: 0.4, ry: -sx * PI / 2, bg: '#0a0a0c', fg: '#ff3b30', glow: 2 });
  }
  // scorer's table and benches along the west sideline, courtside seats along the east one
  ik.boxC('matte', 0, YF, CZ + 9.9, 11, 0.78, 0.7, { color: '#16181c', collide: true });
  ik.text('ILLINOIS FIGHTING ILLINI  ·  LOU HENSON COURT', 0, YF + 0.42, CZ + 9.54, { w: 10.8, h: 0.6, ry: PI, bg: ORANGE, fg: '#ffffff', glow: 1.5 });
  for (let x = -4.8; x <= 4.8; x += 1.2) ik.chair(x, CZ + 10.75, PI, { y: YF, color: NAVY });
  for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) ik.chair(sx * (6.6 + k * 0.62), CZ + 10.0, PI, { y: YF, color: ORANGE });
  for (let k = 0; k <= 30; k++) { const x = -9.6 + k * 0.64; if (Math.abs(x) > 1.4) ik.chair(x, CZ - 10.1, 0, { y: YF, color: x > 1.9 && x < 3.7 ? ORANGE : NAVY }); }
  for (const sx of [-1, 1]) ik.boxC('matte', sx * 5.9, YF, CZ - 10.9, 8.6, 0.5, 0.2, { color: NAVY, collide: true });

  // ================================================================== the scoreboard
  const S = { clock: 20 * 60, half: 1, ill: 0, vis: 0, visT: 30, msg: '', msgT: 0, streak: 0, best: (I && I.flags && I.flags['sfc.best']) || 0, hype: 0, pop: [0, 0, 0, 0, 0], luck: 0, shot: null, ft: null, chant: null, show: 0, made: {}, dirty: true, sec: -1, shirtT: 0 };
  const sbC = document.createElement('canvas'); sbC.width = 512; sbC.height = 288; const sbG = sbC.getContext('2d');
  const sbT = new THREE.CanvasTexture(sbC); sbT.colorSpace = THREE.SRGBColorSpace;
  const drawSB = () => {
    const g = sbG, W = 512, H = 288; g.fillStyle = '#070b14'; g.fillRect(0, 0, W, H); g.fillStyle = ORANGE; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 30px system-ui, sans-serif'; g.fillStyle = ORANGE; g.fillText('ILLINOIS', 104, 40); g.fillStyle = '#dfe5ee'; g.fillText('VISITORS', 408, 40);
    g.font = '800 92px system-ui, sans-serif'; g.fillStyle = '#ffd24a'; g.fillText(String(S.ill), 104, 116); g.fillText(String(S.vis), 408, 116);
    const c = Math.max(0, Math.ceil(S.clock)); g.font = '800 56px system-ui, sans-serif'; g.fillStyle = '#ff4136'; g.fillText(`${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`, 256, 104);
    g.font = '700 22px system-ui, sans-serif'; g.fillStyle = '#9fb0c8'; g.fillText(S.half === 1 ? '1ST HALF' : '2ND HALF', 256, 44);
    g.fillStyle = NAVY; g.fillRect(14, 180, W - 28, 86);
    const msg = S.msgT > 0 && S.msg ? S.msg : (S.streak > 1 ? `STREAK ${S.streak}   BEST ${S.best}` : 'LOU HENSON COURT');
    let fs = 46; g.font = `800 ${fs}px system-ui, sans-serif`; while (g.measureText(msg).width > W - 60 && fs > 14) { fs -= 2; g.font = `800 ${fs}px system-ui, sans-serif`; }
    g.fillStyle = '#ffffff'; g.fillText(msg, 256, 224);
    sbT.needsUpdate = true; S.dirty = false;
  };
  const say = (msg, sec = 3) => { S.msg = msg; S.msgT = sec; S.dirty = true; };
  {
    const SY = YF + 10.8, m = new THREE.MeshBasicMaterial({ map: sbT, color: new THREE.Color(1.5, 1.5, 1.5) });
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, me = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.15), m); me.position.set(Math.sin(a) * 2.86, SY, CZ + Math.cos(a) * 2.86); me.rotation.y = a; me.name = 'sfc:scoreboard'; ik.root.add(me); }
    ik.boxC('matte', 0, SY - 1.75, CZ, 5.6, 3.5, 5.6, { color: '#101216' });
    ik.boxC('glow', 0, SY + 1.75, CZ, 5.9, 0.25, 5.9, { color: new THREE.Color(ORANGE).multiplyScalar(2.2) });
    ik.boxC('glow', 0, SY - 2.0, CZ, 5.9, 0.25, 5.9, { color: new THREE.Color(ORANGE).multiplyScalar(2.2), skip: 'b' });
    ik.boxC('matte', 0, SY - 2.02, CZ, 5.86, 0.04, 5.86, { color: '#101216' });
    for (const [x, z] of [[-2.6, -1], [2.6, -1], [-2.6, 1], [2.6, 1]]) ik.tube('steel', [x, SY + 2, CZ + z * 1.05], [x, CY, CZ + z * 1.05], 0.03, 5);
  }
  drawSB(); ik.root.userData.sfc = S;
  // championship banners in front of the back wall
  [['NCAA', 'FINAL FOUR', '1949'], ['NCAA', 'FINAL FOUR', '1951'], ['NCAA', 'FINAL FOUR', '1952'], ['NCAA', 'FINAL FOUR', '1989'], ['NCAA', 'FINAL FOUR', '2005'], ['BIG TEN', 'CHAMPIONS', ''], ['HOME OF THE', 'ORANGE', 'KRUSH']].forEach((L, i) => {
    const a = PI + (i - 3) * 0.16, p = pt(46.6, a);
    ik.text('', p[0], YC + 10.9, p[1], { w: 1.9, h: 2.5, ry: -a, bg: i % 2 ? NAVY : ORANGE, fg: '#ffffff', lines: L.filter(Boolean), size: 0.2, px: 200 });
  });

  // ================================================================== players' tunnel and locker room (floor level)
  ik.floor('concrete', -36.2, CZ - 2.45, -RF + 0.2, CZ + 2.45, YF + 0.01, { color: '#5a5d63' });
  for (const sd of [-1, 1]) {
    const p = pt(RF, 1.5 * PI + sd * TUN), q = pt(RF + TROW * DL, 1.5 * PI + sd * TUN);
    ik.wall('plaster', p[0], p[1], q[0], q[1], YF, YF + TROW * RISE, { thick: 0.3, color: NAVY });
    ik.wall('plaster', -(RF + TROW * DL), CZ + sd * 2.5, -36.2, CZ + sd * 2.5, YF, YF + 2.9, { thick: 0.3, color: '#d9d5cb' });
    ik.boxC('matte', -31.5, YF + 1.1, CZ + sd * 2.33, 9, 0.22, 0.03, { color: ORANGE });
  }
  ik.ceiling('ceiling', -36.2, CZ - 2.5, -(RF + TROW * DL) - 0.05, CZ + 2.5, YF + 2.88);
  ik.text('FIGHTING ILLINI', -(RF + TROW * DL) + 0.12, YF + 2.77, CZ, { w: 4.4, h: 0.42, ry: PI / 2, bg: ORANGE, fg: '#ffffff' });
  for (const x of [-29, -33]) ik.lightPanel(x, YF + 2.86, CZ, 0.6, 1.6);
  const LX0 = -50, LX1 = -36.4, LZ0 = CZ - 8, LZ1 = CZ + 8;
  ik.room(LX0, LZ0, LX1, LZ1, { y: YF, h: 3.0, floor: 'carpet', floorColor: '#24406e', ceil: 'ceiling', walls: 'plaster', wallColor: '#ece8df', doors: { w: [{ w: 4.6, h: 2.6 }] } });
  for (let k = 0; k < 9; k++) for (const sd of [-1, 1]) {
    const x = LX0 + 1.3 + k * 1.4, z = sd < 0 ? LZ0 + 0.32 : LZ1 - 0.32;
    ik.boxC('wood', x, YF, z, 1.25, 2.3, 0.6, { color: '#b9895a', collide: true });
    ik.boxC('matte', x, YF + 0.5, z - sd * 0.31, 1.05, 1.5, 0.02, { color: '#22252b' });
    ik.boxC('fabric', x, YF + 1.25, z - sd * 0.33, 0.5, 0.7, 0.03, { color: k % 2 ? ORANGE : '#f3f1ec' });
    ik.boxC('matte', x, YF + 2.05, z - sd * 0.31, 0.6, 0.14, 0.02, { color: ORANGE });
  }
  for (const sd of [-1, 1]) ik.boxC('wood', -43.5, YF, CZ + sd * 5.6, 10, 0.45, 0.5, { color: '#a87a4c', collide: true });
  ik.cyl('matte', -43.5, YF + 0.012, CZ, 2.2, 2.2, 0.012, { color: ORANGE, seg: 32 }); ik.cyl('matte', -43.5, YF + 0.026, CZ, 1.75, 1.75, 0.006, { color: NAVY, seg: 32 });
  ik.whiteboard(LX0 + 0.06, YF + 1.6, CZ, 3.6, 1.6, PI / 2, { lines: ['1. Rebound.  2. Run.', '3. Find the open shooter', 'Krush is LOUD: use it', 'Every Day Guys'] });
  ik.text('', LX1 - 0.12, YF + 2.0, CZ - 5.2, { w: 1.5, h: 0.9, ry: -PI / 2, bg: NAVY, fg: ORANGE, lines: ['EVERY', 'DAY', 'GUYS'], size: 0.26 });
  for (const [x, z] of [[-46.5, CZ - 3], [-40.5, CZ - 3], [-46.5, CZ + 3], [-40.5, CZ + 3]]) ik.lightPanel(x, YF + 2.98, z, 1.2, 0.6);
  // the service ladder in the tunnel
  for (const dx of [-0.25, 0.25]) ik.tube('steel', [-34.6 + dx, YF, CZ + 2.2], [-34.6 + dx, YF + 2.88, CZ + 2.2], 0.03, 6, { color: '#f2c230' });
  for (let k = 1; k < 9; k++) ik.tube('steel', [-34.85, YF + k * 0.32, CZ + 2.2], [-34.35, YF + k * 0.32, CZ + 2.2], 0.02, 5, { color: '#f2c230' });
  ik.text('CATWALK ACCESS  ·  CREW ONLY', -34.6, YF + 2.5, CZ + 2.3, { w: 1.6, h: 0.22, ry: PI, bg: '#f2c230', fg: '#111111' });

  // ================================================================== lobby and concourse fittings
  // team store (right of the door), trophy case and welcome wall (left)
  ik.text('ILLINI TEAM STORE', -LW + 0.06, 3.3, 5.2, { w: 6.4, h: 0.7, ry: PI / 2, bg: ORANGE, fg: '#ffffff', glow: 1.2 });
  for (const z of [2.2, 4.4, 6.6, 8.8]) ik.shelf(-LW + 0.4, z, 2.0, PI / 2, { kind: 'clothes', h: 2.2 });
  ik.table(-7.6, 3.2, 1.8, 1.0, { topColor: '#f1ede4' }); ik.table(-7.6, 5.6, 1.8, 1.0, { topColor: '#f1ede4' });
  for (const [x, z, c] of [[-8.0, 3.1, ORANGE], [-7.3, 3.3, NAVY], [-7.9, 5.5, '#f3f1ec'], [-7.2, 5.7, ORANGE]]) ik.boxC('fabric', x, 0.74, z, 0.42, 0.14, 0.34, { color: c });
  ik.counter(-7.6, 8.4, 3.0, 0, { bodyColor: NAVY });
  ik.text('', LW - 0.06, 2.3, 5.4, { w: 7.2, h: 2.4, ry: -PI / 2, bg: NAVY, fg: '#ffffff', lines: ['WELCOME TO', 'STATE FARM CENTER', 'Home of Fighting Illini basketball since 1963'], size: 0.17, draw: (g, W, H) => { g.fillStyle = ORANGE; g.fillRect(0, 0, W, H * 0.06); g.fillRect(0, H * 0.94, W, H * 0.06); } });
  ik.boxC('wood', 8.6, 0, 9.3, 2.6, 0.9, 0.9, { color: '#3a2c22', collide: true }); ik.boxC('glass', 8.6, 0.9, 9.3, 2.5, 1.0, 0.8);
  ik.cyl('chrome', 8.0, 0.9, 9.3, 0.1, 0.16, 0.5, { color: '#e2b23a' }); ik.cyl('chrome', 8.6, 0.9, 9.3, 0.14, 0.2, 0.7, { color: '#e2b23a' }); ik.cyl('chrome', 9.2, 0.9, 9.3, 0.1, 0.16, 0.45, { color: '#c9ccd2' });
  ik.plant(10.8, 1.2); ik.plant(5.0, 9.4); ik.plant(-4.9, 9.4);
  ik.spot('sfc-trophy', 8.6, 8.3, 'Look at the trophy case', (g) => g.hud.toast('Trophy case', ['Final Fours: 1949, 1951, 1952, 1989 and 2005. The 1989 team was the Flyin\' Illini; the 2005 team won 37 and lost the last one.', 'The building opened in 1963 as the Assembly Hall. The dome is 400 feet across and holds itself up by its edge: no columns anywhere inside.', 'The middle trophy has a suspicious number of acorn-sized dents in it.'][(S.tro = ((S.tro ?? -1) + 1)) % 3], 6200), { r: 1.8 });
  ik.spot('sfc-store', -7.6, 7.5, 'Shop at the team store', (g) => {
    const items = [['an orange Krush T-shirt', 6], ['a foam finger', 4], ['a tiny dome snow globe', 8]];
    const [what, cost] = items[(S.buy = ((S.buy ?? -1) + 1)) % items.length];
    if (!g.fun || !g.fun.s || g.fun.s.pts < cost) { g.hud.toast('Illini Team Store', `You hold up ${what}. ${cost} acorns. You check your pockets, find lint, and put it back gently.`, 4600); return; }
    g.fun.s.pts -= cost; if (g.fun.save) g.fun.save();
    g.hud.toast('Illini Team Store', `You buy ${what} for ${cost} acorns. The cashier says you wear it well.`, 4600); snd(a => a.success());
  }, { r: 1.7 });
  // concession stands on the inner wall between the portals
  const STANDS = [['DOME DOGS', [['Chicago dog', '6'], ['Corn dog', '5'], ['Brat', '7'], ['Lemonade', '4']]], ['FLYING SAUCER NACHOS', [['Nachos', '7'], ['Loaded nachos', '9'], ['Pretzel', '5'], ['Soda', '4']]], ['KRUSH POPCORN', [['Popcorn', '5'], ['Bottomless tub', '9'], ['Cotton candy', '5'], ['Water', '3']]], ['ORANGE & BLUE PIZZA', [['Cheese slice', '5'], ['Sausage slice', '6'], ['Whole pie', '22'], ['Soda', '4']]], ['HALF COURT PRETZELS', [['Pretzel', '5'], ['Cheese cup', '2'], ['Cinnamon twist', '6'], ['Cocoa', '4']]], ['ALMA MATER ICE CREAM', [['Scoop', '4'], ['Two scoops', '6'], ['Sundae', '7'], ['Float', '6']]]];
  const standAt = [PI / 8, 3 * PI / 8, 5 * PI / 8, 11 * PI / 8, 13 * PI / 8, 15 * PI / 8];
  STANDS.forEach(([title, items], i) => {
    const a = standAt[i], c = pt(RC0 + 1.75, a), b = pt(RC0 + 0.42, a), n = pt(RC0 + 0.95, a), sp = pt(RC0 + 2.9, a);
    ik.counter(c[0], c[1], 5.2, -a, { y: YC, bodyColor: i % 2 ? NAVY : '#8a3b12', topColor: '#e9e6df' });
    ik.menuBoard(b[0], YC + 2.75, b[1], 4.6, 1.5, title, items, PI - a, { accent: ORANGE });
    ik.npc(n[0], n[1], { pose: 'serve', y: YC, ry: PI - a, name: title[0] + title.slice(1).toLowerCase(), say: ['Next! What can I get you?', 'Tip-off is soon, so the line is only going to get longer.', 'Fun fact: the concourse is a perfect circle. Walk far enough and you are back here.'] });
    ik.spot('sfc-food' + i, sp[0], sp[1], 'Order at ' + title[0] + title.slice(1).toLowerCase(), (g) => {
      const [name, price] = items[(S['f' + i] = ((S['f' + i] ?? -1) + 1)) % items.length], cost = Math.min(3, +price || 1);
      if (!g.fun || !g.fun.s || g.fun.s.pts < cost) { g.hud.toast(title, `One ${name}, please. You are ${cost} acorns short. The server slides you a free napkin.`, 4200); return; }
      g.fun.s.pts -= cost; if (g.fun.save) g.fun.save(); snd(a2 => a2.crunch ? a2.crunch() : a2.blip(500, 0.1));
      g.hud.toast(title, `One ${name} for ${cost} acorns. It is gone before you find your seat.`, 4000);
    }, { r: 1.6, y: YC });
  });
  for (const [a, t] of [[7 * PI / 8, 'RESTROOMS'], [9 * PI / 8, 'GUEST SERVICES']]) { const p = pt(RC0 + 0.2, a); ik.text(t, p[0], YC + 2.6, p[1], { w: 3.2, h: 0.5, ry: PI - a, bg: NAVY, fg: '#ffffff' }); const d = pt(RC0 + 0.19, a); ik.text('', d[0], YC + 1.1, d[1], { w: 1.1, h: 2.2, ry: PI - a, bg: '#6b4a32', lines: [''] }); }
  for (let k = 0; k < 8; k++) { const p = pt(RC1 - 0.9, k * PI / 4 + PI / 8 + 0.12); if (Math.abs(wrap(k * PI / 4 + PI / 8)) > 0.5) ik.bin(p[0], p[1], { y: YC, color: k % 2 ? NAVY : '#3b3f46' }); }

  for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * 2 * PI; if (Math.abs(wrap(a)) < LA + 0.12 || Math.abs(wrap(a - PI)) < 0.2) continue; const p = pt(RC1 - 1.3, a); ik.roundTable(p[0], p[1], 0.38, { y: YC, h: 1.05, topColor: k % 2 ? ORANGE : '#f1ede4' }); }
  ik.text('', 8.94, 3.4, WZ + 7, { w: 8.5, h: 2.6, ry: -PI / 2, bg: ORANGE, fg: '#ffffff', lines: ['I-L-L', 'I-N-I'], size: 0.36 });
  ik.text('', -8.94, 3.4, WZ + 7, { w: 8.5, h: 2.6, ry: PI / 2, bg: NAVY, fg: ORANGE, lines: ['HOME OF THE', 'ORANGE KRUSH'], size: 0.3 });

  // ================================================================== lights (the first three matter most)
  ik.light(0, YF + 12.5, CZ, { color: '#fff6ea', k: 120, dist: 70 });
  ik.light(0, 5.5, 4, { color: '#fff1dc', k: 30, dist: 26 });
  ik.light(-43, YF + 2.5, CZ, { color: '#fff1dc', k: 9, dist: 18 });
  { const p = pt(45, PI / 2); ik.light(p[0], YC + 3.4, p[1], { k: 16, dist: 34 }); }
  { const p = pt(45, 1.5 * PI); ik.light(p[0], YC + 3.4, p[1], { k: 16, dist: 34 }); }
  ik.light(0, 5.5, WZ + 7, { color: '#fff1dc', k: 30, dist: 26 });
  ik.light(-31, YF + 2.4, CZ, { color: '#fff1dc', k: 6, dist: 12 });
  ik.light(0, YC + 2.5, CZ - 28, { k: 10, dist: 24 });

  // ================================================================== people
  const person = (x, z, o, extra) => { ik.npc(x, z, o); const d = ik.npcs[ik.npcs.length - 1]; if (extra) Object.assign(d, extra); return d; };
  person(5.2, 2.6, { ry: PI - 0.5, name: 'Usher', say: ['Welcome to State Farm Center. Up the big stair, straight through the portal, then down the aisle to the floor.', 'Shoot-around is open on the court today. Find an orange spot and press E twice: once to start, once to let go.', 'Locals still call it the Assembly Hall. You are allowed to as well.'] });
  person(-7.6, 9.2, { pose: 'serve', ry: PI, name: 'Team store cashier', say: ['Everything is orange. That is the whole color chart.', 'The foam fingers are two for one if you can prove you sat in the Krush.'] });
  person(-9.6, 4.4, { ry: -PI / 2, pose: 'read' }); person(7.4, 7.6, { ry: 0.5 });
  for (let k = 0; k < 4; k++) { const a0 = PI / 2 + k * PI / 2 + 0.3, path = []; for (let q = 0; q <= 6; q++) path.push(pt(44 + (k % 2) * 3, a0 + q * 0.11)); for (let q = 6; q >= 0; q--) path.push(pt(47.5 - (k % 2) * 3, a0 + q * 0.11)); person(path[0][0], path[0][1], { pose: 'walk', y: YC, path, speed: 1.2 + k * 0.08 }); }
  person(1.9, CZ - 33.4, { ry: 0.4, y: YC, name: 'Section usher', say: ['Best view in the house is free: stand right here and look down.', 'The aisle goes all the way down to the floor. Nobody is checking tickets during shoot-around.', 'Every seat is orange and none of them is behind a pillar, because there are no pillars.'] });
  { const p = pt(33.2, PI / 4 + 0.2); person(p[0], p[1], { y: YC, ry: -(PI / 4 + 0.2) }); const q = pt(33.3, PI + 0.5); person(q[0], q[1], { y: YC, ry: -(PI + 0.5) }); }
  // on the floor
  person(-6.2, CZ + 13.2, { ry: PI, y: YF, name: 'Krush captain', say: ['When we say I-L-L, you say I-N-I. Press E right as the board flashes YOUR TURN.', 'We stand the whole game. Sitting is for the second deck.', 'Four clean answers in a row and I will make sure the acorns find you.'] });
  person(2.4, CZ + 10.75, { pose: 'sit', ry: PI, y: YF, name: 'Official scorer', say: ['Home book, visitor book, and a pencil I guard with my life.', 'Every basket you make goes on the board. I do not make the rules, I just keep the count.'] });
  person(-2.4, CZ + 10.75, { pose: 'type', ry: PI, y: YF });
  person(8.46, CZ + 10.0, { pose: 'sit', ry: PI, y: YF }); person(-9.7, CZ + 10.0, { pose: 'sit', ry: PI, y: YF }); person(-7.22, CZ + 10.0, { pose: 'sit', ry: PI, y: YF });
  person(5.6, CZ + 8.6, { ry: PI, y: YF, name: 'Assistant coach', say: ['Elbow in, eyes on the rim, hold the follow-through. The meter does the rest.', 'Corners are the shortest three on the floor. Start there.', 'Hit from all five spots and that is Around the World. We keep a list.'] });
  person(-4.48, CZ - 10.1, { pose: 'sit', ry: 0, y: YF }); person(5.76, CZ - 10.1, { pose: 'sit', ry: 0, y: YF }); person(-7.68, CZ - 10.1, { pose: 'sit', ry: 0, y: YF });
  person(10.6, CZ - 13.2, { ry: PI / 2 + 0.6, y: YF, name: 'Lighting director', say: ['Big button, big show. House lights down, beams up, fourteen seconds of glory.', 'I ran lights for a marching band once. Much louder, same button.'] });
  // the team warming up at the north basket
  const shooters = [];
  [[-7.2, CZ - 4.6], [-6.0, CZ + 0.4], [-8.0, CZ + 5.0]].forEach(([x, z], i) => { const d = person(x, z, { y: YF, ry: Math.atan2(-BX - x, CZ - z), seed: 300 + i * 17 }, { anim: 'shoot' }); shooters.push({ d, x, z, t: i * 1.1 }); });
  person(9.4, CZ - 8.2, { ry: 0.9, y: YF, name: 'Ball kid', say: ['I rebound, you shoot. That is the deal.', 'Somebody hit one from half court last week. He has not stopped talking about it.', 'If you miss, I have to chase it. No pressure.'] });
  // locker room and catwalk
  person(-48.6, CZ - 2.2, { ry: PI / 2, y: YF, name: 'Equipment manager', say: ['Forty jerseys, eighty shoes, one of me.', 'Tap the sign on your way out. Every Day Guys. It is good for three shots, I swear by it.', 'The yellow ladder in the tunnel? Crew only. I did not see you.'] });
  person(-44.8, CZ + 5.0, { pose: 'sit', ry: PI, y: YF }); person(-41.2, CZ - 5.0, { pose: 'sit', ry: 0, y: YF });
  person(-6.5, CZ + 0.5, { ry: PI / 2, y: CY, name: 'Rigger', say: ['Mind your step. It is ten meters to the court and fifteen more up to the crown of the dome.', 'Both rims are straight under this walkway. People have tried the drop. People have mostly missed.', 'From up here the folds in the roof look like the inside of an umbrella.'] });

  // ================================================================== things to do
  // --- the shot meter (a small bar on screen; E starts it, E again releases)
  let meterEl = null, markEl = null, zoneEl = null, capEl = null;
  const meter = (show, zone, cap) => {
    if (show && !meterEl) {
      meterEl = document.createElement('div');
      meterEl.style.cssText = 'position:fixed;left:50%;bottom:24%;transform:translateX(-50%);width:min(64vw,380px);z-index:30;pointer-events:none;font:700 14px system-ui,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 3px #000';
      capEl = document.createElement('div'); capEl.style.cssText = 'margin-bottom:6px;letter-spacing:.04em';
      const bar = document.createElement('div'); bar.style.cssText = 'position:relative;height:22px;border-radius:12px;background:rgba(9,14,26,.82);border:2px solid #fff;overflow:hidden';
      zoneEl = document.createElement('div'); zoneEl.style.cssText = 'position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#2fbf6a,#b6f26b,#2fbf6a)';
      markEl = document.createElement('div'); markEl.style.cssText = 'position:absolute;top:-2px;bottom:-2px;width:7px;margin-left:-3px;background:#ff5f05;border-radius:3px;box-shadow:0 0 8px #ff5f05';
      bar.append(zoneEl, markEl); meterEl.append(capEl, bar); document.body.appendChild(meterEl);
    }
    if (!meterEl) return;
    meterEl.style.display = show ? 'block' : 'none';
    if (show && zone) { zoneEl.style.left = (zone[0] - zone[1]) * 100 + '%'; zoneEl.style.width = zone[1] * 200 + '%'; capEl.textContent = touchWords(cap || 'Press E to release in the green'); }
  };
  const killMeter = () => { if (meterEl) { meterEl.remove(); meterEl = markEl = zoneEl = capEl = null; } };
  const ballM = new THREE.MeshStandardMaterial({ color: '#d0641e', roughness: 0.75 });
  const mkBall = () => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), ballM); b.castShadow = true; ik.root.add(b); return b; };
  const ball = mkBall(); ball.visible = false; const view = new ShotView(), rim = new THREE.Vector3();
  const B = { on: false, t: 0, T: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), H: 2, res: '', phase: 0, done: null, out: new THREE.Vector3() };
  for (const s of shooters) s.ball = mkBall();
  const _v = new THREE.Vector3();
  const localOf = (g, It) => { const it = It.inside && It.inside.it; _v.set(g.player.pos.x, g.player.pos.y, g.player.pos.z); return it ? it.root.worldToLocal(_v.clone()) : _v.clone(); };
  const face = (g, It, lx, lz) => { const it = It.inside.it, [wx, wz] = it.T([lx, lz]), P = g.player; P.facing = Math.atan2(wx - P.pos.x, -(wz - P.pos.z)); };
  const tp = (g, It, x, z, y, ry) => { const it = It.inside.it, [wx, wz] = it.T([x, z]), P = g.player; P.pos.set(wx, y, wz); P.vy = 0; P.speed = 0; P.sitting = false; it.coll.cur = y; if (ry !== undefined) { const f = Math.atan2(Math.sin(it.ry + ry), -Math.cos(it.ry + ry)); P.facing = f; g.rig.yaw = f; } };
  const SWISH = ['Swish. The net barely moved.', 'Nothing but nylon.', 'Splash. The Krush approves.', 'Pure. Hold that follow-through.'];
  const MAKE = ['It rattles in. They all count.', 'Off the back iron and down. Shooter\'s roll.', 'Banked it. You meant that. Sure.', 'Rolls around the rim twice, then drops.'];
  const MISS = ['Clank. Front rim.', 'Brick. The rim says no.', 'Off the heel. A ball kid sighs and jogs after it.', 'Airball chant starts somewhere in section 113.'];
  const pick = (L) => L[Math.floor(Math.random() * L.length)];
  const cheer = (k = 1) => { S.hype = Math.max(S.hype, k); };
  const resolveShot = (g, sh, res) => {
    const made = res !== 'miss';
    if (made) {
      S.streak++; S.ill += sh.pts; if (S.streak > S.best) { S.best = S.streak; if (I && I.setFlag) I.setFlag('sfc.best', S.best); }
      cheer(res === 'swish' ? 1 : 0.7); snd(a => { a.blip(res === 'swish' ? 1500 : 900, 0.09, 'sine', 0.1); setTimeout(() => a.blip(res === 'swish' ? 2000 : 1200, 0.12, 'sine', 0.08), 80); });
      const n = nets[sh.hoop]; if (n) n.userData.sw = 1;
    } else { S.streak = 0; snd(a => { a.bell(330, 0.25); a.thud(); }); }
    if (sh.kind === 'ft') {
      const F = S.ft; F.n++; if (made) F.made++;
      say(`FREE THROWS ${F.made} / ${F.n}`, 4);
      if (F.n >= 10) {
        const m = F.made; S.ft = null; if (sh.spot) sh.spot.label = 'Free-throw challenge: 10 shots';
        const line = m === 10 ? 'Ten for ten. Automatic. The whole building is on its feet.' : m >= 7 ? 'That wins games in March.' : m >= 4 ? 'The assistant coach writes "100 more after practice" on a clipboard.' : 'The Krush politely looks at the ceiling.';
        g.hud.toast(`Free throws: ${m} of 10`, line, 5200);
        if (m === 10 && !flag('sfc.ft10')) { setFlag('sfc.ft10'); award(25, 'Perfect ten at the line'); snd(a => a.success()); }
        else if (m >= 7 && !flag('sfc.ft7')) { setFlag('sfc.ft7'); award(10, 'Seven of ten free throws'); snd(a => a.success()); }
        else if (m >= 7) award(2, 'Free throws', { quiet: true });
        if (m >= 7) cheer(1);
      } else if (sh.spot) sh.spot.label = `Free throw ${F.n + 1} of 10`;
      S.dirty = true; return;
    }
    if (sh.kind === 'drop') {
      if (made) { g.hud.toast('From the rafters!', 'Ten meters straight down and through the net. The rigger drops his wrench in respect.', 5200); say('RAFTER SWISH!', 5); if (!flag('sfc.drop')) { setFlag('sfc.drop'); award(20, 'Swish from the catwalk'); snd(a => a.success()); } else award(2, 'Catwalk drop', { quiet: true }); }
      else g.hud.toast('Catwalk drop', 'It hits the back of the rim and bounces halfway to the tunnel. Somebody far below yells "HEY!"', 4200);
      S.dirty = true; return;
    }
    if (sh.kind === 'half') {
      if (made) { say('FROM HALF COURT!', 5); cheer(1); S.pop[4] = 1; g.hud.toast('From half court!', 'Fourteen meters, nothing but net. The Krush storms an imaginary court. Somebody owes you free tuition.', 5600); if (!flag('sfc.half')) { setFlag('sfc.half'); award(15, 'Half-court heave'); snd(a => a.success()); } else award(2, 'Half-court heave', { quiet: true }); }
      else { say('NO GOOD', 2); g.hud.toast('Half-court heave', pick(['Off the top of the backboard. The shot clock flinches.', 'Short by a meter. It was a long way, to be fair.', 'It lands in the second row. A fan throws it back, harder.']), 2600); }
      S.dirty = true; return;
    }
    if (made) {
      S.made[sh.id] = 1; say(res === 'swish' ? `SWISH!  +${sh.pts}` : `GOOD!  +${sh.pts}`, 2.5);
      g.hud.toast(res === 'swish' ? 'Swish!' : 'Good!', pick(res === 'swish' ? SWISH : MAKE) + (S.streak > 1 ? `  Streak: ${S.streak}.` : ''), 2400);
      for (const [n, pts, key, why] of [[3, 5, 'sfc.s3', 'Three in a row'], [5, 10, 'sfc.s5', 'Five in a row'], [10, 25, 'sfc.s10', 'Ten in a row at State Farm Center']]) if (S.streak === n) { if (!flag(key)) { setFlag(key); award(pts, why); snd(a => a.success()); } else award(1, why, { quiet: true }); say(`${n} IN A ROW!`, 4); cheer(1); }
      if (Object.keys(S.made).length >= 5 && !S.atw) { S.atw = true; say('AROUND THE WORLD!', 5); g.hud.toast('Around the World', 'A make from all five spots. The assistant coach adds your name to the list.', 5200); if (!flag('sfc.atw')) { setFlag('sfc.atw'); award(15, 'Around the World'); snd(a => a.success()); } cheer(1); }
    } else { say('NO GOOD', 2); g.hud.toast('No good', pick(MISS), 2200); }
    S.dirty = true;
  };
  const launch = (g, It, sh, res, from) => {
    const p = from || (view.on ? ball.position : localOf(g, It).setY(YF + 1.9));
    B.from.copy(p); B.to.set(sh.hoop * BX + (res === 'miss' ? -sh.hoop * 0.26 : 0), YF + 3.05 + (res === 'miss' ? 0.08 : 0.1), CZ + (res === 'miss' ? (Math.random() - 0.5) * 0.3 : 0));
    const d = Math.hypot(B.to.x - p.x, B.to.z - p.z); B.T = sh.kind === 'drop' ? 1.45 : 0.85 + d * 0.045; B.H = sh.kind === 'drop' ? 0.2 : 1.6 + d * 0.16; B.t = 0; B.phase = 0; B.res = res; B.on = true; ball.visible = true;
    B.out.set(B.to.x - sh.hoop * (1.5 + Math.random() * 2.5), YF + 0.12, CZ + (Math.random() - 0.5) * 6);
    B.done = () => resolveShot(g, sh, res);
  };
  const press = (sh) => (g, spot, It) => {
    if (B.on) return;
    if (!S.shot || S.shot.id !== sh.id) {
      if (S.shot && S.shot.spot) S.shot.spot.label = S.shot.prev;
      if (sh.kind === 'ft' && !S.ft) { S.ft = { n: 0, made: 0 }; say('FREE THROWS 0 / 0', 4); g.hud.toast('Free-throw challenge', 'Ten shots from the line. The green is narrow and the bar is quick. Seven makes is a good day.', 4600); }
      const hw = (sh.kind === 'ft' ? 0.075 : sh.kind === 'drop' ? 0.06 : sh.kind === 'half' ? 0.05 : 0.1) + (S.luck > 0 ? 0.05 : 0);
      S.shot = { ...sh, spot, t: 0, zone: [0.5 + Math.random() * 0.34, hw], speed: sh.kind === 'ft' ? 3.4 : sh.kind === 'drop' ? 3.8 : sh.kind === 'half' ? 3.6 : 2.7, prev: spot.label };
      spot.label = 'Release!'; meter(true, S.shot.zone, S.luck > 0 ? 'Lucky hands: the green is wider' : sh.kind === 'drop' ? 'Press E to let go in the green' : 'Press E to release in the green');
      if (sh.kind !== 'drop') face(g, It, sh.hoop * BX, CZ);
      return;
    }
    const sh2 = S.shot, pos = 0.5 - 0.5 * Math.cos(sh2.t * sh2.speed), err = Math.abs(pos - sh2.zone[0]);
    const res = err < sh2.zone[1] * 0.45 ? 'swish' : err < sh2.zone[1] ? 'make' : 'miss';
    if (S.luck > 0) S.luck--;
    spot.label = sh.kind === 'ft' && S.ft ? `Free throw ${S.ft.n + 1} of 10` : sh2.prev; S.shot = null; meter(false);
    launch(g, It, { ...sh, spot }, res, sh.kind === 'drop' ? new THREE.Vector3(sh.hoop * BX, CY + 1.0, CZ) : null);
    snd(a => a.whoosh && a.whoosh());
  };
  // five marked spots round the south arc, and the free-throw line
  const SPOTS = [[-80, 'Left corner'], [-42, 'Left wing'], [0, 'Top of the key'], [42, 'Right wing'], [80, 'Right corner']];
  SPOTS.forEach(([deg, name], i) => {
    const t = deg * D2R, x = BX - 7.35 * Math.cos(t), z = CZ + 7.35 * Math.sin(t);
    ik.cyl('matte', x, YF + 0.04, z, 0.48, 0.48, 0.012, { color: ORANGE, seg: 24 }); ik.cyl('matte', x, YF + 0.053, z, 0.36, 0.36, 0.006, { color: '#ffffff', seg: 24 });
    ik.spot('sfc-shot' + i, x, z, `Shoot a three: ${name.toLowerCase()}`, press({ id: 's' + i, kind: 'spot', pts: 3, hoop: 1 }), { r: 1.15, y: YF });
  });
  ik.cyl('matte', 8.2, YF + 0.04, CZ, 0.48, 0.48, 0.012, { color: NAVY, seg: 24 }); ik.cyl('matte', 8.2, YF + 0.053, CZ, 0.36, 0.36, 0.006, { color: ORANGE, seg: 24 });
  ik.spot('sfc-ft', 8.2, CZ, 'Free-throw challenge: 10 shots', press({ id: 'ft', kind: 'ft', pts: 1, hoop: 1 }), { r: 1.15, y: YF });
  ik.spot('sfc-half', 0.9, CZ + 0.2, 'Heave it from half court', press({ id: 'half', kind: 'half', pts: 3, hoop: 1 }), { r: 1.1, y: YF });
  ik.spot('sfc-drop', BX, CZ, 'Drop a ball at the rim below', press({ id: 'drop', kind: 'drop', pts: 2, hoop: 1 }), { r: 1.3, y: CY });
  ik.text('RIM IS RIGHT BELOW', BX, CY + 1.25, CZ + 1.02, { w: 1.6, h: 0.24, ry: PI, bg: '#f2c230', fg: '#111111' });
  // a rack of balls by the south basket
  ik.boxC('metal', 10.6, YF, CZ - 9.0, 1.6, 0.9, 0.5, { color: '#3a3d42' }); for (let k = 0; k < 5; k++) ik.geo('matte', new THREE.SphereGeometry(0.12, 10, 8), 10.0 + k * 0.3, YF + 1.02, CZ - 9.0, { color: '#d0641e' });

  // --- the chant: the Krush calls I-L-L, you answer I-N-I on the beat
  const callT = [ik.text('I-L-L!', 9, YF + 6.9, CZ + 25.5, { w: 9, h: 3, ry: PI, bg: null, fg: ORANGE, glow: 2.2, px: 128 }), ik.text('I-N-I!', -9, YF + 6.9, CZ + 25.5, { w: 9, h: 3, ry: PI, bg: null, fg: '#ffffff', glow: 2.2, px: 128 })];
  callT.forEach(m => { m.visible = false; m.material.depthWrite = false; });
  ik.boxC('matte', -7.4, YF, CZ + 13.4, 0.5, 1.0, 0.5, { color: NAVY }); ik.cyl('plastic', -7.4, YF + 1.0, CZ + 13.4, 0.07, 0.2, 0.45, { color: ORANGE });
  const chantSpot = ik.spot('sfc-chant', -7.4, CZ + 12.5, 'Pick up the megaphone: start I-L-L', (g, spot) => {
    const C = S.chant;
    if (!C) { S.chant = { t: -1.0, round: 0, hits: 0, answered: false, called: false, spot }; spot.label = 'Answer: I-N-I!'; g.hud.toast('I-L-L!', 'The Krush calls I-L-L. When the board says YOUR TURN, press E to answer I-N-I. Four rounds.', 4200); return; }
    const ph = C.t - C.round * 2.4;
    if (C.called && !C.answered && ph > 0.75 && ph < 1.95) { C.answered = true; C.hits++; say('I-N-I!', 1.2); S.pop[4] = 1; S.pop[2] = 1; S.pop[3] = 1; callT[1].visible = true; snd(a => [520, 520, 660].forEach((f, i) => setTimeout(() => a.blip(f, 0.14, 'square', 0.07), i * 130))); }
    else if (!C.answered) { C.answered = true; say('TOO EARLY!', 1); }
  }, { r: 1.5, y: YF });
  // --- the T-shirt launcher
  ik.boxC('metal', 7.4, YF, CZ + 13.4, 0.9, 0.7, 0.6, { color: '#2a2d33', collide: true }); ik.tube('metal', [7.4, YF + 0.7, CZ + 13.4], [7.4, YF + 1.6, CZ + 14.3], 0.11, 10, { color: ORANGE });
  const shirt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8), new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.9 })); shirt.visible = false; ik.root.add(shirt);
  const SH = { on: false, t: 0, from: new THREE.Vector3(7.4, YF + 1.6, CZ + 14.3), to: new THREE.Vector3(), grp: 0 };
  const CATCH = ['Row 6 catches it one-handed without spilling a drop.', 'It bounces off four sets of hands and lands in a popcorn tub.', 'A kid on somebody\'s shoulders snags it. Biggest cheer of the night.', 'Section 113 forms a small, polite pile.', 'Caught by a guy who was looking at his phone. Unfair.'];
  ik.spot('sfc-shirt', 7.4, CZ + 12.5, 'Fire the T-shirt launcher', (g) => {
    if (SH.on) return;
    const side = Math.random() < 0.5 ? -1 : 1, a = PI + side * (0.1 + Math.random() * 0.55), r = RF + 2 + Math.random() * 8, p = pt(r, a);
    SH.to.set(p[0], YF + ((r - RF) / DL) * RISE + 1.4, p[1]); SH.t = 0; SH.on = true; SH.grp = side < 0 ? 0 : 2; shirt.visible = true;   // (a > PI is the -x half: groups 2, 3)
    snd(a2 => { a2.thud(); a2.whoosh && a2.whoosh(); }); say('T-SHIRT TIME!', 2.5); cheer(0.8);
    if (!flag('sfc.shirt')) { setFlag('sfc.shirt'); award(5, 'Fired the T-shirt launcher'); }
  }, { r: 1.5, y: YF });
  // --- the halftime light show
  ik.boxC('matte', 11.4, YF, CZ - 12.4, 1.6, 0.95, 0.7, { color: '#16181c', collide: true, ry: 0.6 }); ik.cyl('glow', 11.4, YF + 0.95, CZ - 12.4, 0.14, 0.14, 0.08, { color: new THREE.Color('#ff2a1a').multiplyScalar(2.5) });
  const beams = [];
  { const bg = new THREE.ConeGeometry(1.7, 15, 20, 1, true); bg.translate(0, -7.5, 0);
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: k % 2 ? '#ff7a1a' : '#3b7bff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set((k - 2.5) * 5.2, CY - 0.4, CZ + (k % 2 ? 1.2 : -1.2)); m.visible = false; m.renderOrder = 5; ik.root.add(m); beams.push(m); } }
  const lightsBack = () => { if (!I) return; I.hemi.intensity = ik.ambient.k; I.key.intensity = ik.keyK; I.scene.environmentIntensity = ik.ambient.env; (I.pool || []).forEach((l, i) => { const d = ik.lights[i]; if (d && l.visible) { l.color.set(d.color); l.intensity = d.k; } }); for (const b of beams) b.visible = false; };
  ik.spot('sfc-show', 10.7, CZ - 11.6, 'Press the big red button: light show', (g) => {
    if (S.show > 0) return;
    S.show = 14; say('HALFTIME SHOW', 14); for (const b of beams) b.visible = true; cheer(1);
    g.hud.toast('Halftime light show', 'House lights down. Orange and blue beams sweep the floor and the Krush loses its mind.', 4600); snd(a => a.success());
    if (!flag('sfc.show')) { setFlag('sfc.show'); award(5, 'Ran the halftime light show'); }
  }, { r: 1.7, y: YF });
  // --- a courtside seat
  ik.spot('sfc-seat', 2.56, CZ - 9.3, 'Sit courtside', (g, spot, It) => {
    tp(g, It, 2.56, CZ - 9.8, YF, 0); g.player.sitting = true;
    g.hud.toast('Courtside', ['Row one, center court. You can hear the sneakers squeak and the assistant coach muttering.', 'A loose ball rolls to your feet. You roll it back like you belong here.', 'From down here the scoreboard looks the size of a small house. It is roughly the size of a small house.'][(S.sit = ((S.sit ?? -1) + 1)) % 3], 5200);
    if (!flag('sfc.seat')) { setFlag('sfc.seat'); award(5, 'Best seat in the house'); }
  }, { r: 1.3, y: YF });
  // --- locker room luck, the ladder and the catwalk
  ik.spot('sfc-luck', LX1 - 0.9, CZ - 5.2, 'Tap the "Every Day Guys" sign', (g) => { S.luck = 3; snd(a => a.bell(880, 0.2)); g.hud.toast('Every Day Guys', 'You tap the sign on the way out, like everybody does. Your next three shots feel a little easier.', 4600); if (!flag('sfc.luck')) { setFlag('sfc.luck'); award(5, 'Found the locker room'); } }, { r: 1.5, y: YF });
  ik.spot('sfc-board', LX0 + 1.3, CZ, 'Read the whiteboard', (g) => g.hud.toast('Game plan', 'Rebound. Run. Find the open shooter. Underlined three times at the bottom: "the Krush is worth six points, do not waste it."', 5200), { r: 1.6, y: YF });
  ik.spot('sfc-ladder', -34.6, CZ + 1.5, 'Climb the service ladder', (g, spot, It) => {
    tp(g, It, -17.4, CZ, CY, PI / 2); snd(a => a.blip(300, 0.2, 'triangle', 0.08));
    g.hud.toast('The catwalk', 'Rung after rung through a hatch in the seats, and out onto the walkway over the court. Do not look down. Look down.', 5200);
    if (!flag('sfc.catwalk')) { setFlag('sfc.catwalk'); award(15, 'Found the catwalk over the court'); }
  }, { r: 1.4, y: YF });
  ik.spot('sfc-down', -18.2, CZ, 'Climb back down the ladder', (g, spot, It) => { tp(g, It, -33.6, CZ + 0.8, YF, PI / 2); }, { r: 1.2, y: CY });
  ik.boxC('matte', -18.6, CY + 0.02, CZ, 0.7, 0.03, 0.9, { color: '#f2c230' });

  // ================================================================== per frame
  const cleanup = () => { killMeter(); view.end(); B.on = false; ball.visible = false; S.shot = null; S.chant = null; S.ft = null; callT[0].visible = callT[1].visible = false; if (S.show > 0) { S.show = 0; } lightsBack(); if (game.player) game.player.sitting = false; if (chantSpot) chantSpot.label = 'Pick up the megaphone: start I-L-L'; };
  if (I && I.on) I.on('exit', (e) => { if (e && e.id === meta.id) cleanup(); });
  ik.onUpdate((dt, t, g, it) => {
    // clock and scoreboard
    S.clock -= dt; if (S.clock <= 0) { S.clock = 20 * 60; S.half = 3 - S.half; say('HORN!', 3); snd(a => a.blip(180, 0.9, 'sawtooth', 0.12)); }
    S.visT -= dt; if (S.visT <= 0) { S.visT = 24 + Math.random() * 30; if (S.vis + 2 <= S.ill + 4) { S.vis += Math.random() < 0.3 ? 3 : 2; S.dirty = true; } }
    if (S.msgT > 0) { S.msgT -= dt; if (S.msgT <= 0) S.dirty = true; }
    const sec = Math.ceil(S.clock); if (sec !== S.sec) { S.sec = sec; S.dirty = true; }
    if (S.dirty) drawSB();
    // the crowd
    S.hype = Math.max(0, S.hype - dt * 0.45);
    for (let k = 0; k < 4; k++) { S.pop[k] = Math.max(0, S.pop[k] - dt * 1.6); const amp = 0.035 + 0.3 * Math.max(S.hype, S.pop[k]) + (S.show > 0 ? 0.12 : 0); krushG[k].position.y = Math.max(0, Math.sin(t * (S.hype > 0.1 || S.pop[k] > 0.1 ? 9 : 5.5) + k * 1.57)) * amp; }
    S.pop[4] = Math.max(0, S.pop[4] - dt * 1.4); othersG.position.y = Math.max(0, Math.sin(t * 8)) * 0.22 * Math.max(S.pop[4], S.hype > 0.85 ? S.hype - 0.5 : 0);
    // nets
    for (const sx of [-1, 1]) { const n = nets[sx]; if (n.userData.sw > 0) { n.userData.sw = Math.max(0, n.userData.sw - dt * 2.2); const k = n.userData.sw; n.scale.set(1 - 0.18 * Math.sin(k * PI), 1 + 0.3 * Math.sin(k * PI), 1 - 0.18 * Math.sin(k * PI)); } }
    // the shot meter
    if (S.shot) {
      S.shot.t += dt; if (markEl) markEl.style.left = (0.5 - 0.5 * Math.cos(S.shot.t * S.shot.speed)) * 100 + '%';
      const sp = S.shot.spot, P = g.player;
      if (sp && Math.hypot(sp.x - P.pos.x, sp.z - P.pos.z) > sp.r + 0.6) { sp.label = S.shot.kind === 'ft' && S.ft ? `Free throw ${S.ft.n + 1} of 10` : S.shot.prev; S.shot = null; meter(false); ball.visible = false; }
    }
    if (S.shot && S.shot.kind !== 'drop') view.aim(g, it.root, rim.set(S.shot.hoop * BX, YF + 3.05, CZ), 0.5 - 0.5 * Math.cos(S.shot.t * S.shot.speed), dt, ball); else if (B.on) view.watch(dt); else view.rest(dt);
    // the ball in the air
    if (B.on) {
      B.t += dt;
      if (B.phase === 0) {
        const k = Math.min(1, B.t / B.T); ball.position.lerpVectors(B.from, B.to, k); ball.position.y += B.H * 4 * k * (1 - k);
        if (k >= 1) { B.phase = 1; B.t = 0; if (B.done) B.done(); }
      } else if (B.res !== 'miss') {
        const k = B.t / 1.5; ball.position.x = B.to.x; ball.position.z = B.to.z;
        const fall = Math.min(1, B.t / 0.75); ball.position.y = fall < 1 ? B.to.y - (B.to.y - YF - 0.12) * fall * fall : YF + 0.12 + Math.abs(Math.sin((B.t - 0.75) * 7)) * 0.9 * Math.max(0, 1 - (B.t - 0.75) / 0.75);
        if (k >= 1) { B.on = false; ball.visible = false; }
      } else {
        const k = Math.min(1, B.t / 1.3); ball.position.lerpVectors(B.to, B.out, k); ball.position.y = B.to.y + (B.out.y - B.to.y) * k * k + Math.sin(Math.min(1, k * 2.2) * PI) * 0.9 + (k > 0.6 ? Math.abs(Math.sin((k - 0.6) * 16)) * 0.5 * (1 - k) : 0);
        if (k >= 1) { B.on = false; ball.visible = false; }
      }
      ball.rotation.x += dt * 9;
    }
    // the chant
    const C = S.chant;
    if (C) {
      C.t += dt; const ph = C.t - C.round * 2.4;
      if (C.t >= 0 && !C.called) { C.called = true; C.answered = false; say('I-L-L!', 0.75); S.pop[0] = 1; S.pop[1] = 1; callT[0].visible = true; callT[1].visible = false; snd(a => [392, 392, 523].forEach((f, i) => setTimeout(() => a.blip(f, 0.14, 'sawtooth', 0.06), i * 130))); }
      if (C.called && ph > 0.75 && ph < 1.95 && !C.answered && S.msgT <= 0) say('YOUR TURN!', 1.2);
      if (C.called && ph > 0.7) callT[0].visible = false;
      if (ph >= 2.4) {
        callT[1].visible = false; C.round++; C.called = false;
        if (C.round >= 4) {
          const h = C.hits; S.chant = null; if (C.spot) C.spot.label = 'Pick up the megaphone: start I-L-L';
          g.hud.toast(`I-L-L, I-N-I: ${h} of 4`, h === 4 ? 'Four for four. The whole building answered with you. The Krush captain salutes.' : h >= 2 ? 'Loud enough to rattle the dome. Tighter on the beat next time.' : 'The Krush carried you. Watch the board for YOUR TURN.', 5200);
          if (h === 4) { cheer(1); S.pop[4] = 1; if (!flag('sfc.chant')) { setFlag('sfc.chant'); award(10, 'Led the I-L-L, I-N-I chant'); snd(a => a.success()); } else award(2, 'I-L-L, I-N-I', { quiet: true }); }
        }
      }
    }
    // the T-shirt
    if (SH.on) {
      SH.t += dt; const k = Math.min(1, SH.t / 1.5); shirt.position.lerpVectors(SH.from, SH.to, k); shirt.position.y += 7 * 4 * k * (1 - k) * 0.5; shirt.rotation.x += dt * 12; shirt.rotation.z += dt * 7;
      if (k >= 1) { SH.on = false; shirt.visible = false; S.pop[SH.grp] = 1; S.pop[SH.grp + 1] = 1; g.hud.toast('T-shirt launcher', pick(CATCH), 3400); snd(a => a.blip(700, 0.1, 'sine', 0.08)); }
    }
    // the light show
    if (S.show > 0) {
      S.show -= dt; const k = Math.min(1, (14 - S.show) / 1.2, S.show / 1.2), dim = 1 - 0.86 * Math.max(0, k);
      if (I) { I.hemi.intensity = ik.ambient.k * dim; I.key.intensity = ik.keyK * dim; I.scene.environmentIntensity = ik.ambient.env * dim; const l = I.pool && I.pool[0]; if (l) { l.color.setHSL((t * 0.25) % 1 < 0.5 ? 0.06 : 0.6, 1, 0.55); l.intensity = ik.lights[0].k * (0.5 + 0.5 * Math.abs(Math.sin(t * 4))); } }
      beams.forEach((b, i) => { b.rotation.x = Math.sin(t * 1.7 + i * 1.1) * 0.75; b.rotation.z = Math.cos(t * 1.3 + i * 0.7) * 0.55; b.material.opacity = 0.15 * Math.max(0, k); });
      if (S.show <= 0) { S.show = 0; lightsBack(); S.dirty = true; }
    }
    // the team warming up
    const people = it ? it.npcs : [];
    for (const s of shooters) {
      s.t += dt; const ph = (s.t % 3.3) / 3.3, hx = -BX, hz = CZ;
      let x, y, z;
      if (ph < 0.18) { x = s.x; z = s.z; y = 1.4 + 0.9 * (ph / 0.18); }
      else if (ph < 0.5) { const k = (ph - 0.18) / 0.32; x = s.x + (hx - s.x) * k; z = s.z + (hz - s.z) * k; y = 2.3 + (3.15 - 2.3) * k + 2.4 * Math.sin(k * PI); }
      else if (ph < 0.62) { const k = (ph - 0.5) / 0.12; x = hx; z = hz; y = 3.15 - 3.0 * k * k; }
      else { const k = (ph - 0.62) / 0.38; x = hx + (s.x - hx) * k; z = hz + (s.z - hz) * k; y = 0.12 + Math.abs(Math.sin(k * PI * 3)) * 1.1 * (1 - k); }
      s.ball.position.set(x, YF + y, z); s.ball.rotation.x += dt * 6;
      const p = people.find(q => q.def === s.d);
      if (p && ph < 0.18) { const k = ph / 0.18; for (const a of p.ch.arms || []) { a.sh.rotation.x = -1.0 - 1.9 * k; a.el.rotation.x = -1.5 * (1 - k); } }
    }
  });

  // ================================================================== drawing only what can be seen
  // Everything inside the concourse's inner wall and above its ceiling (the seats, the crowd, the dome, and the people
  // in the bowl and on the court) is hidden unless you are in there, down in the tunnel, or can see in through one of
  // the eight portals: from the lobbies, the stairs and most of the concourse none of it shows, so none of it is drawn.
  {
    const inner = new THREE.Group(); inner.name = 'sfc:inner'; ik.root.add(inner);
    for (const o of [seatMesh, othersG, ...krushG, domeMesh]) if (o) inner.add(o);
    const fr = new THREE.Frustum(), M4 = new THREE.Matrix4(), c = new THREE.Vector3(), sph = new THREE.Sphere(new THREE.Vector3(), 3.5);   // (a margin: the camera may still turn this frame)
    const PA = Math.asin((PORT - 0.05) / RC0), R1 = RC1 + 0.3, radial = (x, z) => Math.hypot(x, z - CZ);
    // can the camera see the point q on the inner wall (a portal opening) past the walls and floors in between?
    const clear = (qx, qy, qz) => {
      if ((c.x - qx) * qx + (c.z - qz) * (qz - CZ) <= 0.05 * RC0) return false;            // the wall itself faces away
      if (c.y < YC - 0.02) { const k = (YC - c.y) / (qy - c.y); if (radial(c.x + (qx - c.x) * k, c.z + (qz - c.z) * k) < R1) return false; }   // under the concourse floor
      if (radial(c.x, c.z) > RC1) {                                                        // from a lobby: in over its stair
        const dx = qx - c.x, dz = qz - c.z, oz = c.z - CZ, A = dx * dx + dz * dz, B = 2 * (c.x * dx + oz * dz), C = c.x * c.x + oz * oz - RC1 * RC1, D = B * B - 4 * A * C;
        if (D < 0) return false;
        const k = (-B - Math.sqrt(D)) / (2 * A); if (k < 0 || k > 1) return false;
        const y = c.y + (qy - c.y) * k, a = Math.atan2(c.x + dx * k, -(oz + dz * k));
        if (y < YC - 0.05 || y > HC + 0.05 || (Math.abs(wrap(a)) > LA && Math.abs(wrap(a - PI)) > WA)) return false;
      }
      return true;
    };
    const seen = () => {
      const r = radial(c.x, c.z);
      if (r < RC0 + 0.5 || c.y > HC + 0.3) return true;                                    // in the bowl, a portal, the catwalk
      if (c.y < YC - 0.5 && r < RC1 - 1.0) return true;                                     // the tunnel and the locker room
      for (let k = 0; k < 8; k++) {
        const a = k * PI / 4;
        sph.center.set(RC0 * Math.sin(a), YC + 1.5, CZ - RC0 * Math.cos(a)); if (!fr.intersectsSphere(sph)) continue;
        for (const da of [-PA, 0, PA]) for (const y of [YC + 0.1, YC + 1.5, YC + 2.9]) if (clear(RC0 * Math.sin(a + da), y, CZ - RC0 * Math.cos(a + da))) return true;
      }
      return false;
    };
    let until = -1, bowlPeople = null;
    ik.onUpdate((dt, t, g, it) => {
      const cam = g.camera; if (!cam) return;
      cam.updateMatrixWorld(); ik.root.updateMatrixWorld();
      c.copy(cam.position); ik.root.worldToLocal(c);
      M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(ik.root.matrixWorld); fr.setFromProjectionMatrix(M4);
      if (seen()) until = t + 0.35;
      const vis = t <= until; inner.visible = vis;
      if (!bowlPeople && it && it.npcs.length) bowlPeople = it.npcs.filter(p => radial(p.def.x, p.def.z) < RC0 + 0.3 || p.def.y > HC);
      if (bowlPeople) for (const p of bowlPeople) p.holder.visible = vis;
    });
  }
}
