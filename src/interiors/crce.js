// Campus Recreation Center East (CRCE): the hero interior, entered at the south doors of the rotunda on Gregory Drive.
//
// From the architect's photos (VOA, 2005) and campus recreation's facility pages; where nothing is published the layout
// is inferred to fit the building (src/landmarks/crce.js has the same plan). Everything is written in WORLD metres
// (x east, z south, y up; entrance level 0, upper level 5.0) and turned into the kit's local frame at the end.
//  - the rotunda: double-height brick octagon, terrazzo-look floor with rust-red bands, navy round columns, a glass
//    vestibule; upstairs an open well with blue steel and glass guards, the tall white-mullioned windows, uplight
//    sconces on the brick piers and the white sloped-panel ceiling on dark steel hip rafters;
//  - the access line (swipe desk and glass-flap turnstiles that open as you walk up) and Member Services: the curved
//    maple counter under a curved navy fascia lettered in cream serif capitals, backlit pro-shop cases;
//  - the Social Corridor running north to the MAC gym doors: maple panelling, navy columns, the big TV and couches,
//    study tables, vending, the long stair with blue rails up to the track, the lift;
//  - the three-court gym: maple floor with dark-teal keys and borders, white block walls over a dark-teal wainscot,
//    black steel trusses under a light wood deck, round high-bay pendants, ceiling-hung glass backboards, scoreboards,
//    clerestory windows above the suspended track; pickup basketball and volleyball going on;
//  - upstairs: the 1/8-mile track (three lanes, red-brown with white lines) looping over the gym, along the windows
//    above the pool and across the rotunda, with a lap timer; cardio on blue-grey carpet and free weights on rubber
//    inside the loop, open to the gym;
//  - the Aquatic Center: a free-form leisure pool with a zero-depth beach entry, a bubble bench, floor jets and a
//    waterfall, the round spa, blue-painted trusses, the glass wall with blue graphics, a lifeguard, and the blue tube
//    water slide off a stair tower, which you can ride.
// Things to do (see "THINGS TO DO" near the end): free throws with a shot meter, a timed lap, bench press, a treadmill
// sprint, the spa, table tennis in the Social Corridor, the Blue Tube.
import * as THREE from 'three';
import { touchWords } from '../input.js';

export const meta = {
  id: 'crce', name: 'Campus Recreation Center East', osm: 'w137918168',
  doors: [{ at: [448.75, 332.85], n: [0, 1], pin: true, half: 2.1, local: [0, 1.6, 0] }],
};

const PI = Math.PI;

export function build(ik, ctx) {
  const I = ctx && ctx.interiors;
  const D0 = I && I.doors ? I.doors.find(d => d.key === meta.id && d.door === 0) : null;
  const OX = D0 ? D0.x : 448.75, OZ = D0 ? D0.z : 332.85;
  const W = new THREE.Group(); W.name = 'crce-plan'; W.rotation.y = PI; W.position.set(OX, 0, OZ); ik.root.add(W);
  const toL = (x, z) => [OX - x, OZ - z];
  const hc = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
  const toast = (g, a, b, ms = 4600) => { if (g && g.hud) g.hud.toast(a, b, ms); };

  ik.ambient = { sky: '#f5f6f8', ground: '#8d877c', k: 0.92, env: 0.5 };
  ik.keyK = 0.32;
  ik.exposure = 1.0;

  // ------------------------------------------------------------------ plan constants
  const U = 5.0, SL = 0.35, CB = U - SL;          // upper level, slab, ceiling below it
  const RC = [448.75, 325.0], AI = 8.55, AW = 3.8; // rotunda centre, inner apothem, well apothem
  const ZD = 332.85;                              // the entrance glass line (local z = 0)
  const XW = 440.2, XE = 457.3, ZN = 268.8;       // the corridor: west and east wall faces, north wall face
  const GX0 = 458.6, GX1 = 490.9, GZ0 = 268.8, GZ1 = 327.2, GR = 12.3;   // gym inner faces, roof deck
  const PX0 = 406.0, PX1 = 439.2, PZ0 = 297.0, PZ1 = 319.6, PC = 9.0;     // pool hall inner faces, ceiling
  const CU = 9.0;                                  // upper ceiling (weights)
  const C = {
    terr: '#efebe3', rust: '#9a3f25', navy: '#1a2c55', navyD: '#13213f', blue: '#2b62b8', blueS: '#2a4f93', brick: '#ffffff',
    stone: '#d8cdb2', white: '#f2f1ec', maple: '#e2bd86', mapleD: '#b98a52', teal: '#1d5059', tealL: '#2a6b75', block: '#eeede8',
    steel: '#202326', track: '#9c432d', carpet: '#6b7b92', rubber: '#2a2c2f', tile: '#e9e3d6', poolT: '#7fd0e6', chrome: '#c9ccd0',
  };
  const MAPLE = { preset: 'oak', color: '#f5dcb0', rough: 0.35 };
  const TERR = { preset: 'terrazzo', color: C.terr };
  const BRICK = { rough: 0.88, map: brickTexture(), tile: 1.2 };
  const PAINT = { preset: 'paint' };
  const BLK = { preset: 'paint', rough: 0.5 };
  const NAVY = { preset: 'paint', rough: 0.35, color: C.navy };
  const BLUEM = { preset: 'metal', color: C.blue, rough: 0.35, metal: 0.6 };
  const WOOD = { preset: 'wood', rough: 0.45 };

  // ------------------------------------------------------------------ helpers
  const pip = (x, z, R) => { let ins = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const A = R[i], B = R[j], xi = A[0], zi = A[1], xj = B[0], zj = B[1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const box = (m, x0, y0, z0, x1, y1, z1, color, skip) => ik.box(m, x0, y0, z0, x1, y1, z1, { color, skip });
  const obox = (m, cx, cz, len, dep, y0, y1, ry, color, skip) => ik.box(m, cx - len / 2, y0, cz - dep / 2, cx + len / 2, y1, cz + dep / 2, { ry, color, skip });
  const beam = (m, x0, z0, x1, z1, y0, y1, wd, color) => obox(m, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), wd, y0, y1, Math.atan2(-(z1 - z0), x1 - x0), color);
  // a flat polygon (triangulated) at height y, facing up (or down)
  const polyFill = (m, R, y, color, down = false, holes = []) => {
    const f = THREE.ShapeUtils.triangulateShape(R.map(p => new THREE.Vector2(p[0], p[1])), holes.map(H => H.map(p => new THREE.Vector2(p[0], p[1]))));
    const all = R.concat(...holes);
    for (const [i, j, k] of f) {
      let a = all[i], b = all[j], c = all[k];
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if ((ny < 0) !== down) [b, c] = [c, b];
      ik.quad(m, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [c[0], y, c[1]], color);
    }
  };
  // a vertical quad from a to b (plan), y0..y1, facing the side `face` ([nx, nz])
  const vquad = (m, ax, az, bx, bz, y0, y1, color, face) => {
    const nx = -(bz - az), nz = bx - ax;
    if (face && nx * face[0] + nz * face[1] < 0) ik.quad(m, [bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz], color);
    else ik.quad(m, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], color);
  };
  const glowQ = (x0, z0, x1, z1, y, col, k = 3, down = true) => { if (down) ik.quad('glow', [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hc(col, k)); else ik.quad('glow', [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hc(col, k)); };
  const lamp = (x, y, z, w, d, k = 3.2, col = '#fff6ea') => glowQ(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y, col, k);
  const solidSeg = (x0, z0, x1, z1, y0, y1, t = 0.12) => { const L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * t, nz = (x1 - x0) / L * t; ik.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], y0, y1); };
  // blue steel guard with glass infill (the CRCE look): posts, top rail, bottom rail, glass; solid
  const guard = (x0, z0, x1, z1, y, o = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.1) return;
    const h = o.h || 1.07, col = o.color || C.blue, n = Math.max(1, Math.round(L / 1.6)), M = { ...BLUEM, color: col };
    for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; ik.box(M, x - 0.03, y, z - 0.03, x + 0.03, y + h, z + 0.03, { color: col }); }
    ik.tube(M, [x0, y + h, z0], [x1, y + h, z1], 0.035, 8, { color: col });
    ik.tube(M, [x0, y + 0.1, z0], [x1, y + 0.1, z1], 0.02, 6, { color: col });
    if (o.glass !== false) ik.quad('glass', [x0, y + 0.14, z0], [x1, y + 0.14, z1], [x1, y + h - 0.08, z1], [x0, y + h - 0.08, z0]);
    else for (let i = 1; i < n * 7; i++) { const f = i / (n * 7), x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; ik.box(M, x - 0.008, y + 0.12, z - 0.008, x + 0.008, y + h - 0.04, z + 0.008, { color: col, skip: 'tb' }); }
    if (o.solid !== false) solidSeg(x0, z0, x1, z1, y - 0.3, y + h);
  };
  const octPts = (a, cx = RC[0], cz = RC[1]) => Array.from({ length: 8 }, (_, i) => { const t = PI / 2 + PI / 8 + i * PI / 4, r = a / Math.cos(PI / 8); return [cx + Math.cos(t) * r, cz + Math.sin(t) * r]; });
  // facets of the rotunda: index 0 S, 1 SW, 2 W, 3 NW, 4 N, 5 NE, 6 E, 7 SE; vertex k sits between facet k and k + 1
  const facet = (i, a) => { const P = octPts(a), A = P[(i + 7) % 8], B = P[i]; const t = PI / 2 + i * PI / 4; return { a: A, b: B, n: [Math.cos(t), Math.sin(t)] }; };
  // (with t = PI/2 + PI/8 + i*PI/4 vertex i lies between facet i and i+1; facet i runs from vertex i-1 to vertex i)
  const OCT = octPts(AI), WELL = octPts(AW);
  // where the SW / SE facets cross the line z (the entrance wall runs between them)
  const xAtZ = (z, side) => RC[0] + side * (AI / Math.cos(PI / 4) - (z - RC[1]));   // SW / SE facets at height z

  // ------------------------------------------------------------------ light groups (the nearest area's lights go first)
  const LG = { front: [], gym: [], pool: [], up: [] };
  const light = (grp, x, y, z, o) => { ik.light(x, y, z, o); LG[grp].push(ik.lights[ik.lights.length - 1]); };

  // ================================================================== ENTRANCE LEVEL: rotunda and corridor
  // ---- floors: terrazzo-look (speckled white) with rust-red bands, a navy and rust compass in the middle
  {
    const oct = OCT.map(p => p.slice());
    // the octagon outline, south facet clipped to the glass line
    const ring = [];
    for (let i = 0; i < 8; i++) {
      const p = oct[i];
      if (p[1] > ZD) { // a south corner beyond the door line: replace by the facet crossing
        const side = p[0] < RC[0] ? -1 : 1;
        const q = [RC[0] + side * (AI * Math.SQRT2 - (ZD - RC[1])) , ZD];
        ring.push(q);
      } else ring.push(p);
    }
    polyFill(TERR, ring, 0, C.terr);
    ik.floorZone(ring, 0);
    polyFill(TERR, rect(XW, ZN, XE, RC[1] - AI), 0, C.terr);
    polyFill(TERR, [[XW, RC[1] - AI], [OCT[3][0], RC[1] - AI], [XW, OCT[2][1]]], 0, C.terr);
    polyFill(TERR, [[OCT[4][0], RC[1] - AI], [XE, RC[1] - AI], [XE, OCT[5][1]]], 0, C.terr);
    ik.floorZone(rect(XW, ZN, XE, OCT[2][1] + 0.05), 0);
    // bands: an octagonal ring, the ring under the well, two stripes up the corridor, the compass
    const band = (a0, a1, col) => { const A = octPts(a0), B = octPts(a1); for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; if (A[k][1] > ZD - 0.05 || A[j][1] > ZD - 0.05) continue; ik.quad(TERR, [A[k][0], 0.004, A[k][1]], [B[k][0], 0.004, B[k][1]], [B[j][0], 0.004, B[j][1]], [A[j][0], 0.004, A[j][1]], col); } };
    band(6.7, 7.15, C.rust); band(4.35, 4.6, C.rust); band(1.6, 1.85, C.navy);
    for (let k = 0; k < 8; k++) {   // compass points
      const t = k * PI / 4, r = k % 2 ? 1.25 : 2.1, a = [RC[0] + Math.cos(t) * r, RC[1] + Math.sin(t) * r];
      const l = [RC[0] + Math.cos(t + 0.32) * 0.5, RC[1] + Math.sin(t + 0.32) * 0.5], rr = [RC[0] + Math.cos(t - 0.32) * 0.5, RC[1] + Math.sin(t - 0.32) * 0.5];
      ik.quad(TERR, [RC[0], 0.006, RC[1]], [l[0], 0.006, l[1]], [a[0], 0.006, a[1]], [rr[0], 0.006, rr[1]], k % 2 ? C.navy : C.rust);
    }
    for (const x of [443.6, 453.9]) ik.quad(TERR, [x, 0.004, ZN + 0.4], [x, 0.004, RC[1] - AI - 0.4], [x + 0.32, 0.004, RC[1] - AI - 0.4], [x + 0.32, 0.004, ZN + 0.4], C.rust);
    // rust band across at the access line
    ik.quad(TERR, [XW + 0.2, 0.005, 308.0], [XW + 0.2, 0.005, 308.45], [XE - 0.2, 0.005, 308.45], [XE - 0.2, 0.005, 308.0], C.rust);
  }

  // ---- the rotunda walls: brick, double height, with the tall windows (W, SW, S, SE) and ground glazing
  const ROT_TOP = 11.4, WASH = [];
  const glazedUp = new Set([0, 1, 2, 7]), glazedLow = new Set([1, 2, 7]);
  for (let i = 0; i < 8; i++) {
    const F = facet(i, i >= 3 && i <= 5 ? AI : AI - 0.3); let [ax, az] = F.a, [bx, bz] = F.b;
    const inward = [-F.n[0], -F.n[1]];
    if (i === 3 || i === 4 || i === 5) {          // open to the corridor below and the weights above: brick bulkheads up top
      vquad(BRICK, ax, az, bx, bz, CU, ROT_TOP, C.brick, inward);
      continue;
    }
    if (i === 6) {                                 // east: the gym wall (built with the corridor's east wall)
      continue;
    }
    // ground storey (the south facet's is the entrance wall at the glass line, built below)
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const P = (u) => [ax + ux * u, az + uz * u];
    const pier = 1.25;
    if (i !== 0) {
      const ops = glazedLow.has(i) ? [{ at: pier, w: L - 2 * pier, y0: 0.55, y1: 3.95, glass: 'window' }] : [];
      ik.wall(BRICK, ax + F.n[0] * 0.15, az + F.n[1] * 0.15, bx + F.n[0] * 0.15, bz + F.n[1] * 0.15, 0, CB, { thick: 0.3, openings: ops, color: C.brick, window: 'window' });
      if (glazedLow.has(i)) {
        const [m0x, m0z] = P(pier), [m1x, m1z] = P(L - pier);
        for (let k = 1; k < 4; k++) { const f = k / 4, x = m0x + (m1x - m0x) * f, z = m0z + (m1z - m0z) * f; obox(PAINT, x + inward[0] * 0.02, z + inward[1] * 0.02, 0.07, 0.05, 0.55, 3.95, Math.atan2(-uz, ux), C.white); }
        beam(PAINT, m0x + inward[0] * 0.03, m0z + inward[1] * 0.03, m1x + inward[0] * 0.03, m1z + inward[1] * 0.03, 2.2, 2.27, 0.05, C.white);
        // a long bench under the window
        const [cx, cz] = P(L / 2);
        obox(WOOD, cx + inward[0] * 0.55, cz + inward[1] * 0.55, L - 2 * pier - 0.4, 0.5, 0.38, 0.46, Math.atan2(-uz, ux), C.maple);
        obox(BLK, cx + inward[0] * 0.55, cz + inward[1] * 0.55, L - 2 * pier - 0.8, 0.38, 0, 0.38, Math.atan2(-uz, ux), C.navyD);
        ik.solid([[...P(pier + 0.2)].map((v, k) => v + inward[k] * 0.3), [...P(L - pier - 0.2)].map((v, k) => v + inward[k] * 0.3), [...P(L - pier - 0.2)].map((v, k) => v + inward[k] * 0.8), [...P(pier + 0.2)].map((v, k) => v + inward[k] * 0.8)], 0, 0.46);
      }
      // cast-stone band at the top of the ground storey (under the slab edge)
      beam({ preset: 'paint', color: C.stone }, ax + inward[0] * 0.02, az + inward[1] * 0.02, bx + inward[0] * 0.02, bz + inward[1] * 0.02, 3.95, 4.3, 0.04, C.stone);
    }
    // upper storey: brick with the tall window (W, SW, S, SE), cast-stone band and frieze to the ceiling spring
    const ops = glazedUp.has(i) ? [{ at: pier + 0.25, w: L - 2 * pier - 0.5, y0: 5.35, y1: 11.05, glass: 'window' }] : [];
    ik.wall(BRICK, ax + F.n[0] * 0.15, az + F.n[1] * 0.15, bx + F.n[0] * 0.15, bz + F.n[1] * 0.15, CB, ROT_TOP, { thick: 0.3, openings: ops, color: C.brick, window: 'window', collide: true });
    if (glazedUp.has(i)) {   // white mullions 3 x 7, a cast-stone frame
      const u0 = pier + 0.25, u1 = L - pier - 0.25, ry = Math.atan2(-uz, ux), d = 0.04;
      for (let k = 0; k <= 3; k++) { const [x, z] = P(u0 + (u1 - u0) * k / 3); obox(PAINT, x + inward[0] * d, z + inward[1] * d, 0.09, 0.06, 5.35, 11.05, ry, C.white); }
      for (let k = 0; k <= 7; k++) { const y = 5.35 + (11.05 - 5.35) * k / 7, [x0, z0] = P(u0), [x1, z1] = P(u1); beam(PAINT, x0 + inward[0] * d, z0 + inward[1] * d, x1 + inward[0] * d, z1 + inward[1] * d, y - 0.04, y + 0.04, 0.05, C.white); }
      // uplight sconces on the piers either side
      for (const u of [pier / 2, L - pier / 2]) {
        const [x, z] = P(u);
        obox(PAINT, x + inward[0] * 0.12, z + inward[1] * 0.12, 0.32, 0.16, 7.7, 7.92, ry, '#d9d6cf');
        ik.geo('glow', new THREE.CylinderGeometry(0.2, 0.09, 0.22, 12, 1, true), x + inward[0] * 0.18, 8.02, z + inward[1] * 0.18, { color: hc('#ffd9a8', 3.2) });
        WASH.push([x + inward[0] * 0.03, z + inward[1] * 0.03, Math.atan2(inward[0], inward[1])]);
      }
    }
    beam({ preset: 'paint', color: C.stone }, ax + inward[0] * 0.03, az + inward[1] * 0.03, bx + inward[0] * 0.03, bz + inward[1] * 0.03, 11.05, ROT_TOP, 0.05, C.stone);
  }
  // corner triangles of the rotunda against the corridor walls at the upper level (bulkhead above the weights ceiling)

  // ---- the entrance: the wall at the glass line, the glass vestibule
  {
    const xa = xAtZ(ZD, -1), xb = xAtZ(ZD, 1), dw = 4.3;
    ik.wall(BRICK, xa, ZD + 0.12, OX - dw / 2 - 0.1, ZD + 0.12, 0, CB, { thick: 0.24, color: C.brick });
    ik.wall(BRICK, OX + dw / 2 + 0.1, ZD + 0.12, xb, ZD + 0.12, 0, CB, { thick: 0.24, color: C.brick });
    // the vestibule: glass side walls, inner doors standing open, a low white ceiling
    const vz = ZD - 2.9, vx0 = OX - 2.55, vx1 = OX + 2.55, vh = 3.0;
    for (const x of [vx0, vx1]) {
      ik.quad('glass', [x, 0, vz], [x, 0, ZD], [x, vh, ZD], [x, vh, vz]);
      ik.box('metal', x - 0.04, 0, vz, x + 0.04, vh, vz + 0.08, { color: '#3a3d40' }); ik.box('metal', x - 0.04, vh - 0.08, vz, x + 0.04, vh, ZD, { color: '#3a3d40' });
      ik.solidBox(x - 0.08, vz, x + 0.08, ZD, 0, vh);
    }
    for (const x of [vx0 + 0.05, vx0 + 1.0, OX, vx1 - 1.0, vx1 - 0.05]) ik.box('metal', x - 0.04, 0, vz - 0.04, x + 0.04, vh, vz + 0.04, { color: '#3a3d40' });
    ik.box('metal', vx0, 2.5, vz - 0.04, vx1, 2.58, vz + 0.04, { color: '#3a3d40' }); ik.quad('glass', [vx0, 2.58, vz], [vx1, 2.58, vz], [vx1, vh, vz], [vx0, vh, vz]);
    for (const [x0, x1] of [[vx0, vx0 + 1.0], [vx1 - 1.0, vx1]]) ik.quad('glass', [x0, 0, vz], [x1, 0, vz], [x1, 2.5, vz], [x0, 2.5, vz]);
    for (const sd of [-1, 1]) { const hx = OX + sd * 1.55; ik.box('glass', hx - 0.02, 0.02, vz - 1.05, hx + 0.02, 2.45, vz - 0.02, {}); ik.box('chrome', hx - 0.06, 0.95, vz - 0.9, hx + 0.06, 1.0, vz - 0.3, { color: C.chrome }); }
    ik.solidBox(vx0, vz - 0.06, vx0 + 1.0, vz + 0.06, 0, vh); ik.solidBox(vx1 - 1.0, vz - 0.06, vx1, vz + 0.06, 0, vh);
    ik.ceiling(PAINT, vx0, vz, vx1, ZD, vh, { color: C.white });
    ik.box('matte', vx0 + 0.15, 0, vz + 0.1, vx1 - 0.15, 0.012, ZD - 0.05, { color: '#2a2c30' });
    lamp(OX, vh - 0.01, (vz + ZD) / 2, 1.2, 0.6, 3.0);
    // over the vestibule: the slab and the white band; brick to the slab
    ik.box(PAINT, vx0, vh, vz, vx1, vh + 0.06, ZD, { color: C.white });
    ik.text('', OX, 2.85, vz - 0.02, { w: 3.4, h: 0.34, bg: C.navy, fg: '#f1e6cc', lines: ['CAMPUS RECREATION CENTER EAST'], font: 'Georgia, "Times New Roman", serif', weight: 500, size: 0.62, ry: PI });
  }

  // ---- navy round columns: under the well's edge, along the corridor
  const column = (x, z, y0, y1, r = 0.3) => {
    ik.cyl(NAVY, x, y0, z, r, r, y1 - y0, { color: C.navy, seg: 20 });
    ik.cyl(BLK, x, y0, z, r + 0.04, r + 0.04, 0.22, { color: '#2a2d33', seg: 20 });
    ik.solidCircle(x, z, r + 0.05, y0, y1);
  };
  WELL.forEach(([x, z]) => { const d = Math.hypot(x - RC[0], z - RC[1]), k = (d + 0.45) / d; column(RC[0] + (x - RC[0]) * k, RC[1] + (z - RC[1]) * k, 0, CB); });
  for (const z of [302.0, 294.0, 286.0, 278.0]) { column(444.0, z, 0, CB); column(453.9, z, 0, CB); }

  // ---- ceilings under the upper level: acoustic tiles with downlights; the white soffit under the rotunda ring
  {
    const ceilRect = (x0, z0, x1, z1) => { ik.ceiling('ceiling', x0, z0, x1, z1, CB, { color: '#f4f3ef' }); };
    // corridor (leaving the stair opening open)
    ceilRect(XW, ZN, XE, 295.3); ceilRect(XW, 295.3, 446.4, 304.7); ceilRect(448.8, 295.3, XE, 304.7); ceilRect(XW, 304.7, XE, RC[1] - AI);
    polyFill(PAINT, [[XW, RC[1] - AI], [OCT[3][0], RC[1] - AI], [XW, OCT[2][1]]], CB, C.white, true);
    polyFill(PAINT, [[OCT[4][0], RC[1] - AI], [XE, RC[1] - AI], [XE, OCT[5][1]]], CB, C.white, true);
    for (let x = 442.2; x < XE - 1; x += 3.0) for (let z = ZN + 1.6; z < RC[1] - AI - 0.5; z += 3.0) {
      if (x > 446.0 && x < 449.2 && z > 295.0 && z < 305.0) continue;
      ik.geo('glow', new THREE.CircleGeometry(0.11, 12).rotateX(PI / 2), x, CB - 0.01, z, { color: hc('#fff3df', 4.0) });
    }
    for (let z = ZN + 3.0; z < RC[1] - AI - 1; z += 6.0) lamp(449.0, CB - 0.012, z, 0.3, 2.4, 2.8);
    // the ring soffit round the well, with a fascia at the well edge
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8, A = OCT[k], B = OCT[j], a = WELL[k], b = WELL[j];
      ik.quad(PAINT, [A[0], CB, A[1]], [B[0], CB, B[1]], [b[0], CB, b[1]], [a[0], CB, a[1]], C.white);
      ik.ceilZone([A, B, b, a], CB);
      vquad(PAINT, a[0], a[1], b[0], b[1], CB - 0.02, U + 0.02, C.white, [a[0] + b[0] - 2 * RC[0], a[1] + b[1] - 2 * RC[1]].map(v => -v));
      vquad(PAINT, a[0], a[1], b[0], b[1], CB - 0.02, U + 0.02, C.white, [a[0] + b[0] - 2 * RC[0], a[1] + b[1] - 2 * RC[1]]);
      // recessed downlights in the soffit
      const m = [(A[0] + B[0] + a[0] + b[0]) / 4, (A[1] + B[1] + a[1] + b[1]) / 4];
      ik.geo('glow', new THREE.CircleGeometry(0.12, 12).rotateX(PI / 2), m[0], CB - 0.01, m[1], { color: hc('#ffefd6', 4.0) });
    }
  }

  // ---- the access line: swipe desk, glass-flap turnstiles, a glass partition
  const FLAPS = [];
  {
    const z = 308.25;
    // swipe desk (curved maple front, navy top), an attendant
    for (let k = 0; k < 6; k++) {
      const a0 = PI * (0.62 + 0.38 * k / 6), a1 = PI * (0.62 + 0.38 * (k + 1) / 6), cx = 443.4, cz = 306.2, r = 2.6;
      const p0 = [cx + Math.cos(a0) * r, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, cz + Math.sin(a1) * r];
      if (p0[0] < XW + 0.05 && p1[0] < XW + 0.05) continue;
      vquad(WOOD, p0[0], p0[1], p1[0], p1[1], 0, 1.05, C.maple, [p0[0] + p1[0] - 2 * cx, p0[1] + p1[1] - 2 * cz]);
      beam(NAVY, p0[0], p0[1], p1[0], p1[1], 1.05, 1.1, 0.5, C.navy);
      ik.quad('glow', [p0[0], 0.12, p0[1]], [p1[0], 0.12, p1[1]], [p1[0], 0.15, p1[1]], [p0[0], 0.15, p0[1]], hc('#bfe0ff', 2.0));
      solidSeg(p0[0], p0[1], p1[0], p1[1], 0, 1.1, 0.3);
    }
    ik.box('plastic', 441.1, 1.1, 307.0, 441.8, 1.5, 307.08, { color: '#151618' });
    ik.screen('web', 441.45, 1.32, 307.1, 0.62, 0.36, { ry: 0 });
    // turnstile cabinets (brushed steel, a navy glass top with a card reader), glass flaps
    const xs = [443.5, 444.85, 446.2, 447.55, 448.9, 450.25];
    xs.forEach((x, k) => {
      ik.box('chrome', x - 0.12, 0, z - 0.7, x + 0.12, 0.98, z + 0.7, { color: '#b9bec4' });
      ik.box(NAVY, x - 0.13, 0.98, z - 0.72, x + 0.13, 1.03, z + 0.72, { color: C.navy });
      ik.box('glow', x - 0.06, 1.03, z - 0.5, x + 0.06, 1.04, z - 0.3, { color: hc(k % 2 ? '#7cffb0' : '#ffffff', 2.2) });
      ik.solidBox(x - 0.14, z - 0.72, x + 0.14, z + 0.72, 0, 1.03);
      if (k < xs.length - 1) {
        const lane = { x0: x + 0.12, x1: xs[k + 1] - 0.12, z, open: 0, meshes: [] };
        for (const sd of [0, 1]) {
          const w = (lane.x1 - lane.x0) / 2 - 0.02, g = new THREE.BoxGeometry(w, 0.75, 0.025);
          g.translate(sd ? -w / 2 : w / 2, 0, 0);
          const me = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', roughness: 0.05, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
          me.position.set(sd ? lane.x1 : lane.x0, 0.65, z); me.renderOrder = 3; W.add(me); lane.meshes.push([me, sd]);
        }
        FLAPS.push(lane);
      }
    });
    guard(450.5, z, XE, z, 0, { h: 1.1 });
    guard(XW + 0.05, z, 441.0, z, 0, { h: 1.1 });
    ik.spot('crce-turnstile', 446.9, 309.8, 'Tap your i-card', (g) => toast(g, 'Access gate', 'Beep. Green light. The glass flaps fold away: welcome to CRCE. (Everyone else: Member Services is to your right.)', 4200), { r: 1.9 });
  }

  // ---- Member Services: curved maple counter, backlit panels, a curved navy fascia with cream serif letters
  {
    const cx = 457.2, cz = 313.4, r0 = 3.25, r1 = 3.9, a0 = PI * 0.56, a1 = PI * 1.18, n = 12;
    for (let k = 0; k < n; k++) {
      const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + 1) / n;
      const o0 = [cx + Math.cos(t0) * r1, cz + Math.sin(t0) * r1], o1 = [cx + Math.cos(t1) * r1, cz + Math.sin(t1) * r1];
      const i0 = [cx + Math.cos(t0) * r0, cz + Math.sin(t0) * r0], i1 = [cx + Math.cos(t1) * r0, cz + Math.sin(t1) * r0];
      if (o0[0] > XE - 0.02 && o1[0] > XE - 0.02) continue;
      const out = [(o0[0] + o1[0]) / 2 - cx, (o0[1] + o1[1]) / 2 - cz];
      vquad(WOOD, o0[0], o0[1], o1[0], o1[1], 0.2, 1.0, C.maple, out);
      vquad(BLK, o0[0], o0[1], o1[0], o1[1], 0, 0.2, '#2a2d33', out);
      // backlit frosted panel along the top of the front
      ik.quad('glow', [o0[0] + out[0] * 0.004, 0.78, o0[1] + out[1] * 0.004], [o1[0] + out[0] * 0.004, 0.78, o1[1] + out[1] * 0.004], [o1[0] + out[0] * 0.004, 0.96, o1[1] + out[1] * 0.004], [o0[0] + out[0] * 0.004, 0.96, o0[1] + out[1] * 0.004], hc('#d9ecff', 1.6));
      ik.quad(NAVY, [o0[0], 1.06, o0[1]], [o1[0], 1.06, o1[1]], [i1[0], 1.06, i1[1]], [i0[0], 1.06, i0[1]], C.navy);
      vquad(WOOD, i0[0], i0[1], i1[0], i1[1], 0, 1.06, C.mapleD, out.map(v => -v));
      vquad(NAVY, o0[0], o0[1], o1[0], o1[1], 1.0, 1.06, C.navy, out);
      ik.solid([o0, o1, i1, i0], 0, 1.06);
    }
    // the fascia: a curved navy band hung over the counter, lettered (a canvas round a cylinder strip)
    {
      const R = 4.25, h = 0.62, y = 3.55, th0 = PI / 2 - a1, thL = a1 - a0;
      const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 160; const g = cv.getContext('2d');
      g.fillStyle = '#16264a'; g.fillRect(0, 0, 2048, 160);
      g.fillStyle = '#efe3c4'; g.font = '500 92px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (g.letterSpacing !== undefined) g.letterSpacing = '10px';
      g.fillText('MEMBER SERVICES', 1024, 84);
      g.fillStyle = '#2b4a8a'; g.fillRect(0, 0, 2048, 6); g.fillRect(0, 154, 2048, 6);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const geo = new THREE.CylinderGeometry(R, R, h, 40, 1, true, th0, thL);
      const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, side: THREE.DoubleSide }));
      me.position.set(cx, y + h / 2, cz); W.add(me);
      ik.quad('glow', [cx + Math.cos(a0) * (R - 0.2), y - 0.005, cz + Math.sin(a0) * (R - 0.2)], [cx + Math.cos(a1) * (R - 0.2), y - 0.005, cz + Math.sin(a1) * (R - 0.2)], [cx + Math.cos(a1) * (R - 0.1), y - 0.005, cz + Math.sin(a1) * (R - 0.1)], [cx + Math.cos(a0) * (R - 0.1), y - 0.005, cz + Math.sin(a0) * (R - 0.1)], hc('#fff1dc', 1.5));
      for (const t of [a0 + 0.1, (a0 + a1) / 2, a1 - 0.1]) ik.tube('metal', [cx + Math.cos(t) * R, y + h, cz + Math.sin(t) * R], [cx + Math.cos(t) * R, CB, cz + Math.sin(t) * R], 0.012, 5, { color: '#888' });
    }
    // the wall behind the counter: maple panelling, a big navy panel lettered in cream, a backlit orange stripe
    ik.box(WOOD, XE - 0.03, 0, 309.0, XE, 3.0, 316.4, { color: C.maple }); ik.box(NAVY, XE - 0.06, 3.0, 309.0, XE, 3.08, 316.4, { color: C.navy });
    for (let z = 310.2; z < 316.3; z += 1.2) ik.box(BLK, XE - 0.035, 0.05, z - 0.01, XE - 0.03, 2.95, z + 0.01, { color: C.mapleD });
    ik.box(NAVY, XE - 0.12, 1.25, 309.6, XE - 0.03, 2.75, 315.8, { color: C.navy });
    ik.box('glow', XE - 0.125, 1.32, 309.75, XE - 0.12, 1.36, 315.65, { color: hc('#ff6a1a', 2.2) });
    ik.text('', XE - 0.13, 2.1, 312.7, { w: 5.8, h: 1.1, bg: null, fg: '#efe3c4', lines: ['CAMPUS RECREATION', 'UNIVERSITY OF ILLINOIS URBANA-CHAMPAIGN'], font: 'Georgia, "Times New Roman", serif', weight: 500, size: 0.34, ry: -PI / 2 });
    // backlit pro-shop cases on the east wall: maple frames, glowing niches with jerseys and bottles
    for (let k = 0; k < 3; k++) {
      const z0 = 316.6 + k * 1.55, z1 = z0 + 1.4;
      ik.box(WOOD, XE - 0.5, 0, z0, XE, 2.6, z1, { color: C.maple });
      ik.box('glow', XE - 0.505, 0.9, z0 + 0.12, XE - 0.49, 2.35, z1 - 0.12, { color: hc('#f6f1e6', 1.3) });
      for (let j = 0; j < 2; j++) {
        const zz = z0 + 0.42 + j * 0.56, col = [C.navy, '#ff5f05', '#f4ead8', '#13294b', '#ff5f05', '#2b62b8'][(k * 2 + j) % 6];
        ik.box('fabric', XE - 0.56, 1.25, zz - 0.2, XE - 0.52, 2.0, zz + 0.2, { color: col });
        ik.box('fabric', XE - 0.56, 1.85, zz - 0.32, XE - 0.52, 2.0, zz + 0.32, { color: col });
      }
      for (let j = 0; j < 5; j++) ik.cyl('plastic', XE - 0.3, 0.42, z0 + 0.25 + j * 0.23, 0.035, 0.035, 0.24, { color: ['#c7252c', '#1f63c6', '#f6c343', '#3aa25a', '#e8e8e8'][j], seg: 8 });
      ik.solidBox(XE - 0.55, z0, XE, z1, 0, 2.6);
    }
    ik.spot('crce-member', 453.4, 316.4, 'Member Services', (g) => toast(g, 'Member Services', 'Locker rentals, towel service, guest passes, intramural sign-ups, and the lost-and-found box (it is mostly water bottles).', 5200), { r: 2.0 });
  }

  // ---- the rotunda well (looking up) and the corridor walls
  {
    // west wall (locker rooms, the pool): maple panelled to 3 m, painted above; doors; a viewing window into the pool
    ik.wall(PAINT, XW - 0.5, ZN, XW - 0.5, PZ0, 0, CU, { thick: 1.0, color: '#ebe6db', openings: [{ at: 7.0, w: 1.0, y0: 0, y1: 2.3 }, { at: 18.5, w: 1.0, y0: 0, y1: 2.3 }] });
    ik.wall(PAINT, XW - 0.5, PZ0, XW - 0.5, OCT[2][1], 0, 4.3, { thick: 1.0, color: '#ebe6db', window: 'glass', openings: [{ at: 302.4 - PZ0, w: 2.6, y0: 0, y1: 2.7 }, { at: 307.0 - PZ0, w: 9.6, y0: 0.95, y1: 2.6 }] });
    ik.wall(PAINT, XW - 0.5, PZ0, XW - 0.5, OCT[2][1], 4.3, CU, { thick: 1.0, color: '#ebe6db', window: 'glass', openings: [0, 1, 2, 3, 4, 5].map(k => ({ at: 0.8 + k * 3.65, w: 3.0, y0: 5.55, y1: 8.55 })) });
    // the locker room doors (closed): maple leaves in frames, signs
    for (const [z, label] of [[ZN + 7.5, "WOMEN'S LOCKER ROOM"], [ZN + 19.0, "MEN'S LOCKER ROOM"]]) {
      ik.box(WOOD, XW - 0.12, 0, z - 0.5, XW - 0.06, 2.3, z + 0.5, { color: C.mapleD });
      ik.box('chrome', XW - 0.06, 1.0, z + 0.3, XW, 1.04, z + 0.42, { color: C.chrome });
      ik.text(label, XW + 0.02, 2.65, z, { w: 2.2, h: 0.3, bg: C.navy, fg: '#efe3c4', font: 'Georgia, serif', weight: 500, ry: PI / 2 });
      ik.solidBox(XW - 0.5, z - 0.55, XW - 0.02, z + 0.55, 0, 2.4);
    }
    // maple panelling on the corridor side, between doors
    const panelRun = (z0, z1) => { if (z1 - z0 < 0.3) return; ik.box(WOOD, XW, 0, z0, XW + 0.03, 3.0, z1, { color: C.maple }); for (let z = z0 + 1.2; z < z1 - 0.2; z += 1.2) ik.box(BLK, XW + 0.03, 0.05, z - 0.01, XW + 0.035, 2.95, z + 0.01, { color: C.mapleD }); ik.box(NAVY, XW, 3.0, z0, XW + 0.06, 3.08, z1, { color: C.navy }); };
    panelRun(ZN, ZN + 7.0); panelRun(ZN + 8.0, ZN + 18.5); panelRun(ZN + 19.5, 302.4); panelRun(305.0, 307.0); panelRun(316.6, OCT[2][1]);
    ik.box(WOOD, XW, 0, 307.0, XW + 0.03, 0.95, 316.6, { color: C.maple }); ik.box(WOOD, XW, 2.6, 307.0, XW + 0.03, 3.0, 316.6, { color: C.maple });
    ik.text('', XW + 0.02, 3.4, 303.7, { w: 2.6, h: 0.36, bg: C.navy, fg: '#efe3c4', lines: ['AQUATIC CENTER'], font: 'Georgia, serif', weight: 500, size: 0.6, ry: PI / 2 });
    // east wall (the gym): two doorways, propped-open doors
    ik.wall(PAINT, (XE + GX0) / 2, ZN, (XE + GX0) / 2, OCT[6][1], 0, U, { thick: GX0 - XE, color: C.block, openings: [{ at: 281.0 - ZN, w: 2.6, y0: 0, y1: 2.7 }, { at: 299.0 - ZN, w: 2.6, y0: 0, y1: 2.7 }] });
    ik.wall(PAINT, (XE + GX0) / 2, ZN, (XE + GX0) / 2, OCT[6][1] + 0.2, CU, GR + 0.1, { thick: GX0 - XE, color: C.block });
    ik.floorZone(rect(XE - 0.05, OCT[5][1] - 0.05, GX0 + 0.05, OCT[6][1]), U);
    for (const z of [281.0, 299.0]) {
      ik.text('', XE - 0.02, 3.05, z + 1.3, { w: 1.6, h: 0.32, bg: C.navy, fg: '#efe3c4', lines: ['GYM 1–3'], font: 'Georgia, serif', weight: 500, size: 0.6, ry: -PI / 2 });
      for (const [zz, sd] of [[z + 0.05, 1], [z + 2.55, -1]]) ik.box(WOOD, XE - 0.9, 0, zz - 0.03 * sd, XE - 0.02, 2.65, zz + 0.03 * sd, { color: C.mapleD });
    }
    // maple panelling on the east side too
    for (const [z0, z1] of [[ZN, 281.0], [283.6, 299.0], [301.6, 309.0]]) { ik.box(WOOD, XE - 0.03, 0, z0, XE, 3.0, z1, { color: C.maple }); ik.box(NAVY, XE - 0.06, 3.0, z0, XE, 3.08, z1, { color: C.navy }); }
    // north wall: glass doors to the MAC gym and the multipurpose rooms (closed; lit rooms beyond)
    ik.wall(PAINT, XW, ZN - 0.2, XE, ZN - 0.2, 0, CU, { thick: 0.4, color: '#ebe6db', window: 'window', openings: [{ at: 4.6, w: 3.0, y0: 0.02, y1: 2.6, glass: 'window' }, { at: 10.0, w: 3.0, y0: 0.02, y1: 2.6, glass: 'window' }] });
    ik.wall(PAINT, XE, ZN - 0.2, GX0 + 0.1, ZN - 0.2, U, CU, { thick: 0.4, color: '#ebe6db' });
    for (const [x0, label] of [[XW + 4.6, 'MAC GYM'], [XW + 10.0, 'MULTIPURPOSE ROOMS']]) {
      for (const x of [x0, x0 + 1.5, x0 + 3.0]) ik.box('metal', x - 0.04, 0, ZN - 0.02, x + 0.04, 2.6, ZN + 0.02, { color: '#3a3d40' });
      ik.box('metal', x0, 2.56, ZN - 0.02, x0 + 3.0, 2.64, ZN + 0.02, { color: '#3a3d40' });
      ik.text(label, x0 + 1.5, 3.05, ZN + 0.03, { w: 2.8, h: 0.3, bg: C.navy, fg: '#efe3c4', font: 'Georgia, serif', weight: 500 });
    }
    ik.text('', XW + 6.1, 1.45, ZN + 0.04, { w: 1.1, h: 0.36, bg: '#fff8e6', fg: '#13294b', lines: ['IM futsal finals', 'tonight · 7 pm'], size: 0.3, weight: 700 });
    ik.spot('crce-mac', XW + 6.1, ZN + 1.2, 'MAC Gym doors', (g) => toast(g, 'MAC Gym', 'Through the glass: futsal goals, a box of pinnies, and a hand-written sign. Locked until the intramural finals tonight.', 4600), { r: 1.6 });
  }

  // ---- the Social Corridor: TV lounge, couches, study tables, vending, plants
  {
    // the big TV on the east wall between the gym doors
    ik.box('plastic', XE - 0.12, 1.35, 285.7, XE - 0.02, 3.85, 290.1, { color: '#111214' });
    ik.screen('scores', XE - 0.125, 2.6, 287.9, 4.2, 2.35, { ry: -PI / 2, k: 1.2 });
    ik.spot('crce-tv', 452.2, 287.9, 'Watch the game', (g) => toast(g, 'Social Corridor', 'Illinois up seven with four to play. Half the corridor is standing now. Somebody on the couch is explaining the press break to nobody.', 5000), { r: 2.4 });
    for (const z of [286.4, 289.4]) ik.sofa(452.0, z, 2.4, PI / 2, { color: C.navy });
    ik.sofa(454.4, 283.6, 1.6, 0, { color: '#2f4f8f' });
    ik.table(454.4, 287.9, 1.2, 0.6, { h: 0.42, top: WOOD, topColor: C.maple });
    // study tables (west side) with chairs
    for (const z of [272.5, 276.5, 291.0]) {
      ik.table(442.4, z, 1.6, 0.9, { top: WOOD, topColor: C.maple, legColor: '#202226' });
      for (const [dx, ry] of [[-0.62, PI / 2], [0.62, -PI / 2]]) for (const dz of [-0.4, 0.4]) ik.chair(442.4 + dx * 1.0, z + dz, ry, { color: C.navy });
    }
    for (const [x, z] of [[448.0, 272.5], [448.0, 277.0], [451.6, 272.5]]) { ik.roundTable(x, z, 0.5, { top: WOOD, topColor: C.maple }); for (let k = 0; k < 3; k++) { const a = k * 2.1; ik.chair(x + Math.cos(a) * 0.85, z + Math.sin(a) * 0.85, Math.atan2(-Math.cos(a), -Math.sin(a)), { color: '#2f4f8f' }); } }
    // vending and a bottle filler
    ik.fridge(XW + 0.4, 293.0, 0.9, -PI / 2 + PI); ik.fridge(XW + 0.4, 294.0, 0.9, PI / 2);
    ik.box('chrome', XE - 0.3, 0.8, 304.2, XE, 1.6, 305.0, { color: C.chrome }); ik.box('glow', XE - 0.305, 1.35, 304.45, XE - 0.3, 1.5, 304.75, { color: hc('#7fd0ff', 2) });
    for (const [x, z] of [[XW + 0.6, 307.2], [XE - 0.6, 284.4], [XE - 0.6, 302.3], [XW + 0.6, ZN + 0.7]]) ik.plant(x, z, { s: 1.2 });
    for (const [x, z] of [[XW + 0.5, 297.0], [XE - 0.45, 308.6]]) ik.bin(x, z, { color: C.navy });
    // hanging wayfinding over the corridor
    ik.text('', 449.0, 3.75, 307.6, { w: 3.8, h: 0.42, bg: C.navy, fg: '#efe3c4', lines: ['TRACK · FITNESS  ↑     GYM 1–3  →'], size: 0.55, weight: 600 });
    ik.text('', 449.0, 3.75, 307.62, { w: 3.8, h: 0.42, bg: C.navy, fg: '#efe3c4', lines: ['←  ENTRANCE · MEMBER SERVICES'], size: 0.55, weight: 600, ry: PI });
    for (const x of [447.3, 450.7]) ik.tube('metal', [x, 3.96, 307.61], [x, CB, 307.61], 0.01, 4, { color: '#888' });
  }

  // ---- the stair up to the track and fitness (blue rails), and the lift
  {
    const x0 = 446.6, x1 = 448.6, z0 = 295.5, z1 = 304.5;
    ik.stairs(x0, z0, x1, z1, 0, U, '-z', { mat: TERR, color: '#e6e1d7', rail: false });
    // stringers (navy) and blue rails with glass on both sides
    for (const x of [x0 - 0.06, x1 + 0.06]) {
      ik.quad(NAVY, [x, 0, z1], [x, 0.3, z1], [x, U + 0.02, z0], [x, U - 0.3, z0], C.navyD);
      ik.quad(NAVY, [x, 0.3, z1], [x, 0, z1], [x, U - 0.3, z0], [x, U + 0.02, z0], C.navyD);
      ik.tube(BLUEM, [x, 1.0, z1], [x, U + 1.0, z0], 0.035, 8, { color: C.blue });
      for (let k = 0; k <= 6; k++) { const f = k / 6, z = z1 + (z0 - z1) * f, y = U * f; ik.tube(BLUEM, [x, y, z], [x, y + 1.0, z], 0.025, 6, { color: C.blue }); }
      ik.quad('glass', [x, 0.15, z1], [x, U + 0.15, z0], [x, U + 0.92, z0], [x, 0.92, z1]);
      ik.solid([[x - 0.12, z0 - 0.3], [x + 0.12, z0 - 0.3], [x + 0.12, z1], [x - 0.12, z1]], -0.3, U + 1.0);
    }
    ik.solidBox(x0 - 0.1, z0 - 0.4, x1 + 0.1, z0, 0, CB);   // can't walk in under the top of the stair
    // the lift
    const ex0 = 449.6, ex1 = 452.2, ez0 = 296.0, ez1 = 298.6;
    for (const y0 of [0, U]) {
      const y1 = y0 + (y0 ? CU - U : CB);
      ik.box(PAINT, ex0, y0, ez0, ex1, y1, ez1, { color: '#dcd8ce' });
      ik.box('chrome', ex0 + 0.45, y0, ez1, ex1 - 0.45, y0 + 2.3, ez1 + 0.03, { color: '#b7bbc0' });
      ik.box(BLK, ex0 + 1.29, y0, ez1 + 0.03, ex0 + 1.31, y0 + 2.3, ez1 + 0.035, { color: '#4a4d52' });
      ik.box('glow', ex1 - 0.32, y0 + 1.1, ez1 + 0.03, ex1 - 0.24, y0 + 1.2, ez1 + 0.04, { color: hc('#ffd27a', 2) });
      ik.solidBox(ex0, ez0, ex1, ez1 + 0.05, y0, y1);
    }
    ik.spot('crce-lift', 450.9, 299.5, 'Call the lift', (g) => toast(g, 'Elevator', 'The button lights up. Somewhere above, a treadmill beeps. The stairs are right there (and it is a gym).', 3800), { r: 1.3 });
    ik.spot('crce-lift-up', 450.9, 299.5, 'Call the lift', (g) => toast(g, 'Elevator', 'It is coming. Eventually. The track is right behind you.', 3400), { r: 1.3, y: U });
  }

  // ================================================================== THE GYM (three courts)
  {
    // floor: maple, with court lines and dark-teal keys and borders
    ik.floor(MAPLE, GX0, GZ0, GX1, GZ1, 0, { color: '#f7dfb2' });
    const Y = 0.004, line = (x0, z0, x1, z1, w = 0.05, col = '#f8f8f4') => { const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2; ik.quad(MAPLE, [x0 - nx, Y + 0.001, z0 - nz], [x0 + nx, Y + 0.001, z0 + nz], [x1 + nx, Y + 0.001, z1 + nz], [x1 - nx, Y + 0.001, z1 - nz], col); };
    const fillQ = (x0, z0, x1, z1, col, y = Y) => ik.quad(MAPLE, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col);
    const arc = (cx, cz, r, a0, a1, n = 20, w = 0.05, col) => { for (let k = 0; k < n; k++) { const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + 1) / n; line(cx + Math.cos(t0) * r, cz + Math.sin(t0) * r, cx + Math.cos(t1) * r, cz + Math.sin(t1) * r, w, col); } };
    // a dark-teal border band round the whole floor
    fillQ(GX0, GZ0, GX1, GZ0 + 1.2, C.teal); fillQ(GX0, GZ1 - 1.2, GX1, GZ1, C.teal); fillQ(GX0, GZ0 + 1.2, GX0 + 1.0, GZ1 - 1.2, C.teal); fillQ(GX1 - 1.0, GZ0 + 1.2, GX1, GZ1 - 1.2, C.teal);
    const CX = (GX0 + GX1) / 2, CL = 13.4;    // court half-length
    for (const cz of [281.3, 298.0, 314.7]) {
      const z0 = cz - 7.3, z1 = cz + 7.3, x0 = CX - CL, x1 = CX + CL;
      line(x0, z0, x1, z0); line(x1, z0, x1, z1); line(x1, z1, x0, z1); line(x0, z1, x0, z0); line(CX, z0, CX, z1);
      arc(CX, cz, 1.8, 0, 2 * PI, 24); fillQ(CX - 0.6, cz - 0.6, CX + 0.6, cz + 0.6, C.tealL, Y + 0.0005);
      for (const sd of [-1, 1]) {
        const bx = sd < 0 ? x0 : x1, kx = bx - sd * 5.8;
        fillQ(Math.min(bx, kx), cz - 2.45, Math.max(bx, kx), cz + 2.45, C.teal);
        line(bx, cz - 2.45, kx, cz - 2.45); line(bx, cz + 2.45, kx, cz + 2.45); line(kx, cz - 2.45, kx, cz + 2.45);
        arc(kx, cz, 1.8, sd < 0 ? -PI / 2 : PI / 2, sd < 0 ? PI / 2 : 3 * PI / 2, 14);
        const hx = bx - sd * 1.575;
        arc(hx, cz, 6.75, sd < 0 ? -1.37 : PI - 1.37, sd < 0 ? 1.37 : PI + 1.37, 28);
        line(bx, cz - 6.6, hx + Math.cos(sd < 0 ? -1.37 : PI + 1.37) * 6.75 * 0 + (sd < 0 ? 1.2 : -1.2), cz - 6.6); line(bx, cz + 6.6, hx + (sd < 0 ? 1.2 : -1.2), cz + 6.6);
      }
    }
    // volleyball lines on the middle court (blue)
    { const cz = 298.0; for (const [a, b] of [[[CX - 9, cz - 4.5], [CX + 9, cz - 4.5]], [[CX - 9, cz + 4.5], [CX + 9, cz + 4.5]], [[CX - 9, cz - 4.5], [CX - 9, cz + 4.5]], [[CX + 9, cz - 4.5], [CX + 9, cz + 4.5]], [[CX - 3, cz - 4.5], [CX - 3, cz + 4.5]], [[CX + 3, cz - 4.5], [CX + 3, cz + 4.5]]]) line(a[0], a[1], b[0], b[1], 0.05, '#2b62b8'); }
    // walls: white block, dark-teal wainscot
    const gwall = (x0, z0, x1, z1, inward, wins) => {
      ik.wall({ preset: 'plaster', color: C.block, tile: 0.8 }, x0, z0, x1, z1, 0, GR + 0.1, { thick: 0.4, color: C.block, window: 'window', openings: wins });
      const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      const off = 0.205;
      vquad(PAINT, x0 + inward[0] * off, z0 + inward[1] * off, x1 + inward[0] * off, z1 + inward[1] * off, 0, 2.4, C.teal, inward);
      vquad(PAINT, x0 + inward[0] * off, z0 + inward[1] * off, x1 + inward[0] * off, z1 + inward[1] * off, 2.4, 2.5, C.tealL, inward);
      void ux; void uz;
    };
    const eBays = Array.from({ length: 11 }, (_, i) => 266.0 + (61.5 / 11) * (i + 0.5));
    gwall(GX1 + 0.2, GZ1 + 0.2, GX1 + 0.2, GZ0 - 0.2, [-1, 0], eBays.map(zc => ({ at: GZ1 + 0.2 - zc - 1.0, w: 2.0, y0: 6.6, y1: 9.5 })));
    const sBays = Array.from({ length: 6 }, (_, i) => 458.0 + (33.3 / 6) * (i + 0.5));
    gwall(GX0 - 0.2, GZ1 + 0.2, GX1 + 0.2, GZ1 + 0.2, [0, -1], sBays.filter(x => x > GX0 + 1.2).map(xc => ({ at: xc - (GX0 - 0.2) - 1.0, w: 2.0, y0: 6.6, y1: 9.5 })));
    gwall(GX1 + 0.2, GZ0 - 0.2, GX0 - 0.2, GZ0 - 0.2, [0, 1], []);
    // west wall's gym face: teal wainscot over the corridor wall, below the track level
    vquad(PAINT, GX0 + 0.005, GZ0, GX0 + 0.005, 281.0, 0, 2.4, C.teal, [1, 0]); vquad(PAINT, GX0 + 0.005, 283.6, GX0 + 0.005, 299.0, 0, 2.4, C.teal, [1, 0]); vquad(PAINT, GX0 + 0.005, 301.6, GX0 + 0.005, GZ1, 0, 2.4, C.teal, [1, 0]);
    // window mullions (white) in the clerestory
    for (const zc of eBays) for (const f of [0.5]) { ik.box(PAINT, GX1 - 0.02, 6.6, zc - 0.03, GX1 + 0.02, 9.5, zc + 0.03, { color: C.white }); ik.box(PAINT, GX1 - 0.02, 7.6 + f * 0.0, zc - 1.0, GX1 + 0.02, 7.66, zc + 1.0, { color: C.white }); ik.box(PAINT, GX1 - 0.02, 8.55, zc - 1.0, GX1 + 0.02, 8.61, zc + 1.0, { color: C.white }); }
    for (const xc of sBays) if (xc > GX0 + 1.2) { ik.box(PAINT, xc - 0.03, 6.6, GZ1 - 0.02, xc + 0.03, 9.5, GZ1 + 0.02, { color: C.white }); ik.box(PAINT, xc - 1.0, 7.6, GZ1 - 0.02, xc + 1.0, 7.66, GZ1 + 0.02, { color: C.white }); ik.box(PAINT, xc - 1.0, 8.55, GZ1 - 0.02, xc + 1.0, 8.61, GZ1 + 0.02, { color: C.white }); }
    // roof: light wood deck, black purlins, black steel trusses spanning east-west, round high-bay pendants
    ik.ceiling({ preset: 'wood', rough: 0.7, tile: 2.4 }, GX0 - 1.3, GZ0, GX1, GZ1, GR, { color: '#d8b98c' });
    ik.ceilZone(rect(GX0, GZ0, GX1, GZ1), 10.2);
    for (let z = GZ0 + 1.5; z < GZ1; z += 1.8) box(BLK, GX0 - 1.3, GR - 0.22, z - 0.05, GX1, GR - 0.02, z + 0.05, '#1a1c1f');
    const TZ = []; for (let z = GZ0 + 3.0; z < GZ1 - 1; z += 6.0) TZ.push(z);
    for (const z of TZ) {
      const yb = 10.25, yt = 11.95, n = 16;
      box(BLK, GX0 - 1.3, yt - 0.18, z - 0.13, GX1, yt, z + 0.13, '#17191c');
      box(BLK, GX0 - 1.3, yb, z - 0.11, GX1, yb + 0.16, z + 0.11, '#17191c');
      for (let k = 0; k <= n; k++) {
        const x = GX0 - 1.3 + (GX1 - GX0 + 1.3) * k / n;
        box(BLK, x - 0.06, yb + 0.16, z - 0.06, x + 0.06, yt - 0.18, z + 0.06, '#17191c');
        if (k < n) { const xn = GX0 - 1.3 + (GX1 - GX0 + 1.3) * (k + 1) / n; ik.geo(BLK, new THREE.BoxGeometry(Math.hypot(xn - x, yt - yb - 0.34), 0.08, 0.08).rotateZ((k % 2 ? 1 : -1) * Math.atan2(yt - yb - 0.34, xn - x)), (x + xn) / 2, (yb + yt) / 2, z, { color: '#17191c' }); }
      }
    }
    for (let i = 0; i < TZ.length - 1; i++) for (const x of [464.0, 470.5, 477.0, 483.5]) {
      const z = (TZ[i] + TZ[i + 1]) / 2;
      ik.tube('metal', [x, GR - 0.2, z], [x, 9.9, z], 0.01, 4, { color: '#555' });
      ik.geo('metal', new THREE.CylinderGeometry(0.16, 0.42, 0.42, 18, 1, true), x, 9.7, z, { color: '#c9ccd0' });
      ik.geo('glow', new THREE.CircleGeometry(0.38, 18).rotateX(PI / 2), x, 9.5, z, { color: hc('#f4f7ff', 4.2) });
    }
    // ceiling-hung glass backboards on steel frames, orange rims and nets
    const hoop = (bx, cz, dir) => {
      const fx = bx + dir * 0.0;
      ik.box('glass', fx - 0.02, 2.9, cz - 0.9, fx + 0.02, 3.95, cz + 0.9, {});
      for (const [y0, y1, z0, z1] of [[2.88, 2.93, cz - 0.92, cz + 0.92], [3.92, 3.97, cz - 0.92, cz + 0.92], [2.88, 3.97, cz - 0.92, cz - 0.87], [2.88, 3.97, cz + 0.87, cz + 0.92], [3.0, 3.03, cz - 0.3, cz + 0.3], [3.0, 3.45, cz - 0.3, cz - 0.27], [3.0, 3.45, cz + 0.27, cz + 0.3], [3.42, 3.45, cz - 0.3, cz + 0.3]]) box(PAINT, fx - 0.025, y0, z0, fx + 0.025, y1, z1, y0 > 2.95 && y1 < 3.5 ? '#f2f2f2' : '#1a1c1f');
      ik.geo('metal', new THREE.TorusGeometry(0.23, 0.012, 6, 20).rotateX(PI / 2), fx + dir * 0.38, 3.05, cz, { color: '#ff5f05' });
      ik.geo('fabric', new THREE.CylinderGeometry(0.22, 0.14, 0.42, 12, 1, true), fx + dir * 0.38, 2.84, cz, { color: '#f4f4f4' });
      // the hanging frame up to the truss
      for (const dz of [-0.7, 0.7]) { ik.tube(BLK, [fx - dir * 0.05, 3.95, cz + dz], [fx - dir * 0.05, 10.25, cz + dz * 0.6], 0.05, 6, { color: '#1a1c1f' }); ik.tube(BLK, [fx - dir * 0.05, 3.95, cz + dz], [fx - dir * 2.6, 10.25, cz + dz * 0.5], 0.035, 6, { color: '#1a1c1f' }); }
      ik.box(PAINT, fx - dir * 0.1 - 0.05, 3.95, cz - 0.75, fx - dir * 0.1 + 0.05, 4.05, cz + 0.75, { color: '#1a1c1f' });
    };
    for (const cz of [281.3, 298.0, 314.7]) { hoop(CX - CL + 1.2, cz, 1); hoop(CX + CL - 1.2, cz, -1); }
    // volleyball net across the middle court
    { const cz = 298.0; for (const z of [cz - 5.2, cz + 5.2]) { ik.cyl('metal', CX, 0, z, 0.05, 0.05, 2.55, { color: '#c9ccd0' }); ik.cyl('metal', CX, 0, z, 0.2, 0.2, 0.04, { color: '#555' }); ik.solidCircle(CX, z, 0.1, 0, 2.6); }
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 0.95), new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
      nm.position.set(CX, 2.43 - 0.475, cz); nm.rotation.y = PI / 2; W.add(nm);
      ik.box('fabric', CX - 0.02, 2.39, cz - 5.2, CX + 0.02, 2.45, cz + 5.2, { color: '#f4f4f4' }); }
    // three scoreboards hung from the trusses over the west side of each court
    for (const [cz, a, b] of [[281.3, 42, 39], [298.0, 21, 18], [314.7, 11, 15]]) {
      const x = GX0 + 2.6;
      ik.box(BLK, x - 0.15, 6.4, cz - 1.7, x + 0.15, 7.9, cz + 1.7, { color: '#101114' });
      ik.text('', x + 0.16, 7.15, cz, { w: 3.2, h: 1.3, bg: '#0b0c0f', glow: 1.5, ry: PI / 2, lines: [''], draw: (g, Wd, H) => {
        g.fillStyle = '#ff5f05'; g.font = `800 ${H * 0.16}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('HOME', Wd * 0.25, H * 0.2); g.fillText('GUEST', Wd * 0.75, H * 0.2);
        g.fillStyle = '#ffd34a'; g.font = `700 ${H * 0.42}px "Courier New", monospace`; g.fillText(String(a), Wd * 0.25, H * 0.58); g.fillText(String(b), Wd * 0.75, H * 0.58);
        g.fillStyle = '#7cff8a'; g.font = `700 ${H * 0.2}px "Courier New", monospace`; g.fillText('11:47', Wd * 0.5, H * 0.88);
      } });
      for (const dz of [-1.2, 1.2]) ik.tube('metal', [x, 7.9, cz + dz], [x, 10.25, cz + dz], 0.015, 4, { color: '#444' });
    }
    // floor zone for the gym and its doorways from the corridor
    ik.floorZone(rect(GX0, GZ0, GX1, GZ1), 0);
    for (const z of [281.0, 299.0]) ik.floorZone(rect(XE - 0.1, z, GX0 + 0.1, z + 2.6), 0);
    // a ball cart and benches along the west wall
    for (const z of [289.0, 306.4]) { ik.box(BLK, GX0 + 0.4, 0, z - 1.6, GX0 + 0.9, 0.45, z + 1.6, { color: '#2b2e33' }); ik.box(WOOD, GX0 + 0.35, 0.45, z - 1.6, GX0 + 0.95, 0.5, z + 1.6, { color: C.maple }); ik.solidBox(GX0 + 0.35, z - 1.6, GX0 + 0.95, z + 1.6, 0, 0.5); }
    ik.box('metal', GX0 + 0.5, 0.15, 303.0, GX0 + 1.4, 0.95, 304.4, { color: '#5a5f66' });
    for (let k = 0; k < 6; k++) ik.geo('leather', new THREE.SphereGeometry(0.12, 10, 8), GX0 + 0.75 + (k % 2) * 0.35, 1.05, 303.3 + Math.floor(k / 2) * 0.42, { color: '#c4561f' });
    ik.solidBox(GX0 + 0.5, 303.0, GX0 + 1.4, 304.4, 0, 1.0);
  }

  // ================================================================== THE AQUATIC CENTER
  // the free-form pool (Catmull-Rom through control points), its beach on the east, the spa, the slide tower
  const POOLC = [[416.6, 305.0], [418.8, 301.4], [423.6, 300.6], [428.2, 301.9], [432.3, 301.0], [435.7, 303.6], [435.9, 309.2], [434.4, 314.6], [430.0, 317.5], [424.4, 316.6], [420.0, 317.6], [416.7, 314.2]];
  const POOL = (() => { const out = [], n = POOLC.length, S = 7; for (let i = 0; i < n; i++) { const p0 = POOLC[(i - 1 + n) % n], p1 = POOLC[i], p2 = POOLC[(i + 1) % n], p3 = POOLC[(i + 2) % n]; for (let s = 0; s < S; s++) { const t = s / S, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); } } return out; })();
  const PD = -1.15, BX0 = 429.0, BX1 = 436.6;       // pool depth (3'9"), the beach ramp from x BX0 (deep) to BX1 (dry)
  const beachY = (x) => PD + (0 - PD) * Math.max(0, Math.min(1, (x - BX0) / (BX1 - BX0)));
  const poolFloorY = (x, z) => (x > BX0 && z > 300.5 && z < 318.0) ? beachY(x) : PD;
  const SPA = { x: 411.4, z: 302.0, r: 2.35 }, SPA_N = 28;
  const SPAR = Array.from({ length: SPA_N }, (_, k) => [SPA.x + Math.cos(k / SPA_N * 2 * PI) * SPA.r, SPA.z + Math.sin(k / SPA_N * 2 * PI) * SPA.r]);
  const BENCH = [];
  const SLIDE_TOP = 5.0;
  const inPool = (x, z) => pip(x, z, POOL), inSpa = (x, z) => Math.hypot(x - SPA.x, z - SPA.z) < SPA.r;
  {
    // ---- walls: the south and west faces are the outside walls (windows as on the outside), the north the glass
    // wall with blue graphics, the east the corridor wall (built above); white block over a blue tile wainscot
    const sBay = Array.from({ length: 6 }, (_, i) => 405.5 + (33.9 / 6) * (i + 0.5));
    const wBay = Array.from({ length: 4 }, (_, i) => 296.6 + (23.4 / 4) * (i + 0.5));
    const PW = { preset: 'plaster', color: '#f1f0ec', tile: 1.2 };
    for (const [ya, yb, w0, w1] of [[0, 4.0, 1.35, 2.95], [4.0, PC, 5.0, 7.75]]) ik.wall(PW, PX1 + 0.2, PZ1 + 0.2, PX0 - 0.25, PZ1 + 0.2, ya, yb, { thick: 0.4, color: '#f1f0ec', window: 'window', openings: sBay.map(xc => ({ at: PX1 + 0.2 - xc - 1.0, w: 2.0, y0: w0, y1: w1 })) });
    for (const [ya, yb, w0, w1] of [[0, 4.0, 1.35, 2.95], [4.0, PC, 5.0, 7.75]]) ik.wall(PW, PX0 - 0.25, PZ1 + 0.2, PX0 - 0.25, PZ0 - 0.2, ya, yb, { thick: 0.5, color: '#f1f0ec', window: 'window', openings: wBay.map(zc => ({ at: PZ1 + 0.2 - zc - 1.0, w: 2.0, y0: w0, y1: w1 })) });
    ik.wall(PW, PX0 - 0.25, PZ0 - 0.2, PX1 + 0.2, PZ0 - 0.2, 0, PC, { thick: 0.4, color: '#f1f0ec' });
    for (const xc of sBay) for (const [y0, y1] of [[1.35, 2.95], [5.0, 7.75]]) { ik.box(PAINT, xc - 0.03, y0, PZ1 - 0.02, xc + 0.03, y1, PZ1 + 0.02, { color: C.white }); for (let k = 1; k < (y1 - y0 > 2 ? 3 : 2); k++) { const y = y0 + (y1 - y0) * k / (y1 - y0 > 2 ? 3 : 2); ik.box(PAINT, xc - 1.0, y - 0.03, PZ1 - 0.02, xc + 1.0, y + 0.03, PZ1 + 0.02, { color: C.white }); } }
    for (const zc of wBay) for (const [y0, y1] of [[1.35, 2.95], [5.0, 7.75]]) { ik.box(PAINT, PX0 - 0.02, y0, zc - 0.03, PX0 + 0.02, y1, zc + 0.03, { color: C.white }); for (let k = 1; k < (y1 - y0 > 2 ? 3 : 2); k++) { const y = y0 + (y1 - y0) * k / (y1 - y0 > 2 ? 3 : 2); ik.box(PAINT, PX0 - 0.02, y - 0.03, zc - 1.0, PX0 + 0.02, y + 0.03, zc + 1.0, { color: C.white }); } }
    // blue tile wainscot (south, west, east faces), with a white cap
    const wains = (ax, az, bx, bz, face) => { vquad('tile', ax, az, bx, bz, 0, 1.2, '#4f9fd4', face); vquad(PAINT, ax + face[0] * 0.01, az + face[1] * 0.01, bx + face[0] * 0.01, bz + face[1] * 0.01, 1.2, 1.27, C.white, face); };
    wains(PX0, PZ1 - 0.01, PX1, PZ1 - 0.01, [0, -1]); wains(PX0 + 0.01, PZ0, PX0 + 0.01, PZ1, [1, 0]);
    wains(PX1 - 0.01, PZ0, PX1 - 0.01, 302.4, [-1, 0]); wains(PX1 - 0.01, 305.0, PX1 - 0.01, 307.0, [-1, 0]); wains(PX1 - 0.01, 316.6, PX1 - 0.01, PZ1, [-1, 0]);
    // the north wall: tile to 2.4 m, then frosted glass with blue wave graphics, lit from behind
    vquad('tile', PX0, PZ0 + 0.01, PX1, PZ0 + 0.01, 0, 2.4, '#4f9fd4', [0, 1]);
    {
      const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 512; const g = cv.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#eaf6fb'); gr.addColorStop(1, '#cfe9f5'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
      for (let b = 0; b < 5; b++) {
        g.beginPath(); g.moveTo(0, 512);
        for (let x = 0; x <= 2048; x += 16) g.lineTo(x, 300 - b * 48 + Math.sin(x / (180 + b * 40) + b * 1.7) * (40 + b * 6));
        g.lineTo(2048, 512); g.closePath(); g.fillStyle = ['#7cc4e8', '#4da6dc', '#2f86cc', '#1f66b0', '#174f93'][b]; g.globalAlpha = 0.55; g.fill();
      }
      g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; for (let x = 0; x < 2048; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
      for (let y = 0; y < 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const me = new THREE.Mesh(new THREE.PlaneGeometry(PX1 - PX0, 5.6), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(1.05) }));
      me.position.set((PX0 + PX1) / 2, 2.4 + 2.8, PZ0 + 0.02); W.add(me);
      for (let x = PX0 + 2.0; x < PX1; x += 4.1) ik.box(PAINT, x - 0.05, 2.4, PZ0 + 0.02, x + 0.05, 8.0, PZ0 + 0.08, { color: C.white });
      ik.box(PAINT, PX0, 2.35, PZ0 + 0.02, PX1, 2.45, PZ0 + 0.1, { color: C.white }); ik.box(PAINT, PX0, 7.95, PZ0 + 0.02, PX1, 8.05, PZ0 + 0.1, { color: C.white });
    }
    // the east wall's pool face above: the track windows (white mullions), and the viewing window from the corridor
    for (let k = 0; k < 6; k++) { const z0 = PZ0 + 0.8 + k * 3.65; for (const z of [z0, z0 + 1.5, z0 + 3.0]) ik.box(PAINT, PX1 - 0.02, 5.55, z - 0.03, PX1 + 0.02, 8.55, z + 0.03, { color: C.white }); ik.box(PAINT, PX1 - 0.02, 7.05, z0, PX1 + 0.02, 7.1, z0 + 3.0, { color: C.white }); }
    for (let z = 307.0; z <= 316.6; z += 1.6) ik.box(PAINT, PX1 - 0.02, 0.95, z - 0.03, PX1 + 0.02, 2.6, z + 0.03, { color: C.white });
    // ceiling: white deck, blue-painted steel trusses spanning north-south
    ik.ceiling(PAINT, PX0, PZ0, PX1, PZ1, PC, { color: '#eef1f3' });
    ik.ceilZone(rect(PX0, PZ0, PX1, PZ1), 7.6);
    for (const x of [411.15, 416.8, 422.45, 428.1, 433.75]) {
      const yb = 7.6, yt = 8.85, n = 10, TB = { ...BLUEM, color: '#2f72c0' };
      box(TB, x - 0.12, yt - 0.16, PZ0, x + 0.12, yt, PZ1, '#2f72c0'); box(TB, x - 0.1, yb, PZ0, x + 0.1, yb + 0.14, PZ1, '#2f72c0');
      for (let k = 0; k <= n; k++) { const z = PZ0 + (PZ1 - PZ0) * k / n; box(TB, x - 0.05, yb + 0.14, z - 0.05, x + 0.05, yt - 0.16, z + 0.05, '#2f72c0'); if (k < n) { const zn = PZ0 + (PZ1 - PZ0) * (k + 1) / n; ik.geo(TB, new THREE.BoxGeometry(0.07, 0.07, Math.hypot(zn - z, yt - yb - 0.3)).rotateX((k % 2 ? 1 : -1) * Math.atan2(yt - yb - 0.3, zn - z)), x, (yb + yt) / 2, (z + zn) / 2, { color: '#2f72c0' }); } }
      for (const z of [301.0, 308.3, 315.6]) { ik.geo('metal', new THREE.CylinderGeometry(0.2, 0.5, 0.35, 18, 1, true), x + 2.8, 8.2, z, { color: '#dfe3e6' }); ik.geo('glow', new THREE.CircleGeometry(0.46, 18).rotateX(PI / 2), x + 2.8, 8.03, z, { color: hc('#eef6ff', 4.0) }); ik.tube('metal', [x + 2.8, 8.37, z], [x + 2.8, PC, z], 0.01, 4, { color: '#777' }); }
    }
    for (let x = PX0 + 1.0; x < PX1; x += 2.2) box(TB0(), x - 0.04, PC - 0.18, PZ0, x + 0.04, PC - 0.02, PZ1, '#2f72c0');

    // ---- the deck (sand-coloured tile), with the pool and spa cut out; zones by rows
    polyFill('tile', rect(PX0, PZ0, PX1, PZ1), 0, C.tile, false, [POOL.slice().reverse(), SPAR.slice().reverse()]);
    for (let z = PZ0; z < PZ1 - 1e-6; z += 0.25) {
      const zc = z + 0.125; let s = null;
      for (let x = PX0; x <= PX1 + 1e-6; x += 0.25) {
        const xc = x + 0.125, ok = x < PX1 - 1e-6 && !inPool(xc, zc) && !inSpa(xc, zc);
        if (ok && s === null) s = x;
        if (!ok && s !== null) { ik.floorZone(rect(s, z, x, z + 0.25), 0); s = null; }
      }
    }
    ik.floorZone(rect(PX1 - 0.1, 302.4, XW + 0.1, 305.0), 0);   // the doorway from the corridor
    // depth markers and NO DIVING tiles on the deck edge
    const flat = (str, x, z, ry, w = 1.1, h = 0.26, fg = '#13294b', lines) => { const me = ik.text(str, x, 0.008, z, { w, h, bg: '#f4f1ea', fg, ry, lines, weight: 800, size: lines ? 0.38 : 0.7 }); me.rotation.x = -PI / 2; me.rotation.order = 'YXZ'; me.rotation.y = ry; return me; };
    flat('', 419.0, 299.7, 0, 1.2, 0.36, '#13294b', ['3 FT 9 IN', 'NO DIVING']); flat('', 430.5, 318.3, PI, 1.2, 0.36, '#13294b', ['3 FT 9 IN', 'NO DIVING']); flat('', 415.3, 309.6, -PI / 2, 1.2, 0.36, '#c0392b', ['NO DIVING', '3 FT 9 IN']);
    flat('ZERO DEPTH', 437.6, 309.0, PI / 2, 1.6, 0.26);

    // ---- the pool: floor following the beach, tile walls, coping, a dark-blue tile line under the coping
    {
      const st = 0.5, xs = POOL.map(p => p[0]), zs = POOL.map(p => p[1]);
      const x0 = Math.floor(Math.min(...xs) / st) * st, x1 = Math.max(...xs), z0 = Math.floor(Math.min(...zs) / st) * st, z1 = Math.max(...zs);
      for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) {
        if (![[x, z], [x + st, z], [x, z + st], [x + st, z + st], [x + st / 2, z + st / 2]].some(([a, b]) => inPool(a, b))) continue;
        ik.quad({ preset: 'tile', tile: 0.6 }, [x, poolFloorY(x, z), z], [x, poolFloorY(x, z + st), z + st], [x + st, poolFloorY(x + st, z + st), z + st], [x + st, poolFloorY(x + st, z), z], '#a9e3f0');
      }
      // lane-style dark tile lines on the floor (decoration) and the beach's edge strip
      for (const z of [305.5, 309.0, 312.5]) ik.quad({ preset: 'tile', tile: 0.6 }, [418.5, PD + 0.004, z - 0.12], [418.5, PD + 0.004, z + 0.12], [428.5, PD + 0.004, z + 0.12], [428.5, PD + 0.004, z - 0.12], '#2a6fb0');
      const n = POOL.length;
      for (let i = 0; i < n; i++) {
        const a = POOL[i], b = POOL[(i + 1) % n], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const ya = poolFloorY(a[0], a[1]), yb = poolFloorY(b[0], b[1]);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
        const out = inPool(mx + nx * 0.2, mz + nz * 0.2) ? [-nx, -nz] : [nx, nz];   // outward (into the deck)
        const beach = mx > BX0 + 1.8;
        const T6 = { preset: 'tile', tile: 0.6, side: 'double' }, sh = Math.min(ya, yb) > -0.2;
        // the tile wall from the floor up (a dark-blue band under the coping), both sides
        if (Math.min(ya, yb) < -0.17) ik.quad(T6, [a[0], Math.min(ya, -0.16), a[1]], [b[0], Math.min(yb, -0.16), b[1]], [b[0], -0.16, b[1]], [a[0], -0.16, a[1]], '#bfeaf3');
        if (Math.min(ya, yb) < -0.02) ik.quad(T6, [a[0], Math.max(Math.min(ya, -0.01), -0.16), a[1]], [b[0], Math.max(Math.min(yb, -0.01), -0.16), b[1]], [b[0], -0.01, b[1]], [a[0], -0.01, a[1]], sh ? '#bfeaf3' : '#1f4f8f');
        // coping (cream bullnose) on the deck
        ik.quad(PAINT, [a[0], 0.012, a[1]], [a[0] + out[0] * 0.34, 0.012, a[1] + out[1] * 0.34], [b[0] + out[0] * 0.34, 0.012, b[1] + out[1] * 0.34], [b[0], 0.012, b[1]], '#f3eee2');
        ik.quad(PAINT, [b[0], 0.012, b[1]], [b[0] + out[0] * 0.34, 0.012, b[1] + out[1] * 0.34], [a[0] + out[0] * 0.34, 0.012, a[1] + out[1] * 0.34], [a[0], 0.012, a[1]], '#f3eee2');
        // you climb out at the shallow end of the beach; elsewhere the pool wall stops you
        if (Math.min(ya, yb) < -0.42 || !beach) ik.solid([[a[0] - out[0] * 0.05, a[1] - out[1] * 0.05], [b[0] - out[0] * 0.05, b[1] - out[1] * 0.05], [b[0] + out[0] * 0.35, b[1] + out[1] * 0.35], [a[0] + out[0] * 0.35, a[1] + out[1] * 0.35]], -1.6, 0);
      }
      ik.floorZone(POOL, PD);
      ik.ramps.push({ x0: BX0, z0: 300.5, x1: BX1, z1: 318.0, axis: 'x', neg: false, y0: PD, y1: 0 });
    }
    // the bubble bench: a submerged ledge along the south-west curve, bubbling
    {
      const pts = POOL.filter(([x, z]) => z > 314.0 && x > 417.6 && x < 427.0).sort((p, q) => p[0] - q[0]);
      const inner = pts.map(([x, z]) => [x, z - 0.75]);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], c = inner[i + 1], d = inner[i];
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [a[0], -0.55, a[1]], [d[0], -0.55, d[1]], [c[0], -0.55, c[1]], [b[0], -0.55, b[1]], '#d6f2f7');
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [d[0], PD, d[1]], [d[0], -0.55, d[1]], [c[0], -0.55, c[1]], [c[0], PD, c[1]], '#bfeaf3');
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [c[0], PD, c[1]], [c[0], -0.55, c[1]], [d[0], -0.55, d[1]], [d[0], PD, d[1]], '#bfeaf3');
        BENCH.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]);
      }
      ik.floorZone([...pts, ...inner.slice().reverse()], -0.55);
    }
    // the spa: sunken round tub, a seat ledge, coping, jets
    {
      const n = SPA_N, R = SPA.r, Ri = 1.55;
      for (let k = 0; k < n; k++) {
        const t0 = k / n * 2 * PI, t1 = (k + 1) / n * 2 * PI;
        const A = [SPA.x + Math.cos(t0) * R, SPA.z + Math.sin(t0) * R], B = [SPA.x + Math.cos(t1) * R, SPA.z + Math.sin(t1) * R];
        const a = [SPA.x + Math.cos(t0) * Ri, SPA.z + Math.sin(t0) * Ri], b = [SPA.x + Math.cos(t1) * Ri, SPA.z + Math.sin(t1) * Ri];
        const Ao = [SPA.x + Math.cos(t0) * (R + 0.4), SPA.z + Math.sin(t0) * (R + 0.4)], Bo = [SPA.x + Math.cos(t1) * (R + 0.4), SPA.z + Math.sin(t1) * (R + 0.4)];
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [B[0], -0.15, B[1]], [A[0], -0.15, A[1]], [A[0], 0.0, A[1]], [B[0], 0.0, B[1]], '#1f4f8f');
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [B[0], -0.5, B[1]], [A[0], -0.5, A[1]], [A[0], -0.15, A[1]], [B[0], -0.15, B[1]], '#9fdcec');
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [A[0], -0.5, A[1]], [B[0], -0.5, B[1]], [b[0], -0.5, b[1]], [a[0], -0.5, a[1]], '#d6f2f7');
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [b[0], -0.95, b[1]], [a[0], -0.95, a[1]], [a[0], -0.5, a[1]], [b[0], -0.5, b[1]], '#9fdcec');
        ik.quad({ preset: 'tile', tile: 0.6, side: 'double' }, [a[0], -0.95, a[1]], [b[0], -0.95, b[1]], [SPA.x, -0.95, SPA.z], [SPA.x, -0.95, SPA.z], '#a9e3f0');
        ik.quad(PAINT, [A[0], 0.014, A[1]], [Ao[0], 0.014, Ao[1]], [Bo[0], 0.014, Bo[1]], [B[0], 0.014, B[1]], '#f3eee2');
        if (k % 4 === 0) ik.geo('glow', new THREE.CircleGeometry(0.06, 8), (A[0] + B[0]) / 2 + (SPA.x - (A[0] + B[0]) / 2) * 0.01, -0.32, (A[1] + B[1]) / 2 + (SPA.z - (A[1] + B[1]) / 2) * 0.01, { ry: -t0 - PI / 2, color: hc('#bff4ff', 2.0) });
        ik.floorZone([a, A, B, b], -0.5);
      }
      ik.floorZone(Array.from({ length: 16 }, (_, k) => [SPA.x + Math.cos(k / 16 * 2 * PI) * (Ri + 0.02), SPA.z + Math.sin(k / 16 * 2 * PI) * (Ri + 0.02)]), -0.95);
      ik.geo('glow', new THREE.CircleGeometry(0.12, 12).rotateX(-PI / 2), SPA.x, -0.94, SPA.z, { color: hc('#bff4ff', 3.0) });
    }
    // the waterfall feature: a blue mosaic block at the north edge with a lip, a curtain of falling water
    {
      const x0 = 421.8, x1 = 426.2, z0 = PZ0, z1 = 299.6;
      ik.box({ preset: 'tile', tile: 0.4 }, x0, 0, z0, x1, 2.15, z1, { color: '#2f6fb3' });
      ik.box({ preset: 'tile', tile: 0.4 }, x0 - 0.15, 2.15, z0, x1 + 0.15, 2.3, z1 + 0.15, { color: '#e9f2f6' });
      ik.box('metal', x0 + 0.2, 1.88, z1, x1 - 0.2, 1.98, 301.7, { color: '#c9ccd0' });
      for (const x of [x0 + 0.6, x1 - 0.6]) ik.geo('glow', new THREE.CircleGeometry(0.12, 12), x, 1.2, z1 + 0.005, { color: hc('#bff4ff', 2.4) });
      ik.solidBox(x0, z0, x1, z1, 0, 2.3);
      ik.text('', (x0 + x1) / 2, 1.35, z1 + 0.01, { w: 3.0, h: 0.28, bg: null, fg: '#e9f6fb', lines: ['CRCE AQUATIC CENTER'], weight: 700 });
      ik.spot('crce-waterfall', 424.0, 302.0, 'Stand under the waterfall', (g) => toast(g, 'Waterfall', 'Cold. Loud. Excellent. Somebody shrieks, somebody laughs, and the lifeguard pretends not to see you.', 4400), { r: 1.8, y: PD });
      ik.spot('crce-waterfall-deck', 427.6, 299.6, 'Admire the waterfall', (g) => toast(g, 'Waterfall', 'A sheet of water off a steel lip into the shallow end. Wade in from the beach and stand under it.', 4200), { r: 1.4 });
    }
    // the slide tower in the south-west corner: two flights and landings in blue steel, the start platform
    {
      const M = { ...BLUEM, color: '#1f5fbf' };
      // open steel stairs: grated treads on blue stringers (a ramp in collision)
      const openStairs = (x0, z0, x1, z1, y0, y1, neg) => {
        const n = Math.round((y1 - y0) / 0.18), L = z1 - z0;
        for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, z = neg ? z1 - L * f : z0 + L * f, y = y0 + (y1 - y0) * (k + 1) / n; ik.box({ preset: 'metal', rough: 0.55 }, x0 + 0.06, y - 0.04, z - L / n / 2 - 0.02, x1 - 0.06, y, z + L / n / 2 + 0.02, { color: '#c9ccd0' }); }
        for (const x of [x0 + 0.03, x1 - 0.03]) { const za = neg ? z1 : z0, zb = neg ? z0 : z1; ik.geo(M, new THREE.BoxGeometry(0.06, 0.24, Math.hypot(L, y1 - y0)).rotateX((neg ? 1 : -1) * Math.atan2(y1 - y0, L)), x, (y0 + y1) / 2 - 0.08, (za + zb) / 2, { color: M.color }); }
        ik.ramps.push({ x0, z0, x1, z1, axis: 'z', neg, y0, y1 });
      };
      openStairs(406.4, 310.0, 407.6, 314.6, 0, 2.5, false);
      openStairs(409.4, 310.0, 410.6, 314.6, 2.5, SLIDE_TOP, true);
      ik.box({ preset: 'metal', rough: 0.5 }, 406.4, 2.4, 314.6, 410.7, 2.5, 319.3, { color: '#c9ccd0' });
      ik.floorZone(rect(406.4, 314.6, 410.7, 319.3), 2.5);
      ik.box({ preset: 'metal', rough: 0.5 }, 407.8, SLIDE_TOP - 0.1, 307.3, 411.0, SLIDE_TOP, 310.0, { color: '#c9ccd0' });
      ik.floorZone(rect(407.7, 307.3, 411.0, 310.05), SLIDE_TOP);
      for (const [x, z] of [[406.45, 314.6], [410.65, 314.6], [406.45, 319.25], [410.65, 319.25], [407.85, 307.35], [410.95, 307.35], [407.85, 310.0], [410.95, 310.0]]) { ik.cyl(M, x, 0, z, 0.08, 0.08, z < 311 ? SLIDE_TOP + 1.1 : 3.6, { color: M.color, seg: 10 }); ik.solidCircle(x, z, 0.12, 0, SLIDE_TOP + 1.1); }
      // guards: flights, landing, platform (open on the east where the tube starts)
      const g = (a, b, c, d, y, o) => guard(a, b, c, d, y, { color: '#1f5fbf', glass: false, h: 1.05, ...o });
      g(406.4, 319.3, 410.7, 319.3, 2.5); g(406.4, 314.6, 406.4, 319.3, 2.5); g(410.7, 314.6, 410.7, 319.3, 2.5);
      g(407.8, 307.3, 411.0, 307.3, SLIDE_TOP); g(407.8, 307.3, 407.8, 310.0, SLIDE_TOP); g(410.0, 310.0, 411.0, 310.0, SLIDE_TOP);
      for (const [x, zA, zB, yA, yB] of [[406.35, 310.0, 314.6, 0, 2.5], [407.65, 310.0, 314.6, 0, 2.5], [409.35, 314.6, 310.0, 2.5, SLIDE_TOP], [410.65, 314.6, 310.0, 2.5, SLIDE_TOP]]) {
        ik.tube(M, [x, yA + 1.0, zA], [x, yB + 1.0, zB], 0.03, 6, { color: M.color });
        for (let k = 0; k <= 4; k++) { const f = k / 4; ik.tube(M, [x, yA + (yB - yA) * f, zA + (zB - zA) * f], [x, yA + (yB - yA) * f + 1.0, zA + (zB - zA) * f], 0.02, 5, { color: M.color }); }
        ik.solid([[x - 0.1, Math.min(zA, zB)], [x + 0.1, Math.min(zA, zB)], [x + 0.1, Math.max(zA, zB)], [x - 0.1, Math.max(zA, zB)]], Math.min(yA, yB) - 0.4, Math.max(yA, yB) + 1.0);
      }
      ik.solidBox(407.7, 310.0, 409.3, 314.6, 0, 2.4);   // between the flights
      ik.text('', 409.4, SLIDE_TOP + 1.65, 307.25, { w: 1.8, h: 0.45, bg: '#1f5fbf', fg: '#ffffff', lines: ['THE BLUE TUBE', 'one at a time · feet first'], size: 0.34, weight: 800 });
    }
  }
  function TB0() { return { ...BLUEM, color: '#2f72c0' }; }

  // ---- the slide tube (a curve shared with the ride), translucent blue with flanged ribs, on blue posts
  const SLIDE = [
    [410.9, 5.05, 308.65], [413.0, 4.8, 308.45], [415.5, 4.45, 308.9], [417.6, 4.05, 310.6], [417.95, 3.6, 313.2], [416.5, 3.15, 315.3],
    [413.95, 2.7, 315.75], [412.35, 2.25, 314.0], [412.9, 1.75, 311.6], [415.2, 1.25, 310.55], [417.8, 0.75, 310.9], [419.9, 0.28, 311.4], [421.0, 0.02, 311.55],
  ];
  const slideCurve = new THREE.CatmullRomCurve3(SLIDE.map(p => new THREE.Vector3(p[0], p[1] + 0.55, p[2])), false, 'catmullrom', 0.3);
  {
    const tube = new THREE.TubeGeometry(slideCurve, 160, 0.58, 18, false);
    const mat = new THREE.MeshPhysicalMaterial({ color: '#2a7de1', roughness: 0.18, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.15, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
    const me = new THREE.Mesh(tube, mat); me.renderOrder = 4; me.castShadow = false; W.add(me);
    const ribs = [];
    for (let k = 0; k <= 26; k++) {
      const u = k / 26, p = slideCurve.getPointAt(u), t = slideCurve.getTangentAt(u);
      const g = new THREE.TorusGeometry(0.62, 0.045, 6, 22); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)); g.translate(p.x, p.y, p.z); ribs.push(g);
    }
    const rm = new THREE.Mesh(mergeG(ribs), new THREE.MeshStandardMaterial({ color: '#174fa6', roughness: 0.35, metalness: 0.2 })); rm.castShadow = true; W.add(rm);
    // posts down to the deck or the pool floor, and soft collision under the low turns
    for (const u of [0.12, 0.3, 0.45, 0.6, 0.75, 0.88]) {
      const p = slideCurve.getPointAt(u), fy = inPool(p.x, p.z) ? poolFloorY(p.x, p.z) : 0;
      ik.cyl({ ...BLUEM, color: '#1f5fbf' }, p.x, fy, p.z, 0.09, 0.09, p.y - 0.58 - fy, { color: '#1f5fbf', seg: 10 });
      if (!inPool(p.x, p.z)) ik.solidCircle(p.x, p.z, 0.18, fy, p.y);
    }
    for (let k = 0; k <= 40; k++) { const p = slideCurve.getPointAt(k / 40); if (!inPool(p.x, p.z) && p.y < 2.9 && !(p.x < 411.2 && p.z < 310.2)) ik.solidCircle(p.x, p.z, 0.62, 0, p.y + 0.6); }
    // the mouth at the platform: a flared blue hood
    const p0 = slideCurve.getPointAt(0);
    ik.geo({ ...BLUEM, color: '#1f5fbf' }, new THREE.CylinderGeometry(0.72, 0.64, 0.25, 18, 1, true).rotateZ(PI / 2), p0.x - 0.1, p0.y, p0.z, { color: '#1f5fbf' });
  }

  // ================================================================== UPPER LEVEL: track, fitness, the rotunda ring
  // ---- the track centreline (closed): rotunda north, west straight above the pool windows, north, east, south
  const TRK = (() => {
    const pts = [];
    const seg = (a, b, step = 0.8) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    const arcP = (cx, cz, r, t0, t1, n = 8) => { for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / n; pts.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } };
    const r = 3.0;
    seg([441.7, 315.6], [441.7, 273.4]);                // west straight (north-bound)
    arcP(444.7, 273.4, r, PI, 1.5 * PI);                // NW
    seg([444.7, 270.4], [486.3, 270.4]);                // north straight
    arcP(486.3, 273.4, r, 1.5 * PI, 2 * PI);            // NE
    seg([489.3, 273.4], [489.3, 322.5]);                // east straight
    arcP(486.3, 322.5, r, 0, 0.5 * PI);                 // SE
    seg([486.3, 325.5], [463.0, 325.5]);                // south straight (west-bound)
    for (let i = 0; i < 12; i++) { const t = i / 12, a = [463.0, 325.5], b = [459.0, 325.5], c = [458.5, 318.6], d = [454.5, 318.6];   // the S bend into the rotunda
      const mt = 1 - t; pts.push([0, 1].map(k => mt * mt * mt * a[k] + 3 * mt * mt * t * b[k] + 3 * mt * t * t * c[k] + t * t * t * d[k])); }
    seg([454.5, 318.6], [444.7, 318.6]);                // across the rotunda, north of the well
    arcP(444.7, 315.6, r, 0.5 * PI, PI);                // SW
    return pts;
  })();
  const TN = TRK.length;
  // lengths and normals; inner side: left of travel (the loop runs clockwise seen from above: north up the west side)
  const TLEN = []; let tl = 0; for (let i = 0; i < TN; i++) { TLEN.push(tl); const a = TRK[i], b = TRK[(i + 1) % TN]; tl += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const TOTAL = tl;
  const tnorm = (i) => { const a = TRK[(i - 1 + TN) % TN], b = TRK[(i + 1) % TN], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; };
  // which side is inside the loop? (signed area)
  let A2 = 0; for (let i = 0; i < TN; i++) { const a = TRK[i], b = TRK[(i + 1) % TN]; A2 += a[0] * b[1] - b[0] * a[1]; }
  const INS = A2 > 0 ? -1 : 1;     // multiply tnorm by INS to point inward
  const off = (i, d) => { const n = tnorm(i); return [TRK[i][0] + n[0] * d * INS, TRK[i][1] + n[1] * d * INS]; };   // d > 0: inward
  const inGym = (x) => x > GX0 + 0.05;
  {
    const TR = { preset: 'matte', rough: 0.9 };
    for (let i = 0; i < TN; i++) {
      const j = (i + 1) % TN;
      const oa = off(i, -1.55), ob = off(j, -1.55), ia = off(i, 1.55), ib = off(j, 1.55);
      ik.quad(TR, [oa[0], U + 0.006, oa[1]], [ob[0], U + 0.006, ob[1]], [ib[0], U + 0.006, ib[1]], [ia[0], U + 0.006, ia[1]], C.track);
      ik.quad(TR, [oa[0], U + 0.006, oa[1]], [ia[0], U + 0.006, ia[1]], [ib[0], U + 0.006, ib[1]], [ob[0], U + 0.006, ob[1]], C.track);
      for (const d of [-1.45, -0.5, 0.5, 1.45]) {
        const a0 = off(i, d - 0.025), a1 = off(i, d + 0.025), b0 = off(j, d - 0.025), b1 = off(j, d + 0.025);
        ik.quad(TR, [a0[0], U + 0.009, a0[1]], [b0[0], U + 0.009, b0[1]], [b1[0], U + 0.009, b1[1]], [a1[0], U + 0.009, a1[1]], '#f4f2ec');
        ik.quad(TR, [a0[0], U + 0.009, a0[1]], [a1[0], U + 0.009, a1[1]], [b1[0], U + 0.009, b1[1]], [b0[0], U + 0.009, b0[1]], '#f4f2ec');
      }
      const ring = [off(i, -1.75), off(j, -1.75), off(j, 1.62), off(i, 1.62)];
      ik.floorZone(ring, U);
      const mid = [(TRK[i][0] + TRK[j][0]) / 2, (TRK[i][1] + TRK[j][1]) / 2];
      if (inGym(mid[0]) || mid[1] > RC[1] - 3.0 && mid[0] > XE) {
        // the suspended slab in the gym: underside, inner fascia (navy), hangers
        const ua = off(i, -1.8), ub = off(j, -1.8);
        ik.quad(PAINT, [ia[0], U - 0.3, ia[1]], [ib[0], U - 0.3, ib[1]], [ub[0], U - 0.3, ub[1]], [ua[0], U - 0.3, ua[1]], '#e2e3e1');
        ik.quad(PAINT, [ia[0], U - 0.3, ia[1]], [ua[0], U - 0.3, ua[1]], [ub[0], U - 0.3, ub[1]], [ib[0], U - 0.3, ib[1]], '#e2e3e1');
        vquad(NAVY, ia[0], ia[1], ib[0], ib[1], U - 0.32, U + 0.12, C.navy, [ia[0] - TRK[i][0], ia[1] - TRK[i][1]]);
        ik.ceilZone(ring, U - 0.32);
      }
    }
    // the inner guard over the gym: blue posts, rail, a wire-mesh infill; solid
    const IG = [];
    for (let i = 0; i < TN; i++) { const p = off(i, 1.6); if (p[0] > GX0 + 0.05 && !(p[1] > 316 && p[0] < GX0 + 4.5 && p[1] < 322.5 && false)) IG.push([i, p]); }
    let last = null;
    for (const [i, p] of IG) {
      if (last && (i - last[0] === 1 || (last[0] === TN - 1 && i === 0))) {
        const q = last[1], L = Math.hypot(p[0] - q[0], p[1] - q[1]);
        ik.tube(BLUEM, [q[0], U + 1.07, q[1]], [p[0], U + 1.07, p[1]], 0.03, 6, { color: C.blue });
        ik.tube(BLUEM, [q[0], U + 0.55, q[1]], [p[0], U + 0.55, p[1]], 0.015, 5, { color: C.blue });
        ik.quad('glass', [q[0], U + 0.1, q[1]], [p[0], U + 0.1, p[1]], [p[0], U + 1.02, p[1]], [q[0], U + 1.02, q[1]]);
        solidSeg(q[0], q[1], p[0], p[1], U - 0.3, U + 1.07, 0.1);
        void L;
      }
      if (i % 3 === 0) ik.box(BLUEM, p[0] - 0.03, U, p[1] - 0.03, p[0] + 0.03, U + 1.07, p[1] + 0.03, { color: C.blue });
      if (i % 8 === 0) ik.tube('metal', [p[0], U + 1.07, p[1]], [p[0], 10.25, p[1]], 0.018, 5, { color: '#2a2d31' });
      last = [i, p];
    }
    // the low blue rail on the inner edge where the track runs past the fitness floor (gaps to step on and off)
    for (let i = 0; i < TN; i++) {
      const j = (i + 1) % TN, p = off(i, 1.62), q = off(j, 1.62), mz = (p[1] + q[1]) / 2, mx = (p[0] + q[0]) / 2;
      if (mx > GX0 - 0.2) continue;
      if (Math.abs(mz - 292.0) < 2.2 || Math.abs(mz - 280.0) < 1.4 || Math.abs(mx - 449.0) < 1.6 || Math.abs(mz - 306.0) < 1.4) continue;
      if (mz > 319.4 && mx > 443.5) continue;   // the rotunda side stays open (the well guard is there)
      ik.tube(BLUEM, [p[0], U + 0.95, p[1]], [q[0], U + 0.95, q[1]], 0.03, 6, { color: C.blue });
      if (i % 3 === 0) ik.box(BLUEM, p[0] - 0.025, U, p[1] - 0.025, p[0] + 0.025, U + 0.95, p[1] + 0.025, { color: C.blue });
    }
    // START / FINISH on the west straight, lane numbers, the 8-laps sign
    const sz = 300.0;
    ik.quad(TR, [440.15, U + 0.012, sz - 0.05], [440.15, U + 0.012, sz + 0.05], [443.25, U + 0.012, sz + 0.05], [443.25, U + 0.012, sz - 0.05], '#ffffff');
    ik.quad(TR, [440.15, U + 0.012, sz - 0.05], [443.25, U + 0.012, sz - 0.05], [443.25, U + 0.012, sz + 0.05], [440.15, U + 0.012, sz + 0.05], '#ffffff');
    { const me = ik.text('', 441.7, U + 0.013, sz + 0.75, { w: 2.6, h: 0.6, bg: null, fg: '#ffffff', lines: ['START · FINISH'], weight: 800 }); me.rotation.order = 'YXZ'; me.rotation.y = PI; me.rotation.x = -PI / 2; }
    for (const [k, d] of [[1, 1.0], [2, 0], [3, -1.0]]) { const x = 441.7 - d * INS * 0 + (k - 2) * 1.0; const me = ik.text(String(k), x, U + 0.013, sz - 0.8, { w: 0.5, h: 0.6, bg: null, fg: '#ffffff', weight: 800 }); me.rotation.order = 'YXZ'; me.rotation.y = PI; me.rotation.x = -PI / 2; }
    ik.text('', 449.0, U + 2.7, ZN + 0.25, { w: 5.2, h: 0.95, bg: C.navy, fg: '#efe3c4', lines: ['INDOOR TRACK · 1/8 MILE', '8 LAPS = 1 MILE · WALKERS USE LANE 3'], font: 'Georgia, serif', weight: 500, size: 0.36 });
  }
  // ---- the upper floors: fitness (cardio on carpet, machines, free weights on rubber), the rotunda ring
  {
    const zones = [rect(XW, ZN, GX0, 295.3), rect(XW, 295.3, 446.4, 304.7), rect(448.8, 298.6, GX0, 304.7), rect(452.2, 295.3, GX0, 298.6), rect(448.8, 295.3, 449.6, 298.6), rect(XW, 304.7, GX0, RC[1] - AW)];
    for (const R of zones) ik.floorZone(R, U);
    for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; ik.floorZone([OCT[k], OCT[j], WELL[j], WELL[k]], U); }
    // surfaces (the track is drawn on top): carpet north, carpet round the machines, rubber for the free weights
    const CARP = { preset: 'carpet', color: C.carpet };
    const RUB = { preset: 'carpet', color: C.rubber, tile: 0.8 };
    const surf = (m, R, col) => polyFill(m, R, U, col);
    surf(CARP, rect(XW, ZN, GX0, 292.5), C.carpet);
    surf(CARP, rect(XW, 292.5, 446.4, 304.7), C.carpet); surf(CARP, rect(448.8, 292.5, GX0, 295.3), C.carpet); surf(CARP, rect(448.8, 295.3, 449.6, 298.6), C.carpet); surf(CARP, rect(452.2, 295.3, GX0, 298.6), C.carpet); surf(CARP, rect(448.8, 298.6, GX0, 304.7), C.carpet);
    surf(RUB, rect(XW, 304.7, GX0, RC[1] - AI), C.rubber);
    surf(CARP, [[XW, RC[1] - AI], [OCT[3][0], RC[1] - AI], [XW, OCT[2][1]]], C.carpet); surf(CARP, [[OCT[4][0], RC[1] - AI], [GX0, RC[1] - AI], [GX0, OCT[6][1]], [XE, OCT[6][1]], [XE, OCT[5][1]]], C.carpet);
    for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; if (k >= 2 && k <= 5) { polyFill(CARP, [OCT[k], OCT[j], WELL[j], WELL[k]], U, C.carpet); continue; } polyFill(CARP, [OCT[k], OCT[j], WELL[j], WELL[k]], U, C.carpet); }
    // (the sectors north of the well overlap the corridor rectangle: lift those a hair so they win cleanly)
    // the slab edge over the gym: fascia and a blue guard from the track to the rotunda
    vquad(NAVY, GX0, ZN, GX0, RC[1] - AI, U - 0.32, U + 0.1, C.navy, [1, 0]);
    { let zc = 318.0; for (let i = 0; i < TN; i++) { const p = off(i, 1.6), q = off((i + 1) % TN, 1.6); if (p[1] > 300 && (p[0] - GX0) * (q[0] - GX0) <= 0 && p[0] !== q[0]) { zc = p[1] + (q[1] - p[1]) * (GX0 - p[0]) / (q[0] - p[0]); break; } }
      guard(GX0 - 0.08, 271.95, GX0 - 0.08, zc, U, { h: 1.1 }); }
    // well guards (blue steel and glass), the stair opening guards
    for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; const a = WELL[k], b = WELL[j]; guard(a[0], a[1], b[0], b[1], U, { h: 1.1 }); }
    guard(446.4, 304.7, 448.8, 304.7, U, { h: 1.1 });
    // fitness ceiling: 2x2 acoustic tiles with linear light strips
    ik.ceiling('ceiling', XW, ZN, XE + 0.65, RC[1] - AI, CU, { color: '#f3f2ee' });
    polyFill('ceiling', [[XW, RC[1] - AI], [OCT[3][0], RC[1] - AI], [XW, OCT[2][1]]], CU, '#f3f2ee', true);
    polyFill('ceiling', [[OCT[4][0], RC[1] - AI], [XE + 0.65, RC[1] - AI], [XE + 0.65, OCT[5][1]], [XE, OCT[5][1]]], CU, '#f3f2ee', true);
    for (const x of [442.4, 446.0, 449.6, 453.2, 456.6]) for (let z = ZN + 1.2; z < RC[1] - AI - 1.0; z += 4.4) lamp(x, CU - 0.012, z + 1.6, 0.14, 3.6, 3.2, '#f4f7ff');
    // the rotunda ceiling: white sloped panels on dark steel hip rafters, up to a flat lantern
    {
      const AO = AI, AT = 2.1, YO = ROT_TOP, YT = 14.0, OI = octPts(AO), OT = octPts(AT);
      for (let k = 0; k < 8; k++) {
        const j = (k + 1) % 8;
        ik.quad(PAINT, [OI[k][0], YO, OI[k][1]], [OT[k][0], YT, OT[k][1]], [OT[j][0], YT, OT[j][1]], [OI[j][0], YO, OI[j][1]], '#f1f0ea');
        ik.quad(PAINT, [OI[k][0], YO, OI[k][1]], [OI[j][0], YO, OI[j][1]], [OT[j][0], YT, OT[j][1]], [OT[k][0], YT, OT[k][1]], '#f1f0ea');
        ik.tube(BLK, [OI[k][0], YO - 0.1, OI[k][1]], [OT[k][0], YT - 0.1, OT[k][1]], 0.11, 6, { color: '#22252a' });
        beam(BLK, OI[k][0], OI[k][1], OI[j][0], OI[j][1], YO - 0.3, YO, 0.25, '#22252a');
        for (let s = 1; s < 6; s++) { const f = s / 6, pa = [OI[k][0] + (OT[k][0] - OI[k][0]) * f, OI[k][1] + (OT[k][1] - OI[k][1]) * f], pb = [OI[j][0] + (OT[j][0] - OI[j][0]) * f, OI[j][1] + (OT[j][1] - OI[j][1]) * f], y = YO + (YT - YO) * f; beam(PAINT, pa[0], pa[1], pb[0], pb[1], y - 0.05, y - 0.02, 0.05, '#d9d8d2'); }
        beam(BLK, OT[k][0], OT[k][1], OT[j][0], OT[j][1], YT - 0.22, YT, 0.2, '#22252a');
      }
      polyFill(PAINT, OT, YT, '#f6f5ef', true);
      ik.geo('glow', new THREE.CircleGeometry(1.3, 24).rotateX(PI / 2), RC[0], YT - 0.02, RC[1], { color: hc('#fff4e2', 2.2) });
      ik.ceilZone(octPts(AI), YO);
    }
    // ---- cardio rows (treadmills to the gym rail, ellipticals, bikes), facing east over the gym
    const TM = [], cardio = [];
    const treadmill = (x, z, ry, y = U) => {
      const C2 = Math.cos(ry), S2 = Math.sin(ry), L = (lx, lz) => [x + lx * C2 + lz * S2, z - lx * S2 + lz * C2];
      obox(BLK, x, z, 0.82, 1.95, y, y + 0.2, ry, '#8a9099');
      obox('matte', x, z, 0.56, 1.75, y + 0.2, y + 0.215, ry, '#141517');
      { const [hx, hz] = L(0, 0.86); obox(NAVY, hx, hz, 0.82, 0.3, y, y + 0.3, ry, C.navy); }
      for (const sd of [-1, 1]) { const [px, pz] = L(sd * 0.36, 0.78); ik.tube(NAVY, [px, y + 0.2, pz], [px, y + 1.25, pz + 0], 0.035, 6, { color: C.navy }); }
      const [cx, cz] = L(0, 0.86); obox(NAVY, cx, cz, 0.78, 0.26, y + 1.2, y + 1.36, ry, C.navy);
      const [sx, sz] = L(0, 0.74); obox('glow', sx, sz, 0.36, 0.015, y + 1.25, y + 1.33, ry, hc('#8fd0ff', 1.6));
      const pts = [L(-0.42, -0.98), L(0.42, -0.98), L(0.42, 1.0), L(-0.42, 1.0)]; ik.solid(pts, y, y + 0.25);
      TM.push([x, z, ry]);
    };
    const elliptical = (x, z, ry, y = U) => {
      const C2 = Math.cos(ry), S2 = Math.sin(ry), L = (lx, lz) => [x + lx * C2 + lz * S2, z - lx * S2 + lz * C2];
      obox(BLK, x, z, 0.6, 1.8, y, y + 0.12, ry, '#1d1f23');
      const [fx, fz] = L(0, 0.75); ik.geo(NAVY, new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16).rotateZ(PI / 2), fx, y + 0.45, fz, { ry, color: C.navy });
      for (const sd of [-1, 1]) { const [px, pz] = L(sd * 0.22, 0.2); obox('metal', px, pz, 0.12, 0.42, y + 0.35, y + 0.39, ry, '#888'); const [hx, hz] = L(sd * 0.3, 0.55); ik.tube(NAVY, [hx, y + 0.4, hz], [hx, y + 1.55, hz - 0.0], 0.025, 5, { color: C.navy }); }
      const [cx, cz] = L(0, 0.75); obox(NAVY, cx, cz, 0.45, 0.2, y + 1.3, y + 1.45, ry, C.navy);
      ik.solid([L(-0.35, -0.95), L(0.35, -0.95), L(0.35, 0.95), L(-0.35, 0.95)], y, y + 1.4);
    };
    const bike = (x, z, ry, y = U) => {
      const C2 = Math.cos(ry), S2 = Math.sin(ry), L = (lx, lz) => [x + lx * C2 + lz * S2, z - lx * S2 + lz * C2];
      obox(BLK, x, z, 0.5, 1.3, y, y + 0.08, ry, '#1d1f23');
      const [ax, az] = L(0, -0.25), [bx, bz] = L(0, 0.45);
      ik.tube(NAVY, [ax, y + 0.08, az], [ax, y + 0.85, az], 0.05, 6, { color: C.navy }); ik.tube(NAVY, [bx, y + 0.08, bz], [bx, y + 1.1, bz], 0.05, 6, { color: C.navy });
      obox('leather', ax, az, 0.22, 0.3, y + 0.85, y + 0.92, ry, '#151618');
      const [fx, fz] = L(0, 0.35); ik.geo('metal', new THREE.CylinderGeometry(0.25, 0.25, 0.06, 18).rotateZ(PI / 2), fx, y + 0.35, fz, { ry, color: '#9aa0a6' });
      const [hx, hz] = L(0, 0.5); obox(NAVY, hx, hz, 0.5, 0.08, y + 1.1, y + 1.14, ry, '#2a2d33');
      ik.solid([L(-0.3, -0.6), L(0.3, -0.6), L(0.3, 0.6), L(-0.3, 0.6)], y, y + 1.0);
    };
    for (let k = 0; k < 9; k++) { const z = 274.6 + k * 1.95; treadmill(455.9, z, PI / 2); if (k % 2 === 0) elliptical(452.6, z, PI / 2); else bike(452.6, z, PI / 2); }
    for (let k = 0; k < 6; k++) { const z = 274.8 + k * 2.7; if (k !== 3) bike(448.8, z, PI / 2); }
    // selectorized machines (navy frames, weight stacks) round the stair
    const machine = (x, z, ry, y = U) => {
      const C2 = Math.cos(ry), S2 = Math.sin(ry), L = (lx, lz) => [x + lx * C2 + lz * S2, z - lx * S2 + lz * C2];
      const [sx, sz] = L(0, -0.55);
      obox(NAVY, sx, sz, 0.75, 0.32, y, y + 2.05, ry, C.navy);
      obox('metal', sx, sz, 0.42, 0.34, y + 0.3, y + 1.35, ry, '#3a3d42');
      for (let s = 0; s < 10; s++) obox('metal', sx, sz, 0.4, 0.36, y + 0.32 + s * 0.1, y + 0.33 + s * 0.1, ry, '#9aa0a6');
      const [bx, bz] = L(0, 0.35); obox('leather', bx, bz, 0.5, 0.9, y + 0.42, y + 0.52, ry, '#141517');
      obox(NAVY, bx, bz, 0.12, 0.6, y, y + 0.42, ry, C.navy);
      const [px, pz] = L(0, 0.0); obox('leather', px, pz, 0.45, 0.08, y + 0.52, y + 1.2, ry, '#141517');
      ik.solid([L(-0.45, -0.75), L(0.45, -0.75), L(0.45, 0.85), L(-0.45, 0.85)], y, y + 2.0);
    };
    for (const [x, z, ry] of [[444.9, 294.8, PI / 2], [444.9, 298.8, PI / 2], [444.9, 302.8, PI / 2], [454.6, 299.8, -PI / 2], [454.6, 302.8, -PI / 2], [456.9, 296.2, PI]]) machine(x, z, ry);
    // free weights: dumbbell racks, power racks, benches, plate trees, mirrors on the rotunda bulkhead
    {
      const y = U;
      for (const [x0, x1, z] of [[444.2, 450.6, 315.6], [451.4, 457.2, 315.6]]) {
        ik.box(BLK, x0, y, z - 0.3, x1, y + 0.75, z + 0.3, { color: '#1d1f23' }); ik.solidBox(x0, z - 0.3, x1, z + 0.3, y, y + 0.9);
        for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.42) for (const [dz, dy] of [[-0.12, 0.62], [0.14, 0.82]]) { const r = 0.07 + ((x * 7) % 1) * 0.04; ik.geo('metal', new THREE.CylinderGeometry(r, r, 0.07, 10).rotateZ(PI / 2), x - 0.12, y + dy, z + dz, { color: '#2a2b2e' }); ik.geo('metal', new THREE.CylinderGeometry(r, r, 0.07, 10).rotateZ(PI / 2), x + 0.12, y + dy, z + dz, { color: '#2a2b2e' }); ik.geo('chrome', new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6).rotateZ(PI / 2), x, y + dy, z + dz, { color: C.chrome }); }
      }
      for (const x of [445.4, 449.6, 453.8]) {
        const z = 309.6;
        for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) ik.box(NAVY, x + dx - 0.04, y, z + dz - 0.04, x + dx + 0.04, y + 2.3, z + dz + 0.04, { color: C.navy });
        ik.box(NAVY, x - 0.64, y + 2.25, z - 0.64, x + 0.64, y + 2.3, z + 0.64, { color: C.navy });
        if (x !== 449.6) ik.geo('chrome', new THREE.CylinderGeometry(0.016, 0.016, 2.1, 8).rotateZ(PI / 2), x, y + 1.45, z - 0.55, { color: C.chrome });
        if (x !== 449.6) for (const sd of [-1, 1]) for (const k of [0, 1]) ik.geo('metal', new THREE.CylinderGeometry(0.225 - k * 0.04, 0.225 - k * 0.04, 0.05, 18).rotateZ(PI / 2), x + sd * (0.75 + k * 0.06), y + 1.45, z - 0.55, { color: k ? '#c4372b' : '#1f2124' });
        ik.box('leather', x - 0.15, y + 0.4, z - 0.4, x + 0.15, y + 0.48, z + 0.8, { color: '#141517' }); ik.box(BLK, x - 0.05, y, z - 0.3, x + 0.05, y + 0.4, z + 0.7, { color: '#2a2d33' });
        ik.solidBox(x - 0.68, z - 0.68, x + 0.68, z + 0.68, y, y + 2.3);
      }
      for (const [x, z] of [[457.6, 307.2], [443.0, 307.2]]) { ik.cyl('metal', x, y, z, 0.3, 0.3, 0.05, { color: '#222' }); ik.cyl('chrome', x, y, z, 0.03, 0.03, 1.2, { color: C.chrome }); for (let k = 0; k < 5; k++) ik.geo('metal', new THREE.CylinderGeometry(0.22 - k * 0.025, 0.22 - k * 0.025, 0.05, 16).rotateX(PI / 2), x, y + 0.3 + k * 0.18, z + 0.06, { color: '#1f2124' }); ik.solidCircle(x, z, 0.3, y, y + 1.2); }
      // mirrors: on the bulkhead faces south of the free weights (the rotunda's north facets carry them to 9 m? no: low)
      ik.box('chrome', 443.4, y + 0.3, ZN + 0.02, 455.0, y + 2.3, ZN + 0.06, { color: '#dfe6ea' });
    }
    // cardio round the rotunda ring, facing the tall windows (treadmills: one row per glazed facet)
    for (const i of [1, 0, 7, 2]) {
      const t = PI / 2 + i * PI / 4, n = [Math.cos(t), Math.sin(t)], tg = [-n[1], n[0]], r = 6.35;
      const ry = Math.atan2(n[0], n[1]);
      for (const s of i === 2 ? [-1.1, 1.1] : [-1.6, 0, 1.6]) treadmill(RC[0] + n[0] * r + tg[0] * s, RC[1] + n[1] * r + tg[1] * s, ry);
    }
    ik.spot('crce-gymview', 457.5, 288.0, 'Look over the gym', (g) => toast(g, 'Over the courts', 'Three courts of pickup below: someone calls "next", a volleyball bounces off a backboard, the track thumps past behind you.', 4800), { y: U, r: 1.8 });
  }

  // soft uplight washes over the sconces on the rotunda piers (additive gradients)
  {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 128, 2, 32, 128, 128); gr.addColorStop(0, 'rgba(255,214,160,0.9)'); gr.addColorStop(0.35, 'rgba(255,200,140,0.35)'); gr.addColorStop(1, 'rgba(255,190,130,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(0.55, 0.55, 0.55) });
    for (const [x, z, ry] of WASH) { const me = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), mat); me.position.set(x, 8.05 + 1.1, z); me.rotation.y = ry; me.renderOrder = 2; W.add(me); }
  }
  // the rotunda's east facet upstairs: brick south of where the track comes through from the gym
  {
    let zo = OCT[5][1]; for (let i = 0; i < TN; i++) { const q = off(i, -1.75); if (q[0] > XE - 0.2 && q[0] < GX0 + 0.2) zo = Math.max(zo, q[1]); }
    ik.wall(BRICK, XE + 0.15, zo + 0.1, XE + 0.15, OCT[6][1], U, CU, { thick: 0.3, color: C.brick });
  }

  // ================================================================== PEOPLE
  const ATH = (k) => ({ style: 1, lower: [1, 1, 4, 1][k % 4], backpack: false, top: [0, 1, 2, 11, 8, 3, 9, 12][k % 8], shoes: [0, 3, 1, 4][k % 4] });
  const npcIdx = (o, x, z) => { ik.npc(x, z, o); return ik.npcs.length - 1; };
  const RUNNERS = [], SWIM = [], LIFT = [], TREAD = [];
  // front desk and Member Services
  npcIdx({ pose: 'serve', ry: PI * 0.05, name: 'Front desk', seed: 701, look: { style: 1, top: 1, backpack: false }, say: ['Tap your i-card on the reader, wait for the green light, walk through. The flaps will not eat you.', 'Guest passes are at Member Services, just to your right.', 'Towels are at the desk by the locker rooms. Bring a lock or rent one.'] }, 441.9, 306.8);
  npcIdx({ pose: 'serve', ry: PI * 0.62, name: 'Member Services', seed: 702, look: { style: 1, top: 0, backpack: false }, say: ['Locker rental is per semester. The good ones by the door go first.', 'Intramural sign-ups close Friday. Inner-tube water polo still has spots, honestly.', 'Yes, that is the shirt in the case. Yes, we have it in navy.'] }, 456.0, 315.0);
  npcIdx({ pose: 'walk', path: [[448.5, 329.6], [448.5, 318.0], [446.9, 309.0], [446.9, 300.0], [446.9, 309.0], [448.5, 318.0]], speed: 1.15, seed: 705, look: ATH(5) }, 448.5, 329.6);
  // the corridor
  npcIdx({ pose: 'sit', ry: PI / 2, seed: 711, look: ATH(1), name: 'Couch fan', say: ['Watch the press break. Watch it. ...See? Nobody watched it.', 'I came to work out. I have been on this couch for forty minutes.'] }, 452.1, 286.0);
  npcIdx({ pose: 'type', ry: -PI / 2, seed: 713 }, 443.4, 276.1);
  npcIdx({ pose: 'walk', path: [[449.6, 307.0], [449.6, 274.0], [450.6, 274.0], [450.6, 307.0]], speed: 1.05, seed: 715, look: ATH(2) }, 449.6, 307.0);
  npcIdx({ pose: 'stand', ry: -PI / 2, seed: 716, look: ATH(3), name: 'Waiting for a court', say: ['We have next on court one. We have had next for three games.', 'Call your own fouls in here. Nobody calls their own fouls in here.'] }, XE - 1.0, 300.3);
  // the gym: pickup basketball on court 1, volleyball on court 2, shoot-around on court 3
  const CXg = (GX0 + GX1) / 2;
  const hoopers = [];
  for (let k = 0; k < 4; k++) {
    const z0 = 281.3 + (k % 2 ? 2.0 : -2.0), xA = CXg + (k < 2 ? -3 : 3) - 6, xB = CXg + (k < 2 ? -10 : 10) - 6;
    hoopers.push(npcIdx({ pose: 'walk', path: [[xA, z0], [xB, z0 + (k % 2 ? 1.6 : -1.6)], [xA + (k < 3 ? -2 : 2), z0 + 2.0]], speed: 2.6 + (k % 3) * 0.3, seed: 720 + k, look: ATH(k) }, xA, z0));
  }
  for (let k = 0; k < 4; k++) npcIdx({ pose: 'stand', ry: k < 2 ? PI / 2 : -PI / 2, seed: 730 + k, look: ATH(k + 3) }, CXg + (k < 2 ? -4.2 : 4.2), 298.0 + (k % 2 ? 2.2 : -2.2));
  npcIdx({ pose: 'serve', ry: PI / 2, seed: 734, look: ATH(7), name: 'Server', say: ['Game to 25, win by two. Loser buys smoothies.', 'Bump, set, ...somebody? Anybody?'] }, CXg - 8.6, 299.5);
  npcIdx({ pose: 'stand', ry: -PI / 2, seed: 736, look: ATH(2), name: 'Shoot-around', say: ['Free throws: bend the knees, elbow in, follow through. Then miss anyway.', 'Grab a ball off the cart and take a shot from the line.'] }, CXg - 7.0, 316.4);
  // the track: runners and a walker
  const lane = (d, phase) => { const out = []; for (let i = 0; i < TN; i += 2) { const k = (i + phase) % TN; out.push(off(k, d)); } return out; };
  RUNNERS.push(npcIdx({ pose: 'walk', path: lane(-1.0, 0), speed: 3.6, y: U, seed: 740, look: ATH(0) }, ...lane(-1.0, 0)[0]));
  RUNNERS.push(npcIdx({ pose: 'walk', path: lane(-1.0, 60), speed: 3.3, y: U, seed: 741, look: ATH(6) }, ...lane(-1.0, 60)[0]));
  RUNNERS.push(npcIdx({ pose: 'walk', path: lane(0.0, 130), speed: 3.9, y: U, seed: 742, look: ATH(1), name: 'Runner', say: ['Lap seven. Or six. I lost count at the rotunda.', 'Clockwise today. Walkers in lane three, please.'] }, ...lane(0.0, 130)[0]));
  npcIdx({ pose: 'walk', path: lane(1.0, 200), speed: 1.3, y: U, seed: 743, look: ATH(3) }, ...lane(1.0, 200)[0]);
  // fitness floor: treadmill runners, lifters
  for (const [x, z] of [[455.9, 276.55], [455.9, 282.4], [455.9, 290.2]]) TREAD.push(npcIdx({ pose: 'stand', ry: PI / 2, y: U + 0.215, seed: 750 + TREAD.length, look: ATH(TREAD.length + 2) }, x - 0.05, z));
  { const t = PI / 2, n = [Math.cos(t), Math.sin(t)]; TREAD.push(npcIdx({ pose: 'stand', ry: 0, y: U + 0.215, seed: 755, look: ATH(5) }, RC[0] + n[0] * 6.35 + 1.6, RC[1] + n[1] * 6.35 - 0.05)); }
  LIFT.push(npcIdx({ pose: 'serve', ry: PI, y: U, seed: 760, look: ATH(4), name: 'Lifter', say: ['Rerack your weights. The dumbbell rack is alphabetical. By weight. You know what I mean.', 'Leg day. Do not talk to me about stairs.'] }, 449.6, 308.6));
  LIFT.push(npcIdx({ pose: 'serve', ry: 0, y: U, seed: 761, look: ATH(1) }, 447.0, 314.6));
  // the pool: lifeguard, spa, bubble bench, waders and swimmers, a kid at the jets
  npcIdx({ pose: 'sit', ry: -PI / 2, y: 1.18, seed: 770, look: { style: 1, top: 0, lower: 1, backpack: false, hairStyle: 3 }, name: 'Lifeguard', say: ['Walk, please! ...Thank you.', 'The slide is one at a time, feet first, and wait for the light at the bottom to go green.', 'Spa is 15 minutes, max. You have been in there for 40. I can see you.'] }, 437.65, 309.5);
  for (let k = 0; k < 3; k++) { const a = PI * (0.15 + k * 0.42), r = 1.95; SWIM.push(npcIdx({ pose: 'sit', ry: Math.atan2(-Math.cos(a), -Math.sin(a)), y: -0.5 - 0.42, seed: 780 + k, look: ATH(k + 1) }, SPA.x + Math.cos(a) * r, SPA.z + Math.sin(a) * r)); }
  for (const [x, z] of BENCH.filter((_, i) => i % 3 === 1).slice(0, 2)) SWIM.push(npcIdx({ pose: 'sit', ry: PI, y: -0.55 - 0.42, seed: 790 + SWIM.length, look: ATH(SWIM.length) }, x, z));
  for (const [x, z, ry] of [[422.0, 307.0, 0.6], [425.5, 309.5, -2.1], [427.8, 304.5, 1.2]]) SWIM.push(npcIdx({ pose: 'stand', ry, y: PD, seed: 800 + SWIM.length, look: ATH(SWIM.length + 3) }, x, z));
  npcIdx({ pose: 'walk', path: [[431.0, 306.0], [431.0, 312.5], [428.6, 312.5], [428.6, 306.0]], speed: 0.7, y: PD + 0.3, seed: 820, look: ATH(2) }, 431.0, 306.0);
  npcIdx({ pose: 'stand', ry: -PI / 2, y: beachY(434.2), seed: 821, look: { ...ATH(0), body: 0 }, name: 'At the jets', say: ['The floor jets go off every few seconds. Stand on one. Trust me.', 'Beach entry means you can walk in like it is the ocean. It is not the ocean. It is Urbana.'] }, 434.2, 309.0);
  const pd = npcIdx({ pose: 'walk', path: [[437.2, 302.6], [437.2, 316.0]], speed: 0.9, seed: 823, look: ATH(5) }, 437.2, 302.6); void pd;
  // lounge chairs on the deck
  for (const [x, z] of [[413.4, 317.8], [416.0, 318.2], [432.0, 318.6], [434.8, 318.6], [438.0, 299.0], [434.0, 298.4]]) {
    ik.box(PAINT, x - 0.34, 0.22, z - 0.95, x + 0.34, 0.3, z + 0.95, { color: '#f4f4f2' });
    ik.geo(PAINT, new THREE.BoxGeometry(0.68, 0.06, 0.7).rotateX(-0.9), x, 0.55, z + (z > 310 ? 0.9 : -0.9) * (z > 310 ? 1 : 1), { color: '#2b62b8' });
    ik.solidBox(x - 0.36, z - 1.0, x + 0.36, z + 1.0, 0, 0.6);
  }
  // the lifeguard chair (white, tall) and a rescue tube
  { const x = 437.7, z = 309.5; for (const [dx, dz] of [[-0.35, -0.4], [0.35, -0.4], [-0.35, 0.4], [0.35, 0.4]]) ik.tube(PAINT, [x + dx * 1.3, 0, z + dz * 1.3], [x + dx, 1.15, z + dz], 0.04, 6, { color: '#f4f4f2' });
    ik.box(PAINT, x - 0.4, 1.12, z - 0.45, x + 0.4, 1.2, z + 0.45, { color: '#f4f4f2' }); ik.box(PAINT, x + 0.36, 1.2, z - 0.45, x + 0.42, 1.9, z + 0.45, { color: '#f4f4f2' });
    ik.geo('glow', new THREE.CylinderGeometry(0.5, 0.5, 0.04, 16), x, 2.35, z, { color: hc('#ff5f05', 1.2) }); ik.tube(PAINT, [x + 0.39, 1.9, z], [x + 0.39, 2.33, z], 0.02, 5, { color: '#ddd' });
    ik.box('plastic', x - 0.6, 0.6, z + 0.55, x - 0.48, 1.35, z + 0.68, { color: '#e2231a' });
    ik.solidBox(x - 0.55, z - 0.6, x + 0.55, z + 0.6, 0, 2.0); }

  // ================================================================== LIGHTS (grouped by area; the player's area goes first)
  light('front', RC[0], 3.6, RC[1], { color: '#ffe8cc', k: 6, dist: 14 });
  light('front', 449.0, 3.8, 292.0, { color: '#fff1dc', k: 6, dist: 22 });
  light('front', 455.0, 3.6, 313.0, { color: '#ffe3c0', k: 4, dist: 10 });
  light('up', RC[0], 10.0, RC[1], { color: '#ffeedd', k: 7, dist: 18 });
  light('up', 450.0, 8.2, 290.0, { color: '#f3f6ff', k: 6, dist: 22 });
  light('up', 450.0, 8.2, 310.0, { color: '#f3f6ff', k: 4, dist: 14 });
  light('gym', 474.75, 9.6, 284.0, { color: '#f4f7ff', k: 12, dist: 32 });
  light('gym', 474.75, 9.6, 312.0, { color: '#f4f7ff', k: 12, dist: 32 });
  light('pool', 415.0, 7.2, 308.0, { color: '#eef8ff', k: 7, dist: 24 });
  light('pool', 430.0, 7.2, 308.0, { color: '#eef8ff', k: 7, dist: 24 });
  light('pool', 425.0, -0.6, 309.0, { color: '#7fd8ff', k: 1.4, dist: 7 });
  const areaOf = (x, z, y) => x < PX1 + 0.5 && z > PZ0 - 0.5 ? 'pool' : y > 2.5 ? (x > GX0 + 2 ? 'gym' : 'up') : x > GX0 ? 'gym' : 'front';
  const ORDER = { front: ['front', 'up', 'gym', 'pool'], up: ['up', 'front', 'gym', 'pool'], gym: ['gym', 'up', 'front', 'pool'], pool: ['pool', 'front', 'up', 'gym'] };
  const setLights = (a) => { ik.lights.length = 0; for (const k of ORDER[a]) ik.lights.push(...LG[k]); };
  setLights('front');

  // ================================================================== ANIMATION: water, jets, bubbles, flaps, balls, people, the slide ride
  // ---- water surfaces (pool, spa) with a scrolling wave normal map, caustics on the pool floor
  const waveN = waveNormalTexture(), caus = causticTexture();
  const waterMat = new THREE.MeshStandardMaterial({ color: '#3aaed0', roughness: 0.2, metalness: 0.0, transparent: true, opacity: 0.6, normalMap: waveN, normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const flatMesh = (R, y, mat, uvK = 0.25) => {
    const tris = THREE.ShapeUtils.triangulateShape(R.map(p => new THREE.Vector2(p[0], p[1])), []);
    const pos = [], uv = [];
    for (const t of tris) for (const i of t) { pos.push(R[i][0], y, R[i][1]); uv.push(R[i][0] * uvK, R[i][1] * uvK); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    // make the normals point up whatever the winding
    const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
    const me = new THREE.Mesh(g, mat); me.renderOrder = 2; W.add(me); return me;
  };
  flatMesh(POOL, -0.1, waterMat);
  flatMesh(SPAR, -0.08, waterMat);
  const causMat = new THREE.MeshBasicMaterial({ map: caus, color: new THREE.Color('#9fe8ff').multiplyScalar(0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  { const R = POOL.filter(([x]) => x < BX0 + 0.5); void R; const cm = flatMesh(POOL.map(([x, z]) => [Math.min(x, BX0 + 1.0), z]), PD + 0.012, causMat, 0.35); cm.renderOrder = 1; }
  // waterfall curtain and floor jets: additive scrolling streaks
  const streak = streakTexture(), FOAM = [];
  const fallMat = new THREE.MeshBasicMaterial({ map: streak, color: new THREE.Color('#dff6ff').multiplyScalar(1.25), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  { const g = new THREE.PlaneGeometry(3.6, 2.0, 1, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + 1.0) / 2.0; p.setZ(i, (1 - v) * (1 - v) * 0.45); } g.computeVertexNormals(); const me = new THREE.Mesh(g, fallMat); me.position.set(424.0, 0.9, 301.65); me.renderOrder = 5; W.add(me);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: dotTexture(), color: new THREE.Color(0.8, 0.85, 0.88), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); foam.position.set(424.0, -0.07, 302.1); foam.renderOrder = 6; W.add(foam); FOAM.push(foam); }
  const jets = [];
  const jetMat = new THREE.MeshBasicMaterial({ map: streak, color: new THREE.Color('#e6fbff').multiplyScalar(0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  for (const [x, z, ph] of [[433.4, 306.2, 0], [434.6, 309.0, 1.3], [433.4, 311.8, 2.6]]) {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 1, 10, 1, true), jetMat); me.position.set(x, beachY(x), z); me.renderOrder = 5; W.add(me); jets.push({ me, x, z, ph, y0: beachY(x) });
    ik.geo('glow', new THREE.CircleGeometry(0.1, 10).rotateX(-PI / 2), x, beachY(x) + 0.006, z, { color: hc('#bff4ff', 2.0) });
  }
  // bubbles: points rising in the spa and over the bubble bench, splash droplets
  const BUB = 260, bpos = new Float32Array(BUB * 3), bsrc = [];
  for (let i = 0; i < BUB; i++) {
    let x, z, y0, y1;
    if (i < 150) { const a = Math.random() * 2 * PI, r = 1.55 + Math.random() * 0.75; x = SPA.x + Math.cos(a) * r; z = SPA.z + Math.sin(a) * r; y0 = -0.5; y1 = -0.08; }
    else { const b = BENCH[Math.floor(Math.random() * BENCH.length)] || [422, 316]; x = b[0] + (Math.random() - 0.5) * 0.8; z = b[1] + (Math.random() - 0.5) * 0.5; y0 = -0.55; y1 = -0.1; }
    bsrc.push({ x, z, y0, y1, s: 0.25 + Math.random() * 0.4, t: Math.random() });
    bpos.set([x, y0, z], i * 3);
  }
  const bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const bubbles = new THREE.Points(bgeo, new THREE.PointsMaterial({ map: dotTexture(), size: 0.07, color: '#e8fbff', transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true }));
  bubbles.renderOrder = 6; bubbles.frustumCulled = false; W.add(bubbles);
  const SPL = 70, spos = new Float32Array(SPL * 3), svel = new Float32Array(SPL * 3);
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  const splash = new THREE.Points(sgeo, new THREE.PointsMaterial({ map: dotTexture(), size: 0.12, color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }));
  splash.visible = false; splash.frustumCulled = false; splash.renderOrder = 6; W.add(splash);
  let splashT = -1;
  const doSplash = (x, y, z) => { for (let i = 0; i < SPL; i++) { const a = Math.random() * 2 * PI, s = 1.5 + Math.random() * 2.5; spos.set([x, y, z], i * 3); svel.set([Math.cos(a) * s * 0.5, 2.5 + Math.random() * 3.5, Math.sin(a) * s * 0.5], i * 3); } splash.visible = true; splashT = 0; sgeo.attributes.position.needsUpdate = true; };
  // balls: a basketball moving between the hoopers, a volleyball over the net, the free-throw ball
  const ballMat = new THREE.MeshStandardMaterial({ map: ballTexture('#d4622a', '#1d1d1d'), roughness: 0.6 });
  const vbMat = new THREE.MeshStandardMaterial({ map: ballTexture('#f6f3e8', '#2b62b8'), roughness: 0.55 });
  const bball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), ballMat); bball.castShadow = true; W.add(bball);
  const vball = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), vbMat); vball.castShadow = true; W.add(vball);
  const ftBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), ballMat); ftBall.castShadow = true; ftBall.visible = false; W.add(ftBall);
  const FT = { on: false, t: 0, from: null, make: false, rim: [CXg - 13.4 + 1.2 + 0.38, 3.05, 314.7] };
  // the lap timer on the track
  const LAP = { on: false, t: 0, cp: 0, laps: 0, best: null };
  const CPS = [[465.0, 270.4], [489.3, 298.0], [475.0, 325.5], [441.7, 300.0]];
  // the slide ride
  const RIDE = { on: false, t: 0, dur: 6.2, cam: new THREE.Vector3(), prevOverride: null };
  ik.spot('crce-slide', 409.8, 308.6, 'Ride the Blue Tube', (g) => {
    if (RIDE.on) return;
    RIDE.on = true; RIDE.t = 0; RIDE.g = g;
    g.rig.ext = g.rig.ext || {}; RIDE.prevOverride = g.rig.ext.override || null;
    toast(g, 'The Blue Tube', 'Feet first, arms crossed... and GO!', 2200);
  }, { y: SLIDE_TOP, r: 1.5 });
  ik.spot('crce-slide-foot', 407.0, 309.0, 'Climb the slide tower', (g) => toast(g, 'The Blue Tube', 'Up the blue stairs to the platform, then press E at the top to ride. One at a time!', 3600), { r: 1.2 });

  const v3 = new THREE.Vector3(), v3b = new THREE.Vector3();
  let curArea = 'front';
  ik.onUpdate((dt, t, g, it) => {
    if (!it || !it.root) return;
    // the player's position in plan coordinates
    const P = g && g.player ? g.player.pos : null;
    if (P) { v3.copy(P); W.worldToLocal(v3); }
    const px = P ? v3.x : 0, py = P ? v3.y : 0, pz = P ? v3.z : 0;
    // lights follow the area you are in
    if (P) { const a = areaOf(px, pz, py); if (a !== curArea) { curArea = a; setLights(a); if (I && I.lightUp) I.lightUp(it); } }
    // water
    waveN.offset.set(t * 0.021, t * 0.013); caus.offset.set(Math.sin(t * 0.21) * 0.15, t * 0.025); caus.rotation = Math.sin(t * 0.07) * 0.1;
    streak.offset.y = -t * 1.6;
    for (const f of FOAM) { f.scale.set(1 + Math.sin(t * 7) * 0.04, 1, 1 + Math.sin(t * 5.3) * 0.08); f.material.opacity = 0.75 + Math.sin(t * 9) * 0.15; }
    for (const j of jets) { const h = Math.max(0.02, 0.9 + 0.9 * Math.sin(t * 2.2 + j.ph * 1.7)) * (Math.sin(t * 0.9 + j.ph) > -0.2 ? 1 : 0.05); j.me.scale.set(1, h, 1); j.me.position.y = j.y0 + h / 2; }
    for (let i = 0; i < BUB; i++) { const b = bsrc[i]; b.t += dt * b.s * 1.6; if (b.t > 1) { b.t -= 1; } bpos[i * 3] = b.x + Math.sin(t * 3 + i) * 0.03; bpos[i * 3 + 1] = b.y0 + (b.y1 - b.y0) * b.t; bpos[i * 3 + 2] = b.z + Math.cos(t * 2.6 + i) * 0.03; }
    bgeo.attributes.position.needsUpdate = true;
    if (splashT >= 0) { splashT += dt; for (let i = 0; i < SPL; i++) { svel[i * 3 + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) spos[i * 3 + k] += svel[i * 3 + k] * dt; if (spos[i * 3 + 1] < -0.1) { spos[i * 3 + 1] = -0.1; svel[i * 3 + 1] = 0; svel[i * 3] *= 0.5; svel[i * 3 + 2] *= 0.5; } } sgeo.attributes.position.needsUpdate = true; splash.material.opacity = Math.max(0, 0.9 - splashT * 0.6); if (splashT > 1.6) { splashT = -1; splash.visible = false; } }
    // turnstile flaps fold open when someone walks up
    for (const L of FLAPS) {
      const cx = (L.x0 + L.x1) / 2, near = P && Math.abs(py) < 1 && Math.abs(px - cx) < 0.8 && Math.abs(pz - L.z) < 1.9;
      L.open += ((near ? 1 : 0) - L.open) * Math.min(1, dt * 7);
      for (const [me, sd] of L.meshes) me.rotation.y = (sd ? -1 : 1) * L.open * PI / 2 * (pz > L.z ? 1 : -1);
    }
    // people: runners run, treadmill runners run in place, swimmers bob and paddle, lifters lift
    const NP = it.npcs || [];
    for (const i of RUNNERS) { const p = NP[i]; if (p && p.walkPh !== undefined) p.ch.pose(p.walkPh, 1.75, t); }
    for (const i of hoopers) { const p = NP[i]; if (p && p.walkPh !== undefined) p.ch.pose(p.walkPh, 1.5, t); }
    TREAD.forEach((i, k) => { const p = NP[i]; if (!p) return; p.tp = (p.tp || 0) + dt * 5.2 * (1 + k * 0.04); p.ch.pose(p.tp, 1.55, t); });
    SWIM.forEach((i, k) => { const p = NP[i]; if (!p) return; if (p.def.pose === 'stand') { p.holder.position.y = p.def.y + Math.sin(t * 1.3 + k) * 0.04; for (const a of p.ch.arms) { a.sh.rotation.x = -0.6 + Math.sin(t * 1.8 + k + a.s) * 0.35; a.sh.rotation.z = a.s * (0.7 + Math.sin(t * 1.8 + k) * 0.2); a.el.rotation.x = -0.4; } } });
    LIFT.forEach((i, k) => { const p = NP[i]; if (!p) return; const c = 0.5 - 0.5 * Math.cos(t * 1.7 + k * 2); for (const a of p.ch.arms) { a.sh.rotation.x = -0.2 - c * 2.6; a.el.rotation.x = -0.3 - (1 - c) * 1.6; a.sh.rotation.z = a.s * 0.25; } });
    // the pickup game's ball: passed from player to player, bouncing on the way
    {
      const hs = hoopers.map(i => NP[i]).filter(Boolean);
      if (hs.length > 1) {
        const per = 1.1, k = Math.floor(t / per) % hs.length, f = (t % per) / per, A = hs[k].holder.position, B = hs[(k + 1) % hs.length].holder.position;
        const lx = A.x + (B.x - A.x) * f, lz = A.z + (B.z - A.z) * f, ly = 1.0 + Math.abs(Math.sin(f * PI * 2)) * 0.0 + (f < 0.5 ? Math.abs(Math.cos(f * PI * 2 * 1.0)) * 0.9 : Math.abs(Math.sin(f * PI * 3)) * 0.9) + 0.12;
        // npc holders live in the kit's local frame; the ball in the plan frame
        bball.position.set(OX - lx, Math.max(0.12, ly), OZ - lz); bball.rotation.x += dt * 8;
      }
      const vf = (t % 2.4) / 2.4, side = Math.floor(t / 2.4) % 2;
      const xa = CXg + (side ? 4.0 : -4.0), xb = CXg + (side ? -4.0 : 4.0);
      vball.position.set(xa + (xb - xa) * vf, 1.9 + Math.sin(vf * PI) * 3.6, 298.0 + Math.sin(t * 0.7) * 1.6); vball.rotation.z += dt * 5;
    }
    // the free throw
    if (FT.on) {
      FT.t += dt; const d = 1.05, f = Math.min(1, FT.t / d), a = FT.from, r = FT.rim;
      if (f < 1) { const x = a[0] + (r[0] - a[0]) * f, z = a[2] + (r[2] - a[2]) * f, y = a[1] + (r[1] + 0.15 - a[1]) * f + Math.sin(f * PI) * 1.5; ftBall.position.set(x, y, z); ftBall.rotation.z -= dt * 9; }
      else {
        const k = FT.t - d;
        if (FT.make) ftBall.position.set(r[0], Math.max(0.12, r[1] + 0.1 - k * k * 6 - k * 2), r[2]);
        else ftBall.position.set(r[0] + k * 2.2, Math.max(0.12, r[1] + 0.2 + k * 2.4 - k * k * 6), r[2] + k * 0.9);
        if (!FT.told) { FT.told = true; toast(g, FT.make ? 'Swish!' : 'Clang.', FT.make ? 'Nothing but net. Somebody on court one yells "and one!" for no reason.' : 'Off the back iron. The shoot-around guy nods sympathetically.', 2600); }
        if (k > 1.8) { FT.on = false; FT.told = false; ftBall.visible = false; }
      }
    }
    // the lap timer
    if (LAP.on && P) {
      LAP.t += dt;
      if (py < U - 1.0) { LAP.on = false; toast(g, 'Lap timer', 'You left the track. Timer stopped.', 2400); }
      else {
        const c = CPS[LAP.cp];
        if (Math.hypot(px - c[0], pz - c[1]) < 3.2) {
          LAP.cp++;
          if (LAP.cp === CPS.length) {
            const s = LAP.t, mile = s * (1609.34 / TOTAL);
            LAP.best = LAP.best === null ? s : Math.min(LAP.best, s);
            toast(g, `Lap: ${s.toFixed(1)} s`, `That pace is a ${Math.floor(mile / 60)}:${String(Math.round(mile % 60)).padStart(2, '0')} mile. Best today ${LAP.best.toFixed(1)} s. Keep going: the timer has reset.`, 5200);
            LAP.cp = 0; LAP.t = 0;
          }
        }
        if (LAP.t > 600) LAP.on = false;
      }
    }
    // the slide ride: carry the player down the tube, a chase camera, the splash
    if (RIDE.on && g && g.player) {
      const PL = g.player;
      RIDE.t += dt;
      const f = Math.min(1, Math.pow(RIDE.t / RIDE.dur, 1.35));
      const p = slideCurve.getPointAt(f), tg = slideCurve.getTangentAt(Math.min(0.999, f));
      v3b.set(p.x, p.y - 0.5, p.z); W.localToWorld(v3b);
      PL.pos.copy(v3b); PL.vy = 0; PL.speed = 0; PL.stun = 0.3; PL.sitting = true;
      const wt = tg.clone().applyQuaternion(W.getWorldQuaternion(new THREE.Quaternion()));
      PL.facing = Math.atan2(wt.x, -wt.z);
      PL.obj.position.copy(PL.pos); PL.obj.rotation.y = PI - PL.facing;
      if (PL.char) PL.char.pose(0, 0, t, 0, 1);
      const cp = slideCurve.getPointAt(Math.max(0, f - 0.06)); v3.set(cp.x, cp.y + 1.6, cp.z); W.localToWorld(v3);
      RIDE.cam.lerp(v3, RIDE.t < 0.05 ? 1 : Math.min(1, dt * 6));
      g.rig.ext = g.rig.ext || {};
      g.rig.ext.override = { pos: RIDE.cam.clone(), look: v3b.clone().add(new THREE.Vector3(0, 0.6, 0)), fov: 72 };
      if (RIDE.t >= RIDE.dur) {
        RIDE.on = false;
        const end = slideCurve.getPointAt(1); v3b.set(end.x + 0.6, PD, end.z); W.localToWorld(v3b);
        PL.pos.copy(v3b); PL.vy = 0; PL.sitting = false; PL.stun = 0; PL.obj.position.copy(PL.pos);
        g.rig.ext.override = RIDE.prevOverride; g.rig.hasHead = false;
        doSplash(end.x + 0.6, -0.1, end.z);
        toast(g, 'SPLASH!', 'Six seconds of blue, one big splash. The lifeguard gives you a thumbs up. Again?', 3400);
      }
    }
  });

  // ================================================================== THINGS TO DO (walking and E only)
  // Free throws with a shot meter and a streak, a timed lap through orange gates, bench press in the power rack with the
  // Lifter spotting, a ten-second treadmill sprint, a soak in the spa, and acorns for the Blue Tube. Bests are kept in
  // interiors.flags ('crce.*'); acorns for first times and records. (Plan coordinates, like everything above.)
  {
    const HUD = playHud();
    const flag = (k, d = 0) => (I && I.flags && I.flags[k] !== undefined ? I.flags[k] : d);
    const setFlag = (k, v) => { if (I) I.setFlag(k, v); };
    const award = (g, n, why) => { try { if (g.fun && g.fun.award) g.fun.award(n, why); } catch { /* points are optional */ } };
    const once = (g, k, n, why) => { if (flag(k)) return false; setFlag(k, 1); award(g, n, why); return true; };
    const snd = (g, fn) => { try { const a = g.acts && g.acts.audio; if (a) fn(a); } catch { /* silent */ } };
    const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vD = new THREE.Vector3();
    let IT = null;
    const live = (ints) => { if (ints && ints.inside && ints.inside.it) IT = ints.inside.it; return IT; };
    const toW = (x, y, z, out = vA) => W.localToWorld(out.set(x, y, z));
    const locP = (g) => W.worldToLocal(vB.copy(g.player.pos));
    const faceW = (dx, dz) => { toW(0, 0, 0, vC); toW(dx, 0, dz, vD); return Math.atan2(vD.x - vC.x, -(vD.z - vC.z)); };
    const hold = (g, x, y, z, fdx, fdz) => {
      const PL = g.player; toW(x, y, z); PL.pos.copy(vA); PL.vy = 0; PL.speed = 0; PL.stun = 0.25; PL.sitting = false;
      PL.facing = faceW(fdx, fdz); PL.obj.position.copy(PL.pos); PL.obj.rotation.set(0, PI - PL.facing, 0);
      if (IT && IT.coll) IT.coll.cur = PL.pos.y;
    };
    const release = (g, x, y, z, fdx, fdz) => { hold(g, x, y, z, fdx, fdz); g.player.stun = 0; };
    const spotW = (id) => (IT && IT.spotsW ? IT.spotsW.find(s => s.id === id) : null);
    const follow = (id, g, label) => { const s = spotW(id); if (!s) return; if (!s._o) s._o = [s.x, s.z, s.y, s.label]; s.x = g.player.pos.x; s.z = g.player.pos.z; s.y = g.player.pos.y; if (label) s.label = label; };
    const unfollow = (id) => { const s = spotW(id); if (s && s._o) { [s.x, s.z, s.y, s.label] = s._o; s._o = null; } };
    const relabel = (id, label) => { const s = spotW(id); if (s && s.label !== label) s.label = label; };
    const cam = { on: false, prev: null };
    const camSet = (g, px, py, pz, lx, ly, lz, fov = 55) => { const R = g.rig; R.ext = R.ext || {}; if (!cam.on) { cam.prev = R.ext.override || null; cam.on = true; } R.ext.override = { pos: toW(px, py, pz, new THREE.Vector3()), look: toW(lx, ly, lz, new THREE.Vector3()), fov }; };
    const camOff = (g) => { if (!cam.on) return; cam.on = false; const R = g.rig; if (R.ext) R.ext.override = cam.prev; R.hasHead = false; };
    const GAMES = [];
    const fmt = (s) => s.toFixed(1) + ' s';

    // ---------------------------------------------------------------- free throws on court three: stop the meter in the green
    {
      const h = { x: FT.rim[0], y: FT.rim[1], z: FT.rim[2], ux: 1, uz: 0 }, c = { id: 'crce-freethrow', key: 'crce.ft', x: FT.rim[0] + 4.6, z: FT.rim[2], r: 2.5, label: 'Shoot free throws', title: 'Court three · free throws' };
      const S = { mode: 'idle', ph: 0, t: 0, streak: 0, from: [0, 0, 0], to: [0, 0, 0], res: 0, T: 1, arc: 1, d: 4, sd: 1, msg: '', long: false };
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), ballMat); ball.visible = false; ball.castShadow = true; W.add(ball);
      const C0 = 0.7, zoneOf = (d) => { const w = Math.max(0.055, 0.13 - S.streak * 0.006 - Math.max(0, d - 4.8) * 0.012); return [C0 - w, C0 + w]; };
      const best = () => flag(c.key + '.best');
      const at = (k, s = 0, dy = 0) => [h.x + h.ux * k - h.uz * s, h.y + dy, h.z + h.uz * k + h.ux * s];   // k metres toward the court, s sideways
      const stop = () => { S.mode = 'idle'; S.streak = 0; ball.visible = false; HUD.hide(); relabel(c.id, c.label); };
      ik.spot(c.id, c.x, c.z, c.label, (g, s, ints) => {
        if (!live(ints)) return;
        if (S.mode === 'idle') { S.mode = 'aim'; S.ph = -1.0; S.msg = ''; snd(g, a => a.tick()); return; }
        if (S.mode !== 'aim') return;
        const p = locP(g), d = Math.hypot(p.x - h.x, p.z - h.z), v = 0.5 - 0.5 * Math.cos(S.ph), [z0, z1] = zoneOf(d), err = Math.abs(v - C0) / ((z1 - z0) / 2);
        S.res = err < 0.4 ? 3 : err <= 1 ? 2 : err < 2.3 ? 1 : 0;
        S.sd = Math.random() < 0.5 ? -1 : 1; S.long = v > C0;
        S.from = [ball.position.x, ball.position.y, ball.position.z];
        S.to = S.res >= 2 ? at(0, 0, 0.14) : S.res === 1 ? at(S.long ? -0.15 : 0.2, S.sd * 0.19, 0.1) : S.long ? at(-0.33, S.sd * 0.5, 0.55) : at(0.9, S.sd * 0.3, -0.9);
        S.T = 0.8 + d * 0.04; S.arc = 0.9 + d * 0.14; S.d = d; S.mode = 'fly'; S.t = 0;
        snd(g, a => a.blip(520, 0.07, 'triangle', 0.08));
      }, { r: c.r });
      const result = (g) => {
        const made = S.res >= 2;
        if (made) { S.streak++; snd(g, a => { a.blip(1900, 0.06, 'sine', 0.07); setTimeout(() => a.blip(2500, 0.1, 'sine', 0.06), 70); }); }
        else { S.streak = 0; snd(g, a => (S.res === 1 ? a.bell(392, 0.22) : a.thud())); }
        S.msg = S.res === 3 ? 'SWISH! Nothing but net.' : S.res === 2 ? 'Rattles in. They all count.' : S.res === 1 ? 'CLANG. Off the back iron.' : S.long ? 'Off the glass, way long.' : 'Airball. The shoot-around guy nods kindly.';
        if (!made) return;
        once(g, c.key + '.first', 10, 'First bucket at CRCE');
        if (S.d > 6.3) once(g, c.key + '.deep', 5, 'From downtown');
        if (S.streak > best()) { setFlag(c.key + '.best', S.streak); if (S.streak >= 3) toast(g, `${S.streak} in a row`, 'A new best streak on court three. The meter gets quicker every make.', 3200); }
        if (S.streak === 3) once(g, c.key + '.s3', 3, 'Three in a row'); if (S.streak === 5) once(g, c.key + '.s5', 5, 'Five in a row'); if (S.streak === 10) once(g, c.key + '.s10', 12, 'Ten straight free throws');
      };
      GAMES.push({
        reset: stop,
        update(dt, t, g) {
          if (S.mode === 'idle') return;
          const p = locP(g), px = p.x, py = p.y, pz = p.z;
          if (Math.hypot(px - c.x, pz - c.z) > c.r + 0.9) { stop(); return; }
          const d = Math.max(0.5, Math.hypot(px - h.x, pz - h.z)), dx = (h.x - px) / d, dz = (h.z - pz) / d;
          if (S.mode === 'aim') {
            S.ph += dt * Math.min(6.0, 3.3 + S.streak * 0.3);
            const [z0, z1] = zoneOf(d), v = 0.5 - 0.5 * Math.cos(S.ph);
            ball.visible = true; ball.position.set(px + dx * 0.3, py + 1.72 + v * 0.42, pz + dz * 0.3);
            HUD.show(c.title, (S.msg ? S.msg + '  ·  ' : '') + `Streak ${S.streak}  ·  best ${best()}`); HUD.bar(v, z0, z1);
            relabel(c.id, 'Release the shot');
            if (g.player.speed < 0.4) g.player.facing = faceW(dx, dz);
            return;
          }
          S.t += dt;
          if (S.mode === 'fly') {
            const f = Math.min(1, S.t / S.T), a = S.from, b = S.to;
            ball.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + S.arc * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f); ball.rotation.z -= dt * 9;
            HUD.bar(null);
            if (f >= 1) { S.mode = 'after'; S.t = 0; result(g); HUD.show(c.title, S.msg + `  ·  Streak ${S.streak}  ·  best ${best()}`); }
            return;
          }
          const k = S.t;
          if (S.res >= 2) { const y = h.y + 0.1 - 5.5 * k * k - 1.2 * k, kb = Math.max(0, k - 0.64), q = at(kb * 1.6); ball.position.set(q[0], y > 0.12 ? y : 0.12 + Math.abs(Math.sin(kb * 7.5)) * 0.85 * Math.max(0, 1 - kb * 1.4), q[2]); }
          else { const y = S.to[1] + (S.res === 1 ? 2.4 : 0.6) * k - 4.9 * k * k; ball.position.set(S.to[0] + h.ux * k * 1.9 - h.uz * S.sd * k * 1.5, y > 0.12 ? y : 0.12 + Math.abs(Math.sin(k * 8)) * 0.45 * Math.max(0, 1.5 - k), S.to[2] + h.uz * k * 1.9 + h.ux * S.sd * k * 1.5); }
          ball.rotation.z -= dt * 6;
          if (k > 1.15) { S.mode = 'aim'; S.ph = -0.9; }
        },
      });
    }

    // ---------------------------------------------------------------- the track: a timed lap through orange gates, best kept
    {
      const HOME = [441.7, 300.0], GP = [[465.0, 270.4, 'the north straight'], [489.3, 298.0, 'the east straight'], [475.0, 325.5, 'the rotunda'], [HOME[0], HOME[1], 'the line']];
      const L = { on: false, t: 0, cp: 0 };
      const gate = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 8, 28, PI), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5f05').multiplyScalar(1.7) }));
      gate.visible = false; W.add(gate);
      const DIR = [PI / 2, 0, -PI / 2, PI];   // the way the runner is heading at each gate (east, south, west, north)
      const setGate = () => { const q = GP[L.cp]; gate.position.set(q[0], U, q[1]); gate.rotation.y = DIR[L.cp]; gate.visible = true; };
      const stop = () => { L.on = false; gate.visible = false; HUD.hide(); relabel('crce-lap', 'Run a timed lap'); };
      ik.spot('crce-lap', 441.7, 301.2, 'Run a timed lap', (g, s, ints) => {
        if (!live(ints)) return;
        if (L.on) { stop(); toast(g, 'Lap timer', 'Clock stopped. START · FINISH is not going anywhere.', 2600); return; }
        L.on = true; L.t = 0; L.cp = 0; setGate(); relabel('crce-lap', 'Stop the clock'); snd(g, a => a.blip(880, 0.25, 'square', 0.07));
        const b = flag('crce.lap.best');
        toast(g, 'Lap timer: go!', `North along the pool windows, round the gym, back across the rotunda to this line: follow the orange gates. Eight laps make a mile. ${b ? 'Your best is ' + fmt(b) + '.' : 'Sprint for a medal time.'}`, 5000);
      }, { y: U, r: 1.7 });
      GAMES.push({
        reset: stop,
        update(dt, t, g) {
          if (!L.on) return;
          const p = locP(g); L.t += dt;
          if (p.y < U - 1.2 || L.t > 400) { stop(); toast(g, 'Lap timer', 'You left the track. Clock stopped.', 2600); return; }
          const q = GP[L.cp];
          gate.scale.setScalar(1 + Math.sin(t * 6) * 0.05);
          if (Math.hypot(p.x - q[0], p.z - q[1]) < 3.2) {
            L.cp++; snd(g, a => a.blip(1320, 0.08, 'sine', 0.09));
            if (L.cp === GP.length) {
              const s = L.t, b = flag('crce.lap.best'), rec = !b || s < b, mile = s * (1609.34 / TOTAL), medal = s < 31 ? 'Gold' : s < 42 ? 'Silver' : s < 68 ? 'Bronze' : '';
              if (rec) setFlag('crce.lap.best', Math.round(s * 100) / 100);
              stop();
              toast(g, `Lap: ${fmt(s)}${medal ? '  ·  ' + medal : ''}`, `${rec && b ? 'A new best (was ' + fmt(b) + '). ' : rec ? 'On the board. ' : 'Best is still ' + fmt(b) + '. '}That pace is a ${Math.floor(mile / 60)}:${String(Math.floor(mile % 60)).padStart(2, '0')} mile. The Runner in lane two pretends not to be impressed.`, 5600);
              snd(g, a => a.success());
              if (!once(g, 'crce.lap.first', 10, 'First lap of the CRCE track') && rec && b) award(g, 4, 'CRCE lap record');
              if (medal === 'Gold') once(g, 'crce.lap.gold', 10, 'Gold lap at CRCE');
              return;
            }
            setGate();
          }
          const b = flag('crce.lap.best');
          HUD.show('CRCE track · timed lap', `${fmt(L.t)}  ·  next: ${GP[L.cp][2]}  ·  best ${b ? fmt(b) : 'none yet'}`); HUD.bar(null);
        },
      });
    }

    // ---------------------------------------------------------------- bench press in the middle power rack; the Lifter spots
    {
      const bx = 449.6, bz = 309.5, RY = U + 1.02, LB = [95, 135, 185, 225, 275, 315];
      const B = { on: false, mode: 'down', c: 1, t: 0, reps: 0, strain: 0, lvl: 0, clean: true, say: '', cheer: 0, end: 0, spoiled: false, c0: 0 };
      for (const s of [-1, 1]) ik.box('metal', bx + s * 0.6 - 0.05, RY - 0.07, 308.96, bx + s * 0.6 + 0.05, RY - 0.03, 309.62, { color: '#2a2d33' });   // the safety arms the bar rests on
      const bar = new THREE.Group(), steelM = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.9, roughness: 0.25 }), plateM = new THREE.MeshStandardMaterial({ color: '#1f2124', roughness: 0.6 }), plate2 = new THREE.MeshStandardMaterial({ color: '#c4372b', roughness: 0.55 });
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.1, 8), steelM); rod.rotation.z = PI / 2; bar.add(rod);
      const plates = [];
      for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.045, 20), plateM); m.rotation.z = PI / 2; m.position.x = s * (0.76 + k * 0.05); bar.add(m); plates.push([m, k, s]); } const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 18), plate2); m.rotation.z = PI / 2; bar.add(m); plates.push([m, 3, s]); }
      const load = (lb) => { const n45 = lb >= 315 ? 3 : lb >= 225 ? 2 : lb >= 135 ? 1 : 0, q = lb === 95 || lb === 185 || lb === 275; for (const [m, k, s] of plates) { if (k < 3) m.visible = k < n45; else { m.visible = q; m.position.x = s * (0.76 + n45 * 0.05); } } };
      load(135); bar.position.set(bx, RY, bz); W.add(bar);
      const CHEER = ['Light weight!', 'All you!', 'Drive!', 'One more!', 'Breathe out!', 'Easy money!'];
      const stop = (g) => { B.on = false; bar.position.set(bx, RY, bz); unfollow('crce-bench'); HUD.hide(); if (g) { camOff(g); g.player.obj.rotation.set(0, 0, 0); release(g, bx, U, 311.2, 0, -1); } };
      const finish = (g, ok) => {
        const lb = LB[B.lvl];
        stop(g);
        if (ok) {
          const pr = flag('crce.bench.pr');
          if (lb > pr) setFlag('crce.bench.pr', lb);
          snd(g, a => a.success());
          toast(g, `${lb} lb for five`, lb >= 315 ? 'Three plates. The track stopped running to watch. The Lifter says "all you", and this time it was.' : `Racked clean. The Lifter: "${LB[Math.min(5, B.lvl + 1)]} next. And rerack your weights." ${lb > pr && pr ? 'A new personal record.' : ''}`, 5200);
          if (!once(g, 'crce.bench.first', 10, 'First set on the CRCE bench') && lb > pr) award(g, 5, `Bench PR: ${lb} lb`);
          if (lb >= 225) once(g, 'crce.bench.225', 10, 'Two plates');
        } else toast(g, 'Racked it', `The Lifter guides the bar home. "All you." It was not all you. Press as the bar touches your chest, not before.`, 4600);
      };
      ik.spot('crce-bench', 449.6, 311.2, 'Bench press (the Lifter spots)', (g, s, ints) => {
        if (!live(ints)) return;
        if (!B.on) {
          const pr = flag('crce.bench.pr'); B.lvl = Math.min(5, Math.max(0, LB.indexOf(pr) + 1)); load(LB[B.lvl]);
          B.on = true; B.mode = 'rest'; B.c = 1; B.t = -0.9; B.reps = 0; B.strain = 0; B.say = 'Lifter: "I have got you. Five reps."'; B.cheer = 0; B.end = 0;
          toast(g, `Bench press: ${LB[B.lvl]} lb`, 'Five reps. The bar comes down on its own: press E as it touches your chest (the green end of the meter).', 4600);
          return;
        }
        if (B.end) return;
        const zone = 0.3 - B.lvl * 0.025;
        if (B.mode === 'bottom' || (B.mode === 'down' && B.c <= zone)) { B.mode = 'up'; B.clean = true; B.t = 0; B.c0 = B.c; B.reps++; B.cheer = 0.6; B.say = `Lifter: "${CHEER[(B.reps + B.lvl) % CHEER.length]}"  ·  rep ${B.reps} of 5`; snd(g, a => a.blip(660 + B.reps * 60, 0.09, 'triangle', 0.09)); }
        else if (B.mode === 'down' && !B.spoiled) { B.spoiled = true; B.strain++; B.say = 'Too early: wait for the chest.  ·  strain ' + B.strain + ' of 3'; snd(g, a => a.thud()); }
      }, { y: U, r: 1.6 });
      const SP = LIFT[0];
      GAMES.push({
        reset: () => { B.on = false; bar.position.set(bx, RY, bz); unfollow('crce-bench'); },
        update(dt, t, g, people) {
          const tr = people[SP];
          if (!B.on) { if (tr && tr.turned) { tr.turned = false; tr.holder.rotation.y = tr.def.ry; tr.holder.position.z = tr.def.z; } return; }
          const PL = g.player, Td = 1.1 - B.lvl * 0.1;
          B.t += dt;
          if (B.end) { B.c = Math.min(1, B.c + dt * 1.2); if (B.t > 0.9) { finish(g, B.end === 1); return; } }
          else if (B.mode === 'rest') { B.c = 1; if (B.t > 0.4) { B.mode = 'down'; B.t = 0; B.spoiled = false; } }
          else if (B.mode === 'down') { B.c = Math.max(0, 1 - B.t / Td); if (B.c <= 0) { B.mode = 'bottom'; B.t = 0; } }
          else if (B.mode === 'bottom') {
            B.c = 0;
            if (B.spoiled || B.t > 0.42) { if (!B.spoiled) { B.strain++; B.say = 'Stuck! The Lifter helps it up.  ·  strain ' + B.strain + ' of 3'; snd(g, a => a.thud()); } B.mode = 'up'; B.clean = false; B.t = 0; B.c0 = 0; }
          } else if (B.mode === 'up') {
            const d = B.clean ? 0.42 : 0.95; B.c = Math.min(1, B.c0 + (1 - B.c0) * (B.t / d));
            if (B.t >= d) { if (B.reps >= 5) { B.end = 1; B.t = 0; } else if (B.strain >= 3) { B.end = 2; B.t = 0; } else { B.mode = 'rest'; B.t = 0; } }
          }
          if (B.strain >= 3 && !B.end && B.mode !== 'up') { B.end = 2; B.t = 0; }
          // the lifter on the bench (head north, under the bar), the bar in the hands, the Lifter turned round to spot
          const c = B.c, by = U + 0.9 + 0.36 * c;
          toW(bx, U + 0.6, bz + 1.42); PL.pos.copy(vA); PL.vy = 0; PL.speed = 0; PL.stun = 0.25; PL.obj.position.copy(PL.pos); PL.obj.rotation.set(-PI / 2, 0, 0);
          const ch = PL.char;
          if (ch && ch.arms) {
            ch.pose(0, 0, t);
            for (const m of ch.arms) { m.sh.rotation.x = -1.05 - 0.52 * c; m.sh.rotation.z = m.s * (0.85 - 0.7 * c); m.el.rotation.x = -1.75 * (1 - c); }
            for (const l of ch.legs) { l.hip.rotation.x = -0.3; l.knee.rotation.x = 1.5; }
          }
          bar.position.set(bx, by, bz + 0.06);
          if (tr) { tr.turned = true; tr.holder.rotation.y = tr.def.ry + PI; tr.holder.position.z = tr.def.z - 0.3; B.cheer = Math.max(0, B.cheer - dt); for (const m of tr.ch.arms) { m.sh.rotation.x = B.cheer > 0 ? -2.7 : -0.75 - 0.25 * c; m.sh.rotation.z = m.s * 0.2; m.el.rotation.x = B.cheer > 0 ? -0.3 : -0.5; } }
          camSet(g, bx + 1.7, U + 1.95, bz + 3.0, bx, U + 0.85, bz + 0.1, 52);
          follow('crce-bench', g, 'Press!');
          HUD.show(`Bench press · ${LB[B.lvl]} lb`, B.say || `rep ${B.reps} of 5`); HUD.bar(c, 0, 0.3 - B.lvl * 0.025);
        },
      });
    }

    // ---------------------------------------------------------------- the treadmill by the rotunda windows: a ten-second sprint (tap E)
    {
      const tx = RC[0], tz = RC[1] + 6.35 - 0.1, R = { on: false, t: 0, v: 0, d: 0, ph: 0, cd: 0, cool: 0 };
      const stop = (g) => { R.on = false; unfollow('crce-treadmill'); HUD.hide(); if (g) release(g, RC[0], U, RC[1] + 4.6, 0, 1); };
      ik.spot('crce-treadmill', RC[0], RC[1] + 4.6, 'Treadmill sprint (tap E)', (g, s, ints) => {
        if (!live(ints)) return;
        if (!R.on) { if (R.cool > 0) return; R.on = true; R.t = -2.2; R.v = 0; R.d = 0; R.cd = 3; const b = flag('crce.sprint.best'); toast(g, 'Treadmill sprint', `Ten seconds, flat out. Tap E as fast as you can once the belt starts.${b ? ' Best: ' + b.toFixed(1) + ' m.' : ''}`, 3600); return; }
        if (R.t < 0 || R.t > 10) return;
        R.v = Math.min(8.2, R.v + 0.95); snd(g, a => a.tick());
      }, { y: U, r: 2.0 });
      GAMES.push({
        reset: () => { R.on = false; unfollow('crce-treadmill'); },
        update(dt, t, g) {
          if (!R.on) { if (R.cool > 0) R.cool -= dt; return; }
          const PL = g.player; R.t += dt;
          hold(g, tx, U + 0.215, tz, 0, 1);
          if (R.t < 0) { const n = Math.ceil(-R.t / 0.75); if (n !== R.cd) { R.cd = n; snd(g, a => a.blip(660, 0.12, 'square', 0.06)); } HUD.show('Treadmill sprint', `Belt starts in ${n}...`); HUD.bar(null); }
          else if (R.t <= 10) {
            if (R.cd) { R.cd = 0; snd(g, a => a.blip(1320, 0.3, 'square', 0.07)); }
            R.v = Math.max(0, R.v - R.v * 0.95 * dt); R.d += R.v * dt; R.ph += dt * (4 + R.v * 1.5);
            if (PL.char) PL.char.pose(R.ph, Math.min(1.8, 0.3 + R.v / 4), t);
            HUD.show('Treadmill sprint', `${(R.v * 2.237).toFixed(1)} mph  ·  ${R.d.toFixed(1)} m  ·  ${(10 - R.t).toFixed(1)} s left  ·  tap E!`); HUD.bar(R.v / 8.2, 0.78, 1);
          } else {
            const d = R.d, b = flag('crce.sprint.best'), rec = d > b;
            if (rec) setFlag('crce.sprint.best', Math.round(d * 10) / 10);
            stop(g); R.cool = 2.5;
            toast(g, `${d.toFixed(1)} m in ten seconds`, (d >= 55 ? 'The belt is smoking. The runner next to you has stopped to watch. ' : d >= 35 ? 'Quick. Gregory Drive blurred in the window, and you are fairly sure you out-ran the 22 Illini. ' : 'A brisk jog. The bus on Gregory Drive pulled away from you. ') + (rec && b ? `A new best (was ${b.toFixed(1)} m).` : rec ? 'On the board.' : `Best is still ${b.toFixed(1)} m.`), 5200);
            if (!once(g, 'crce.sprint.first', 8, 'Treadmill sprint at CRCE') && rec && b) award(g, 3, 'Treadmill best');
            if (d >= 55) { once(g, 'crce.sprint.55', 10, 'Out-ran the bus'); snd(g, a => a.success()); }
            return;
          }
          follow('crce-treadmill', g, R.t < 0 ? 'Get ready...' : 'Sprint!');
        },
      });
    }

    // ---------------------------------------------------------------- the spa: get in, let leg day go, and do not outstay the lifeguard
    {
      const a = -PI / 3, sx = SPA.x + Math.cos(a) * 1.95, sz = SPA.z + Math.sin(a) * 1.95, Q = { on: false, t: 0, warned: false, done: false };
      const stop = (g) => { Q.on = false; unfollow('crce-spa'); HUD.hide(); if (g) { g.player.sitting = false; release(g, SPA.x + SPA.r + 0.6, 0, SPA.z, -1, 0); } };
      ik.spot('crce-spa', SPA.x + SPA.r + 0.6, SPA.z, 'Soak in the spa', (g, s, ints) => {
        if (!live(ints)) return;
        if (Q.on) { const t = Q.t; stop(g); toast(g, 'Spa', t < 12 ? 'Out already? Your legs file a complaint.' : 'You climb out glowing. Stairs are possible again. Leg day is forgiven.', 3600); return; }
        Q.on = true; Q.t = 0; Q.warned = false; Q.done = false;
        toast(g, 'Spa', '102 degrees and a jet that finds exactly the right spot in your back. Stay until the soreness is gone. Press E to get out.', 4600);
      }, { r: 1.6 });
      GAMES.push({
        reset: () => { Q.on = false; unfollow('crce-spa'); },
        update(dt, t, g) {
          if (!Q.on) return;
          const PL = g.player; Q.t += dt;
          hold(g, sx, -0.92, sz, -Math.cos(a), -Math.sin(a)); PL.sitting = true;
          if (PL.char) PL.char.pose(0, 0, t, 0, 1);
          const sore = Math.max(0, 1 - Q.t / 12);
          if (sore <= 0 && !Q.done) { Q.done = true; snd(g, x => x.chirp()); if (!once(g, 'crce.spa.first', 8, 'Leg day forgiven')) toast(g, 'Spa', 'Soreness: gone. You could stay forever. (You cannot. Fifteen minutes, max.)', 3400); }
          if (Q.t > 26 && !Q.warned) { Q.warned = true; snd(g, x => x.blip(2400, 0.5, 'square', 0.05)); toast(g, 'Lifeguard', 'TWEEEET. "Spa is fifteen minutes, max. You have been in there for forty. I can see you."', 4200); }
          if (Q.t > 34) { stop(g); toast(g, 'Spa', 'You get out, pruned and extremely relaxed. The lifeguard nods.', 3200); once(g, 'crce.spa.whistle', 5, 'Whistled out of the spa'); return; }
          follow('crce-spa', g, 'Get out of the spa');
          HUD.show('Spa · 102 °F', sore > 0 ? 'Soreness melting away...' : Q.warned ? 'The lifeguard is looking right at you.' : 'Fully recovered. Press E to get out.'); HUD.bar(sore, 0, 0.08);
        },
      });
    }

    // ---------------------------------------------------------------- table tennis in the Social Corridor: first to five against the club
    {
      const tx = 455.0, tz = 274.6, TH = 0.76, HL = 1.37, HW = 0.7625, zN = tz - HL - 0.12, zS = tz + HL + 0.12;
      ik.box({ preset: 'matte', rough: 0.55 }, tx - HW, TH - 0.03, tz - HL, tx + HW, TH, tz + HL, { color: '#1f4f86' });
      for (const [x0, z0, x1, z1] of [[-HW, -HL, HW, -HL + 0.02], [-HW, HL - 0.02, HW, HL], [-HW, -HL, -HW + 0.02, HL], [HW - 0.02, -HL, HW, HL], [-0.005, -HL, 0.005, HL]]) ik.box('paint', tx + x0, TH, tz + z0, tx + x1, TH + 0.002, tz + z1, { color: '#f4f4f0', skip: 'b' });
      ik.box({ preset: 'fabric', side: 'double' }, tx - HW - 0.15, TH, tz - 0.004, tx + HW + 0.15, TH + 0.1525, tz + 0.004, { color: '#16181b' });
      ik.box('paint', tx - HW - 0.15, TH + 0.14, tz - 0.006, tx + HW + 0.15, TH + 0.155, tz + 0.006, { color: '#f4f4f0' });
      for (const s of [-1, 1]) { ik.box('metal', tx + s * (HW + 0.15) - 0.012, TH - 0.03, tz - 0.012, tx + s * (HW + 0.15) + 0.012, TH + 0.16, tz + 0.012, { color: '#2a2d33' }); for (const e of [-1, 1]) ik.box('metal', tx + s * (HW - 0.2) - 0.025, 0, tz + e * (HL - 0.35) - 0.025, tx + s * (HW - 0.2) + 0.025, TH - 0.03, tz + e * (HL - 0.35) + 0.025, { color: '#2a2d33' }); }
      ik.solidBox(tx - HW, tz - HL, tx + HW, tz + HL, 0, TH + 0.16);
      ik.text('', XE - 0.04, 2.2, tz, { w: 2.6, h: 0.9, ry: -PI / 2, bg: C.navy, fg: '#efe3c4', lines: ['TABLE TENNIS CLUB', 'winner stays on · first to five'], font: 'Georgia, serif', weight: 500, size: 0.3 });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3d6' })); ball.visible = false; W.add(ball);
      ik.npc(tx, zN - 0.6, { pose: 'stand', ry: 0, seed: 905, look: ATH(4), name: 'Table tennis club', say: ['Winner stays on. I have been on since noon.', 'Stand at the south end and press E as the ball reaches you. Too early is as bad as too late.', 'The rallies get quicker. So do I.'] });
      const OPP = ik.npcs.length - 1;
      const P = { on: false, dir: 1, f: 0, T: 1, rally: 0, top: 0, you: 0, club: 0, x0: 0, x1: 0, hit: false, wait: 0, swing: 0, oswing: 0, msg: '', bounced: false };
      const SX = tx, SZ = zS + 0.7;
      const win = () => Math.max(0.11, 0.18 - P.rally * 0.005);
      const serve = (dir, msg) => { P.dir = dir; P.f = 0; P.T = 1.05; P.rally = 0; P.hit = false; P.wait = 1.1; P.msg = msg || ''; P.x0 = tx; P.x1 = tx + (Math.random() - 0.5) * 0.8; P.bounced = false; };
      const stop = () => { P.on = false; ball.visible = false; HUD.hide(); relabel('crce-tt', 'Play table tennis (first to five)'); };
      const leg = (dir) => { P.dir = dir; P.f = 0; P.hit = false; P.bounced = false; P.x0 = ball.position.x; P.x1 = tx + (Math.random() - 0.5) * 0.9; };
      ik.spot('crce-tt', SX, SZ, 'Play table tennis (first to five)', (g, s, ints) => {
        if (!live(ints)) return;
        if (!P.on) { P.on = true; P.you = 0; P.club = 0; P.top = 0; serve(1, 'The club serves.'); toast(g, 'Table tennis', 'First to five. Press E as the ball reaches your end (the green end of the meter). The rallies get quicker.', 4600); return; }
        if (P.wait > 0 || P.dir < 0 || P.hit) return;
        P.hit = true; P.swing = 0.28;
        const e = (1 - P.f) * P.T;
        if (Math.abs(e) <= win()) { P.rally++; P.top = Math.max(P.top, P.rally); P.T = Math.max(0.5, P.T * 0.95); leg(-1); P.msg = ''; snd(g, a => a.blip(1050, 0.04, 'square', 0.07)); }
        else P.msg = 'Swung too early!';
      }, { r: 1.5 });
      const point = (g, mine, msg) => {
        if (mine) P.you++; else P.club++;
        snd(g, a => (mine ? a.blip(1320, 0.15, 'sine', 0.09) : a.thud()));
        if (P.you >= 5 || P.club >= 5) {
          const won = P.you >= 5, top = P.top, b = flag('crce.tt.best');
          if (top > b) setFlag('crce.tt.best', top);
          stop();
          toast(g, won ? `You win ${P.you} to ${P.club}` : `The club wins ${P.club} to ${P.you}`, (won ? 'Winner stays on. The club player hands over the good paddle without a word. ' : 'Good game. "Winner stays on," says the club player, staying on. ') + `Longest rally: ${top}${top > b && b ? ', a new best' : ''}.`, 5600);
          once(g, 'crce.tt.first', 5, 'A game of table tennis at CRCE');
          if (won) { if (!once(g, 'crce.tt.win', 12, 'Beat the table tennis club')) award(g, 2, 'Winner stays on'); snd(g, a => a.success()); }
          if (top >= 8) once(g, 'crce.tt.r8', 6, 'An eight-shot rally');
          return;
        }
        serve(mine ? -1 : 1, msg);
      };
      GAMES.push({
        reset: stop,
        update(dt, t, g, people) {
          const op = people[OPP];
          if (op) { P.oswing = Math.max(0, P.oswing - dt); const k = P.oswing > 0 ? Math.sin((1 - P.oswing / 0.28) * PI) : 0; for (const m of op.ch.arms) { m.sh.rotation.x = m.s > 0 ? -0.9 - 0.9 * k : -0.5; m.sh.rotation.z = m.s * (0.25 + (m.s > 0 ? 0.5 * k : 0)); m.el.rotation.x = -1.2 + 0.6 * k; } }
          if (!P.on) return;
          const p = locP(g), PL = g.player;
          if (Math.hypot(p.x - SX, p.z - SZ) > 3.2) { stop(); toast(g, 'Table tennis', 'You wander off mid-game. The club player shrugs and practices serves.', 3000); return; }
          if (PL.speed < 0.4) PL.facing = faceW(0, -1);
          P.swing = Math.max(0, P.swing - dt);
          if (P.swing > 0 && PL.char && PL.char.arms) { const k = Math.sin((1 - P.swing / 0.28) * PI); for (const m of PL.char.arms) if (m.s > 0) { m.sh.rotation.x = -0.6 - 1.2 * k; m.sh.rotation.z = m.s * (0.2 + 0.6 * k); m.el.rotation.x = -1.3 + 0.7 * k; } }
          const a = P.dir > 0 ? zN : zS, b = P.dir > 0 ? zS : zN;
          ball.visible = true;
          if (P.wait > 0) { P.wait -= dt; ball.position.set(P.x0, TH + 0.3 + Math.abs(Math.sin(t * 6)) * 0.05, a); if (P.wait <= 0) { snd(g, x => x.blip(900, 0.04, 'square', 0.06)); if (P.dir > 0) P.oswing = 0.28; else P.swing = 0.28; } }
          else {
            P.f += dt / P.T;
            const f = P.f, fb = 0.7, u = Math.min(1, f / fb), v = Math.max(0, (f - fb) / (1 - fb));
            const y = f < fb ? TH + 0.03 + 0.27 * (1 - u) + 0.2 * u * (1 - u) * 2 : TH + 0.03 + 0.3 * Math.sin(Math.min(1.6, v) * PI * 0.6);
            ball.position.set(P.x0 + (P.x1 - P.x0) * Math.min(1.2, f), Math.max(0.03, y), a + (b - a) * f);
            if (!P.bounced && f >= fb) { P.bounced = true; snd(g, x => x.tick()); }
            if (P.dir > 0) { if (f >= 1 + Math.max(0.14, win() / P.T)) { point(g, false, P.hit ? 'Swung too early. The club serves.' : 'Past you! The club serves.'); return; } }
            else if (f >= 1) {
              if (Math.random() < Math.min(0.42, Math.max(0, (P.rally - 2) * 0.05))) { point(g, true, ['Into the net! Your serve.', 'Long! Your serve.', 'The club player whiffs. Your serve.'][P.rally % 3]); return; }
              P.oswing = 0.28; leg(1); snd(g, x => x.blip(880, 0.04, 'square', 0.06));
            }
          }
          const w = win() / P.T, mk = P.dir > 0 ? P.f : 1 - P.f;
          relabel('crce-tt', 'Swing!');
          HUD.show('Table tennis · first to five', `You ${P.you}  ·  Club ${P.club}  ·  rally ${P.rally}${P.msg ? '  ·  ' + P.msg : ''}`); HUD.bar(P.wait > 0 ? (P.dir > 0 ? 0 : 1) : mk, Math.max(0, 1 - w), 1);
        },
      });
    }

    // ---------------------------------------------------------------- acorns for the Blue Tube (the ride itself is above)
    {
      let was = false;
      GAMES.push({ reset() { was = false; }, update(dt, t, g) { if (was && !RIDE.on) { const n = flag('crce.rides') + 1; setFlag('crce.rides', n); if (!once(g, 'crce.slide.first', 10, 'Rode the Blue Tube') && n === 5) award(g, 8, 'Five rides down the Blue Tube'); } was = RIDE.on; } });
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

  // ================================================================== into the kit's local frame (door 0 faces south: a half turn)
  {
    for (const B of ik.buckets.values()) {
      const p = B.p, nn = B.n;
      for (let i = 0; i < p.length; i += 3) { p[i] = OX - p[i]; p[i + 2] = OZ - p[i + 2]; nn[i] = -nn[i]; nn[i + 2] = -nn[i + 2]; }
    }
    const b = new THREE.Box3(), v = new THREE.Vector3();
    for (const B of ik.buckets.values()) for (let i = 0; i < B.p.length; i += 3) b.expandByPoint(v.set(B.p[i], B.p[i + 1], B.p[i + 2]));
    ik.bounds = b;
    const P2 = ([x, z]) => toL(x, z);
    for (const s of ik.solids) s.ring = s.ring.map(P2);
    for (const f of ik.floors) f.ring = f.ring.map(P2);
    for (const c of ik.ceilings) c.ring = c.ring.map(P2);
    ik.ramps = ik.ramps.map(r => ({ x0: OX - r.x1, x1: OX - r.x0, z0: OZ - r.z1, z1: OZ - r.z0, axis: r.axis, neg: !r.neg, y0: r.y0, y1: r.y1 }));
    for (const L of ik.lights) [L.x, L.z] = P2([L.x, L.z]);
    for (const s of ik.spots) [s.x, s.z] = P2([s.x, s.z]);
    for (const e of ik.exits) [e.x, e.z] = P2([e.x, e.z]);
    for (const n of ik.npcs) { [n.x, n.z] = P2([n.x, n.z]); n.ry += PI; if (n.path) n.path = n.path.map(P2); }
    for (const me of ik.textMeshes) { ik.root.remove(me); W.add(me); }
  }
  // the entrance (local frame: the door at the origin, facing in along +z)
  ik.entrance({ w: 4.2, h: 2.55, frame: 'metal', frameColor: '#3a3d40', mat: '#2a2c30', r: 1.6 });
}

// ---------------------------------------------------------------------------------------------- textures and helpers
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

function mergeG(gs) {
  const pos = [], nrm = [];
  for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); return g;
}
function waveNormalTexture() {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N);
  const h = (x, y) => { const u = x / N * 2 * Math.PI, v = y / N * 2 * Math.PI; return Math.sin(u * 3 + Math.sin(v * 2) * 1.2) * 0.5 + Math.sin(v * 4 + u * 1) * 0.35 + Math.sin((u + v) * 7) * 0.12 + Math.sin(u * 11 - v * 5) * 0.06; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1); let nx = -dx * 6, ny = -dy * 6, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; const i = (y * N + x) * 4; im.data[i] = (nx * 0.5 + 0.5) * 255; im.data[i + 1] = (ny * 0.5 + 0.5) * 255; im.data[i + 2] = (nz * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function causticTexture() {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineCap = 'round';
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = Array.from({ length: 22 }, () => [r() * N, r() * N]);
  for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) {
    let d1 = 1e9, d2 = 1e9;
    for (const [px, py] of pts) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const d = Math.hypot(x - px - ox, y - py - oy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = d2 - d1; if (e < 3.2) { g.fillStyle = `rgba(255,255,255,${(1 - e / 3.2) * 0.9})`; g.fillRect(x, y, 2, 2); }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.center.set(0.5, 0.5); return t;
}
function streakTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) { const x = r() * 128, y = r() * 256, h = 20 + r() * 70, w = 1 + r() * 2.5; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.35 + r() * 0.5})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillRect(x, y - 256, w, h); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function dotTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv);
}
function brickTexture() {
  // running-bond red-orange brick with light mortar, 1.2 m square (6 bricks x 18 courses)
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  g.fillStyle = '#c9bba6'; g.fillRect(0, 0, N, N);
  let s = 23; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const rows = 18, cols = 6, bh = N / rows, bw = N / cols, m = 2.2;
  for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
    const ox = (y % 2) * bw / 2, k = 0.86 + r() * 0.24, hue = r();
    const c = [Math.round((150 + hue * 30) * k), Math.round((68 + hue * 18) * k), Math.round((46 + hue * 10) * k)];
    g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(x * bw + ox + m / 2, y * bh + m / 2, bw - m, bh - m);
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x * bw + ox + m / 2, y * bh + bh - m * 1.5, bw - m, m);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function netTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 48; const g = cv.getContext('2d');
  g.clearRect(0, 0, 512, 48); g.strokeStyle = '#1b1b1d'; g.lineWidth = 1.6;
  for (let x = 0; x <= 512; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 48); g.stroke(); }
  for (let y = 0; y <= 48; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 512, 5); g.fillRect(0, 44, 512, 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ballTexture(base, seam) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 64); g.strokeStyle = seam; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); g.stroke(); for (const x of [32, 96]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); }
  g.beginPath(); g.ellipse(64, 32, 20, 32, 0, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
