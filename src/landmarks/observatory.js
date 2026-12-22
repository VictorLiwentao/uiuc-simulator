// University of Illinois Astronomical Observatory (1896; architect Charles A. Gunn), on the knoll just north of the
// Morrow Plots; a National Historic Landmark. The 1896 building is a one-storey T facing north, in buff brick with
// limestone lintels, sills and water course, brick corbelled cornices under painted gutters and flat roofs.
// At the crossing of the T an octagonal brick tower holds the entrance hall: on the north face the front door with
// its transom in a limestone surround under a stone hood (lamp and bronze plaque beside it), the accessible side
// door under a flat stone lintel on the north-east face and a tall window on the north-west face. At the floor of
// the equatorial room the tower carries a cantilevered octagonal balcony on iron scroll brackets, with a white
// turned-baluster railing and corner posts round the north, east and west, and turns into a round brick drum with
// small windows (a door onto the balcony to the north) under a white bracketed cornice. On it sits the big silver
// dome: a lip at the base, a short skirt, standing-seam gores and the raised shutter of the observing slit running
// up over the top, with its hood. Behind the drum a square upper block carries the same cornice (as the photos from
// the west show). Low wings: the original east and west arms and the south stem; the 1956 cream-brick addition in
// the south-west corner and the larger 1966 cream-brick east wing with a raised basement under a stone belt (plain
// windows, some with air conditioners). A white wooden ramp with railings climbs along the east arm to the side
// door; the front stoop has steps and black iron handrails down to the west; the west door keeps its stoop with
// cast-iron balustrade panels. Plan from the OSM outline and its tower part; heights fitted to the photos.
export const meta = { name: 'Astronomical Observatory', osm: ['w137475356'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- material buckets (vertex coloured)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: [1, 1, 1] });
  const Bk = mk(), Tr = mk(), Gl = mk(), Mt = mk();    // brick, trim (stone, paint, roofs, ramp), glass + iron, dome metal
  const tint = (M, hex) => { M.col = rgb(hex); };
  const CORNC = '#dedcd5', BUFF = '#ae956a', CREAM = '#c3b38c', LIME = '#cec6b0', PAINT = '#ebeae4', GUT = '#cfcfca', ROOF = '#5c5d5b',
    CONC = '#aba69b', RAMP = '#dcd8cd', AC = '#c9cac5', BRONZE = '#6a5a40', SILVER = '#a7acb1';

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
    M.c.push(...M.col, ...M.col, ...M.col);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  function addG(M, g) {
    if (g.index) g = g.toNonIndexed();
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(M.col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); M.g.push(g); return g;
  }
  // recolour a geometry triangle by triangle from its centroid (zones of different brick on one extrusion)
  function zone(g, f) {
    const p = g.attributes.position, c = g.attributes.color;
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, k = rgb(f(x, z));
      for (let j = 0; j < 3; j++) c.setXYZ(i + j, k[0], k[1], k[2]);
    }
  }
  const bx = (M, x0, x1, y0, y1, z0, z1) => addG(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const ext = (M, ring, y0, y1, off = 0, holes = []) => addG(M, kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1, holes));
  const lathe = (M, pts, x, z, seg, phi0 = 0) => addG(M, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phi0).translate(x, 0, z));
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
  const rect = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]];
  const holePts = (h) => rect(h.u - h.w / 2, h.u + h.w / 2, h.y0, h.y1);
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  const pathOf = (pts) => new THREE.Path(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front), optionally with holes
  function flat(M, fr, pts, dep, holes = []) {
    const sh = shapeOf(pts); for (const h of holes) sh.holes.push(pathOf(h));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g);
  }

  // Brick wall with openings, in the current brick tint. Each opening gets brick reveals and glass at depth D; the
  // bottom reveal is left to the stone sill unless the opening has none; 'bare' openings are finished by the caller.
  const D = 0.24;
  function wall(fr, u0, u1, y0, y1, holes) {
    const sh = shapeOf(rect(u0, u1, y0, y1));
    for (const h of holes) sh.holes.push(pathOf(holePts(h)));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); addG(Bk, g);
    for (const h of holes) {
      if (h.bare) continue;
      const p = holePts(h);
      for (let i = h.nosill ? 0 : 1; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], D), fr.P(a[0], a[1], D), [fr.d[0] * (h.u - mu), (h.y0 + h.y1) / 2 - my, fr.d[2] * (h.u - mu)]);
      }
      flat(Gl, fr, p, D);
    }
  }
  // white sash: frame, meeting rail, optional centre mullion
  function sash(fr, h, o = {}) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.065;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.08); q(a + t, b - t, y1 - t, y1);
    if (o.mid !== false) { const mr = y0 + (y1 - y0) * (o.mr ?? 0.5); q(a + t, b - t, mr - 0.035, mr + 0.035); }
    if (o.mull) for (const k of o.mull === 3 ? [-1 / 6, 1 / 6] : [0]) q(h.u + k * h.w - 0.025, h.u + k * h.w + 0.025, y0, y1);
  }
  // a double-hung window: opening, sash, limestone sill and flat stone lintel; lw = how far sill/lintel pass the jambs
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1, nosill: o.sill === false }; holes.push(h);
    sash(fr, h, o);
    const lw = o.lw ?? 0.12;
    tint(Tr, LIME);
    if (o.sill !== false) pr(Tr, fr, u - w / 2 - Math.min(lw, 0.09), u + w / 2 + Math.min(lw, 0.09), y0 - 0.1, y0 + 0.02, 0.07, D, 'ftblr');
    if (o.lintel !== false) pr(Tr, fr, u - w / 2 - lw, u + w / 2 + lw, y1, y1 + (o.lh ?? 0.24), 0.035, 0, 'ftblr');
    if (o.ac) acUnit(fr, u, o.acY ?? y0 + 0.06);
    return h;
  }
  // window air conditioner sitting in the lower sash
  function acUnit(fr, u, y) { tint(Tr, AC); pr(Tr, fr, u - 0.31, u + 0.31, y, y + 0.42, 0.3, D - 0.06, 'ftblr'); }

  // ---------------------------------------------------------------- plan (world metres) and levels
  const CX = 91.75, CZ = 231.55, AP = 4.65, T8 = Math.tan(Math.PI / 8), HS = AP * T8;   // the octagonal tower
  const FL = 0.66, WT = [0.44, 0.66];          // tower floor (on the porch) and stone water course
  const CB = 3.95, CP = 4.4;                   // original wings: start of the corbelled brick cornice, gutter top
  const SOF = 5.25, DECK = 5.7;                // top of the octagon (balcony soffit), balcony deck
  const DR = 4.05, DRT = 8.0, CORN = 8.52;     // drum radius, top of drum brick, top of its cornice
  const RD = 4.04, Y0 = CORN + 1.15;           // dome radius and springing (it stands on a ~1.1 m vertical skirt)
  const UB = { x0: 88.0, x1: 95.5, z0: 233.5, z1: 240.0 };   // square upper block behind the drum
  const XW = 80.15, ZN = 230.7, X56 = 88.0, Z56 = 235.9, ZS = 244.12, XS = 95.72, ZL = 236.4, XE0 = 102.52;
  const EW = { x0: XE0, x1: 114.88, z0: 227.82, z1: 252.0, top: 5.9, belt: [1.72, 1.92] };   // 1966 east wing
  const is56 = (x, z) => x < X56 + 0.05 && z > Z56 - 0.05;
  const octRing = (ap) => { const R = ap / Math.cos(Math.PI / 8), r = []; for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 - Math.PI / 8 + k * Math.PI / 4; r.push([CX + R * Math.cos(a), CZ + R * Math.sin(a)]); } return r; };
  const octFr = (k, ap = AP) => { const a = -Math.PI / 2 + k * Math.PI / 4, nx = Math.cos(a), nz = Math.sin(a), hs = ap * T8; return frame(CX + ap * nx - hs * nz, CZ + ap * nz + hs * nx, nx, nz); };

  // ---------------------------------------------------------------- the octagonal tower, lower storey
  // north face: the front door with its transom in a limestone surround under a stone hood
  function mainDoor(fr, holes, u) {
    const w = 1.12, yt = 3.3, ytr = 2.78, DD = 0.22, a = u - w / 2, b = u + w / 2;
    holes.push({ u, w, y0: FL, y1: yt, bare: true });
    tint(Tr, '#bdb7a8');
    pr(Tr, fr, a - 0.25, a, WT[1], yt, 0.05, 0, 'flr'); pr(Tr, fr, b, b + 0.25, WT[1], yt, 0.05, 0, 'flr');
    pr(Tr, fr, a - 0.25, b + 0.25, yt, yt + 0.3, 0.05, 0, 'fblr');                 // lintel
    pr(Tr, fr, a - 0.37, b + 0.37, yt + 0.3, yt + 0.62, 0.11, 0, 'fblr');          // frieze of the hood
    pr(Tr, fr, a - 0.5, b + 0.5, yt + 0.62, yt + 0.68, 0.17, 0, 'fblr');           // bed mould
    pr(Tr, fr, a - 0.56, b + 0.56, yt + 0.68, yt + 0.84, 0.24, 0, 'ftblr');        // cornice cap
    for (const s of [-1, 1]) quad(Tr, fr.P(u + s * w / 2, FL), fr.P(u + s * w / 2, yt), fr.P(u + s * w / 2, yt, DD), fr.P(u + s * w / 2, FL, DD), [-s * fr.d[0], 0, -s * fr.d[2]]);
    quad(Tr, fr.P(a, yt), fr.P(b, yt), fr.P(b, yt, DD), fr.P(a, yt, DD), [0, -1, 0]);
    tint(Tr, CONC); quad(Tr, fr.P(a, FL), fr.P(b, FL), fr.P(b, FL, DD), fr.P(a, FL, DD), [0, 1, 0]);
    flat(Gl, fr, rect(a, b, ytr, yt), DD);
    // the white panelled door behind a white storm door: a dark upper light, the inner door's panels below
    tint(Tr, '#d6d4cc'); flat(Tr, fr, rect(a, b, FL, ytr), DD);
    flat(Gl, fr, rect(a + 0.17, b - 0.17, 1.95, ytr - 0.17), DD - 0.01);
    tint(Tr, PAINT);
    const d = DD - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, d), fr.P(u1, v0, d), fr.P(u1, v1, d), fr.P(u0, v1, d), fr.n);
    q(a, a + 0.11, FL, yt); q(b - 0.11, b, FL, yt); q(a + 0.11, b - 0.11, ytr - 0.07, ytr + 0.06); q(a + 0.11, b - 0.11, yt - 0.08, yt);
    q(a + 0.11, b - 0.11, FL, FL + 0.3); q(a + 0.11, b - 0.11, 1.8, 1.95); q(a + 0.11, b - 0.11, 1.15, 1.24);
    q(u - 0.025, u + 0.025, ytr + 0.06, yt - 0.08);
    tint(Tr, '#9a9893'); pr(Tr, fr, b - 0.2, b - 0.15, 1.5, 1.56, -(d - 0.05), d, 'ftblr');
    // lamp to the left of the hood and the bronze plaque beside the door
    tint(Tr, PAINT); pr(Tr, fr, 0.5, 0.82, 3.42, 3.72, 0.2, 0, 'ftblr'); pr(Tr, fr, 0.62, 0.7, 3.3, 3.42, 0.08, 0, 'flr');
    flat(Gl, fr, rect(0.54, 0.78, 3.47, 3.67), -0.205); kit.lamp(...fr.P(0.66, 3.57, -0.2), 0.26, 18);
    tint(Tr, BRONZE); pr(Tr, fr, 0.3, 0.74, 1.78, 2.12, 0.025, 0, 'ftblr');
  }
  // north-east face: the accessible door (white, with a light and a vision strip) under a flat stone lintel
  function sideDoor(fr, holes, u) {
    const w = 1.0, yt = 2.9, DD = 0.22, a = u - w / 2, b = u + w / 2;
    holes.push({ u, w, y0: FL, y1: yt, bare: true });
    tint(Bk, BUFF);
    for (const s of [-1, 1]) quad(Bk, fr.P(u + s * w / 2, FL), fr.P(u + s * w / 2, yt), fr.P(u + s * w / 2, yt, DD), fr.P(u + s * w / 2, FL, DD), [-s * fr.d[0], 0, -s * fr.d[2]]);
    quad(Bk, fr.P(a, yt), fr.P(b, yt), fr.P(b, yt, DD), fr.P(a, yt, DD), [0, -1, 0]);
    tint(Tr, CONC); quad(Tr, fr.P(a, FL), fr.P(b, FL), fr.P(b, FL, DD), fr.P(a, FL, DD), [0, 1, 0]);
    tint(Tr, LIME); pr(Tr, fr, a - 0.16, b + 0.16, yt, yt + 0.3, 0.035, 0, 'ftblr');
    const l1 = rect(a + 0.14, b - 0.14, 2.2, 2.74), l2 = rect(u + 0.2, u + 0.3, 1.05, 2.05);
    tint(Tr, PAINT); flat(Tr, fr, rect(a, b, FL, yt), DD, [l1, l2]);
    flat(Gl, fr, l1, DD + 0.03); flat(Gl, fr, l2, DD + 0.03);
    tint(Tr, '#2f5ea6'); flat(Tr, fr, rect(u - 0.3, u - 0.1, 1.62, 1.84), DD - 0.01);
    tint(Tr, '#9a9893'); pr(Tr, fr, u + 0.33, u + 0.37, 1.0, 1.06, -(DD - 0.06), DD, 'ftblr');   // handle
  }
  tint(Bk, BUFF);
  for (let k = 0; k < 8; k++) {
    if (k === 4) continue;                       // south face: inside the stem and the upper block
    const fr = octFr(k), holes = [];
    if (k === 0) mainDoor(fr, holes, HS);
    if (k === 1) sideDoor(fr, holes, HS);
    if (k === 7) win(fr, holes, HS, 1.15, 3.35, 0.95);
    tint(Bk, BUFF);
    wall(fr, 0, 2 * HS, k === 3 || k === 5 ? CP - 0.2 : -0.05, SOF, holes);
  }
  tint(Tr, LIME); ext(Tr, octRing(AP), WT[0], WT[1], 0.05);                         // water course
  tint(Bk, BUFF); ext(Bk, octRing(AP), 4.5, 4.6, 0.04); ext(Bk, octRing(AP), 4.6, 4.68, 0.08);   // corbelled belt

  // ---------------------------------------------------------------- balcony: deck, brackets, balustrade
  const BA = 5.22, bh = BA * T8, BZ = CZ + bh;
  const DP = [[CX - BA, BZ], [CX - BA, CZ - bh], [CX - bh, CZ - BA], [CX + bh, CZ - BA], [CX + BA, CZ - bh], [CX + BA, BZ]];
  tint(Tr, PAINT);
  ext(Tr, DP, SOF, DECK);
  ext(Tr, DP, DECK - 0.13, DECK - 0.04, 0.035);                                     // moulding along the fascia
  ext(Tr, DP, SOF + 0.02, SOF + 0.08, 0.025);                                        // bead under it
  // cast-iron scroll brackets under the corners of the overhang
  for (const [x, z] of [[CX - HS, CZ - AP], [CX + HS, CZ - AP], [CX - AP, CZ - HS], [CX + AP, CZ - HS]]) {
    const l = Math.hypot(x - CX, z - CZ), dx = (x - CX) / l, dz = (z - CZ) / l, up = [-dz, 0, dx];
    const P = (r, y) => [x + dx * r, y, z + dz * r];
    const bar = (a, b, s = 0.05) => beam(Gl, a, b, s, s, up);
    bar(P(0.03, SOF - 0.78), P(0.03, SOF - 0.02), 0.06);
    bar(P(0.03, SOF - 0.04), P(0.6, SOF - 0.04));
    bar(P(0.05, SOF - 0.72), P(0.55, SOF - 0.07), 0.045);
    const sc = []; for (let i = 0; i <= 4; i++) { const t = -0.4 + i / 4 * Math.PI * 1.35; sc.push(P(0.2 + 0.12 * Math.cos(t), SOF - 0.4 + 0.12 * Math.sin(t))); }
    for (let i = 0; i < 4; i++) bar(sc[i], sc[i + 1], 0.035);
    bar(P(0.36, SOF - 0.22), P(0.5, SOF - 0.1), 0.035);
  }
  // white balustrade: square corner posts with caps, hand rail, bottom rail and turned balusters
  const BAL = new THREE.LatheGeometry([[0.03, 0], [0.03, 0.1], [0.018, 0.16], [0.036, 0.36], [0.017, 0.7], [0.03, 0.8]].map(([r, y]) => new THREE.Vector2(r, y)), 4, Math.PI / 4).toNonIndexed();
  function balustrade(p, q, y, h = 1.0) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L;
    const n = Math.max(1, Math.round((L - 0.24) / 0.155)), rot = Math.atan2(dx, dz);
    tint(Tr, PAINT);
    for (let i = 0; i < n; i++) {
      const t = 0.12 + (i + 0.5) * (L - 0.24) / n;
      const g = BAL.clone(); g.rotateY(rot); g.translate(p[0] + dx * t, y + 0.11, p[1] + dz * t); addG(Tr, g);
    }
    beam(Tr, [p[0], y + 0.075, p[1]], [q[0], y + 0.075, q[1]], 0.1, 0.07);
    beam(Tr, [p[0], y + h - 0.05, p[1]], [q[0], y + h - 0.05, q[1]], 0.13, 0.08);
  }
  const RA = BA - 0.12, rh = RA * T8, RZ = CZ + rh;
  const RP = [[UB.x0, RZ], [CX - RA, RZ], [CX - RA, CZ - rh], [CX - rh, CZ - RA], [CX + rh, CZ - RA], [CX + RA, CZ - rh], [CX + RA, RZ], [UB.x1, RZ]];
  for (let i = 0; i < RP.length - 1; i++) balustrade(RP[i], RP[i + 1], DECK);
  for (let i = 0; i < RP.length; i++) {
    const [x, z] = RP[i], end = i === 0 || i === RP.length - 1, s = end ? 0.1 : 0.15;
    tint(Tr, PAINT);
    bx(Tr, x - s / 2, x + s / 2, DECK, DECK + 1.04, z - s / 2, z + s / 2);
    if (!end) { bx(Tr, x - 0.1, x + 0.1, DECK + 1.04, DECK + 1.1, z - 0.1, z + 0.1); bx(Tr, x - 0.05, x + 0.05, DECK + 1.1, DECK + 1.17, z - 0.05, z + 0.05); }
  }

  // ---------------------------------------------------------------- the round drum, the square upper block, cornice
  const NF = 32, fh = DR * Math.tan(Math.PI / NF);
  const inUB = (x, z) => x > UB.x0 + 0.02 && x < UB.x1 - 0.02 && z > UB.z0 + 0.02 && z < UB.z1 - 0.02;
  tint(Bk, BUFF);
  for (let k = 0; k < NF; k++) {
    const a = -Math.PI / 2 + k * 2 * Math.PI / NF, nx = Math.cos(a), nz = Math.sin(a);
    const fr = frame(CX + DR * nx - fh * nz, CZ + DR * nz + fh * nx, nx, nz);
    const e0 = fr.P(0, 0), e1 = fr.P(2 * fh, 0);
    if (inUB(e0[0], e0[2]) && inUB(e1[0], e1[2])) continue;
    const holes = [];
    if (k === 0) {        // door onto the balcony
      const h = win(fr, holes, fh, DECK, 7.6, 0.62, { sill: false, lw: 0.06, lh: 0.2, mr: 0.55 });
      tint(Tr, PAINT); pr(Tr, fr, h.u - 0.31, h.u + 0.31, DECK, DECK + 1.1, -D + 0.04, D - 0.02, 'f');
    } else if ([4, 8, 24, 28].includes(k)) win(fr, holes, fh, DECK + 0.45, 7.6, 0.6, { lw: 0.06, lh: 0.2 });
    tint(Bk, BUFF);
    wall(fr, 0, 2 * fh, DECK - 0.02, DRT, holes);
  }
  // square upper block: same brick and cornice; one window to a side
  {
    const L1 = UB.z1 - UB.z0, L2 = UB.x1 - UB.x0;
    let fr = frame(UB.x0, UB.z0, -1, 0), holes = []; win(fr, holes, 4.0, 6.15, 7.6, 0.85); tint(Bk, BUFF); wall(fr, 0, L1, CP - 0.2, DRT, holes);
    fr = frame(UB.x0, UB.z1, 0, 1); holes = []; for (const u of [2.3, 5.2]) win(fr, holes, u, 6.15, 7.6, 0.85); tint(Bk, BUFF); wall(fr, 0, L2, CP - 0.2, DRT, holes);
    fr = frame(UB.x1, UB.z1, 1, 0); holes = []; win(fr, holes, 2.5, 6.15, 7.6, 0.85); tint(Bk, BUFF); wall(fr, 0, L1, CP - 0.2, DRT, holes);
    fr = frame(UB.x1, UB.z0, 0, -1); tint(Bk, BUFF); wall(fr, 0, L2, DECK, DRT, []);
    const UR = [[UB.x0, UB.z0], [UB.x1, UB.z0], [UB.x1, UB.z1], [UB.x0, UB.z1]];
    tint(Tr, CORNC);
    ext(Tr, UR, DRT, DRT + 0.1, 0.09);
    ext(Tr, UR, DRT + 0.1, DRT + 0.46, 0.56);
    ext(Tr, UR, DRT + 0.46, CORN - 0.04, 0.6);
    tint(Tr, ROOF); ext(Tr, UR, CORN - 0.04, CORN - 0.01, 0.42);
    // modillions under the straight cornice
    tint(Tr, CORNC);
    for (const [f, u0, u1] of [[frame(UB.x0, UB.z0, -1, 0), 0.75, L1], [frame(UB.x0, UB.z1, 0, 1), 0, L2], [frame(UB.x1, UB.z1, 1, 0), 0, L1 - 0.75]])
      for (let u = u0 + 0.21; u < u1 - 0.1; u += 0.42) pr(Tr, f, u - 0.035, u + 0.035, DRT - 0.05, DRT + 0.1, 0.46, 0, 'fblr');
  }
  // the drum's white bracketed cornice
  tint(Tr, CORNC);
  lathe(Tr, [[DR - 0.02, DRT], [DR + 0.09, DRT], [DR + 0.09, DRT + 0.1], [DR + 0.56, DRT + 0.17], [DR + 0.56, DRT + 0.44], [DR + 0.6, DRT + 0.46], [DR + 0.6, CORN], [4.15, CORN + 0.06]], CX, CZ, 56);
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a);
    if (inUB(CX + nx * (DR + 0.3), CZ + nz * (DR + 0.3))) continue;
    const fr = frame(CX + DR * nx, CZ + DR * nz, nx, nz);
    pr(Tr, fr, -0.035, 0.035, DRT - 0.05, DRT + 0.11, 0.46, 0.02, 'fblr');
  }

  // ---------------------------------------------------------------- the dome
  {
    const Mcol = (hex, k) => { const c = rgb(hex); Mt.col = [c[0] * k, c[1] * k, c[2] * k]; };
    const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
    Mcol(SILVER, 0.96);
    lathe(Mt, [[4.16, CORN + 0.04], [4.16, CORN + 0.2], [RD + 0.01, CORN + 0.27]], CX, CZ, 48);     // lip at the base
    // skirt and hemisphere; the 24 gores alternate a touch in tone, panel by panel
    const NR = 12, SEG = 48, prof = [[RD, CORN + 0.25], [RD, Y0]];
    for (let i = 1; i <= NR; i++) { const t = i / NR * Math.PI / 2; prof.push([Math.max(0.002, RD * Math.cos(t)), Y0 + RD * Math.sin(t)]); }
    const g = lathe(Mt, prof, CX, CZ, SEG), col = g.attributes.color, per = (prof.length - 1) * 2;
    for (let tI = 0; tI < col.count / 3; tI++) {
      const i = Math.floor(tI / per), j = Math.floor((tI % per) / 2), gore = i >> 1;
      const k = (gore % 2 ? 1.05 : 0.95) + (hash(gore, j >> 1) - 0.5) * 0.07, c = rgb(SILVER);
      for (let v = 0; v < 3; v++) col.setXYZ(tI * 3 + v, c[0] * k, c[1] * k, c[2] * k);
    }
    // standing seams between the gores (none under the shutter)
    const SH = 315 * Math.PI / 180;                    // the slit faces south-west
    Mcol(SILVER, 0.86);
    for (let r = 0; r < 24; r++) {
      const phi = r / 24 * Math.PI * 2;
      if (Math.abs(Math.sin(phi - SH)) * RD < 0.8 && Math.cos(phi - SH) > 0) continue;
      const pts = [];
      const at = (rad, y, dphi) => [CX + Math.sin(phi + dphi) * rad, y, CZ + Math.cos(phi + dphi) * rad];
      const dw = 0.028 / RD;
      const rows = [[RD, CORN + 0.3]]; for (let i = 0; i <= 10; i++) { const t = i / 10 * 1.4; rows.push([RD * Math.cos(t), Y0 + RD * Math.sin(t), t]); }
      for (const [rad, y, t = 0] of rows) {
        const e = 0.03, cR = rad + e * Math.cos(t), cY = y + e * Math.sin(t), d = dw * RD / Math.max(rad, 0.3);
        pts.push([at(rad, y, -d), at(cR, cY, 0), at(rad, y, d)]);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const [a0, a1, a2] = pts[i], [b0, b1, b2] = pts[i + 1], o = [Math.sin(phi), 0.3, Math.cos(phi)];
        quad(Mt, a0, a1, b1, b0, o); quad(Mt, a1, a2, b2, b1, o);
      }
    }
    // the observing slit: shutter panels between two raised rails, from the base up over the top, with a hood
    const ax = Math.sin(SH), az = Math.cos(SH), bxv = Math.cos(SH), bzv = -Math.sin(SH);
    const S = (t, s, R, yOver) => {
      const q = Math.sqrt(R * R - s * s);
      if (yOver !== undefined) return [CX + s * bxv + q * ax, yOver, CZ + s * bzv + q * az];
      return [CX + s * bxv + q * Math.cos(t) * ax, Y0 + q * Math.sin(t), CZ + s * bzv + q * Math.cos(t) * az];
    };
    const TS = [], NT = 18, TEND = 1.78; for (let i = 0; i <= NT; i++) TS.push(i / NT * TEND);
    const P = (i, s, R) => i < 0 ? S(0, s, R, CORN + 0.3) : S(TS[i], s, R);
    const nrm = (i) => { const p = P(i, 0, RD); return [p[0] - CX, p[1] - Y0, p[2] - CZ]; };
    const W0 = 0.56, W1 = 0.68, RP0 = RD + 0.045, RT = RD + 0.11;
    for (let i = -1; i < NT; i++) {
      const h = nrm(Math.max(i, 0));
      Mcol(SILVER, i % 3 === 2 ? 0.62 : 0.86);
      for (const [s0, s1] of [[-W0 + 0.05, 0], [0, W0 - 0.05]]) quad(Mt, P(i, s0, RP0), P(i, s1, RP0), P(i + 1, s1, RP0), P(i + 1, s0, RP0), h);
      Mcol(SILVER, 0.45);
      for (const [s0, s1] of [[-W0, -W0 + 0.05], [W0 - 0.05, W0]]) quad(Mt, P(i, s0, RP0), P(i, s1, RP0), P(i + 1, s1, RP0), P(i + 1, s0, RP0), h);
      Mcol(SILVER, 1.12);
      for (const sg of [-1, 1]) {
        quad(Mt, P(i, sg * W0, RT), P(i, sg * W1, RT), P(i + 1, sg * W1, RT), P(i + 1, sg * W0, RT), h);
        quad(Mt, P(i, sg * W1, RD - 0.02), P(i, sg * W1, RT), P(i + 1, sg * W1, RT), P(i + 1, sg * W1, RD - 0.02), [sg * bxv, 0, sg * bzv]);
        quad(Mt, P(i, sg * W0, RP0), P(i, sg * W0, RT), P(i + 1, sg * W0, RT), P(i + 1, sg * W0, RP0), [-sg * bxv, 0, -sg * bzv]);
      }
    }
    // end of the rails and the hood over the top end of the shutter
    {
      const e = P(NT, 0, RD), n = nrm(NT), L = Math.hypot(...n), un = n.map(v => v / L);
      const tg = crs([bxv, 0, bzv], un);
      const m = new THREE.Matrix4().makeBasis(new V3(bxv, 0, bzv), new V3(...un), new V3(...tg)).setPosition(e[0] + un[0] * 0.12, e[1] + un[1] * 0.12, e[2] + un[2] * 0.12);
      Mcol(SILVER, 0.92); addG(Mt, new THREE.BoxGeometry(1.56, 0.26, 0.5).applyMatrix4(m));
    }
    // lightning rod at the crown
    Mcol('#8d9296', 1); addG(Mt, kit.cyl(0.012, 0.02, 1.2, CX + 1.0 * bxv, Y0 + Math.sqrt(RD * RD - 1.0) - 0.02, CZ + 1.0 * bzv, 5));
  }

  // ---------------------------------------------------------------- the low wings
  // Original buff brick: west arm, east arm and the south stem; cream: the 1956 addition (south-west corner).
  const owin = (fr, holes, u, o) => win(fr, holes, u, 1.3, 3.45, 0.95, o);
  const bwin = (fr, holes, u) => win(fr, holes, u, 0.06, 0.4, 1.05, { lintel: false, sill: false, mid: false, mull: 3 });
  // west arm, north face
  { const fr = frame(CX - AP, ZN, 0, -1), holes = []; owin(fr, holes, 3.55, { ac: true, acY: 2.5 }); tint(Bk, BUFF); wall(fr, 0, CX - AP - XW, -0.05, CB, holes); }
  // west face: the original arm (window and the west door with its stoop), then the 1956 addition
  {
    const fr = frame(XW, ZN, -1, 0);
    let holes = []; owin(fr, holes, 1.4);
    // west door: grey flush door, an air conditioner in the transom, stone lintel
    const u = 3.75, w = 0.95, y0 = 0.72, yt = 3.3, a = u - w / 2, b = u + w / 2, DD = 0.2;
    holes.push({ u, w, y0, y1: yt, bare: true });
    tint(Bk, BUFF);
    for (const s of [-1, 1]) quad(Bk, fr.P(u + s * w / 2, y0), fr.P(u + s * w / 2, yt), fr.P(u + s * w / 2, yt, DD), fr.P(u + s * w / 2, y0, DD), [-s * fr.d[0], 0, -s * fr.d[2]]);
    quad(Bk, fr.P(a, yt), fr.P(b, yt), fr.P(b, yt, DD), fr.P(a, yt, DD), [0, -1, 0]);
    tint(Tr, '#c9c8c2'); flat(Tr, fr, rect(a, b, y0, yt), DD);
    tint(Tr, PAINT); pr(Tr, fr, a, b, 2.72, 2.8, -(DD - 0.02), DD, 'f');
    acUnit(fr, u, 2.84);
    tint(Tr, LIME); pr(Tr, fr, a - 0.12, b + 0.12, yt, yt + 0.24, 0.035, 0, 'ftblr');
    tint(Bk, BUFF); wall(fr, 0, Z56 - ZN, -0.05, CB, holes);
    holes = []; for (const uu of [7.4, 11.2]) { owin(fr, holes, uu); bwin(fr, holes, uu); }
    tint(Bk, CREAM); wall(fr, Z56 - ZN, ZS - ZN, -0.05, CB, holes);
    // the stoop: concrete landing and steps, cast-iron balustrade panels either side
    tint(Tr, CONC); bx(Tr, XW - 0.95, XW - 0.02, 0, y0, ZN + u - 0.85, ZN + u + 0.85);
    for (let i = 1; i <= 3; i++) bx(Tr, XW - 0.95 - i * 0.3, XW - 0.95 - (i - 1) * 0.3 + 0.02, 0, y0 - i * 0.18, ZN + u - 0.85, ZN + u + 0.85);
    for (const z of [ZN + u - 0.8, ZN + u + 0.8]) {
      bx(Gl, XW - 0.92, XW - 0.86, y0, y0 + 0.95, z - 0.03, z + 0.03);
      beam(Gl, [XW - 0.9, y0 + 0.92, z], [XW - 0.05, y0 + 0.92, z], 0.05, 0.05);
      beam(Gl, [XW - 0.9, y0 + 0.1, z], [XW - 0.05, y0 + 0.1, z], 0.04, 0.04);
      for (let i = 1; i < 6; i++) { const x = XW - 0.9 + i * 0.14; bx(Gl, x - 0.012, x + 0.012, y0 + 0.1, y0 + 0.92, z - 0.012, z + 0.012); }
      beam(Gl, [XW - 0.82, y0 + 0.5, z], [XW - 0.18, y0 + 0.5, z], 0.025, 0.025);
    }
    kit.collideBox(XW - 1.0, ZN + u, 2.0, 1.8, 0, 1.2);
  }
  // south face: the 1956 addition, then the end of the stem
  {
    const fr = frame(XW, ZS, 0, 1);
    let holes = []; for (const u of [2.1, 5.6]) { owin(fr, holes, u); bwin(fr, holes, u); }
    tint(Bk, CREAM); wall(fr, 0, X56 - XW, -0.05, CB, holes);
    holes = []; for (const u of [9.75, 11.8, 13.85]) owin(fr, holes, u);
    tint(Bk, BUFF); wall(fr, X56 - XW, XS - XW, -0.05, CB, holes);
  }
  // stem, east face; east arm, south and north faces
  { const fr = frame(XS, ZS, 1, 0), holes = []; for (const u of [2.0, 5.6]) owin(fr, holes, u); tint(Bk, BUFF); wall(fr, 0, ZS - ZL, -0.05, CB, holes); }
  { const fr = frame(XS, ZL, 0, 1), holes = []; for (const u of [1.8, 5.0]) owin(fr, holes, u); tint(Bk, BUFF); wall(fr, 0, XE0 - XS, -0.05, CB, holes); }
  { const fr = frame(XE0, ZN, 0, -1), holes = []; for (const u of [1.3, 4.6]) owin(fr, holes, u); tint(Bk, BUFF); wall(fr, 0, XE0 - CX - AP, -0.05, CB, holes); }
  // water course, corbelled brick cornice, painted gutter and the flat roof
  {
    const LR = [[XW, ZN], [X56, ZN], [X56, UB.z0], [XS, UB.z0], [XS, ZN], [XE0, ZN], [XE0, ZL], [XS, ZL], [XS, ZS], [X56, ZS], [XW, ZS], [XW, Z56]];
    const zb = (x, z) => is56(x, z) ? CREAM : BUFF;
    tint(Tr, LIME); ext(Tr, LR, WT[0], WT[1], 0.05);
    tint(Bk, BUFF); zone(ext(Bk, LR, CB, CB + 0.12, 0.05), zb); zone(ext(Bk, LR, CB + 0.12, CB + 0.22, 0.1), zb);
    tint(Tr, GUT); addG(Tr, kit.extrude(kit.offset(LR, 0.26), CB + 0.2, CP, [kit.offset(LR, -0.25)]));
    tint(Tr, ROOF); ext(Tr, LR, CP - 0.2, CP - 0.07, -0.02);
    // copper downspouts
    for (const [x, z, s] of [[XW - 0.08, ZN + 0.12, 1], [XW - 0.08, Z56, 1], [XW - 0.08, ZS - 0.12, 1], [XS + 0.08, ZS - 0.12, 1], [XE0 - 0.15, ZN - 0.08, 1]]) {
      bx(Gl, x - 0.055, x + 0.055, 0, CB + 0.05, z - 0.055, z + 0.055);
      bx(Gl, x - 0.13, x + 0.13, CB - 0.05, CB + 0.2, z - 0.13, z + 0.13);
    }
  }

  // ---------------------------------------------------------------- the 1966 east wing (raised basement, stone belt)
  {
    const TOP = 5.55;
    const face = (fr, L, bays) => {
      const holes = [];
      for (const [u, t] of bays) {
        if (t === 'T') { win(fr, holes, u, 2.35, 4.75, 1.25, { lintel: false, mr: 0.38 }); win(fr, holes, u, 0.38, 1.55, 1.15, { lintel: false, mid: false, mull: 3 }); }
        else { win(fr, holes, u, 3.75, 4.45, 0.95, { lintel: false, mid: false, ac: (u * 7) % 3 < 2 }); win(fr, holes, u, 0.8, 1.35, 0.95, { lintel: false, mid: false, ac: (u * 5) % 3 < 1 }); }
      }
      tint(Bk, CREAM); wall(fr, 0, L, -0.05, TOP, holes);
    };
    const NS = [[2.0, 'T'], [4.6, 'S'], [7.76, 'S'], [10.36, 'T']];
    face(frame(EW.x1, EW.z0, 0, -1), EW.x1 - EW.x0, NS);
    face(frame(EW.x0, EW.z1, 0, 1), EW.x1 - EW.x0, NS);
    face(frame(EW.x1, EW.z1, 1, 0), EW.z1 - EW.z0, Array.from({ length: 8 }, (_, k) => [2.1 + k * 2.86, k % 2 ? 'S' : 'T']));
    face(frame(EW.x0, ZL, -1, 0), EW.z1 - ZL, [[2.2, 'T'], [5.0, 'S'], [7.8, 'T'], [10.6, 'S'], [13.4, 'T']]);
    tint(Bk, CREAM);
    wall(frame(EW.x0, EW.z0, -1, 0), 0, ZN - EW.z0, -0.05, TOP, []);
    wall(frame(EW.x0, ZN, -1, 0), 0, ZL - ZN, CP - 0.2, TOP, []);
    const ER = [[EW.x0, EW.z0], [EW.x1, EW.z0], [EW.x1, EW.z1], [EW.x0, EW.z1]];
    tint(Tr, LIME); ext(Tr, ER, EW.belt[0], EW.belt[1], 0.05);
    addG(Tr, kit.extrude(kit.offset(ER, 0.07), TOP, EW.top, [kit.offset(ER, -0.3)]));
    tint(Tr, ROOF); ext(Tr, ER, TOP, EW.top - 0.1, -0.02);
    bx(Gl, EW.x1 + 0.03, EW.x1 + 0.14, 0, TOP, EW.z0 + 0.2, EW.z0 + 0.31);
  }

  // ---------------------------------------------------------------- porch, front steps and the white ramp
  {
    // concrete porch across the tower front and round to the side door
    const P1 = [[89.6, 225.9], [97.6, 225.9], [97.6, 230.76], [96.46, 230.76], [96.46, 229.655], [96.365, 229.655], [93.645, 226.935], [89.6, 226.935]];
    tint(Tr, CONC); ext(Tr, P1, 0, FL - 0.02);
    // steps down to the north in front of the door, black iron handrails either side and a guard to the west
    const SX0 = 90.45, SX1 = 93.05;
    for (let i = 1; i <= 3; i++) bx(Tr, SX0, SX1, 0, FL - 0.02 - i * 0.16, 225.9 - i * 0.3, 225.92 - (i - 1) * 0.3);
    for (const x of [SX0 + 0.06, SX1 - 0.06]) {
      bx(Gl, x - 0.025, x + 0.025, FL - 0.02, FL + 0.9, 226.3, 226.35);
      bx(Gl, x - 0.025, x + 0.025, 0.16, 1.06, 225.05, 225.1);
      beam(Gl, [x, FL + 0.88, 226.35], [x, FL + 0.88, 225.92], 0.045, 0.045);
      beam(Gl, [x, FL + 0.88, 225.92], [x, 0.16 + 0.88, 225.05], 0.045, 0.045);
    }
    beam(Gl, [89.66, FL + 0.88, 225.96], [SX0 + 0.06, FL + 0.88, 225.96], 0.045, 0.045);
    beam(Gl, [89.66, FL + 0.88, 225.96], [89.66, FL + 0.88, 226.9], 0.045, 0.045);
    bx(Gl, 89.64, 89.69, FL - 0.02, FL + 0.9, 225.94, 225.99);
    kit.collideBox(93.6, 226.4, 8.2, 1.1, 0, 1.6);
    kit.collideBox(96.6, 228.3, 2.0, 5.0, 0, 1.6);
    kit.collideBox(91.75, 225.45, 2.6, 0.9, 0, 0.8);
    // ramp: run A along the east arm, a landing against the 1966 wing, run B back west in front of the porch
    tint(Tr, RAMP);
    const slab = (x0, x1, z0, z1, ya, yb) => {      // deck sloping along x from ya (at x0) to yb (at x1)
      const A = [x0, ya, z0], B = [x1, yb, z0], C = [x1, yb, z1], Dd = [x0, ya, z1];
      quad(Tr, A, B, C, Dd, [0, 1, 0]);
      quad(Tr, [x0, 0, z0], [x1, 0, z0], B, A, [0, 0, -1]); quad(Tr, [x0, 0, z1], [x1, 0, z1], C, Dd, [0, 0, 1]);
      quad(Tr, [x0, 0, z0], [x0, 0, z1], Dd, A, [-1, 0, 0]); quad(Tr, [x1, 0, z0], [x1, 0, z1], C, B, [1, 0, 0]);
    };
    const yA = FL - 0.02, yL = 0.36;
    slab(97.6, 101.0, 229.3, 230.68, yA, yL);
    slab(101.0, 102.48, 224.3, 230.68, yL, yL);
    slab(96.6, 101.0, 224.3, 225.5, 0.02, yL);
    // railings: posts with top, middle and bottom rails
    const fence = (p, q, ya, yb, end = true) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.25));
      tint(Tr, PAINT);
      for (let i = 0; i <= n; i++) {
        if (!end && i === n) continue;
        const t = i / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, y = ya + (yb - ya) * t;
        bx(Tr, x - 0.05, x + 0.05, y - 0.01, y + 1.0, z - 0.05, z + 0.05);   // (they stand on the deck, whose sides are in their plane)
      }
      for (const h of [0.95, 0.5, 0.12]) beam(Tr, [p[0], ya + h, p[1]], [q[0], yb + h, q[1]], 0.05, h > 0.9 ? 0.1 : 0.08);
    };
    fence([SX1 + 0.1, 225.95], [97.55, 225.95], yA, yA);
    fence([97.55, 225.95], [97.55, 229.3], yA, yA, false);
    fence([97.6, 229.35], [101.0, 229.35], yA, yL, false);
    fence([101.05, 229.3], [101.05, 225.5], yL, yL);
    fence([102.43, 227.75], [102.43, 224.35], yL, yL);
    fence([102.43, 224.35], [101.0, 224.35], yL, yL, false);
    fence([101.0, 224.35], [96.65, 224.35], yL, 0.02);
    fence([101.0, 225.45], [97.6, 225.45], yL, 0.08);
    fence([97.6, 230.62], [101.0, 230.62], yA, yL);
    kit.collideBox(99.3, 229.99, 3.4, 1.38, 0, 1.4);
    kit.collideBox(101.74, 227.49, 1.48, 6.38, 0, 1.4);
    kit.collideBox(98.8, 224.9, 4.4, 1.2, 0, 1.4);
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137475356');
  if (fp && fp.outer && fp.outer.length > 2) kit.collidePoly(fp.outer, 14);
  kit.collidePoly(octRing(AP), 14);

  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, vertexColors: true, rough: 0.42, metal: 0.45 });
  const fin = (M, col = true) => {
    if (M.t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); M.g.push(g);
    }
    for (const g of M.g) { if (!col) g.deleteAttribute('color'); if (!g.attributes.normal) g.computeVertexNormals(); }
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl, false), glass), kit.merge(fin(Mt), metal));
  return { object: group };
}
