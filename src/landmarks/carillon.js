// McFarland Memorial Bell Tower (the McFarland Carillon), on the open lawn and plaza of the south campus. A square
// tower of red-brown brick, set corner-on to the north-south axis, split along that axis into two tall slender piers
// that rise from a common base like the prongs of a tuning fork. Modelled from photos:
//  - a narrow slot runs north-south through the tower from the ground up, a closed-riser steel stair climbing inside
//    it (the gates at its ends are assumed); at about a third of the height it opens into the tall U between the
//    piers, lined in light precast concrete that runs round the rounded bottom, flares out of the slot toward both
//    faces, frames the U on the faces with a band and curls over at the top of each pier under a precast coping;
//  - a round-arched passage runs north-south through the foot of each pier (walk-through);
//  - in the U, a narrow steel stair tower against the west pier and three service platforms with railings that span
//    the U wall to wall (a ladder up to the first one from the top of the slot stair);
//  - on top, an open dark steel bell cage (an elongated octagon, X-braced on its four corner faces) of three tall tiers
//    of big bronze bells (a big one in the middle flanked by graduated ones, a second row behind) and two low tiers of
//    small ones, each tier a size smaller going up, the biggest bell hanging below the cage into the top of the U,
//    under a dark standing-seam hipped cap with an overhang and a broad flat top.
// Plan from the OSM outline (a square of about 7.4 m turned 45 degrees), heights fitted to the photos (about 56 m to
// the top of the cap). The slot and arches face the plaza to the north and the lawn to the south.
export const meta = { name: 'McFarland Carillon', osm: ['w137475345'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- material buckets (vertex coloured)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: [1, 1, 1] });
  const Bk = mk(), Tr = mk(), Bz = mk(), Cg = mk(), Gp = mk();     // brick, precast, bronze bells, steel (cage, stairs, cap), and the steel in the gap, which steps aside for the game there (src/tower)
  let St = Cg;
  const tint = (M, hex) => { M.col = rgb(hex); };
  const BRICK = '#7d4f40', BRICK_IN = '#6c4538', LINE = '#cdc9bf', COPE = '#c6c2b8',
    CAGE = '#1d2125', STEEL = '#2b2f33', GALV = '#55595d', CAPC = '#202226', SEAM = '#2b2e32';

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
    M.c.push(...M.col, ...M.col, ...M.col);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  function addG(M, g) {
    if (g.index) g = g.toNonIndexed();
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(M.col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); M.g.push(g); return g;
  }
  const bx = (M, x0, x1, y0, y1, z0, z1) => addG(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  // a box from p to q with cross-section a (across) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); addG(M, g);
  }
  // flat polygon given in 2D, mapped to 3D by map(Vector2) -> [x,y,z]; hint picks the facing
  function poly(M, pts, map, hint) {
    const C = pts.map(([a, b]) => new THREE.Vector2(a, b));
    const faces = THREE.ShapeUtils.triangulateShape(C, []);
    for (const f of faces) tri(M, map(C[f[0]]), map(C[f[1]]), map(C[f[2]]), hint);
  }

  // ---------------------------------------------------------------- plan and levels (local frame)
  // Local x runs across the slot (east), z along it (south). The square stands corner-on: |x| + |z| <= R.
  const CX = 0.775, CZ = 499.725, PHI = 0.014, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const R = 5.22;
  const S0 = 0.5;                  // half-width of the narrow slot below the U
  const RI = 2.35, RO = 3.0;       // U radius at the waist (z = 0) and where the lining meets the faces
  const RB = 3.3;                  // outer edge of the precast band framing the U on the faces
  const RF = 0.7;                  // the lining curls over the top of each pier with this radius
  const YC = 22.8, YT = 39.5;      // centre of the U's round bottom; top of the brick piers
  const AX0 = 2.0, AX1 = 4.0, AC = 3.0, AR = 1.0, ASP = 7.85;   // arched passage through each pier (x range, spring)
  const t0i = Math.asin(S0 / RI), t0o = Math.asin(S0 / RO), t0b = Math.asin(S0 / RB);
  const NU = 14, NF = 5, NA = 12;

  // the notch edge, [X, y, hint X, hint y]: from the slot up round the U, up the side and over the curled lip
  function prof(r, t0) {
    const p = [];
    for (let k = 0; k <= NU; k++) { const t = t0 + (Math.PI / 2 - t0) * k / NU; p.push([r * Math.sin(t), YC - r * Math.cos(t), -Math.sin(t), Math.cos(t)]); }
    for (let k = 0; k <= NF; k++) { const f = Math.PI / 2 * k / NF; p.push([r + RF - RF * Math.cos(f), YT - RF + RF * Math.sin(f), -Math.cos(f), Math.sin(f)]); }
    return p;
  }
  const PIN = prof(RI, t0i), POUT = prof(RO, t0o), PBND = prof(RB, t0b);

  // ---------------------------------------------------------------- the brick piers
  // Each of the four faces belongs to one pier: X runs from the slot corner (0) to the pier's outer corner (R).
  const facePts = [[S0, 0], [AX0, 0]];
  for (let k = 0; k <= NA; k++) { const a = Math.PI * k / NA; facePts.push([AC - AR * Math.cos(a), ASP + AR * Math.sin(a)]); }
  facePts.push([AX1, 0], [R, 0], [R, YT]);
  for (let k = PBND.length - 1; k >= 0; k--) facePts.push([PBND[k][0], PBND[k][1]]);
  tint(Bk, BRICK);
  for (const sx of [1, -1]) for (const sz of [1, -1]) poly(Bk, facePts, (v) => [sx * v.x, v.y, sz * (v.x - R)], [sx, 0, -sz]);

  // the slot walls below the U (their tops are the first ruling of the lining)
  const L = R - S0, yo0 = YC - RO * Math.cos(t0o), yi0 = YC - RI * Math.cos(t0i);
  tint(Bk, BRICK_IN);
  for (const sx of [1, -1]) poly(Bk, [[-L, 0], [L, 0], [L, yo0], [0, yi0], [-L, yo0]], (v) => [sx * S0, v.y, v.x], [-sx, 0, 0]);

  // arched passages: jambs and the barrel vault, running north-south between the two faces of each pier
  for (const sx of [1, -1]) {
    const w0 = R - AX0, w1 = R - AX1;
    quad(Bk, [sx * AX0, 0, -w0], [sx * AX0, 0, w0], [sx * AX0, ASP, w0], [sx * AX0, ASP, -w0], [sx, 0, 0]);
    quad(Bk, [sx * AX1, 0, -w1], [sx * AX1, 0, w1], [sx * AX1, ASP, w1], [sx * AX1, ASP, -w1], [-sx, 0, 0]);
    for (let k = 0; k < NA; k++) {
      const a0 = Math.PI * k / NA, a1 = Math.PI * (k + 1) / NA, am = (a0 + a1) / 2;
      const x0 = AC - AR * Math.cos(a0), y0 = ASP + AR * Math.sin(a0), x1 = AC - AR * Math.cos(a1), y1 = ASP + AR * Math.sin(a1);
      quad(Bk, [sx * x0, y0, -(R - x0)], [sx * x1, y1, -(R - x1)], [sx * x1, y1, R - x1], [sx * x0, y0, R - x0], [sx * Math.cos(am), -Math.sin(am), 0]);
    }
  }

  // ---------------------------------------------------------------- the precast lining of the U and the coping
  // Ruled between the waist (z = 0, radius RI) and the faces (radius RO), so the U flares toward both ends.
  tint(Tr, LINE);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const I = (p) => [sx * p[0], p[1], 0], O = (p) => [sx * p[0], p[1], sz * (p[0] - R)];
    for (let k = 0; k < PIN.length - 1; k++) {
      const h = [sx * (PIN[k][2] + PIN[k + 1][2]) / 2, (PIN[k][3] + PIN[k + 1][3]) / 2, 0];
      quad(Tr, I(PIN[k]), I(PIN[k + 1]), O(POUT[k + 1]), O(POUT[k]), h);
    }
    // the band on the face, 3 cm proud, with its returns
    const e = 0.03 / Math.SQRT2, F = (p, o = 1) => [sx * p[0] + sx * e * o, p[1], sz * (p[0] - R) - sz * e * o];
    const v3 = (q, s) => [s * sx * q[2], s * q[3], s * sz * q[2]];
    for (let k = 0; k < POUT.length - 1; k++) {
      quad(Tr, F(POUT[k]), F(POUT[k + 1]), F(PBND[k + 1]), F(PBND[k]), [sx, 0, -sz]);
      quad(Tr, F(POUT[k], 0), F(POUT[k + 1], 0), F(POUT[k + 1]), F(POUT[k]), v3(POUT[k], 1));
      quad(Tr, F(PBND[k], 0), F(PBND[k + 1], 0), F(PBND[k + 1]), F(PBND[k]), v3(PBND[k], -1));
    }
  }
  const YCP = YT + 0.04;       // top of the coping; the bell cage stands on it
  tint(Tr, COPE);
  for (const sx of [1, -1]) {
    const a = RO + RF, b = RI + RF;
    const kite = [[R, 0], [a, -(R - a)], [b, 0], [a, R - a]].map(([x, z]) => [sx * x, z]);
    addG(Tr, kit.extrude(kit.offset(kite, 0.05), YT - 0.32, YCP));
  }

  // ---------------------------------------------------------------- stairs, platforms and gates
  // a straight open-riser flight from (y0, z0) to (y1, z1) between x = xa..xb: stringers, galvanised treads, rails
  function flight(xa, xb, y0, y1, z0, z1, n, risers = false) {
    tint(St, STEEL);
    for (const x of [xa + 0.03, xb - 0.03]) {
      beam(St, [x, Math.max(y0 - 0.12, 0.16), z0], [x, y1 - 0.12, z1], 0.05, 0.24);
      beam(St, [x, y0 + 0.95, z0], [x, y1 + 0.95, z1], 0.04, 0.04);
    }
    tint(St, GALV);
    const dz = (z1 - z0) / (n + 1), hz = Math.abs(dz) * 0.42;
    for (let i = 1; i <= n; i++) {
      const y = y0 + (y1 - y0) * i / (n + 1), z = z0 + dz * i;
      quad(St, [xa, y, z - hz], [xb, y, z - hz], [xb, y, z + hz], [xa, y, z + hz], [0, 1, 0]);
      quad(St, [xa, y - 0.03, z - hz], [xb, y - 0.03, z - hz], [xb, y - 0.03, z + hz], [xa, y - 0.03, z + hz], [0, -1, 0]);
      if (risers) {
        const zr = z - Math.sign(dz) * hz, yr = y - (y1 - y0) / (n + 1);
        tint(St, STEEL);
        quad(St, [xa, yr, zr], [xb, yr, zr], [xb, y, zr], [xa, y, zr], [0, 0, -1]);
        quad(St, [xa, yr, zr], [xb, yr, zr], [xb, y, zr], [xa, y, zr], [0, 0, 1]);
        tint(St, GALV);
      }
    }
  }
  function deck(x0, x1, y, z0, z1) { tint(St, GALV); bx(St, x0, x1, y - 0.05, y, z0, z1); tint(St, STEEL); }
  // central scissor stair in the slot, ground to the bottom of the U
  const FR = 2.05, ZR = 2.0, ZL = 2.75, SW = 0.36, NFL = 10;
  for (let k = 0; k < NFL; k++) {
    if (k === NFL - 1) St = Gp;                                // (its handrails stand up into the gap)
    const y0 = k * FR, y1 = (k + 1) * FR, z0 = k % 2 ? ZR : -ZR, z1 = -z0;
    flight(-SW, SW, y0, y1, z0, z1, 10, true);
    if (k < NFL - 1) deck(-SW, SW, y1, Math.min(z1, z1 + Math.sign(z1) * (ZL - ZR)), Math.max(z1, z1 + Math.sign(z1) * (ZL - ZR)));
  }
  const YL = NFL * FR;                                         // landing at the bottom of the U
  deck(-SW, SW, YL, -ZL, -0.6);
  // ladder from there up to the first platform
  const PL = [24.6, 29.4, 35.4];                               // the three platforms across the U
  tint(St, STEEL);
  for (const x of [-0.22, 0.22]) beam(St, [x, YL, -0.95], [x, PL[0] + 1.0, -0.95], 0.05, 0.05, [0, 0, 1]);
  for (let y = YL + 0.3; y < PL[0] - 0.05; y += 0.3) beam(St, [-0.22, y, -0.95], [0.22, y, -0.95], 0.03, 0.03);
  // platforms: grating decks, deep edge beams spanning the U wall to wall, railings
  const wallX = (z) => RI + (RO - RI) * Math.abs(z) / (R - RO);  // the lined wall's x at a given z (straight part)
  const SX0 = -2.3, SX1 = -1.75, SZ = 1.6;                     // narrow stair tower against the west pier
  for (const y of PL) {
    deck(SX1, 2.2, y, -0.8, 0.8);
    tint(St, STEEL);
    for (const z of [-0.8, 0.8]) {
      beam(St, [-wallX(z) + 0.02, y - 0.22, z], [wallX(z) - 0.02, y - 0.22, z], 0.14, 0.34);
      for (const h of [1.07, 0.55]) beam(St, [SX1, y + h, z], [wallX(z) - 0.05, y + h, z], 0.045, 0.045);
      for (let x = SX1 + 0.6; x < 2.3; x += 1.25) bx(St, x - 0.025, x + 0.025, y, y + 1.07, z - 0.025, z + 0.025);
      bx(St, SX1, wallX(z) - 0.05, y, y + 0.1, z - 0.01, z + 0.01);        // toe board
    }
  }
  // the stair tower from the first platform up into the cage: corner posts, ties, steep flights zig-zagging north
  // and south, landings at the ends
  {
    tint(St, STEEL);
    for (const x of [SX0, SX1]) for (const z of [-SZ, SZ]) bx(St, x - 0.05, x + 0.05, PL[0] - 0.4, YCP, z - 0.05, z + 0.05);
    for (let y = PL[0] + 1.2; y < YCP - 0.5; y += 1.2) for (const z of [-SZ, SZ]) beam(St, [SX0, y, z], [SX1, y, z], 0.05, 0.05);
    for (const y of PL) {
      for (const z of [-SZ, SZ]) beam(St, [-wallX(z) + 0.02, y - 0.15, z], [SX0, y - 0.15, z], 0.1, 0.24);
      for (const x of [SX0, SX1]) beam(St, [x, y - 0.15, -SZ], [x, y - 0.15, SZ], 0.1, 0.24);
    }
    const lv = [PL[0], 27.0, PL[1], 31.4, 33.4, PL[2], 37.47, YCP];
    for (let k = 0; k < lv.length - 1; k++) {
      const z0 = k % 2 ? 1.3 : -1.3;
      flight(SX0 + 0.04, SX1 - 0.04, lv[k], lv[k + 1], z0, -z0, 11);
      deck(SX0 + 0.04, SX1 - 0.04, lv[k + 1], z0 < 0 ? 1.3 : -SZ, z0 < 0 ? SZ : -1.3);
    }
  }
  St = Cg;
  // steel gates closing the slot at both ends
  tint(St, STEEL);
  for (const z of [-4.35, 4.35]) {
    for (const y of [0.08, 1.2, 2.35]) beam(St, [-S0, y, z], [S0, y, z], 0.06, 0.06);
    for (let x = -S0 + 0.06; x < S0; x += 0.12) bx(St, x - 0.012, x + 0.012, 0, 2.38, z - 0.012, z + 0.012);
  }

  // ---------------------------------------------------------------- the bell cage
  const TL = [YCP, 42.0, 43.6, 45.85, 47.5, 50.1];              // tier levels: big, small, big, small, big
  const CXI = 3.3, CZO = 1.8, CXO = 4.4, CZI = 0.7, BZ = 0.8;
  const OC = [[-CXI, -CZO], [CXI, -CZO], [CXO, -CZI], [CXO, CZI], [CXI, CZO], [-CXI, CZO], [-CXO, CZI], [-CXO, -CZI]];
  tint(St, CAGE);
  for (const [x, z] of OC) {
    bx(St, x - 0.13, x + 0.13, TL[0], TL[5], z - 0.13, z + 0.13);
    for (let i = 1; i < 5; i++) bx(St, x - 0.19, x + 0.19, TL[i] - 0.4, TL[i] - 0.12, z - 0.19, z + 0.19);   // bolted joints
  }
  for (let i = 0; i < 6; i++) {
    const y = i === 0 ? TL[0] + 0.18 : TL[i] - 0.19;
    for (let j = 0; j < 8; j++) { const p = OC[j], q = OC[(j + 1) % 8]; beam(St, [p[0], y, p[1]], [q[0], y, q[1]], 0.18, i === 0 ? 0.36 : 0.38); }
  }
  // X-bracing on the four corner faces of every tier
  for (let i = 0; i < 5; i++) for (const j of [1, 3, 5, 7]) {
    const p = OC[j], q = OC[(j + 1) % 8], ya = TL[i] + (i === 0 ? 0.32 : 0.02), yb = TL[i + 1] - 0.32;
    beam(St, [p[0], ya, p[1]], [q[0], yb, q[1]], 0.08, 0.08);
    beam(St, [q[0], ya, q[1]], [p[0], yb, p[1]], 0.08, 0.08);
  }
  // floor beams over the piers and the U, and the bell beams of each tier
  for (const x of [-2.25, 0, 2.25]) beam(St, [x, TL[0] + 0.16, -CZO], [x, TL[0] + 0.16, CZO], 0.18, 0.32);
  beam(St, [-CXO, TL[0] + 0.16, 0], [CXO, TL[0] + 0.16, 0], 0.18, 0.32);
  const BX = CXO + CZI - BZ;
  for (let i = 0; i < 5; i++) for (const z of [-BZ, BZ]) beam(St, [-BX, TL[i + 1] - 0.44, z], [BX, TL[i + 1] - 0.44, z], 0.16, 0.28);

  // bronze bells: lathe profiles, open underneath (inside surface included)
  const PB = [[0.001, 0.86], [0.44, 0.84], [0.55, 0.56], [0.7, 0.24], [0.88, 0.04], [1.0, 0.0], [1.0, 0.09], [0.8, 0.27], [0.64, 0.58], [0.58, 0.86], [0.42, 0.97], [0.001, 1.0]];
  const PS = [[0.001, 0.8], [0.55, 0.62], [0.88, 0.03], [1.0, 0.0], [0.74, 0.33], [0.58, 0.86], [0.001, 1.0]];
  function bell(x, z, yh, r, seg) {
    const big = r > 0.22, h = r * (big ? 1.62 : 1.5);
    const g = new THREE.LatheGeometry((big ? PB : PS).map(([a, b]) => new THREE.Vector2(a * r, b * h)), seg || (big ? 10 : 7));
    g.translate(x, yh - 0.16 - h, z); Bz.g.push(g);
    tint(St, CAGE); bx(St, x - r * 0.45, x + r * 0.45, yh - 0.17, yh, z - 0.07, z + 0.07);   // headstock
  }
  // big tiers: a big bell in the middle flanked by graduated ones, a second row behind; small tiers: two rows of
  // small bells; everything a size smaller with each tier up
  for (const [i, s] of [[0, 1], [2, 0.9], [4, 0.8]]) {
    const yh = TL[i + 1] - 0.58;
    for (const [x, r] of [[-2.55, 0.3], [-1.42, 0.5], [0, 0.72], [1.42, 0.5], [2.55, 0.3]]) bell(x, -BZ, yh, r * s);
    for (const [x, r] of [[-2.55, 0.27], [-1.42, 0.44], [1.42, 0.44], [2.55, 0.27]]) bell(x, BZ, yh, r * s, 8);
  }
  for (const [i, s] of [[1, 1], [3, 0.88]]) {
    const yh = TL[i + 1] - 0.58;
    for (let x = -2.4; x < 2.5; x += 0.8) bell(x, -BZ, yh, (0.15 + 0.03 * Math.abs(x) / 2.4) * s);
    for (let x = -2.4; x < 2.5; x += 0.8) bell(x, BZ, yh, (0.16 + 0.03 * Math.abs(x) / 2.4) * s);
  }
  bell(0, 0, TL[0], 0.6);                                      // the biggest hangs below the cage, into the U

  // ---------------------------------------------------------------- the cap: hipped, flat-topped, standing seam
  {
    const Y1 = TL[5] + 0.8, Y2 = 56.5;
    const EAV = kit.offset(OC, 0.8), TOP = kit.offset(OC, -0.62);
    tint(St, CAPC);
    addG(St, kit.extrude(EAV, TL[5], Y1));
    for (let j = 0; j < 8; j++) {
      const a = EAV[j], b = EAV[(j + 1) % 8], c = TOP[(j + 1) % 8], d = TOP[j];
      const A = [a[0], Y1, a[1]], B = [b[0], Y1, b[1]], C = [c[0], Y2, c[1]], D = [d[0], Y2, d[1]];
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      tint(St, CAPC); quad(St, A, B, C, D, [mx, 0.5, mz]);
      // standing seams
      let n = crs(sub(B, A), sub(D, A)); if (dot(n, [mx, 0, mz]) < 0) n = n.map(v => -v);
      const ln = Math.hypot(...n); n = n.map(v => v / ln);
      const cnt = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.46));
      tint(St, SEAM);
      for (let k = 0; k < cnt; k++) {
        const u = (k + 0.5) / cnt, lp = (P, Q) => P.map((v, m) => v + (Q[m] - v) * u + n[m] * 0.03);
        beam(St, lp(A, B), lp(D, C), 0.05, 0.05, n);
      }
    }
    tint(St, CAPC); poly(St, TOP, (v) => [v.x, Y2, v.y], [0, 1, 0]);
  }

  // ---------------------------------------------------------------- collision (the slot is gated; the arches are open)
  const W = (x, z) => [CX + x * cP + z * sP, CZ - x * sP + z * cP];
  const ring = (pts) => pts.map(([x, z]) => W(x, z));
  kit.collidePoly(ring([[-AX0, -(R - AX0)], [-S0, -(R - S0)], [S0, -(R - S0)], [AX0, -(R - AX0)], [AX0, R - AX0], [S0, R - S0], [-S0, R - S0], [-AX0, R - AX0]]), 56);
  for (const sx of [1, -1]) kit.collidePoly(ring([[sx * AX1, -(R - AX1)], [sx * R, 0], [sx * AX1, R - AX1]]), 56);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const steel = kit.material({ color: '#ffffff', kind: 5, vertexColors: true, rough: 0.55, metal: 0.5 });
  const bronze = kit.material({ color: '#56503c', kind: 5, rough: 0.45, metal: 0.5 });
  const fin = (M, col = true) => {
    if (M.t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); M.g.push(g);
    }
    for (const g of M.g) { if (!col && g.attributes.color) g.deleteAttribute('color'); if (!g.attributes.normal) g.computeVertexNormals(); }
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Cg), steel), kit.merge(fin(Bz, false), bronze));
  const gap = new THREE.Group(); gap.name = 'carillon-gap'; gap.add(kit.merge(fin(Gp), steel)); group.add(gap);
  group.rotation.y = PHI; group.position.set(CX, 0, CZ);
  return { object: group };
}
