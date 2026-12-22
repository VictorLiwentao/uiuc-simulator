// Digital Computer Laboratory (DCL), on the north side of Springfield Avenue opposite Grainger Library, between the
// Kenney Gym annex lawn (west) and Mathews Avenue (east). A flat-roofed, three-storey block in a light orange-red
// brick with a fine running bond, modelled from a Commons photo of the Mathews entrance and a campus-tour photo
// looking east along the Springfield front:
//  - the Springfield front is a comb: five brick bays project about 8 m, each with a pair of punched windows per
//    floor and a narrow window on each side wall; between them deep slots hold full-height dark glazing with dark
//    spandrel bands, and the westmost slot is closed at ground level by a steel grid screen; the broad east bay
//    carries six windows a floor;
//  - punched windows all round: square-ish single panes in dark frames, set back in brick reveals under a dark
//    projecting head flashing, with a dark sill;
//  - the Mathews entrance sits in a notch of the east front: a tall stair bay of blue-tinted glass in a navy frame
//    with slim silver mullions, rising above the parapet into an arched head and a short glazed barrel vault, glass
//    doors at its foot, and a strip of pale blue-grey metal panels beside it (a dark plaque, a bike rack and a bin
//    at their foot); clipped hedges along the Mathews front;
//  - a plain doorway under a dark flat canopy on the west front where the lawn path arrives; a loading dock with two
//    roll-up doors in the north service court;
//  - a slim light coping on the brick parapet, a concrete base course, and on the roof a metal-clad mechanical
//    penthouse, air handlers, a cooling tower, exhaust fans and a duct run;
//  - a dark monument sign by the Springfield sidewalk reading DIGITAL COMPUTER / LABORATORY (legible in the photo).
// The north and west fronts were not photographed: they repeat the punched-window rhythm.
// Local frame: x east, z south; the OSM outline is turned ~0.6 deg, so the group is rotated.
export const meta = { name: 'Digital Computer Laboratory', osm: ['w138520011'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const PHI = 0.0105, OX = 63.5, OZ = -642, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- colours
  const R = { out: '#aa786a', side: '#a07061', deep: '#916457' };                 // brick: faces, slot side walls, slot backs
  const C = { cope: '#bcb5a9', base: '#b0a99d', roof: '#7a7771', pave: '#b7b2a8', white: '#f4f2ec', dock: '#a39e94', mulch: '#4a3526' };
  const K = { frame: '#2c302e', panel: '#b2bfcd', joint: '#6f7b88', navy: '#34466a', silver: '#c5ccd4', grille: '#2a2c2d',
    unit: '#bfc2c0', unitDk: '#6a6f6e', pent: '#a6aaa8', sign: '#383d43', band: '#22305a', roll: '#c3c5c2', canopy: '#33373a', plaque: '#2b2a26' };
  const G = { win: '#2a3843', blue: '#4a6fa8' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (col) => ({ g: [], t: {}, col });
  const Bk = mk(R.out), Tr = mk(C.cope), Gl = mk(G.win), Mt = mk(K.frame);
  const add = (M, g) => { kit.tint(g, M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const T = M.t[M.col] || (M.t[M.col] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, r0, r1, h, x, y, z, seg = 10) => add(M, kit.cyl(r0, r1, h, x, y, z, seg));
  // a box from p to q with cross-section a x b (b along 'up')
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q), g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return add(M, g);
  }

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the wall face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  function fbx(M, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g);
  }
  const fquad = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  const hquad = (M, fr, u0, u1, y, d0, d1, dir) => quad(M, fr.P(u0, y, d0), fr.P(u1, y, d0), fr.P(u1, y, d1), fr.P(u0, y, d1), [0, dir, 0]);
  const squad = (M, fr, u, y0, y1, d0, d1, s) => quad(M, fr.P(u, y0, d0), fr.P(u, y0, d1), fr.P(u, y1, d1), fr.P(u, y1, d0), [fr.d[0] * s, 0, fr.d[2] * s]);
  // flat polygon in facade space at depth dep
  function flat(M, fr, pts, dep) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([u, y]) => new V2(u, y))));
    g.translate(0, 0, -dep); g.applyMatrix4(fr.m); return add(M, g);
  }
  // brick wall plane with real openings: brick reveals h.D deep, glass at the back
  function wallAt(fr, u0, u1, y0, y1, holes, col = R.out) {
    Bk.col = col;
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); add(Bk, g);
    for (const h of holes) {
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], h.D), fr.P(a[0], a[1], h.D), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.noGlass) { Gl.col = h.glass || G.win; fquad(Gl, fr, h.u0, h.u1, h.y0, h.y1, h.D); }
    }
    Bk.col = R.out; Gl.col = G.win;
  }
  // dark frame on the glass, plus optional mullions (u offsets) and transoms (heights)
  function frames(fr, h, o = {}) {
    const d = h.D - 0.03, t = o.t || 0.09; Mt.col = o.col || K.frame;
    fquad(Mt, fr, h.u0, h.u0 + t, h.y0, h.y1, d); fquad(Mt, fr, h.u1 - t, h.u1, h.y0, h.y1, d);
    fquad(Mt, fr, h.u0 + t, h.u1 - t, h.y0, h.y0 + t, d); fquad(Mt, fr, h.u0 + t, h.u1 - t, h.y1 - t, h.y1, d);
    for (const u of o.mull || []) fbx(Mt, fr, u - 0.04, u + 0.04, h.y0 + t, h.y1 - t, d - 0.06, d);
    for (const y of o.tr || []) fquad(Mt, fr, h.u0 + t, h.u1 - t, y - 0.04, y + 0.04, d - 0.03);
    Mt.col = K.frame;
  }
  // a punched window: opening, frame, dark projecting head flashing and a dark sill
  function dress(fr, h) {
    frames(fr, h);
    const a = h.u0 - 0.1, b = h.u1 + 0.1, y0 = h.y1, y1 = h.y1 + 0.13, p = -0.065;
    fquad(Mt, fr, a, b, y0, y1, p); hquad(Mt, fr, a, b, y0, p, 0, -1); hquad(Mt, fr, a, b, y1, p, 0, 1);
    squad(Mt, fr, a, y0, y1, p, 0, -1); squad(Mt, fr, b, y0, y1, p, 0, 1);
    const s0 = h.y0 - 0.07;
    fquad(Mt, fr, h.u0 - 0.05, h.u1 + 0.05, s0, h.y0, -0.05);
    quad(Mt, fr.P(h.u0 - 0.05, h.y0, -0.05), fr.P(h.u1 + 0.05, h.y0, -0.05), fr.P(h.u1 + 0.05, h.y0 + 0.02, 0), fr.P(h.u0 - 0.05, h.y0 + 0.02, 0), [fr.n[0], 1, fr.n[2]]);
  }

  // ---------------------------------------------------------------- plan and levels (local metres)
  const ZF = 29.58, ZB = 21.88;                         // Springfield: bay fronts, back of the slots
  const TEETH = [[-54.25, -42.82], [-37.57, -26.77], [-21.42, -10.42], [-5.02, 5.73], [11.43, 21.93]];
  const XE = 54.05, XB = 51.4, ZBN = 7.38, ZBS = 16.64; // east front; Mathews entrance bay front and notch sides
  const ZG = 13.2;                                      // glass (north) / metal panels (south) split of the bay front
  const FL = [0, 4.6, 9.2], WS = 1.1, WH = 2.2, WW = 2.5, PITCH = 3.75;   // floors, sill above floor, window size
  const RF = 13.75, TOP = 14.3, CT = 14.44;             // roof membrane, parapet top, coping top
  const WD = 0.22;                                      // window reveal depth

  // building outline, each edge running left to right as seen from outside, tagged with its facade type
  const OUT = [];
  const v = (x, z, t) => OUT.push([x, z, t]);
  TEETH.forEach(([x0, x1], k) => {
    v(x0, ZF, 'front');
    v(x1, ZF, 'sideE'); v(x1, ZB, 'back'); v(k < 4 ? TEETH[k + 1][0] : 27.53, ZB, 'sideW');
  });
  v(27.53, ZF, 'T6'); v(XE, ZF, 'E1'); v(XE, ZBS, 'ret'); v(XB, ZBS, 'bay'); v(XB, ZBN, 'ret'); v(XE, ZBN, 'E2');
  v(XE, -16.93, 'N1'); v(26.09, -16.93, 'CW'); v(26.09, -8.22, 'CB'); v(7.68, -8.22, 'CE'); v(7.68, -25.52, 'NM');
  v(-38.76, -25.52, 'NR'); v(-38.76, -30.09, 'NW'); v(-54.25, -30.09, 'W');
  const RING = OUT.map(([x, z]) => [x, z]);
  const edge = (i) => {
    const [ax, az, t] = OUT[i], [bx_, bz] = OUT[(i + 1) % OUT.length], L = Math.hypot(bx_ - ax, bz - az);
    const dx = (bx_ - ax) / L, dz = (bz - az) / L;
    return { t, L, fr: frame(ax, az, -dz, dx), i };
  };
  const cols = (L, n, p = PITCH) => Array.from({ length: n }, (_, k) => (L - (n - 1) * p) / 2 + k * p);

  // ---------------------------------------------------------------- facades
  const baseGaps = {};                                  // edge index -> [[u0,u1]] where the base course stops
  function punched(e, n, opt = {}) {
    const holes = [];
    const us = opt.us || cols(e.L, n, opt.p);
    us.forEach((u, k) => FL.forEach((f, fi) => {
      if (opt.skip && opt.skip(k, fi)) return;
      const w = opt.w || WW;
      holes.push({ u0: u - w / 2, u1: u + w / 2, y0: f + WS, y1: f + WS + WH, D: WD });
    }));
    for (const h of opt.extra || []) holes.push(h);
    wallAt(e.fr, 0, e.L, -0.3, TOP, holes, opt.col);
    for (const h of holes) if (!h.custom) dress(e.fr, h);
    return holes;
  }

  for (let i = 0; i < OUT.length; i++) {
    const e = edge(i), fr = e.fr;
    switch (e.t) {
      case 'front': punched(e, 2, { p: 3.9 }); break;
      case 'sideE': punched(e, 1, { us: [1.5], w: 1.0, col: R.side }); break;
      case 'sideW': punched(e, 1, { us: [e.L - 1.5], w: 1.0, col: R.side }); break;
      case 'T6': punched(e, 6); break;
      case 'E1': punched(e, 3); break;
      case 'E2': punched(e, 6); break;
      case 'N1': punched(e, 7); break;
      case 'CW': punched(e, 2); break;
      case 'NM': punched(e, 12); break;
      case 'NR': punched(e, 1, { w: 1.0 }); break;
      case 'NW': punched(e, 4, { p: 3.4 }); break;
      case 'ret': wallAt(fr, 0, e.L, -0.3, TOP, [], R.side); break;
      case 'bay': break;                                // built below
      case 'back': {
        // full-height dark glazing between the projecting bays: dark spandrels at the floors, slim mullions
        const g = { u0: 0.32, u1: e.L - 0.32, y0: 0.5, y1: 13.3, D: 0.34 };
        wallAt(fr, 0, e.L, -0.3, TOP, [g], R.deep);
        Mt.col = K.frame;
        fquad(Mt, fr, g.u0, g.u1, g.y0, g.y0 + 0.12, g.D - 0.04); fquad(Mt, fr, g.u0, g.u1, g.y1 - 0.14, g.y1, g.D - 0.04);
        for (const f of [FL[1], FL[2]]) fquad(Mt, fr, g.u0, g.u1, f - 0.55, f + 0.6, g.D - 0.04);
        const nm = Math.round((g.u1 - g.u0) / 1.3);
        for (let k = 1; k < nm; k++) { const u = g.u0 + (g.u1 - g.u0) * k / nm; fbx(Mt, fr, u - 0.045, u + 0.045, g.y0 + 0.12, g.y1 - 0.14, g.D - 0.12, g.D - 0.04); }
        for (const u of [g.u0, g.u1]) fbx(Mt, fr, u - (u === g.u0 ? 0 : 0.1), u + (u === g.u0 ? 0.1 : 0), g.y0, g.y1, g.D - 0.12, g.D - 0.04);
        for (const f of FL) fquad(Mt, fr, g.u0 + 0.1, g.u1 - 0.1, f + 2.55, f + 2.62, g.D - 0.07);   // vent transom on each floor
        break;
      }
      case 'CB': {
        // north service court: loading dock with two roll-up doors, windows above
        const doors = [5.0, 13.4].map(u => ({ u0: u - 1.8, u1: u + 1.8, y0: 1.25, y1: 4.35, D: 0.18, noGlass: true, custom: true }));
        punched(e, 4, { skip: (k, fi) => fi === 0, extra: doors });
        Mt.col = K.roll;
        for (const h of doors) {
          fquad(Mt, fr, h.u0, h.u1, h.y0, h.y1, h.D);
          Mt.col = K.unitDk; for (let y = h.y0 + 0.4; y < h.y1 - 0.1; y += 0.42) fquad(Mt, fr, h.u0, h.u1, y, y + 0.03, h.D - 0.03);
          Mt.col = K.roll;
        }
        Mt.col = K.frame;
        // dock platform, steps at the west end, bumpers, and a dark canopy
        Tr.col = C.dock; fbx(Tr, fr, 2.2, 16.4, -0.3, 1.2, -3.2, 0);
        for (let s = 0; s < 3; s++) fbx(Tr, fr, 16.4, 16.4 + (3 - s) * 0.4, -0.3, (s + 1) * 0.4, -1.6, 0);
        Mt.col = K.grille; for (const u of [3.4, 6.6, 11.8, 15.0]) fbx(Mt, fr, u - 0.2, u + 0.2, 0.55, 1.05, -3.32, -3.2);
        Mt.col = K.canopy; fbx(Mt, fr, 2.0, 16.6, 4.75, 4.95, -3.6, 0);
        Mt.col = K.frame;
        baseGaps[i] = [[2.2, 17.6]];
        const [p0, p1] = [fr.P(2.2, 0, -3.2), fr.P(17.6, 0, 0)];
        colBox(Math.min(p0[0], p1[0]), Math.max(p0[0], p1[0]), Math.min(p0[2], p1[2]), Math.max(p0[2], p1[2]), 1.2);
        break;
      }
      case 'CE': {
        // service door in place of the first ground-floor window
        const us = cols(e.L, 4), dr = { u0: us[0] - 0.55, u1: us[0] + 0.55, y0: 0, y1: 2.4, D: 0.15, custom: true, glass: '#3b3f42' };
        punched(e, 4, { skip: (k, fi) => k === 0 && fi === 0, extra: [dr] });
        frames(fr, dr, { t: 0.07 });
        baseGaps[i] = [[dr.u0, dr.u1]];
        break;
      }
      case 'W': {
        // west doorway where the lawn path arrives: recessed glass doors under a dark flat canopy
        const us = cols(e.L, 15), uc = (us[10] + us[11]) / 2;
        const dr = { u0: uc - 2.3, u1: uc + 2.3, y0: 0, y1: 3.3, D: 0.9, custom: true };
        punched(e, 15, { skip: (k, fi) => fi === 0 && (k === 10 || k === 11), extra: [dr] });
        frames(fr, dr, { mull: [uc - 1.15, uc, uc + 1.15], tr: [2.55] });
        Mt.col = K.silver; for (const u of [uc - 0.58, uc + 0.58]) fbx(Mt, fr, u - 0.4, u + 0.4, 1.0, 1.05, dr.D - 0.14, dr.D - 0.08);
        Mt.col = K.canopy; fbx(Mt, fr, uc - 3.1, uc + 3.1, 3.55, 3.85, -2.4, 0);
        Mt.col = K.frame;
        Tr.col = C.pave; fbx(Tr, fr, uc - 3.4, uc + 3.4, -0.3, 0.06, -3.4, 0);
        Tr.col = C.pave; fbx(Tr, fr, dr.u0, dr.u1, -0.3, 0.06, 0, dr.D);
        baseGaps[i] = [[dr.u0, dr.u1]];
        break;
      }
    }
  }

  // ---------------------------------------------------------------- base course, coping, parapet, roof
  const ringOut = kit.offset(RING, 0.045), ringIn = kit.offset(RING, -0.32), ringPar = kit.offset(RING, -0.3);
  const n = RING.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, e = edge(i), t = OUT[i][2];
    const A = RING[i], Ao = ringOut[i], Ai = ringIn[i], Ap = ringPar[i], out = e.fr.n;
    let B = RING[j], Bo = ringOut[j], Bi = ringIn[j], Bp = ringPar[j];
    if (t === 'bay') {                                  // the coping stops where the arched glass begins
      B = [XB, ZG]; Bo = [XB + 0.045, ZG]; Bi = [XB - 0.32, ZG]; Bp = [XB - 0.3, ZG];
      Tr.col = C.cope; quad(Tr, [Bo[0], TOP - 0.06, ZG], [Bi[0], TOP - 0.06, ZG], [Bi[0], CT, ZG], [Bo[0], CT, ZG], [0, 0, -1]);
    }
    // concrete base course (0.5 m), 4.5 cm proud, with gaps at doors
    if (t !== 'bay') {
      const segs = []; let u = 0;
      for (const [g0, g1] of (baseGaps[i] || [])) { segs.push([u, g0]); u = g1; }
      segs.push([u, e.L]);
      Tr.col = C.base;
      for (const [s0, s1] of segs) {
        const f0 = s0 / e.L, f1 = s1 / e.L;
        const lerp = (P, Q, f) => [P[0] + (Q[0] - P[0]) * f, P[1] + (Q[1] - P[1]) * f];
        // proud face follows the mitred offset at the corners, square ends at door gaps
        const o0 = s0 === 0 ? Ao : lerp(A, B, f0).map((c, k) => c + [out[0], out[2]][k] * 0.045);
        const o1 = s1 === e.L ? Bo : lerp(A, B, f1).map((c, k) => c + [out[0], out[2]][k] * 0.045);
        const w0 = lerp(A, B, f0), w1 = lerp(A, B, f1);
        quad(Tr, [o0[0], -0.3, o0[1]], [o1[0], -0.3, o1[1]], [o1[0], 0.5, o1[1]], [o0[0], 0.5, o0[1]], out);
        quad(Tr, [w0[0], 0.5, w0[1]], [w1[0], 0.5, w1[1]], [o1[0], 0.5, o1[1]], [o0[0], 0.5, o0[1]], [0, 1, 0]);
        if (s0 > 0) quad(Tr, [w0[0], -0.3, w0[1]], [o0[0], -0.3, o0[1]], [o0[0], 0.5, o0[1]], [w0[0], 0.5, w0[1]], [-e.fr.d[0], 0, -e.fr.d[2]]);
        if (s1 < e.L) quad(Tr, [w1[0], -0.3, w1[1]], [o1[0], -0.3, o1[1]], [o1[0], 0.5, o1[1]], [w1[0], 0.5, w1[1]], e.fr.d);
      }
    }
    // coping: top, outer lip and inner lip; parapet inner face down to the roof
    Tr.col = C.cope;
    quad(Tr, [Ao[0], CT, Ao[1]], [Bo[0], CT, Bo[1]], [Bi[0], CT, Bi[1]], [Ai[0], CT, Ai[1]], [0, 1, 0]);
    quad(Tr, [Ao[0], TOP - 0.06, Ao[1]], [Bo[0], TOP - 0.06, Bo[1]], [Bo[0], CT, Bo[1]], [Ao[0], CT, Ao[1]], out);
    quad(Tr, [Ao[0], TOP - 0.06, Ao[1]], [Bo[0], TOP - 0.06, Bo[1]], [B[0], TOP - 0.06, B[1]], [A[0], TOP - 0.06, A[1]], [0, -1, 0]);
    quad(Tr, [Ai[0], TOP, Ai[1]], [Bi[0], TOP, Bi[1]], [Bi[0], CT, Bi[1]], [Ai[0], CT, Ai[1]], [-out[0], 0, -out[2]]);
    Bk.col = R.deep;
    quad(Bk, [Ap[0], RF - 0.05, Ap[1]], [Bp[0], RF - 0.05, Bp[1]], [Bp[0], TOP, Bp[1]], [Ap[0], TOP, Ap[1]], [-out[0], 0, -out[2]]);
    quad(Bk, [Ap[0], TOP, Ap[1]], [Bp[0], TOP, Bp[1]], [Bi[0], TOP, Bi[1]], [Ai[0], TOP, Ai[1]], [0, 1, 0]);
    Bk.col = R.out;
  }
  // roof membrane
  {
    const g = new THREE.ShapeGeometry(new THREE.Shape(ringPar.map(([x, z]) => new V2(x, -z))));
    g.rotateX(-Math.PI / 2); g.translate(0, RF, 0); Tr.col = C.roof; add(Tr, g);
  }

  // ---------------------------------------------------------------- Mathews entrance: glass stair bay with an arched head
  {
    const fr = frame(XB, ZBS, 1, 0);                  // u = 0 at the south side of the notch, runs north
    const UG0 = ZBS - ZG, UG1 = ZBS - ZBN, UGC = (UG0 + UG1) / 2, HC = (UG1 - UG0) / 2;
    const YS = CT + 0.01, YC = 16.9, RISE = YC - YS, RA = (HC * HC + RISE * RISE) / (2 * RISE), YO = YC - RA;
    const th0 = Math.acos(HC / RA), NA = 14;
    const arc = (r) => Array.from({ length: NA + 1 }, (_, k) => { const a = th0 + (Math.PI - 2 * th0) * k / NA; return [UGC + Math.cos(a) * r, YO + Math.sin(a) * r]; });
    const A0 = arc(RA), arcY = (u) => YO + Math.sqrt(Math.max(0, RA * RA - (u - UGC) ** 2));
    // blue glass, set 10 cm behind the frame face
    Gl.col = G.blue;
    flat(Gl, fr, [[UG0, 0], [UG1, 0], ...A0], 0.1);
    // navy outer frame: jambs and the arched band; silver mullions and transoms
    Mt.col = K.navy;
    fbx(Mt, fr, UG0, UG0 + 0.18, 0, TOP - 0.06, -0.06, 0.1); fbx(Mt, fr, UG1 - 0.18, UG1, 0, TOP - 0.06, -0.06, 0.1);
    fbx(Mt, fr, UG0, UG1, TOP - 0.06, YS, -0.06, 0.34);  // navy spring-line band where the coping stops
    const A1 = arc(RA - 0.3);
    for (let k = 0; k < NA; k++) {
      const a = A0[k], b = A0[k + 1], c = A1[k + 1], d = A1[k];
      quad(Mt, fr.P(a[0], a[1], -0.06), fr.P(b[0], b[1], -0.06), fr.P(c[0], c[1], -0.06), fr.P(d[0], d[1], -0.06), fr.n);
    }
    Mt.col = K.silver;
    const mus = [UG0 + 2 * HC / 3, UG0 + 4 * HC / 3];
    const inY = (u) => YO + Math.sqrt(Math.max(0, (RA - 0.3) ** 2 - (u - UGC) ** 2));
    for (const u of mus) fbx(Mt, fr, u - 0.045, u + 0.045, 2.62, inY(u) - 0.01, -0.05, 0.1);
    for (const y of [4.45, 6.35, 8.25, 10.15, 12.05]) fbx(Mt, fr, UG0 + 0.18, UG1 - 0.18, y - 0.04, y + 0.04, -0.02, 0.1);
    for (let k = 0; k < NA; k++) beamF(fr, [A0[k][0], A0[k][1] - 0.95], [A0[k + 1][0], A0[k + 1][1] - 0.95]);   // curved transom in the head
    function beamF(f, a, b) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = -(b[1] - a[1]) / L * 0.04, ny = (b[0] - a[0]) / L * 0.04;
      quad(Mt, f.P(a[0] - nu, a[1] - ny, -0.02), f.P(b[0] - nu, b[1] - ny, -0.02), f.P(b[0] + nu, b[1] + ny, -0.02), f.P(a[0] + nu, a[1] + ny, -0.02), f.n);
    }
    // doors at the foot, at the south end of the glass, with a transom over them
    Mt.col = K.navy;
    const d0 = UG0 + 0.18, d1 = mus[0] - 0.045, dc = (d0 + d1) / 2;
    fbx(Mt, fr, dc - 0.05, dc + 0.05, 0, 2.5, -0.05, 0.1);
    fbx(Mt, fr, UG0 + 0.18, UG1 - 0.18, 2.5, 2.62, -0.05, 0.1);
    for (const u of mus) fbx(Mt, fr, u - 0.045, u + 0.045, 0, 2.5, -0.05, 0.1);
    Mt.col = K.silver; for (const u of [(d0 + dc) / 2, (dc + d1) / 2]) fbx(Mt, fr, u - 0.32, u + 0.32, 1.0, 1.05, -0.12, -0.05);
    // pale blue-grey metal panels beside the glass, with dark joints; dark plaque near the foot
    for (let y = 0, r = 0; y < TOP - 0.01; y += 0.95, r++) {
      const y1 = Math.min(TOP, y + 0.92);
      Mt.col = K.panel; fquad(Mt, fr, 0, UG0, y, y1, 0);
      if (y1 < TOP) { Mt.col = K.joint; fquad(Mt, fr, 0, UG0, y1, y + 0.95, 0.01); }
    }
    Mt.col = K.navy; fbx(Mt, fr, UG0 - 0.06, UG0, 0, TOP - 0.06, -0.04, 0.1);
    Mt.col = K.plaque; fbx(Mt, fr, 1.4, 1.95, 1.3, 2.0, -0.05, 0);
    // glazed barrel vault over the stair, running back over the roof; navy ribs; metal west end and side curbs
    const XV = 46.4, P3 = (x, [u, y]) => [x, y, ZBS - u];
    Gl.col = G.blue;
    for (let k = 0; k < NA; k++) quad(Gl, P3(XB, A0[k]), P3(XB, A0[k + 1]), P3(XV, A0[k + 1]), P3(XV, A0[k]), [0, 1, 0]);
    Mt.col = K.navy;
    const AO = arc(RA + 0.04);
    for (const [xa, xb] of [[XB - 0.3, XB + 0.01], [XB - 2.05, XB - 1.9], [XV + 1.4, XV + 1.55], [XV, XV + 0.15]])
      for (let k = 0; k < NA; k++) quad(Mt, P3(xb, AO[k]), P3(xb, AO[k + 1]), P3(xa, AO[k + 1]), P3(xa, AO[k]), [0, 1, 0]);
    Mt.col = K.panel;
    for (let k = 0; k < NA; k++) tri(Mt, P3(XV, [UGC, YS]), P3(XV, A0[k]), P3(XV, A0[k + 1]), [-1, 0, 0]);
    quad(Mt, P3(XV, [UG0, RF - 0.05]), P3(XV, [UG1, RF - 0.05]), P3(XV, [UG1, YS]), P3(XV, [UG0, YS]), [-1, 0, 0]);
    for (const [u, s] of [[UG0, 1], [UG1, -1]]) quad(Mt, P3(XV, [u, RF - 0.05]), P3(XB - 0.3, [u, RF - 0.05]), P3(XB - 0.3, [u, YS]), P3(XV, [u, YS]), [0, 0, s]);
    Mt.col = K.frame;
    // paved apron in the notch
    Tr.col = C.pave; bx(Tr, XB, XE + 2.5, -0.3, 0.06, ZBN, ZBS);
    // bike rack and a litter bin at the foot of the metal panels (as in the photo)
    Mt.col = K.unitDk;
    for (const z of [14.6, 15.4]) {
      const ax = XB + 1.0, bx_ = XB + 1.9;
      beam(Mt, [ax, 0.06, z], [ax, 0.85, z], 0.05, 0.05, [1, 0, 0]); beam(Mt, [bx_, 0.06, z], [bx_, 0.85, z], 0.05, 0.05, [1, 0, 0]);
      beam(Mt, [ax - 0.02, 0.85, z], [bx_ + 0.02, 0.85, z], 0.05, 0.05, [0, 1, 0]);
    }
    Tr.col = C.base; bx(Tr, XB + 0.25, XB + 0.85, 0.06, 0.95, 15.9, 16.45);
    colBox(48.02, XB, ZBN, ZBS, CT);
  }

  // ---------------------------------------------------------------- steel grid screen across the westmost slot
  {
    const x0 = TEETH[0][1], x1 = TEETH[1][0], z = ZF - 0.3, H = 3.4;
    Mt.col = K.grille;
    bx(Mt, x0, x0 + 0.1, -0.2, H, z - 0.05, z + 0.05); bx(Mt, x1 - 0.1, x1, -0.2, H, z - 0.05, z + 0.05);
    bx(Mt, x0 + 0.1, x1 - 0.1, H - 0.1, H, z - 0.05, z + 0.05); bx(Mt, x0 + 0.1, x1 - 0.1, 0.05, 0.13, z - 0.04, z + 0.04);
    const nv = 10; for (let k = 1; k < nv; k++) { const x = x0 + (x1 - x0) * k / nv; bx(Mt, x - 0.03, x + 0.03, 0.13, H - 0.1, z - 0.03, z + 0.03); }
    for (let y = 0.55; y < H - 0.2; y += 0.42) bx(Mt, x0 + 0.1, x1 - 0.1, y - 0.025, y + 0.025, z - 0.045, z + 0.045);
    Mt.col = K.frame;
    colBox(x0, x1, z - 0.1, z + 0.1, H);
  }

  // ---------------------------------------------------------------- rooftop plant
  {
    // metal-clad mechanical penthouse with louvre bands
    const [x0, x1, z0, z1, h] = [-30, -11, -15, 0, 17.3];
    Mt.col = K.pent; bx(Mt, x0, x1, RF - 0.05, h, z0, z1);
    Mt.col = K.unitDk; bx(Mt, x0 - 0.08, x1 + 0.08, h, h + 0.12, z0 - 0.08, z1 + 0.08);
    for (const [fr, L] of [[frame(x0, z1, 0, 1), x1 - x0], [frame(x1, z0, 0, -1), x1 - x0], [frame(x1, z1, 1, 0), z1 - z0]]) {
      fquad(Mt, fr, 1.0, L - 1.0, 14.9, 16.6, -0.03);
      Mt.col = K.pent; for (let y = 15.05; y < 16.5; y += 0.26) fquad(Mt, fr, 1.0, L - 1.0, y, y + 0.06, -0.06); Mt.col = K.unitDk;
    }
    Mt.col = K.unit;
    for (const [ax, az, w, d, hh] of [[34, -9, 10, 4, 2.4], [-46, -4, 5, 12, 2.1], [10, 6, 7, 3.2, 1.9], [-2, -20, 6, 3, 1.7]]) {
      bx(Mt, ax - w / 2, ax + w / 2, RF - 0.05, RF + hh, az - d / 2, az + d / 2);
      Mt.col = K.unitDk; bx(Mt, ax - w / 2 + 0.4, ax + w / 2 - 0.4, RF + 0.35, RF + hh - 0.35, az + d / 2, az + d / 2 + 0.04); Mt.col = K.unit;
    }
    // cooling tower with two fan stacks
    Mt.col = K.pent; bx(Mt, 36, 43, RF - 0.05, RF + 3.0, 3, 9);
    Mt.col = K.unitDk; for (const z of [4.6, 7.4]) cyl(Mt, 1.05, 1.15, 0.7, 39.5, RF + 3.0, z, 14);
    // duct run from the air handler and exhaust fans
    Mt.col = K.unit; bx(Mt, 12, 29, RF - 0.05, RF + 0.9, -9.6, -8.4);
    for (const [x, z] of [[-5, -18], [4, -12], [16, -2], [-40, 14], [0, 15], [20, 14], [-20, 12], [44, -12], [-48, -22]]) {
      Mt.col = K.unit; cyl(Mt, 0.42, 0.42, 0.7, x, RF - 0.05, z, 8);
      Mt.col = K.unitDk; cyl(Mt, 0.62, 0.5, 0.3, x, RF + 0.65, z, 8);
    }
    Mt.col = K.unitDk; bx(Mt, -15.5, -14.5, RF - 0.05, RF + 0.55, 9.5, 10.5);
    Mt.col = K.frame;
  }

  // ---------------------------------------------------------------- monument sign by the Springfield sidewalk
  {
    const sx = -24, sz0 = 32.9, sz1 = 35.3, t = 0.15;
    Tr.col = C.base; bx(Tr, sx - 0.32, sx + 0.32, -0.3, 0.35, sz0 - 0.15, sz1 + 0.15);
    Mt.col = K.sign; bx(Mt, sx - t, sx + t, 0.35, 1.35, sz0, sz1);
    Mt.col = K.band; bx(Mt, sx - t, sx + t, 1.35, 1.62, sz0, sz1);
    Mt.col = K.unitDk; bx(Mt, sx - t - 0.02, sx + t + 0.02, 1.62, 1.68, sz0 - 0.02, sz1 + 0.02);
    Tr.col = C.white;
    for (const fr of [frame(sx - t, sz0, -1, 0), frame(sx + t, sz1, 1, 0)]) {
      text(fr, 'DIGITAL COMPUTER', (sz1 - sz0) / 2, 0.98, 0.2, -0.03);
      text(fr, 'LABORATORY', (sz1 - sz0) / 2, 0.62, 0.2, -0.03);
    }
    Mt.col = K.frame;
    colBox(sx - 0.35, sx + 0.35, sz0 - 0.15, sz1 + 0.15, 1.7);
    kit.lamp(sx - 1.5, 1.6, (sz0 + sz1) / 2, 0, 5);   // (its ground light)
  }
  // clipped hedges: along the Mathews front either side of the entrance notch, and behind the sign on Springfield
  // (a mulch strip planted with a row of overlapping dark leafy bushes: kit.shrub, placed in world coordinates)
  function hedge(x0, x1, z0, z1, h = 0.95) {
    Tr.col = C.mulch;
    bx(Tr, x0 - 0.2, x1 + 0.2, -0.3, 0.05, z0 - 0.2, z1 + 0.2);
    const alongZ = z1 - z0 > x1 - x0, L = alongZ ? z1 - z0 : x1 - x0, n = Math.max(2, Math.round(L / 0.68));
    for (let i = 0; i <= n; i++) {
      const t = 0.3 + (L - 0.6) * i / n, j = Math.sin(i * 2.7) * 0.05;
      const [wx, wz] = alongZ ? W((x0 + x1) / 2 + j, z0 + t) : W(x0 + t, (z0 + z1) / 2 + j);
      kit.shrub(wx, 0.04, wz, h - 0.05 + Math.sin(i * 1.9) * 0.05, 1.05, [0.88, 0.96, 0.86]);
    }
    colBox(x0, x1, z0, z1, h);
  }
  hedge(XE + 1.4, XE + 2.4, -14.5, 5.6);
  hedge(XE + 1.4, XE + 2.4, 18.4, 27.8);
  hedge(-27.8, -20.2, ZF + 1.3, ZF + 2.2, 0.85);
  // capitals from a 5-row pixel font, as flat strokes proud of the panel, centred on uc
  function text(fr, str, uc, y0, h, dep) {
    const F = {
      A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['###', '#..', '#..', '#..', '###'],
      D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], G: ['###', '#..', '#.#', '#.#', '###'],
      I: ['###', '.#.', '.#.', '.#.', '###'], L: ['#..', '#..', '#..', '#..', '###'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
      O: ['###', '#.#', '#.#', '#.#', '###'], P: ['##.', '#.#', '##.', '#..', '#..'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
      T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
    };
    const py = h / 5, px = py * 0.85;
    let wpx = -1; for (const ch of str) wpx += (ch === ' ' ? 2 : F[ch][0].length) + 1;
    let u = uc - wpx * px / 2;
    for (const ch of str) {
      if (ch === ' ') { u += 3 * px; continue; }
      const g = F[ch], gw = g[0].length;
      for (let r = 0; r < 5; r++) for (let c = 0; c < gw; c++) {
        if (g[r][c] !== '#') continue;
        let e = c; while (e + 1 < gw && g[r][e + 1] === '#') e++;
        fquad(Tr, fr, u + c * px, u + (e + 1) * px, y0 + h - (r + 1) * py, y0 + h - r * py, dep);
        c = e;
      }
      u += (gw + 1) * px;
    }
  }

  // ---------------------------------------------------------------- collision
  const fp = kit.footprint(meta.osm[0]);
  if (fp) kit.collidePoly(fp.outer, CT);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, rough: 0.85, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.4, vertexColors: true });
  const fin = (M) => {
    for (const [col, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      kit.tint(g, col); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
