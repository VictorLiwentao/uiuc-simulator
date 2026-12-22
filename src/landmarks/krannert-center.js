// Krannert Center for the Performing Arts (Max Abramovitz, 1969). Dark red-brown brick masses on a raised plaza.
// Goodwin Ave (west) front: a berm with a long concrete retaining wall, a three-flight grand stair and a smaller
// north stair up to a brick-paved plaza (over the parking garage). On the plaza: the white amphitheatre bowl between
// two brick pylons, rising to the tall bronze-gridded glass lobby box of the Foellinger Great Hall; south of it a
// long one-storey colonnade (slender square concrete piers, deep concrete fascia, roof terrace with railings) in front
// of the glazed Tryon lobby, with the Tryon auditorium (curved drum, raking brick wall) and its battered fly tower
// behind; north, a stepped low colonnade wing, the curved Colwell Playhouse drum, its fly tower and the Studio Theatre.
// Cluster globe lamps and flagpoles on the plaza; a low planted roof deck over the garage on the east side.
import { GROUND } from '../layers.js';
export const meta = {
  name: 'Krannert Center',
  osm: ['w138183445'],
  flyover: { r: 125, h: 40, y: 12, a0: -2.05, center: [358, -72] },
};

export function build(kit) {
  const { THREE } = kit;
  const B = [], C = [], G = [], V = [], M = []; // brick (+ pavers), light concrete and white stone, glass, planting, dark bronze
  const PL = 3.0;           // plaza / lobby level above Goodwin Ave
  const P0 = PL - 0.03;     // masses start just under the paving to avoid coplanar faces
  const FT = 29.5;          // Tryon fly tower top
  const ED = 1.2;           // east roof deck level (inferred)

  // ---------------------------------------------------------------- helpers
  const bx = (x0, x1, y0, y1, z0, z1, out) => out.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // prism from a (z, y) profile extruded along x from x0 to x1
  function prismX(prof, x0, x1, out) {
    const sh = new THREE.Shape(prof.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); g.translate(x1, 0, 0); out.push(g);
  }
  // prism from an (x, y) profile extruded along z from z0 to z1
  function prismZ(prof, z0, z1, out) {
    const sh = new THREE.Shape(prof.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false });
    g.translate(0, 0, z0); out.push(g);
  }
  // metal railing (dark bronze) from a to b at deck height y
  function rail(ax, az, bx2, bz, y, h = 1.0) {
    const L = Math.hypot(bx2 - ax, bz - az); if (L < 0.3) return;
    const ry = Math.atan2(bx2 - ax, bz - az) + Math.PI / 2, cx = (ax + bx2) / 2, cz = (az + bz) / 2;
    M.push(kit.box(L, 0.06, 0.06, cx, y + h - 0.06, cz, ry));
    M.push(kit.box(L, 0.04, 0.04, cx, y + h * 0.45, cz, ry));
    const n = Math.max(1, Math.round(L / 2.4));
    for (let i = 0; i <= n; i++) { const t = i / n; M.push(kit.box(0.05, h, 0.05, ax + (bx2 - ax) * t, y, az + (bz - az) * t)); }
  }
  const railRing = (r, y, closed = true) => { for (let i = 0; i < r.length - (closed ? 0 : 1); i++) { const a = r[i], b = r[(i + 1) % r.length]; rail(a[0], a[1], b[0], b[1], y); } };
  // a west- or east-facing curtain wall on the plane x = x0 (dir = -1 faces west, +1 east)
  function curtainX(x0, dir, z0, z1, y0, y1, bay, rows, mull = 0.14, proud = 0.22) {
    G.push(kit.box(0.06, y1 - y0, z1 - z0, x0, y0, (z0 + z1) / 2));
    const n = Math.max(1, Math.round((z1 - z0) / bay));
    for (let i = 0; i <= n; i++) M.push(kit.box(proud, y1 - y0, mull, x0 + dir * proud / 2, y0, z0 + (z1 - z0) * i / n));
    for (const yy of rows) M.push(kit.box(proud, mull, z1 - z0, x0 + dir * proud / 2, yy - mull / 2, (z0 + z1) / 2));
  }
  // sector / arc polygon helper: points on a circle of radius r about (cx, cz), angles a0..a1 (radians, x = cos, z = sin)
  const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });

  // ---------------------------------------------------------------- podium (the real outline, up to the plaza level)
  const fp = kit.footprint('w138183445');
  C.push(kit.extrude(fp.outer, 0, P0 - 0.02));

  // ---------------------------------------------------------------- west plaza deck, berm, retaining wall, stairs
  const deck = [[306, -98.5], [338.6, -98.5], [338.6, -82.5], [349, -82.5], [349, -63.2], [341.6, -63.2], [341.6, -16.7], [326, -16.7], [326, -46], [306, -46]];
  C.push(kit.extrude(deck, 0, PL - 0.06));
  B.push(kit.extrude(deck, PL - 0.06, PL));                       // brick-red pavers
  kit.collidePoly(deck, PL + 1);
  // berm with junipers below the long lettered retaining wall
  const GS = [-61, -47], NS = [-95, -89];                          // grand stair, north stair (z ranges)
  for (const [z0, z1] of [[-98.5, NS[0]], [NS[1], GS[0]]]) {
    prismZ([[300, 0], [306, 0], [306, 2.0], [304.9, 1.95], [300, 0.12]], z0, z1, V);
    C.push(kit.box(0.5, PL - 1.9, z1 - z0, 306.1, 1.9, (z0 + z1) / 2));         // retaining wall face (lettering band)
    C.push(kit.box(0.7, 0.1, z1 - z0, 306.1, PL - 0.04, (z0 + z1) / 2));         // coping
    rail(306.1, z0, 306.1, z1, PL + 0.06, 0.95);
  }
  kit.collideBox(301.5, -72.25, 9.5, 52.5, 0, 3);
  // bronze lettering on the wall north of the grand stair: KRANNERT CENTER FOR THE PERFORMING ARTS
  { // crude stroke font in the wall plane (u along +z, v up); segments as [u0, v0, u1, v1]
    const W = 0.27, H = 0.4, S = 0.045, XW = 305.83, Y0 = 2.22;
    const seg = { L: [0, 0, 0, H], R: [W, 0, W, H], T: [0, H, W, H], Mi: [0, H / 2, W, H / 2], Bo: [0, 0, W, 0], C: [W / 2, 0, W / 2, H],
      Ru: [W, H / 2, W, H], Rl: [W, 0, W, H / 2], Lu: [0, H / 2, 0, H], Du: [0, H / 2, W, H], Dl: [0, H / 2, W, 0], Dn: [0, H, W, 0],
      Ml: [0, H, W / 2, H / 2], Mr: [W / 2, H / 2, W, H], Gm: [W / 2, H / 2, W, H / 2] };
    const font = { K: 'L Du Dl', R: 'L T Mi Ru Dl', A: 'L R T Mi', N: 'L R Dn', E: 'L T Mi Bo', T: 'T C', C: 'L T Bo', F: 'L T Mi',
      O: 'L R T Bo', H: 'L R Mi', P: 'L T Mi Ru', M: 'L R Ml Mr', I: 'C', G: 'L T Bo Rl Gm', S: 'T Mi Bo Lu Rl' };
    const txt = 'KRANNERT CENTER FOR THE PERFORMING ARTS'; let z = -62.6 - txt.length * 0.46;
    for (const ch of txt) {
      for (const k of (font[ch] || '').split(' ').filter(Boolean)) {
        const [u0, v0, u1, v1] = seg[k], L = Math.hypot(u1 - u0, v1 - v0) + S;
        const g = new THREE.BoxGeometry(0.03, L, S); g.rotateX(Math.atan2(u1 - u0, v1 - v0));
        g.translate(XW, Y0 + (v0 + v1) / 2, z + (u0 + u1) / 2); M.push(g);
      }
      z += 0.46;
    }
  }
  // stairs: three flights of eight risers with two landings, between concrete cheek walls
  function stair(z0, z1, rails) {
    // tread and landings sized so the foot of the stair (x ~296) stops at the back of the Goodwin Ave sidewalk
    const RISE = PL / 24, RUN = 0.30, LAND = 1.35, XT = 306;
    let x = XT, y = PL;
    for (let f = 0; f < 3; f++) {
      for (let s = 0; s < 8; s++) {
        C.push(kit.box(XT - (x - RUN), y, z1 - z0, (XT + x - RUN) / 2, 0, (z0 + z1) / 2));
        x -= RUN; y -= RISE;
      }
      if (f < 2) { x -= LAND; }
    }
    const x0 = x;
    for (const zc of [z0 - 0.25, z1 + 0.25]) {
      prismZ([[x0 - 0.3, 0], [XT, 0], [XT, PL + 0.4], [x0 - 0.3, 0.9]], zc - 0.25, zc + 0.25, C);
      rail(x0, zc, XT, zc, 0, 0.9);
    }
    for (const zr of rails) {
      const L = Math.hypot(XT - x0, PL), g = new THREE.BoxGeometry(L, 0.05, 0.05);
      g.rotateZ(Math.atan2(PL, XT - x0)); g.translate((x0 + XT) / 2, PL / 2 + 0.9, zr); M.push(g);
      for (const t of [0.05, 0.5, 0.95]) M.push(kit.box(0.05, 0.9, 0.05, x0 + (XT - x0) * t, PL * t, zr));
    }
    kit.collideBox((x0 + XT) / 2 - 0.15, (z0 + z1) / 2, XT - x0 + 0.3, z1 - z0 + 1.0, 0, 2);
    return x0;
  }
  stair(GS[0], GS[1], [-56.3, -51.7]);
  stair(NS[0], NS[1], [-92]);
  for (const [z0, z1] of [GS, NS]) C.push(kit.box(1.9, GROUND.over, z1 - z0 + 1, 295.4, 0, (z0 + z1) / 2));   // paved from the foot of the stairs to the sidewalk
  // plaza edge railings and the low south podium wall above the lawn
  rail(306, -98.5, 338.6, -98.5, PL); rail(306, -46, 326, -46, PL); rail(326, -46, 326, -16.7, PL); rail(326, -16.7, 337.4, -16.7, PL);
  rail(306, -98.5, 306, NS[0] - 0.5, PL);
  C.push(kit.box(0.4, 0.5, 29.3, 326, PL - 0.06, -31.35));

  // ---------------------------------------------------------------- Tryon lobby: colonnade, glass wall, canopy, terrace
  bx(341.6, 387.8, P0, PL + 4.4, -59.3, -16.7, B);                  // lobby body (brick behind the glass)
  curtainX(341.58, -1, -53.3, -16.7, PL, PL + 4.4, 1.5, [PL + 2.6], 0.08, 0.12);
  bx(340.9, 341.6, PL, PL + 4.4, -59.3, -53.3, B);                  // brick end bay and infill bay (as in photos)
  bx(340.9, 341.6, PL, PL + 4.4, -44.3, -38.3, B);
  for (let z = -56.3; z <= -20; z += 6) C.push(kit.box(0.7, 4.4, 0.7, 338.6, PL, z));
  bx(337.6, 346, PL + 4.4, PL + 5.8, -59.3, -16.7, C);              // deep concrete fascia + roof terrace slab
  bx(337.75, 337.9, PL + 4.25, PL + 4.4, -59.3, -16.7, C);          // drip edge
  bx(346, 361, PL + 4.4, PL + 5.8, -59.3, -44, C);
  rail(337.85, -59.2, 337.85, -16.8, PL + 5.8); rail(337.85, -16.8, 346.5, -16.8, PL + 5.8);
  // Tryon auditorium: curved drum at the north-west, raking brick wall falling toward the fly tower
  B.push(kit.extrude([[361, -44], ...arc(361, -44, 15, Math.PI, 1.5 * Math.PI, 12)], P0, PL + 11));
  bx(361, 387.8, P0, PL + 11, -59.3, -44, B);
  prismX([[-44.5, PL + 4.4], [-16.7, PL + 4.4], [-16.7, PL + 7.6], [-44.5, PL + 12.6]], 346, 387.8, B);
  C.push(kit.extrude(kit.offset([[361, -44], ...arc(361, -44, 15, Math.PI, 1.5 * Math.PI, 12)], 0.12), PL + 11, PL + 11.35));
  // fly tower: deep stage house, a narrower battered south front with tall dark slots either side
  bx(347, 373.2, P0, FT, -16.7, -12.9, B);
  bx(350, 372.2, P0, FT, -12.9, -2, B);
  prismX([[-2, P0], [6.3, P0], [3.7, FT - 2.4], [-2, FT - 2.4]], 355, 369.1, B);
  for (const [x0, x1] of [[351.0, 354.6], [369.5, 371.8]]) bx(x0, x1, PL + 0.5, FT - 5, -2.05, -1.95, G);
  for (const x of [347.6, 372.6]) bx(x - 0.35, x + 0.35, PL + 2, FT - 4, -16.75, -16.65, G);

  // ---------------------------------------------------------------- amphitheatre and the Great Hall glass lobby
  const AC = [341.8, -72.85], AH = 9.65, R0 = 6.3, ROW = 0.8, RISE = 0.45, NROW = 11;
  const th = (r) => (r <= AH ? Math.PI / 2 : Math.asin(AH / r));
  for (let i = 0; i < NROW; i++) {
    const ri = R0 + i * ROW, ro = ri + ROW;
    const outer = arc(AC[0], AC[1], ro, -th(ro), th(ro), 14), inner = arc(AC[0], AC[1], ri, -th(ri), th(ri), 14).reverse();
    const cut = ro > AH && ri < AH;
    const ring = [...outer, ...(cut ? [[AC[0], AC[1] + AH]] : []), ...inner, ...(cut ? [[AC[0], AC[1] - AH]] : [])];
    C.push(kit.extrude(ring, P0, PL + RISE * (i + 1)));
    // dark shadow line under each nosing so the rows read in flat light
    const ri2 = ri - 0.035, lip = [...arc(AC[0], AC[1], ri, -th(ri), th(ri), 14), ...arc(AC[0], AC[1], ri2, -th(ri2), th(ri2), 14).reverse()];
    M.push(kit.extrude(lip, PL + RISE * (i + 1) - 0.09, PL + RISE * (i + 1) - 0.04));
  }
  const TOPA = PL + RISE * NROW;                                    // upper terrace in front of the glass
  { const e = Math.asin(AH / (R0 + NROW * ROW)), rim = arc(AC[0], AC[1], R0 + NROW * ROW, -e, e, 14);
    C.push(kit.extrude([...rim, [358.1, AC[1] + AH], [358.1, AC[1] - AH]], P0, TOPA)); }
  bx(349, 358.1, P0, TOPA, -84, AC[1] - AH, C); bx(349, 358.1, P0, TOPA, AC[1] + AH, -59.3, C);
  // brick pylons flanking the bowl
  bx(337.2, 346.5, P0, PL + 7.5, -63.2, -59.3, B);
  bx(338.6, 356, P0 - 0.02, PL + 8.5, -98.4, -82.5, B);                    // north pylon + Colwell entrance wall
  bx(334.6, 338.6, PL + 3.4, PL + 4.3, -96, -86, C);                // entrance canopy (k6)
  for (const z of [-94.6, -87.4]) C.push(kit.box(0.55, 3.4, 0.55, 335.1, PL, z));
  curtainX(338.55, -1, -94.2, -87.8, PL, PL + 3.4, 1.6, [PL + 2.5], 0.08, 0.1);
  // glass box: bronze-gridded curtain wall in a heavy brick frame, lower brick side wings with glass slits
  const GB0 = TOPA, GB1 = PL + 15.2, GB2 = PL + 16.9;
  bx(358.1, 387, P0, GB1, -84, -64, B);
  curtainX(358.06, -1, -84, -64, GB0, GB1, 2.5, [GB0 + 3.47, GB0 + 6.94], 0.16, 0.25);
  bx(357.3, 387, GB1, GB2, -85, -63, B);                            // top fascia
  for (const [z0, z1] of [[-85, -84], [-64, -63]]) bx(357.3, 387, GB0, GB1, z0, z1, B); // corner piers
  bx(357.15, 387.15, GB2, GB2 + 0.18, -85.15, -62.85, C);           // coping
  for (const [z0, z1, zs] of [[-88.8, -85, -86.6], [-63, -59.3, -61.4]]) {
    bx(359.8, 387, P0, PL + 14.0, z0, z1, B);
    bx(359.74, 359.8, GB0 + 0.6, PL + 13.4, zs - 0.35, zs + 0.35, G);
  }
  // Foellinger Great Hall (east wing) and its stage end
  B.push(kit.extrude([[387, -88.8], [424.8, -89.4], [442.1, -85.2], [442.1, -62.1], [426.6, -59.6], [387, -59.3]], P0, PL + 15.5));
  C.push(kit.extrude(kit.offset([[387, -88.8], [424.8, -89.4], [442.1, -85.2], [442.1, -62.1], [426.6, -59.6], [387, -59.3]], 0.1), PL + 15.5, PL + 15.75));
  bx(441.9, 446, P0, PL + 10.5, -82.4, -65.1, B);

  // ---------------------------------------------------------------- north: low stepped colonnade wing, Colwell, Studio
  const bump = [[338.6, -98.3], [332, -99], [332.6, -102], [324, -103], [324, -106], [312.5, -107], [312.5, -120.2], [324, -121.7],
    [323.9, -126], [331.8, -126.7], [331, -128.9], [338, -130.1], [338.6, -136.6]];
  for (const r of [rect(314.7, 338.6, -118.4, -108.8), rect(326, 338.6, -124.1, -104.9), rect(333.9, 338.6, -127.3, -100.9)]) {
    G.push(kit.extrude(r, P0, PL + 4.4));
  }
  bx(336, 387, P0, PL + 4.4, -136.6, -98.3, B);                     // body behind
  C.push(kit.extrude(kit.offset(bump, 0.25), PL + 4.4, PL + 5.8));
  for (const [x, z] of [[313.1, -107.6], [313.1, -113.6], [313.1, -119.6], [324.6, -103.6], [324.5, -125.4], [332.5, -99.6], [331.7, -128.2], [337.6, -129.6]])
    C.push(kit.box(0.65, 4.4, 0.65, x, PL, z));
  railRing(kit.offset(bump, 0.05).slice(1, -1), PL + 5.8, false);
  for (const [x, z0, z1] of [[314.7, -118.4, -108.8], [326, -124.1, -118.4], [326, -108.8, -104.9], [333.9, -127.3, -124.1], [333.9, -104.9, -100.9]])
    curtainX(x - 0.02, -1, z0, z1, PL, PL + 4.4, 1.6, [PL + 2.6], 0.08, 0.1);
  // Colwell Playhouse: broad curved drum facing the plaza, fly tower behind with a battered north face
  const drum = [...arc(378, -116, 36, Math.PI * 0.84, Math.PI * 1.16, 14), [386.5, -133.6], [386.5, -98.4]];
  B.push(kit.extrude(drum, P0, PL + 11.5));
  C.push(kit.extrude(kit.offset(drum, 0.12), PL + 11.5, PL + 11.85));
  bx(356, 387, P0, PL + 11.5, -98.4, -88.8, B);
  bx(338.4, 360, P0, PL + 5.8, -136.6, -130.1, B);
  prismX([[-110.5, P0], [-136.6, P0], [-132.2, PL + 22], [-110.5, PL + 22]], 360, 386.5, B);
  bx(357.2, 360, P0, PL + 19, -114, -109.5, B);                      // stair tower with a tall glass slot
  bx(357.14, 357.2, PL + 1.5, PL + 18, -112.6, -110.9, G);
  // Studio Theatre box on the north
  bx(363.9, 380.5, P0, PL + 9, -154.8, -136.5, B);
  C.push(kit.extrude(kit.offset(rect(363.9, 380.5, -154.8, -136.5), 0.1), PL + 9, PL + 9.25));

  // ---------------------------------------------------------------- plaza furniture: cluster globe lamps, flagpoles
  for (const [x, z] of [[314, -86], [314, -67], [331.5, -52], [331.5, -30]]) {
    M.push(kit.cyl(0.08, 0.11, 4.7, x, PL, z, 8, true));
    M.push(kit.box(1.0, 0.06, 0.06, x, PL + 4.25, z)); M.push(kit.box(0.06, 0.06, 1.0, x, PL + 4.25, z));
    for (const [dx, dz, dy] of [[0, 0, 4.95], [0.5, 0, 4.5], [-0.5, 0, 4.5], [0, 0.5, 4.5], [0, -0.5, 4.5]])
      C.push(new THREE.SphereGeometry(0.24, 8, 6).translate(x + dx, PL + dy, z + dz)), kit.lamp(x + dx, PL + dy, z + dz, 0.46, dx || dz ? 0 : 90);
  }
  for (const x of [318.5, 321.5]) { C.push(kit.cyl(0.05, 0.09, 13.5, x, PL, -48.2, 8, true)); C.push(kit.cyl(0.11, 0.11, 0.18, x, PL + 13.5, -48.2, 8)); }

  // ---------------------------------------------------------------- east roof deck over the garage, with planters
  const EX = 453.4;   // east edge: the deck stops at the walk along its east side
  const east = [[380.5, -155.5], [EX, -155.5], [EX, 7], [387.8, 7], [387.8, -16], [386.5, -136.5], [380.5, -136.5]];
  C.push(kit.extrude(east, 0, ED));
  kit.collidePoly(east, ED + 1);
  // (the railing is open at the head of the two flights up from the walk)
  for (const r of [[[380.5, -155.5], [EX, -155.5], [EX, -96.5]], [[EX, -93.5], [EX, -41.5]], [[EX, -38.5], [EX, 7], [387.8, 7]]]) railRing(r, ED, false);
  for (const [x0, x1, z0, z1] of [[436.5, 452, -114, -101], [436.5, 452, -133.5, -120.5], [436.5, 452, -154, -141], [436.5, 452, -48, -35],
    [436.5, 452, -28, -15], [436.5, 452, -7.5, 5.5], [390.5, 413.5, -125, -111], [390.5, 413.5, -37, -23], [389.5, 405, -154, -147.5],
    [409.5, 425.5, -154, -147.5], [390, 407, -0.5, 5.8], [412.5, 427, -0.5, 5.6]]) {
    bx(x0, x1, ED - 0.02, ED + 0.5, z0, z1, C);
    bx(x0 + 0.25, x1 - 0.25, ED + 0.5, ED + 0.62, z0 + 0.25, z1 - 0.25, V);
  }
  for (const z of [-95, -40]) for (let s = 0; s < 7; s++) C.push(kit.box(0.32 * (7 - s), ED * (s + 1) / 7, 3, EX + 0.16 * (7 - s), 0, z));

  // ---------------------------------------------------------------- materials and meshes
  // one brick material: warm brown-red brick pavers at plaza level, fading to the dark red-brown wall brick 0.5 m up
  const brick = kit.material({ color: '#a77e6b', kind: 0, top: '#4f2b22', y0: PL, y1: PL + 0.15 });
  const stone = kit.material({ color: '#c9c3b6', kind: 2, top: '#d3cdc0', y0: 0, y1: 10 });
  const glass = kit.material({ color: '#3a4a52', kind: 4 });
  const green = kit.material({ color: '#5d7c3a', kind: 2, rough: 0.95 });
  const bronze = kit.material({ color: '#3b3029', kind: 5, rough: 0.5, metal: 0.6 });
  const group = new THREE.Group();
  group.add(kit.merge(B, brick), kit.merge(C, stone), kit.merge(G, glass), kit.merge(V, green), kit.merge(M, bronze));
  return { object: group };
}
