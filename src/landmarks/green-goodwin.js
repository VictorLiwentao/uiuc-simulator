// Green Street / Gregory Street residence halls and their neighbours, east of the Quad in Urbana.
// Daniels Hall (graduate residence hall, 1010 W Green St, named 1964): a cluster of 1960s red-brick blocks round a
// courtyard. The tall north slab (eight storeys) and the Green Street range (five) are a grid of continuous brick piers
// with recessed dark windows over pale precast spandrel panels; the slab ends in a taller stair tower and carries a brick
// penthouse. The three-to-four-storey wings in lighter brick have punched windows, each over a cream panel, and the
// courtyard face of the west wing opens in a glass ground floor. Main entrance on the west wing: a flat canopy with a
// deep white fascia on square brick piers, a ramp with black railings, globe lamp posts and a paved forecourt with
// planters and columnar trees; brick-paved courtyard with round concrete picnic tables and seat walls.
// Hendrick House (904 W Green St, private certified residence hall): a twelve-storey orange-brick tower with stacked
// black-glass corner bays and recessed black-glass slots (red accent bands on the top floors), joined by a two-storey
// link with a roof garden and a long black porte-cochere canopy to a seven-storey block whose recessed facades are a
// grid of brick piers, dark windows and buff spandrels between blank brick pylons; "HENDRICK HOUSE" high on the
// south-east pylon, a monument sign, hedges and low brick walls.
// Astronomy Building (1002 W Green St), Environmental Health and Safety Building (101 S Gregory St) and Plant Services
// Building - Northeast: no usable photos were found; massing, roof forms and heights follow aerial imagery (a brick
// block under a mansard roof with dormers; a two-storey brick block under a grey gable roof; a one-storey high-bay
// service shed with overhead doors), detailed in the same campus brick language.
import { drawDoor } from './door-kit.js';
import { GROUND } from '../layers.js';
export const meta = { name: 'Green and Goodwin halls', osm: ['w142439010', 'w142439014', 'w265351154', 'w274712210', 'w1318799335'] };

export function* build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- buckets (one mesh per material) with vertex colour
  const mk = () => ({ g: [], t: [], c: [], col: [1, 1, 1] });
  const BR = mk(), TR = mk(), GL = mk(), MT = mk(), RF = mk();   // brick, precast/concrete/paint, glass, metal, roofing
  const C3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const paint = (M, hex) => { M.col = C3(hex); };

  // each building is built axis-aligned in its own local frame (origin OX,OZ, turned PHI like the OSM outline)
  let XF = new THREE.Matrix4(), OX = 0, OZ = 0, cP = 1, sP = 0;
  function site(ox, oz, phi) { OX = ox; OZ = oz; cP = Math.cos(phi); sP = Math.sin(phi); XF = new THREE.Matrix4().makeRotationY(phi).setPosition(ox, 0, oz); }
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const tp = (p) => { const [x, z] = W(p[0], p[2]); return [x, p[1], z]; };
  function put(M, g) {
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(XF);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(M.col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    M.g.push(g);
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) { const t = b; b = c; c = t; }
    M.t.push(...tp(a), ...tp(b), ...tp(c)); M.c.push(...M.col, ...M.col, ...M.col);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const box = (M, w, h, d, x, y, z) => put(M, kit.box(w, h, d, x, y, z));
  const bx = (M, x0, x1, y0, y1, z0, z1) => put(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, r0, r1, h, x, y, z, seg = 10, open = false) => put(M, kit.cyl(r0, r1, h, x, y, z, seg, open));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ext = (M, ring, y0, y1, off = 0, holes = []) => put(M, kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1, holes));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); put(M, g);
  }
  // world-space planting and collision
  const tree = (x, z, h, kind = 'orn') => { const [wx, wz] = W(x, z); kit.tree(wx, 0, wz, h, kind); };
  const shrub = (x, y, z, h, w, tint) => { const [wx, wz] = W(x, z); kit.shrub(wx, y, wz, h, w, tint); };
  const hedge = (x0, z0, x1, z1, h, step = 0.9, tint = [0.88, 0.96, 0.86]) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step));
    for (let i = 0; i <= n; i++) { const t = i / n; shrub(x0 + (x1 - x0) * t, 0.03, z0 + (z1 - z0) * t, h + Math.sin(i * 1.9) * 0.06, step * 1.25, tint); }
  };
  const solid = (ring, h) => kit.collidePoly(ring.map(([x, z]) => W(x, z)), h);

  // ---------------------------------------------------------------- wall-plane helpers (after english-building.js)
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal; u runs along the wall.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep], d: [dx, 0, dz] };
  }
  const faces = (x0, x1, z0, z1) => ({
    S: { fr: frame(x0, z1, 0, 1), L: x1 - x0 }, N: { fr: frame(x1, z0, 0, -1), L: x1 - x0 },
    E: { fr: frame(x1, z1, 1, 0), L: z1 - z0 }, W: { fr: frame(x0, z0, -1, 0), L: z1 - z0 },
  });
  // box in wall space centred on u, from y0 up h; its front face dF and back face dB metres behind the wall plane
  function dbox(M, fr, u, y0, w, h, dF, dB) {
    const g = new THREE.BoxGeometry(w, h, dB - dF); g.translate(u, y0 + h / 2, -(dF + dB) / 2); g.applyMatrix4(fr.m); put(M, g);
  }
  const face = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // brick wall face with rectangular openings: brick reveals, glass at depth D
  function wall(fr, u0, u1, y0, y1, holes, D = 0.22) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); put(BR, g);
    for (const h of holes) {
      const p = holePts(h), dd = h.D ?? D;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const hint = [fr.d[0] * (h.u - mu), (h.y0 + h.y1) / 2 - my, fr.d[2] * (h.u - mu)];
        quad(h.rev || BR, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), hint);
      }
      if (!h.noGlass) face(GL, fr, h.u - h.w / 2, h.u + h.w / 2, h.y0, h.y1, dd);
    }
  }
  // a plain window in a hole list: dark frame, a mullion and a transom, a precast sill
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const D = o.D ?? 0.22;
    holes.push({ u, w, y0, y1, D });
    paint(MT, o.frame ?? '#2b2825');
    dbox(MT, fr, u, y0, w, 0.07, D - 0.07, D - 0.005);
    dbox(MT, fr, u, y1 - 0.07, w, 0.07, D - 0.07, D - 0.005);
    if (o.mull !== false) dbox(MT, fr, u, y0, 0.06, y1 - y0, D - 0.06, D - 0.005);
    if (o.transom) dbox(MT, fr, u, o.transom, w, 0.06, D - 0.06, D - 0.005);
    if (o.sill !== false) { paint(TR, o.sillCol ?? '#cfc8b8'); dbox(TR, fr, u, y0 - 0.1, w + 0.12, 0.1, -0.06, 0.02); }
  }
  // the shared door set, w x h round u, its glass 'dep' behind the wall plane
  const doors = (fr, u, dep, w, h, y = 0) => drawDoor({ w, h, y0: y, leaf: 2.2, pull: 'bar' }, u, dep, (role, u0, u1, y0, y1, d0, d1) => {
    if (role === 'glass') return face(GL, fr, u0, u1, y0, y1, d0);
    paint(MT, role === 'pull' ? '#c6cacc' : '#2b2826'); dbox(MT, fr, (u0 + u1) / 2, y0, u1 - u0, y1 - y0, d0, d1);
  });
  // Daniels-wing unit: one opening, a cream panel below and a 2 x 2 window above
  function unit(fr, holes, u, y0, ym, y1, w, panel) {
    const D = 0.2;
    holes.push({ u, w, y0, y1, D });
    paint(TR, panel); face(TR, fr, u - w / 2, u + w / 2, y0, ym, D - 0.03);
    paint(MT, '#d3d3cd');
    dbox(MT, fr, u, ym - 0.04, w, 0.08, D - 0.08, D - 0.005);
    dbox(MT, fr, u, ym, 0.06, y1 - ym, D - 0.06, D - 0.005);
    dbox(MT, fr, u, (ym + y1) / 2, w, 0.05, D - 0.06, D - 0.005);
    dbox(MT, fr, u, y1 - 0.06, w, 0.06, D - 0.07, D - 0.005);
  }
  // Pier-and-spandrel grid (1960s slab): continuous brick piers, glass recessed D, precast spandrels sd behind the piers.
  // rows: [[sill, head], ...] window bands between yb and yt; the band above the last head is brick if topBrick.
  function grid(fr, u0, u1, n, rows, o) {
    const pw = o.pw ?? 1.0, D = o.D ?? 0.32, sd = o.sd ?? 0.08, yb = o.yb ?? 0, yt = o.yt;
    face(GL, fr, u0, u1, yb, yt, D);
    const step = (u1 - u0 - pw) / n;
    for (let k = 0; k <= n; k++) dbox(BR, fr, u0 + pw / 2 + k * step, yb, pw, yt - yb, 0, D + 0.02);
    const bands = []; let y = yb;
    for (const [s, h] of rows) { if (s - y > 0.01) bands.push([y, s]); y = h; }
    paint(TR, o.span);
    for (const [a, b] of bands) dbox(TR, fr, (u0 + u1) / 2, a, u1 - u0 - 0.1, b - a, sd, D);
    if (yt - y > 0.01) { if (o.topBrick) dbox(BR, fr, (u0 + u1) / 2, y, u1 - u0 - 0.04, yt - y, 0, D); else dbox(TR, fr, (u0 + u1) / 2, y, u1 - u0 - 0.1, yt - y, sd, D); }
    paint(MT, o.frame ?? '#2a2724');
    for (let k = 0; k < n; k++) {
      const uc = u0 + pw / 2 + (k + 0.5) * step;
      if (o.mull !== false) dbox(MT, fr, uc, yb, 0.08, yt - yb, D - 0.07, D - 0.01);
      if (o.mull2) for (const s of [-1, 1]) dbox(MT, fr, uc + s * (step - pw) / 4, yb, 0.05, yt - yb, D - 0.06, D - 0.01);
    }
    if (o.transom !== false) for (const [s, h] of rows) {
      const t = o.transomAt ? s + (h - s) * o.transomAt : (s + h) / 2;
      dbox(MT, fr, (u0 + u1) / 2, t - 0.03, u1 - u0 - 0.1, 0.06, D - 0.07, D - 0.01);
    }
  }
  // flat roof: membrane inside, coping band round the edge
  function roof(ring, y, cope = '#cfcbc2', memb = '#7d7c78') {
    paint(TR, memb); ext(TR, ring, y - 0.7, y - 0.12, -0.02);
    paint(MT, cope); put(MT, kit.extrude(kit.offset(ring, 0.07), y - 0.14, y + 0.06, [kit.offset(ring, -0.3)]));
  }
  // rooftop mechanical unit
  function hvac(x, z, w, d, h, y) {
    paint(MT, '#9a9c9b'); bx(MT, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);
    paint(MT, '#6f7271'); bx(MT, x - w / 2 + 0.15, x + w / 2 - 0.15, y + h, y + h + 0.08, z - d / 2 + 0.15, z + d / 2 - 0.15);
  }
  function lamp(x, z, h = 4.2) {   // black pole with a white globe
    paint(MT, '#1e1f21'); cyl(MT, 0.13, 0.16, 0.5, x, 0, z, 8); cyl(MT, 0.05, 0.07, h - 0.4, x, 0.5, z, 6, true);
    cyl(MT, 0.12, 0.08, 0.14, x, h - 0.05, z, 8);
    paint(TR, '#f2f0ea'); put(TR, new THREE.SphereGeometry(0.3, 10, 7).translate(x, h + 0.33, z)); kit.lamp(...tp([x, h + 0.33, z]), 0.6, 50);
  }
  function bikeRack(x0, z0, x1, z1, n) {
    paint(MT, '#8f9396');
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);   // hoops stand across the row
      const dx = ax ? 0 : 0.4, dz = ax ? 0.4 : 0;
      beam(MT, [x - dx, 0, z - dz], [x - dx, 0.85, z - dz], 0.05, 0.05, [1, 0, 0]);
      beam(MT, [x + dx, 0, z + dz], [x + dx, 0.85, z + dz], 0.05, 0.05, [1, 0, 0]);
      beam(MT, [x - dx, 0.85, z - dz], [x + dx, 0.85, z + dz], 0.05, 0.05);
    }
  }
  function railing(pts, y0s, h = 0.95, post = 1.5) {   // black pipe railing along a polyline; y0s: ground height per point
    paint(MT, '#1c1d1f');
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx_, bz] = pts[i + 1], ya = y0s[i], yb = y0s[i + 1];
      beam(MT, [ax, ya + h, az], [bx_, yb + h, bz], 0.05, 0.05);
      beam(MT, [ax, ya + 0.12, az], [bx_, yb + 0.12, bz], 0.035, 0.035);
      const L = Math.hypot(bx_ - ax, bz - az), n = Math.max(1, Math.round(L / post));
      for (let k = 0; k <= n; k++) { const t = k / n, y = ya + (yb - ya) * t; bx(MT, ax + (bx_ - ax) * t - 0.025, ax + (bx_ - ax) * t + 0.025, y, y + h, az + (bz - az) * t - 0.025, az + (bz - az) * t + 0.025); }
      for (let k = 0; k < n * 6; k++) { const t = (k + 0.5) / (n * 6), y = ya + (yb - ya) * t; bx(MT, ax + (bx_ - ax) * t - 0.012, ax + (bx_ - ax) * t + 0.012, y + 0.12, y + h, az + (bz - az) * t - 0.012, az + (bz - az) * t + 0.012); }
    }
  }
  function picnic(x, z) {   // round precast table with three attached stools
    paint(TR, '#b9a195');
    cyl(TR, 0.62, 0.62, 0.08, x, 0.72, z, 14); cyl(TR, 0.14, 0.2, 0.72, x, 0, z, 8);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + 0.5, sx = x + Math.cos(a) * 0.95, sz = z + Math.sin(a) * 0.95;
      cyl(TR, 0.24, 0.24, 0.07, sx, 0.4, sz, 10); cyl(TR, 0.08, 0.12, 0.4, sx, 0, sz, 6);
    }
  }
  // a small stroke font for lettering read from the photos
  const FONT = {
    A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.38, 0.78, 0.38]],
    C: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0]],
    D: [[0, 0, 0, 1], [0, 1, 0.72, 1], [0, 0, 0.72, 0], [0.96, 0.16, 0.96, 0.84], [0.72, 1, 0.96, 0.84], [0.72, 0, 0.96, 0.16]],
    E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
    I: [[0.5, 0, 0.5, 1]],
    K: [[0, 0, 0, 1], [0, 0.42, 1, 1], [0.32, 0.6, 1, 0]],
    N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]],
    O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]],
    R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0.35, 0.5, 1, 0]],
    S: [[0, 1, 1, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [0, 0, 1, 0]],
    U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]],
  };
  function letters(M, fr, text, uc, yb, hgt, pitch, dep) {
    const lw = Math.min(pitch * 0.74, hgt * 0.7), t = hgt * 0.15;
    let u = uc - pitch * text.length / 2;
    for (const ch of text) {
      const s = FONT[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) {
        let ua = o + x0 * lw, ya = yb + y0 * hgt, ub = o + x1 * lw, yb2 = yb + y1 * hgt;
        let du = ub - ua, dy = yb2 - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
        ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb2 += dy * t / 2;
        const pu = -dy * t / 2, py = du * t / 2;
        quad(M, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb2 - py, dep), fr.P(ub + pu, yb2 + py, dep), fr.n);
      }
      u += pitch;
    }
  }

  // ====================================================================================== DANIELS HALL
  site(466, -402, 0.0175);
  yield;
  {
    const DK = '#4e2f2a', LT = '#74483e', SPAN = '#c3b79d', PANEL = '#d2c49f';
    // ---- north slab: eight storeys, pier-and-spandrel grid, east stair tower, penthouse
    const X0 = -62.75, X1 = 0.85, Z0 = -31.65, Z1 = -19.95, TW = -4.5, HS = 24.25;
    const rows = [[0.75, 2.95]];
    for (let k = 1; k <= 7; k++) { const b = 3.4 + (k - 1) * 2.85; rows.push([b + 0.95, b + 2.55]); }
    const f = faces(X0, X1, Z0, Z1);
    paint(BR, DK);
    grid(f.S.fr, 0, TW - X0, 13, rows, { yt: HS, span: SPAN, topBrick: true, pw: 0.9, frame: '#d3d3cd' });
    yield;
    paint(BR, DK);
    grid(f.N.fr, X1 - TW, X1 - X0, 13, rows, { yt: HS, span: SPAN, topBrick: true, pw: 0.9, frame: '#d3d3cd' });
    yield;
    // west end: brick with two columns of windows
    { const holes = []; paint(BR, DK);
      for (const [s, h] of rows) for (const u of [2.6, 9.1]) win(f.W.fr, holes, u, s + 0.2, h, 1.5, { transom: (s + h) / 2 + 0.1 });
      paint(BR, DK); wall(f.W.fr, 0, f.W.L, 0, HS, holes); }
    yield;
    // stair tower: projects 0.6 m from both long faces, rises above the roof, a column of small windows
    { const tz0 = Z0 - 0.6, tz1 = Z1 + 0.6, TH = 26.5, t = faces(TW, X1 + 0.4, tz0, tz1);
      for (const k of ['S', 'N']) { const holes = []; paint(BR, DK);
        for (const [s, h] of rows) win(t[k].fr, holes, t[k].L / 2, s + 0.35, h - 0.25, 0.9, { mull: false, transom: (s + h) / 2 });
        win(t[k].fr, holes, t[k].L / 2, 24.6, 25.6, 0.9, { mull: false });
        paint(BR, DK); wall(t[k].fr, 0, t[k].L, 0, TH, holes); }
      { const holes = []; paint(BR, DK);
        for (const [s, h] of rows) for (const u of [3.2, t.E.L - 3.2]) win(t.E.fr, holes, u, s + 0.35, h - 0.25, 0.9, { mull: false });
        paint(BR, DK); wall(t.E.fr, 0, t.E.L, 0, TH, holes); }
      paint(BR, DK); wall(t.W.fr, 0, t.W.L, HS - 0.3, TH, []);
      for (const [z0, z1] of [[tz0, Z0], [Z1, tz1]]) { const s = faces(TW, X1 + 0.4, z0, z1); paint(BR, DK); wall(s.W.fr, 0, s.W.L, 0, TH, []); }
      roof(rr(TW, X1 + 0.4, tz0, tz1), TH);
      solid(rr(TW, X1 + 0.4, tz0, tz1), TH); }
    roof(rr(X0, TW, Z0, Z1), HS);
    yield;
    // penthouse and roof plant
    { const p = faces(-24, -13, -29.6, -23.2); paint(BR, DK);
      for (const k of ['S', 'N', 'E', 'W']) wall(p[k].fr, 0, p[k].L, HS - 0.3, HS + 2.8, []);
      paint(MT, '#545753'); dbox(MT, p.S.fr, 5.5, HS + 0.6, 3.2, 1.4, -0.03, 0.05);
      roof(rr(-24, -13, -29.6, -23.2), HS + 2.8); }
    hvac(-40, -26, 3.2, 2.2, 1.4, HS - 0.12); hvac(-48, -27.5, 2.2, 2.2, 1.1, HS - 0.12); hvac(-31, -24, 2.0, 1.6, 1.0, HS - 0.12);
    solid(rr(X0, TW, Z0, Z1), HS);

    yield;
    // ---- west wing: four levels of punched units in lighter brick; the main entrance on its west face
    const WX0 = -16.12, WX1 = -5.88, WZ0 = -19.95, WZ1 = 16.2, HW = 13.2, LV = [0, 3.4, 6.5, 9.6];
    const w = faces(WX0, WX1, WZ0, WZ1);
    const ENT0 = 4.5, ENT1 = 12.5;          // entrance zone along the west face (u = z - WZ0)
    { const holes = [];
      for (let i = 0; ; i++) {
        const u = 1.9 + i * 3.35; if (u > w.W.L - 1.2) break;
        LV.forEach((b, k) => { if (k === 0 && u > ENT0 - 0.6 && u < ENT1 + 0.6) return; unit(w.W.fr, holes, u, b + 0.5, b + 1.25, b + 2.7, 1.65, PANEL); });
      }
      // recessed glazed entrance: two pairs of doors and sidelights
      const eh = { u: (ENT0 + ENT1) / 2, w: ENT1 - ENT0, y0: 0.6, y1: 3.15, D: 1.2 }; holes.push(eh);
      paint(MT, '#2b2826');
      for (const s of [-1, 1]) { dbox(MT, w.W.fr, eh.u + s * 3.96, 0.6, 0.08, 2.55, 1.12, 1.2); dbox(MT, w.W.fr, eh.u + s * 3.12, 2.85, 1.6, 0.08, 1.12, 1.2); }
      doors(w.W.fr, eh.u, 1.18, 4.7, 2.55, 0.6);
      paint(BR, LT); wall(w.W.fr, 0, w.W.L, 0, HW, holes); }
    { const holes = [];       // courtyard face: glass ground floor between concrete piers, units above
      for (let i = 0; ; i++) {
        const u = 1.9 + i * 3.35; if (u > w.E.L - 1.2) break;
        for (const b of LV.slice(1)) unit(w.E.fr, holes, u, b + 0.5, b + 1.25, b + 2.7, 1.65, PANEL);
      }
      holes.push({ u: w.E.L / 2, w: w.E.L - 1.6, y0: 0.35, y1: 2.95, D: 0.45 });
      paint(TR, '#c9c2b2');
      for (let i = 0; i <= 11; i++) dbox(TR, w.E.fr, 0.8 + 0.2 + i * (w.E.L - 2) / 11, 0.35, 0.4, 2.6, 0.02, 0.45);
      paint(MT, '#2b2826'); dbox(MT, w.E.fr, w.E.L / 2, 2.1, w.E.L - 1.6, 0.06, 0.38, 0.44);
      for (let i = 0; i < 11; i++) dbox(MT, w.E.fr, 1.0 + (i + 0.5) * (w.E.L - 2) / 11, 0.35, 0.05, 2.6, 0.38, 0.44);
      paint(BR, LT); wall(w.E.fr, 0, w.E.L, 0, HW, holes); }
    roof(rr(WX0, WX1, WZ0, WZ1), HW, '#dcd8cf');
    solid(rr(WX0, WX1, WZ0, WZ1), HW);
    yield;
    // entrance canopy: flat slab with a deep white fascia on two square brick piers; platform, steps and ramp
    { const cx0 = WX0 - 7.6, cz0 = WZ0 + ENT0 - 1.6, cz1 = WZ0 + ENT1 + 1.6, PL = 0.6;
      paint(TR, '#bdb6a8'); bx(TR, cx0 + 0.4, WX0, 0, PL, cz0, cz1);                       // platform
      for (let i = 1; i <= 4; i++) bx(TR, cx0 + 0.4 - i * 0.34, cx0 + 0.4, 0, PL - i * 0.15 + 0.0001, cz0 + 1.4, cz1 - 1.4);  // steps
      paint(TR, '#ebe6d8'); bx(TR, cx0, WX0, 3.3, 4.15, cz0 - 0.2, cz1 + 0.2);             // fascia + slab
      paint(TR, '#e2dfd7'); bx(TR, cx0 + 0.15, WX0, 3.22, 3.3, cz0 - 0.05, cz1 + 0.05);    // soffit
      paint(BR, LT); for (const z of [cz0 + 0.6, cz1 - 0.6]) bx(BR, cx0 + 0.15, cx0 + 1.05, PL, 3.22, z - 0.45, z + 0.45);
      paint(MT, '#2a2a2a'); for (const z of [cz0 + 2.2, cz1 - 2.2]) bx(MT, WX0 - 2.0, WX0 - 1.4, 3.0, 3.22, z - 0.3, z + 0.3); // downlights
      // ramp along the wall from the south up to the platform, black railings both sides
      const rz0 = cz1, rz1 = cz1 + 7.5, rx0 = WX0 - 2.5, rx1 = WX0 - 0.3;
      paint(TR, '#bdb6a8');
      quad(TR, [rx0, PL, rz0], [rx1, PL, rz0], [rx1, 0.02, rz1], [rx0, 0.02, rz1], [0, 1, 0]);
      tri(TR, [rx0, 0, rz0], [rx0, PL, rz0], [rx0, 0, rz1], [-1, 0, 0]);
      railing([[rx0 + 0.05, rz1], [rx0 + 0.05, rz0], [cx0 + 0.5, rz0]], [0, PL, PL]);
      railing([[rx1 - 0.05, rz1], [rx1 - 0.05, rz0 + 0.2]], [0, PL]);
      railing([[cx0 + 0.5, cz0 + 1.3], [cx0 + 0.5, cz0]], [PL, PL]);
      // flagpoles beside the entrance (19463 photo)
      paint(MT, '#c9ccce'); for (const z of [cz0 + 1.5, cz0 + 2.3]) beam(MT, [cx0 + 1.3, 3.0, z], [cx0 - 0.4, 4.4, z], 0.04, 0.04);
    }

    yield;
    // ---- Green Street range: five storeys of piers and spandrels
    const GX0 = -22.77, GX1 = 28.15, GZ0 = 16.2, GZ1 = 25.1, HG = 15.4;
    const grows = [[0.8, 2.9]];
    for (let k = 1; k <= 4; k++) { const b = 3.3 + (k - 1) * 2.85; grows.push([b + 0.95, b + 2.55]); }
    const g = faces(GX0, GX1, GZ0, GZ1);
    paint(BR, DK); grid(g.S.fr, 0, g.S.L, 11, grows, { yt: HG, span: SPAN, topBrick: true, pw: 0.9, frame: '#d3d3cd' });
    paint(BR, DK); grid(g.N.fr, GX1 - 25.27, GX1 - WX1, 7, grows, { yt: HG, span: SPAN, topBrick: true, pw: 0.9, frame: '#d3d3cd' });
    paint(BR, DK); grid(g.N.fr, GX1 - WX0, g.N.L, 1, grows, { yt: HG, span: SPAN, topBrick: true, pw: 0.9, frame: '#d3d3cd' });
    paint(BR, DK); wall(g.N.fr, 0, GX1 - 25.27, HW - 0.3, HG, []);
    paint(BR, DK); grid(g.N.fr, GX1 - WX1, GX1 - WX0, 2, grows, { yb: HW - 0.2, yt: HG, span: SPAN, topBrick: true, pw: 0.9, frame: '#d3d3cd' });
    { const holes = []; for (const [s, h] of grows) win(g.W.fr, holes, g.W.L / 2, s + 0.2, h, 1.6, { transom: (s + h) / 2 + 0.1 });
      paint(BR, DK); wall(g.W.fr, 0, g.W.L, 0, HG, holes); }
    paint(BR, DK); wall(g.E.fr, 0, g.E.L, 0, HG, []);
    yield;
    // Green Street door: a small flat canopy over the middle bay
    { const uc = g.S.L / 2; paint(TR, '#e9e6de'); dbox(TR, g.S.fr, uc, 3.0, 4.6, 0.35, -1.8, 0.0);
      doors(g.S.fr, uc, 0.03, g.S.L / 11 - 0.9, 2.9); }
    roof(rr(GX0, GX1, GZ0, GZ1), HG);
    hvac(4, 20.6, 2.6, 2.0, 1.2, HG - 0.12); hvac(-10, 20.6, 1.8, 1.8, 1.0, HG - 0.12);
    solid(rr(GX0, GX1, GZ0, GZ1), HG);

    yield;
    // ---- east wing: four levels of punched units
    const EX0 = 25.27, EX1 = 34.61, EZ0 = -4.53, EZ1 = 21.1;
    const e = faces(EX0, EX1, EZ0, EZ1);
    { const holes = [];
      for (let i = 0; ; i++) { const u = 1.9 + i * 3.35; if (u > GZ0 - EZ0 - 1.2) break; for (const b of LV) unit(e.W.fr, holes, u, b + 0.5, b + 1.25, b + 2.7, 1.65, PANEL); }
      paint(BR, LT); wall(e.W.fr, 0, e.W.L, 0, HW, holes); }
    { const holes = [];
      for (let i = 0; ; i++) { const u = 1.9 + i * 3.35; if (u > e.E.L - 1.2) break; for (const b of LV) unit(e.E.fr, holes, u, b + 0.5, b + 1.25, b + 2.7, 1.65, PANEL); }
      paint(BR, LT); wall(e.E.fr, 0, e.E.L, 0, HW, holes); }
    { const holes = []; for (const b of LV) for (const u of [2.6, 6.7]) unit(e.N.fr, holes, u, b + 0.5, b + 1.25, b + 2.7, 1.65, PANEL);
      paint(BR, LT); wall(e.N.fr, 0, e.N.L, 0, HW, holes); }
    { const s = faces(GX1, EX1, EZ1 - 1, EZ1), holes = []; for (const b of LV) unit(s.S.fr, holes, s.S.L / 2, b + 0.5, b + 1.25, b + 2.7, 1.65, PANEL);
      paint(BR, LT); wall(s.S.fr, 0, s.S.L, 0, HW, holes); }
    roof(rr(EX0, EX1, EZ0, EZ1), HW, '#dcd8cf');
    solid(rr(EX0, EX1, EZ0, EZ1), HW);

    yield;
    // ---- forecourt west of the wing, south of the slab: paving, planters, globe lamps, columnar trees, bike racks
    paint(TR, '#c4beb2'); bx(TR, -62, WX0 - 0.2, 0, GROUND.over, -19.6, -4.5);
    paint(TR, '#bcb5a8');
    for (const [x0, x1] of [[-62, -51], [-47.5, -33.5]]) {
      bx(TR, x0, x1, 0, 0.45, -11.6, -11.3); bx(TR, x0, x1, 0, 0.45, -8.9, -8.6); bx(TR, x0, x0 + 0.3, 0, 0.45, -11.3, -8.9); bx(TR, x1 - 0.3, x1, 0, 0.45, -11.3, -8.9);
      paint(RF, '#4a3a2c'); bx(RF, x0 + 0.3, x1 - 0.3, 0, 0.36, -11.3, -8.9); paint(TR, '#bcb5a8');
      hedge(x0 + 0.9, -10.1, x1 - 0.9, -10.1, 0.75, 1.0);
    }
    { paint(TR, '#c3bcb0'); cyl(TR, 1.0, 1.0, 0.45, -28, 0, -4.2, 16); paint(RF, '#4a3a2c'); cyl(RF, 0.86, 0.86, 0.06, -28, 0.45, -4.2, 14); shrub(-28, 0.5, -4.2, 0.7, 1.4); }
    for (const x of [-58, -50, -42, -34, -26]) tree(x, -15.6, 9.5 + (x % 3) * 0.3, 'orn');
    for (const [x, z] of [[-60, -6], [-44, -6], [-36, -14.5], [-22.5, -15], [-20, -1.5], [-20, 8]]) lamp(x, z);
    bikeRack(-56, -18.4, -47, -18.4, 7);
    bikeRack(-28, -18.6, -22, -18.6, 5);
    hedge(WX0 - 0.9, 7.5, WX0 - 0.9, 15.2, 0.85);
    yield;
    // courtyard: brick patio, round tables, seat wall with a stone cap, a tree and shrubs
    paint(BR, '#94594a'); bx(BR, -3.5, 22, 0, GROUND.over, 2.5, 15.8);
    paint(BR, LT); bx(BR, -3.5, 12, 0, 0.5, 1.9, 2.3); paint(TR, '#cfc9bc'); bx(TR, -3.6, 12.1, 0.5, 0.6, 1.8, 2.4);
    picnic(4, 7.5); picnic(9.5, 10.5); picnic(15, 7); picnic(6.5, 13.2);
    tree(18.5, -1.5, 9, 'maple'); tree(-1.5, -10, 8.5, 'orn'); tree(17, -14, 9, 'elm');
    shrub(12.6, 0.03, 1.4, 1.1, 1.8, [0.82, 0.92, 0.84]); shrub(-2.6, 0.03, 1.2, 1.0, 1.5, [0.82, 0.92, 0.84]);
    hedge(-4.6, -3, -4.6, 1.2, 0.8, 1.0); hedge(23.9, -3.5, 23.9, 14.5, 0.8, 1.1);
    yield;
    // Green Street frontage: foundation shrubs
    hedge(-21, 26.1, -3, 26.1, 0.8, 1.1); hedge(3, 26.1, 27, 26.1, 0.8, 1.1);
    hedge(35.6, -3, 35.6, 19.5, 0.8, 1.2);
  }
  yield;

  // ====================================================================================== HENDRICK HOUSE
  site(620, -388, 0.0065);
  {
    const OR = '#9a6a55', SPAN = '#d6caa8', BLK = '#18191b', RED = '#b33a2b';
    // ---- twelve-storey tower with black-glass corner bays and recessed slots
    const TX0 = -38.1, TX1 = -23.4, TZ0 = -13.7, TZ1 = 5.85, GF = 3.6, FH = 2.9, NFL = 11, TT = GF + NFL * FH, TH = TT + 0.95;
    const t = faces(TX0, TX1, TZ0, TZ1);
    // plain brick faces; a small dark louvre high on the west and south faces (photo)
    for (const k of ['S', 'N', 'E', 'W']) {
      const holes = (k === 'W' || k === 'S') ? [{ u: k === 'W' ? 8.2 : 6.0, w: 1.4, y0: TT - 2.6, y1: TT - 1.2, D: 0.12 }] : [];
      paint(BR, OR); wall(t[k].fr, 0, t[k].L, 0, TH, holes);
      if (holes.length) { paint(MT, '#2a2a2a'); for (let i = 0; i < 6; i++) dbox(MT, t[k].fr, holes[0].u, TT - 2.55 + i * 0.22, 1.4, 0.05, 0.02, 0.12); }
    }
    roof(rr(TX0, TX1, TZ0, TZ1), TH, '#eeede8');
    // stacked black-glass bays at the north-west and south-east corners (red bands on the top floors)
    for (const [x0, x1, z0, z1] of [[TX0 - 0.9, TX0 + 3.6, TZ0 - 0.9, TZ0 + 4.6], [TX1 - 3.6, TX1 + 0.9, TZ1 - 4.6, TZ1 + 0.9]]) {
      const b = faces(x0, x1, z0, z1);
      paint(MT, BLK); bx(MT, x0 + 0.02, x1 - 0.02, GF - 0.6, GF, z0 + 0.02, z1 - 0.02);
      for (const k of ['S', 'N', 'W', 'E']) face(GL, b[k].fr, 0, b[k].L, GF, TT, 0.04);
      for (let k = 0; k <= NFL; k++) {
        const y = GF + k * FH - 0.22;
        paint(MT, BLK); bx(MT, x0 - 0.02, x1 + 0.02, y, y + 0.46, z0 - 0.02, z1 + 0.02);
        if (k >= NFL - 3 && k < NFL) { paint(MT, RED); bx(MT, x0 - 0.04, x1 + 0.04, y + 0.46, y + 0.52, z0 - 0.04, z1 + 0.04); }
      }
      paint(MT, BLK);
      for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1], [x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]]) bx(MT, px - 0.05, px + 0.05, GF, TT, pz - 0.05, pz + 0.05);
      paint(MT, '#eeede8'); bx(MT, x0 - 0.05, x1 + 0.05, TT, TT + 0.35, z0 - 0.05, z1 + 0.05);
    }
    solid(rr(TX0 - 0.9, TX1, TZ0 - 0.9, TZ1), TH);
    // brick podium in front of the tower base
    { const p = faces(TX0 + 3.9, TX1, TZ1, TZ1 + 2.6), ph = [{ u: p.S.L / 2, w: 3.4, y0: 0, y1: 2.6, D: 0.3 }];
      doors(p.S.fr, p.S.L / 2, 0.29, 3.4, 2.6);
      paint(BR, OR); wall(p.S.fr, 0, p.S.L, 0, 3.0, ph); wall(p.W.fr, 0, p.W.L, 0, 3.0, []); wall(p.E.fr, 0, p.E.L, 0, 3.0, []);
      paint(TR, '#d8d2c4'); bx(TR, TX0 + 3.8, TX1, 3.0, 3.18, TZ1 - 0.1, TZ1 + 2.7); }

    // ---- two-storey link with a roof garden
    const LX0 = TX1, LX1 = -4.1, LZ0 = -13.7, LZ1 = 3.4, LH = 7.4;
    const l = faces(LX0, LX1, LZ0, LZ1);
    { const holes = [{ u: l.S.L / 2, w: l.S.L - 2.4, y0: 0.0, y1: 3.2, D: 0.5 }];
      for (let i = 0; i < 5; i++) win(l.S.fr, holes, 2.2 + i * (l.S.L - 4.4) / 4, 4.5, 6.4, 2.2, { transom: 5.5 });
      paint(MT, '#2b2826'); for (let i = 0; i <= 8; i++) dbox(MT, l.S.fr, 1.2 + i * (l.S.L - 2.4) / 8, 0, 0.08, 3.2, 0.44, 0.5);
      dbox(MT, l.S.fr, l.S.L / 2, 2.4, l.S.L - 2.4, 0.07, 0.44, 0.5);
      paint(BR, OR); wall(l.S.fr, 0, l.S.L, 0, LH, holes); }
    { const holes = []; for (let i = 0; i < 6; i++) for (const y of [1.0, 4.5]) win(l.N.fr, holes, 1.8 + i * (l.N.L - 3.6) / 5, y, y + 1.8, 1.8, {});
      paint(BR, OR); wall(l.N.fr, 0, l.N.L, 0, LH, holes); }
    roof(rr(LX0, LX1, LZ0, LZ1), LH, '#d9d6cf', '#6e6a5e');
    paint(MT, '#262422'); bx(MT, -20, -7, LH - 0.12, LH - 0.06, -5.6, -4.4);                 // rubber-tile path
    paint(TR, '#e9ece9'); for (const [x, z] of [[-18, -9], [-14, -9], [-10, -9], [-18, -1], [-14, -1], [-10, -1]]) put(TR, new THREE.SphereGeometry(0.42, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(x, LH - 0.12, z));
    for (let i = 0; i < 14; i++) { const x = -21.5 + (i % 7) * 2.3, z = i < 7 ? -11 : 0.3; shrub(x, LH - 0.1, z, 0.45 + (i % 3) * 0.1, 1.2, [1.0, 1.04, 0.9]); }
    railing([[LX0 + 0.2, LZ1 - 0.2], [LX1 - 0.3, LZ1 - 0.2]], [LH, LH], 1.05, 1.6);
    railing([[LX0 + 0.2, LZ0 + 0.2], [LX1 - 0.3, LZ0 + 0.2]], [LH, LH], 1.05, 1.6);
    solid(rr(LX0, LX1, LZ0, LZ1), LH);
    // porte-cochere: a long flat canopy with a black fascia on two brick piers
    { const cx0 = TX0 + 3.9, cx1 = 12, cz0 = LZ1, cz1 = 10.6, y0 = 3.55;
      paint(TR, '#77766f'); bx(TR, cx0, cx1, 0, 0.03, cz0, cz1 + 2.5);                       // drive under the canopy
      paint(MT, BLK); bx(MT, cx0, cx1, y0, y0 + 0.85, cz0, cz1);
      paint(TR, '#d7d3ca'); bx(TR, cx0 + 0.1, cx1 - 0.1, y0 - 0.06, y0, cz0, cz1 - 0.1);
      paint(MT, '#2d2b29'); bx(MT, cx0 + 0.1, cx1 - 0.1, y0 + 0.85, y0 + 0.9, cz0, cz1 - 0.08);
      paint(BR, OR); for (const x of [-12.6, -9.4]) bx(BR, x - 0.5, x + 0.5, 0, y0 - 0.06, cz1 - 1.3, cz1 - 0.3);
      paint(TR, '#d8d2c4'); for (const x of [-12.6, -9.4]) bx(TR, x - 0.55, x + 0.55, 0, 0.25, cz1 - 1.35, cz1 - 0.25);
      paint(MT, '#1c1c1c'); bx(MT, -27.5, -24.5, 2.6, 3.1, cz1 - 0.6, cz1 - 0.5);              // clearance bar
      for (const x of [-27.3, -24.7]) bx(MT, x - 0.02, x + 0.02, 3.1, y0 - 0.06, cz1 - 0.57, cz1 - 0.53);
      solid(rr(-13.1, -12.1, cz1 - 1.3, cz1 - 0.3), 3.5); solid(rr(-9.9, -8.9, cz1 - 1.3, cz1 - 0.3), 3.5); }

    // ---- seven-storey block: recessed pier-and-spandrel facades between blank brick pylons
    const BX0 = -5.0, BX1 = 38.5, BZ0 = -13.85, BZ1 = 6.26, R = 0.9, BH = 22.3;
    const gx0 = BX0 + R, gx1 = BX1 - R, gz0 = BZ0 + R, gz1 = BZ1 - R;     // grid planes
    const brows = [[0.35, 3.3]];
    for (let k = 1; k <= 6; k++) { const b = 3.8 + (k - 1) * 2.95; brows.push([b + 1.15, b + 2.7]); }
    const gopt = { yt: BH, span: SPAN, topBrick: true, pw: 1.0, D: 0.3, transomAt: 0.62, frame: '#1f1e1d' };
    const NWx1 = 0.2, NWz1 = -8.6;            // north-west pylon
    const SWc = [gx0 - 0.5, gx0 + 1.0, gz1 - 1.0, gz1 + 0.5];   // south-west corner pier
    const NEc = [gx1 - 1.0, gx1 + 0.5, gz0 - 0.5, gz0 + 1.0];   // north-east corner pier
    const PX0 = 22.9, PZ1 = 13.55, PH = BH + 0.9;                // south-east pylon
    const b = faces(gx0, gx1, gz0, gz1);
    paint(BR, OR); grid(b.S.fr, SWc[1] - gx0, PX0 - gx0, 8, brows, gopt);
    paint(BR, OR); wall(b.W.fr, NWz1 - gz0, SWc[2] - gz0, LH - 0.3, BH, []);          // blank west wall above the link
    paint(BR, OR); grid(b.N.fr, gx1 - NEc[0], gx1 - NWx1, 11, brows, gopt);
    paint(BR, OR); grid(b.E.fr, 0, gz1 - NEc[3], 5, brows, gopt);
    roof(rr(gx0, gx1, gz0, gz1), BH, '#e4e2dc');
    // pylons and corner piers
    const pylon = (x0, x1, z0, z1, h, slits) => {
      const p = faces(x0, x1, z0, z1);
      for (const k of ['S', 'N', 'E', 'W']) {
        if (slits[k] === 'grid') { paint(BR, OR); grid(p[k].fr, 0, p[k].L, 2, brows, gopt); paint(BR, OR); wall(p[k].fr, 0, p[k].L, BH, h, []); continue; }
        const holes = [];
        for (const s of (slits[k] || [])) holes.push({ u: s, w: 0.32, y0: 3.9, y1: h - 1.6, D: 0.15 });
        paint(BR, OR); wall(p[k].fr, 0, p[k].L, 0, h, holes);
        paint(MT, '#1f1e1d'); for (const s of (slits[k] || [])) for (let y = 6.6; y < h - 1.6; y += 2.95) dbox(MT, p[k].fr, s, y, 0.32, 0.06, 0.08, 0.15);
      }
      roof(rr(x0, x1, z0, z1), h, '#e4e2dc');
      solid(rr(x0, x1, z0, z1), h);
      return p;
    };
    pylon(BX0, NWx1, BZ0, NWz1, BH, { S: [0.45] });
    const P = pylon(PX0, BX1, gz1 - 0.01, PZ1, PH, { W: 'grid' });
    pylon(SWc[0], SWc[1], SWc[2], SWc[3], BH, {});
    pylon(NEc[0], NEc[1], NEc[2], NEc[3], BH, {});
    // "HENDRICK HOUSE" high on the south-east pylon (photo, 2021)
    paint(MT, '#3b3a37');
    letters(MT, P.S.fr, 'HENDRICK', 4.6, PH - 3.2, 0.95, 0.98, -0.03);
    letters(MT, P.S.fr, 'HOUSE', 4.6 - 1.47, PH - 4.55, 0.95, 0.98, -0.03);
    // ground floor: dark storefront glass behind the piers on the south face, an entrance
    doors(b.S.fr, 10, 0.27, 1.9, 2.7);
    // rooftop penthouse and antenna
    { const p = faces(10, 19, -8.5, -1.5); paint(BR, OR); for (const k of ['S', 'N', 'E', 'W']) wall(p[k].fr, 0, p[k].L, BH - 0.3, BH + 2.6, []);
      roof(rr(10, 19, -8.5, -1.5), BH + 2.6, '#e4e2dc');
      paint(MT, '#8c8f90'); cyl(MT, 0.04, 0.06, 3.0, 17.5, BH + 2.6, -3, 6); }
    hvac(26, -6, 3, 2.4, 1.4, BH - 0.12); hvac(4, 0, 2.4, 2, 1.1, BH - 0.12);
    solid(rr(gx0, gx1, gz0, gz1), BH);
    // one-storey service annex on the Lincoln side (2021 photo); 2.6 m deep so it stops at the back of the sidewalk
    { const AD = 2.6, a = faces(BX1, BX1 + AD, -1.0, 5.8); paint(BR, '#d3c6ae');
      const holes = [{ u: 2.4, w: 1.0, y0: 0, y1: 2.2, D: 0.12 }];
      wall(a.E.fr, 0, a.E.L, 0, 3.4, holes); wall(a.S.fr, 0, a.S.L, 0, 3.4, []); wall(a.N.fr, 0, a.N.L, 0, 3.4, []);
      roof(rr(BX1, BX1 + AD, -1.0, 5.8), 3.4, '#cfcbc2');
      paint(MT, '#7f8282'); dbox(MT, a.E.fr, 5.2, 1.2, 1.4, 1.1, -0.5, 0.0);
      solid(rr(BX1, BX1 + AD, -1.0, 5.8), 3.4); }

    // ---- grounds: monument sign, low brick walls, hedges, trees
    { const sx = 8.5, sz = 18.5, fr = frame(sx - 1.4, sz, 0, 1);
      paint(BR, OR); bx(BR, sx - 1.7, sx + 1.7, 0, 0.45, sz - 0.35, sz + 0.05);
      paint(MT, '#151719'); bx(MT, sx - 1.4, sx + 1.4, 0.45, 1.75, sz - 0.25, sz - 0.05);
      paint(MT, '#eef0f0'); letters(MT, fr, 'HENDRICK', 1.4, 1.2, 0.3, 0.33, -0.01);
      letters(MT, fr, 'HOUSE', 1.4, 0.75, 0.3, 0.33, -0.01); kit.lamp(sx, 1.6, sz + 1.4, 0, 5); }
    paint(BR, OR); bx(BR, -44, -28.5, 0, 0.75, 12.2, 12.6); paint(TR, '#d8d2c4'); bx(TR, -44.05, -28.45, 0.75, 0.85, 12.15, 12.65);
    paint(BR, OR); bx(BR, -1.5, 3.5, 0, 0.75, 12.2, 12.6); paint(TR, '#d8d2c4'); bx(TR, -1.55, 3.55, 0.75, 0.85, 12.15, 12.65);
    hedge(-43, 11.2, -29.5, 11.2, 0.9, 1.0); hedge(13, 11.6, 21.5, 11.6, 1.0, 1.0);
    hedge(PX0 + 0.8, PZ1 + 1.0, BX1 - 0.5, PZ1 + 1.0, 1.1, 1.0, [0.8, 0.9, 0.8]);
    hedge(BX1 + 1.1, -12.5, BX1 + 1.1, -2.0, 0.9, 1.0);
    tree(10.5, 13.6, 6.5, 'orn'); tree(-34, 14.5, 8, 'orn'); tree(-41, 7.5, 9, 'maple');
    for (const x of [-35, -10, 15]) lamp(x, 15.5, 5.0);
  }

  // ====================================================================================== ASTRONOMY BUILDING
  site(538, -396, 0.015);
  yield;
  {
    const BRN = '#7c4434', AX0 = -12.55, AX1 = 13.16, AZ0 = -17.3, AZ1 = 16.66, EB0 = -3.72, EB1 = 3.79, EZ = 19.0;
    const H2 = 8.0, BAND = 8.6, INS = 4.2, TOPY = 13.6;
    const a = faces(AX0, AX1, AZ0, AZ1);
    const floors = [[1.0, 3.2], [4.9, 7.1]];
    for (const k of ['S', 'N', 'E', 'W']) {
      const holes = [], L = a[k].L, n = Math.round((L - 2.4) / 3.1);
      for (let i = 0; i < n; i++) {
        const u = 1.2 + (i + 0.5) * (L - 2.4) / n;
        if (k === 'S' && Math.abs(u - (EB0 + EB1) / 2 - (0 - AX0)) < 5.0) continue;
        for (const [y0, y1] of floors) win(a[k].fr, holes, u, y0, y1, 1.15, { mull: false, transom: y0 + 1.5, sillCol: '#c9c3b6' });
      }
      paint(BR, BRN); wall(a[k].fr, 0, L, 0, H2, holes);
    }
    // concrete plinth and band at the foot of the mansard
    paint(TR, '#bdb8ad'); ext(TR, rr(AX0, AX1, AZ0, AZ1), 0, 0.45, 0.06);
    paint(TR, '#cdc8bc'); ext(TR, rr(AX0, AX1, AZ0, AZ1), H2, BAND, 0.3);
    // entrance bay toward Green Street: tall recessed glazing, a flat concrete canopy, steps
    { const e = faces(EB0, EB1, AZ1, EZ), holes = [{ u: e.S.L / 2, w: 4.6, y0: 0.15, y1: 6.9, D: 0.8 }];
      paint(MT, '#2a2725');
      for (let k = 0; k <= 4; k++) dbox(MT, e.S.fr, e.S.L / 2 - 2.3 + k * 1.15, 2.53, 0.08, 4.37, 0.72, 0.8);
      drawDoor({ w: 4.6, h: 2.38, y0: 0.15, pull: 'bar' }, e.S.L / 2, 0.79, (role, u0, u1, y0, y1, d0, d1) => {
        if (role === 'glass') return face(GL, e.S.fr, u0, u1, y0, y1, d0);
        paint(MT, role === 'pull' ? '#c6cacc' : '#2a2725'); dbox(MT, e.S.fr, (u0 + u1) / 2, y0, u1 - u0, y1 - y0, d0, d1);
      });
      paint(MT, '#2a2725');
      for (const y of [4.0, 5.5]) dbox(MT, e.S.fr, e.S.L / 2, y, 4.6, 0.08, 0.72, 0.8);
      paint(BR, BRN); wall(e.S.fr, 0, e.S.L, 0, H2, holes);
      wall(e.E.fr, 0, e.E.L, 0, H2, []); wall(e.W.fr, 0, e.W.L, 0, H2, []);
      paint(TR, '#cdc8bc'); bx(TR, EB0 - 0.3, EB1 + 0.3, H2, BAND, AZ1 + 0.3, EZ + 0.3);
      paint(TR, '#d6d1c6'); bx(TR, EB0 + 0.4, EB1 - 0.4, 2.55, 2.85, EZ, EZ + 1.7);
      paint(TR, '#bdb8ad'); bx(TR, EB0 - 0.6, EB1 + 0.6, 0, 0.15, EZ, EZ + 2.0);
      solid(rr(EB0, EB1, AZ1, EZ), BAND); }
    // mansard: shingled slopes, box dormers, a flat top with plant
    { const o = [AX0 - 0.3, AX1 + 0.3, AZ0 - 0.3, AZ1 + 0.3], i = [AX0 + INS, AX1 - INS, AZ0 + INS, AZ1 - INS];
      const O = [[o[0], o[2]], [o[1], o[2]], [o[1], o[3]], [o[0], o[3]]], I = [[i[0], i[2]], [i[1], i[2]], [i[1], i[3]], [i[0], i[3]]];
      paint(RF, '#4f4844');
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4, mx = (O[k][0] + O[j][0]) / 2, mz = (O[k][1] + O[j][1]) / 2;
        quad(RF, [O[k][0], BAND, O[k][1]], [O[j][0], BAND, O[j][1]], [I[j][0], TOPY, I[j][1]], [I[k][0], TOPY, I[k][1]], [mx, 1, mz]);
      }
      roof(rr(i[0], i[1], i[2], i[3]), TOPY + 0.1, '#5c5550', '#77746e');
      const slope = (TOPY - BAND) / (INS + 0.3);
      for (const k of ['S', 'N', 'E', 'W']) {
        const L = a[k].L, n = Math.round((L - 2 * INS) / 3.1);
        for (let q = 0; q < n; q++) {
          const u = INS + (q + 0.5) * (L - 2 * INS) / n, dF = 0.7, yTop = 11.5, dB = (yTop - BAND) / slope - 0.3 + 0.1;
          paint(RF, '#4f4844'); dbox(RF, a[k].fr, u, BAND + 0.3, 1.7, yTop - BAND - 0.3, dF, dB);
          paint(MT, '#3e3833'); dbox(MT, a[k].fr, u, yTop, 1.9, 0.14, dF - 0.1, dB);
          face(GL, a[k].fr, u - 0.55, u + 0.55, 9.85, 11.2, dF - 0.01);
          paint(MT, '#2a2725'); dbox(MT, a[k].fr, u, 10.5, 1.1, 0.06, dF - 0.04, dF);
          dbox(MT, a[k].fr, u, 9.85, 0.06, 1.35, dF - 0.04, dF);
        }
      }
      hvac(2, -4, 3.0, 2.4, 1.3, TOPY); hvac(-3, 3, 2.0, 1.6, 1.0, TOPY);
    }
    solid(rr(AX0, AX1, AZ0, AZ1), TOPY);
    // grounds: walk to the door, shrubs at the entrance, bike rack, trees
    paint(TR, '#c6c0b4'); bx(TR, -1.4, 1.4, 0, 0.03, EZ + 2.0, 26.5);
    hedge(EB0 - 5, AZ1 + 1.0, EB0 - 1.0, AZ1 + 1.0, 0.85); hedge(EB1 + 1.0, AZ1 + 1.0, EB1 + 5, AZ1 + 1.0, 0.85);
    hedge(AX0 + 1, AZ1 + 1.0, EB0 - 6.5, AZ1 + 1.0, 0.75, 1.1); hedge(EB1 + 6.5, AZ1 + 1.0, AX1 - 1, AZ1 + 1.0, 0.75, 1.1);
    bikeRack(AX1 + 1.6, 6, AX1 + 1.6, 12, 6);
    tree(-17.5, 6, 10, 'maple'); tree(-17, -9, 11, 'oak'); tree(18.5, -12, 10, 'maple');
  }

  // ====================================================================================== ENVIRONMENTAL HEALTH AND SAFETY
  site(532, -522, 0.003);
  yield;
  {
    const RB = '#8a4936', X0 = -15.5, X1 = 15.75, Z0 = -4.65, Z1 = 5.35, EV = 7.6, RG = 11.9, OV = 0.45;
    const e = faces(X0, X1, Z0, Z1), zc = (Z0 + Z1) / 2, half = (Z1 - Z0) / 2, pitch = (RG - EV) / half;
    for (const k of ['S', 'N']) {
      const holes = [], n = 9;
      for (let i = 0; i < n; i++) {
        const u = 1.8 + (i + 0.5) * (e[k].L - 3.6) / n;
        for (const [y0, y1] of [[1.0, 2.9], [4.4, 6.3]]) win(e[k].fr, holes, u, y0, y1, 1.15, { transom: (y0 + y1) / 2 + 0.1, frame: '#e7e3d9', mull: false });
      }
      paint(BR, RB); wall(e[k].fr, 0, e[k].L, 0, EV, holes);
    }
    for (const k of ['E', 'W']) {
      const holes = [], L = e[k].L;
      for (const u of [2.2, L - 2.2]) for (const [y0, y1] of [[1.0, 2.9], [4.4, 6.3]]) win(e[k].fr, holes, u, y0, y1, 1.15, { transom: (y0 + y1) / 2 + 0.1, frame: '#e7e3d9', mull: false });
      if (k === 'E') holes.push({ u: L / 2, w: 1.9, y0: 0.15, y1: 2.65, D: 0.3 });
      paint(BR, RB); wall(e[k].fr, 0, L, 0, EV, holes);
      // brick gable above the eave line (tympanum)
      const fr = e[k].fr; tri(BR, fr.P(0, EV), fr.P(L, EV), fr.P(L / 2, RG - 0.05), fr.n);
      // the attic window punched through the gable sits in front as a framed panel
      paint(TR, '#e7e3d9'); dbox(TR, fr, L / 2, 8.3, 1.2, 1.2, -0.04, 0.02); face(GL, fr, L / 2 - 0.45, L / 2 + 0.45, 8.45, 9.35, -0.05);
      paint(TR, '#ebe8e0');
      for (const s of [-1, 1]) beam(TR, fr.P(L / 2 + s * (half + OV), EV - OV * pitch, -0.12), fr.P(L / 2, RG + 0.05, -0.12), 0.3, 0.12, fr.n);
    }
    // east door: glazed pair with a small flat hood on brackets
    drawDoor({ w: 1.9, h: 2.5, y0: 0.15, pull: 'bar' }, e.E.L / 2, 0.29, (role, u0, u1, y0, y1, d0, d1) => {
      if (role === 'glass') return face(GL, e.E.fr, u0, u1, y0, y1, d0);
      paint(MT, role === 'pull' ? '#c6cacc' : '#33302c'); dbox(MT, e.E.fr, (u0 + u1) / 2, y0, u1 - u0, y1 - y0, d0, d1);
    });
    paint(TR, '#d8d3c7'); dbox(TR, e.E.fr, e.E.L / 2, 2.9, 2.8, 0.18, -1.2, 0.0);
    paint(TR, '#bdb7aa'); dbox(TR, e.E.fr, e.E.L / 2, 0, 3.2, 0.16, -1.6, 0.0);
    // limestone-coloured base course and sills band
    paint(TR, '#c3bcae'); ext(TR, [[X0, Z0], [X1, Z0], [X1, zc - 1.1], [X1 - 0.4, zc - 1.1], [X1 - 0.4, zc + 1.1], [X1, zc + 1.1], [X1, Z1], [X0, Z1]], 0, 0.55, 0.04);   // open at the door
    // grey asphalt-shingle gable roof, ridge east-west, with soffits and fascia
    { const xa = X0 - 0.35, xb = X1 + 0.35, ye = EV - OV * pitch;
      paint(RF, '#5f5f5c');
      for (const s of [-1, 1]) {
        const ze = zc + s * (half + OV);
        quad(RF, [xa, ye, ze], [xb, ye, ze], [xb, RG, zc], [xa, RG, zc], [0, 1, s]);
        quad(RF, [xa, ye - 0.12, ze], [xb, ye - 0.12, ze], [xb, RG - 0.12, zc], [xa, RG - 0.12, zc], [0, -1, -s * 0.2]);
        paint(TR, '#ebe8e0'); bx(TR, xa, xb, ye - 0.25, ye + 0.02, Math.min(ze, ze - s * 0.06), Math.max(ze, ze - s * 0.06)); paint(RF, '#5f5f5c');
      }
      paint(RF, '#4b4b49'); bx(RF, xa, xb, RG - 0.05, RG + 0.1, zc - 0.15, zc + 0.15); }
    solid(rr(X0, X1, Z0, Z1), RG);
    hedge(X1 + 1.0, Z0 + 0.5, X1 + 1.0, -1.4, 0.8); hedge(X1 + 1.0, 2.4, X1 + 1.0, Z1 - 0.5, 0.8);
    hedge(X0 + 1, Z0 - 1.0, X1 - 1, Z0 - 1.0, 0.7, 1.2);
  }

  // ====================================================================================== PLANT SERVICES - NORTHEAST
  site(501, -494, 0.006);
  {
    const BU = '#a2856a', H = 8.5;
    const ring = [[-7.42, -10.5], [-4.92, -10.5], [-4.92, -14.45], [4.22, -14.45], [4.22, -10.5], [6.88, -10.5], [6.88, -1.3], [4.46, -1.3], [4.46, 15.35], [-4.39, 15.35], [-4.39, -1.3], [-7.42, -1.3]];
    // walk the outline so every edge's frame normal points outward
    let A = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; A += p[0] * q[1] - q[0] * p[1]; }
    const R = A > 0 ? ring.slice().reverse() : ring;
    for (let i = 0; i < R.length; i++) {
      const [ax, az] = R[i], [bx_, bz] = R[(i + 1) % R.length], L = Math.hypot(bx_ - ax, bz - az), dx = (bx_ - ax) / L, dz = (bz - az) / L;
      const fr = frame(ax, az, -dz, dx), holes = [];
      const west = -dz < -0.5, south = dx > 0.5 && az > 10, east = -dz > 0.5;
      if (L > 7) {   // clerestory band high up
        const n = Math.floor((L - 1.6) / 2.6);
        for (let k = 0; k < n; k++) win(fr, holes, L / 2 + (k - (n - 1) / 2) * 2.6, 6.2, 7.4, 2.0, { sill: false, frame: '#d9d9d6' });
      }
      if (west && L > 15) {   // two overhead doors and a man door on the long west face
        for (const u of [4.0, 9.0]) holes.push({ u, w: 3.6, y0: 0, y1: 4.3, D: 0.15, noGlass: true });
        holes.push({ u: 13.6, w: 1.0, y0: 0, y1: 2.2, D: 0.12, noGlass: true });
      }
      if (south) holes.push({ u: L / 2, w: 3.6, y0: 0, y1: 4.3, D: 0.15, noGlass: true });
      if (east && L > 15) for (const u of [3, 8, 13]) win(fr, holes, u, 1.2, 2.6, 1.6, { frame: '#d9d9d6' });
      paint(BR, BU); wall(fr, 0, L, 0, H, holes);
      for (const h of holes) if (h.noGlass) {
        if (h.w > 2) { paint(MT, '#c9cbc8'); face(MT, fr, h.u - h.w / 2, h.u + h.w / 2, 0, h.y1, h.D);
          paint(MT, '#a9aba8'); for (let y = 0.3; y < h.y1; y += 0.3) dbox(MT, fr, h.u, y, h.w, 0.04, h.D - 0.02, h.D);
          paint(TR, '#d6d1c4'); dbox(TR, fr, h.u, h.y1, h.w + 0.5, 0.35, -0.05, 0.02);
        } else { paint(MT, '#5b6a73'); face(MT, fr, h.u - 0.5, h.u + 0.5, 0, 2.2, h.D);
          paint(TR, '#d6d1c4'); dbox(TR, fr, h.u, 2.35, 1.8, 0.12, -0.9, 0.0); }
      }
    }
    // bollards guarding the overhead doors (yellow pipe bollards)
    paint(MT, '#d8b83a');
    for (const z of [0.6, 4.8, 5.6, 9.8]) cyl(MT, 0.11, 0.11, 1.1, -5.0, 0, z, 8);
    paint(TR, '#bdb8ad'); ext(TR, ring, 0, 0.35, 0.05);
    roof(ring, H, '#b9b5ad', '#d8d8d4');
    hvac(0, 5, 2.4, 2.0, 1.2, H); hvac(1, -8, 2.0, 1.6, 1.0, H);
    paint(MT, '#9a9c9b'); cyl(MT, 0.25, 0.25, 1.4, -2, H, 11, 8);
    solid(ring, H);
  }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, vertexColors: true, rough: 0.55, metal: 0.35 });
  const roofing = kit.material({ color: '#ffffff', kind: 6, vertexColors: true });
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
  yield;
  group.add(yield* kit.mergeSteps(fin(BR), brick), yield* kit.mergeSteps(fin(TR), trim), yield* kit.mergeSteps(fin(GL), glass), yield* kit.mergeSteps(fin(MT), metal), yield* kit.mergeSteps(fin(RF), roofing));
  return { object: group };
}
