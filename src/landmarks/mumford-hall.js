// Mumford Hall, built in the 1920s for the College of Agriculture on the east side of the South Quad.
// Georgian Revival in red brick with limestone trim, on a U plan: a 93 m west range facing the Quad, and two short
// wings running east at its ends round a court open to the east.
// Modelled from photos of the Quad front: three storeys under a steep grey-green slate hipped roof with eight white
// flat-topped dormers on the front slope; four tall brick chimneys rising off the front slope, four more off the back
// slope showing over the ridge, low stacks on the ridge and broad end stacks near the corners (positions and heights
// measured from the photo); a limestone water table, a belt course over the ground floor, a sill
// course under the top floor, a limestone frieze band and a moulded cornice. White multi-pane sashes in regular
// four-metre bays: plain on the ground floor, under limestone hoods on the second floor, with keystones on the top
// floor. A central pavilion projects slightly: brick pilasters between five bays of stone-framed windows, a
// limestone entablature and a broad brick pediment holding a horizontal oval window flanked by two round ones,
// over a doorway with a stone surround. Near each end of the front a limestone frontispiece rises through all
// three floors over an arched doorway, between two blind arched niches. Downspouts with hopper heads. The court
// and wing walls (not in the photos) repeat the window rhythm in a plainer form.
export const meta = { name: 'Mumford Hall', osm: ['w137475372'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~0.5 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.009, OX = 106.5, OZ = 411.5, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- material buckets (brick and trim carry tints)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, limestone + white paint, glass + iron, slate
  const tint = (M, hex) => { M.col = rgb(hex); };
  const LIME = '#d8d0bd', PAINT = '#f4f2ec', STEP = '#aaa598', DOOR = '#3a3631', WHITE = '#ffffff', CHIM = '#ece4e0';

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
      const p = [], n = h.ell ? 18 : 14, rx = h.ell ? h.rx : h.r, ry = h.ell ? h.ry : h.r;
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
  // flat ring (outer pts, inner pts) at depth dep, with its outer edge returned back to the wall face
  function ringFlat(M, fr, outer, inner, dep) {
    const sh = shapeOf(outer); sh.holes.push(pathOf(inner));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g);
    let cu = 0, cy = 0; for (const [u, y] of outer) { cu += u; cy += y; } cu /= outer.length; cy /= outer.length;
    for (let i = 0; i < outer.length; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      quad(M, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], 0), fr.P(a[0], a[1], 0), [fr.d[0] * (mu - cu), my - cy, fr.d[2] * (mu - cu)]);
    }
  }

  // ---------------------------------------------------------------- plan (local metres) and levels
  // Bays, sill and cornice heights, ridge and chimneys were measured from the Quad photo through a camera fitted to the
  // OSM outline; the photo puts the eave near 14.4 m and the ridge near 22.6 m (taller than OSM's 18 m).
  const XW = -15.05, XP = -16.7, XI = 1.3, XE = 15.15;   // west front, pavilion front, court face, wing ends
  const ZN = -46.45, ZS = 46.45, ZI = 30.1, PZ = 11.35;  // north / south faces, inner faces of the wings, pavilion half width
  const XR = (XW + XI) / 2, ZR = (ZN - ZI) / 2;          // ridge lines: west range (x), north wing (z; south = -ZR)
  const RG = [2.09, 4.45], RS = [5.74, 8.74], RT = [10.5, 12.86];  // window rows: ground, second, top
  const WT = 0.75, BELT = [4.98, 5.31], SILL = [10.27, 10.5], FRZ = [13.4, 13.78], EAVE = 14.42, OV = 0.5;
  const HALF = (XI - XW) / 2 + OV, PIT = 8.2 / HALF, RIDGE = EAVE + HALF * PIT;    // ~43 deg slate roof, ridge ~22.6
  const PA = 13.3, PE = 14.9, PSL = Math.tan(31 * Math.PI / 180), PAPEX = PE + (PZ + 0.5) * PSL;   // pavilion
  const D = 0.25, WW = 1.65;

  // ---------------------------------------------------------------- walls and windows
  // Brick wall with openings. Each opening gets brick reveals and glass at depth D (bare: nothing; niche: a shallow
  // arched recess with a stone back). The bottom reveal is left to the sill unless the opening has none.
  // Each opening is nudged by a few millimetres so that no two share a line: the triangulator drops collinear
  // vertices, and the T-junctions that leaves show as pinhole cracks along a row of sills.
  function wallShape(fr, outline, holes) {
    const sh = shapeOf(outline), pts = holes.map((h, i) => {
      const ju = ((i * 0.4142 + 0.13) % 1) * 0.006, jy = ((i * 0.618 + 0.29) % 1) * 0.008;
      return holePts(h).map(([u, y]) => [u + ju, y + jy]);
    });
    for (const p of pts) sh.holes.push(pathOf(p));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); tint(Bk, WHITE); addG(Bk, g);
    for (const [hi, h] of holes.entries()) {
      if (h.bare) continue;
      const p = pts[hi], n = p.length, dep = h.niche ? 0.28 : D;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = (h.circle || h.ell || h.niche || h.nosill) ? 0 : 1; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dep), fr.P(a[0], a[1], dep), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (h.niche) { tint(Tr, LIME); flat(Tr, fr, p, dep); } else flat(Gl, fr, p, dep);
    }
  }
  const wall = (fr, u0, u1, y0, y1, holes) => wallShape(fr, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], holes);

  // white sash: frame, meeting rail, centre mullion; with mun, one muntin per leaf and glazing bars in each sash
  function sash(fr, h, mun) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.075, m = 0.05, mw = 0.02;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.09); q(a + t, b - t, y1 - t, y1);
    const mr = y1 - (y1 - y0) * 0.4;
    q(a + t, b - t, mr - 0.04, mr + 0.04);
    q(h.u - m, h.u + m, y0, y1);
    if (!mun) return;
    for (const s of [-1, 1]) { const uc = h.u + s * h.w / 4; q(uc - mw, uc + mw, y0 + 0.09, y1 - t); }
    const yu = (mr + y1) / 2; q(a + t, b - t, yu - mw, yu + mw);
    for (const k of [1, 2]) { const yc = y0 + 0.09 + (mr - 0.04 - y0 - 0.09) * k / 3; q(a + t, b - t, yc - mw, yc + mw); }
  }
  // a window: opening + sash, and by option a limestone sill, keystone, hood cornice or eared stone surround
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1, nosill: o.sill === false }; holes.push(h);
    sash(fr, h, o.mun ?? 1);
    tint(Tr, LIME);
    if (o.sill !== false) pr(Tr, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.12, y0 + 0.02, 0.09, D, o.cheap ? 'ft' : 'ftblr');
    if (o.key) pr(Tr, fr, u - 0.17, u + 0.17, y1 - 0.03, FRZ[0], 0.06, 0, 'fblr');
    if (o.hood) {
      const yh = o.frame ? y1 + 0.22 : y1 + 0.13;
      if (!o.frame) pr(Tr, fr, u - w / 2 - 0.14, u + w / 2 + 0.14, y1 - 0.02, yh, 0.06, 0, 'fblr');
      pr(Tr, fr, u - w / 2 - 0.3, u + w / 2 + 0.3, yh, yh + 0.29, 0.16, 0, 'ftblr');
    }
    if (o.frame) {               // stone architrave round the opening, with ears at the head on the top floor
      const s = 0.22, a = u - w / 2, b = u + w / 2, yb = o.sill === false ? y0 : y0 - 0.02;
      for (const [u0, u1] of [[a - s, a], [b, b + s]]) pr(Tr, fr, u0, u1, yb, y1, 0.07, 0, 'flr');
      const e = o.frame === 'ears' ? 0.12 : 0;
      pr(Tr, fr, a - s - e, b + s + e, y1, y1 + s, 0.07, 0, 'ftblr');
      if (e) for (const [u0, u1] of [[a - s - e, a - s], [b + s, b + s + e]]) pr(Tr, fr, u0, u1, y1 - 0.24, y1, 0.07, 0, 'fblr');
    }
    return h;
  }
  // three storeys of windows at the bays us, then the brick face; o.extra adds openings (doors, frontispieces)
  function facade(fr, L, us, o = {}) {
    const holes = [], c = !!o.cheap;
    for (const u of us) {
      if ((o.skip || []).includes(u)) continue;
      win(fr, holes, u, ...RG, WW, { mun: c ? 0 : 1, cheap: c });
      win(fr, holes, u, ...RS, WW, { mun: c ? 0 : 1, cheap: c, hood: !c });
      win(fr, holes, u, ...RT, WW, { mun: c ? 0 : 1, sill: false, key: !c });
    }
    if (o.extra) o.extra(holes);
    wall(fr, 0, L, 0.3, o.top ?? EAVE - 0.3, holes);
  }

  // a limestone slab proud of the wall face, with openings (cut in the brick behind it by the caller)
  function panel(fr, u0, u1, y0, y1, out, holes, faces = 'tblr') {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(pathOf(holePts(h)));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, out); g.applyMatrix4(fr.m); tint(Tr, LIME); addG(Tr, g);
    pr(Tr, fr, u0, u1, y0, y1, out, 0, faces);
    for (const h of holes) {
      const p = holePts(h), n = p.length; let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Tr, fr.P(a[0], a[1], -out), fr.P(b[0], b[1], -out), fr.P(b[0], b[1]), fr.P(a[0], a[1]), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
    }
  }
  // stone steps up to a doorway: a landing 'land' deep at height yTop, then risers of ~0.16 m
  function steps(fr, u, hw, yTop, land) {
    tint(Tr, STEP);
    const n = Math.max(1, Math.round(yTop / 0.16)), rise = yTop / n;
    let out = land;
    for (let k = 0; k < n; k++) { pr(Tr, fr, u - hw - k * 0.05, u + hw + k * 0.05, 0, yTop - k * rise, out, 0, 'ftlr'); out += 0.34; }
    const a = fr.P(u - hw - n * 0.05, 0, -out), b = fr.P(u + hw + n * 0.05, 0, 0);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), yTop + 0.3);
  }
  // dark door leaves (two leaves, rails), with a fanlight when the head is arched
  function doors(fr, u, r, y0, ys, dep, arch) {
    flat(Gl, fr, holePts({ u, w: 2 * r, y0, y1: ys, arch }), dep);
    tint(Tr, DOOR);
    const d = dep - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, d), fr.P(u1, v0, d), fr.P(u1, v1, d), fr.P(u0, v1, d), fr.n);
    q(u - r, u - r + 0.1, y0, ys); q(u + r - 0.1, u + r, y0, ys); q(u - r, u + r, ys - 0.1, ys + 0.04);
    q(u - 0.05, u + 0.05, y0, ys); q(u - r, u + r, y0, y0 + 0.9);
    for (const s of [-1, 1]) q(u + s * r * 0.5 - 0.03, u + s * r * 0.5 + 0.03, y0 + 0.9, ys - 0.1);
    if (arch) for (const t of [0.25, 0.5, 0.75]) {
      const c = Math.cos(t * Math.PI), s = Math.sin(t * Math.PI), w = 0.025;
      quad(Tr, fr.P(u - s * w, ys + c * w, d), fr.P(u + c * r - s * w, ys + s * r + c * w, d), fr.P(u + c * r + s * w, ys + s * r - c * w, d), fr.P(u + s * w, ys - c * w, d), fr.n);
    }
  }

  // The end frontispieces: a limestone frontispiece rising through three floors over an arched doorway between
  // stone pilasters, with a cornice over the second-floor window and blind arched niches either side of it.
  function frontispiece(fr, holes, u) {
    const r = 0.85, YD = 0.8, ys = 3.45 - r, DD = 0.5;
    holes.push({ u, w: 2 * r + 0.14, y0: YD, y1: ys, arch: true, bare: true });
    tint(Tr, LIME);
    // background slab round the arch, pilasters, archivolt, entablature
    const arc = []; for (let i = 0; i <= 12; i++) { const t = Math.PI - i / 12 * Math.PI; arc.push([u + Math.cos(t) * r, ys + Math.sin(t) * r]); }
    const SW = 1.8, SP = 0.15;
    flat(Tr, fr, [[u - r, YD], ...arc, [u + r, YD], [u + r, 0], [u + SW, 0], [u + SW, 3.85], [u - SW, 3.85], [u - SW, 0], [u - r, 0]], -SP);
    pr(Tr, fr, u - SW, u + SW, 0, 3.85, SP, 0, 'lr');
    for (const s of [-1, 1]) {
      pr(Tr, fr, u + s * 1.3 - 0.34, u + s * 1.3 + 0.34, 0, 3.55, SP + 0.14, -SP, 'flr');                 // pilaster
      pr(Tr, fr, u + s * 1.3 - 0.42, u + s * 1.3 + 0.42, 0, 0.6, SP + 0.2, -SP, 'ftlr');                 // its base
      pr(Tr, fr, u + s * 1.3 - 0.42, u + s * 1.3 + 0.42, 3.33, 3.55, SP + 0.2, -SP, 'fblr');                // capital
    }
    const AV = 0.22, a1 = arc.map(([pu, py]) => [u + (pu - u) * (r + AV) / r, ys + (py - ys) * (r + AV) / r]);
    flat(Tr, fr, [...a1, ...arc.slice().reverse()], -SP - 0.05);
    for (let i = 0; i < a1.length - 1; i++) {
      const a = a1[i], b = a1[i + 1], mu = (a[0] + b[0]) / 2 - u, my = (a[1] + b[1]) / 2 - ys;
      quad(Tr, fr.P(a[0], a[1], -SP), fr.P(b[0], b[1], -SP), fr.P(b[0], b[1], -SP - 0.05), fr.P(a[0], a[1], -SP - 0.05), [fr.d[0] * mu, my, fr.d[2] * mu]);
    }
    pr(Tr, fr, u - 0.18, u + 0.18, ys + r - 0.1, 3.85, SP + 0.12, -SP, 'fblr');                              // keystone
    pr(Tr, fr, u - 1.9, u + 1.9, 3.55, 4.25, SP + 0.2, 0, 'fblr');                                          // architrave + frieze
    pr(Tr, fr, u - 2.02, u + 2.02, 4.25, 4.45, SP + 0.38, 0, 'ftblr');                                     // cornice
    // intrados back to the doors
    for (const s of [-1, 1]) quad(Tr, fr.P(u + s * r, YD, -SP), fr.P(u + s * r, ys, -SP), fr.P(u + s * r, ys, DD), fr.P(u + s * r, YD, DD), [-s * fr.d[0], 0, -s * fr.d[2]]);
    for (let i = 0; i < arc.length - 1; i++) {
      const a = arc[i], b = arc[i + 1], mu = (a[0] + b[0]) / 2 - u, my = (a[1] + b[1]) / 2 - ys;
      quad(Tr, fr.P(a[0], a[1], -SP), fr.P(b[0], b[1], -SP), fr.P(b[0], b[1], DD), fr.P(a[0], a[1], DD), [-fr.d[0] * mu, -my, -fr.d[2] * mu]);
    }
    tint(Tr, STEP); quad(Tr, fr.P(u - r, YD, -SP), fr.P(u + r, YD, -SP), fr.P(u + r, YD, DD), fr.P(u - r, YD, DD), [0, 1, 0]);
    doors(fr, u, r, YD, ys, DD, true);
    steps(fr, u, 1.45, YD, SP + 0.75);
    // second floor: stone frame round a wide window, with a panel below it; cornice over it
    const w2 = { u, w: 2.2, y0: RS[0], y1: RS[1], nosill: true };
    holes.push(w2); sash(fr, w2, 1);
    panel(fr, u - 1.6, u + 1.6, 4.45, 8.81, 0.14, [w2]);
    tint(Tr, LIME); pr(Tr, fr, u - 1.0, u + 1.0, 4.8, 5.42, 0.18, -0.14, 'ftblr');                         // raised apron panel
    pr(Tr, fr, u - 1.72, u + 1.72, 8.81, 9.03, 0.22, 0, 'fblr');
    pr(Tr, fr, u - 1.85, u + 1.85, 9.03, 9.29, 0.34, 0, 'ftblr');
    // top floor: narrower framed window on a stone panel up from the cornice
    const w3 = { u, w: 1.7, y0: RT[0], y1: RT[1], nosill: true };
    holes.push(w3); sash(fr, w3, 1);
    panel(fr, u - 1.2, u + 1.2, 9.29, PA, 0.12, [w3], 'tlr');
    tint(Tr, LIME); pr(Tr, fr, u - 0.9, u + 0.9, RT[0] - 0.3, RT[0], 0.2, -0.12, 'ftblr');                            // sill
    // the two blind niches at the second floor, on stone sills
    for (const s of [-1, 1]) {
      const nu = u + s * 2.6;
      holes.push({ u: nu, w: 1.0, y0: RS[0] + 0.05, y1: 7.75, arch: true, niche: true });
      tint(Tr, LIME); pr(Tr, fr, nu - 0.62, nu + 0.62, RS[0] - 0.35, RS[0] + 0.05, 0.09, 0, 'ftblr');
    }
  }
  // the pavilion doorway: stone architrave, frieze and cornice on consoles; doors with a transom light
  function pavDoor(fr, holes, u) {
    const r = 1.0, YD = 0.8, yt = 4.0, DD = 0.4;
    holes.push({ u, w: 2 * r, y0: YD, y1: yt, bare: true });
    tint(Tr, LIME);
    const s = 0.3, SP = 0.12;
    for (const k of [-1, 1]) pr(Tr, fr, k < 0 ? u - r - s : u + r, k < 0 ? u - r : u + r + s, 0, yt, SP, 0, 'flr');
    pr(Tr, fr, u - r - s, u + r + s, yt, yt + s, SP, 0, 'fblr');
    pr(Tr, fr, u - r - s, u + r + s, yt + s, yt + 0.62, SP - 0.04, 0, 'fblr');
    for (const k of [-1, 1]) pr(Tr, fr, u + k * (r + s + 0.12) - 0.13, u + k * (r + s + 0.12) + 0.13, yt - 0.4, yt + 0.62, SP + 0.22, 0, 'fblr');
    pr(Tr, fr, u - r - s - 0.42, u + r + s + 0.42, yt + 0.62, yt + 0.9, SP + 0.42, 0, 'ftblr');
    for (const k of [-1, 1]) quad(Tr, fr.P(u + k * r, YD, -SP), fr.P(u + k * r, yt, -SP), fr.P(u + k * r, yt, DD), fr.P(u + k * r, YD, DD), [-k * fr.d[0], 0, -k * fr.d[2]]);
    quad(Tr, fr.P(u - r, yt, -SP), fr.P(u + r, yt, -SP), fr.P(u + r, yt, DD), fr.P(u - r, yt, DD), [0, -1, 0]);
    tint(Tr, STEP); quad(Tr, fr.P(u - r, YD, -SP), fr.P(u + r, YD, -SP), fr.P(u + r, YD, DD), fr.P(u - r, YD, DD), [0, 1, 0]);
    doors(fr, u, r, YD, yt - 0.75, DD, false); flat(Gl, fr, holePts({ u, w: 2 * r, y0: yt - 0.75, y1: yt }), DD);   // and the transom's glass
    tint(Tr, DOOR);
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, DD - 0.03), fr.P(u1, v0, DD - 0.03), fr.P(u1, v1, DD - 0.03), fr.P(u0, v1, DD - 0.03), fr.n);
    q(u - r, u + r, yt - 0.08, yt); for (const k of [-0.34, 0.34]) q(u + k * r - 0.03, u + k * r + 0.03, yt - 0.75, yt);
    steps(fr, u, 1.75, YD, SP + 0.9);
  }

  // ---------------------------------------------------------------- the Quad (west) front
  // north and south ranges: eight bays each, the second from the end carrying the frontispiece
  const LR = -PZ - ZN;
  const nBays = [3.35, 8.25, 13.35, 17.35, 21.35, 25.35, 29.35, 33.35];
  { const fr = frame(XW, ZN, -1, 0); facade(fr, LR, nBays, { skip: [8.25], extra: (h) => frontispiece(fr, h, 8.25) }); }
  { const fr = frame(XW, PZ, -1, 0), us = nBays.map(u => +(LR - u).toFixed(3)); facade(fr, LR, us, { skip: [us[1]], extra: (h) => frontispiece(fr, h, us[1]) }); }
  // central pavilion: five bays between brick pilasters, framed windows, doorway in the middle
  {
    const fr = frame(XP, -PZ, -1, 0), L = 2 * PZ, holes = [], bays = [3.35, 7.35, 11.35, 15.35, 19.35];
    for (const u of bays) {
      if (u !== PZ) win(fr, holes, u, ...RG, WW, { frame: true });
      win(fr, holes, u, ...RS, WW, { frame: true, hood: true });
      win(fr, holes, u, ...RT, WW, { frame: 'ears', sill: false });
    }
    pavDoor(fr, holes, PZ);
    wall(fr, 0, L, 0.3, PA + 0.05, holes);
    tint(Bk, WHITE);
    for (const u of [5.35, 9.35, 13.35, 17.35]) {
      pr(Bk, fr, u - 0.45, u + 0.45, 0.6, PA, 0.22, 0, 'flr');
      tint(Tr, LIME);
      pr(Tr, fr, u - 0.53, u + 0.53, 0, 1.1, 0.3, 0, 'ftlr');
      pr(Tr, fr, u - 0.55, u + 0.55, PA - 0.32, PA, 0.3, 0, 'fblr');
    }
    // corner pilasters wrap the pavilion corners
    for (const s of [-1, 1]) {
      const z0 = s < 0 ? -PZ - 0.22 : PZ - 1.0, z1 = s < 0 ? -PZ + 1.0 : PZ + 0.22;
      tint(Bk, WHITE); addG(Bk, kit.box(1.24, PA - 0.6, z1 - z0, XP + 0.4, 0.6, (z0 + z1) / 2));
      tint(Tr, LIME);
      addG(Tr, kit.box(1.4, 1.1, z1 - z0 + 0.16, XP + 0.38, 0, (z0 + z1) / 2));
      addG(Tr, kit.box(1.42, 0.32, z1 - z0 + 0.2, XP + 0.37, PA - 0.32, (z0 + z1) / 2));
    }
    wall(frame(XW, -PZ, 0, -1), 0, XW - XP, 0.5, PA + 0.05, []);
    wall(frame(XP, PZ, 0, 1), 0, XW - XP, 0.5, PA + 0.05, []);
  }
  // downspouts with hopper heads between bays
  for (const z of [-31.1, -15.2, 15.2, 31.1]) {
    box(Gl, 0.13, EAVE - 1.4 - (WT + 0.12), 0.13, XW - 0.1, WT + 0.12, z);
    box(Gl, 0.36, 0.45, 0.36, XW - 0.2, FRZ[0] - 0.55, z);
  }

  // ---------------------------------------------------------------- the other sides (no photos: same rhythm, plainer)
  const ends = [3.35, 7.27, 11.18, 15.1, 19.02, 22.93, 26.85];
  facade(frame(XE, ZN, 0, -1), XE - XW, ends);                         // north, towards Gregory Drive
  facade(frame(XW, ZS, 0, 1), XE - XW, ends);                          // south
  const wingEnd = [4.175, 8.175, 12.175];
  facade(frame(XE, -ZI, 1, 0), -ZI - ZN, wingEnd, { cheap: true });    // east ends of the wings
  facade(frame(XE, ZS, 1, 0), ZS - ZI, wingEnd, { cheap: true });
  facade(frame(XI, -ZI, 0, 1), XE - XI, [2.9, 6.9, 10.9], { cheap: true });   // the court
  facade(frame(XE, ZI, 0, -1), XE - XI, [2.95, 6.95, 10.95], { cheap: true });
  facade(frame(XI, ZI, 1, 0), 2 * ZI, Array.from({ length: 15 }, (_, k) => 2.1 + 4 * k), { cheap: true });

  // ---------------------------------------------------------------- limestone bands and the main cornice
  const U = [[XW, ZN], [XE, ZN], [XE, -ZI], [XI, -ZI], [XI, ZI], [XE, ZI], [XE, ZS], [XW, ZS]];
  const RING = [[XW, ZN], [XE, ZN], [XE, -ZI], [XI, -ZI], [XI, ZI], [XE, ZI], [XE, ZS], [XW, ZS], [XW, PZ], [XP, PZ], [XP, -PZ], [XW, -PZ]];
  const ext = (ring, y0, y1, off, hex = LIME) => { tint(Tr, hex); addG(Tr, kit.extrude(kit.offset(ring, off), y0, y1)); };
  ext(RING, -0.2, WT - 0.1, 0.1);                 // water table
  ext(RING, WT - 0.1, WT + 0.02, 0.14);
  ext(RING, BELT[0], BELT[1], 0.08);              // belt course over the ground floor
  ext(RING, SILL[0], SILL[1], 0.07);              // sill course under the top floor
  ext(U, FRZ[0], FRZ[1], 0.05);                   // frieze band
  ext(U, FRZ[1], FRZ[1] + 0.2, 0.13);             // cornice: bed mould, corona, cyma
  ext(U, FRZ[1] + 0.2, EAVE - 0.14, 0.42);
  ext(U, EAVE - 0.14, EAVE, OV);
  // pavilion entablature: architrave, frieze, cornice (the horizontal cornice of the pediment)
  const PR = [[XP, -PZ], [XW + 0.2, -PZ], [XW + 0.2, PZ], [XP, PZ]];
  ext(PR, PA, PA + 0.35, 0.07);
  ext(PR, PA + 0.35, PE - 0.55, 0.03);
  ext(PR, PE - 0.55, PE - 0.36, 0.16);
  ext(PR, PE - 0.36, PE - 0.14, 0.4);
  ext(PR, PE - 0.14, PE, OV);

  // ---------------------------------------------------------------- pediment: brick tympanum with the oval and two oculi
  {
    const fr = frame(XP, -PZ, -1, 0), uc = PZ, yO = PE + 2.0;
    const oval = { ell: true, u: uc, y: yO, rx: 1.25, ry: 0.78 }, ocs = [-4.05, 4.05].map(du => ({ circle: true, u: uc + du, y: PE + 1.6, r: 0.5 }));
    wallShape(fr, [[0, PE - 0.05], [2 * PZ, PE - 0.05], [PZ, PE + PZ * PSL]], [oval, ...ocs]);
    tint(Tr, LIME);
    ringFlat(Tr, fr, holePts({ ell: true, u: uc, y: yO, rx: 1.55, ry: 1.06 }), holePts(oval), -0.08);
    for (const [du, dy, w, h] of [[0, 0.93, 0.36, 0.42], [0, -0.93, 0.36, 0.42], [1.42, 0, 0.42, 0.34], [-1.42, 0, 0.42, 0.34]])
      pr(Tr, fr, uc + du - w / 2, uc + du + w / 2, yO + dy - h / 2, yO + dy + h / 2, 0.13, 0, 'ftblr');
    for (const o of ocs) ringFlat(Tr, fr, holePts({ circle: true, u: o.u, y: o.y, r: 0.72 }), holePts(o), -0.07);
    // white glazing bars
    tint(Tr, PAINT);
    const dep = D - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    q(uc - 1.25, uc + 1.25, yO - 0.03, yO + 0.03); q(uc - 0.03, uc + 0.03, yO - 0.78, yO + 0.78);
    for (const s of [-1, 1]) q(uc + s * 0.62 - 0.025, uc + s * 0.62 + 0.025, yO - 0.67, yO + 0.67);
    for (const o of ocs) { q(o.u - 0.5, o.u + 0.5, o.y - 0.025, o.y + 0.025); q(o.u - 0.025, o.u + 0.025, o.y - 0.5, o.y + 0.5); }
    // raking cornices just under the roof edge
    tint(Tr, LIME);
    for (const s of [-1, 1]) {
      const zE = s * (PZ + 0.45), yE = PAPEX - (PZ + 0.45) * PSL - 0.29;   // top 2 cm under the roof (it lay in it)
      beam(Tr, [XP - 0.24, yE, zE], [XP - 0.24, PAPEX - 0.29, 0], 0.46, 0.6, [1, 0, 0]);
    }
    // gable roof running back into the main roof
    const xf = XP - OV, zE = PZ + OV;
    for (const s of [-1, 1]) quad(Rf, [xf, PE, s * zE], [XR, PE, s * zE], [XR, PAPEX, 0], [xf, PAPEX, 0], [0, 1, s]);
  }

  // ---------------------------------------------------------------- the hipped slate roof over the U
  {
    const E = EAVE, R = RIDGE, xo = XW - OV, xe = XE + OV, xi = XI + OV, zn = ZN - OV, zs = ZS + OV, zi = ZI - OV, xq = XE - (XI - XW) / 2;
    const A = [xo, E, zn], B = [xe, E, zn], C = [xe, E, -zi], Dn = [xi, E, -zi], Ds = [xi, E, zi], Cs = [xe, E, zi], Bs = [xe, E, zs], As = [xo, E, zs];
    const Pn = [XR, R, ZR], Ps = [XR, R, -ZR], Qn = [xq, R, ZR], Qs = [xq, R, -ZR];
    quad(Rf, A, As, Ps, Pn, [-1, 1, 0]);          // west slope (the Quad front)
    quad(Rf, A, Pn, Qn, B, [0, 1, -1]);           // north
    tri(Rf, B, Qn, C, [1, 1, 0]);                 // north wing hip end
    quad(Rf, Dn, C, Qn, Pn, [0, 1, 1]);           // north wing, court side
    quad(Rf, Dn, Pn, Ps, Ds, [1, 1, 0]);          // west range, court side
    quad(Rf, Ds, Ps, Qs, Cs, [0, 1, -1]);         // south wing, court side
    tri(Rf, Cs, Qs, Bs, [1, 1, 0]);               // south wing hip end
    quad(Rf, As, Bs, Qs, Ps, [0, 1, 1]);          // south
  }
  const roofY = (dep) => EAVE + (dep + OV) * PIT;   // roof height 'dep' metres behind a wall face

  // flat-topped white dormers; u along the wall frame fr, face set 'back' metres behind the wall face
  function dormer(fr, u, back = 0.3) {
    const hw = 0.86, yb = EAVE - 0.1, yt = EAVE + 2.95, wy0 = EAVE + 0.85, wy1 = EAVE + 2.7, ww = 0.66;
    const bk = (yt + 0.3 - EAVE) / PIT - OV + 0.3, f = back - 0.08;
    pr(Rf, fr, u - hw, u + hw, yb, yt, -back, bk, 'lr');                                      // slate cheeks
    tint(Tr, PAINT);
    pr(Tr, fr, u - hw - 0.06, u + hw + 0.06, yb, wy0, -f, back + 0.05, 'ftlr');
    pr(Tr, fr, u - hw - 0.06, u + hw + 0.06, wy1, yt, -f, back + 0.05, 'fblr');
    pr(Tr, fr, u - hw - 0.06, u - ww, wy0, wy1, -f, back + 0.05, 'flr');
    pr(Tr, fr, u + ww, u + hw + 0.06, wy0, wy1, -f, back + 0.05, 'flr');
    flat(Gl, fr, [[u - ww, wy0], [u + ww, wy0], [u + ww, wy1], [u - ww, wy1]], back + 0.05);
    const dep = back + 0.02, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    q(u - 0.04, u + 0.04, wy0, wy1); q(u - ww, u + ww, (wy0 + wy1) / 2 + 0.2, (wy0 + wy1) / 2 + 0.26);
    for (const s of [-1, 1]) q(u + s * ww / 2 - 0.018, u + s * ww / 2 + 0.018, wy0, wy1);
    q(u - ww, u + ww, wy0 + 0.5, wy0 + 0.535);
    pr(Tr, fr, u - hw - 0.2, u + hw + 0.2, yt - 0.04, yt + 0.2, -(back - 0.26), bk, 'ftblr');   // cornice
    pr(Rf, fr, u - hw - 0.22, u + hw + 0.22, yt + 0.2, yt + 0.3, -(back - 0.3), bk + 0.2, 'ftlr');
  }
  { const fr = frame(XW, ZN, -1, 0); for (const u of [8.25, 17.35, 25.35, 33.35]) dormer(fr, u); }
  { const fr = frame(XW, PZ, -1, 0); for (const u of [1.75, 9.75, 17.75, 26.85]) dormer(fr, u); }
  { const fr = frame(XI, ZI, 1, 0); for (const z of [-16, -4, 4, 16]) dormer(fr, ZI - z); }
  { const fr = frame(XE, ZN, 0, -1); for (const x of [4, -4]) dormer(fr, XE - x); }
  { const fr = frame(XW, ZS, 0, 1); for (const x of [-4, 4]) dormer(fr, x - XW); }

  // ---------------------------------------------------------------- chimneys
  function chimney(x, z, wx, wz, y0, top) {
    tint(Bk, CHIM);
    box(Bk, wx, top - 0.45 - y0, wz, x, y0, z);
    box(Bk, wx + 0.2, 0.3, wz + 0.2, x, top - 0.45, z);                  // corbelled band
    box(Bk, wx, 0.12, wz, x, top - 0.15, z);
    tint(Tr, LIME); box(Tr, wx + 0.12, 0.1, wz + 0.12, x, top - 0.03, z);
    tint(Bk, WHITE);
  }
  for (const s of [-1, 1]) {
    for (const z of [10.0, 30.9]) chimney(-12.5, s * z, 1.0, 1.3, roofY(2.0), 24.6);       // tall stacks off the front slope
    for (const z of [10.65, 22.55]) chimney(-2.5, s * z, 1.0, 1.35, roofY(XI + 2.0 - 0.1), 24.8);  // off the court slope, seen over the ridge
    chimney(-6.8, s * 42.8, 1.2, 3.0, roofY(46.45 - 42.8 - 1.6), 23.6);                     // broad end stacks
  }
  for (const z of [-35.0, 28.0]) chimney(XR, z, 0.9, 2.0, RIDGE - 1.0, RIDGE + 0.4);        // two low stacks on the ridge

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137475372');
  if (fp && fp.outer && fp.outer.length > 3) kit.collidePoly(fp.outer, RIDGE);

  const brick = kit.material({ color: '#6e493d', kind: 0, top: '#744e41', y0: 2, y1: 22, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#5e6a62', kind: 6, top: '#6a756b', y0: 14.5, y1: 23 });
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
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl, false), glass), kit.merge(fin(Rf, false), slate));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
