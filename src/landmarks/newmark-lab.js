// Newmark Civil Engineering Laboratory (named for Nathan M. Newmark) and the M. T. Geoffrey Yeh Student Center that
// fills its north-east corner, on the engineering campus north of Springfield Avenue (MNTL to the west, Siebel to
// the east, DCL to the south). Late-modern red-brown brick with light precast concrete trim. Modelled from a photo of
// the west front, taken on the axis of the lawn walk, and one of the Yeh Center's glass wall:
//  - west front: a tall, windowless brick block (the end of the high-bay structures lab, one big crane hall inside)
//    under a broad light concrete top band in panels, flanked by narrow, lower brick masses with light concrete caps,
//    a mid band, corner piers and a dark slot window each;
//  - under it, along the whole front, a broad light concrete fascia band over a recessed, fully glazed ground storey:
//    tall panes behind slim white fins, alternating with flush brick panels, and a deep entrance recess under a flat
//    projecting concrete canopy; clipped hedges along its foot;
//  - the Yeh Center: a tall, gently convex glass curtain wall with a fine aluminium grid and light spandrel bands, its
//    top sweeping down in a curve from a white pier at the office wing to a narrower brick block; a curved metal
//    atrium roof behind it; brick sides with punched dark-framed windows.
// Not photographed, continued in the same language: the high bay runs east through the block with a clerestory
// ribbon under its top band; the low north (service: roll-up loading doors, aprons, bollards) and south wings carry
// the fascia band and the glazed ground storey round; a taller office wing faces east with punched windows,
// corner piers and an entrance canopy on the axis of its walk; skylight monitors and plant on the flat roofs.
// Local frame: x east, z south; the OSM outline is turned ~0.4 deg, so the group is rotated.
export const meta = { name: 'Newmark Civil Engineering Laboratory', osm: ['w138520010', 'w552131065'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const PHI = 0.007, OX = 56, OZ = -735, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- colours (vertex coloured buckets)
  const BR = { nm: '#6d4237', ye: '#7f4a3b' };                                   // Newmark brick, newer Yeh brick
  const C = { mulch: '#4a3526', white: '#d9d5ca', band: '#dcd8cd', joint: '#aaa69c', soffit: '#c9c4b9', pave: '#b3aea4', membrane: '#7a7c7d', panel: '#ccc8bd', cope: '#c8c3b8' };
  const G = { dark: '#1d262b', yeh: '#4f6c80' };                               // glass: Newmark, the Yeh curtain wall (lighter, bluer)
  const K = { bronze: '#2c2824', alu: '#b2b8bc', span: '#d0d6d9', door: '#8e9193', groove: '#6f7274', hvac: '#9b9e9f', fan: '#3b3d3f', yellow: '#cfa61d', roof: '#80868a', curb: '#86898b' };

  // ---------------------------------------------------------------- buckets and low-level helpers (as lclb.js)
  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  const Bk = mk(true, BR.nm), Tr = mk(true, C.white), Gl = mk(true, G.dark), Mt = mk(true, K.bronze);
  const add = (M, g) => { if (M.vc) kit.tint(g, M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const T = M.t[M.col] || (M.t[M.col] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return add(M, g);
  }
  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in facade space: u0..u1 along, y0..y1 up, depth d0..d1
  function fbx(M, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g);
  }
  const fquad = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  const hquad = (M, fr, u0, u1, y, d0, d1, dir) => quad(M, fr.P(u0, y, d0), fr.P(u1, y, d0), fr.P(u1, y, d1), fr.P(u0, y, d1), [0, dir, 0]);
  // brick wall plane with real openings: brick reveals h.D deep, glass (or a door panel, h.fill) at the back
  function wallAt(fr, u0, u1, y0, y1, holes = [], col = BR.nm, dep = 0) {
    Bk.col = col;
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); add(Bk, g);
    for (const h of holes) {
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], dep + h.D), fr.P(a[0], a[1], dep + h.D), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (h.fill) { Mt.col = h.fill; fquad(Mt, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D); } else fquad(Gl, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D);
    }
    Bk.col = BR.nm;
  }
  // dark bronze frame just in front of the glass, with optional centre mullion and transoms (heights above the sill)
  function frames(fr, h, o = {}) {
    const d = h.D - 0.04, t = 0.07; Mt.col = K.bronze;
    const q = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, d);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0, h.u1, h.y0, h.y0 + t); q(h.u0, h.u1, h.y1 - t, h.y1);
    if (o.mull) { const um = (h.u0 + h.u1) / 2; q(um - 0.04, um + 0.04, h.y0, h.y1); }
    for (const tr of o.tr || []) { const yt = h.y0 + tr; q(h.u0, h.u1, yt - 0.04, yt + 0.04); }
  }
  // light precast sill under a punched window
  const sill = (fr, h) => { Tr.col = C.white; fbx(Tr, fr, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.14, h.y0, -0.08, 0); };
  // ring outset per edge: ds[i] is the outward offset of edge r[i] -> r[i+1] (collinear joins with different offsets step)
  function offsetPE(r, ds) {
    const n = r.length; let A = 0;
    for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
    const s = A > 0 ? 1 : -1, N = [];
    for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); N.push([(b[1] - a[1]) / l * s, -(b[0] - a[0]) / l * s]); }
    const out = [];
    for (let i = 0; i < n; i++) {
      const j = (i - 1 + n) % n, v = r[i], N1 = N[j], N2 = N[i], d1 = ds[j], d2 = ds[i];
      const det = N1[0] * N2[1] - N1[1] * N2[0];
      if (Math.abs(det) < 1e-4) {
        out.push([v[0] + N1[0] * d1, v[1] + N1[1] * d1]);
        if (Math.abs(d1 - d2) > 1e-6) out.push([v[0] + N2[0] * d2, v[1] + N2[1] * d2]);
        continue;
      }
      const c1 = d1 + N1[0] * v[0] + N1[1] * v[1], c2 = d2 + N2[0] * v[0] + N2[1] * v[1];
      out.push([(c1 * N2[1] - c2 * N1[1]) / det, (N1[0] * c2 - N2[0] * c1) / det]);
    }
    return out;
  }
  // a band ring round a plan polygon (ext[i]: edge i is an outside face), and the roof membrane inside it
  function ring(M, r, ext, y0, y1, out, inn, innInt = -0.3) {
    const o = offsetPE(r, ext.map(e => e ? out : 0)), i = offsetPE(r, ext.map(e => e ? inn : innInt));
    add(M, kit.extrude(o, y0, y1, [i]));
    return i;
  }
  function flatPoly(M, r, y) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(r.map(([x, z]) => new V2(x, -z))));
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return add(M, g);
  }

  // ---------------------------------------------------------------- plan and levels (local metres)
  const XW = -48.3, XE = 48.0, ZN = -30.15, ZS = 29.55, ZC = -0.35;     // outline; ZC = axis of the west front
  const XM = 18.1, ZY = -7.7;                                           // high bay east end, Yeh / office wing line
  const GT = 7.0, BT = 8.2, DG = 1.4, SILL = 0.45, RB = 7.95;           // glazed storey top, fascia band top, glass depth, curb, low roof
  const BX0 = XW + 0.7, BZ0 = ZC - 13.5, BZ1 = ZC + 13.5, BH0 = 17.9, BH1 = 20.0;     // high bay, its top band
  const CX0 = XW + 1.2, CZ0 = BZ0 - 2.9, CZ1 = BZ1 + 2.9, CH0 = 15.9, CH1 = 16.65, CM0 = 12.7, CM1 = 13.1;   // flankers
  const EH0 = 15.9, EH1 = 16.7;                                         // office wing cap
  const YH = 13.7, YC = 14.1;                                           // Yeh brick top, coping top
  const P0 = [45.15, ZY], P1 = [50.24, -19.85];                         // ends of the Yeh glass wall (chord)

  // ---------------------------------------------------------------- glazed ground storey (the photographed language)
  // glass bay: tall panes set DG back behind slim white fins, a low brick curb, bronze mullions and a floor transom
  function glassBay(fr, u0, u1, o = {}) {
    const n = Math.max(1, Math.round((u1 - u0) / 1.9)), pw = (u1 - u0) / n, d = DG - 0.05, uc = (u0 + u1) / 2;
    Bk.col = BR.nm;
    if (o.door) { fbx(Bk, fr, u0, uc - 1.05, 0, SILL, DG - 0.2, DG + 0.1); fbx(Bk, fr, uc + 1.05, u1, 0, SILL, DG - 0.2, DG + 0.1); fquad(Gl, fr, u0, u1, 0, GT, DG); }
    else { fbx(Bk, fr, u0, u1, 0, SILL, DG - 0.2, DG + 0.1); fquad(Gl, fr, u0, u1, SILL, GT, DG); }
    Mt.col = K.bronze;
    for (let k = 1; k < n; k++) { const u = u0 + k * pw; if (!(o.door && Math.abs(u - uc) < 0.1)) fquad(Mt, fr, u - 0.05, u + 0.05, SILL, GT, d); }
    fquad(Mt, fr, u0, u1, 3.55, 3.7, d);
    if (o.door) {
      for (const u of [uc - 1.05, uc, uc + 1.05]) fquad(Mt, fr, u - 0.06, u + 0.06, 0, 2.6, d);
      fquad(Mt, fr, uc - 1.05, uc + 1.05, 2.55, 2.65, d);
      for (const u of [uc - 0.18, uc + 0.18]) fquad(Mt, fr, u - 0.02, u + 0.02, 0.9, 1.9, d - 0.05);
    }
    Tr.col = C.white;
    for (let k = 0; k <= n; k++) { const u = u0 + k * pw; if (o.door && Math.abs(u - uc) < 0.1) continue; fbx(Tr, fr, u - 0.13, u + 0.13, 0, GT, -0.12, 0.45); }
    Tr.col = C.pave; hquad(Tr, fr, u0, u1, 0.02, 0, DG, 1);
  }
  // entrance recess DE deep: glazed back wall with doors, a light panel above, a flat concrete canopy projecting CP
  function entrance(fr, u0, u1, DE, CP, yc = 4.5) {
    const w = u1 - u0, n = Math.max(2, Math.round(w / 1.8)), pw = w / n, d = DE - 0.05;
    fquad(Gl, fr, u0, u1, 0, yc, DE);
    Tr.col = C.panel; fquad(Tr, fr, u0, u1, yc, GT, DE);
    Mt.col = K.bronze;
    for (let k = 1; k < n; k++) { const u = u0 + k * pw; fquad(Mt, fr, u - 0.06, u + 0.06, 0, yc, d); }
    fquad(Mt, fr, u0, u1, 2.6, 2.72, d);
    for (let k = 0; k < n; k++) { const u = u0 + (k + 0.5) * pw; fquad(Mt, fr, u - 0.03, u + 0.03, 0, 2.6, d); fquad(Mt, fr, u - 0.35, u + 0.35, 1.0, 1.06, d - 0.04); }
    Tr.col = C.soffit; fbx(Tr, fr, u0, u1, GT, GT + 0.3, DG + 0.05, DE + 0.1);
    Tr.col = C.white; fbx(Tr, fr, u0 - 0.4, u1 + 0.4, yc, yc + 0.85, -CP, DE);
    Tr.col = C.pave; hquad(Tr, fr, u0, u1, 0.02, 0, DE, 1);
  }
  // run of segments along a facade: ['b', w] flush brick panel, ['B', w] brick panel lining a deep recess,
  // ['g', w, opts] glass bay, ['e', w] entrance recess, ['x', w] covered by the perpendicular run's corner panel
  function groundRun(fr, segs, DE = 4.0, CP = 2.4) {
    let u = 0;
    for (const [t, w, o] of segs) {
      const u0 = u, u1 = u + w; u = u1;
      Bk.col = BR.nm;
      if (t === 'b') fbx(Bk, fr, u0, u1, 0, GT, 0, DG + 0.3);
      else if (t === 'B') fbx(Bk, fr, u0, u1, 0, GT, 0, DE + 0.3);
      else if (t === 'g') glassBay(fr, u0, u1, o);
      else if (t === 'e') entrance(fr, u0, u1, DE, CP);
    }
    return u;
  }

  // west front (the photo): u runs south from the north-west corner; entrance centred on the lawn walk (u 29.8)
  const frW = frame(XW, ZN, -1, 0);
  groundRun(frW, [['b', 1.5], ['g', 3.2], ['b', 4.6], ['g', 3.8], ['b', 5.0], ['g', 3.8], ['B', 2.5], ['e', 10.8],
    ['B', 2.5], ['g', 3.8], ['b', 5.0], ['g', 3.8], ['b', 4.6], ['g', 3.1], ['x', 1.7]]);
  // clipped hedges along the west front, either side of the entrance
  for (const [z0, z1] of [[ZN + 1.0, ZC - 6.4], [ZC + 6.4, ZS - 1.0]]) {
    // a mulch strip planted with a row of overlapping dark leafy bushes (kit.shrub, world coordinates)
    Tr.col = C.mulch; bx(Tr, XW - 1.6, XW - 0.1, 0, 0.05, z0 - 0.15, z1 + 0.15);
    const n = Math.max(2, Math.round((z1 - z0) / 0.68));
    for (let i = 0; i <= n; i++) {
      const [wx, wz] = W(XW - 0.9 + Math.sin(i * 2.7) * 0.05, z0 + 0.3 + (z1 - z0 - 0.6) * i / n);
      kit.shrub(wx, 0.04, wz, 0.9 + Math.sin(i * 1.9) * 0.05, 1.05, [0.88, 0.96, 0.86]);
    }
    colBox(XW - 1.45, XW - 0.35, z0, z1, 1.0);
  }
  // south front (faces DCL): eleven glass bays between brick panels, two of them with doors
  const frS = frame(XW, ZS, 0, 1), sSeg = [['b', 2.25]];
  for (let k = 0; k < 11; k++) { sSeg.push(['g', 3.8, { door: k === 5 || k === 10 }]); sSeg.push(['b', k === 10 ? 2.25 : 5.0]); }
  groundRun(frS, sSeg);
  // east front of the office wing: entrance on the axis of its walk
  const frE = frame(XE, ZS, 1, 0);
  groundRun(frE, [['x', 1.7], ['b', 1.9], ['g', 3.8], ['b', 5.0], ['g', 3.8], ['B', 2.5], ['e', 6.0], ['B', 2.5], ['b', 6.85]], 3.0, 2.0);
  Bk.col = BR.nm; bx(Bk, P0[0], XE, 0, GT, ZY, ZY + 3.2);              // north-east corner panel of the office wing

  // north (service) side: brick with tall punched windows, roll-up loading doors, man doors, aprons and bollards
  {
    const fr = frame(23.9, ZN, 0, -1), holes = [], L = 23.9 - (XW + 1.7);
    for (const u of [3, 7.4, 11.8, 26.6, 31.0, 47.0, 51.4, 55.8, 60.2, 64.6]) {
      const h = { u0: u - 0.75, u1: u + 0.75, y0: 1.6, y1: 6.0, D: 0.28 }; holes.push(h); frames(fr, h, { tr: [2.2] }); sill(fr, h);
    }
    for (const u of [17.9, 37.9]) {
      const h = { u0: u - 2.4, u1: u + 2.4, y0: 0, y1: 5.2, D: 0.35, fill: K.door }; holes.push(h);
      Mt.col = K.groove; for (let y = 0.5; y < 5.1; y += 0.5) fquad(Mt, fr, h.u0 + 0.05, h.u1 - 0.05, y - 0.03, y + 0.03, h.D - 0.035);
      Mt.col = K.bronze; for (const s of [-1, 1]) fquad(Mt, fr, u + s * 2.4 - 0.08, u + s * 2.4 + 0.08, 0, 5.2, h.D - 0.04);
      Tr.col = C.white; fbx(Tr, fr, h.u0 - 0.35, h.u1 + 0.35, 5.5, 5.72, -0.9, 0);
      const md = { u0: u + 3.6, u1: u + 4.7, y0: 0, y1: 2.4, D: 0.2, fill: K.door }; holes.push(md); frames(fr, md);
      // concrete apron and yellow bollards
      const [ax0, , az] = fr.P(h.u1 + 0.6, 0, 0), [ax1] = fr.P(h.u0 - 0.6, 0, 0);
      Tr.col = C.pave; bx(Tr, Math.min(ax0, ax1), Math.max(ax0, ax1), -0.1, 0.05, az - 7.0, az);
      Mt.col = K.yellow; for (const s of [-1, 1]) { const [x, , z] = fr.P(u + s * 2.75, 0, -0.6); add(Mt, kit.cyl(0.14, 0.14, 1.1, x, 0, z, 8)); }
    }
    wallAt(fr, 0, L, -0.3, GT, holes);
  }
  // fascia band round the whole Newmark outline (the office wing included) and the low roof inside it
  const NM = [[XE, ZY], [XE, ZS], [XW, ZS], [XW, ZN], [23.9, ZN], [21.36, -22.73], [XM, -22.7], [XM, ZY], [P0[0], ZY]];
  Tr.col = C.band;
  const nmIn = ring(Tr, NM, [1, 1, 1, 1, 0, 0, 0, 0, 1], GT, BT, 0.3, -1.45);
  Tr.col = C.membrane; flatPoly(Tr, nmIn, RB);

  // ---------------------------------------------------------------- high bay: tall blank brick, top band, clerestory
  {
    const frBW = frame(BX0, BZ0, -1, 0), frBS = frame(BX0, BZ1, 0, 1), frBE = frame(XM, BZ1, 1, 0), frBN = frame(XM, BZ0, 0, -1);
    const LB = BZ1 - BZ0, LL = XM - BX0;
    wallAt(frBW, 0, LB, 7.9, BH0);
    wallAt(frBE, 0, LB, 14.0, BH0);
    for (const fr of [frBS, frBN]) {
      const holes = [], nr = Math.floor(LL / 6.0), m = (LL - nr * 6.0) / 2;
      for (let k = 0; k < nr; k++) { const h = { u0: m + k * 6.0 + 0.2, u1: m + k * 6.0 + 5.8, y0: 16.9, y1: 17.7, D: 0.16 }; holes.push(h); }
      wallAt(fr, 0, LL, CH1, BH0, holes);
      Mt.col = K.bronze;
      for (const h of holes) for (let k = 0; k <= 4; k++) { const u = h.u0 + k * (h.u1 - h.u0) / 4; fquad(Mt, fr, Math.max(h.u0, u - 0.05), Math.min(h.u1, u + 0.05), h.y0, h.y1, h.D - 0.04); }
    }
    Tr.col = C.band;
    const bIn = ring(Tr, [[XM, BZ0], [XM, BZ1], [BX0, BZ1], [BX0, BZ0]], [1, 1, 1, 1], BH0, BH1, 0.12, -0.35);
    Tr.col = C.membrane; flatPoly(Tr, bIn, BH1 - 0.25);
    // panel joints in the top band
    Tr.col = C.joint;
    for (const [fr, L] of [[frBW, LB], [frBS, LL], [frBE, LB], [frBN, LL]]) {
      const n = Math.round(L / 2.7);
      for (let k = 1; k < n; k++) { const u = k * L / n; fquad(Tr, fr, u - 0.025, u + 0.025, BH0 + 0.03, BH1 - 0.03, -0.155); }
    }
    // skylight monitors over the crane hall, plant at the east end
    for (const zc of [ZC - 6.5, ZC + 6.0]) skylight(-40, 6, zc, 3.0, 1.1, BH1 - 0.25);
    hvac(12.5, ZC - 6, 4.2, 2.4, 2.2, BH1 - 0.25, 2); hvac(12.5, ZC + 5.5, 4.2, 2.4, 2.2, BH1 - 0.25, 2);
    Mt.col = K.curb; bx(Mt, -45, -43.2, BH1 - 0.25, BH1 + 0.5, ZC - 1.0, ZC + 0.8);     // roof hatch
  }
  function skylight(x0, x1, zc, w, h, yb) {
    Mt.col = K.curb; bx(Mt, x0, x1, yb, yb + 0.4, zc - w / 2, zc + w / 2);
    const y0 = yb + 0.4, y1 = y0 + h;
    for (const s of [-1, 1]) quad(Gl, [x0, y0, zc + s * w / 2], [x1, y0, zc + s * w / 2], [x1, y1, zc], [x0, y1, zc], [0, 1, s]);
    for (const [x, s] of [[x0, -1], [x1, 1]]) tri(Mt, [x, y0, zc - w / 2], [x, y0, zc + w / 2], [x, y1, zc], [s, 0, 0]);
    beam(Mt, [x0, y1, zc], [x1, y1, zc], 0.22, 0.12);
    for (let x = x0 + 2.3; x < x1 - 1; x += 2.3) for (const s of [-1, 1]) beam(Mt, [x, y0, zc + s * w / 2], [x, y1, zc], 0.06, 0.06, [1, 0, 0]);
  }
  function hvac(x, z, w, d, h, yb, fans) {
    Mt.col = K.hvac; bx(Mt, x - w / 2, x + w / 2, yb, yb + h, z - d / 2, z + d / 2);
    Mt.col = K.fan; for (let i = 0; i < fans; i++) add(Mt, kit.cyl(0.62, 0.62, 0.2, x - w / 2 + (i + 0.5) * w / fans, yb + h, z, 12));
  }

  // ---------------------------------------------------------------- flankers: lower brick masses beside the high bay
  for (const side of [-1, 1]) {
    const z0 = side < 0 ? CZ0 : BZ1, z1 = side < 0 ? BZ0 : CZ1, zo = side < 0 ? z0 : z1;     // zo: outer long face
    const frWf = frame(CX0, z0, -1, 0), L = z1 - z0;
    // west end: dark slot window beside the high bay, split by the mid band
    const us = side < 0 ? [L - 1.15, L - 0.3] : [0.3, 1.15], hw = [];
    for (const [y0, y1] of [[8.8, 12.45], [13.35, 15.4]]) { const h = { u0: us[0], u1: us[1], y0, y1, D: 0.3 }; hw.push(h); frames(frWf, h); }
    wallAt(frWf, 0, L, 7.9, CH0, hw);
    // outer long face: pairs of slot windows
    const frL = side < 0 ? frame(XM, zo, 0, -1) : frame(CX0, zo, 0, 1), LL = XM - CX0, hl = [];
    for (let k = 0; k < 11; k++) {
      const u = 3.1 + k * 6.0;
      for (const [y0, y1] of [[8.8, 12.45], [13.35, 15.4]]) { const h = { u0: u - 0.45, u1: u + 0.45, y0, y1, D: 0.25 }; hl.push(h); frames(frL, h); }
    }
    wallAt(frL, 0, LL, 7.9, CH0, hl);
    // east end of the north flanker shows above the Yeh Center
    if (side < 0) wallAt(frame(XM, BZ0, 1, 0), 0, L, 14.0, CH0);
    // light concrete corner pier, mid band and cap
    Tr.col = C.white;
    bx(Tr, CX0 - 0.08, CX0 + 0.5, 7.9, CH0, side < 0 ? zo - 0.08 : zo - 0.5, side < 0 ? zo + 0.5 : zo + 0.08);
    const cr = [[XM, z0], [XM, z1], [CX0, z1], [CX0, z0]];
    Tr.col = C.band; ring(Tr, cr, side < 0 ? [0, 0, 1, 1] : [0, 1, 1, 0], CM0, CM1, 0.06, -0.3);
    // cap: the inner side meets the high bay wall, the outer and west faces overhang
    bx(Tr, CX0 - 0.1, side < 0 ? XM + 0.1 : XM, CH0, CH1, side < 0 ? z0 - 0.1 : z0, side < 0 ? z1 : z1 + 0.1);
    // short return of the high bay's front beside the flanker
    Bk.col = BR.nm; const zb = side < 0 ? BZ0 : BZ1;
    quad(Bk, [BX0, 7.9, zb], [CX0, 7.9, zb], [CX0, CH1, zb], [BX0, CH1, zb], [0, 0, side]);
  }

  // ---------------------------------------------------------------- office wing (east): punched windows over the band
  {
    const rows = [[9.0, 11.2], [12.6, 14.8]];
    const punched = (fr, L, u0s, y0 = BT) => {
      const holes = [];
      for (const u of u0s) for (const [a, b] of rows) { const h = { u0: u - 1.2, u1: u + 1.2, y0: a, y1: b, D: 0.26 }; holes.push(h); frames(fr, h, { mull: true, tr: [1.55] }); sill(fr, h); }
      wallAt(fr, 0, L, y0, EH0, holes);
    };
    const seq = (a, step, n) => Array.from({ length: n }, (_, k) => a + k * step);
    punched(frame(XE, ZS, 1, 0), ZS - ZY, seq(2.6, 3.6, 9));            // the corner by the Yeh glass stays blank brick
    punched(frame(XM, ZS, 0, 1), XE - XM, seq(2.45, 3.6, 8));
    punched(frame(XM, CZ1, -1, 0), ZS - CZ1, [2.9, 6.6, 10.3], 7.9);
    const frN = frame(XE, ZY, 0, -1);
    wallAt(frN, 0, XE - P0[0], BT, EH0); wallAt(frN, XE - P0[0], XE - XM, 14.0, EH0);
    // corner piers and cap
    Tr.col = C.white;
    for (const [x, z, sx, sz] of [[XE, ZS, 1, 1], [XE, ZY, 1, -1], [XM, ZS, -1, 1]]) bx(Tr, sx > 0 ? x - 0.55 : x - 0.08, sx > 0 ? x + 0.08 : x + 0.55, BT, EH0, sz > 0 ? z - 0.55 : z - 0.08, sz > 0 ? z + 0.08 : z + 0.55);
    Tr.col = C.band;
    const eIn = ring(Tr, [[XE, ZY], [XE, ZS], [XM, ZS], [XM, CZ1], [XM, ZY]], [1, 1, 1, 0, 1], EH0, EH1, 0.12, -0.4);
    Tr.col = C.membrane; flatPoly(Tr, eIn, EH1 - 0.25);
    hvac(30, 10, 5.0, 3.0, 2.0, EH1 - 0.25, 3); hvac(38, 22, 3.0, 2.2, 1.6, EH1 - 0.25, 1);
    // white pier where the office wing meets the Yeh glass
    Tr.col = C.white; bx(Tr, P0[0] - 0.4, P0[0] + 0.4, 0, EH1 + 0.15, ZY - 0.4, ZY + 0.4);
  }
  // plant on the low wings
  hvac(-20, ZN + 6, 3.2, 2.0, 1.5, RB, 1); hvac(0, ZN + 7, 3.2, 2.0, 1.5, RB, 1); hvac(-10, ZS - 6.5, 3.2, 2.0, 1.5, RB, 1);

  // ---------------------------------------------------------------- Yeh Student Center
  const YP = [[23.9, ZN], [56.21, ZN], [52.75, -21.53], [50.15, -21.55], P1, P0, [XM, ZY], [XM, CZ0], [XM, -22.7], [21.36, -22.73]];
  const Yext = [1, 1, 1, 1, 0, 0, 0, 1, 1, 1];
  {
    const y = BR.ye, rows = [[1.0, 3.5], [5.6, 8.1], [10.2, 12.6]];
    // north face: three storeys of punched windows, an entrance in the middle under a small canopy
    { const fr = frame(56.21, ZN, 0, -1), L = 56.21 - 23.9, holes = [];
      for (let k = 0; k < 8; k++) {
        const u = 2.6 + k * 3.85;
        rows.forEach(([a, b], r) => { if (r === 0 && (k === 3 || k === 4)) return; const h = { u0: u - 1.0, u1: u + 1.0, y0: a, y1: b, D: 0.24 }; holes.push(h); frames(fr, h, { tr: [1.6] }); sill(fr, h); });
      }
      const dr = { u0: 14.5, u1: 18.2, y0: 0, y1: 3.6, D: 0.3 }; holes.push(dr); frames(fr, dr, { mull: true, tr: [2.55] });
      Mt.col = K.bronze; for (const u of [15.42, 17.27]) fquad(Mt, fr, u - 0.035, u + 0.035, 0, 2.55, 0.26);
      Tr.col = C.white; fbx(Tr, fr, 13.9, 18.8, 3.75, 4.05, -1.8, 0);
      wallAt(fr, 0, L, -0.3, YH, holes, y);
    }
    // the narrower brick block on the right of the photo, and the step where the glass ends
    { const a = [56.21, ZN], b = [52.75, -21.53], L = Math.hypot(a[0] - b[0], a[1] - b[1]), n = [(a[1] - b[1]) / L * -1, (a[0] - b[0]) / L];
      const fr = frame(b[0], b[1], n[0], n[1]), holes = [];
      for (const [a0, b0] of rows.slice(1)) { const h = { u0: L - 2.0, u1: L - 1.1, y0: a0, y1: b0, D: 0.24 }; holes.push(h); frames(fr, h); }
      wallAt(fr, 0, L, -0.3, YH, holes, y); }
    wallAt(frame(50.15, -21.55, 0, 1), 0, 52.75 - 50.15, -0.3, YH, [], y);
    wallAt(frame(P1[0], P1[1], 1, 0), 0, 21.55 - 19.85, -0.3, YH, [], y);
    // faces above the low north wing
    { const fr = frame(XM, -22.7, -1, 0), L = CZ0 + 22.7, h = { u0: L / 2 - 1.0, u1: L / 2 + 1.0, y0: 10.2, y1: 12.6, D: 0.24 };
      frames(fr, h, { tr: [1.6] }); sill(fr, h); wallAt(fr, 0, L, 7.9, YH, [h], y); }
    wallAt(frame(21.36, -22.73, 0, -1), 0, 21.36 - XM, 7.9, YH, [], y);
    { const a = [21.36, -22.73], b = [23.9, ZN], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (a[0] - b[0]) / L, dz = (a[1] - b[1]) / L;
      const fr = frame(b[0], b[1], -dz, dx), holes = [];
      for (const u of [2.1, 5.6]) { const h = { u0: u - 0.9, u1: u + 0.9, y0: 10.2, y1: 12.6, D: 0.24 }; holes.push(h); frames(fr, h, { tr: [1.6] }); sill(fr, h); }
      wallAt(fr, 0, L, 7.9, YH, holes, y); }
    // light coping and roof
    Tr.col = C.cope;
    const yIn = ring(Tr, YP, Yext, YH, YC, 0.08, -0.3, -0.3);
    Tr.col = C.membrane; flatPoly(Tr, yIn, YH + 0.15);
    hvac(30, -20, 3.4, 2.2, 1.4, YH + 0.15, 2);
  }

  // ---------------------------------------------------------------- the convex glass curtain wall and atrium roof
  const glassPts = [];
  {
    const ch = [P1[0] - P0[0], P1[1] - P0[1]], LC = Math.hypot(ch[0], ch[1]);
    const dch = [ch[0] / LC, ch[1] / LC], nrm = [-dch[1], dch[0]];
    const SG = 1.4, RR = (LC * LC / 4 + SG * SG) / (2 * SG), AL = Math.asin(LC / 2 / RR);
    const cen = [(P0[0] + P1[0]) / 2 - nrm[0] * (RR - SG), (P0[1] + P1[1]) / 2 - nrm[1] * (RR - SG)];
    const NB = 9, YT0 = 16.0, YT1 = 14.4, A = [], NA = [], TP = [];
    for (let i = 0; i <= NB; i++) {
      const t = i / NB, th = -AL + 2 * AL * t, c = Math.cos(th), s = Math.sin(th);
      const r = [c * nrm[0] + s * dch[0], c * nrm[1] + s * dch[1]];
      A.push([cen[0] + RR * r[0], cen[1] + RR * r[1]]); NA.push(r); TP.push(YT1 + (YT0 - YT1) * Math.cos(Math.PI / 2 * t));
    }
    glassPts.push(...A);
    const SPAN = [[4.25, 4.9], [8.85, 9.5]], TRS = [0.06, 3.0, 4.25, 4.9, 6.9, 8.85, 9.5, 11.55, 13.5];
    for (let i = 0; i < NB; i++) {
      const a = A[i], b = A[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const fr = frame(a[0], a[1], -e[1], e[0]);
      Gl.col = G.yeh; quad(Gl, fr.P(0, 0), fr.P(len, 0), fr.P(len, TP[i + 1]), fr.P(0, TP[i]), fr.n); Gl.col = G.dark;
      Mt.col = K.span; for (const [y0, y1] of SPAN) fquad(Mt, fr, 0, len, y0, y1, -0.03);
      Mt.col = K.alu; for (const h of TRS) beam(Mt, fr.P(0, h, -0.07), fr.P(len, h, -0.07), 0.14, 0.09);
      beam(Mt, [a[0] + NA[i][0] * 0.05, TP[i] + 0.12, a[1] + NA[i][1] * 0.05], [b[0] + NA[i + 1][0] * 0.05, TP[i + 1] + 0.12, b[1] + NA[i + 1][1] * 0.05], 0.3, 0.34);
      if (i === 1) { Mt.col = K.bronze; fquad(Mt, fr, len / 2 - 0.04, len / 2 + 0.04, 0, 2.4, -0.04); fquad(Mt, fr, 0.05, len - 0.05, 2.35, 2.45, -0.04); }
      // atrium roof (sweeping down to the north) and the panel wall closing it off behind
      const ai = [a[0] - 7, a[1]], bi = [b[0] - 7, b[1]];
      Mt.col = K.roof;
      quad(Mt, [a[0], TP[i], a[1]], [b[0], TP[i + 1], b[1]], [bi[0], TP[i + 1], bi[1]], [ai[0], TP[i], ai[1]], [0, 1, 0]);
      quad(Mt, [ai[0], TP[i], ai[1]], [bi[0], TP[i + 1], bi[1]], [bi[0], YH + 0.1, bi[1]], [ai[0], YH + 0.1, ai[1]], [-1, 0, 0]);
    }
    Mt.col = K.alu;
    for (let i = 0; i <= NB; i++) add(Mt, kit.box(0.1, TP[i], 0.22, A[i][0] + NA[i][0] * 0.06, 0, A[i][1] + NA[i][1] * 0.06, Math.atan2(NA[i][0], NA[i][1])));
    Mt.col = K.roof; quad(Mt, [P1[0], TP[NB], P1[1]], [P1[0] - 7, TP[NB], P1[1]], [P1[0] - 7, YH + 0.1, P1[1]], [P1[0], YH + 0.1, P1[1]], [0, 0, -1]);
  }

  // ---------------------------------------------------------------- collision
  colBox(XW, XM, ZN, ZC - 5.4, 20); colBox(XW, XM, ZC + 5.4, ZS, 20); colBox(XW + 4.0, XM, ZC - 5.4, ZC + 5.4, 20);
  colBox(XM, XE, ZY, ZS, 17);
  kit.collidePoly([[XM, ZN], [56.21, ZN], [52.75, -21.53], [50.15, -21.55], ...glassPts.slice().reverse(), [XM, ZY]].map(([x, z]) => W(x, z)), 16);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, rough: 0.88, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.4, vertexColors: true });
  const fin = (M) => {
    for (const [col, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      if (M.vc) kit.tint(g, col);
      M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
