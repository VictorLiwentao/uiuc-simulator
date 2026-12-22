// University of Illinois Armory (1914), between Armory Avenue (north), Fourth Street (west) and Gregory Drive.
// A huge drill hall under a pale grey metal barrel vault running east-west on three-hinged steel arches. The vault
// springs from the eaves of a one-storey brick perimeter block on the long sides and rises to about 32 m at the
// crown (proportions taken from the photos; published interior height is about 98 ft); it carries a raised rib
// over every arch and standing seams between. Each end finishes in a deep white hood: a broad flat arch face with a
// metal-edged rim and a moulded inner edge, and a soffit stepping back to a recessed glazed lunette of thirteen
// bays between wide white piers, each bay three lights wide with transoms and a few louvred or blanked panes, over
// a white spandrel wall. The lunette stands only ~8 m behind the end facade (as the photos show it rising straight
// out of the end block), so the hood overhangs the end block and lands on the corner pavilions' roofs.
// End blocks, red brick with limestone trim, run the full width: a central stretch with a row of tall round-arched
// windows (white multi-pane sashes, keystones, stone impost blocks), an arched centre door, a stone string course
// and a deep limestone cornice; at each corner a taller pavilion with a brick attic between stone bands: big
// arched windows in moulded stone surrounds, a stone band at their springing, a round-arched entrance in
// rusticated stone on the side face and an oval stone cartouche near the corner. The long sides have arched
// windows over a stone base course, a string course and a cornice with a gutter at the eave; in the middle of each
// a projecting entrance pavilion with three rusticated stone arches (wooden doors under iron fanlights),
// stone-ringed oculi, wall lanterns and small gabled stone niches, under an entablature and a brick attic with
// quoined edges, two slit windows and a carved crest panel. (The datestone under the crest is not legible in the
// photos, so it is left blank.)
export const meta = { name: 'Armory', osm: ['w138183432'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~0.4 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.007, OX = -404.6, OZ = 286.2, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- material buckets (vertex coloured)
  const mk = () => ({ g: [], t: [] });
  const TR = new Map(), GL = new Map(), RF = new Map();
  const get = (map, hex) => { let b = map.get(hex); if (!b) map.set(hex, b = mk()); return b; };
  const Bk = mk();                                                       // red brick
  const Ls = get(TR, '#d4cbb3'), Wp = get(TR, '#e4e2da'), Sf = get(TR, '#f4f3ee'), Lj = get(TR, '#a59c86');   // limestone, white paint, soffit, stone joints
  const Lv = get(TR, '#8c9192'), Lvd = get(TR, '#5f6465'), Wd = get(TR, '#5a3d2b'), Wdd = get(TR, '#3f2b1f');   // louvres, doors
  const Gw = get(GL, '#1d262b'), Gx = get(GL, '#76858d'), Lg = get(GL, '#8d9a8c');  // glass, lunette glass, lantern glass
  const Mt = get(RF, '#b6bbbd'), Sm = get(RF, '#9ea4a7'), Rb = get(RF, '#adb2b4'), Ed = get(RF, '#557687'), Fl = get(RF, '#55524e'), Gt = get(RF, '#868c8f');
  const Fe = get(RF, '#26292a');                                         // iron (not glass: slanted panes are drawn see-through)

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => M.g.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
  }
  // smooth strip between two rows of points (normals averaged along the rows); hint = outward at row 0
  function strip(M, A, B, hint) {
    const n = A.length, pos = new Float32Array(n * 6), idx = [];
    for (let i = 0; i < n; i++) { pos.set(A[i], i * 6); pos.set(B[i], i * 6 + 3); }
    const flip = dot(crs(sub(B[0], A[0]), sub(A[1], A[0])), hint) < 0;
    for (let i = 0; i < n - 1; i++) {
      const a = 2 * i, b = a + 1, c = a + 2, d = a + 3;
      if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    g.computeVertexNormals(); M.g.push(g);
  }

  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal. u runs along the wall.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep], d: [dx, 0, dz] };
  }
  // a wall face between two plan points (either order) with the given outward normal; fr.u(x, z) = position along it
  function face(a, b, nx, nz) {
    let [x0, z0] = a, [x1, z1] = b;
    if (-(z1 - z0) * nx + (x1 - x0) * nz < 0) [x0, z0, x1, z1] = [x1, z1, x0, z0];
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
    const fr = frame(x0, z0, -dz, dx);
    fr.L = L; fr.u = (x, z) => (x - x0) * dx + (z - z0) * dz;
    return fr;
  }
  // box in wall space: centred on u, from y0 up h, from zIn behind the face to zOut in front
  function fbox(M, fr, u, y0, w, h, zOut, zIn = 0) {
    const g = new THREE.BoxGeometry(w, h, zOut + zIn); g.setIndex(Array.from(g.index.array.slice(0, 30)));   // no back face: it faces the wall
    g.translate(u, y0 + h / 2, (zOut - zIn) / 2); g.applyMatrix4(fr.m); M.g.push(g);
  }
  function holePts(h) {
    if (h.circle) { const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.push([h.u + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r]); } return p; }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, p = [[a, h.y0], [b, h.y0]], n = h.seg || 8;
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) {
    const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g);
  }
  // polygon slab standing proud of the wall from p0 to p1
  function slab(M, fr, pts, p0, p1) {
    const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: p1 - p0, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, p0); g.applyMatrix4(fr.m); M.g.push(g);
  }
  // flat ring (annulus) in front of a wall
  // flat ring (annulus or part of one) standing `proud` in front of depth `base`; outer edge closed down to `base`
  function ringFlat(M, fr, u, y, r0, r1, proud, n = 14, a0 = 0, a1 = Math.PI * 2, base = 0) {
    for (let i = 0; i < n; i++) {
      const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
      const P = (r, t) => fr.P(u + Math.cos(t) * r, y + Math.sin(t) * r, base - proud);
      quad(M, P(r0, t0), P(r1, t0), P(r1, t1), P(r0, t1), fr.n);
      if (proud <= 0) continue;
      const e0 = [u + Math.cos(t0) * r1, y + Math.sin(t0) * r1], e1 = [u + Math.cos(t1) * r1, y + Math.sin(t1) * r1];
      quad(M, fr.P(e0[0], e0[1], base), fr.P(e1[0], e1[1], base), fr.P(e1[0], e1[1], base - proud), fr.P(e0[0], e0[1], base - proud),
        [fr.d[0] * Math.cos((t0 + t1) / 2), Math.sin((t0 + t1) / 2), fr.d[2] * Math.cos((t0 + t1) / 2)]);
    }
  }
  // thin bar between two wall-space points
  function bar(M, fr, p, q, w, dep) {
    const du = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(du, dy) || 1, ou = -dy / l * w / 2, oy = du / l * w / 2;
    quad(M, fr.P(p[0] + ou, p[1] + oy, dep), fr.P(q[0] + ou, q[1] + oy, dep), fr.P(q[0] - ou, q[1] - oy, dep), fr.P(p[0] - ou, p[1] - oy, dep), fr.n);
  }
  // Brick wall face with openings; each opening gets brick reveals and glass (or h.G) at depth D.
  function wall(fr, u0, u1, y0, y1, holes, D = 0.26) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); Bk.g.push(g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, Dh = h.D || D;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const hint = [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)];
        quad(h.R || Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], Dh), fr.P(a[0], a[1], Dh), hint);
      }
      flat(h.G || Gw, fr, p, Dh);
    }
  }
  const q4 = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);

  // white sashes inside a round-arched opening: frame, meeting rail, transom at the springing, muntins, fan bars
  function archSash(fr, h, D, rich = true) {
    const dep = D - 0.04, a = h.u - h.w / 2, b = h.u + h.w / 2, r = h.w / 2, t = 0.09, n = h.seg || 8;
    q4(Wp, fr, a, a + t, h.y0, h.y1, dep); q4(Wp, fr, b - t, b, h.y0, h.y1, dep); q4(Wp, fr, a, b, h.y0, h.y0 + t, dep);
    q4(Wp, fr, a, b, h.y1 - 0.07, h.y1 + 0.05, dep);
    const m = (h.y0 + h.y1) / 2; q4(Wp, fr, a, b, m - 0.045, m + 0.045, dep);
    if (rich) for (const f of [0.25, 0.75]) { const y = h.y0 + (h.y1 - h.y0) * f; q4(Wp, fr, a, b, y - 0.025, y + 0.025, dep); }
    for (const f of [-1 / 3, 1 / 3]) q4(Wp, fr, h.u + f * r - 0.025, h.u + f * r + 0.025, h.y0, h.y1, dep);
    const ring = [];
    for (let i = 0; i <= n; i++) { const th = i / n * Math.PI; ring.push([h.u + Math.cos(th) * r, h.y1 + Math.sin(th) * r]); }
    for (let i = n; i >= 0; i--) { const th = i / n * Math.PI; ring.push([h.u + Math.cos(th) * (r - t), h.y1 + Math.sin(th) * (r - t)]); }
    flat(Wp, fr, ring, dep);
    for (const th of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) bar(Wp, fr, [h.u, h.y1], [h.u + Math.cos(th) * r, h.y1 + Math.sin(th) * r], 0.05, dep);
  }
  // round-arched window: opening + sash + stone sill + keystone (+ optional moulded stone surround)
  function archWin(fr, holes, u, y0, ys, w, o = {}) {
    const h = { u, w, y0, y1: ys, arch: true, seg: o.seg || 8 };
    holes.push(h); archSash(fr, h, 0.26, o.rich !== false);
    fbox(Ls, fr, u, y0 - 0.16, w + 0.34, 0.16, 0.1);
    fbox(Ls, fr, u, ys + w / 2 - 0.14, 0.44, 0.66, o.surround ? 0.16 : 0.08);
    if (o.surround) {
      ringFlat(Ls, fr, u, ys, w / 2, w / 2 + 0.32, 0.08, 8, 0, Math.PI);
      for (const s of [-1, 1]) fbox(Ls, fr, u + s * (w / 2 + 0.16), y0, 0.32, ys - y0, 0.08);
    }
    return h;
  }
  // flat-headed window with a stone lintel and sill
  function rectWin(fr, holes, u, y0, y1, w) {
    const h = { u, w, y0, y1 }; holes.push(h);
    const dep = 0.22, a = u - w / 2, b = u + w / 2, t = 0.09, m = (y0 + y1) / 2;
    q4(Wp, fr, a, a + t, y0, y1, dep); q4(Wp, fr, b - t, b, y0, y1, dep); q4(Wp, fr, a, b, y0, y0 + t, dep); q4(Wp, fr, a, b, y1 - t, y1, dep);
    q4(Wp, fr, a, b, m - 0.045, m + 0.045, dep); q4(Wp, fr, u - 0.025, u + 0.025, y0, y1, dep);
    fbox(Ls, fr, u, y0 - 0.16, w + 0.34, 0.16, 0.1);
    fbox(Ls, fr, u, y1, w + 0.5, 0.36, 0.08);
    return h;
  }
  // wooden double door in the lower part of an arched opening, with a transom and an iron fanlight above
  function archDoor(fr, h, doorTop, D = 0.3) {
    const dep = D - 0.05, a = h.u - h.w / 2, b = h.u + h.w / 2, r = h.w / 2;
    q4(Wd, fr, a, b, h.y0, doorTop, dep);
    q4(Wdd, fr, h.u - 0.04, h.u + 0.04, h.y0, doorTop, dep - 0.02);
    for (const s of [-1, 1]) for (const [y0, y1] of [[h.y0 + 0.3, h.y0 + 1.1], [h.y0 + 1.4, doorTop - 0.3]]) {
      const c = h.u + s * r / 2, hw = r / 2 - 0.22;                       // sunk panels
      q4(Wdd, fr, c - hw, c + hw, y0, y1, dep - 0.015);
    }
    q4(Wd, fr, a, b, doorTop, doorTop + 0.2, dep - 0.03);
    // fanlight: iron frame, radial bars and an inner ring
    const yf = doorTop + 0.2, fr0 = Math.max(0.3, r * 0.35);
    for (const y of [yf, h.y1 - 0.03]) q4(Fe, fr, a, b, y, y + 0.06, dep - 0.02);
    for (let i = 1; i < 6; i++) { const th = i / 6 * Math.PI; bar(Fe, fr, [h.u + Math.cos(th) * fr0, h.y1 + Math.sin(th) * fr0], [h.u + Math.cos(th) * r, h.y1 + Math.sin(th) * r], 0.05, dep - 0.02); }
    ringFlat(Fe, fr, h.u, h.y1, fr0 - 0.05, fr0 + 0.02, 0, 6, 0, Math.PI, dep - 0.02);
    if (h.y1 > yf + 0.1) for (const s of [-1, 1]) bar(Fe, fr, [h.u + s * r * 0.5, yf], [h.u + s * r * 0.5, h.y1], 0.05, dep - 0.02);
  }
  // rusticated limestone arch: alternating long/short blocks up to the springing, impost blocks, stepped wedge-shaped
  // voussoirs; the joints between them are sunk stone
  function rustArch(fr, u, y0, ys, r, o = {}) {
    const nC = o.courses || 4, ch = (ys - y0) / nC, pr = o.proud || 0.13;
    for (let i = 0; i < nC; i++) {
      const bw = i % 2 ? 0.8 : 1.2;
      for (const s of [-1, 1]) fbox(Ls, fr, u + s * (r + bw / 2), y0 + i * ch + 0.03, bw, ch - 0.06, pr);
    }
    for (const s of [-1, 1]) { fbox(Lj, fr, u + s * (r + 0.4), y0, 0.8, ys - y0, pr * 0.6); fbox(Ls, fr, u + s * (r + 0.62), ys - 0.26, 1.24, 0.26, pr + 0.05); }
    const nV = o.vous || 9, half = Math.PI / nV / 2, at = (q, a) => [u + Math.cos(a) * q, ys + Math.sin(a) * q];
    ringFlat(Lj, fr, u, ys, r, r + 0.85, pr * 0.6, 8, 0, Math.PI);
    for (let i = 0; i < nV; i++) {
      const th = (2 * i + 1) * half, key = i === (nV - 1) / 2, R = r + (key ? 1.5 : i % 2 ? 0.85 : 1.2), a = half - 0.03 / r, b = half - 0.03 / R;
      slab(Ls, fr, [at(r, th - a), at(R, th - b), at(R, th + b), at(r, th + a)], 0, pr + (key ? 0.08 : 0));
    }
  }
  // stone-ringed oculus with four key blocks and a glazing cross
  function oculus(fr, holes, u, y, r) {
    holes.push({ circle: true, u, y, r, D: 0.22 });
    ringFlat(Ls, fr, u, y, r, r + 0.36, 0.1, 12);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, cu = u + Math.cos(a) * (r + 0.24), cy = y + Math.sin(a) * (r + 0.24);
      fbox(Ls, fr, cu, cy - (k % 2 ? 0.25 : 0.17), k % 2 ? 0.34 : 0.5, k % 2 ? 0.5 : 0.34, 0.16);
    }
    ringFlat(Wp, fr, u, y, r - 0.08, r, 0, 12, 0, Math.PI * 2, 0.18);
    bar(Wp, fr, [u - r, y], [u + r, y], 0.06, 0.18); bar(Wp, fr, [u, y - r], [u, y + r], 0.06, 0.18);
  }
  // small gabled stone niche at the foot of the wall (dark arched opening)
  function niche(fr, holes, u) {
    holes.push({ u, w: 0.78, y0: 0.3, y1: 1.05, arch: true, seg: 6, G: Fe, D: 0.3 });
    for (const s of [-1, 1]) fbox(Ls, fr, u + s * 0.58, -0.2, 0.32, 1.72, 0.14);
    fbox(Ls, fr, u, 1.5, 1.62, 0.16, 0.18);
    const arc = []; for (let i = 6; i >= 0; i--) arc.push([u + Math.cos(i / 6 * Math.PI) * 0.39, 1.05 + Math.sin(i / 6 * Math.PI) * 0.39]);
    slab(Ls, fr, [[u + 0.43, 1.05], [u + 0.43, 1.52], [u - 0.43, 1.52], [u - 0.43, 1.05], ...arc], 0, 0.1);   // the arch, filled out to the posts and the lintel
    fbox(Ls, fr, u, 0.18, 0.84, 0.12, 0.1);
    flat(Ls, fr, [[u - 0.86, 1.66], [u + 0.86, 1.66], [u, 2.3]], -0.12);
    for (const s of [-1, 1]) beam(Ls, fr.P(u + s * 0.95, 1.6, -0.12), fr.P(u - s * 0.04, 2.38, -0.12), 0.14, 0.26, fr.n);
  }
  // iron wall lantern on a bracket
  function lantern(fr, u, y) {
    fbox(Fe, fr, u, y + 0.62, 0.07, 0.07, 0.5);
    fbox(Lg, fr, u, y, 0.32, 0.5, 0.66, -0.34); kit.lamp(...fr.P(u, y + 0.25, -0.52), 0.34);
    fbox(Fe, fr, u, y + 0.5, 0.44, 0.14, 0.72, -0.28);
  }
  // stone band along a whole face (extends `ext` past both ends to wrap corners)
  const band = (M, fr, y0, y1, proud, ext = 0, zIn = 0.4) => fbox(M, fr, fr.L / 2, y0, fr.L + 2 * ext, y1 - y0, proud, zIn);
  // limestone band along a face, broken at openings ([u0, u1] gaps); baseRun = the base course
  function runBand(fr, y0, y1, proud, gaps = [], ext = 0) {
    let u = -ext;
    for (const [a, b] of [...gaps, [fr.L + ext, fr.L + ext]]) { if (a > u + 0.05) fbox(Ls, fr, (u + a) / 2, y0, a - u, y1 - y0, proud, 0.4); u = b; }
  }
  const baseRun = (fr, gaps = [], ext = 0) => runBand(fr, -0.3, 0.55, 0.07, gaps, ext);

  // ---------------------------------------------------------------- plan (local metres)
  const XE = 72.45, XI = 53.65, XG = 64.5; // outer end walls, inner face of the corner pavilions, lunette glazing plane
  const ZE = 43.6, ZH = 40.0, ZP = 28.55;  // end-block half width, long walls, corner pavilion inner edge
  const NBAY = 16, BAY = 2 * XG / NBAY;    // arch (truss) spacing along the hall
  // vault profile: an elliptical arch from the long-wall eaves (|z| = 40, y = 8.5) to the crown at 32.5 m
  const EAVE = 8.5, CROWN = 32.5, VA = 42, TH0 = Math.acos(ZH / VA), NS = 36;
  const VB = (CROWN - EAVE) / (1 - Math.sin(TH0)), VYC = CROWN - VB;
  const HW = 5.8, XA = XG + 4.5, XS = XA + 0.3;   // hood face width, hood face plane, rim plane / end of the skin
  const TH = []; for (let i = 0; i <= NS; i++) TH.push(TH0 + (Math.PI - 2 * TH0) * i / NS);
  const RP = (x, th, d = 0) => [x, VYC + (VB + d) * Math.sin(th), (VA + d) * Math.cos(th)];
  const nAt = (th) => { const nz = Math.cos(th) / VA, ny = Math.sin(th) / VB, l = Math.hypot(nz, ny); return [0, ny / l, nz / l]; };
  const N0 = nAt(TH0), IN0 = [0, -N0[1], -N0[2]];

  // ---------------------------------------------------------------- the vault
  strip(Mt, TH.map(t => RP(-XS, t)), TH.map(t => RP(XS, t)), N0);
  // raised ribs over the arches (triangular section) with end caps at the eaves
  for (let k = 1; k < NBAY; k++) {
    const x = -XG + k * BAY, hw = 0.3, hr = 0.2;
    const L = TH.map(t => RP(x - hw, t)), R = TH.map(t => RP(x + hw, t)), C = TH.map(t => RP(x, t, hr));
    strip(Rb, L, C, [-hr, hw * N0[1], hw * N0[2]]);
    strip(Rb, C, R, [hr, hw * N0[1], hw * N0[2]]);
    const t0 = TH[0], t1 = TH[NS];
    tri(Rb, RP(x - hw, t0), RP(x, t0, hr), RP(x + hw, t0), [0, -VB * Math.cos(t0), VA * Math.sin(t0)]);
    tri(Rb, RP(x - hw, t1), RP(x, t1, hr), RP(x + hw, t1), [0, -VB * Math.cos(t0), -VA * Math.sin(t0)]);
  }
  // standing seams: two per bay and two on each hood
  const seamX = [];
  for (let k = 0; k < NBAY; k++) for (let j = 1; j <= 2; j++) seamX.push(-XG + (k + j / 3) * BAY);
  for (const s of [-1, 1]) seamX.push(s * (XG + 1.6), s * (XG + 3.2));
  for (const x of seamX) strip(Sm, TH.map(t => RP(x - 0.07, t, 0.045)), TH.map(t => RP(x + 0.07, t, 0.045)), N0);
  // eave gutters along the long walls
  for (const sz of [-1, 1]) bx(Gt, -XI, XI, EAVE - 0.02, EAVE + 0.24, sz > 0 ? ZH - 0.1 : -ZH - 0.38, sz > 0 ? ZH + 0.38 : -ZH + 0.1);

  // ---------------------------------------------------------------- hoods and lunettes at both ends
  const IA = VA - HW, IB = VB - HW;
  const yTop = (u) => VYC + IB * Math.sqrt(Math.max(0, 1 - (u / IA) ** 2));
  const uMax = (y) => IA * Math.sqrt(Math.max(0, 1 - ((y - VYC) / IB) ** 2));
  const YB = 9.3, YS = 14.8;               // spandrel bottom (below the end-block roof), glazing sill
  for (const sx of [-1, 1]) {
    const ring = (M, x, d0, d1) => { for (let i = 0; i < NS; i++) quad(M, RP(x, TH[i], d0), RP(x, TH[i + 1], d0), RP(x, TH[i + 1], d1), RP(x, TH[i], d1), [sx, 0, 0]); };
    const run = (M, x0, x1, d, hint) => strip(M, TH.map(t => RP(x0, t, d)), TH.map(t => RP(x1, t, d)), hint);
    ring(Ed, sx * XS, 0, -0.16); ring(Wp, sx * XS, -0.16, -0.6);         // metal edge and white rim
    run(Sf, sx * XS, sx * XA, -0.6, IN0);                                // underside of the rim
    ring(Wp, sx * XA, -0.6, -(HW - 0.45));                               // the broad white arch face
    ring(Wp, sx * (XA + 0.14), -(HW - 0.45), -HW);                       // moulding at its inner edge
    run(Wp, sx * XA, sx * (XA + 0.14), -(HW - 0.45), N0);
    run(Sf, sx * (XA + 0.14), sx * (XG - 0.3), -HW, IN0);                // soffit back to the glazing

    const fr = frame(sx * XG, 0, sx, 0);                                 // u = -sx z, P(u, y, dep)
    const uS = uMax(YS), uB = uMax(YB);
    // spandrel wall under the glazing
    const sp = [[-uB, YB], [uB, YB]];
    for (let i = 1; i <= 4; i++) { const y = YB + (YS - YB) * i / 4; sp.push([uMax(y), y]); }
    for (let i = 4; i >= 1; i--) { const y = YB + (YS - YB) * i / 4; sp.push([-uMax(y), y]); }
    flat(Wp, fr, sp, 0);
    // glazing
    const thS = Math.asin((YS - VYC) / IB), gl = [[-uS, YS], [uS, YS]];
    for (let i = 0; i <= 36; i++) { const th = thS + (Math.PI - 2 * thS) * i / 36; gl.push([IA * Math.cos(th), VYC + IB * Math.sin(th)]); }
    flat(Gx, fr, gl, 0.25);
    fbox(Wp, fr, 0, YS - 0.32, 2 * uS + 0.3, 0.4, 0.42);                // sill band
    // piers between the thirteen bays (they run down through the spandrel)
    const NB = 13, bw = 2 * uS / NB, PW = 0.78;
    for (let k = 0; k <= NB; k++) {
      const u = -uS + k * bw, yT = yTop(Math.max(0, Math.abs(u) - PW / 2)) + 0.1;
      fbox(Wp, fr, u, YB, PW, yT - YB, 0.5, 0.3);
    }
    // mullions (three lights per bay), muntins, transoms
    const vline = (u, w, dep, M = Wp) => { const yT = yTop(Math.abs(u) + w); if (yT > YS + 0.2) q4(M, fr, u - w / 2, u + w / 2, YS, yT, dep); };
    for (let k = 0; k < NB; k++) {
      const c = -uS + (k + 0.5) * bw, hb = bw / 2 - PW / 2;
      for (const f of [-1 / 3, 1 / 3]) vline(c + f * hb, 0.16, 0.12);
      for (const f of [-2 / 3, 0, 2 / 3]) vline(c + f * hb, 0.06, 0.16);
    }
    for (let j = 1; j <= 9; j++) {
      const y = YS + j * 1.34, w = j % 3 === 0 ? 0.16 : 0.06, um = uMax(y + w);
      if (um > 0.5) q4(Wp, fr, -um, um, y - w / 2, y + w / 2, j % 3 === 0 ? 0.12 : 0.16);
    }
    // a few louvred and blanked panes, as in the photos
    const cells = sx < 0 ? [[2, 1, 1], [4, 1, 0], [5, 0, 1], [7, 1, 0], [8, 0, 1], [9, 1, 2], [10, 0, 0], [3, 2, 2]] : [[1, 1, 0], [3, 0, 1], [6, 1, 0], [7, 0, 2], [9, 1, 1], [11, 0, 0], [5, 2, 1]];
    for (const [k, tier, kind] of cells) {
      const c = -uS + (k + 0.5) * bw, hb = bw / 2 - PW / 2, u0 = c - hb / 3, u1 = c + hb / 3;
      const y0 = YS + tier * 4.02 + 0.12, y1 = y0 + 2.5;
      if (y1 > yTop(Math.max(Math.abs(u0), Math.abs(u1))) - 0.2) continue;
      if (kind === 2) { q4(Wp, fr, u0, u1, y0, y1, 0.2); continue; }
      q4(Lv, fr, u0, u1, y0, y1, 0.2);
      for (let s = 1; s < 7; s++) q4(Lvd, fr, u0, u1, y0 + s * (y1 - y0) / 7 - 0.03, y0 + s * (y1 - y0) / 7 + 0.03, 0.19);
    }
  }

  // ---------------------------------------------------------------- end blocks: centre stretch
  for (const sx of [-1, 1]) {
    const fr = face([sx * XE, -ZP], [sx * XE, ZP], sx, 0), holes = [];
    const nb = 11, bw = fr.L / nb;
    for (let k = 0; k < nb; k++) {
      const u = (k + 0.5) * bw;
      if (k === 0 || k === nb - 1) rectWin(fr, holes, u, 2.3, 5.2, 1.7);
      else if (k === 5) {                                   // centre door under a fanlight
        const h = { u, w: 2.3, y0: -0.05, y1: 5.55, arch: true, seg: 8, D: 0.32 }; holes.push(h); archDoor(fr, h, 2.9, 0.32);
        for (const s of [-1, 1]) fbox(Ls, fr, u + s * 1.32, -0.1, 0.34, 5.65, 0.1);
        ringFlat(Ls, fr, u, 5.55, 1.15, 1.5, 0.1, 8, 0, Math.PI);
        fbox(Ls, fr, u, 5.55 + 1.15 - 0.14, 0.5, 0.75, 0.18);
        fbox(Ls, fr, u, -0.3, 3.4, 0.42, 0.6);           // step
      } else archWin(fr, holes, u, 1.9, 5.55, 2.3);
      if (k > 0 && k < nb) fbox(Ls, fr, k * bw, 5.37, 0.8, 0.34, 0.1);   // impost blocks between the arches
    }
    wall(fr, 0, fr.L, -0.3, 9.0, holes);
    baseRun(fr, [[5 * bw + bw / 2 - 1.5, 5 * bw + bw / 2 + 1.5]]);
    band(Ls, fr, 7.2, 7.45, 0.08);
    band(Ls, fr, 8.3, 8.55, 0.08);
    band(Ls, fr, 8.95, 9.12, 0.28);
    band(Ls, fr, 9.12, 9.42, 0.6);
    band(Ls, fr, 9.42, 9.6, 0.45);
    // flat roof behind
    const x0 = sx * (XE - 0.5), x1 = sx * XG;
    quad(Fl, [x0, 9.56, -ZP], [x1, 9.56, -ZP], [x1, 9.56, ZP], [x0, 9.56, ZP], [0, 1, 0]);
  }

  // ---------------------------------------------------------------- end blocks: corner pavilions
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const xo = sx * XE, xi = sx * XI, zo = sz * ZE, zi = sz * ZP;
    // side face (towards Armory Avenue / Gregory Drive)
    { const fr = face([xi, zo], [xo, zo], 0, sz), holes = [], U = (x) => fr.u(x, zo);
      rectWin(fr, holes, U(sx * (XI + 2.3)), 2.2, 4.9, 1.3);
      const ue = U(sx * (XI + 6.9));
      { const u = ue, h = { u, w: 3.1, y0: -0.05, y1: 4.0, arch: true, seg: 8, D: 0.45 };
        holes.push(h); archDoor(fr, h, 3.3, 0.45); rustArch(fr, u, -0.05, 4.0, 1.55);
        fbox(Ls, fr, u, -0.3, 4.4, 0.42, 0.7); }
      const uw = U(sx * (XI + 12.6));
      archWin(fr, holes, uw, 2.0, 5.5, 2.3, { surround: true });
      { const u = U(sx * (XE - 2.5)), oval = [];            // oval cartouche with a shield
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; oval.push([u + Math.cos(a) * 0.62, 6.2 + Math.sin(a) * 0.86]); }
        slab(Ls, fr, oval, 0, 0.16);
        slab(Ls, fr, [[u - 0.36, 6.62], [u + 0.36, 6.62], [u + 0.36, 6.0], [u, 5.6], [u - 0.36, 6.0]], 0.16, 0.27);
        fbox(Ls, fr, u, 6.98, 0.3, 0.3, 0.22); }
      wall(fr, 0, fr.L, -0.3, 8.7, holes);
      baseRun(fr, [[ue - 2.6, ue + 2.6]], 0.07);
      runBand(fr, 5.25, 5.5, 0.08, [[ue - 2.95, ue + 2.95], [uw - 1.5, uw + 1.5]].sort((a, b) => a[0] - b[0]), 0.08);
    }
    // end face (towards Fourth Street / Harding Band Building)
    { const fr = face([xo, zi], [xo, zo], sx, 0), holes = [], U = (z) => fr.u(xo, z);
      const us = [sz * (ZP + 3.9), sz * (ZE - 3.9)].map(U).sort((a, b) => a - b);
      for (const u of us) archWin(fr, holes, u, 2.0, 5.5, 2.3, { surround: true });
      wall(fr, 0, fr.L, -0.3, 8.7, holes);
      baseRun(fr, [], 0.07);
      runBand(fr, 5.25, 5.5, 0.08, us.map(u => [u - 1.5, u + 1.5]), 0.08);
    }
    // short return facing along the long side
    { const fr = face([xi, sz * ZH], [xi, zo], -sx, 0);
      wall(fr, 0, fr.L, -0.3, 8.7, []);
      baseRun(fr, [], 0.07);
      runBand(fr, 5.25, 5.5, 0.08, [], 0.08); }
    // cornice, attic and coping over the whole pavilion
    const X0 = Math.min(xi, xo), X1 = Math.max(xi, xo), Z0 = Math.min(zi, zo), Z1 = Math.max(zi, zo);
    const lay = (M, y0, y1, p) => bx(M, X0 - p, X1 + p, y0, y1, Z0 - p, Z1 + p);
    lay(Ls, 8.6, 8.9, 0.08);
    lay(Ls, 8.9, 9.45, 0.03);
    lay(Ls, 9.45, 9.65, 0.3);
    lay(Ls, 9.65, 10.0, 0.7);
    lay(Ls, 10.0, 10.2, 0.55);
    lay(Ls, 10.2, 10.5, -0.35);
    lay(Bk, 10.5, 11.85, -0.4);
    lay(Ls, 11.85, 12.3, -0.25);
    quad(Fl, [X0 + 0.6, 12.33, Z0 + 0.6], [X1 - 0.6, 12.33, Z0 + 0.6], [X1 - 0.6, 12.33, Z1 - 0.6], [X0 + 0.6, 12.33, Z1 - 0.6], [0, 1, 0]);
  }

  // ---------------------------------------------------------------- long sides
  for (const sz of [-1, 1]) {
    const fr = face([-XI, sz * ZH], [XI, sz * ZH], 0, sz), holes = [], U = (x) => fr.u(x, sz * ZH);
    for (let k = 0; k < NBAY; k++) for (const f of [0.25, 0.75]) {     // two windows to each arch bay
      const x = -XG + (k + f) * BAY;
      if (Math.abs(x) < 13.2 || Math.abs(x) > XI - 1.6) continue;
      archWin(fr, holes, U(x), 1.7, 4.6, 2.0, { rich: false, seg: 6 });
    }
    wall(fr, 0, fr.L, -0.3, 7.9, holes);
    baseRun(fr);
    band(Ls, fr, 6.0, 6.22, 0.08);
    band(Ls, fr, 7.25, 7.45, 0.08);
    band(Ls, fr, 7.8, 7.98, 0.25);
    band(Ls, fr, 7.98, 8.3, 0.55);
    band(Ls, fr, 8.3, EAVE, 0.4);

    // ---- centre entrance pavilion (three rusticated arches, oculi, lanterns, niches; attic with crest)
    const ZF = sz * (ZH + 0.9);
    const cf = face([-11.7, ZF], [11.7, ZF], 0, sz), ch = [], CU = (x) => cf.u(x, ZF);
    for (const x of [-8.6, 0, 8.6]) {
      const u = CU(x), h = { u, w: 3.5, y0: -0.05, y1: 3.7, arch: true, seg: 8, D: 0.5 };
      ch.push(h); archDoor(cf, h, 3.2, 0.5); rustArch(cf, u, -0.05, 3.7, 1.75);
      fbox(Ls, cf, u, -0.3, 4.6, 0.45, 0.8);
    }
    for (const x of [-4.3, 4.3]) {
      const u = CU(x);
      oculus(cf, ch, u, 5.3, 0.6);
      niche(cf, ch, u);
      lantern(cf, u, 2.95);
      fbox(Ls, cf, u, 3.5, 3.3, 0.26, 0.09);                   // impost band across the brick panel
    }
    wall(cf, 0, cf.L, -0.3, 7.0, ch);
    for (const s of [-1, 1]) {                                // returns
      const rf = face([s * 11.7, sz * ZH], [s * 11.7, ZF], s, 0);
      wall(rf, 0, rf.L, -0.3, 7.0, []);
    }
    const Z0 = Math.min(sz * (ZH - 0.4), ZF), Z1 = Math.max(sz * (ZH - 0.4), ZF);
    const lay = (M, y0, y1, p, x = 11.7) => bx(M, -x - p, x + p, y0, y1, sz < 0 ? Z0 - p : Z0, sz > 0 ? Z1 + p : Z1);
    lay(Ls, 6.72, 7.1, 0.1);
    lay(Ls, 7.1, 7.85, 0.04);
    lay(Ls, 7.85, 8.22, 0.55);
    lay(Ls, 8.22, EAVE, 0.4);
    fbox(Ls, cf, CU(0), 7.18, 1.3, 0.56, 0.14);              // datestone (blank: not legible in the photos)
    // attic
    const AT = 13.2, AZ0 = sz < 0 ? -(ZH + 0.6) : ZH - 3.2, AZ1 = sz < 0 ? -(ZH - 3.2) : ZH + 0.6, AF = sz * (ZH + 0.6);
    bx(Bk, -6.1, 6.1, EAVE, AT, AZ0, AZ1);
    bx(Ls, -6.45, 6.45, AT, AT + 0.32, AZ0 - (sz < 0 ? 0.35 : 0), AZ1 + (sz > 0 ? 0.35 : 0));
    bx(Ls, -6.25, 6.25, AT + 0.32, AT + 0.62, AZ0 - (sz < 0 ? 0.15 : 0), AZ1 + (sz > 0 ? 0.15 : 0));
    quad(Fl, [-5.9, AT + 0.64, AZ0 + 0.3], [5.9, AT + 0.64, AZ0 + 0.3], [5.9, AT + 0.64, AZ1 - 0.3], [-5.9, AT + 0.64, AZ1 - 0.3], [0, 1, 0]);
    // quoins wrapping the attic corners
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
      const y0 = EAVE + 0.05 + i * 0.47, w = i % 2 ? 0.62 : 1.0, xo = s * 6.18, xi = s * (6.1 - w);
      bx(Ls, Math.min(xo, xi), Math.max(xo, xi), y0, y0 + 0.41, sz < 0 ? AF - 0.08 : AF - 0.7, sz < 0 ? AF + 0.7 : AF + 0.08);
    }
    const af = face([-6.1, AF], [6.1, AF], 0, sz), AU = (x) => af.u(x, AF);
    for (const x of [-3.9, 3.9]) {                            // slit windows
      fbox(Ls, af, AU(x), 10.6, 0.66, 1.72, 0.05);
      q4(Gw, af, AU(x) - 0.17, AU(x) + 0.17, 10.73, 12.2, -0.06);
      q4(Wp, af, AU(x) - 0.02, AU(x) + 0.02, 10.73, 12.2, -0.07);
    }
    // carved crest panel on a corbel
    { const u = AU(0);
      fbox(Ls, af, u, EAVE, 1.9, 0.5, 0.3);
      fbox(Ls, af, u, 9.0, 2.4, 3.1, 0.2);
      slab(Ls, af, [[u - 0.8, 11.75], [u + 0.8, 11.75], [u + 0.8, 10.4], [u + 0.4, 9.75], [u, 9.55], [u - 0.4, 9.75], [u - 0.8, 10.4]], 0.2, 0.34);
      slab(Ls, af, [[u - 0.36, 11.35], [u + 0.36, 11.35], [u + 0.36, 10.5], [u, 10.1], [u - 0.36, 10.5]], 0.34, 0.43);
      for (const s of [-1, 1]) {
        const g1 = kit.cyl(0.22, 0.22, 2.6, 0, 0, 0, 6); g1.translate(u + s * 1.22, 9.1, 0.24); g1.applyMatrix4(af.m); Ls.g.push(g1);
        const g2 = kit.cyl(0.28, 0.28, 0.44, 0, 0, 0, 6); g2.rotateX(Math.PI / 2); g2.translate(u + s * 1.22, 11.85, 0.24); g2.applyMatrix4(af.m); Ls.g.push(g2);
      }
      const cap = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; cap.push([u + Math.cos(a) * 1.25, 12.1 + Math.sin(a) * 0.6]); }
      slab(Ls, af, cap, 0, 0.26);
      fbox(Ls, af, u, 12.02, 2.7, 0.12, 0.3); }

    colBox(-12.5, 12.5, sz < 0 ? -(ZH + 1.8) : ZH, sz < 0 ? -ZH : ZH + 1.8, 8);
  }

  // ---------------------------------------------------------------- collision on the footprint
  const fp = kit.footprint('w138183432');
  if (fp) kit.collidePoly(fp.outer, 31);
  else colBox(-XE, XE, -ZE, ZE, 31);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#5a3230', kind: 0, top: '#603632', y0: 1, y1: 12 });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const roof = kit.material({ color: '#ffffff', kind: 5, vertexColors: true, rough: 0.55, metal: 0.25 });
  const fin = (M, hex) => {
    const out = M.g.slice();
    if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); out.push(g); }
    for (const g of out) { if (!g.attributes.normal) g.computeVertexNormals(); if (hex) kit.tint(g, hex); }
    return out;
  };
  const all = (map) => [...map].flatMap(([hex, M]) => fin(M, hex));
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(all(TR), trim), kit.merge(all(GL), glass), kit.merge(all(RF), roof));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
