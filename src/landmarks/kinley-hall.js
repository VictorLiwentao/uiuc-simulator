// David Kinley Hall (1920s), on the west side of the South Quad, its long east front facing Mumford Hall across the
// lawn. Georgian Revival in dark red brick with limestone trim under a steep grey slate hipped roof.
// Modelled from a photo of the north end and the east front: three storeys on a limestone water table; limestone
// quoins at every corner; a limestone sill course under the top floor, a limestone frieze and a moulded cornice;
// white multi-pane sashes in real openings, rectangular with keystones on the top floor and segmental-headed under
// projecting brick hoods on the second floor (three wider bays on each end). A shallow central pavilion carries a
// broad pediment with a brick tympanum, a limestone raking cornice, a large oval window and two smaller ones. The
// second bay from each end of the front is a limestone frontispiece: a stone-framed top window, an apron panel and a
// round-arched window with an archivolt. Roof: four white dormers a side right above the cornice, one on each hipped
// end, two tall brick chimneys with stone caps on each half of the front slope; dark downspouts with leader heads.
// Not visible in the photo, so kept plain and in the same vocabulary: the ground floor (keyed windows, a stone
// doorway with steps in the pavilion), the rear (west) side and the short rear wing at the centre.
export const meta = { name: 'David Kinley Hall', osm: ['w137367409'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~0.4 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.0065, OX = -97.4, OZ = 413.35, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- material buckets (brick, trim and slate carry tints)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, limestone + white paint, glass + iron, slate + lead
  const tint = (M, hex) => { M.col = rgb(hex); };
  const LIME = '#d2cdc1', PAINT = '#f4f2ec', WHITE = '#ffffff', HOOD = '#b8a29a', STEP = '#aea89c', DOOR = '#4a3a30';
  const LEAD = '#c4c8c8';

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
  // segmental arc of half-span hw and rise 'rise' springing at ys, from the right end (u+hw) to the left (u-hw)
  function segArc(u, hw, ys, rise, n, grow = 0) {
    const R = (hw * hw + rise * rise) / (2 * rise), cy = ys + rise - R, a0 = Math.asin(hw / R), o = [];
    for (let i = 0; i <= n; i++) { const t = a0 - 2 * a0 * i / n; o.push([u + Math.sin(t) * (R + grow), cy + Math.cos(t) * (R + grow)]); }
    return o;
  }
  function holePts(h) {
    if (h.circle) {
      const p = [], rx = h.rx ?? h.r, ry = h.ry ?? h.r, n = h.n || 16;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([h.u + Math.cos(a) * rx, h.y + Math.sin(a) * ry]); }
      return p;
    }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (h.arch) {
      const r = h.w / 2, p = [[a, h.y0], [b, h.y0]];
      for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
      return p;
    }
    if (h.seg) return [[a, h.y0], [b, h.y0], ...segArc(h.u, h.w / 2, h.y1, h.seg, 8)];
    return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g); }
  const rect = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];

  // ---------------------------------------------------------------- plan (local metres) and levels
  const XW = -8.1, XE = 8.3, ZN = -46.35, ZS = 46.35;      // main block
  const XP = 10.1, PZ = 11.35;                              // central pavilion: front, half width
  const XR = -20.55, RZ0 = -7.3, RZ1 = 6.4;                 // rear wing
  const RING = [[XE, ZN], [XE, -PZ], [XP, -PZ], [XP, PZ], [XE, PZ], [XE, ZS], [XW, ZS], [XW, RZ1], [XR, RZ1], [XR, RZ0], [XW, RZ0], [XW, ZN]];
  const BT = 1.3, FL = 1.3;                                 // water table top / ground floor
  const RG = [2.1, 4.5], RS = [6.5, 8.95], SEG = 0.42, RT = [10.95, 13.25];   // window rows (second floor: springing)
  const SC = [10.71, 10.95], FR0 = 13.6, CR = 14.25, EAVE = 14.7, OV = 0.5;
  const PIT = Math.tan(42 * Math.PI / 180), D = 0.25, WG = 1.75, WS = 1.9;
  // bay positions measured from a wing's outer end (eight per wing; the second is the stone frontispiece)
  const U = [3.0, 8.0, 12.4, 16.5, 20.7, 24.8, 28.9, 33.0];

  // ---------------------------------------------------------------- walls, windows
  // Brick wall face with openings; each opening gets reveals (the sill or sill course covers the bottom one)
  function wall(fr, outline, holes) {
    const sh = shapeOf(outline);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); tint(Bk, WHITE); addG(Bk, g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, M = h.stone ? Tr : Bk, dd = h.D || D;
      tint(M, h.stone ? LIME : WHITE);
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = h.circle ? 0 : 1; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(M, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      flat(Gl, fr, p, dd);
    }
  }
  // A long wall cut into panels (a slice per bay, a band per storey) with one opening each: earcut leaves hairline
  // cracks when it bridges many holes whose sills or jambs lie on one line.
  function wallRect(fr, u0, u1, y0, y1, holes) {
    const ext = (h) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [u, y] of holePts(h)) { a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, y); d = Math.max(d, y); } return { h, a, b, c, d }; };
    const hs = holes.map(ext).sort((p, q) => p.a - q.a), cl = [];
    for (const x of hs) { const c = cl[cl.length - 1]; if (c && x.a < c.b + 0.05) { c.hs.push(x); c.b = Math.max(c.b, x.b); } else cl.push({ a: x.a, b: x.b, hs: [x] }); }
    if (!cl.length) { wall(fr, rect(u0, u1, y0, y1), []); return; }
    let start = u0;
    cl.forEach((c, i) => {
      const end = i + 1 < cl.length ? (c.b + cl[i + 1].a) / 2 : u1;
      const col = c.hs.sort((p, q) => p.c - q.c);
      let yb = y0;
      col.forEach((x, k) => { const yt = k + 1 < col.length ? (x.d + col[k + 1].c) / 2 : y1; wall(fr, rect(start, end, yb, yt), [x.h]); yb = yt; });
      start = end;
    });
  }
  // white sashes: frame, meeting rail, centre mullion; muntins (four lights across, two per sash) by detail level
  function sash(fr, h, mun) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.07, m = 0.045, mw = 0.018;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    const curved = h.seg || h.arch, top = h.arch ? y1 + h.w / 2 : h.seg ? y1 + h.seg : y1;
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.09);
    if (curved) q(a + t, b - t, y1 - 0.05, y1 + 0.03); else q(a + t, b - t, y1 - t, y1);
    const mr = (y0 + y1) / 2 + (curved ? 0 : 0.08);
    q(a + t, b - t, mr - 0.035, mr + 0.035);
    q(h.u - m, h.u + m, y0, top - 0.04);
    if (mun < 1) return;
    const hw = (h.w - 2 * t - 2 * m) / 2;
    for (const uc of [a + t + hw / 2, h.u + m + hw / 2]) q(uc - mw, uc + mw, y0 + 0.09, y1);
    for (const yc of [(y0 + 0.09 + mr) / 2, (mr + y1) / 2]) q(a + t, b - t, yc - mw, yc + mw);
  }
  // a window: opening + sash + limestone sill (+ keystone from the head up to y = o.key)
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1, seg: o.seg, arch: o.arch }; holes.push(h);
    sash(fr, h, o.mun ?? 2);
    tint(Tr, LIME);
    if (o.sill !== false) pr(Tr, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.15, y0 + 0.02, 0.08, D, o.cheap ? 'ft' : 'ftblr');
    if (o.key) pr(Tr, fr, u - 0.2, u + 0.2, y1 - 0.06, o.key, o.kp || 0.06, 0, o.cheap ? 'f' : 'fblr');
    return h;
  }
  // limestone architrave round a rectangular opening (jambs + head)
  function surround(fr, u, y0, y1, w, s = 0.24, p = 0.06) {
    tint(Tr, LIME);
    pr(Tr, fr, u - w / 2 - s, u - w / 2, y0, y1, p, 0, 'flr');
    pr(Tr, fr, u + w / 2, u + w / 2 + s, y0, y1, p, 0, 'flr');
    pr(Tr, fr, u - w / 2 - s, u + w / 2 + s, y1, y1 + s, p, 0, 'fblrt');
  }
  // limestone archivolt round a semicircular head springing at ys, with a keystone and imposts
  function archivolt(fr, u, ys, r0, r1, p) {
    tint(Tr, LIME);
    const n = 12, o = [], i0 = [];
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; o.push([u + Math.cos(t) * r1, ys + Math.sin(t) * r1]); i0.push([u + Math.cos(t) * r0, ys + Math.sin(t) * r0]); }
    flat(Tr, fr, [...o, ...i0.slice().reverse()], -p);
    for (let i = 0; i < n; i++) {
      const a = o[i], b = o[i + 1]; quad(Tr, fr.P(a[0], a[1], -p), fr.P(b[0], b[1], -p), fr.P(b[0], b[1]), fr.P(a[0], a[1]), [fr.d[0] * (a[0] + b[0] - 2 * u), a[1] + b[1] - 2 * ys, fr.d[2] * (a[0] + b[0] - 2 * u)]);
    }
    pr(Tr, fr, u - 0.21, u + 0.21, ys + r0 - 0.1, ys + r1 + 0.14, p + 0.04, 0, 'ftblr');
    for (const s of [-1, 1]) pr(Tr, fr, u + s * (r0 + r1) / 2 - (r1 - r0) / 2 - 0.05, u + s * (r0 + r1) / 2 + (r1 - r0) / 2 + 0.05, ys - 0.2, ys, p + 0.02, 0, 'ftblr');
  }
  // segmental brick hood (eyebrow) over a segmental window springing at ys
  function hood(fr, u, w, ys, rise) {
    const hw = w / 2, R = (hw * hw + rise * rise) / (2 * rise), cy = ys + rise - R;
    const r0 = R + 0.04, r1 = R + 0.34, a1 = Math.asin(Math.min(0.98, (hw + 0.3) / r1)), n = 8, P = 0.1;
    const inner = [], outer = [];
    for (let i = 0; i <= n; i++) { const t = -a1 + 2 * a1 * i / n; inner.push([u + Math.sin(t) * r0, cy + Math.cos(t) * r0]); outer.push([u + Math.sin(t) * r1, cy + Math.cos(t) * r1]); }
    tint(Bk, HOOD);
    flat(Bk, fr, [...inner, ...outer.slice().reverse()], -P);
    for (let i = 0; i < n; i++) {
      const a = inner[i], b = inner[i + 1]; quad(Bk, fr.P(a[0], a[1], -P), fr.P(b[0], b[1], -P), fr.P(b[0], b[1]), fr.P(a[0], a[1]), [0, -1, 0]);
      const c = outer[i], d = outer[i + 1]; quad(Bk, fr.P(c[0], c[1], -P), fr.P(d[0], d[1], -P), fr.P(d[0], d[1]), fr.P(c[0], c[1]), [0, 1, 0]);
    }
    for (const [A, B, s] of [[inner[0], outer[0], -1], [inner[n], outer[n], 1]]) quad(Bk, fr.P(A[0], A[1], -P), fr.P(B[0], B[1], -P), fr.P(B[0], B[1]), fr.P(A[0], A[1]), [fr.d[0] * s, -0.5, fr.d[2] * s]);
    tint(Bk, WHITE);
  }
  // oval window with a limestone ring, a keystone and white cross bars
  function oval(fr, holes, u, y, rx, ry) {
    holes.push({ circle: true, u, y, rx, ry, n: 18, D: 0.2 });
    const sh = shapeOf(holePts({ circle: true, u, y, rx: rx + 0.2, ry: ry + 0.2, n: 18 }));
    sh.holes.push(new THREE.Path(holePts({ circle: true, u, y, rx, ry, n: 18 }).map(([a, b]) => new THREE.Vector2(a, b))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, 0.05); g.applyMatrix4(fr.m); tint(Tr, LIME); addG(Tr, g);
    for (const s of [-1, 1]) pr(Tr, fr, u - 0.14, u + 0.14, y + s * (ry + 0.1) - 0.17, y + s * (ry + 0.1) + 0.17, 0.09, 0, 'ftblr');
    tint(Tr, PAINT);
    const dep = 0.17, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    q(u - rx, u + rx, y - 0.03, y + 0.03); q(u - 0.03, u + 0.03, y - ry, y + ry);
  }

  // the stone doorway in the centre of the pavilion, with steps
  function entrance(fr, holes, u) {
    const w = 2.0, y1 = 4.55, DD = 0.55;
    holes.push({ u, w, y0: FL, y1, stone: true, D: DD });
    tint(Tr, LIME);
    // pilaster strips with plinths, an entablature, and a cornice on two consoles
    for (const s of [-1, 1]) {
      pr(Tr, fr, u + s * (w / 2 + 0.22) - 0.22, u + s * (w / 2 + 0.22) + 0.22, FL, y1 + 0.05, 0.12, 0, 'flr');
      pr(Tr, fr, u + s * (w / 2 + 0.22) - 0.27, u + s * (w / 2 + 0.22) + 0.27, FL, FL + 0.45, 0.17, 0, 'ftlr');
      pr(Tr, fr, u + s * (w / 2 + 0.5) - 0.15, u + s * (w / 2 + 0.5) + 0.15, y1 - 0.35, y1 + 0.6, 0.3, 0, 'fblr');
    }
    pr(Tr, fr, u - w / 2 - 0.44, u + w / 2 + 0.44, y1 + 0.05, y1 + 0.6, 0.12, 0, 'fblr');
    pr(Tr, fr, u - w / 2 - 0.8, u + w / 2 + 0.8, y1 + 0.6, y1 + 0.78, 0.36, 0, 'ftblr');
    pr(Tr, fr, u - w / 2 - 0.7, u + w / 2 + 0.7, y1 + 0.78, y1 + 0.92, 0.26, 0, 'ftlr');
    // paired panelled doors under a glazed transom, deep in the opening
    const dq = (u0, u1, v0, v1, dep) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, DOOR);
    dq(u - w / 2, u + w / 2, FL, y1 - 1.0, DD - 0.02);
    tint(Tr, '#5a493d');
    for (const s of [-1, 1]) for (const [v0, v1] of [[FL + 0.25, FL + 1.25], [FL + 1.45, y1 - 1.25]]) dq(u + s * 0.12, u + s * (w / 2 - 0.14), v0, v1, DD - 0.05);
    tint(Tr, PAINT);
    dq(u - w / 2, u + w / 2, y1 - 1.0, y1 - 0.88, DD - 0.04);
    for (const k of [-1, 0, 1]) dq(u + k * 0.5 - 0.03, u + k * 0.5 + 0.03, y1 - 0.88, y1, DD - 0.04);
    // threshold and steps (six risers down to the walk), with iron handrails
    tint(Tr, STEP);
    quad(Tr, fr.P(u - w / 2, FL, 0), fr.P(u + w / 2, FL, 0), fr.P(u + w / 2, FL, DD), fr.P(u - w / 2, FL, DD), [0, 1, 0]);
    const n = 6, rise = FL / n, run = 0.36, hw = 1.9;
    for (let k = 0; k < n; k++) pr(Tr, fr, u - hw, u + hw, 0, FL - k * rise, 0.25 + k * run + run, 0, 'ftlr');
    const out = 0.25 + n * run;
    for (const s of [-1, 1]) {
      const ur = u + s * (hw - 0.12);
      beam(Gl, fr.P(ur, FL + 0.95, -0.3), fr.P(ur, 0.95 + rise, -out + 0.1), 0.05, 0.05);
      beam(Gl, fr.P(ur, FL, -0.3), fr.P(ur, FL + 0.97, -0.3), 0.05, 0.05);
      beam(Gl, fr.P(ur, rise, -out + 0.1), fr.P(ur, rise + 0.97, -out + 0.1), 0.05, 0.05);
    }
    const c0 = fr.P(u - hw, 0, 0), c1 = fr.P(u + hw, 0, -out);
    colBox(Math.min(c0[0], c1[0]), Math.max(c0[0], c1[0]), Math.min(c0[2], c1[2]), Math.max(c0[2], c1[2]), FL);
  }

  // one bay up the three storeys. type: 'n' plain, 'f' stone frontispiece, 'd' frontispiece over the entrance
  function bay(fr, holes, u, type, cheap, wg = WG, ws = WS) {
    const mun = cheap ? 0 : 2, fx = type !== 'n';
    if (type === 'd') entrance(fr, holes, u);
    else {
      const h = win(fr, holes, u, ...RG, wg, { mun, cheap, key: fx ? 0 : RG[1] + 0.5 });
      if (fx) { h.stone = true; surround(fr, u, RG[0], RG[1], wg); tint(Tr, LIME); pr(Tr, fr, u - 0.2, u + 0.2, RG[1] + 0.1, RG[1] + 0.62, 0.11, 0, 'fblr'); }
    }
    if (fx) {
      const ys = RS[1] + SEG - WS / 2;
      const h = win(fr, holes, u, RS[0], ys, WS, { mun, arch: true }); h.stone = true;
      archivolt(fr, u, ys, WS / 2, WS / 2 + 0.3, 0.07);
      tint(Tr, LIME); pr(Tr, fr, u - 1.3, u + 1.3, ys + 0.75, SC[0], 0.04, 0, 'fblr');
    } else { win(fr, holes, u, ...RS, ws, { mun, seg: SEG, cheap }); hood(fr, u, ws, RS[1], SEG); }
    const h3 = win(fr, holes, u, ...RT, wg, { mun, cheap, sill: false, key: FR0, kp: fx ? 0.1 : 0.06 });
    if (fx) { h3.stone = true; surround(fr, u, RT[0], RT[1], wg); }
  }
  function facade(fr, L, bays, cheap, wide) {
    const holes = [];
    for (const [u, type] of bays) bay(fr, holes, u, type, cheap, wide ? 2.05 : WG, wide ? 2.15 : WS);
    wallRect(fr, 0, L, BT - 0.15, CR + 0.05, holes);
  }

  // ---------------------------------------------------------------- the elevations
  const LW = -PZ - ZN;                                       // wing length along the east front (35 m)
  const wingBays = (fromLeft) => U.map((v, k) => [fromLeft ? v : LW - v, k === 1 ? 'f' : 'n']);
  // east (South Quad) front: north wing, pavilion, south wing
  facade(frame(XE, -PZ, 1, 0), LW, wingBays(false));
  facade(frame(XE, ZS, 1, 0), LW, wingBays(true));
  facade(frame(XP, PZ, 1, 0), 2 * PZ, [[PZ - 8.8, 'n'], [PZ - 4.4, 'n'], [PZ, 'd'], [PZ + 4.4, 'n'], [PZ + 8.8, 'n']]);
  wall(frame(XP, -PZ, 0, -1), rect(0, XP - XE, BT - 0.15, CR + 0.05), []);
  wall(frame(XE, PZ, 0, 1), rect(0, XP - XE, BT - 0.15, CR + 0.05), []);
  // north (Gregory Drive) and south ends, three wide bays
  const ends = [3.45, 8.2, 12.95].map(v => [v, 'n']);
  facade(frame(XE, ZN, 0, -1), XE - XW, ends, false, true);
  facade(frame(XW, ZS, 0, 1), XE - XW, ends, false, true);
  // west (rear) side either side of the rear wing, and the wing itself
  facade(frame(XW, ZN, -1, 0), RZ0 - ZN, [...U.map(v => [v, 'n']), [ZN * -1 - 8.8, 'n']], true);
  facade(frame(XW, RZ1, -1, 0), ZS - RZ1, [[8.8 - RZ1, 'n'], ...U.map(v => [ZS - RZ1 - v, 'n'])], true);
  facade(frame(XW, RZ0, 0, -1), XW - XR, [2.9, 6.25, 9.6].map(v => [v, 'n']), true);
  facade(frame(XR, RZ0, -1, 0), RZ1 - RZ0, [2.85, 6.85, 10.85].map(v => [v, 'n']), true);
  facade(frame(XR, RZ1, 0, 1), XW - XR, [2.85, 6.2, 9.55].map(v => [v, 'n']), true);

  // ---------------------------------------------------------------- limestone quoins (long and short blocks alternate)
  function qblock(x, z, n, m, L, y0, y1, wrap, p) {
    const A = (t, o, y) => [x + n[0] * o - m[0] * t, y, z + n[1] * o - m[1] * t];
    const N = [n[0], 0, n[1]], E = [-m[0], 0, -m[1]];
    quad(Tr, A(-p, p, y0), A(L, p, y0), A(L, p, y1), A(-p, p, y1), N);
    quad(Tr, A(L, 0, y0), A(L, p, y0), A(L, p, y1), A(L, 0, y1), E);
    quad(Tr, A(wrap ? -p : 0, 0, y0), A(L, 0, y0), A(L, p, y0), A(wrap ? -p : 0, p, y0), [0, -1, 0]);
  }
  function quoin(x, z, nA, nB, LB = 9) {
    tint(Tr, LIME);
    let i = 0;
    for (let y = BT + 0.06; y + 0.5 < FR0; y += 0.66, i++) {
      const y1 = y + 0.6;
      if (y1 > SC[0] - 0.04 && y < SC[1] + 0.04) continue;
      qblock(x, z, nA, nB, i % 2 ? 0.55 : 0.95, y, y1, true, 0.05);
      qblock(x, z, nB, nA, Math.min(i % 2 ? 0.95 : 0.55, LB), y, y1, false, 0.05);
    }
  }
  const N = [0, -1], S = [0, 1], E = [1, 0], Wd = [-1, 0];
  for (const [x, z, a, b, lb] of [[XE, ZN, E, N], [XE, ZS, E, S], [XW, ZN, Wd, N], [XW, ZS, Wd, S],
    [XP, -PZ, E, N, 0.9], [XP, PZ, E, S, 0.9], [XR, RZ0, Wd, N], [XR, RZ1, Wd, S]]) quoin(x, z, a, b, lb);

  // ---------------------------------------------------------------- water table, sill course, frieze and cornice
  const ext = (y0, y1, off, hex) => { tint(Tr, hex); addG(Tr, kit.extrude(kit.offset(RING, off), y0, y1)); };
  ext(0, BT - 0.12, 0.08, LIME);
  ext(BT - 0.12, BT + 0.02, 0.13, LIME);
  ext(SC[0], SC[1], 0.08, LIME);
  ext(FR0, CR, 0.04, LIME);
  ext(CR, CR + 0.12, 0.12, LIME);
  ext(CR + 0.12, CR + 0.24, 0.26, LIME);
  ext(CR + 0.24, EAVE, OV, LIME);

  // ---------------------------------------------------------------- steep slate hipped roofs, pavilion pediment
  function hip(x0, x1, z0, z1, y) {
    const w = x1 - x0, d = z1 - z0;
    tint(Rf, WHITE);
    let a, b;
    if (w >= d) {
      const r = d / 2, yr = y + r * PIT, zc = (z0 + z1) / 2; a = [x0 + r, yr, zc]; b = [x1 - r, yr, zc];
      quad(Rf, [x0, y, z1], [x1, y, z1], b, a, [0, 1, 1]); quad(Rf, [x1, y, z0], [x0, y, z0], a, b, [0, 1, -1]);
      tri(Rf, [x0, y, z0], [x0, y, z1], a, [-1, 1, 0]); tri(Rf, [x1, y, z1], [x1, y, z0], b, [1, 1, 0]);
    } else {
      const r = w / 2, yr = y + r * PIT, xc = (x0 + x1) / 2; a = [xc, yr, z0 + r]; b = [xc, yr, z1 - r];
      quad(Rf, [x1, y, z0], [x1, y, z1], b, a, [1, 1, 0]); quad(Rf, [x0, y, z1], [x0, y, z0], a, b, [-1, 1, 0]);
      tri(Rf, [x0, y, z0], [x1, y, z0], a, [0, 1, -1]); tri(Rf, [x1, y, z1], [x0, y, z1], b, [0, 1, 1]);
    }
    return { a, b, c: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] };
  }
  // lead ridge and hip rolls
  const roll = (p, q) => { tint(Rf, LEAD); beam(Rf, [p[0], p[1] + 0.06, p[2]], [q[0], q[1] + 0.06, q[2]], 0.22, 0.16); };
  {
    const m = hip(XW - OV, XE + OV, ZN - OV, ZS + OV, EAVE);
    roll(m.a, m.b);
    for (const [cx, cz] of m.c) { const t = cz < 0 ? m.a : m.b; roll([cx, EAVE, cz], t); }
    // lightning rods at the ridge ends
    for (const t of [m.a, m.b]) addG(Gl, kit.cyl(0.025, 0.04, 1.6, t[0], t[1], t[2], 5));
    const r = hip(XR - OV, 7, RZ0 - OV, RZ1 + OV, EAVE);
    roll(r.a, [-1.4, r.b[1], r.b[2]]);
    for (const [cx, cz] of r.c.slice(0, 1).concat(r.c.slice(3))) roll([cx, EAVE, cz], r.a);
  }
  // pavilion: broad pediment (brick tympanum, limestone raking cornice) whose roof runs back into the main slope
  const GH = PZ + OV, GR = 6.4, GX1 = XP + 0.45;
  {
    tint(Rf, WHITE);
    for (const s of [-1, 1]) quad(Rf, [0.5, EAVE, s * GH], [GX1, EAVE, s * GH], [GX1, EAVE + GR, 0], [0.5, EAVE + GR, 0], [0, 1, s]);
    roll([GX1, EAVE + GR, 0], [1.2, EAVE + GR, 0]);
    const fr = frame(XP, PZ, 1, 0), yAt = (u) => EAVE + GR * (1 - Math.abs(u - PZ) / GH);
    const holes = [];
    oval(fr, holes, PZ, 16.45, 0.55, 0.85);
    for (const s of [-1, 1]) oval(fr, holes, PZ + s * 4.4, 16.05 + s * 0.013, 0.3, 0.5);
    wall(fr, [[0, EAVE - 0.02], [2 * PZ, EAVE - 0.02], [2 * PZ, yAt(2 * PZ) - 0.03], [PZ, EAVE + GR - 0.06], [0, yAt(0) - 0.03]], holes);
    // raking cornice parallel to the roof edge
    tint(Tr, LIME);
    const dn = 0.36, xr = XP + 0.16;
    for (const s of [-1, 1]) beam(Tr, [xr, yAt(PZ + s * (PZ + 0.42)) - dn, s * (PZ + 0.42)], [xr, EAVE + GR - dn, 0], 0.5, 0.56, [1, 0, 0]);
    // the main cornice is already round the pavilion: add a bed moulding under the tympanum
    pr(Tr, fr, -0.3, 2 * PZ + 0.3, EAVE - 0.02, EAVE + 0.1, 0.18, 0, 'ft');
  }

  // ---------------------------------------------------------------- dormers (white fronts, slate cheeks, small hipped tops)
  const DIN = 0.9;                                            // dormer fronts stand this far inside the eave line
  function dormer(fx, fz, nx, nz) {
    const yb = EAVE + DIN * PIT - 0.2;                            // base of the front, on the slope DIN inside the eave
    const parts = [], FW = 2.1, FH = 2.45, DP = 3.7, ww = 1.3, w0 = 0.3, w1 = 2.08;
    const T = { t: [], c: [], col: rgb(PAINT) }, R = { t: [], c: [], col: rgb(WHITE) }, G = { t: [], c: [], col: rgb(WHITE) };
    const add = (M, col, g) => parts.push([M, col, g]);
    const sh = shapeOf(rect(-FW / 2, FW / 2, 0, FH));
    sh.holes.push(new THREE.Path(rect(-ww / 2, ww / 2, w0, w1).map(([a, b]) => new THREE.Vector2(a, b))));
    add(Tr, PAINT, new THREE.ShapeGeometry(sh));
    const q = (B, a, b, c, d, h) => quad(B, a, b, c, d, h);
    // reveals, side edges of the front board
    q(T, [-ww / 2, w0, 0], [-ww / 2, w1, 0], [-ww / 2, w1, -0.16], [-ww / 2, w0, -0.16], [1, 0, 0]);
    q(T, [ww / 2, w0, 0], [ww / 2, w1, 0], [ww / 2, w1, -0.16], [ww / 2, w0, -0.16], [-1, 0, 0]);
    q(T, [-ww / 2, w1, 0], [ww / 2, w1, 0], [ww / 2, w1, -0.16], [-ww / 2, w1, -0.16], [0, -1, 0]);
    q(T, [-ww / 2, w0, 0], [ww / 2, w0, 0], [ww / 2, w0, -0.16], [-ww / 2, w0, -0.16], [0, 1, 0]);
    for (const s of [-1, 1]) q(T, [s * FW / 2, 0, 0], [s * FW / 2, FH, 0], [s * FW / 2, FH, -0.22], [s * FW / 2, 0, -0.22], [s, 0, 0]);
    // casement pair: mullion and transom
    q(T, [-0.035, w0, -0.13], [0.035, w0, -0.13], [0.035, w1, -0.13], [-0.035, w1, -0.13], [0, 0, 1]);
    q(T, [-ww / 2, 1.62, -0.13], [ww / 2, 1.62, -0.13], [ww / 2, 1.68, -0.13], [-ww / 2, 1.68, -0.13], [0, 0, 1]);
    q(G, [-ww / 2, w0, -0.16], [ww / 2, w0, -0.16], [ww / 2, w1, -0.16], [-ww / 2, w1, -0.16], [0, 0, 1]);
    // cornice and sill
    add(Tr, PAINT, new THREE.BoxGeometry(FW + 0.3, 0.2, 0.5).translate(0, FH + 0.1, -0.13));
    add(Tr, PAINT, new THREE.BoxGeometry(ww + 0.2, 0.08, 0.14).translate(0, w0 - 0.04, 0.03));
    // slate cheeks and a low hipped top
    add(Rf, WHITE, new THREE.BoxGeometry(FW - 0.08, FH, DP).translate(0, FH / 2, -0.22 - DP / 2));
    const yt = FH + 0.2, hw = FW / 2 + 0.15, ap = [0, yt + 0.62, -0.75];
    tri(R, [-hw, yt, 0.12], [hw, yt, 0.12], ap, [0, 1, 1]);
    for (const s of [-1, 1]) q(R, [s * hw, yt, 0.12], [s * hw, yt, -DP - 0.22], [0, yt + 0.62, -DP - 0.22], ap, [s, 1, 0]);
    for (const [M, col, B] of [[Tr, PAINT, T], [Rf, WHITE, R], [Gl, WHITE, G]]) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.t, 3)); g.computeVertexNormals(); add(M, col, g);
    }
    const m = new THREE.Matrix4().makeBasis(new V3(nz, 0, -nx), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(fx, yb, fz);
    for (const [M, col, g] of parts) { g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); tint(M, col); addG(M, g); }
  }
  for (const v of [8.4, 15.4, 22.3, 29.2]) for (const s of [-1, 1]) {
    const z = s * (ZS - v);
    dormer(XE + OV - DIN, z, 1, 0);
    dormer(XW - OV + DIN, z, -1, 0);
  }
  dormer((XE + XW) / 2, ZN - OV + DIN, 0, -1);
  dormer((XE + XW) / 2, ZS + OV - DIN, 0, 1);

  // ---------------------------------------------------------------- tall brick chimneys with limestone caps on the front slope
  function chimney(x0, x1, z0, z1, top) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    tint(Bk, WHITE); addG(Bk, kit.box(w, top - 15.2, d, cx, 15.2, cz));
    tint(Bk, HOOD); addG(Bk, kit.box(w + 0.14, 0.3, d + 0.14, cx, top - 0.95, cz));
    tint(Tr, LIME); addG(Tr, kit.box(w + 0.26, 0.22, d + 0.26, cx, top, cz)); addG(Tr, kit.box(w + 0.06, 0.18, d + 0.06, cx, top + 0.22, cz));
  }
  for (const s of [-1, 1]) {
    chimney(5.0, 7.6, s * (ZS - 12.9) - 0.55, s * (ZS - 12.9) + 0.55, 23.5);
    chimney(4.6, 7.4, s * (ZS - 33.7) - 0.55, s * (ZS - 33.7) + 0.55, 23.3);
  }

  // ---------------------------------------------------------------- downspouts with leader heads
  function spout(x, z) {
    addG(Gl, kit.cyl(0.075, 0.075, CR - 0.3, x, 0, z, 6, true));
    addG(Gl, kit.box(0.4, 0.45, 0.3, x, CR - 0.75, z));
  }
  for (const s of [-1, 1]) {
    spout(XE + 0.15, s * (ZS - 14.45));
    spout(XE - 1.25, s * (ZS + 0.15));
    spout(XW + 1.25, s * (ZS + 0.15));
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137367409');
  kit.collidePoly(fp && fp.outer && fp.outer.length > 3 ? fp.outer : RING.map(([x, z]) => W(x, z)), 24);

  const brick = kit.material({ color: '#6e3f39', kind: 0, top: '#74433c', y0: 2, y1: 18, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#a5a7a5', kind: 6, top: '#adafac', y0: 15, y1: 24, vertexColors: true });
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
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Rf), slate));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
