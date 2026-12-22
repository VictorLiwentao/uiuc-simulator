// Huff Hall, the former George Huff Gymnasium (opened 1925), on Fourth Street at the south end of campus.
// Georgian Revival in red brick with limestone trim, on a 61 x 91 m plan: a front range along Fourth Street between
// two end pavilions, wings running back east along the north and south sides, and the big gymnasium between them.
// Modelled from a photo of the Fourth Street (west) front: the central range under a steep pale grey-green slate roof
// with ten white flat-topped dormers, a limestone architrave band and cornice, and a stone tablet over every bay; tall
// round-arched windows with white sashes, fanlights and keystones; in the middle a limestone frontispiece: a round-
// arched entrance in a surround of alternating quoins and voussoirs, a carved tablet, a tall plain panel and a scrolled
// segmental pediment, between two square-headed side doorways under stone lintels, with a stone-ringed oculus over each
// and a short string course between. The end pavilions project slightly, with limestone quoins, two storeys of white
// sash windows, a front-facing brick gable (a closed pediment with a raking limestone coping) holding a lunette, and a
// darker slate roof that runs back as the wing roof; a big brick chimney with stone bands and a corbelled cap stands
// on each wing ridge. Low clipped hedges along the foot of the front.
// Not photographed, continued in the same language: the wing ends to the east (gabled like the front), the long
// north side, the south side with a projecting bay of tall arched windows, and the gymnasium: a plain brick east wall
// with high multi-pane windows under a low-pitched roof with a glazed monitor along its ridge.
export const meta = { name: 'Huff Hall', osm: ['w137367434'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~0.4 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.0065, OX = -473.5, OZ = 417.15, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- material buckets (vertex tinted)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, limestone + white paint, glass + iron, slate
  const tint = (M, hex) => { M.col = rgb(hex); };
  const LIME = '#d9d1bf', PAINT = '#f2f0ea', STEP = '#aca697', DOOR = '#33302c', WHITE = '#ffffff', MULCH = '#4a3526';
  const SL_C = '#a4ab9f', SL_W = '#5b6166', SL_G = '#5b5f61';   // pale front-range slate, darker wing slate, gym roof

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
  const bx = (M, x0, x1, y0, y1, z0, z1) => box(M, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2);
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
  function pr(M, fr, u0, u1, y0, y1, out, inn = 0, faces = 'ftblr') {
    const P = fr.P, f = -out, b = inn;
    if (faces.includes('f')) quad(M, P(u0, y0, f), P(u1, y0, f), P(u1, y1, f), P(u0, y1, f), fr.n);
    if (faces.includes('t')) quad(M, P(u0, y1, f), P(u1, y1, f), P(u1, y1, b), P(u0, y1, b), [0, 1, 0]);
    if (faces.includes('b')) quad(M, P(u0, y0, f), P(u1, y0, f), P(u1, y0, b), P(u0, y0, b), [0, -1, 0]);
    if (faces.includes('l')) quad(M, P(u0, y0, f), P(u0, y1, f), P(u0, y1, b), P(u0, y0, b), [-fr.d[0], 0, -fr.d[2]]);
    if (faces.includes('r')) quad(M, P(u1, y0, f), P(u1, y1, f), P(u1, y1, b), P(u1, y0, b), fr.d);
  }
  function holePts(h) {
    if (h.circle || h.ell) {
      const p = [], n = h.ell ? 16 : 14, rx = h.ell ? h.rx : h.r, ry = h.ell ? h.ry : h.r;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([h.u + Math.cos(a) * rx, h.y + Math.sin(a) * ry]); }
      return p;
    }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  const pathOf = (pts) => new THREE.Path(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g); }
  // edge faces of a polygon from depth d0 to d1, facing away from its centroid
  function edges(M, fr, pts, d0, d1) {
    let cu = 0, cy = 0; for (const [u, y] of pts) { cu += u; cy += y; } cu /= pts.length; cy /= pts.length;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      quad(M, fr.P(a[0], a[1], d0), fr.P(b[0], b[1], d0), fr.P(b[0], b[1], d1), fr.P(a[0], a[1], d1), [fr.d[0] * (mu - cu), my - cy, fr.d[2] * (mu - cu)]);
    }
  }
  // a convex stone slab 'out' proud of the wall face (front face + edges back to the wall)
  function slab(M, fr, pts, out, back = 0) { flat(M, fr, pts, -out); edges(M, fr, pts, -out, back); }
  // flat ring (outer pts, inner pts) at depth dep, with its outer edge returned back to the wall face
  function ringFlat(M, fr, outer, inner, dep) {
    const sh = shapeOf(outer); sh.holes.push(pathOf(inner));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g);
    edges(M, fr, outer, dep, 0);
  }
  const arcPts = (u, ys, r, n = 10, a0 = 0, a1 = Math.PI) => { const p = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([u + Math.cos(t) * r, ys + Math.sin(t) * r]); } return p; };
  // a bar of width wdt from p0 to p1 (wall space) at depth dep
  function bar(M, fr, p0, p1, wdt, dep) {
    const du = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(du, dy) || 1, nu = -dy / L * wdt / 2, ny = du / L * wdt / 2;
    quad(M, fr.P(p0[0] + nu, p0[1] + ny, dep), fr.P(p1[0] + nu, p1[1] + ny, dep), fr.P(p1[0] - nu, p1[1] - ny, dep), fr.P(p0[0] - nu, p0[1] - ny, dep), fr.n);
  }

  // ---------------------------------------------------------------- plan (local metres) and levels
  const XP = -30.75, XW = -29.0, XB = -17.5, XG = 29.1, XE = 30.75;       // pavilion fronts, central front, back of the front range, gym east wall, wing ends
  const ZN = -44.3, ZNI = -28.0, ZSI = 28.0, ZS = 44.3;                    // wing faces
  const ZSB = 46.2, XS0 = -20.0, XS1 = 19.3;                               // projecting bay on the south side
  const WT = 0.8, FL = WT + 0.04;                                          // water table top, door thresholds
  const BAND = [10.7, 11.05], WTOP = 11.32, EAVE = 11.6, OV = 0.45;        // architrave band, wall top, top of cornice, eave overhang
  const XR = (XW + XB) / 2, RC = EAVE + (XB - XW) / 2 + OV;               // front range ridge line and height (~17.8)
  const HW = (ZNI - ZN) / 2, RW = EAVE + HW + OV;                          // wing half width and ridge height (~20.2)
  const ZRn = (ZN + ZNI) / 2, ZRs = (ZSI + ZS) / 2;
  const GS = Math.tan(10 * Math.PI / 180), GR = EAVE + ZSI * GS;           // gym roof slope and ridge (~16.5)
  const PM = Math.tan(55 * Math.PI / 180), XH = 15.45, YM = EAVE + (HW + OV) * PM;  // hipped middle of the wings: pitch, half length, ridge (~23.9)
  const D = 0.25;                                                          // window glass depth
  const RL = [1.7, 3.8], RU = [5.6, 8.5];                                  // wing windows: lower and upper storeys
  const AW = 2.75, AY0 = 2.5, AYS = 6.5;                                   // tall arched windows: width, sill, springing
  const PANEL = [8.9, 9.6];                                                // stone tablets over the bays

  // ---------------------------------------------------------------- walls and openings
  // Brick wall with openings; each opening gets brick reveals and glass at depth D (bare: nothing). The bottom
  // reveal is left to the sill unless the opening has none. Openings are nudged a few mm so none share a line.
  function wallShape(fr, outline, holes) {
    const sh = shapeOf(outline), pts = holes.map((h, i) => {
      const ju = ((i * 0.4142 + 0.13) % 1) * 0.006, jy = ((i * 0.618 + 0.29) % 1) * 0.008;
      return holePts(h).map(([u, y]) => [u + ju, y + jy]);
    });
    for (const p of pts) sh.holes.push(pathOf(p));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); tint(Bk, WHITE); addG(Bk, g);
    for (const [hi, h] of holes.entries()) {
      if (h.bare) continue;
      const p = pts[hi], n = p.length;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = (h.circle || h.nosill) ? 0 : 1; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], D), fr.P(a[0], a[1], D), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      flat(Gl, fr, p, D);
    }
  }
  const wall = (fr, u0, u1, y0, y1, holes = []) => wallShape(fr, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], holes);

  // white sash with a frame, meeting rail and glazing bars: cols x rows lights in each of the two sashes
  function sash(fr, h, cols = 2, rows = 3) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.075, mw = 0.022;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.09); q(a + t, b - t, y1 - t, y1);
    const mr = (y0 + y1) / 2;
    q(a + t, b - t, mr - 0.04, mr + 0.04);
    for (let i = 1; i < cols; i++) { const uc = a + (b - a) * i / cols; q(uc - mw, uc + mw, y0 + 0.09, y1 - t); }
    for (const [s0, s1] of [[y0 + 0.09, mr - 0.04], [mr + 0.04, y1 - t]]) for (let k = 1; k < rows; k++) { const yc = s0 + (s1 - s0) * k / rows; q(a + t, b - t, yc - mw, yc + mw); }
  }
  // a grid of lights (steel-framed gym windows): frame, mullions and transoms
  function grid(fr, h, cols, rows) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.07, mw = 0.03;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    q(a, a + t, h.y0, h.y1); q(b - t, b, h.y0, h.y1); q(a + t, b - t, h.y0, h.y0 + t); q(a + t, b - t, h.y1 - t, h.y1);
    for (let i = 1; i < cols; i++) { const uc = a + (b - a) * i / cols; q(uc - mw, uc + mw, h.y0 + t, h.y1 - t); }
    for (let k = 1; k < rows; k++) { const yc = h.y0 + (h.y1 - h.y0) * k / rows; q(a + t, b - t, yc - mw, yc + mw); }
  }
  // white sash for a round-headed opening: frame, transom at the springing, fanlight with hub and spokes, lights below
  function archSash(fr, h, fanOnly = false) {
    const dep = D - 0.03, r = h.w / 2, a = h.u - r, b = h.u + r, ys = h.y1, t = 0.08, mw = 0.025;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    if (ys - h.y0 > 0.2) { q(a, a + t, h.y0, ys); q(b - t, b, h.y0, ys); }
    q(a + t * 0.5, b - t * 0.5, h.y0, h.y0 + 0.09);
    q(a + t, b - t, ys - 0.045, ys + 0.045);
    const N = 10;
    for (let i = 0; i < N; i++) {
      const t0 = i / N * Math.PI, t1 = (i + 1) / N * Math.PI, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      quad(Tr, fr.P(h.u + c0 * (r - t), ys + s0 * (r - t), dep), fr.P(h.u + c1 * (r - t), ys + s1 * (r - t), dep), fr.P(h.u + c1 * r, ys + s1 * r, dep), fr.P(h.u + c0 * r, ys + s0 * r, dep), fr.n);
    }
    const hub = Math.min(0.34, r * 0.22);
    const hp = arcPts(h.u, ys, hub, 3);
    for (let i = 0; i < 3; i++) bar(Tr, fr, hp[i], hp[i + 1], 0.05, dep);
    for (let k = 1; k <= 5; k++) { const th = k / 6 * Math.PI; bar(Tr, fr, [h.u + Math.cos(th) * hub, ys + Math.sin(th) * hub], [h.u + Math.cos(th) * (r - t), ys + Math.sin(th) * (r - t)], 0.04, dep); }
    if (fanOnly) return;
    const rail = h.y0 + (ys - h.y0) * 0.38;
    q(a + t, b - t, rail - 0.04, rail + 0.04);
    q(h.u - 0.04, h.u + 0.04, h.y0, ys);
    for (const s of [-1, 1]) { const uc = h.u + s * r / 2; q(uc - mw, uc + mw, h.y0 + 0.09, ys - 0.045); }
    q(a + t, b - t, (h.y0 + rail) / 2 - mw, (h.y0 + rail) / 2 + mw);
    for (const k of [1, 2]) { const yc = rail + (ys - rail) * k / 3; q(a + t, b - t, yc - mw, yc + mw); }
  }
  // a square-headed window: opening + sash, limestone sill, and by option a flat stone lintel with a keystone
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1 }; holes.push(h);
    if (o.grid) grid(fr, h, ...o.grid); else sash(fr, h, o.cols ?? 2, o.rows ?? 3);
    tint(Tr, LIME);
    pr(Tr, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, y0 - 0.14, y0 + 0.02, 0.1, D, o.cheap ? 'ft' : 'ftblr');
    if (o.lintel !== false) {
      pr(Tr, fr, u - w / 2 - 0.22, u + w / 2 + 0.22, y1, y1 + 0.3, 0.05, 0, 'fblr');
      if (o.key) pr(Tr, fr, u - 0.2, u + 0.2, y1 - 0.04, y1 + 0.38, 0.09, 0, 'fblr');
    }
    return h;
  }
  // a tall round-headed window with a keystone; y0 sill, ys springing
  function awin(fr, holes, u, y0, ys, w, o = {}) {
    const h = { u, w, y0, y1: ys, arch: true }; holes.push(h);
    archSash(fr, h);
    tint(Tr, LIME);
    pr(Tr, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, y0 - 0.14, y0 + 0.02, 0.1, D, 'ftblr');
    const cr = ys + w / 2;
    slab(Tr, fr, [[u - 0.17, cr - 0.06], [u + 0.17, cr - 0.06], [u + 0.25, cr + 0.48], [u - 0.25, cr + 0.48]], 0.08);
    if (o.panel) pr(Tr, fr, u - 0.875, u + 0.875, PANEL[0], PANEL[1], 0.06, 0, 'ftblr');
    return h;
  }
  // dark door leaves (two leaves, rails) over glass, between y0 and ys at depth dep
  function doors(fr, u, r, y0, ys, dep) {
    flat(Gl, fr, holePts({ u, w: 2 * r, y0, y1: ys }), dep);
    tint(Tr, DOOR);
    const d = dep - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, d), fr.P(u1, v0, d), fr.P(u1, v1, d), fr.P(u0, v1, d), fr.n);
    q(u - r, u - r + 0.1, y0, ys); q(u + r - 0.1, u + r, y0, ys); q(u - r, u + r, ys - 0.1, ys + 0.04);
    q(u - 0.05, u + 0.05, y0, ys); q(u - r, u + r, y0, y0 + 0.9);
    for (const s of [-1, 1]) q(u + s * r * 0.5 - 0.03, u + s * r * 0.5 + 0.03, y0 + 0.9, ys - 0.1);
  }
  // a doorway: opening (no brick reveal), stone intrados back to the doors, floor, doors and a transom or tympanum
  function portal(fr, holes, u, w, y0, y1, dep, arch, o = {}) {
    const r = w / 2, h = { u, w, y0, y1, arch, bare: true }; holes.push(h);
    const pts = holePts(h), n = pts.length;
    let cu = 0, cy = 0; for (const [a, b] of pts) { cu += a; cy += b; } cu /= n; cy /= n;
    tint(Tr, o.reveal || LIME);
    for (let i = 1; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      quad(Tr, fr.P(a[0], a[1], -0.01), fr.P(b[0], b[1], -0.01), fr.P(b[0], b[1], dep), fr.P(a[0], a[1], dep), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
    }
    tint(Tr, STEP); quad(Tr, fr.P(u - r, y0, -0.01), fr.P(u + r, y0, -0.01), fr.P(u + r, y0, dep), fr.P(u - r, y0, dep), [0, 1, 0]);
    const dt = o.doorTop ?? (arch ? y1 : y1 - 0.8);
    doors(fr, u, r, y0, dt, dep);
    if (arch) { tint(Tr, o.tym || LIME); flat(Tr, fr, holePts({ u, w, y0: dt, y1, arch: true }), dep - 0.01); }
    else {
      flat(Gl, fr, [[u - r, dt], [u + r, dt], [u + r, y1], [u - r, y1]], dep);
      tint(Tr, DOOR); const d = dep - 0.03;
      for (const k of [-1, 0, 1]) quad(Tr, fr.P(u + k * r * 0.34 - 0.03, dt, d), fr.P(u + k * r * 0.34 + 0.03, dt, d), fr.P(u + k * r * 0.34 + 0.03, y1, d), fr.P(u + k * r * 0.34 - 0.03, y1, d), fr.n);
    }
  }
  // stone steps up to a doorway: a landing 'land' deep at height yTop, then risers of ~0.17 m
  function steps(fr, u, hw, yTop, land) {
    tint(Tr, STEP);
    const n = Math.max(1, Math.round(yTop / 0.17)), rise = yTop / n;
    let out = land;
    for (let k = 0; k < n; k++) { pr(Tr, fr, u - hw - k * 0.05, u + hw + k * 0.05, 0, yTop - k * rise, out, 0, 'ftlr'); out += 0.34; }
    const a = fr.P(u - hw - n * 0.05, 0, -out), b = fr.P(u + hw + n * 0.05, 0, 0);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), yTop + 0.3);
  }
  // a door with a limestone architrave, frieze and cornice, a transom light, and steps
  function stoneDoor(fr, holes, u, r = 0.9, yt = 3.55) {
    portal(fr, holes, u, 2 * r, FL, yt, 0.4, false);
    tint(Tr, LIME);
    const s = 0.28, SP = 0.12;
    for (const k of [-1, 1]) pr(Tr, fr, k < 0 ? u - r - s : u + r, k < 0 ? u - r : u + r + s, 0, yt, SP, 0, 'flr');
    pr(Tr, fr, u - r - s, u + r + s, yt, yt + s, SP, 0, 'fblr');
    pr(Tr, fr, u - r - s, u + r + s, yt + s, yt + 0.6, SP - 0.04, 0, 'fblr');
    pr(Tr, fr, u - r - s - 0.3, u + r + s + 0.3, yt + 0.6, yt + 0.86, SP + 0.3, 0, 'ftblr');
    steps(fr, u, r + 0.6, FL, SP + 0.8);
  }
  // limestone arch ring (archivolt) round a round-headed opening, with a keystone
  function archRing(fr, u, ys, r0, r1, proud, key = true) {
    const o = arcPts(u, ys, r1, 10), i = arcPts(u, ys, r0, 10).reverse();
    tint(Tr, LIME);
    flat(Tr, fr, [...o, ...i], -proud);
    for (let k = 0; k < 10; k++) {
      const a = o[k], b = o[k + 1], mu = (a[0] + b[0]) / 2 - u, my = (a[1] + b[1]) / 2 - ys;
      quad(Tr, fr.P(a[0], a[1], -proud), fr.P(b[0], b[1], -proud), fr.P(b[0], b[1], 0), fr.P(a[0], a[1], 0), [fr.d[0] * mu, my, fr.d[2] * mu]);
    }
    if (key) slab(Tr, fr, [[u - 0.2, ys + r0 - 0.05], [u + 0.2, ys + r0 - 0.05], [u + 0.27, ys + r1 + 0.22], [u - 0.27, ys + r1 + 0.22]], proud + 0.06);
  }
  // raking limestone coping along a gable from the eave corner (u0) to the apex (uc), just under the roof verge
  function coping(fr, u0, uc, yA, slope, a = 0.36, b = 0.6, front = 0.5) {
    const off = (a / 2 + 0.02) * Math.hypot(1, slope);
    const ext = 0.3, ue = u0 + (u0 < uc ? -ext : ext), ye = yA - Math.abs(uc - ue) * slope;
    const p = fr.P(ue, ye - off, b / 2 - front), q = fr.P(uc, yA - off, b / 2 - front);
    tint(Tr, LIME); beam(Tr, p, q, a, b, fr.n);
  }

  // ---------------------------------------------------------------- the Fourth Street (west) front: central range
  {
    const fr = frame(XW, ZNI, -1, 0), L = ZSI - ZNI, holes = [], uc = L / 2;
    for (let k = 0; k < 10; k++) {
      const u = 2.8 + 5.6 * k;
      tint(Tr, LIME); pr(Tr, fr, u - 0.875, u + 0.875, PANEL[0], PANEL[1], 0.06, 0, 'ftblr');   // stone tablet over every bay
      if (k !== 4 && k !== 5) awin(fr, holes, u, AY0, AYS, AW);
    }
    entrance(fr, holes, uc);
    wall(fr, 0, L, 0.3, WTOP, holes);
    // downspouts with hopper heads at the pavilion corners
    for (const u of [0.28, L - 0.28]) {
      tint(Gl, WHITE); pr(Gl, fr, u - 0.07, u + 0.07, WT + 0.05, BAND[0] - 0.4, 0.16, -0.02, 'flr');
      pr(Gl, fr, u - 0.18, u + 0.18, BAND[0] - 0.4, BAND[0] - 0.02, 0.3, -0.02, 'ftblr');
    }
    // clipped hedges along the foot of the front, either side of the entrance steps
    for (const [u0, u1] of [[0.9, uc - 7.6], [uc + 7.6, L - 0.9]]) hedge(fr, u0, u1);
  }
  // a clipped hedge: a mulch strip planted with a row of overlapping dark leafy bushes (kit.shrub, world coordinates)
  function hedge(fr, u0, u1) {
    tint(Tr, MULCH);
    pr(Tr, fr, u0 - 0.15, u1 + 0.15, 0, 0.05, 1.6, -0.1, 'ft');
    const n = Math.max(2, Math.round((u1 - u0) / 0.68));
    for (let i = 0; i <= n; i++) {
      const p = fr.P(u0 + 0.3 + (u1 - u0 - 0.6) * i / n, 0, -0.88 + Math.sin(i * 2.7) * 0.05), [wx, wz] = W(p[0], p[2]);
      kit.shrub(wx, 0.04, wz, 0.9 + Math.sin(i * 1.9) * 0.05, 1.05, [0.88, 0.96, 0.86]);
    }
    const a = fr.P(u0, 0, -1.45), b = fr.P(u1, 0, -0.32);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), 1.0);
  }

  // The frontispiece: a round-arched entrance in a quoined limestone surround, a carved tablet, a tall panel and a
  // scrolled segmental pediment; square-headed side doorways under stone lintels, an oculus over each.
  function entrance(fr, holes, uc) {
    steps(fr, uc, 6.6, FL, 1.6);
    const r = 1.45, ys = 4.05;
    portal(fr, holes, uc, 2 * r, FL, ys, 0.6, true, { doorTop: 3.62 });
    tint(Tr, DOOR); pr(Tr, fr, uc - r, uc + r, 3.58, 3.7, -0.5, 0.6, 'fb');
    tint(Tr, LIME);
    // quoined jambs: alternating long and short blocks
    const nq = 6, qh = (ys - FL) / nq;
    for (let i = 0; i < nq; i++) {
      const e = i % 2 ? 0.5 : 0.78, y0 = FL + i * qh;
      for (const s of [-1, 1]) pr(Tr, fr, s < 0 ? uc - r - e : uc + r, s < 0 ? uc - r : uc + r + e, y0, y0 + qh, 0.1, 0, 'ftblr');
    }
    pr(Tr, fr, uc - r - 0.85, uc - r, ys - 0.2, ys, 0.14, 0, 'ftblr');   // impost blocks
    pr(Tr, fr, uc + r, uc + r + 0.85, ys - 0.2, ys, 0.14, 0, 'ftblr');
    // voussoirs, alternating in length, and a deep keystone
    for (let i = 0; i < 9; i++) {
      const t0 = i / 9 * Math.PI, t1 = (i + 1) / 9 * Math.PI, key = i === 4, r1 = key ? 2.55 : (i % 2 ? 2.05 : 2.3);
      const P = (rr, t) => [uc + Math.cos(t) * rr, ys + Math.sin(t) * rr];
      slab(Tr, fr, [P(r, t0), P(r1, t0), P(r1, t1), P(r, t1)], key ? 0.16 : 0.1);
    }
    // carved tablet with a cartouche, tall plain panel with a raised field, scrolled segmental pediment
    const y2 = 6.45, y3 = 7.45, y4 = 9.7;
    pr(Tr, fr, uc - 1.1, uc + 1.1, y2, y3, 0.12, 0, 'ftblr');
    // (a domed oval shield in a raised rim, a swag of cloth hanging from a rosette on either side)
    const put = (g, u, y, out) => { g.translate(u, y, out); g.applyMatrix4(fr.m); addG(Tr, g); };
    const tube = (pts, r, seg = 10) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([u, y, w]) => new V3(u, y, w))), seg, r, 6), uc, 0, 0);
    put(new THREE.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(0.25, 0.33, 0.1), uc, 6.95, 0.12);
    put(new THREE.TorusGeometry(1, 0.13, 6, 20).scale(0.3, 0.39, 0.4), uc, 6.95, 0.14);
    for (const s of [-1, 1]) {
      tube([[s * 0.92, 7.24, 0.14], [s * 0.76, 6.98, 0.17], [s * 0.56, 6.9, 0.17], [s * 0.36, 7.08, 0.15]], 0.055);
      tube([[s * 0.92, 7.24, 0.14], [s * 0.95, 7.0, 0.15], [s * 0.91, 6.72, 0.14]], 0.045, 5);
      put(new THREE.SphereGeometry(0.075, 8, 6), uc + s * 0.92, 7.24, 0.14);
    }
    pr(Tr, fr, uc - 1.15, uc + 1.15, y3, y4, 0.1, 0, 'ftblr');
    pr(Tr, fr, uc - 0.82, uc + 0.82, y3 + 0.3, y4 - 0.3, 0.15, 0, 'ftblr');
    pr(Tr, fr, uc - 1.32, uc + 1.32, y4, y4 + 0.16, 0.22, 0, 'ftblr');
    {
      // a low tympanum, two swan-neck scrolls rising over it and an urn on a block between them
      const ped = [[uc - 1.3, y4 + 0.16], [uc + 1.3, y4 + 0.16]];
      for (let i = 0; i <= 8; i++) { const t = i / 8; ped.push([uc + 1.3 - 2.6 * t, y4 + 0.3 + 0.36 * Math.sin(t * Math.PI)]); }
      slab(Tr, fr, ped, 0.12);
      const neck = [[1.34, 0.24], [1.16, 0.31], [0.98, 0.43], [0.8, 0.62], [0.62, 0.8], [0.44, 0.88], [0.3, 0.8]];
      for (const s of [-1, 1]) for (let i = 0; i < neck.length - 1; i++) {
        const [a, b] = [neck[i], neck[i + 1]], h = 0.17 - i * 0.012;
        slab(Tr, fr, [[uc + s * a[0], y4 + a[1] - h / 2], [uc + s * b[0], y4 + b[1] - h / 2], [uc + s * b[0], y4 + b[1] + h / 2], [uc + s * a[0], y4 + a[1] + h / 2]], 0.24);
      }
      pr(Tr, fr, uc - 0.17, uc + 0.17, y4 + 0.16, y4 + 0.62, 0.26, 0, 'ftblr');
      put(new THREE.LatheGeometry([[0.09, 0], [0.05, 0.07], [0.15, 0.2], [0.16, 0.32], [0.07, 0.4], [0.1, 0.46], [0.03, 0.56], [0, 0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 10), uc, y4 + 0.62, 0.13);
    }
    // side doorways under stone lintels, with quoined jambs; an oculus over each and a string course between
    for (const s of [-1, 1]) {
      const u = uc + s * 4.5, rr = 1.0, yt = 4.0;
      portal(fr, holes, u, 2 * rr, FL, yt, 0.9, false, { reveal: '#c9c1ae' });
      tint(Tr, LIME);
      for (let i = 0; i < 6; i++) {
        const e = i % 2 ? 0.42 : 0.66, y0 = FL + i * (yt - FL) / 6, y1 = y0 + (yt - FL) / 6;
        pr(Tr, fr, u - rr - e, u - rr, y0, y1, 0.08, 0, 'ftblr');
        pr(Tr, fr, u + rr, u + rr + e, y0, y1, 0.08, 0, 'ftblr');
      }
      pr(Tr, fr, u - rr - 0.7, u + rr + 0.7, yt, yt + 0.5, 0.14, 0, 'fblr');
      pr(Tr, fr, u - rr - 0.82, u + rr + 0.82, yt + 0.5, yt + 0.66, 0.22, 0, 'ftblr');
      const oc = { circle: true, u, y: 6.75, r: 0.72 }; holes.push(oc);
      ringFlat(Tr, fr, holePts({ circle: true, u, y: 6.75, r: 1.02 }), holePts(oc), -0.09);
      for (const [du, dy, w, h] of [[0, 1.0, 0.34, 0.4], [0, -1.0, 0.34, 0.4], [1.02, 0, 0.42, 0.32], [-1.02, 0, 0.42, 0.32]])
        pr(Tr, fr, u + du - w / 2, u + du + w / 2, 6.75 + dy - h / 2, 6.75 + dy + h / 2, 0.14, 0, 'ftblr');
      tint(Tr, PAINT);
      const dep = D - 0.03;
      bar(Tr, fr, [u - 0.72, 6.75], [u + 0.72, 6.75], 0.05, dep); bar(Tr, fr, [u, 6.03], [u, 7.47], 0.05, dep);
      tint(Tr, LIME);
      const a0 = s < 0 ? uc - 6.6 : uc + 1.15, a1 = s < 0 ? u - 1.25 : u - 1.25, b0 = u + 1.25, b1 = s < 0 ? uc - 1.15 : uc + 6.6;
      pr(Tr, fr, a0, a1, 6.62, 6.88, 0.07, 0, 'ftblr');
      pr(Tr, fr, b0, b1, 6.62, 6.88, 0.07, 0, 'ftblr');
    }
  }

  // ---------------------------------------------------------------- pavilions and wing ends
  // Three bays: square-headed sashes in two storeys at the sides; a stone doorway under a round-headed window in the
  // middle; a brick gable (closed pediment) with a lunette under a limestone archivolt, and raking copings.
  function pavilion(fr, L, o = {}) {
    const holes = [], uc = L / 2;
    for (const u of [3.0, L - 3.0]) {
      win(fr, holes, u, ...RL, 1.95, { lintel: false });
      win(fr, holes, u, ...RU, 1.95, { lintel: false });
    }
    stoneDoor(fr, holes, uc);
    awin(fr, holes, uc, RU[0], 7.9, 1.9);
    const ys = EAVE + 0.3, lr = 2.1, lun = { u: uc, w: 2 * lr, y0: ys - 0.14, y1: ys, arch: true };
    holes.push(lun); archSash(fr, lun, true);
    archRing(fr, uc, ys, lr, lr + 0.34, 0.08);
    tint(Tr, LIME); pr(Tr, fr, uc - lr - 0.5, uc + lr + 0.5, EAVE - 0.02, ys - 0.12, 0.2, D, 'ftblr');
    wallShape(fr, [[0, 0.3], [L, 0.3], [L, EAVE + OV - 0.05], [uc, RW - 0.05], [0, EAVE + OV - 0.05]], holes);
    coping(fr, 0, uc, RW, 1); coping(fr, L, uc, RW, 1);
    if (o.hedge) { hedge(fr, 0.9, uc - 1.95); hedge(fr, uc + 1.95, L - 0.9); }
  }
  pavilion(frame(XP, ZN, -1, 0), ZNI - ZN, { hedge: true });           // north pavilion, Fourth Street
  pavilion(frame(XP, ZSI, -1, 0), ZS - ZSI, { hedge: true });          // south pavilion, Fourth Street
  pavilion(frame(XE, ZNI, 1, 0), ZNI - ZN);                            // east end of the north wing
  pavilion(frame(XE, ZS, 1, 0), ZS - ZSI);                             // east end of the south wing
  // short returns where the pavilions stand proud of the front range and of the gym
  wall(frame(XP, ZNI, 0, 1), 0, XW - XP, 0.3, WTOP);
  wall(frame(XW, ZSI, 0, -1), 0, XW - XP, 0.3, WTOP);
  wall(frame(XG, ZNI, 0, 1), 0, XE - XG, 0.3, WTOP);
  wall(frame(XE, ZSI, 0, -1), 0, XE - XG, 0.3, WTOP);
  // limestone quoins on the pavilion corners: alternating long and short blocks wrapping both faces
  function quoins(x, z, sx, sz) {
    tint(Tr, LIME);
    const n = 20, h = (BAND[0] - FL) / n, p = 0.045;
    for (let i = 0; i < n; i++) {
      const a = i % 2 ? 0.45 : 0.78, b = i % 2 ? 0.78 : 0.45, y0 = FL + i * h;
      const xa = x - sx * a, xb = x + sx * p, za = z - sz * b, zb = z + sz * p;
      bx(Tr, Math.min(xa, xb), Math.max(xa, xb), y0, y0 + h - 0.015, Math.min(za, zb), Math.max(za, zb));
    }
  }
  quoins(XP, ZN, -1, -1); quoins(XP, ZNI, -1, 1); quoins(XP, ZSI, -1, -1); quoins(XP, ZS, -1, 1);
  quoins(XE, ZN, 1, -1); quoins(XE, ZNI, 1, 1); quoins(XE, ZSI, 1, -1); quoins(XE, ZS, 1, 1);

  // ---------------------------------------------------------------- the long sides (no photos: same language)
  // north side, along Gregory Drive: thirteen bays in two storeys, a stone doorway in the middle
  {
    const fr = frame(XE, ZN, 0, -1), L = XE - XP, holes = [];
    for (let k = 0; k < 13; k++) {
      const u = 3.75 + 4.5 * k;
      if (k === 6) { stoneDoor(fr, holes, u); awin(fr, holes, u, RU[0], 7.9, 1.9); continue; }
      win(fr, holes, u, ...RL, 1.85, { lintel: false });
      win(fr, holes, u, ...RU, 1.85, { lintel: false });
    }
    wall(fr, 0, L, 0.3, WTOP, holes);
  }
  // south side: two bays at each end, and a projecting bay of seven tall arched windows with an arched doorway
  {
    const fr = frame(XP, ZS, 0, 1), L = XE - XP, ub0 = XS0 - XP, ub1 = XS1 - XP;
    for (const [u0, u1, us] of [[0, ub0, [3.4, 7.6]], [ub1, L, [L - 7.6, L - 3.4]]]) {
      const holes = [];
      for (const u of us) { win(fr, holes, u, ...RL, 1.85, { lintel: false }); win(fr, holes, u, ...RU, 1.85, { lintel: false }); }
      wall(fr, u0, u1, 0.3, WTOP, holes);
    }
    const fb = frame(XS0, ZSB, 0, 1), LB = XS1 - XS0, holes = [];
    for (let k = 0; k < 7; k++) {
      const u = LB / 2 + (k - 3) * 5.6;
      tint(Tr, LIME); pr(Tr, fb, u - 0.875, u + 0.875, PANEL[0], PANEL[1], 0.06, 0, 'ftblr');
      if (k !== 3) { awin(fb, holes, u, AY0, AYS, AW); continue; }
      // arched doorway: doors under a fanlight, in a stone surround with a keystone
      const h = { u, w: 2.4, y0: FL, y1: AYS, arch: true, bare: true }; holes.push(h);
      const pts = holePts(h); let cu = 0, cy = 0; for (const [a, b] of pts) { cu += a; cy += b; } cu /= pts.length; cy /= pts.length;
      tint(Tr, LIME);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Tr, fb.P(a[0], a[1]), fb.P(b[0], b[1]), fb.P(b[0], b[1], 0.45), fb.P(a[0], a[1], 0.45), [fb.d[0] * (cu - mu), cy - my, fb.d[2] * (cu - mu)]);
      }
      doors(fb, u, 1.2, FL, 3.9, 0.45);
      flat(Gl, fb, holePts({ u, w: 2.4, y0: 3.9, y1: AYS, arch: true }), 0.45);
      tint(Tr, PAINT);
      bar(Tr, fb, [u - 1.2, AYS], [u + 1.2, AYS], 0.08, 0.42);
      for (const du of [-0.6, 0, 0.6]) bar(Tr, fb, [u + du, 3.95], [u + du, AYS], 0.05, 0.42);
      for (const th of [0.25, 0.5, 0.75]) bar(Tr, fb, [u, AYS], [u + Math.cos(th * Math.PI) * 1.2, AYS + Math.sin(th * Math.PI) * 1.2], 0.04, 0.42);
      archRing(fb, u, AYS, 1.2, 1.5, 0.08);
      for (const s of [-1, 1]) pr(Tr, fb, u + s * 1.35 - 0.15, u + s * 1.35 + 0.15, FL, AYS, 0.08, 0, 'flr');
      steps(fb, u, 1.6, FL, 0.9);
    }
    wall(fb, 0, LB, 0.3, WTOP, holes);
    wall(frame(XS0, ZS, -1, 0), 0, ZSB - ZS, 0.3, WTOP);
    wall(frame(XS1, ZSB, 1, 0), 0, ZSB - ZS, 0.3, WTOP);
  }
  // the gymnasium's east wall between the wing ends: high windows, small ground-floor windows, doors in the middle
  {
    const fr = frame(XG, ZSI, 1, 0), L = ZSI - ZNI, holes = [];
    for (let k = 0; k < 10; k++) {
      const u = 2.8 + 5.6 * k;
      win(fr, holes, u, 6.1, 10.1, 2.7, { grid: [3, 5], lintel: false });
      if (k !== 4 && k !== 5) win(fr, holes, u, 1.6, 3.2, 1.7, { cols: 2, rows: 2, lintel: false });
    }
    stoneDoor(fr, holes, L / 2, 1.2, 3.6);
    wallShape(fr, [[0, 0.3], [L, 0.3], [L, EAVE - 0.03], [L / 2, GR - 0.06], [0, EAVE - 0.03]], holes);
    coping(fr, 0, L / 2, GR, GS, 0.32, 0.5, 0.42); coping(fr, L, L / 2, GR, GS, 0.32, 0.5, 0.42);
  }

  // ---------------------------------------------------------------- water table, architrave band and cornice
  const RING = [[XP, ZN], [XE, ZN], [XE, ZNI], [XG, ZNI], [XG, ZSI], [XE, ZSI], [XE, ZS], [XS1, ZS], [XS1, ZSB], [XS0, ZSB], [XS0, ZS], [XP, ZS], [XP, ZSI], [XW, ZSI], [XW, ZNI], [XP, ZNI]];
  const ext = (ring, y0, y1, off, hex = LIME) => { tint(Tr, hex); addG(Tr, kit.extrude(kit.offset(ring, off), y0, y1)); };
  ext(RING, -0.2, WT - 0.1, 0.08);                 // water table
  ext(RING, WT - 0.1, FL - 0.008, 0.12);           // (just under the thresholds and landings it runs through)
  ext(RING, BAND[0], BAND[1], 0.05);               // architrave band
  ext(RING, WTOP - 0.07, WTOP + 0.05, 0.12);       // cornice: bed mould, corona, cyma
  ext(RING, WTOP + 0.05, EAVE - 0.1, 0.3);
  ext(RING, EAVE - 0.1, EAVE, OV);

  // ---------------------------------------------------------------- roofs
  {
    const E = EAVE, x0 = XP - 0.4, x1 = XE + 0.4;
    // wing roofs: steep slate gables running back from the pavilion fronts, dying into a taller hipped roof over the
    // middle of each wing (its hip end shows over the front range ridge, behind the chimney)
    tint(Rf, SL_W);
    const xa = -XH - OV, xb = XH + OV, xr = XH + OV - (HW + OV);
    for (const [za, zb, zr] of [[ZN - OV, ZNI + OV, ZRn], [ZSI - OV, ZS + OV, ZRs]]) {
      for (const [u0, u1] of [[x0, -xr + 0.4], [xr - 0.4, x1]]) {
        quad(Rf, [u0, E, za], [u1, E, za], [u1, RW, zr], [u0, RW, zr], [0, 1, -1]);
        quad(Rf, [u0, E, zb], [u1, E, zb], [u1, RW, zr], [u0, RW, zr], [0, 1, 1]);
      }
      quad(Rf, [xa, E, za], [xb, E, za], [xr, YM, zr], [-xr, YM, zr], [0, 1, -1]);
      quad(Rf, [xa, E, zb], [xb, E, zb], [xr, YM, zr], [-xr, YM, zr], [0, 1, 1]);
      tri(Rf, [xa, E, za], [xa, E, zb], [-xr, YM, zr], [-1, 1, 0]);
      tri(Rf, [xb, E, za], [xb, E, zb], [xr, YM, zr], [1, 1, 0]);
    }
    // lean-to over the projecting south bay, up into the wing roof
    { const zo = ZSB + OV, zm = ZS + OV - 1.15, ym = E + 1.15, xa = XS0 - OV, xb = XS1 + OV;
      quad(Rf, [xa, E, zo], [xb, E, zo], [xb, ym, zm], [xa, ym, zm], [0, 3, 1]);
      tri(Rf, [xa, E, zo], [xa, ym, zm], [xa, E, zm], [-1, 0, 0]); tri(Rf, [xb, E, zo], [xb, ym, zm], [xb, E, zm], [1, 0, 0]); }
    // front range: pale slate, its ends running into the wing roofs
    tint(Rf, SL_C);
    quad(Rf, [XW - OV, E, ZRn], [XW - OV, E, ZRs], [XR, RC, ZRs], [XR, RC, ZRn], [-1, 1, 0]);
    quad(Rf, [XB + OV, E, ZRn], [XB + OV, E, ZRs], [XR, RC, ZRs], [XR, RC, ZRn], [1, 1, 0]);
    // gymnasium: a low-pitched roof between the wings, from the back of the front range to the east gable
    tint(Rf, SL_G);
    const xg = XG + 0.35;
    quad(Rf, [XR, E, ZNI], [xg, E, ZNI], [xg, GR, 0], [XR, GR, 0], [0, 1, -GS]);
    quad(Rf, [XR, E, ZSI], [xg, E, ZSI], [xg, GR, 0], [XR, GR, 0], [0, 1, GS]);
    // glazed monitor along the gym ridge
    const mx0 = -6, mx1 = 22, mz = 4, my0 = E + (ZSI - mz) * GS - 0.25, my1 = GR + 0.55, mr = my1 + 0.6;
    for (const s of [-1, 1]) {
      const fr = s < 0 ? frame(mx1, -mz, 0, -1) : frame(mx0, mz, 0, 1), L = mx1 - mx0;
      flat(Gl, fr, [[0, my0], [L, my0], [L, my1], [0, my1]], 0);
      tint(Tr, PAINT);
      for (let k = 0; k <= 14; k++) { const u = 0.3 + k * (L - 0.6) / 14; pr(Tr, fr, u - 0.05, u + 0.05, my0, my1, 0.04, 0, 'f'); }
      pr(Tr, fr, 0.3, L - 0.3, my1 - 0.08, my1, 0.04, 0, 'f');
      tint(Rf, SL_G);
      quad(Rf, [mx0 - 0.35, my1, s * (mz + 0.35)], [mx1 + 0.35, my1, s * (mz + 0.35)], [mx1 + 0.35, mr, 0], [mx0 - 0.35, mr, 0], [0, 1, s * 0.6]);
    }
    for (const [x, n] of [[mx0, -1], [mx1, 1]]) {
      const fr = n < 0 ? frame(x, -mz, -1, 0) : frame(x, mz, 1, 0);
      tint(Tr, SL_G); flat(Tr, fr, [[0, my0], [2 * mz, my0], [2 * mz, my1], [mz, mr - 0.02], [0, my1]], 0);
    }
  }

  // flat-topped white dormers; u along the wall frame fr, face set 'back' metres behind the wall face, on a 45 deg roof
  // whose plane passes through (wall face + OV, EAVE)
  function dormer(fr, u, back, slate, pit = 1) {
    const yr = EAVE + (back + OV) * pit, hw = 0.92, yb = yr - 0.3, wy0 = yr + 0.2, wy1 = wy0 + 1.72, yt = wy1 + 0.28, ww = 0.6;
    const bk = (yt + 0.34 - EAVE) / pit - OV + 0.15;
    tint(Rf, slate);
    pr(Rf, fr, u - hw, u + hw, yb, yt, -back, bk, 'lr');                                   // slate cheeks
    tint(Tr, PAINT);
    const f = back - 0.08;
    pr(Tr, fr, u - hw - 0.06, u + hw + 0.06, yb, wy0, -f, back + 0.05, 'ftlr');
    pr(Tr, fr, u - hw - 0.06, u + hw + 0.06, wy1, yt, -f, back + 0.05, 'flr');
    pr(Tr, fr, u - hw - 0.06, u - ww, wy0, wy1, -f, back + 0.05, 'flr');
    pr(Tr, fr, u + ww, u + hw + 0.06, wy0, wy1, -f, back + 0.05, 'flr');
    flat(Gl, fr, [[u - ww, wy0], [u + ww, wy0], [u + ww, wy1], [u - ww, wy1]], back + 0.05);
    const dep = back + 0.02, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    q(u - 0.045, u + 0.045, wy0, wy1);
    for (const s of [-1, 1]) q(u + s * ww / 2 - 0.018, u + s * ww / 2 + 0.018, wy0, wy1);
    for (const k of [1, 2]) { const yc = wy0 + (wy1 - wy0) * k / 3; q(u - ww, u + ww, yc - 0.018, yc + 0.018); }
    pr(Tr, fr, u - hw - 0.17, u + hw + 0.17, yt - 0.02, yt + 0.18, -(back - 0.22), bk, 'ftblr');   // cornice and flat top
    tint(Rf, slate);
    pr(Rf, fr, u - hw - 0.19, u + hw + 0.19, yt + 0.18, yt + 0.26, -(back - 0.25), bk + 0.1, 'ftlr');
  }
  { const fr = frame(XW, ZNI, -1, 0); for (let k = 0; k < 10; k++) dormer(fr, 2.8 + 5.6 * k, 1.0, SL_C); }
  { const fr = frame(XE, ZN, 0, -1); for (const k of [1, 4, 6, 8, 11]) dormer(fr, 3.75 + 4.5 * k, 1.0, SL_W, k === 1 || k === 11 ? 1 : PM); }
  { const fr = frame(XP, ZS, 0, 1); for (const k of [2, 3, 4]) dormer(fr, XS0 - XP + (XS1 - XS0) / 2 + (k - 3) * 5.6, 2.3, SL_W, PM); }

  // ---------------------------------------------------------------- chimneys: big brick stacks on the wing ridges
  function chimney(x, z, wx, wz, y0, top) {
    tint(Bk, WHITE);
    box(Bk, wx, top - 0.3 - y0, wz, x, y0, z);
    tint(Tr, LIME);
    box(Tr, wx + 0.2, 0.36, wz + 0.2, x, top - 4.95, z);               // stone band
    box(Tr, wx + 0.16, 0.28, wz + 0.16, x, top - 0.95, z);             // upper band
    box(Tr, wx + 0.26, 0.3, wz + 0.26, x, top - 0.3, z);               // corbelled cap
    tint(Gl, '#1a1a1a'); bx(Gl, x - wx / 2 + 0.35, x + wx / 2 - 0.35, top, top + 0.02, z - wz / 2 + 0.35, z + wz / 2 - 0.35);
  }
  chimney(XP + 12.0, ZRn, 2.4, 3.4, RW - 1.5, 26.7);
  chimney(XP + 12.0, ZRs, 2.4, 3.4, RW - 1.5, 26.7);

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137367434');
  if (fp && fp.outer && fp.outer.length > 3) kit.collidePoly(fp.outer, YM);

  const brick = kit.material({ color: '#7a5c55', kind: 0, top: '#7d5f57', y0: 2, y1: 20, vertexColors: true });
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
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
