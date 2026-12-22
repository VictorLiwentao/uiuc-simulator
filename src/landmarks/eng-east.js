// Transportation Building, Ceramics Building, Ceramics Kiln House and Nuclear Engineering Laboratory: the block between
// Mathews and Goodwin Avenues, east of the Bardeen Engineering Quad. Modelled from photos (UIHistories photo archive,
// Grainger College tour pages) and aerial imagery.
// Transportation Building (begun 1912, finished in a second stage; faces Mathews Ave): three storeys of red brick on a
// limestone base under a low grey hipped roof with a deep overhang, a verdigris copper fascia over a dark soffit and a row
// of small blocks under it. Brick piers frame bays of grouped double-hung windows: single ground-floor windows below a
// moulded limestone belt course, then triple windows on the two upper floors held in one limestone frame with a brick
// spandrel and two small stone squares between them. A limestone frieze band runs under the eave, and the corner piers
// carry carved stone tablets. Shallow pavilions at both ends (wider, with paired and quadruple windows on the end
// walls) have their own lower hipped roofs. The west entrance has a stone surround with TRANSPORTATION cut in the lintel,
// a suspended dark iron canopy on two rods with two globe lamps, and stone urns on plinths. Brick chimneys on the ridge,
// an areaway wall with a pipe rail and bike racks at the north end.
// Ceramics Building (cornerstone 1915, dedicated 1916; faces Goodwin Ave): dark tapestry brick with cream terra cotta
// and green glazed tile, a showcase of the department. Terra cotta base and a heavy belt course over the ground floor;
// brick piers with terra cotta and green capitals between pairs of windows; terra cotta diamonds with green centres in
// the spandrels; an attic band of small green squares; carved cartouches on the corner piers; a deep copper eave on
// brackets and a red clay-tile hipped roof. Two end pavilions project slightly, each with a central terra cotta portal
// inlaid with green tile, a panel in the belt course (CERAMICS on the south one) and steps with iron handrails. The rear
// is plainer, with a bracketed hood over the back door.
// Ceramics Kiln House: a tall brick kiln hall under a red tile gable roof, with ridge ventilators and a chimney, a stepped
// gable parapet with an oculus facing the Ceramics Building, high windows (some bricked in) over a concrete base, and a
// one-storey brick link with a copper hood and steps joining it to the Ceramics Building. Its west wing is a tall brick
// block under a red tile hip roof, and low flat-roofed brick annexes line the service court.
// Nuclear Engineering Laboratory (north side of the court): no photos were found; it is built in the same campus
// language as a three-storey flat-roofed brick laboratory with limestone base, belt course and coping, a stone-framed
// entrance facing north and a small rooftop penthouse.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'Transportation, Ceramics and Nuclear Engineering', osm: ['w137918183', 'w137918172', 'w137918165', 'w1314950064'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  // Local frame: the campus grid here is turned ~0.6 deg; build axis-aligned around O and rotate the group.
  const PHI = 0.010, OX = 210, OZ = -481, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- material buckets (tinted per vertex)
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mk = () => ({ g: [], t: [], c: [], col: rgb('#ffffff') });
  const Bk = mk(), Tr = mk(), Gl = mk(), Rf = mk(), Mt = mk();   // brick, stone/terra cotta/paint, glass+iron, roofs, metal
  const tint = (M, hex) => { M.col = rgb(hex); };
  const T_BRK = '#6c3626', C_BRK = '#6e5644', K_BRK = '#713428', N_BRK = '#763c2d', INFILL = '#74392b', CHIM = '#7d3b2c';
  const LIME = '#c4baa4', TC = '#dccfb3', GREEN = '#4b8264', COPPER = '#557d6d', CONC = '#a8a59c', STEP = '#b2aea4';
  const SASH = '#ece8de', SOFF = '#333c38', CARVE = '#958d7b', WOOD = '#7a4b2a', DARKF = '#3a3a37';
  const R_GREY = '#5c6065', R_TILE = '#97462f', R_FLAT = '#3d3e40';
  const M_BLACK = '#25282a', M_WHITE = '#e4e5e3', M_GREY = '#8e9296';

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
  const bx = (M, x0, x1, y0, y1, z0, z1) => addG(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, r0, r1, h, x, y, z, seg = 10, open = false) => addG(M, kit.cyl(r0, r1, h, x, y, z, seg, open));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); addG(M, g);
  }
  function rod(M, p, q, r, seg = 6) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true).rotateX(Math.PI / 2);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, Math.abs(q[1] - p[1]) > 0.99 * L ? new V3(1, 0, 0) : new V3(0, 1, 0)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); addG(M, g);
  }
  const lathe = (M, pts, x, y, z, seg = 10) => addG(M, new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg).translate(x, y, z));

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
    if (h.circle) { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; p.push([h.u + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r]); } return p; }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  const pathOf = (pts) => new THREE.Path(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  // flat polygon in wall space at depth dep behind the face (dep < 0 = in front)
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); addG(M, g); }
  function edges(M, fr, pts, proud, cu, cy, s = 1) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      quad(M, fr.P(a[0], a[1], -proud), fr.P(b[0], b[1], -proud), fr.P(b[0], b[1], 0), fr.P(a[0], a[1], 0), [s * fr.d[0] * (mu - cu), s * (my - cy), s * fr.d[2] * (mu - cu)]);
    }
  }
  // raised flat relief (a polygon standing 'proud' in front of the face, with its edges)
  function relief(M, fr, pts, proud, base = 0) {
    let cu = 0, cy = 0; for (const [u, y] of pts) { cu += u; cy += y; } cu /= pts.length; cy /= pts.length;
    flat(M, fr, pts, -(proud + base));
    const P0 = fr.P; const fr2 = { ...fr, P: (u, y, dep) => P0(u, y, dep - base) };
    edges(M, fr2, pts, proud, cu, cy);
  }
  const diamond = (u, y, r) => [[u, y - r], [u + r, y], [u, y + r], [u - r, y]];
  const rect = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  const D = 0.24;                                          // window reveal depth

  // Brick wall with openings; each opening gets brick reveals and glass at depth D (bare: no glass, own infill)
  function wall(fr, u0, u1, y0, y1, holes, brick, outline = null) {
    const sh = shapeOf(outline || rect(u0, u1, y0, y1)), pts = holes.map((h, i) => {
      const ju = ((i * 0.4142 + 0.13) % 1) * 0.006, jy = ((i * 0.618 + 0.29) % 1) * 0.008;
      return holePts(h).map(([u, y]) => [u + ju, y + jy]);
    });
    for (const p of pts) sh.holes.push(pathOf(p));
    tint(Bk, brick);
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); addG(Bk, g);
    for (const [hi, h] of holes.entries()) {
      const p = pts[hi], n = p.length, dd = h.depth ?? D;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (h.infill) { tint(Bk, h.infill); flat(Bk, fr, p, dd); tint(Bk, brick); } else if (!h.bare) flat(Gl, fr, p, dd);
    }
  }
  // sash bars inside a rectangle a..b x y0..y1: frame, meeting rail at 'mr', 'cols' lights, 'rows' extra muntins
  function sashR(fr, a, b, y0, y1, o = {}) {
    tint(Tr, o.col || SASH);
    const dep = (o.depth ?? D) - 0.03, t = o.t ?? 0.07;
    const q = (u0, u1, v0, v1) => quad(Tr, fr.P(u0, v0, dep), fr.P(u1, v0, dep), fr.P(u1, v1, dep), fr.P(u0, v1, dep), fr.n);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + t); q(a + t, b - t, y1 - t, y1);
    const mr = o.mr ?? 0.5;
    if (mr) { const ym = y0 + (y1 - y0) * mr; q(a + t, b - t, ym - 0.04, ym + 0.04); }
    const cols = o.cols ?? 1;
    for (let i = 1; i < cols; i++) { const uu = a + i * (b - a) / cols; q(uu - 0.025, uu + 0.025, y0, y1); }
    const rows = o.rows ?? 0;
    for (let i = 1; i <= rows; i++) { const yy = y0 + i * (y1 - y0) / (rows + 1); q(a + t, b - t, yy - 0.02, yy + 0.02); }
  }
  function win(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1 }; holes.push(h);
    sashR(fr, u - w / 2, u + w / 2, y0, y1, o);
    if (o.sill !== false) { tint(Tr, o.sillCol || LIME); pr(Tr, fr, u - w / 2 - 0.08, u + w / 2 + 0.08, y0 - 0.13, y0 + 0.01, o.sillOut ?? 0.08, D, 'ftlr'); }
    return h;
  }
  // a group of n lights in one opening, divided by stone mullions
  function lights(fr, holes, u, y0, y1, n, lw, mw, o = {}) {
    const gw = n * lw + (n - 1) * mw; holes.push({ u, w: gw, y0, y1 });
    for (let i = 0; i < n; i++) { const a = u - gw / 2 + i * (lw + mw); sashR(fr, a, a + lw, y0, y1, o); }
    tint(Tr, o.mull || LIME);
    for (let i = 1; i < n; i++) { const m = u - gw / 2 + i * (lw + mw) - mw / 2; pr(Tr, fr, m - mw / 2, m + mw / 2, y0, y1, 0.0, D - 0.01, 'flr'); }
    return gw;
  }
  // stone/concrete steps up to a doorway: a landing 'land' deep at height yTop, then risers of ~0.17 m
  function steps(fr, u, hw, yTop, land, col = STEP) {
    tint(Tr, col);
    const n = Math.max(1, Math.round(yTop / 0.17)), rise = yTop / n;
    let out = land;
    for (let k = 0; k < n; k++) { pr(Tr, fr, u - hw, u + hw, -0.2, yTop - k * rise, out, 0, 'ftlr'); out += 0.31; }
    const a = fr.P(u - hw, 0, -out), b = fr.P(u + hw, 0, 0);
    colBox(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), yTop + 0.2);
    return out;
  }
  // iron pipe handrail going down a flight: from (u, yTop+0.9, out0) to (u, 0.9, out1), with posts
  function handrail(fr, u, yTop, out0, out1) {
    tint(Mt, M_BLACK);
    const p = fr.P(u, yTop + 0.9, -out0), q = fr.P(u, 0.9, -out1);
    rod(Mt, p, q, 0.025);
    for (const [o, y] of [[out0, yTop], [out1, 0]]) rod(Mt, fr.P(u, y, -o), fr.P(u, y + 0.92, -o), 0.022);
    const e = fr.P(u, 0.9, -(out1 + 0.3)); rod(Mt, q, e, 0.025); rod(Mt, e, [e[0], 0, e[2]], 0.022);
  }
  // a band (base, belt course) along a face, ends returned so convex corners close
  const band = (M, col, fr, L, y0, y1, out, gaps = []) => {
    tint(M, col);
    const cuts = [[-out, -out], ...gaps, [L + out, L + out]].sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i][1], b = cuts[i + 1][0];
      if (b - a > 0.02) pr(M, fr, a, b, y0, y1, out, 0.0, 'ftblr');
    }
  };
  // shield outline centred at (u, y), half-width r
  const shield = (u, y, r, h) => [[u - r, y + h * 0.5], [u + r, y + h * 0.5], [u + r, y - h * 0.05], [u + r * 0.55, y - h * 0.32], [u, y - h * 0.5], [u - r * 0.55, y - h * 0.32], [u - r, y - h * 0.05]];

  // lettering: a small stroke font, flat strokes standing just proud of a panel
  const FONT = {
    A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.38, 0.78, 0.38]], C: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0]],
    E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]], I: [[0.5, 0, 0.5, 1]],
    M: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1]], N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]],
    O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]], P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.48], [0, 0.48, 1, 0.48]],
    R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0.35, 0.5, 1, 0]],
    S: [[0, 1, 1, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [0, 0, 1, 0]], T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]],
  };
  function stroke(M, fr, ua, ya, ub, yb, t, dep) {
    let du = ub - ua, dy = yb - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
    ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb += dy * t / 2;
    const pu = -dy * t / 2, py = du * t / 2;
    quad(M, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb - py, dep), fr.P(ub + pu, yb + py, dep), fr.n);
  }
  function letters(M, fr, text, u0, u1, yb, hgt, dep, maxPitch) {
    const n = text.length, pitch = Math.min((u1 - u0) / n, maxPitch), lw = Math.min(pitch * 0.7, hgt * 0.66), t = hgt * 0.13;
    let u = (u0 + u1) / 2 - pitch * n / 2;
    for (const ch of text) {
      const s = FONT[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) stroke(M, fr, o + x0 * lw, yb + y0 * hgt, o + x1 * lw, yb + y1 * hgt, t, dep);
      u += pitch;
    }
  }

  // hipped roof over a rectangle (overhang included), ridge along the longer side; soffit under it and a fascia round it
  function hipRoof(x0, x1, z0, z1, y, t, col, o = {}) {
    tint(Rf, col);
    const w = x1 - x0, d = z1 - z0;
    const A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], E = [x0, y, z1];
    let top;
    if (w >= d) {
      const r = d / 2, yr = y + r * t, zc = (z0 + z1) / 2, p = [x0 + r, yr, zc], q = [x1 - r, yr, zc];
      quad(Rf, A, B, q, p, [0, 1, -t]); quad(Rf, C, E, p, q, [0, 1, t]); tri(Rf, B, C, q, [t, 1, 0]); tri(Rf, E, A, p, [-t, 1, 0]); top = yr;
    } else {
      const r = w / 2, yr = y + r * t, xc = (x0 + x1) / 2, p = [xc, yr, z0 + r], q = [xc, yr, z1 - r];
      quad(Rf, B, C, q, p, [t, 1, 0]); quad(Rf, E, A, p, q, [-t, 1, 0]); tri(Rf, A, B, p, [0, 1, -t]); tri(Rf, C, E, q, [0, 1, t]); top = yr;
    }
    const fh = o.fh ?? 0.36;
    tint(Tr, o.soffit || SOFF);
    quad(Tr, [x0, y - fh, z0], [x1, y - fh, z0], [x1, y - fh, z1], [x0, y - fh, z1], [0, -1, 0]);
    tint(Tr, o.fascia || COPPER);
    const e = 0.05;
    bx(Tr, x0 - e, x1 + e, y - fh, y + 0.07, z0 - e, z0 + 0.1); bx(Tr, x0 - e, x1 + e, y - fh, y + 0.07, z1 - 0.1, z1 + e);
    bx(Tr, x0 - e, x0 + 0.1, y - fh, y + 0.07, z0 + 0.1, z1 - 0.1); bx(Tr, x1 - 0.1, x1 + e, y - fh, y + 0.07, z0 + 0.1, z1 - 0.1);
    return top;
  }
  // blocks under the soffit along a face (u0..u1), from the wall out to 'ov'
  function blocks(fr, u0, u1, yS, ov, step, w = 0.14, h = 0.17, col = COPPER) {
    tint(Tr, col);
    const n = Math.max(1, Math.round((u1 - u0) / step));
    for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; pr(Tr, fr, u - w / 2, u + w / 2, yS - h, yS, ov - 0.12, 0, 'fblr'); }
  }
  // a bike rack: a row of inverted-U hoops along local x from (x, z)
  function bikeRack(x, z, n, along = 'x') {
    tint(Mt, M_BLACK);
    for (let i = 0; i < n; i++) {
      const a = along === 'x' ? [x + i * 0.9, z] : [x, z + i * 0.9], dx = along === 'x' ? [0, 0.35] : [0.35, 0];
      const p = [a[0] - dx[0], a[1] - dx[1]], q = [a[0] + dx[0], a[1] + dx[1]];
      rod(Mt, [p[0], 0, p[1]], [p[0], 0.82, p[1]], 0.025); rod(Mt, [q[0], 0, q[1]], [q[0], 0.82, q[1]], 0.025);
      rod(Mt, [p[0], 0.82, p[1]], [q[0], 0.82, q[1]], 0.025);
    }
  }

  // ================================================================ TRANSPORTATION BUILDING
  // plan: north pavilion, middle range, south pavilion (local x east, z south)
  {
    const TB = 1.25, G = [1.75, 4.2], BELT = [4.7, 5.15], W2r = [5.3, 7.95], W3r = [9.3, 11.95], HEAD = [11.95, 12.3];
    const FRZ = [12.72, 13.18], SOF = 13.59, TE = 13.95, OVT = 1.3, PT = Math.tan(22 * Math.PI / 180);
    const LW = 1.0, MW = 0.16;
    // one face of the Transportation Building
    function tFace(fr, L, bays, o = {}) {
      const holes = [], gaps = [];
      for (const b of bays) {
        const gw = b.n * LW + (b.n - 1) * MW;
        // ground floor: single windows under each light, or the entrance
        if (b.door) gaps.push(...entrance(fr, holes, b.u, b.door));
        else for (let i = 0; i < b.n; i++) win(fr, holes, b.u - gw / 2 + LW / 2 + i * (LW + MW), G[0], G[1], 0.95, { mr: 0.7 });
        // two upper floors in one stone frame
        lights(fr, holes, b.u, W2r[0], W2r[1], b.n, LW, MW, { mr: 0.7 });
        lights(fr, holes, b.u, W3r[0], W3r[1], b.n, LW, MW, { mr: 0.7 });
        tint(Tr, LIME);
        const a0 = b.u - gw / 2 - 0.24, a1 = b.u + gw / 2 + 0.24;
        pr(Tr, fr, a0, b.u - gw / 2, BELT[1], HEAD[0], 0.07, 0, 'flr');
        pr(Tr, fr, b.u + gw / 2, a1, BELT[1], HEAD[0], 0.07, 0, 'flr');
        pr(Tr, fr, a0, a1, HEAD[0], HEAD[1], 0.08, 0, 'ftblr');
        pr(Tr, fr, b.u - gw / 2, b.u + gw / 2, W2r[1], W2r[1] + 0.17, 0.07, 0, 'fb');
        pr(Tr, fr, b.u - gw / 2 - 0.02, b.u + gw / 2 + 0.02, W3r[0] - 0.16, W3r[0], 0.1, 0, 'ftb');
        const ym = (W2r[1] + 0.17 + W3r[0] - 0.16) / 2;
        for (const s of [-1, 1]) pr(Tr, fr, b.u + s * gw / 4 - 0.17, b.u + s * gw / 4 + 0.17, ym - 0.17, ym + 0.17, 0.04, 0, 'ftblr');
      }
      wall(fr, 0, L, -0.2, SOF, holes, T_BRK);
      band(Tr, LIME, fr, L, -0.3, TB, 0.06, gaps);
      band(Tr, LIME, fr, L, BELT[0], BELT[1] - 0.1, 0.12);
      band(Tr, LIME, fr, L, BELT[1] - 0.1, BELT[1], 0.18);
      band(Tr, LIME, fr, L, FRZ[0], FRZ[1], 0.05);
      // carved tablets on the corner piers
      for (const u of o.tabs || []) {
        tint(Tr, LIME); pr(Tr, fr, u - 0.42, u + 0.42, 12.05, 13.3, 0.1, 0, 'ftblr');
        relief(Tr, fr, shield(u, 12.68, 0.27, 0.92), 0.07, 0.1);
        tint(Tr, CARVE); relief(Tr, fr, shield(u, 12.7, 0.13, 0.5), 0.04, 0.17);
      }
      blocks(fr, 0.3, L - 0.3, SOF, OVT, 0.7, 0.1, 0.12);
    }
    // west entrance: stone surround with TRANSPORTATION on the lintel, iron canopy on rods with globe lamps, urns
    function entrance(fr, holes, u, side) {
      const dw = 2.2, y0 = 0.32, y1 = 3.25;
      holes.push({ u, w: dw, y0, y1, bare: true });
      // doors and transom: dark frames, glass
      flat(Gl, fr, rect(u - dw / 2, u + dw / 2, y0, y1), D);
      drawDoor({ w: dw, h: y1 - y0, y0, leaf: 2.3, pull: 'bar' }, u, D, (role, u0, u1, ya, yb, d0, d1) => {
        if (role === 'glass') return; tint(Tr, role === 'pull' ? '#c6cacc' : DARKF); pr(Tr, fr, u0, u1, ya, yb, -d0, d1, 'ftblr');
      });
      tint(Tr, LIME);
      pr(Tr, fr, u - dw / 2 - 0.5, u - dw / 2, -0.2, 3.25, 0.16, 0, 'ftblr');
      pr(Tr, fr, u + dw / 2, u + dw / 2 + 0.5, -0.2, 3.25, 0.16, 0, 'ftblr');
      pr(Tr, fr, u - dw / 2 - 0.62, u + dw / 2 + 0.62, 3.25, 4.0, 0.2, 0, 'ftblr');
      pr(Tr, fr, u - dw / 2 - 0.7, u + dw / 2 + 0.7, 4.0, 4.12, 0.26, 0, 'ftblr');
      tint(Tr, CARVE); letters(Tr, fr, 'TRANSPORTATION', u - dw / 2 - 0.45, u + dw / 2 + 0.45, 3.45, 0.32, -0.215, 0.22);
      // platform and step
      tint(Tr, STEP); pr(Tr, fr, u - 2.6, u + 2.6, -0.2, y0, 1.9, 0, 'ftlr');
      colBox(...(() => { const a = fr.P(u - 2.6, 0, -1.9), b = fr.P(u + 2.6, 0, 0); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])]; })(), 0.5);
      // urns on plinths
      for (const s of [-1, 1]) {
        const p = fr.P(u + s * 2.05, 0, -1.25);
        tint(Tr, '#d9d4c8'); bx(Tr, p[0] - 0.36, p[0] + 0.36, y0, y0 + 0.85, p[2] - 0.36, p[2] + 0.36);
        bx(Tr, p[0] - 0.42, p[0] + 0.42, y0 + 0.85, y0 + 0.95, p[2] - 0.42, p[2] + 0.42);
        lathe(Tr, [[0.01, 0], [0.16, 0], [0.12, 0.12], [0.12, 0.2], [0.3, 0.32], [0.36, 0.55], [0.32, 0.75], [0.38, 0.82], [0.3, 0.86], [0.01, 0.86]], p[0], y0 + 0.95, p[2], 10);
        kit.collideCircle(...W(p[0], p[2]), 0.45, 1.8);
      }
      // suspended canopy with two rods and two globe lamps
      tint(Gl, DARKF);
      const c0 = fr.P(u - 2.8, 4.38, 0), c1 = fr.P(u + 2.8, 4.38, -1.75);
      bx(Gl, Math.min(c0[0], c1[0]), Math.max(c0[0], c1[0]), 4.4, 4.58, Math.min(c0[2], c1[2]), Math.max(c0[2], c1[2]));
      pr(Gl, fr, u - 2.85, u + 2.85, 4.28, 4.72, 1.82, -1.66, 'ftblr');
      for (const s of [-1, 1]) pr(Gl, fr, s < 0 ? u - 2.85 : u + 2.73, s < 0 ? u - 2.73 : u + 2.85, 4.28, 4.72, 1.7, 0, 'ftblr');
      pr(Gl, fr, u - 0.3, u + 0.3, 4.72, 5.05, 1.8, -1.68, 'ftblr');
      tint(Tr, '#eeeae0'); pr(Tr, fr, u - 2.7, u + 2.7, 4.37, 4.4, 1.66, 0, 'b');
      tint(Mt, M_BLACK);
      for (const s of [-1, 1]) {
        rod(Mt, fr.P(u + s * 2.5, 4.7, -1.65), fr.P(u + s * 2.5, 7.0, 0), 0.03);
        tint(Mt, M_BLACK); pr(Mt, fr, u + s * 2.5 - 0.15, u + s * 2.5 + 0.15, 6.85, 7.15, 0.05, 0, 'ftblr');
        const g = fr.P(u + s * 2.45, 4.08, -1.55);
        tint(Tr, '#f3efe2'); addG(Tr, new THREE.SphereGeometry(0.17, 10, 8).translate(g[0], g[1], g[2])); kit.lamp(g[0], g[1], g[2], 0.34, 24);
        tint(Mt, M_BLACK); rod(Mt, [g[0], 4.27, g[2]], [g[0], 4.4, g[2]], 0.02);
      }
      return [[u - dw / 2 - 0.5, u + dw / 2 + 0.5]];
    }

    const XN0 = -50.9, XN1 = -27.6, ZN0 = -29.9, ZN1 = -17;      // north pavilion
    const XM0 = -49.35, XM1 = -30.2;                              // middle range (z -17 .. 12.6)
    const XS0 = -49.9, XS1 = -28.0, ZS0 = 12.6, ZS1 = 28.15;      // south pavilion
    // north end (parking lot side): paired, quadruple and paired windows between corner piers
    tFace(frame(XN1, ZN0, 0, -1), XN1 - XN0, [{ u: 4.6, n: 2 }, { u: 11.65, n: 4 }, { u: 18.7, n: 2 }], { tabs: [0.8, XN1 - XN0 - 0.8] });
    tFace(frame(XS0, ZS1, 0, 1), XS1 - XS0, [{ u: 4.3, n: 2 }, { u: 10.95, n: 4 }, { u: 17.6, n: 2 }], { tabs: [0.8, XS1 - XS0 - 0.8] });
    // west (Mathews Avenue) front
    tFace(frame(XN0, ZN0, -1, 0), ZN1 - ZN0, [{ u: 4.4, n: 3 }, { u: 9.4, n: 3 }], { tabs: [0.8] });
    tFace(frame(XM0, ZN1, -1, 0), ZS0 - ZN1, [2.5, 7.5, 12.5, 17.5, 22.5, 27.5].map(u => ({ u, n: 3, door: u === 17.5 })));
    tFace(frame(XS0, ZS0, -1, 0), ZS1 - ZS0, [{ u: 5.0, n: 3 }, { u: 10.2, n: 3 }], { tabs: [ZS1 - ZS0 - 0.8] });
    // east (rear) side
    tFace(frame(XS1, ZS1, 1, 0), ZS1 - ZS0, [{ u: 5.35, n: 3 }, { u: 10.55, n: 3 }], { tabs: [0.8] });
    tFace(frame(XM1, ZS0, 1, 0), ZS0 - ZN1, [2.1, 7.1, 12.1, 17.1, 22.1, 27.1].map(u => ({ u, n: 3 })));
    tFace(frame(XN1, ZN1, 1, 0), ZN1 - ZN0, [{ u: 3.5, n: 3 }, { u: 8.5, n: 3 }], { tabs: [ZN1 - ZN0 - 0.8] });
    // short returns where the pavilions step out
    for (const [fr, L] of [[frame(XN0, ZN1, 0, 1), XM0 - XN0], [frame(XM1, ZN1, 0, 1), XN1 - XM1], [frame(XM0, ZS0, 0, -1), XM0 - XS0], [frame(XS1, ZS0, 0, -1), XS1 - XM1]]) {
      tFace(fr, L, []);
    }
    // roofs: the main hip over the whole length, lower cross hips over the wider pavilions
    hipRoof(XM0 - OVT, XM1 + OVT, ZN0 - OVT, ZS1 + OVT, TE, PT, R_GREY);
    hipRoof(XN0 - OVT, XN1 + OVT, ZN0 - OVT, ZN1 + OVT, TE, PT, R_GREY);
    hipRoof(XS0 - OVT, XS1 + OVT, ZS0 - OVT, ZS1 + OVT, TE, PT, R_GREY);
    // brick chimneys on the ridge (one near the north end, one behind the entrance)
    const xr = (XM0 + XM1) / 2;
    for (const [z, h] of [[-21.5, 20.6], [0.8, 20.1]]) {
      tint(Bk, CHIM); bx(Bk, xr - 0.85, xr + 0.85, 16.5, h, z - 0.55, z + 0.55);
      tint(Tr, LIME); bx(Tr, xr - 0.95, xr + 0.95, h, h + 0.22, z - 0.65, z + 0.65);
      tint(Mt, M_GREY); cyl(Mt, 0.18, 0.18, 0.9, xr + 0.35, h + 0.22, z, 8); cyl(Mt, 0.28, 0.28, 0.08, xr + 0.35, h + 1.12, z, 8);
    }
    // north end: concrete areaway wall with a white pipe rail, and bike racks by the north-west corner
    {
      const z = ZN0 - 1.9, x0 = -41.5, x1 = -29.0;
      tint(Tr, CONC); bx(Tr, x0, x1, -0.2, 0.95, z - 0.25, z); bx(Tr, x1 - 0.25, x1, -0.2, 0.95, z, ZN0);
      tint(Mt, M_WHITE);
      rod(Mt, [x0, 1.95, z - 0.12], [x1 - 0.12, 1.95, z - 0.12], 0.03); rod(Mt, [x0, 1.45, z - 0.12], [x1 - 0.12, 1.45, z - 0.12], 0.025);
      for (let x = x0 + 0.1; x <= x1; x += 2.07) rod(Mt, [x, 0.95, z - 0.12], [x, 1.97, z - 0.12], 0.025);
      tint(Tr, '#4a4b48'); bx(Tr, x0 + 0.05, x1 - 0.3, 0.01, 0.06, z, ZN0 - 0.05);
      colBox(x0, x1, z - 0.3, ZN0, 1.9);
      bikeRack(-49.6, ZN0 - 3.6, 8);
      colBox(-50.2, -42.6, ZN0 - 4.0, ZN0 - 3.2, 0.9);
    }
    const fp = kit.footprint('w137918183');
    if (fp) kit.collidePoly(fp.outer, 18);
    // planting: shrubs along the front and flanking the entrance
    for (const z of [-12.4, -7.3, 6.0, 9.7, 19.0, 24.5]) { const [x, zz] = W(XM0 - 1.5, z); kit.shrub(x, 0, zz, 1.4, 2.0); }
    for (const z of [0.5 - 4.2, 0.5 + 4.2]) { const [x, zz] = W(XM0 - 1.8, z); kit.shrub(x, 0, zz, 2.1, 2.6); }
    for (const z of [-24.0, 22.0]) { const [x, zz] = W(XN1 + 1.6, z); kit.shrub(x, 0, zz, 1.3, 1.8, [0.85, 0.92, 0.85]); }
  }

  // ================================================================ CERAMICS BUILDING
  {
    const CB = 1.3, G = [1.85, 3.95], BELT = [4.35, 5.17], W2r = [5.4, 7.65], W3r = [8.75, 11.05], BND = [11.22, 11.42];
    const ATT = 12.05, COR = [12.72, 13.1], SOF = 13.32, CE = 13.66, OV = 1.2, PT = Math.tan(26 * Math.PI / 180);
    let WW = 1.2;
    const capital = (fr, u, w = 0.95) => {
      tint(Tr, TC); pr(Tr, fr, u - w / 2, u + w / 2, 10.85, 11.5, 0.17, 0, 'ftblr');
      tint(Tr, GREEN); relief(Tr, fr, [[u - 0.24, 10.95], [u + 0.24, 10.95], [u + 0.32, 11.4], [u - 0.32, 11.4]], 0.03, 0.17);
      tint(Tr, TC); pr(Tr, fr, u - 0.12, u + 0.12, 9.6, 10.85, 0.13, 0, 'flr');
      tint(Tr, GREEN); pr(Tr, fr, u - 0.06, u + 0.06, 9.75, 10.7, 0.15, 0, 'f');
    };
    const cartouche = (fr, u) => {
      tint(Tr, TC); relief(Tr, fr, shield(u, 12.05, 0.56, 1.85), 0.18, 0.14);
      tint(Tr, GREEN); relief(Tr, fr, shield(u, 12.1, 0.2, 0.7), 0.05, 0.32);
      tint(Tr, TC);
      for (const s of [-1, 1]) addG(Tr, new THREE.CylinderGeometry(0.11, 0.11, 0.34, 8).rotateX(Math.PI / 2).applyMatrix4(new THREE.Matrix4().makeTranslation(u + s * 0.5, 12.85, 0.36)).applyMatrix4(fr.m));
    };
    // per-window ornaments: diamond in the spandrel under the third floor and a green square in the attic band
    const orn = (fr, u, attic = true, dia = true) => {
      if (dia) { tint(Tr, TC); relief(Tr, fr, diamond(u, 8.2, 0.34), 0.03); tint(Tr, GREEN); relief(Tr, fr, diamond(u, 8.2, 0.17), 0.02, 0.03); }
      if (attic) { tint(Tr, TC); relief(Tr, fr, rect(u - 0.3, u + 0.3, ATT - 0.3, ATT + 0.3), 0.025); tint(Tr, GREEN); relief(Tr, fr, rect(u - 0.18, u + 0.18, ATT - 0.18, ATT + 0.18), 0.02, 0.025); }
    };
    // a pair-of-windows bay between piers (front), or plain windows (rear)
    function cFace(fr, L, o) {
      const holes = [], gaps = [];
      const piers = o.piers || [], wins = o.wins || [], gwins = o.gwins ?? wins;
      WW = o.ww ?? 1.2;
      for (const u of wins) {
        win(fr, holes, u, W2r[0], W2r[1], WW, { sill: false });
        win(fr, holes, u, W3r[0], W3r[1], WW, { sillCol: TC });
        if (!o.plain) orn(fr, u); else orn(fr, u, true, false);
      }
      for (const u of gwins) win(fr, holes, u, G[0], G[1], WW, { sillCol: TC });
      for (const u of piers) {
        const pw = (o.pw ?? 0.84) / 2; tint(Bk, C_BRK); pr(Bk, fr, u - pw, u + pw, BELT[1], COR[0], 0.12, 0, 'flr');
        capital(fr, u, pw * 2 + 0.1);
      }
      for (const u of o.corners || []) {
        tint(Bk, C_BRK); pr(Bk, fr, u - 0.7, u + 0.7, BELT[1], COR[0], 0.09, 0, 'flr');
        tint(Bk, '#5e4636'); for (let y = BELT[1] + 0.1; y < 11.2; y += 0.52) pr(Bk, fr, u - 0.7, u + 0.7, y, y + 0.42, 0.14, 0, 'ftblr');
        cartouche(fr, u);
      }
      if (o.door) gaps.push(...cPortal(fr, holes, o.door, o.label));
      if (o.rearDoor) rearDoor(fr, holes, o.rearDoor);
      wall(fr, 0, L, -0.2, SOF, holes, C_BRK);
      band(Tr, TC, fr, L, -0.3, CB, 0.08, gaps);
      tint(Tr, TC); band(Tr, TC, fr, L, CB - 0.05, CB + 0.08, 0.13, gaps);
      band(Tr, TC, fr, L, BELT[0], BELT[1] - 0.14, 0.2);
      band(Tr, TC, fr, L, BELT[1] - 0.14, BELT[1], 0.27);
      band(Tr, TC, fr, L, W2r[0] - 0.13, W2r[0], 0.06);      // continuous second-floor sill
      if (!o.plain && wins.length) band(Tr, TC, fr, L, W2r[1], W2r[1] + 0.16, 0.04);
      band(Tr, TC, fr, L, BND[0], BND[1], 0.05);
      band(Tr, TC, fr, L, COR[0], COR[1] - 0.15, 0.1);
      band(Tr, TC, fr, L, COR[1] - 0.15, COR[1], 0.18);
      // eave brackets
      tint(Tr, COPPER);
      const n = Math.max(1, Math.round((L - 0.6) / 1.7));
      for (let i = 0; i <= n; i++) {
        const u = 0.3 + (L - 0.6) * i / n;
        pr(Tr, fr, u - 0.11, u + 0.11, COR[1], SOF, OV - 0.2, 0, 'fblr');
        pr(Tr, fr, u - 0.11, u + 0.11, COR[1] - 0.45, COR[1], 0.3, 0, 'fblr');
      }
    }
    // pavilion portal: terra cotta frame inlaid with green tile, double doors, panel in the belt course, steps
    function cPortal(fr, holes, u, label) {
      const dw = 1.9, y0 = 1.1, y1 = 3.55;
      holes.push({ u, w: dw, y0, y1, bare: true });
      tint(Tr, WOOD); flat(Tr, fr, rect(u - dw / 2, u + dw / 2, y0, 3.0), D - 0.02);
      tint(Tr, '#5c381f'); pr(Tr, fr, u - 0.025, u + 0.025, y0, 3.0, -D + 0.05, D, 'f');
      for (const s of [-1, 1]) { tint(Gl, '#1d262b'); flat(Gl, fr, rect(u + s * 0.5 - 0.22, u + s * 0.5 + 0.22, 1.9, 2.75), D - 0.04); }
      flat(Gl, fr, rect(u - dw / 2, u + dw / 2, 3.05, y1), D);
      tint(Tr, DARKF); pr(Tr, fr, u - dw / 2, u + dw / 2, 3.0, 3.07, -D + 0.04, D, 'f');
      tint(Tr, TC);
      for (const s of [-1, 1]) {
        pr(Tr, fr, s < 0 ? u - 1.75 : u + dw / 2, s < 0 ? u - dw / 2 : u + 1.75, -0.2, 4.0, 0.18, 0, 'ftblr');
        tint(Tr, GREEN);
        for (let k = 0; k < 7; k++) { const y = 1.05 + k * 0.42, uu = u + s * 1.32; relief(Tr, fr, diamond(uu, y, 0.12), 0.02, 0.18); }
        tint(Tr, TC);
      }
      pr(Tr, fr, u - 1.75, u + 1.75, 3.55, 4.35, 0.2, 0, 'ftblr');
      // panel in the belt course
      pr(Tr, fr, u - 1.85, u + 1.85, 4.3, 5.32, 0.34, 0, 'ftblr');
      tint(Tr, TC); pr(Tr, fr, u - 1.7, u + 1.7, 4.42, 5.2, 0.37, 0, 'f');
      if (label) { tint(Tr, CARVE); letters(Tr, fr, label, u - 1.5, u + 1.5, 4.55, 0.5, -0.385, 0.42); }
      tint(Tr, GREEN); for (const s of [-1, 1]) relief(Tr, fr, rect(u + s * 1.78 - 0.1, u + s * 1.78 + 0.1, 4.45, 5.15), 0.03, 0.34);
      // steps with iron handrails
      const out = steps(fr, u, 1.3, y0, 1.1);
      for (const s of [-1, 1]) handrail(fr, u + s * 1.15, y0, 1.1, out);
      return [[u - 1.75, u + 1.75]];
    }
    // rear door with a terra cotta hood on scrolled brackets
    function rearDoor(fr, holes, u) {
      holes.push({ u, w: 1.7, y0: 0.5, y1: 3.0, bare: true });
      tint(Tr, WOOD); flat(Tr, fr, rect(u - 0.85, u + 0.85, 0.5, 2.55), D - 0.02);
      flat(Gl, fr, rect(u - 0.85, u + 0.85, 2.6, 3.0), D);
      tint(Tr, TC);
      pr(Tr, fr, u - 1.2, u + 1.2, 3.05, 3.4, 0.85, 0, 'ftblr');
      for (const s of [-1, 1]) { pr(Tr, fr, u + s * 1.0 - 0.12, u + s * 1.0 + 0.12, 2.4, 3.05, 0.25, 0, 'fblr'); pr(Tr, fr, u + s * 1.0 - 0.12, u + s * 1.0 + 0.12, 2.75, 3.05, 0.65, 0, 'fb'); }
      steps(fr, u, 1.0, 0.5, 0.9);
    }
    const spread = (u0, u1, n) => Array.from({ length: n }, (_, i) => u0 + (u1 - u0) * (i + 0.5) / n);
    const CN = [29.7, 51.4, -28.8, -13.1], CM = [33.85, 49.54], CS = [32.0, 51.1, 14.1, 29.5];
    // Goodwin Avenue (east) front: middle range of eight pier bays, two pavilions with portals
    {
      const L = 14.1 - -13.1, fr = frame(CM[1], 14.1, 1, 0);
      const piers = [], wins = [];
      for (let k = 0; k < 8; k++) { const c = 1.7 + 3.4 * k; wins.push(c - 0.62, c + 0.62); if (k) piers.push(3.4 * k); }
      cFace(fr, L, { piers, wins });
    }
    for (const [x, zA, zB, label] of [[CN[1], CN[3], CN[2], null], [CS[1], CS[3], CS[2], 'CERAMICS']]) {
      const L = Math.abs(zB - zA), fr = frame(x, Math.max(zA, zB), 1, 0), c = L / 2;
      const wins = [-2, -1, 0, 1, 2].map(k => c + k * 2.2);
      cFace(fr, L, { wins, ww: 1.5, gwins: [c - 5.2, c - 3.0, c + 3.0, c + 5.2], piers: [c - 3.3, c - 1.1, c + 1.1, c + 3.3], pw: 0.6, corners: [0.7, L - 0.7], door: c, label });
    }
    // pavilion ends (north and south), three bays of paired windows
    for (const [fr, L] of [[frame(CN[1], CN[2], 0, -1), CN[1] - CN[0]], [frame(CS[0], CS[3], 0, 1), CS[1] - CS[0]]]) {
      const inner = L - 2.8, wins = [], piers = [];
      for (let k = 0; k < 3; k++) { const c = 1.4 + inner * (k + 0.5) / 3; wins.push(c - 0.7, c + 0.7); if (k) piers.push(1.4 + inner * k / 3); }
      cFace(fr, L, { wins, piers, corners: [0.7, L - 0.7] });
    }
    // rear (west) side: plain paired windows, back door with a hood
    {
      const fr = frame(CM[0], -13.1, -1, 0), L = 27.2, wins = [];
      for (let k = 0; k < 8; k++) { const c = 1.7 + 3.4 * k; if (k !== 4) wins.push(c - 0.62, c + 0.62); else wins.push(c); }
      cFace(fr, L, { wins, gwins: wins.filter(u => Math.abs(u - 15.3) > 1.2), plain: true, rearDoor: 15.3 });
    }
    cFace(frame(CN[0], CN[2], -1, 0), CN[3] - CN[2], { wins: spread(1.0, 14.7, 5).flatMap(c => [c]), plain: true, corners: [0.7] });
    // south pavilion west face: the kiln house link joins it (z 20.7..24.5), so no windows low down there
    cFace(frame(CS[0], CS[2], -1, 0), CS[3] - CS[2], { wins: [2.4, 4.6, 10.8, 13.0], gwins: [2.4, 13.0], plain: true, corners: [CS[3] - CS[2] - 0.7] });
    // returns where the pavilions step out
    for (const [fr, L] of [[frame(CN[0], CN[3], 0, 1), CM[0] - CN[0]], [frame(CM[1], CN[3], 0, 1), CN[1] - CM[1]],
      [frame(CM[0], CS[2], 0, -1), CM[0] - CS[0]], [frame(CS[1], CS[2], 0, -1), CS[1] - CM[1]]]) cFace(fr, L, { plain: true });
    // red tile roofs
    hipRoof(CM[0] - OV, CM[1] + OV, CN[2] - OV, CS[3] + OV, CE, PT, R_TILE, { fh: 0.34 });
    hipRoof(CN[0] - OV, CN[1] + OV, CN[2] - OV, CN[3] + OV, CE, PT, R_TILE, { fh: 0.34 });
    hipRoof(CS[0] - OV, CS[1] + OV, CS[2] - OV, CS[3] + OV, CE, PT, R_TILE, { fh: 0.34 });
    // roof vents
    tint(Mt, M_GREY);
    for (const [x, z] of [[44.5, -6], [44.5, 6], [38.5, -20], [44, 22]]) { cyl(Mt, 0.2, 0.2, 1.0, x, 15.6, z, 8); cyl(Mt, 0.34, 0.3, 0.2, x, 16.6, z, 8); }
    const fp = kit.footprint('w137918172');
    if (fp) kit.collidePoly(fp.outer, 15);
    // front beds: small ornamental trees and shrubs either side of the portals, bike rack by the south portal
    for (const zc of [-20.95, 21.8]) {
      for (const s of [-1, 1]) { const [x, z] = W(54.2, zc + s * 4.3); kit.tree(x, 0, z, 5.2, 'orn'); }
      for (const s of [-1, 1]) { const [x, z] = W(52.4, zc + s * 2.6); kit.shrub(x, 0, z, 1.2, 1.6, [0.85, 0.92, 0.85]); }
    }
    for (const z of [-9, -2, 5, 11]) { const [x, zz] = W(50.6, z); kit.shrub(x, 0, zz, 0.9, 1.6, [1.05, 1.0, 0.85]); }
    tint(Tr, '#3a2a22');
    for (const zc of [-20.95, 21.8]) for (const s of [-1, 1]) bx(Tr, CN[1] + 0.1, 55.6, 0.0, 0.05, zc + s * 1.9 - (s < 0 ? 4.2 : 0), zc + s * 1.9 + (s > 0 ? 4.2 : 0));
  }

  // ================================================================ CERAMICS KILN HOUSE
  {
    const KE = 8.4, PK = Math.tan(30 * Math.PI / 180), OVK = 0.45;
    const HX0 = -20.3, HX1 = 26.3, HZ0 = 15.5, HZ1 = 29.8;       // kiln hall (E-W)
    const WX0 = -20.3, WX1 = -6.0, WZ0 = -13.7;                  // west wing (N-S, runs into the hall)
    const xr = (WX0 + WX1) / 2, zr = (HZ0 + HZ1) / 2, YR = KE + (HZ1 - HZ0 + 2 * OVK) / 2 * PK;
    const tall = (fr, holes, u, w = 2.0, y0 = 2.0, y1 = 7.1) => win(fr, holes, u, y0, y1, w, { col: DARKF, mr: 0.62, cols: 3, rows: 3, t: 0.06, sillCol: CONC });
    const high = (fr, holes, u, w = 1.5, y0 = 4.9, y1 = 6.9, o = {}) => o.infill ? (holes.push({ u, w, y0, y1, infill: INFILL, depth: 0.1 }), tint(Tr, CONC), pr(Tr, fr, u - w / 2 - 0.08, u + w / 2 + 0.08, y0 - 0.12, y0, 0.08, 0, 'ftlr'))
      : win(fr, holes, u, y0, y1, w, { col: DARKF, mr: 0, cols: 2, rows: 2, t: 0.06, sillCol: CONC });
    const kBase = (fr, L, gaps = []) => { band(Tr, CONC, fr, L, -0.3, 1.05, 0.05, gaps); band(Bk, K_BRK, fr, L, KE - 0.62, KE - 0.4, 0.1); };
    // west wing, west face (service drive side): tall industrial windows between brick pilasters
    {
      const L = HZ1 - WZ0, fr = frame(WX0, WZ0, -1, 0), holes = [];
      const n = 9, step = L / n;
      for (let k = 0; k < n; k++) { const c = step * (k + 0.5); if (k >= 7) high(fr, holes, c, 1.6, 4.6, 6.9, { infill: k === 8 }); else tall(fr, holes, c); }
      wall(fr, 0, L, -0.2, KE, holes, K_BRK);
      tint(Bk, K_BRK); for (let k = 1; k < n; k++) pr(Bk, fr, step * k - 0.3, step * k + 0.3, 1.05, KE - 0.62, 0.15, 0, 'flr');
      kBase(fr, L);
    }
    // west wing, north face: tall windows and a large freight door
    {
      const L = WX1 - WX0, fr = frame(WX1, WZ0, 0, -1), holes = [];
      tall(fr, holes, 2.6); tall(fr, holes, L - 2.6);
      holes.push({ u: L / 2, w: 3.2, y0: 0.05, y1: 3.9, bare: true });
      tint(Tr, '#5e625f'); flat(Tr, fr, rect(L / 2 - 1.6, L / 2 + 1.6, 0.05, 3.9), 0.2);
      tint(Tr, '#4b4f4c'); for (let y = 0.4; y < 3.9; y += 0.42) pr(Tr, fr, L / 2 - 1.6, L / 2 + 1.6, y, y + 0.05, -0.17, 0.2, 'f');
      tint(Tr, CONC); pr(Tr, fr, L / 2 - 1.85, L / 2 + 1.85, 3.9, 4.25, 0.1, 0, 'ftblr');
      high(fr, holes, L / 2, 2.6, 5.4, 7.3);
      wall(fr, 0, L, -0.2, KE, holes, K_BRK);
      kBase(fr, L, [[L / 2 - 1.6, L / 2 + 1.6]]);
    }
    // west wing, court side (above the low annex)
    {
      const L = HZ0 - -2.2, fr = frame(WX1, HZ0, 1, 0), holes = [];
      for (const u of [3.0, 7.5, 12.0, 16.0]) high(fr, holes, u, 1.6, 5.2, 7.2);
      wall(fr, 0, L, 3.9, KE, holes, K_BRK);
      band(Bk, K_BRK, fr, L, KE - 0.62, KE - 0.4, 0.1);
    }
    // hall, south face: high windows (several bricked in) over a concrete base
    {
      const L = HX1 - HX0, fr = frame(HX0, HZ1, 0, 1), holes = [];
      for (let k = 0; k < 10; k++) { const u = 2.4 + k * 4.7; if (u < L - 1) high(fr, holes, u, 1.5, 4.9, 6.9, { infill: k % 3 !== 2 }); }
      for (let k = 1; k < 9; k++) { const u = 2.4 + k * 4.7 + 2.35; holes.push({ u, w: 1.5, y0: 3.3, y1: 4.2, infill: INFILL, depth: 0.06 }); tint(Tr, CONC); pr(Tr, fr, u - 0.85, u + 0.85, 3.18, 3.3, 0.07, 0, 'ftlr'); }
      wall(fr, 0, L, -0.2, KE, holes, K_BRK);
      kBase(fr, L);
      tint(Mt, M_GREY); rod(Mt, fr.P(L - 1.2, 0.2, -0.12), fr.P(L - 1.2, KE - 0.3, -0.12), 0.06, 6);
    }
    // hall, court (north) side above the annex
    {
      const L = HX1 - WX1, fr = frame(HX1, HZ0, 0, -1), holes = [];
      for (let k = 0; k < 7; k++) high(fr, holes, 2.4 + k * 4.6, 1.5, 5.2, 7.3);
      wall(fr, 0, L, 3.9, KE, holes, K_BRK); wall(fr, 0, 3, -0.2, 3.9, [], K_BRK);   // (down to the ground past the annex's end)
      band(Bk, K_BRK, fr, L, KE - 0.62, KE - 0.4, 0.1);
    }
    // hall, east gable facing the Ceramics Building: stepped parapet with stone coping and kneelers, oculus, louvre
    {
      const L = HZ1 - HZ0, fr = frame(HX1, HZ1, 1, 0), c = L / 2, yS = KE + 1.25, yA = YR + 1.2;
      const outline = [[0, -0.2], [L, -0.2], [L, yS], [L - 0.5, yS], [c, yA], [0.5, yS], [0, yS]];
      const holes = [{ circle: true, u: c, y: 10.2, r: 0.85 }];
      const lv = c - 3.9;
      holes.push({ u: lv, w: 0.9, y0: 4.3, y1: 5.5, bare: true });
      tint(Tr, '#2a2c2b'); flat(Tr, fr, rect(lv - 0.45, lv + 0.45, 4.3, 5.5), 0.2);
      wall(fr, 0, L, -0.2, yA, holes, K_BRK, outline);
      tint(Tr, '#575a57'); for (let y = 4.42; y < 5.4; y += 0.18) pr(Tr, fr, lv - 0.43, lv + 0.43, y, y + 0.05, -0.1, 0.16, 'ft');
      tint(Tr, CONC); pr(Tr, fr, lv - 0.55, lv + 0.55, 4.18, 4.3, 0.07, 0, 'ftlr');
      // ring of stone round the oculus (a flat annulus) and a cross bar
      { const o = holePts({ circle: true, u: c, y: 10.2, r: 1.15 }), i = holePts({ circle: true, u: c, y: 10.2, r: 0.85 });
        tint(Tr, LIME); const sh = shapeOf(o); sh.holes.push(pathOf(i)); const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, 0.08); g.applyMatrix4(fr.m); addG(Tr, g);
        edges(Tr, fr, o, 0.08, c, 10.2); }
      tint(Tr, DARKF); pr(Tr, fr, c - 0.85, c + 0.85, 10.17, 10.23, -D + 0.04, D, 'f'); pr(Tr, fr, c - 0.03, c + 0.03, 9.35, 11.05, -D + 0.04, D, 'f');
      // parapet thickness (back face and top) and coping
      tint(Bk, K_BRK);
      quad(Bk, fr.P(L - 0.5, yS, 0.45), fr.P(c, yA, 0.45), fr.P(c, YR - 0.2, 0.45), fr.P(L - 0.5, KE, 0.45), [-1, 0, 0]);
      quad(Bk, fr.P(c, yA, 0.45), fr.P(0.5, yS, 0.45), fr.P(0.5, KE, 0.45), fr.P(c, YR - 0.2, 0.45), [-1, 0, 0]);
      tint(Tr, LIME);
      for (const [a, b] of [[[L - 0.5, yS], [c, yA]], [[0.5, yS], [c, yA]]]) beam(Tr, fr.P(a[0], a[1] + 0.08, 0.2), fr.P(b[0], b[1] + 0.08, 0.2), 0.62, 0.17);
      for (const u of [0.25, L - 0.25]) pr(Tr, fr, u - 0.4, u + 0.4, yS - 0.5, yS + 0.08, 0.12, 0.5, 'ftblr');
      kBase(fr, L);
    }
    // roofs: west wing hip running the full depth, hall gable meeting it with valleys
    hipRoof(WX0 - OVK, WX1 + OVK, WZ0 - OVK, HZ1 + OVK, KE, PK, R_TILE, { fh: 0.25, fascia: '#4f3a2e', soffit: '#4a3a30' });
    {
      tint(Rf, R_TILE);
      const zn = HZ0 - OVK, zs = HZ1 + OVK;
      quad(Rf, [WX1 + OVK, KE, zn], [HX1, KE, zn], [HX1, YR, zr], [xr, YR, zr], [0, 1, -PK]);
      quad(Rf, [WX1 + OVK, KE, zs], [HX1, KE, zs], [HX1, YR, zr], [xr, YR, zr], [0, 1, PK]);
      tint(Tr, '#4a3a30'); quad(Tr, [WX1 + OVK, KE - 0.25, zn], [HX1, KE - 0.25, zn], [HX1, KE - 0.25, HZ0], [WX1 + OVK, KE - 0.25, HZ0], [0, -1, 0]);
      quad(Tr, [WX1 + OVK, KE - 0.25, HZ1], [HX1, KE - 0.25, HZ1], [HX1, KE - 0.25, zs], [WX1 + OVK, KE - 0.25, zs], [0, -1, 0]);
      tint(Tr, '#4f3a2e'); bx(Tr, WX1 + OVK, HX1, KE - 0.25, KE + 0.06, zn - 0.05, zn + 0.08); bx(Tr, WX1 + OVK, HX1, KE - 0.25, KE + 0.06, zs - 0.08, zs + 0.05);
      // ridge ventilators and a brick chimney
      tint(Mt, M_GREY);
      for (const x of [2.0, 10.0, 18.0]) { bx(Mt, x - 0.9, x + 0.9, YR - 0.3, YR + 0.9, zr - 0.6, zr + 0.6); bx(Mt, x - 1.1, x + 1.1, YR + 0.9, YR + 1.05, zr - 0.8, zr + 0.8); }
      tint(Bk, CHIM); bx(Bk, 22.6, 23.8, YR - 1.5, YR + 2.6, zr - 1.3, zr - 0.1);
      tint(Tr, CONC); bx(Tr, 22.5, 23.9, YR + 2.6, YR + 2.78, zr - 1.4, zr);
      tint(Bk, CHIM); bx(Bk, xr - 0.75, xr + 0.75, YR - 1.0, YR + 3.2, -4.5, -3.0);
      tint(Tr, CONC); bx(Tr, xr - 0.85, xr + 0.85, YR + 3.2, YR + 3.38, -4.6, -2.9);
    }
    // low flat-roofed annexes in the service court
    {
      const AH = 4.0;
      const A = [WX1, 24.0, 10.0, HZ0], B = [WX1, -1.5, -2.2, 10.0];
      const fA = frame(A[1], A[2], 0, -1), LA = A[1] - B[1], hA = [];
      for (const u of [2.5, 6.5, 13.5, 17.5, 21.5]) win(fA, hA, u, 1.4, 2.9, 1.3, { col: DARKF, cols: 2, mr: 0.5, sillCol: CONC });
      hA.push({ u: 10.0, w: 3.0, y0: 0.05, y1: 3.2, bare: true }); tint(Tr, '#6a6e6a'); flat(Tr, fA, rect(8.5, 11.5, 0.05, 3.2), 0.18);
      hA.push({ u: 24.5, w: 1.0, y0: 0.05, y1: 2.3, bare: true }); tint(Tr, '#6a6e6a'); flat(Tr, fA, rect(24.0, 25.0, 0.05, 2.3), 0.18);
      wall(fA, 0, LA, -0.2, AH, hA, K_BRK);
      const fE = frame(A[1], A[3], 1, 0), hE = []; win(fE, hE, (A[3] - A[2]) / 2, 1.4, 2.9, 1.3, { col: DARKF, cols: 2, sillCol: CONC });
      wall(fE, 0, A[3] - A[2], -0.2, AH, hE, K_BRK);
      const fB = frame(B[1], B[3], 1, 0), LB = B[3] - B[2], hB = [];
      for (const u of [2.0, 6.0]) win(fB, hB, u, 1.4, 2.9, 1.3, { col: DARKF, cols: 2, sillCol: CONC });
      hB.push({ u: 9.8, w: 1.0, y0: 0.05, y1: 2.3, bare: true }); tint(Tr, '#6a6e6a'); flat(Tr, fB, rect(9.3, 10.3, 0.05, 2.3), 0.18);
      wall(fB, 0, LB, -0.2, AH, hB, K_BRK);
      tint(Rf, R_FLAT);
      quad(Rf, [A[0], AH - 0.1, A[2]], [A[1], AH - 0.1, A[2]], [A[1], AH - 0.1, A[3]], [A[0], AH - 0.1, A[3]], [0, 1, 0]);
      quad(Rf, [B[0], AH - 0.1, B[2]], [B[1], AH - 0.1, B[2]], [B[1], AH - 0.1, B[3]], [B[0], AH - 0.1, B[3]], [0, 1, 0]);
      tint(Tr, CONC);
      bx(Tr, A[0] - 0.08, A[1] + 0.08, AH, AH + 0.2, A[2] - 0.08, A[2] + 0.25); bx(Tr, A[1] - 0.25, A[1] + 0.08, AH, AH + 0.2, A[2], A[3]);
      bx(Tr, B[1] - 0.25, B[1] + 0.08, AH, AH + 0.2, B[2] - 0.08, B[3]); bx(Tr, B[0], B[1] + 0.08, AH, AH + 0.2, B[2] - 0.08, B[2] + 0.25);
      colBox(A[0], A[1], A[2], A[3], AH); colBox(B[0], B[1], B[2], B[3], AH);
      // court paving with a couple of service bins
      tint(Tr, '#8f8d86'); bx(Tr, -1.5, 26.3, -0.2, 0.03, -2.2, 10.0);
      tint(Mt, '#3f5a46'); bx(Mt, 15.0, 17.0, 0, 1.3, 7.7, 9.0); bx(Mt, 17.4, 19.4, 0, 1.3, 7.7, 9.0); colBox(15.0, 19.4, 7.7, 9.0, 1.3);
    }
    // the link to the Ceramics Building: one storey of brick, low gable parapet, copper hood, double doors up steps
    {
      const X0 = 26.25, X1 = 32.0, Z0 = 20.72, Z1 = 24.5, LH = 4.3, c = (X1 - X0) / 2;
      const fS = frame(X0, Z1, 0, 1), hS = [];
      hS.push({ u: c, w: 1.9, y0: 1.0, y1: 3.3, bare: true });
      tint(Tr, WOOD); flat(Tr, fS, rect(c - 0.95, c + 0.95, 1.0, 3.3), 0.2);
      tint(Gl, '#1d262b'); for (const s of [-1, 1]) flat(Gl, fS, rect(c + s * 0.48 - 0.2, c + s * 0.48 + 0.2, 2.1, 3.0), 0.18);
      tint(Tr, '#5c381f'); pr(Tr, fS, c - 0.025, c + 0.025, 1.0, 3.3, -0.15, 0.2, 'f');
      wall(fS, 0, X1 - X0, -0.3, LH + 0.9, hS, K_BRK, [[0, -0.3], [X1 - X0, -0.3], [X1 - X0, LH], [c, LH + 0.9], [0, LH]]);
      tint(Tr, LIME); for (const s of [-1, 1]) beam(Tr, fS.P(c + s * (X1 - X0) / 2, LH + 0.06, 0.12), fS.P(c, LH + 0.96, 0.12), 0.4, 0.14);
      tint(Tr, COPPER); pr(Tr, fS, c - 1.6, c + 1.6, 3.55, 3.75, 1.15, 0, 'ftblr');
      tint(Mt, M_BLACK); for (const s of [-1, 1]) rod(Mt, fS.P(c + s * 1.45, 3.75, -1.05), fS.P(c + s * 1.45, 4.5, 0), 0.02);
      const out = steps(fS, c, 1.25, 1.0, 1.0, CONC);
      for (const s of [-1, 1]) handrail(fS, c + s * 1.1, 1.0, 1.0, out);
      const fN = frame(X1, Z0, 0, -1), hN = []; win(fN, hN, c, 1.6, 3.2, 1.4, { col: DARKF, cols: 2, sillCol: CONC });
      wall(fN, 0, X1 - X0, -0.3, LH + 0.9, hN, K_BRK, [[0, -0.3], [X1 - X0, -0.3], [X1 - X0, LH], [c, LH + 0.9], [0, LH]]);
      tint(Rf, R_FLAT); quad(Rf, [X0, LH - 0.05, Z0], [X1, LH - 0.05, Z0], [X1, LH - 0.05, Z1], [X0, LH - 0.05, Z1], [0, 1, 0]);
      kit.collidePoly([W(X0, Z0), W(X1, Z0), W(X1, Z1), W(X0, Z1)], LH);
    }
    const fp = kit.footprint('w137918165');
    if (fp) kit.collidePoly(fp.outer, 14.5);
    for (const x of [-15, -2, 9, 20]) { const [wx, wz] = W(x, HZ1 + 1.4); kit.shrub(wx, 0, wz, 1.1, 1.6, [0.9, 0.95, 0.85]); }
  }

  // ================================================================ NUCLEAR ENGINEERING LABORATORY
  {
    const NX0 = -6.05, NX1 = 24.6, NZ0 = -15.76, NZ1 = -2.2, NT = 12.3;
    const G = [1.45, 3.65], BELT = [4.4, 4.68], F2 = [5.2, 7.5], F3 = [8.85, 11.05];
    const nwin = (fr, holes, u, y0, y1) => win(fr, holes, u, y0, y1, 1.55, { cols: 2, mr: 0.6, rows: 0, sillCol: LIME });
    function nFace(fr, L, us, o = {}) {
      const holes = [], gaps = [];
      for (const u of us) {
        if (o.door !== u && !o.only3) nwin(fr, holes, u, G[0], G[1]);
        if (!o.only3) nwin(fr, holes, u, F2[0], F2[1]);
        nwin(fr, holes, u, F3[0], F3[1]);
        tint(Tr, LIME); pr(Tr, fr, u - 0.86, u + 0.86, F3[1], F3[1] + 0.26, 0.06, 0, 'ftblr');
        if (!o.only3) pr(Tr, fr, u - 0.86, u + 0.86, F2[1], F2[1] + 0.26, 0.06, 0, 'ftblr');
      }
      if (o.door !== undefined) {
        const u = o.door, dw = 2.0;
        holes.push({ u, w: dw, y0: 0.55, y1: 3.2, bare: true });
        tint(Tr, WOOD); flat(Tr, fr, rect(u - dw / 2, u + dw / 2, 0.55, 2.75), D - 0.02);
        flat(Gl, fr, rect(u - dw / 2, u + dw / 2, 2.8, 3.2), D);
        tint(Tr, DARKF); pr(Tr, fr, u - 0.025, u + 0.025, 0.55, 2.75, -D + 0.05, D, 'f');
        tint(Tr, LIME);
        pr(Tr, fr, u - 1.75, u - dw / 2, -0.2, 3.9, 0.14, 0, 'ftblr'); pr(Tr, fr, u + dw / 2, u + 1.75, -0.2, 3.9, 0.14, 0, 'ftblr');
        pr(Tr, fr, u - 1.75, u + 1.75, 3.2, 3.9, 0.14, 0, 'ftblr'); pr(Tr, fr, u - 1.9, u + 1.9, 3.9, 4.12, 0.24, 0, 'ftblr');
        const out = steps(fr, u, 1.4, 0.55, 1.2);
        for (const s of [-1, 1]) handrail(fr, u + s * 1.25, 0.55, 1.2, out);
        gaps.push([u - 1.75, u + 1.75]);
      }
      wall(fr, 0, L, -0.2, NT, holes, N_BRK);
      band(Tr, LIME, fr, L, -0.3, 1.0, 0.07, gaps);
      band(Tr, LIME, fr, L, BELT[0], BELT[1], 0.08, gaps);
    }
    const spread = (L, n, p) => Array.from({ length: n }, (_, i) => L / 2 + (i - (n - 1) / 2) * p);
    const LN = NX1 - NX0, LE = NZ1 - NZ0;
    const north = spread(LN, 9, 3.3);
    nFace(frame(NX1, NZ0, 0, -1), LN, north, { door: north[4] });
    nFace(frame(NX1, NZ1, 1, 0), LE, spread(LE, 4, 3.2));
    nFace(frame(NX0, NZ1, 0, 1), LN, spread(LN, 9, 3.3));
    nFace(frame(NX0, NZ0, -1, 0), LE, spread(LE, 4, 3.2), { only3: true });
    // parapet, coping and flat roof
    const ring = [[NX0, NZ0], [NX1, NZ0], [NX1, NZ1], [NX0, NZ1]];
    tint(Bk, N_BRK); addG(Bk, kit.extrude(kit.offset(ring, -0.01), NT - 0.6, NT, [kit.offset(ring, -0.3)]));
    tint(Tr, LIME); addG(Tr, kit.extrude(kit.offset(ring, 0.08), NT, NT + 0.16, [kit.offset(ring, -0.36)]));
    tint(Tr, LIME); addG(Tr, kit.extrude(kit.offset(ring, 0.04), NT - 0.75, NT - 0.55));
    tint(Rf, R_FLAT); quad(Rf, [NX0, NT - 0.5, NZ0], [NX1, NT - 0.5, NZ0], [NX1, NT - 0.5, NZ1], [NX0, NT - 0.5, NZ1], [0, 1, 0]);
    // rooftop penthouse and mechanical units
    tint(Bk, N_BRK); bx(Bk, 6.5, 12.0, NT - 0.6, NT + 2.4, -11.8, -7.2);
    tint(Tr, LIME); bx(Tr, 6.4, 12.1, NT + 2.4, NT + 2.58, -11.9, -7.1);
    tint(Tr, '#5e625f'); bx(Tr, 8.6, 9.9, NT - 0.6, NT + 2.0, -11.85, -11.75);
    tint(Mt, M_GREY); bx(Mt, 15.5, 18.5, NT - 0.55, NT + 1.1, -6.6, -4.6); bx(Mt, -2.5, -0.5, NT - 0.55, NT + 0.9, -12.5, -10.5);
    cyl(Mt, 0.3, 0.3, 1.4, 20.5, NT - 0.55, -12.0, 8);
    const fp = kit.footprint('w1314950064');
    if (fp) kit.collidePoly(fp.outer, 12.4);
    for (const u of [-6.5, -3.4, 3.4, 6.5]) { const [x, z] = W(NX1 - north[4] + u, NZ0 - 1.4); kit.shrub(x, 0, z, 1.0, 1.5, [0.85, 0.92, 0.85]); }
  }

  // ================================================================ liquid nitrogen tanks and a brick shed north-east of Transportation
  {
    const sx = -17.0, sz = -26.0;
    const fr = frame(sx - 1.6, sz + 1.3, 0, 1), hs = [];
    hs.push({ u: 1.6, w: 1.0, y0: 0.05, y1: 2.2, bare: true }); tint(Tr, '#e9e8e2'); flat(Tr, fr, rect(1.1, 2.1, 0.05, 2.2), 0.08);
    for (const [px, pz, nx, nz, L] of [[sx + 1.6, sz - 1.3, 0, -1, 3.2], [sx - 1.6, sz - 1.3, -1, 0, 2.6], [sx + 1.6, sz + 1.3, 1, 0, 2.6]]) wall(frame(px, pz, nx, nz), 0, L, -0.2, 2.7, [], K_BRK);
    wall(fr, 0, 3.2, -0.2, 2.7, hs, K_BRK);
    tint(Tr, CONC); bx(Tr, sx - 1.8, sx + 1.8, 2.7, 2.95, sz - 1.5, sz + 1.5);
    colBox(sx - 1.6, sx + 1.6, sz - 1.3, sz + 1.3, 2.9);
    tint(Mt, M_WHITE);
    for (const [x, z, r, h] of [[-12.6, -27.2, 0.7, 4.4], [-10.9, -27.2, 0.7, 4.4], [-9.2, -27.2, 0.6, 3.6]]) {
      cyl(Mt, r, r, h - 0.6, x, 0.4, z, 12); lathe(Mt, [[r, 0], [r * 0.8, 0.35], [0.12, 0.6], [0.01, 0.62]], x, h - 0.2, z, 12);
      cyl(Mt, r * 0.9, r * 0.9, 0.4, x, 0, z, 10, true);
      kit.collideCircle(...W(x, z), r, h);
    }
    addG(Mt, new THREE.CylinderGeometry(0.65, 0.65, 5.0, 12).rotateZ(Math.PI / 2).translate(-11.0, 1.05, -24.0));
    tint(Mt, M_GREY); bx(Mt, -13.4, -13.0, 0, 0.45, -24.3, -23.7); bx(Mt, -9.0, -8.6, 0, 0.45, -24.3, -23.7);
    colBox(-13.6, -8.4, -24.7, -23.3, 1.8);
    tint(Tr, '#8d8a82'); bx(Tr, -19.5, -7.8, -0.2, 0.04, -29.0, -22.8);
  }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const roof = kit.material({ color: '#ffffff', kind: 6, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, vertexColors: true, rough: 0.5, metal: 0.5 });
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
  void box;
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl, false), glass), kit.merge(fin(Rf), roof), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
