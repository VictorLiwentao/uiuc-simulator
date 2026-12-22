// Materials Science and Engineering Building (MSEB), on the north side of Green Street at Mathews Avenue, between
// Engineering Hall and the Boneyard Creek. Dark brown-red brick with muted grey-buff stone trim, dark painted
// cornices and grey slate hipped roofs. Modelled from photos taken across the Boneyard and of the Green Street
// doorway. A long south range faces Green Street: a raised basement and three storeys of tall off-white sash windows
// with stone sills and lintels, a stone water table and a belt course at the second-floor sills, then a brick attic
// storey of small square windows over a thin sill course, under a deep dark brown-grey modillion cornice, and a
// hipped roof whose deck carries two pale window monitors, two chimneys and a flagpole; its end pavilions step
// forward slightly. Behind it a lower north range (set in on the west side) with a projection towards the creek
// repeats the window rhythm under a brick frieze and its own lighter dark cornice; its decks carry three more window
// monitors and three capped ventilator stacks.
// The detailed piece is the Green Street entrance: a carved stone surround (a band of scrolling foliage with rosettes
// between beads, a plain inner frame and lintel, an outer fillet, and a keystone carved with a mask over an acanthus
// leaf) round a dark iron frame of glazed doors and sidelights, a frieze panel of scrolls with a shell-topped shield,
// and a transom grille of close vertical bars, up a flight of stone steps between cheek walls.
export const meta = { name: 'Materials Science & Engineering Building', osm: ['w137624124'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- material buckets (vertex-tinted)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, stone + paint + iron, glass, slate + metal
  const tint = (M, hex) => { M.col = rgb(hex); };
  const LIME = '#c9c0ac', GROUND = '#918877', STONE = '#b4ab98', SASH = '#d8d2c4', CORN = '#4a4440', PAINT = '#e8e4dc', IRON = '#2c2f30', IRON2 = '#555a5a', STEP = '#a19c92', DORM = '#e2ded4', FLASH = '#7f8486', WHITE = '#ffffff';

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
  // P(u, y, dep): dep > 0 is behind the face, dep < 0 in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // the wall from plan point a to b (outline order keeps the outside on the left of a->b seen from above, north up)
  function face(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    const fr = frame(a[0], a[1], -dz, dx); fr.L = L; return fr;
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
  const holePts = (h) => { const a = h.u - h.w / 2, b = h.u + h.w / 2; return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]]; };
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  const pathOf = (pts) => new THREE.Path(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g); }

  // ---------------------------------------------------------------- plan (world metres, axis-aligned) and levels
  const XW = 65.2, XW2 = 66.5, XE = 121.2;                 // west face (south range / north range), east face
  const ZS = -370.5, ZR = -371.7, ZJ = -392.1, ZN = -410.2, ZP = -420.8;   // pavilion fronts, recessed centre, range joint, north, projection
  const PX0 = 79.2, PX1 = 107.4, QX0 = 82.2, QX1 = 105.8;  // pavilion inner edges, rear projection sides
  const GR = -0.2, D = 0.25;                               // walls start just below grade; window reveal depth
  const RB = [0.5, 1.4], R1 = [2.55, 5.3], R2 = [6.65, 9.85], R3 = [10.85, 13.95], RA = [15.05, 16.15];
  const WT = [1.75, 2.0], BELT = [6.0, 6.3];
  const SB = 14.45, S_TOP = 17.45, EAVE_S = 18.45, OVS = 1.0;  // south range: attic band base, cornice base, eave
  const N_FR = 15.55, N_TOP = 15.95, EAVE_N = 16.72, OVN = 0.85;  // north range: frieze band, cornice base, eave
  const PIT = 0.8, RISE_S = 6.0, RISE_N = 5.5, DECK_S = EAVE_S + RISE_S, DECK_N = EAVE_N + RISE_N;
  const RUN_S = RISE_S / PIT, RUN_N = RISE_N / PIT;
  const WW = 1.38;                                         // main window width
  const DOOR = 14.1;                                       // entrance bay, along the recessed centre of the front

  const FULL = [[XW, ZS], [PX0, ZS], [PX0, ZR], [PX1, ZR], [PX1, ZS], [XE, ZS], [XE, ZN], [QX1, ZN], [QX1, ZP], [QX0, ZP], [QX0, ZN], [XW2, ZN], [XW2, ZJ], [XW, ZJ]];
  const RS = [[XW, ZS], [PX0, ZS], [PX0, ZR], [PX1, ZR], [PX1, ZS], [XE, ZS], [XE, ZJ], [XW, ZJ]];
  const RN = [[XE, ZJ], [XE, ZN], [QX1, ZN], [QX1, ZP], [QX0, ZP], [QX0, ZN], [XW2, ZN], [XW2, ZJ]];
  // the north range's bands stop at the south range's north wall
  const offN = (off) => kit.offset(RN, off).map(([x, z]) => [x, Math.min(z, ZJ + 0.02)]);

  // ---------------------------------------------------------------- walls and windows
  // Brick (or stone) wall with openings; each opening gets reveals and glass at its depth. The bottom reveal is left to
  // the sill when there is one.
  function wall(fr, u0, u1, y0, y1, holes, M = Bk, hex = WHITE) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(pathOf(holePts(h)));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); tint(M, hex); addG(M, g);
    for (const h of holes) {
      if (h.bare) continue;
      const p = holePts(h), dep = h.D ?? D, cu = h.u, cy = (h.y0 + h.y1) / 2;
      tint(M, hex);
      for (let i = h.sill ? 1 : 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(M, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dep), fr.P(a[0], a[1], dep), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      flat(Gl, fr, p, dep);
    }
  }
  // off-white sash: frame, meeting rail (at fraction mr of the height; none if mr <= 0), optional centre mullion
  function sash(fr, h, mull = true, mr = 0.56) {
    const dep = (h.D ?? D) - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.075;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, SASH);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.08); q(a + t, b - t, y1 - t, y1);
    if (mr > 0) { const ym = y0 + (y1 - y0) * mr; q(a + t, b - t, ym - 0.04, ym + 0.04); }
    if (mull) q(h.u - 0.03, h.u + 0.03, y0 + 0.08, y1 - t);
  }
  // a main window: opening, two-over-two sash, stone sill and flat stone lintel
  function win(fr, holes, u, y0, y1, w = WW) {
    const h = { u, w, y0, y1, sill: true }; holes.push(h);
    sash(fr, h);
    tint(Tr, STONE);
    pr(Tr, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.13, y0 + 0.02, 0.09, D, 'ftlr');
    pr(Tr, fr, u - w / 2 - 0.17, u + w / 2 + 0.17, y1, y1 + 0.32, 0.06, 0, 'fblr');
  }
  // one face: windows at the bays us on every floor; range 'S' adds a brick attic storey of small square windows
  function facade(fr, us, range, o = {}) {
    const holes = [];
    for (const u of us) {
      if (u !== o.door) {
        const b = { u, w: 1.16, y0: RB[0], y1: RB[1], D: 0.2 }; holes.push(b);
        tint(Tr, SASH); pr(Tr, fr, u - 0.03, u + 0.03, RB[0], RB[1], -0.17, 0.2, 'f');
        win(fr, holes, u, ...R1);
      }
      win(fr, holes, u, ...R2);
      win(fr, holes, u, ...R3);
      if (range === 'S') { const a = { u, w: 0.95, y0: RA[0], y1: RA[1], D: 0.2 }; holes.push(a); sash(fr, a, true, 0); }
    }
    if (o.door !== undefined) entrance(fr, holes, o.door);
    wall(fr, 0, fr.L, GR, range === 'S' ? S_TOP : N_TOP, holes);
  }
  const even = (L, n, e) => Array.from({ length: n }, (_, k) => +(e + k * (L - 2 * e) / (n - 1)).toFixed(3));

  // ---------------------------------------------------------------- the Green Street entrance
  function entrance(fr, holes, uc) {
    const a = 1.5, yD = 0.9, yI = 4.75, J = 0.2, C = 0.24, B = 0.04, F = 0.07, DD = 0.4;
    const b1 = a + J, b2 = b1 + B, b3 = b2 + C, b4 = b3 + B, b5 = b4 + F;   // inner fascia, bead, carved band, bead, fillet
    const yL = yI + 0.4, t2 = yL + B, t3 = t2 + C, t4 = t3 + B, t5 = t4 + F;
    holes.push({ u: uc, w: 2 * a, y0: yD, y1: yI, bare: true });
    tint(Tr, LIME);
    // plain inner frame (0.1 proud) with stone reveals back to the iron, and the plain soffit
    for (const s of [-1, 1]) {
      pr(Tr, fr, s < 0 ? uc - b1 : uc + a, s < 0 ? uc - a : uc + b1, yD, yL, 0.1, 0, 'f');
      quad(Tr, fr.P(uc + s * a, yD, -0.1), fr.P(uc + s * a, yI, -0.1), fr.P(uc + s * a, yI, DD), fr.P(uc + s * a, yD, DD), [-s * fr.d[0], 0, -s * fr.d[2]]);
    }
    pr(Tr, fr, uc - a, uc + a, yI, yL, 0.1, 0, 'f');
    quad(Tr, fr.P(uc - a, yI, -0.1), fr.P(uc + a, yI, -0.1), fr.P(uc + a, yI, DD), fr.P(uc - a, yI, DD), [0, -1, 0]);
    // beads either side of the carved band, an outer fillet, and the band's shadowed ground
    const side = (s, u0, u1, y1, out, faces) => pr(Tr, fr, s < 0 ? uc - u1 : uc + u0, s < 0 ? uc - u0 : uc + u1, yD, y1, out, 0, faces);
    for (const s of [-1, 1]) {
      side(s, b1, b2, yL, 0.17, 'flr'); side(s, b3, b4, t3, 0.17, 'flr'); side(s, b4, b5, t4, 0.13, s < 0 ? 'fl' : 'fr');
    }
    pr(Tr, fr, uc - b2, uc + b2, yL, t2, 0.17, 0, 'ftblr');
    pr(Tr, fr, uc - b4, uc + b4, t3, t4, 0.17, 0, 'ftblr');
    pr(Tr, fr, uc - b5, uc + b5, t4, t5, 0.13, 0, 'ftlr');
    tint(Tr, GROUND);
    for (const s of [-1, 1]) side(s, b2, b3, t2, 0.11, 'f');
    pr(Tr, fr, uc - b3, uc + b3, t2, t3, 0.11, 0, 'f');
    // the carving: a rinceau (a waving stem) with rosettes in its loops, up the jambs and across the head
    tint(Tr, LIME);
    const mid = b2 + C / 2, ym = t2 + C / 2, A = 0.065, Pd = 0.32;
    const rosette = (u, y, r) => {
      const c = fr.P(u, y, -0.175);
      for (let i = 0; i < 6; i++) { const t0 = i / 6 * Math.PI * 2, t1 = (i + 1) / 6 * Math.PI * 2; tri(Tr, fr.P(u + Math.cos(t0) * r, y + Math.sin(t0) * r, -0.11), fr.P(u + Math.cos(t1) * r, y + Math.sin(t1) * r, -0.11), c, fr.n); }
    };
    const run = (u0, y0, u1, y1) => {
      const L = Math.hypot(u1 - u0, y1 - y0), du = (u1 - u0) / L, dy = (y1 - y0) / L, n = Math.round(L / (Pd / 6));
      const pt = (t) => { const o = A * Math.sin(t / Pd * Math.PI * 2); return [uc + u0 + du * t - dy * o, y0 + dy * t + du * o]; };
      for (let i = 0; i < n; i++) {
        const p = pt(i * L / n), q = pt((i + 1) * L / n), l = Math.hypot(q[0] - p[0], q[1] - p[1]), wu = -(q[1] - p[1]) / l * 0.017, wy = (q[0] - p[0]) / l * 0.017;
        quad(Tr, fr.P(p[0] - wu, p[1] - wy, -0.145), fr.P(q[0] - wu, q[1] - wy, -0.145), fr.P(q[0] + wu, q[1] + wy, -0.145), fr.P(p[0] + wu, p[1] + wy, -0.145), fr.n);
      }
      for (let t = Pd / 4; t < L; t += Pd / 2) { const sg = Math.sin(t / Pd * Math.PI * 2) > 0 ? -1 : 1; rosette(uc + u0 + du * t - dy * sg * 0.04, y0 + dy * t + du * sg * 0.04, 0.045); }
    };
    run(-mid, yD + 0.47, -mid, ym); run(-mid, ym, -0.42, ym); run(0.42, ym, mid, ym); run(mid, ym, mid, yD + 0.47);
    // plinths at the foot of the frame
    for (const s of [-1, 1]) pr(Tr, fr, s < 0 ? uc - b5 - 0.05 : uc + a + 0.03, s < 0 ? uc - a - 0.03 : uc + b5 + 0.05, yD, yD + 0.42, 0.21, 0, 'ftlr');
    // keystone: a block carved with a mask over a hanging acanthus leaf, under a small cap
    const kt = t5 + 0.18;
    pr(Tr, fr, uc - 0.3, uc + 0.3, yI - 0.05, kt, 0.24, 0, 'tblr');
    pr(Tr, fr, uc - 0.36, uc + 0.36, kt, kt + 0.1, 0.29, 0, 'ftblr');
    tint(Tr, GROUND); pr(Tr, fr, uc - 0.3, uc + 0.3, yI - 0.05, kt, 0.24, 0, 'f');
    tint(Tr, LIME);
    { const g = new THREE.SphereGeometry(0.13, 8, 6).scale(1.15, 1, 0.45); g.translate(uc, kt - 0.24, 0.25); g.applyMatrix4(fr.m); addG(Tr, g); }
    for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(0.065, 6, 4).scale(1, 1, 0.5); g.translate(uc + s * 0.18, kt - 0.15, 0.25); g.applyMatrix4(fr.m); addG(Tr, g); }
    { const yt = kt - 0.36, yb = yI + 0.02, h = yt - yb;
      const half = [[0.2, 0], [0.11, 0.12], [0.18, 0.2], [0.08, 0.36], [0.13, 0.46], [0.05, 0.62], [0.07, 0.72], [0, 1]];
      const pts = [...half.map(([u, t]) => [uc + u, yt - t * h]), ...half.slice(0, -1).reverse().map(([u, t]) => [uc - u, yt - t * h])];
      flat(Tr, fr, pts, -0.275);
      tint(Tr, GROUND);
      const vein = (u0, y0, u1, y1) => { const l = Math.hypot(u1 - u0, y1 - y0), wu = -(y1 - y0) / l * 0.012, wy = (u1 - u0) / l * 0.012; quad(Tr, fr.P(u0 - wu, y0 - wy, -0.285), fr.P(u1 - wu, y1 - wy, -0.285), fr.P(u1 + wu, y1 + wy, -0.285), fr.P(u0 + wu, y0 + wy, -0.285), fr.n); };
      vein(uc, yt - 0.02, uc, yb + 0.06);
      for (const s of [-1, 1]) for (const t of [0.1, 0.32, 0.55]) vein(uc, yt - t * h, uc + s * 0.11 * (1 - t * 0.6), yt - (t + 0.12) * h);
    }
    // threshold
    tint(Tr, STEP); quad(Tr, fr.P(uc - a, yD, -0.1), fr.P(uc + a, yD, -0.1), fr.P(uc + a, yD, DD), fr.P(uc - a, yD, DD), [0, 1, 0]);

    // ---- the iron frame
    flat(Gl, fr, holePts({ u: uc, w: 2 * a, y0: yD, y1: yI }), DD);
    const ir = (u0, u1, y0, y1, dep = 0.34, faces = 'flr') => pr(Tr, fr, uc + u0, uc + u1, y0, y1, -dep, DD, faces);
    const yF0 = 3.15, yF1 = 3.55;                               // frieze panel
    tint(Tr, IRON);
    ir(-a, -a + 0.1, yD, yI, 0.34, 'fr'); ir(a - 0.1, a, yD, yI, 0.34, 'fl');
    ir(-a + 0.1, a - 0.1, yI - 0.12, yI, 0.34, 'fb');
    for (const s of [-1, 1]) {
      ir(s * 0.9 - 0.05, s * 0.9 + 0.05, yD, yF0, 0.33);       // mullions between doors and sidelights
      ir(s < 0 ? -a + 0.1 : 0.95, s < 0 ? -0.95 : a - 0.1, yD, yD + 0.62, 0.35, 'ft');   // sidelight panels
      ir(s < 0 ? -0.85 : 0.05, s < 0 ? -0.05 : 0.85, yD, yD + 0.24, 0.35, 'ft');         // door bottom rails
      ir(s * 0.9 - 0.07, s * 0.9 + 0.07, yF0, yF1, 0.29);       // posts on the frieze
    }
    ir(-0.05, 0.05, yD, yF0, 0.33);                            // meeting stiles
    ir(-a + 0.1, a - 0.1, yF0 - 0.1, yF0, 0.33, 'fb');         // transom bar
    ir(-a + 0.1, a - 0.1, yF0, yF1, 0.33, 'f');                // frieze plate
    ir(-a + 0.1, a - 0.1, yF1, yF1 + 0.08, 0.31, 'ftb');       // grille bottom rail
    ir(-a + 0.1, a - 0.1, yI - 0.22, yI - 0.12, 0.31, 'fb');   // grille top rail
    for (let u = -a + 0.17; u < a - 0.12; u += 0.075) ir(u - 0.011, u + 0.011, yF1 + 0.08, yI - 0.22, 0.32);   // grille bars
    // scrolls on the frieze plate, a shell-topped shield in the middle, rosettes in the corners of the grille
    tint(Tr, IRON2);
    const yc = (yF0 + yF1) / 2, rib = (pts, w = 0.015) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [u0, y0] = pts[i], [u1, y1] = pts[i + 1], L = Math.hypot(u1 - u0, y1 - y0) || 1, nu = -(y1 - y0) / L * w, ny = (u1 - u0) / L * w;
        quad(Tr, fr.P(uc + u0 - nu, y0 - ny, 0.29), fr.P(uc + u1 - nu, y1 - ny, 0.29), fr.P(uc + u1 + nu, y1 + ny, 0.29), fr.P(uc + u0 + nu, y0 + ny, 0.29), fr.n);
      }
    };
    const spiral = (cu, cy, r0, dir, flip) => {
      const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI * 2.1, r = r0 * (1 - i / 15); p.push([cu + dir * Math.cos(t + flip) * r, cy + Math.sin(t + flip) * r]); }
      return p;
    };
    for (const s of [-1, 1]) {
      // a rinceau each side of the shield: a stem with a spiral at each end
      rib([[s * 0.24, yc - 0.02], [s * 0.4, yc + 0.1], [s * 0.56, yc + 0.02], [s * 0.66, yc - 0.1], [s * 0.78, yc - 0.03]]);
      rib(spiral(s * 0.4, yc - 0.03, 0.12, s, 0));
      rib(spiral(s * 0.7, yc + 0.02, 0.1, -s, Math.PI));
      rib(spiral(s * 1.2, yc, 0.13, s, Math.PI / 2));          // side panels
      rib([[s * 1.0, yc - 0.12], [s * 1.12, yc + 0.08], [s * 1.33, yc + 0.1]]);
      // diamond rosettes at the corners of the grille
      for (const y of [yF1 + 0.25, yI - 0.38]) {
        const u = s * (a - 0.3), dd = 0.09, c = fr.P(uc + u, y, 0.27);
        const pts = [[u - dd, y], [u, y - dd], [u + dd, y], [u, y + dd]];
        for (let i = 0; i < 4; i++) { const p = pts[i], q = pts[(i + 1) % 4]; tri(Tr, fr.P(uc + p[0], p[1], 0.3), fr.P(uc + q[0], q[1], 0.3), c, fr.n); }
      }
    }
    { const g = new THREE.SphereGeometry(0.2, 10, 6).scale(0.85, 1.15, 0.32); g.translate(uc, yc - 0.02, -0.26); g.applyMatrix4(fr.m); addG(Tr, g); }
    { const g = new THREE.SphereGeometry(0.17, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 0.35); g.translate(uc, yc + 0.2, -0.27); g.applyMatrix4(fr.m); addG(Tr, g); }
    for (const s of [-1, 1]) ir(s * 0.14 - 0.012, s * 0.14 + 0.012, 1.55, 2.45, 0.3, 'flr');   // door pulls
    for (const [u0, u1] of [[-a + 0.1, -0.97], [-0.83, 0.83], [0.97, a - 0.1]]) {            // raised panel borders
      ir(u0, u1, yF0 + 0.02, yF0 + 0.05, 0.3, 'ft'); ir(u0, u1, yF1 - 0.05, yF1 - 0.02, 0.3, 'fb');
      ir(u0, u0 + 0.03, yF0 + 0.05, yF1 - 0.05, 0.3, 'fr'); ir(u1 - 0.03, u1, yF0 + 0.05, yF1 - 0.05, 0.3, 'fl');
    }
    for (const s of [-1, 1]) ir(s * 0.9 - 0.1, s * 0.9 + 0.1, yF1 - 0.07, yF1, 0.26, 'ftblr');   // post capitals

    // ---- steps between cheek walls
    const hw = 2.15, n = 6, rise = yD / n;
    tint(Tr, STEP);
    for (let i = 0; i < n; i++) pr(Tr, fr, uc - hw, uc + hw, 0, yD - i * rise, 1.4 + i * 0.32, 0, 'ft');
    tint(Tr, LIME);
    for (const s of [-1, 1]) {
      const u0 = s < 0 ? uc - hw - 0.5 : uc + hw, u1 = s < 0 ? uc - hw : uc + hw + 0.5;
      pr(Tr, fr, u0, u1, 0, yD + 0.45, 1.55, 0, 'ftlr');
      pr(Tr, fr, u0, u1, 0, 0.95, 3.1, -1.55, 'ftlr');
      pr(Tr, fr, u0 - 0.04, u1 + 0.04, yD + 0.45, yD + 0.53, 1.6, 0, 'ftlr');
      pr(Tr, fr, u0 - 0.04, u1 + 0.04, 0.95, 1.03, 3.15, -1.55, 'ftlr');
    }
    const p0 = fr.P(uc - hw - 0.5, 0, -3.15), p1 = fr.P(uc + hw + 0.5, 0, 0);
    kit.collideBox((p0[0] + p1[0]) / 2, (p0[2] + p1[2]) / 2, Math.abs(p1[0] - p0[0]) || 0.1, Math.abs(p1[2] - p0[2]) || 0.1, 0, 1.3);
  }

  // ---------------------------------------------------------------- the faces
  // south range: Green Street front (end pavilions and recessed centre with the entrance), east and west ends
  facade(face([XW, ZS], [PX0, ZS]), even(PX0 - XW, 4, 2.0), 'S');
  facade(face([PX0, ZR], [PX1, ZR]), even(PX1 - PX0, 9, 1.7), 'S', { door: DOOR });
  facade(face([PX1, ZS], [XE, ZS]), even(XE - PX1, 4, 1.9), 'S');
  for (const [a, b] of [[[PX0, ZS], [PX0, ZR]], [[PX1, ZR], [PX1, ZS]]]) facade(face(a, b), [], 'S');
  facade(face([XE, ZS], [XE, ZJ]), even(ZS - ZJ, 7, 1.8), 'S');
  facade(face([XW, ZJ], [XW, ZS]), even(ZS - ZJ, 7, 1.8), 'S');
  facade(face([XW2, ZJ], [XW, ZJ]), [], 'S');                            // the step where the north range sets in
  { const fr = face([XE, ZJ], [XW2, ZJ]); wall(fr, 0, fr.L, 15.9, S_TOP, []); }   // over the north range roof
  // north range and its projection towards the Boneyard
  facade(face([XE, ZJ], [XE, ZN]), even(ZJ - ZN, 6, 1.55), 'N');
  facade(face([XE, ZN], [QX1, ZN]), even(XE - QX1, 5, 1.7), 'N');
  facade(face([QX1, ZN], [QX1, ZP]), even(ZN - ZP, 3, 2.3), 'N');
  facade(face([QX1, ZP], [QX0, ZP]), even(QX1 - QX0, 7, 2.3), 'N');
  facade(face([QX0, ZP], [QX0, ZN]), even(ZN - ZP, 3, 2.3), 'N');
  facade(face([QX0, ZN], [XW2, ZN]), even(QX0 - XW2, 5, 1.85), 'N');
  facade(face([XW2, ZN], [XW2, ZJ]), even(ZJ - ZN, 6, 1.55), 'N');

  // ---------------------------------------------------------------- stone bands and cornices
  const ext = (ring, y0, y1, hex = STONE) => { tint(Tr, hex); addG(Tr, kit.extrude(ring, y0, y1)); };
  { // water table, stopped either side of the entrance surround (behind the glass of the doors, which stand back from the wall)
    const wt = kit.offset(FULL, 0.1), i = wt.findIndex(([x, z]) => x > PX0 - 0.5 && x < PX0 + 0.5 && z < ZR + 0.2 && z > ZR);
    const xc = PX0 + DOOR, e = 2.09;
    wt.splice(i + 1, 0, [xc - e, ZR + 0.1], [xc - e, ZR - 0.8], [xc + e, ZR - 0.8], [xc + e, ZR + 0.1]);
    ext(wt, WT[0], WT[1]);
  }
  ext(kit.offset(FULL, 0.08), BELT[0], BELT[1]);              // belt course at the second-floor sills
  // south range: sill course under the attic storey; dark painted cornice: bed mould, modillions, corona, cyma
  ext(kit.offset(RS, 0.07), SB, SB + 0.2);
  ext(kit.offset(RS, 0.14), S_TOP, S_TOP + 0.25, CORN);
  ext(kit.offset(RS, 0.1), S_TOP + 0.2, S_TOP + 0.56, CORN);   // frieze behind the modillions
  ext(kit.offset(RS, OVS - 0.05), S_TOP + 0.53, EAVE_S - 0.15, CORN);
  ext(kit.offset(RS, OVS), EAVE_S - 0.15, EAVE_S, CORN);
  // north range: stone frieze band, then a lighter dark-painted cornice
  ext(offN(0.04), N_FR, N_TOP);
  ext(offN(0.1), N_TOP, N_TOP + 0.18, CORN);
  ext(offN(0.06), N_TOP + 0.14, N_TOP + 0.44, CORN);
  ext(offN(OVN - 0.05), N_TOP + 0.41, EAVE_N - 0.1, CORN);
  ext(offN(OVN), EAVE_N - 0.1, EAVE_N, CORN);
  // modillion blocks under the coronas, along each edge (outward normal on the left of a->b)
  function modillions(ring, y0, y1, o0, o1, sp, keep = () => true) {
    tint(Tr, CORN);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 2.5) continue;
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = -dz, nz = dx, n = Math.max(2, Math.round((L - 1.0) / sp) + 1);
      for (let k = 0; k < n; k++) {
        const t = 0.5 + k * (L - 1.0) / (n - 1), x = a[0] + dx * t, z = a[1] + dz * t;
        if (!keep(x, z, nx, nz)) continue;
        const P = (s, o, y) => [x + dx * s + nx * o, y, z + dz * s + nz * o], w = 0.085;
        quad(Tr, P(-w, o1, y0), P(w, o1, y0), P(w, o1, y1), P(-w, o1, y1), [nx, 0, nz]);
        quad(Tr, P(-w, o0, y0), P(w, o0, y0), P(w, o1, y0), P(-w, o1, y0), [0, -1, 0]);
        quad(Tr, P(-w, o0, y0), P(-w, o1, y0), P(-w, o1, y1), P(-w, o0, y1), [-dx, 0, -dz]);
        quad(Tr, P(w, o0, y0), P(w, o1, y0), P(w, o1, y1), P(w, o0, y1), [dx, 0, dz]);
      }
    }
  }
  modillions(RS, S_TOP + 0.25, S_TOP + 0.53, 0.14, OVS - 0.2, 0.78, (x, z, nx, nz) => nz > -0.5 || x < 69 || x > 117.5);
  modillions(RN, N_TOP + 0.18, N_TOP + 0.41, 0.1, OVN - 0.17, 0.72, (x, z, nx, nz) => nz < 0.5);

  // ---------------------------------------------------------------- roofs
  // south range: hipped, with a deck; eaves on the cornice (the pavilion fronts keep a ledge of cornice)
  {
    const E = EAVE_S, K = DECK_S, R = RUN_S, xa = XW - OVS, xb = XE + OVS, za = ZJ - OVS, zb = ZR + OVS;
    quad(Rf, [xa, E, zb], [xb, E, zb], [xb - R, K, zb - R], [xa + R, K, zb - R], [0, 1, 1]);
    quad(Rf, [xa, E, za], [xb, E, za], [xb - R, K, za + R], [xa + R, K, za + R], [0, 1, -1]);
    quad(Rf, [xa, E, za], [xa, E, zb], [xa + R, K, zb - R], [xa + R, K, za + R], [-1, 1, 0]);
    quad(Rf, [xb, E, za], [xb, E, zb], [xb - R, K, zb - R], [xb - R, K, za + R], [1, 1, 0]);
    quad(Rf, [xa + R, K, za + R], [xb - R, K, za + R], [xb - R, K, zb - R], [xa + R, K, zb - R], [0, 1, 0]);
  }
  // north range: hips at the ends, a deck that runs into the south range roof, and the projection's own hips
  {
    const E = EAVE_N, K = DECK_N, R = RUN_N, xa = XW2 - OVN, xb = XE + OVN, zn = ZN - OVN, qa = QX0 - OVN, qb = QX1 + OVN, zp = ZP - OVN;
    const dxa = xa + R, dxb = xb - R, dzn = zn + R, qxa = qa + R, qxb = qb - R, dzp = zp + R;
    const zsE = ZJ - OVS, zv = zsE + (K - EAVE_S) / PIT, dh = (EAVE_S - E) / PIT;   // valley with the south roof
    quad(Rf, [xa, E, zn], [qa, E, zn], [qxa, K, dzn], [dxa, K, dzn], [0, 1, -1]);
    quad(Rf, [qb, E, zn], [xb, E, zn], [dxb, K, dzn], [qxb, K, dzn], [0, 1, -1]);
    // end hips, cut where they run into the south range's roof and cornice
    tri(Rf, [xa, E, zn], [dxa, K, dzn], [dxa, K, zv], [-1, 1, 0]);
    tri(Rf, [xa, E, zn], [dxa, K, zv], [xa + dh, EAVE_S, zsE], [-1, 1, 0]);
    tri(Rf, [xa, E, zn], [xa + dh, EAVE_S, zsE], [xa, E, ZJ], [-1, 1, 0]);
    tri(Rf, [xb, E, zn], [dxb, K, dzn], [dxb, K, zv], [1, 1, 0]);
    tri(Rf, [xb, E, zn], [dxb, K, zv], [xb - dh, EAVE_S, zsE], [1, 1, 0]);
    tri(Rf, [xb, E, zn], [xb - dh, EAVE_S, zsE], [xb, E, ZJ], [1, 1, 0]);
    // projection
    quad(Rf, [qa, E, zp], [qb, E, zp], [qxb, K, dzp], [qxa, K, dzp], [0, 1, -1]);
    quad(Rf, [qa, E, zp], [qxa, K, dzp], [qxa, K, dzn], [qa, E, zn], [-1, 1, 0]);
    quad(Rf, [qb, E, zp], [qxb, K, dzp], [qxb, K, dzn], [qb, E, zn], [1, 1, 0]);
    // deck
    for (const [x0, x1] of [[dxa, qxa], [qxa, qxb], [qxb, dxb]]) quad(Rf, [x0, K, dzn], [x1, K, dzn], [x1, K, zv], [x0, K, zv], [0, 1, 0]);
    quad(Rf, [qxa, K, dzp], [qxb, K, dzp], [qxb, K, dzn], [qxa, K, dzn], [0, 1, 0]);
  }

  // metal caps on the hips and round the roof decks
  {
    tint(Tr, FLASH);
    const cap = (p, q) => beam(Tr, p, q, 0.16, 0.08);
    const rim = (x0, z0, x1, z1, y) => addG(Tr, kit.box(Math.abs(x1 - x0) + 0.16, 0.12, Math.abs(z1 - z0) + 0.16, (x0 + x1) / 2, y, (z0 + z1) / 2));
    { const E = EAVE_S + 0.04, K = DECK_S + 0.04, R = RUN_S, xa = XW - OVS, xb = XE + OVS, za = ZJ - OVS, zb = ZR + OVS;
      for (const [x, z, sx, sz] of [[xa, za, 1, 1], [xb, za, -1, 1], [xa, zb, 1, -1], [xb, zb, -1, -1]]) cap([x, E, z], [x + sx * R, K, z + sz * R]);
      rim(xa + R, za + R, xb - R, za + R, K - 0.04); rim(xa + R, zb - R, xb - R, zb - R, K - 0.04);
      rim(xa + R, za + R, xa + R, zb - R, K - 0.04); rim(xb - R, za + R, xb - R, zb - R, K - 0.04); }
    { const E = EAVE_N + 0.04, K = DECK_N + 0.04, R = RUN_N, xa = XW2 - OVN, xb = XE + OVN, zn = ZN - OVN, qa = QX0 - OVN, qb = QX1 + OVN, zp = ZP - OVN;
      const dxa = xa + R, dxb = xb - R, dzn = zn + R, qxa = qa + R, qxb = qb - R, dzp = zp + R, zv = ZJ - OVS + (DECK_N - EAVE_S) / PIT, y = DECK_N;
      cap([xa, E, zn], [dxa, K, dzn]); cap([xb, E, zn], [dxb, K, dzn]); cap([qa, E, zp], [qxa, K, dzp]); cap([qb, E, zp], [qxb, K, dzp]);
      rim(dxa, dzn, dxa, zv - 0.3, y); rim(dxb, dzn, dxb, zv - 0.3, y); rim(dxa, dzn, qxa, dzn, y); rim(qxb, dzn, dxb, dzn, y);
      rim(qxa, dzp, qxa, dzn, y); rim(qxb, dzp, qxb, dzn, y); rim(qxa, dzp, qxb, dzp, y); }
  }

  // window monitors on the roof decks: pale boxes with a ring of small windows under a flat slate roof
  function monitor(x0, x1, z0, z1, y) {
    const ring = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], top = y + 1.55;
    for (let i = 0; i < 4; i++) {
      const fr = face(ring[i], ring[(i + 1) % 4]), L = fr.L, n = Math.max(1, Math.floor((L - 0.3) / 1.05)), sp = (L - 0.3) / n, holes = [];
      for (let k = 0; k < n; k++) holes.push({ u: 0.15 + sp * (k + 0.5), w: sp - 0.24, y0: y + 0.35, y1: y + 1.22 });
      const sh = shapeOf([[0, y - 0.05], [L, y - 0.05], [L, top], [0, top]]); for (const h of holes) sh.holes.push(pathOf(holePts(h)));
      const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); tint(Tr, DORM); addG(Tr, g);
      flat(Gl, fr, [[0.1, y + 0.25], [L - 0.1, y + 0.25], [L - 0.1, y + 1.32], [0.1, y + 1.32]], 0.08);
    }
    Rf.g.push(kit.box(x1 - x0 + 0.36, 0.14, z1 - z0 + 0.36, (x0 + x1) / 2, top, (z0 + z1) / 2));
  }
  monitor(74.2, 86.6, -403.2, -398.6, DECK_N);
  monitor(101.4, 113.6, -403.2, -398.6, DECK_N);
  monitor(89.4, 98.6, -413.6, -405.5, DECK_N);
  monitor(75.2, 90.3, -384.4, -379.4, DECK_S);
  monitor(96.3, 111.4, -384.4, -379.4, DECK_S);

  // ---------------------------------------------------------------- chimneys, ventilators, flagpole
  for (const x of [73.1, 113.3]) {
    box(Bk, 1.3, 2.6, 0.95, x, DECK_S - 0.3, -381.9);
    tint(Tr, LIME); box(Tr, 1.5, 0.22, 1.15, x, DECK_S + 2.3, -381.9); box(Tr, 1.25, 0.1, 0.9, x, DECK_S + 2.52, -381.9);
  }
  for (const x of [79.0, 94.0, 109.0]) {
    const z = -393.6;
    box(Bk, 1.1, 2.6, 1.1, x, DECK_N - 0.2, z);
    tint(Tr, LIME); box(Tr, 1.3, 0.18, 1.3, x, DECK_N + 2.4, z);
    Rf.g.push(kit.cyl(0.3, 0.3, 0.45, x, DECK_N + 2.58, z, 8));
    Rf.g.push(new THREE.LatheGeometry([[0.72, 0], [0.7, 0.1], [0.56, 0.32], [0.3, 0.5], [0.02, 0.57]].map(([r, y]) => new THREE.Vector2(r, y)), 10).translate(x, DECK_N + 2.98, z));
  }
  tint(Tr, PAINT);
  { const x = (PX0 + PX1) / 2, z = -381.9;
    addG(Tr, kit.cyl(0.035, 0.065, 8.6, x, DECK_S, z, 6));
    addG(Tr, new THREE.SphereGeometry(0.12, 8, 6).translate(x, DECK_S + 8.7, z));
    tint(Tr, LIME); addG(Tr, kit.box(0.5, 0.25, 0.5, x, DECK_S, z)); }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w137624124');
  kit.collidePoly(fp && fp.outer && fp.outer.length > 3 ? fp.outer : FULL, DECK_S);

  const brick = kit.material({ color: '#573a33', kind: 0, top: '#5a3d35', y0: 2, y1: 18, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#59616a', kind: 6, top: '#646c74', y0: 17, y1: 24 });
  const fin = (M, col = true) => {
    if (M.t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); M.g.push(g);
    }
    for (const g of M.g) { if (!col && g.attributes.color) g.deleteAttribute('color'); if (!g.attributes.normal) g.computeVertexNormals(); }
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl, false), glass), kit.merge(fin(Rf, false), slate));
  return { object: group };
}
