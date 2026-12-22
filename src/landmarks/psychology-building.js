// Psychology Building (late 1960s), south-east corner of Sixth and Daniel Streets. A brutalist tower of beige
// precast concrete: a recessed, dark-glazed ground floor behind square piers (one under every other pier of the
// grid), then seven floors of an "egg-crate" window grid (3 m bays, each window sunk in a splayed concrete reveal
// with a projecting sill) and a plain parapet band. The Daniel (north) front is nine bays wide, the Sixth (west)
// front eight; at the north-west corner a plain end block and a full-height slot with tall stair windows step the
// west front. Two plain dark brown brick service towers rise ~5 m above the roof: one at the south-west corner
// (a full-height groove on its west face, slit stair windows by its north-west corner, louvres at the base) and
// one set back on the east end. Low brick garden wall with a black railing along both streets, globe lamps,
// radio masts on the roof and a mechanical penthouse set back out of sight from the street.
// Modelled from two ground photos taken from the Sixth & Daniel corner: storey and bay counts, proportions and
// tower positions are measured from them. The east and south sides are not in the photos: the east tower's
// details mirror the south-west one, and the rest of the OSM outline is filled with a one-storey brick wing.
export const meta = { name: 'Psychology Building', osm: ['w138484204'] };

export function build(kit) {
  const { THREE } = kit;
  // Local frame: the OSM outline is turned ~1.3 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.022, OX = -234, OZ = -14, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };
  const colPoly = (ring, h) => kit.collidePoly(ring.map(([x, z]) => W(x, z)), h);

  // ---------------------------------------------------------------- buckets
  // Concrete is one vertex-coloured material, so soffits, joints, roofs and paving are tints of it.
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const mk = (hex) => ({ g: [], t: [], c: [], hex, tint: rgb(hex) });
  const CON = mk('#b8b09f'), SOF = mk('#979083'), JNT = mk('#7d776b'), ROOF = mk('#6c6a65'), PAVE = mk('#aca89f');
  const BLD = mk('#d6d0c2'), LMP = mk('#f4f1e8');   // window blinds, lamp globes
  const BRK = mk('#ffffff'), GLS = mk('#ffffff'), MET = mk('#ffffff');

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint, ka = 1, kb = 1, kc = 1) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) { [b, c] = [c, b]; [kb, kc] = [kc, kb]; }
    M.t.push(...a, ...b, ...c);
    const t = M.tint; M.c.push(t[0] * ka, t[1] * ka, t[2] * ka, t[0] * kb, t[1] * kb, t[2] * kb, t[0] * kc, t[1] * kc, t[2] * kc);
  }
  function quad(M, a, b, c, d, hint, k) { const [ka, kb, kc, kd] = k || [1, 1, 1, 1]; tri(M, a, b, c, hint, ka, kb, kc); tri(M, a, c, d, hint, ka, kc, kd); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => M.g.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  // horizontal polygon (ring of [x, z]) at height y, facing up (or down)
  function hpoly(M, ring, y, holes = [], down = false) {
    const s = down ? 1 : -1;
    const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, s * z)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, s * z))));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(down ? Math.PI / 2 : -Math.PI / 2); g.translate(0, y, 0); M.g.push(g);
  }
  // vertical walls from y0 to y1 on every edge of a ring, facing into the ring (parapet inner faces)
  function innerWalls(M, ring, y0, y1, skip = () => false) {
    let A = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length]; if (skip(a, b)) continue;
      const ex = b[0] - a[0], ez = b[1] - a[1], n = A > 0 ? [-ez, 0, ex] : [ez, 0, -ex];
      quad(M, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n);
    }
  }

  // A wall plane: (ox, oz) is its left end seen from outside, (nx, nz) the outward normal, u runs to the right,
  // dep is measured into the building (negative = in front of the face).
  function face(ox, oz, nx, nz) {
    const dx = nz, dz = -nx;
    return { o: [ox, oz], n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [ox + dx * u - nx * dep, y, oz + dz * u - nz * dep] };
  }
  const fmat = (fr) => new THREE.Matrix4().makeBasis(new THREE.Vector3(...fr.d), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...fr.n)).setPosition(fr.o[0], 0, fr.o[1]);
  const fq = (M, fr, u0, u1, y0, y1, dep = 0, k) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n, k);
  // side quad of a recess at u (facing +d if s > 0) from dep a to dep b
  const fside = (M, fr, u, y0, y1, a, b, s) => quad(M, fr.P(u, y0, a), fr.P(u, y1, a), fr.P(u, y1, b), fr.P(u, y0, b), [fr.d[0] * s, 0, fr.d[2] * s]);
  // axis-aligned box given in face space
  function fbox(M, fr, u0, u1, y0, y1, d0, d1) {
    const a = fr.P(u0, y0, d0), b = fr.P(u1, y0, d1);
    bx(M, Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]));
  }
  // flat wall with rectangular holes {u0,u1,y0,y1}; each hole gets reveals and a back panel at depth dep
  function wallH(M, fr, u0, u1, y0, y1, holes = [], dep = 0.25, backM = GLS, revM = M) {
    const V = (u, y) => new THREE.Vector2(u, y);
    const sh = new THREE.Shape([V(u0, y0), V(u1, y0), V(u1, y1), V(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([V(h.u0, h.y0), V(h.u1, h.y0), V(h.u1, h.y1), V(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fmat(fr)); M.g.push(g);
    for (const h of holes) {
      const F = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2, d = h.dep ?? dep;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, mu = (F[i][0] + F[j][0]) / 2, my = (F[i][1] + F[j][1]) / 2;
        quad(h.rev || revM, fr.P(F[i][0], F[i][1]), fr.P(F[j][0], F[j][1]), fr.P(F[j][0], F[j][1], d), fr.P(F[i][0], F[i][1], d), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      fq(h.back || backM, fr, h.u0, h.u1, h.y0, h.y1, d);
    }
  }
  // plain precast panels with recessed joints at the given u and y positions
  function plain(fr, u0, u1, y0, y1, ju = [], jy = []) {
    const g = 0.012, jd = 0.03, dk = [0.6, 0.6, 0.6, 0.6];
    const us = [u0, ...ju.filter(u => u > u0 + 0.2 && u < u1 - 0.2), u1], ys = [y0, ...jy.filter(y => y > y0 + 0.2 && y < y1 - 0.2), y1];
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
      const a = us[i] + (i ? g : 0), b = us[i + 1] - (i + 2 < us.length ? g : 0), c = ys[j] + (j ? g : 0), d = ys[j + 1] - (j + 2 < ys.length ? g : 0);
      fq(CON, fr, a, b, c, d);
    }
    for (let i = 1; i + 1 < us.length; i++) {
      fq(JNT, fr, us[i] - g, us[i] + g, y0, y1, jd);
      quad(JNT, fr.P(us[i] - g, y0, 0), fr.P(us[i] - g, y1, 0), fr.P(us[i] - g, y1, jd), fr.P(us[i] - g, y0, jd), fr.d, dk);
      quad(JNT, fr.P(us[i] + g, y0, 0), fr.P(us[i] + g, y1, 0), fr.P(us[i] + g, y1, jd), fr.P(us[i] + g, y0, jd), [-fr.d[0], 0, -fr.d[2]], dk);
    }
    for (let j = 1; j + 1 < ys.length; j++) {
      const y = ys[j];
      fq(JNT, fr, u0, u1, y - g, y + g, jd);
      quad(JNT, fr.P(u0, y - g, 0), fr.P(u1, y - g, 0), fr.P(u1, y - g, jd), fr.P(u0, y - g, jd), [0, 1, 0], dk);
      quad(JNT, fr.P(u0, y + g, 0), fr.P(u1, y + g, 0), fr.P(u1, y + g, jd), fr.P(u0, y + g, jd), [0, -1, 0], dk);
    }
  }

  // ---------------------------------------------------------------- the window grid
  const OW = 2.3, PW = 0.7, OH = 2.25, ST = 3.6, S0 = 5.7, ROWS = 7;   // opening w/h, pier, storey, first sill
  const YB = 4.0, YT = 30.9, YR = 29.9;                                 // ground-floor soffit, parapet top, roof
  const D = 0.6, SPS = 0.16, SPT = 0.12, SPB = 0.05;                     // glass depth and reveal splays
  const FLOORS = Array.from({ length: 8 }, (_, k) => YB + k * ST);      // panel joints on the plain faces
  // one deep window: splayed reveals, dark glass with a mullion, and a projecting sloped sill
  function opening(fr, ua, ub, s, h) {
    const F = [[ua, s], [ub, s], [ub, h], [ua, h]];
    const B = [[ua + SPS, s + SPB], [ub - SPS, s + SPB], [ub - SPS, h - SPT], [ua + SPS, h - SPT]];
    const cu = (ua + ub) / 2, cy = (s + h) / 2;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, mu = (F[i][0] + F[j][0]) / 2, my = (F[i][1] + F[j][1]) / 2;
      quad(i === 2 ? SOF : CON, fr.P(F[i][0], F[i][1]), fr.P(F[j][0], F[j][1]), fr.P(B[j][0], B[j][1], D), fr.P(B[i][0], B[i][1], D),
        [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)], i === 0 ? [1.1, 1.1, 0.9, 0.9] : [1.06, 1.06, 0.86, 0.86]);
    }
    quad(GLS, fr.P(B[0][0], B[0][1], D), fr.P(B[1][0], B[1][1], D), fr.P(B[2][0], B[2][1], D), fr.P(B[3][0], B[3][1], D), fr.n);
    // dark frame: head and sill rails and the centre mullion, just in front of the glass
    const ga = B[0][0], gb = B[1][0], g0 = B[0][1], g1 = B[2][1], md = D - 0.06;
    fq(MET, fr, cu - 0.035, cu + 0.035, g0, g1, md);
    fside(MET, fr, cu - 0.035, g0, g1, md, D - 0.005, -1); fside(MET, fr, cu + 0.035, g0, g1, md, D - 0.005, 1);
    fq(MET, fr, ga, gb, g0, g0 + 0.08, D - 0.03); fq(MET, fr, ga, gb, g1 - 0.07, g1, D - 0.03);
    // blinds drawn part way in some windows (deterministic per window)
    const hsh = Math.abs(Math.sin(fr.P(cu, 0)[0] * 12.9898 + fr.P(cu, 0)[2] * 78.233 + s * 37.719) * 43758.5453) % 1;
    if (hsh < 0.3) { const bl = (g1 - g0) * (0.25 + hsh * 1.6); fq(BLD, fr, ga, gb, g1 - bl, g1 - 0.07, D - 0.015, [0.9, 0.9, 1, 1]); }
    // sill: projecting lip, top sloped to shed water
    const la = ua - 0.07, lb = ub + 0.07, lt = s, lf = s - 0.035, lbm = s - 0.17, lp = -0.13;
    quad(CON, fr.P(la, lf, lp), fr.P(lb, lf, lp), fr.P(lb, lt, 0), fr.P(la, lt, 0), [0, 1, 0]);
    fq(CON, fr, la, lb, lbm, lf, lp);
    quad(SOF, fr.P(la, lbm, lp), fr.P(lb, lbm, lp), fr.P(lb, lbm, 0), fr.P(la, lbm, 0), [0, -1, 0]);
    for (const [u, sg] of [[la, -1], [lb, 1]]) quad(CON, fr.P(u, lbm, lp), fr.P(u, lf, lp), fr.P(u, lt, 0), fr.P(u, lbm, 0), [fr.d[0] * sg, 0, fr.d[2] * sg]);
  }
  // a grid face from u0 to u1: `cols` windows on 3 m bays, ROWS floors, bands from yb up to the parapet top.
  // Returns the u of each opening's left edge.
  function grid(fr, u0, u1, cols, yb) {
    const e = (u1 - u0 - cols * OW - (cols - 1) * PW) / 2, us = [];
    for (let k = 0; k < cols; k++) us.push(u0 + e + k * (OW + PW));
    let y = yb;
    for (let r = 0; r < ROWS; r++) {
      const s = S0 + r * ST, h = s + OH;
      fq(CON, fr, u0, u1, y, s, 0, [1, 1, 0.9, 0.9]);          // spandrel band, stained under the sills
      let a = u0;
      for (const u of us) { fq(CON, fr, a, u, s, h, 0, [0.96, 0.96, 1, 1]); opening(fr, u, u + OW, s, h); a = u + OW; }
      fq(CON, fr, a, u1, s, h, 0, [0.96, 0.96, 1, 1]);
      y = h;
    }
    fq(CON, fr, u0, u1, y, YT, 0, [1, 1, 0.92, 0.92]);           // parapet band
    return us;
  }
  // recessed ground-floor glazing: glass at dep from u0 to u1, mullions, transom, base rail; doors at [da, db]
  function glazing(fr, u0, u1, dep, doors = []) {
    fq(GLS, fr, u0, u1, 0, YB, dep);
    const md = dep - 0.1, n = Math.round((u1 - u0) / 1.55);
    const bar = (a, b, y0, y1, dd = md) => fbox(MET, fr, a, b, y0, y1, dd, dep - 0.01);
    for (let i = 0; i <= n; i++) {
      const u = u0 + (u1 - u0) * i / n;
      if (!doors.some(([a, b]) => u > a - 0.3 && u < b + 0.3)) bar(u - 0.05, u + 0.05, 0, YB);
    }
    bar(u0, u1, 0, 0.12); bar(u0, u1, 2.62, 2.72); bar(u0, u1, YB - 0.12, YB);
    for (const [a, b] of doors) {
      bar(a - 0.08, a + 0.04, 0, 2.62, md - 0.04); bar(b - 0.04, b + 0.08, 0, 2.62, md - 0.04); bar((a + b) / 2 - 0.04, (a + b) / 2 + 0.04, 0, 2.62, md - 0.04);
      for (const c of [a + 0.25, b - 0.25]) bar(c - 0.02, c + 0.02, 0.95, 1.05, md - 0.12);      // push bars
    }
  }

  // ---------------------------------------------------------------- plan (local metres; outline from OSM w138484204)
  const XN0 = -17.2, XE = 9.9, ZN = -22.5, ZS = 10.6;   // north front x span, east face, north face, south face
  const XW = -18.5, ZR = -13.5, XK = -15.5, ZK = -18.4; // west front, its north return, slot back, end-block south face
  const SW = { x0: -21.35, x1: -12.7, z0: 10.6, z1: 21.5, top: 36.0 };   // south-west brick tower
  const NE = { x0: 9.4, x1: 15.6, z0: -20.8, z1: -11.0, top: 36.0 };     // east brick tower (set back from Daniel)
  const WX1 = 19.35, WZ1 = 22.6, WY = 4.6, WT = 5.0;                     // low wing: east and south edges, roof, top

  // ---------------------------------------------------------------- tower: north front (Daniel Street)
  const frN = face(XE, ZN, 0, -1);                    // u runs west from the east end
  const LN = XE - XN0;                                // 27.1 m: nine bays
  const usN = grid(frN, 0, LN, 9, YB);
  // ground floor: piers under every other grid pier, recessed glass with the entrance doors
  const GN = 2.6, E0 = usN[0];
  for (const k of [0, 2, 4, 6]) fbox(CON, frN, usN[k] + OW, usN[k + 1], 0, YB, 0, 0.9);
  fbox(CON, frN, 0, E0, 0, YB, 0, GN);               // east end wall
  const uNW = LN - 0.8;                               // corner pier of the end block (its west face is the block's)
  fq(CON, frN, uNW, LN, 0, YB);
  fside(CON, frN, uNW, 0, YB, 0, GN, -1);
  const ENT = [usN[1], usN[2] + OW], em = (ENT[0] + ENT[1]) / 2;   // entrance bay: 2nd and 3rd ground piers from the east
  const DOOR = [[em - 1.95, em - 0.1], [em + 0.1, em + 1.95]];
  glazing(frN, E0, uNW, GN, DOOR);
  quad(SOF, frN.P(E0, YB, 0), frN.P(uNW, YB, 0), frN.P(uNW, YB, GN), frN.P(E0, YB, GN), [0, -1, 0]);
  hpoly(PAVE, [[XE - E0, ZN], [XN0 + 0.8, ZN], [XN0 + 0.8, ZN + GN], [XE - E0, ZN + GN]], 0.03);

  // ---------------------------------------------------------------- tower: west front (Sixth Street)
  const frW = face(XW, ZR, -1, 0);                    // u runs south from the return
  const LW = ZS - ZR;                                 // 24.1 m: eight bays
  const usW = grid(frW, 0, LW, 8, YB);
  const GW = XK - XW, W0 = usW[0];                   // 3.0 m deep: glass in line with the slot back wall
  for (const k of [1, 3, 5]) fbox(CON, frW, usW[k] + OW, usW[k + 1], 0, YB, 0, 0.9);
  fbox(CON, frW, LW - W0, LW, 0, YB, 0, 0.9);
  fbox(CON, frW, 0, W0, 0, YB, 0, GW);               // north end wall under the return
  glazing(frW, W0, LW, GW);
  quad(SOF, frW.P(W0, YB, 0), frW.P(LW, YB, 0), frW.P(LW, YB, GW), frW.P(W0, YB, GW), [0, -1, 0]);
  hpoly(PAVE, [[XW, ZR + W0], [XK, ZR + W0], [XK, ZS], [XW, ZS]], 0.03);

  // ---------------------------------------------------------------- north-west end block and the slot
  const frNW = face(XN0, ZN, -1, 0);                  // end block west face (plain), z -22.5 .. -18.4
  plain(frNW, 0, ZK - ZN, 0, YT, [1.37, 2.73], FLOORS);
  fbox(MET, frNW, 2.95, 3.65, 3.1, 3.5, -0.03, 0.02);  // small bronze plaque by the slot (unreadable in the photos)
  const frNS = face(XN0, ZK, 0, 1);                   // end block south face, inside the slot
  plain(frNS, 0, XK - XN0, 0, YT, [], FLOORS);
  const frR = face(XK, ZR, 0, -1);                    // north return of the west front
  plain(frR, 0, XK - XW, YB, YT, [1.5], FLOORS);
  // slot back wall: a tall stair window on every floor, a steel door at the bottom
  const frK = face(XK, ZK, -1, 0), LK = ZR - ZK, slot = [];
  for (let r = 0; r < ROWS; r++) slot.push({ u0: 2.85, u1: 3.85, y0: S0 + r * ST - 0.3, y1: S0 + r * ST + OH + 0.15, dep: 0.3, rev: CON });
  slot.push({ u0: 2.7, u1: 3.95, y0: 0, y1: 2.4, dep: 0.15, rev: CON, back: MET });
  wallH(CON, frK, 0, LK, 0, YT, slot);
  for (let r = 0; r < ROWS; r++) fq(MET, frK, 3.32, 3.38, S0 + r * ST - 0.3, S0 + r * ST + OH + 0.15, 0.27);

  // ---------------------------------------------------------------- east and south faces (above the low wing)
  const frE = face(XE, ZS, 1, 0);                     // u runs north from the south-east corner
  grid(frE, 0, ZS - NE.z1, 7, WY);
  plain(face(XE, NE.z0, 1, 0), 0, NE.z0 - ZN, WY, YT, [], FLOORS);
  const frS = face(SW.x1, ZS, 0, 1);                  // u runs east from the brick tower
  grid(frS, 0, XE - SW.x1, 7, WY);

  // ---------------------------------------------------------------- roof: parapet, membrane, penthouse, masts
  const plan = [[XN0, ZN], [XE, ZN], [XE, ZS], [XW, ZS], [XW, ZR], [XK, ZR], [XK, ZK], [XN0, ZK]];
  const inner = kit.offset(plan, -0.3);
  hpoly(CON, plan, YT, [inner]);
  innerWalls(CON, inner, YR, YT);
  hpoly(ROOF, inner, YR);
  // mechanical penthouse (set well back: it does not show from the streets) and rooftop units
  const PH = { x0: -7.5, x1: 2.5, z0: -9.5, z1: 0.5, y1: YR + 3.0 };
  bx(CON, PH.x0, PH.x1, YR - 0.05, PH.y1, PH.z0, PH.z1);
  bx(CON, PH.x0 - 0.12, PH.x1 + 0.12, PH.y1, PH.y1 + 0.25, PH.z0 - 0.12, PH.z1 + 0.12);
  for (const [fr, L] of [[face(PH.x1, PH.z0, 0, -1), PH.x1 - PH.x0], [face(PH.x0, PH.z1, 0, 1), PH.x1 - PH.x0], [face(PH.x0, PH.z0, -1, 0), PH.z1 - PH.z0], [face(PH.x1, PH.z1, 1, 0), PH.z1 - PH.z0]]) {
    for (let i = 0; i < 3; i++) { const a = 0.8 + i * (L - 1.6) / 3 + 0.25, b = a + (L - 1.6) / 3 - 0.5; fq(MET, fr, a, b, YR + 0.9, YR + 2.4, -0.03); }
  }
  for (const [x, z, w, d, h] of [[5.0, -4.0, 2.4, 3.6, 1.6], [5.4, 3.5, 1.8, 2.2, 1.3], [-12.0, 4.0, 2.0, 2.0, 1.1]]) bx(MET, x - w / 2, x + w / 2, YR, YR + h, z - d / 2, z + d / 2);
  // radio masts (two behind the Daniel front, a tall vent mast with a cap by the south-west tower)
  for (const [x, z, h, r] of [[3.6, -18.0, 6.8, 0.06], [5.4, -16.6, 5.6, 0.05], [-16.0, 8.3, 8.6, 0.08]]) {
    MET.g.push(kit.cyl(r, r * 1.6, h, x, YR, z, 6, true));
  }
  MET.g.push(kit.cyl(0.05, 0.42, 0.32, -16.0, YR + 8.6, 8.3, 10));
  MET.g.push(kit.cyl(0.42, 0.42, 0.06, -16.0, YR + 8.54, 8.3, 10));

  // ---------------------------------------------------------------- brick service towers
  // plain brick prism; west/east face (gface) has a full-height groove; slits on sface; louvres at the base of gface
  function tower(T, opt) {
    const { x0, x1, z0, z1, top } = T;
    const faces = {
      n: [face(x1, z0, 0, -1), x1 - x0], s: [face(x0, z1, 0, 1), x1 - x0],
      w: [face(x0, z0, -1, 0), z1 - z0], e: [face(x1, z1, 1, 0), z1 - z0],
    };
    for (const k of ['n', 's', 'w', 'e']) {
      const [fr, L] = faces[k], y0 = opt.from[k] ?? 0;
      if (y0 >= top) continue;
      const holes = [];
      if (k === opt.slitFace) for (const y of opt.slits) if (y >= y0 + 0.3) holes.push({ u0: opt.slitU, u1: opt.slitU + 0.45, y0: y, y1: y + 1.8, dep: 0.3 });
      if (k === opt.doorFace) holes.push({ u0: opt.doorU, u1: opt.doorU + 1.1, y0: 0, y1: 2.3, dep: 0.25, back: MET });
      if (k === opt.grooveFace) {
        const [g0, g1] = opt.groove, gd = 0.45;
        const ly = opt.louvreY ?? 0.6, lv = [];
        for (let i = 0; i < 7; i++) { const a = opt.louvre[0] + i * (opt.louvre[1] - opt.louvre[0]) / 7 + 0.18; lv.push({ u0: a, u1: a + 0.38, y0: ly, y1: ly + 2.6, dep: 0.2, back: MET }); }
        const inA = (h) => h.u1 < g0, inB = (h) => h.u0 > g1;
        wallH(BRK, fr, 0, g0, y0, top, [...holes, ...lv].filter(inA));
        wallH(BRK, fr, g1, L, y0, top, [...holes, ...lv].filter(inB));
        fq(BRK, fr, g0, g1, y0, top, gd);
        fside(BRK, fr, g0, y0, top, 0, gd, 1); fside(BRK, fr, g1, y0, top, 0, gd, -1);
        for (const h of lv) for (let y = h.y0 + 0.2; y < h.y1 - 0.1; y += 0.22) fq(MET, fr, h.u0, h.u1, y, y + 0.07, 0.1);   // louvre blades
      } else wallH(BRK, fr, 0, L, y0, top, holes);
      // dark metal coping flashing
      fbox(MET, fr, -0.04, L + 0.04, top - 0.12, top + 0.03, -0.05, 0.1);
    }
    // roof with the groove notched out
    const [gfr] = faces[opt.grooveFace], [g0, g1] = opt.groove;
    const notch = [gfr.P(g0, 0, 0), gfr.P(g0, 0, 0.45), gfr.P(g1, 0, 0.45), gfr.P(g1, 0, 0)].map(p => [p[0], p[2]]);
    const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    hpoly(ROOF, ring, top, [notch]);
  }
  const slits = Array.from({ length: 8 }, (_, k) => 3.9 + k * ST);
  // south-west tower: groove on the west face, slits on the north face beside the corner, louvres at the base
  tower(SW, {
    from: { e: WY }, grooveFace: 'w', groove: [4.0, 4.6], louvre: [5.0, 10.6],
    slitFace: 'n', slitU: SW.x1 - SW.x0 - 1.05, slits, doorFace: 's', doorU: 3.6,
  });
  // east tower: the same, turned half round (groove east, slits on the south face), louvres above the wing roof
  tower(NE, {
    from: { n: WY, s: WY, e: WY, w: YR - 0.3 }, grooveFace: 'e', groove: [3.6, 4.2], louvre: [4.6, NE.z1 - NE.z0 - 0.4], louvreY: 5.6,
    slitFace: 's', slitU: NE.x1 - NE.x0 - 1.05, slits,
  });

  // ---------------------------------------------------------------- low brick wing (east and south)
  // brick walls, a concrete fascia that is also the parapet, deep windows with concrete reveals and sills
  function wingWall(fr, L, wins, extra = []) {
    const holes = wins.map(u => ({ u0: u, u1: u + 1.2, y0: 0.9, y1: 3.3, dep: 0.3, rev: CON })).concat(extra);
    wallH(BRK, fr, 0, L, 0, 4.2, holes);
    for (const u of wins) {
      fbox(CON, fr, u - 0.08, u + 1.28, 0.74, 0.9, -0.12, 0.05);
      fq(MET, fr, u + 0.57, u + 0.63, 0.9, 3.3, 0.27);
    }
    fbox(CON, fr, -0.06, L + 0.06, 4.2, WT, -0.06, 0.3);
  }
  const range = (a, b, step) => { const o = []; for (let u = a; u <= b + 1e-6; u += step) o.push(u); return o; };
  wingWall(face(WX1, ZN, 0, -1), WX1 - XE, [2.0, 6.0]);                                      // north end on Daniel
  wingWall(face(WX1, WZ1, 1, 0), WZ1 - ZN, range(1.4, 9.0, 3.0).concat(range(16.4, 43.0, 3.0)),
    [{ u0: 10.8, u1: 14.6, y0: 0, y1: 3.4, dep: 0.25, back: MET, rev: CON }]);              // east: loading door
  wingWall(face(SW.x1, WZ1, 0, 1), WX1 - SW.x1, range(1.2, 31.0, 3.0));                      // south, facing the church
  wingWall(face(SW.x1, SW.z1, -1, 0), WZ1 - SW.z1, []);
  for (let u = 11.0; u < 14.5; u += 0.3) fq(MET, face(WX1, WZ1, 1, 0), u, u + 0.12, 0.05, 3.35, 0.2);  // door ribs
  const wing = [[XE, ZN], [WX1, ZN], [WX1, WZ1], [SW.x1, WZ1], [SW.x1, ZS], [XE, ZS]];
  hpoly(ROOF, wing, WY);

  // ---------------------------------------------------------------- garden wall and railing along the streets
  const GZ = ZN - 3.6, GX = XW - 3.4;                  // wall line: 3.6 m off Daniel front, 3.4 m off Sixth front
  const ga = XE - ENT[1] + 0.3, gb = XE - ENT[0] - 0.3;   // gap in front of the entrance
  const runs = [
    [[GX, GZ], [ga, GZ]], [[gb, GZ], [XE + 1.2, GZ]], [[XE + 1.2, GZ], [XE + 1.2, ZN]],
    [[GX, GZ], [GX, ZS + 0.4]], [[GX, ZS + 0.4], [SW.x0, ZS + 0.4]],
  ];
  for (const [[ax, az], [bx2, bz]] of runs) {
    const x0 = Math.min(ax, bx2) - 0.2, x1 = Math.max(ax, bx2) + 0.2, z0 = Math.min(az, bz) - 0.2, z1 = Math.max(az, bz) + 0.2;
    bx(BRK, x0, x1, 0, 0.95, z0, z1);
    bx(CON, x0 - 0.04, x1 + 0.04, 0.95, 1.05, z0 - 0.04, z1 + 0.04);
    colBox(x0, x1, z0, z1, 1.9);
    // railing: posts every ~2 m, top and bottom rails, pickets
    const L = Math.hypot(bx2 - ax, bz - az), dx = (bx2 - ax) / L, dz = (bz - az) / L;
    const rail = (y, t) => bx(MET, Math.min(ax, bx2) - (dx ? 0 : t), Math.max(ax, bx2) + (dx ? 0 : t), y, y + t, Math.min(az, bz) - (dz ? 0 : t), Math.max(az, bz) + (dz ? 0 : t));
    rail(1.85, 0.05); rail(1.18, 0.04);
    const np = Math.round(L / 0.34);
    for (let i = 0; i <= np; i++) {
      const t = i / np * L, x = ax + dx * t, z = az + dz * t, w = i % 6 === 0 ? 0.055 : 0.02;
      const c = [[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]];
      for (let j = 0; j < 4; j++) { const a = c[j], b = c[(j + 1) % 4]; quad(MET, [a[0], 1.05, a[1]], [b[0], 1.05, b[1]], [b[0], 1.9, b[1]], [a[0], 1.9, a[1]], [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z]); }
    }
  }
  // entrance walk through the gap in the wall
  hpoly(PAVE, [[ga + 0.1, GZ - 0.4], [gb - 0.1, GZ - 0.4], [gb - 0.1, ZN], [ga + 0.1, ZN]], 0.03);

  // globe lamps on short dark poles inside the wall (as in the photos)
  for (const [x, z] of [[-12.6, GZ + 1.8], [-1.2, GZ + 1.8], [8.6, GZ + 1.8], [GX + 1.7, 1.8]]) {
    MET.g.push(kit.cyl(0.05, 0.08, 3.6, x, 0, z, 6, true));
    MET.g.push(kit.cyl(0.09, 0.09, 0.12, x, 3.56, z, 6));
    LMP.g.push(new THREE.SphereGeometry(0.23, 10, 7).translate(x, 3.88, z)); kit.lamp(x, 3.88, z, 0.46, 45);
    colBox(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 3.6);
  }

  // ---------------------------------------------------------------- collision
  // tower on its facade line, with the entrance bay open back to the doors; brick towers; low wing
  const ux = (u) => XE - u;
  colPoly([[XN0, ZN], [ux(ENT[1]), ZN], [ux(ENT[1]), ZN + GN], [ux(ENT[0]), ZN + GN], [ux(ENT[0]), ZN], [XE, ZN], [XE, ZS], [XW, ZS], [XW, ZR], [XK, ZR], [XK, ZK], [XN0, ZK]], YT);
  colBox(SW.x0, SW.x1, SW.z0, SW.z1, SW.top);
  colBox(NE.x0, NE.x1, NE.z0, NE.z1, NE.top);
  colPoly(wing, WT);
  colBox(PH.x0, PH.x1, PH.z0, PH.z1, PH.y1);

  // ---------------------------------------------------------------- materials and meshes
  const concrete = kit.material({ color: '#ffffff', kind: 2, vertexColors: true, y0: 900, y1: 1000, rough: 0.92 });
  const brick = kit.material({ color: '#664639', kind: 0, top: '#5e4135', y0: 2, y1: 36 });
  const glass = kit.material({ color: '#1a2227', kind: 4 });
  const metal = kit.material({ color: '#2a2c2e', kind: 5, rough: 0.55, metal: 0.6 });
  const fin = (M, colored) => {
    const out = [];
    for (const g of M.g) { if (!g.attributes.normal) g.computeVertexNormals(); if (colored) kit.tint(g, M.hex); out.push(g); }
    if (M.t.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      if (colored) g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); out.push(g);
    }
    return out;
  };
  const group = new THREE.Group();
  group.add(
    kit.merge([CON, SOF, JNT, ROOF, PAVE, BLD, LMP].flatMap(M => fin(M, true)), concrete),
    kit.merge(fin(BRK), brick), kit.merge(fin(GLS), glass, { shadow: false }), kit.merge(fin(MET), metal),
  );
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
