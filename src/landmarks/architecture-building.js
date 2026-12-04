// Architecture Building (1920s), on the south campus between Wohlers Hall (west) and David Kinley Hall (east), its
// long south front facing West Lorado Taft Drive. Georgian Revival in red brick with limestone trim under a steep grey
// slate hipped roof.
// Modelled from a winter photo taken across Lorado Taft Drive from the south-west, looking along the south front past
// the west end: an 83 m range of fifteen regular bays, three storeys on a limestone water table. Ground-floor windows
// sit in limestone panels running from the water table up to a limestone belt course; the principal floor has tall
// round-arched windows on stone aprons under projecting brick hoods; the top floor has square-headed windows on stone
// sills; a limestone frieze and a deep moulded cornice carry the roof. White multi-pane sashes throughout. A long
// regular row of cream dormers with segmental (curved) tops stands just above the cornice, one over every bay but the
// end ones. A massive brick chimney rises from the middle of each hipped end, broad at the roof with a round-arched
// attic window in its outer face, stepping in to a tall shaft with pilaster strips, a limestone cap and stone pots.
// The centre bay of the front carries a projecting limestone entrance porch: an arched doorway between pilasters,
// an entablature and a pediment, up a flight of steps; above it a stone-framed arched window and a framed top window.
// The west end has three bays: a doorway in a limestone surround with a carved panel over it, the chimney bay with a
// blind arched stone niche, and two brick gate piers with limestone caps and urns frame the walk past it.
// Downspouts with leader heads. The north side (not in the photo) keeps the same language: the centre wing running
// north, two small stair projections, and dormers on the north slope; the east end mirrors the west.
export const meta = { name: 'Architecture Building', osm: ['w137475379'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // The OSM outline is axis-aligned: build in a local frame centred on the main range and move the group there.
  const OX = -160.5, OZ = 451.1;
  const colBox = (x0, x1, z0, z1, h) => kit.collideBox(OX + (x0 + x1) / 2, OZ + (z0 + z1) / 2, x1 - x0, z1 - z0, 0, h);

  // ---------------------------------------------------------------- material buckets (brick, trim and slate carry tints)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, limestone + paint, glass + iron, slate + lead
  const tint = (M, hex) => { M.col = rgb(hex); };
  const LIME = '#cdc2aa', PAINT = '#efede6', CREAM = '#e0d8c5', STEP = '#aca698', DOOR = '#3b342e', WHITE = '#ffffff';
  const HOODC = '#d8c6bf', SLATE = '#484e54', LEAD = '#8b9193';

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
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); M.g.push(g);
  }
  const box = (M, w, h, d, x, y, z) => addG(M, kit.box(w, h, d, x, y, z));
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); addG(M, g);
  }

  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal. u runs along the wall.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // prism in wall space: u0..u1, y0..y1, from 'out' in front of the face back to 'inn' behind it; faces chosen
  // (f front, t top, b bottom, l left, r right, k back)
  function pr(M, fr, u0, u1, y0, y1, out, inn = 0, faces = 'ftblr') {
    const P = fr.P, f = -out, b = inn;
    if (faces.includes('f')) quad(M, P(u0, y0, f), P(u1, y0, f), P(u1, y1, f), P(u0, y1, f), fr.n);
    if (faces.includes('t')) quad(M, P(u0, y1, f), P(u1, y1, f), P(u1, y1, b), P(u0, y1, b), [0, 1, 0]);
    if (faces.includes('b')) quad(M, P(u0, y0, f), P(u1, y0, f), P(u1, y0, b), P(u0, y0, b), [0, -1, 0]);
    if (faces.includes('l')) quad(M, P(u0, y0, f), P(u0, y1, f), P(u0, y1, b), P(u0, y0, b), [-fr.d[0], 0, -fr.d[2]]);
    if (faces.includes('r')) quad(M, P(u1, y0, f), P(u1, y1, f), P(u1, y1, b), P(u1, y0, b), fr.d);
    if (faces.includes('k')) quad(M, P(u0, y0, b), P(u1, y0, b), P(u1, y1, b), P(u0, y1, b), [-fr.n[0], 0, -fr.n[2]]);
  }
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, p = [[a, h.y0], [b, h.y0]], n = h.seg || 10;
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  const pathOf = (pts) => new THREE.Path(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g); }
  // flat slab with openings at depth dep
  function slab(M, fr, outline, holes, dep) {
    const sh = shapeOf(outline); for (const p of holes) sh.holes.push(pathOf(p));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g);
  }
  // reveal quads round an opening polygon p, from depth d0 to d1, facing into the opening (edge 'from' onwards)
  function reveal(M, fr, p, d0, d1, from = 0) {
    const n = p.length; let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
    for (let i = from; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      quad(M, fr.P(a[0], a[1], d0), fr.P(b[0], b[1], d0), fr.P(b[0], b[1], d1), fr.P(a[0], a[1], d1), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
    }
  }
  // flat half-annulus (arch moulding) in front of the wall at depth dep, with its outer edge returned to depth back
  function archRing(M, fr, u, ys, r0, r1, dep, back = 0) {
    const n = 10, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; pts.push([u + Math.cos(t) * r1, ys + Math.sin(t) * r1]); }
    for (let i = n; i >= 0; i--) { const t = i / n * Math.PI; pts.push([u + Math.cos(t) * r0, ys + Math.sin(t) * r0]); }
    flat(M, fr, pts, dep);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], mu = (a[0] + b[0]) / 2 - u, my = (a[1] + b[1]) / 2 - ys;
      quad(M, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], back), fr.P(a[0], a[1], back), [fr.d[0] * mu, my, fr.d[2] * mu]);
    }
  }

  // ---------------------------------------------------------------- plan (local metres) and levels
  // Bays, storey heights, roof and chimney heights were measured from the photo through a camera fitted to the OSM
  // outline (the south-west corner, the west end, the bay rhythm, both chimneys): eave ~16 m, ridge ~25.7 m, chimney
  // tops ~30 m. The ground floor is raised: its windows start ~2 m up, over a limestone water table.
  const XW = -41.6, XE = 41.6, ZN = -9.6, ZS = 9.6;            // main range
  const WG = [-6.4, 10.0, -29.2];                               // north wing: west face, east face, north face
  const PJW = [-31.5, -26.9, -16.5], PJE = [29.7, 33.4, -15.1]; // the two small north projections
  const BAY = 5.37, NB = 15, bayU = (k) => 4.01 + k * BAY;      // south front bays (u from the west end)
  const bayX = (k) => XW + bayU(k);
  const WT = 1.0;                                               // top of the limestone water table (raised ground floor)
  const G0 = 2.1, G1 = 4.65, GW = 2.2, PP = 0.07;               // ground floor windows, their limestone panels
  const BELT = [5.2, 5.55];
  const A0 = 6.66, AS = 9.01, AW = 2.3;                         // principal floor: sill, spring, width (apex 10.16)
  const HOOD = [10.62, 10.9];
  const T0 = 11.8, T1 = 14.15, TW = 2.1;                        // top floor
  const FRZ = 14.4, EAVE = 16.0, OV = 0.78;
  const PIT = Math.tan(43 * Math.PI / 180), HS = (ZS - ZN) / 2 + OV, RIDGE = EAVE + HS * PIT;
  const HR = HS * PIT / Math.tan(48 * Math.PI / 180);           // the hipped ends are a little steeper (48 deg)
  const D = 0.25;

  // ---------------------------------------------------------------- walls and windows
  // Brick wall with openings. Each opening gets brick reveals and glass at depth D (bare: nothing; niche: a shallow
  // arched recess with a stone back). The bottom reveal is left to the sill unless the opening has none.
  function wallShape(fr, outline, holes) {
    const pts = holes.map((h, i) => {
      const ju = ((i * 0.4142 + 0.13) % 1) * 0.006, jy = ((i * 0.618 + 0.29) % 1) * 0.008;
      return holePts(h).map(([u, y]) => [u + ju, y + jy]);
    });
    tint(Bk, WHITE); slab(Bk, fr, outline, pts, 0);
    for (const [hi, h] of holes.entries()) {
      if (h.bare) continue;
      const p = pts[hi], dep = h.niche ? 0.3 : D;
      reveal(Bk, fr, p, 0, dep, h.niche || h.nosill ? 0 : 1);
      if (h.niche) { tint(Tr, LIME); flat(Tr, fr, p, dep); } else flat(Gl, fr, p, dep);
    }
  }
  const wall = (fr, u0, u1, y0, y1, holes) => wallShape(fr, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], holes);

  // white sash at depth dep: frame, meeting rail, centre mullion, glazing bars; arched heads get a frame and fan bars
  function sash(fr, h, dep0 = D) {
    const dep = dep0 - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.08, mw = 0.024;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.1);
    if (h.arch) q(a + t, b - t, y1 - 0.04, y1 + 0.04); else q(a + t, b - t, y1 - t, y1);
    const mr = h.arch ? y0 + (y1 - y0) * 0.55 : y1 - (y1 - y0) * 0.45;
    q(a + t, b - t, mr - 0.04, mr + 0.04);
    q(h.u - 0.04, h.u + 0.04, y0 + 0.1, h.arch ? y1 + h.w / 2 - 0.04 : y1 - t);
    if (h.mun !== 0) {
      for (const s of [-1, 1]) { const uc = h.u + s * h.w / 4; q(uc - mw, uc + mw, y0 + 0.1, h.arch ? y1 - 0.04 : y1 - t); }
      for (const yc of [(y0 + 0.1 + mr) / 2, (mr + y1) / 2]) q(a + t, b - t, yc - mw, yc + mw);
    }
    if (h.arch) {
      const r = h.w / 2, n = 8;
      for (let i = 0; i < n; i++) {
        const t0 = i / n * Math.PI, t1 = (i + 1) / n * Math.PI, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        quad(Tr, fr.P(h.u + c0 * r, y1 + s0 * r, dep), fr.P(h.u + c1 * r, y1 + s1 * r, dep), fr.P(h.u + c1 * (r - t), y1 + s1 * (r - t), dep), fr.P(h.u + c0 * (r - t), y1 + s0 * (r - t), dep), fr.n);
      }
      for (const f of [0.25, 0.75]) {
        const c = Math.cos(f * Math.PI), s = Math.sin(f * Math.PI);
        quad(Tr, fr.P(h.u - s * mw, y1 + c * mw, dep), fr.P(h.u + c * r - s * mw, y1 + s * r + c * mw, dep), fr.P(h.u + c * r + s * mw, y1 + s * r - c * mw, dep), fr.P(h.u + s * mw, y1 - c * mw, dep), fr.n);
      }
    }
  }
  // ground floor: window in a limestone panel from the water table to the belt course
  function groundWin(fr, holes, u, o = {}) {
    const w = o.w ?? GW, h = { u, w, y0: G0, y1: G1, bare: true }, pw = w / 2 + 0.32, p = holePts(h);
    holes.push(h);
    tint(Tr, LIME);
    slab(Tr, fr, [[u - pw, WT - 0.02], [u + pw, WT - 0.02], [u + pw, BELT[0]], [u - pw, BELT[0]]], [p], -PP);
    pr(Tr, fr, u - pw, u + pw, WT - 0.02, BELT[0], PP, 0, 'lr');
    reveal(Tr, fr, p, -PP, D, 1);
    pr(Tr, fr, u - w / 2 - 0.08, u + w / 2 + 0.08, G0 - 0.1, G0, PP + 0.07, D, 'ftlr');   // sill
    pr(Tr, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, G1 + 0.08, G1 + 0.3, PP + 0.05, 0, 'fblr');   // lintel moulding
    flat(Gl, fr, p, D); sash(fr, h);
    return h;
  }
  // principal floor: round-arched window on a stone apron under a brick hood (or a blind stone niche)
  function archWin(fr, holes, u, o = {}) {
    const w = o.w ?? AW, y0 = o.y0 ?? A0, ys = o.ys ?? AS, h = { u, w, y0, y1: ys, arch: true, niche: !!o.niche };
    holes.push(h);
    if (!o.niche) sash(fr, h);
    tint(Tr, LIME);
    if (!o.noApron) pr(Tr, fr, u - w / 2 - 0.16, u + w / 2 + 0.16, BELT[1] - 0.02, y0, 0.07, o.niche ? 0.3 : D, 'ftlr');
    else pr(Tr, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, y0 - 0.14, y0 + 0.01, 0.1, D, 'ftblr');
    if (o.frame) {                       // stone architrave: jambs and an archivolt with a keystone
      for (const s of [-1, 1]) pr(Tr, fr, s < 0 ? u - w / 2 - 0.22 : u + w / 2, s < 0 ? u - w / 2 : u + w / 2 + 0.22, y0, ys, 0.07, 0, 'flr');
      archRing(Tr, fr, u, ys, w / 2, w / 2 + 0.22, -0.07);
      pr(Tr, fr, u - 0.2, u + 0.2, ys + w / 2 - 0.08, ys + w / 2 + 0.38, 0.12, 0, 'ftblr');
    }
    if (!o.noHood) { tint(Bk, HOODC); pr(Bk, fr, u - w / 2 - 0.32, u + w / 2 + 0.32, HOOD[0], HOOD[1], 0.13, 0, 'ftblr'); tint(Bk, WHITE); }
    return h;
  }
  // top floor: square-headed window on a stone sill
  function topWin(fr, holes, u, o = {}) {
    const w = o.w ?? TW, h = { u, w, y0: T0, y1: T1 }; holes.push(h); sash(fr, h);
    tint(Tr, LIME);
    pr(Tr, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, T0 - 0.14, T0 + 0.01, 0.09, D, 'ftlr');
    if (o.frame) {                       // eared stone architrave
      const s = 0.2, a = u - w / 2, b = u + w / 2;
      for (const [u0, u1] of [[a - s, a], [b, b + s]]) pr(Tr, fr, u0, u1, T0, T1, 0.06, 0, 'flr');
      pr(Tr, fr, a - s - 0.1, b + s + 0.1, T1, T1 + 0.2, 0.06, 0, 'fblr');
    }
    return h;
  }
  function bay3(fr, holes, u, o = {}) {
    groundWin(fr, holes, u, { w: o.gw }); archWin(fr, holes, u, { w: o.aw }); topWin(fr, holes, u, { w: o.tw });
  }

  // dark door leaves (two leaves, rails), with a fanlight when the head is arched
  function doors(fr, u, r, y0, ys, dep, arch) {
    flat(Gl, fr, holePts({ u, w: 2 * r, y0, y1: ys, arch }), dep);
    tint(Tr, DOOR);
    const d = dep - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, d), fr.P(u1, v0, d), fr.P(u1, v1, d), fr.P(u0, v1, d), fr.n);
    const yt = arch ? ys : ys - 0.7;   // square heads keep a transom light
    q(u - r, u + r, y0, y0 + 0.95); q(u - r, u - r + 0.1, y0, yt); q(u + r - 0.1, u + r, y0, yt);
    q(u - 0.05, u + 0.05, y0, yt); q(u - r, u + r, yt - 0.1, yt + 0.04);
    for (const s of [-1, 1]) { const c = u + s * r * 0.5; q(c - 0.03, c + 0.03, y0 + 0.95, yt - 0.1); }
    if (arch) for (const t of [0.25, 0.5, 0.75]) {
      const c = Math.cos(t * Math.PI), s = Math.sin(t * Math.PI), w = 0.025;
      quad(Tr, fr.P(u - s * w, ys + c * w, d), fr.P(u + c * r - s * w, ys + s * r + c * w, d), fr.P(u + c * r + s * w, ys + s * r - c * w, d), fr.P(u + s * w, ys - c * w, d), fr.n);
    }
  }
  // stone steps up to a doorway: a landing 'land' deep at height yTop, then risers of ~0.18 m
  function steps(fr, u, hw, yTop, land) {
    tint(Tr, STEP);
    const n = Math.max(1, Math.round(yTop / 0.18)), rise = yTop / n;
    let out = land;
    for (let k = 0; k < n; k++) { pr(Tr, fr, u - hw - k * 0.04, u + hw + k * 0.04, 0, yTop - k * rise, out, 0, 'ftlr'); out += 0.34; }
    const a = fr.P(u - hw - n * 0.04, 0, -out), b = fr.P(u + hw + n * 0.04, 0, 0);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), yTop + 0.3);
  }

  // end doorway: in a limestone panel like the ground windows, square head, cornice, carved panel above
  function endDoor(fr, holes, u) {
    const r = 0.85, y1 = WT + 2.85, h = { u, w: 2 * r, y0: WT, y1, bare: true }, pw = 1.42, p = holePts(h), DD = 0.4;
    holes.push(h);
    tint(Tr, LIME);
    slab(Tr, fr, [[u - pw, WT - 0.02], [u + pw, WT - 0.02], [u + pw, BELT[0]], [u - pw, BELT[0]]], [p], -PP);
    pr(Tr, fr, u - pw, u + pw, WT - 0.02, BELT[0], PP, 0, 'lr');
    reveal(Tr, fr, p, -PP, DD, 1);
    for (const s of [-1, 1]) pr(Tr, fr, s < 0 ? u - r - 0.24 : u + r, s < 0 ? u - r : u + r + 0.24, WT, y1, PP + 0.08, -PP, 'flr');
    pr(Tr, fr, u - r - 0.24, u + r + 0.24, y1, y1 + 0.24, PP + 0.08, -PP, 'fblr');
    pr(Tr, fr, u - r - 0.42, u + r + 0.42, y1 + 0.24, y1 + 0.46, PP + 0.26, 0, 'ftblr');                // cornice
    pr(Tr, fr, u - 0.72, u + 0.72, y1 + 0.62, BELT[0] - 0.12, PP + 0.07, -PP, 'ftblr');                 // carved panel
    pr(Tr, fr, u - 0.42, u + 0.42, y1 + 0.78, BELT[0] - 0.28, PP + 0.13, -PP - 0.07, 'ftblr');
    tint(Tr, STEP); quad(Tr, fr.P(u - r, WT, -PP), fr.P(u + r, WT, -PP), fr.P(u + r, WT, DD), fr.P(u - r, WT, DD), [0, 1, 0]);
    doors(fr, u, r, WT, y1, DD, false);
    steps(fr, u, 1.15, WT, PP + 0.55);
  }

  // ---------------------------------------------------------------- the south front (the photographed side)
  const S = frame(XW, ZS, 0, 1);
  {
    const holes = [];
    for (let k = 0; k < NB; k++) {
      const u = bayU(k);
      if (k === 7) {                     // centre bay: entrance porch below, framed windows above
        archWin(S, holes, u, { y0: 7.4, noApron: true, frame: true });
        topWin(S, holes, u, { frame: true });
        tint(Tr, LIME);
        for (const s of [-1, 1]) pr(Tr, S, u + s * 2.69 - 0.42, u + s * 2.69 + 0.42, 12.6, 13.44, 0.06, 0, 'ftblr');
        continue;
      }
      bay3(S, holes, u);
    }
    wall(S, 0, XE - XW, 0.3, FRZ + 0.1, holes);
  }
  // the entrance porch: limestone, projecting P, arched doorway between pilasters, entablature and pediment
  {
    const u = bayU(7), P = 1.3, hw = 2.6, top = 4.65, r = 0.95, ys = WT + 2.55, DD = -P + 0.4;
    const door = { u, w: 2 * r, y0: WT, y1: ys, arch: true }, dp = holePts(door);
    tint(Tr, LIME);
    slab(Tr, S, [[u - hw, 0], [u + hw, 0], [u + hw, top], [u - hw, top]], [dp], -P);
    pr(Tr, S, u - hw, u + hw, 0, top, P, 0, 'lr');
    reveal(Tr, S, dp, -P, DD, 1);
    tint(Tr, STEP); quad(Tr, S.P(u - r, WT, -P), S.P(u + r, WT, -P), S.P(u + r, WT, DD), S.P(u - r, WT, DD), [0, 1, 0]);
    doors(S, u, r, WT, ys, DD, true);
    tint(Tr, LIME);
    archRing(Tr, S, u, ys, r, r + 0.24, -P - 0.06, -P);
    pr(Tr, S, u - 0.22, u + 0.22, ys + r - 0.1, top, P + 0.12, -P, 'fblr');                          // keystone
    for (const s of [-1, 1]) {
      const pu = u + s * (hw - 0.4);
      pr(Tr, S, pu - 0.3, pu + 0.3, WT + 0.2, top - 0.25, P + 0.14, -P, 'flr');                     // pilaster
      pr(Tr, S, pu - 0.38, pu + 0.38, 0, WT + 0.2, P + 0.2, -P, 'ftlr');                             // its plinth
      pr(Tr, S, pu - 0.38, pu + 0.38, top - 0.25, top, P + 0.2, -P, 'fblr');                         // capital
    }
    pr(Tr, S, u - hw - 0.05, u + hw + 0.05, top, top + 0.36, P + 0.16, 0, 'fblr');                   // architrave
    pr(Tr, S, u - hw, u + hw, top + 0.36, top + 0.82, P + 0.1, 0, 'flr');                            // frieze
    pr(Tr, S, u - hw - 0.3, u + hw + 0.3, top + 0.82, top + 1.08, P + 0.42, 0, 'ftblr');             // cornice
    // pediment: tympanum, raking cornices, and slopes running back to the wall
    const yb = top + 1.08, pw = hw + 0.3, rise = 1.3, ya = yb + rise;
    tri(Tr, S.P(u - pw + 0.35, yb, -P - 0.1), S.P(u + pw - 0.35, yb, -P - 0.1), S.P(u, ya - 0.2, -P - 0.1), S.n);
    for (const s of [-1, 1]) {
      beam(Tr, S.P(u + s * pw, yb + 0.12, -P - 0.18), S.P(u, ya, -P - 0.18), 0.3, 0.52, S.n);
      quad(Tr, S.P(u + s * pw, yb + 0.28, -P - 0.44), S.P(u, ya + 0.16, -P - 0.44), S.P(u, ya + 0.16, 0), S.P(u + s * pw, yb + 0.28, 0), [s * S.d[0], 1, s * S.d[2]]);
    }
    steps(S, u, 1.6, WT, P + 0.6);
    colBox(-hw - 0.4, hw + 0.4, ZS, ZS + P + 0.5, 6);
  }
  // downspouts with leader heads between bays
  function spout(fr, u) {
    const p = fr.P(u, 0, -0.17);
    addG(Gl, kit.cyl(0.075, 0.075, FRZ - 0.75 - WT, p[0], WT, p[2], 6, true));
    addG(Gl, kit.box(0.42, 0.5, 0.36, p[0], FRZ - 0.75, p[2]));
  }
  for (const k of [0, 3, 10, 13]) spout(S, bayU(k) + BAY / 2);

  // ---------------------------------------------------------------- the ends: door bay, chimney bay with a blind niche, window bay
  function endWall(fr) {               // u runs from the north corner (west end) or the south corner (east end)
    const holes = [], south = fr.n[0] < 0 ? 15.0 : 4.2, north = fr.n[0] < 0 ? 4.2 : 15.0;
    bay3(fr, holes, north);
    groundWin(fr, holes, 9.6); archWin(fr, holes, 9.6, { niche: true }); topWin(fr, holes, 9.6);
    endDoor(fr, holes, south); archWin(fr, holes, south); topWin(fr, holes, south);
    wall(fr, 0, ZS - ZN, 0.3, FRZ + 0.1, holes);
  }
  endWall(frame(XW, ZN, -1, 0));
  endWall(frame(XE, ZS, 1, 0));

  // ---------------------------------------------------------------- the north side (no photo: same language, plainer)
  function northWall(x0, x1, ks) {    // a stretch of the north face of the main range between x0 and x1
    const fr = frame(x1, ZN, 0, -1), holes = [];
    for (const k of ks) bay3(fr, holes, x1 - bayX(k));
    wall(fr, 0, x1 - x0, 0.3, FRZ + 0.1, holes);
  }
  northWall(XW, PJW[0], [0]);
  northWall(PJW[1], WG[0], [3, 4, 5]);
  northWall(WG[1], PJE[0], [10, 11, 12]);
  northWall(PJE[1], XE, [14]);
  for (const k of [3, 10]) spout(frame(XE, ZN, 0, -1), XE - bayX(k) - BAY / 2);
  // north wing
  {
    const L = WG[1] - WG[0], Lz = ZN - WG[2];
    for (const fr of [frame(WG[0], WG[2], -1, 0), frame(WG[1], ZN, 1, 0)]) {
      const holes = []; for (const u of [4.6, 9.8, 15.0]) bay3(fr, holes, u); wall(fr, 0, Lz, 0.3, FRZ + 0.1, holes);
    }
    const fr = frame(WG[1], WG[2], 0, -1), holes = [];
    for (const u of [3.0, 8.2, 13.4]) bay3(fr, holes, u);
    wall(fr, 0, L, 0.3, FRZ + 0.1, holes);
  }
  // stair projections: one narrow window column on the north face, plain brick sides
  for (const [x0, x1, zN] of [PJW, PJE]) {
    const w = x1 - x0, fr = frame(x1, zN, 0, -1), holes = [], ww = Math.min(1.5, w - 2.2);
    bay3(fr, holes, w / 2, { gw: ww, aw: ww, tw: ww });
    wall(fr, 0, w, 0.3, FRZ + 0.1, holes);
    wall(frame(x0, zN, -1, 0), 0, ZN - zN, 0.3, FRZ + 0.1, []);
    wall(frame(x1, ZN, 1, 0), 0, ZN - zN, 0.3, FRZ + 0.1, []);
  }

  // ---------------------------------------------------------------- limestone water table, belt course, frieze and cornice
  const RING = [[XW, ZS], [XE, ZS], [XE, ZN], [PJE[1], ZN], [PJE[1], PJE[2]], [PJE[0], PJE[2]], [PJE[0], ZN],
    [WG[1], ZN], [WG[1], WG[2]], [WG[0], WG[2]], [WG[0], ZN], [PJW[1], ZN], [PJW[1], PJW[2]], [PJW[0], PJW[2]], [PJW[0], ZN], [XW, ZN]];
  const ext = (y0, y1, off) => { tint(Tr, LIME); addG(Tr, kit.extrude(kit.offset(RING, off), y0, y1)); };
  ext(-0.3, WT - 0.12, 0.1);
  ext(WT - 0.12, WT, 0.15);
  ext(BELT[0], BELT[1], 0.13);
  ext(FRZ, 15.0, 0.06);
  ext(15.0, 15.25, 0.24);
  ext(15.25, 15.86, 0.7);
  ext(15.86, EAVE, OV);

  // ---------------------------------------------------------------- the steep slate hipped roof
  const zE = ZN - OV, xr0 = XW - OV + HR, xr1 = XE + OV - HR;
  tint(Rf, SLATE);
  quad(Rf, [XW - OV, EAVE, ZS + OV], [XE + OV, EAVE, ZS + OV], [xr1, RIDGE, 0], [xr0, RIDGE, 0], [0, 1, 1]);   // south
  tri(Rf, [XW - OV, EAVE, zE], [XW - OV, EAVE, ZS + OV], [xr0, RIDGE, 0], [-1, 1, 0]);                       // west hip
  tri(Rf, [XE + OV, EAVE, ZS + OV], [XE + OV, EAVE, zE], [xr1, RIDGE, 0], [1, 1, 0]);                         // east hip
  // north slope, notched where the wing and the two projections run their own roofs into it
  {
    const notch = (x0, x1) => { const hw = (x1 - x0) / 2 + OV; return [[x0 - OV, zE], [(x0 + x1) / 2, zE + hw], [x1 + OV, zE]]; };
    const NP = [[XW - OV, zE], ...notch(PJW[0], PJW[1]), ...notch(WG[0], WG[1]), ...notch(PJE[0], PJE[1]), [XE + OV, zE], [xr1, 0], [xr0, 0]];
    const yAt = (z) => EAVE + (z - zE) * PIT;
    const faces = THREE.ShapeUtils.triangulateShape(NP.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const f of faces) { const [a, b, c] = f.map(i => [NP[i][0], yAt(NP[i][1]), NP[i][1]]); tri(Rf, a, b, c, [0, 1, -PIT]); }
  }
  // cross roofs: hipped at the north end, ridge running back into the main north slope
  const crossRoof = (x0, x1, zN) => {
    const X0 = x0 - OV, X1 = x1 + OV, Z = zN - OV, hw = (x1 - x0) / 2 + OV, xc = (x0 + x1) / 2, yr = EAVE + hw * PIT;
    const A = [X0, EAVE, Z], B = [X1, EAVE, Z], C = [X1, EAVE, zE], Dd = [X0, EAVE, zE], P = [xc, yr, Z + hw], Q = [xc, yr, zE + hw];
    tint(Rf, SLATE);
    quad(Rf, Dd, A, P, Q, [-1, 1, 0]); quad(Rf, B, C, Q, P, [1, 1, 0]); tri(Rf, A, B, P, [0, 1, -1]);
    return { A, B, C, Dd, P, Q };
  };
  // lead ridge and hip rolls
  const roll = (p, q) => { tint(Rf, LEAD); beam(Rf, [p[0], p[1] + 0.05, p[2]], [q[0], q[1] + 0.05, q[2]], 0.2, 0.14); };
  roll([xr0, RIDGE, 0], [xr1, RIDGE, 0]);
  for (const [x, z, t] of [[XW - OV, zE, xr0], [XW - OV, ZS + OV, xr0], [XE + OV, zE, xr1], [XE + OV, ZS + OV, xr1]]) roll([x, EAVE, z], [t, RIDGE, 0]);
  for (const [x0, x1, zN] of [WG, PJW, PJE]) {
    const c = crossRoof(x0, x1, zN);
    roll(c.P, c.Q); roll(c.A, c.P); roll(c.B, c.P);
  }

  // ---------------------------------------------------------------- dormers: cream fronts and cheeks under segmental tops
  const yR = (v) => EAVE + (v + OV) * PIT;     // roof height v metres behind a wall face
  function dormer(fr, u) {
    const back = 0.3, hw = 1.55, DE = 19.1, s = 0.5, Rr = (hw * hw + s * s) / (2 * s), yc = DE + s - Rr, th = Math.asin(hw / Rr);
    const yb = yR(back) - 0.15, vb = (DE - EAVE) / PIT - OV;
    const arc = (r, t0, n = 6) => { const p = []; for (let i = 0; i <= n; i++) { const t = t0 - 2 * t0 * i / n; p.push([u + Math.sin(t) * r, yc + Math.cos(t) * r]); } return p; };
    const win = { u, w: 2.1, y0: 17.25, y1: 18.85 }, wp = holePts(win);
    tint(Tr, CREAM);
    slab(Tr, fr, [[u - hw, yb], [u + hw, yb], ...arc(Rr, th)], [wp], back);
    reveal(Tr, fr, wp, back, back + 0.14);
    flat(Gl, fr, wp, back + 0.14);
    sash(fr, win, back + 0.14);
    tint(Tr, CREAM);
    for (const k of [-1, 1]) { const uu = u + k * hw; tri(Tr, fr.P(uu, yb, back), fr.P(uu, DE + 0.08, back), fr.P(uu, DE + 0.08, vb + 0.15), [k * fr.d[0], 0, k * fr.d[2]]); }
    // curved roof, with a cream fascia and soffit at its front edge
    const Ro = Rr + 0.12, vf = back - 0.12, vr = (DE + s + 0.2 - EAVE) / PIT - OV, tho = Math.asin((hw + 0.12) / Ro), tin = Math.asin(hw / (Rr - 0.03));
    const outer = arc(Ro, tho), inner = arc(Rr - 0.03, tin);
    for (let i = 0; i < 6; i++) {
      const a = outer[i], b = outer[i + 1], tm = tho - 2 * tho * (i + 0.5) / 6, hint = [fr.d[0] * Math.sin(tm), Math.cos(tm), fr.d[2] * Math.sin(tm)];
      tint(Rf, LEAD); quad(Rf, fr.P(a[0], a[1], vf), fr.P(b[0], b[1], vf), fr.P(b[0], b[1], vr), fr.P(a[0], a[1], vr), hint);
      const ia = inner[i], ib = inner[i + 1];
      tint(Tr, CREAM);
      quad(Tr, fr.P(a[0], a[1], vf), fr.P(b[0], b[1], vf), fr.P(ib[0], ib[1], vf), fr.P(ia[0], ia[1], vf), fr.n);
      quad(Tr, fr.P(ia[0], ia[1], vf), fr.P(ib[0], ib[1], vf), fr.P(ib[0], ib[1], back), fr.P(ia[0], ia[1], back), [-hint[0], -hint[1], -hint[2]]);
    }
  }
  for (let k = 1; k < NB - 1; k++) dormer(S, bayU(k));
  { const fr = frame(XE, ZN, 0, -1); for (const k of [3, 4, 5, 10, 11, 12]) dormer(fr, XE - bayX(k)); }

  // ---------------------------------------------------------------- the two great end chimneys
  function chimney(sx) {
    const f = frame(sx * (XE - 0.15), sx * 2.3, sx, 0);    // outer face, 0.15 m behind the end wall; u 0..4.6
    const BW = 4.8, BD = 3.3, CB = 20.6, SH = 23.0, CT = 27.9, u0 = 0.8, u1 = 4.0, d0 = 0.4, d1 = 2.8, y0 = 15.9;
    const win = { u: BW / 2, w: 1.15, y0: 17.3, y1: 19.2, arch: true, mun: 0 };
    wallShape(f, [[0, y0], [BW, y0], [BW, CB], [0, CB]], [win]);
    sash(f, win);
    tint(Tr, LIME); pr(Tr, f, BW / 2 - 0.66, BW / 2 + 0.66, win.y0 - 0.14, win.y0 + 0.01, 0.09, D, 'ftlr');
    archRing(Tr, f, BW / 2, win.y1, win.w / 2, win.w / 2 + 0.2, -0.05);
    tint(Bk, WHITE);
    pr(Bk, f, 0, BW, y0, CB, 0, BD, 'lrk');
    quad(Bk, f.P(0, CB, 0), f.P(BW, CB, 0), f.P(u1, SH, d0), f.P(u0, SH, d0), [f.n[0], 1, f.n[2]]);        // sloped shoulders
    quad(Bk, f.P(BW, CB, 0), f.P(BW, CB, BD), f.P(u1, SH, d1), f.P(u1, SH, d0), [f.d[0], 1, f.d[2]]);
    quad(Bk, f.P(BW, CB, BD), f.P(0, CB, BD), f.P(u0, SH, d1), f.P(u1, SH, d1), [-f.n[0], 1, -f.n[2]]);
    quad(Bk, f.P(0, CB, BD), f.P(0, CB, 0), f.P(u0, SH, d0), f.P(u0, SH, d1), [-f.d[0], 1, -f.d[2]]);
    pr(Bk, f, -0.06, BW + 0.06, CB - 0.3, CB - 0.05, 0.06, BD + 0.06, 'fblrk');                            // band under the shoulders
    pr(Bk, f, u0, u1, SH - 0.02, CT, -d0, d1, 'flrk');                                                      // shaft
    for (const uu of [u0 + 0.65, u1 - 0.65]) { pr(Bk, f, uu - 0.22, uu + 0.22, SH + 0.3, CT - 0.35, -d0 + 0.07, d0, 'flr'); pr(Bk, f, uu - 0.22, uu + 0.22, SH + 0.3, CT - 0.35, -d1, d1 + 0.07, 'klr'); }
    for (const dd of [d0 + 0.65, d1 - 0.65]) { pr(Bk, f, u0 - 0.07, u0, SH + 0.3, CT - 0.35, -(dd - 0.22), dd + 0.22, 'flk'); pr(Bk, f, u1, u1 + 0.07, SH + 0.3, CT - 0.35, -(dd - 0.22), dd + 0.22, 'frk'); }
    pr(Bk, f, u0 - 0.13, u1 + 0.13, CT - 0.35, CT, -d0 + 0.13, d1 + 0.13, 'fblrk');                          // corbel band
    tint(Bk, WHITE);
    tint(Tr, LIME);
    pr(Tr, f, u0 - 0.3, u1 + 0.3, CT, CT + 0.28, -d0 + 0.3, d1 + 0.3, 'ftblrk');                             // stone cap
    pr(Tr, f, u0 - 0.14, u1 + 0.14, CT + 0.28, CT + 0.7, -d0 + 0.14, d1 + 0.14, 'ftlrk');
    for (const uu of [u0 + 0.55, (u0 + u1) / 2, u1 - 0.55]) for (const dd of [d0 + 0.6, d1 - 0.6]) pr(Tr, f, uu - 0.3, uu + 0.3, CT + 0.7, CT + 2.2, -(dd - 0.3), dd + 0.3, 'ftlrk');
    const a = f.P(0, 0, -0.1), b = f.P(BW, 0, BD);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), CT + 2.2);
  }
  chimney(-1); chimney(1);

  // ---------------------------------------------------------------- gate piers with urns, framing the walk west of the building
  function pier(x, z) {
    tint(Tr, LIME); box(Tr, 1.6, 0.8, 1.6, x, -0.3, z);
    tint(Bk, WHITE); box(Bk, 1.36, 3.9, 1.36, x, 0.5, z);
    tint(Tr, LIME); box(Tr, 1.56, 0.22, 1.56, x, 4.4, z); box(Tr, 1.74, 0.32, 1.74, x, 4.62, z); box(Tr, 1.15, 0.2, 1.15, x, 4.94, z);
    const prof = [[0.36, 5.14], [0.32, 5.26], [0.18, 5.34], [0.17, 5.48], [0.4, 5.7], [0.5, 5.96], [0.44, 6.22], [0.25, 6.36], [0.29, 6.44], [0.17, 6.52], [0.1, 6.7], [0.01, 6.86]];
    addG(Tr, new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 8).translate(x, 0, z));
    kit.collideBox(OX + x, OZ + z, 1.74, 1.74, 0, 6.9);
  }
  pier(-57.9, 14.9); pier(-51.1, 14.9);   // either side of the walk that runs north at x = -215 to the west passage

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137475379');
  if (fp && fp.outer && fp.outer.length > 3) kit.collidePoly(fp.outer, RIDGE);
  else kit.collidePoly(RING.map(([x, z]) => [OX + x, OZ + z]), RIDGE);

  const brick = kit.material({ color: '#69392d', kind: 0, top: '#6e3e32', y0: 2, y1: 26, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#ffffff', kind: 6, vertexColors: true });
  const fin = (M, col = true) => {
    if (M.t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); M.g.push(g);
    }
    for (const g of M.g) { if (!col) g.deleteAttribute('color'); if (!g.attributes.normal) g.computeVertexNormals(); }
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl, false), glass), kit.merge(fin(Rf), slate));
  group.position.set(OX, 0, OZ);
  return { object: group };
}
