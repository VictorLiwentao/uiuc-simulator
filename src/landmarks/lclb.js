// Literatures, Cultures & Linguistics Building (LCLB), built around 1970 as the Foreign Languages Building, at the
// south-east corner of the Main Quad (Mathews Avenue and Nevada Street). A late-modern red-brick block, modelled from
// a photo taken from the Mathews/Nevada corner:
//  - full-height brick piers (a square column at each corner, piers about 11 m apart) carry a solid top storey that
//    cantilevers about a metre beyond them; its punched windows, with sloped brick sills, come in pairs flanking each
//    pier, and the underside of the overhang is pale concrete;
//  - between the piers the lower floors are deep shadowed recesses: heavy brick spandrel bands on pale concrete
//    beams, three dark windows per bay set well back, each floor stepping further in than the one above;
//  - the ground floor is either a recessed loggia (glazed, with wall lamps; it wraps round behind the
//    south-east corner column) or a brick plinth with a tall slot window;
//  - a tall brick garden wall with a grey slatted gate screens the Mathews side; concrete planters on Nevada;
//  - a flat roof with a dark open-frame louvred mechanical penthouse (a big round duct inside) set back on top.
// The garden wall's extent and the north and west fronts (not in the photo) follow the same system and are inferred.
// Local frame: x east along the Nevada front, z south; the OSM rectangle is turned ~0.9 deg, so the group is rotated.
export const meta = { name: 'Literatures, Cultures & Linguistics Building', osm: ['w49898804'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const PHI = 0.01556, OX = 87.3, OZ = 118.25, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };
  const HX = 35.35, HZ = 18.2;                       // half length (E-W) and half depth (N-S) of the outline

  // vertex colours for the concrete and metal buckets
  const C = { soffit: '#eadac6', beam: '#e0d2bf', cope: '#b3aca1', roof: '#6c6964', pave: '#a9a49a', planter: '#bbb5a9', soil: '#465a2c', lamp: '#f6f3ea' };
  // brick: outer faces, and darker shades for the walls deep in the recesses (baked occlusion)
  const R = { out: '#8a5243', top: '#8e5545', l3: '#54302a', l2: '#58332b', deep: '#462821', wall: '#855042' };
  const K = { frame: '#2b2623', screen: '#3c3e40', inner: '#1f2123', gate: '#8e877c', rust: '#8b4d2d', galv: '#b8b9b3', mast: '#56585a' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  const Bk = mk(true, R.out), Cn = mk(true, C.soffit), Gl = mk(false, '-'), Mt = mk(true, K.frame);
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
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g);
  }

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the outer line (the face of the top storey); negative = in front of it.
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
  // horizontal quad at height y between depths d0..d1, facing up (dir 1) or down (-1)
  const hquad = (M, fr, u0, u1, y, d0, d1, dir) => quad(M, fr.P(u0, y, d0), fr.P(u1, y, d0), fr.P(u1, y, d1), fr.P(u0, y, d1), [0, dir, 0]);
  // brick wall plane at depth dep with real openings: brick reveals D deep, glass at the back
  function wallAt(fr, u0, u1, y0, y1, dep, holes, col = R.out) {
    Bk.col = col;
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); add(Bk, g);
    for (const h of holes) {
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], dep + h.D), fr.P(a[0], a[1], dep + h.D),
          [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      fquad(Gl, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D);
    }
    Bk.col = R.out;
  }
  // dark bronze window frame just in front of the glass, with optional mullion and transom (height above the sill)
  function frames(fr, h, dep, o = {}) {
    const d = dep + h.D - 0.04, t = 0.07; Mt.col = K.frame;
    const q = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, d);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0, h.u1, h.y0, h.y0 + t); q(h.u0, h.u1, h.y1 - t, h.y1);
    if (o.mull) { const um = (h.u0 + h.u1) / 2; q(um - 0.04, um + 0.04, h.y0, h.y1); }
    if (o.tr) { const yt = h.y0 + o.tr; q(h.u0, h.u1, yt - 0.04, yt + 0.04); }
  }
  // sloped brick (rowlock) sill under a top-storey window: a wedge from the opening out over the wall face
  function sill(fr, h, proud = 0.13, drop = 0.42) {
    const a = h.u0 - 0.1, b = h.u1 + 0.1, y0 = h.y0 - drop, y1 = y0 + 0.08, y2 = h.y0;
    const P = fr.P, n = fr.n;
    quad(Bk, P(a, y0, -proud), P(b, y0, -proud), P(b, y1, -proud), P(a, y1, -proud), n);
    quad(Bk, P(a, y1, -proud), P(b, y1, -proud), P(b, y2, 0), P(a, y2, 0), [n[0], 1, n[2]]);
    quad(Bk, P(a, y0, 0), P(b, y0, 0), P(b, y0, -proud), P(a, y0, -proud), [0, -1, 0]);
    for (const [u, s] of [[a, -1], [b, 1]]) quad(Bk, P(u, y0, 0), P(u, y0, -proud), P(u, y1, -proud), P(u, y2, 0), [fr.d[0] * s, 0, fr.d[2] * s]);
  }

  // ---------------------------------------------------------------- levels and depths (from the corner photo)
  const B1b = 4.3, B1t = 5.5;          // second-floor spandrel band (bottom, top)
  const B2b = 8.0, B2t = 9.4;          // third-floor spandrel band
  const SOF = 12.6, PAR = 17.6;        // underside of the cantilevered top storey, parapet top
  const CI = 0.9, PWC = 2.45, CB = CI + PWC, PW = 2.0;    // corner column inset and width, pier width
  const DP = 0.9, DB2 = 1.0, DW3 = 2.6, DB1 = 1.6, DW2 = 3.3, DG = 4.4, DPL = 1.6, DBK = 4.6;
  // depths: piers, band 2 face, third-floor wall, band 1 face, second-floor wall, loggia wall, plinth, pier back

  // three dark windows per bay, set back in a deep brick wall
  function row(u0, u1, y0, y1) {
    const w = 1.8, e = 0.35, gap = (u1 - u0 - 3 * w - 2 * e) / 2, out = [];
    for (let i = 0; i < 3; i++) { const a = u0 + e + i * (w + gap); out.push({ u0: a, u1: a + w, y0, y1, D: 0.22 }); }
    return out;
  }

  // ---------------------------------------------------------------- one facade
  // rec[k]: ground floor of bay k is a recessed loggia (else a brick plinth). wrapL / wrapR: 'own' or 'follow' when
  // the loggia wraps behind the corner column at that end ('own' carries the band over the corner square).
  function facade(fr, L, n, rec, wrapL, wrapR) {
    const bw = (L - 2 * CB - (n - 1) * PW) / n;
    const pc = [CI + PWC / 2], bays = [];
    for (let k = 0; k < n; k++) { const u0 = CB + k * (bw + PW); bays.push([u0, u0 + bw]); if (k < n - 1) pc.push(u0 + bw + PW / 2); }
    pc.push(L - CI - PWC / 2);
    for (let k = 1; k < n; k++) fbx(Bk, fr, pc[k] - PW / 2, pc[k] + PW / 2, -0.4, SOF + 0.05, DP, DBK);

    bays.forEach(([u0, u1], k) => {
      // third floor, deep under the overhang
      const h3 = row(u0, u1, 9.9, 12.0);
      wallAt(fr, u0, u1, B2t, SOF + 0.02, DW3, h3, R.l3);
      for (const h of h3) frames(fr, h, DW3, { mull: true });
      // band 2 on a pale concrete beam
      fbx(Bk, fr, u0, u1, B2b, B2t, DB2, DW2);
      Cn.col = C.beam; fbx(Cn, fr, u0, u1, B2b - 0.14, B2b, DB2 + 0.04, DW2);
      // second floor, a step further in
      const h2 = row(u0, u1, 5.8, 7.9);
      wallAt(fr, u0, u1, B1t, B2b, DW2, h2, R.l2);
      for (const h of h2) frames(fr, h, DW2, { mull: true });

      const wl = k === 0 ? wrapL : null, wr = k === n - 1 ? wrapR : null;
      if (rec[k]) {
        // band 1 over a recessed loggia
        const e0 = wl === 'own' ? DB1 : wl === 'follow' ? DG : u0, e1 = wr === 'own' ? L - DB1 : wr === 'follow' ? L - DG : u1;
        fbx(Bk, fr, e0, e1, B1b, B1t, DB1, DG);
        Cn.col = C.beam; fbx(Cn, fr, wl === 'own' ? e0 + 0.04 : e0, wr === 'own' ? e1 - 0.04 : e1, B1b - 0.14, B1b, DB1 + 0.04, DG);
        const g0 = wl ? DG : u0, g1 = wr ? L - DG : u1;
        const ow = 2.1, gap = (g1 - g0 - 3 * ow) / 4, hs = [];
        for (let i = 0; i < 3; i++) { const a = g0 + gap + i * (ow + gap); hs.push({ u0: a, u1: a + ow, y0: 0, y1: 3.1, D: 0.18 }); }
        wallAt(fr, g0, g1, -0.4, B1b, DG, hs, R.deep);
        for (const h of hs) frames(fr, h, DG, { mull: true, tr: 2.35 });
        Cn.col = C.lamp;
        for (let i = 1; i < 3; i++) { const u = g0 + i * (ow + gap) - gap / 2; fbx(Cn, fr, u - 0.15, u + 0.15, 3.5, 3.8, DG - 0.24, DG); kit.lamp(...fr.P(u, 3.65, DG - 0.2), 0.3, 22); }
      } else {
        // brick plinth with a tall slot window and a concrete sill
        const uc = (u0 + u1) / 2, h = { u0: uc - 0.6, u1: uc + 0.6, y0: 0.6, y1: 3.5, D: 0.45 };
        wallAt(fr, u0, u1, -0.4, B1t, DPL, [h]);
        frames(fr, h, DPL, { tr: 2.25 });
        Cn.col = C.beam; fbx(Cn, fr, h.u0 - 0.12, h.u1 + 0.12, 0.44, 0.6, DPL - 0.1, DPL);
        hquad(Bk, fr, u0, u1, B1t, DPL, DW2, 1);
      }
    });

    // top storey: a solid brick band with pairs of punched windows flanking each pier
    const tops = [];
    for (const c of pc) for (const s of [-2, 2]) { const u = c + s; if (u > 1.5 && u < L - 1.5) tops.push({ u0: u - 0.95, u1: u + 0.95, y0: 14.0, y1: 16.2, D: 0.3 }); }
    wallAt(fr, 0, L, SOF, PAR, 0, tops, R.top);
    for (const h of tops) { frames(fr, h, 0, { tr: 0.6 }); sill(fr, h); }
    // pale concrete soffit of the overhang (a trapezoid per side, meeting at the corners)
    Cn.col = C.soffit;
    quad(Cn, fr.P(0, SOF, 0), fr.P(L, SOF, 0), fr.P(L - DW3, SOF, DW3), fr.P(DW3, SOF, DW3), [0, -1, 0]);
    return pc;
  }

  const S = frame(-HX, HZ, 0, 1), E = frame(HX, HZ, 1, 0), N = frame(HX, -HZ, 0, -1), Wf = frame(-HX, -HZ, -1, 0);
  facade(S, 2 * HX, 6, [0, 0, 0, 0, 0, 1], null, 'own');
  facade(E, 2 * HZ, 3, [1, 1, 0], 'follow', null);
  facade(N, 2 * HX, 6, [0, 0, 1, 1, 0, 0], null, null);
  facade(Wf, 2 * HZ, 3, [0, 1, 0], null, null);

  // corner columns
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const xa = sx * (HX - CB), xb = sx * (HX - CI), za = sz * (HZ - CB), zb = sz * (HZ - CI);
    bx(Bk, Math.min(xa, xb), Math.max(xa, xb), -0.4, SOF + 0.05, Math.min(za, zb), Math.max(za, zb));
  }
  // parapet coping (long sides run through the corners, short sides fit between), roof membrane, paving underneath
  Cn.col = C.cope;
  fbx(Cn, S, -0.06, 2 * HX + 0.06, PAR - 0.05, PAR + 0.12, -0.06, 0.45);
  fbx(Cn, N, -0.06, 2 * HX + 0.06, PAR - 0.05, PAR + 0.12, -0.06, 0.45);
  fbx(Cn, E, 0.45, 2 * HZ - 0.45, PAR - 0.05, PAR + 0.12, -0.06, 0.45);
  fbx(Cn, Wf, 0.45, 2 * HZ - 0.45, PAR - 0.05, PAR + 0.12, -0.06, 0.45);
  const RY = PAR - 0.03;
  Cn.col = C.roof; quad(Cn, [-HX + 0.3, RY, -HZ + 0.3], [HX - 0.3, RY, -HZ + 0.3], [HX - 0.3, RY, HZ - 0.3], [-HX + 0.3, RY, HZ - 0.3], [0, 1, 0]);
  Cn.col = C.pave; bx(Cn, -HX, HX, -0.3, 0.03, -HZ, HZ);

  // ---------------------------------------------------------------- mechanical penthouse (dark open steel frame)
  {
    const x0 = -12, x1 = 29.5, z0 = -4.5, z1 = 4.5, top = RY + 3.8;
    Mt.col = K.inner; bx(Mt, x0 + 0.6, x1 - 0.6, RY, top - 0.35, z0 + 0.6, z1 - 2.1);    // enclosure (open zone on the south)
    // vertical louvre blades on the enclosure walls
    Mt.col = K.screen;
    const fx0 = x0 + 0.6, fx1 = x1 - 0.6, fz0 = z0 + 0.6, fz1 = z1 - 2.1, fy0 = RY + 0.15, fy1 = top - 0.45;
    for (let x = fx0 + 0.25; x < fx1 - 0.1; x += 0.5) for (const z of [fz0, fz1]) bx(Mt, x - 0.04, x + 0.04, fy0, fy1, z - 0.16, z + 0.16);
    for (let z = fz0 + 0.25; z < fz1 - 0.1; z += 0.5) for (const x of [fx0, fx1]) bx(Mt, x - 0.16, x + 0.16, fy0, fy1, z - 0.04, z + 0.04);
    // outer frame: posts, top and mid rails, a diagonal in each panel
    const nx = 20, nz = 5, posts = [];
    for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; posts.push([x, z0], [x, z1]); }
    for (let i = 1; i < nz; i++) { const z = z0 + (z1 - z0) * i / nz; posts.push([x0, z], [x1, z]); }
    for (const [x, z] of posts) bx(Mt, x - 0.11, x + 0.11, RY, top, z - 0.11, z + 0.11);
    for (const y of [top - 0.28, RY + 1.95]) {
      const t = y > RY + 2 ? 0.28 : 0.14;
      bx(Mt, x0 - 0.12, x1 + 0.12, y, y + t, z0 - 0.12, z0 + 0.1); bx(Mt, x0 - 0.12, x1 + 0.12, y, y + t, z1 - 0.1, z1 + 0.12);
      bx(Mt, x0 - 0.12, x0 + 0.1, y, y + t, z0 + 0.1, z1 - 0.1); bx(Mt, x1 - 0.1, x1 + 0.12, y, y + t, z0 + 0.1, z1 - 0.1);
    }
    for (let i = 0; i < nx; i++) {
      const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx, f = i % 2 ? -1 : 1;
      for (const z of [z0, z1]) beam(Mt, [f > 0 ? xa : xb, RY + 0.1, z], [f > 0 ? xb : xa, top - 0.3, z], 0.1, 0.12, [0, 0, 1]);
    }
    for (let i = 0; i < nz; i++) {
      const za = z0 + (z1 - z0) * i / nz, zb = z0 + (z1 - z0) * (i + 1) / nz;
      for (const x of [x0, x1]) beam(Mt, [x, RY + 0.1, za], [x, top - 0.3, zb], 0.1, 0.12, [1, 0, 0]);
    }
    // flat dark roof of the enclosure
    Mt.col = K.inner; bx(Mt, x0 + 0.1, x1 - 0.1, top - 0.36, top - 0.3, z0 + 0.1, z1 - 0.1);
    // big round supply duct along the open south side, rising out of the roof at the east end
    const dz = z1 - 1.25, dy = RY + 1.55, r = 0.8;
    Mt.col = K.rust;
    add(Mt, new THREE.CylinderGeometry(r, r, 15, 16, 1, true).rotateZ(Math.PI / 2).translate(19.5, dy, dz));
    add(Mt, new THREE.CylinderGeometry(r, r, 1.6, 16, 1, true).translate(27.4, RY + 0.8, dz));
    add(Mt, new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(27.4, RY + 1.55, dz));
    Mt.col = K.galv;
    for (const x of [14.5, 21.0]) add(Mt, new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.9, 16, 1, true).rotateZ(Math.PI / 2).translate(x, dy, dz));
    add(Mt, new THREE.CircleGeometry(r, 16).rotateY(-Math.PI / 2).translate(12.0, dy, dz));
  }
  // a few galvanized rooftop vents and a hatch on the west half
  Mt.col = K.galv;
  for (const [x, z, w, d, h] of [[-26, -9, 2.4, 1.6, 1.3], [-19, 9.5, 1.6, 1.6, 1.0], [-31, 4, 1.2, 1.2, 0.8], [-20, -11, 1.0, 1.0, 0.6]]) bx(Mt, x - w / 2, x + w / 2, RY, RY + h, z - d / 2, z + d / 2);
  // TV mast near the south-east corner
  Mt.col = K.mast;
  bx(Mt, 30.5, 30.58, RY, RY + 4.6, 13.2, 13.28);
  for (const [y, w] of [[RY + 3.7, 1.8], [RY + 4.2, 1.3], [RY + 4.5, 0.9]]) bx(Mt, 30.54 - w / 2, 30.54 + w / 2, y, y + 0.04, 13.22, 13.26);

  // ---------------------------------------------------------------- garden wall and gate on the Mathews side
  {
    const GX = HX + 2.25, T = 0.32, H = 2.9;          // outer face of the wall, thickness, height
    const zN = -5.45, zG0 = 21.3, zG1 = 24.9, zE = 25.6, xL = HX - 2.35;
    Bk.col = R.wall;
    bx(Bk, GX - T, GX, -0.5, H, zN, zG0);                                  // long wall
    bx(Bk, HX - DP - 0.05, GX - T, -0.5, H, zN, zN + 0.3);                   // north return to the pier
    bx(Bk, GX - 0.5, GX + 0.12, -0.5, H + 0.15, zG1, zE);                  // gate pier
    bx(Bk, xL, GX - 0.5, -0.5, H, zE - 0.3, zE);                           // south return
    bx(Bk, xL, xL + 0.3, -0.5, H, HZ - CI - 0.05, zE - 0.3);                // back to the corner column
    Bk.col = R.out;
    // slatted gate: vertical boards on two rails
    Mt.col = K.gate;
    const nS = 24, sw = (zG1 - zG0) / nS;
    for (let i = 0; i < nS; i++) { const z = zG0 + (i + 0.5) * sw; bx(Mt, GX - 0.2, GX - 0.14, 0.12, H - 0.12, z - sw * 0.4, z + sw * 0.4); }
    for (const y of [0.5, H - 0.6]) bx(Mt, GX - 0.3, GX - 0.2, y, y + 0.14, zG0, zG1);
    colBox(GX - T, GX, zN, zG1, 3); colBox(GX - 0.5, GX + 0.12, zG1, zE, 3);
    colBox(HX - DP - 0.05, GX - T, zN, zN + 0.3, 3); colBox(xL, GX - 0.5, zE - 0.3, zE, 3); colBox(xL, xL + 0.3, HZ - CI, zE, 3);
  }
  // concrete planters along the Nevada sidewalk, one in front of each plinth bay
  {
    const bw = (2 * HX - 2 * CB - 5 * PW) / 6;
    for (let k = 0; k < 5; k++) {
      const xc = -HX + CB + k * (bw + PW) + bw / 2, z0 = HZ + 1.3, z1 = z0 + 1.0;
      Cn.col = C.planter; bx(Cn, xc - 1.6, xc + 1.6, -0.3, 0.55, z0, z1);
      Cn.col = C.soil; bx(Cn, xc - 1.48, xc + 1.48, 0.55, 0.62, z0 + 0.12, z1 - 0.12);
      colBox(xc - 1.6, xc + 1.6, z0, z1, 0.6);
    }
  }
  // the block itself: the player walks under the overhang up to the piers
  colBox(-HX + CI, HX - CI, -HZ + CI, HZ - CI, PAR);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const conc = kit.material({ color: '#ffffff', kind: 2, rough: 0.9, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.6, metal: 0.35, vertexColors: true });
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
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Cn), conc), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
