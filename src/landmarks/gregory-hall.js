// Gregory Hall (1940), at the south-west corner of the Main Quad between Lincoln Hall and Foellinger Auditorium.
// Georgian Revival in red brick with limestone trim, on an E-shaped plan: a long south range with end pavilions
// projecting 5 m, and three wings running north round two narrow light courts that open to the north.
// Modelled: limestone water table, a belt course at the ground-floor heads with a limestone keystone over every
// ground-floor window, a sill course under the third floor, a limestone cornice under the attic storey and a
// heavier top cornice; white paired sash windows (short upper sashes, tall lower ones) in real openings with limestone
// sills; rusticated brick quoins (recessed horizontal bands) at the pavilion and wing corners; a low grey slate hipped
// roof. South front centre: a projecting entrance pavilion with a rusticated limestone arched surround (keystone and
// console brackets carrying a cornice and a limestone ledge), a fanlight and glazed bronze doors in a deep arched
// vestibule with a hanging lantern, steps with iron railings, a stone-framed window above, brick eyebrow hoods over
// the flanking second-floor windows and oculi in the attic. Smaller arched limestone doorways at the north end of each
// wing.
export const meta = { name: 'Gregory Hall', osm: ['w49898797'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the OSM outline is turned ~0.35 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.006, OX = -77, OZ = 184, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- material buckets (brick and trim carry tints)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk();   // brick, limestone + white paint + bronze, glass + iron, slate
  const tint = (M, hex) => { M.col = rgb(hex); };
  const LIME = '#ddd6c4', PAINT = '#f4f2ec', JOINT = '#7f7a6d', BRONZE = '#4a463f', STEP = '#a9a498';
  const GROOVE = '#9c9494', HOOD = '#dccfcc', WHITE = '#ffffff';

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
  function holePts(h) {
    if (h.circle) { const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.push([h.u + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r]); } return p; }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g); }

  // ---------------------------------------------------------------- plan (local metres) and levels
  const XW = -34.65, XWI = -17.62, XPW = -19.22, XMW = -8.55, XME = 8.95, XEI = 18.55, XE = 34.75;
  const ZNW = -21.6, ZNM = -21.1, ZNE = -21.35, ZCW = 1.8, ZCE = 0.65, ZS = 16.75, ZP = 21.65;
  const EC = (XPW + XEI) / 2, EHW = 6.0, EP = 0.4;          // central entrance pavilion: centre, half width, projection
  const RING = [[XWI, ZNW], [XWI, ZCW], [XMW, ZCW], [XMW, ZNM], [XME, ZNM], [XME, ZCE], [XEI, ZCE], [XEI, ZNE], [XE, ZNE],
    [XE, ZP], [XEI, ZP], [XEI, ZS], [EC + EHW, ZS], [EC + EHW, ZS + EP], [EC - EHW, ZS + EP], [EC - EHW, ZS], [XPW, ZS],
    [XPW, ZP], [XW, ZP], [XW, ZNW]];
  const BT = 1.2, FL = 1.2;                                 // limestone water table / ground floor
  const RG = [2.35, 4.65], RS = [6.5, 8.8], RT = [10.25, 12.25], RA = [14.2, 15.85];   // window rows
  const BELT = [5.25, 5.6], SC = [10.05, 10.25], MC = 12.7, EAVE = 17.5, OV = 0.42;
  const PIT = Math.tan(22 * Math.PI / 180), D = 0.25, WW = 1.6;

  // ---------------------------------------------------------------- walls, windows
  // Brick wall face with openings; each opening gets brick reveals (the sill or sill course covers the bottom one)
  function wall(fr, u0, u1, y0, y1, holes) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); tint(Bk, WHITE); addG(Bk, g);
    for (const h of holes) {
      if (h.bare) continue;
      const p = holePts(h), n = p.length;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = h.circle ? 0 : 1; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], D), fr.P(a[0], a[1], D), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      flat(Gl, fr, p, D);
    }
  }
  // white paired sashes: frame, meeting rail (short upper sash), centre mullion; muntins by detail level
  function sash(fr, h, mun) {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1, t = 0.075, m = 0.055, mw = 0.018;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    tint(Tr, PAINT);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + 0.1); q(a + t, b - t, y1 - t, y1);
    const mr = y1 - (y1 - y0) * 0.4;
    q(a + t, b - t, mr - 0.04, mr + 0.04);
    q(h.u - m, h.u + m, y0, y1);
    if (mun < 1) return;
    const hw = (h.w - 2 * t - 2 * m) / 2, nv = mun >= 2 ? 3 : 2, nl = mun >= 2 ? 3 : 2;
    for (const s of [-1, 1]) for (let k = 1; k < nv; k++) { const uc = (s < 0 ? a + t : h.u + m) + hw * k / nv; q(uc - mw, uc + mw, y0, y1); }
    const yu = (mr + y1 - t) / 2; q(a + t, b - t, yu - mw, yu + mw);
    for (let k = 1; k < nl; k++) { const yc = y0 + 0.1 + (mr - y0 - 0.1) * k / nl; q(a + t, b - t, yc - mw, yc + mw); }
  }
  // a window: opening + sash + limestone sill (+ keystone up into the belt course)
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1 }; holes.push(h);
    sash(fr, h, o.mun ?? 2);
    tint(Tr, LIME);
    if (o.sill !== false) pr(Tr, fr, u - w / 2 - 0.09, u + w / 2 + 0.09, y0 - 0.11, y0 + 0.03, 0.08, D, o.cheap ? 'ft' : 'ftb');
    if (o.key) pr(Tr, fr, u - 0.19, u + 0.19, y1 - 0.03, BELT[0] + 0.03, 0.05, 0, 'fblr');
    return h;
  }
  // a whole elevation: bays at us (four storeys), extra openings via o.extra, then the brick face
  function facade(fr, L, us, o = {}) {
    const holes = [], c = !!o.cheap, w = c ? 1.45 : WW;
    for (const u of us) {
      if (u !== o.door) win(fr, holes, u, ...RG, w, { mun: c ? 0 : 2, key: !c, cheap: c });
      if (u !== o.skip2) win(fr, holes, u, ...RS, w, { mun: c ? 0 : 1, cheap: c });
      win(fr, holes, u, ...RT, w, { mun: c ? 0 : 1, sill: false });
      if (!(o.oculi || []).includes(u)) win(fr, holes, u, ...RA, w - 0.2, { mun: 0, cheap: true });
    }
    if (o.extra) o.extra(holes);
    wall(fr, 0, L, BT - 0.15, EAVE - 0.05, holes);
  }
  const bays = (L, n, s) => Array.from({ length: n }, (_, k) => +(L / 2 + (k - (n - 1) / 2) * s).toFixed(3));

  // rusticated brick quoins: recessed horizontal bands (dark, 3 cm proud strips) wrapping a convex corner.
  // nA, nB: outward normals [nx, nz] of the two faces; LB caps the band length on face B (short returns)
  function quoin(x, z, nA, nB, LB = 9) {
    tint(Bk, GROOVE);
    const p = 0.03, h = 0.07;
    let i = 0;
    for (let y = BT + 0.42; y < MC - 0.12; y += 0.46, i++) {
      if ((y + h > BELT[0] - 0.03 && y < BELT[1] + 0.03) || (y + h > SC[0] - 0.03 && y < SC[1] + 0.03)) continue;
      const L = i % 2 ? 0.9 : 0.62;
      for (const [n, m, Lm] of [[nA, nB, L], [nB, nA, Math.min(L, LB)]]) {
        const s = [x + n[0] * p + m[0] * p, z + n[1] * p + m[1] * p], e = [x - m[0] * Lm + n[0] * p, z - m[1] * Lm + n[1] * p];
        quad(Bk, [s[0], y, s[1]], [e[0], y, e[1]], [e[0], y + h, e[1]], [s[0], y + h, s[1]], [n[0], 0, n[1]]);
      }
    }
    tint(Bk, WHITE);
  }

  // arched limestone doorway with steps; main = the rusticated south entrance
  function entrance(fr, holes, u, main) {
    const r = main ? 1.15 : 0.95, ys = main ? 3.75 : 3.7, SW = main ? 2.4 : 1.55, SP = main ? 0.3 : 0.16, DD = main ? 0.95 : 0.45;
    const YC = BELT[0];
    holes.push({ u, w: 2 * r + 0.16, y0: FL, y1: ys, arch: true, bare: true });   // hidden behind the surround
    tint(Tr, LIME);
    // surround face (a U round the opening) and its outer sides
    const arc = (rad, n = 12) => { const o = []; for (let i = 0; i <= n; i++) { const t = Math.PI - i / n * Math.PI; o.push([u + Math.cos(t) * rad, ys + Math.sin(t) * rad]); } return o; };
    // main: channelled courses whose outer ends alternate long and short (the stepped edge in the photo)
    const CB = main ? [0, 0.55, 1.07, 1.59, 2.11, 2.63, 3.15, 3.67, 4.19, 4.71, YC] : [0, YC];
    const ow = (k) => (main && k % 2 ? SW - 0.2 : SW);
    const L = [], R = [];
    for (let k = 0; k < CB.length - 1; k++) { R.push([u + ow(k), CB[k]], [u + ow(k), CB[k + 1]]); L.push([u - ow(k), CB[k]], [u - ow(k), CB[k + 1]]); }
    flat(Tr, fr, [[u - r, 0], ...arc(r), [u + r, 0], ...R, ...L.reverse()], -SP);
    for (let k = 0; k < CB.length - 1; k++) {
      pr(Tr, fr, u - ow(k), u + ow(k), CB[k], CB[k + 1], SP, 0, 'lr');
      if (k && ow(k) !== ow(k - 1)) for (const s of [-1, 1]) {      // ledge where a long block sits over a short one or under it
        const a = u + s * ow(k), b = u + s * ow(k - 1), y = CB[k], up = ow(k) < ow(k - 1);
        quad(Tr, fr.P(a, y, -SP), fr.P(b, y, -SP), fr.P(b, y, 0), fr.P(a, y, 0), [0, up ? 1 : -1, 0]);
      }
    }
    // intrados: jambs and arch soffit back to the doors
    for (const s of [-1, 1]) quad(Tr, fr.P(u + s * r, FL, -SP), fr.P(u + s * r, ys, -SP), fr.P(u + s * r, ys, DD), fr.P(u + s * r, FL, DD), [-s * fr.d[0], 0, -s * fr.d[2]]);
    const A = arc(r);
    for (let i = 0; i < A.length - 1; i++) {
      const a = A[i], b = A[i + 1], mu = (a[0] + b[0]) / 2 - u, my = (a[1] + b[1]) / 2 - ys;
      quad(Tr, fr.P(a[0], a[1], -SP), fr.P(b[0], b[1], -SP), fr.P(b[0], b[1], DD), fr.P(a[0], a[1], DD), [-fr.d[0] * mu, -my, -fr.d[2] * mu]);
    }
    // joints: channelled courses on the piers, radiating voussoir joints (main); keystone
    if (main) {
      // smooth archivolt band round the arch
      const AV = 0.32, a0 = arc(r), a1 = arc(r + AV);
      flat(Tr, fr, [...a1, ...a0.slice().reverse()], -SP - 0.04);
      for (let i = 0; i < a1.length - 1; i++) {
        const a = a1[i], b = a1[i + 1], mu = (a[0] + b[0]) / 2 - u, my = (a[1] + b[1]) / 2 - ys;
        quad(Tr, fr.P(a[0], a[1], -SP), fr.P(b[0], b[1], -SP), fr.P(b[0], b[1], -SP - 0.04), fr.P(a[0], a[1], -SP - 0.04), [fr.d[0] * mu, my, fr.d[2] * mu]);
      }
      tint(Tr, JOINT);
      const rV = r + 0.8, jh = 0.055;
      for (let k = 1; k < CB.length - 1; k++) if (CB[k] < ys) for (const s of [-1, 1]) {
        const y = CB[k] - jh / 2, ua = u + s * (y > ys ? Math.sqrt(Math.max(0, rV * rV - (y - ys) * (y - ys))) : r + 0.02), ub = u + s * (Math.min(ow(k), ow(k - 1)) + 0.01);
        quad(Tr, fr.P(ua, y, -SP - 0.03), fr.P(ub, y, -SP - 0.03), fr.P(ub, y + jh, -SP - 0.03), fr.P(ua, y + jh, -SP - 0.03), fr.n);
      }
      for (const t of [1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7]) {
        const ang = t * Math.PI, c = Math.cos(ang), s = Math.sin(ang), ww = 0.026;
        const r1 = Math.min((SW - 0.2) / Math.max(Math.abs(c), 1e-3), (YC - ys - 0.03) / s);   // out to the edge of the stonework
        const r0 = r + AV;
        const pa = [u + c * r0 - s * ww, ys + s * r0 + c * ww], pb = [u + c * r1 - s * ww, ys + s * r1 + c * ww];
        const pc = [u + c * r1 + s * ww, ys + s * r1 - c * ww], pd = [u + c * r0 + s * ww, ys + s * r0 - c * ww];
        quad(Tr, fr.P(...pa, -SP - 0.03), fr.P(...pb, -SP - 0.03), fr.P(...pc, -SP - 0.03), fr.P(...pd, -SP - 0.03), fr.n);
      }
      tint(Tr, LIME);
    }
    pr(Tr, fr, u - 0.2, u + 0.2, ys + r - 0.14, YC, SP + (main ? 0.16 : 0.08), -SP, 'fblr');
    // cornice over the doorway, at the belt course
    if (main) {
      for (const s of [-1, 1]) pr(Tr, fr, u + s * (SW - 0.32) - 0.17, u + s * (SW - 0.32) + 0.17, YC - 0.72, YC, SP + 0.2, -SP, 'fblr');  // consoles
      pr(Tr, fr, u - SW - 0.12, u + SW + 0.12, YC, YC + 0.2, SP + 0.24, 0, 'ftblr');
      pr(Tr, fr, u - SW - 0.26, u + SW + 0.26, YC + 0.2, YC + 0.44, SP + 0.42, 0, 'ftblr');
    } else pr(Tr, fr, u - SW - 0.12, u + SW + 0.12, YC, YC + 0.3, SP + 0.22, 0, 'ftblr');
    // doors and fanlight in bronze, deep in the vestibule
    flat(Gl, fr, holePts({ u, w: 2 * r, y0: FL, y1: ys, arch: true }), DD);
    tint(Tr, BRONZE);
    const dq = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, DD - 0.03), fr.P(u1, v0, DD - 0.03), fr.P(u1, v1, DD - 0.03), fr.P(u0, v1, DD - 0.03), fr.n);
    dq(u - r, u - r + 0.09, FL, ys); dq(u + r - 0.09, u + r, FL, ys); dq(u - r, u + r, ys - 0.07, ys + 0.07);
    dq(u - 0.05, u + 0.05, FL, ys + r);
    dq(u - r, u + r, FL, FL + 0.45);
    for (const s of [-1, 1]) { dq(u + s * r * 0.5 - 0.045, u + s * r * 0.5 + 0.045, FL, ys); dq(u + s * r * 0.5, u + s * r, FL + 1.55, FL + 1.62); }
    for (const t of [0.25, 0.75]) {
      const c = Math.cos(t * Math.PI), s = Math.sin(t * Math.PI), w = 0.03;
      quad(Tr, fr.P(u - s * w, ys + c * w, DD - 0.03), fr.P(u + c * r - s * w, ys + s * r + c * w, DD - 0.03), fr.P(u + c * r + s * w, ys + s * r - c * w, DD - 0.03), fr.P(u + s * w, ys - c * w, DD - 0.03), fr.n);
    }
    // threshold / vestibule floor, then the steps
    tint(Tr, STEP);
    const YT = FL + 0.06;
    quad(Tr, fr.P(u - r, YT, -SP), fr.P(u + r, YT, -SP), fr.P(u + r, YT, DD), fr.P(u - r, YT, DD), [0, 1, 0]);
    const rise = YT / 7;
    const treads = main
      ? [[0.5, 1.5], [0.31, 1.5], [0.31, 1.5], [0.31, 1.5], [0.31, 1.5], [0.85, 1.5], [0.34, 1.95]]
      : [[0.45, r + 0.4], [0.3, r + 0.4], [0.3, r + 0.4], [0.3, r + 0.4], [0.3, r + 0.4], [0.3, r + 0.4], [0.3, r + 0.4]];
    let e = -SP; const edge = [];
    treads.forEach(([run, hw], k) => {
      e -= run; edge.push(e);
      pr(Tr, fr, u - hw, u + hw, 0, YT - k * rise, -e, -SP, 'ftlr');
    });
    // iron railings down the flight
    const kTop = 0, kBot = main ? 4 : 6, hw = treads[1][1] - 0.08;
    for (const s of [-1, 1]) {
      const ur = u + s * hw, yT = YT, yB = YT - kBot * rise, dT = edge[kTop] + 0.12, dB = edge[kBot] + 0.15;
      beam(Gl, fr.P(ur, yT, dT), fr.P(ur, yT + 1.05, dT), 0.07, 0.07);
      beam(Gl, fr.P(ur, yB, dB), fr.P(ur, yB + 0.95, dB), 0.06, 0.06);
      beam(Gl, fr.P(ur, yT + 0.95, dT), fr.P(ur, yB + 0.9, dB), 0.05, 0.05);
      beam(Gl, fr.P(ur, yT + 0.15, dT), fr.P(ur, yB + 0.15, dB), 0.035, 0.035);
      for (const f of [0.33, 0.66]) { const dd = dT + (dB - dT) * f, yy = yT + (yB - yT) * f; beam(Gl, fr.P(ur, yy, dd), fr.P(ur, yy + 0.92, dd), 0.025, 0.025); }
      if (main) addG(Gl, new THREE.SphereGeometry(0.075, 6, 4).translate(...fr.P(ur, yT + 1.12, dT)));
    }
    // collision over the steps
    const cs = [fr.P(u - treads[treads.length - 1][1], 0, edge[edge.length - 1]), fr.P(u + treads[treads.length - 1][1], 0, -SP)];
    colBox(Math.min(cs[0][0], cs[1][0]), Math.max(cs[0][0], cs[1][0]), Math.min(cs[0][2], cs[1][2]), Math.max(cs[0][2], cs[1][2]), 1.1);
    if (main) {
      // hanging lantern in the vestibule
      const lp = fr.P(u, 0, DD * 0.35);
      beam(Gl, [lp[0], ys + r - 0.02, lp[2]], [lp[0], ys + 0.35, lp[2]], 0.025, 0.025);
      addG(Gl, kit.cyl(0.15, 0.11, 0.42, lp[0], ys - 0.1, lp[2], 6)); kit.lamp(lp[0], ys + 0.11, lp[2], 0.3, 30);
      addG(Gl, kit.cyl(0.02, 0.19, 0.16, lp[0], ys + 0.32, lp[2], 6));
      // limestone ledge on the cornice, and the stone-framed window above it
      tint(Tr, LIME);
      const yL = YC + 1.0;
      pr(Tr, fr, u - 1.62, u + 1.62, YC + 0.44, yL, SP + 0.08, D, 'ftlr');
      win(fr, holes, u, yL, RS[1], WW, { mun: 2, sill: false });
      tint(Tr, LIME);
      for (const s of [-1, 1]) pr(Tr, fr, u + s * (WW / 2 + 0.21) - 0.21, u + s * (WW / 2 + 0.21) + 0.21, yL, RS[1], 0.07, 0, 'flr');
      pr(Tr, fr, u - WW / 2 - 0.52, u + WW / 2 + 0.52, RS[1], RS[1] + 0.4, 0.1, 0, 'ftblr');
    }
  }
  // segmental brick eyebrow hood with limestone springers over a window whose head is at y
  function hood(fr, u, y) {
    const half = WW / 2 + 0.22, rise = 0.26, R = (half * half + rise * rise) / (2 * rise), cy = y + 0.12 + rise - R, R1 = R + 0.3;
    const a0 = Math.asin(half / R), n = 8, inner = [], outer = [];
    for (let i = 0; i <= n; i++) { const t = -a0 + 2 * a0 * i / n; inner.push([u + Math.sin(t) * R, cy + Math.cos(t) * R]); outer.push([u + Math.sin(t) * R1, cy + Math.cos(t) * R1]); }
    tint(Bk, HOOD);
    flat(Bk, fr, [...inner, ...outer.reverse()], -0.06);
    for (let i = 0; i < n; i++) { const a = inner[i], b = inner[i + 1]; quad(Bk, fr.P(a[0], a[1], -0.06), fr.P(b[0], b[1], -0.06), fr.P(b[0], b[1]), fr.P(a[0], a[1]), [0, -1, 0]); }
    tint(Bk, WHITE); tint(Tr, LIME);
    for (const s of [-1, 1]) pr(Tr, fr, u + s * (half + 0.12) - 0.2, u + s * (half + 0.12) + 0.2, y + 0.05, y + 0.45, 0.08, 0, 'ftblr');
  }
  // oculus with a limestone ring and a white cross bar
  function oculus(fr, holes, u, y, rr) {
    holes.push({ circle: true, u, y, r: rr });
    const sh = shapeOf(holePts({ circle: true, u, y, r: rr + 0.22 }));
    sh.holes.push(new THREE.Path(holePts({ circle: true, u, y, r: rr }).map(([a, b]) => new THREE.Vector2(a, b))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, 0.05); g.applyMatrix4(fr.m); tint(Tr, LIME); addG(Tr, g);
    tint(Tr, PAINT);
    const dep = D - 0.03, q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    q(u - rr, u + rr, y - 0.03, y + 0.03); q(u - 0.03, u + 0.03, y - rr, y + rr);
    tint(Tr, LIME); pr(Tr, fr, u - 0.13, u + 0.13, y + rr - 0.05, y + rr + 0.3, 0.08, 0, 'fblr');
  }

  // ---------------------------------------------------------------- the elevations
  const NB = (L) => { const c = L / 2; return { us: [c - 5.9, c - 2.95, c, c + 2.95, c + 5.9].map(v => +v.toFixed(3)), c }; };
  // west (Wright Street) side, 10 bays
  facade(frame(XW, ZNW, -1, 0), ZP - ZNW, bays(ZP - ZNW, 10, 4.0));
  // west pavilion: south front and its short east return
  facade(frame(XW, ZP, 0, 1), XPW - XW, bays(XPW - XW, 4, 3.4));
  facade(frame(XPW, ZP, 1, 0), ZP - ZS, [2.55]);
  // south range either side of the entrance pavilion
  facade(frame(XPW, ZS, 0, 1), EC - EHW - XPW, bays(EC - EHW - XPW, 3, 3.75));
  facade(frame(EC + EHW, ZS, 0, 1), XEI - EC - EHW, bays(XEI - EC - EHW, 3, 3.75));
  // entrance pavilion: returns and front
  wall(frame(EC - EHW, ZS, -1, 0), 0, EP, BT - 0.15, EAVE - 0.05, []);
  wall(frame(EC + EHW, ZS + EP, 1, 0), 0, EP, BT - 0.15, EAVE - 0.05, []);
  {
    const fr = frame(EC - EHW, ZS + EP, 0, 1), us = [EHW - 3.75, EHW, EHW + 3.75];
    facade(fr, 2 * EHW, us, {
      door: EHW, skip2: EHW, oculi: [us[0], us[2]],
      extra: (holes) => {
        entrance(fr, holes, EHW, true);
        for (const u of [us[0], us[2]]) { hood(fr, u, RS[1]); oculus(fr, holes, u, (RA[0] + RA[1]) / 2, 0.6); }
      },
    });
  }
  // east pavilion: west return and south front
  facade(frame(XEI, ZS, -1, 0), ZP - ZS, [ZP - ZS - 2.55]);
  facade(frame(XEI, ZP, 0, 1), XE - XEI, bays(XE - XEI, 4, 3.4));
  // east side (towards Foellinger), 10 bays
  facade(frame(XE, ZP, 1, 0), ZP - ZNE, bays(ZP - ZNE, 10, 4.0));
  // north ends of the three wings, each with a doorway; the court walls (plainer)
  for (const [px, pz, L] of [[XE, ZNE, XE - XEI], [XME, ZNM, XME - XMW], [XWI, ZNW, XWI - XW]]) {
    const fr = frame(px, pz, 0, -1), { us, c } = NB(L);
    facade(fr, L, us, { door: c, extra: (holes) => entrance(fr, holes, c, false) });
  }
  facade(frame(XEI, ZNE, -1, 0), ZCE - ZNE, bays(ZCE - ZNE, 4, 4.3), { cheap: true });
  facade(frame(XEI, ZCE, 0, -1), XEI - XME, [(XEI - XME) / 2], { cheap: true });
  facade(frame(XME, ZCE, 1, 0), ZCE - ZNM, bays(ZCE - ZNM, 4, 4.3), { cheap: true });
  facade(frame(XMW, ZNM, -1, 0), ZCW - ZNM, bays(ZCW - ZNM, 4, 4.3), { cheap: true });
  facade(frame(XMW, ZCW, 0, -1), XMW - XWI, [(XMW - XWI) / 2], { cheap: true });
  facade(frame(XWI, ZCW, 1, 0), ZCW - ZNW, bays(ZCW - ZNW, 4, 4.3), { cheap: true });

  // quoins at the pavilion and wing corners
  const N = [0, -1], S = [0, 1], E = [1, 0], Wn = [-1, 0];
  for (const [x, z, a, b, lb] of [
    [XW, ZNW, N, Wn], [XWI, ZNW, N, E], [XMW, ZNM, N, Wn], [XME, ZNM, N, E], [XEI, ZNE, N, Wn], [XE, ZNE, N, E],
    [XE, ZP, S, E], [XEI, ZP, S, Wn], [XPW, ZP, S, E], [XW, ZP, S, Wn],
    [EC - EHW, ZS + EP, S, Wn, EP], [EC + EHW, ZS + EP, S, E, EP]]) quoin(x, z, a, b, lb);

  // ---------------------------------------------------------------- limestone bands and cornices (wrap the whole plan)
  const ext = (M, y0, y1, off, hex) => { tint(M, hex); addG(M, kit.extrude(kit.offset(RING, off), y0, y1)); };
  ext(Tr, 0, BT - 0.1, 0.08, LIME);                 // water table
  ext(Tr, BT - 0.1, BT + 0.02, 0.12, LIME);
  ext(Tr, BELT[0], BELT[1], 0.08, LIME);            // belt course
  ext(Tr, SC[0], SC[1], 0.07, LIME);                // third-floor sill course
  ext(Tr, MC, MC + 0.22, 0.05, LIME);               // cornice under the attic storey
  ext(Tr, MC + 0.22, MC + 0.52, 0.22, LIME);
  ext(Tr, MC + 0.52, MC + 0.62, 0.12, LIME);
  ext(Tr, EAVE - 0.8, EAVE - 0.55, 0.05, LIME);     // top cornice
  ext(Tr, EAVE - 0.55, EAVE - 0.3, 0.2, LIME);
  ext(Tr, EAVE - 0.3, EAVE, OV, LIME);

  // ---------------------------------------------------------------- low hipped slate roofs (one per block; they meet in valleys)
  function hip(x0, x1, z0, z1) {
    const y = EAVE, w = x1 - x0, d = z1 - z0;
    if (w >= d) {
      const r = d / 2, yr = y + r * PIT, zc = (z0 + z1) / 2, a = [x0 + r, yr, zc], b = [x1 - r, yr, zc];
      quad(Rf, [x0, y, z1], [x1, y, z1], b, a, [0, 1, 1]); quad(Rf, [x1, y, z0], [x0, y, z0], a, b, [0, 1, -1]);
      tri(Rf, [x0, y, z0], [x0, y, z1], a, [-1, 1, 0]); tri(Rf, [x1, y, z1], [x1, y, z0], b, [1, 1, 0]);
    } else {
      const r = w / 2, yr = y + r * PIT, xc = (x0 + x1) / 2, a = [xc, yr, z0 + r], b = [xc, yr, z1 - r];
      quad(Rf, [x1, y, z0], [x1, y, z1], b, a, [1, 1, 0]); quad(Rf, [x0, y, z1], [x0, y, z0], a, b, [-1, 1, 0]);
      tri(Rf, [x0, y, z0], [x1, y, z0], a, [0, 1, -1]); tri(Rf, [x1, y, z1], [x0, y, z1], b, [0, 1, 1]);
    }
  }
  const O = OV;
  hip(XW - O, XWI + O, ZNW - O, ZS + O);            // west wing
  hip(XW - O, XPW + O, ZCW - O, ZP + O);            // west pavilion
  hip(XMW - O, XME + O, ZNM - O, ZS + O);           // middle wing
  hip(XEI - O, XE + O, ZNE - O, ZP + O);            // east wing and pavilion
  hip(XW - O, XME + O, ZCW - O, ZS + O);            // south range, west half
  hip(XMW - O, XE + O, ZCE - O, ZS + O);            // south range, east half
  hip(EC - EHW - O, EC + EHW + O, 2.5, ZS + EP + O); // entrance pavilion
  // two brick chimneys on the ridges
  for (const [x, z] of [[XW + 8.5, -6], [XEI + 8.1, -6]]) {
    tint(Bk, WHITE); addG(Bk, kit.box(1.5, 3.2, 0.9, x, EAVE + 2.0, z));
    tint(Tr, LIME); addG(Tr, kit.box(1.7, 0.2, 1.1, x, EAVE + 5.2, z));
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w49898797');
  kit.collidePoly(fp && fp.outer && fp.outer.length > 3 ? fp.outer : RING.map(([x, z]) => W(x, z)), EAVE + 4);

  const brick = kit.material({ color: '#7f4436', kind: 0, top: '#874b3c', y0: 2, y1: 18, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const slate = kit.material({ color: '#555c63', kind: 6, top: '#60686f', y0: 17.5, y1: 22 });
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
