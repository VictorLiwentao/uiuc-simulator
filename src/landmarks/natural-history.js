// Natural History Building (Nathan Clifford Ricker, 1892; south addition 1909 in a matching style), at Green Street
// and Mathews Avenue. High Victorian Gothic in bright orange-red brick on a rough-faced limestone base, with
// limestone sill courses, lintels and arch hoods, brick pilaster strips and a dark corbelled cornice.
// Two tall storeys: rectangular ground-floor windows (paired under the gables) and round-arched windows above,
// singly or in triples; small basement windows in the base. The roof is the signature: very steep grey-purple
// slate, a hipped ring round the light court with taller hipped pavilions (the Mathews Avenue pavilion and the
// corners), tall cross gables with brick tympana and big arched windows under thick slate verges, hipped dormers
// with paired or triple windows, and tall brick chimneys with stone caps. The Mathews Avenue entrance bay has a
// limestone ground storey with a deep round-arched portal, and a limestone parapet gable with copings, corner
// pinnacles, the carved crest and the words NATURAL HISTORY. The court is roofed over with a glass ridge.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'Natural History Building', osm: ['w137475347'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  const mk = () => ({ g: [], t: [] });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk(), St = mk(), Jn = mk();   // (St, Jn: the portal's dressed stones and their joints) brick, limestone + white frames, glass, slate + dark cornice

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const box = (M, w, h, d, x, y, z) => M.g.push(kit.box(w, h, d, x, y, z));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ext = (M, ring, y0, y1, off = 0) => M.g.push(kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
  }
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // P(u, y, dep): dep > 0 is behind the face (inside), dep < 0 in front.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { px, pz, nx, nz, m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  const shift = (fr, fo) => frame(fr.px + fr.nx * fo, fr.pz + fr.nz * fo, fr.nx, fr.nz);
  function fbox(M, fr, u, y0, w, h, zOut, zIn = 0) {
    const g = new THREE.BoxGeometry(w, h, zOut + zIn); g.translate(u, y0 + h / 2, (zOut - zIn) / 2); g.applyMatrix4(fr.m); M.g.push(g);
  }
  const ARC = 6;
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, p = [[a, h.y0], [b, h.y0]];
    const n = h.arc || ARC; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  function flat(M, fr, pts, dep) {
    const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g);
  }
  const fq = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // a wall face (any outline) with openings; each opening gets reveals and glass at depth D
  function wallPoly(fr, outline, holes, M = Bk, D = 0.25) {
    const sh = shapeOf(outline);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); M.g.push(g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, dd = h.D || D;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(M, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      flat(Gl, fr, p, dd);
    }
  }
  const wall = (fr, u0, u1, y0, y1, holes, M, D) => wallPoly(fr, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], holes, M, D);
  // white sash frame: stiles, rails, meeting rail (or arch transom) and a centre mullion
  function sash(fr, h, D = 0.25) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, t = 0.075, y0 = h.y0, top = h.y1;
    fq(Tr, fr, a, a + t, y0, top, dep); fq(Tr, fr, b - t, b, y0, top, dep); fq(Tr, fr, a, b, y0, y0 + t, dep);
    if (h.arch) fq(Tr, fr, a, b, top - 0.045, top + 0.045, dep);
    else { fq(Tr, fr, a, b, top - t, top, dep); const m = y0 + (top - y0) * 0.55; fq(Tr, fr, a, b, m - 0.04, m + 0.04, dep); }
    fq(Tr, fr, h.u - 0.035, h.u + 0.035, y0, h.arch ? top + h.w / 2 - 0.03 : top, dep);
  }
  // flat half-annulus in front of a wall (arch hood / archivolt), with its outer edge; 'ear' adds the short
  // horizontal label stops at the springline that the window hoods have
  function archRing(fr, u, ys, r0, r1, proud, edge = true, M = Tr, ear = 0) {
    const pts = [], eh = 0.14;
    for (let i = 0; i <= ARC; i++) { const t = i / ARC * Math.PI; pts.push([u + Math.cos(t) * r1, ys + Math.sin(t) * r1]); }
    if (ear) pts.push([u - r1 - ear, ys], [u - r1 - ear, ys - eh], [u - r0, ys - eh]);
    for (let i = ARC; i >= 0; i--) { const t = i / ARC * Math.PI; pts.push([u + Math.cos(t) * r0, ys + Math.sin(t) * r0]); }
    if (ear) pts.push([u + r0, ys - eh], [u + r1 + ear, ys - eh], [u + r1 + ear, ys]);
    flat(M, fr, pts, -proud);
    if (edge) for (let i = 0; i < ARC; i++) {
      const t0 = i / ARC * Math.PI, t1 = (i + 1) / ARC * Math.PI;
      const a = [u + Math.cos(t0) * r1, ys + Math.sin(t0) * r1], b = [u + Math.cos(t1) * r1, ys + Math.sin(t1) * r1];
      quad(M, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], -proud), fr.P(a[0], a[1], -proud), [fr.d[0] * (a[0] - u), a[1] - ys, fr.d[2] * (a[0] - u)]);
    }
  }
  function rectWin(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1 }; holes.push(h); sash(fr, h);
    fbox(Tr, fr, u, y0 - 0.12, w + 0.24, 0.12, 0.1);
    if (o.lintel !== false) fbox(Tr, fr, u, y1, w + 0.36, 0.36, 0.07);
    return h;
  }
  function archWin(fr, holes, u, y0, ys, w, o = {}) {
    const h = { u, w, y0, y1: ys, arch: true }; holes.push(h); sash(fr, h);
    archRing(fr, u, ys, w / 2, w / 2 + (o.hood || 0.2), 0.06, o.edge !== false, Tr, o.ear ?? 0.12);
    if (o.sill) fbox(Tr, fr, u, y0 - 0.12, w + 0.3, 0.12, 0.1);
    return h;
  }
  const lathePyr = (M, x, y, z, w, h, ry = 0) => { const g = new THREE.ConeGeometry(w * Math.SQRT1_2, h, 4, 1, false, Math.PI / 4 + ry); g.translate(x, y + h / 2, z); M.g.push(g); };

  // ---------------------------------------------------------------- levels and pitches
  const E = 14.6;                         // eave: top of the cornice
  const BT = 1.8;                         // top of the rough limestone base
  const W1 = [2.25, 5.75], W2 = [7.22, 10.9];   // ground-floor window y0..y1; upper window y0..springline
  const MZ = [12.0, 12.9];                // small top-storey windows (entrance bay)
  const WTOP = E - 0.5;                   // walls run up behind the cornice
  const rad = (d) => d * Math.PI / 180;
  const tM = Math.tan(rad(56)), tP = Math.tan(rad(63)), tG = Math.tan(rad(64)), tC = Math.tan(rad(55));

  // ---------------------------------------------------------------- plan (OSM outline squared up, local = world metres)
  const RING = [[79.05, -278.1], [86.4, -278.1], [86.4, -277.55], [112.5, -277.55], [112.5, -278.85], [121.6, -278.85],
    [121.6, -195.0], [79.45, -195.0], [79.45, -222.4], [77.25, -222.4], [77.25, -249.6], [79.45, -249.6],
    [79.45, -259.4], [77.35, -259.4], [77.35, -267.7], [79.05, -267.7]];
  // same outline without the entrance bay (its ground storey is all limestone and handled separately)
  const RING_NOBAY = RING.slice(0, 13).concat([[79.45, -267.7], [79.05, -267.7]]);

  // roof volumes, so that cross gables, dormers and chimneys can be buried exactly in the slopes behind them
  const MAIN = { x0: 78.55, x1: 122.3, z0: -278.5, z1: -194.3 };            // main ring eave rectangle
  const HR = E + 7.4, RUN = 7.4 / tM;                                      // ring ridge (flat deck) height and run
  const IN = { x0: 79.25 + 10.5, x1: 121.6 - 10.5, z0: -277.8 + 10.5, z1: -195.0 - 10.5 };   // deck inner edge
  const CY = E + 0.3, CR = (HR - CY) / tM;
  const CT = { x0: IN.x0 + CR, x1: IN.x1 - CR, z0: IN.z0 + CR, z1: IN.z1 - CR };              // court
  const PAV = [
    { x0: 76.55, x1: 87.13, z0: -250.3, z1: -221.7 },    // Mathews Avenue pavilion
    { x0: 111.8, x1: 122.3, z0: -279.55, z1: -266.0 },   // north-east corner (Green Street)
    { x0: 78.55, x1: 89.13, z0: -208.0, z1: -194.3 },    // south-west corner
    { x0: 111.7, x1: 122.3, z0: -208.0, z1: -194.3 },    // south-east corner
    { x0: 78.35, x1: 87.1, z0: -278.8, z1: -267.0, t: Math.tan(rad(66)) },   // Green St / Mathews corner: tall and steep
  ];
  const PY = E - 0.04;
  function roofH(x, z) {
    let h = -1e9;
    if (x >= MAIN.x0 && x <= MAIN.x1 && z >= MAIN.z0 && z <= MAIN.z1) {
      const dO = Math.min(x - MAIN.x0, MAIN.x1 - x, z - MAIN.z0, MAIN.z1 - z);
      const dc = Math.max(0, CT.x0 - x, x - CT.x1, CT.z0 - z, z - CT.z1);
      h = Math.min(E + tM * dO, HR, CY + tM * dc);
    }
    for (const p of PAV) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1)
      h = Math.max(h, PY + (p.t || tP) * Math.min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z));
    return h;
  }
  // first depth (along a face's inward normal) where every probe point is under the roof, plus a margin
  function bury(probe, from = 0, margin = 0.35) {
    let d = from;
    for (; d < from + 20; d += 0.1) if (probe(d).every(p => p[1] < roofH(p[0], p[2]) - 0.04)) break;
    return d + margin;
  }

  // ---------------------------------------------------------------- base, bands and cornice
  ext(Tr, RING_NOBAY, 0, BT, 0.1);                       // rough-faced limestone base
  ext(Tr, RING_NOBAY, BT - 0.05, BT + 0.15, 0.18);       // water table
  ext(Tr, RING, 6.95, 7.17, 0.08);                       // sill course under the upper windows
  ext(Tr, RING, 13.2, 13.4, 0.06);                       // limestone band in the frieze
  ext(Bk, RING, 13.55, 13.8, 0.1);                       // corbelled brick under the cornice
  ext(Bk, RING, 13.8, 14.1, 0.2);
  // (cornice tops sit a few cm above the eave line of the slopes so no sky shows between them)
  ext(Rf, rr(MAIN.x0, MAIN.x1, MAIN.z0, MAIN.z1), E - 0.5, E + 0.03);      // dark box cornice (main)
  ext(Rf, rr(PAV[0].x0, 79.95, PAV[0].z0, PAV[0].z1), E - 0.5, E);       // pavilion cornices
  ext(Rf, rr(PAV[1].x0, PAV[1].x1, PAV[1].z0, -277.1), E - 0.5, E);
  ext(Rf, rr(PAV[4].x0, PAV[4].x1, PAV[4].z0, PAV[4].z1), E - 0.5, E);

  // ---------------------------------------------------------------- facades
  const faces = [];
  for (let i = 0; i < RING.length; i++) {
    const a = RING[i], b = RING[(i + 1) % RING.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]];
    const pd = RING[(i - 1 + RING.length) % RING.length], nx = RING[(i + 2) % RING.length];
    const dPrev = [a[0] - pd[0], a[1] - pd[1]], dNext = [nx[0] - b[0], nx[1] - b[1]];
    faces.push({ fr: frame(b[0], b[1], n[0], n[1]), L, outerB: d[0] * dNext[1] - d[1] * dNext[0] > 0, outerA: dPrev[0] * d[1] - dPrev[1] * d[0] > 0 });
  }
  const basement = (fr, u, w = 0.85) => {               // two lights in a white frame
    const a = u - w / 2, b = u + w / 2, t = 0.06, d = -0.15;
    flat(Gl, fr, [[a, 0.62], [b, 0.62], [b, 1.36], [a, 1.36]], -0.135);
    fq(Tr, fr, a, a + t, 0.62, 1.36, d); fq(Tr, fr, b - t, b, 0.62, 1.36, d); fq(Tr, fr, a + t, b - t, 0.62, 0.62 + t, d); fq(Tr, fr, a + t, b - t, 1.36 - t, 1.36, d); fq(Tr, fr, u - 0.025, u + 0.025, 0.62 + t, 1.36 - t, d);
  };
  function bay(fr, holes, t, u) {
    if (t === 's') { rectWin(fr, holes, u, ...W1, 1.1); archWin(fr, holes, u, ...W2, 1.1); basement(fr, u); }
    else if (t === 'p') for (const k of [-1, 1]) { rectWin(fr, holes, u + k * 0.78, ...W1, 1.05); archWin(fr, holes, u + k * 0.78, ...W2, 1.05); basement(fr, u + k * 0.78, 0.8); }
    else if (t === 't') {
      for (const k of [-1, 1]) { rectWin(fr, holes, u + k * 0.9, ...W1, 1.1); basement(fr, u + k * 0.9); }
      for (const k of [-1, 0, 1]) archWin(fr, holes, u + k * 1.45, ...W2, 1.0);
    }
  }
  const PIER_W = 0.62, PIER_P = 0.12;
  const pier = (fr, u0, u1, M = Bk) => fbox(M, fr, (u0 + u1) / 2, BT + 0.15, u1 - u0, 13.55 - BT - 0.15, PIER_P);
  function endPiers(f) {
    if (f.L < 2.5) return;
    if (f.outerB) pier(f.fr, -PIER_P, PIER_W);
    if (f.outerA) pier(f.fr, f.L - PIER_W, f.L + PIER_P);
  }

  // cross gable: brick tympanum on the cornice with a big arched window, slate roof and thick slate verges,
  // its ridge running back until it dies into the roof behind
  function gable(fr, u, hw, eo, ww) {
    const f2 = shift(fr, eo - 0.08), yb = E - 0.07, ypk = yb + hw * tG, holes = [];
    const y0 = yb + (hw > 2.6 ? 0.75 : 0.6), ys = y0 + (hw > 2.6 ? 2.25 : 1.45);
    archWin(f2, holes, u, y0, ys, ww, { hood: 0.22, sill: true });
    wallPoly(f2, [[u - hw, yb], [u + hw, yb], [u, ypk]], holes);
    const eu = hw + 0.05, ry = ypk + 0.1;
    const Lb = bury(dd => [f2.P(u, ry, dd), f2.P(u - eu / 2, yb + 0.1 + eu / 2 * tG, dd), f2.P(u + eu / 2, yb + 0.1 + eu / 2 * tG, dd), f2.P(u - eu, yb, dd), f2.P(u + eu, yb, dd)], 0.2);
    for (const k of [-1, 1]) {
      quad(Rf, f2.P(u + k * eu, yb, -0.4), f2.P(u + k * eu, yb, Lb), f2.P(u, ry, Lb), f2.P(u, ry, -0.4), [fr.d[0] * k, 1, fr.d[2] * k]);
      beam(Rf, f2.P(u + k * (hw + 0.06), yb - 0.05, -0.2), f2.P(u, ypk + 0.08, -0.2), 0.34, 0.42, fr.n);
    }
    // little finial at the peak
    const pk = f2.P(u, ypk + 0.12, -0.2);
    Rf.g.push(kit.cyl(0.02, 0.09, 0.9, pk[0], pk[1], pk[2], 5));
  }
  // hipped dormer: cream front with a row of windows, slate cheeks and a slate hip roof
  function dormer(fr, u, eo, n) {
    const w = n === 3 ? 3.0 : 2.1, hd = n === 3 ? 2.15 : 1.9, dF = -eo + 0.8;
    const c = fr.P(u, 0, dF), y0 = roofH(c[0], c[2]), y1 = y0 + hd, ov = 0.18, hw = w / 2;
    fq(Tr, fr, u - hw, u + hw, y0 - 0.4, y1, dF);
    const pw = (w - 0.17 * (n + 1)) / n;
    for (let i = 0; i < n; i++) {
      const a = u - hw + 0.17 + i * (pw + 0.17);
      fq(Gl, fr, a, a + pw, y0 + 0.22, y1 - 0.22, dF - 0.03);
      fq(Tr, fr, a + pw / 2 - 0.03, a + pw / 2 + 0.03, y0 + 0.22, y1 - 0.22, dF - 0.05);
    }
    for (const k of [-1, 1]) {
      const uu = u + k * hw, dB = bury(dd => [fr.P(uu, y1, dd)], dF, 0.25);
      tri(Rf, fr.P(uu, y0 - 0.4, dF), fr.P(uu, y1, dF), fr.P(uu, y1, dB), [fr.d[0] * k, 0, fr.d[2] * k]);
    }
    const tD = 1.15, rise = (hw + ov) * tD, f0 = dF - ov, fr0 = f0 + hw + ov, yr = y1 + rise;
    const dR = bury(dd => [fr.P(u, yr, dd), fr.P(u - hw - ov, y1, dd), fr.P(u + hw + ov, y1, dd)], fr0, 0.3);
    tri(Rf, fr.P(u - hw - ov, y1, f0), fr.P(u + hw + ov, y1, f0), fr.P(u, yr, fr0), [fr.n[0], 1, fr.n[2]]);
    for (const k of [-1, 1]) quad(Rf, fr.P(u + k * (hw + ov), y1, f0), fr.P(u + k * (hw + ov), y1, dR), fr.P(u, yr, dR), fr.P(u, yr, fr0), [fr.d[0] * k, 1, fr.d[2] * k]);
    const g = new THREE.BoxGeometry(w + 2 * ov, 0.14, dR - f0); g.translate(u, y1 - 0.07, -(f0 + dR) / 2); g.applyMatrix4(fr.m); Rf.g.push(g);
  }
  function chimney(x, z, top, w = 1.05, d = 0.8) {
    const yb = Math.min(roofH(x - w / 2, z - d / 2), roofH(x + w / 2, z - d / 2), roofH(x - w / 2, z + d / 2), roofH(x + w / 2, z + d / 2)) - 0.3;
    box(Bk, w, top - yb, d, x, yb, z);
    box(Bk, w + 0.16, 0.3, d + 0.16, x, top - 0.75, z);
    box(Tr, w + 0.26, 0.2, d + 0.26, x, top, z);
    box(Bk, w - 0.3, 0.35, d - 0.3, x, top + 0.2, z);
  }

  // compositions by ring edge: bays [type, u], interior pilasters, gables [u, hw, window w], dormers [u, lights]
  const COMP = {
    0: { bays: [['p', 3.675]], gables: [[3.675, 2.8, 1.45]] },                                     // NW block, Green St
    2: { bays: [['s', 1.9], ['s', 4.9], ['s', 7.9], ['t', 13.05], ['s', 18.2], ['s', 21.2], ['s', 24.2]],
      piers: [10.6, 15.5], gables: [[13.05, 3.0, 1.6]], dormers: [[4.9, 2], [21.2, 2]] },          // Green St centre
    4: { bays: [['s', 1.65], ['t', 4.55], ['s', 7.45]], gables: [[4.55, 3.15, 1.85]] },              // NE corner, Green St
    5: { bays: [['s', 1.6], ['t', 5.6], ['s', 9.6], ...Array.from({ length: 19 }, (_, k) => ['s', 13.9 + k * 3.1]), ['s', 73.6], ['t', 77.6], ['s', 82.2]],
      piers: [11.7, 27.85, 40.25, 43.35, 55.75, 72.0], gables: [[5.6, 3.15, 1.85], [41.8, 2.0, 1.1], [77.6, 3.15, 1.85]],
      dormers: [[23.2, 2], [32.5, 3], [51.1, 3], [60.4, 2]] },                                     // east side
    6: { bays: [['t', 4.45], ['s', 8.3], ...Array.from({ length: 7 }, (_, k) => ['s', 12.1 + k * 2.99]), ['s', 33.85], ['t', 37.7]],
      piers: [10.3, 19.575, 22.565, 31.85], gables: [[4.45, 3.15, 1.85], [21.07, 2.0, 1.1], [37.7, 3.15, 1.85]], dormers: [[15.09, 2], [27.05, 2]] }, // south
    7: { bays: [['s', 1.9], ['s', 4.9], ['s', 7.9], ['s', 10.9], ['s', 16.4], ['t', 21.6], ['s', 25.4]],
      piers: [13.4], gables: [[21.6, 3.2, 1.9]], dormers: [[6.4, 2]] },                             // Mathews, south wing
    9: { bays: [['t', 3.8], ['s', 8.875], ['s', 12.025], ['s', 15.175], ['s', 18.325], ['t', 23.4]],
      piers: [7.3, 19.9], gables: [[3.8, 3.3, 1.95], [23.4, 3.3, 1.95]], dormers: [[13.6, 3]] },     // Mathews pavilion
    11: { bays: [['s', 1.9], ['s', 4.9], ['s', 7.9]], dormers: [[4.9, 2]] },                          // beside the entrance bay
    15: { bays: [['s', 1.6], ['t', 5.2], ['s', 8.8]], gables: [[5.2, 3.3, 1.95]] },                  // NW block, Mathews
  };
  // eave offset (wall face to roof eave line) per edge
  const EAVE = { 0: 0.7, 2: 0.95, 4: 0.7, 5: 0.7, 6: 0.7, 7: 0.9, 9: 0.7, 11: 0.9, 15: 0.7 };
  const BAY = new Set([12, 13, 14]);
  faces.forEach((f, i) => {
    if (BAY.has(i)) return;
    const c = COMP[i] || {}, holes = [];
    for (const [t, u] of c.bays || []) bay(f.fr, holes, t, u);
    wall(f.fr, 0, f.L, BT - 0.05, WTOP, holes);
    endPiers(f);
    for (const u of c.piers || []) pier(f.fr, u - PIER_W / 2, u + PIER_W / 2);
    for (const [u, hw, ww] of c.gables || []) gable(f.fr, u, hw, EAVE[i], ww);
    for (const [u, n] of c.dormers || []) dormer(f.fr, u, EAVE[i], n);
  });

  // ---------------------------------------------------------------- the entrance bay (Mathews Avenue)
  {
    const S = faces[13], fr = S.fr, L = S.L, uc = L / 2, LS = 6.95;   // limestone ground storey up to the sill course
    const holesL = [], holesU = [];
    // deep round-arched portal
    const door = { u: uc, w: 2.4, y0: 0.45, y1: 3.9, arch: true, arc: 24, D: 0.65 }; holesL.push(door);
    fq(Tr, fr, uc - 1.2, uc + 1.2, 3.84, 3.98, 0.62);                       // transom bar
    drawDoor({ w: 2.4, h: 3.39, y0: 0.45, leaf: 2.3 }, uc, 0.63, (role, u0, u1, y0, y1, d0, d1) => { if (role !== 'glass') fbox(role === 'pull' ? Rf : Tr, fr, (u0 + u1) / 2, y0, u1 - u0, y1 - y0, -d0, d1); });   // the doors, on the opening's glass
    // the portal's dressed stones, each cut to its place, over a bed whose edges show as the joints between them (the
    // wall's block pattern runs level: on an arch and its jambs its joints met the stones' edges in steps)
    const J = 0.007, seg = (r0, r1, t0, t1, n) => [...Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * i / n; return [uc + Math.cos(t) * r1, 3.9 + Math.sin(t) * r1]; }), ...Array.from({ length: n + 1 }, (_, i) => { const t = t1 + (t0 - t1) * i / n; return [uc + Math.cos(t) * r0, 3.9 + Math.sin(t) * r0]; })];
    const block = (M, pts, out) => { const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: out, bevelEnabled: false }); g.applyMatrix4(fr.m); M.g.push(g); };
    block(Jn, seg(1.21, 1.7, 0, Math.PI, 24), 0.145);
    for (let k = 0; k < 11; k++) if (k !== 5) block(St, seg(1.2, 1.62, Math.PI * k / 11 + J, Math.PI * (k + 1) / 11 - J, 2), 0.165);   // voussoirs
    block(St, seg(1.62, 1.82, 0, Math.PI, 24), 0.24);                        // hood moulding
    { const a = 0.155, b = 0.2; block(St, [[uc - a, 5.02], [uc + a, 5.02], [uc + b, 5.86], [uc - b, 5.86]], 0.3); }   // keystone
    for (const k of [-1, 1]) {
      fbox(Jn, fr, uc + k * 1.42, 0.45, 0.42, 3.17, 0.145);                  // jambs, five stones each
      for (let q = 0; q < 5; q++) fbox(St, fr, uc + k * 1.42, 0.45 + q * 0.634 + 0.006, 0.46, 0.622, 0.165);
      fbox(St, fr, uc + k * 1.44, 3.62, 0.66, 0.28, 0.22);                   // impost blocks
      rectWin(fr, holesL, uc + k * 2.6, ...W1, 0.85);
    }
    wall(fr, 0, L, 0.45, LS, holesL, Tr);
    for (const k of [-1, 0, 1]) archWin(fr, holesU, uc + k * 1.45, ...W2, 1.0);
    for (const k of [-1, 0, 1]) rectWin(fr, holesU, uc + k * 1.2, ...MZ, 0.8, { lintel: false });
    wall(fr, 0, L, LS, WTOP, holesU);
    // returns
    for (const i of [12, 14]) { const f = faces[i]; wall(f.fr, 0, f.L, 0.45, LS, [], Tr); wall(f.fr, 0, f.L, LS, WTOP, []); fbox(Tr, f.fr, f.L / 2, 0, f.L, 0.45, 0.1); }
    fbox(Tr, fr, uc, 0, L + 0.2, 0.45, 0.1);                                 // plinth
    // steps
    for (let k = 1; k <= 3; k++) fbox(Tr, fr, uc, 0, 3.6, 0.15 * k, 0.36 * (4 - k));
    { const p = fr.P(uc, 0, -0.54); kit.collideBox(p[0], p[2], 1.08, 3.6, 0, 0.45); }
    // limestone corner piers with pinnacles
    const top = E + 1.75;
    for (const u of [0.275, L - 0.275]) {
      fbox(Tr, fr, u, 0, 0.55, top, 0.17, 0.45);
      const p = fr.P(u, 0, 0.14); lathePyr(Tr, p[0], top, p[2], 0.62, 0.9);
      fbox(Tr, fr, u, top - 0.18, 0.66, 0.18, 0.2, 0.5);
    }
    // limestone cornice round the bay, then the lettered band and the parapet gable
    fbox(Tr, fr, uc, E - 0.55, L + 0.6, 0.4, 0.3);
    for (const i of [12, 14]) { const f = faces[i]; fbox(Tr, f.fr, f.L / 2 + (i === 12 ? 0.15 : -0.15), E - 0.55, f.L + 0.3, 0.4, 0.3); }
    const pf = shift(fr, 0.03), yb = E + 0.9, hw = 3.6, ypk = yb + hw * tC;
    wallPoly(pf, [[0, E - 0.15], [L, E - 0.15], [L, yb], [uc + hw, yb], [uc, ypk], [uc - hw, yb], [0, yb]], [], Tr);
    fbox(Tr, pf, uc, yb, L - 1.1, 0.12, 0.1);                                // moulding under the gable
    wall(faces[12].fr, 0, faces[12].L + 0.2, E - 0.15, yb, [], Tr); wall(faces[14].fr, -0.6, faces[14].L, E - 0.15, yb, [], Tr);
    for (const k of [-1, 1]) {                                               // copings and the roof behind
      beam(Tr, pf.P(uc + k * (hw + 0.12), yb - 0.08, 0.15), pf.P(uc, ypk + 0.12, 0.15), 0.32, 0.56, fr.n);
      const eu = hw, Lb = bury(dd => [pf.P(uc, ypk, dd), pf.P(uc + k * eu, yb, dd)], 0.5);
      quad(Rf, pf.P(uc + k * eu, yb, 0.05), pf.P(uc + k * eu, yb, Lb), pf.P(uc, ypk, Lb), pf.P(uc, ypk, 0.05), [fr.d[0] * k, 1, fr.d[2] * k]);
      const us = k < 0 ? [0, uc - hw] : [uc + hw, L];
      quad(Rf, pf.P(us[0], yb, 0.05), pf.P(us[1], yb, 0.05), pf.P(us[1], yb, 2.6), pf.P(us[0], yb, 2.6), [0, 1, 0]);
    }
    { const p = pf.P(uc, ypk + 0.1, 0.12); box(Tr, 0.42, 0.55, 0.42, p[0], p[1], p[2]); lathePyr(Tr, p[0], p[1] + 0.55, p[2], 0.5, 0.75); }
    // the carved crest: shield, helm boss and two big acanthus volutes
    const crestY = yb + 1.55, CS = 1.3;
    const exS = (pts, depth, proud) => {
      const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth, bevelEnabled: false, curveSegments: 4 });
      g.translate(0, 0, proud); g.applyMatrix4(pf.m); Tr.g.push(g);
    };
    const cs = ([a, b]) => [uc + a * CS, crestY + b * CS];
    exS([[-0.58, 0.62], [0.58, 0.62], [0.58, -0.05], [0.4, -0.45], [0, -0.72], [-0.4, -0.45], [-0.58, -0.05]].map(cs), 0.14, 0.02);
    exS([[-0.42, 0.3], [0.42, 0.3], [0.42, 0.42], [-0.42, 0.42]].map(cs), 0.06, 0.16);
    exS([[-0.06, 0.55], [0.06, 0.55], [0.06, -0.55], [-0.06, -0.55]].map(cs), 0.06, 0.16);
    exS([[-0.7, 0.62], [0.7, 0.62], [0.7, 0.76], [-0.7, 0.76]].map(cs), 0.2, 0.0);
    { const p = []; for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; p.push(cs([Math.cos(t) * 0.3, 1.02 + Math.sin(t) * 0.24])); } exS(p, 0.18, 0.0); }
    for (const s of [-1, 1]) {
      const path = [];
      for (let i = 0; i <= 5; i++) { const t = i / 5; const a = [0.5, -0.32], c = [0.95, -0.72], b = [1.4, -0.56]; path.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]]); }
      for (let i = 1; i <= 16; i++) { const t = i / 16, th = -Math.PI / 2 + t * Math.PI * 1.7, r = 0.5 - 0.36 * t; path.push([1.4 + Math.cos(th) * r, -0.06 + Math.sin(th) * r]); }
      const left = [], right = [];
      for (let i = 0; i < path.length; i++) {
        const p0 = path[Math.max(0, i - 1)], p1 = path[Math.min(path.length - 1, i + 1)];
        let tx = p1[0] - p0[0], ty = p1[1] - p0[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        const hwid = 0.18 - 0.11 * i / (path.length - 1);
        left.push([path[i][0] - ty * hwid, path[i][1] + tx * hwid]); right.push([path[i][0] + ty * hwid, path[i][1] - tx * hwid]);
      }
      exS(left.concat(right.reverse()).map(([a, b]) => cs([s * a, b])), 0.15, 0.0);
    }
    // NATURAL HISTORY, cut into the band (dark strokes)
    const FONT = {
      N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.4, 0.78, 0.4]],
      T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]], L: [[0, 1, 0, 0], [0, 0, 1, 0]], I: [[0.5, 0, 0.5, 1]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
      U: [[0, 1, 0, 0.22], [0, 0.22, 0.25, 0], [0.25, 0, 0.75, 0], [0.75, 0, 1, 0.22], [1, 0.22, 1, 1]],
      R: [[0, 0, 0, 1], [0, 1, 0.72, 1], [0.72, 1, 1, 0.85], [1, 0.85, 1, 0.65], [1, 0.65, 0.72, 0.5], [0.72, 0.5, 0, 0.5], [0.45, 0.5, 1, 0]],
      S: [[1, 0.85, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.82], [0, 0.82, 0, 0.66], [0, 0.66, 0.2, 0.5], [0.2, 0.5, 0.8, 0.5], [0.8, 0.5, 1, 0.34], [1, 0.34, 1, 0.18], [1, 0.18, 0.8, 0], [0.8, 0, 0.2, 0], [0.2, 0, 0, 0.15]],
      O: [[0.25, 0, 0.75, 0], [0.75, 0, 1, 0.25], [1, 0.25, 1, 0.75], [1, 0.75, 0.75, 1], [0.75, 1, 0.25, 1], [0.25, 1, 0, 0.75], [0, 0.75, 0, 0.25], [0, 0.25, 0.25, 0]],
      Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]],
    };
    const text = 'NATURAL HISTORY', adv = 0.465, gw = 0.31, gh = 0.48, sw = 0.055, ty0 = E + 0.13;
    const u0 = uc - (text.length * adv - (adv - gw)) / 2;
    [...text].forEach((ch, i) => {
      for (const [x0, y0, x1, y1] of FONT[ch] || []) {
        const a = [u0 + i * adv + x0 * gw, ty0 + y0 * gh], b = [u0 + i * adv + x1 * gw, ty0 + y1 * gh];
        let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
        const ex = sw / 2, nxx = -ty * sw / 2, nyy = tx * sw / 2;
        const A = [a[0] - tx * ex, a[1] - ty * ex], B = [b[0] + tx * ex, b[1] + ty * ex];
        quad(Rf, pf.P(A[0] + nxx, A[1] + nyy, -0.03), pf.P(B[0] + nxx, B[1] + nyy, -0.03), pf.P(B[0] - nxx, B[1] - nyy, -0.03), pf.P(A[0] - nxx, A[1] - nyy, -0.03), fr.n);
      }
    });
  }

  // ---------------------------------------------------------------- main hipped slate ring round the light court
  {
    const O = rr(MAIN.x0, MAIN.x1, MAIN.z0, MAIN.z1), R = rr(MAIN.x0 + RUN, MAIN.x1 - RUN, MAIN.z0 + RUN, MAIN.z1 - RUN);
    const I = rr(IN.x0, IN.x1, IN.z0, IN.z1), C = rr(CT.x0, CT.x1, CT.z0, CT.z1);
    const cx = (MAIN.x0 + MAIN.x1) / 2, cz = (MAIN.z0 + MAIN.z1) / 2;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, out = [(O[i][0] + O[j][0]) / 2 - cx, 0, (O[i][1] + O[j][1]) / 2 - cz];
      const s = Math.hypot(out[0], out[2]); out[0] /= s; out[2] /= s;
      quad(Rf, [O[i][0], E, O[i][1]], [O[j][0], E, O[j][1]], [R[j][0], HR, R[j][1]], [R[i][0], HR, R[i][1]], [out[0], 1, out[2]]);
      quad(Rf, [R[i][0], HR, R[i][1]], [R[j][0], HR, R[j][1]], [I[j][0], HR, I[j][1]], [I[i][0], HR, I[i][1]], [0, 1, 0]);
      quad(Rf, [I[i][0], HR, I[i][1]], [I[j][0], HR, I[j][1]], [C[j][0], CY, C[j][1]], [C[i][0], CY, C[i][1]], [-out[0], 1, -out[2]]);
    }
    quad(Rf, [C[0][0], CY, C[0][1]], [C[1][0], CY, C[1][1]], [C[2][0], CY, C[2][1]], [C[3][0], CY, C[3][1]], [0, 1, 0]);
    // glass ridge over the court
    const xm = (CT.x0 + CT.x1) / 2, za = CT.z0 + 2.0, zb = CT.z1 - 2.0, hw = 2.6, yr = CY + 1.6;
    for (const k of [-1, 1]) quad(Gl, [xm + k * hw, CY + 0.05, za], [xm + k * hw, CY + 0.05, zb], [xm, yr, zb], [xm, yr, za], [k, 1, 0]);
    for (const [z, k] of [[za, -1], [zb, 1]]) tri(Gl, [xm - hw, CY + 0.05, z], [xm + hw, CY + 0.05, z], [xm, yr, z], [0, 0, k]);
  }
  // pavilion hip roofs
  const tP0 = tP;
  for (const p of PAV) {
    const wx = p.x1 - p.x0, wz = p.z1 - p.z0, tP = p.t || tP0;
    if (wx <= wz) {
      const h = wx / 2, xc = (p.x0 + p.x1) / 2, yr = PY + h * tP;
      quad(Rf, [p.x0, PY, p.z0], [p.x0, PY, p.z1], [xc, yr, p.z1 - h], [xc, yr, p.z0 + h], [-1, 1, 0]);
      quad(Rf, [p.x1, PY, p.z0], [p.x1, PY, p.z1], [xc, yr, p.z1 - h], [xc, yr, p.z0 + h], [1, 1, 0]);
      tri(Rf, [p.x0, PY, p.z0], [p.x1, PY, p.z0], [xc, yr, p.z0 + h], [0, 1, -1]);
      tri(Rf, [p.x0, PY, p.z1], [p.x1, PY, p.z1], [xc, yr, p.z1 - h], [0, 1, 1]);
    } else {
      const h = wz / 2, zc = (p.z0 + p.z1) / 2, yr = PY + h * tP;
      quad(Rf, [p.x0, PY, p.z0], [p.x1, PY, p.z0], [p.x1 - h, yr, zc], [p.x0 + h, yr, zc], [0, 1, -1]);
      quad(Rf, [p.x0, PY, p.z1], [p.x1, PY, p.z1], [p.x1 - h, yr, zc], [p.x0 + h, yr, zc], [0, 1, 1]);
      tri(Rf, [p.x0, PY, p.z0], [p.x0, PY, p.z1], [p.x0 + h, yr, zc], [-1, 1, 0]);
      tri(Rf, [p.x1, PY, p.z0], [p.x1, PY, p.z1], [p.x1 - h, yr, zc], [1, 1, 0]);
    }
  }
  // chimneys
  {
    const pr = (p) => PY + (p.t || tP) * (Math.min(p.x1 - p.x0, p.z1 - p.z0) / 2);
    const xc = (p) => (p.x0 + p.x1) / 2;
    chimney(xc(PAV[0]), -242.6, pr(PAV[0]) + 2.4); chimney(xc(PAV[0]), -229.4, pr(PAV[0]) + 2.4);
    chimney(xc(PAV[1]), -270.2, pr(PAV[1]) + 2.3);
    chimney(xc(PAV[2]), -203.4, pr(PAV[2]) + 2.3); chimney(xc(PAV[3]), -203.4, pr(PAV[3]) + 2.3);
    chimney(MAIN.x0 + RUN, -259.0, HR + 2.6, 1.0, 1.0); chimney(MAIN.x0 + RUN, -214.0, HR + 2.6, 1.0, 1.0);
    chimney(97.0, MAIN.z0 + RUN, HR + 2.6, 1.0, 1.0); chimney(MAIN.x1 - RUN, -236.0, HR + 2.6, 1.0, 1.0);
    chimney(xc(PAV[4]), -270.9, pr(PAV[4]) + 2.3, 1.15, 0.85);
  }

  // ---------------------------------------------------------------- collision
  const fp = kit.footprint('w137475347');
  kit.collidePoly(fp && fp.outer ? fp.outer : RING, E);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#a3492f', kind: 0, top: '#aa5036', y0: 2, y1: 22 });
  const trim = kit.material({ color: '#c3b89f', kind: 1, top: '#ddd3bb', y0: 1.2, y1: 2.6 });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#555059', kind: 6, top: '#5f5a64', y0: 14, y1: 26 });
  const fin = (M) => {
    if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); g.computeVertexNormals(); M.g.push(g); }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const dressed = [];   // (the material the facade-kit buildings use for smooth stone)
  for (const [M, c] of [[St, '#d9cfb8'], [Jn, '#8f8673']]) for (const g of fin(M)) dressed.push(kit.tint(g, c) || g);
  const group = new THREE.Group();
  group.add(kit.merge(dressed, kit.material({ color: '#ffffff', kind: 2, rough: 0.8, vertexColors: true })), kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Rf), slate));
  return { object: group };
}
