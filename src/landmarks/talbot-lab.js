// Talbot Laboratory, on the west side of the Bardeen (Engineering) Quad, between Wright Street and the Quad lawn;
// named for Arthur Newell Talbot. Georgian Revival in dark red brick with buff limestone dressings, a flat roof
// behind a plain projecting cornice. Modelled from photos of the long east (Quad) front:
//  - four storeys of thirteen bays on a limestone water table; rectangular white multi-pane windows on the two lower
//    floors with limestone sills; a limestone belt course; above it each bay is one tall limestone-framed panel: a
//    third-floor window standing on the belt, a plain limestone spandrel, and a round-arched top-floor window with a
//    keystone; limestone quoins (long and short blocks) at the corners;
//  - the three-bay centre pavilion: four limestone pilasters with block capitals rise from the belt to a limestone
//    frieze, a deeper cornice and a raised attic carrying a carved cartouche on scrolled shoulders; a tall arched
//    stair window over a stone apron in the middle; narrow windows with three-block limestone lintels, a keystone and
//    a carved shield panel in the side bays; below, the entrance: two Ionic columns in front of a limestone frame with
//    a glazed double door and transom, under a small entablature, up five steps between stone cheeks; narrow windows
//    with full limestone surrounds and three-block lintels either side;
//  - a secondary door with a stoop and railing in the first bay north of the pavilion, and the clipped hedges that run
//    along the foot of the front.
// The other faces carry the same window rhythm, belt, cornice and quoins. The block is a ring of four-storey wings
// round a central high-bay laboratory (flat roof with a glazed monitor); the light court and narrow slots of the OSM
// outline are open above a one-storey infill. A one-storey brick service annex stands off the south side.
export const meta = { name: 'Talbot Laboratory', osm: ['w137624127'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  let seed = 4127;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- palette and material buckets
  const LIME = '#d8cab3', SHADE = '#a39888', WHITE = '#ebe8e0', DOOR = '#2c2622', IRON = '#1b1c1e', GLASS = '#1d262b', MULCH = '#4a3526';
  const TAR = '#5c5e60', METAL = '#7e8388', STEP = '#c3bcae', BRICKCAP = '#8a7f72';
  const mk = (hex) => ({ g: [], t: [], c: [], cur: lin(hex), gt: null, def: lin(hex) });
  const Bk = mk('#ffffff'), St = mk(LIME), Gl = mk(GLASS), Rf = mk(TAR);   // brick, limestone+paint, glass+iron, roof
  function paint(M, col, fn) { const o = M.cur, og = M.gt; M.cur = M.gt = typeof col === 'string' ? lin(col) : col; fn(); M.cur = o; M.gt = og; }
  const put = (M, g) => { if (M.gt) g.userData.tint = M.gt; M.g.push(g); return g; };
  const LIMEc = lin(LIME);
  const stoneT = () => { const k = 0.92 + rnd() * 0.12; return LIMEc.map(v => v * k); };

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
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), g = new THREE.BoxGeometry(a, b, P.distanceTo(Q));
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return put(M, g);
  }
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal; u runs along the wall,
  // dep is depth behind the face (negative = in front of it).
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
  const fq = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  const wbeam = (M, fr, p, q, a, b) => beam(M, fr.P(p[0], p[1], -p[2]), fr.P(q[0], q[1], -q[2]), a, b);
  // cylinder whose axis runs along the wall normal, centred zc in front of the face (sx, sy scale the section)
  function wcyl(M, fr, r, len, u, y, zc, seg = 8, sx = 1, sy = 1) {
    const g = new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2).scale(sx, sy, 1).translate(u, y, zc); g.applyMatrix4(fr.m); return put(M, g);
  }
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, n = h.n || 6, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new V2(u, y)));
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); return put(M, g); }
  // Wall face [u0,u1,y0,y1] with real openings: reveals to depth D (in the wall's material or h.revealM), glass at the back.
  function wall(fr, outline, holes, D = 0.22, M = Bk) {
    const [u0, u1, y0, y1] = outline;
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new V2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); put(M, g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, Dh = h.D ?? D, RM = h.revealM || M;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      const go = () => { for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(RM, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], Dh), fr.P(a[0], a[1], Dh), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      } };
      if (h.tint) paint(RM, h.tint, go); else go();
      if (!h.noGlass) flat(Gl, fr, p, Dh);
    }
  }
  // flat half-annulus z in front of the face (z < 0: behind it), with its outer edge run back to the wall
  function band(M, fr, u, ys, r0, r1, z, n = 6, edge = true) {
    const A = (r, t, zz) => fr.P(u + Math.cos(t) * r, ys + Math.sin(t) * r, -zz);
    for (let i = 0; i < n; i++) {
      const t0 = i / n * Math.PI, t1 = (i + 1) / n * Math.PI, tm = (t0 + t1) / 2;
      quad(M, A(r0, t0, z), A(r1, t0, z), A(r1, t1, z), A(r0, t1, z), fr.n);
      if (edge) quad(M, A(r1, t0, z), A(r1, t1, z), A(r1, t1, 0), A(r1, t0, 0), [fr.d[0] * Math.cos(tm), Math.sin(tm), fr.d[2] * Math.cos(tm)]);
    }
  }
  // thin flat bar between two wall-space points at depth dep
  function bar2(M, fr, p0, p1, w, dep) {
    const du = p1[0] - p0[0], dv = p1[1] - p0[1], l = Math.hypot(du, dv), ou = -dv / l * w / 2, ov = du / l * w / 2;
    quad(M, fr.P(p0[0] + ou, p0[1] + ov, dep), fr.P(p1[0] + ou, p1[1] + ov, dep), fr.P(p1[0] - ou, p1[1] - ov, dep), fr.P(p0[0] - ou, p0[1] - ov, dep), fr.n);
  }
  // white-painted multi-pane sash: frame, muntins (cols) and glazing bars (rows ~rowH apart); an arched head gets a
  // transom at the springing line, a curved frame and radial bars in the fanlight
  function sash(fr, h, D, cols = 4, rowH = 0.55) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.08, mt = 0.05;
    paint(St, WHITE, () => {
      const q = (u0, u1, y0, y1) => fq(St, fr, u0, u1, y0, y1, dep);
      q(a, a + t, h.y0, h.y1); q(b - t, b, h.y0, h.y1); q(a + t, b - t, h.y0, h.y0 + t);
      const top = h.arch ? h.y1 - 0.045 : h.y1 - t, bot = h.y0 + t;
      if (h.arch) { q(a + t, b - t, h.y1 - 0.045, h.y1 + 0.045); band(St, fr, h.u, h.y1, h.w / 2 - t, h.w / 2, -dep, h.n || 6, false); }
      else q(a + t, b - t, top, h.y1);
      for (let i = 1; i < cols; i++) { const u = a + (b - a) * i / cols; q(u - mt / 2, u + mt / 2, bot, top); }
      const rows = Math.max(1, Math.round((top - bot) / rowH));
      for (let j = 1; j < rows; j++) { const y = bot + (top - bot) * j / rows; q(a + t, b - t, y - mt / 2, y + mt / 2); }
      if (h.arch) {
        const r = h.w / 2 - t, c = [h.u, h.y1 + 0.045];
        for (const ang of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) bar2(St, fr, c, [h.u + Math.cos(ang) * r, h.y1 + Math.sin(ang) * r], mt, dep);
      }
    });
  }
  const opening = (fr, holes, h, cols, rowH) => { holes.push(h); sash(fr, h, h.D ?? 0.22, cols, rowH); return h; };
  // tapered keystone (bottom width wb, top wt, height h) standing z in front of the wall
  function keystone(fr, u, y0, wb, wt, h, z) {
    const P = (uu, y, zz) => fr.P(uu, y, -zz), y1 = y0 + h;
    const a0 = u - wb / 2, b0 = u + wb / 2, a1 = u - wt / 2, b1 = u + wt / 2;
    quad(St, P(a0, y0, z), P(b0, y0, z), P(b1, y1, z), P(a1, y1, z), fr.n);
    quad(St, P(a1, y1, 0), P(b1, y1, 0), P(b1, y1, z), P(a1, y1, z), [0, 1, 0]);
    quad(St, P(a0, y0, 0), P(a0, y0, z), P(a1, y1, z), P(a1, y1, 0), [-fr.d[0], -0.2, -fr.d[2]]);
    quad(St, P(b0, y0, 0), P(b0, y0, z), P(b1, y1, z), P(b1, y1, 0), [fr.d[0], -0.2, fr.d[2]]);
  }
  // flat lintel of three limestone blocks (two side voussoirs and a taller key) over an opening of width w
  function lintel3(fr, u, y0, w) {
    paint(St, LIME, () => {
      for (const s of [-1, 1]) pb(St, fr, u + s * (w / 2 - 0.02) - 0.16, u + s * (w / 2 - 0.02) + 0.16, y0, y0 + 0.42, 0, 0.05, 'ftlr');
      pb(St, fr, u - 0.16, u + 0.16, y0, y0 + 0.55, 0, 0.06, 'ftlr');
    });
  }
  // collision box from a wall-space rectangle (all walls are axis-aligned)
  function colW(fr, u0, u1, z0, z1, h) {
    const a = fr.P(u0, 0, -z0), b = fr.P(u1, 0, -z1);
    kit.collideBox((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.abs(a[0] - b[0]), Math.abs(a[2] - b[2]), 0, h);
  }

  // ---------------------------------------------------------------- levels (m above grade)
  const WT1 = 0.85;                                  // top of the limestone water table (entrance floor level)
  const F1 = [0.95, 2.85], F2 = [4.0, 6.65];         // first- and second-floor windows
  const BELT0 = 7.65, BELT1 = 8.1;                   // belt course; the third-floor windows stand on it
  const F3T = 10.8, F4S = 12.0, SPR = 14.2;          // third-floor head, top-floor sill, springing of the arches
  const WW = 1.9, SW = 0.2, SZ = 0.05;               // window width, surround width and projection
  const WTOP = 17.3, CORN = 18.0, DECK = 17.9;       // top of the brick, top of the cornice, roof deck
  const BAY = 3.95;                                  // bay spacing
  const QN = 36, QH = (WTOP - WT1) / QN, QL = 0.95, QS = 0.65, QP = 0.045;   // quoins

  // ---------------------------------------------------------------- plan (the OSM outline, squared up)
  const RING = [[-59.35, -529.3], [-59.35, -472.55], [-89.15, -472.55], [-89.15, -486.35], [-95.05, -486.35], [-95.05, -473.8],
    [-107.85, -473.8], [-107.85, -472.35], [-123.95, -472.35], [-123.95, -529.8], [-108.65, -529.8], [-108.65, -508.65],
    [-102.1, -508.65], [-102.1, -520.5], [-106.35, -520.5], [-106.35, -530.0], [-77.5, -530.0], [-77.5, -521.3], [-75.0, -521.3],
    [-75.0, -529.3]];
  const NV = RING.length;
  let A2 = 0; for (let i = 0; i < NV; i++) { const a = RING[i], b = RING[(i + 1) % NV]; A2 += a[0] * b[1] - b[0] * a[1]; }
  const sg = Math.sign(A2);
  const segs = [];
  for (let i = 0; i < NV; i++) {
    const a = RING[i], b = RING[(i + 1) % NV], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, nx = sg * ez, nz = -sg * ex;
    const o = sg > 0 ? b : a;
    segs.push({ i, L, nx, nz, v0: sg > 0 ? (i + 1) % NV : i, v1: sg > 0 ? i : (i + 1) % NV, fr: frame(o[0], o[1], nx, nz) });
  }
  const QUOIN = new Set([0, 1, 5, 8, 9]);            // NE, SE, the south-notch corner, SW, NW

  // ---------------------------------------------------------------- bays
  // Regular bay: first- and second-floor windows with sills; above the belt a limestone-framed panel of third-floor
  // window, spandrel and arched top-floor window with a keystone. dense = the Quad front's finer glazing.
  function regularBay(fr, holes, u, o = {}) {
    const cols = o.dense ? 4 : 3, rowH = o.dense ? 0.55 : 0.72, hw = WW / 2;
    if (!o.noF1) {
      opening(fr, holes, { u, w: WW, y0: F1[0], y1: F1[1] }, cols, rowH);
      paint(St, stoneT(), () => pb(St, fr, u - hw - 0.1, u + hw + 0.1, WT1, F1[0], 0, 0.15, 'ftlr'));
    }
    opening(fr, holes, { u, w: WW, y0: F2[0], y1: F2[1] }, cols, rowH);
    paint(St, stoneT(), () => pb(St, fr, u - hw - 0.1, u + hw + 0.1, F2[0] - 0.12, F2[0], 0, 0.1, 'ftblr'));
    opening(fr, holes, { u, w: WW, y0: BELT1, y1: F3T, revealM: St, tint: LIME }, cols, rowH);
    opening(fr, holes, { u, w: WW, y0: F4S, y1: SPR, arch: true, n: 6, revealM: St, tint: LIME }, cols, rowH);
    paint(St, LIME, () => {
      pb(St, fr, u - hw - SW, u - hw, BELT1, SPR, 0, SZ, 'flr'); pb(St, fr, u + hw, u + hw + SW, BELT1, SPR, 0, SZ, 'flr');
      band(St, fr, u, SPR, hw, hw + SW, SZ, 6);
      pb(St, fr, u - hw, u + hw, F3T, F4S, 0, 0.03, 'f');                       // spandrel
      pb(St, fr, u - hw, u + hw, F4S - 0.1, F4S, 0, 0.09, 'ftb');              // top-floor sill
      keystone(fr, u, SPR + hw + SW - 0.06, 0.3, 0.42, 0.66, 0.08);
    });
  }
  // plain bay for the light courts and the slot: three rectangular windows with sills, coarse sash
  function courtBay(fr, holes, u) {
    for (const [y0, y1] of [[4.7, 6.65], [8.3, 10.8], [12.0, 14.6]]) {
      opening(fr, holes, { u, w: 1.5, y0, y1 }, 2, 1.25);
      paint(St, stoneT(), () => pb(St, fr, u - 0.85, u + 0.85, y0 - 0.1, y0, 0, 0.07, 'ft'));
    }
  }
  const spaced = (L, m0, m1) => {
    const span = L - m0 - m1; if (span < 0) return [];
    const n = Math.floor(span / BAY + 1e-6) + 1, u0 = m0 + (span - (n - 1) * BAY) / 2, out = [];
    for (let k = 0; k < n; k++) out.push(u0 + k * BAY);
    return out;
  };
  function quoins(S) {
    const { fr, L } = S;
    for (const atStart of [true, false]) {
      const v = atStart ? S.v0 : S.v1; if (!QUOIN.has(v)) continue;
      for (let k = 0; k < QN; k++) {
        const y0 = WT1 + k * QH, y1 = y0 + QH, long = (k % 2 === 0) === atStart, w = long ? QL : QS;
        paint(St, stoneT(), () => {
          if (atStart) pb(St, fr, -QP, w, y0, y1, 0, QP, long ? 'ftlr' : 'flr');
          else pb(St, fr, L - w, L, y0, y1, 0, QP, long ? 'ftl' : 'fl');
        });
      }
    }
  }

  // ---------------------------------------------------------------- the Quad (east) front
  function eastFront(S) {
    const { fr, L } = S, uc = L / 2, holes = [], uD = uc + 8.2;
    for (const k of [8.2, 12.15, 16.1, 20.05, 24.0]) for (const s of [-1, 1]) regularBay(fr, holes, uc + s * k, { dense: true, noF1: uc + s * k === uD });
    // secondary door in the first bay north of the pavilion, with a stoop, steps down to the south and an iron rail
    {
      const d = { u: uD, w: 1.25, y0: WT1, y1: 3.05, D: 0.3, noGlass: true }; holes.push(d);
      paint(St, LIME, () => {
        pb(St, fr, uD - 0.85, uD - 0.625, WT1, 3.05, 0, 0.07, 'flr'); pb(St, fr, uD + 0.625, uD + 0.85, WT1, 3.05, 0, 0.07, 'flr');
        pb(St, fr, uD - 0.95, uD + 0.95, 3.05, 3.4, 0, 0.1, 'ftblr');
      });
      paint(St, DOOR, () => fq(St, fr, uD - 0.625, uD + 0.625, WT1, 3.05, 0.29));
      for (const s of [-1, 1]) flat(Gl, fr, [[uD + s * 0.31 - 0.2, 1.55], [uD + s * 0.31 + 0.2, 1.55], [uD + s * 0.31 + 0.2, 2.75], [uD + s * 0.31 - 0.2, 2.75]], 0.28);
      paint(St, STEP, () => {
        pb(St, fr, uD - 0.95, uD + 1.0, 0, WT1 + 0.03, 0, 1.35, 'ftlr');
        for (let i = 1; i <= 4; i++) pb(St, fr, uD - 0.95 - i * 0.3, uD - 0.95 - (i - 1) * 0.3, 0, WT1 - i * 0.17, 0.1, 1.35, 'ftl');
      });
      paint(Gl, IRON, () => {
        const zr = 1.28, yT = WT1 + 0.9;
        wbeam(Gl, fr, [uD + 1.0, yT, zr], [uD - 0.95, yT, zr], 0.05, 0.05);
        wbeam(Gl, fr, [uD - 0.95, yT, zr], [uD - 2.15, yT - 0.68, zr], 0.05, 0.05);
        for (const [u, y] of [[uD + 0.97, WT1], [uD - 0.95, WT1], [uD - 2.12, 0.17]]) wbeam(Gl, fr, [u, y, zr], [u, y < 0.5 ? yT - 0.66 : yT, zr], 0.045, 0.045);
      });
      colW(fr, uD - 2.2, uD + 1.0, 0, 1.35, WT1);
    }
    pavilion(fr, holes, uc);
    wall(fr, [0, L, 0.1, WTOP], holes, 0.22);
    // clipped hedges along the foot of the front: a mulch strip planted with a row of overlapping dark leafy bushes
    paint(St, MULCH, () => {
      for (const [u0, u1] of [[0.9, uc - 2.6], [uc + 16.4, L - 0.9]]) {
        pb(St, fr, u0 - 0.15, u1 + 0.15, 0, 0.05, 0.2, 1.7, 'ft');
        const n = Math.max(2, Math.round((u1 - u0) / 0.7));
        for (let i = 0; i <= n; i++) {
          const p = fr.P(u0 + 0.35 + (u1 - u0 - 0.7) * i / n, 0, -(0.95 + Math.sin(i * 2.7) * 0.05));
          kit.shrub(p[0], 0.04, p[2], 1.05 + Math.sin(i * 1.9) * 0.05, 1.15, [0.88, 0.96, 0.86]);
        }
        colW(fr, u0, u1, 0.35, 1.55, 1.1);
      }
    });
  }

  // centre pavilion: pilasters, frieze, cornice, attic and cartouche above the belt; entrance and side bays below
  function pavilion(fr, holes, uc) {
    const PC0 = 16.25, PC1 = 16.6, PZ = 0.25;
    paint(St, LIME, () => {
      for (const [a, b] of [[-5.65, -4.6], [-2.7, -1.6], [1.6, 2.7], [4.6, 5.65]]) {
        pb(St, fr, uc + a, uc + b, BELT1, PC0, 0, PZ, 'flr');
        pb(St, fr, uc + a - 0.07, uc + b + 0.07, BELT1, BELT1 + 0.4, 0, PZ + 0.05, 'ftlr');   // base
        pb(St, fr, uc + a - 0.06, uc + b + 0.06, PC0, PC0 + 0.12, 0, PZ + 0.06, 'ftblr');   // capital: necking
        pb(St, fr, uc + a - 0.1, uc + b + 0.1, PC0 + 0.12, PC1, 0, PZ + 0.1, 'ftblr');      // abacus
      }
      pb(St, fr, uc - 5.75, uc + 5.75, PC1, 16.95, 0, PZ + 0.02, 'fblr');                  // architrave
      pb(St, fr, uc - 5.75, uc + 5.75, 16.95, WTOP, 0, PZ, 'flr');                          // frieze
      for (const [a0, b0] of [[-5.65, -4.6], [-2.7, -1.6], [1.6, 2.7], [4.6, 5.65]]) wcyl(St, fr, 0.2, 0.06, uc + (a0 + b0) / 2, 17.12, PZ + 0.03, 10);   // roundels
      pb(St, fr, uc - 5.9, uc + 5.9, WTOP, 17.5, 0, 0.45, 'fblr');                          // bed mould
      pb(St, fr, uc - 6.1, uc + 6.1, 17.5, 17.92, 0, 0.78, 'ftblr');                        // corona
      pb(St, fr, uc - 6.0, uc + 6.0, 17.92, 18.15, -0.4, 0.68, 'ftlr');                     // cymatium
      // attic with coping, raised end blocks and the central cartouche on scrolled shoulders
      pb(St, fr, uc - 5.75, uc + 5.75, 18.15, 18.85, -0.7, 0.3, 'ftlrk');
      pb(St, fr, uc - 5.85, uc + 5.85, 18.85, 19.0, -0.78, 0.38, 'ftblrk');
      pb(St, fr, uc - 1.55, uc + 1.55, 19.0, 19.18, -0.6, 0.33, 'ftlrk');
      {
        const P = (u, y, z) => fr.P(u, y, -z), y0 = 19.18, y1 = 19.5, z0 = -0.5, z1 = 0.3;
        quad(St, P(uc - 1.45, y0, z1), P(uc + 1.45, y0, z1), P(uc + 0.55, y1, z1), P(uc - 0.55, y1, z1), fr.n);
        quad(St, P(uc - 0.55, y1, z0), P(uc + 0.55, y1, z0), P(uc + 0.55, y1, z1), P(uc - 0.55, y1, z1), [0, 1, 0]);
        for (const s of [-1, 1]) quad(St, P(uc + s * 1.45, y0, z0), P(uc + s * 1.45, y0, z1), P(uc + s * 0.55, y1, z1), P(uc + s * 0.55, y1, z0), [fr.d[0] * s, 1.2, fr.d[2] * s]);
        for (const s of [-1, 1]) wcyl(St, fr, 0.15, 0.6, uc + s * 0.95, y0 + 0.17, -0.05, 8);   // scrolls
        wcyl(St, fr, 0.4, 0.36, uc, 19.86, 0.02, 14, 0.92, 1.0);                               // cartouche
        wcyl(St, fr, 0.27, 0.1, uc, 19.86, 0.23, 12, 0.92, 1.0);                               // its raised face
        pb(St, fr, uc - 0.2, uc + 0.2, 20.2, 20.36, -0.14, 0.18, 'ftlrk');                     // crest
      }
    });

    // --- centre bay: stair window over a stone apron
    paint(St, LIME, () => {
      pb(St, fr, uc - 1.2, uc + 1.2, BELT1, 9.9, 0, 0.04, 'flr');
      pb(St, fr, uc - 0.85, uc + 0.85, 8.45, 9.55, 0.04, 0.08, 'ftblr');
      pb(St, fr, uc - 1.2, uc + 1.2, 9.9, 10.0, 0, 0.11, 'ftblr');
      pb(St, fr, uc - 1.08, uc - 0.9, 10.0, 14.25, 0, SZ, 'flr'); pb(St, fr, uc + 0.9, uc + 1.08, 10.0, 14.25, 0, SZ, 'flr');
      band(St, fr, uc, 14.25, 0.9, 1.08, SZ, 8);
      keystone(fr, uc, 15.27, 0.32, 0.46, 0.7, 0.09);
    });
    opening(fr, holes, { u: uc, w: 1.8, y0: 10.0, y1: 14.25, arch: true, n: 8, revealM: St, tint: LIME }, 4, 0.6);
    // --- side bays (between the inner and outer pilasters)
    for (const s of [-1, 1]) {
      const u = uc + s * 3.65, w = 1.1;
      opening(fr, holes, { u, w, y0: 8.35, y1: 10.3 }, 2, 0.5);
      opening(fr, holes, { u, w, y0: 12.4, y1: 14.55 }, 2, 0.5);
      opening(fr, holes, { u, w, y0: F2[0], y1: 6.0 }, 2, 0.5);
      opening(fr, holes, { u, w, y0: F1[0], y1: 2.8 }, 2, 0.5);
      paint(St, LIME, () => {
        pb(St, fr, u - 0.65, u + 0.65, 8.22, 8.35, 0, 0.09, 'ftblr');
        pb(St, fr, u - 0.65, u + 0.65, 12.28, 12.4, 0, 0.09, 'ftblr');
        pb(St, fr, u - 0.65, u + 0.65, F2[0] - 0.12, F2[0], 0, 0.09, 'ftblr');
        pb(St, fr, u - 0.16, u + 0.16, 10.3, 10.68, 0, 0.06, 'ftlr');                 // keystone
        // F1: full limestone architrave
        pb(St, fr, u - w / 2 - 0.22, u - w / 2, F1[0] - 0.1, 2.8, 0, 0.07, 'flr'); pb(St, fr, u + w / 2, u + w / 2 + 0.22, F1[0] - 0.1, 2.8, 0, 0.07, 'flr');
        pb(St, fr, u - w / 2 - 0.22, u + w / 2 + 0.22, 2.8, 3.05, 0, 0.07, 'ftlr');
        pb(St, fr, u - w / 2 - 0.3, u + w / 2 + 0.3, 3.05, 3.15, 0, 0.12, 'ftblr');
        pb(St, fr, u - w / 2 - 0.22, u + w / 2 + 0.22, WT1, F1[0], 0, 0.15, 'ftlr');
      });
      lintel3(fr, u, 14.55, w); lintel3(fr, u, 6.0, w);
      shield(fr, u, 10.85);
    }
    // --- entrance: a recessed porch between limestone antae with two Ionic columns in antis on pedestals that flank
    // the steps, a glazed double door and transom at the back, a small entablature and blocking course
    const PW = 1.85, PD = 1.1, ET = 5.97, DT = 4.45, CU = 1.45, DW = 0.82;
    holes.push({ u: uc, w: 2 * PW, y0: WT1, y1: ET, D: PD, revealM: St, tint: SHADE, noGlass: true });
    {
      const fb = frame(fr.P(0, 0, PD)[0], fr.P(0, 0, PD)[2], fr.n[0], fr.n[2]);
      const door = { u: uc, w: 2 * DW, y0: WT1, y1: DT, D: 0.12, revealM: St, tint: SHADE, noGlass: true };
      paint(St, SHADE, () => wall(fb, [uc - PW, uc + PW, WT1, ET], [door], 0.12, St));
      paint(St, LIME, () => {                                                                     // door architrave
        for (const s of [-1, 1]) pb(St, fb, uc + s * DW - (s > 0 ? 0 : 0.2), uc + s * DW + (s > 0 ? 0.2 : 0), WT1, DT, 0, 0.06, 'flr');
        pb(St, fb, uc - DW - 0.28, uc + DW + 0.28, DT, DT + 0.28, 0, 0.1, 'ftblr');
      });
      paint(St, DOOR, () => { fq(St, fb, uc - DW, uc + DW, WT1, 3.4, 0.11); fq(St, fb, uc - 0.03, uc + 0.03, WT1, 3.4, 0.1); });
      paint(St, SHADE, () => pb(St, fb, uc - DW, uc + DW, 3.4, 3.52, -0.11, 0, 'fb'));
      for (const s of [-1, 1]) flat(Gl, fb, [[uc + s * 0.41 - 0.26, 1.5], [uc + s * 0.41 + 0.26, 1.5], [uc + s * 0.41 + 0.26, 3.18], [uc + s * 0.41 - 0.26, 3.18]], 0.1);
      flat(Gl, fb, [[uc - DW, 3.52], [uc + DW, 3.52], [uc + DW, DT], [uc - DW, DT]], 0.12);
      paint(Gl, IRON, () => {
        for (const du of [-0.41, 0, 0.41]) fq(Gl, fb, uc + du - 0.02, uc + du + 0.02, 3.52, DT, 0.1);
        fq(Gl, fb, uc - DW, uc + DW, 3.97, 4.01, 0.1);
      });
    }
    paint(St, LIME, () => {
      for (const s of [-1, 1]) {
        const a = uc + s * PW, b = uc + s * (PW + 0.45), u0 = Math.min(a, b), u1 = Math.max(a, b);
        pb(St, fr, u0, u1, 0.6, ET - 0.3, 0, 0.12, 'flr');                                        // antae
        pb(St, fr, u0 - 0.04, u1 + 0.04, ET - 0.3, ET, 0, 0.18, 'ftblr');                         // anta capitals
      }
      pb(St, fr, uc - 2.45, uc + 2.45, ET, 6.75, 0, 0.62, 'fblr');                               // architrave + frieze
      pb(St, fr, uc - 2.6, uc + 2.6, 6.75, 7.02, 0, 0.78, 'ftblr');                              // cornice
      pb(St, fr, uc - 2.3, uc + 2.3, 7.02, BELT0, 0, 0.1, 'ftlr');                               // blocking course
    });
    // columns on pedestals that run down beside the steps
    const CZ = 0.18, PZ0 = -0.25, PZ1 = 0.58;
    paint(St, LIME, () => {
      for (const s of [-1, 1]) {
        const cu = uc + s * CU, [x, , z] = fr.P(cu, 0, -CZ);
        pb(St, fr, cu - 0.36, cu + 0.36, 0, WT1 + 0.12, PZ0, PZ1, 'ftlr');
        pb(St, fr, cu - 0.4, cu + 0.4, WT1 + 0.12, WT1 + 0.24, PZ0, PZ1 + 0.04, 'ftblr');
        cyl(St, 0.27, 0.29, 0.13, x, WT1 + 0.24, z, 12);
        cyl(St, 0.19, 0.23, ET - 0.42 - WT1 - 0.37, x, WT1 + 0.37, z, 12, true);
        cyl(St, 0.26, 0.2, 0.13, x, ET - 0.42, z, 12);
        for (const t of [-1, 1]) wcyl(St, fr, 0.1, 0.56, cu + t * 0.27, ET - 0.2, CZ, 8);        // volutes
        bx(St, x - 0.34, x + 0.34, ET - 0.29, ET - 0.2, z - 0.34, z + 0.34);
        bx(St, x - 0.35, x + 0.35, ET - 0.12, ET, z - 0.35, z + 0.35);
        colW(fr, cu - 0.4, cu + 0.4, PZ0, PZ1, 6);
      }
    });
    // landing and four steps between the pedestals
    const SU = CU - 0.36, S0 = 0.5;
    paint(St, STEP, () => {
      pb(St, fr, uc - SU, uc + SU, 0, WT1 + 0.03, 0, S0, 'ft');                                  // landing (clear of the water table)
      for (let i = 1; i <= 4; i++) pb(St, fr, uc - SU, uc + SU, 0, WT1 - i * 0.17, S0 + (i - 1) * 0.32, S0 + i * 0.32, 'ftlr');
    });
    colW(fr, uc - SU, uc + SU, 0, S0 + 1.28, WT1);
  }
  // carved shield (cartouche) panel between the side-bay windows
  function shield(fr, u, y0) {
    const pts = [];
    const H = 1.15, Wd = 0.8;
    pts.push([u, y0]);
    for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push([u + Wd / 2 * Math.sin(t * Math.PI / 2), y0 + H * 0.62 * (1 - Math.cos(t * Math.PI / 2)) ]); }
    pts.push([u + Wd / 2 + 0.08, y0 + H * 0.85], [u + Wd / 2 - 0.06, y0 + H], [u - Wd / 2 + 0.06, y0 + H], [u - Wd / 2 - 0.08, y0 + H * 0.85]);
    for (let i = 5; i >= 1; i--) { const t = i / 5; pts.push([u - Wd / 2 * Math.sin(t * Math.PI / 2), y0 + H * 0.62 * (1 - Math.cos(t * Math.PI / 2))]); }
    paint(St, LIME, () => {
      const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: 0.08, bevelEnabled: false, curveSegments: 1 });
      g.applyMatrix4(fr.m); put(St, g);
      pb(St, fr, u - 0.48, u + 0.48, y0 + H - 0.02, y0 + H + 0.12, 0, 0.12, 'ftblr');           // scroll bar on top
      pb(St, fr, u - 0.2, u + 0.2, y0 + 0.3, y0 + 0.75, 0.08, 0.12, 'ftblr');                    // boss
    });
  }

  // ---------------------------------------------------------------- the other faces
  // segment index -> treatment; 'reg' = regular exterior bays, 'court' = light court / slot, 'plain' = blank brick
  const KIND = { 0: 'east', 1: 'reg', 2: 'reg', 3: 'reg', 4: 'reg', 5: 'reg', 6: 'plain', 7: 'reg', 8: 'reg', 9: 'reg',
    10: 'court', 11: 'court', 12: 'court', 13: 'court', 14: 'plain', 15: 'reg', 16: 'plain', 17: 'plain', 18: 'plain', 19: 'reg' };
  for (const S of segs) {
    S.qs = QUOIN.has(S.v0); S.qe = QUOIN.has(S.v1);
    const k = KIND[S.i], { fr, L } = S;
    if (k === 'east') eastFront(S);
    else if (k === 'reg') {
      const holes = [];
      const m0 = S.qs ? 3.9 : 2.5, m1 = S.qe ? 3.9 : 2.5;
      // south face behind the service annex: no first-floor windows where the annex stands (u < 15.3)
      for (const u of spaced(L, m0, m1)) regularBay(fr, holes, u, { noF1: S.i === 1 && u < 16.2 });
      wall(fr, [0, L, 0.1, WTOP], holes, 0.22);
    } else if (k === 'court') {
      const holes = [];
      // windows only on the court proper (the slot part of the west side stays blank)
      const us = S.i === 10 ? spaced(L, 1.3, 9.9) : spaced(L, 1.2, 1.2);
      for (const u of us) courtBay(fr, holes, u);
      wall(fr, [0, L, 0.1, WTOP], holes, 0.2);
    } else wall(fr, [0, L, 0.1, WTOP], [], 0.2);
    quoins(S);
  }

  // ---------------------------------------------------------------- bands round the outline: water table, belt, cornice
  // A band is the outline offset by `off`, from y0 to y1: outer face, top and bottom (out to the wall line or `inner`).
  function ringBand(M, ring, y0, y1, off, o = {}) {
    const R = kit.offset(ring, off), I = o.inner != null ? kit.offset(ring, o.inner) : ring, B = o.binner != null ? kit.offset(ring, o.binner) : ring, n = ring.length;
    let A = 0; for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
    const s = Math.sign(A);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = R[i], b = R[j], ex = b[0] - a[0], ez = b[1] - a[1], nn = [s * ez, 0, -s * ex];
      quad(M, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], nn);
      if (o.top !== false) quad(M, [I[i][0], y1, I[i][1]], [I[j][0], y1, I[j][1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [0, 1, 0]);
      if (o.bot !== false) quad(M, [B[i][0], y0, B[i][1]], [B[j][0], y0, B[j][1]], [b[0], y0, b[1]], [a[0], y0, a[1]], [0, -1, 0]);
      if (o.innerFace) quad(M, [I[i][0], y0, I[i][1]], [I[j][0], y0, I[j][1]], [I[j][0], y1, I[j][1]], [I[i][0], y1, I[i][1]], [-nn[0], 0, -nn[2]]);
    }
  }
  paint(St, LIME, () => {
    ringBand(St, RING, -0.4, 0.7, 0.08, { bot: false, top: false });
    ringBand(St, RING, 0.7, WT1, 0.13);
    ringBand(St, RING, BELT0, BELT1, 0.1);
    ringBand(St, RING, WTOP, 17.5, 0.1, { top: false });
    ringBand(St, RING, 17.5, 17.8, 0.38);
    ringBand(St, RING, 17.8, CORN, 0.3, { inner: -0.35, bot: false, innerFace: true });
  });

  // ---------------------------------------------------------------- roof: flat deck, the high-bay monitor
  function deck(M, ring, y) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new V2(x, -z))));
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return put(M, g);
  }
  deck(Rf, kit.offset(RING, -0.35), DECK);
  {
    const x0 = -93.4, x1 = -83.7, z0 = -517.6, z1 = -489.4, y1 = DECK + 0.5, y2 = y1 + 1.35, y3 = y2 + 0.22;
    paint(Rf, METAL, () => {
      bx(Rf, x0, x1, DECK - 0.05, y1, z0, z1);                                                  // curb
      bx(Rf, x0 - 0.35, x1 + 0.35, y2, y3, z0 - 0.35, z1 + 0.35);                               // roof slab
    });
    const W4 = [[x0, z0, 0, -1, x1 - x0], [x1, z0, 1, 0, z1 - z0], [x1, z1, 0, 1, x1 - x0], [x0, z1, -1, 0, z1 - z0]];
    for (const [px, pz, nx, nz, L] of W4) {
      const o = nx > 0 ? [x1, z1] : nx < 0 ? [x0, z0] : nz > 0 ? [x0, z1] : [x1, z0];
      const fr = frame(o[0], o[1], nx, nz);
      flat(Gl, fr, [[0, y1], [L, y1], [L, y2], [0, y2]], 0.08);
      paint(Gl, IRON, () => { const n = Math.round(L / 1.6); for (let i = 0; i <= n; i++) pb(Gl, fr, i * L / n - 0.05, i * L / n + 0.05, y1, y2, -0.08, -0.02, 'f'); });
    }
  }
  // stair penthouse on the west range
  {
    const x0 = -116.6, x1 = -111.6, z0 = -505.5, z1 = -499.5, h = DECK + 2.8;
    put(Bk, kit.box(x1 - x0, h - DECK + 0.1, z1 - z0, (x0 + x1) / 2, DECK - 0.1, (z0 + z1) / 2));
    paint(St, LIME, () => bx(St, x0 - 0.12, x1 + 0.12, h, h + 0.2, z0 - 0.12, z1 + 0.12));
    paint(St, DOOR, () => bx(St, x1, x1 + 0.03, DECK, DECK + 2.2, -502.8, -501.8));
  }

  // ---------------------------------------------------------------- one-storey infill in the court, slot and north notch
  {
    const court = [[-108.65, -529.85], [-106.35, -529.85], [-106.35, -520.5], [-102.1, -520.5], [-102.1, -508.65], [-108.65, -508.65]];
    const notch = [[-77.5, -529.65], [-75.0, -529.65], [-75.0, -521.3], [-77.5, -521.3]];
    for (const [poly, x0, x1, zm] of [[court, -108.65, -106.35, -529.85], [notch, -77.5, -75.0, -529.65]]) {
      deck(Rf, poly, 4.2);
      const L = x1 - x0, f2 = frame(x1, zm, 0, -1);   // mouth wall facing north (origin at its east end)
      wall(f2, [0, L, 0.1, 4.2], [], 0.2);
      paint(St, LIME, () => {
        pb(St, f2, -0.02, L + 0.02, -0.4, 0.7, 0, 0.08, 'ft'); pb(St, f2, -0.02, L + 0.02, 0.7, WT1, 0, 0.13, 'ftb');
        pb(St, f2, -0.02, L + 0.02, 4.2, 4.42, -0.3, 0.1, 'ftb');
      });
      kit.collideBox((x0 + x1) / 2, zm + 4.5, L, 9, 0, 4.4);
    }
  }

  // ---------------------------------------------------------------- service annex on the south side
  {
    const AN = [[-73.85, -472.55], [-73.8, -468.8], [-70.9, -467.1], [-72.9, -463.7], [-80.9, -467.8], [-89.0, -469.5], [-89.15, -472.55]];
    put(Bk, kit.extrude(AN, 0, 3.5));
    paint(St, LIME, () => {
      ringBand(St, AN, -0.4, 0.55, 0.06, { bot: false });
      ringBand(St, AN, 3.5, 3.72, 0.08, { inner: -0.3, innerFace: true });
    });
    deck(Rf, kit.offset(AN, -0.3), 3.62);
    // loading door and two small windows on the long south-west face
    const a = [-72.9, -463.7], b = [-80.9, -467.8], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, nx = sg * ez, nz = -sg * ex;
    const fr = frame(b[0], b[1], nx, nz);
    paint(St, DOOR, () => fq(St, fr, L / 2 - 1.4, L / 2 + 1.4, 0.05, 2.9, -0.08));
    paint(St, LIME, () => pb(St, fr, L / 2 - 1.6, L / 2 + 1.6, 2.9, 3.15, 0, 0.08, 'ftblr'));
    for (const u of [1.3, L - 1.3]) {
      flat(Gl, fr, [[u - 0.5, 1.3], [u + 0.5, 1.3], [u + 0.5, 2.6], [u - 0.5, 2.6]], -0.03);
      paint(St, LIME, () => pb(St, fr, u - 0.6, u + 0.6, 1.2, 1.3, 0, 0.08, 'ft'));
    }
    kit.collidePoly(AN, 3.8);
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137624127');
  kit.collidePoly(fp ? fp.outer : RING, 19);

  const brick = kit.material({ color: '#87554b', kind: 0, top: '#8a594e', y0: 2, y1: 18 });
  const stone = kit.material({ color: '#ffffff', kind: 2, vertexColors: true, rough: 0.86 });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const roof = kit.material({ color: '#ffffff', kind: 2, vertexColors: true, rough: 0.92 });
  const fin = (M, colored) => {
    const out = [];
    if (M.t.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      if (colored) g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); out.push(g);
    }
    for (const g0 of M.g) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (colored) { const c = g0.userData.tint || M.def, n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      out.push(g);
    }
    return out;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk, false), brick), kit.merge(fin(St, true), stone), kit.merge(fin(Gl, true), glass), kit.merge(fin(Rf, true), roof));
  return { object: group };
}
