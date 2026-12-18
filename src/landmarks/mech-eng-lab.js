// Mechanical Engineering Laboratory (MEL), on the east side of the Bardeen Engineering Quad, just north of the Boneyard
// Creek. Red brick with white trim under grey slate, modelled from photos of the Quad (west) front and the creek side.
// West front: a long two-storey range under a steep slate gable roof with a row of small skylights, shallow brick
// pilasters between bays of white multi-pane windows, a white boxed cornice and a limestone water table. A central
// pavilion projects under a front gable with white raking cornices and a round window ringed in stone with four
// keystones; below it a broad round-headed fanlight window over a stone panel and a white-framed glass entrance up a
// flight of stone steps, between narrow two-storey window strips in white surrounds. The ground floor stands on a brick
// plinth under the limestone water table. A square stair tower with stacked tall windows and
// a white cornice closes the south-west corner; beyond it a lower gabled wing with wide triple windows and a chimney,
// then a flat-roofed two-storey wing along the creek. At the north end a tall four-storey range rises over the roof:
// its west end wall is patterned with a diamond lattice of dark brick under a small gabled parapet, with one tall
// arched window and one small window. The north, east (Mathews Avenue) and inner sides, not in the photos, continue the
// same brick, white windows and cornices in a plainer form; the middle of the block is a high-bay laboratory under a
// flat roof with two glazed monitors.
export const meta = { name: 'Mechanical Engineering Laboratory', osm: ['w52158204'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~1.1 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.020, OX = 90, OZ = -492, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- material buckets (brick and trim carry tints)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, white paint + limestone, glass + dark metal, slate
  const tint = (M, hex) => { M.col = rgb(hex); };
  const WHITE = '#ffffff', LIME = '#d4cfc3', PAINT = '#f2f0eb', STEP = '#aaa69b', FLAT = '#7d7d7a';
  const DIAPER = '#75605a', PANEL = '#b9a7a0', CHIM = '#e6dcd8';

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
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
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
  // opening outlines: rectangle, round-headed (semicircle, or a flatter ellipse with 'rise'), circle
  function holePts(h) {
    if (h.circle) { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; p.push([h.u + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r]); } return p; }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const rx = h.w / 2, ry = h.rise ?? rx, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; p.push([h.u + Math.cos(t) * rx, h.y1 + Math.sin(t) * ry]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  const pathOf = (pts) => new THREE.Path(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g); }
  // edge strip of a polyline from the face out to 'proud' in front; s flips which side counts as outward
  function edges(M, fr, pts, closed, proud, cu, cy, s) {
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      quad(M, fr.P(a[0], a[1], -proud), fr.P(b[0], b[1], -proud), fr.P(b[0], b[1], 0), fr.P(a[0], a[1], 0), [s * fr.d[0] * (mu - cu), s * (my - cy), s * fr.d[2] * (mu - cu)]);
    }
  }
  // stone ring round a circular window, proud of the wall, both edges returned
  function ringBand(M, fr, u, y, r0, r1, proud) {
    const o = holePts({ circle: true, u, y, r: r1 }), i = holePts({ circle: true, u, y, r: r0 });
    const sh = shapeOf(o); sh.holes.push(pathOf(i));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, proud); g.applyMatrix4(fr.m); addG(M, g);
    edges(M, fr, o, true, proud, u, y, 1); edges(M, fr, i, true, proud, u, y, -1);
  }
  // half-elliptical arch band springing at ys (inner radii rx0/ry0, outer rx1/ry1), proud of the wall
  function archBand(M, fr, u, ys, rx0, ry0, rx1, ry1, proud, n = 14) {
    const o = [], i = [];
    for (let k = 0; k <= n; k++) { const t = k / n * Math.PI; o.push([u + Math.cos(t) * rx1, ys + Math.sin(t) * ry1]); i.push([u + Math.cos(t) * rx0, ys + Math.sin(t) * ry0]); }
    flat(M, fr, [...o, ...[...i].reverse()], -proud);
    edges(M, fr, o, false, proud, u, ys, 1); edges(M, fr, i, false, proud, u, ys, -1);
  }

  // ---------------------------------------------------------------- plan (local metres) and levels
  const XW = -31.05, XP = -34.13, PZ0 = 1.95, PZ1 = 15.35, PC = (PZ0 + PZ1) / 2, PH = (PZ1 - PZ0) / 2;  // west front, pavilion
  const ZN1 = -24.52, ZS1 = 27.77, XB = -15.05, XR = (XW + XB) / 2;    // main range: north / south ends, back, ridge
  const XT = -25.04, ZN = -37.15, XE = 31.35;                          // tall north range: west face, north face; east face
  const XL0 = -23.16, XL1 = -10.85, ZL1 = 37.96;                       // lower south-west wing
  const XS1 = 21.86, ZR = 27.64, ZSW = 36.57;                          // creek wing east end, rear block south face, creek wing south face
  const TX0 = -31.45, TX1 = -27.45, TZ0 = 23.57, TZ1 = 27.97;           // south-west stair tower
  const WT = 1.2, G = [1.35, 4.15], F = [5.75, 7.95], EAVE = 9.4, OV = 0.5, PIT = 0.84, WW = 2.2;   // ~40 deg slate roof
  const RIDGE = EAVE + (XR - XW + OV) * PIT;
  const roofY = (x) => EAVE + (x - (XW - OV)) * PIT;                    // the front slope
  const backY = (x) => RIDGE - (x - XR) * PIT;                          // the back slope
  const PE = 10.6, PSL = Math.tan(34 * Math.PI / 180);                  // pavilion: gable foot, pitch
  const TT = 17.8, GAB = 1.55;                                          // tall range: top of brick, parapet gable rise
  const R1 = [1.35, 3.95], R2 = [5.75, 7.95], R3 = [9.6, 11.6], R4 = [13.1, 15.1];
  const RT = 13.4, SWT = 8.0, LE = 7.0, LP = 0.78, TWT = 13.05;         // rear block, creek wing, lower wing eave/pitch, tower top
  const D = 0.24;

  // ---------------------------------------------------------------- walls and windows
  // Brick wall with openings; each opening gets brick reveals and glass at depth D (bare: nothing). The bottom reveal
  // is left to the sill unless the opening has none. Openings are nudged by a few mm so no two share a line.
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
  const wall = (fr, u0, u1, y0, y1, holes) => wallShape(fr, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], holes);

  // white frame bars along an arch (inside the opening)
  function archFrame(fr, u, ys, rx, ry, dep, t, n = 12) {
    for (let k = 0; k < n; k++) {
      const a0 = k / n * Math.PI, a1 = (k + 1) / n * Math.PI;
      const o0 = [u + Math.cos(a0) * rx, ys + Math.sin(a0) * ry], o1 = [u + Math.cos(a1) * rx, ys + Math.sin(a1) * ry];
      const i0 = [u + Math.cos(a0) * (rx - t), ys + Math.sin(a0) * (ry - t)], i1 = [u + Math.cos(a1) * (rx - t), ys + Math.sin(a1) * (ry - t)];
      quad(Tr, fr.P(o0[0], o0[1], dep), fr.P(o1[0], o1[1], dep), fr.P(i1[0], i1[1], dep), fr.P(i0[0], i0[1], dep), fr.n);
    }
  }
  // white sash: frame, 'cols' lights across, a transom at fraction 'tr', with mun a muntin across the lower lights,
  // extra bars at heights 'bars'; mullions of a round-headed window run up into the arch
  function sash(fr, h, o = {}) {
    tint(Tr, PAINT);
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.075;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    const rx = h.w / 2, ry = h.rise ?? rx;
    const top = (uu) => h.arch ? y1 + ry * Math.sqrt(Math.max(0, 1 - ((uu - h.u) / rx) ** 2)) - 0.04 : y1;
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.09);
    if (h.arch) { q(a + t, b - t, y1 - 0.04, y1 + 0.04); archFrame(fr, h.u, y1, rx, ry, dep, t); } else q(a + t, b - t, y1 - t, y1);
    const cols = o.cols ?? 2;
    for (let i = 1; i < cols; i++) { const uu = a + i * h.w / cols; q(uu - 0.035, uu + 0.035, y0, top(uu)); }
    const tr = o.tr ?? (h.arch ? 0 : 0.66);
    if (tr) {
      const yt = y0 + (y1 - y0) * tr; q(a + t, b - t, yt - 0.04, yt + 0.04);
      if (o.mun) { const ym = (y0 + yt) / 2; q(a + t, b - t, ym - 0.02, ym + 0.02); }
    }
    for (const yy of o.bars || []) q(a + t, b - t, yy - 0.04, yy + 0.04);
  }
  // a window: opening + sash, limestone sill (cheap: front and top only)
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1, arch: !!o.arch, rise: o.rise, nosill: o.sill === false };
    holes.push(h); sash(fr, h, o);
    tint(Tr, LIME);
    if (o.sill !== false) pr(Tr, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.12, y0 + 0.02, 0.09, D, o.cheap ? 'ft' : 'ftblr');
    return h;
  }
  // stone steps up to a doorway: a landing 'land' deep at height yTop, then risers of ~0.175 m
  function steps(fr, u, hw, yTop, land) {
    tint(Tr, STEP);
    const n = Math.max(1, Math.round(yTop / 0.175)), rise = yTop / n;
    let out = land;
    for (let k = 0; k < n; k++) { pr(Tr, fr, u - hw - k * 0.04, u + hw + k * 0.04, 0, yTop - k * rise, out, 0, 'ftlr'); out += 0.32; }
    const a = fr.P(u - hw - n * 0.04, 0, -out), b = fr.P(u + hw + n * 0.04, 0, 0);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), yTop + 0.3);
  }
  // rows of windows at bays us; cheap for the sides nobody photographed
  function rows(fr, holes, us, rws, w, o = {}) { for (const u of us) for (const [y0, y1] of rws) win(fr, holes, u, y0, y1, w, o); }
  const pilasters = (fr, us, y0, y1, w = 0.6, out = 0.12) => { tint(Bk, WHITE); for (const u of us) pr(Bk, fr, u - w / 2, u + w / 2, y0, y1, out, 0, 'flr'); };
  const bays = (u0, step, n) => Array.from({ length: n }, (_, k) => +(u0 + k * step).toFixed(3));

  // white boxed cornice: bed mould and a fascia with soffit, its top at 'top'
  function cornice(fr, u0, u1, top = EAVE, proj = 0.45) {
    tint(Tr, PAINT);
    pr(Tr, fr, u0, u1, top - 0.75, top - 0.5, 0.14, 0, 'fblr');
    pr(Tr, fr, u0, u1, top - 0.5, top, proj, 0, 'ftblr');
  }
  // white raking cornice along a gable edge from p to q (just under the roof), n = outward normal of the gable wall
  const rake = (p, q, n, a = 0.42, b = 0.36) => { tint(Tr, PAINT); beam(Tr, p, q, a, b, n); };

  // ================================================================ the Quad (west) front of the main range
  // six bays north of the pavilion, two south of it; brick pilasters between bays, a darker brick panel under each
  // upper window
  function front(fr, L, us, pil) {
    const holes = [];
    for (const u of us) {
      win(fr, holes, u, ...G, WW, { mun: 1 });
      win(fr, holes, u, ...F, WW, { mun: 1 });
      tint(Bk, PANEL); pr(Bk, fr, u - WW / 2 + 0.05, u + WW / 2 - 0.05, 4.65, 5.5, 0.035, 0, 'ftlr');
    }
    wall(fr, 0, L, 0.3, EAVE, holes);
    tint(Bk, WHITE);
    for (const u of pil) pr(Bk, fr, u - 0.33, u + 0.33, WT - 0.05, EAVE - 0.75, 0.14, 0, 'flr');
  }
  const frN = frame(XW, ZN1, -1, 0), frS = frame(XW, PZ1, -1, 0), LN = PZ0 - ZN1, LS = TZ0 - PZ1;
  const bayN = bays(LN / 12, LN / 6, 6), bayS = bays(LS / 4, LS / 2, 2);
  front(frN, LN, bayN, [0.33, ...bays(LN / 6, LN / 6, 5)]);
  front(frS, LS, bayS, [LS / 2]);
  cornice(frN, -0.45, LN);
  cornice(frS, 0, LS);
  // white downspouts in the corners beside the pavilion
  tint(Tr, PAINT);
  for (const z of [PZ0 - 0.16, PZ1 + 0.16]) box(Tr, 0.13, EAVE - 0.75 - WT, 0.13, XW - 0.12, WT, z);

  // north end of the main range (facing the tall range's corner), with its rake
  {
    const fr = frame(XT, ZN1, 0, -1), L = XT - XW, holes = [];
    win(fr, holes, L / 2, ...G, WW, { mun: 1 }); win(fr, holes, L / 2, ...F, WW, { mun: 1 });
    wallShape(fr, [[0, 0.3], [L, 0.3], [L, roofY(XW) - 0.05], [0, roofY(XT) - 0.05]], holes);
    cornice(fr, L - 1.1, L + 0.45);
    rake([XW - OV + 0.05, roofY(XW - OV + 0.05) - 0.27, ZN1 - 0.1], [XT, roofY(XT) - 0.27, ZN1 - 0.1], [0, 0, -1], 0.4, 0.34);
  }
  // south gable end of the main range (beside the tower, over the lower wing), with a small attic window
  {
    const fr = frame(XW, ZS1, 0, 1), L = XB - XW, holes = [];
    win(fr, holes, 6.0, ...G, 2.0, { mun: 1 }); win(fr, holes, 6.0, ...F, 2.0, { mun: 1 });
    win(fr, holes, XR - XW, 11.6, 13.1, 1.1, { tr: 0.5 });
    wallShape(fr, [[0, 0.3], [L, 0.3], [L, backY(XB) - 0.05], [XR - XW, RIDGE - 0.12], [0, roofY(XW) - 0.05]], holes);
    for (const [x0, y0] of [[TX1, roofY(TX1) - 0.3], [XB, backY(XB) - 0.3]]) rake([x0, y0, ZS1 + 0.12], [XR, RIDGE - 0.3, ZS1 + 0.12], [0, 0, 1]);   // top 2 cm under the roof (it lay in it)
  }

  // ---------------------------------------------------------------- main slate roof, ridge cap, skylights
  {
    const zA = ZN1 - 0.3, zB = ZS1 + 0.3;
    quad(Rf, [XW - OV, EAVE, zA], [XW - OV, EAVE, TZ0], [XR, RIDGE, TZ0], [XR, RIDGE, zA], [-1, 1.2, 0]);
    quad(Rf, [TX1, roofY(TX1), TZ0], [TX1, roofY(TX1), zB], [XR, RIDGE, zB], [XR, RIDGE, TZ0], [-1, 1.2, 0]);
    quad(Rf, [XR, RIDGE, zA], [XR, RIDGE, zB], [XB, backY(XB), zB], [XB, backY(XB), zA], [1, 1.2, 0]);
    beam(Rf, [XR, RIDGE + 0.04, zA], [XR, RIDGE + 0.04, zB], 0.34, 0.12);
  }
  // low flat skylights on the front slope, one over each bay: a white curb, two panes
  {
    const th = Math.atan(PIT), tv = [Math.cos(th), Math.sin(th)], nv = [-Math.sin(th), Math.cos(th)];
    const S = (s, h, z) => [XW - OV + tv[0] * s + nv[0] * h, EAVE + tv[1] * s + nv[1] * h, z];
    const sky = (zc) => {
      const s0 = 2.9, s1 = 4.5, z0 = zc - 1.0, z1 = zc + 1.0, H = 0.22, i = 0.1;
      tint(Tr, PAINT);
      quad(Tr, S(s0, 0, z0), S(s0, 0, z1), S(s0, H, z1), S(s0, H, z0), [-1, 0, 0]);
      quad(Tr, S(s1, 0, z0), S(s1, 0, z1), S(s1, H, z1), S(s1, H, z0), [1, 0, 0]);
      for (const [z, n] of [[z0, -1], [z1, 1]]) quad(Tr, S(s0, 0, z), S(s1, 0, z), S(s1, H, z), S(s0, H, z), [0, 0, n]);
      const up = [nv[0], nv[1], 0];
      quad(Tr, S(s0, H, z0), S(s1, H, z0), S(s1, H, z0 + i), S(s0, H, z0 + i), up);
      quad(Tr, S(s0, H, z1 - i), S(s1, H, z1 - i), S(s1, H, z1), S(s0, H, z1), up);
      quad(Tr, S(s0, H, z0 + i), S(s0 + i, H, z0 + i), S(s0 + i, H, z1 - i), S(s0, H, z1 - i), up);
      quad(Tr, S(s1 - i, H, z0 + i), S(s1, H, z0 + i), S(s1, H, z1 - i), S(s1 - i, H, z1 - i), up);
      quad(Tr, S(s0 + i, H + 0.005, zc - 0.035), S(s1 - i, H + 0.005, zc - 0.035), S(s1 - i, H + 0.005, zc + 0.035), S(s0 + i, H + 0.005, zc + 0.035), up);
      quad(Gl, S(s0 + i, H - 0.02, z0 + i), S(s1 - i, H - 0.02, z0 + i), S(s1 - i, H - 0.02, z1 - i), S(s0 + i, H - 0.02, z1 - i), up);
    };
    for (const u of bayN) sky(ZN1 + u);
    for (const u of bayS) sky(PZ1 + u);
  }

  // ================================================================ the central pavilion
  {
    const fr = frame(XP, PZ0, -1, 0), L = PZ1 - PZ0, uc = L / 2, holes = [];
    // narrow two-storey window strips in white surrounds
    for (const u of [1.9, L - 1.9]) {
      win(fr, holes, u, 1.45, 4.1, 1.24, { sill: false });
      win(fr, holes, u, 5.85, 7.95, 1.24, { sill: false });
      tint(Tr, PAINT);
      for (const s of [-1, 1]) pr(Tr, fr, u + s * 0.62 - (s < 0 ? 0.26 : 0), u + s * 0.62 + (s > 0 ? 0.26 : 0), WT, 8.2, 0.07, 0, 'flr');
      for (const [y0, y1] of [[WT, 1.45], [4.1, 4.3], [5.65, 5.85], [7.95, 8.2]]) pr(Tr, fr, u - 0.62, u + 0.62, y0, y1, 0.07, 0, 'ftb');
    }
    // centre: white-framed glass entrance, stone panel, broad round-headed fanlight window, all in one stone surround
    const ew = 4.6, ey0 = WT + 0.02, ey1 = 3.95, DD = 0.45, SP = 0.08;
    holes.push({ u: uc, w: ew, y0: ey0, y1: ey1, bare: true });
    tint(Tr, LIME);
    for (const k of [-1, 1]) quad(Tr, fr.P(uc + k * ew / 2, ey0, -SP), fr.P(uc + k * ew / 2, ey1, -SP), fr.P(uc + k * ew / 2, ey1, DD), fr.P(uc + k * ew / 2, ey0, DD), [-k * fr.d[0], 0, -k * fr.d[2]]);
    quad(Tr, fr.P(uc - ew / 2, ey1, -SP), fr.P(uc + ew / 2, ey1, -SP), fr.P(uc + ew / 2, ey1, DD), fr.P(uc - ew / 2, ey1, DD), [0, -1, 0]);
    tint(Tr, STEP); quad(Tr, fr.P(uc - ew / 2, ey0, -SP), fr.P(uc + ew / 2, ey0, -SP), fr.P(uc + ew / 2, ey0, DD), fr.P(uc - ew / 2, ey0, DD), [0, 1, 0]);
    flat(Gl, fr, [[uc - ew / 2, ey0], [uc + ew / 2, ey0], [uc + ew / 2, ey1], [uc - ew / 2, ey1]], DD);
    {
      tint(Tr, PAINT);
      const d = DD - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, d), fr.P(u1, v0, d), fr.P(u1, v1, d), fr.P(u0, v1, d), fr.n);
      const yt = ey1 - 0.7;
      q(uc - ew / 2, uc + ew / 2, ey0, ey0 + 0.16); q(uc - ew / 2, uc + ew / 2, yt - 0.06, yt + 0.06); q(uc - ew / 2, uc + ew / 2, ey1 - 0.1, ey1);
      for (let i = 0; i <= 4; i++) { const uu = uc - ew / 2 + i * ew / 4; q(uu - (i % 4 ? 0.07 : 0.1), uu + (i % 4 ? 0.07 : 0.1), ey0, ey1); }
      for (const s of [-1, 1]) q(uc + s * ew / 4 - 0.5, uc + s * ew / 4 + 0.5, ey0 + 1.0, ey0 + 1.06);   // push bars
      q(uc - 0.02, uc + 0.02, yt, ey1);
    }
    const aw = 4.6, ay0 = 5.9, ays = 7.95, rise = 1.0;
    const arch = { u: uc, w: aw, y0: ay0, y1: ays, arch: true, rise, nosill: true };
    holes.push(arch); sash(fr, arch, { cols: 5, bars: [6.95] });
    tint(Tr, LIME);
    pr(Tr, fr, uc - aw / 2, uc + aw / 2, ey1, ay0, SP, 0, 'f');                       // stone panel between door and window
    pr(Tr, fr, uc - aw / 2, uc + aw / 2, ay0 - 0.08, ay0 + 0.02, 0.12, D, 'ftb');    // sill
    for (const s of [-1, 1]) pr(Tr, fr, uc + s * aw / 2 - (s < 0 ? 0.3 : 0), uc + s * aw / 2 + (s > 0 ? 0.3 : 0), 0, ays, SP, 0, 'flr');
    archBand(Tr, fr, uc, ays, aw / 2, rise, aw / 2 + 0.3, rise + 0.3, SP);
    pr(Tr, fr, uc - 0.24, uc + 0.24, ays + rise - 0.08, ays + rise + 0.42, SP + 0.06, 0, 'ftblr');   // keystone
    // the round window in the gable: stone ring with four keystones, white cross
    const oc = { circle: true, u: uc, y: 11.65, r: 0.5 };
    holes.push(oc);
    tint(Tr, LIME); ringBand(Tr, fr, uc, oc.y, 0.5, 0.74, 0.07);
    for (const [du, dy, w, h] of [[0, 0.86, 0.3, 0.42], [0, -0.86, 0.3, 0.42], [0.86, 0, 0.42, 0.3], [-0.86, 0, 0.42, 0.3]])
      pr(Tr, fr, uc + du - w / 2, uc + du + w / 2, oc.y + dy - h / 2, oc.y + dy + h / 2, 0.12, 0, 'ftblr');
    tint(Tr, PAINT);
    { const d = D - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, d), fr.P(u1, v0, d), fr.P(u1, v1, d), fr.P(u0, v1, d), fr.n);
      q(uc - 0.5, uc + 0.5, oc.y - 0.035, oc.y + 0.035); q(uc - 0.035, uc + 0.035, oc.y - 0.5, oc.y + 0.5); }
    // the brick front and its gable in one piece
    wallShape(fr, [[0, 0.3], [L, 0.3], [L, PE], [uc, PE + uc * PSL], [0, PE]], holes);
    // corner pilasters with stone kneelers where the rakes start
    tint(Bk, WHITE);
    for (const [u0, u1] of [[0, 0.75], [L - 0.75, L]]) pr(Bk, fr, u0, u1, WT - 0.05, PE - 0.45, 0.1, 0, 'flr');
    tint(Tr, PAINT);
    for (const [u0, u1] of [[-0.4, 1.0], [L - 1.0, L + 0.4]]) pr(Tr, fr, u0, u1, PE - 0.55, PE + 0.02, 0.36, 0, 'ftblr');
    // raking cornices just under the roof edge
    const zE = PH + 0.45, PAP = PE + zE * PSL;
    for (const s of [-1, 1]) rake([XP - 0.16, PAP - (PH + 0.32) * PSL - 0.3, PC + s * (PH + 0.32)], [XP - 0.16, PAP - 0.3, PC], [1, 0, 0], 0.48, 0.4);
    // side walls (run back into the main roof) with their eave cornices
    for (const [fs, s] of [[frame(XW + 1.85, PZ0, 0, -1), -1], [frame(XP, PZ1, 0, 1), 1]]) {
      const Ls = XW + 1.85 - XP;
      wall(fs, 0, Ls, 0.3, PE + 0.3, []);
      tint(Tr, PAINT);
      if (s < 0) pr(Tr, fs, 0, Ls + 0.45, PE - 0.36, PE, 0.42, 0, 'ftblr'); else pr(Tr, fs, -0.45, Ls, PE - 0.36, PE, 0.42, 0, 'ftblr');
    }
    // slate gable roof running back into the main roof
    for (const s of [-1, 1]) quad(Rf, [XP - 0.45, PE, PC + s * zE], [XR, PE, PC + s * zE], [XR, PAP, PC], [XP - 0.45, PAP, PC], [0, 1, s]);
    // stone landing and two steps at the entrance
    steps(fr, uc, 3.0, ey0, 1.5);
  }

  // ================================================================ south-west stair tower
  {
    const towerWin = (fr, holes, u) => {
      win(fr, holes, u, 1.45, 4.3, 1.9, { sill: false, tr: 0.7 });
      win(fr, holes, u, 5.5, 10.9, 1.9, { sill: false, tr: 0, bars: [6.85, 8.2, 9.55] });
      tint(Tr, PAINT);
      for (const s of [-1, 1]) pr(Tr, fr, u + s * 0.95 - (s < 0 ? 0.22 : 0), u + s * 0.95 + (s > 0 ? 0.22 : 0), WT, 11.12, 0.07, 0, 'flr');
      pr(Tr, fr, u - 0.95, u + 0.95, 4.3, 5.5, 0.05, 0, 'f');
      for (const [y0, y1] of [[WT, 1.45], [10.9, 11.12]]) pr(Tr, fr, u - 0.95, u + 0.95, y0, y1, 0.07, 0, 'ftb');
    };
    { const fr = frame(TX0, TZ0, -1, 0), L = TZ1 - TZ0, holes = []; towerWin(fr, holes, L / 2); wall(fr, 0, L, 0.3, TWT, holes); }
    { const fr = frame(TX0, TZ1, 0, 1), L = TX1 - TX0, holes = []; towerWin(fr, holes, L / 2); wall(fr, 0, L, 0.3, TWT, holes); }
    wallShape(frame(TX1, TZ0, 0, -1), [[0, roofY(TX1) - 0.1], [TX1 - XW, roofY(XW) - 0.1], [TX1 - XW, 0.3], [TX1 - TX0, 0.3], [TX1 - TX0, TWT], [0, TWT]], []);
    wallShape(frame(TX1, TZ1, 1, 0), [[0, 0.3], [TZ1 - ZS1, 0.3], [TZ1 - ZS1, roofY(TX1) - 0.2], [TZ1 - TZ0, roofY(TX1) - 0.2], [TZ1 - TZ0, TWT], [0, TWT]], []);
    const tr = rr(TX0, TX1, TZ0, TZ1);
    tint(Tr, PAINT); addG(Tr, kit.extrude(kit.offset(tr, 0.12), TWT - 1.2, TWT - 0.9));
    addG(Tr, kit.extrude(kit.offset(tr, 0.32), TWT - 0.9, TWT - 0.5));
    tint(Tr, LIME); addG(Tr, kit.extrude(kit.offset(tr, 0.07), TWT, TWT + 0.14));
  }

  // ================================================================ lower south-west wing (gabled, with a chimney)
  const LC = (XL0 + XL1) / 2, LHW = (XL1 - XL0) / 2 + 0.4, LR = LE + LHW * LP;
  const lowY = (x) => LR - Math.abs(x - LC) * LP;
  {
    const lw = (fr, L, us, w) => { const holes = []; for (const u of us) { win(fr, holes, u, 1.35, 3.65, w, { cols: 3, mun: 1 }); win(fr, holes, u, 4.45, 6.2, w, { cols: 3 }); } return holes; };
    { const fr = frame(XL0, ZS1, -1, 0), L = ZL1 - ZS1; wall(fr, 0, L, 0.3, LE, lw(fr, L, [2.6, L - 2.6], 2.9)); cornice(fr, 0, L + 0.4, LE, 0.4); }
    { const fr = frame(XL0, ZL1, 0, 1), L = XL1 - XL0, holes = lw(fr, L, [3.2, L - 3.2], 2.4);
      holes.push({ circle: true, u: L / 2, y: 8.75, r: 0.42 });
      tint(Tr, LIME); ringBand(Tr, fr, L / 2, 8.75, 0.42, 0.6, 0.06);
      wallShape(fr, [[0, 0.3], [L, 0.3], [L, LE], [L / 2, LE + (L / 2) * LP], [0, LE]], holes);
      cornice(fr, -0.4, 0.9, LE, 0.4); cornice(fr, L - 0.9, L + 0.4, LE, 0.4);
      for (const s of [-1, 1]) rake([LC + s * (LHW - 0.05), lowY(LC + s * (LHW - 0.05)) - 0.25, ZL1 + 0.12], [LC, LR - 0.25, ZL1 + 0.12], [0, 0, 1], 0.38, 0.32); }
    { const fr = frame(XL1, ZL1, 1, 0), L = ZL1 - ZSW; wall(fr, 0, L, 0.3, LE, []); cornice(fr, -0.4, L, LE, 0.4); }
    // slate roof, and a brick infill where it rises above the main range's back slope
    for (const s of [-1, 1]) quad(Rf, [LC + s * LHW, LE, ZR], [LC + s * LHW, LE, ZL1 + 0.35], [LC, LR, ZL1 + 0.35], [LC, LR, ZR], [s, 1.3, 0]);
    beam(Rf, [LC, LR + 0.03, ZR], [LC, LR + 0.03, ZL1 + 0.35], 0.3, 0.1);
    { // crossing of the lower roof's west slope with the main back slope (both linear): LR - (LC - x) LP = RIDGE - (x - XR) PIT
      const xc = (RIDGE + XR * PIT - LR + LC * LP) / (LP + PIT);
      const pts = []; if (xc < LC) pts.push([xc, backY(xc)], [LC, LR]); else pts.push([xc, backY(xc)]);
      pts.push([XB, lowY(XB)], [XB, backY(XB)]);
      tint(Bk, WHITE);
      if (xc < XB) { const fr = frame(XW, ZS1, 0, 1); flat(Bk, fr, pts.map(([x, y]) => [x - XW, y]), -0.02); } }
    // chimney at the north end of the ridge
    tint(Bk, CHIM);
    const CZ = ZS1 + 2.6;
    box(Bk, 1.0, 14.0 - 10.0, 1.55, LC, 10.0, CZ);
    box(Bk, 1.2, 0.28, 1.75, LC, 13.4, CZ);
    tint(Tr, LIME); box(Tr, 1.12, 0.12, 1.67, LC, 14.0, CZ);
    tint(Gl, WHITE); box(Gl, 0.32, 0.35, 0.32, LC, 14.12, CZ - 0.2);
  }

  // ================================================================ flat-roofed creek wing (two storeys)
  {
    { const fr = frame(XL1, ZSW, 0, 1), L = XS1 - XL1, holes = [];
      rows(fr, holes, bays(L / 16, L / 8, 8), [[1.35, 3.6], [4.75, 6.85]], 1.9, { cheap: true });
      wall(fr, 0, L, 0.3, SWT, holes);
      pilasters(fr, bays(L / 8, L / 8, 7), WT - 0.05, 7.2);
      tint(Tr, PAINT); pr(Tr, fr, -0.2, L + 0.2, 7.2, 7.5, 0.18, 0, 'ftblr'); }
    { const fr = frame(XS1, ZSW, 1, 0), L = ZSW - ZR, holes = [];
      rows(fr, holes, [2.2, L - 2.2], [[1.35, 3.6], [4.75, 6.85]], 1.9, { cheap: true });
      wall(fr, 0, L, 0.3, SWT, holes);
      tint(Tr, PAINT); pr(Tr, fr, -0.2, L, 7.2, 7.5, 0.18, 0, 'ftblr'); }
    wall(frame(XL1, ZR, -1, 0), 0, ZSW - ZR, 6.8, SWT, []);
    const ring = rr(XL1, XS1, ZR, ZSW);
    tint(Tr, LIME); addG(Tr, kit.extrude(kit.offset(ring, 0.07), SWT, SWT + 0.16, [kit.offset(ring, -0.3)]));
    tint(Tr, FLAT); quad(Tr, [XL1, SWT + 0.04, ZR], [XS1, SWT + 0.04, ZR], [XS1, SWT + 0.04, ZSW], [XL1, SWT + 0.04, ZSW], [0, 1, 0]);
    // rooftop plant room
    tint(Bk, WHITE); box(Bk, 6.0, 2.4, 3.6, 4.0, SWT, 31.6);
    tint(Tr, LIME); box(Tr, 6.2, 0.14, 3.8, 4.0, SWT + 2.4, 31.6);
  }

  // ================================================================ rear block round the high-bay laboratory
  {
    const R3x = [9.8, 11.9];
    { const fr = frame(XE, ZR, 1, 0), L = ZR - ZN1, holes = [], us = bays(L / 24, L / 12, 12), door = us[6];
      for (const u of us) for (const r of [R1, R2, R3x]) if (!(u === door && r === R1)) win(fr, holes, u, ...r, 2.0, { cheap: true });
      // Mathews Avenue door: stone surround, transom, steps
      const dy0 = WT + 0.02;
      holes.push({ u: door, w: 2.2, y0: dy0, y1: 3.3 + 0.6, bare: true });
      tint(Tr, LIME);
      for (const s of [-1, 1]) pr(Tr, fr, door + s * 1.1 - (s < 0 ? 0.35 : 0), door + s * 1.1 + (s > 0 ? 0.35 : 0), WT, 3.9, 0.12, 0, 'flr');
      pr(Tr, fr, door - 1.6, door + 1.6, 3.9, 4.45, 0.18, 0, 'ftblr');
      for (const s of [-1, 1]) quad(Tr, fr.P(door + s * 1.1, dy0, -0.12), fr.P(door + s * 1.1, 3.9, -0.12), fr.P(door + s * 1.1, 3.9, 0.4), fr.P(door + s * 1.1, dy0, 0.4), [-s * fr.d[0], 0, -s * fr.d[2]]);
      quad(Tr, fr.P(door - 1.1, 3.9, -0.12), fr.P(door + 1.1, 3.9, -0.12), fr.P(door + 1.1, 3.9, 0.4), fr.P(door - 1.1, 3.9, 0.4), [0, -1, 0]);
      flat(Gl, fr, [[door - 1.1, dy0], [door + 1.1, dy0], [door + 1.1, 3.9], [door - 1.1, 3.9]], 0.4);
      tint(Tr, STEP); quad(Tr, fr.P(door - 1.1, dy0, -0.12), fr.P(door + 1.1, dy0, -0.12), fr.P(door + 1.1, dy0, 0.4), fr.P(door - 1.1, dy0, 0.4), [0, 1, 0]);
      tint(Tr, PAINT);
      { const d = 0.37, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, d), fr.P(u1, v0, d), fr.P(u1, v1, d), fr.P(u0, v1, d), fr.n);
        q(door - 1.1, door + 1.1, 3.15, 3.25); q(door - 0.05, door + 0.05, dy0, 3.2); q(door - 1.1, door - 1.0, dy0, 3.9); q(door + 1.0, door + 1.1, dy0, 3.9); }
      steps(fr, door, 1.5, dy0, 1.2);
      wall(fr, 0, L, 0.3, RT, holes);
      pilasters(fr, bays(L / 12, L / 12, 11), WT - 0.05, RT - 1.35);
      cornice(fr, -0.3, L, RT - 0.6, 0.3); }
    { const fr = frame(XB, ZR, 0, 1), L = XE - XB, holes = [];
      rows(fr, holes, bays(XL1 - XB + (XS1 - XL1) / 16, (XS1 - XL1) / 8, 8), [R3x], 2.0, { cheap: true });
      rows(fr, holes, [XS1 - XB + 2.3, L - 2.3], [R1, R2, R3x], 2.0, { cheap: true });
      wallShape(fr, [[0, 6.8], [XS1 - XB, 6.8], [XS1 - XB, 0.3], [L, 0.3], [L, RT], [0, RT]], holes);
      cornice(fr, 0, L + 0.3, RT - 0.6, 0.3); }
    { const fr = frame(XB, ZN1, -1, 0), L = ZR - ZN1, holes = [];
      rows(fr, holes, bays(LN / 12, LN / 6, 11), [[10.4, 12.0]], 2.0, { cheap: true, tr: 0 });
      wall(fr, 0, L, backY(XB) - 0.4, RT, holes);
      cornice(fr, 0, L, RT - 0.6, 0.3); }
    const ring = rr(XB, XE, ZN1, ZR);
    tint(Tr, LIME); addG(Tr, kit.extrude(kit.offset(ring, 0.07), RT, RT + 0.16, [kit.offset(ring, -0.3)]));
    tint(Tr, FLAT); quad(Tr, [XB, RT + 0.04, ZN1], [XE, RT + 0.04, ZN1], [XE, RT + 0.04, ZR], [XB, RT + 0.04, ZR], [0, 1, 0]);
    // two glazed roof monitors over the high bay
    for (const [z0, z1] of [[-15.5, -8.5], [9.0, 16.0]]) {
      const x0 = -11.0, x1 = 26.0, yc = RT + 0.55, yg = RT + 1.9, zc = (z0 + z1) / 2;
      tint(Bk, WHITE); addG(Bk, kit.box(x1 - x0, yc - RT, z1 - z0, (x0 + x1) / 2, RT, zc));
      for (const [a, b, n] of [[[x0, z0], [x1, z0], [0, 0, -1]], [[x1, z1], [x0, z1], [0, 0, 1]], [[x0, z1], [x0, z0], [-1, 0, 0]], [[x1, z0], [x1, z1], [1, 0, 0]]])
        quad(Gl, [a[0], yc, a[1]], [b[0], yc, b[1]], [b[0], yg, b[1]], [a[0], yg, a[1]], n);
      tint(Tr, PAINT);
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 8) for (const z of [z0, z1]) box(Tr, 0.1, yg - yc, 0.1, x, yc, z);
      const rise = 1.0;
      for (const s of [-1, 1]) quad(Rf, [x0 - 0.3, yg, zc + s * ((z1 - z0) / 2 + 0.3)], [x1 + 0.3, yg, zc + s * ((z1 - z0) / 2 + 0.3)], [x1 + 0.3, yg + rise, zc], [x0 - 0.3, yg + rise, zc], [0, 1, s]);
      tint(Tr, PAINT);
      for (const [x, n] of [[x0, -1], [x1, 1]]) tri(Tr, [x, yg, z0], [x, yg, z1], [x, yg + rise * (z1 - z0) / (z1 - z0 + 0.6), zc], [n, 0, 0]);
      box(Tr, x1 - x0 + 0.2, 0.12, z1 - z0 + 0.2, (x0 + x1) / 2, yg - 0.06, zc);
    }
  }

  // ================================================================ tall north range
  {
    // west end wall: diamond lattice of dark brick under a small gabled parapet, one tall arched window, one small
    const fr = frame(XT, ZN, -1, 0), L = ZN1 - ZN, holes = [];
    const aw = { u: 3.0, w: 2.0, y0: 2.0, y1: 6.1, arch: true };
    holes.push(aw); sash(fr, aw, { bars: [3.45, 4.8], cols: 2 });
    tint(Tr, PAINT);
    for (const s of [-1, 1]) pr(Tr, fr, 3.0 + s * 1.0 - (s < 0 ? 0.2 : 0), 3.0 + s * 1.0 + (s > 0 ? 0.2 : 0), 1.88, 6.1, 0.06, 0, 'flr');
    archBand(Tr, fr, 3.0, 6.1, 1.0, 1.0, 1.2, 1.2, 0.06);
    tint(Tr, LIME); pr(Tr, fr, 1.8, 4.2, 1.76, 2.0, 0.12, D, 'ftblr');
    win(fr, holes, 2.9, ...R4, 1.8, { tr: 0.6, sill: false });
    tint(Tr, PAINT); for (const s of [-1, 1]) pr(Tr, fr, 2.9 + s * 0.9 - (s < 0 ? 0.16 : 0), 2.9 + s * 0.9 + (s > 0 ? 0.16 : 0), R4[0], R4[1] + 0.16, 0.05, 0, 'flr');
    pr(Tr, fr, 2.9 - 1.06, 2.9 + 1.06, R4[1], R4[1] + 0.16, 0.05, 0, 'ftb');
    tint(Tr, LIME);
    pr(Tr, fr, 0.9, 5.0, R4[0] - 0.2, R4[0], 0.1, 0, 'ftblr');                         // long stone sill
    pr(Tr, fr, -0.1, 1.78, R2[0] - 0.2, R2[0], 0.08, 0, 'ftblr'); pr(Tr, fr, 4.22, L, R2[0] - 0.2, R2[0], 0.08, 0, 'ftblr');   // stone band
    wallShape(fr, [[0, 0.3], [L, 0.3], [L, TT], [6.0, TT], [3.0, TT + GAB], [0, TT]], holes);
    // the lattice: strips 0.16 m wide on a 2.2 m diamond grid, clipped to the wall and kept off the windows
    const clip = (poly, a, b, c) => {   // keep a*u + b*y <= c
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length], fp = a * p[0] + b * p[1] - c, fq = a * q[0] + b * q[1] - c;
        if (fp <= 0) out.push(p);
        if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
      return out;
    };
    const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
    const minus = (pieces, [u0, u1, y0, y1]) => {
      const out = [];
      for (const p of pieces) {
        const mid = clip(clip(p, -1, 0, -u0), 1, 0, u1);
        for (const q of [clip(p, 1, 0, u0), clip(p, -1, 0, -u1), clip(mid, 0, 1, y0), clip(mid, 0, -1, -y1)]) if (q.length > 2 && area(q) > 2e-3) out.push(q);
      }
      return out;
    };
    const fields = [[[0.1, R2[0] + 0.12], [L - 0.1, R2[0] + 0.12], [L - 0.1, TT - 0.05], [0.1, TT - 0.05]], [[0.35, TT - 0.05], [5.65, TT - 0.05], [3.0, TT + GAB - 0.2]]];
    const keep = [[1.6, 4.4, 0, 7.5], [1.75, 4.05, R4[0] - 0.35, R4[1] + 0.3]];
    const S = 2.2, hw = 0.06 * Math.SQRT2;
    tint(Bk, DIAPER);
    for (const [sg, dep] of [[-1, 0.035], [1, 0.065]]) {        // u - y = c, then u + y = c
      for (let k = -12; k <= 16; k++) {
        const c = 0.5 + k * S;
        for (const f of fields) {
          let p = clip(clip(f, 1, sg, c + hw), -1, -sg, -(c - hw));
          if (p.length < 3 || area(p) < 2e-3) continue;
          for (const q of keep.reduce((ps, r) => minus(ps, r), [p])) flat(Bk, fr, q, -dep);
        }
      }
    }
    tint(Tr, LIME);
    pr(Tr, fr, 6.0, L, TT, TT + 0.18, 0.1, 0.4, 'ftblr');
    for (const [u0, u1] of [[-0.12, 3.0], [6.12, 3.0]]) rake([XT - 0.04, TT + 0.06, ZN + u0], [XT - 0.04, TT + GAB + 0.1, ZN + u1], [-1, 0, 0], 0.26, 0.6);
  }
  {
    // north face (towards Grainger): four storeys of plain windows, white cornice, stone coping
    const fr = frame(XE, ZN, 0, -1), L = XE - XT, holes = [];
    const us = bays(L / 26, L / 13, 13);
    rows(fr, holes, us, [R1, R3, R4], 2.0, { cheap: true }); rows(fr, holes, us, [R2], 2.0, { cheap: true, sill: false });
    wall(fr, 0, L, 0.3, TT, holes);
    pilasters(fr, bays(L / 13, L / 13, 12), WT - 0.05, 16.6);
    tint(Tr, LIME); pr(Tr, fr, -0.1, L + 0.1, R2[0] - 0.2, R2[0], 0.08, 0, 'ftb');
    tint(Tr, PAINT); pr(Tr, fr, -0.2, L + 0.2, 16.6, 16.95, 0.24, 0, 'ftblr');
    tint(Tr, LIME); pr(Tr, fr, -0.1, L + 0.1, TT, TT + 0.18, 0.1, 0.4, 'ftblr');
  }
  {
    // east end (Mathews Avenue) with the matching gable parapet
    const fr = frame(XE, ZN1, 1, 0), L = ZN1 - ZN, holes = [];
    rows(fr, holes, [3.2, 9.43], [R1, R3, R4], 2.0, { cheap: true }); rows(fr, holes, [3.2, 9.43], [R2], 2.0, { cheap: true, sill: false });
    wallShape(fr, [[0, 0.3], [L, 0.3], [L, TT], [L - 3.0, TT + GAB], [L - 6.0, TT], [0, TT]], holes);
    tint(Tr, LIME); pr(Tr, fr, -0.1, L + 0.1, R2[0] - 0.2, R2[0], 0.08, 0, 'ftb');
    tint(Tr, PAINT); pr(Tr, fr, -0.2, L + 0.2, 16.6, 16.95, 0.24, 0, 'ftblr');
    tint(Tr, LIME); pr(Tr, fr, -0.1, L - 6.0, TT, TT + 0.18, 0.1, 0.4, 'ftblr');
    for (const u0 of [L - 6.12, L + 0.12]) rake([XE + 0.04, TT + 0.06, ZN1 - u0], [XE + 0.04, TT + GAB + 0.1, ZN + 3.0], [1, 0, 0], 0.26, 0.6);
  }
  {
    // south face, seen over the roofs: plain brick, top-floor windows above the high bay
    const fr = frame(XT, ZN1, 0, 1), L = XE - XT, holes = [];
    rows(fr, holes, bays(L - L / 26, -L / 13, 10).reverse(), [R4], 2.0, { cheap: true });
    wall(fr, 0, L, 8.6, TT, holes);
    tint(Tr, PAINT); pr(Tr, fr, -0.2, L + 0.2, 16.6, 16.95, 0.24, 0, 'ftblr');
    tint(Tr, LIME); pr(Tr, fr, -0.1, L + 0.1, TT, TT + 0.18, 0.1, 0.4, 'ftblr');
  }
  // roof of the tall range: a low slate gable along the north edge, flat behind it
  {
    const zr = ZN + 3.0, yr = TT + GAB - 0.06, yl = yr - 3.0 * (GAB / 3.0);
    for (const s of [-1, 1]) quad(Rf, [XT, yl, zr + s * 3.0], [XE, yl, zr + s * 3.0], [XE, yr, zr], [XT, yr, zr], [0, 1, s]);
    tint(Tr, FLAT); quad(Tr, [XT, TT - 0.02, ZN + 6.0], [XE, TT - 0.02, ZN + 6.0], [XE, TT - 0.02, ZN1], [XT, TT - 0.02, ZN1], [0, 1, 0]);
  }

  // ================================================================ limestone water table round the whole building
  {
    const RING = [[XT, ZN], [XE, ZN], [XE, ZR], [XS1, ZR], [XS1, ZSW], [XL1, ZSW], [XL1, ZL1], [XL0, ZL1], [XL0, ZS1], [TX1, ZS1], [TX1, TZ1],
      [TX0, TZ1], [TX0, TZ0], [XW, TZ0], [XW, PZ1], [XP, PZ1], [XP, PZ0], [XW, PZ0], [XW, ZN1], [XT, ZN1]];
    tint(Bk, WHITE); addG(Bk, kit.extrude(kit.offset(RING, 0.04), -0.3, WT - 0.32));
    tint(Tr, LIME);
    addG(Tr, kit.extrude(kit.offset(RING, 0.08), WT - 0.32, WT - 0.07));
    addG(Tr, kit.extrude(kit.offset(RING, 0.11), WT - 0.07, WT));
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w52158204');
  if (fp && fp.outer && fp.outer.length > 3) kit.collidePoly(fp.outer, TT + GAB);

  const brick = kit.material({ color: '#55302a', kind: 0, top: '#5a332c', y0: 2, y1: 18, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#3f4348', kind: 6, top: '#474c52', y0: 9, y1: 19 });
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
