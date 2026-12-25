// The Armory (505 E Armory Ave, 1914): the hero interior. In by the centre doors on Armory Avenue (north), the
// matching doors on the south side, or the arched centre door at either end.
//
// Local frame: door 0 is the middle arch of the north entrance pavilion, so local x = east, local z = south and the
// centre line of the drill floor runs east-west at z = 40.9.
// What is real (from the building as it stands and the outdoor model in src/landmarks/armory.js):
//  - The drill floor: about 61 x 122 m under a barrel vault on three-hinged steel arches (crown about 30 m), a glazed
//    lunette of thirteen bays closing each end. It holds the Fighting Illini indoor track: a flat 200 m oval of six
//    lanes with an eight-lane 60 m straight down the infield, jump pits, the pole vault and high jump, pull-out
//    bleachers along the side.
//  - A ring of rooms round the floor on two levels, the upper ones off a balcony that looks down onto the track:
//    classrooms, the Armory Free Theatre (the student black box), and the three ROTC programmes (Army, Naval, Air
//    Force) with their offices and the cadets who drill on the floor.
// What is assumed: the exact room order, the open stairs up to the balcony (the real ones are in the corner towers),
// the colours of the track, and the catwalk in the trusses (there for the fun of it).
// Doors: 0 north centre, 1 south centre, 2 east end, 3 west end, 4-7 the corner pavilions (NE, NW, SE, SW), each
// into a corner vestibule that opens into the first room of the ring.
// Things to do: 'armory-lap' (timed 200 m with a pacer, medals, best time kept), 'armory-dash' (60 m against three
// sprinters), 'armory-jump' (long jump: sprint down the runway, E at the board), 'armory-vault' (pole vault: sprint,
// E at the box, land on the mat), 'armory-fallin' (march in step with the cadets; they also halt and stare if you
// wander through the formation), 'armory-view' (the balcony), 'armory-banner' (the way up to the roof trusses),
// 'armory-locker' and 'armory-rivets' (on the catwalk), 'armory-stage' (the Free Theatre), 'armory-wave' (bleachers).
// Flags: armory.lap / armory.dash / armory.jump (bests, shown on the scoreboard at the east end), and one-off rewards.
import * as THREE from 'three';

const PI = Math.PI;
const ORANGE = '#ff5f05', NAVY = '#13294b';
const HX = 61, HZ = 30.5, CZ = 40.9, Z0 = CZ - HZ, Z1 = CZ + HZ;   // the drill floor
const DB = 33, DO = 40;                 // distance from the centre line: back wall of the balcony, outer wall
const XE = 72.2, XB = 63.5;             // end walls (inner face), back wall of the end balconies
const UY = 4.2, RH = 8.4, CROWN = 30, VB = CROWN - RH;
const LOBW = 11.7;                      // half width of the entrance pavilions
const CAT = 23;                         // the catwalk in the trusses
// the 200 m oval: two 45 m straights and two half circles; lane 1 runs at RC
const TS = 22.5, R0 = 17.5, LW = 1.07, NL = 6, RO = R0 + NL * LW, RC = R0 + 0.3, LTOT = 4 * TS + 2 * PI * RC;
const X_START = 8, U_START = TS - X_START;
// the 60 m straight down the infield, running east
const DX0 = -33, DX1 = 27, DLW = 1.22;
// the long jump: runway along z = JZ running east, the board at JX, sand beyond
const JZ = CZ - 11, JX = 14;
const CVX = 64.2;                       // the corner vestibules' doors

export const meta = {
  id: 'armory', name: 'Armory', osm: 'w138183432',
  doors: [
    { at: [-404.89, 245.3], n: [-0.007, -1], pin: true, half: 2.0, label: 'Enter the Armory' },                                   // Armory Avenue (north) centre arch
    { at: [-404.31, 327.1], n: [0.007, 1], pin: true, half: 2.0, label: 'Enter the Armory', local: [0, 80.4, PI] },              // south side centre arch
    { at: [-332.15, 285.69], n: [1, -0.007], pin: true, half: 1.6, label: 'Enter the Armory', local: [70.8, CZ, -PI / 2] },      // east end centre door
    { at: [-477.05, 286.71], n: [-1, 0.007], pin: true, half: 1.6, label: 'Enter the Armory', local: [-70.8, CZ, PI / 2] },      // west end centre door (Fourth Street)
    // the arched doors in the corner pavilions (inside, each opens into a corner vestibule)
    { at: [-344.36, 242.18], n: [-0.007, -1], pin: true, half: 1.5, label: 'Enter the Armory', local: [CVX, 2.5, 0] },           // north-east
    { at: [-465.46, 243.02], n: [-0.007, -1], pin: true, half: 1.5, label: 'Enter the Armory', local: [-CVX, 2.5, 0] },          // north-west
    { at: [-343.75, 329.38], n: [0.007, 1], pin: true, half: 1.5, label: 'Enter the Armory', local: [CVX, 2 * CZ - 2.5, PI] },   // south-east
    { at: [-464.85, 330.22], n: [0.007, 1], pin: true, half: 1.5, label: 'Enter the Armory', local: [-CVX, 2 * CZ - 2.5, PI] },  // south-west
  ],
};

// a point on the oval: u metres round from the east end of the north straight (counter-clockwise seen from above, so
// west along the north straight first), r metres out from the centre line -> [x, z, heading]
function trackPos(u, r) {
  u = ((u % LTOT) + LTOT) % LTOT;
  const S = 2 * TS, C = PI * RC;
  if (u < S) return [TS - u, CZ - r, -PI / 2];
  if (u < S + C) { const th = (u - S) / RC; return [-TS - r * Math.sin(th), CZ - r * Math.cos(th), th - PI / 2]; }
  if (u < 2 * S + C) return [-TS + (u - S - C), CZ + r, PI / 2];
  const ph = (u - 2 * S - C) / RC; return [TS + r * Math.sin(ph), CZ + r * Math.cos(ph), PI / 2 + ph];
}
// and back: where along the oval a point is, and how far out
function trackU(x, z) {
  const dz = z - CZ, S = 2 * TS, C = PI * RC;
  if (x < -TS) return [S + RC * Math.atan2(-TS - x, -dz), Math.hypot(x + TS, dz)];
  if (x > TS) return [2 * S + C + RC * Math.atan2(x - TS, dz), Math.hypot(x - TS, dz)];
  return dz < 0 ? [TS - x, -dz] : [S + C + x + TS, dz];
}

let hudEl = null;
function hud(text) {
  if (!text) { if (hudEl) hudEl.style.display = 'none'; return; }
  if (!hudEl) {
    hudEl = document.createElement('div');
    hudEl.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:30;pointer-events:none;padding:10px 22px;border-radius:14px;background:rgba(19,41,75,.86);border:2px solid #ff5f05;color:#fff;font:800 22px system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.03em;text-align:center;white-space:pre-line;text-shadow:0 1px 2px rgba(0,0,0,.5);max-width:86vw';
    document.body.appendChild(hudEl);
  }
  if (hudEl.textContent !== text) hudEl.textContent = text;
  hudEl.style.display = 'block';
}

export function build(ik, ctx) {
  ik.ambient = { sky: '#f6f3ea', ground: '#8f887b', k: 1.2, env: 0.15 };
  ik.keyK = 0.3;
  ik.exposure = 1.0;
  const flags = ctx.flags || {};
  const glowC = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  let seed = 4127; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const quadH = (m, a, b, c, d, h, color) => {
    const n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    if (n[0] * h[0] + n[1] * h[1] + n[2] * h[2] < 0) ik.quad(m, a, d, c, b, color); else ik.quad(m, a, b, c, d, color);
  };
  const UP = [0, 1, 0];
  const PAINT = { rough: 0.82 };                                   // floor markings and painted steel
  const rect = (x0, z0, x1, z1, y, color, m = PAINT) => quadH(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], UP, color);
  const sector = (cx, cz, r0, r1, a0, a1, y, color, seg = 28) => {
    for (let i = 0; i < seg; i++) {
      const a = a0 + (a1 - a0) * i / seg, b = a0 + (a1 - a0) * (i + 1) / seg;
      quadH(PAINT, [cx + r0 * Math.cos(a), y, cz + r0 * Math.sin(a)], [cx + r1 * Math.cos(a), y, cz + r1 * Math.sin(a)], [cx + r1 * Math.cos(b), y, cz + r1 * Math.sin(b)], [cx + r0 * Math.cos(b), y, cz + r0 * Math.sin(b)], UP, color);
    }
  };
  // the oval between two radii
  const stadium = (r0, r1, y, color) => {
    rect(-TS, CZ - r1, TS, CZ - r0, y, color); rect(-TS, CZ + r0, TS, CZ + r1, y, color);
    sector(-TS, CZ, r0, r1, PI / 2, 3 * PI / 2, y, color); sector(TS, CZ, r0, r1, -PI / 2, PI / 2, y, color);
  };
  const wx = (m, z, x0, x1, y0, y1, ops = [], o = {}) => ik.wall(m, x0, z, x1, z, y0, y1, { thick: 0.3, window: 'window', color: WALL, ...o, openings: ops.map(p => ({ at: p.x - p.w / 2 - x0, w: p.w, y0: p.y0, y1: p.y1 })) });
  const wz = (m, x, z0, z1, y0, y1, ops = [], o = {}) => ik.wall(m, x, z0, x, z1, y0, y1, { thick: 0.3, window: 'window', color: WALL, ...o, openings: ops.map(p => ({ at: p.z - p.w / 2 - z0, w: p.w, y0: p.y0, y1: p.y1 })) });
  const WALL = '#ece5d2', STEEL = '#e6e3da', TRACK = '#2a4a86', INFIELD = '#c96a2c', APRON = '#7b8088';
  // a pipe rail with posts; solid so nobody walks off the edge
  const rail = (x0, z0, x1, z1, y, o = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.2)), h = o.h || 1.08, c = o.color || NAVY;
    for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; ik.tube(PAINT, [x, y, z], [x, y + h, z], 0.03, 5, { color: c }); }
    for (const k of [0.34, 0.68, 1]) ik.tube(PAINT, [x0, y + h * k, z0], [x1, y + h * k, z1], k === 1 ? 0.035 : 0.02, 5, { color: c });
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz * 0.15, nz = ux * 0.15;
    ik.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], y - 0.3, y + h);
  };
  const tag = (o) => Object.assign(ik.npcs[ik.npcs.length - 1], o);
  const ATH = (k) => ({ style: 1, lower: [1, 1, 4, 1][k % 4], backpack: false, top: [0, 1, 2, 11, 8, 3, 9, 12][k % 8], shoes: [0, 3, 1, 4][k % 4] });   // gym kit, as at the ARC and CRCE
  const snd = (g, f, ...a) => { try { g.acts.audio[f](...a); } catch { /* no sound */ } };

  // ================================================================== the floor everything stands on
  ik.floor('concrete', -XE - 0.6, -1.2, XE + 0.6, 2 * CZ + 1.2, 0, { color: '#8c8f93' });
  rect(-HX, Z0, HX, Z1, 0.012, APRON);

  // ================================================================== the vault: skin, arches, purlins, lights
  const vin = (a, off) => { const nz = Math.cos(a) / HZ, ny = Math.sin(a) / VB, L = Math.hypot(nz, ny); return [CZ - HZ * Math.cos(a) + off * nz / L, RH + VB * Math.sin(a) - off * ny / L]; };
  const NA = 22, SKIN = { preset: 'wood', noShadow: true, tile: 2.4 };
  const BAYS = 16, bayW = 2 * HX / BAYS;
  for (let i = 0; i < NA; i++) {
    const a = PI * i / NA, b = PI * (i + 1) / NA, [za, ya] = vin(a, 0), [zb, yb] = vin(b, 0), am = (a + b) / 2;
    for (let j = 0; j < BAYS; j++) {
      const x0 = -HX + j * bayW, x1 = x0 + bayW;
      quadH(SKIN, [x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], [0, -Math.sin(am) / VB - 1e-4, Math.cos(am) / HZ], glowC((i + j) % 2 ? '#a98f6f' : '#b19877', 1.45));
    }
  }
  const ARCHX = []; for (let k = -8; k <= 7; k++) ARCHX.push((k + 0.5) * bayW);   // (none on the centre line: the doors are there)
  const clearLeg = (x) => { for (const ax of ARCHX) if (Math.abs(x - ax) < 1.45) return ax + (x >= ax ? 1.75 : -1.75); return x; };
  for (const x of ARCHX) {
    const O = [], I = [];
    for (let i = 0; i <= NA; i++) { const a = PI * i / NA; O.push(vin(a, 0.3)); I.push(vin(a, 0.3 + 2.0 - 1.0 * Math.sin(a))); }
    const P = (p) => [x, p[1], p[0]];
    for (let i = 0; i < NA; i++) {
      ik.tube(PAINT, P(O[i]), P(O[i + 1]), 0.13, 4, { color: STEEL }); ik.tube(PAINT, P(I[i]), P(I[i + 1]), 0.13, 4, { color: STEEL });
      ik.tube(PAINT, P(O[i]), P(I[i]), 0.055, 4, { color: STEEL }); ik.tube(PAINT, P(I[i]), P(O[i + 1]), 0.055, 4, { color: STEEL });
    }
    // the legs: down the wall to a pin at the floor
    for (const sg of [-1, 1]) {
      const o1 = sg < 0 ? O[0] : O[NA], i1 = sg < 0 ? I[0] : I[NA], zb = CZ + sg * (HZ - 0.3), LG = 4;
      const oa = (f) => [x, RH * f, zb], ia = (f) => [x, 0.45 + (i1[1] - 0.45) * f, CZ + sg * (HZ - 0.55) + (i1[0] - (CZ + sg * (HZ - 0.55))) * f];
      for (let q = 0; q < LG; q++) {
        ik.tube(PAINT, oa(q / LG), oa((q + 1) / LG), 0.13, 4, { color: STEEL }); ik.tube(PAINT, ia(q / LG), ia((q + 1) / LG), 0.13, 4, { color: STEEL });
        ik.tube(PAINT, oa(q / LG), ia(q / LG), 0.055, 4, { color: STEEL }); ik.tube(PAINT, ia(q / LG), oa((q + 1) / LG), 0.055, 4, { color: STEEL });
      }
      ik.tube(PAINT, [x, RH, zb], [x, o1[1], o1[0]], 0.13, 4, { color: STEEL });
      ik.boxC('steel', x, 0, CZ + sg * (HZ - 0.5), 0.7, 0.45, 0.9, { color: '#5d6266' });
      ik.solidBox(x - 0.3, CZ + sg * (HZ - 0.5) - 0.5, x + 0.3, CZ + sg * (HZ - 0.5) + 0.5, 0, 3.6);
    }
  }
  for (let j = 1; j < 10; j++) { const [z, y] = vin(PI * j / 10, 0.22); ik.tube(PAINT, [-HX, y, z], [HX, y, z], 0.08, 4, { color: STEEL }); }
  // high-bay lamps in three rows
  for (const dz of [-15, 0, 15]) for (let k = -3; k <= 3; k++) {
    const x = k * 2 * bayW + bayW / 2 * (dz === 0 ? 1 : -1), z = CZ + dz, y = 17.5;
    ik.tube('metal', [x, y + 0.3, z], [x, y + 5, z], 0.015, 4, { color: '#444' });
    ik.geo('metal', new THREE.CylinderGeometry(0.2, 0.55, 0.45, 12, 1, true), x, y + 0.22, z, { color: '#3a3d42' });
    ik.geo('glow', new THREE.CircleGeometry(0.5, 12), x, y + 0.02, z, { rx: PI / 2, color: glowC('#fff3d6', 3.4) });
  }
  // the ends: a white wall under a glazed lunette of thirteen bays
  for (const sx of [-1, 1]) {
    const X = sx * HX, top = (z) => RH + VB * Math.sqrt(Math.max(0, 1 - ((z - CZ) / HZ) ** 2)), N = 26, hint = [-sx, 0, 0];
    for (let i = 0; i < N; i++) { const za = Z0 + 2 * HZ * i / N, zb = Z0 + 2 * HZ * (i + 1) / N; quadH({ rough: 0.9, noShadow: true }, [X, RH, za], [X, RH, zb], [X, top(zb), zb], [X, top(za), za], hint, '#efece4'); }
    const bw = 2 * HZ / 13, gx = X - sx * 0.06;
    for (let j = 0; j < 13; j++) {
      const za = Z0 + j * bw + 0.3, zb = Z0 + (j + 1) * bw - 0.3, ya = top(za) - 0.5, yb = top(zb) - 0.5, y0 = RH + 1.4;
      if (Math.min(ya, yb) < y0 + 0.4) continue;
      quadH('window', [gx, y0, za], [gx, y0, zb], [gx, yb, zb], [gx, ya, za], hint);
      for (const f of [1 / 3, 2 / 3]) { const z = za + (zb - za) * f; ik.box(PAINT, gx - 0.04, y0, z - 0.04, gx + 0.04, ya + (yb - ya) * f, z + 0.04, { color: '#efece4' }); }
      for (let y = y0 + 3.2; y < Math.min(ya, yb); y += 3.2) ik.box(PAINT, gx - 0.05, y - 0.06, za, gx + 0.05, y + 0.06, zb, { color: '#efece4' });
    }
  }

  // ================================================================== the track
  stadium(R0, RO, 0.024, TRACK);
  // the infield: orange, with the sprint straight and the runways in track blue
  rect(-TS, CZ - R0, TS, CZ + R0, 0.02, INFIELD); sector(-TS, CZ, 0.01, R0, PI / 2, 3 * PI / 2, 0.02, INFIELD); sector(TS, CZ, 0.01, R0, -PI / 2, PI / 2, 0.02, INFIELD);
  for (let k = 0; k <= NL; k++) stadium(R0 + k * LW - 0.03, R0 + k * LW + 0.03, 0.04, '#f2f2ee');
  // start / finish line, break line and lane numbers
  rect(X_START - 0.06, CZ - RO, X_START + 0.06, CZ - R0, 0.045, '#ffffff');
  for (const [x, c] of [[-X_START, '#ffd24a'], [TS, '#3fd16a'], [-TS, '#3fd16a']]) rect(x - 0.04, CZ - RO, x + 0.04, CZ - R0, 0.045, c);
  rect(-TS - 0.04, CZ + R0, -TS + 0.04, CZ + RO, 0.045, '#3fd16a'); rect(TS - 0.04, CZ + R0, TS + 0.04, CZ + RO, 0.045, '#3fd16a');
  // the 60 m straight: eight lanes
  rect(DX0 - 3, CZ - 4 * DLW, DX1 + 11, CZ + 4 * DLW, 0.03, TRACK);
  for (let k = 0; k <= 8; k++) rect(DX0 - 3, CZ - 4 * DLW + k * DLW - 0.025, DX1 + 11, CZ - 4 * DLW + k * DLW + 0.025, 0.045, '#f2f2ee');
  rect(DX0 - 0.05, CZ - 4 * DLW, DX0 + 0.05, CZ + 4 * DLW, 0.047, '#ffffff'); rect(DX1 - 0.05, CZ - 4 * DLW, DX1 + 0.05, CZ + 4 * DLW, 0.047, '#ffffff');
  for (let k = 0; k < 8; k++) rect(DX1 + 0.2, CZ - 4 * DLW + k * DLW + 0.2, DX1 + 0.9, CZ - 4 * DLW + (k + 1) * DLW - 0.2, 0.047, k % 2 ? ORANGE : '#f2f2ee');
  // hurdles left out on lanes 7 and 8
  for (const lane of [6, 7]) for (let i = 0; i < 4; i++) {
    const x = -14 + i * 8.5, z = CZ - 4 * DLW + (lane + 0.5) * DLW;
    for (const s of [-1, 1]) { ik.tube('steel', [x, 0, z + s * 0.52], [x, 0.99, z + s * 0.52], 0.02, 5); ik.tube('steel', [x, 0.02, z + s * 0.52], [x + 0.6, 0.02, z + s * 0.52], 0.02, 5); }
    ik.box(PAINT, x - 0.02, 0.93, z - 0.56, x + 0.02, 1.0, z + 0.56, { color: '#f4f4f0' }); ik.box(PAINT, x - 0.022, 0.93, z - 0.2, x + 0.022, 1.0, z + 0.2, { color: ORANGE });
    ik.solidBox(x - 0.1, z - 0.56, x + 0.1, z + 0.56, 0, 1.0);
  }
  // long jump: runway, board, sand
  rect(JX - 33, JZ - 0.61, JX + 1, JZ + 0.61, 0.03, TRACK);
  rect(JX - 33, JZ - 0.635, JX + 1, JZ - 0.585, 0.045, '#f2f2ee'); rect(JX - 33, JZ + 0.585, JX + 1, JZ + 0.635, 0.045, '#f2f2ee');
  rect(JX - 0.2, JZ - 0.61, JX, JZ + 0.61, 0.05, '#ffffff'); rect(JX, JZ - 0.61, JX + 0.1, JZ + 0.61, 0.05, '#d8372b');
  ik.box({ rough: 1 }, JX + 1, 0, JZ - 1.4, JX + 10, 0.06, JZ + 1.4, { color: '#d9c59a', skip: 'b' });
  for (const [a, b, c, d] of [[JX + 0.85, JZ - 1.55, JX + 10.15, JZ - 1.4], [JX + 0.85, JZ + 1.4, JX + 10.15, JZ + 1.55], [JX + 10, JZ - 1.4, JX + 10.15, JZ + 1.4]]) ik.box('wood', a, 0, b, c, 0.09, d, { color: '#f0ede6' });
  for (let m = 2; m <= 8; m++) ik.box(PAINT, JX + m - 0.01, 0.09, JZ + 1.42, JX + m + 0.01, 0.2, JZ + 1.53, { color: m % 2 ? '#222' : ORANGE });
  // pole vault: runway running west, the box, a big mat, standards and a bar
  { const z = CZ + 11, bx = -12;
    rect(bx, z - 0.61, bx + 32, z + 0.61, 0.03, TRACK);
    rect(bx, z - 0.635, bx + 32, z - 0.585, 0.045, '#f2f2ee'); rect(bx, z + 0.585, bx + 32, z + 0.635, 0.045, '#f2f2ee');
    ik.box('fabric', bx - 6.2, 0, z - 2.6, bx - 0.4, 0.8, z + 2.6, { color: NAVY, collide: true });
    ik.box('fabric', bx - 5.9, 0.8, z - 2.3, bx - 0.9, 0.86, z + 2.3, { color: ORANGE });
    ik.floorZone([[bx - 6.2, z - 2.6], [bx - 0.4, z - 2.6], [bx - 0.4, z + 2.6], [bx - 6.2, z + 2.6]], 0.86);
    rect(bx - 0.35, z - 0.3, bx + 0.6, z + 0.3, 0.05, '#d9d9d6');   // the plant box
    for (const s of [-1, 1]) { ik.tube('steel', [bx - 0.9, 0, z + s * 2.3], [bx - 0.9, 5.3, z + s * 2.3], 0.04, 6); ik.boxC('steel', bx - 0.9, 0, z + s * 2.3, 0.7, 0.08, 0.5, {}); }
    ik.tube(PAINT, [bx - 0.9, 4.7, z - 2.3], [bx - 0.9, 4.7, z + 2.3], 0.018, 5, { color: '#ffd24a' });
    ik.text('', bx - 3.4, 0.875, z, { w: 3.6, h: 1.2, bg: null, fg: '#ffffff', lines: ['ILLINI'], size: 0.8 }).rotation.set(-PI / 2, 0, PI / 2);
  }
  // high jump in the west D
  { const x0 = -32, z0 = CZ - 13.2;
    ik.box('fabric', x0, 0, z0, x0 + 5, 0.7, z0 + 3.4, { color: NAVY, collide: true }); ik.box('fabric', x0 + 0.2, 0.7, z0 + 0.2, x0 + 4.8, 0.75, z0 + 3.2, { color: '#3a67b5' });
    ik.floorZone([[x0, z0], [x0 + 5, z0], [x0 + 5, z0 + 3.4], [x0, z0 + 3.4]], 0.75);
    for (const s of [0.5, 4.5]) ik.tube('steel', [x0 + s, 0, z0 + 3.8], [x0 + s, 2.3, z0 + 3.8], 0.03, 6);
    ik.tube(PAINT, [x0 + 0.5, 1.85, z0 + 3.8], [x0 + 4.5, 1.85, z0 + 3.8], 0.015, 5, { color: '#ffd24a' });
    sector(x0 + 2.5, z0 + 3.9, 0.01, 7.5, 0.25, PI - 0.25, 0.03, TRACK, 14);
  }
  // the Block I at the middle of the infield apron (north of the straight)
  ik.text('', 0, 0.05, CZ - 7.6, { w: 2.6, h: 3.2, bg: null, lines: [''], draw: (g, W, H) => { g.fillStyle = '#13294b'; g.fillRect(W * 0.08, 0, W * 0.84, H * 0.24); g.fillRect(W * 0.08, H * 0.76, W * 0.84, H * 0.24); g.fillRect(W * 0.3, 0, W * 0.4, H); g.fillStyle = '#ffffff'; g.fillRect(W * 0.14, H * 0.04, W * 0.72, H * 0.16); g.fillRect(W * 0.14, H * 0.8, W * 0.72, H * 0.16); g.fillRect(W * 0.36, H * 0.04, W * 0.28, H * 0.92); } }).rotation.set(-PI / 2, 0, PI);

  // bleachers on the south apron, either side of the south doors (four rows you can climb)
  const BLZ = Z1 - 5.8, ROW = 0.85;
  for (const [bx0, bx1] of [[-46, -14], [14, 46]]) {
    for (let i = 0; i < 4; i++) {
      const z0 = BLZ + i * ROW, y = 0.4 * (i + 1);
      ik.box('wood', bx0, y - 0.06, z0, bx1, y, z0 + ROW, { color: i % 2 ? '#c9a878' : '#d2b283' });
      ik.box(PAINT, bx0, 0, z0, bx1, y - 0.06, z0 + 0.04, { color: NAVY });
      ik.floorZone([[bx0, z0], [bx1, z0], [bx1, z0 + ROW], [bx0, z0 + ROW]], y);
    }
    for (const x of [bx0, bx1]) ik.box(PAINT, x - 0.04, 0, BLZ, x + 0.04, 1.6, BLZ + 4 * ROW, { color: NAVY });
    rail(bx0, BLZ + 4 * ROW + 0.05, bx1, BLZ + 4 * ROW + 0.05, 1.6, { h: 0.9 });
    ik.box(PAINT, bx0, 0, BLZ + 4 * ROW, bx1, 1.6, BLZ + 4 * ROW + 0.05, { color: NAVY });
  }

  // team benches, a water table and a rack of starting blocks on the north apron
  for (const x of [-48.5, -38, 36, 48.5]) { ik.box('wood', x - 1.6, 0.42, Z0 + 1.5, x + 1.6, 0.48, Z0 + 1.9, { color: '#c9a878' }); for (const s of [-1.3, 1.3]) ik.box('metal', x + s - 0.04, 0, Z0 + 1.52, x + s + 0.04, 0.42, Z0 + 1.88, { color: '#2a2c30' }); ik.solidBox(x - 1.6, Z0 + 1.5, x + 1.6, Z0 + 1.9, 0, 0.5); }
  ik.table(-27, Z0 + 1.7, 1.8, 0.7, { topColor: '#e8e4da' }); ik.cyl('plastic', -27.5, 0.74, Z0 + 1.7, 0.2, 0.2, 0.45, { color: ORANGE, seg: 12 }); for (let q = 0; q < 5; q++) ik.cyl('plastic', -26.9 + q * 0.12, 0.74, Z0 + 1.6 + (q % 2) * 0.14, 0.035, 0.03, 0.1, { color: '#f4f4f0', seg: 8 });
  for (let q = 0; q < 6; q++) { ik.box('metal', 26 + q * 0.45, 0, Z0 + 1.2, 26.3 + q * 0.45, 0.12, Z0 + 1.9, { color: '#5d6266' }); for (const sgn of [0.25, 0.55]) ik.box(PAINT, 26.03 + q * 0.45, 0.12, Z0 + 1.2 + sgn - 0.07, 26.27 + q * 0.45, 0.3, Z0 + 1.2 + sgn + 0.07, { color: q % 2 ? ORANGE : '#3a67b5' }); }
  ik.npc(-38, Z0 + 1.7, { y: 0.03, ry: 0, pose: 'sit', seed: 151, look: ATH(2), name: 'Hurdler', say: ['Ten hurdles, three steps between. If you count four you have already lost.', 'The bend on this track is tight. Lean in or you end up in the bleachers.'] });
  ik.npc(36, Z0 + 1.7, { y: 0.03, ry: 0, pose: 'sit', seed: 152, look: ATH(6) });

  // ================================================================== the ring: long sides (north sg = -1, south sg = +1)
  const RW = (HX - LOBW) / 4;
  const roomX = (side, k) => { const a = side < 0 ? -HX + k * RW : LOBW + k * RW; return [a, a + RW]; };
  const KINDS = {
    '-1': [['class', '101'], ['mats', '103  Combatives'], ['class', '105'], ['supply', '107  Cadet Supply'], ['equip', '109  Track Equipment'], ['class', '111'], ['train', '113  Athletic Training'], ['class', '115']],
    '1': [['class', '160'], ['class', '158'], ['theatre', 'Armory Free Theatre'], ['theatre2', ''], ['lounge', '150  Study Lounge'], ['class', '148'], ['class', '146'], ['office', '144  CITL Help Desk']],
  };
  const stageSpot = { x: 0, z: 0 };
  for (const sg of [-1, 1]) {
    const zf = (d) => CZ + sg * d, zr = (a, b) => [Math.min(zf(a), zf(b)), Math.max(zf(a), zf(b))];
    const dPav = 40.9, face = sg < 0 ? PI : 0;       // text on a wall at larger d faces back toward the hall
    const rooms = []; for (let k = 0; k < 4; k++) rooms.push(roomX(-1, k)); for (let k = 0; k < 4; k++) rooms.push(roomX(1, k));
    // ---- walls: the outer wall with windows on both levels; the pavilion front
    for (const [xa, xb] of [[-XE, -LOBW], [LOBW, XE]]) {
      const win = []; for (const [a, b] of rooms) if (a >= xa - 0.1 && b <= xb + 0.1) for (const f of [0.27, 0.73]) win.push(a + (b - a) * f);
      wx('plaster', zf(DO + 0.15), xa, xb, 0, UY, [...win.map(x => ({ x, w: 2.1, y0: 1.2, y1: 3.4 })), { x: Math.sign(xa + xb) * CVX, w: 2.2, y1: 2.7 }]);
      wx('plaster', zf(DO + 0.15), xa, xb, UY, RH, win.map(x => ({ x, w: 2.1, y0: UY + 1.0, y1: UY + 3.0 })));
    }
    wx('plaster', zf(dPav + 0.125), -LOBW, LOBW, 0, UY, [{ x: 0, w: 2.4, y1: 2.7 }, { x: -8.6, w: 2.2, y0: 1.0, y1: 3.2 }, { x: 8.6, w: 2.2, y0: 1.0, y1: 3.2 }], { thick: 0.25 });
    wx('plaster', zf(dPav + 0.125), -LOBW, LOBW, UY, RH, [-8.6, -4.3, 0, 4.3, 8.6].map(x => ({ x, w: 2.4, y0: UY + 0.9, y1: UY + 3.2 })), { thick: 0.25 });
    // ---- the wall onto the drill floor (ground) with a door to each room, and the balcony's back wall above
    const doorX = (a, b, k) => clearLeg(k === 3 ? a + 1.7 : k === 4 ? b - 1.6 : (a + b) / 2);   // (clear of the stairs beside the lobby)
    for (const half of [0, 1]) {
      const rs = rooms.slice(half * 4, half * 4 + 4), xa = rs[0][0], xb = rs[3][1];
      wx('plaster', zf(HZ + 0.15), xa, xb, 0, UY, rs.map(([a, b], i) => ({ x: doorX(a, b, half * 4 + i), w: 1.7, y1: 2.4 })));
      wx('plaster', zf(DB + 0.15), xa - (half ? 0 : XB - HX), xb + (half ? XB - HX : 0), UY, RH, rs.map(([a, b]) => ({ x: (a + b) / 2, w: 1.5, y1: UY + 2.3 })));
    }
    // partitions
    for (let i = 0; i <= 8; i++) {
      const x = i < 4 ? rooms[i][0] : i === 4 ? -LOBW : i === 5 ? LOBW : rooms[i - 1][1];
      const lob = i === 4 || i === 5;
      const [za, zb] = zr(HZ + 0.3, lob ? dPav : DO); if (!(sg > 0 && i === 3)) wz('plaster', x, za, zb, 0, UY, i === 0 || i === 8 ? [{ z: zf(38.4), w: 1.5 }] : []);   // (the Free Theatre runs through two rooms)
      const [zc, zd] = zr(DB + 0.3, lob ? dPav : DO); wz('plaster', x, zc, zd, UY, RH);
    }
    // ---- the corner vestibules: a door from the street, a door into the first room of the ring
    for (const sx of [-1, 1]) {
      const x = sx * CVX, zD = zf(DO), frame = '#3d2c20', di = (sg < 0 ? 4 : 6) + (sx < 0 ? 1 : 0), zo = (k) => zD + sg * k;
      quadH('window', [x - 1.3, 0, zo(0.7)], [x + 1.3, 0, zo(0.7)], [x + 1.3, 2.9, zo(0.7)], [x - 1.3, 2.9, zo(0.7)], [0, 0, -sg]);
      for (const s of [-1, 1]) ik.box('metal', x + s * 1.1 - 0.05, 0, Math.min(zo(-0.03), zo(0.3)), x + s * 1.1 + 0.05, 2.75, Math.max(zo(-0.03), zo(0.3)), { color: frame });
      ik.box('metal', x - 1.15, 2.6, Math.min(zo(-0.03), zo(0.3)), x + 1.15, 2.75, Math.max(zo(-0.03), zo(0.3)), { color: frame });
      ik.solidBox(x - 1.8, Math.min(zo(0.6), zo(1.2)), x + 1.8, Math.max(zo(0.6), zo(1.2)), 0, 3);
      ik.exit(x, zo(0.15), { door: di, r: 1.1 });
      const [va, vb] = zr(HZ + 0.15, DO), xa = Math.min(sx * (HX + 0.15), sx * XE), xb = Math.max(sx * (HX + 0.15), sx * XE);
      rect(xa, va, xb, vb, 0.014, '#ffffff', 'terrazzo2');
      ik.lightPanel(sx * 66.6, UY - 0.31, zf(35.4), 1.2, 1.2, { k: 3 });
      ik.text(sx * sg < 0 ? 'TRACK   CLASSROOMS  >' : '<  TRACK   CLASSROOMS', sx * (HX + 0.31), 2.75, zf(36.0), { w: 2.6, h: 0.34, ry: sx > 0 ? PI / 2 : -PI / 2, bg: NAVY, size: 0.56, px: 96 });
      ik.sofa(sx * (XE - 0.75), zf(35.2), 2.2, sx > 0 ? -PI / 2 : PI / 2, { color: '#27364f' }); ik.plant(sx * (XE - 0.8), zf(31.6));
      ik.box('wood', sx * 68.6 - 0.6, 0, zf(HZ + 0.31) - 0.03, sx * 68.6 + 0.6, 2.3, zf(HZ + 0.31) + 0.03, { color: '#5a4030' });   // the stair door (the real stairs are in these corners): locked
      ik.text('STAIRS', sx * 68.6, 2.5, zf(HZ + 0.36), { w: 0.9, h: 0.22, ry: sg < 0 ? PI : 0, bg: '#3d2c20', size: 0.6, px: 64 });
    }
    // ---- floors and ceilings
    { const [za, zb] = zr(HZ, DO); ik.floor('oak', -XE, za, XE, zb, UY, { thick: 0.3 }); ik.ceiling('ceiling', -XE, za, XE, zb, RH);
      const [zc, zd] = zr(DO, dPav); ik.floor('oak', -LOBW, zc, LOBW, zd, UY, { thick: 0.3 }); ik.ceiling('ceiling', -LOBW, zc, LOBW, zd, RH);
      const [ze, zg] = zr(HZ, dPav); rect(-LOBW, ze, LOBW, zg, 0.014, '#ffffff', 'terrazzo');
      for (const [a, b] of [[-HX, -LOBW], [LOBW, HX]]) { const [zh, zi] = zr(HZ + 0.3, DO); rect(a, zh, b, zi, 0.014, '#ffffff', 'oak'); } }
    // the balcony edge: navy fascia, posts up to the eave beam, the rail (gaps at the stair landings)
    { const zE = zf(HZ - 0.02), [fa, fb] = zr(HZ - 0.1, HZ + 0.02);
      ik.box(PAINT, -HX, UY - 0.55, fa, HX, UY + 0.12, fb, { color: NAVY });
      ik.box(PAINT, -HX, UY - 0.2, fa - 0.01, HX, UY - 0.12, fb + 0.01, { color: ORANGE });
      ik.box('plaster', -HX, RH - 0.5, fa, HX, RH, fb + 0.2, { color: WALL });
      for (let x = -HX + bayW / 2; x < HX; x += bayW / 2) if (Math.abs(Math.abs(x) - 13.2) > 1.2) ik.box('plaster', x - 0.14, UY, fa - 0.05, x + 0.14, RH - 0.5, fb + 0.1, { color: WALL });
      const zR = zf(HZ - 0.12);
      for (const [a, b] of [[-HX, -14.2], [-12.2, 12.2], [14.2, HX]]) rail(a, zR, b, zR, UY);
      void zE; }
    // lobby piers
    for (const x of [-LOBW, -3.9, 3.9, LOBW]) { const [za, zb] = zr(HZ - 0.1, HZ + 0.5); ik.box('plaster', x - 0.35, 0, za, x + 0.35, UY - 0.3, zb, { color: WALL, collide: true }); }
    // ---- stairs up to the balcony, either side of the lobby opening (out on the apron, clear of the arch legs)
    for (const sx of [-1, 1]) {
      const [za, zb] = zr(HZ - 3.4, HZ - 1.4), xt = sx * 14.2, xb = sx * 22.2;
      ik.stairs(Math.min(xt, xb), za, Math.max(xt, xb), zb, 0, UY, sx > 0 ? '-x' : '+x', { mat: 'concrete', color: '#b9b4a8', railMat: 'steel' });
      const [la, lb] = zr(HZ - 3.4, HZ);
      ik.floor('concrete', Math.min(sx * 12.2, xt), la, Math.max(sx * 12.2, xt), lb, UY, { thick: 0.25, color: '#b9b4a8' });
      // rails round the landing (open to the stair and to the balcony)
      const zo = zf(HZ - 3.4 + 0.08), zi = zf(HZ - 1.4);
      rail(sx * 12.2, zo, xt, zo, UY); rail(sx * 12.28, zo, sx * 12.28, zf(HZ - 0.15), UY); rail(xt - sx * 0.05, zi, xt - sx * 0.05, zf(HZ - 0.15), UY);
      for (const x of [sx * 12.35, xt - sx * 0.15]) ik.box('concrete', x - 0.12, 0, zo - 0.12, x + 0.12, UY - 0.25, zo + 0.12, { color: '#a9a498', collide: true });
      // nobody walks through the underside of the flight
      for (let q = 1; q < 6; q++) { const f0 = q / 6, f1 = (q + 1) / 6, xa = xb + (xt - xb) * f0, xc = xb + (xt - xb) * f1; ik.solidBox(Math.min(xa, xc), za, Math.max(xa, xc), zb, 0, UY * f0 - 0.3); }
    }
    // ---- rooms
    rooms.forEach(([a, b], i) => {
      const [kind, label] = KINDS[sg][i], cx = (a + b) / 2, dx = doorX(a, b, i);
      if (label) ik.text(label, dx, 2.75, zf(HZ - 0.01), { w: Math.min(3.4, 0.34 + label.length * 0.16), h: 0.34, ry: sg < 0 ? 0 : PI, bg: NAVY, size: 0.56, px: 96 });
      const Z = (d) => zf(d), lineA = Math.min(Z(31.4), Z(39.4)), lineB = Math.max(Z(31.4), Z(39.4));
      if (kind === 'class') {
        // tablet chairs facing the board on the west wall
        ik.whiteboard(a + 0.17, 1.6, Z(35.3), 4.2, 1.3, PI / 2, { lines: [['MS 101: land navigation', 'pace count = 62 / 100 m', 'azimuth 245 deg'], ['NS 201: knots and bends', 'bowline, clove hitch', 'quiz Friday'], ['AFAS 120: lift = 1/2 rho v^2 S Cl', 'why wings work', 'PT 0600 Thursday'], ['RST 110: indoor track rules', 'lane 1 is for fast people', 'walkers to lane 6']][(i + (sg > 0 ? 2 : 0)) % 4] });
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) ik.chair(a + 3.6 + r * 1.9, Z(32.4 + c * 1.75), -PI / 2, { color: ['#3a3f47', '#27364f'][(r + c) % 2] });
        ik.table(a + 2.0, Z(37.6), 0.7, 1.5, { topColor: '#b99a6b' });
        if (i % 2 === 0) { ik.npc(a + 3.6 + 1.9, Z(32.4 + 1.75), { ry: -PI / 2, pose: 'sit', seed: 301 + i * 7 + sg }); ik.npc(a + 3.6, Z(32.4 + 3.5), { ry: -PI / 2, pose: 'read', seed: 317 + i * 5 + sg }); }
      } else if (kind === 'mats') {
        rect(a + 1, lineA, b - 1, lineB, 0.05, '#2a4a86', 'fabric'); rect(a + 3.2, lineA + 1.6, b - 3.2, lineB - 1.6, 0.055, ORANGE, 'fabric');
        ik.npc(cx - 1, Z(35.5), { ry: PI / 2, name: 'Cadet Ruiz', seed: 911, say: ['Combatives at 0600. Yes, six in the morning. The mat does not care that you are tired.', 'Rule one of the mat room: shoes off. Rule two: tap early, tap often.'] });
        ik.npc(cx + 1, Z(35.5), { ry: -PI / 2, seed: 912 });
      } else if (kind === 'supply') {
        for (let s = 0; s < 3; s++) ik.shelf(a + 2.5 + s * 3.2, Z(39.2), 2.6, sg < 0 ? 0 : PI, { kind: 'boxes', frame: '#5c6a4c' });
        for (let r = 0; r < 5; r++) { ik.boxC('fabric', a + 2 + r * 1.3, 0, Z(33.5), 0.5, 0.7, 0.4, { color: '#59633f' }); ik.boxC('fabric', a + 2 + r * 1.3, 0.7, Z(33.5), 0.42, 0.25, 0.36, { color: '#4e5838' }); }
        ik.counter(cx + 2.5, Z(36), 3, PI / 2, { bodyColor: '#6b7256', register: false });
        ik.npc(cx + 3.6, Z(36), { ry: -PI / 2, pose: 'serve', name: 'Supply Sergeant', seed: 913, say: ['One rucksack, olive, slightly used. Sign here, here and here. No, you cannot keep it.', 'Somebody returned a compass that only points at Green Street. I am not issuing it again.'] });
      } else if (kind === 'equip') {
        for (let s = 0; s < 6; s++) { const x = a + 1.6 + s * 0.5; ik.box(PAINT, x, 0.9, Z(38.8) - 0.55, x + 0.04, 1.0, Z(38.8) + 0.55, { color: s % 2 ? ORANGE : '#f4f4f0' }); ik.tube('steel', [x, 0, Z(38.8) - 0.5], [x, 0.95, Z(38.8) - 0.5], 0.02, 5); ik.tube('steel', [x, 0, Z(38.8) + 0.5], [x, 0.95, Z(38.8) + 0.5], 0.02, 5); }
        ik.shelf(b - 3, Z(39.2), 3.2, sg < 0 ? 0 : PI, { kind: 'boxes', frame: '#3b4654' });
        for (let s = 0; s < 5; s++) ik.geo('metal', new THREE.SphereGeometry(0.11, 10, 8), a + 6 + s * 0.3, 0.11, Z(33.2), { color: '#555a60' });
        for (let s = 0; s < 4; s++) ik.tube(PAINT, [a + 5.5, 0.05 + s * 0.06, Z(36)], [b - 2.2, 0.05 + s * 0.06, Z(36) + 0.2 * s], 0.02, 5, { color: ['#ffd24a', '#e8e8e8', ORANGE, '#3a67b5'][s] });
        ik.npc(cx, Z(34.5), { ry: face + PI, name: 'Equipment Manager', seed: 914, say: ['Forty-eight hurdles went out this morning. Forty-seven came back. I will find it.', 'The pole vault poles are not for reaching things on high shelves. I have had to say this twice.'] });
      } else if (kind === 'train') {
        for (let s = 0; s < 3; s++) { ik.table(a + 2.6 + s * 3, Z(36.5), 0.75, 2.0, { h: 0.7, top: 'leather', topColor: '#27364f' }); }
        ik.cyl('steel', b - 1.6, 0, Z(33), 0.75, 0.75, 0.8, { color: '#c8ccd0', collide: true }); ik.cyl({ rough: 0.2 }, b - 1.6, 0.74, Z(33), 0.68, 0.68, 0.04, { color: '#8fd0e8' });
        ik.npc(a + 3.4, Z(36.5), { ry: -PI / 2, pose: 'serve', name: 'Athletic Trainer', seed: 915, say: ['Ice bath is the silver tub. Ten minutes. The screaming stops after two.', 'Shin splints? Stop running on concrete in flat shoes. Everyone on this campus does it.'] });
      } else if (kind === 'theatre' || kind === 'theatre2') {
        // the Armory Free Theatre: a black box running through two rooms; the stage is in the second
        const dark = '#1b1b1f';
        rect(a + 0.2, lineA - 0.6, b - 0.2, lineB + 0.4, 0.05, dark);
        if (kind === 'theatre') { for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) ik.chair(a + 3 + r * 1.5, Z(32.6 + c * 1.5), PI / 2, { color: '#5a1d22', y: 0 }); for (const c of [1, 3]) ik.npc(a + 3 + 1.5 * (c - 1), Z(32.6 + c * 1.5), { ry: PI / 2, pose: 'sit', seed: 920 + c }); }
        else {
          ik.box('wood', a + 2.4, 0, lineA + 0.4, b - 1.2, 0.4, lineB - 0.4, { color: '#8a6a48' }); ik.floorZone([[a + 2.4, lineA + 0.4], [b - 1.2, lineA + 0.4], [b - 1.2, lineB - 0.4], [a + 2.4, lineB - 0.4]], 0.4);
          for (let q = 0; q < 16; q++) { const z0 = lineA - 0.4 + (lineB - lineA + 0.8) * q / 16, z1 = lineA - 0.4 + (lineB - lineA + 0.8) * (q + 1) / 16; ik.box(PAINT, b - 0.5 - (q % 2) * 0.06, 0, z0, b - 0.3, UY - 0.4, z1, { color: q % 2 ? '#8e1f2c' : '#a52a38' }); }
          { const gx = (a + b) / 2 + 2.4, gz = (lineA + lineB) / 2 + 1.6; ik.tube('metal', [gx, 0.4, gz], [gx, 1.9, gz], 0.02, 6, { color: '#333' }); ik.cyl('metal', gx, 0.4, gz, 0.18, 0.2, 0.04, { color: '#333' }); ik.geo('glow', new THREE.SphereGeometry(0.07, 10, 8), gx, 1.95, gz, { color: glowC('#ffe2a8', 6) }); }   // the ghost light for (const f of [0.3, 0.7]) ik.lightPanel(a + 5, UY - 0.31, lineA + (lineB - lineA) * f, 0.5, 0.5, { k: 4, color: '#ffe2b0' });
          for (const f of [0.25, 0.5, 0.75]) { const z = lineA + (lineB - lineA) * f; ik.geo('metal', new THREE.CylinderGeometry(0.1, 0.16, 0.3, 10), a + 1.6, UY - 0.6, z, { color: '#222', rz: -0.9 }); ik.geo('glow', new THREE.SphereGeometry(0.07, 8, 6), a + 1.74, UY - 0.7, z, { color: glowC('#ffe6b0', 5) }); }
          stageSpot.x = (a + b) / 2 + 0.6; stageSpot.z = Z(35.4);
        }
      } else if (kind === 'lounge') {
        ik.sofa(a + 3, Z(38.8), 2.2, face + PI, { color: '#27364f' }); ik.sofa(a + 6.4, Z(38.8), 2.2, face + PI, { color: '#b5552a' });
        for (let s = 0; s < 3; s++) { ik.roundTable(a + 3 + s * 3, Z(34.5), 0.5); ik.chair(a + 3 + s * 3 - 0.8, Z(34.5), PI / 2); ik.chair(a + 3 + s * 3 + 0.8, Z(34.5), -PI / 2); }
        ik.npc(a + 3 - 0.8, Z(34.5), { ry: PI / 2, pose: 'read', seed: 931 }); ik.npc(a + 9 + 0.8, Z(34.5), { ry: -PI / 2, pose: 'type', seed: 932 });
        ik.plant(b - 0.9, Z(39.1)); ik.fridge(b - 1.0, Z(32.2), 0.8, -PI / 2);
      } else if (kind === 'office') {
        for (let s = 0; s < 3; s++) ik.desk(a + 2.4 + s * 3.2, Z(37.6), face + PI, {});
        ik.counter(cx, Z(33.2), 4, face, { bodyColor: '#27364f' });
        ik.npc(cx, Z(34.3), { ry: face + PI, pose: 'serve', name: 'CITL Help Desk', seed: 933, say: ['Your Canvas quiz closed at 11:59 pm and it is now 12:01 am. I can see why you are here.', 'Yes, we can fix the projector. No, it was not the projector. It was the HDMI input. It is always the input.'] });
        ik.npc(a + 2.4, Z(37.0), { ry: face + PI, pose: 'type', seed: 934 });
      }
    });
    // upper classrooms (all much the same: rows of chairs and a board)
    rooms.forEach(([a, b], i) => {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ik.chair(a + 3.4 + r * 2.2, zf(34.4 + c * 1.9), -PI / 2, { y: UY, color: ['#3a3f47', '#27364f'][(r + c + i) % 2] });
      ik.table(a + 1.6, zf(36.4), 0.7, 1.5, { y: UY, topColor: '#b99a6b' });
      ik.box(PAINT, a + 0.16, UY + 1.0, zf(36.4) - 1.8, a + 0.2, UY + 2.2, zf(36.4) + 1.8, { color: i % 2 ? '#f4f4ef' : '#2f4a3a' });
      if (i % 3 === 1) ik.npc(a + 3.4, zf(34.4 + 1.9), { y: UY, ry: -PI / 2, pose: 'sit', seed: 400 + i * 3 + sg });
    });
    // ---- the lobby (north) / the south doors
    if (sg < 0) {
      ik.entrance({ w: 2.4, h: 2.6, frameColor: '#3d2c20' });
      ik.text('ARMORY', 0, 3.35, Z0 - 0.2, { w: 5.2, h: 0.62, ry: PI, bg: NAVY, fg: '#ffffff', size: 0.74, px: 128 });
      ik.text('', -LOBW + 0.17, 2.0, 5.2, { w: 4.6, h: 2.3, ry: PI / 2, bg: '#f3efe4', lines: [''], draw: (g, W, H) => {
        g.fillStyle = NAVY; g.fillRect(0, 0, W, H * 0.17); g.fillStyle = '#fff'; g.font = `800 ${H * 0.1}px system-ui, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('TODAY AT THE ARMORY', W * 0.04, H * 0.09);
        g.fillStyle = '#222'; g.font = `600 ${H * 0.07}px system-ui, sans-serif`;
        [['0600', 'ROTC physical training (the floor)'], ['1000', 'MS 101, NS 201, AFAS 120 (ring classrooms)'], ['1500', 'Fighting Illini track and field practice'], ['1700', 'Open track: lap times at the start line'], ['2000', 'Armory Free Theatre: tonight, three one-acts']].forEach(([t, s], i) => { g.fillStyle = ORANGE; g.fillText(t, W * 0.04, H * (0.3 + i * 0.14)); g.fillStyle = '#222'; g.fillText(s, W * 0.18, H * (0.3 + i * 0.14)); });
      } });
      ik.counter(7.2, 5.4, 3.2, -PI / 2, { bodyColor: '#27364f' });
      ik.npc(8.4, 5.4, { ry: -PI / 2, pose: 'serve', name: 'Front Desk', seed: 77, say: ['Welcome to the Armory. Track straight ahead, classrooms all round it, stairs to the balcony either side of the doors.', 'The lap clock is at the white line on the north straight. Beat the pacer and you have run a real 200.', 'People say there is a way up into the roof trusses. Facilities says there is not. The banner on the west balcony says nothing.'] });
      for (const x of [-6.5, -4.5]) ik.sofa(x, 0.75, 1.8, 0, { color: '#27364f' });
      ik.box(PAINT, -1.7, 0.014, 1.6, 1.7, 0.03, 8.6, { color: '#2a4a86', skip: 'b' }); ik.box(PAINT, -1.5, 0.03, 1.8, 1.5, 0.036, 8.4, { color: '#d9662a', skip: 'b' }); ik.box(PAINT, -1.3, 0.036, 2.0, 1.3, 0.042, 8.2, { color: '#2a4a86', skip: 'b' });   // the runner from the doors to the floor
      for (const [x, c] of [[-2.6, ORANGE], [2.6, NAVY]]) { ik.box('fabric', x - 0.45, 0.9, 0.03, x + 0.45, 3.6, 0.06, { color: c }); ik.tube('metal', [x - 0.55, 3.62, 0.06], [x + 0.55, 3.62, 0.06], 0.02, 6, { color: '#c9a84a' }); }
      ik.plant(-10.6, 1.0); ik.plant(10.6, 9.2); ik.plant(-10.6, 9.2);
      ik.text('', LOBW - 0.17, 2.1, 2.2, { w: 2.6, h: 1.9, ry: -PI / 2, bg: '#f3efe4', lines: [''], draw: (g, W, H) => { g.fillStyle = '#5b4a36'; g.fillRect(0, 0, W, H); g.fillStyle = '#e9dfc6'; g.fillRect(W * 0.04, H * 0.05, W * 0.92, H * 0.9); g.strokeStyle = '#7a6a52'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 14; i++) { const x = W * (0.12 + 0.76 * i / 14), y = H * 0.72 - Math.sin(PI * i / 14) * H * 0.46; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.beginPath(); g.moveTo(W * 0.1, H * 0.72); g.lineTo(W * 0.9, H * 0.72); g.stroke(); for (let i = 1; i < 14; i++) { const x = W * (0.12 + 0.76 * i / 14); g.beginPath(); g.moveTo(x, H * 0.72); g.lineTo(x, H * 0.72 - Math.sin(PI * i / 14) * H * 0.46); g.stroke(); } g.fillStyle = '#4a3d2c'; g.textAlign = 'center'; g.font = `700 ${H * 0.075}px Georgia, serif`; g.fillText('THE ARMORY, 1914', W / 2, H * 0.84); g.font = `italic 500 ${H * 0.055}px Georgia, serif`; g.fillText('three-hinged steel arches, 200 by 400 feet', W / 2, H * 0.92); } });
      // trophy case
      ik.box('wood', 3.0, 0, 0.12, 6.4, 2.2, 0.6, { color: '#4b3626', collide: true }); ik.box('glow', 3.1, 0.5, 0.58, 6.3, 2.1, 0.6, { color: glowC('#ffe9c0', 0.9), skip: 'tb' });
      for (let s = 0; s < 6; s++) { const x = 3.4 + s * 0.52; ik.cyl('chrome', x, 1.0 + (s % 2) * 0.55, 0.75, 0.05, 0.08, 0.06, { color: '#d9b24c', seg: 8 }); ik.cyl('chrome', x, 1.06 + (s % 2) * 0.55, 0.75, 0.09, 0.03, 0.22, { color: '#d9b24c', seg: 8 }); }
      ik.box('glass', 3.0, 0.45, 0.6, 6.4, 2.2, 0.95, {}); ik.solidBox(3.0, 0.1, 6.4, 0.95, 0, 2.2);
    } else {
      const zD = zf(dPav), frame = '#3d2c20';
      quadH('window', [-1.5, 0, zD + 0.7], [1.5, 0, zD + 0.7], [1.5, 2.9, zD + 0.7], [-1.5, 2.9, zD + 0.7], [0, 0, -1]);
      for (const s of [-1, 1]) ik.box('metal', s * 1.2 - 0.05, 0, zD - 0.03, s * 1.2 + 0.05, 2.75, zD + 0.3, { color: frame });
      ik.box('metal', -1.25, 2.6, zD - 0.03, 1.25, 2.75, zD + 0.3, { color: frame });
      ik.box('matte', -1.1, 0, zD - 1.1, 1.1, 0.012, zD - 0.02, { color: '#2a2b2e' });
      ik.solidBox(-1.8, zD + 0.6, 1.8, zD + 1.2, 0, 3);
      ik.exit(0, zD + 0.15, { door: 1, r: 1.2 });
      ik.text('GREGORY DRIVE', 0, 3.3, zD - 0.02, { w: 3.4, h: 0.4, ry: PI, bg: NAVY, size: 0.6, px: 96 });
      for (const x of [-7, 7]) ik.sofa(x, zD - 0.8, 2.0, PI, { color: '#27364f' });
      ik.plant(-10.6, zD - 0.9); ik.plant(10.6, zD - 0.9);
    }
    // upper lobby: benches at the rail
    for (const x of [-6, 6]) ik.sofa(x, zf(38.6), 2.2, face + PI, { y: UY, color: sg < 0 ? '#b5552a' : '#27364f' });
    ik.plant(-10.4, zf(39.8), { y: UY }); ik.plant(10.4, zf(39.8), { y: UY });
  }

  // ================================================================== the ends: ROTC (west), track and field (east)
  const END = {
    '-1': [['Army ROTC  Fighting Illini Battalion', 'army'], ['Naval ROTC  Wardroom', 'navy'], ['Air Force ROTC  Detachment 190', 'air'], ['Cadet Lounge', 'lounge']],
    '1': [['Officials and Timing', 'timing'], ['Fighting Illini Track and Field', 'coach'], ['Locker Room', 'lockers'], ['Weights', 'weights']],
  };
  for (const sx of [-1, 1]) {
    const X = (d) => sx * d, xr = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], faceIn = sx > 0 ? -PI / 2 : PI / 2;
    const zs = [Z0, (Z0 + CZ - 3) / 2, CZ - 3, CZ + 3, (Z1 + CZ + 3) / 2, Z1];
    const rooms = [[zs[0], zs[1]], [zs[1], zs[2]], [zs[3], zs[4]], [zs[4], zs[5]]];
    // the wall onto the floor, with a door per room and the passage to the end door
    wz('plaster', X(HX + 0.15), Z0, Z1, 0, UY, [...rooms.map(([a, b]) => ({ z: (a + b) / 2, w: 1.7, y1: 2.4 })), { z: CZ, w: 4.6, y1: 2.9 }]);
    // the outer wall and its door
    wz('plaster', X(XE + 0.15), 0.9, 2 * CZ - 0.9, 0, UY, [{ z: CZ, w: 2.3, y1: 2.8 }, ...rooms.flatMap(([a, b]) => [{ z: a + (b - a) * 0.3, w: 2.1, y0: 1.2, y1: 3.4 }, { z: a + (b - a) * 0.72, w: 2.1, y0: 1.2, y1: 3.4 }])]);
    wz('plaster', X(XE + 0.15), 0.9, 2 * CZ - 0.9, UY, RH);
    for (const z of [Z0, zs[1], zs[2], zs[3], zs[4], Z1]) { const [a, b] = xr(HX + 0.3, XE); wx('plaster', z, a, b, 0, UY); }
    // upper: the end balcony and its back wall (store rooms behind: locked)
    wz('plaster', X(XB + 0.15), zs[0] - (DB - HZ), zs[5] + (DB - HZ), UY, RH);
    { const [a, b] = xr(HX, XE); ik.floor('oak', a, Z0, b, Z1, UY, { thick: 0.3 }); ik.ceiling('ceiling', a, Z0, b, Z1, RH);
      rect(a, Z0, b, Z1, 0.014, '#ffffff', 'terrazzo2');
      const [fa, fb] = xr(HX - 0.1, HX + 0.02);
      ik.box(PAINT, fa, UY - 0.55, Z0, fb, UY + 0.12, Z1, { color: NAVY }); ik.box(PAINT, fa - 0.01, UY - 0.2, Z0, fb + 0.01, UY - 0.12, Z1, { color: ORANGE });
      ik.box('plaster', Math.min(fa, X(HX + 0.2)), RH - 0.5, Z0, Math.max(fb, X(HX + 0.2)), RH, Z1, { color: WALL });
      for (let z = Z0 + 61 / 13; z < Z1 - 1; z += 61 / 13) ik.box('plaster', fa - 0.05, UY, z - 0.14, fb + 0.1, RH - 0.5, z + 0.14, { color: WALL });
      rail(X(HX - 0.12), Z0, X(HX - 0.12), Z1, UY); }
    for (let k = 0; k < 6; k++) { const z = Z0 + 5 + k * 10.2; if (Math.abs(z - CZ) < 4) continue; ik.box('wood', X(XB) - 0.03, UY, z - 0.5, X(XB) + 0.03, UY + 2.2, z + 0.5, { color: '#5a4030' }); }
    // the end door
    { const xD = X(XE), frame = '#3d2c20';
      quadH('window', [xD + sx * 0.7, 0, CZ - 1.4], [xD + sx * 0.7, 0, CZ + 1.4], [xD + sx * 0.7, 3.0, CZ + 1.4], [xD + sx * 0.7, 3.0, CZ - 1.4], [-sx, 0, 0]);
      for (const s of [-1, 1]) ik.box('metal', Math.min(xD - sx * 0.03, xD + sx * 0.3), 0, CZ + s * 1.15 - 0.05, Math.max(xD - sx * 0.03, xD + sx * 0.3), 2.85, CZ + s * 1.15 + 0.05, { color: frame });
      ik.box('metal', Math.min(xD - sx * 0.03, xD + sx * 0.3), 2.7, CZ - 1.2, Math.max(xD - sx * 0.03, xD + sx * 0.3), 2.85, CZ + 1.2, { color: frame });
      ik.solidBox(Math.min(xD + sx * 0.6, xD + sx * 1.2), CZ - 1.8, Math.max(xD + sx * 0.6, xD + sx * 1.2), CZ + 1.8, 0, 3);
      ik.exit(xD + sx * 0.15, CZ, { door: sx > 0 ? 2 : 3, r: 1.15 });
      ik.text(sx > 0 ? 'TRACK AND FIELD' : 'RESERVE OFFICERS\' TRAINING CORPS', X(HX - 0.02), 3.26, CZ, { w: 6.4, h: 0.46, ry: faceIn, bg: sx < 0 ? '#3d4a2e' : NAVY, size: 0.6, px: 96 });
    }
    // the passage from the end door: a board on one wall, a bench and posters on the other
    { const xm = X((HX + XE) / 2 + 0.4), zn = CZ - 2.84, zs2 = CZ + 2.84;
      if (sx > 0) {
        ik.text('', xm, 1.95, zn, { w: 5.2, h: 2.2, bg: '#0f1b33', lines: [''], draw: (g, W, H) => {
          g.fillStyle = ORANGE; g.fillRect(0, 0, W, H * 0.16); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `800 ${H * 0.1}px system-ui, sans-serif`; g.fillText('ARMORY FACILITY RECORDS', W / 2, H * 0.085);
          [['60 m', '6.52'], ['200 m', '20.57'], ['Mile', '3:57.2'], ['Long jump', '8.05 m'], ['Pole vault', '5.72 m'], ['Shot put', '20.41 m']].forEach(([e, m], i) => { const y = H * (0.27 + i * 0.125); g.font = `600 ${H * 0.085}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillStyle = '#c9d6ee'; g.fillText(e, W * 0.07, y); g.textAlign = 'right'; g.fillStyle = '#ffd24a'; g.fillText(m, W * 0.93, y); });
        } });
        for (let s = 0; s < 3; s++) ik.poster(xm - 2.4 + s * 2.4, 2.0, zs2, 1.3, 1.7, PI, { title: ['ILLINI RELAYS', 'BIG TEN INDOOR', 'ORANGE AND BLUE'][s], sub: ['every February', 'on this track', 'open meet'][s], colors: s % 2 ? [ORANGE, NAVY, '#ffffff'] : [NAVY, ORANGE, '#f4ead8'] });
      } else {
        ik.text('', xm, 1.95, zn, { w: 5.2, h: 2.2, bg: '#2f3a24', lines: [''], draw: (g, W, H) => {
          g.strokeStyle = '#d9b24c'; g.lineWidth = H * 0.02; g.strokeRect(W * 0.02, H * 0.05, W * 0.96, H * 0.9); g.fillStyle = '#f0e6c8'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = `800 ${H * 0.12}px Georgia, serif`; g.fillText('RESERVE OFFICERS\' TRAINING CORPS', W / 2, H * 0.22);
          g.font = `600 ${H * 0.085}px Georgia, serif`; g.fillText('University of Illinois Urbana-Champaign', W / 2, H * 0.4);
          g.fillStyle = '#d9b24c'; g.fillText('ARMY   ·   NAVY AND MARINE CORPS   ·   AIR FORCE', W / 2, H * 0.58);
          g.fillStyle = '#f0e6c8'; g.font = `italic 500 ${H * 0.075}px Georgia, serif`; g.fillText('Drilling on this floor since 1914', W / 2, H * 0.78);
        } });
        for (let s = 0; s < 3; s++) { const x = xm - 2.2 + s * 2.2; ik.tube('metal', [x, 0, zs2 - 0.25], [x, 2.7, zs2 - 0.25], 0.025, 6, { color: '#c9a84a' }); ik.box('fabric', x, 1.5, zs2 - 0.27, x + 1.2, 2.6, zs2 - 0.23, { color: ['#4e5838', '#1c2f52', '#2c4f7c'][s] }); ik.cyl('metal', x, 0, zs2 - 0.25, 0.16, 0.2, 0.06, { color: '#3a3a3a' }); }
      }
      ik.sofa(xm, sx > 0 ? zs2 - 0.5 : zn + 0.5, 2.4, sx > 0 ? PI : 0, { color: sx > 0 ? '#27364f' : '#4e5838' }); }
    rooms.forEach(([a, b], i) => {
      const [label, kind] = END[sx][i], cz = (a + b) / 2, cx = X((HX + XE) / 2);
      ik.text(label, X(HX - 0.02), 2.75, cz, { w: Math.min(4.6, 0.4 + label.length * 0.13), h: 0.34, ry: faceIn, bg: sx < 0 ? '#3d4a2e' : NAVY, size: 0.56, px: 96 });
      const back = X(XE - 0.6), front = X(HX + 1.6);
      if (kind === 'army' || kind === 'navy' || kind === 'air') {
        const c = { army: '#4e5838', navy: '#1c2f52', air: '#2c4f7c' }[kind];
        for (let s = 0; s < 3; s++) ik.desk(X(HX + 3.2 + s * 2.8), a + 2.2, 0, { topColor: '#b99a6b' });
        ik.box('fabric', back - 0.02, 1.2, cz - 1.6, back + 0.02, 3.2, cz + 1.6, { color: c }); ik.box(PAINT, back - 0.03, 2.0, cz - 0.9, back + 0.03, 2.4, cz + 0.9, { color: '#d9b24c' });
        ik.tube('metal', [back - sx * 0.3, 0, b - 1.2], [back - sx * 0.3, 2.6, b - 1.2], 0.025, 6, { color: '#c9a84a' }); ik.box('fabric', back - sx * 0.3 - 0.01, 1.5, b - 1.2, back - sx * 0.3 + 0.01, 2.5, b - 0.2, { color: kind === 'army' ? '#b22234' : c });
        const who = { army: ['Major Okafor', ['Land navigation lab is on the South Quad at dawn. Bring a compass, a protractor and a better attitude than last week.', 'This building was the largest unobstructed interior in the world when it opened. We still use every meter of it.']], navy: ['Lieutenant Park', ['The Navy has an office four hundred miles from the nearest ocean. We are aware. We have a very nice boat picture.', 'Drill is on the west end of the floor. Stay out of the formation unless you plan to march with it.']], air: ['Captain Lindqvist', ['Detachment 190. Aim high. Also, please stop asking if we fly the planes over the football games.', 'If you ever find a ladder behind a banner upstairs: you did not hear about it from me.']] }[kind];
        ik.npc(X(HX + 3.2), a + 1.75, { ry: 0, pose: 'type', name: who[0], seed: 500 + i, say: who[1] });
        ik.shelf(front + sx * 1.0, b - 0.5, 2.4, PI, { kind: 'books' });
        ik.table(cx, cz + 1.6, 3.4, 1.3, { topColor: '#8a6a45' }); for (const q of [-1.1, 0, 1.1]) { ik.chair(cx + q, cz + 0.7, 0, { color: c }); ik.chair(cx + q, cz + 2.5, PI, { color: c }); }
        ik.text('', cx, 0.745, cz + 1.6, { w: 2.2, h: 1.0, bg: '#d9cfae', lines: [''], draw: (g, W, H) => { g.strokeStyle = '#7a8a5a'; g.lineWidth = 2; for (let q = 0; q < 7; q++) { g.beginPath(); g.ellipse(W * 0.4, H * 0.5, W * (0.06 + q * 0.05), H * (0.08 + q * 0.07), 0.3, 0, PI * 2); g.stroke(); } g.strokeStyle = '#2a4a86'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, H * 0.8); g.bezierCurveTo(W * 0.3, H * 0.6, W * 0.6, H * 0.95, W, H * 0.3); g.stroke(); g.fillStyle = '#c62828'; g.font = `800 ${H * 0.12}px system-ui`; g.fillText('X  OBJ ILLINI', W * 0.62, H * 0.22); } }).rotation.set(-PI / 2, 0, 0);
      } else if (kind === 'lounge') {
        ik.sofa(cx, b - 0.8, 2.4, PI, { color: '#4e5838' }); ik.sofa(back - sx * 0.2, cz, 2.2, faceIn, { color: '#27364f' });
        ik.table(cx, cz - 1, 1.6, 0.9, { topColor: '#8a6a45' }); ik.fridge(front, a + 0.6, 0.8, 0);
        ik.npc(cx - 0.4, b - 0.75, { ry: PI, pose: 'sit', seed: 520, y: -0.05 }); ik.npc(cx + 1.6, cz - 1, { ry: -PI / 2, name: 'Cadet Nguyen', seed: 521, say: ['Uniform inspection tomorrow. I have ironed this shirt four times and it still has opinions.', 'Fall in at the back of the formation and keep step for twelve seconds. The sergeant makes anyone who manages it an honorary cadet.'] });
      } else if (kind === 'timing') {
        for (let s = 0; s < 3; s++) ik.desk(X(HX + 3.2 + s * 2.8), a + 2.2, 0, { monitors: 2, screen: 'terminal' });
        ik.npc(X(HX + 3.2 + 2.8), a + 1.75, { ry: 0, pose: 'type', name: 'Meet Official', seed: 530, say: ['Photo finish says you leaned. Photo finish also says your shoelace was untied. Photo finish sees everything.', 'A 200 on a flat track is slower than outdoors: the bends are tight. Stay on the line in lane one.'] });
        ik.whiteboard(back, 1.7, cz + 1, 3.6, 1.3, faceIn, { lines: ['60 m heats 6:10', '200 m sections 6:40', 'long jump flight 2: 7:05', 'DO NOT touch the photo-finish cable'] });
        ik.table(cx, cz + 2.2, 3.4, 1.3, { topColor: '#8a6a45' }); for (const q of [-1.1, 0, 1.1]) { ik.chair(cx + q, cz + 1.3, 0); ik.chair(cx + q, cz + 3.1, PI); }
        for (let q = 0; q < 4; q++) { ik.cyl('plastic', front + sx * 0.4, 0, b - 1 - q * 0.6, 0.14, 0.2, 0.5, { color: ORANGE, seg: 10 }); }
        ik.tube('metal', [cx - sx * 3, 0, b - 0.8], [cx - sx * 3, 1.5, b - 0.8], 0.03, 6, { color: '#333' }); ik.boxC('plastic', cx - sx * 3, 1.5, b - 0.8, 0.3, 0.22, 0.4, { color: '#1b1c1f' });   // the photo-finish camera on its stand
      } else if (kind === 'coach') {
        ik.desk(cx, a + 2.4, 0, {}); ik.sofa(cx, b - 0.8, 2.4, PI, { color: ORANGE });
        for (let s = 0; s < 4; s++) ik.poster(back, 2.0, a + 2 + s * 2.6, 1.2, 1.6, faceIn, { title: ['BIG TEN', 'ILLINI', 'RELAYS', 'ARMORY'][s], sub: ['indoor championships', 'track and field', 'at the Armory', 'since 1914'][s], colors: s % 2 ? [NAVY, ORANGE, '#f4ead8'] : [ORANGE, NAVY, '#ffffff'] });
        ik.npc(cx + sx * 2.2, cz, { ry: faceIn, name: 'Coach Whitfield', seed: 540, say: ['Run the bend tall, lean from the ankles, and do not drift out to lane three. Lane one, all the way round.', 'Gold on the 200 is under thirty-one seconds here. The pacer runs thirty-one and a half, every time, like a metronome.', 'Long jump is rhythm. Fast on the runway, hit E right on the white board, and never past the red.'] });
      } else if (kind === 'lockers') {
        for (let s = 0; s < 9; s++) for (const zz of [a + 0.5, b - 0.5]) ik.box('metal', X(HX + 1.6 + s * 1.0) - 0.45, 0, zz - 0.28, X(HX + 1.6 + s * 1.0) + 0.45, 1.9, zz + 0.28, { color: s % 2 ? '#2a4a86' : '#27406f', collide: true });
        ik.box('wood', X(HX + 2.5), 0.4, cz - 0.2, X(XE - 2.5), 0.46, cz + 0.2, { color: '#c9a878' }); ik.solidBox(Math.min(X(HX + 2.5), X(XE - 2.5)), cz - 0.2, Math.max(X(HX + 2.5), X(XE - 2.5)), cz + 0.2, 0, 0.5);
        ik.npc(cx, cz + 0.9, { ry: PI, seed: 550, name: 'Sprinter', say: ['Sixty meters is over before you have finished being nervous. Just react to the word GO.', 'I false-started once in 2023 and my relay team still brings it up at dinner.'] });
      } else if (kind === 'weights') {
        rect(Math.min(front, back), a + 0.4, Math.max(front, back), b - 0.4, 0.05, '#222428', 'fabric');
        for (let s = 0; s < 3; s++) { const x = X(HX + 3 + s * 3), z = cz; ik.box('metal', x - 0.6, 0, z - 0.7, x + 0.6, 0.12, z + 0.7, { color: '#2a2c30' }); for (const q of [-1, 1]) ik.tube('metal', [x + q * 0.55, 0, z - 0.5], [x + q * 0.55, 2.2, z - 0.5], 0.035, 6, { color: ORANGE }); ik.tube('chrome', [x - 1.0, 1.35, z - 0.42], [x + 1.0, 1.35, z - 0.42], 0.016, 6); for (const q of [-1, 1]) ik.geo('matte', new THREE.CylinderGeometry(0.22, 0.22, 0.1, 14), x + q * 0.85, 1.35, z - 0.42, { rz: PI / 2, color: '#1c1c1f' }); ik.solidBox(x - 0.65, z - 0.75, x + 0.65, z + 0.2, 0, 2.2); }
        ik.npc(X(HX + 6), cz + 1.2, { ry: PI, seed: 560, look: ATH(5) }); tag({ anim: 'curl' });
      }
    });
  }
  // banners on the west balcony wall (one of them hides the way up), flags over the floor
  const BX = -XB + 0.03;
  for (const [z, title, bg, fg] of [[CZ - 9, 'NAVAL ROTC', '#1c2f52', '#d9b24c'], [CZ, 'FIGHTING ILLINI BATTALION', '#4e5838', '#f0e6c8'], [CZ + 9, 'AFROTC DET 190', '#2c4f7c', '#ffffff']]) {
    ik.text('', BX, UY + 1.85, z, { w: 3.4, h: 2.9, ry: PI / 2, bg, lines: [''], draw: (g, W, H) => { g.strokeStyle = fg; g.lineWidth = W * 0.02; g.strokeRect(W * 0.05, H * 0.04, W * 0.9, H * 0.92); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${H * 0.1}px Georgia, serif`; const ws = title.split(' '); const half = Math.ceil(ws.length / 2); g.fillText(ws.slice(0, half).join(' '), W / 2, H * 0.2); if (ws.length > 1) g.fillText(ws.slice(half).join(' '), W / 2, H * 0.32); g.beginPath(); g.arc(W / 2, H * 0.62, H * 0.17, 0, PI * 2); g.lineWidth = W * 0.025; g.stroke(); g.font = `800 ${H * 0.16}px Georgia, serif`; g.fillText('I', W / 2, H * 0.63); } });
    ik.tube('metal', [BX + 0.03, UY + 3.36, z - 1.8], [BX + 0.03, UY + 3.36, z + 1.8], 0.025, 6, { color: '#c9a84a' });
  }
  for (let k = -2; k <= 2; k++) { const x = k * 2 * bayW; ik.box('glow', x - 0.02, 12.2, CZ - 1.5, x + 0.02, 15.6, CZ + 1.5, { color: glowC(k % 2 ? ORANGE : '#1d3f7a', 0.8) }); ik.box('glow', x - 0.03, 13.5, CZ - 0.5, x + 0.03, 14.3, CZ + 0.5, { color: glowC(k % 2 ? '#1d3f7a' : ORANGE, 0.8) }); ik.tube('metal', [x, 15.6, CZ - 1.6], [x, 15.6, CZ + 1.6], 0.03, 5); for (const s of [-1.5, 1.5]) ik.tube('metal', [x, 15.6, CZ + s], [x, 21, CZ + s], 0.008, 4, { color: '#555' }); }

  // ================================================================== the catwalk in the trusses
  { const x0 = -52, x1 = 52, z0 = CZ - 0.9, z1 = CZ + 0.9;
    ik.floor({ rough: 0.6, metal: 0.5 }, x0, z0, x1, z1, CAT, { thick: 0.08, color: '#70777d', ceilBelow: false });
    for (const z of [z0 + 0.04, z1 - 0.04]) rail(x0, z, x1, z, CAT, { color: '#c9862a', h: 1.1 });
    rail(x0 + 0.04, z0, x0 + 0.04, z1, CAT, { color: '#c9862a', h: 1.1 }); rail(x1 - 0.04, z0, x1 - 0.04, z1, CAT, { color: '#c9862a', h: 1.1 });
    for (const x of ARCHX) for (const z of [z0, z1]) ik.tube('metal', [x, CAT, z], [x, CROWN - 1.4, z], 0.02, 4, { color: '#8a8f94' });
    // the ladder cage at the west end, the footlocker at the east
    for (const z of [CZ - 0.25, CZ + 0.25]) ik.tube('metal', [x0 + 0.5, CAT - 3, z], [x0 + 0.5, CAT + 1.3, z], 0.025, 5, { color: '#c9862a' });
    for (let r = 0; r < 12; r++) ik.tube('metal', [x0 + 0.5, CAT - 2.8 + r * 0.33, CZ - 0.25], [x0 + 0.5, CAT - 2.8 + r * 0.33, CZ + 0.25], 0.015, 4, { color: '#c9862a' });
    ik.box('metal', x1 - 1.5, CAT, CZ - 0.4, x1 - 0.6, CAT + 0.45, CZ + 0.4, { color: '#4e5838', collide: [CAT, CAT + 0.45] }); ik.box(PAINT, x1 - 1.52, CAT + 0.3, CZ - 0.1, x1 - 1.5, CAT + 0.4, CZ + 0.1, { color: '#d9b24c' });
    ik.text('', x1 - 1.05, CAT + 0.456, CZ, { w: 0.7, h: 0.5, bg: '#4e5838', fg: '#e8dfb8', lines: ['U OF I', '1914'], size: 0.34 }).rotation.set(-PI / 2, 0, PI / 2);
    ik.text('MIND THE RIVETS', 0, CAT + 1.9, CZ + 0.86, { w: 2.2, h: 0.3, ry: PI, bg: '#c9862a', fg: '#1b1b1b', size: 0.6, px: 96 });
  }

  // ================================================================== signs and the scoreboard
  const B = { g: null, W: 0, H: 0, mesh: null };
  const fmt = (v, d = 2) => (typeof v === 'number' ? v.toFixed(d) : '--');
  const drawBoard = () => {
    const { g, W, H } = B; if (!g) return;
    g.fillStyle = '#0a1326'; g.fillRect(0, 0, W, H); g.fillStyle = ORANGE; g.fillRect(0, 0, W, H * 0.2);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${H * 0.12}px system-ui, sans-serif`; g.fillText('ARMORY TRACK   YOUR BESTS', W / 2, H * 0.105);
    const F = ctx.interiors ? ctx.interiors.flags : flags;
    [['200 m', F['armory.lap'], 's', 2], ['60 m', F['armory.dash'], 's', 2], ['LONG JUMP', F['armory.jump'], 'm', 2]].forEach(([n, v, u, d], i) => {
      const y = H * (0.36 + i * 0.22); g.font = `700 ${H * 0.13}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillStyle = '#9fb4d8'; g.fillText(n, W * 0.06, y);
      g.textAlign = 'right'; g.fillStyle = typeof v === 'number' ? '#ffd24a' : '#51607c'; g.font = `800 ${H * 0.16}px ui-monospace, Menlo, monospace`; g.fillText(fmt(v, d) + ' ' + u, W * 0.95, y);
    });
    if (B.mesh) B.mesh.material.map.needsUpdate = true;
  };
  B.mesh = ik.text('', HX - 0.5, RH + 3.3, CZ, { w: 10, h: 3.8, ry: -PI / 2, bg: '#0a1326', glow: 1.25, lines: [''], px: 256, draw: (g, W, H) => { B.g = g; B.W = W; B.H = H; drawBoard(); } });
  ik.box(PAINT, HX - 0.47, RH + 1.25, CZ - 5.2, HX - 0.3, RH + 5.35, CZ + 5.2, { color: '#15181d' });
  ik.text('', 0, 6.2, Z1 - 0.25, { w: 15, h: 1.9, ry: PI, bg: NAVY, lines: [''], px: 160, draw: (g, W, H) => { g.fillStyle = ORANGE; g.fillRect(0, H * 0.86, W, H * 0.14); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${H * 0.42}px system-ui, sans-serif`; g.fillText('FIGHTING ILLINI TRACK AND FIELD', W / 2, H * 0.34); g.font = `600 ${H * 0.2}px system-ui, sans-serif`; g.fillStyle = '#c9d6ee'; g.fillText('THE ARMORY  ·  200 m  ·  SIX LANES  ·  SINCE 1914', W / 2, H * 0.68); } });
  ik.text('START / FINISH', X_START, 0.05, CZ - RO - 0.7, { w: 3.2, h: 0.5, bg: null, fg: '#ffffff', size: 0.8, px: 128 }).rotation.set(-PI / 2, 0, 0);
  ik.text('60 m', DX0 - 1.6, 0.05, CZ, { w: 2.4, h: 1.0, bg: null, fg: '#ffffff', size: 0.8 }).rotation.set(-PI / 2, 0, -PI / 2);

  // ================================================================== people
  // the pacer, three sprinters, joggers, the cadets and their sergeant, a coach with a stopwatch, the crowd
  const [psx, psz] = [X_START + 1.2, CZ - RO - 1.0];
  ik.npc(psx, psz, { ry: PI, name: 'the Pacer', seed: 61, look: ATH(0), say: ['I run thirty-one and a half for the 200. Every lap. Step up to the line and press E if you think you can beat that.', 'Stay in your lane on the bends: cut the infield and the lap does not count.'] }); tag({ tag: 'pacer' });
  const RIV = [[2, 6.7, 'Dee'], [4, 7.0, 'Marcus'], [5, 7.2, 'Flash']];
  const laneZ = (k) => CZ - 4 * DLW + (k + 0.5) * DLW;
  RIV.forEach(([lane, v], i) => { ik.npc(DX0 - 0.5, laneZ(lane), { ry: PI / 2, seed: 71 + i * 5, look: ATH(i + 1) }); tag({ tag: 'riv', lane, v, i }); });
  for (let i = 0; i < 3; i++) { ik.npc(0, 0, { seed: 81 + i * 3, look: ATH(i + 4) }); tag({ tag: 'jog', u: i * 71 + 30, v: 3.6 + i * 0.7, r: R0 + (4.5 + (i % 2)) * LW }); }
  const FX = -54, FCOL = [-1.3, 0, 1.3], FRANK = [-2.1, -0.7, 0.7, 2.1];
  { let n = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { if (r === 0 && c === 2) continue; ik.npc(FX + FCOL[c], 24 + FRANK[r], { seed: 101 + n * 7, look: ATH(3) }); tag({ tag: 'cadet', ox: FCOL[c], oz: FRANK[r] }); n++; } }
  ik.npc(-49.6, CZ, { ry: -PI / 2, name: 'Drill Sergeant', seed: 99 }); tag({ tag: 'sgt' });
  ik.npc(X_START + 3.4, CZ - RO - 1.6, { ry: PI * 0.9, name: 'Timekeeper', seed: 131, say: ['Two hundred meters, counter-clockwise, like every track on earth. White line to white line.', 'Bronze is forty-two, silver thirty-five, gold thirty-one. The building has seen faster, but not from someone in jeans.'] });
  ik.npc(JX - 1.5, JZ - 2.4, { ry: 0, name: 'Jumps Coach', seed: 141, say: ['Start at the far end of the runway, sprint, and press E as close to the white board as you dare. Past the red plasticine is a foul.', 'Six meters gets you a nod. Seven gets you a scholarship conversation.'] });
  for (const [x, row] of [[-40, 1], [-33, 2], [-27.5, 0], [-20, 3], [19, 2], [24, 1], [31, 3], [38.5, 0], [43, 2]]) { ik.npc(x, BLZ + row * ROW + 0.3, { y: 0.4 * (row + 1) - 0.45, ry: PI, pose: 'sit', seed: 201 + Math.round(x) }); tag({ tag: 'fan' }); }

  // ================================================================== things to do
  const I = () => ctx.interiors;
  const local = (g, it) => { _v.copy(g.player.pos); it.root.worldToLocal(_v); return _v; };
  const _v = new THREE.Vector3();
  const put = (g, x, z, y, ry) => {
    const it = I().inside && I().inside.it; if (!it) return;
    const [wx_, wz_] = it.T([x, z]), P = g.player;
    P.pos.set(wx_, y, wz_); P.vy = 0; P.speed = 0; it.coll.cur = y;
    if (ry !== undefined) { const f = Math.atan2(Math.sin(it.ry + ry), -Math.cos(it.ry + ry)); P.facing = f; g.rig.yaw = f; }
  };
  const award = (g, n, why, key) => { if (key) { if (I().flags[key]) return false; I().setFlag(key, true); } try { g.fun.award(n, why); } catch { /* no points system */ } return true; };
  const best = (key, v, lower) => { const old = I().flags[key]; if (typeof old !== 'number' || (lower ? v < old : v > old)) { I().setFlag(key, Math.round(v * 100) / 100); drawBoard(); return true; } return false; };
  const S = { mode: null, t: 0, cd: 0 };                 // one event at a time: 'lap' | 'dash' | 'jump' | 'fallin'
  const lap = { prog: 0, lastU: 0, off: 0, pu: 0, pt: 0 };
  const dash = { t: 0, done: false, reset: 0 };
  const jump = { v0: 0, x0: 0, air: 0, foul: false };
  const vault = { good: false, top: 0 };
  const VBX = -12, VZ = CZ + 11;
  const form = { z: 24, dir: 1, halt: 0, react: 0, cool: 0, in: 0, el: 0 };
  const busy = (g) => { if (S.mode) { g.hud.toast('Armory', 'Finish what you started first.', 1800); return true; } return false; };
  const endEvent = () => { S.mode = null; S.cd = 0; hud(null); };
  if (ctx.interiors) ctx.interiors.on('exit', () => { endEvent(); dash.reset = 0.01; });

  ik.spot('armory-lap', X_START, CZ - R0 - 2.2, 'Run a timed 200 m lap', (g) => {
    if (busy(g)) return;
    put(g, X_START + 0.5, CZ - R0 - 1.6, 0, -PI / 2); g.player.stun = 3.3;
    S.mode = 'lap'; S.cd = 3.3; S.t = 0; lap.prog = 0; lap.off = 0; lap.pu = 0; lap.pt = 0; lap.lastU = trackU(X_START + 0.5, CZ - R0 - 1.6)[0];
  }, { r: 2.6 });
  ik.spot('armory-dash', DX0 - 1.2, laneZ(3), 'Race the 60 m dash', (g) => {
    if (busy(g)) return;
    put(g, DX0 - 0.5, laneZ(3), 0, PI / 2); g.player.stun = 3.3;
    S.mode = 'dash'; S.cd = 3.3; S.t = 0; dash.t = 0; dash.done = false; dash.reset = 0;
  }, { r: 2.4 });
  ik.spot('armory-jump', JX - 1.7, JZ, 'Jump!', (g) => {
    const P = g.player, p = local(g, I().inside.it);
    if (S.mode === 'jump') return;
    if (S.mode) { busy(g); return; }
    if (P.speed < 4.2 || S.vx < 2) { g.hud.toast('Long jump', 'You need a run-up. Go back to the far end of the blue runway, sprint, and press E at the white board.', 4200); return; }
    jump.v0 = P.speed; jump.x0 = p.x; jump.foul = p.x > JX + 0.02; jump.air = 0;
    P.vy = 2.6 + 0.42 * P.speed; P.onGround = false; S.mode = 'jump'; S.t = 0; snd(g, 'whoosh');
  }, { r: 2.5 });
  ik.spot('armory-vault', VBX + 1.7, VZ, 'Plant the pole!', (g) => {
    const P = g.player;
    if (S.mode === 'vault') return;
    if (S.mode) { busy(g); return; }
    if (P.speed < 4.2 || S.vx > -2) { g.hud.toast('Pole vault', 'Sprint down the blue runway toward the mat (from the east end) and press E as you reach the box.', 4200); return; }
    vault.good = P.speed >= 6.2; vault.top = 0;
    P.vy = vault.good ? 11.4 : 7.4; P.onGround = false; S.mode = 'vault'; S.t = 0; snd(g, 'whoosh');
  }, { r: 2.3 });
  ik.spot('armory-fallin', -49.6, CZ + 1.3, 'Fall in with the cadets', (g) => {
    if (busy(g)) return;
    S.mode = 'fallin'; S.t = 0; form.in = 0; form.el = 0; form.react = 0;
    g.hud.toast('Drill Sergeant', 'There is a gap at the back of my formation. Get in the orange ring and STAY in step. Twelve seconds.', 4600);
  }, { r: 1.9 });
  ik.spot('armory-view', 0, Z0 - 0.9, 'Lean on the balcony rail', (g) => {
    const first = award(g, 10, 'The Armory balcony', 'armory.view');
    g.hud.toast('The balcony', 'A hundred and twenty meters of floor under one roof, no columns anywhere: when it opened in 1914 this was the largest unobstructed room in the world.' + (first ? '' : ' Somebody down there just false-started.'), 5600);
  }, { y: UY, r: 2.2 });
  ik.spot('armory-banner', -XB + 0.9, CZ, 'Look behind the banner', (g) => {
    put(g, -50.6, CZ, CAT, PI / 2);
    const first = award(g, 20, 'Into the Armory roof', 'armory.roof');
    g.hud.toast('The roof trusses', (first ? 'Behind the banner: a narrow steel door, and behind that a ladder. Ninety-six rungs later ' : 'Ninety-six rungs again. ') + 'you are on the maintenance catwalk, 23 m above lane one. Do not look down. (Look down.)', 5600);
  }, { y: UY, r: 1.5 });
  ik.spot('armory-down', -51.2, CZ, 'Climb back down the ladder', (g) => { put(g, -XB + 1.3, CZ, UY, PI / 2); g.hud.toast('Armory', 'Back behind the banner. Nobody saw anything.', 2600); }, { y: CAT, r: 1.3 });
  ik.spot('armory-locker', 50.2, CZ, 'Open the old footlocker', (g) => {
    const first = award(g, 15, 'The 1914 footlocker', 'armory.locker');
    g.hud.toast('Footlocker, U of I, 1914', first ? 'A brass uniform button, a dance card from the Military Ball (every line filled in), and a note: "If you are reading this you climbed the ladder too. Good."' : 'The button, the dance card, the note. You leave them for the next climber.', 6000);
  }, { y: CAT, r: 1.5 });
  ik.spot('armory-rivets', 0, CZ, 'Look down at the track', (g) => g.hud.toast('From the trusses', 'The oval looks like a paperclip from up here. The cadets look like a very tidy chessboard. One of the joggers has no idea their shoelace is untied.', 5000), { y: CAT, r: 1.4 });
  if (stageSpot.x) ik.spot('armory-stage', stageSpot.x, stageSpot.z, 'Take the stage', (g) => {
    const L = ['"To be, or not to be..." Somebody in the third row coughs. You press on.', 'You improvise a one-person show about missing the 22 Illini bus. Two audience members nod in deep recognition.', 'You bow. The stage manager whispers that the show does not start until eight.', 'Tonight only: a dramatic reading of the CS 225 syllabus. It gets a standing ovation, mostly from people leaving.'];
    form.stage = ((form.stage ?? -1) + 1) % L.length;
    const first = award(g, 8, 'Armory Free Theatre debut', 'armory.stage');
    g.hud.toast('Armory Free Theatre', L[form.stage] + (first ? ' Your debut.' : ''), 5200);
  }, { y: 0.4, r: 2.2 });

  const wave = { t: -1 };
  for (const x of [-30, 30]) ik.spot('armory-wave', x, BLZ + 3 * ROW + 0.4, 'Start the wave', (g) => {
    if (wave.t >= 0) return;
    wave.t = 0; const first = award(g, 5, 'Started the wave at the Armory', 'armory.wave');
    g.hud.toast('The bleachers', 'You throw your arms up. One by one, all nine spectators follow it down the stands.' + (first ? ' It is not Memorial Stadium, but it is a wave.' : ''), 4200);
  }, { y: 1.6, r: 2.4 });
  // the ring that marks the gap in the formation
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(ORANGE).multiplyScalar(2.2), side: THREE.DoubleSide }));
  ring.rotation.x = -PI / 2; ring.visible = false; ring.name = 'armory-ring'; ik.root.add(ring);
  const SGT = ['EYES FRONT! Is that a CIVILIAN in my formation?', 'Formation, HALT. We appear to have picked up a tourist.', 'You there! Fall in or fall out, but you do not stroll THROUGH.', 'Cadets, this is what "out of step" looks like. Take a good look.'];
  const OURS = ['Cadet! Eyes front. Good to see you near the ranks again.', 'Honorary cadet on deck. Straighten that back.', 'Back for more drill, cadet? The marked place in the ranks is yours.'];   // (once you are one of them)
  let sgtN = 0;
  const runPose = (p, v, dt, t) => { p.rp = (p.rp || 0) + dt * v / 2.2 * PI * 2; p.ch.pose(p.rp, p.ch.isAvatar ? Math.min(2.4, v / 3) : 1.0 + Math.min(0.8, v / 4), t); };
  const rivX = (v, t) => (t < 1.5 ? 0.5 * (v / 1.5) * t * t : v * (t - 0.75));

  ik.onUpdate((dt, t, g, it) => {
    const P = g.player, p = local(g, it), px = p.x, pz = p.z, py = p.y;
    // ---------------- countdowns
    if (S.cd > 0) {
      S.cd -= dt;
      const n = Math.ceil(S.cd - 0.3);
      hud(S.mode === 'dash' ? (n >= 3 ? 'On your marks' : n === 2 ? 'Set' : n === 1 ? 'Set...' : 'GO!') : (n >= 1 ? String(n) : 'GO!'));
      if (n !== S.n) { S.n = n; snd(g, 'blip', n >= 1 ? 660 : 1320, n >= 1 ? 0.12 : 0.4, 'square', 0.07); }
      if (S.cd <= 0) { S.t = 0; P.stun = 0; }
    } else if (S.mode === 'lap') {
      S.t += dt;
      const [u, d] = trackU(px, pz);
      if (d < R0 - 1.3 || d > RO + 1.6) { lap.off += dt; } else {
        lap.off = 0; let du = u - lap.lastU; if (du > LTOT / 2) du -= LTOT; if (du < -LTOT / 2) du += LTOT;
        if (Math.abs(du) < 12) lap.prog += du; lap.lastU = u;
      }
      lap.pt += dt; lap.pu = Math.min(LTOT + 14, lap.pt < 1.6 ? 0.5 * (6.55 / 1.6) * lap.pt * lap.pt : 6.55 * (lap.pt - 0.8));
      const gap = lap.prog - Math.min(lap.pu, LTOT);
      hud(`200 m   ${S.t.toFixed(1)} s   ${Math.max(0, Math.min(200, Math.round(lap.prog / LTOT * 200)))} m\n${gap >= 0 ? 'ahead of' : 'behind'} the pacer by ${Math.abs(gap).toFixed(0)} m`);
      if (lap.off > 1.2) { endEvent(); g.hud.toast('Lap void', 'You left the track. Six lanes of blue, all the way round: no cutting the infield.', 3600); }
      else if (lap.prog < -6) { endEvent(); g.hud.toast('Wrong way', 'Counter-clockwise: west along the north straight first. Every track on earth, same direction.', 3600); }
      else if (S.t > 150) { endEvent(); g.hud.toast('Lap abandoned', 'The timekeeper has gone for coffee. Press E at the white line to try again.', 3200); }
      else if (lap.prog >= LTOT) {
        const T = S.t, medal = T < 31 ? 'GOLD' : T < 35 ? 'SILVER' : T < 42 ? 'BRONZE' : null, pT = LTOT / 6.55 + 0.8, rec = best('armory.lap', T, true);
        endEvent(); if (medal) snd(g, 'success');
        if (!award(g, 10, 'First timed lap at the Armory', 'armory.lapDone')) { try { g.fun.award(2, '200 m lap', { quiet: true }); } catch { /* */ } }
        if (medal === 'GOLD') award(g, 15, 'Gold on the Armory 200', 'armory.lapGold');
        g.hud.toast(`200 m: ${T.toFixed(2)} s${medal ? '  ' + medal : ''}`, (T < pT ? `You beat the pacer by ${(pT - T).toFixed(2)} s. ` : `The pacer had you by ${(T - pT).toFixed(2)} s. `) + (rec ? 'A new personal best: it is on the board.' : `Your best is ${fmt(I().flags['armory.lap'])} s.`) + (medal ? '' : ' Bronze is 42 s: sprint the whole way.'), 6000);
      }
    } else if (S.mode === 'dash') {
      S.t += dt; dash.t = S.t;
      hud(`60 m   ${S.t.toFixed(2)} s`);
      if (Math.abs(pz - CZ) > 4 * DLW + 2.5 || S.t > 30) { endEvent(); dash.reset = 2; g.hud.toast('60 m', 'You left the straight. The others finished without you.', 3000); }
      else if (px >= DX1) {
        const T = S.t, times = RIV.map(([, v, n]) => [60 / v + 0.75, n]), place = 1 + times.filter(([q]) => q < T).length, rec = best('armory.dash', T, true);
        endEvent(); dash.reset = 5; if (place === 1) snd(g, 'success');
        if (!award(g, 8, 'First 60 m dash', 'armory.dashDone')) { try { g.fun.award(place === 1 ? 3 : 1, '60 m dash', { quiet: true }); } catch { /* */ } }
        if (place === 1) award(g, 15, 'Won the Armory 60', 'armory.dashWin');
        g.hud.toast(`60 m: ${T.toFixed(2)} s  ${['1st', '2nd', '3rd', '4th'][place - 1]} of 4`, (place === 1 ? 'You out-leaned Flash on the line. ' : `${times.filter(([q]) => q < T).sort((a, b) => a[0] - b[0])[0][1]} got there first in ${times.map(([q]) => q).sort((a, b) => a - b)[0].toFixed(2)} s. `) + (rec ? 'Personal best, on the board.' : `Your best is ${fmt(I().flags['armory.dash'])} s.`), 5600);
      }
    } else if (S.mode === 'jump') {
      S.t += dt; P.speed = jump.v0;
      if (S.t > 0.25 && P.onGround) {
        const dist = px - JX; endEvent(); snd(g, 'thud');
        if (jump.foul) g.hud.toast('Long jump: FOUL', 'Red flag. Your toe was over the board. It would have been a good one, too.', 4000);
        else if (dist < 0.6) g.hud.toast('Long jump', 'You took off so early you landed on the runway. Press E nearer the white board.', 4000);
        else {
          const rec = best('armory.jump', dist, false), lost = JX - jump.x0;
          if (!award(g, 8, 'First long jump', 'armory.jumpDone')) { try { g.fun.award(1, 'Long jump', { quiet: true }); } catch { /* */ } }
          if (dist >= 6) award(g, 12, 'Six meters in the Armory pit', 'armory.jump6');
          g.hud.toast(`Long jump: ${dist.toFixed(2)} m${dist >= 6 ? '  GOLD' : dist >= 5 ? '  SILVER' : ''}`, `You took off ${lost.toFixed(2)} m behind the board. ` + (rec ? 'Personal best, on the board.' : `Your best is ${fmt(I().flags['armory.jump'])} m.`) + (dist < 5 ? ' More speed on the runway.' : ''), 5200);
        }
      }
    }
    else if (S.mode === 'vault') {
      S.t += dt; P.speed = vault.good ? 2.7 : 2.0; vault.top = Math.max(vault.top, py);
      if (S.t > 0.3 && P.onGround) {
        endEvent();
        if (vault.good) { const first = award(g, 12, 'Cleared the bar at the Armory', 'armory.vault'); g.hud.toast('Pole vault: 4.70 m  CLEARED', `You went ${vault.top.toFixed(1)} m up, over the bar and into the mat.` + (first ? ' Your first clearance: the jumps coach actually clapped.' : ' Bar stays up again.'), 5000); }
        else g.hud.toast('Pole vault: no height', `About ${vault.top.toFixed(1)} m: you went under the bar. Hold sprint the whole runway and plant at full speed.`, 4600);
      }
    }
    S.vx = (px - (S.lx ?? px)) / Math.max(dt, 1e-3); S.lx = px;
    // ---------------- the cadets
    const fall = S.mode === 'fallin';
    if (form.halt > 0) form.halt -= dt; else { form.z += form.dir * 1.45 * dt; if (form.z > 60) { form.dir = -1; form.halt = 1.3; } else if (form.z < 22) { form.dir = 1; form.halt = 1.3; } }
    if (form.react > 0) form.react -= dt; if (form.cool > 0) form.cool -= dt;
    const sx_ = FX + FCOL[2], sz_ = form.z + FRANK[0];
    if (fall) {
      form.el += dt; const inS = py < 1 && Math.hypot(px - sx_, pz - sz_) < 1.25; if (inS) form.in += dt;
      ring.visible = true; ring.position.set(sx_, 0.07, sz_); ring.material.color.set(inS ? '#3fd16a' : ORANGE).multiplyScalar(2.2);
      hud(`In step: ${form.in.toFixed(1)} / 12 s`);
      if (form.in >= 12) { endEvent(); form.cool = 40; snd(g, 'success'); const first = award(g, 15, 'Honorary cadet', 'armory.cadet'); form.react = 3; form.halt = 3; g.hud.toast('Drill Sergeant', (first ? 'Well I will be. In step, eyes front, twelve seconds. You are an honorary cadet. ' : 'Still in step. ') + 'PT is at 0600. That part was not honorary.', 5200); }
      else if (form.el > 45) { endEvent(); form.cool = 14; g.hud.toast('Drill Sergeant', 'Out of step. My grandmother marches better, and she is a Purdue fan. Try again.', 4200); }
    } else {
      ring.visible = false;
      if (py < 1 && form.cool <= 0 && Math.abs(px - FX) < 2.3 && Math.abs(pz - form.z) < 3.1) { form.halt = 3.6; form.react = 3.6; form.cool = 11; g.hud.toast('Drill Sergeant', (() => { const L = I().flags['armory.cadet'] ? OURS : SGT; return L[sgtN++ % L.length]; })(), 4200); }
    }
    // ---------------- everybody who moves
    for (const n of it.npcs) {
      const d = n.def, k = d.tag; if (!k) { if (d.anim === 'curl' && n.ch.arms) { const c = (Math.sin(t * 2.2) + 1) / 2; for (const a of n.ch.arms) { a.sh.rotation.x = -0.1; a.el.rotation.x = -0.2 - 1.9 * c; } } continue; }
      const h = n.holder;
      if (k === 'jog') { d.u += d.v * dt; const [x, z, ry] = trackPos(d.u, d.r); h.position.set(x, 0, z); h.rotation.y = ry; runPose(n, d.v, dt, t); }
      else if (k === 'pacer') {
        if (S.mode === 'lap') {
          const u = S.cd > 0 ? 0 : lap.pu, [x, z, ry] = trackPos(U_START + u, R0 + 3.5 * LW); h.position.set(x, 0, z); h.rotation.y = ry;
          if (S.cd <= 0 && u < LTOT + 13.9) runPose(n, 6.55, dt, t);
        } else { h.position.set(psx, 0, psz); h.rotation.y = PI; }
      } else if (k === 'riv') {
        const racing = S.mode === 'dash' && S.cd <= 0;
        if (racing || dash.reset > 0) { if (racing) d.rt = dash.t; else d.rt = (d.rt || 0) + dt; const x = Math.min(DX1 + 9 - d.i, DX0 - 0.5 + rivX(d.v, d.rt)); h.position.set(x, 0, laneZ(d.lane)); h.rotation.y = PI / 2; if (x < DX1 + 8.9 - d.i) runPose(n, d.v, dt, t); }
        else { h.position.set(DX0 - 0.5, 0, laneZ(d.lane)); h.rotation.y = PI / 2; d.rt = 0; }
      } else if (k === 'cadet') {
        const x = FX + d.ox, z = form.z + d.oz; h.position.set(x, 0, z);
        const want = form.react > 0 ? Math.atan2(px - x, pz - z) : (form.dir > 0 ? 0 : PI);
        let dr = want - h.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); h.rotation.y += dr * Math.min(1, dt * 7);
        if (form.halt <= 0) { n.rp = (n.rp || 0) + dt * 1.45 / 1.45 * PI * 2; n.ch.pose(n.rp, n.ch.isAvatar ? 1.45 / 3 : 1, t); }
      } else if (k === 'sgt') {
        const want = Math.atan2(FX - d.x, form.z - d.z); let dr = want - h.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); h.rotation.y += dr * Math.min(1, dt * 3);
      } else if (k === 'fan') {
        if (n.ch.head) n.ch.head.rotation.y = Math.sin(t * 0.5 + n.ph) * 0.5;
        const q = wave.t < 0 ? -1 : (wave.t - (d.x + 46) / 92 * 2.6) / 0.9, up = q > 0 && q < 1 ? Math.sin(q * PI) : 0;
        h.position.y = d.y + up * 0.5;
        if (up > 0.02 && n.ch.arms) for (const a of n.ch.arms) { a.sh.rotation.x = -2.9 * up; a.el.rotation.x = -0.2; }
      }
    }
    if (dash.reset > 0 && S.mode !== 'dash') dash.reset -= dt;
    if (wave.t >= 0) { wave.t += dt; if (wave.t > 3.8) wave.t = -1; }
  });

  // ================================================================== light
  ik.light(0, 15, CZ, { color: '#fff3df', k: 22, dist: 60 });
  ik.light(-36, 15, CZ, { color: '#fff3df', k: 20, dist: 56 });
  ik.light(36, 15, CZ, { color: '#fff3df', k: 20, dist: 56 });
  ik.light(0, 3.2, 5.2, { color: '#ffe9c8', k: 6, dist: 16 });
  ik.light(0, 3.2, 2 * CZ - 5.2, { color: '#ffe9c8', k: 6, dist: 16 });
  ik.light(-HX - 5, 3.2, CZ, { color: '#ffe9c8', k: 6, dist: 22 });
  ik.light(HX + 5, 3.2, CZ, { color: '#ffe9c8', k: 6, dist: 22 });
  ik.light(0, CAT + 3, CZ, { color: '#ffd9a0', k: 8, dist: 40 });
  for (const sg of [-1, 1]) for (let x = -HX + RW / 2; x < HX; x += RW) { if (Math.abs(x) < LOBW) continue; ik.lightPanel(x, UY - 0.31, CZ + sg * 35.2, 1.2, 0.6, { k: 2.6 }); ik.lightPanel(x, RH - 0.01, CZ + sg * 36.4, 1.2, 0.6, { k: 2.6 }); }
  for (const sg of [-1, 1]) for (const x of [-6, 0, 6]) ik.lightPanel(x, UY - 0.31, CZ + sg * 35.5, 1.2, 1.2, { k: 3 });
  for (const sx of [-1, 1]) for (let z = Z0 + 4; z < Z1; z += 7.6) ik.lightPanel(sx * (HX + 5.6), UY - 0.31, z, 0.6, 1.2, { k: 2.6 });
}
