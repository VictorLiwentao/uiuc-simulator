// William Albert Noyes Laboratory of Chemistry, University of Illinois (1902; National Historic Chemical Landmark).
// Romanesque Revival in dark red brick on a rough-faced limestone base, under grey slate hipped roofs.
// Modelled from photos taken on the Main Quad:
//  - the long west (Quad) front: raised basement and three floors of white sash windows on continuous limestone sill
//    courses, a projecting brick belt, a brick frieze and corbel steps under a deep dark eave; end pavilions that
//    project and rise a little under their own hipped roofs; recessed ranges of four windows between them;
//  - the taller central pavilion: a rock-faced limestone ground storey with the great round entrance arch (rough
//    voussoirs between a smooth roll and hood, imposts, a deep vestibule with wooden doors and a glazed fanlight) up a
//    flight of steps between stone cheeks with iron rails; cylindrical limestone shafts on corbels flanking the arch
//    and rising past the smooth name panel WILLIAM ALBERT NOYES / LABORATORY OF CHEMISTRY under its cornice; a triple
//    arcade of arched windows with rough voussoirs on squat columns either side; groups of three round-arched windows
//    with brick hoods on the two floors above; a corbel-table cornice and a broad hipped roof above the wing roofs;
//  - two white urns on square pedestals flanking the entrance walk.
// Behind the front the block is a ring of wings round a roofed court (hip roofs outside, a flat roof inside), with
// the two light-well notches of the OSM outline on the east side, brick chimneys and two lab exhaust stacks.
export const meta = { name: 'Noyes Laboratory', osm: ['w137490830'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  let seed = 1902;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- palette and material buckets
  const LIME = '#b7b2a6', SMOOTH = '#c9c5bb', JOINT = '#857f75', WHITE = '#ece9e2', FASCIA = '#584b44';
  const WOOD = '#3e2b21', METAL = '#8f9296', URN = '#e9e6df', BASE = '#bdb4a2';
  const SLATE = '#6a6f75', CAP = '#7f8387', TAR = '#505255';
  const mk = (hex) => ({ g: [], t: [], c: [], cur: lin(hex), gt: null, def: lin(hex) });
  const Bk = mk('#ffffff'), St = mk(LIME), Gl = mk('#ffffff'), Rf = mk(SLATE);   // brick, limestone+paint, glass+iron, slate
  function paint(M, col, fn) { const o = M.cur, og = M.gt; M.cur = M.gt = typeof col === 'string' ? lin(col) : col; fn(); M.cur = o; M.gt = og; }
  const put = (M, g) => { if (M.gt) g.userData.tint = M.gt; M.g.push(g); return g; };
  const LIMEc = lin(LIME), WARM = lin('#cbc0a6'), COOL = lin('#adadab');
  const stoneT = () => { const k = 0.8 + rnd() * 0.25, m = rnd() * 0.7, b = rnd() < 0.5 ? WARM : COOL; return LIMEc.map((v, i) => (v * (1 - m) + b[i] * m) * k); };

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const n = crs(sub(b, a), sub(c, a));
    if (dot(n, n) < 1e-12) return;
    if (hint && dot(n, hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
    const k = M.cur; M.c.push(k[0], k[1], k[2], k[0], k[1], k[2], k[0], k[1], k[2]);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => put(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, rTop, rBot, h, x, y, z, seg = 12, open = false) => put(M, kit.cyl(rTop, rBot, h, x, y, z, seg, open));
  const lathe = (M, pts, x, z, seg) => put(M, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).translate(x, 0, z));
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), g = new THREE.BoxGeometry(a, b, P.distanceTo(Q));
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return put(M, g);
  }
  const cap = (p, q) => paint(Rf, CAP, () => beam(Rf, p, q, 0.26, 0.11));

  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal; u runs along the wall,
  // dep is depth behind the face (negative = in front of it).
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in wall space: centred on u, from y0 up h, from zIn behind the face to zOut in front
  // (five faces: the back one is always against the wall)
  function fbox(M, fr, u, y0, w, h, zOut, zIn = 0) {
    const a = u - w / 2, b = u + w / 2, y1 = y0 + h, f = -zOut, k = zIn, P = fr.P, nd = fr.d.map(v => -v);
    quad(M, P(a, y0, f), P(b, y0, f), P(b, y1, f), P(a, y1, f), fr.n);
    quad(M, P(a, y1, f), P(b, y1, f), P(b, y1, k), P(a, y1, k), [0, 1, 0]);
    quad(M, P(a, y0, f), P(b, y0, f), P(b, y0, k), P(a, y0, k), [0, -1, 0]);
    quad(M, P(a, y0, f), P(a, y1, f), P(a, y1, k), P(a, y0, k), nd);
    quad(M, P(b, y0, f), P(b, y1, f), P(b, y1, k), P(b, y0, k), fr.d);
  }
  const fb = (M, fr, u0, u1, y0, y1, out, inn = 0) => fbox(M, fr, (u0 + u1) / 2, y0, Math.abs(u1 - u0), y1 - y0, out, inn);
  const fq = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, n = h.n || 8, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); return put(M, g); }
  // Wall face (outline = [u0,u1,y0,y1] or a polygon) with real openings: reveals to depth D, dark glass at the back.
  function wall(fr, outline, holes, D = 0.24, M = Bk, dep0 = 0) {
    const pts = typeof outline[0] === 'number' ? [[outline[0], outline[2]], [outline[1], outline[2]], [outline[1], outline[3]], [outline[0], outline[3]]] : outline;
    const sh = shapeOf(pts);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep0); g.applyMatrix4(fr.m); put(M, g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, Dh = h.D ?? D, RM = h.revealM || M;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      const go = () => { for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(RM, fr.P(a[0], a[1], dep0), fr.P(b[0], b[1], dep0), fr.P(b[0], b[1], Dh), fr.P(a[0], a[1], Dh), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      } };
      if (h.tint) paint(RM, h.tint, go); else go();
      flat(Gl, fr, p, Dh);
    }
  }
  // flat half-annulus at depth dep, with optional outer/inner edge faces running eo/ei back toward the wall
  function band(M, fr, u, ys, r0, r1, dep, n = 8, eo = 0, ei = 0) {
    const A = (r, t, d) => fr.P(u + Math.cos(t) * r, ys + Math.sin(t) * r, d);
    for (let i = 0; i < n; i++) {
      const t0 = i / n * Math.PI, t1 = (i + 1) / n * Math.PI, tm = (t0 + t1) / 2;
      const rad = [fr.d[0] * Math.cos(tm), Math.sin(tm), fr.d[2] * Math.cos(tm)];
      quad(M, A(r0, t0, dep), A(r1, t0, dep), A(r1, t1, dep), A(r0, t1, dep), fr.n);
      if (eo) quad(M, A(r1, t0, dep), A(r1, t1, dep), A(r1, t1, dep + eo), A(r1, t0, dep + eo), rad);
      if (ei) quad(M, A(r0, t0, dep), A(r0, t1, dep), A(r0, t1, dep + ei), A(r0, t0, dep + ei), rad.map(v => -v));
    }
    const e = Math.max(eo, ei);
    if (e) for (const t of [0, Math.PI]) quad(M, A(r0, t, dep), A(r1, t, dep), A(r1, t, dep + e), A(r0, t, dep + e), [0, -1, 0]);
  }
  // white-painted sash in an opening (frame, meeting rail; arched heads get a curved frame and a transom)
  function sash(fr, h, D = 0.24) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.07;
    paint(St, WHITE, () => {
      const q = (u0, u1, y0, y1) => fq(St, fr, u0, u1, y0, y1, dep);
      if (h.y1 - h.y0 < 1.0) { q(a, b, h.y0, h.y0 + t); q(h.u - 0.03, h.u + 0.03, h.y0 + t, h.y1); return; }
      q(a, a + t, h.y0, h.y1); q(b - t, b, h.y0, h.y1); q(a + t, b - t, h.y0, h.y0 + t);
      if (h.arch) { q(a + t, b - t, h.y1 - 0.04, h.y1 + 0.04); band(St, fr, h.u, h.y1, h.w / 2 - t, h.w / 2, dep, 6); }
      else q(a + t, b - t, h.y1 - t, h.y1);
      const m = (h.y0 + h.y1) / 2; q(a + t, b - t, m - 0.035, m + 0.035);
    });
  }
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1 }; holes.push(h); sash(fr, h);
    if (o.sill) fbox(St, fr, u, y0 - 0.12, w + 0.24, 0.12, 0.09);
    if (o.lintel) fbox(Bk, fr, u, y1, w + 0.24, 0.26, 0.035);           // flat brick arch
  }
  function awin(fr, holes, u, y0, ys, w, o = {}) {
    const h = { u, w, y0, y1: ys, arch: true, revealM: o.revealM }; holes.push(h); sash(fr, h);
    if (o.hood) band(Bk, fr, u, ys, w / 2, w / 2 + 0.17, -0.05, 6, 0.05);
  }
  // inset a convex polygon (counter-clockwise in u,y) by b
  function inset(pts, b) {
    const n = pts.length, L = [], out = [];
    for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n], ex = c[0] - a[0], ey = c[1] - a[1], l = Math.hypot(ex, ey) || 1; L.push([a[0] - ey / l * b, a[1] + ex / l * b, ex, ey]); }
    for (let i = 0; i < n; i++) {
      const A = L[(i + n - 1) % n], B = L[i], det = -A[2] * B[3] + A[3] * B[2];
      if (Math.abs(det) < 1e-9) { out.push([B[0], B[1]]); continue; }
      const rx = B[0] - A[0], ry = B[1] - A[1], s = (-rx * B[3] + ry * B[2]) / det;
      out.push([A[0] + A[2] * s, A[1] + A[3] * s]);
    }
    return out;
  }
  // a rough-faced limestone block on a convex quad (u,y; counter-clockwise from outside): bevelled from its back at
  // depth `base` out to a pitched face p further out, individually tinted
  function rock(fr, pts, base, p, col, pillow = false) {
    let cu = 0, cy = 0, mn = 1e9; const n = pts.length;
    for (let i = 0; i < n; i++) { cu += pts[i][0] / n; cy += pts[i][1] / n; const c = pts[(i + 1) % n]; mn = Math.min(mn, Math.hypot(c[0] - pts[i][0], c[1] - pts[i][1])); }
    const inn = inset(pts, Math.min(0.045, mn * 0.22));
    paint(St, col, () => {
      const O = pts.map(([u, y]) => fr.P(u, y, base)), I = inn.map(([u, y]) => fr.P(u, y, base - p)), C = fr.P(cu, cy, base - p - 0.02);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, mu = (pts[i][0] + pts[j][0]) / 2 - cu, my = (pts[i][1] + pts[j][1]) / 2 - cy;
        quad(St, O[i], O[j], I[j], I[i], [fr.n[0] + fr.d[0] * mu * 3, my * 3, fr.n[2] + fr.d[2] * mu * 3]);
        if (pillow) tri(St, I[i], I[j], C, fr.n);
      }
      if (!pillow) for (let i = 1; i + 1 < n; i++) tri(St, I[0], I[i], I[i + 1], fr.n);
    });
  }
  // coursed rock-faced ashlar (alternating tall and short courses) over u0..u1, ylo..yhi.
  // cut(ya, yb) may return [la, lb, ra, rb]: the left run ends at la (bottom) / lb (top), the right run starts at ra / rb.
  const COURSES = []; { let y = 0, k = 0; while (y < 6.4) { const h = k % 2 ? 0.3 : 0.44; COURSES.push([y, y + h]); y += h; k++; } }
  function row(fr, aA, aB, bA, bB, ya, yb, base) {
    const lo = Math.max(aA, aB), hi = Math.min(bA, bB);
    if (hi - lo < 0.12) return;
    const xs = [null]; let u = lo + 0.3 + rnd() * 0.65;
    while (u < hi - 0.35) { xs.push(u); u += 0.65 + rnd() * 0.8; }
    xs.push(null);
    for (let i = 0; i + 1 < xs.length; i++) {
      const l = xs[i], r = xs[i + 1];
      rock(fr, [[l ?? aA, ya], [r ?? bA, ya], [r ?? bB, yb], [l ?? aB, yb]], base, 0.05 + rnd() * 0.045, stoneT());
    }
  }
  function rust(fr, u0, u1, ylo, yhi, base, cut) {
    for (const [c0, c1] of COURSES) {
      const ya = Math.max(c0, ylo), yb = Math.min(c1, yhi); if (yb - ya < 0.05) continue;
      const c = cut ? cut(ya, yb) : null;
      if (!c) { row(fr, u0, u0, u1, u1, ya, yb, base); continue; }
      row(fr, u0, u0, c[0], c[1], ya, yb, base); row(fr, c[2], c[3], u1, u1, ya, yb, base);
    }
  }
  // crude stroke font for the name panel
  const LW = 0.18, LH = 0.28, LS = 0.034;
  const SEG = { L: [0, 0, 0, 1], R: [1, 0, 1, 1], T: [0, 1, 1, 1], M: [0, .5, 1, .5], B: [0, 0, 1, 0], C: [.5, 0, .5, 1], Ru: [1, .5, 1, 1],
    Rl: [1, 0, 1, .5], Lu: [0, .5, 0, 1], Dl: [0, .5, 1, 0], Dn: [0, 1, 1, 0], Ml: [0, 1, .5, .5], Mr: [.5, .5, 1, 1], Wl: [0, 0, .5, .5],
    Wr: [.5, .5, 1, 0], Cl: [.5, 0, .5, .5] };
  const FONT = { A: 'L R T M', B: 'L T B M Ru Rl', C: 'L T B', E: 'L T M B', F: 'L T M', H: 'L R M', I: 'C', L: 'L B', M: 'L R Ml Mr',
    N: 'L R Dn', O: 'L R T B', R: 'L T M Ru Dl', S: 'T M B Lu Rl', T: 'T C', W: 'L R Wl Wr', Y: 'Ml Mr Cl' };
  function glyph(fr, ch, u0, y0, dep) {
    for (const k of (FONT[ch] || '').split(' ').filter(Boolean)) {
      const [a, b, c, d] = SEG[k], p = [u0 + a * LW, y0 + b * LH], q = [u0 + c * LW, y0 + d * LH];
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = -dy / l * LS / 2, ny = dx / l * LS / 2, ex = dx / l * LS / 2, ey = dy / l * LS / 2;
      quad(St, fr.P(p[0] - ex + nx, p[1] - ey + ny, dep), fr.P(p[0] - ex - nx, p[1] - ey - ny, dep), fr.P(q[0] + ex - nx, q[1] + ey - ny, dep), fr.P(q[0] + ex + nx, q[1] + ey + ny, dep), fr.n);
    }
  }
  const spread = (L, n, m) => { const p = (L - 2 * m) / (n - 1), o = []; for (let i = 0; i < n; i++) o.push(m + i * p); return o; };

  // ---------------------------------------------------------------- plan and levels (local metres; axis-aligned)
  const XW = 63.75, XR = 65.35, XNW = 62.9, XSW = 63.15, XE = 125.5, ZN = -155.2, ZS = -84.85;  // fronts, east, north, south
  const PZ0 = -131.5, PZ1 = -109.7, PL = PZ1 - PZ0, PZC = (PZ0 + PZ1) / 2;                  // central pavilion
  const NZ0 = -155.5, NZ1 = -141.6, NX1 = XNW + (NZ1 - NZ0);                                // NW end pavilion
  const SZ0 = -99.0, SZ1 = -84.55, SX1 = XSW + (SZ1 - SZ0);                                 // SW end pavilion
  const OUT = [[XNW, NZ0], [XNW, NZ1], [XR, NZ1], [XR, PZ0], [XW, PZ0], [XW, PZ1], [XR, PZ1], [XR, SZ0], [XSW, SZ0], [XSW, SZ1],
    [SX1, SZ1], [SX1, ZS], [XE, ZS], [XE, -100.3], [121.4, -100.3], [121.4, -111.0], [XE, -111.0], [XE, -131.9], [120.8, -131.9],
    [120.8, -139.2], [XE, -139.2], [XE, ZN], [NX1, ZN], [NX1, NZ0]];
  const BC = 0.55;                                       // limestone base course
  const RB = [0.8, 1.4], R1 = [2.5, 4.8], R2 = [7.25, 9.5], R3 = [11.6, 13.8];   // basement and floor window rows
  const EAVE = 15.6, WTOP = 15.25, EPE = 15.95, EPTOP = 15.55, PEAVE = 17.8, PTOP = 17.45;
  const PIT = Math.tan(26 * Math.PI / 180), PPIT = Math.tan(24 * Math.PI / 180), OV = 0.9, POV = 1.0;
  const FL = 1.35, AR0 = 2.75, AYS = 2.66, RV0 = 2.86, RV1 = 3.32, RH = 3.45, AYA = 4.86;   // entrance arch, arcade springing
  const O = [XR - OV, XE + OV, ZN - OV, ZS + OV], RI = 8.05, YR = EAVE + RI * PIT;          // main roof ring: eave, ridge
  const yE = (x) => EAVE + (O[1] - x) * PIT;                                                // east roof slope height

  // ---------------------------------------------------------------- plain brick ranges
  // Windows in four rows, limestone sill courses, brick belt (front only), frieze band and corbel steps under the eave.
  // e0/e1 (course ends): 1 = run on past a convex corner, 0 = stop at it, -1 = stop short (concave corner);
  // c0/c1 the same for the corbel steps (which differ between wings and pavilions).
  function range(fr, L, us, o = {}) {
    const top = o.top ?? WTOP, w = o.w ?? 1.4, holes = [], front = !!o.front;
    for (const u of us) {
      win(fr, holes, u, RB[0], RB[1], w);
      win(fr, holes, u, R1[0], R1[1], w, { lintel: front });
      win(fr, holes, u, R2[0], R2[1], w, { lintel: front });
      win(fr, holes, u, R3[0], R3[1], w, { sill: true, lintel: front });
    }
    wall(fr, o.outline || [0, L, BC - 0.05, top], holes);
    const e0 = o.e0 ?? 0, e1 = o.e1 ?? 0, c0 = o.c0 ?? e0, c1 = o.c1 ?? e1;
    const run = (M, y0, y1, p, a0 = e0, a1 = e1) => fb(M, fr, a0 > 0 ? -p : a0 < 0 ? p : 0, a1 > 0 ? L + p : a1 < 0 ? L - p : L, y0, y1, p);
    run(St, 2.32, 2.5, 0.07); run(St, 7.07, 7.25, 0.07);
    if (front) run(Bk, 6.45, 7.07, 0.035);
    run(Bk, 14.45, 14.6, 0.05);
    if (o.corbel !== false) { run(Bk, top - 0.3, top - 0.15, 0.08, c0, c1); run(Bk, top - 0.15, top, 0.15, c0, c1); }
  }
  const F = frame;
  // west (Quad) front: NW end pavilion, recessed range, [central pavilion below], recessed range, SW end pavilion
  range(F(XNW, NZ0, -1, 0), NZ1 - NZ0, [3.35, 6.95, 10.55], { top: EPTOP, front: true, e1: 1 });
  range(F(XNW, NZ1, 0, 1), XR - XNW, [], { top: EPTOP, front: true });
  range(F(XR, NZ1, -1, 0), PZ0 - NZ1, spread(PZ0 - NZ1, 4, 1.45), { front: true, w: 1.3, e0: -1, c0: 0 });
  range(F(XR, PZ1, -1, 0), SZ0 - PZ1, spread(SZ0 - PZ1, 4, 1.6), { front: true, w: 1.3, e0: -1, c0: 0 });
  range(F(XR, SZ0, 0, -1), XR - XSW, [], { top: EPTOP, front: true, e0: -1, c0: 0, e1: 1 });
  range(F(XSW, SZ0, -1, 0), SZ1 - SZ0, [3.625, 7.225, 10.825], { top: EPTOP, front: true, e1: 1 });
  // south
  range(F(XSW, SZ1, 0, 1), SX1 - XSW, [3.625, 7.225, 10.825], { top: EPTOP, e1: 1 });
  range(F(SX1, SZ1, 1, 0), SZ1 - ZS, [], { top: EPTOP, corbel: false });
  range(F(SX1, ZS, 0, 1), XE - SX1, spread(XE - SX1, 15, 2.1), { e0: -1, c0: 0, e1: 1 });
  // east, with two light wells cut into the roof slope
  range(F(XE, ZS, 1, 0), ZS + 100.3, spread(ZS + 100.3, 4, 2.6), { e1: 1 });
  range(F(XE, -111.0, 1, 0), 20.9, spread(20.9, 6, 2.2), { e1: 1 });
  range(F(XE, -139.2, 1, 0), -139.2 - ZN, spread(-139.2 - ZN, 4, 2.9), { e1: 1 });
  for (const [z0, z1, xb, nb] of [[-111.0, -100.3, 121.4, 3], [-139.2, -131.9, 120.8, 2]]) {
    const tb = yE(xb), te = yE(XE), to = yE(O[1]), Ls = XE - xb, ys = WTOP + 0.4;
    { const fr = F(xb, z1, 1, 0); range(fr, z1 - z0, spread(z1 - z0, nb, nb === 3 ? 2.15 : 2.05), { top: tb, corbel: false, e0: -1 });
      paint(Rf, CAP, () => fb(Rf, fr, -0.18, z1 - z0 + 0.18, tb - 0.1, tb + 0.1, 0.08, 0.3)); }
    range(F(XE, z1, 0, -1), Ls, [Ls / 2], { outline: [[0, BC - 0.05], [Ls, BC - 0.05], [Ls, tb], [0, te], [-OV, to], [-OV, ys], [0, ys]], corbel: false });
    range(F(xb, z0, 0, 1), Ls, [Ls / 2], { outline: [[0, BC - 0.05], [Ls, BC - 0.05], [Ls, ys], [Ls + OV, ys], [Ls + OV, to], [0, tb]], corbel: false, e0: -1, e1: 1 });
    for (const z of [z0, z1]) paint(Rf, CAP, () => beam(Rf, [xb, tb, z], [O[1], to, z], 0.36, 0.18));   // metal flashing, sunk in the slates
  }
  // north
  range(F(XE, ZN, 0, -1), XE - NX1, spread(XE - NX1, 15, 2.1));
  range(F(NX1, ZN, 1, 0), ZN - NZ0, [], { top: EPTOP, e0: -1, c0: 0, e1: 1 });
  range(F(NX1, NZ0, 0, -1), NX1 - XNW, [3.35, 6.95, 10.55], { top: EPTOP, e1: 1 });

  // ---------------------------------------------------------------- central pavilion
  const AC = [2.95, 4.45, 5.95];                       // arcade / window-group centres from the north corner
  // pavilion cornice: string course, brick frieze, corbel table, corbel steps
  function pavTop(fr, a, b, ea, eb) {
    const R = (M, y0, y1, p) => fb(M, fr, a - (ea ? p : 0), b + (eb ? p : 0), y0, y1, p);
    R(Bk, 15.5, 15.7, 0.08); R(Bk, 16.8, 17.0, 0.12); R(Bk, 17.0, 17.2, 0.2); R(Bk, 17.2, PTOP, 0.28);
    for (let u = a + 0.28; u < b - 0.1; u += 0.56) fb(Bk, fr, u - 0.1, u + 0.1, 16.55, 16.8, 0.12);
  }
  {
    const fr = F(XW, PZ0, -1, 0), L = PL, cu = L / 2, SB = -0.1, holes = [];
    const mirror = (u) => L - u, both = [...AC, ...AC.map(mirror)];
    // brick face from the arcade sills up, with the arcade windows and the two floors of grouped arched windows
    for (const c of both) awin(fr, holes, c, 3.1, AYA, 0.95, { revealM: St });
    for (const c of both) { awin(fr, holes, c, R2[0], 9.45, 1.15, { hood: true }); awin(fr, holes, c, 11.95, 14.15, 1.15, { hood: true }); }
    for (const c of [cu - 1.9, cu, cu + 1.9]) { awin(fr, holes, c, 7.9, 9.45, 1.45, { hood: true }); awin(fr, holes, c, 11.95, 14.0, 1.45, { hood: true }); }
    wall(fr, [[0, 3.0], [6.75, 3.0], [6.75, 6.2], [L - 6.75, 6.2], [L - 6.75, 3.0], [L, 3.0], [L, PTOP], [0, PTOP]], holes, 0.25);
    // limestone ground storey: a plane (seen in the joints) with the entrance opening and a deep vestibule
    const door = { u: cu, w: 2 * AR0, y0: FL, y1: AYS, arch: true, n: 16, D: 1.6, revealM: St, tint: '#b6ae9e' };
    paint(St, JOINT, () => wall(fr, [[0, 0], [L, 0], [L, 5.62], [L - 2.15, 5.62], [L - 2.15, 3.0], [L - 6.75, 3.0], [L - 6.75, 6.12],
      [6.75, 6.12], [6.75, 3.0], [2.15, 3.0], [2.15, 5.62], [0, 5.62]], [door], 1.6, St, SB));
    // rock-faced ashlar: corner piers, arcade bases, and the arch surround (cut round the hood)
    rust(fr, -0.19, 2.15, 0, 5.62, SB); rust(fr, L - 2.15, L + 0.19, 0, 5.62, SB);
    rust(fr, 2.15, 6.75, 0, 2.94, SB); rust(fr, L - 6.75, L - 2.15, 0, 2.94, SB);
    const hw = (y) => y < 1.48 + 1e-6 ? 3.6 : y < AYS + 1e-6 ? AR0 : Math.sqrt(Math.max(0, RH * RH - (y - AYS) ** 2));
    rust(fr, 6.75, L - 6.75, 0, 6.06, SB, (ya, yb) => {
      if (yb <= AYS + 1e-6) { const w = Math.max(hw(ya + 1e-3), hw(yb - 1e-3)); return [cu - w, cu - w, cu + w, cu + w]; }
      const wa = hw(ya), wb = hw(yb); return [cu - wa, cu - wb, cu + wa, cu + wb];
    });
    // the arch: rough voussoirs between a smooth roll and hood, on moulded imposts
    paint(St, SMOOTH, () => {
      band(St, fr, cu, AYS, AR0, RV0, -0.27, 16, 0.17, 0.17);
      band(St, fr, cu, AYS, RV1, RH, -0.28, 16, 0.18, 0.18);
      for (const s of [-1, 1]) fb(St, fr, cu + s * (AR0 - 0.05), cu + s * (RH + 0.12), AYS - 0.2, AYS, 0.32);
    });
    for (let i = 0; i < 15; i++) {
      const t0 = i / 15 * Math.PI, t1 = (i + 1) / 15 * Math.PI, P = (r, t) => [cu + Math.cos(t) * r, AYS + Math.sin(t) * r];
      rock(fr, [P(RV0, t0), P(RV1, t0), P(RV1, t1), P(RV0, t1)], SB, 0.1 + rnd() * 0.05, stoneT(), true);
    }
    // doors and fanlight deep in the vestibule
    paint(St, WOOD, () => {
      const dd = 1.57, ht = 4.05, wt = Math.sqrt(AR0 * AR0 - (ht + 0.17 - AYS) ** 2);
      fq(St, fr, cu - wt, cu + wt, ht, ht + 0.17, dd);
      for (const du of [-1.4, 0, 1.4]) fq(St, fr, cu + du - 0.07, cu + du + 0.07, FL, ht, dd);
      for (const [a, b] of [[cu - AR0, cu - 1.47], [cu - 1.33, cu - 0.07], [cu + 0.07, cu + 1.33], [cu + 1.47, cu + AR0]]) {
        fq(St, fr, a, b, FL, FL + 0.95, dd); fq(St, fr, a, b, 2.62, 2.72, dd);
      }
      fq(St, fr, cu - 0.05, cu + 0.05, ht + 0.17, AYS + AR0 - 0.05, dd);
    });
    // name panel with cornice and incised lettering, between two cylindrical shafts on corbels
    paint(St, SMOOTH, () => {
      fb(St, fr, 7.2, L - 7.2, 6.12, 7.45, 0.26); fb(St, fr, 7.2, L - 7.2, 7.45, 7.6, 0.33); fb(St, fr, 7.0, L - 7.0, 7.6, 7.85, 0.4);
      for (const su of [7.2, L - 7.2]) {
        const [x, , z] = fr.P(su, 0, -0.3);
        lathe(St, [[0.001, 3.72], [0.12, 3.76], [0.22, 3.86], [0.3, 4.02], [0.34, 4.22]], x, z, 10);
        cyl(St, 0.38, 0.38, 0.12, x, 4.22, z, 10);
        cyl(St, 0.34, 0.34, 4.21, x, 4.34, z, 10, true);
        cyl(St, 0.39, 0.39, 0.1, x, 6.0, z, 10);
        cyl(St, 0.4, 0.4, 0.14, x, 8.55, z, 10);
        cyl(St, 0.33, 0.33, 0.22, x, 8.69, z, 10, true);
        cyl(St, 0.38, 0.38, 0.09, x, 8.91, z, 10);
      }
    });
    paint(St, '#7a746a', () => {
      for (const [txt, y0, pitch] of [['WILLIAM ALBERT NOYES', 6.95, 0.31], ['LABORATORY OF CHEMISTRY', 6.42, 0.265]]) {
        let u = cu - txt.length * pitch / 2 + (pitch - LW) / 2;
        for (const ch of txt) { glyph(fr, ch, u, y0, -0.29); u += pitch; }
      }
    });
    // triple arcades: sill course, stone piers behind squat columns, rough voussoirs
    for (const [ua, ub] of [[2.15, 6.75], [L - 6.75, L - 2.15]]) {
      const cs = ua < cu ? AC : AC.map(mirror).sort((a, b) => a - b), bd = [ua, (cs[0] + cs[1]) / 2, (cs[1] + cs[2]) / 2, ub];
      fb(St, fr, ua, ub, 2.94, 3.1, 0.26);
      const ed = [ua, ...cs.flatMap(c => [c - 0.475, c + 0.475]), ub];
      for (let i = 0; i < ed.length; i += 2) fb(St, fr, ed[i], ed[i + 1], 3.1, AYA, 0.1);
      paint(St, SMOOTH, () => {
        for (const u of [ua + 0.16, bd[1], bd[2], ub - 0.16]) {
          const [x, , z] = fr.P(u, 0, -0.23);
          bx(St, x - 0.17, x + 0.17, 3.1, 3.22, z - 0.17, z + 0.17);
          cyl(St, 0.13, 0.14, 1.36, x, 3.22, z, 8, true);
          cyl(St, 0.21, 0.135, 0.13, x, 4.58, z, 8, true);
          bx(St, x - 0.2, x + 0.2, 4.71, AYA, z - 0.22, z + 0.22);
        }
      });
      cs.forEach((c, k) => {
        for (let i = 0; i < 7; i++) {
          const t0 = i / 7 * Math.PI, t1 = (i + 1) / 7 * Math.PI;
          const P = (r, t) => [Math.min(bd[k + 1], Math.max(bd[k], c + Math.cos(t) * r)), AYA + Math.sin(t) * r];
          rock(fr, [P(0.475, t0), P(0.82, t0), P(0.82, t1), P(0.475, t1)], 0, 0.15 + rnd() * 0.06, stoneT(), true);
        }
      });
    }
    // sill courses, brick belt, cornice
    for (const [a, b] of [[-0.07, 6.75], [L - 6.75, L + 0.07]]) fb(St, fr, a, b, 7.07, 7.25, 0.07);
    for (const [a, b] of [[-0.035, 6.75], [L - 6.75, L + 0.035]]) fb(Bk, fr, a, b, 6.45, 7.07, 0.035);
    fb(St, fr, -0.07, L + 0.07, 11.8, 11.95, 0.07);
    pavTop(fr, 0, L, 1, 1);
    // entrance steps between stone cheeks, with iron rails
    const xf = XW + SB, zc = PZC;
    paint(St, '#c5beaf', () => { for (let i = 0; i < 8; i++) bx(St, xf - (8 - i) * 0.32, xf - (7 - i) * 0.32, 0, (i + 1) * FL / 8, zc - 3.05, zc + 3.05); });
    for (const s of [-1, 1]) {
      const za = zc + s * 3.05, zb = zc + s * 3.6;
      for (const [y0, y1] of [[0, 0.44], [0.44, 0.74], [0.74, 1.18], [1.18, 1.48]]) paint(St, stoneT(), () => bx(St, 61.3 + (y0 ? 0.02 : 0), xf, y0, y1, Math.min(za, zb) + (y0 ? 0.02 : 0), Math.max(za, zb) - (y0 ? 0.02 : 0)));
      paint(St, SMOOTH, () => bx(St, 61.2, xf, 1.48, 1.62, Math.min(za, zb) - 0.07, Math.max(za, zb) + 0.07));
      const z = zc + s * 1.5, ry = (x) => Math.min(FL + 1.0, 1.05 + (x - 61.25) * 0.565);
      beam(Gl, [61.25, ry(61.25), z], [xf - 0.1, FL + 1.0, z], 0.05, 0.05);
      beam(Gl, [xf - 0.1, FL + 1.0, z], [xf + 1.2, FL + 1.0, z], 0.05, 0.05);
      for (const x of [61.25, 62.45, xf - 0.1, xf + 1.2]) {
        const y0 = x > xf - 0.2 ? FL : (Math.floor((x - (xf - 8 * 0.32)) / 0.32) + 1) * FL / 8;
        put(Gl, kit.box(0.045, ry(x) - y0, 0.045, x, y0, z));
      }
    }
  }
  // pavilion side returns: rusticated corner pier, brick above, rising over the wing roof to the pavilion eave
  for (const s of [0, 1]) {
    const fr = s ? F(XW, PZ1, 0, 1) : F(XR, PZ0, 0, -1);
    wall(fr, s ? [[0, BC - 0.05], [1.6, BC - 0.05], [1.6, 15.0], [5.55, 17.2], [5.55, PTOP], [0, PTOP]]
      : [[1.6, BC - 0.05], [1.6, PTOP], [-3.95, PTOP], [-3.95, 17.2], [0, 15.0], [0, BC - 0.05]], []);
    const [sa, sb] = s ? [-0.1, 1.53] : [0.07, 1.7];
    paint(St, JOINT, () => fq(St, fr, s ? -0.1 : 0, s ? 1.6 : 1.7, 0, 5.62, -0.1));
    rust(fr, sa, sb, 0, 5.62, -0.1);
    fb(St, fr, s ? 0 : 0.07, 1.6, 7.07, 7.25, 0.07);
    fb(Bk, fr, s ? 0 : 0.035, 1.6, 6.45, 7.07, 0.035);
    fb(St, fr, 0, 1.6, 11.8, 11.95, 0.07);
    pavTop(fr, s ? 0 : -3.95, s ? 5.55 : 1.6, 0, 0);
  }

  // ---------------------------------------------------------------- base course and eaves
  paint(St, BASE, () => { put(St, kit.extrude(kit.offset(OUT, 0.08), 0, BC)); put(St, kit.extrude(kit.offset(OUT, 0.04), BC, BC + 0.07)); });
  paint(St, FASCIA, () => {
    const E = (x0, x1, z0, z1, y0, y1) => bx(St, x0, x1, y0, y1, z0, z1), W1 = WTOP + 0.4;
    E(XR - OV, XR, NZ1, PZ0, WTOP, W1); E(XR - OV, XR, PZ1, SZ0, WTOP, W1);
    E(SX1, XE, ZS, ZS + OV, WTOP, W1); E(NX1, XE, ZN - OV, ZN, WTOP, W1);
    E(XE, XE + OV, -100.3, ZS + OV, WTOP, W1); E(XE, XE + OV, -131.9, -111.0, WTOP, W1); E(XE, XE + OV, ZN - OV, -139.2, WTOP, W1);
    E(XNW - OV, NX1 + OV, NZ0 - OV, NZ1 + OV, EPTOP, EPE + 0.05); E(XSW - OV, SX1 + OV, SZ0 - OV, SZ1 + OV, EPTOP, EPE + 0.05);
    E(XW - POV, 71.0, PZ0 - POV, PZ1 + POV, PTOP, PEAVE + 0.05);
  });

  // ---------------------------------------------------------------- roofs
  // main ring of hipped slate roofs round the court (outer slopes to a ridge ring, inner slopes down to a flat roof)
  {
    const R = [O[0] + RI, O[1] - RI, O[2] + RI, O[3] - RI], I = [O[0] + 2 * RI, O[1] - 2 * RI, O[2] + 2 * RI, O[3] - 2 * RI];
    quad(Rf, [O[0], EAVE, O[2]], [O[1], EAVE, O[2]], [R[1], YR, R[2]], [R[0], YR, R[2]], [0, 1, -1]);
    quad(Rf, [O[0], EAVE, O[3]], [O[1], EAVE, O[3]], [R[1], YR, R[3]], [R[0], YR, R[3]], [0, 1, 1]);
    quad(Rf, [O[0], EAVE, O[2]], [O[0], EAVE, O[3]], [R[0], YR, R[3]], [R[0], YR, R[2]], [-1, 1, 0]);
    for (const [za, zb, xs] of [[O[2], -139.2, O[1]], [-139.2, -131.9, 120.8], [-131.9, -111.0, O[1]], [-111.0, -100.3, 121.4], [-100.3, O[3], O[1]]]) {
      const p = [[xs, za], [xs, zb], [R[1], Math.min(zb, R[3])], [R[1], Math.max(za, R[2])]];
      quad(Rf, ...p.map(([x, z]) => [x, yE(x), z]), [1, 1, 0]);
    }
    quad(Rf, [R[0], YR, R[2]], [R[1], YR, R[2]], [I[1], EAVE, I[2]], [I[0], EAVE, I[2]], [0, 1, 1]);
    quad(Rf, [R[0], YR, R[3]], [R[1], YR, R[3]], [I[1], EAVE, I[3]], [I[0], EAVE, I[3]], [0, 1, -1]);
    quad(Rf, [R[0], YR, R[2]], [R[0], YR, R[3]], [I[0], EAVE, I[3]], [I[0], EAVE, I[2]], [1, 1, 0]);
    quad(Rf, [R[1], YR, R[2]], [R[1], YR, R[3]], [I[1], EAVE, I[3]], [I[1], EAVE, I[2]], [-1, 1, 0]);
    paint(Rf, TAR, () => quad(Rf, [I[0], EAVE, I[2]], [I[1], EAVE, I[2]], [I[1], EAVE, I[3]], [I[0], EAVE, I[3]], [0, 1, 0]));
    cap([R[0], YR, R[2]], [R[1], YR, R[2]]); cap([R[0], YR, R[3]], [R[1], YR, R[3]]);
    cap([R[0], YR, R[2]], [R[0], YR, R[3]]); cap([R[1], YR, R[2]], [R[1], YR, R[3]]);
    cap([O[1], EAVE, O[2]], [R[1], YR, R[2]]); cap([O[1], EAVE, O[3]], [R[1], YR, R[3]]);
    // skylights and plant on the court roof
    bx(Gl, 86, 92, EAVE - 0.1, EAVE + 0.55, -130, -112); bx(Gl, 96, 102, EAVE - 0.1, EAVE + 0.55, -130, -112);
    paint(St, METAL, () => { bx(St, 103.5, 107.5, EAVE - 0.1, EAVE + 1.6, -123, -117); bx(St, 83, 85, EAVE - 0.1, EAVE + 1.1, -108, -104); });
  }
  // hipped roof over an eave rectangle (pyramidal when square), with ridge and hip caps
  function hip(x0, x1, z0, z1, y, pit) {
    const ax = x1 - x0 >= z1 - z0, hw = (ax ? z1 - z0 : x1 - x0) / 2, top = y + hw * pit;
    let A, B;
    if (ax) {
      const zc = (z0 + z1) / 2; A = [x0 + hw, top, zc]; B = [x1 - hw, top, zc];
      quad(Rf, [x0, y, z0], [x1, y, z0], B, A, [0, 1, -1]); quad(Rf, [x0, y, z1], [x1, y, z1], B, A, [0, 1, 1]);
      tri(Rf, [x0, y, z0], [x0, y, z1], A, [-1, 1, 0]); tri(Rf, [x1, y, z0], [x1, y, z1], B, [1, 1, 0]);
      cap([x0, y, z0], A); cap([x0, y, z1], A); cap([x1, y, z0], B); cap([x1, y, z1], B);
    } else {
      const xc = (x0 + x1) / 2; A = [xc, top, z0 + hw]; B = [xc, top, z1 - hw];
      quad(Rf, [x0, y, z0], [x0, y, z1], B, A, [-1, 1, 0]); quad(Rf, [x1, y, z0], [x1, y, z1], B, A, [1, 1, 0]);
      tri(Rf, [x0, y, z0], [x1, y, z0], A, [0, 1, -1]); tri(Rf, [x0, y, z1], [x1, y, z1], B, [0, 1, 1]);
      cap([x0, y, z0], A); cap([x1, y, z0], A); cap([x0, y, z1], B); cap([x1, y, z1], B);
    }
    if (Math.hypot(A[0] - B[0], A[2] - B[2]) > 0.1) cap(A, B);
  }
  hip(XNW - OV, NX1 + OV, NZ0 - OV, NZ1 + OV, EPE, PIT);        // end pavilions
  hip(XSW - OV, SX1 + OV, SZ0 - OV, SZ1 + OV, EPE, PIT);
  hip(XW - POV, 75.5, PZ0 - POV, PZ1 + POV, PEAVE, PPIT);       // central pavilion, its back slope dives into the ring
  // brick chimneys with stone caps; two lab exhaust stacks
  for (const [x, z, y0, y1] of [[92, -148.05, 18.5, 22.3], [108, -148.05, 18.5, 22.3], [90, -92.0, 18.5, 22.3], [106, -92.0, 18.5, 22.3],
    [O[1] - RI, -123, 18.5, 22.3], [74.5, -88.5, 17.0, 21.4], [74.0, -151.5, 17.0, 21.4]]) {
    bx(Bk, x - 0.65, x + 0.65, y0, y1, z - 0.45, z + 0.45);
    bx(St, x - 0.76, x + 0.76, y1, y1 + 0.16, z - 0.56, z + 0.56);
  }
  paint(St, METAL, () => { for (const [x, z] of [[86, -146.4], [99, -93.8]]) { cyl(St, 0.32, 0.32, 5.6, x, 18.4, z, 10, true); cyl(St, 0.4, 0.4, 0.2, x, 24.0, z, 10); } });

  // ---------------------------------------------------------------- urns on pedestals flanking the entrance walk
  for (const s of [-1, 1]) {
    const x = 58.6, z = PZC + s * 6.9;
    paint(St, URN, () => {
      bx(St, x - 0.5, x + 0.5, 0, 0.18, z - 0.5, z + 0.5);
      bx(St, x - 0.38, x + 0.38, 0.18, 1.0, z - 0.38, z + 0.38);
      bx(St, x - 0.47, x + 0.47, 1.0, 1.12, z - 0.47, z + 0.47);
      lathe(St, [[0.001, 1.12], [0.25, 1.12], [0.25, 1.2], [0.13, 1.29], [0.11, 1.4], [0.2, 1.46], [0.33, 1.6], [0.39, 1.8], [0.36, 1.97],
        [0.3, 2.04], [0.41, 2.11], [0.41, 2.18], [0.32, 2.18], [0.001, 2.12]], x, z, 9);
    });
    kit.collideBox(x, z, 1.0, 1.0, 0, 2.2);
  }

  // ---------------------------------------------------------------- clipped yews either side of the steps, low hedges along the wings
  // (leafy bushes: kit.shrub, real leaf cards like the trees, in mulch beds; the yews keep a solid footprint)
  paint(St, '#4a3526', () => {
    for (const s of [-1, 1]) {
      bx(St, 60.55, 63.7, 0, 0.05, Math.min(PZC + s * 3.3, PZC + s * 8.75), Math.max(PZC + s * 3.3, PZC + s * 8.75));
      for (const [x, dz, rx, ry, rz] of [[61.9, 5.6, 1.4, 1.15, 1.75], [62.4, 7.5, 1.05, 0.95, 1.15], [62.5, 4.25, 0.85, 0.8, 0.8]]) {
        const h = ry * 1.75, w = Math.min(rx, rz) * 2.1, e = Math.max(0, rz - rx) * 0.6;
        for (const o of e > 0.05 ? [-e, e] : [0]) kit.shrub(x, 0.04, PZC + s * dz + o, h * (o > 0 ? 0.94 : 1), w, [0.78, 0.88, 0.8]);
        for (let k = 0; k < 3; k++) { const a = dz + k * 2.094, rr = Math.min(rx, rz) * 0.45; kit.shrub(x + Math.cos(a) * rr, 0.04, PZC + s * dz + Math.sin(a) * rr * rz / rx, h * 0.72, w * 0.7, [0.78, 0.88, 0.8]); }   // packed dense
        kit.collideCircle(x, PZC + s * dz, Math.min(rx, rz), 1.8);
      }
    }
    for (const [z0, z1] of [[-154.8, -133.2], [-108.0, -85.2]]) {
      bx(St, 60.3, 61.65, 0, 0.05, z0 - 0.1, z1 + 0.1);
      const n = Math.round((z1 - z0) / 0.66);
      for (let i = 0; i <= n; i++) kit.shrub(60.95 + Math.sin(i * 2.7) * 0.04, 0.04, z0 + 0.3 + (z1 - z0 - 0.6) * i / n, 0.85 + Math.sin(i * 1.9) * 0.05, 1.0, [0.88, 0.96, 0.86]);
      kit.collideBox(60.95, (z0 + z1) / 2, 0.9, z1 - z0, 0, 0.85);
    }
  });

  // ---------------------------------------------------------------- collision, materials and meshes
  kit.collidePoly(OUT, 20);
  kit.collideBox((60.95 + XW) / 2, PZC, XW - 60.95, 7.4, 0, 1.4);
  const brick = kit.material({ color: '#7a3529', kind: 0, top: '#713229', y0: 2, y1: 18 });
  const stone = kit.material({ color: '#ffffff', kind: 2, vertexColors: true, rough: 0.86 });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#ffffff', kind: 6, vertexColors: true });
  const fin = (M, colored = false) => {
    const out = [];
    if (M.t.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      if (colored) g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); out.push(g);
    }
    for (const g of M.g) {
      if (!g.attributes.normal) g.computeVertexNormals();
      if (colored) { const c = g.userData.tint || M.def, n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      out.push(g);
    }
    return out;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(St, true), stone), kit.merge(fin(Gl), glass), kit.merge(fin(Rf, true), slate));
  return { object: group };
}
