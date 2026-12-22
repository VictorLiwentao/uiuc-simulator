// Roger Adams Laboratory, the chemistry laboratory on the east side of Mathews Avenue (mid-century, around 1950).
// A five-storey flat-roofed block of connected wings in buff brick on a darker red-brown brick base storey, modelled
// from a photo of the Mathews Avenue (west) front:
//  - a projecting entrance pavilion (north end of the front) with a stone frontispiece: a tall glazed stair-hall bay
//    with a grid of white glazing bars rising over the entrance doors, a stone lintel between them, flanked by two
//    stone-framed bays that each hold two storeys of windows round a stone spandrel panel; one window above each, the
//    middle one under a small stone tablet; the outer bays are plain brick below the top storey;
//  - broad stone steps to a landing, stone cheek walls carrying two black lantern posts, iron handrails;
//  - south of the pavilion, set back, a regular grid of seven window columns: stone-framed white double-hung windows on
//    three floors, wide paired windows in the top storey, small windows in the dark base storey;
//  - stone water table over the base storey, a low stone base course, thin stone string courses at the sills and heads
//    of the top-storey windows, a brick frieze, a plain light stone parapet band and coping; window air conditioners
//    where the photo shows them.
// The other fronts of the wings (not photographed) carry the same courses and window grid in a plainer form; the roof
// has a few brick mechanical penthouses and lab exhaust stacks (inferred), and the small vent seen over the front.
export const meta = { name: 'Roger Adams Laboratory', osm: ['w137759337'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;

  // OSM outline (x east, z south), clockwise on a north-up map, so (ez, -ex) is the outward normal of each edge
  const R = [[244.9, 0.2], [239.2, 0.3], [239.2, 3.8], [222.6, 3.9], [222.9, 30.4], [197.9, 30.7], [197.3, -23.1], [192.2, -23.1],
    [192.1, -33.9], [186.0, -33.8], [186.2, -16.2], [162.5, -16.1], [162.5, -38.1], [159.2, -38.1], [159.1, -55.6], [202.2, -56.2],
    [202.4, -57.1], [221.2, -57.6], [221.6, -19.5], [244.5, -19.7], [244.5, -13.3], [248.5, -13.3], [248.7, -8.8], [244.8, -8.7]];
  const N = R.length;
  const E_PAV = 13, E_FRONT = 11;                     // the photographed Mathews front: entrance pavilion, recessed range

  // ---------------------------------------------------------------- colours (vertex tints) and buckets
  const BUFF = '#9e9176', DARK = '#57403a', STONE = '#d4cec0', PAINT = '#ece9e1', CONC = '#b7b2a8', ROOFC = '#6f6e6a';
  const ACC = '#d6d1c4', IRON = '#23211f', BRONZE = '#3a332c', GALV = '#a7a9a6', LOUV = '#5b5d5b', LAMP = '#efe7cf';
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: [1, 1, 1] });
  const Bk = mk(), Tr = mk(), Gl = mk(), Mt = mk();   // brick, stone + paint, glass, iron + roof metal
  const tint = (M, hex) => { M.col = rgb(hex); };

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
    M.c.push(...M.col, ...M.col, ...M.col);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  function addG(M, g) {
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(M.col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); M.g.push(g); return g;
  }
  const bx = (M, x0, x1, y0, y1, z0, z1) => addG(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); addG(M, g);
  }
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal. u runs along the wall;
  // depth 'dep' is measured inward from the face (negative = in front of it).
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in wall space: u0..u1, y0..y1, from 'out' in front of the face to 'inn' behind it
  function fbx(M, fr, u0, u1, y0, y1, out, inn = 0) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, out + inn);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, (out - inn) / 2); g.applyMatrix4(fr.m); return addG(M, g);
  }
  const fq = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  const rect = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  // flat polygon (with holes) in wall space at depth dep
  function flat(M, fr, pts, holes, dep) {
    const sh = new THREE.Shape(pts.map(([u, y]) => new V2(u, y)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([u, y]) => new V2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); return addG(M, g);
  }
  // the four sides of a rectangle in wall space, from depth d0 to d1; inward: facing the centre (reveals) or outward
  function sides(M, fr, u0, u1, y0, y1, d0, d1, inward, skip = '') {
    const cu = (u0 + u1) / 2, cy = (y0 + y1) / 2, s = inward ? 1 : -1, P = fr.P;
    const E = [['b', u0, y0, u1, y0], ['r', u1, y0, u1, y1], ['t', u1, y1, u0, y1], ['l', u0, y1, u0, y0]];
    for (const [k, ua, ya, ub, yb] of E) {
      if (skip.includes(k)) continue;
      const mu = (ua + ub) / 2, my = (ya + yb) / 2;
      quad(M, P(ua, ya, d0), P(ub, yb, d0), P(ub, yb, d1), P(ua, ya, d1), [fr.d[0] * (cu - mu) * s, (cy - my) * s, fr.d[2] * (cu - mu) * s]);
    }
  }

  // ---------------------------------------------------------------- levels (measured from the photo, OSM height 22)
  const G0 = -0.3;                                    // walls start below grade
  const WT = [2.72, 3.22];                            // stone water table over the dark base storey
  const SC1 = [17.72, 17.88], SC2 = [19.84, 20.0];    // string courses at the sills and heads of the top storey
  const PB0 = 20.9, PB1 = 21.72, CT = 22.0, ROOF = 21.1, PIN = 0.35;   // parapet band, coping top, roof, parapet depth
  const ROWS = [[4.65, 7.65], [8.95, 11.95], [13.25, 16.25]];
  const ATT = [18.0, 19.72], BASEW = [0.55, 2.3];
  const D = 0.22;                                     // glass depth behind the wall face

  // edges of the outline, each with a wall frame (origin at its end B, so u runs from B back to A)
  const ED = R.map((A, i) => {
    const B = R[(i + 1) % N], ex = B[0] - A[0], ez = B[1] - A[1], L = Math.hypot(ex, ez);
    return { i, A, B, L, fr: frame(B[0], B[1], ez / L, -ex / L) };
  });
  const offs = new Map();
  const off = (d) => { if (!offs.has(d)) offs.set(d, kit.offset(R, d)); return offs.get(d); };
  const uOf = (e, q) => (q[0] - e.B[0]) * e.fr.d[0] + (q[1] - e.B[1]) * e.fr.d[2];

  // ---------------------------------------------------------------- windows
  // white sash bars just in front of the glass
  function sash(fr, a, b, y0, y1, dep, pat, lod) {
    tint(Tr, PAINT);
    const q = (u0, u1, v0, v1) => fq(Tr, fr, u0, u1, v0, v1, dep);
    const t = 0.06, um = (a + b) / 2, ym = (y0 + y1) / 2, mw = 0.018;
    if (lod > 1) { q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + t); q(a + t, b - t, y1 - t, y1); }
    if (pat === 'dh') {                       // double-hung: meeting rail and a centre bar (lod 2: one bar row per sash)
      q(a, b, ym - 0.04, ym + 0.04); q(um - 0.025, um + 0.025, y0, y1);
      if (lod > 1) { const h = (y1 - y0) / 4; q(a, b, y0 + h - mw, y0 + h + mw); q(a, b, y1 - h - mw, y1 - h + mw); }
    } else if (pat === 'pair') {              // two sashes side by side (lod 2: three by three lights each)
      q(um - 0.05, um + 0.05, y0, y1);
      if (lod > 1) {
        for (const f of [1 / 6, 2 / 6, 4 / 6, 5 / 6]) { const uu = a + (b - a) * f; q(uu - mw, uu + mw, y0, y1); }
        for (const f of [1 / 3, 2 / 3]) { const yy = y0 + (y1 - y0) * f; q(a, b, yy - mw, yy + mw); }
      } else q(a, b, ym - 0.03, ym + 0.03);
    } else if (pat === 'base') {              // basement window: mullion and transom
      q(um - 0.03, um + 0.03, y0, y1); q(a, b, y0 + (y1 - y0) * 0.62 - 0.03, y0 + (y1 - y0) * 0.62 + 0.03);
    }
  }
  // window air conditioner sitting in the bottom of an opening
  function ac(fr, u, y0, dep) { tint(Tr, ACC); fbx(Tr, fr, u - 0.36, u + 0.36, y0 + 0.02, y0 + 0.47, 0.32, dep - 0.05); }
  // An opening: hole in the wall, a flat stone surround (s wide, sb at the bottom, p proud), stone reveals back to the
  // glass, white sash bars. lod 2 (the photographed front) adds the surround's edges, a projecting sill and finer bars.
  function opening(fr, holes, u, y0, y1, w, o = {}) {
    const a = u - w / 2, b = u + w / 2, lod = o.lod ?? 1, p = o.p ?? (lod > 1 ? 0.05 : 0.03), s = o.s ?? 0.11, sb = o.sb ?? s;
    const dep = o.D ?? D, hp = rect(a, b, y0, y1);
    holes.push(hp);
    tint(Tr, STONE);
    if (s > 0) {
      flat(Tr, fr, rect(a - s, b + s, y0 - sb, y1 + s), [hp], -p);
      if (lod > 1) sides(Tr, fr, a - s, b + s, y0 - sb, y1 + s, -p, 0, false, o.sill ? 'b' : '');
    }
    sides(Tr, fr, a, b, y0, y1, -p, dep, true);
    fq(Gl, fr, a, b, y0, y1, dep);
    sash(fr, a, b, y0, y1, dep - 0.03, o.pat || 'dh', lod);
    if (o.sill) { tint(Tr, STONE); fbx(Tr, fr, a - s - 0.05, b + s + 0.05, y0 - sb - 0.06, y0 - sb + 0.08, p + 0.07, 0); }
    if (o.ac) ac(fr, u + (o.pat === 'pair' ? -w / 4 : 0), y0, dep);
  }
  // the two brick wall pieces of an edge: dark base storey under the water table, buff brick up to the parapet
  function walls(fr, u0, u1, base, up) {
    tint(Bk, DARK); flat(Bk, fr, rect(u0, u1, G0, WT[0] + 0.14), base, 0);
    tint(Bk, BUFF); flat(Bk, fr, rect(u0, u1, WT[1] - 0.14, PB1), up, 0);
  }
  // pseudo-random but fixed choice of which windows carry an air conditioner
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------------------------------------------------------------- the plain fronts round the wings
  // columns every ~3.2 m: three floors of double-hung windows, paired windows in the top storey, base windows
  const CFG = { 12: { n: 0 }, 15: { n: 0 }, 20: { n: 0 }, 22: { n: 0 }, 1: { n: 0 } };
  for (const e of ED) {
    if (e.i === E_PAV || e.i === E_FRONT) continue;
    const c = CFG[e.i] || {}, sp = 3.2, m = 1.45;
    const n = c.n ?? (e.L < 2 * m ? 0 : Math.floor((e.L - 2 * m) / sp) + 1);
    const u0 = (e.L - (n - 1) * sp) / 2, up = [], base = [];
    for (let k = 0; k < n; k++) {
      const u = u0 + k * sp;
      ROWS.forEach(([y0, y1], r) => opening(e.fr, up, u, y0, y1, 1.5, { ac: hash(e.i * 7 + k, r) < 0.07 }));
      opening(e.fr, up, u, ATT[0], ATT[1], 2.2, { pat: 'pair', s: 0.1, ac: hash(e.i * 7 + k, 9) < 0.06 });
      opening(e.fr, base, u, BASEW[0], BASEW[1], 1.35, { pat: 'base', s: 0.09 });
    }
    walls(e.fr, 0, e.L, base, up);
  }

  // ---------------------------------------------------------------- Mathews front, south of the pavilion (photo)
  {
    const { fr, L } = ED[E_FRONT], up = [], base = [];
    const AC = { '0,3': 1, '1,2': 1, '3,2': 1, '3,3': 1, '3,4': 1 };   // row,column of the air conditioners in the photo
    for (let k = 0; k < 7; k++) {
      const u = 3.1 + k * 2.9;
      opening(fr, base, u, BASEW[0], BASEW[1], 1.4, { pat: 'base', s: 0.1, lod: 2 });
      ROWS.forEach(([y0, y1], r) => opening(fr, up, u, y0, y1, 1.55, { lod: 2, sill: true, ac: AC[`${r},${k}`] }));
      opening(fr, up, u, ATT[0], ATT[1], 2.3, { pat: 'pair', s: 0.1, lod: 2, ac: AC[`3,${k}`] });
    }
    walls(fr, 0, L, base, up);
  }

  // ---------------------------------------------------------------- the entrance pavilion (photo)
  const PV = ED[E_PAV], UC = PV.L / 2, PS = 3.3;
  const FA = UC - 1.55, FB = UC + 1.55, FT = 12.75, DOOR = [1.35, 4.8], DW = 0.95, STAIR = [5.2, 12.45], SW = 1.25, PF = 0.1;
  {
    const { fr, L } = PV, upL = [], upR = [], upM = [];
    // top storey: five paired windows; air conditioners in the two southern ones
    for (let k = -2; k <= 2; k++) opening(fr, k < 0 ? upL : k > 0 ? upR : upM, UC + k * PS, ATT[0], ATT[1], 2.2, { pat: 'pair', s: 0.1, lod: 2, ac: k > 0 });
    // fourth floor: one window over each of the three tall bays; a stone tablet over the middle one
    for (let k = -1; k <= 1; k++) opening(fr, k < 0 ? upL : k > 0 ? upR : upM, UC + k * PS, ROWS[2][0], ROWS[2][1], 1.55, { lod: 2, sill: true, ac: k < 0 });
    tint(Tr, STONE); fbx(Tr, fr, UC - 0.4, UC + 0.4, ROWS[2][1] + 0.3, ROWS[2][1] + 0.7, 0.07, 0);
    // flanking bays: a stone frame round two storeys of windows and a stone spandrel panel
    for (const k of [-1, 1]) {
      const u = UC + k * PS, w = 1.65, y0 = ROWS[0][0] + 0.1, y1 = ROWS[1][1] + 0.4, sp0 = 7.75, sp1 = 9.4;
      const holes = k < 0 ? upL : upR;
      opening(fr, holes, u, y0, y1, w, { pat: 'none', s: 0.34, lod: 2, sill: true, D: 0.24 });
      tint(Tr, STONE); fbx(Tr, fr, u - w / 2, u + w / 2, sp0, sp1, -0.08, 0.2);
      for (const [v0, v1] of [[y0, sp0], [sp1, y1]]) sash(fr, u - w / 2, u + w / 2, v0, v1, 0.21, 'dh', 2);
      ac(fr, u, sp1, 0.24);
    }
    // brick: outer parts full height, the middle strip only above the frontispiece; dark base under the outer parts
    tint(Bk, DARK); flat(Bk, fr, rect(0, FA, G0, WT[0] + 0.14), [], 0); flat(Bk, fr, rect(FB, L, G0, WT[0] + 0.14), [], 0);
    tint(Bk, BUFF);
    const y0 = WT[1] - 0.14;   // (a vertex where the middle strip meets each side keeps the joint free of T-junctions)
    flat(Bk, fr, [[0, y0], [FA, y0], [FA, FT], [FA, PB1], [0, PB1]], upL, 0);
    flat(Bk, fr, [[FB, y0], [L, y0], [L, PB1], [FB, PB1], [FB, FT]], upR, 0);
    flat(Bk, fr, rect(FA, FB, FT, PB1), upM, 0);
    // stone frontispiece: door below, the tall stair-hall window above, a lintel between
    tint(Tr, STONE);
    const out = [[FA, DOOR[0]], [UC - DW, DOOR[0]], [UC - DW, DOOR[1]], [UC + DW, DOOR[1]], [UC + DW, DOOR[0]], [FB, DOOR[0]], [FB, FT], [FA, FT]];
    const sh = rect(UC - SW, UC + SW, STAIR[0], STAIR[1]);
    flat(Tr, fr, out, [sh], -PF);
    sides(Tr, fr, FA, FB, DOOR[0], FT, -PF, 0, false, 'b');
    sides(Tr, fr, UC - SW, UC + SW, STAIR[0], STAIR[1], -PF, 0.3, true);
    sides(Tr, fr, UC - DW, UC + DW, DOOR[0], DOOR[1], -PF, 0.42, true, 'b');
    fbx(Tr, fr, FA - 0.08, FB + 0.08, DOOR[1] + 0.02, DOOR[1] + 0.3, PF + 0.12, 0);
    // stair-hall glazing: white frame, centre mullion, glazing bars in a four-by-eleven grid
    fq(Gl, fr, UC - SW, UC + SW, STAIR[0], STAIR[1], 0.3);
    tint(Tr, PAINT);
    {
      const a = UC - SW, b = UC + SW, y0 = STAIR[0], y1 = STAIR[1], dep = 0.27, q = (u0, u1, v0, v1) => fq(Tr, fr, u0, u1, v0, v1, dep);
      q(a, a + 0.08, y0, y1); q(b - 0.08, b, y0, y1); q(a + 0.08, b - 0.08, y0, y0 + 0.08); q(a + 0.08, b - 0.08, y1 - 0.08, y1);
      q(UC - 0.06, UC + 0.06, y0, y1);
      for (const f of [-1, 1]) { const uu = UC + f * SW / 2; q(uu - 0.025, uu + 0.025, y0, y1); }
      for (let i = 1; i < 11; i++) { const yy = y0 + (y1 - y0) * i / 11, t = i === 4 ? 0.06 : 0.025; q(a, b, yy - t, yy + t); }
    }
    // entrance doors: two glazed leaves under a transom, dark bronze frames
    fq(Gl, fr, UC - DW, UC + DW, DOOR[0], DOOR[1], 0.42);
    tint(Mt, BRONZE);
    {
      const a = UC - DW, b = UC + DW, y0 = DOOR[0], y1 = DOOR[1], yt = 4.0, dep = 0.39, q = (u0, u1, v0, v1) => fq(Mt, fr, u0, u1, v0, v1, dep);
      q(a, a + 0.1, y0, y1); q(b - 0.1, b, y0, y1); q(a + 0.1, b - 0.1, y1 - 0.1, y1); q(a + 0.1, b - 0.1, yt - 0.06, yt + 0.06);
      q(UC - 0.06, UC + 0.06, y0, y1); q(a + 0.1, b - 0.1, y0, y0 + 0.22);
      for (const s of [-1, 1]) q(UC + s * 0.47 - 0.2, UC + s * 0.47 + 0.2, 2.2, 2.26);   // push bars
    }
  }

  // ---------------------------------------------------------------- courses, parapet and coping round the whole outline
  // a band d proud of the walls; cut: per edge, a [u0, u1] gap with end caps
  function band(M, col, y0, y1, d, cut = {}) {
    tint(M, col); const O = off(d);
    for (const e of ED) {
      const f0 = uOf(e, O[(e.i + 1) % N]), f1 = uOf(e, O[e.i]), P = e.fr.P, c = cut[e.i];
      const pieces = c ? [[0, f0, c[0], c[0]], [c[1], c[1], e.L, f1]] : [[0, f0, e.L, f1]];
      for (const [w0, g0, w1, g1] of pieces) {
        quad(M, P(g0, y0, -d), P(g1, y0, -d), P(g1, y1, -d), P(g0, y1, -d), e.fr.n);
        quad(M, P(w0, y1, 0), P(w1, y1, 0), P(g1, y1, -d), P(g0, y1, -d), [0, 1, 0]);
        quad(M, P(w0, y0, 0), P(w1, y0, 0), P(g1, y0, -d), P(g0, y0, -d), [0, -1, 0]);
      }
      if (c) for (const [u, s] of [[c[0], 1], [c[1], -1]]) quad(M, P(u, y0, 0), P(u, y0, -d), P(u, y1, -d), P(u, y1, 0), [e.fr.d[0] * s, 0, e.fr.d[2] * s]);
    }
  }
  band(Tr, STONE, G0, 0.3, 0.05);
  band(Tr, STONE, WT[0], WT[1], 0.07, { [E_PAV]: [FA - 0.01, FB + 0.01] });
  band(Tr, STONE, SC1[0], SC1[1], 0.05);
  band(Tr, STONE, SC2[0], SC2[1], 0.05);
  band(Tr, STONE, PB0, PB1, 0.03);
  // coping: front, top and underside, then the inner face of the parapet and the roof membrane
  {
    const O = off(0.14), I = off(-PIN), O3 = off(0.03);
    for (const e of ED) {
      const i = e.i, j = (i + 1) % N, n = e.fr.n, Y = (q, y) => [q[0], y, q[1]];
      tint(Tr, STONE);
      quad(Tr, Y(O[j], PB1), Y(O[i], PB1), Y(O[i], CT), Y(O[j], CT), n);
      quad(Tr, Y(O[j], CT), Y(O[i], CT), Y(I[i], CT), Y(I[j], CT), [0, 1, 0]);
      quad(Tr, Y(O3[j], PB1), Y(O3[i], PB1), Y(O[i], PB1), Y(O[j], PB1), [0, -1, 0]);
      tint(Bk, BUFF);
      quad(Bk, Y(I[j], ROOF - 0.05), Y(I[i], ROOF - 0.05), Y(I[i], CT), Y(I[j], CT), [-n[0], 0, -n[2]]);
    }
    const g = new THREE.ShapeGeometry(new THREE.Shape(I.map(([x, z]) => new V2(x, -z))));
    g.rotateX(-Math.PI / 2); g.translate(0, ROOF, 0); tint(Tr, ROOFC); addG(Tr, g);
  }

  // ---------------------------------------------------------------- entrance steps, cheek walls, lanterns, handrails
  {
    const fr = PV.fr, LAND = 2.2, NS = 7, RISE = DOOR[0] / NS, TREAD = 0.32, s0 = UC - 3.0, s1 = UC + 3.0, cw = 0.5;
    tint(Tr, CONC);
    fbx(Tr, fr, s0, s1, G0, DOOR[0], LAND, 0.42);
    for (let k = 1; k <= NS; k++) {
      const top = DOOR[0] - k * RISE, o0 = LAND + (k - 1) * TREAD, o1 = o0 + TREAD;
      fbx(Tr, fr, s0, s1, G0, top, o1, -o0);
    }
    const END = LAND + NS * TREAD;
    tint(Tr, STONE);
    for (const [u0, u1] of [[s0 - cw, s0], [s1, s1 + cw]]) {
      fbx(Tr, fr, u0, u1, G0, DOOR[0] + 0.45, LAND, 0);
      fbx(Tr, fr, u0, u1, G0, 1.15, LAND + 1.1, -LAND);
      fbx(Tr, fr, u0, u1, G0, 0.62, END, -LAND - 1.1);
    }
    // black lantern posts on the cheek walls at the front of the landing
    for (const u of [s0 - cw / 2, s1 + cw / 2]) {
      const [x, , z] = fr.P(u, 0, -(LAND - 0.35)), yb = DOOR[0] + 0.45;
      tint(Mt, IRON);
      bx(Mt, x - 0.14, x + 0.14, yb, yb + 0.3, z - 0.14, z + 0.14);
      addG(Mt, kit.cyl(0.045, 0.06, 1.45, x, yb + 0.3, z, 8));
      bx(Mt, x - 0.2, x + 0.2, yb + 1.7, yb + 1.78, z - 0.2, z + 0.2);
      addG(Mt, new THREE.CylinderGeometry(0.03, 0.27, 0.2, 4).rotateY(Math.PI / 4).translate(x, yb + 2.42, z));
      addG(Mt, kit.cyl(0.02, 0.02, 0.2, x, yb + 2.52, z, 4));
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bx(Mt, x + sx * 0.17 - 0.025, x + sx * 0.17 + 0.025, yb + 1.78, yb + 2.32, z + sz * 0.17 - 0.025, z + sz * 0.17 + 0.025);
      tint(Tr, LAMP); bx(Tr, x - 0.16, x + 0.16, yb + 1.78, yb + 2.32, z - 0.16, z + 0.16); kit.lamp(x, yb + 2.05, z, 0.36, 26);
    }
    // iron handrails: down each cheek and down the middle of the flight
    tint(Mt, IRON);
    for (const u of [s0 + 0.12, s1 - 0.12, UC - 0.04]) {
      const top = fr.P(u, DOOR[0] + 0.9, -(LAND - 0.1)), bot = fr.P(u, 0.9, -(END - 0.15));
      beam(Mt, top, bot, 0.05, 0.05);
      for (const q of [top, bot]) addG(Mt, kit.cyl(0.025, 0.025, 0.9, q[0], q[1] - 0.9, q[2], 4));
    }
    // landing railings along the cheek walls
    for (const u of [s0 - cw / 2, s1 + cw / 2]) beam(Mt, fr.P(u, DOOR[0] + 1.35, -0.05), fr.P(u, DOOR[0] + 1.35, -(LAND - 0.55)), 0.05, 0.05);
    for (const u of [s0 - cw / 2, s1 + cw / 2]) addG(Mt, kit.cyl(0.025, 0.025, 0.9, ...fr.P(u, DOOR[0] + 0.45, -0.9), 4));
    // block the stair and landing
    const c0 = fr.P(s0 - cw, 0, 0), c1 = fr.P(s1 + cw, 0, -END);
    kit.collideBox((c0[0] + c1[0]) / 2, (c0[2] + c1[2]) / 2, Math.abs(c1[0] - c0[0]), Math.abs(c1[2] - c0[2]), 0, 1.4);
  }

  // ---------------------------------------------------------------- roof: penthouses, exhaust stacks, the front vent
  {
    const pent = (x0, x1, z0, z1, h, louv) => {
      tint(Bk, BUFF); bx(Bk, x0, x1, ROOF - 0.1, ROOF + h, z0, z1);
      tint(Tr, STONE); bx(Tr, x0 - 0.1, x1 + 0.1, ROOF + h, ROOF + h + 0.25, z0 - 0.1, z1 + 0.1);
      tint(Tr, ROOFC); bx(Tr, x0 + 0.05, x1 - 0.05, ROOF + h + 0.25, ROOF + h + 0.3, z0 + 0.05, z1 - 0.05);
      tint(Mt, LOUV);
      for (const [x, z, w, d] of louv) bx(Mt, x - w / 2, x + w / 2, ROOF + 0.9, ROOF + h - 0.7, z - d / 2, z + d / 2);
    };
    pent(204.5, 216.5, -52, -41, 4.2, [[204.45, -46.5, 0.12, 6], [210.5, -40.95, 7, 0.12]]);
    pent(205.5, 215.5, 9, 18, 3.4, [[205.45, 13.5, 0.12, 5], [210.5, 18.05, 6, 0.12]]);
    pent(229, 236, -16.5, -10, 2.8, [[232.5, -9.95, 4, 0.12]]);
    tint(Mt, GALV);
    for (const [x, z, h] of [[207, -30, 4.6], [210, -30, 4.6], [213, -30, 4.6], [216, -30, 4.6], [207, -26, 3.8], [210, -26, 3.8], [213, -26, 3.8],
      [208, 24, 3.4], [212, 24, 3.4], [239, -14.5, 3.2], [241.5, -14.5, 3.2]]) {
      addG(Mt, kit.cyl(0.32, 0.36, h, x, ROOF, z, 8));
      addG(Mt, kit.cyl(0.4, 0.4, 0.12, x, ROOF + h - 0.5, z, 8));
    }
    tint(Bk, BUFF); bx(Bk, 164.75, 165.3, ROOF, 24.9, -30.9, -30.35);
    tint(Tr, STONE); bx(Tr, 164.68, 165.37, 24.9, 25.02, -30.97, -30.28);
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137759337');
  kit.collidePoly(fp ? fp.outer : R, CT);
  const brick = kit.material({ color: '#ffffff', kind: 0, top: '#f6f3ee', y0: 4, y1: 22, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, vertexColors: true, rough: 0.55, metal: 0.4 });
  const fin = (M) => {
    if (M.t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  return { object: group };
}
