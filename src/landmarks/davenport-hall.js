// Davenport Hall (built 1899-1901 as the Agricultural Building; renamed in 1947 for Dean Eugene Davenport), on the
// east side of the Main Quad. Classical Revival in red-brown tapestry brick with buff limestone and terra cotta trim.
// Modelled from photos of the Quad (west) front: a raised limestone basement with banded joints, two brick storeys of
// tall white sash windows with stone sills and pier caps, a buff entablature band between the second and third floors
// whose frieze carries the inscriptions "INDUSTRIAL EDUCATION PREPARES THE WAY FOR A MILLENNIUM OF LABOR" (north of the
// centre) and "THE WEALTH OF ILLINOIS IS IN HER SOIL AND HER STRENGTH LIES IN ITS INTELLIGENT DEVELOPMENT" (south),
// a stone cartouche on the wide middle pier of each range, a third floor under a buff cornice and a low grey slate
// hipped roof with brick chimneys. The centre pavilion is the entrance: a recessed loggia with four giant buff Ionic
// columns over a broad flight of steps (pedimented doors inside), a dentilled entablature, an attic with the
// "COLLEGE OF AGRICULTURE" panel, small eared windows and brick pilasters, a cornice, and a tall brick parapet with
// stone medallions rising above the main roof. The two end pavilions project slightly, with brick corner pilasters
// and small square third-floor windows. The rear ranges (later wings) share the materials with plainer windows.
export const meta = { name: 'Davenport Hall', osm: ['w137490808'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // material buckets: geometries + raw triangles. Trim buckets share one vertex-coloured material, tinted per bucket.
  const mk = () => ({ g: [], t: [] });
  const Bk = mk(), Gl = mk(), Rf = mk();                  // brick, glass + dark iron, slate + flat roofs
  const BkR = mk(), BkD = mk();                           // brick window reveals and the loggia walls (shaded)
  const TB = mk(), TL = mk(), TJ = mk(), TS = mk(), TK = mk(), TC = mk(), TD = mk();
  // TB buff terra cotta / limestone trim, TL grey limestone basement, TJ basement joints, TS white sash paint,
  // TK lettering, TC column limestone, TD trim in shadow (dentil bed)

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const boxXZ = (M, x0, x1, z0, z1, y0, y1) => M.g.push(kit.box(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ext = (M, ring, y0, y1, off = 0) => M.g.push(kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
  }
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal; u runs along the wall.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // flat rectangle in wall space at depth dep behind the face (dep < 0 = in front)
  const rect = (M, fr, u0, u1, y0, y1, dep = 0) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // block in wall space centred on u, from y0 up h, from 'out' in front of the face to 'inn' behind (no back face)
  function blk(M, fr, u, y0, w, h, out, inn = 0) {
    const a = u - w / 2, b = u + w / 2, y1 = y0 + h, o = -out;
    rect(M, fr, a, b, y0, y1, o);
    quad(M, fr.P(a, y1, o), fr.P(b, y1, o), fr.P(b, y1, inn), fr.P(a, y1, inn), [0, 1, 0]);
    quad(M, fr.P(a, y0, o), fr.P(b, y0, o), fr.P(b, y0, inn), fr.P(a, y0, inn), [0, -1, 0]);
    quad(M, fr.P(a, y0, o), fr.P(a, y1, o), fr.P(a, y1, inn), fr.P(a, y0, inn), [-fr.d[0], 0, -fr.d[2]]);
    quad(M, fr.P(b, y0, o), fr.P(b, y1, o), fr.P(b, y1, inn), fr.P(b, y0, inn), fr.d);
  }
  // a box at a building corner (pilaster): (x,z) the corner, (sx,sz) its outward signs, w along each face, p proud
  const cornerBox = (M, x, z, sx, sz, w, p, y0, y1) => boxXZ(M, x + sx * p, x - sx * w, z + sz * p, z - sz * w, y0, y1);

  // ---------------------------------------------------------------- levels (metres above the pad)
  const BT = 2.4, WT0 = 2.15, WT1 = 2.45;                 // brick starts; limestone water table
  const RB = [0.85, 1.6], R1 = [2.75, 5.5], R2 = [7.0, 10.05], R3 = [12.15, 14.5];   // basement + three floors
  const A0 = 10.15, A1 = 10.45, F1 = 11.45, C1 = 12.1;     // inscribed band: architrave, frieze, cornice top
  const L0 = 14.5, L1 = 14.85, K0 = 15.2, EAVE = 15.95;    // lintel course, main cornice, eave
  const PIT = 0.404;                                       // ~22 degree slate roofs
  const DG = 0.22;                                         // glass depth behind the wall face

  // ---------------------------------------------------------------- plan (squared-up OSM outline)
  const XB = 75.6, XR0 = 87.5, XR1 = 102.5;
  const RING = [[XB, -7.7], [XR0, -7.7], [XR0, -43.8], [XR1, -43.8], [XR1, -10.4], [110.8, -10.4], [110.8, -1.5], [115.3, -1.5],
    [115.3, 34.1], [XR1, 34.1], [XR1, 73.7], [XR0, 73.7], [XR0, 39.9], [XB, 39.9], [XB, 53.2], [55.1, 53.2], [55.1, 40.2],
    [57.8, 40.2], [57.8, 24.7], [54.7, 24.7], [54.7, 8.9], [58.3, 8.9], [58.3, -7.3], [55.1, -7.3], [55.1, -20.7], [XB, -20.7]];
  // the main bands run behind the centre pavilion (which has its own bigger entablature and attic)
  const BAND = [...RING.slice(0, 18), [57.8, 8.9], ...RING.slice(21)];
  const EDGES = RING.map((a, i) => {
    const b = RING[(i + 1) % RING.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    return { i, a, b, L, fr: frame(b[0], b[1], dz / L, -dx / L) };
  });

  // ---------------------------------------------------------------- walls, windows
  // Wall face with rectangular openings; each opening gets reveals and glass at depth DG (unless h.open).
  function wall(fr, u0, u1, y0, y1, holes, M = Bk, RM = BkR) {
    if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
    const hs = holes.filter(h => h.y0 > y0 && h.y1 < y1 && h.u - h.w / 2 > u0 && h.u + h.w / 2 < u1);
    if (!hs.length) { rect(M, fr, u0, u1, y0, y1); return; }
    const sh = new THREE.Shape([new THREE.Vector2(u0, y0), new THREE.Vector2(u1, y0), new THREE.Vector2(u1, y1), new THREE.Vector2(u0, y1)]);
    for (const h of hs) {
      const a = h.u - h.w / 2, b = h.u + h.w / 2;
      sh.holes.push(new THREE.Path([new THREE.Vector2(a, h.y0), new THREE.Vector2(b, h.y0), new THREE.Vector2(b, h.y1), new THREE.Vector2(a, h.y1)]));
    }
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); M.g.push(g);
    for (const h of hs) {
      if (h.open) continue;
      const a = h.u - h.w / 2, b = h.u + h.w / 2, R = h.rm || RM;
      quad(R, fr.P(a, h.y0), fr.P(a, h.y1), fr.P(a, h.y1, DG), fr.P(a, h.y0, DG), fr.d);
      quad(R, fr.P(b, h.y0), fr.P(b, h.y1), fr.P(b, h.y1, DG), fr.P(b, h.y0, DG), [-fr.d[0], 0, -fr.d[2]]);
      quad(R, fr.P(a, h.y1), fr.P(b, h.y1), fr.P(b, h.y1, DG), fr.P(a, h.y1, DG), [0, -1, 0]);
      quad(R, fr.P(a, h.y0), fr.P(b, h.y0), fr.P(b, h.y0, DG), fr.P(a, h.y0, DG), [0, 1, 0]);
      rect(Gl, fr, a, b, h.y0, h.y1, DG);
    }
  }
  // white one-over-one sash: meeting rail (+ frame unless simple)
  function sash(fr, h, simple) {
    const dep = DG - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.07, mid = h.y0 + (h.y1 - h.y0) * 0.52;
    if (simple) { rect(TS, fr, a, b, mid - 0.035, mid + 0.035, dep); return; }
    rect(TS, fr, a, a + t, h.y0, h.y1, dep); rect(TS, fr, b - t, b, h.y0, h.y1, dep);
    rect(TS, fr, a + t, b - t, h.y0, h.y0 + 0.08, dep); rect(TS, fr, a + t, b - t, h.y1 - t, h.y1, dep);
    rect(TS, fr, a + t, b - t, mid - 0.035, mid + 0.035, dep);
  }
  function sill2(fr, u, y, w) {
    rect(TB, fr, u - w / 2, u + w / 2, y - 0.1, y, -0.07);
    quad(TB, fr.P(u - w / 2, y, -0.07), fr.P(u + w / 2, y, -0.07), fr.P(u + w / 2, y, 0), fr.P(u - w / 2, y, 0), [0, 1, 0]);
  }
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1 }; holes.push(h);
    sash(fr, h, o.simple);
    if (o.sill !== false) { if (o.simple) sill2(fr, u, y0, w + 0.16); else blk(TB, fr, u, y0 - 0.12, w + 0.2, 0.12, 0.08); }
    if (o.lintel) blk(TB, fr, u, y1, w + 0.3, o.lintel, 0.06);
    return h;
  }
  // basement window in the limestone: stone reveals and a centre bar
  function bwin(fr, holes, u, w = 0.9) {
    const h = { u, w, y0: RB[0], y1: RB[1], rm: TL }; holes.push(h);
    rect(TS, fr, u - 0.03, u + 0.03, h.y0, h.y1, DG - 0.03);
    return h;
  }
  // small square window in a buff frame (eared at the top on the centre pavilion)
  function sqwin(fr, holes, u, y0, w = 0.9, hgt = 0.95, ears = false) {
    const h = { u, w, y0, y1: y0 + hgt }; holes.push(h);
    rect(TS, fr, u - 0.03, u + 0.03, y0, y0 + hgt, DG - 0.03);
    rect(TS, fr, u - w / 2, u - 0.03, y0 + hgt * 0.6 - 0.03, y0 + hgt * 0.6 + 0.03, DG - 0.03);
    rect(TS, fr, u + 0.03, u + w / 2, y0 + hgt * 0.6 - 0.03, y0 + hgt * 0.6 + 0.03, DG - 0.03);
    const b = 0.15, p = 0.05;
    blk(TB, fr, u - w / 2 - b / 2, y0 - b, b, hgt + 2 * b, p);
    blk(TB, fr, u + w / 2 + b / 2, y0 - b, b, hgt + 2 * b, p);
    blk(TB, fr, u, y0 + hgt, w, b, p);
    blk(TB, fr, u, y0 - b, w, b, p);
    if (ears) for (const s of [-1, 1]) blk(TB, fr, u + s * (w / 2 + b + 0.06), y0 + hgt - 0.12, 0.12, 0.27, p);
    return h;
  }
  // stone caps on the narrow brick piers between windows, just under the band / lintel course
  function caps(fr, axes, y1, h) {
    const s = [...axes].sort((p, q) => p.u - q.u);
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i].u + s[i].w / 2, b = s[i + 1].u - s[i + 1].w / 2;
      if (b - a > 0.05 && b - a < 0.9) blk(TB, fr, (a + b) / 2, y1 - h, b - a, h, 0.05);
    }
  }
  // banded rustication: darker joint lines across the basement, broken at the windows
  function joints(fr, u0, u1, holes) {
    for (const y of [0.76, 1.22, 1.68]) {
      const cut = holes.filter(h => h.y0 < y + 0.03 && h.y1 > y - 0.03).map(h => [h.u - h.w / 2 - 0.01, h.u + h.w / 2 + 0.01]).sort((a, b) => a[0] - b[0]);
      let cur = u0;
      for (const [a, b] of cut) { if (a > cur + 0.02) rect(TJ, fr, cur, Math.min(a, u1), y - 0.025, y + 0.025, -0.03); cur = Math.max(cur, b); }
      if (u1 > cur + 0.02) rect(TJ, fr, cur, u1, y - 0.025, y + 0.025, -0.03);
    }
  }
  // a stone cartouche / medallion
  const cart = (fr, u, y, s = 1) => { blk(TB, fr, u, y, 0.62 * s, 0.86 * s, 0.05); blk(TB, fr, u, y + 0.13 * s, 0.36 * s, 0.6 * s, 0.11); };

  // a standard wall: limestone basement, brick to the band, brick third floor; axes = [{u, w, b, r1, r2, r3}]
  function stdWall(e, axes, o = {}) {
    const fr = e.fr, L = e.L, hb = [], hl = [], hu = [], simple = !!o.simple;
    for (const a of axes) {
      if (a.b !== false) bwin(fr, hb, a.u, Math.min(0.9, a.w - 0.25));
      if (a.r1 !== false) win(fr, hl, a.u, R1[0], R1[1], a.w, { lintel: simple ? 0 : 0.28, simple });
      if (a.r2 !== false) win(fr, hl, a.u, R2[0], R2[1], a.w, { simple });
      if (a.r3 === 'sq') sqwin(fr, hu, a.u, 12.85);
      else if (a.r3 !== false) win(fr, hu, a.u, R3[0], R3[1], a.w, { sill: false, simple });
    }
    wall(fr, 0, L, 0, WT0 + 0.05, hb, TL, TL);
    wall(fr, 0, L, BT, A0 + 0.05, hl);
    wall(fr, 0, L, C1 - 0.05, K0 + 0.1, hu);
    if (o.joints) joints(fr, 0, L, hb);
    if (o.caps) {
      caps(fr, axes.filter(a => a.r2 !== false), R2[1], 0.32);
      caps(fr, axes.filter(a => a.r3 !== false && a.r3 !== 'sq'), R3[1], 0.3);
    }
  }

  // ---------------------------------------------------------------- lettering (a small stroke font)
  const FONT = {
    A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.38, 0.78, 0.38]],
    B: [[0, 0, 0, 1], [0, 1, 0.78, 1], [0, 0.5, 0.78, 0.5], [0, 0, 0.85, 0], [0.85, 0.56, 0.85, 0.94], [0.92, 0.06, 0.92, 0.44]],
    C: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0]],
    D: [[0, 0, 0, 1], [0, 1, 0.72, 1], [0, 0, 0.72, 0], [0.96, 0.16, 0.96, 0.84]],
    E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]],
    F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5]],
    G: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0], [1, 0, 1, 0.45], [0.55, 0.45, 1, 0.45]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
    I: [[0.5, 0, 0.5, 1]],
    L: [[0, 0, 0, 1], [0, 0, 1, 0]],
    M: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1]],
    N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]],
    O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]],
    P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.48], [0, 0.48, 1, 0.48]],
    R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0.35, 0.5, 1, 0]],
    S: [[0, 1, 1, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [0, 0, 1, 0]],
    T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]],
    U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]],
    V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]],
    W: [[0, 1, 0.22, 0], [0.22, 0, 0.5, 0.65], [0.5, 0.65, 0.78, 0], [0.78, 0, 1, 1]],
    Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]],
  };
  function stroke(M, fr, ua, ya, ub, yb, t, dep) {
    let du = ub - ua, dy = yb - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
    ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb += dy * t / 2;
    const pu = -dy * t / 2, py = du * t / 2;
    quad(M, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb - py, dep), fr.P(ub + pu, yb + py, dep), fr.n);
  }
  function letters(M, fr, text, u0, u1, yb, hgt, dep, maxPitch) {
    const n = text.length, pitch = Math.min((u1 - u0) / n, maxPitch), lw = Math.min(pitch * 0.7, hgt * 0.66), t = hgt * 0.14;
    let u = (u0 + u1) / 2 - pitch * n / 2;
    for (const ch of text) {
      const s = FONT[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) stroke(M, fr, o + x0 * lw, yb + y0 * hgt, o + x1 * lw, yb + y1 * hgt, t, dep);
      u += pitch;
    }
  }

  // ---------------------------------------------------------------- main bands and cornices (rings round the plan)
  ext(TL, RING, 0, 0.3, 0.05);                       // plinth
  ext(TL, RING, WT0, WT1, 0.12);                     // water table (also the loggia floor)
  ext(TB, BAND, A0, A1, 0.07);                       // architrave
  ext(TB, BAND, A1, F1, 0.04);                       // inscribed frieze
  ext(TB, BAND, F1, 11.65, 0.18); ext(TB, BAND, 11.65, 11.98, 0.4); ext(TB, BAND, 11.98, C1, 0.3);
  ext(TB, BAND, L0, L1, 0.05);                       // lintel course over the third floor
  ext(TB, BAND, K0, 15.4, 0.18); ext(TB, BAND, 15.4, 15.8, 0.55); ext(TB, BAND, 15.8, EAVE, 0.45);

  // ---------------------------------------------------------------- Quad front: the two recessed ranges
  function recessAxes(L) {
    const W = 1.2, NP = 0.45, CP = 1.7, G = 4 * W + 3 * NP, s0 = (L - 2 * G - CP) / 2, ax = [];
    for (let k = 0; k < 4; k++) { ax.push({ u: s0 + W / 2 + k * (W + NP), w: W }); ax.push({ u: s0 + G + CP + W / 2 + k * (W + NP), w: W }); }
    return ax;
  }
  const LET_Y = 10.78, LET_H = 0.34, LET_D = -0.075;
  for (const [ei, t1, t2] of [[21, 'INDUSTRIAL EDUCATION PREPARES', 'THE WAY FOR A MILLENNIUM OF LABOR'],
    [17, 'THE WEALTH OF ILLINOIS IS IN HER SOIL', 'AND HER STRENGTH LIES IN ITS INTELLIGENT DEVELOPMENT']]) {
    const e = EDGES[ei], c = e.L / 2;
    stdWall(e, recessAxes(e.L), { joints: true, caps: true });
    // (the centre pavilion stands 3 m further out: the text keeps clear of that end, or the walk would see it cut off)
    const m0 = ei === 17 ? 2.1 : 0.75, m1 = ei === 21 ? 2.1 : 0.75;
    letters(TK, e.fr, t1, m0, c - 0.3, LET_Y, LET_H, LET_D, 0.2);
    letters(TK, e.fr, t2, c + 0.3, e.L - m1, LET_Y, LET_H, LET_D, 0.2);
    cart(e.fr, c, 9.15);                              // cartouche on the wide middle pier
    for (const u of [0.36, e.L - 0.36]) {             // round bosses where the frieze meets the pavilions
      const g = new THREE.CylinderGeometry(0.22, 0.24, 0.12, 12).rotateX(Math.PI / 2).translate(u, (A1 + F1) / 2, 0.06 + 0.02);
      g.applyMatrix4(e.fr.m); TB.g.push(g);
    }
  }

  // ---------------------------------------------------------------- end pavilions (north-west and south-west)
  const pavWest = (L) => [{ u: 2.45, w: 1.2, r3: 'sq' }, { u: L / 2 - 1.7, w: 1.2 }, { u: L / 2, w: 1.2 }, { u: L / 2 + 1.7, w: 1.2 }, { u: L - 2.45, w: 1.2, r3: 'sq' }];
  const pavSide = (L) => { const ax = []; for (const c of [L / 2 - 6, L / 2, L / 2 + 6]) for (const s of [-1, 1]) ax.push({ u: c + s * 0.85, w: 1.2 }); return ax; };
  for (const ei of [15, 23]) stdWall(EDGES[ei], pavWest(EDGES[ei].L), { joints: true, caps: true });
  for (const ei of [14, 24]) stdWall(EDGES[ei], pavSide(EDGES[ei].L), { joints: true, caps: true });
  for (const ei of [16, 22]) stdWall(EDGES[ei], [], { joints: true });
  // brick corner pilasters with stone caps, below and above the band
  for (const [x, z, sx, sz] of [[55.1, -20.7, -1, -1], [55.1, -7.3, -1, 1], [XB, -20.7, 1, -1], [55.1, 53.2, -1, 1], [55.1, 40.2, -1, -1], [XB, 53.2, 1, 1]]) {
    cornerBox(Bk, x, z, sx, sz, 1.0, 0.07, BT, 9.75);
    cornerBox(TB, x, z, sx, sz, 1.06, 0.12, 9.75, A0);
    cornerBox(Bk, x, z, sx, sz, 1.0, 0.07, C1 - 0.02, K0 + 0.05);
  }

  // ---------------------------------------------------------------- rear ranges and wings: plainer windows
  const rearAxes = (L, sp = 3.4) => { const n = Math.max(0, Math.round((L - 0.8) / sp)), out = []; for (let k = 0; k < n; k++) out.push({ u: (k + 0.5) * L / n, w: 1.15, b: k % 2 === 0 }); return out; };
  for (const ei of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 25]) stdWall(EDGES[ei], rearAxes(EDGES[ei].L), { simple: true });

  // ---------------------------------------------------------------- centre pavilion: loggia, attic, parapet
  {
    const e = EDGES[19], fr = e.fr, L = e.L;          // west face, u runs south from z 8.9
    const XF = 54.7, ZP0 = 8.9, ZP1 = 24.7, XLB = 57.5, XPB = 63.0;
    const LU0 = 3.3, LU1 = 12.5, COLU = [3.9, 6.567, 9.233, 11.9], DOORU = [5.233, 7.9, 10.567];
    const AT0 = 12.4, AT1 = 15.25, PT = 18.9, DECK = 18.45, CX = 55.1;
    // front: end piers with windows, the loggia opening, attic, parapet
    const hb = [], hl = [], ha = [];
    for (const u of [1.95, L - 1.95]) {
      bwin(fr, hb, u, 0.85);
      win(fr, hl, u, R1[0], R1[1], 1.0, { lintel: 0.28 });
      win(fr, hl, u, R2[0], 9.4, 0.95);
      blk(TB, fr, u, 9.48, 1.2, 0.36, 0.06);
      sqwin(fr, ha, u, 13.3, 0.85, 0.95, true);
    }
    hl.push({ u: (LU0 + LU1) / 2, w: LU1 - LU0, y0: BT + 0.03, y1: 10.1, open: true });
    wall(fr, 0, L, 0, WT0 + 0.05, hb, TL, TL);
    joints(fr, 0, LU0, hb); joints(fr, LU1, L, hb);
    wall(fr, 0, L, BT, A0, hl);
    wall(fr, 0, L, AT0 - 0.05, AT1 + 0.05, ha);
    wall(fr, 0, L, 16.0, PT, []);
    // returns
    for (const [ei, uw] of [[18, 2.0], [20, 1.6]]) {
      const r = EDGES[ei], f = r.fr, b2 = [], l2 = [], a2 = [];
      bwin(f, b2, uw, 0.75);
      win(f, l2, uw, R1[0], R1[1], 0.9, { lintel: 0.28 });
      win(f, l2, uw, R2[0], 9.4, 0.9);
      blk(TB, f, uw, 9.48, 1.15, 0.36, 0.06);
      sqwin(f, a2, uw, 13.3, 0.8, 0.9);
      wall(f, 0, r.L, 0, WT0 + 0.05, b2, TL, TL); joints(f, 0, r.L, b2);
      wall(f, 0, r.L, BT, A0, l2);
      wall(f, 0, r.L, AT0 - 0.05, AT1 + 0.05, a2);
    }
    // upper side and back walls where the pavilion rises above the main roof
    const fN = frame(XPB, ZP0, 0, -1), fS = frame(XF, ZP1, 0, 1), fE = frame(XPB, ZP1, 1, 0);
    wall(fN, 0, XPB - XF, AT1 + 0.05, PT, []);
    wall(fS, 0, XPB - XF, AT1 + 0.05, PT, []);
    wall(fE, 0, ZP1 - ZP0, 16.0, PT, []);
    // entablature over the columns: two-fascia architrave, plain frieze, dentils, corona, cyma
    const PR = rr(XF, 58.0, ZP0, ZP1);
    ext(TB, PR, 10.1, 10.4, 0.12); ext(TB, PR, 10.4, 10.7, 0.16); ext(TB, PR, 10.7, 11.55, 0.12);
    ext(TD, PR, 11.55, 11.75, 0.2);
    ext(TB, PR, 11.75, 12.15, 0.6); ext(TB, PR, 12.15, AT0, 0.46);
    const dentils = (f, u0, u1) => {
      const n = Math.floor((u1 - u0) / 0.26);
      for (let i = 0; i < n; i++) {
        const u = u0 + 0.13 + i * 0.26, a = u - 0.07, b = u + 0.07;
        rect(TB, f, a, b, 11.57, 11.75, -0.32);
        quad(TB, f.P(a, 11.57, -0.32), f.P(b, 11.57, -0.32), f.P(b, 11.57, -0.2), f.P(a, 11.57, -0.2), [0, -1, 0]);
      }
    };
    dentils(fr, -0.12, L + 0.12); dentils(EDGES[18].fr, -0.05, EDGES[18].L); dentils(EDGES[20].fr, 0, EDGES[20].L + 0.05);
    // corner pilasters: brick shafts with stone capitals, carried up the attic
    for (const [z, sz] of [[ZP0, -1], [ZP1, 1]]) {
      cornerBox(Bk, XF, z, -1, sz, 0.9, 0.07, BT, 9.5);
      cornerBox(TB, XF, z, -1, sz, 0.97, 0.12, 9.5, 9.64);
      cornerBox(TB, XF, z, -1, sz, 1.02, 0.17, 9.64, 10.1);
      cornerBox(Bk, XF, z, -1, sz, 0.9, 0.07, AT0, 14.95);
      cornerBox(TB, XF, z, -1, sz, 0.98, 0.13, 14.95, AT1);
    }
    // attic: pilaster strips, the inscription panel
    for (const u of [3.3, 12.5]) { blk(Bk, fr, u, AT0, 0.5, 14.95 - AT0, 0.07); blk(TB, fr, u, 14.95, 0.62, AT1 - 14.95, 0.13); }
    {
      const u0 = 3.95, u1 = 11.85, y0 = 12.95, y1 = 14.55, b = 0.15, uc = (u0 + u1) / 2;
      blk(TB, fr, uc, y0, u1 - u0, y1 - y0, 0.04);
      blk(TB, fr, u0 + b / 2, y0, b, y1 - y0, 0.1); blk(TB, fr, u1 - b / 2, y0, b, y1 - y0, 0.1);
      blk(TB, fr, uc, y1 - b, u1 - u0 - 2 * b, b, 0.1); blk(TB, fr, uc, y0, u1 - u0 - 2 * b, b, 0.1);
      letters(TK, fr, 'COLLEGE OF AGRICULTURE', u0 + 0.35, u1 - 0.35, 13.53, 0.44, -0.075, 0.4);
    }
    // attic cornice, parapet with medallions, coping, roof deck
    const PA = rr(XF, XPB, ZP0, ZP1);
    ext(TB, PA, AT1, 15.5, 0.25); ext(TB, PA, 15.5, 15.85, 0.65); ext(TB, PA, 15.85, 16.05, 0.5);
    for (const u of [1.95, 5.9, 9.9, 13.85]) cart(fr, u, 16.95);
    cart(fN, XPB - 56.5, 16.95); cart(fS, 1.55, 16.95);
    TB.g.push(kit.extrude(kit.offset(PA, 0.08), PT, PT + 0.25, [kit.offset(PA, -0.38)]));
    const ix0 = XF + 0.3, ix1 = XPB - 0.3, iz0 = ZP0 + 0.3, iz1 = ZP1 - 0.3;
    quad(Rf, [ix0, DECK, iz0], [ix1, DECK, iz0], [ix1, DECK, iz1], [ix0, DECK, iz1], [0, 1, 0]);
    quad(Bk, [ix0, DECK, iz0], [ix0, PT, iz0], [ix0, PT, iz1], [ix0, DECK, iz1], [1, 0, 0]);
    quad(Bk, [ix1, DECK, iz0], [ix1, PT, iz0], [ix1, PT, iz1], [ix1, DECK, iz1], [-1, 0, 0]);
    quad(Bk, [ix0, DECK, iz0], [ix1, DECK, iz0], [ix1, PT, iz0], [ix0, PT, iz0], [0, 0, 1]);
    quad(Bk, [ix0, DECK, iz1], [ix1, DECK, iz1], [ix1, PT, iz1], [ix0, PT, iz1], [0, 0, -1]);

    // the loggia: brick back wall with three pedimented doors and windows over, brick side walls
    const fb = frame(XLB, ZP0, -1, 0), hB = [];
    for (const u of DOORU) {
      const w = 1.3, y1 = 5.45, d = { u, w, y0: WT1 + 0.02, y1 }; hB.push(d);
      rect(TS, fb, u - w / 2, u + w / 2, 4.5, 4.6, DG - 0.03);                      // transom bar
      rect(TS, fb, u - 0.04, u + 0.04, d.y0, 4.5, DG - 0.03);                       // meeting stiles
      blk(TB, fb, u - w / 2 - 0.1, d.y0, 0.2, y1 - d.y0 + 0.2, 0.06);
      blk(TB, fb, u + w / 2 + 0.1, d.y0, 0.2, y1 - d.y0 + 0.2, 0.06);
      blk(TB, fb, u, y1, w, 0.2, 0.06);
      blk(TB, fb, u, y1 + 0.2, w + 0.85, 0.15, 0.16);                               // cornice
      const pw = (w + 0.75) / 2, yb = y1 + 0.35, pr = 0.55, o = -0.14;
      const a = fb.P(u - pw, yb, o), b = fb.P(u + pw, yb, o), c = fb.P(u, yb + pr, o);
      tri(TB, a, b, c, fb.n);
      quad(TB, fb.P(u - pw, yb, 0), a, c, fb.P(u, yb + pr, 0), [-fb.d[0] * pr, pw, -fb.d[2] * pr]);
      quad(TB, b, fb.P(u + pw, yb, 0), fb.P(u, yb + pr, 0), c, [fb.d[0] * pr, pw, fb.d[2] * pr]);
      win(fb, hB, u, 6.95, 9.3, 1.15);
    }
    wall(fb, LU0, LU1, WT1, 10.1, hB, BkD, BkD);
    wall(frame(XF, ZP0 + LU0, 0, 1), 0, XLB - XF, WT1, 10.1, [], BkD);
    wall(frame(XLB, ZP0 + LU1, 0, -1), 0, XLB - XF, WT1, 10.1, [], BkD);

    // four giant Ionic columns (front faces west, so the volutes show on the north and south sides)
    for (const u of COLU) {
      const z = ZP0 + u;
      TC.g.push(kit.box(1.05, 0.3, 1.05, CX, WT1, z));
      TC.g.push(kit.cyl(0.5, 0.53, 0.22, CX, 2.75, z, 14));
      TC.g.push(kit.cyl(0.36, 0.43, 6.5, CX, 2.97, z, 16, true));
      TC.g.push(kit.cyl(0.47, 0.37, 0.2, CX, 9.47, z, 14));
      TC.g.push(kit.box(0.8, 0.26, 0.98, CX, 9.62, z));
      for (const s of [-1, 1]) TC.g.push(new THREE.CylinderGeometry(0.19, 0.19, 0.84, 10).rotateZ(Math.PI / 2).translate(CX, 9.75, z + s * 0.47));
      TC.g.push(kit.box(1.0, 0.12, 1.0, CX, 9.98, z));
      kit.collideCircle(CX, z, 0.48, 10.1);
    }

    // broad flight of steps up to the loggia, between stone cheek walls with pedestals, iron handrails
    const SU0 = 3.85, SU1 = 11.95, XS = 54.58, RISE = 0.175, RUN = 0.31;
    for (let i = 1; i <= 13; i++) {
      const x0 = XS - (14 - i) * RUN;
      boxXZ(TL, x0, XS, ZP0 + SU0, ZP0 + SU1, 0, i * RISE);
      kit.collideBox((x0 + XF) / 2, ZP0 + (SU0 + SU1) / 2, XF - x0, SU1 - SU0, 0, i * RISE);
    }
    kit.collideBox((XF + XLB) / 2, ZP0 + (LU0 + LU1) / 2, XLB - XF + 0.1, LU1 - LU0, 0, WT1);
    for (const [ua, ub] of [[LU0, SU0], [SU1, LU1]]) {
      const za = ZP0 + ua, zb = ZP0 + ub, xa = 51.0, xb = XS, ha = 1.05, hb2 = 2.75;
      quad(TL, [xa, ha, za], [xb, hb2, za], [xb, hb2, zb], [xa, ha, zb], [-(hb2 - ha), xb - xa, 0]);
      quad(TL, [xa, 0, za], [xb, 0, za], [xb, hb2, za], [xa, ha, za], [0, 0, -1]);
      quad(TL, [xa, 0, zb], [xb, 0, zb], [xb, hb2, zb], [xa, ha, zb], [0, 0, 1]);
      boxXZ(TL, 50.2, xa + 0.05, za - 0.08, zb + 0.08, 0, 1.25);
      boxXZ(TB, 50.12, xa + 0.13, za - 0.16, zb + 0.16, 1.25, 1.4);
      kit.collideBox((50.2 + XF) / 2, (za + zb) / 2, XF - 50.2, zb - za + 0.16, 0, 2.75);
    }
    for (const u of [SU0 + 0.15, (SU0 + SU1) / 2, SU1 - 0.15]) {
      const z = ZP0 + u, p0 = [50.95, 0.35 + 0.9, z], p1 = [54.35, 2.275 + 0.9, z];
      beam(Gl, p0, p1, 0.05, 0.05);
      for (const t of [0, 0.5, 1]) {
        const x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t;
        const step = Math.min(13, Math.max(1, Math.floor((x - (XS - 13 * RUN)) / RUN) + 1));
        Gl.g.push(kit.box(0.045, y - step * RISE, 0.045, x, step * RISE, z));
      }
    }
  }

  // ---------------------------------------------------------------- roofs
  function hip(x0, x1, z0, z1, yb, pitch) {
    const hs = Math.min(x1 - x0, z1 - z0) / 2, yr = yb + hs * pitch, xc = (x0 + x1) / 2;
    const A = [x0, yb, z0], B = [x1, yb, z0], C = [x1, yb, z1], D = [x0, yb, z1], R0 = [xc, yr, z0 + hs], R1x = [xc, yr, z1 - hs];
    quad(Rf, A, D, R1x, R0, [-1, 2, 0]); quad(Rf, B, R0, R1x, C, [1, 2, 0]);
    tri(Rf, A, R0, B, [0, 2, -1]); tri(Rf, D, C, R1x, [0, 2, 1]);
    // lead-capped ridge and hips
    const lift = (p) => [p[0], p[1] + 0.04, p[2]];
    beam(Rf, lift(R0), lift(R1x), 0.28, 0.12);
    for (const [p, r] of [[A, R0], [B, R0], [C, R1x], [D, R1x]]) beam(Rf, lift(p), lift(r), 0.24, 0.1);
  }
  hip(57.8, XB + 0.45, -20.7 - 0.45, 53.2 + 0.45, EAVE, PIT);              // front range
  hip(XR0 - 0.45, XR1 + 0.45, -43.8 - 0.45, 73.7 + 0.45, EAVE, PIT);       // rear range
  // flat roof over the connecting block, the east wing and the pavilion fronts (the slopes rise through it)
  {
    const r = kit.offset(RING, -0.3);
    const g = new THREE.ShapeGeometry(new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z))));
    g.rotateX(-Math.PI / 2); g.translate(0, EAVE + 0.05, 0); Rf.g.push(g);
  }
  // brick chimneys with stone caps
  for (const [x, z] of [[64.6, -1.5], [64.6, 35.0], [95.0, -28.0], [95.0, 57.0]]) {
    Bk.g.push(kit.box(1.7, 4.2, 0.95, x, 17.4, z));
    TB.g.push(kit.box(1.95, 0.2, 1.2, x, 21.6, z));
  }
  // iron downpipes in the corners beside the pavilions
  for (const [x, z] of [[58.18, 8.78], [57.68, 24.82], [58.18, -7.18], [57.68, 40.08]]) Gl.g.push(kit.cyl(0.07, 0.07, 15.0, x, 0.3, z, 6, true));

  // ---------------------------------------------------------------- collision: the footprint with the loggia carved out
  const COLL = [...RING.slice(0, 20), [54.7, 21.4], [57.5, 21.4], [57.5, 12.2], [54.7, 12.2], ...RING.slice(20)];
  kit.collidePoly(COLL, 19);

  // ---------------------------------------------------------------- materials and meshes
  const fin = (M) => {
    if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); g.computeVertexNormals(); M.g.push(g); }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const tinted = (M, hex) => fin(M).map(g => kit.tint(g, hex));
  const brick = kit.material({ color: '#7f4f42', kind: 0, top: '#784a3d', y0: 2, y1: 19, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#50575d', kind: 6, top: '#5c646a', y0: 16, y1: 20 });
  const trimGeos = [
    ...tinted(TB, '#c4a67c'), ...tinted(TL, '#bab4a4'), ...tinted(TJ, '#8e8676'), ...tinted(TS, '#e8e3d7'),
    ...tinted(TK, '#5b4d3b'), ...tinted(TC, '#cbb48c'), ...tinted(TD, '#94805e'),
  ];
  const group = new THREE.Group();
  const brickGeos = [...fin(Bk), ...tinted(BkR, '#d0d0d0'), ...tinted(BkD, '#b8b8b8')];
  group.add(kit.merge(brickGeos, brick), kit.merge(trimGeos, trim), kit.merge(fin(Gl), glass), kit.merge(fin(Rf), slate));
  return { object: group };
}
