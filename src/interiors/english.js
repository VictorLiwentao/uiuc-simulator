// English Building (608 S Wright St), the former Woman's Building: hero interior.
//
// What it models (entered through the north tower's arched door on the Main Quad front; the local frame runs west
// into the building, +x = south, so the east-wing corridor runs south from the stair hall toward the other tower):
//  - Ground floor (Floor 1): the tower vestibule; the oak-floored stair hall of Stairwell 2 with its switchback stair
//    (cream turned balusters, dark treads, curved bottom step), globe pendants, radiator, wooden armchairs, red EXIT
//    signs over two double doorways and the "STAIRWELL 2 / FLOOR 1 / FLOOR G TO 3" sign, plus the stair down to G;
//    the long east-wing corridor (polished floor, dark wood wainscot, end doors with sidelights); theatre-style
//    classroom 160 (tiered brown seats with wood arms, chalkboards, screen, wooden lectern, white sash windows);
//    seminar room 113 (U of beige tables, cream caster chairs, taupe dado band, Epson projector, tackboard); a
//    graduate assistants' office; and the skylit atrium in the old courtyard, seen from its lower floor (yellow
//    chairs, white tables, blue and brown carpet) up through the well to the gallery: thick taupe moulded
//    balustrade with glass, clerestory office windows, riveted steel trusses, white cylinder pendants, ridge skylight.
//    The gallery level is drawn, not walkable (one extra level only: the basement).
//  - Basement (Floor G, down Stairwell 2): dim older finishes (glazed tile wainscot, concrete, exposed pipes, caged
//    bulbs); the Room 8 computer lab (iMacs on yellow desks, blue and yellow wall band, high windows, white columns,
//    the subject-code boards); a long corridor west to the room where the Woman's Building's swimming pool was. The
//    empty tiled basin there is this game's reading of it (the pool's present state is not documented).
//
// History used (University of Illinois Archives "UIHistories" virtual tour; Wikipedia "English Building (University
// of Illinois Urbana-Champaign)"): dedicated 16 Oct 1905 as the Woman's Building (McKim, Mead & White; the same day
// Edmund J. James was installed as president); a pool and locker rooms on the lower level, a 92 x 50 ft gymnasium on
// the second storey; 1913 addition (east colonnade); renamed Bevier Hall 1947, English Building 1956; the atrium is
// the former courtyard (Commons blueprint note). Legend (Daily Illini "Beware of these CU, University haunted hot
// spots" 2021; LAS News "Campus myth hunters" 2010; Michael Kleen "University of Illinois suicidal specters" 2018,
// citing Troy Taylor; Wikipedia): a young woman is said to haunt the building after dying there, most often said to
// have drowned in the pool (versions differ: accident, suicide, murder); reports of footsteps, doors opening and
// closing on their own, flickering lights, creaking floors, a faint woman's voice; one telling puts her room where the
// rhetoric office (now graduate assistants' offices) is. Archive researchers found no record of a drowning and the
// building was never a dormitory: all of it is presented here as legend.
//
// Photo sources (viewed, not shipped): Wikimedia Commons "UIUC English Atrium.jpg", "UIUC English Stairs.jpg",
// "UIUC English Computer Lab.jpg", "PSM V67 D763 The womens building university of illinois.png"; Illinois
// Technology Services answers pages "Technology Enhanced Classrooms, English Building 160 / 113 / 259" (room views).
// Room 8 (basement computer lab) from Technology Services' lab list.
//
// Mission hooks (folklore missions come later; everything is normal unless the flag is set):
//  - ctx.flags['english-haunt'] (read every frame, so it reacts without a rebuild): the pool-room lamp and a basement
//    corridor bulb flicker, a closed office door across from the graduate office creaks open a little and shuts, and
//    the graduate office turns cold blue.
//  - hidden spots (shown with flag 'spot:<id>'): 'english-ghost-pool' (deep end of the old pool, basement),
//    'english-ghost-stair' (Stairwell 2 landing), 'english-ghost-room' (the graduate office of the legend).
//  - visible spot 'english-plaque' (stair hall): the Woman's Building history plaque.
import * as THREE from 'three';

export const meta = { id: 'english', name: 'English Building', osm: 'w137490832', doors: [{ at: [-56.6, -48.0] }] };

const YB = -3.2;            // basement floor (Floor G)
const CB = -0.35;           // basement ceiling
const C = {
  cream: '#f6f2e8', cream2: '#f1ebdd', trim: '#faf7f0', taupe: '#b9a78b', taupeD: '#9c8a70', wain: '#4a3222',
  tread: '#2b211b', oak: '#b07a46', brass: '#b8913f', red: '#e2262e',
};

export function build(ik, ctx) {
  const K = mirrorKit(ik);
  const flags = ctx.flags || {};
  ik.ambient = { sky: '#fff6ea', ground: '#8a7c68', k: 1.0, env: 0.42 };   // the upper floor's; the basement's are
  ik.keyK = 0.85;                                                           // blended in by the update below
  const PI = Math.PI;
  const L = {};                               // light indices (for the haunt effects)
  const light = (key, x, y, z, o) => { L[key] = ik.lights.length; K.light(x, y, z, o); };

  // ------------------------------------------------------------------ helpers
  // walls along x (constant z) or along z (constant x); doors: [[a, b, h]] in absolute coordinates along the wall
  const wz = (m, z, xa, xb, y0, y1, doors = [], o = {}) => K.wall(m, xa, z, xb, z, y0, y1, { thick: o.thick ?? 0.2, color: o.color, openings: doors.map(([a, b, h]) => ({ at: a - xa, w: b - a, y0, y1: y0 + h })), collide: o.collide });
  const wx = (m, x, za, zb, y0, y1, doors = [], o = {}) => K.wall(m, x, za, x, zb, y0, y1, { thick: o.thick ?? 0.2, color: o.color, openings: doors.map(([a, b, h]) => ({ at: a - za, w: b - a, y0, y1: y0 + h })), collide: o.collide });
  // a box on a wall face. axis 'z': the wall is at z = f, u runs along x; axis 'x': wall at x = f, u along z.
  // v is the distance out from the face along n (+1 / -1).
  const B = (m, axis, f, n, u0, u1, y0, y1, v0, v1, color) => {
    if (axis === 'z') K.box(m, u0, y0, f + n * v0, u1, y1, f + n * v1, { color });
    else K.box(m, f + n * v0, y0, u0, f + n * v1, y1, u1, { color });
  };
  const faceRy = (axis, n) => axis === 'z' ? (n > 0 ? 0 : PI) : (n > 0 ? PI / 2 : -PI / 2);
  const onFace = (axis, f, n, u, v) => axis === 'z' ? [u, f + n * v] : [f + n * v, u];
  // a closed panelled door drawn on a wall face (centre u = c), with frame, knob, optional glass and transom
  function door(axis, f, n, c, y, o = {}) {
    const w = o.w ?? 0.95, h = o.h ?? 2.25, fc = o.frame ?? '#3b2618', lc = o.color ?? '#6a4428';
    B('wood', axis, f, n, c - w / 2 - 0.09, c - w / 2, y, y + h + 0.09, 0, 0.035, fc);
    B('wood', axis, f, n, c + w / 2, c + w / 2 + 0.09, y, y + h + 0.09, 0, 0.035, fc);
    B('wood', axis, f, n, c - w / 2 - 0.09, c + w / 2 + 0.09, y + h, y + h + 0.1, 0, 0.04, fc);
    if (o.leaf !== false) {
      B('wood', axis, f, n, c - w / 2, c + w / 2, y, y + h, 0, 0.03, lc);
      // raised panels
      for (const [a, b] of o.glass ? [[0.12, 0.95]] : [[0.12, 0.95], [1.1, h - 0.15]]) B('wood', axis, f, n, c - w / 2 + 0.12, c + w / 2 - 0.12, y + a, y + b, 0.03, 0.045, o.panel ?? lc);
      if (o.glass) B('glow', axis, f, n, c - w / 2 + 0.16, c + w / 2 - 0.16, y + 1.15, y + h - 0.2, 0.03, 0.04, o.glassC ?? new THREE.Color('#c9cfcc').multiplyScalar(0.55));
      const k = o.hinge === 'l' ? c + w / 2 - 0.1 : c - w / 2 + 0.1;
      B('chrome', axis, f, n, k - 0.025, k + 0.025, y + 0.98, y + 1.04, 0.03, 0.09, '#c9b27a');
    }
    if (o.transom) { B('glow', axis, f, n, c - w / 2, c + w / 2, y + h + 0.14, y + h + 0.5, 0.0, 0.02, new THREE.Color(o.transom).multiplyScalar(o.tk ?? 0.7)); B('wood', axis, f, n, c - w / 2 - 0.09, c + w / 2 + 0.09, y + h + 0.5, y + h + 0.58, 0, 0.04, fc); for (const s of [-1, 1]) B('wood', axis, f, n, c + s * (w / 2 + 0.045) - 0.045, c + s * (w / 2 + 0.045) + 0.045, y + h + 0.1, y + h + 0.5, 0, 0.035, fc); B('wood', axis, f, n, c - 0.02, c + 0.02, y + h + 0.1, y + h + 0.5, 0, 0.03, fc); }
    if (o.plate) { const [px, pz] = onFace(axis, f, n, c + (o.hinge === 'l' ? -1 : 1) * (w / 2 + 0.28), 0.03); K.text(o.plate, px, y + 1.55, pz, { w: 0.2, h: 0.13, ry: faceRy(axis, n), bg: '#2b2b2b', fg: '#f2efe6', px: 96 }); }
  }
  // dark wood wainscot (or a painted band) along a wall face from a to b, skipping gaps [[a, b]]
  function wains(axis, f, n, a, b, y, h, gaps = [], o = {}) {
    const m = o.m ?? 'wood', col = o.color ?? C.wain;
    let u = a; const runs = [];
    for (const [ga, gb] of [...gaps].sort((p, q) => p[0] - q[0])) { if (ga > u) runs.push([u, ga]); u = Math.max(u, gb); }
    if (b > u) runs.push([u, b]);
    for (const [ra, rb] of runs) {
      B(m, axis, f, n, ra, rb, y, y + h, 0, o.d ?? 0.025, col);
      if (o.cap !== false) B(m, axis, f, n, ra, rb, y + h, y + h + 0.05, 0, (o.d ?? 0.025) + 0.025, o.capColor ?? col);
      if (o.base !== false) B('paint', axis, f, n, ra, rb, y, y + 0.14, 0, (o.d ?? 0.025) + 0.015, o.baseColor ?? '#2a1f18');
      if (o.panels) for (let p = ra + 0.15; p + 0.9 < rb - 0.1; p += 1.05) B(m, axis, f, n, p, p + 0.9, y + 0.25, y + h - 0.15, o.d ?? 0.025, (o.d ?? 0.025) + 0.012, o.panelColor ?? col);
    }
  }
  // quad with a chosen facing (flip the winding if needed)
  function quadF(m, a, b, c, d, want, color) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) K.quad(m, a, d, c, b, color); else K.quad(m, a, b, c, d, color);
  }
  // a beam in the x-y plane from (x0, y0) to (x1, y1) at z, cross-section h (in-plane) x w (along z)
  function beamXY(m, x0, y0, x1, y1, z, h, w, color) {
    const L2 = Math.hypot(x1 - x0, y1 - y0); if (L2 < 1e-3) return;
    K.geo(m, new THREE.BoxGeometry(L2, h, w), (x0 + x1) / 2, (y0 + y1) / 2, z, { rz: Math.atan2(y1 - y0, x1 - x0), color });
  }
  const glowC = (c, k) => new THREE.Color(c).multiplyScalar(k);
  // crown moulding along a wall face
  const crown = (axis, f, n, a, b, y, col = C.trim) => { B('paint', axis, f, n, a, b, y - 0.12, y, 0, 0.06, col); B('paint', axis, f, n, a, b, y - 0.05, y, 0.06, 0.12, col); };
  // a globe pendant like the stair hall's: rods, brass ring, a glowing bowl
  function globe(x, y, z) {
    K.tube('metal', [x, y, z], [x, y - 0.55, z], 0.01, 4);
    for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; K.tube('metal', [x, y - 0.55, z], [x + Math.cos(a) * 0.27, y - 0.8, z + Math.sin(a) * 0.27], 0.007, 4); }
    K.geo('metal', new THREE.TorusGeometry(0.29, 0.015, 5, 22), x, y - 0.8, z, { rx: PI / 2, color: C.brass });
    const g = new THREE.SphereGeometry(0.3, 18, 8, 0, PI * 2, PI / 2, PI / 2); K.geo('glow', g, x, y - 0.8, z, { color: glowC('#fff2dc', 2.6) });
  }
  // a caged bulb (basement)
  function cagedBulb(x, y, z, on = true) {
    K.cyl('metal', x, y - 0.06, z, 0.07, 0.07, 0.06, { color: '#3a3d3a', seg: 10 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; K.tube('metal', [x + Math.cos(a) * 0.06, y - 0.06, z + Math.sin(a) * 0.06], [x + Math.cos(a) * 0.09, y - 0.3, z + Math.sin(a) * 0.09], 0.005, 3); }
    if (on) K.geo('glow', new THREE.SphereGeometry(0.06, 10, 6), x, y - 0.18, z, { color: glowC('#ffcf8a', 4) });
  }
  // an iMac on a desk top at height y, facing ry (0: screen faces +z, toward the sitter at -z... the sitter sits at -z side)
  function imac(x, y, z, ry, on) {
    const Cc = Math.cos(ry), S = Math.sin(ry), P = (lx, lz) => [x + lx * Cc + lz * S, z - lx * S + lz * Cc];
    K.boxC('steel', x, y, z, 0.2, 0.012, 0.17, { ry, color: '#c9ccd0' });
    let [px, pz] = P(0, 0.03); K.boxC('steel', px, y, pz, 0.05, 0.16, 0.025, { ry, color: '#c9ccd0' });
    [px, pz] = P(0, 0.0); K.boxC('steel', px, y + 0.1, pz, 0.56, 0.43, 0.03, { ry, color: '#c9ccd0' });
    [px, pz] = P(0, -0.017); K.boxC(on ? 'glow' : 'plastic', px, y + 0.2, pz, 0.52, 0.3, 0.005, { ry, color: on ? glowC(on, 1.0) : '#0f1013' });
    [px, pz] = P(0, -0.017); K.boxC('plastic', px, y + 0.5, pz, 0.52, 0.03, 0.005, { ry, color: '#0f1013' });
    [px, pz] = P(0, -0.3); K.boxC('plastic', px, y, pz, 0.42, 0.012, 0.13, { ry, color: '#e8e8ea' });
  }
  // the brown theatre seat of classroom 160 (faces ry)
  function tseat(x, y, z, ry) {
    const Cc = Math.cos(ry), S = Math.sin(ry), P = (lx, lz) => [x + lx * Cc + lz * S, z - lx * S + lz * Cc];
    K.boxC('plastic', x, y + 0.4, z, 0.48, 0.05, 0.4, { ry, color: '#5a3427' });
    let [px, pz] = P(0, -0.24); K.boxC('plastic', px, y + 0.42, pz, 0.5, 0.62, 0.05, { ry, color: '#5a3427' });
    for (const sd of [-1, 1]) {
      [px, pz] = P(sd * 0.27, -0.02); K.boxC('wood', px, y + 0.62, pz, 0.05, 0.035, 0.36, { ry, color: '#c98a3a' });
      [px, pz] = P(sd * 0.27, -0.12); K.boxC('metal', px, y, pz, 0.04, 0.62, 0.08, { ry, color: '#3a2b24' });
    }
  }
  // a wooden captain's armchair (stair hall)
  function armchair(x, z, ry) {
    const Cc = Math.cos(ry), S = Math.sin(ry), P = (lx, lz) => [x + lx * Cc + lz * S, z - lx * S + lz * Cc], col = '#6a3f22';
    K.boxC('wood', x, 0.42, z, 0.5, 0.05, 0.46, { ry, color: col });
    for (const [lx, lz] of [[-0.22, -0.2], [0.22, -0.2], [0.22, 0.2], [-0.22, 0.2]]) { const [px, pz] = P(lx, lz); K.boxC('wood', px, 0, pz, 0.04, 0.42, 0.04, { ry, color: col }); }
    let [px, pz] = P(0, -0.22); K.boxC('wood', px, 0.72, pz, 0.5, 0.12, 0.04, { ry, color: col });
    for (const lx of [-0.15, 0, 0.15]) { [px, pz] = P(lx, -0.22); K.boxC('wood', px, 0.47, pz, 0.03, 0.25, 0.025, { ry, color: col }); }
    for (const sd of [-1, 1]) { [px, pz] = P(sd * 0.25, -0.02); K.boxC('wood', px, 0.64, pz, 0.05, 0.03, 0.44, { ry, color: col }); [px, pz] = P(sd * 0.25, 0.17); K.boxC('wood', px, 0.45, pz, 0.03, 0.2, 0.03, { ry, color: col }); }
  }
  // a cast-iron radiator along x or z
  function radiator(x, z, len, alongX, y = 0) {
    const n = Math.round(len / 0.07);
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + (i + 0.5) * len / n;
      if (alongX) K.boxC('paint', x + u, y + 0.08, z, 0.045, 0.72, 0.2, { color: '#e9e7e1' }); else K.boxC('paint', x, y + 0.08, z + u, 0.2, 0.72, 0.045, { color: '#e9e7e1' });
    }
    if (alongX) K.solidBox(x - len / 2, z - 0.12, x + len / 2, z + 0.12, y, y + 0.8); else K.solidBox(x - 0.12, z - len / 2, x + 0.12, z + len / 2, y, y + 0.8);
  }
  // an EXIT sign (red letters on a white housing), facing ry
  const exitSign = (x, y, z, ry) => K.text('EXIT', x, y, z, { w: 0.34, h: 0.15, ry, bg: '#ece6de', fg: C.red, glow: 1.5, weight: 800, px: 96 });

  // ================================================================== GROUND FLOOR (Floor 1)
  // ---- tower vestibule
  K.room(-1.7, 0, 1.7, 3.0, { h: 3.5, floor: 'marble', floorColor: '#d8d2c5', walls: 'plaster', wallColor: C.cream, ceil: 'paint', ceilColor: C.trim, doors: { s: [{ w: 1.8, h: 2.95 }] }, noWalls: 'n' });
  K.entrance({ w: 1.8, h: 2.95, frame: 'wood', frameColor: '#efeae0', door: 'wood', mat: '#3a2d24' });
  wains('x', -1.7, 1, 0, 3.0, 0, 1.0, [], { m: 'paint', color: C.cream2, d: 0.02, capColor: C.trim, panels: true, panelColor: '#ece5d6' });
  wains('x', 1.7, -1, 0, 3.0, 0, 1.0, [], { m: 'paint', color: C.cream2, d: 0.02, capColor: C.trim, panels: true, panelColor: '#ece5d6' });
  K.geo('glow', new THREE.SphereGeometry(0.22, 16, 6, 0, PI * 2, PI / 2, PI / 2), 0, 3.5, 1.5, { color: glowC('#fff2dc', 2.4) });
  K.geo('metal', new THREE.TorusGeometry(0.22, 0.012, 5, 20), 0, 3.49, 1.5, { rx: PI / 2, color: C.brass });

  // ---- Stairwell 2 hall (the "UIUC English Stairs" photo): x -5..5, z 3..14.4, ceiling 4.2
  const LH = 4.2;
  wz('plaster', 2.9, -5.1, 5.1, 0, LH, [[-0.9, 0.9, 2.95]], { color: C.cream });                 // east (entrance) wall
  wx('plaster', -5.1, 2.8, 14.5, 0, LH, [[4.2, 6.0, 2.75], [6.4, 8.2, 2.75]], { color: C.cream }); // north: doors to the corridor
  wz('plaster', 14.5, -5.2, 5.2, YB, LH, [], { color: C.cream });                                  // west (down the stair well too)
  wx('plaster', 5.1, 2.8, 14.5, 0, LH, [], { color: C.cream });
  K.floor('oak', -5, 3, 5, 12.7, 0, { color: C.oak });
  K.floor('oak', 0.6, 12.7, 5, 14.4, 0, { color: C.oak });
  K.ceiling('paint', -5, 3, 5, 11, LH, { color: C.trim });
  K.ceiling('paint', -5, 11, -3, 14.4, LH, { color: C.trim });
  K.ceiling('paint', 1.6, 11, 5, 14.4, LH, { color: C.trim });
  K.ceiling('paint', -3, 12.7, 1.6, 14.4, LH, { color: C.trim });
  // the stair carries on up through a well in the ceiling
  K.box('plaster', -3.1, LH, 10.9, 1.7, 7.4, 11.0, { color: C.cream2 }); K.box('plaster', -3.1, LH, 12.7, 1.7, 7.4, 12.8, { color: C.cream2 });
  K.box('plaster', -3.2, LH, 10.9, -3.0, 7.4, 12.8, { color: C.cream2 }); K.box('plaster', 1.6, LH, 10.9, 1.8, 7.4, 12.8, { color: C.cream2 });
  K.ceiling('paint', -3, 11, 1.6, 12.7, 7.4, { color: C.cream2 });
  K.box('paint', 0.4, 3.62, 11.0, 1.6, 3.76, 12.7, { color: C.cream2 }); K.box('wood', 0.4, 3.76, 11.0, 1.6, 3.8, 12.7, { color: C.tread });
  // cornice, baseboards
  crown('z', 3.0, 1, -5, 5, LH); crown('x', -5.0, 1, 3, 14.4, LH); crown('x', 5.0, -1, 3, 14.4, LH); crown('z', 14.4, -1, -5, 5, LH);
  for (const [axis, f, n, a, b, gaps] of [['z', 3.0, 1, -5, 5, [[-0.95, 0.95]]], ['x', -5.0, 1, 3, 9.2, [[4.15, 6.05], [6.35, 8.25]]], ['x', 5.0, -1, 3, 14.4, [[4.35, 5.55]]], ['z', 14.4, -1, 0.6, 5, []]])
    wains(axis, f, n, a, b, 0, 0.16, gaps, { m: 'paint', color: '#e3dccb', cap: false, base: false, d: 0.025 });
  // door casings on the corridor doorways (a deep cream architrave) and the double doors swung open against the jambs
  for (const [a, b] of [[4.2, 6.0], [6.4, 8.2]]) {
    B('paint', 'x', -5.0, 1, a - 0.18, a, 0, 2.95, 0, 0.05, '#d9d0bd'); B('paint', 'x', -5.0, 1, b, b + 0.18, 0, 2.95, 0, 0.05, '#d9d0bd');
    B('paint', 'x', -5.0, 1, a - 0.18, b + 0.18, 2.75, 2.95, 0, 0.06, '#d9d0bd');
    for (const z of [a + 0.03, b - 0.07]) K.box('wood', -5.95, 0, z, -5.2, 2.7, z + 0.04, { color: '#2e2b30' });
    exitSign(-4.96, 3.25, (a + b) / 2, PI / 2);
  }
  // ceiling pipes along the north side (as in the photo)
  for (const [z, r] of [[3.35, 0.05], [3.6, 0.035]]) K.tube('paint', [-4.9, LH - 0.25, z], [4.9, LH - 0.25, z], r, 8);
  K.tube('paint', [-4.85, LH - 0.3, 3.2], [-4.85, LH - 0.3, 14.2], 0.06, 8);
  globe(1.2, LH, 6.0); globe(-1.6, LH, 13.4);
  light('lobby', 0.5, 3.3, 7.5, { color: '#fff0dc', k: 10, dist: 16 });

  // ---- the switchback stair (Stairwell 2): flight 1 up toward the north wall, a landing, flight 2 back (closed off)
  K.stairs(-3.0, 9.2, 0.4, 11.0, 0, 1.9, '-x', { mat: 'wood', color: C.tread, rail: false });
  K.box('wood', 0.4, 0, 9.1, 0.85, 0.17, 11.0, { color: C.tread });                               // the bull-nose first step
  K.cyl('wood', 0.62, 0, 9.12, 0.23, 0.23, 0.17, { color: C.tread, seg: 14 });
  K.box('paint', -4.98, 0, 9.2, -3.0, 1.84, 12.62, { color: C.cream2 });                           // landing block
  K.box('wood', -4.98, 1.84, 9.2, -3.0, 1.9, 12.62, { color: C.tread });
  K.floorZone([[-4.98, 9.2], [-3.0, 9.2], [-3.0, 12.62], [-4.98, 12.62]], 1.9);
  K.solidBox(-4.98, 9.2, -3.0, 12.62, 0, 1.84);
  K.stairs(-3.0, 11.0, 0.4, 12.62, 1.9, 3.8, '+x', { mat: 'wood', color: C.tread, rail: false });
  K.box('paint', -3.0, 0, 11.0, 0.4, 1.9, 12.62, { color: C.cream2 });                              // under flight 2
  K.solidBox(-3.05, 10.98, 0.62, 12.7, 0, 6);
  // cream stringers (sloped faces) and panelling under the flights
  quadF('paint', [0.4, 0, 9.17], [-3.0, 1.9, 9.17], [-3.0, 2.08, 9.17], [0.4, 0.18, 9.17], [0, 0, -1], C.cream2);
  K.box('paint', -3.0, 0, 9.14, 0.4, 0.02, 9.2, { color: C.cream2 });
  { const g = new THREE.BufferGeometry(); const P = [0.4, 0, 9.17, -3.0, 0, 9.17, -3.0, 1.9, 9.17]; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); K.geo('paint', g, 0, 0, 0, { color: '#e2dac8' }); }
  quadF('paint', [-3.0, 1.9, 10.97], [0.4, 3.8, 10.97], [0.4, 3.98, 10.97], [-3.0, 2.08, 10.97], [0, 0, -1], C.cream2);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-3.0, 1.9, 10.97, 0.4, 1.9, 10.97, 0.4, 3.8, 10.97], 3)); g.computeVertexNormals(); K.geo('paint', g, 0, 0, 0, { color: '#e2dac8' });
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute([-3.0, 1.9, 10.97, 0.4, 3.8, 10.97, 0.4, 1.9, 10.97], 3)); h.computeVertexNormals(); K.geo('paint', h, 0, 0, 0, { color: '#e2dac8' }); }
  // balustrades: dark handrail, cream turned balusters, square newels
  function balustrade(x0, y0, x1, y1, z, stepY) {
    K.tube('wood', [x0, y0 + 0.92, z], [x1, y1 + 0.92, z], 0.032, 8);
    const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.15));
    for (let i = 0; i <= n; i++) {
      const f = i / n, x = x0 + (x1 - x0) * f, yb = stepY ? stepY(x) : y0 + (y1 - y0) * f, yt = y0 + (y1 - y0) * f + 0.9;
      K.cyl('paint', x, yb, z, 0.02, 0.026, yt - yb, { color: '#ebe4d2', seg: 6 });
      K.cyl('paint', x, yb + 0.12, z, 0.032, 0.032, 0.06, { color: '#ebe4d2', seg: 6 });
    }
  }
  const newel = (x, y, z, h = 1.12) => { K.boxC('paint', x, y, z, 0.17, h, 0.17, { color: '#ebe4d2' }); K.boxC('wood', x, y + h, z, 0.22, 0.06, 0.22, { color: C.tread }); };
  const step1 = (x) => 1.9 * Math.min(11, Math.floor((0.4 - x) / 3.4 * 11) + 1) / 11;
  balustrade(0.62, 0.17, -3.0, 1.9, 9.24, (x) => x > 0.4 ? 0.17 : step1(x));
  newel(0.68, 0.17, 9.24); newel(-3.0, 1.9, 9.24, 1.05);
  balustrade(-3.0, 1.9, -4.9, 1.9, 9.24);
  balustrade(-3.0, 1.9, 0.4, 3.8, 11.0, (x) => 1.9 + 1.9 * Math.min(11, Math.floor((x + 3.0) / 3.4 * 11) + 1) / 11);
  newel(-3.0, 1.9, 11.02, 1.05);
  balustrade(-4.9, 1.9, -3.0, 1.9, 12.6);
  K.solid([[0.62, 9.12], [-3.0, 9.12], [-3.0, 9.32], [0.62, 9.32]], 0, 3.2);
  K.solid([[-3.0, 9.12], [-4.98, 9.12], [-4.98, 9.32], [-3.0, 9.32]], 1.6, 3.2, false);
  K.solid([[-3.0, 12.55], [-4.98, 12.55], [-4.98, 12.75], [-3.0, 12.75]], 1.6, 3.2);
  // a framed photograph of the Woman's Building on the landing wall
  K.box('wood', -5.0, 2.45, 10.25, -4.96, 3.45, 11.55, { color: '#3a2618' });
  K.text('', -4.95, 2.95, 10.9, { w: 1.18, h: 0.88, ry: PI / 2, bg: '#d9c9a4', lines: [''], draw: (g, W, H) => {
    g.fillStyle = '#cdb98f'; g.fillRect(0, 0, W, H * 0.62);
    g.fillStyle = '#5a4a36'; g.fillRect(W * 0.08, H * 0.7, W * 0.84, H * 0.06);
    g.fillStyle = '#6b5640'; g.fillRect(W * 0.22, H * 0.36, W * 0.52, H * 0.34); g.fillRect(W * 0.7, H * 0.42, W * 0.24, H * 0.28);
    g.beginPath(); g.moveTo(W * 0.28, H * 0.36); g.lineTo(W * 0.48, H * 0.22); g.lineTo(W * 0.68, H * 0.36); g.fill();
    g.fillRect(W * 0.46, H * 0.12, W * 0.04, H * 0.1);
    g.fillStyle = '#e8dcc0'; for (let i = 0; i < 4; i++) g.fillRect(W * (0.08 + i * 0.035), H * 0.38, W * 0.012, H * 0.32);
    g.fillStyle = '#3e3326'; g.fillRect(W * 0.06, H * 0.36, W * 0.16, H * 0.03);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { g.fillStyle = '#e4d6b6'; g.fillRect(W * (0.26 + i * 0.075), H * (0.42 + r * 0.13), W * 0.03, H * 0.07); }
    g.fillStyle = '#4a3c2c'; g.font = `600 ${H * 0.07}px Georgia, serif`; g.textAlign = 'center'; g.fillText("The Woman's Building", W / 2, H * 0.88);
  } });
  door('x', 5.0, -1, 5.3, 0, { transom: '#cfd8da', tk: 0.3 });
  // radiator, wooden armchairs, a wall cabinet
  radiator(-1.9, 9.0, 1.2, true);
  armchair(-0.6, 8.7, 0.25); armchair(-4.55, 3.55, PI / 2 + 0.2); armchair(-4.5, 8.75, PI / 2);
  K.box('metal', 4.9, 1.0, 11.6, 5.0, 2.0, 12.4, { color: '#3c3f44' });
  // Stairwell 2 sign (read from the photo) beside the stair down
  K.text('', 1.95, 1.55, 14.38, { w: 0.34, h: 0.46, ry: PI, bg: '#1d1916', lines: [''], px: 256, draw: (g, W, H) => {
    g.fillStyle = '#f1ece2'; g.textAlign = 'center';
    const ln = (s, y, sz, wt = 700) => { g.font = `${wt} ${H * sz}px system-ui, sans-serif`; g.fillText(s, W / 2, H * y); };
    ln('STAIRWELL 2', 0.09, 0.07); ln('NO ROOF ACCESS', 0.16, 0.045, 600); ln('FLOOR', 0.25, 0.08); ln('1', 0.5, 0.34, 800);
    ln('EXIT DISCHARGE', 0.74, 0.05, 600); ln('THIS LEVEL', 0.8, 0.05, 600); ln('FLOOR G TO 3', 0.92, 0.07);
  } });
  K.text('', 2.45, 1.9, 14.38, { w: 0.22, h: 0.14, ry: PI, bg: '#f3f1ec', lines: [''], px: 96, draw: (g, W, H) => { g.fillStyle = '#1f3a7a'; g.fillRect(W * 0.12, H * 0.42, W * 0.6, H * 0.16); g.beginPath(); g.moveTo(W * 0.12, H * 0.28); g.lineTo(W * 0.02, H * 0.5); g.lineTo(W * 0.12, H * 0.72); g.fill(); } });
  // the history plaque (visible spot)
  K.box('metal', 2.8, 1.17, 3.0, 3.86, 1.93, 3.03, { color: '#6a4f24' });
  K.text('', 3.33, 1.55, 3.035, { w: 1.0, h: 0.7, bg: '#7a5c2a', lines: [''], px: 512, draw: (g, W, H) => {
    g.strokeStyle = '#d9c07a'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20);
    g.fillStyle = '#f0dc9a'; g.textAlign = 'center';
    g.font = `700 ${H * 0.1}px Georgia, "Times New Roman", serif`; g.fillText("THE WOMAN'S BUILDING", W / 2, H * 0.17);
    g.font = `600 ${H * 0.058}px Georgia, serif`; g.fillText('Dedicated October 16, 1905', W / 2, H * 0.29);
    g.font = `500 ${H * 0.05}px Georgia, serif`;
    ['McKim, Mead & White, architects', 'Household science, social rooms for women students,', 'a gymnasium on the second floor', 'and a swimming pool on the lower level.', 'Bevier Hall 1947  ·  English Building 1956']
      .forEach((s, i) => g.fillText(s, W / 2, H * (0.42 + i * 0.1)));
  } });
  K.spot('english-plaque', 3.33, 3.9, 'Read the plaque', (g) => g.hud && g.hud.toast("The Woman's Building, 1905",
    "Dedicated on 16 October 1905, the day Edmund J. James was installed as president, McKim, Mead & White's Georgian Revival building was the women students' own: household science, social rooms, a 92 by 50 ft gymnasium upstairs and a pool on the lower level. Bevier Hall from 1947; the English Building since 1956.", 9000));

  // ---- the stair down to Floor G (in a well along the west wall)
  K.stairs(-5.0, 12.75, 0.6, 14.4, YB, 0, '+x', { mat: 'wood', color: '#3a2e25', rail: false });
  K.box('plaster', -5.0, YB, 12.62, 0.62, 0, 12.75, { color: C.cream2 });
  K.tube('wood', [0.6, 0.9, 14.33], [-5.0, YB + 0.9, 14.33], 0.03, 8);
  for (let i = 0; i <= 4; i++) { const f = i / 4, x = 0.4 - 5.2 * f, y = -3.2 * (0.6 - x) / 5.6 + 0.9; K.tube('metal', [x, y, 14.33], [x, y, 14.4], 0.008, 4); }
  K.solid([[0.62, 12.6], [0.62, 12.75], [-5.0, 12.75], [-5.0, 12.6]], YB, 0.3);
  K.spot('english-ghost-stair', -4.0, 10.9, 'Listen on the landing', (g) => g.hud && g.hud.toast('Stairwell 2',
    'Footsteps on the flight above, then nothing. Students tell of steps and creaking floors in the English Building when it should be empty.', 6500), { hidden: true, y: 1.9, r: 1.3 });

  // ---- the east-wing corridor (north from the stair hall)
  const CH = 4.0;
  K.floor('terrazzo', -30, 4.2, -5.0, 8.2, 0, { color: '#d8d1c1' });
  K.ceiling('paint', -30, 4.2, -5.2, 8.2, CH, { color: '#f1ece2' });
  // east side (offices toward the Quad): closed doors; one opening (the creaking door) is solid, its leaf animated
  wz('plaster', 4.1, -30.2, -5.2, 0, CH, [[-21.48, -20.52, 2.25]], { color: C.cream });
  K.solidBox(-21.5, 3.9, -20.5, 4.35, 0, 3);
  wz('plaster', 8.3, -30.2, -5.2, 0, CH, [[-27.6, -26.6, 2.3], [-21.6, -20.6, 2.3], [-9.9, -8.7, 2.3], [-7.9, -5.5, 2.9]], { color: C.cream });
  wx('plaster', -30.1, 4.0, 8.4, 0, CH, [], { color: C.cream });
  wains('z', 4.2, 1, -30, -5.2, 0, 1.15, [[-21.6, -20.4]], { panels: true, panelColor: '#563a27' });
  wains('z', 8.2, -1, -30, -5.2, 0, 1.15, [[-8.0, -5.4], [-10.0, -8.6], [-21.7, -20.5], [-27.7, -26.5]], { panels: true, panelColor: '#563a27' });
  wains('x', -30.0, 1, 4.2, 8.2, 0, 1.15, [[5.0, 7.4]]);
  crown('z', 4.2, 1, -30, -5.2, CH); crown('z', 8.2, -1, -30, -5.2, CH);
  for (const c of [-9.6, -14.8, -25.6]) door('z', 4.2, 1, c, 0, { transom: '#cfd8da', tk: 0.35, glass: c === -14.8 });
  door('z', 8.2, -1, -9.3, 0, { leaf: false, w: 1.2, plate: '160', transom: '#dfe6e6', tk: 0.5 });
  door('z', 8.2, -1, -21.1, 0, { leaf: false, w: 1.0, transom: '#dfe6e6', tk: 0.5 });
  door('z', 4.2, 1, -21.0, 0, { leaf: false, w: 0.96, transom: '#cfd8da', tk: 0.3 });
  // the double doors at the far end, with sidelights and a transom
  for (const s of [-1, 1]) B('wood', 'x', -30.0, 1, 6.2 + s * 0.45 - 0.44, 6.2 + s * 0.45 + 0.44, 0, 2.3, 0, 0.04, '#7a4e2c');
  for (const s of [-1, 1]) B('glow', 'x', -30.0, 1, 6.2 + s * 0.45 - 0.3, 6.2 + s * 0.45 + 0.3, 1.1, 2.1, 0.04, 0.05, glowC('#e6efe9', 1.1));
  for (const s of [-1, 1]) B('glow', 'x', -30.0, 1, 6.2 + s * 1.12 - 0.15, 6.2 + s * 1.12 + 0.15, 0.4, 2.1, 0.0, 0.02, glowC('#e6efe9', 1.1));
  B('glow', 'x', -30.0, 1, 4.95, 7.45, 2.45, 2.95, 0, 0.02, glowC('#e6efe9', 1.0));
  for (const u of [4.92, 5.25, 7.15, 7.48]) B('wood', 'x', -30.0, 1, u - 0.04, u + 0.04, 0, 2.95, 0, 0.06, '#5a3a22');
  B('wood', 'x', -30.0, 1, 4.88, 7.52, 2.3, 2.45, 0, 0.06, '#5a3a22'); B('wood', 'x', -30.0, 1, 4.88, 7.52, 2.95, 3.05, 0, 0.06, '#5a3a22');
  exitSign(-29.95, 3.35, 6.2, PI / 2);
  // ceiling lights, a pipe run, bulletin boards, a bench and a drinking fountain
  for (let x = -27.5; x > -6; x -= 4.2) K.lightPanel(x, CH, 6.2, 1.25, 0.32, { k: 3.0 });
  K.tube('paint', [-29.9, CH - 0.22, 7.95], [-5.3, CH - 0.22, 7.95], 0.05, 8);
  for (const [c, seed] of [[-12.2, 3], [-18.0, 7], [-23.6, 11]]) {
    K.box('wood', c - 0.75, 1.35, 4.2, c + 0.75, 2.35, 4.24, { color: '#5a3a22' });
    K.text('', c, 1.85, 4.25, { w: 1.4, h: 0.9, bg: '#b88b5c', lines: [''], px: 256, draw: (g, W, H) => {
      let s = seed * 977 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 9; i++) { const w = W * (0.14 + r() * 0.12), h = H * (0.22 + r() * 0.2), x = r() * (W - w), y = r() * (H - h);
        g.fillStyle = ['#f5f1e6', '#13294b', '#e84a27', '#f3d36b', '#ffffff', '#9cc4e4'][Math.floor(r() * 6)]; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(30,30,30,0.55)'; for (let k = 0; k < 4; k++) g.fillRect(x + w * 0.1, y + h * (0.2 + k * 0.17), w * (0.5 + r() * 0.3), h * 0.05);
        g.fillStyle = '#c62828'; g.beginPath(); g.arc(x + w / 2, y + 6, 4, 0, PI * 2); g.fill(); }
    } });
  }
  K.box('wood', -18.8, 0.42, 4.25, -17.2, 0.47, 4.7, { color: '#6a3f22' });
  for (const x of [-18.7, -17.36]) K.box('wood', x, 0, 4.3, x + 0.06, 0.42, 4.65, { color: '#4a2c18' });
  K.solidBox(-18.8, 4.2, -17.2, 4.75, 0, 0.5);
  K.box('steel', -28.7, 0.0, 7.75, -28.15, 0.95, 8.2, { color: '#b9bdc2', collide: true });
  K.bin(-6.2, 4.6, { color: '#2e5a3a' });
  light('hall', -17, 3.3, 6.2, { color: '#fff3e2', k: 6, dist: 16 });
  light('atrium', -13.2, 7.6, 26.5, { color: '#f8f8ff', k: 22, dist: 28 });
  K.npc(-4.0, 5.1, { pose: 'walk', path: [[3.0, 5.1], [-27.0, 5.1]], speed: 1.0, seed: 5 });
  K.npc(-12.2, 4.95, { ry: PI, pose: 'stand', seed: 23, name: 'Student', say: ['Creative writing readings are on the board. Free pizza, it says.', 'Have you heard the stories about this building? Everyone has.'] });

  // the creaking door (animated, its own mesh): hinged at x -20.52 on the corridor wall, swings into the dark office
  const creak = new THREE.Group(); creak.position.set(20.52, 0, 4.12);
  const leafM = new THREE.MeshStandardMaterial({ color: '#6a4428', roughness: 0.6 });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.25, 0.045), leafM); leaf.position.set(0.48, 1.125, 0); creak.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#c9b27a', metalness: 0.8, roughness: 0.3 })); knob.position.set(0.86, 1.0, 0.05); creak.add(knob);
  ik.root.add(creak);
  K.box('matte', -22.2, 0, 2.8, -19.8, 2.4, 2.9, { color: '#08090b' });           // darkness behind it

  // ---- classroom 160 (theatre-style; "English Building 160" photo): front at x -8.2, tiers rise toward x -18
  K.room(-18, 8.4, -8.2, 15.6, { h: 3.7, floor: 'carpet', floorColor: '#b4a589', walls: 'plaster', wallColor: '#ece3cd', ceil: 'ceiling', noWalls: 's',
    windows: { n: [{ at: 1.2, w: 1.4, y0: 1.0, y1: 2.75 }, { at: 4.2, w: 1.4, y0: 1.0, y1: 2.75 }] } });
  for (let k = 1; k <= 6; k++) {
    const xa = -11.0 - 0.95 * k, xb = k === 6 ? -18 : -11.0 - 0.95 * (k + 1), y = 0.22 * k;
    K.box('carpet', xb, 0, 8.4, xa, y, 15.6, { color: k % 2 ? '#b0a083' : '#a99a7e', skip: 'b' });
    K.floorZone([[xb, 8.4], [xa, 8.4], [xa, 15.6], [xb, 15.6]], y);
    K.box('metal', xa - 0.01, y - 0.03, 8.4, xa + 0.01, y + 0.005, 9.4, { color: '#c9a64a' });
  }
  for (let k = 0; k <= 6; k++) {
    const y = k === 0 ? 0 : 0.22 * k, x = -11.0 - 0.95 * k - 0.42;
    for (let i = 0; i < 9; i++) tseat(x, y, 9.95 + i * 0.6, PI / 2);
    K.solidBox(x - 0.32, 9.66, x + 0.3, 15.6, y, y + 1.0);
  }
  // front: two chalkboards, the screen (lock screen with campus), lectern, a table with blue chairs, the projector
  for (const [a, b] of [[8.9, 11.3], [11.5, 14.4]]) { K.box('matte', -8.2, 0.95, a, -8.17, 2.25, b, { color: '#22282a' }); K.box('metal', -8.2, 0.92, a, -8.1, 0.95, b, { color: '#b5a37e' }); K.box('wood', -8.2, 2.25, a - 0.04, -8.16, 2.3, b + 0.04, { color: '#a07a48' }); }
  K.box('matte', -8.35, 3.32, 9.7, -8.2, 3.46, 12.6, { color: '#e8e8e6' });
  K.text('', -8.26, 2.45, 11.15, { w: 2.7, h: 1.7, ry: -PI / 2, bg: '#a9c6e8', glow: 1.1, lines: [''], draw: (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5f8fd0'); gr.addColorStop(0.6, '#bcd3ec'); gr.addColorStop(1, '#8a9a6a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#7a3a2a'; g.fillRect(W * 0.5, H * 0.32, W * 0.42, H * 0.5); g.fillStyle = '#e8e2d6'; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) g.fillRect(W * (0.53 + i * 0.065), H * (0.38 + r * 0.14), W * 0.025, H * 0.07);
    g.fillStyle = '#4b3a2e'; for (let i = 0; i < 6; i++) { g.fillRect(W * (0.06 + i * 0.07), H * 0.35, W * 0.012, H * 0.5); }
    g.fillStyle = 'rgba(160,190,160,0.5)'; g.beginPath(); g.arc(W * 0.22, H * 0.35, W * 0.2, 0, PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = `300 ${H * 0.15}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillText('12:32', W * 0.05, H * 0.62);
    g.font = `400 ${H * 0.05}px system-ui`; g.fillText('Monday, September', W * 0.05, H * 0.7);
  } });
  K.boxC('wood', -9.0, 0, 14.0, 0.75, 1.12, 0.62, { color: '#b07a3e', collide: true }); K.boxC('wood', -9.0, 1.12, 14.0, 0.85, 0.04, 0.72, { color: '#8a5a2c' });
  K.boxC('plastic', -9.0, 1.16, 13.8, 0.4, 0.28, 0.03, { color: '#151618' });
  K.table(-9.6, 11.3, 0.7, 2.0, { top: 'plastic', topColor: '#d9d6cf', leg: 'metal', legColor: '#5a5d62' });
  K.chair(-9.1, 10.8, -PI / 2, { color: '#24468f', mat: 'plastic' }); K.chair(-9.1, 11.8, -PI / 2, { color: '#24468f', mat: 'plastic' });
  K.boxC('plastic', -13.0, 3.38, 11.4, 0.5, 0.18, 0.42, { color: '#f0f0ee' }); K.tube('metal', [-13.0, 3.56, 11.4], [-13.0, 3.7, 11.4], 0.02, 6);
  for (const z of [8.7, 15.2]) K.boxC('matte', -8.5, 3.2, z, 0.3, 0.4, 0.3, { color: '#111214' });
  for (const [x, z] of [[-10.0, 10.3], [-10.0, 13.6], [-13.6, 10.3], [-13.6, 13.6], [-16.6, 12.0]]) K.lightPanel(x, 3.7, z, 1.2, 0.3, { k: 2.4 });
  radiator(-16.2, 15.4, 1.3, true); radiator(-13.2, 15.4, 1.3, true);
  for (const xa of [-16.9, -13.9]) { K.box('paint', xa - 0.05, 0.92, 15.48, xa + 1.45, 1.0, 15.6, { color: '#d9ccaa' }); K.box('paint', xa + 0.68, 1.0, 15.55, xa + 0.72, 2.75, 15.6, { color: '#d9ccaa' }); K.box('paint', xa, 1.85, 15.55, xa + 1.4, 1.9, 15.6, { color: '#d9ccaa' }); K.box('fabric', xa - 0.08, 2.5, 15.5, xa + 1.48, 2.85, 15.56, { color: '#e4d2b4' }); }
  light('c160', -13.2, 3.2, 12.0, { color: '#fff4e4', k: 5, dist: 12 });
  K.npc(-9.2, 12.6, { ry: -PI / 2, pose: 'stand', seed: 61, name: 'Lecturer', say: ['RHET 105 starts in five. Sit anywhere.', 'Thesis first, then evidence. Always in that order.', 'Old room, good acoustics. Nobody falls asleep in 160. Officially.'] });
  K.npc(-11.0 - 0.95 * 1 - 0.42, 11.15, { ry: PI / 2, y: 0.22, pose: 'sit', seed: 71 });
  K.npc(-11.0 - 0.95 * 3 - 0.42, 13.55, { ry: PI / 2, y: 0.66, pose: 'read', seed: 83 });

  // ---- the graduate assistants' office (the legend's room), its door ajar
  K.room(-24.0, 8.4, -18.4, 14.2, { h: 3.6, floor: 'carpet', floorColor: '#6f6a60', walls: 'plaster', wallColor: '#e6ddc8', ceil: 'paint', ceilColor: '#efe9dd', noWalls: 's',
    windows: { n: [{ at: 2.1, w: 1.5, y0: 1.0, y1: 2.9 }] } });
  K.box('wood', -21.6, 0, 8.45, -21.56, 2.28, 9.4, { color: '#6a4428' });
  K.desk(-23.35, 10.1, -PI / 2, { monitors: 1, topColor: '#9a7a54' });
  K.desk(-23.35, 12.2, -PI / 2, { monitors: 1, topColor: '#9a7a54' });
  K.desk(-19.1, 12.6, PI / 2, { monitors: 1, topColor: '#9a7a54' });
  K.shelf(-19.0, 9.6, 1.4, -PI / 2, { kind: 'books', h: 2.0, frame: '#5a3a22' });
  K.boxC('metal', -21.3, 0, 13.8, 0.5, 1.3, 0.6, { color: '#7d8186', collide: true });
  radiator(-21.3, 14.05, 1.2, true);
  K.lightPanel(-21.2, 3.6, 11.3, 1.2, 0.6, { k: 2.2 });
  K.box('paint', -22.1, 0.92, 14.05, -20.4, 1.0, 14.2, { color: C.trim });
  for (const [x0, x1, y0, y1] of [[-21.29, -21.21, 1.0, 2.9], [-22.0, -20.5, 1.92, 1.98], [-22.0, -20.5, 1.42, 1.46], [-22.0, -20.5, 2.42, 2.46], [-21.65, -21.62, 1.0, 2.9], [-20.88, -20.85, 1.0, 2.9]]) K.box('paint', x0, y0, 14.17, x1, y1, 14.22, { color: '#f4f1ea' });
  K.box('fabric', -22.1, 2.55, 14.1, -20.4, 2.95, 14.17, { color: '#e2d3b8' });

  K.text('', -22.2, 1.9, 14.17, { w: 0.6, h: 0.8, ry: PI, bg: '#f1ead8', lines: [''], draw: (g, W, H) => { g.fillStyle = '#7a1f2b'; g.font = `700 ${H * 0.08}px Georgia, serif`; g.textAlign = 'center'; g.fillText('Office hours', W / 2, H * 0.14); g.fillStyle = '#333'; for (let i = 0; i < 6; i++) g.fillRect(W * 0.12, H * (0.28 + i * 0.1), W * (0.5 + (i % 3) * 0.1), H * 0.03); } });
  light('office', -21.2, 3.0, 11.3, { color: '#ffe8c8', k: 4, dist: 9 });
  K.npc(-23.15, 12.2, { ry: -PI / 2, pose: 'type', seed: 97, name: 'Grad assistant', say: ['Office hours are Tuesdays, two to four.', 'Late nights in here? The pipes knock. It\'s the pipes.', 'Some people say this was her room. I just grade papers here.'] });
  K.spot('english-ghost-room', -21.2, 11.4, 'Feel the cold', (g) => g.hud && g.hud.toast('The rhetoric room',
    'One telling of the legend puts her old room here, where the rhetoric office was; it holds graduate assistants\' offices now. Doors are said to open and close on their own.', 7000), { hidden: true });
  // cold blue haze (its own mesh; only shown in the haunt)
  const haze = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.5, 5.7), new THREE.MeshBasicMaterial({ color: '#4f7fe0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }));
  haze.position.set(21.2, 1.78, 11.3); haze.visible = false; haze.renderOrder = 4; ik.root.add(haze);

  // thresholds under the doorways
  for (const [x0, z0, x1, z1, m] of [[-27.6, 8.2, -26.6, 8.4, 'tile'], [-9.9, 8.2, -8.7, 8.4, 'carpet'], [-21.6, 8.2, -20.6, 8.4, 'carpet']]) K.floor(m, x0, z0, x1, z1, 0, { color: m === 'tile' ? '#e6e2d6' : '#8a8274' });
  K.floor('concrete', -9.2, 10.4, -9.0, 11.6, YB, { color: '#8c877c' });
  // ---- seminar room 113 ("English Building 113" photo): U of beige tables, cream caster chairs, taupe dado band
  K.room(-30, 8.4, -24.4, 15.0, { h: 3.3, floor: 'tile', floorColor: '#e6e2d6', walls: 'plaster', wallColor: '#f4f0e5', ceil: 'ceiling', noWalls: 's' });
  for (const [axis, f, n, a, b, gaps] of [['z', 8.4, 1, -30, -24.4, [[-27.7, -26.5]]], ['z', 15.0, -1, -30, -24.4, []], ['x', -30, 1, 8.4, 15.0, []], ['x', -24.4, -1, 8.4, 15.0, []]])
    wains(axis, f, n, a, b, 0.62, 0.32, gaps, { m: 'paint', color: '#d9cdb3', cap: false, base: false, d: 0.012 });
  B('paint', 'x', -30, 1, 10.0, 13.2, 1.0, 2.2, 0, 0.04, '#8a4a2c'); B('metal', 'x', -30, 1, 10.0, 13.2, 0.94, 0.97, 0, 0.1, '#a7abb0');
  K.box('matte', -28.3, 2.55, 14.9, -26.1, 2.7, 15.0, { color: '#1a1a1c' });
  K.text('', -27.2, 1.85, 14.97, { w: 2.1, h: 1.3, ry: PI, bg: '#5d7fd6', lines: [''], glow: 1.15, draw: (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#6f8fe0'); gr.addColorStop(1, '#4f6cc4'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = `500 ${H * 0.045}px system-ui, sans-serif`; g.fillText('Room Name : English 113', W * 0.02, H * 0.06);
    g.fillStyle = '#e7ecf7'; g.fillRect(0, H * 0.86, W, H * 0.14); g.fillStyle = '#13294b'; g.font = `800 ${H * 0.05}px system-ui`; g.fillText('I  ILLINOIS', W * 0.03, H * 0.94);
    g.fillStyle = '#e84a27'; g.font = `700 ${H * 0.035}px system-ui`; g.fillText('FIRST TIME CONNECTING?', W * 0.36, H * 0.91);
  } });
  K.boxC('plastic', -27.2, 3.08, 11.9, 0.42, 0.14, 0.36, { color: '#f2f2f0' }); K.tube('metal', [-27.2, 3.22, 11.9], [-27.2, 3.3, 11.9], 0.02, 6);
  K.boxC('wood', -25.0, 0, 14.25, 0.6, 1.1, 0.55, { color: '#b5803f', collide: true });
  const tb = { top: 'plastic', topColor: '#cdbfa3', leg: 'metal', legColor: '#9aa0a6' }, ch = { color: '#e4ddcf', mat: 'plastic', legColor: '#9aa0a6' };
  for (const x of [-28.4, -27.2, -26.0]) { K.table(x, 10.0, 1.2, 0.62, tb); K.chair(x, 9.45, 0, ch); }
  for (const z of [11.0, 12.2, 13.4]) { K.table(-29.0, z, 0.62, 1.2, tb); K.chair(-29.55, z, PI / 2, ch); K.table(-25.4, z, 0.62, 1.2, tb); K.chair(-24.85, z, -PI / 2, ch); }
  for (const x of [-28.4, -26.0]) { K.lightPanel(x, 3.3, 10.2, 1.2, 0.3, { k: 3.4 }); K.lightPanel(x, 3.3, 13.4, 1.2, 0.3, { k: 3.4 }); }
  door('z', 8.2, -1, -27.1, 0, { leaf: false, w: 1.0, plate: '113', transom: '#dfe6e6', tk: 0.5 });
  K.box('wood', -26.6, 0, 8.45, -26.56, 2.28, 9.4, { color: '#6a4428' });
  K.npc(-27.2, 9.45, { ry: 0, pose: 'sit', seed: 41 });
  K.npc(-29.55, 12.2, { ry: PI / 2, pose: 'sit', seed: 17, name: 'Student', say: ['Discussion section for ENGL 101. We\'re doing close reading today.', 'Did you do the reading? Me neither.'] });

  // ---- passage to the atrium
  K.floor('terrazzo', -8.0, 8.2, -5.4, 16.0, 0, { color: '#d8d1c1' });
  K.ceiling('paint', -7.9, 8.2, -5.5, 16.0, 3.4, { color: '#f1ece2' });
  wx('plaster', -5.4, 8.3, 15.9, 0, 3.4, [], { color: C.cream });
  wains('x', -5.5, -1, 8.3, 15.9, 0, 1.15, [], { panels: true, panelColor: '#563a27' });
  wains('x', -8.0, 1, 8.3, 15.6, 0, 1.15, [], { panels: true, panelColor: '#563a27' });
  K.lightPanel(-6.7, 3.4, 10.5, 0.3, 1.2, { k: 2.2 }); K.lightPanel(-6.7, 3.4, 14.0, 0.3, 1.2, { k: 2.2 });

  // ================================================================== ATRIUM (the old courtyard, roofed over)
  const AX0 = -21, AX1 = -5.4, AZ0 = 16.0, AZ1 = 37.0, GY = 4.6, WTOP = 9.4;
  const WX0 = -16.0, WX1 = -10.4, WZ0 = 20.0, WZ1 = 33.0;                 // the well in the gallery floor
  K.floor('terrazzo', AX0, AZ0, AX1, AZ1, 0, { color: '#e3ddcf' });
  K.box('carpet', -18.6, 0, 18.8, -7.8, 0.008, 34.2, { color: '#2c4f95', skip: 'b' });
  K.box('carpet', -17.8, 0, 19.6, -8.6, 0.014, 33.4, { color: '#7b5c44', skip: 'b' });
  K.box('carpet', -15.2, 0, 19.6, -11.2, 0.016, 33.4, { color: '#d8cdb6', skip: 'b' });
  wx('plaster', AX0 - 0.1, AZ0 - 0.2, AZ1 + 0.2, 0, WTOP, [], { color: '#f6f2e9' });
  wx('plaster', AX1 + 0.1, AZ0 - 0.2, AZ1 + 0.2, 0, WTOP, [], { color: '#f6f2e9' });
  wz('plaster', AZ0 - 0.1, AX0 - 0.2, AX1 + 0.2, 0, WTOP, [[-7.9, -5.5, 2.9]], { color: '#f6f2e9' });
  wz('plaster', AZ1 + 0.1, AX0 - 0.2, AX1 + 0.2, 0, WTOP, [], { color: '#f6f2e9' });
  // gallery slab around the well (drawn, not walkable): underside, top, blue carpet border, panelled fascia
  for (const [x0, z0, x1, z1] of [[AX0, AZ0, AX1, WZ0], [AX0, WZ1, AX1, AZ1], [AX0, WZ0, WX0, WZ1], [WX1, WZ0, AX1, WZ1]]) {
    K.box('paint', x0, GY - 0.38, z0, x1, GY, z1, { color: '#ece6da', skip: 't' });
    K.quad('concrete', [x0, GY, z0], [x0, GY, z1], [x1, GY, z1], [x1, GY, z0], '#e6e2d8');
    K.ceilZone([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], GY - 0.38);
  }
  K.ceilZone([[AX0, AZ0], [AX1, AZ0], [AX1, AZ1], [AX0, AZ1]], 8.8);
  for (const [x0, z0, x1, z1] of [[WX0 - 1.0, WZ0 - 1.0, WX1 + 1.0, WZ0 - 0.2], [WX0 - 1.0, WZ1 + 0.2, WX1 + 1.0, WZ1 + 1.0], [WX0 - 1.0, WZ0 - 0.2, WX0 - 0.2, WZ1 + 0.2], [WX1 + 0.2, WZ0 - 0.2, WX1 + 1.0, WZ1 + 0.2],
    [AX0, AZ0, AX0 + 0.7, AZ1], [AX1 - 0.7, AZ0, AX1, AZ1], [AX0 + 0.7, AZ0, AX1 - 0.7, AZ0 + 0.7], [AX0 + 0.7, AZ1 - 0.7, AX1 - 0.7, AZ1]])
    K.box('carpet', x0, GY, z0, x1, GY + 0.015, z1, { color: '#2c4f95', skip: 'b' });
  for (const [axis, f, n, a, b] of [['z', WZ0, 1, WX0, WX1], ['z', WZ1, -1, WX0, WX1], ['x', WX0, 1, WZ0, WZ1], ['x', WX1, -1, WZ0, WZ1]]) {
    for (let u = a + 0.2; u + 1.0 < b; u += 1.3) B('paint', axis, f, n, u, u + 1.05, GY - 0.32, GY - 0.06, 0, 0.02, '#d7cdb9');
  }
  // the balustrade round the well: taupe plinth, glass, thick moulded top rail
  for (const [x0, z0, x1, z1] of [[WX0, WZ0, WX1, WZ0], [WX0, WZ1, WX1, WZ1], [WX0, WZ0, WX0, WZ1], [WX1, WZ0, WX1, WZ1]]) {
    const alongX = z0 === z1, o = 0.18;
    const bx = (y0, y1, d, col, m = 'paint') => alongX ? K.box(m, x0 - o - d, y0, z0 - d, x1 + o + d, y1, z0 + d, { color: col }) : K.box(m, x0 - d, y0, z0 - o - d, x0 + d, y1, z1 + o + d, { color: col });
    bx(GY, GY + 0.26, 0.2, C.taupe); bx(GY + 0.26, GY + 0.3, 0.17, C.taupeD);
    if (alongX) K.box('glass', x0, GY + 0.3, z0 - 0.012, x1, GY + 0.98, z0 + 0.012); else K.box('glass', x0 - 0.012, GY + 0.3, z0, x0 + 0.012, GY + 0.98, z1);
    bx(GY + 0.98, GY + 1.02, 0.16, C.taupeD); bx(GY + 1.02, GY + 1.2, 0.21, C.taupe); bx(GY + 1.2, GY + 1.24, 0.24, C.taupeD);
  }
  // lower-level walls: panel mouldings, doors, recessed downlights in the gallery slab
  for (const [axis, f, n, a, b, gaps] of [['x', AX0, 1, AZ0, AZ1, [[22.5, 23.7], [29.5, 30.7]]], ['x', AX1, -1, AZ0, AZ1, [[25.9, 27.1]]], ['z', AZ1, -1, AX0, AX1, [[-14.2, -12.2]]]]) {
    wains(axis, f, n, a, b, 0, 1.0, gaps, { m: 'paint', color: '#e2dacb', capColor: '#d3c7b0', panels: true, panelColor: '#e8e0d0', d: 0.02 });
    crown(axis, f, n, a, b, GY - 0.38, '#e0d8c6');
  }
  wains('z', AZ0, 1, AX0, AX1, 0, 1.0, [[-8.0, -5.4]], { m: 'paint', color: '#e2dacb', capColor: '#d3c7b0', panels: true, panelColor: '#e8e0d0', d: 0.02 });
  door('x', AX0, 1, 23.1, 0, { color: '#8a5a32', panel: '#93623a' });
  door('x', AX0, 1, 30.1, 0, { color: '#8a5a32', panel: '#93623a' });
  door('x', AX1, -1, 26.5, 0, { color: '#8a5a32', panel: '#93623a', glass: true });
  for (const s of [-1, 1]) B('wood', 'z', AZ1, -1, -13.2 + s * 0.46 - 0.45, -13.2 + s * 0.46 + 0.45, 0, 2.4, 0, 0.04, '#8a5a32');
  B('wood', 'z', AZ1, -1, -14.15, -12.25, 2.4, 2.52, 0, 0.06, '#5a3a22'); exitSign(-13.2, 2.85, AZ1 - 0.05, PI);
  for (let z = 18.0; z < AZ1; z += 3.8) for (const x of [AX0 + 2.2, AX1 - 2.2]) K.cyl('glow', x, GY - 0.4, z, 0.09, 0.09, 0.015, { color: glowC('#fff4e2', 3), seg: 12 });
  for (const z of [17.8, 35.2]) for (const x of [-17.5, -13.2, -8.9]) K.cyl('glow', x, GY - 0.4, z, 0.09, 0.09, 0.015, { color: glowC('#fff4e2', 3), seg: 12 });
  // gallery level (seen from below): taupe dado, clerestory windows of the offices, doors and the dark exit at the end
  for (const [axis, f, n, a, b] of [['x', AX0, 1, AZ0, AZ1], ['x', AX1, -1, AZ0, AZ1], ['z', AZ1, -1, AX0, AX1], ['z', AZ0, 1, AX0, AX1]]) {
    wains(axis, f, n, a, b, GY, 1.05, [], { m: 'paint', color: '#cbbd9f', capColor: '#bfae8e', panels: true, panelColor: '#d4c7aa', base: false, d: 0.02 });
    crown(axis, f, n, a, b, WTOP, '#e6dfcf');
  }
  for (const [axis, f, n] of [['x', AX0, 1], ['x', AX1, -1]]) for (let u = AZ0 + 1.4; u + 2.2 < AZ1 - 0.8; u += 3.05) {
    B('paint', axis, f, n, u - 0.08, u + 2.28, GY + 1.75, GY + 2.95, 0, 0.12, '#e9e3d6');
    B('glow', axis, f, n, u, u + 2.2, GY + 1.83, GY + 2.87, 0.12, 0.125, glowC('#e9ecea', 0.85));
  }
  for (const c of [-18.3, -8.1]) door('z', AZ1, -1, c, GY, { color: '#8a5a32', panel: '#93623a' });
  B('matte', 'z', AZ1, -1, -14.4, -12.0, GY, GY + 2.5, 0, 0.02, '#0c0c0e'); exitSign(-13.2, GY + 2.9, AZ1 - 0.05, PI);
  for (const c of [-18.3, -8.1]) door('z', AZ0, 1, c, GY, { color: '#8a5a32', panel: '#93623a' });
  // roof: riveted steel trusses, a pitched ceiling with the skylight along the ridge, white cylinder pendants
  const RX = (AX0 + AX1) / 2, RY = 12.2, SK = 2.6;
  const rf = (x) => WTOP + (RY - WTOP) * (1 - Math.abs(x - RX) / (RX - AX0));
  for (const s of [-1, 1]) {
    const xe = s < 0 ? AX0 : AX1, xs = RX + s * SK;
    quadF('paint', [xe, WTOP, AZ0], [xs, rf(xs), AZ0], [xs, rf(xs), AZ1], [xe, WTOP, AZ1], [0, -1, 0], '#ece7dc');
    quadF('window', [xs, rf(xs), AZ0], [RX, RY, AZ0], [RX, RY, AZ1], [xs, rf(xs), AZ1], [0, -1, 0]);
  }
  for (const z of [AZ0 + 0.01, AZ1 - 0.01]) for (const P of [[AX0, WTOP, z, AX1, WTOP, z, RX, RY, z], [AX0, WTOP, z, RX, RY, z, AX1, WTOP, z]]) {   // gable ends, both faces
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); K.geo('paint', g, 0, 0, 0, { color: '#e6e0d2' });
  }
  const TC = '#d8cfbc';
  for (let z = AZ0 + 2.6; z < AZ1 - 1; z += 3.95) {
    beamXY('paint', AX0, WTOP - 0.25, AX1, WTOP - 0.25, z, 0.3, 0.2, TC);
    for (const s of [-1, 1]) {
      const xe = s < 0 ? AX0 : AX1;
      beamXY('paint', xe, WTOP - 0.1, RX, RY - 0.1, z, 0.24, 0.18, TC);
      for (const f of [0.33, 0.66]) { const x = xe + (RX - xe) * f; beamXY('paint', x, WTOP - 0.25, x, rf(x) - 0.1, z, 0.12, 0.12, TC); beamXY('paint', x, WTOP - 0.25, xe + (RX - xe) * (f + 0.33), rf(xe + (RX - xe) * (f + 0.33)) - 0.1, z, 0.1, 0.1, TC); }
      for (let k = 0; k < 6; k++) K.boxC('paint', xe + (RX - xe) * (0.08 + k * 0.15), WTOP - 0.42, z + 0.105, 0.05, 0.05, 0.02, { color: '#c4baa5' });
      for (const xk of [xe + s * -0.6, RX - s * 1.5]) { K.tube('metal', [xk, rf(xk) - 0.2, z], [xk, 7.4, z], 0.006, 4); K.cyl('matte', xk, 7.0, z, 0.15, 0.15, 0.42, { color: '#f4f3ef', seg: 14 }); K.cyl('glow', xk, 6.995, z, 0.13, 0.13, 0.01, { color: glowC('#fff3dc', 3.5), seg: 12 }); }
    }
  }
  for (const s of [-1, 1]) K.box('paint', RX + s * 1.3 - 0.1, rf(RX + s * 1.3) - 0.3, AZ0, RX + s * 1.3 + 0.1, rf(RX + s * 1.3) - 0.1, AZ1, { color: TC });
  // lower floor: white tables with yellow chairs, a long table, lounge seating
  for (const [x, z] of [[-14.4, 23.2], [-11.9, 23.2], [-14.4, 29.6], [-11.9, 29.6]]) {
    K.table(x, z, 0.8, 0.8, { top: 'plastic', topColor: '#eceae4', leg: 'metal', legColor: '#2b2d30' });
    K.chair(x, z - 0.62, 0, { color: '#f2c21b' }); K.chair(x, z + 0.62, PI, { color: '#f2c21b' });
  }
  K.table(-9.2, 26.4, 0.9, 2.6, { top: 'plastic', topColor: '#e9e6dd', leg: 'metal', legColor: '#2b2d30' });
  for (const z of [25.6, 27.2]) { K.chair(-8.4, z, -PI / 2, { color: '#2b2d30' }); K.chair(-10.0, z, PI / 2, { color: '#2b2d30' }); }
  for (const z of [19.6, 33.8]) K.booth(-20.3, z, 1.6, PI / 2, { color: '#e0a92a', frame: 'fabric', frameColor: '#5a3a26', mat: 'fabric' });
  K.sofa(-6.4, 21.0, 1.8, -PI / 2, { color: '#6b4a2f', mat: 'leather' });
  K.sofa(-6.4, 31.5, 1.8, -PI / 2, { color: '#e0a92a', mat: 'fabric' });
  K.roundTable(-7.7, 21.0, 0.32, { h: 0.45, top: 'plastic', topColor: '#d9d6cf' });
  K.plant(AX0 + 0.6, AZ0 + 0.6, { s: 1.1 }); K.plant(AX0 + 0.6, AZ1 - 0.6, { s: 1.1 }); K.bin(AX1 - 0.5, AZ1 - 0.5, { color: '#2e5a3a' });
  K.npc(-14.4, 22.58, { ry: 0, pose: 'read', seed: 101 });
  K.npc(-11.9, 30.22, { ry: PI, pose: 'type', seed: 113 });
  K.npc(-10.0, 25.6, { ry: PI / 2, pose: 'type', seed: 127, name: 'Student', say: ['The atrium was the old courtyard. They roofed it over.', 'People swear the pool was right here. It was downstairs, actually.'] });
  K.npc(-13.0, 18.6, { pose: 'walk', path: [[-7.0, 17.0], [-7.0, 35.5], [-18.9, 35.5], [-18.9, 17.3]], speed: 0.85, seed: 131 });

  // ================================================================== BASEMENT (Floor G): dim, older finishes
  const BH = CB - YB;
  const slab = (x0, z0, x1, z1, y, color) => { K.box('paint', x0, y, z0, x1, y + 0.12, z1, { color }); K.ceilZone([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y); };
  const tileW = (axis, f, n, a, b, gaps = []) => { wains(axis, f, n, a, b, YB, 1.5, gaps, { m: 'tile', color: '#e7e0c7', capColor: '#2f4a3a', base: false, d: 0.02 }); wains(axis, f, n, a, b, YB, 0.12, gaps, { m: 'paint', color: '#3a3a32', cap: false, base: false, d: 0.03 }); };
  // foot of the stair: a small lobby
  K.floor('concrete', -9, 10, -5.0, 16, YB, { color: '#8c877c' });
  slab(-9, 10, -5.0, 16, CB, '#cfc8b5');
  wx('plaster', -4.9, 9.9, 16.1, YB, CB, [[12.75, 14.4, 2.6]], { color: '#d8d0bb' });
  wx('plaster', -9.1, 9.9, 16.1, YB, CB, [[10.4, 11.6, 2.2]], { color: '#d8d0bb' });
  wz('plaster', 9.9, -9.2, -4.8, YB, CB, [], { color: '#d8d0bb' });
  wz('plaster', 16.1, -9.2, -4.8, YB, CB, [[-8.4, -6.0, 2.4]], { color: '#d8d0bb' });
  tileW('x', -5.0, -1, 10, 16, [[12.7, 14.45]]); tileW('x', -9.0, 1, 10, 16, [[10.35, 11.65]]); tileW('z', 10, 1, -9, -5); tileW('z', 16, -1, -9, -5, [[-8.45, -5.95]]);
  K.box('wood', -9.95, YB, 11.6, -9.2, YB + 2.15, 11.64, { color: '#6a4a30' });
  door('x', -9.0, 1, 11.0, YB, { leaf: false, w: 1.2, plate: '8' });
  K.tube('paint', [-8.8, CB - 0.15, 10.2], [-8.8, CB - 0.15, 15.8], 0.07, 8); K.tube('paint', [-8.5, CB - 0.12, 10.2], [-8.5, CB - 0.12, 15.8], 0.04, 8);
  cagedBulb(-7.0, CB, 13.0);
  // the corridor west, under the old courtyard
  K.floor('concrete', -8.4, 16.0, -6.0, 39.6, YB, { color: '#86817a' });
  slab(-8.4, 16.0, -6.0, 39.6, CB, '#c9c2ae');
  wx('plaster', -8.5, 16.0, 39.6, YB, CB, [], { color: '#d3cab3' });
  wx('plaster', -5.9, 16.0, 39.6, YB, CB, [], { color: '#d3cab3' });
  tileW('x', -8.4, 1, 16.1, 39.5); tileW('x', -6.0, -1, 16.1, 39.5);
  for (const [axis, f, n, c] of [['x', -8.4, 1, 21.0], ['x', -6.0, -1, 25.5], ['x', -8.4, 1, 31.0], ['x', -6.0, -1, 35.4]]) door(axis, f, n, c, YB, { color: '#5e4b38', panel: '#665240', frame: '#3a2e22', transom: '#7e7a6c', tk: 0.25, w: 0.9 });
  for (const [x, r] of [[-8.15, 0.07], [-7.85, 0.045], [-6.3, 0.05]]) K.tube('paint', [x, CB - 0.14, 16.1], [x, CB - 0.14, 39.5], r, 8);
  cagedBulb(-7.2, CB, 20.5); cagedBulb(-7.2, CB, 34.0);
  K.cyl('metal', -7.2, CB - 0.06, 27.2, 0.07, 0.07, 0.06, { color: '#3a3d3a', seg: 10 });
  const bulbHall = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), new THREE.MeshBasicMaterial({ color: glowC('#ffcf8a', 4) })); bulbHall.position.set(7.2, CB - 0.18, 27.2); ik.root.add(bulbHall);
  light('bhall', -7.2, CB - 0.35, 27.2, { color: '#ffd29a', k: 3, dist: 10 });

  // the old pool room (lower level of the 1905 central block)
  const PX0 = -17, PX1 = -2, PZ0 = 39.6, PZ1 = 50.0, PH = 4.0, BX0 = -14.5, BX1 = -4.5, BZ0 = 42.0, BZ1 = 47.0, BY = YB - 1.5;
  wz('plaster', PZ0 - 0.1, PX0 - 0.2, PX1 + 0.2, YB, YB + PH, [[-8.4, -6.0, 2.4]], { color: '#cfc6ae' });
  wz('plaster', PZ1 + 0.1, PX0 - 0.2, PX1 + 0.2, YB, YB + PH, [], { color: '#cfc6ae' });
  wx('plaster', PX0 - 0.1, PZ0, PZ1, YB, YB + PH, [], { color: '#cfc6ae' });
  wx('plaster', PX1 + 0.1, PZ0, PZ1, YB, YB + PH, [], { color: '#cfc6ae' });
  slab(PX0, PZ0, PX1, PZ1, YB + PH, '#b9b29f');
  for (const [axis, f, n, a, b, gaps] of [['z', PZ0, 1, PX0, PX1, [[-8.45, -5.95]]], ['z', PZ1, -1, PX0, PX1, []], ['x', PX0, 1, PZ0, PZ1, []], ['x', PX1, -1, PZ0, PZ1, []]]) {
    wains(axis, f, n, a, b, YB, 2.0, gaps, { m: 'tile', color: '#ebeee6', capColor: '#24443a', base: false, d: 0.02 });
    wains(axis, f, n, a, b, YB, 0.15, gaps, { m: 'tile', color: '#24443a', cap: false, base: false, d: 0.03 });
  }
  for (const x of [-15.2, -11.6, -8.0, -4.4]) { B('paint', 'z', PZ1, -1, x - 0.66, x + 0.66, YB + 2.9, YB + 3.75, 0, 0.1, '#8f8a7c'); B('glow', 'z', PZ1, -1, x - 0.6, x + 0.6, YB + 2.95, YB + 3.7, 0.1, 0.11, glowC('#a9b8c4', 0.75)); for (const u of [-0.2, 0.2]) B('paint', 'z', PZ1, -1, x + u - 0.02, x + u + 0.02, YB + 2.95, YB + 3.7, 0.11, 0.13, '#8f8a7c'); }
  // deck around the basin, the basin (tiled, empty), its shallow-end steps, lane lines, coping, ladder
  for (const [x0, z0, x1, z1] of [[PX0, PZ0, PX1, BZ0], [PX0, BZ1, PX1, PZ1], [PX0, BZ0, BX0, BZ1], [BX1, BZ0, PX1, BZ1]]) K.floor('tile', x0, z0, x1, z1, YB, { color: '#cdc6b2' });
  K.floor('tile', BX0, BZ0, BX1 - 1.4, BZ1, BY, { color: '#d3e2de' });
  K.stairs(BX1 - 1.4, BZ0, BX1, BZ1, BY, YB, '+x', { mat: 'tile', color: '#e2ebe7', rail: false });
  K.box('tile', BX0, BY, BZ0 - 0.25, BX1, YB, BZ0, { color: '#dfe9e5', skip: 't' }); K.box('tile', BX0, BY, BZ1, BX1, YB, BZ1 + 0.25, { color: '#dfe9e5', skip: 't' });
  K.box('tile', BX0 - 0.25, BY, BZ0 - 0.25, BX0, YB, BZ1 + 0.25, { color: '#dfe9e5', skip: 't' });
  for (const z of [43.25, 44.5, 45.75]) { K.box('matte', BX0 + 0.6, BY, z - 0.12, BX1 - 2.0, BY + 0.006, z + 0.12, { color: '#25333d' }); K.box('matte', BX0 + 0.6, BY, z - 0.35, BX0 + 0.84, BY + 0.006, z + 0.35, { color: '#25333d' }); }
  for (const z of [43.25, 44.5, 45.75]) K.box('matte', BX0, BY + 0.5, z - 0.12, BX0 + 0.006, YB - 0.2, z + 0.12, { color: '#25333d' });
  for (const [x0, z0, x1, z1] of [[BX0 - 0.32, BZ0 - 0.32, BX1 + 0.05, BZ0], [BX0 - 0.32, BZ1, BX1 + 0.05, BZ1 + 0.32], [BX0 - 0.32, BZ0, BX0, BZ1]]) K.box('concrete', x0, YB, z0, x1, YB + 0.03, z1, { color: '#e6e1d4' });
  K.solid([[BX0 - 0.3, BZ0 - 0.3], [BX1 + 0.05, BZ0 - 0.3], [BX1 + 0.05, BZ0], [BX0 - 0.3, BZ0]], BY - 0.1, YB - 0.05);
  K.solid([[BX0 - 0.3, BZ1], [BX1 + 0.05, BZ1], [BX1 + 0.05, BZ1 + 0.3], [BX0 - 0.3, BZ1 + 0.3]], BY - 0.1, YB - 0.05);
  K.solid([[BX0 - 0.3, BZ0], [BX0, BZ0], [BX0, BZ1], [BX0 - 0.3, BZ1]], BY - 0.1, YB - 0.05);
  for (const z of [44.0, 44.6]) { K.tube('chrome', [BX0 + 0.12, BY + 0.2, z], [BX0 + 0.12, YB + 0.75, z], 0.022, 8); K.tube('chrome', [BX0 + 0.12, YB + 0.75, z], [BX0 - 0.25, YB + 0.75, z], 0.022, 8); K.tube('chrome', [BX0 - 0.25, YB + 0.75, z], [BX0 - 0.25, YB, z], 0.022, 8); }
  for (let k = 0; k < 4; k++) K.tube('chrome', [BX0 + 0.12, BY + 0.4 + k * 0.32, 44.0], [BX0 + 0.12, BY + 0.4 + k * 0.32, 44.6], 0.014, 6);
  // what's kept here now: stacked chairs, boxes, rolled mats, an old bench, a tall wooden guard's chair
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) K.boxC('plastic', -12.5 + i * 0.65, YB + 0.05 + k * 0.1, 49.3, 0.46, 0.06, 0.46, { color: '#6a6f75' });
  for (let i = 0; i < 4; i++) K.boxC('plastic', -12.5 + i * 0.65, YB, 49.3, 0.46, 0.05, 0.46, { color: '#55595e' });
  K.solidBox(-12.8, 49.0, -10.2, 49.6, YB, YB + 0.8);
  K.shelf(-15.6, 49.45, 2.0, PI, { y: YB, kind: 'boxes', h: 2.0, levels: 4, frame: '#7d7a70' });
  for (let i = 0; i < 3; i++) K.cyl('fabric', -5.3 + i * 0.62, YB - 0.27, 49.2, 0.28, 0.28, 1.1, { color: ['#2f4f7a', '#6d6f73', '#2f4f7a'][i], rx: PI / 2, seg: 12 });
  K.solidBox(-5.7, 48.6, -3.6, 49.8, YB, YB + 0.7);
  K.box('wood', -14.0, YB + 0.42, 40.0, -9.0, YB + 0.47, 40.4, { color: '#7a5a3a' });
  for (const x of [-13.9, -11.55, -9.1]) K.box('wood', x, YB, 40.05, x + 0.08, YB + 0.42, 40.35, { color: '#5a3a22' });
  K.solidBox(-14.0, 39.9, -9.0, 40.45, YB, YB + 0.5);
  { const gx = -16.1, gz = 41.0; for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) K.tube('wood', [gx + dx, YB, gz + dz], [gx + dx * 0.6, YB + 1.6, gz + dz * 0.6], 0.035, 6);
    K.boxC('wood', gx, YB + 1.6, gz, 0.5, 0.06, 0.5, { color: '#8a6a44' }); K.boxC('wood', gx - 0.24, YB + 1.66, gz, 0.04, 0.5, 0.5, { color: '#8a6a44' });
    for (let k = 0; k < 4; k++) K.box('wood', gx + 0.2, YB + 0.3 + k * 0.33, gz - 0.2, gx + 0.25, YB + 0.33 + k * 0.33, gz + 0.2, { color: '#8a6a44' });
    K.solidCircle(gx, gz, 0.4, YB, YB + 2.2); }
  // two old enamel pendants; the near one is wired to flicker in the haunt
  const pend = (x, z, on) => { K.tube('metal', [x, YB + PH, z], [x, YB + PH - 1.0, z], 0.008, 4); K.geo('metal', new THREE.CylinderGeometry(0.08, 0.36, 0.26, 18, 1, true), x, YB + PH - 1.13, z, { color: '#26453a' }); if (on) K.geo('glow', new THREE.SphereGeometry(0.08, 10, 6), x, YB + PH - 1.24, z, { color: glowC('#ffd9a0', 4) }); };
  pend(-12.5, 44.5, true); pend(-6.5, 44.5, false);
  const bulbPool = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), new THREE.MeshBasicMaterial({ color: glowC('#ffd9a0', 4) })); bulbPool.position.set(6.5, YB + PH - 1.24, 44.5); ik.root.add(bulbPool);
  light('pool', -6.5, YB + PH - 1.5, 44.5, { color: '#ffd9a8', k: 4, dist: 13 });
  K.spot('english-ghost-pool', -15.6, 44.5, 'Look into the old pool', (g) => g.hud && g.hud.toast('The old pool',
    'The Woman\'s Building had its pool down here. The campus legend says a young woman drowned in it and never left. The archives hold no record of any drowning, but the story keeps being told.', 8000), { hidden: true, y: YB, r: 1.5 });

  // the Room 8 computer lab ("UIUC English Computer Lab" photo)
  const LX0 = -21, LX1 = -9.2, LZ0 = 1.0, LZ1 = 12.4;
  K.floor('carpet', LX0, LZ0, LX1, LZ1, YB, { color: '#9a98a0' });
  slab(LX0, LZ0, LX1, LZ1, CB, '#eeeeec');
  wz('plaster', LZ0 - 0.1, LX0 - 0.2, LX1 + 0.2, YB, CB, [], { color: '#f0f0ed' });
  wz('plaster', LZ1 + 0.1, LX0 - 0.2, LX1 + 0.2, YB, CB, [], { color: '#f0f0ed' });
  wx('plaster', LX0 - 0.1, LZ0, LZ1, YB, CB, [], { color: '#f0f0ed' });
  wx('plaster', -9.1, LZ0 - 0.2, 9.9, YB, CB, [], { color: '#f0f0ed' });
  for (const [axis, f, n, a, b, gaps] of [['z', LZ0, 1, LX0, LX1, []], ['z', LZ1, -1, LX0, LX1, []], ['x', LX0, 1, LZ0, LZ1, []], ['x', LX1, -1, LZ0, LZ1, [[10.35, 11.65]]]]) {
    wains(axis, f, n, a, b, YB + 0.62, 0.3, gaps, { m: 'paint', color: '#22479a', capColor: '#f3c316', base: false, d: 0.012 });
    wains(axis, f, n, a, b, YB, 0.1, gaps, { m: 'paint', color: '#2b2b30', cap: false, base: false, d: 0.015 });
  }
  for (const x of [-19.2, -15.0, -11.0]) { B('paint', 'z', LZ0, 1, x - 0.7, x + 0.7, YB + 1.75, YB + 2.65, 0, 0.14, '#e8eef2'); B('glow', 'z', LZ0, 1, x - 0.62, x + 0.62, YB + 1.82, YB + 2.58, 0.14, 0.15, glowC('#eef4f8', 1.4)); for (const u of [-0.2, 0.2]) B('paint', 'z', LZ0, 1, x + u - 0.02, x + u + 0.02, YB + 1.82, YB + 2.58, 0.15, 0.16, '#f4f4f2'); }
  // the subject-code boards
  const codes = [[['AAS', 'Asian American Studies'], ['ABE', 'Agricultural & Biological Engineering'], ['ACE', 'Agricultural & Consumer Economics'], ['ADV', 'Advertising'], ['AFRO', 'African American Studies'], ['AFST', 'African Studies'], ['AIS', 'American Indian Studies'], ['ANSC', 'Animal Sciences'], ['ANTH', 'Anthropology'], ['ARCH', 'Architecture'], ['ART', 'Art'], ['ARTH', 'Art History'], ['ASTR', 'Astronomy'], ['ATMS', 'Atmospheric Sciences'], ['CEE', 'Civil & Environmental Engineering'], ['CHEM', 'Chemistry'], ['CHIN', 'Chinese'], ['CLCV', 'Classical Civilization'], ['CMN', 'Communication']],
    [['CS', 'Computer Science'], ['CWL', 'Comparative & World Literature'], ['ECE', 'Electrical & Computer Engineering'], ['ECON', 'Economics'], ['EDUC', 'Education'], ['ENGL', 'English'], ['EPSY', 'Educational Psychology'], ['FIN', 'Finance'], ['FR', 'French'], ['GEOL', 'Geology'], ['GER', 'German'], ['HIST', 'History'], ['LING', 'Linguistics'], ['MATH', 'Mathematics'], ['MUS', 'Music'], ['PHIL', 'Philosophy'], ['PHYS', 'Physics'], ['PSYC', 'Psychology'], ['RHET', 'Rhetoric']]];
  codes.forEach((list, i) => K.text('', -17.1 + i * 4.1, YB + 1.85, LZ0 + 0.03, { w: 1.5, h: 1.5, ry: 0, bg: '#f7f7f4', lines: [''], px: 512, draw: (g, W, H) => {
    g.textAlign = 'left'; list.forEach(([c, n], k) => { const y = H * (0.06 + k * 0.049); g.fillStyle = '#222'; g.font = `700 ${H * 0.032}px system-ui, sans-serif`; g.fillText(c, W * 0.06, y); g.font = `500 ${H * 0.032}px system-ui, sans-serif`; g.fillText(n, W * 0.22, y); });
  } }));
  // columns, pipes, surface-mounted lights
  for (const [x, z] of [[-17.6, 4.6], [-12.6, 4.6], [-12.6, 8.8]]) K.cyl('paint', x, YB, z, 0.1, 0.1, BH, { color: '#f2f2f0', seg: 10, collide: true });
  K.boxC('steel', -17.6, YB, 8.8, 0.62, BH, 0.62, { color: '#a3a8ad', collide: true });
  for (const [z, r] of [[2.0, 0.06], [6.7, 0.045], [11.4, 0.06]]) K.tube('paint', [LX0 + 0.1, CB - 0.15, z], [LX1 - 0.1, CB - 0.15, z], r, 8);
  K.tube('metal', [LX0 + 0.1, CB - 0.28, 9.3], [LX1 - 0.1, CB - 0.28, 9.3], 0.03, 6);
  for (const x of [-19.0, -15.0, -11.0]) for (const z of [3.2, 6.7, 10.2]) { K.lightPanel(x, CB - 0.3, z, 1.25, 0.32, { k: 4.0 }); K.tube('metal', [x, CB, z], [x, CB - 0.3, z], 0.006, 3); }
  // yellow desks with iMacs: along the windows wall and the west wall, two islands in the middle
  const desk = (x, z, w, d, ry = 0) => K.table(x, z, w, d, { y: YB, ry, top: 'plastic', topColor: '#ecc94a', leg: 'matte', legColor: '#1d1e20', h: 0.74 });
  const on = ['#2f5f9e', null, '#3d6a8a', null, '#5577a8'];
  let q = 0;
  for (let x = LX0 + 1.0; x < LX1 - 0.6; x += 1.45) { desk(x, LZ0 + 0.45, 1.4, 0.75); imac(x, YB + 0.74, LZ0 + 0.35, PI, on[q++ % 5]); K.officeChair(x, LZ0 + 1.25, PI, { y: YB, color: '#8d9a2e' }); }
  for (let z = LZ0 + 2.6; z < LZ1 - 1.4; z += 1.45) { desk(LX0 + 0.45, z, 1.4, 0.75, PI / 2); imac(LX0 + 0.35, YB + 0.74, z, -PI / 2, on[q++ % 5]); K.officeChair(LX0 + 1.25, z, -PI / 2, { y: YB, color: '#8d9a2e' }); }
  for (const [cx, cz] of [[-15.0, 6.3], [-14.8, 10.5]]) for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const x = cx + k * 0.75, z = cz + s * 0.4;
    desk(x, z, 1.45, 0.78); imac(x, YB + 0.74, z - s * 0.1, s > 0 ? PI : 0, on[q++ % 5]); K.officeChair(x, z + s * 0.75, s > 0 ? PI : 0, { y: YB, color: '#8d9a2e' });
  }
  light('lab', -15.0, CB - 0.5, 6.7, { color: '#f2f6ff', k: 11, dist: 16 });
  K.npc(LX0 + 1.0 + 1.45 * 2, LZ0 + 1.25, { y: YB, ry: PI, pose: 'type', seed: 151 });
  K.npc(-14.05, 9.35, { y: YB, ry: 0, pose: 'type', seed: 163, name: 'Student', say: ['Room 8 is open till ten on weeknights.', 'Nobody stays down here past midnight. Something about the old pool down the hall.'] });

  // ================================================================== light by level
  // The upper floor is the photos' bright cream building; the basement stays dim, apart from the fluorescent lab.
  // Blended by where the camera is (stair: by height; lab: across its doorway), so nothing pops.
  const LV = {
    up: { exp: 1.32, hemi: 1.0, env: 0.42, key: 0.85 },
    lab: { exp: 1.18, hemi: 0.72, env: 0.22, key: 0.4 },
    down: { exp: 1.0, hemi: 0.5, env: 0.12, key: 0.4 },
  };
  ik.exposure = LV.up.exp;
  const cam = new THREE.Vector3();
  const sm = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  ik.onUpdate((dt, t, g, it) => {
    const I = ctx.interiors; if (!g || !it || !I) return;
    it.root.worldToLocal(cam.copy(g.camera.position));                      // (mirrored: the lab is at +x here)
    const up = sm(cam.y, YB + 1.6, -0.2) * sm(cam.z, PZ0 + 0.2, PZ0 - 0.4);   // (the pool room's ceiling is above the hall floor)
    const lab = sm(cam.x, -LX1 - 0.6, -LX1 + 0.6) * sm(cam.z, LZ0 - 0.4, LZ0 + 0.4) * sm(cam.z, LZ1 + 0.4, LZ1 - 0.4);
    const v = (k) => { const d = LV.down[k] + (LV.lab[k] - LV.down[k]) * lab; return d + (LV.up[k] - d) * up; };
    ik.exposure = v('exp'); g.renderer.toneMappingExposure = ik.exposure;
    if (I.hemi) I.hemi.intensity = v('hemi');
    if (I.scene) I.scene.environmentIntensity = v('env');
    if (I.key) I.key.intensity = v('key');
  });

  // ================================================================== the haunt (only with ctx.flags['english-haunt'])
  const base = ik.lights.map(l => ({ k: l.k, color: new THREE.Color(l.color) }));
  const cold = new THREE.Color('#7ea6ff'), tmp = new THREE.Color();
  const bulbCol = glowC('#ffd9a0', 4), bulbHallCol = glowC('#ffcf8a', 4);
  let dirty = false, open = 0;
  const flick = (t, s) => {                       // mostly on, with bursts of stutter and short blackouts
    const burst = Math.sin(t * 0.61 + s) + Math.sin(t * 0.23 + s * 2.1) > 0.9;
    if (!burst) return 0.92 + 0.08 * Math.sin(t * 50 + s);
    const n = Math.sin(t * 37 + s) + Math.sin(t * 23.3 + s * 1.7);
    return n > 0.6 ? 1 : n > -0.4 ? 0.35 : 0.04;
  };
  ik.onUpdate((dt, t) => {
    const haunted = !!(ctx.flags && ctx.flags['english-haunt']);
    const pool = ctx.interiors && ctx.interiors.pool;
    const P = (i) => (pool && i < pool.length && pool[i].visible ? pool[i] : null);
    // the door across the hall: eases shut when all is normal; creaks a hand's width open and shuts in the haunt
    let target = 0;
    if (haunted) { const p = t % 12; target = p < 3 ? 0 : p < 6.5 ? 0.3 * Math.min(1, (p - 3) / 3.2) * (1 + 0.06 * Math.sin(t * 29)) : p < 9.5 ? 0.3 : p < 10.2 ? 0.3 * (1 - (p - 9.5) / 0.7) : 0; }
    open += (target - open) * Math.min(1, dt * (haunted ? 4 : 2));
    creak.rotation.y = open;
    if (haunted) {
      dirty = true;
      const fp = flick(t, 1.3), fh = flick(t + 3.7, 4.1);
      bulbPool.material.color.copy(bulbCol).multiplyScalar(fp); bulbHall.material.color.copy(bulbHallCol).multiplyScalar(fh);
      let l = P(L.pool); if (l) { l.intensity = base[L.pool].k * fp; l.color.copy(base[L.pool].color); }
      l = P(L.bhall); if (l) l.intensity = base[L.bhall].k * fh;
      const c = 0.75 + 0.25 * Math.sin(t * 0.8);
      haze.visible = true; haze.material.opacity = 0.05 + 0.025 * c;
      l = P(L.office); if (l) { l.color.copy(tmp.copy(base[L.office].color).lerp(cold, 0.85)); l.intensity = base[L.office].k * (0.7 + 0.1 * c); }
    } else if (dirty) {
      dirty = false; haze.visible = false;
      bulbPool.material.color.copy(bulbCol); bulbHall.material.color.copy(bulbHallCol);
      for (const k of ['pool', 'bhall', 'office']) { const l = P(L[k]); if (l) { l.intensity = base[L[k]].k; l.color.copy(base[L[k]].color); } }
    }
  });
}

// The layout below is written for the photo's stair hall seen from the south tower and then mirrored (x -> -x): the
// two Quad towers are mirror images, and the photographed hall (doors left, stair right, looking down the corridor)
// is the north tower's. K is the kit seen through that mirror; own meshes are placed in mirrored coordinates directly.
function mirrorKit(ik) {
  const nx = (p) => [-p[0], p[1], p[2]], ring = (r) => r.map(([x, z]) => [-x, z]);
  const sk = (s) => s ? s.replace(/[ew]/g, (c) => (c === 'e' ? 'w' : 'e')) : s;
  const rot = (o = {}) => ({ ...o, ry: o.ry ? -o.ry : 0, skip: sk(o.skip) });
  const flipSide = (sides, x0, z0, x1, z1, t) => {
    if (!sides) return sides; const out = {};
    for (const [k, list] of Object.entries(sides)) {
      const k2 = k === 'w' ? 'e' : k === 'e' ? 'w' : k, len = (k === 's' || k === 'n' ? x1 - x0 : z1 - z0) + t;
      out[k2] = list.map(d => d.at === undefined ? d : { ...d, at: len - d.at - (d.w || 1.2) });
    }
    return out;
  };
  return {
    box: (m, x0, y0, z0, x1, y1, z1, o) => ik.box(m, -x1, y0, z0, -x0, y1, z1, rot(o)),
    boxC: (m, x, y, z, w, h, d, o) => ik.boxC(m, -x, y, z, w, h, d, rot(o)),
    quad: (m, a, b, c, d, color) => ik.quad(m, nx(a), nx(d), nx(c), nx(b), color),
    geo: (m, g, x = 0, y = 0, z = 0, o = {}) => {
      g = g.index ? g.toNonIndexed() : g;
      if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
      if (o.scale) g.scale(...(Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale]));
      g.translate(x, y, z); if (!g.attributes.normal) g.computeVertexNormals();
      g.scale(-1, 1, 1);
      for (const a of Object.values(g.attributes)) for (let i = 0; i + 2 < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const t = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = t; }
      ik.geo(m, g, 0, 0, 0, { color: o.color, uvScale: o.uvScale });
    },
    cyl: (m, x, y, z, r0, r1, h, o) => ik.cyl(m, -x, y, z, r0, r1, h, o),
    tube: (m, a, b, r, seg) => ik.tube(m, nx(a), nx(b), r, seg),
    floor: (m, x0, z0, x1, z1, y, o) => ik.floor(m, -x1, z0, -x0, z1, y, o),
    ceiling: (m, x0, z0, x1, z1, y, o) => ik.ceiling(m, -x1, z0, -x0, z1, y, o),
    wall: (m, x0, z0, x1, z1, y0, y1, o) => ik.wall(m, -x0, z0, -x1, z1, y0, y1, o),
    room: (x0, z0, x1, z1, o = {}) => {
      const t = o.thick ?? 0.2;
      ik.room(-x1, z0, -x0, z1, { ...o, doors: flipSide(o.doors, x0, z0, x1, z1, t), windows: flipSide(o.windows, x0, z0, x1, z1, t), noWalls: sk(o.noWalls) });
    },
    stairs: (x0, z0, x1, z1, y0, y1, dir, o) => ik.stairs(-x1, z0, -x0, z1, y0, y1, dir.includes('x') ? (dir[0] === '-' ? '+x' : '-x') : dir, o),
    entrance: (o = {}) => ik.entrance({ ...o, x: -(o.x || 0) }),
    solid: (r, y0, y1, cam) => ik.solid(ring(r), y0, y1, cam),
    solidBox: (x0, z0, x1, z1, y0, y1) => ik.solidBox(-x1, z0, -x0, z1, y0, y1),
    solidCircle: (x, z, r, y0, y1) => ik.solidCircle(-x, z, r, y0, y1),
    floorZone: (r, y) => ik.floorZone(ring(r), y),
    ceilZone: (r, y) => ik.ceilZone(ring(r), y),
    light: (x, y, z, o) => ik.light(-x, y, z, o),
    lightPanel: (x, y, z, w, d, o) => ik.lightPanel(-x, y, z, w, d, o),
    text: (str, x, y, z, o = {}) => ik.text(str, -x, y, z, { ...o, ry: -(o.ry || 0) }),
    npc: (x, z, o = {}) => ik.npc(-x, z, { ...o, ry: -(o.ry || 0), path: o.path && o.path.map(([a, b]) => [-a, b]) }),
    spot: (id, x, z, label, fn, o) => ik.spot(id, -x, z, label, fn, o),
    table: (x, z, w, d, o = {}) => ik.table(-x, z, w, d, { ...o, ry: -(o.ry || 0) }),
    roundTable: (x, z, r, o) => ik.roundTable(-x, z, r, o),
    chair: (x, z, ry = 0, o) => ik.chair(-x, z, -ry, o),
    officeChair: (x, z, ry = 0, o) => ik.officeChair(-x, z, -ry, o),
    sofa: (x, z, w, ry = 0, o) => ik.sofa(-x, z, w, -ry, o),
    booth: (x, z, w, ry = 0, o) => ik.booth(-x, z, w, -ry, o),
    desk: (x, z, ry = 0, o) => ik.desk(-x, z, -ry, o),
    shelf: (x, z, w, ry = 0, o) => ik.shelf(-x, z, w, -ry, o),
    plant: (x, z, o) => ik.plant(-x, z, o),
    bin: (x, z, o) => ik.bin(-x, z, o),
  };
}
