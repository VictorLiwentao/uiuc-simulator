// Henry Administration Building (1913-15; W. C. Zimmerman, state architect, with J. B. Dibelka), on the west side
// of the Main Quad between Altgeld Hall and the English Building. Chicago-school brick over white glazed terra
// cotta, a U round a court that opens to the north. Modelled: a tall ground storey of jointed white terra cotta on
// a plinth with basement lights, big two-light windows and a belt cornice; two upper storeys of orange-red brick
// with a strong vertical rhythm: brick piers stand proud of recessed window columns whose terra cotta returns and
// casings make the light vertical lines, framed brick spandrel panels between the 2nd- and 3rd-floor windows, a
// tapered terra cotta drop and a console at the head of every pier; a white frieze, a dentil cornice and a hipped
// roof of pale sage-green glazed tile (flat deck on top) that follows the U, with hip rolls. Quad (east) entrance,
// centred on the long front between blind bays: three bronze double doors with lattice transom grilles between
// four terra cotta piers, each carrying a carved anthemion (shell) finial in front of the second floor; a six-step
// granite stair with two iron handrails between two tapered grey stone pylons, each with a verdigris bronze lamp
// (pierced basket, side trays) holding three cream globes. Wright Street (west) entrance: three doors in terra cotta
// surrounds under a black cast-iron marquee with relief panels, cresting, hanging globes, tie rods and scroll
// consoles. A small door with steps in the court; projecting pavilions with wider bays at both ends of the south front.
export const meta = { name: 'Henry Administration Building', osm: ['w220347990'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  // Local frame: the OSM outline is turned ~1 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.0178, OX = -90, OZ = -114, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // material buckets (geometries + raw triangles), each tinted per vertex inside its mesh
  const mk = (hex) => ({ g: [], t: [], hex });
  const Bk = mk('#ffffff');                                                            // brick
  const Tc = mk('#e3dfd5'), Ts = mk('#f3f1ec'), Tg = mk('#a29f96'), Tw = mk('#f2e4bd'); // terra cotta, white sash, grey stone, cream globes
  const Gl = mk('#1d262b'), Ir = mk('#17191b'), Bz = mk('#3a2c1f'), Bl = mk('#6b5338'); // glass, black iron, dark bronze, bronze lattice
  const Rf = mk('#a6b591'), Rh = mk('#b3c1a4'), Rd = mk('#62655f'), Vg = mk('#4f8676'); // sage tile, hip rolls, flat deck, verdigris

  // ---------------------------------------------------------------- levels (m above grade)
  const FL = 1.0;                                    // first floor (top of the water table)
  const GO = 0.07;                                   // the terra cotta ground storey stands proud of the brick
  const GW0 = 2.05, GW1 = 5.25, GT = 4.4;            // ground-storey windows, transom bar
  const BELT0 = 6.1, BELT1 = 6.45;                   // belt cornice
  const W2 = [6.62, 9.45], SP = [9.72, 10.95], W3 = [11.2, 13.6];
  const FR0 = 14.0, DEN0 = 15.0, DEN1 = 15.22, EAVE = 15.6, OV = 1.0;
  const PZB = 0.12, CAS = 0.1;                         // brick piers stand proud of the window columns; casing width
  const FRZ = 0.15, DZ = 0.35;                        // frieze and dentil-band offsets from the column face
  const PITCH = Math.tan(28 * Math.PI / 180), RD = 7.5;   // roof slope and run from the eave to the flat deck

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const n = crs(sub(b, a), sub(c, a));
    if (dot(n, n) < 1e-10) return;
    if (hint && dot(n, hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const box = (M, w, h, d, x, y, z) => M.g.push(kit.box(w, h, d, x, y, z));
  const ext = (M, ring, y0, y1, off = 0) => M.g.push(kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1));
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
  }
  // A wall plane: origin (px,pz), outward normal (nx,nz); u runs along the wall in d = (nz, -nx).
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // raw-face box in wall space: u0..u1, y0..y1, z0..z1 in front of the face; faces f(ront) k(back) t b l r
  function pb(M, fr, u0, u1, y0, y1, z0, z1, faces = 'ftblr') {
    const P = (u, y, z) => fr.P(u, y, -z), N = fr.n, D = fr.d;
    for (const f of faces) {
      if (f === 'f') quad(M, P(u0, y0, z1), P(u1, y0, z1), P(u1, y1, z1), P(u0, y1, z1), N);
      else if (f === 'k') quad(M, P(u0, y0, z0), P(u1, y0, z0), P(u1, y1, z0), P(u0, y1, z0), [-N[0], 0, -N[2]]);
      else if (f === 't') quad(M, P(u0, y1, z0), P(u1, y1, z0), P(u1, y1, z1), P(u0, y1, z1), [0, 1, 0]);
      else if (f === 'b') quad(M, P(u0, y0, z0), P(u1, y0, z0), P(u1, y0, z1), P(u0, y0, z1), [0, -1, 0]);
      else if (f === 'l') quad(M, P(u0, y0, z0), P(u0, y0, z1), P(u0, y1, z1), P(u0, y1, z0), [-D[0], 0, -D[2]]);
      else if (f === 'r') quad(M, P(u1, y0, z0), P(u1, y0, z1), P(u1, y1, z1), P(u1, y1, z0), D);
    }
  }
  const wbeam = (M, fr, p, q, a, b) => beam(M, fr.P(p[0], p[1], -p[2]), fr.P(q[0], q[1], -q[2]), a, b);
  // cylinder whose axis runs along the wall normal, centred zc in front of the face
  function wcyl(M, fr, r, len, u, y, zc, seg = 8) {
    const g = new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2).translate(u, y, zc); g.applyMatrix4(fr.m); M.g.push(g);
  }
  const rectPts = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  const holePts = (h) => rectPts(h.u - h.w / 2, h.u + h.w / 2, h.y0, h.y1);
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new V2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g); }
  // Wall face (material M) with rectangular openings; each opening gets reveals in M and glass at depth D.
  function wall(fr, u0, u1, y0, y1, holes, M, D) {
    const sh = shapeOf(rectPts(u0, u1, y0, y1));
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new V2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); M.g.push(g);
    for (const h of holes) {
      const p = holePts(h), dd = h.D ?? D, cu = h.u, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(M, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.noGlass) flat(Gl, fr, p, dd);
    }
  }
  // white window frame inside an opening: border, meeting rails / transom, mullions
  function sash(fr, h, D, o = {}) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.075;
    const q = (u0, u1, y0, y1) => quad(Ts, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
    q(a, a + t, h.y0, h.y1); q(b - t, b, h.y0, h.y1); q(a + t, b - t, h.y0, h.y0 + t); q(a + t, b - t, h.y1 - t, h.y1);
    for (const y of o.rails || []) q(a + t, b - t, y - 0.04, y + 0.04);
    const top = o.mullTo ?? h.y1 - t;
    if (o.mull === 2) q(h.u - 0.035, h.u + 0.035, h.y0 + t, top);
    else if (o.mull === 3) for (const k of [-1, 1]) q(h.u + k * h.w / 6 - 0.035, h.u + k * h.w / 6 + 0.035, h.y0 + t, top);
  }
  // thin flat bar between two wall-space points (lattice work)
  function bar2(M, fr, p0, p1, w, dep) {
    const du = p1[0] - p0[0], dv = p1[1] - p0[1], l = Math.hypot(du, dv), ou = -dv / l * w / 2, ov = du / l * w / 2;
    quad(M, fr.P(p0[0] + ou, p0[1] + ov, dep), fr.P(p1[0] + ou, p1[1] + ov, dep), fr.P(p1[0] - ou, p1[1] - ov, dep), fr.P(p0[0] - ou, p0[1] - ov, dep), fr.n);
  }
  // raised rib between two wall-space points: front face plus two sides
  function rib(M, fr, p0, p1, w, z0, z1) {
    const du = p1[0] - p0[0], dv = p1[1] - p0[1], l = Math.hypot(du, dv), ou = -dv / l * w / 2, ov = du / l * w / 2;
    const P = (q, z) => fr.P(q[0], q[1], -z);
    const A = [p0[0] + ou, p0[1] + ov], B = [p1[0] + ou, p1[1] + ov], C = [p1[0] - ou, p1[1] - ov], D = [p0[0] - ou, p0[1] - ov];
    quad(M, P(A, z1), P(B, z1), P(C, z1), P(D, z1), fr.n);
    for (const [X, Y, s] of [[A, B, 1], [D, C, -1]]) quad(M, P(X, z0), P(Y, z0), P(Y, z1), P(X, z1), [fr.d[0] * ou * s, ov * s, fr.d[2] * ou * s]);
  }
  // bronze transom grille: frame, grid and a diamond in every cell
  function lattice(fr, a, b, y0, y1, dep) {
    const q = (u0, u1, v0, v1) => quad(Bl, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    q(a, b, y0, y0 + 0.12); q(a, b, y1 - 0.06, y1); q(a, a + 0.06, y0, y1); q(b - 0.06, b, y0, y1);
    const nc = 4, nr = 2, yb = y0 + 0.12, cw = (b - a) / nc, rh = (y1 - 0.06 - yb) / nr;
    for (let i = 1; i < nc; i++) q(a + i * cw - 0.025, a + i * cw + 0.025, yb, y1 - 0.06);
    for (let j = 1; j < nr; j++) q(a, b, yb + j * rh - 0.025, yb + j * rh + 0.025);
    for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) {
      const cu = a + (i + 0.5) * cw, cv = yb + (j + 0.5) * rh;
      const pts = [[cu, cv - rh / 2], [cu + cw / 2, cv], [cu, cv + rh / 2], [cu - cw / 2, cv]];
      for (let m = 0; m < 4; m++) bar2(Bl, fr, pts[m], pts[(m + 1) % 4], 0.035, dep);
    }
  }
  const GLOBE = [[0.01, 0], [0.13, 0.03], [0.2, 0.13], [0.21, 0.25], [0.15, 0.37], [0.01, 0.42]].map(([r, y]) => new V2(r, y));
  const globe = (x, y, z, s = 1.0) => { kit.lamp(x, y + 0.3 * s, z, 0.5 * s, 22); Tw.g.push(new THREE.LatheGeometry(GLOBE, 8).scale(1.2 * s, 1.4 * s, 1.2 * s).translate(x, y, z)); };
  // collision box from a wall-space rectangle (walls are axis-aligned in the local frame)
  function colW(fr, u0, u1, z0, z1, h) {
    const a = fr.P(u0, 0, -z0), b = fr.P(u1, 0, -z1);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), h);
  }

  // ---------------------------------------------------------------- plan (local metres, from the OSM outline)
  const RING = [[-31.22, -29.65], [-13.04, -29.65], [-13.04, -22.61], [-10.69, -22.61], [-10.69, -12.6], [-0.5, -12.6], [-0.5, -14.82],
    [4.68, -14.82], [4.68, -12.05], [13.71, -12.05], [13.71, -22.25], [15.0, -22.25], [15.0, -29.45], [31.33, -29.45], [31.33, 15.3],
    [35.45, 15.3], [35.45, 29.53], [-32.75, 29.53], [-32.75, 15.13], [-31.22, 15.13]];
  const NV = RING.length;
  let A2 = 0; for (let i = 0; i < NV; i++) { const a = RING[i], b = RING[(i + 1) % NV]; A2 += a[0] * b[1] - b[0] * a[1]; }
  const sg = Math.sign(A2);
  const segs = [];
  for (let i = 0; i < NV; i++) {
    const a = RING[i], b = RING[(i + 1) % NV], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, nx = sg * ez, nz = -sg * ex;
    const o = sg > 0 ? b : a;                          // u runs from o along d = (nz, -nx) towards the other end
    segs.push({ i, a, b, L, nx, nz, ox: o[0], oz: o[1], v0: sg > 0 ? (i + 1) % NV : i, v1: sg > 0 ? i : (i + 1) % NV, fr: frame(o[0], o[1], nx, nz) });
  }
  const isConvex = RING.map((_, i) => {
    const s1 = segs[(i - 1 + NV) % NV], s2 = segs[i];
    const e1 = [s1.b[0] - s1.a[0], s1.b[1] - s1.a[1]], e2 = [s2.b[0] - s2.a[0], s2.b[1] - s2.a[1]];
    return (e1[0] * e2[1] - e1[1] * e2[0]) * sg > 0;
  });
  for (const s of segs) { s.cs = isConvex[s.v0]; s.ce = isConvex[s.v1]; }
  const segAt = (x, z) => segs.find(s => Math.abs((s.a[0] + s.b[0]) / 2 - x) < 0.5 && Math.abs((s.a[1] + s.b[1]) / 2 - z) < 0.5);

  // ---------------------------------------------------------------- one wall segment: ground storey, brick storeys, piers, dentils
  // console in the frieze over a pier, with a tapered terra cotta drop below it
  function dropConsole(fr, u) {
    const yD = FR0 - 0.8, z0 = PZB, z = PZB + 0.08, P = (uu, y, zz) => fr.P(uu, y, -zz), nd = [-fr.d[0], 0, -fr.d[2]];
    quad(Tc, P(u - 0.13, yD, z), P(u + 0.13, yD, z), P(u + 0.3, FR0, z), P(u - 0.3, FR0, z), fr.n);
    quad(Tc, P(u - 0.13, yD, z0), P(u - 0.13, yD, z), P(u - 0.3, FR0, z), P(u - 0.3, FR0, z0), nd);
    quad(Tc, P(u + 0.13, yD, z0), P(u + 0.13, yD, z), P(u + 0.3, FR0, z), P(u + 0.3, FR0, z0), fr.d);
    quad(Tc, P(u - 0.13, yD, z0), P(u + 0.13, yD, z0), P(u + 0.13, yD, z), P(u - 0.13, yD, z), [0, -1, 0]);
    pb(Tc, fr, u - 0.28, u + 0.28, FR0, 14.85, FRZ, FRZ + 0.24, 'fblr');
  }
  function facade(S, o = {}) {
    const { fr, L, cs, ce } = S;
    const e0 = cs ? 0.45 : 0.15, e1 = ce ? 0.45 : 0.15;
    const n = o.n ?? (L < 3.5 ? 0 : Math.max(1, Math.round((L - 0.5) / 3.0)));
    const p = n ? (L - e0 - e1) / n : 0, uc = (k) => e0 + (k + 0.5) * p;
    const wU = o.wU ?? Math.min(1.55, p - 1.3), wG = o.wG ?? Math.min(1.7, p - 1.2), m3 = wU > 2.1 ? 3 : 0;
    const wc = wU + 2 * CAS;                                                         // recessed window column
    const frG = frame(S.ox + S.nx * GO, S.oz + S.nz * GO, S.nx, S.nz);
    Object.assign(S, { frG, p, e0, n, uc, wc });
    // ground storey: white terra cotta, big windows, basement lights on the plinth
    const gh = o.doors ? o.doors(uc, p) : [];
    for (let k = 0; k < n; k++) {
      if ((o.skip || []).includes(k)) continue;
      const u = uc(k), h = { u, w: wG, y0: GW0, y1: GW1 };
      gh.push(h);
      sash(frG, h, 0.3, { rails: [GT], mull: m3 || 2, mullTo: GT - 0.04 });
      pb(Tc, frG, u - wG / 2 - 0.1, u + wG / 2 + 0.1, GW0 - 0.12, GW0, 0, 0.08, 'ft');
      flat(Gl, frG, rectPts(u - 0.6, u + 0.6, 0.22, 0.66), GO - 0.16);
    }
    wall(frG, cs ? -GO : GO, ce ? L + GO : L - GO, 0.9, BELT0 + 0.03, gh, Tc, 0.3);
    // brick storeys: each bay is a recessed column (window, framed brick spandrel, window) cased in terra cotta
    const bh = [];
    for (let k = 0; k < n; k++) {
      const u = uc(k), cl = u - wc / 2, cr = u + wc / 2;
      const h2 = { u, w: wU, y0: W2[0], y1: W2[1] }, h3 = { u, w: wU, y0: W3[0], y1: W3[1] };
      bh.push(h2, h3);
      sash(fr, h2, 0.24, { rails: [(W2[0] + W2[1]) / 2], mull: m3 });
      sash(fr, h3, 0.24, { rails: [(W3[0] + W3[1]) / 2], mull: m3 });
      pb(Tc, fr, cl - 0.02, cr + 0.02, BELT1, W2[0], 0, 0.07, 'ft');               // sill on the belt
      pb(Tc, fr, cl, cr, W3[0] - 0.12, W3[0], 0, 0.06, 'ft');                      // 3rd-floor sill
      pb(Tc, fr, cl, cl + CAS, W2[0], W3[1] + 0.12, 0, 0.03, 'f');                  // casings up both sides
      pb(Tc, fr, cr - CAS, cr, W2[0], W3[1] + 0.12, 0, 0.03, 'f');
      pb(Tc, fr, cl + CAS, cr - CAS, W2[1], W2[1] + 0.1, 0, 0.03, 'f');             // window heads
      pb(Tc, fr, cl + CAS, cr - CAS, W3[1], W3[1] + 0.12, 0, 0.03, 'f');
      const b0 = W2[1] + 0.24, b1 = W3[0] - 0.26, a = cl + 0.24, b = cr - 0.24, t = 0.045;   // spandrel bead
      pb(Tc, fr, a, b, b0, b0 + t, 0, 0.03, 'f'); pb(Tc, fr, a, b, b1 - t, b1, 0, 0.03, 'f');
      pb(Tc, fr, a, a + t, b0 + t, b1 - t, 0, 0.03, 'f'); pb(Tc, fr, b - t, b, b0 + t, b1 - t, 0, 0.03, 'f');
    }
    wall(fr, 0, L, BELT1 - 0.05, FR0 + 0.05, bh, Bk, 0.24);
    // brick piers stand proud between the columns; their returns are terra cotta (the light edge lines)
    for (let k = 0; k <= n; k++) {
      const u0 = k === 0 ? (cs ? -PZB : 0) : uc(k - 1) + wc / 2, u1 = k === n ? (ce ? L + PZB : L) : uc(k) - wc / 2;
      if (u1 - u0 < 0.05) continue;
      pb(Bk, fr, u0, u1, BELT1, FR0, 0, PZB, 'f');
      if (k > 0) pb(Tc, fr, u0, u1, BELT1, FR0, 0, PZB, 'l');
      if (k < n) pb(Tc, fr, u0, u1, BELT1, FR0, 0, PZB, 'r');
      if (k > 0 && k < n) dropConsole(fr, (u0 + u1) / 2);
    }
    if (cs) pb(Tc, fr, -PZB - 0.03, 0.2, BELT1, FR0, PZB, PZB + 0.03, 'fr');          // terra cotta corner beads
    if (ce) pb(Tc, fr, L - 0.2, L + PZB + 0.03, BELT1, FR0, PZB, PZB + 0.03, 'fl');
    // dentils under the corona
    const d0 = cs ? 0.42 : 1.08, d1 = ce ? L - 0.42 : L - 1.08;
    if (d1 > d0) {
      const m = Math.max(1, Math.round((d1 - d0) / 0.5));
      for (let i = 0; i <= m; i++) { const u = d0 + (d1 - d0) * i / m; pb(Tc, fr, u - 0.1, u + 0.1, DEN0, DEN1, DZ, DZ + 0.45, 'fb'); }
    }
    return S;
  }

  // ---------------------------------------------------------------- the walls
  const SQ = segAt(31.33, -7.07), SW = segAt(-31.22, -7.26), SC = segAt(2.09, -14.82);
  for (const S of segs) {
    if (S === SQ) facade(S, { skip: [5, 6, 7, 8, 9], doors: (uc, p) => [6, 7, 8].map(k => ({ u: uc(k), w: p - 1.2, y0: FL, y1: 4.9, D: 0.55, noGlass: true })) });
    else if (S === SW) facade(S, { skip: [6, 7, 8], doors: (uc) => [6, 7, 8].map(k => ({ u: uc(k), w: 1.9, y0: FL, y1: 4.3, D: 0.4, noGlass: true })) });
    else if (S === SC) facade(S, { n: 1, skip: [0], doors: (uc) => [{ u: uc(0), w: 1.8, y0: FL, y1: 3.9, D: 0.35, noGlass: true }] });
    else if (Math.abs(S.L - 14.3) < 0.3) facade(S, { n: 3, wU: 2.3, wG: 2.2 });  // south pavilions: wider three-light bays
    else facade(S);
  }
  // corner dentil blocks and corner consoles
  for (let i = 0; i < NV; i++) {
    if (!isConvex[i]) continue;
    const s1 = segs[(i - 1 + NV) % NV], s2 = segs[i], [vx, vz] = RING[i], dx = s1.nx + s2.nx, dz = s1.nz + s2.nz;
    box(Tc, 0.45, DEN1 - DEN0, 0.45, vx + dx * (DZ + 0.225), DEN0, vz + dz * (DZ + 0.225));
    box(Tc, 0.56, 14.85 - FR0, 0.56, vx + dx * 0.16, FR0, vz + dz * 0.16);
  }
  // plinth, water table, belt cornice, frieze and the main cornice (bands round the whole outline)
  ext(Tc, RING, -0.2, 0.85, 0.13);
  ext(Tc, RING, 0.85, FL, 0.18);
  ext(Tc, RING, BELT0, 6.3, 0.2);
  ext(Tc, RING, 6.3, BELT1, 0.3);
  ext(Tc, RING, FR0, 14.85, FRZ);
  ext(Tc, RING, 14.85, DEN0, 0.32);
  ext(Tc, RING, DEN0, DEN1, DZ);
  ext(Tc, RING, DEN1, 15.48, 0.94);
  ext(Tc, RING, 15.48, EAVE, OV);

  // ---------------------------------------------------------------- Quad (east) entrance
  // anthemion: a shell-shaped fan (ellipse arc with nine pointed feathers) rising from a narrow neck
  const FAN_N = 9, FAN_C = 0.5, FAN_A = 0.53, FAN_B = 0.56, FAN_T0 = -55 * Math.PI / 180, FAN_T1 = 235 * Math.PI / 180;
  const fanPt = (t, k = 1) => [Math.cos(t) * FAN_A * k, FAN_C + Math.sin(t) * FAN_B * k];
  const FAN_TIPS = [];
  const FAN = (() => {
    const pts = [[-0.16, 0], [0.16, 0]], q0 = 8 * Math.PI / 180, q1 = 172 * Math.PI / 180;
    for (let j = 0; j <= 6; j++) pts.push(fanPt(FAN_T0 + (q0 - FAN_T0) * j / 6));
    for (let j = 1; j <= FAN_N * 2; j++) {
      const t = q0 + (q1 - q0) * j / (FAN_N * 2);
      if (j % 2) FAN_TIPS.push(fanPt(t, 1.08));
      pts.push(fanPt(t, j % 2 ? 1.08 : 0.94));
    }
    for (let j = 1; j <= 6; j++) pts.push(fanPt(q1 + (FAN_T1 - q1) * j / 6));
    return shapeOf(pts);
  })();
  function finial(fr, u, zf) {
    const y0 = BELT1 + 0.04, yC = y0 + 0.5, yF = yC + 0.42;
    pb(Tc, fr, u - 0.32, u + 0.32, y0, yC, 0, zf - 0.06, 'ftlr');                  // pedestal
    pb(Tc, fr, u - 0.12, u + 0.12, yC - 0.22, yC, zf - 0.06, zf, 'flrb');            // pendant
    pb(Tc, fr, u - 0.47, u + 0.47, yC, yF - 0.07, 0, zf, 'ftblr');                  // capital
    pb(Tc, fr, u - 0.52, u + 0.52, yF - 0.07, yF, 0, zf + 0.04, 'ftblr');
    for (const s of [-1, 1]) wcyl(Tc, fr, 0.15, zf + 0.06, u + s * 0.45, yC + 0.2, zf / 2 + 0.03, 6);   // scrolls
    const g = new THREE.ExtrudeGeometry(FAN, { depth: 0.22, bevelEnabled: false });   // the anthemion
    g.translate(u, yF, zf - 0.3); g.applyMatrix4(fr.m); Tc.g.push(g);
    for (const [tu, tv] of FAN_TIPS) rib(Tc, fr, [u + tu * 0.12, yF + 0.1], [u + tu * 0.86, yF + FAN_C + (tv - FAN_C) * 0.86], 0.05, zf - 0.08, zf - 0.03);
  }
  function pylon(fr, u, z) {
    const c = fr.P(u, 0, -z), x0 = c[0], z0 = c[2], D = fr.d, N = fr.n, sx = Math.abs(N[0]) > 0.5;
    const bxs = (M, w, h, d, x, y, zz) => box(M, sx ? d : w, h, sx ? w : d, x, y, zz);   // w along the wall, d along its normal
    box(Tg, 1.62, 0.34, 1.62, x0, 0, z0);
    box(Tg, 1.46, 0.1, 1.46, x0, 0.34, z0);
    Tg.g.push(new THREE.CylinderGeometry(1.0 / Math.SQRT2, 1.3 / Math.SQRT2, 4.0, 4, 1, true).rotateY(Math.PI / 4).translate(x0, 2.44, z0));
    box(Tg, 1.12, 0.5, 1.12, x0, 4.44, z0);
    box(Tg, 1.26, 0.1, 1.26, x0, 4.94, z0);
    box(Tg, 1.0, 0.16, 1.0, x0, 5.04, z0);
    // verdigris bronze lamp: collar, pierced basket on the front, flat side trays on struts, three cream globes
    const yT = 3.8, fx = x0 + N[0] * 0.8, fz = z0 + N[2] * 0.8;
    box(Vg, 1.16, 0.32, 1.16, x0, yT - 0.32, z0);
    bxs(Vg, 0.66, 0.5, 0.52, fx, yT - 0.38, fz);
    bxs(Vg, 0.78, 0.08, 0.64, fx, yT + 0.12, fz);
    for (const k of [-1, 0, 1]) bxs(Ir, 0.07, 0.34, 0.02, fx + N[0] * 0.265 + D[0] * k * 0.17, yT - 0.3, fz + N[2] * 0.265 + D[2] * k * 0.17);
    bxs(Vg, 0.14, 1.1, 0.06, x0 + N[0] * 0.57, yT - 1.5, z0 + N[2] * 0.57);
    globe(fx, yT + 0.2, fz);
    for (const s of [-1, 1]) {
      const ox = D[0] * s, oz = D[2] * s;
      bxs(Vg, 0.82, 0.12, 0.46, x0 + ox * 0.91, yT - 0.06, z0 + oz * 0.91);
      bxs(Vg, 0.88, 0.07, 0.54, x0 + ox * 0.93, yT + 0.06, z0 + oz * 0.93);
      beam(Vg, [x0 + ox * 0.5, yT - 0.8, z0 + oz * 0.5], [x0 + ox * 1.2, yT - 0.06, z0 + oz * 1.2], 0.09, 0.09);
      globe(x0 + ox * 1.12, yT + 0.13, z0 + oz * 1.12);
    }
  }
  {
    const S = SQ, { fr, frG, p, e0, uc } = S;
    const PW = 1.2, PZ = GO + 0.3;
    const uP = [6, 7, 8, 9].map(k => e0 + k * p);
    for (const u of uP) {
      pb(Tc, fr, u - PW / 2, u + PW / 2, FL, BELT0, GO, PZ, 'flr');                 // terra cotta piers
      pb(Tc, fr, u - 0.36, u + 0.36, 5.0, 5.75, PZ, PZ + 0.05, 'ftblr');             // carved tablets
      pb(Tc, fr, u - 0.36, u + 0.36, 1.5, 4.7, PZ, PZ + 0.03, 'ftblr');
      pb(Tc, fr, u - 0.7, u + 0.7, BELT0, BELT1 + 0.04, 0, PZ + 0.1, 'ftlr');        // pier caps through the belt
      finial(fr, u, PZ + 0.1);
    }
    for (const k of [6, 7, 8]) {                                                    // bronze doors and lattice transoms
      const u = uc(k), w = p - PW, a = u - w / 2, b = u + w / 2, dd = 0.53;
      flat(Bz, frG, rectPts(a, b, FL, 3.72), dd);
      for (const s of [-1, 1]) flat(Gl, frG, rectPts(u + s * w / 4 - 0.24, u + s * w / 4 + 0.24, 1.95, 3.45), dd - 0.015);
      flat(Gl, frG, rectPts(a, b, 3.72, 4.9), dd);
      lattice(frG, a, b, 3.72, 4.9, dd - 0.02);
    }
    // granite stair: landing + five steps (six risers)
    const sU0 = uP[0] - PW / 2 - 0.4, sU1 = uP[3] + PW / 2 + 0.4, zL = PZ + 1.0, T = 0.36, R = (FL + 0.03) / 6;
    pb(Tg, fr, sU0, sU1, 0, FL + 0.03, GO - 0.56, zL, 'ftlr');
    for (let i = 1; i <= 5; i++) pb(Tg, fr, sU0, sU1, 0, FL + 0.03 - i * R, zL + (i - 1) * T, zL + i * T, 'ftlr');
    const zB = zL + 5 * T;
    // two iron handrails on the line of the inner piers
    for (const k of [7, 8]) {
      const u = e0 + k * p, yr = (z) => FL + 0.93 - (z - zL) * R / T;
      wbeam(Ir, fr, [u, FL + 0.93, zL - 0.6], [u, FL + 0.93, zL], 0.06, 0.06);
      wbeam(Ir, fr, [u, FL + 0.93, zL], [u, yr(zB - 0.12), zB - 0.12], 0.06, 0.06);
      pb(Ir, fr, u - 0.035, u + 0.035, FL, FL + 0.93, zL - 0.63, zL - 0.56, 'fklr');
      pb(Ir, fr, u - 0.035, u + 0.035, 0, yr(zB - 0.12) + 0.03, zB - 0.16, zB - 0.09, 'fklr');
      for (let i = 1; i <= 4; i++) { const z = zL + (i - 0.5) * T; pb(Ir, fr, u - 0.018, u + 0.018, FL + 0.03 - i * R, yr(z), z - 0.018, z + 0.018, 'fklr'); }
    }
    // low cheek walls and the two stone lamp pylons
    for (const [u0, u1] of [[sU0 - 0.6, sU0 + 0.02], [sU1 - 0.02, sU1 + 0.6]]) pb(Tc, fr, u0, u1, 0, 1.45, GO, zB - 1.5, 'ftlr');
    const zP = zB - 0.78;
    for (const u of [sU0 - 0.3, sU1 + 0.3]) { pylon(fr, u, zP); colW(fr, u - 0.81, u + 0.81, zP - 0.81, zP + 0.81, 5.2); }
    colW(fr, sU0, sU1, 0, zB, FL + 0.03);
  }

  // ---------------------------------------------------------------- Wright Street (west) entrance under the iron marquee
  {
    const S = SW, { fr, frG, p, e0, uc } = S, DW = 1.9;
    for (const k of [6, 7, 8]) {
      const u = uc(k), a = u - DW / 2, b = u + DW / 2;
      pb(Tc, frG, a - 0.28, a, FL, 4.3, 0, 0.12, 'flr');
      pb(Tc, frG, b, b + 0.28, FL, 4.3, 0, 0.12, 'flr');
      pb(Tc, frG, a - 0.4, b + 0.4, 4.3, 4.75, 0, 0.17, 'ftblr');
      flat(Bz, frG, rectPts(a, b, FL, 3.35), 0.38);
      for (const s of [-1, 1]) flat(Gl, frG, rectPts(u + s * DW / 4 - 0.26, u + s * DW / 4 + 0.26, 1.9, 3.1), 0.365);
      flat(Gl, frG, rectPts(a, b, 3.35, 4.3), 0.38);
      lattice(frG, a, b, 3.35, 4.3, 0.36);
    }
    const sU0 = uc(6) - DW / 2 - 0.7, sU1 = uc(8) + DW / 2 + 0.7, zL = GO + 0.9, T = 0.34, R = (FL + 0.03) / 6;
    pb(Tg, fr, sU0, sU1, 0, FL + 0.03, GO - 0.42, zL, 'ftlr');
    for (let i = 1; i <= 5; i++) pb(Tg, fr, sU0, sU1, 0, FL + 0.03 - i * R, zL + (i - 1) * T, zL + i * T, 'ftlr');
    colW(fr, sU0, sU1, 0, zL + 5 * T, FL + 0.03);
    // marquee: deep cast-iron fascia with relief panels and rosettes, crown moulding, cresting, soffit,
    // hanging globes, corner pendants, tie rods to the wall and S-scroll consoles
    const uA = sU0 - 0.25, uB = sU1 + 0.25, zF = 3.3, yS = 4.9, yT = 5.95, th = 0.26;
    pb(Ir, fr, uA, uB, yS, yT, zF - th, zF, 'ftblr');
    pb(Ir, fr, uA, uA + th, yS, yT, GO, zF - th, 'tblr');
    pb(Ir, fr, uB - th, uB, yS, yT, GO, zF - th, 'tblr');
    pb(Ir, fr, uA + th, uB - th, yS + 0.15, yT - 0.15, GO, zF - th, 'tb');
    pb(Ir, fr, uA - 0.13, uB + 0.13, yT - 0.18, yT, zF, zF + 0.13, 'ftb');
    for (const [u0, u1, f] of [[uA - 0.13, uA, 'ltb'], [uB, uB + 0.13, 'rtb']]) pb(Ir, fr, u0, u1, yT - 0.18, yT, GO, zF + 0.13, f);
    pb(Ir, fr, uA - 0.06, uB + 0.06, yS, yS + 0.12, zF, zF + 0.07, 'ftb');
    const np = 7, pw = (uB - uA - 0.5) / np;
    for (let i = 0; i < np; i++) {
      const a = uA + 0.25 + i * pw + 0.07, b = a + pw - 0.14;
      pb(Ir, fr, a, b, yS + 0.24, yT - 0.3, zF, zF + 0.05, 'ftblr');
      wcyl(Ir, fr, 0.14, 0.1, (a + b) / 2, (yS + yT) / 2 - 0.03, zF + 0.1, 8);
    }
    for (const [u0, u1, f] of [[uA - 0.05, uA, 'ltb'], [uB, uB + 0.05, 'rtb']]) for (const [z0, z1] of [[0.45, 1.6], [1.8, zF - 0.45]]) pb(Ir, fr, u0, u1, yS + 0.24, yT - 0.3, z0, z1, f);
    let ci = 0;
    for (let u = uA + 0.2; u < uB - 0.1; u += 0.4, ci++) pb(Ir, fr, u - 0.07, u + 0.07, yT, yT + (ci % 2 ? 0.16 : 0.3), zF - 0.08, zF, 'fklr');
    for (const u of [uA + 0.11, uB - 0.11]) pb(Ir, fr, u - 0.12, u + 0.12, yS - 0.4, yS, zF - 0.24, zF, 'fklrb');
    for (let i = 0; i < 5; i++) {
      const u = uA + 0.75 + i * (uB - uA - 1.5) / 4, c = fr.P(u, 0, -(zF - 0.42));
      Ir.g.push(kit.cyl(0.025, 0.025, 0.2, c[0], yS - 0.05, c[2], 4));
      globe(c[0], yS - 0.58, c[2], 0.72);
    }
    for (const u of [uA + 0.5, uB - 0.5]) { const c = fr.P(u, 0, -1.7); Ir.g.push(kit.cyl(0.025, 0.025, 0.2, c[0], yS - 0.05, c[2], 4)); globe(c[0], yS - 0.58, c[2], 0.72); }
    for (const u of [e0 + 6 * p, e0 + 9 * p]) {
      wbeam(Ir, fr, [u, yT - 0.05, zF - 0.15], [u, 8.9, 0.16], 0.05, 0.05);
      pb(Ir, fr, u - 0.16, u + 0.16, 8.74, 9.06, PZB, PZB + 0.08, 'ftblr');
    }
    for (const u of [uA + 0.13, uB - 0.13]) {
      wbeam(Ir, fr, [u, yS + 0.02, 1.15], [u, yS - 0.55, 0.45], 0.13, 0.13);
      wbeam(Ir, fr, [u, yS - 0.55, 0.45], [u, yS - 1.35, GO + 0.12], 0.13, 0.13);
      const g = new THREE.CylinderGeometry(0.15, 0.15, 0.16, 8).rotateZ(Math.PI / 2).translate(u, yS - 1.4, GO + 0.2); g.applyMatrix4(fr.m); Ir.g.push(g);
      pb(Ir, fr, u - 0.11, u + 0.11, yS - 1.65, yS - 1.0, GO, GO + 0.1, 'ftblr');
    }
  }

  // ---------------------------------------------------------------- court door (north face of the stair bump)
  {
    const S = SC, { fr, frG, uc } = S, u = uc(0), a = u - 0.9, b = u + 0.9;
    pb(Tc, frG, a - 0.26, a, FL, 3.9, 0, 0.1, 'flr'); pb(Tc, frG, b, b + 0.26, FL, 3.9, 0, 0.1, 'flr');
    pb(Tc, frG, a - 0.36, b + 0.36, 3.9, 4.3, 0, 0.15, 'ftblr');
    flat(Bz, frG, rectPts(a, b, FL, 3.2), 0.33);
    for (const s of [-1, 1]) flat(Gl, frG, rectPts(u + s * 0.45 - 0.24, u + s * 0.45 + 0.24, 1.9, 3.0), 0.315);
    flat(Gl, frG, rectPts(a, b, 3.2, 3.9), 0.33);
    const zL = GO + 0.6, T = 0.34, R = (FL + 0.03) / 6, s0 = a - 0.5, s1 = b + 0.5;
    pb(Tg, fr, s0, s1, 0, FL + 0.03, GO - 0.36, zL, 'ftlr');
    for (let i = 1; i <= 5; i++) pb(Tg, fr, s0, s1, 0, FL + 0.03 - i * R, zL + (i - 1) * T, zL + i * T, 'ftlr');
    colW(fr, s0, s1, 0, zL + 5 * T, FL + 0.03);
  }

  // ---------------------------------------------------------------- hipped roof of sage-green glazed tile
  // The roof is the upper envelope of hipped (flat-decked) roofs on overlapping rectangles that cover the U; all share
  // one pitch, eave and deck height, so they meet in clean valleys. Hip rolls only where a rectangle corner is a real
  // outside corner of the plan.
  function hipRect(x0, x1, z0, z1) {
    const a0 = x0 - OV, a1 = x1 + OV, b0 = z0 - OV, b1 = z1 + OV;
    const r = Math.min(RD, (a1 - a0) / 2, (b1 - b0) / 2), yT = EAVE + r * PITCH;
    const i0 = a0 + r, i1 = a1 - r, j0 = b0 + r, j1 = b1 - r;
    quad(Rf, [a0, EAVE, b0], [a1, EAVE, b0], [i1, yT, j0], [i0, yT, j0], [0, 1, -1]);
    quad(Rf, [a1, EAVE, b0], [a1, EAVE, b1], [i1, yT, j1], [i1, yT, j0], [1, 1, 0]);
    quad(Rf, [a1, EAVE, b1], [a0, EAVE, b1], [i0, yT, j1], [i1, yT, j1], [0, 1, 1]);
    quad(Rf, [a0, EAVE, b1], [a0, EAVE, b0], [i0, yT, j0], [i0, yT, j1], [-1, 1, 0]);
    if (i1 - i0 > 0.01 && j1 - j0 > 0.01) quad(Rd, [i0, yT, j0], [i1, yT, j0], [i1, yT, j1], [i0, yT, j1], [0, 1, 0]);
    for (const [cx, cz, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x1, z1, 1, 1], [x0, z1, -1, 1]]) {
      if (!RING.some(([vx, vz], i) => isConvex[i] && Math.abs(vx - cx) < 0.05 && Math.abs(vz - cz) < 0.05)) continue;
      beam(Rh, [cx + sx * OV, EAVE + 0.04, cz + sz * OV], [cx + sx * (OV - r), yT + 0.04, cz + sz * (OV - r)], 0.26, 0.16);
    }
    return { r, yT };
  }
  for (const r of [[-31.22, -13.04, -29.65, 29.53], [-31.22, -10.69, -22.61, 29.53], [-31.22, -0.5, -12.6, 29.53], [-31.22, 31.33, -12.05, 29.53],
    [13.71, 31.33, -22.25, 29.53], [15.0, 31.33, -29.45, 29.53], [-31.22, 35.45, 15.3, 29.53], [-32.75, 31.33, 15.13, 29.53]]) hipRect(...r);
  {
    const { r, yT } = hipRect(-0.5, 4.68, -14.82, -6);                             // the court stair bump: a small hipped ridge
    const zEnd = -12.05 - OV + r;                                                   // where the ridge dives under the main slope
    beam(Rh, [2.09, yT + 0.04, -14.82 - OV + r], [2.09, yT + 0.04, zEnd], 0.26, 0.16);
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w220347990');
  kit.collidePoly(fp ? fp.outer : RING.map(([x, z]) => W(x, z)), 19);

  const brick = kit.material({ color: '#985440', kind: 0, top: '#9d5a44', y0: 6, y1: 15 });
  const trim = kit.material({ color: '#f6f5f1', kind: 1, top: '#ffffff', y0: 0.5, y1: 3, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const roof = kit.material({ color: '#ffffff', kind: 6, vertexColors: true, rough: 0.55 });
  const fin = (...Ms) => {
    const out = [];
    for (const M of Ms) {
      if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); M.g.push(g); }
      for (const g of M.g) { if (!g.attributes.normal) g.computeVertexNormals(); kit.tint(g, M.hex); out.push(g); }
    }
    return out;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tc, Ts, Tg, Tw), trim), kit.merge(fin(Gl, Ir, Bz, Bl), glass), kit.merge(fin(Rf, Rh, Rd, Vg), roof));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
