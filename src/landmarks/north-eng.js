// North engineering campus, between Wright Street, Mathews Avenue and Goodwin Avenue, modelled from photos:
//  - Coordinated Science Laboratory (CSL): a long four-storey red-brick block under a green standing-seam
//    hipped roof. The brick is laid in broad alternating bands of darker and lighter brick. Tall punched windows with
//    precast sills sit in long even rows, under a light precast eave cornice. In the middle of each long side a
//    slightly projecting pavilion carries a pediment with a triangular window. The west (lawn) pavilion has the
//    entrance under a white precast band, a three-sided glass bay above it and narrow glass slots at its edges. Four
//    tall banded brick chimneys stand behind the pediments. The north and south ends have centred gabled bays with
//    a full-height glass strip. Low brick walls with ball-topped piers flank the entrance court, with hedges along
//    the walls.
//  - Civil and Environmental Engineering Building (opened 2022): red brick upper floors with tall punched windows
//    over a precast and glass ground storey. Aqua glass-and-panel bays carry angled sunshade louvres. A wavy stainless
//    canopy runs over the glazing, and an angled stainless canopy covers the entrance. Tall stone-clad pylons carry
//    the Kavita and Lalit Bahl Smart Bridge (glass ribbon, stainless soffit with a red and blue light line,
//    decorative catenary rods and hangers) across the street to Newmark Lab. A metal-panel penthouse sits on the
//    flat roof.
//  - Chiller Plant (North Campus): a brick plant room with louvres and roll-up doors. Two banks of cooling towers
//    with big fan stacks (five and four, as on aerial photos) stand on the roof.
//  - Campbell Hall for Public Telecommunication (WILL / Illinois Public Media): two storeys of warm red brick with
//    cast-stone bands under a big grey standing-seam roof. The roof rises from the eaves to a flat top (as on aerial
//    photos) carrying plant and a thin mast. A lower south wing has a hipped end. The lobby faces a brick-paved
//    courtyard through a tall glazed wall with three arched mullion frames. The courtyard has teal benches and
//    picnic tables and brick piers with stone bands and ball caps. Satellite dishes stand in the yard east of the
//    wing.
//  - University Laboratory High School (built 1917-21): Collegiate Gothic in buff limestone ashlar
//    under a steep slate roof with parapeted end gables and finials. Grouped round-headed windows have hood moulds
//    and belt courses, and balustrades line the eaves and the projecting bays. A copper cupola sits on the ridge. On
//    Mathews Avenue, the entrance is a porch of paired Tuscan columns and urns, with a pierced parapet. Above it a
//    three-sided oriel carries a sculpture group (two robed figures either side of a cartouche with an open book)
//    under a small gable with twisted colonnettes. A south porch stands under a rectangular bay window and a
//    polygonal bay faces north.
//  - Uni High Gymnasium: white-painted walls with pilasters and clerestory windows, and a gable roof with solar
//    panels. A red-brick entrance bay carries a stone panel carved GYMNASIUM, copper lanterns, and a wooden ramp
//    with rails.
// Sides that no photo shows are continued in the same language.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'CSL, CEE, Campbell Hall and Uni High', osm: ['w138519996', 'w477622561', 'w259492705', 'w138519992', 'w138520030', 'w138520022'] };

export function* build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;

  // ---------------------------------------------------------------- material buckets (vertex coloured)
  const mk = (col) => ({ g: [], t: {}, col });
  const BK = mk('#8a4b3d'), ST = mk('#c4b79e'), SM = mk('#d8d4ca'), GL = mk('-'), RF = mk('#535b62');

  // ---------------------------------------------------------------- site transform (each building in its own frame)
  let S;
  function site(ox, oz, phi) { S = { ox, oz, phi, c: Math.cos(phi), s: Math.sin(phi), m: new THREE.Matrix4().makeRotationY(phi).setPosition(ox, 0, oz) }; }
  const W = (x, z) => [S.ox + x * S.c + z * S.s, S.oz - x * S.s + z * S.c];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -S.phi, h); };
  const shrub = (x, z, h, w, tint) => { const [a, b] = W(x, z); kit.shrub(a, 0.04, b, h, w, tint); };
  const tree = (x, z, h, kind) => { const [a, b] = W(x, z); kit.tree(a, 0, b, h, kind); };
  function hedge(x0, z0, x1, z1, h = 0.95, w = 1.05, tint = [0.82, 0.92, 0.84], sp = 0.9) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / sp));
    for (let i = 0; i <= n; i++) { const t = i / n; shrub(x0 + (x1 - x0) * t + Math.sin(i * 2.3) * 0.05, z0 + (z1 - z0) * t, h * (0.95 + 0.05 * Math.sin(i * 1.7)), w, tint); }
  }

  // ---------------------------------------------------------------- low-level helpers (local coordinates)
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint, col) {
    const k = M === GL ? '-' : (col || M.col), T = M.t[k] || (M.t[k] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) { const t = b; b = c; c = t; }
    for (const p of [a, b, c]) { const [x, z] = W(p[0], p[2]); T.push(x, p[1], z); }
  }
  function quad(M, a, b, c, d, hint, col) { tri(M, a, b, c, hint, col); tri(M, a, c, d, hint, col); }
  function add(M, g, col) { g.applyMatrix4(S.m); if (M !== GL) kit.tint(g, col || M.col); M.g.push(g); return g; }
  const bx = (M, x0, x1, y0, y1, z0, z1, col) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2), col);
  // the inside of an open cylinder (a fan stack, a ring)
  const cylIn = (M, rt, rb, h, x, y, z, seg, col) => {
    const g = kit.cyl(rt, rb, h, x, y, z, seg, true), n = g.attributes.normal.array, i = g.index && g.index.array;
    for (let k = 0; k < n.length; k++) n[k] = -n[k];
    if (i) for (let k = 0; k < i.length; k += 3) { const q = i[k]; i[k] = i[k + 1]; i[k + 1] = q; }
    return add(M, g, col);
  };
  const cyl = (M, rt, rb, h, x, y, z, seg, col, open = false) => add(M, kit.cyl(rt, rb, h, x, y, z, seg, open), col);
  const lathe = (M, pts, x, y, z, seg, col) => add(M, new THREE.LatheGeometry(pts.map(([r, yy]) => new V2(Math.max(0.001, r), yy)), seg).translate(x, y, z), col);
  const ext = (M, ring, y0, y1, col) => add(M, kit.extrude(ring, y0, y1), col);
  const ball = (M, x, y, z, r, col) => add(M, new THREE.SphereGeometry(r, 8, 6).translate(x, y, z), col);
  function beam(M, p, q, a, b, col, up) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q); if (L < 1e-4) return;
    up = up || (Math.abs(q[1] - p[1]) > 0.9 * L ? [1, 0, 0] : [0, 1, 0]);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g, col);
  }

  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it,
  // o is the offset outward from the plane.
  function frame(px, pz, nx, nz) {
    const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, o = 0) => [px + dx * u + nx * o, y, pz + dz * u + nz * o] };
  }
  // frame of a clockwise (seen from above, north up) outline edge a -> b: outward is to the left, u runs from b to a
  const edgeFr = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return Object.assign(frame(b[0], b[1], (b[1] - a[1]) / L, -(b[0] - a[0]) / L), { L }); };
  const offFr = (fr, du, o) => { const p = fr.P(du, 0, o); return frame(p[0], p[2], fr.n[0], fr.n[2]); };
  // projecting block on a facade from u0 to u1, d deep: front frame F, left side A, right side B
  function bump(fr, u0, u1, d) {
    const a = fr.P(u0, 0, d), b = fr.P(u0, 0, 0), c = fr.P(u1, 0, d), dd = fr.d;
    return { F: frame(a[0], a[2], fr.n[0], fr.n[2]), L: u1 - u0, A: frame(b[0], b[2], -dd[0], -dd[2]), B: frame(c[0], c[2], dd[0], dd[2]) };
  }
  function fb(M, fr, u0, u1, y0, y1, o0, o1, col) { const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, o1 - o0); g.translate((u0 + u1) / 2, (y0 + y1) / 2, (o0 + o1) / 2); g.applyMatrix4(fr.m); return add(M, g, col); }
  const fgeo = (M, fr, g, u, y, o, col) => { g.translate(u, y, o); g.applyMatrix4(fr.m); return add(M, g, col); };
  const fq = (M, fr, u0, u1, y0, y1, o, col) => quad(M, fr.P(u0, y0, o), fr.P(u1, y0, o), fr.P(u1, y1, o), fr.P(u0, y1, o), fr.n, col);
  function holePts(h) {
    if (h.oval) { const p = [], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2, ru = (h.u1 - h.u0) / 2, ry = (h.y1 - h.y0) / 2; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; p.push([cu + Math.cos(a) * ru, cy + Math.sin(a) * ry]); } return p; }
    const p = [[h.u0, h.y0], [h.u1, h.y0]];
    if (h.arch) { const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, n = h.an || 6; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([c + Math.cos(t) * r, h.y1 + Math.sin(t) * r * (h.rise || 1)]); } }
    else p.push([h.u1, h.y1], [h.u0, h.y1]);
    return p;
  }
  function flat(M, fr, pts, o, col) { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([u, y]) => new V2(u, y)))); g.translate(0, 0, o); g.applyMatrix4(fr.m); return add(M, g, col); }
  function reveal(M, fr, p, o, D, col) {
    const n = p.length; let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      quad(M, fr.P(a[0], a[1], o), fr.P(b[0], b[1], o), fr.P(b[0], b[1], o - D), fr.P(a[0], a[1], o - D), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)], col);
    }
  }
  // wall face with openings (reveals D deep, glass at the back unless the opening is open)
  function wall(M, fr, u0, u1, y0, y1, holes, o = 0, col) {
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new V2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, o); g.applyMatrix4(fr.m); add(M, g, col);
    for (const h of holes) { const p = holePts(h), D = h.D ?? 0.25; reveal(h.M || M, fr, p, o, D, h.rc || col || M.col); if (!h.open) flat(GL, fr, p, o - D); }
  }
  // any flat polygon (u,y) with polygon holes, at offset o
  function poly(M, fr, outer, holes, o, col) {
    const sh = new THREE.Shape(outer.map(([u, y]) => new V2(u, y)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([u, y]) => new V2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, o); g.applyMatrix4(fr.m); add(M, g, col);
  }
  // a vertical prism of a (u,y) outline, from o0 to o1 (gable parapets)
  function prism(M, fr, pts, o0, o1, col) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, y]) => new V2(u, y))), { depth: o1 - o0, bevelEnabled: false });
    g.translate(0, 0, o0); g.applyMatrix4(fr.m); add(M, g, col);
  }
  // banded brick wall (CSL): horizontal slabs of alternating colour with rectangular openings
  function stripes(fr, u0, u1, y0, y1, holes, colAt, step, base, rc) {
    const ys = [y0, y1];
    for (let y = base; y < y1 - 1e-3; y += step) if (y > y0 + 1e-3) ys.push(y);
    for (const h of holes) for (const y of [h.y0, h.y1]) if (y > y0 + 1e-3 && y < y1 - 1e-3) ys.push(y);
    const Y = [...new Set(ys.map(v => +v.toFixed(3)))].sort((a, b) => a - b);
    for (let i = 0; i < Y.length - 1; i++) {
      const a = Y[i], b = Y[i + 1]; if (b - a < 2e-3) continue;
      const col = colAt((a + b) / 2); let iv = [[u0, u1]];
      for (const h of holes) if (h.y0 < b - 1e-4 && h.y1 > a + 1e-4) iv = iv.flatMap(([p, q]) => [[p, Math.min(q, h.u0)], [Math.max(p, h.u1), q]]).filter(([p, q]) => q - p > 1e-3);
      for (const [p, q] of iv) fq(BK, fr, p, q, a, Math.min(y1, b + 0.004), 0, col);
    }
    for (const h of holes) { const p = holePts(h), D = h.D ?? 0.3; reveal(BK, fr, p, 0, D, rc); if (!h.open) flat(GL, fr, p, -D); }
  }
  // window frame bars just in front of the glass
  function bars(fr, h, col, o, opt = {}) {
    const t = opt.t || 0.07, q = (a, b, c, d) => fq(SM, fr, a, b, c, d, o, col);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0, h.u1, h.y0, h.y0 + t); q(h.u0, h.u1, h.y1 - t, h.y1);
    if (opt.mull) for (let k = 1; k <= opt.mull; k++) { const u = h.u0 + (h.u1 - h.u0) * k / (opt.mull + 1); q(u - 0.03, u + 0.03, h.y0, h.y1); }
    if (opt.tr) for (const y of opt.tr) q(h.u0, h.u1, y - 0.03, y + 0.03);
  }
  // glass doors (door-kit.js), their pane o inward from the face
  function doorSet(fr, u, dep, o, col) {
    drawDoor({ pull: 'bar', ...o }, u, dep, (role, u0, u1, y0, y1, d0, d1) => {
      if (role === 'glass') fq(GL, fr, u0, u1, y0, y1, -d0); else fb(SM, fr, u0, u1, y0, y1, -d1, -d0, role === 'pull' ? '#c6cacc' : col);
    });
  }
  // hipped roof over a rectangle (eave at yE on the overhang line, ridge at yR), optional flat soffit
  function hip(M, x0, x1, z0, z1, yE, yR, col, soff) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, Wd = x1 - x0, L = z1 - z0;
    if (L >= Wd) {
      const h = Wd / 2, a = [cx, yR, z0 + h], b = [cx, yR, z1 - h];
      quad(M, [x0, yE, z1], [x0, yE, z0], a, b, [-1, 1, 0], col); quad(M, [x1, yE, z0], [x1, yE, z1], b, a, [1, 1, 0], col);
      tri(M, [x0, yE, z0], [x1, yE, z0], a, [0, 1, -1], col); tri(M, [x1, yE, z1], [x0, yE, z1], b, [0, 1, 1], col);
    } else {
      const h = L / 2, a = [x0 + h, yR, cz], b = [x1 - h, yR, cz];
      quad(M, [x0, yE, z0], [x1, yE, z0], b, a, [0, 1, -1], col); quad(M, [x1, yE, z1], [x0, yE, z1], a, b, [0, 1, 1], col);
      tri(M, [x0, yE, z1], [x0, yE, z0], a, [-1, 1, 0], col); tri(M, [x1, yE, z0], [x1, yE, z1], b, [1, 1, 0], col);
    }
    if (soff) quad(M, [x0, yE - 0.02, z0], [x1, yE - 0.02, z0], [x1, yE - 0.02, z1], [x0, yE - 0.02, z1], [0, -1, 0], soff);
  }
  function fascia(M, x0, x1, z0, z1, y, h, col) {
    bx(M, x0, x1, y - h, y + 0.02, z0 - 0.04, z0 + 0.04, col); bx(M, x0, x1, y - h, y + 0.02, z1 - 0.04, z1 + 0.04, col);
    bx(M, x0 - 0.04, x0 + 0.04, y - h, y + 0.02, z0, z1, col); bx(M, x1 - 0.04, x1 + 0.04, y - h, y + 0.02, z0, z1, col);
  }
  // gabled roof with its ridge along 'x' or 'z' from s0 to s1, centred on c, half width hw
  function gableR(M, axis, s0, s1, c, hw, yE, yR, col, soff) {
    const P = (s, o, y) => axis === 'x' ? [s, y, c + o] : [c + o, y, s];
    const O = axis === 'x' ? [0, 0, 1] : [1, 0, 0];
    for (const k of [-1, 1]) {
      quad(M, P(s0, k * hw, yE), P(s1, k * hw, yE), P(s1, 0, yR), P(s0, 0, yR), [O[0] * k, 1, O[2] * k], col);
      if (soff) quad(M, P(s0, k * hw, yE - 0.14), P(s1, k * hw, yE - 0.14), P(s1, 0, yR - 0.14), P(s0, 0, yR - 0.14), [-O[0] * k, -1, -O[2] * k], soff);
    }
  }
  function balus(M, fr, u0, u1, y0, H, o, col, sp = 0.37) {
    fb(M, fr, u0, u1, y0, y0 + 0.17, o - 0.17, o + 0.17, col);
    fb(M, fr, u0 - 0.03, u1 + 0.03, y0 + H - 0.15, y0 + H, o - 0.2, o + 0.2, col);
    const L = u1 - u0, np = Math.max(1, Math.round(L / 3.3)), pu = (k) => u0 + 0.2 + (L - 0.4) * k / np;
    for (let k = 0; k <= np; k++) fb(M, fr, pu(k) - 0.2, pu(k) + 0.2, y0, y0 + H - 0.14, o - 0.19, o + 0.19, col);
    for (let k = 0; k < np; k++) {
      const a = pu(k) + 0.2, b = pu(k + 1) - 0.2, n = Math.max(1, Math.round((b - a) / sp));
      for (let i = 0; i < n; i++) { const p = fr.P(a + (i + 0.5) * (b - a) / n, 0, o); cyl(M, 0.05, 0.085, H - 0.32, p[0], y0 + 0.17, p[2], 5, col, true); }
    }
  }
  function urn(M, p, s, col) {
    const pr = [[0.13, 0], [0.2, 0.06], [0.12, 0.16], [0.1, 0.24], [0.2, 0.3], [0.33, 0.42], [0.4, 0.55], [0.37, 0.63], [0.43, 0.68], [0.4, 0.74], [0.001, 0.75]];
    lathe(M, pr.map(([r, y]) => [r * s, y * s]), p[0], p[1], p[2], 10, col);
  }
  function bikeRack(x, z, n, ang, col = '#9da2a4') {
    const dx = Math.cos(ang), dz = Math.sin(ang), px = -dz * 0.3, pz = dx * 0.3;
    for (let i = 0; i < n; i++) {
      const cx = x + dx * i * 0.95, cz = z + dz * i * 0.95;
      beam(SM, [cx - px, 0, cz - pz], [cx - px, 0.78, cz - pz], 0.05, 0.05, col); beam(SM, [cx + px, 0, cz + pz], [cx + px, 0.78, cz + pz], 0.05, 0.05, col);
      beam(SM, [cx - px, 0.8, cz - pz], [cx + px, 0.8, cz + pz], 0.05, 0.05, col);
    }
  }
  function bench(x, z, ang, col, back = true) {
    const c = Math.cos(ang), s = Math.sin(ang), P = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c];
    beam(SM, P(-0.9, 0.45, 0), P(0.9, 0.45, 0), 0.45, 0.05, col);
    if (back) beam(SM, P(-0.9, 0.78, -0.24), P(0.9, 0.78, -0.24), 0.04, 0.32, col);
    for (const u of [-0.75, 0.75]) { beam(SM, P(u, 0, 0.15), P(u, 0.43, 0.15), 0.05, 0.05, '#3a3d3f'); beam(SM, P(u, 0, -0.2), P(u, back ? 0.95 : 0.43, -0.22), 0.05, 0.05, '#3a3d3f'); }
  }

  // ======================================================================== Coordinated Science Laboratory
  site(37.8, -838.4, 0.005);
  yield;
  {
    const X0 = -14.5, X1 = 14.5, Z0 = -38.45, Z1 = 38.45, EV = 15.0, RG = 20.3, CB = 14.4, OV = 0.45;
    const BR = '#6c4538', BLt = '#7a5144', RV = '#522d24', PC = '#d2cec3', WH = '#e8e6e0', FR = '#2c3134', MUL = '#a3abae', RFC = '#4f7f6c', SOF = '#d4d1c9';
    const stripeCol = (y) => (Math.floor((y - 0.45) / 0.85) % 2 ? BLt : BR);
    const SW = (fr, u0, u1, y1, holes) => stripes(fr, u0, u1, 0.45, y1, holes, stripeCol, 0.85, 0.45, RV);
    const UPS = [5.2, 8.6, 12.0];
    function win(holes, fr, u, w = 1.5, rows) {
      for (const [y0, y1] of rows || [[1.0, 3.4], ...UPS.map(s => [s, s + 2.0])]) {
        const h = { u0: u - w / 2, u1: u + w / 2, y0, y1, D: 0.3 }; holes.push(h);
        bars(fr, h, FR, -0.27, { mull: 1, tr: [y0 + (y1 - y0) * 0.55] });
        fb(SM, fr, h.u0 - 0.08, h.u1 + 0.08, y0 - 0.14, y0, -0.05, 0.09, PC);
      }
    }
    const base = (fr, u0, u1) => fb(SM, fr, u0, u1, -0.3, 0.45, -0.05, 0.05, PC);
    const cornice = (fr, u0, u1) => { fb(SM, fr, u0, u1, CB, CB + 0.18, -0.1, 0.16, PC); fb(SM, fr, u0, u1, CB + 0.18, EV, -0.1, 0.32, PC); };
    // pediment wall with a triangular window, on a frame, base y0, half width hw, apex ya
    function pediment(F, c, hw, y0, ya, wy0, whw, wya) {
      const win = [[c - whw, wy0], [c + whw, wy0], [c, wya]];
      poly(BK, F, [[c - hw, y0], [c + hw, y0], [c, ya]], [win], 0, BR);
      reveal(BK, F, win, 0, 0.18, RV); tri(GL, F.P(c - whw, wy0, -0.18), F.P(c + whw, wy0, -0.18), F.P(c, wya, -0.18), F.n);
      const m = (wy0 + wya) / 2, P = (u, y) => F.P(u, y, -0.15);
      for (const [a, b] of [[[c - whw, wy0], [c + whw, wy0]], [[c - whw, wy0], [c, wya]], [[c + whw, wy0], [c, wya]], [[c - whw / 2, m], [c + whw / 2, m]], [[c - whw / 2, m], [c, wy0]], [[c + whw / 2, m], [c, wy0]]])
        beam(SM, P(...a), P(...b), 0.09, 0.09, WH);
    }
    // the long-side pavilions (west: entrance; east: plainer)
    function pavilion(fr, u0, u1, west) {
      const B = bump(fr, u0, u1, 1.3), F = B.F, L = B.L, c = L / 2;
      for (const S2 of [B.A, B.B]) { SW(S2, 0, 1.3, EV, []); base(S2, 0, 1.3); }
      const dw = west ? 2.4 : 1.5;
      const hd = { u0: c - dw, u1: c + dw, y0: 0.0, y1: 3.55, D: 1.1, open: true };
      const s1 = { u0: 0.85, u1: 1.4, y0: 5.6, y1: 12.9, D: 0.25 }, s2 = { u0: L - 1.4, u1: L - 0.85, y0: 5.6, y1: 12.9, D: 0.25 };
      SW(F, 0, L, EV, [hd, s1, s2]); base(F, 0, hd.u0); base(F, hd.u1, L);
      doorSet(F, c, 1.1, { w: 2 * dw, h: 3.55, leaf: 2.5 }, FR);
      for (const s of [s1, s2]) bars(F, s, FR, -0.22, { tr: [7.4, 9.2, 11.0] });
      // white band over the entrance, three-sided glass bay, white cap
      fb(SM, F, c - 3.25, c + 3.25, 3.55, 5.0, -0.05, 0.72, WH);
      const pts = [[c - 3.2, 0.02], [c - 2.4, 0.66], [c + 2.4, 0.66], [c + 3.2, 0.02]];
      for (let i = 0; i < 3; i++) {
        const [a, b] = [pts[i], pts[i + 1]], nu = -(b[1] - a[1]), no = b[0] - a[0], hn = [F.d[0] * nu + F.n[0] * no, 0, F.d[2] * nu + F.n[2] * no];
        quad(GL, F.P(a[0], 5.0, a[1]), F.P(b[0], 5.0, b[1]), F.P(b[0], 14.15, b[1]), F.P(a[0], 14.15, a[1]), hn);
        for (let y = 5.76; y < 14.1; y += 0.76) beam(SM, F.P(a[0], y, a[1] + 0.03), F.P(b[0], y, b[1] + 0.03), 0.06, 0.06, MUL);
      }
      for (const [u, o] of [...pts, [c - 0.8, 0.66], [c + 0.8, 0.66]]) beam(SM, F.P(u, 5.0, o + 0.03), F.P(u, 14.15, o + 0.03), 0.09, 0.09, MUL);
      fb(SM, F, c - 3.35, c + 3.35, 14.15, 14.6, -0.05, 0.8, WH);
      pediment(F, c, 6.5, EV - 0.02, RG - 0.15, 16.3, 2.3, 18.2);
      return B;
    }
    // ---- long facades
    const L = Z1 - Z0;
    for (const west of [true, false]) {
      const fr = west ? frame(X0, Z0, -1, 0) : frame(X1, Z1, 1, 0);
      for (const [a, b] of [[0, 31.95], [44.95, L]]) {
        const holes = []; for (let k = 0; k < 10; k++) win(holes, fr, a < 1 ? 1.95 + 3.0 * k : L - 1.95 - 3.0 * k);
        SW(fr, a, b, CB, holes); base(fr, a, b); cornice(fr, a < 1 ? a - 0.32 : a, a < 1 ? b : b + 0.32);
      }
      pavilion(fr, 31.95, 44.95, west);
    }
    // ---- end facades with centred gabled bays
    for (const south of [true, false]) {
      const fr = south ? frame(X0, Z1, 0, 1) : frame(X1, Z0, 0, -1), Le = X1 - X0;
      for (const [a, b] of [[0, 9.5], [19.5, Le]]) {
        const holes = []; for (const u of a < 1 ? [2.0, 4.75, 7.5] : [22.0, 24.75, 27.5]) win(holes, fr, u, 1.35);
        SW(fr, a, b, CB, holes); base(fr, a, b); cornice(fr, a < 1 ? a - 0.32 : a, a < 1 ? b : b + 0.32);
      }
      const B = bump(fr, 9.5, 19.5, 0.5), F = B.F, c = 5;
      for (const S2 of [B.A, B.B]) { SW(S2, 0, 0.5, EV, []); base(S2, 0, 0.5); }
      const gs = { u0: c - 1.8, u1: c + 1.8, y0: 4.45, y1: 14.2, D: 0.22 }, dr = { u0: c - 1.4, u1: c + 1.4, y0: 0.0, y1: 3.2, D: 0.6, open: true }, holes = [gs, dr];
      win(holes, F, 1.35, 1.2); win(holes, F, 8.65, 1.2);
      SW(F, 0, 10, EV, holes); base(F, 0, dr.u0); base(F, dr.u1, 10);
      bars(F, gs, MUL, -0.19, { mull: 2, tr: [5.2, 6.0, 6.8, 7.6, 8.4, 9.2, 10.0, 10.8, 11.6, 12.4, 13.2] });
      doorSet(F, c, 0.6, { w: 2.8, h: 3.2, leaf: 2.4 }, FR);
      fb(SM, F, c - 2.1, c + 2.1, 3.2, 4.45, -0.05, 0.2, WH);
      fb(SM, F, c - 2.0, c + 2.0, 14.2, 14.55, -0.05, 0.22, WH);
      pediment(F, c, 5.0, EV - 0.02, 19.0, 16.1, 1.9, 17.7);
      // end gable roof
      const s0 = south ? Z1 + 0.5 + OV : Z0 - 0.5 - OV, s1 = south ? Z1 - 9 : Z0 + 9;
      gableR(SM, 'z', s0, s1, 0, 5.0 + OV, EV - 0.05, 19.15, RFC, SOF);
      for (const k of [-1, 1]) beam(SM, [k * (5.0 + OV), EV - 0.05, s0], [0, 19.15, s0], 0.28, 0.3, PC);
    }
    // ---- roofs: hip with cross gables over the long pavilions
    hip(SM, X0 - OV, X1 + OV, Z0 - OV, Z1 + OV, EV - 0.05, RG, RFC, SOF);
    fascia(SM, X0 - OV, X1 + OV, Z0 - OV, Z1 + OV, EV - 0.05, 0.28, PC);
    for (const s of [-1, 1]) {
      const sx = s * (14.5 + 1.3 + OV);
      gableR(SM, 'x', Math.min(sx, 0), Math.max(sx, 0), 0, 6.5 + OV, EV - 0.05, RG, RFC, SOF);
      for (const k of [-1, 1]) beam(SM, [sx, EV - 0.05, k * (6.5 + OV)], [sx, RG, 0], 0.3, 0.3, PC);
    }
    // four tall banded chimneys behind the pediments
    for (const cx of [-4, 4]) for (const cz of [-4.6, 4.6]) {
      bx(BK, cx - 1.3, cx + 1.3, 16.4, 24.6, cz - 1.3, cz + 1.3, BR);
      for (const y of [18.0, 19.7, 21.4, 23.1]) bx(BK, cx - 1.33, cx + 1.33, y, y + 0.85, cz - 1.33, cz + 1.33, BLt);
      bx(SM, cx - 1.5, cx + 1.5, 24.6, 24.95, cz - 1.5, cz + 1.5, PC); bx(SM, cx - 1.1, cx + 1.1, 24.95, 25.3, cz - 1.1, cz + 1.1, PC);
      bx(SM, cx - 0.55, cx + 0.55, 25.3, 25.33, cz - 0.55, cz + 0.55, '#262626');
    }
    // ---- entrance court: low brick walls with ball-topped piers, hedges
    for (const s of [-1, 1]) {
      const z = s * 9.5;
      bx(BK, -19.9, -19.1, -0.2, 1.05, z - 0.4, z + 0.4, BR); bx(SM, -20.0, -19.0, 1.05, 1.2, z - 0.5, z + 0.5, PC); ball(SM, -19.5, 1.47, z, 0.28, PC);
      bx(BK, -19.72, -19.28, -0.2, 0.75, Math.min(z + s * 0.4, z + s * 7), Math.max(z + s * 0.4, z + s * 7), BR);
      bx(SM, -19.8, -19.2, 0.75, 0.85, Math.min(z + s * 0.4, z + s * 7), Math.max(z + s * 0.4, z + s * 7), PC);
      colBox(-19.9, -19.1, Math.min(z - 0.4, z + s * 7), Math.max(z + 0.4, z + s * 7), 1.2);
      hedge(X0 - 1.0, s * 7.2, X0 - 1.0, s * (L / 2 - 1.2));
      hedge(X1 + 1.0, s * 7.2, X1 + 1.0, s * (L / 2 - 1.2));
      hedge(-12.5, s * (L / 2 + 1.0), -6, s * (L / 2 + 1.0)); hedge(6, s * (L / 2 + 1.0), 12.5, s * (L / 2 + 1.0));
    }
    bikeRack(8.5, Z1 + 3.5, 6, 0);
    colBox(X0 - 1.3, X0, -6.5, 6.5, 15); colBox(X1, X1 + 1.3, -6.5, 6.5, 15);
    colBox(-5, 5, Z1, Z1 + 0.5, 15); colBox(-5, 5, Z0 - 0.5, Z0, 15);
  }
  yield;

  // ======================================================================== Civil and Environmental Engineering Building
  site(91, -818, 0.009);
  {
    const BRC = '#82463a', RVC = '#5a2f25', PCC = '#d4cfc2', AQ = '#8cc2c4', AQ2 = '#a2cfcf', MET = '#c3c8ca', FRC = '#2b3033', PYL = '#d9d3c5', TOPB = '#9ccacc';
    const XA = -24.0, XB = 27.1, ZN = -19.2, ZS = 18.95, XE = -27.6, ZE = -4.05;
    const SILLS = [6.0, 10.0, 14.0];
    // brick upper floors with punched windows from u0 to u1 at pitch, ground floor precast + glazing
    function upper(fr, u0, u1, us, o = {}) {
      const holes = [];
      for (const u of us) for (const s of (o.sills || SILLS)) {
        const h = { u0: u - 0.65, u1: u + 0.65, y0: s, y1: s + 2.3, D: 0.28, rc: RVC }; holes.push(h);
        bars(fr, h, FRC, -0.25, { tr: [s + 1.75] }); fb(SM, fr, h.u0 - 0.06, h.u1 + 0.06, s - 0.12, s, -0.05, 0.08, PCC);
      }
      wall(BK, fr, u0, u1, 5.0, 17.35, holes, 0, BRC);
      parapet(fr, u0, u1);
    }
    function parapet(fr, u0, u1, y0 = 17.3) {
      fb(SM, fr, u0, u1, y0, 18.2, -0.05, 0.07, TOPB); fb(SM, fr, u0 - 0.03, u1 + 0.03, 18.2, 18.36, -0.4, 0.12, '#e9e9e5');
      fb(SM, fr, u0, u1, 17.5, 18.2, -0.42, -0.36, '#8e9496');
    }
    function ground(fr, u0, u1, pitch = 4.6, o = {}) {
      fb(SM, fr, u0, u1, -0.3, 0.6, -0.05, 0.1, PCC); fb(SM, fr, u0, u1, 4.25, 5.05, -0.05, 0.12, PCC);
      const n = Math.max(1, Math.round((u1 - u0) / pitch)), p = (u1 - u0) / n;
      for (let k = 0; k <= n; k++) { const u = u0 + k * p; fb(SM, fr, Math.max(u0, u - 0.4), Math.min(u1, u + 0.4), 0.6, 4.25, -0.05, 0.16, PCC); }
      for (let k = 0; k < n; k++) {
        const a = u0 + k * p + 0.4, b = u0 + (k + 1) * p - 0.4; if (b - a < 0.5) continue;
        if (o.solid && o.solid(k)) { fq(BK, fr, a, b, 0.6, 4.25, -0.02, BRC); continue; }
        const h = { u0: a, u1: b, y0: 0.6, y1: 4.25 }; fq(GL, fr, a, b, 0.6, 4.25, -0.18);
        bars(fr, h, FRC, -0.15, { mull: Math.max(1, Math.round((b - a) / 1.4) - 1), tr: [3.3] });
      }
    }
    // aqua curtain-wall bay: ribbon windows over aqua spandrel panels, from u0 to u1, proud d; dw: glass doors that wide in its middle
    function aqua(fr, u0, u1, d, shades, dw = 0) {
      const B = bump(fr, u0, u1, d), F = B.F, L = B.L;
      for (const S2 of [B.A, B.B]) fb(SM, S2, 0, d, -0.3, 18.2, -0.05, 0, AQ);
      const da = L / 2 - dw / 2, db = L / 2 + dw / 2;
      if (dw) {
        doorSet(F, L / 2, 0.08, { w: dw, h: 3.43 }, '#4b5559');
        fq(GL, F, 0.15, L - 0.15, 3.43, 4.6, -0.08); bars(F, { u0: 0.15, u1: L - 0.15, y0: 3.4, y1: 4.6 }, '#4b5559', -0.05, { mull: 3 });
        for (const [a, b] of [[0.15, da], [db, L - 0.15]]) { fq(GL, F, a, b, 0.6, 3.43, -0.08); bars(F, { u0: a, u1: b, y0: 0.6, y1: 3.47 }, '#4b5559', -0.05); }
      }
      for (const [y0, y1] of [[0.6, 4.6], [6.0, 8.6], [10.0, 12.6], [14.0, 16.6]]) {
        if (dw && y0 < 1) continue;
        fq(GL, F, 0.15, L - 0.15, y0, y1, -0.08);
        bars(F, { u0: 0.15, u1: L - 0.15, y0, y1 }, '#4b5559', -0.05, { mull: Math.max(1, Math.round(L / 1.5) - 1), tr: y0 < 1 ? [3.4] : [] });
      }
      for (const [y0, y1] of [[-0.3, 0.6], [4.6, 6.0], [8.6, 10.0], [12.6, 14.0], [16.6, 18.2]]) {
        const n = Math.max(1, Math.round(L / 1.5));
        if (dw && y0 < 0) { fq(SM, F, 0, da, y0, y1, 0, AQ2); fq(SM, F, db, L, y0, y1, 0, AQ2); continue; }
        for (let k = 0; k < n; k++) fq(SM, F, k * L / n, (k + 1) * L / n, y0, y1, 0, k % 2 ? AQ : AQ2);
      }
      for (const u of [0.07, L - 0.07]) fb(SM, F, u - 0.08, u + 0.08, -0.3, 18.2, -0.1, 0.05, AQ);
      fb(SM, F, -0.04, L + 0.04, 18.2, 18.36, -0.4, 0.12, '#e9e9e5');
      // sunshade louvres: angled outriggers with slats
      for (const y of shades || []) {
        for (let u = 0.3; u <= L - 0.2; u += Math.max(1.2, (L - 0.5) / Math.round((L - 0.5) / 1.6))) beam(SM, F.P(u, y + 0.1, 0), F.P(u, y + 0.55, 1.3), 0.06, 0.08, '#e7e8e6');
        for (let k = 0; k < 5; k++) { const t = k / 4; beam(SM, F.P(0.2, y + 0.12 + 0.43 * t, 0.25 + 1.05 * t), F.P(L - 0.2, y + 0.12 + 0.43 * t, 0.25 + 1.05 * t), 0.2, 0.025, '#eef0ee'); }
      }
      return F;
    }
    // ---- south facade (street with the Smart Bridge): u = x - XE
    {
      const fr = frame(XE, ZS, 0, 1);
      upper(fr, 0, 9.9, [1.8, 5.0, 8.2]); ground(fr, 0, 9.9, 4.9);
      // under the bridge: glazed entrance, brick above (the bridge abuts at 9-14 m)
      wall(BK, fr, 9.9, 18.0, 5.0, 17.35, [{ u0: 16.1, u1: 17.6, y0: 6.0, y1: 8.3, D: 0.28, rc: RVC }, { u0: 16.1, u1: 17.6, y0: 14.3, y1: 16.6, D: 0.28, rc: RVC }], 0, BRC);
      parapet(fr, 9.9, 18.0); ground(fr, 9.9, 18.0, 4.0);
      // angled stainless entrance canopy
      { const a = 10.6, b = 15.4, P = (u, y, o) => fr.P(u, y, o);
        quad(SM, P(a, 4.75, 0), P(b, 4.75, 0), P(b, 4.35, 3.0), P(a, 4.35, 3.0), [0, 1, 0], MET);
        quad(SM, P(a, 4.1, 0), P(b, 4.1, 0), P(b, 4.05, 3.0), P(a, 4.05, 3.0), [0, -1, 0], '#9ea4a6');
        quad(SM, P(a, 4.05, 3.0), P(b, 4.05, 3.0), P(b, 4.35, 3.0), P(a, 4.35, 3.0), fr.n, MET);
        for (const [u, s] of [[a, -1], [b, 1]]) quad(SM, P(u, 4.1, 0), P(u, 4.75, 0), P(u, 4.35, 3.0), P(u, 4.05, 3.0), [fr.d[0] * s, 0, fr.d[2] * s], MET); }
      // pylon at the bridge
      fb(SM, fr, 15.8, 18.0, -0.3, 21.0, 0, 1.5, PYL);
      for (let y = 1.25; y < 20.5; y += 1.25) fb(SM, fr, 15.77, 18.03, y, y + 0.04, -0.03, 1.53, '#bdb6a8');
      colBox(15.8 + XE, 18.0 + XE, ZS, ZS + 1.5, 21);
      aqua(fr, 18.0, 24.6, 0.4, [8.6, 12.6]);
      upper(fr, 24.6, 42.6, [26.0, 28.55, 31.1, 33.65, 36.2, 38.75, 41.3]); ground(fr, 24.6, 42.6, 4.5);
      // wavy canopy over the ground-floor glazing
      { const a = 25.0, b = 42.2, n = 28, Y = (u) => 4.55 + 0.25 * Math.sin((u - a) / (b - a) * Math.PI * 3);
        for (let i = 0; i < n; i++) {
          const u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n;
          quad(SM, fr.P(u0, Y(u0), 0), fr.P(u1, Y(u1), 0), fr.P(u1, Y(u1), 1.7), fr.P(u0, Y(u0), 1.7), [0, 1, 0], MET);
          quad(SM, fr.P(u0, Y(u0) - 0.06, 0), fr.P(u1, Y(u1) - 0.06, 0), fr.P(u1, Y(u1) - 0.06, 1.7), fr.P(u0, Y(u0) - 0.06, 1.7), [0, -1, 0], '#a8aeb0');
          quad(SM, fr.P(u0, Y(u0) - 0.12, 1.7), fr.P(u1, Y(u1) - 0.12, 1.7), fr.P(u1, Y(u1) + 0.03, 1.7), fr.P(u0, Y(u0) + 0.03, 1.7), fr.n, '#eef0f0');
        }
        for (let u = a + 1.6; u < b; u += 4.3) beam(SM, fr.P(u, Y(u) + 0.02, 1.4), fr.P(u, 5.6, 0), 0.03, 0.03, '#8c9396'); }
      aqua(fr, 42.6, XB - XE, 0.45, [8.6, 12.6]);
    }
    // ---- east facade (Mathews Avenue): u = ZS - z
    {
      const fr = frame(XB, ZS, 1, 0), L = ZS - ZN;
      // corner return of the aqua bay
      aqua(fr, 0.45, 6.0, 0.45, [8.6, 12.6]);
      upper(fr, 6.0, 17.0, [7.4, 10.0, 12.6, 15.2]); ground(fr, 6.0, 17.0, 3.7);
      const F = aqua(fr, 17.0, 23.4, 0.6, [12.6], 3.0);
      // entrance canopy
      fb(SM, F, 0.6, 5.8, 4.35, 4.6, 0, 2.6, MET); fb(SM, F, 0.55, 5.85, 4.25, 4.35, 2.45, 2.65, '#eceeee');
      upper(fr, 23.4, L, [24.8, 27.4, 30.0, 32.6, 35.2, 37.0]); ground(fr, 23.4, L, 3.9);
      bikeRack(XB + 4.0, -2.0, 6, Math.PI / 2);
    }
    // ---- north facade (faces the chiller plant): u = XB - x
    {
      const fr = frame(XB, ZN, 0, -1), L = XB - XA;
      const us = []; for (let u = 2.2; u < L - 1; u += 3.4) us.push(u);
      upper(fr, 0, L, us);
      fb(SM, fr, 0, L, -0.3, 0.6, -0.05, 0.1, PCC); fb(SM, fr, 0, L, 4.25, 5.05, -0.05, 0.12, PCC);
      const holes = [{ u0: 9.5, u1: 13.5, y0: 0.0, y1: 4.0, D: 0.3, open: true }, { u0: 15.5, u1: 19.5, y0: 0.0, y1: 4.0, D: 0.3, open: true }, { u0: 22.5, u1: 23.6, y0: 0.0, y1: 2.3, D: 0.15, open: true },
        { u0: 30, u1: 34, y0: 1.2, y1: 3.6, D: 0.12, open: true }, { u0: 3, u1: 7, y0: 1.2, y1: 3.6, D: 0.2 }, { u0: 39, u1: 43, y0: 1.2, y1: 3.6, D: 0.2 }, { u0: 45, u1: 49, y0: 1.2, y1: 3.6, D: 0.2 }];
      wall(BK, fr, 0, L, 0.6, 4.25, holes, 0, BRC);
      for (const h of holes.slice(0, 2)) { for (let y = 0.0; y < 4.0; y += 0.2) fq(SM, fr, h.u0, h.u1, y, y + 0.17, -0.28, '#8f9598'); fq(SM, fr, h.u0, h.u1, 0, 4.0, -0.3, '#6c7275'); fb(SM, fr, h.u0 - 0.6, h.u1 + 0.6, 4.3, 4.55, 0, 1.8, MET); }
      fq(SM, fr, 22.5, 23.6, 0.0, 2.3, -0.14, '#5b6165');
      for (let y = 1.2; y < 3.6; y += 0.15) fq(SM, fr, 30, 34, y, y + 0.1, -0.1, '#7d8487');
      fq(SM, fr, 30, 34, 1.2, 3.6, -0.12, '#2f3436');
      for (const h of holes.slice(4)) bars(fr, h, FRC, -0.17, { mull: 2 });
      for (const u of [8.8, 14.5, 20.2]) cyl(SM, 0.12, 0.12, 1.1, ...((p) => [p[0], 0, p[2]])(fr.P(u, 0, 1.6)), 8, '#e2c234');
    }
    // ---- west facades (service road between CSL and CEE)
    {
      const fr = frame(XA, ZN, -1, 0), L = ZE - ZN;
      upper(fr, 0, L, [2.0, 4.8, 7.6, 10.4, 13.2]); ground(fr, 0, L, 3.8, { solid: (k) => k === 1 });
      const fn = frame(XA, ZE, 0, -1);
      upper(fn, 0, XA - XE, [1.8]); ground(fn, 0, XA - XE, 3.6);
      const fw = frame(XE, ZE, -1, 0), Lw = ZS - ZE;
      upper(fw, 0, Lw - 3.4, [2.0, 4.8, 7.6, 10.4, 13.2, 16.0]); ground(fw, 0, Lw - 3.4, 4.0);
      aqua(fw, Lw - 3.4, Lw, 0.01, []);
    }
    // ---- roof: membrane, penthouse, rooftop units
    ext(SM, [[XA, ZN], [XB, ZN], [XB, ZS], [XE, ZS], [XE, ZE], [XA, ZE]], 17.4, 17.5, '#6f7273');
    bx(SM, -6, 12, 17.5, 21.9, -12, 1, '#9fb3b4'); bx(SM, -6.15, 12.15, 21.9, 22.15, -12.15, 1.15, '#e2e3e1');
    { const f = frame(-6, 1, 0, 1); for (let y = 18.2; y < 21.5; y += 0.22) fq(SM, f, 2, 16, y, y + 0.12, 0.02, '#7c8c8d'); }
    for (const [x, z, w, d, h] of [[-18, -12, 4.5, 3, 2.0], [16, -14, 3.5, 2.5, 1.6], [19, 8, 5, 3, 2.2], [-15, 10, 2.5, 2.5, 1.4]]) {
      bx(SM, x - w / 2, x + w / 2, 17.5, 17.5 + h, z - d / 2, z + d / 2, '#b9bcbc');
      cyl(SM, 0.7, 0.7, 0.4, x, 17.5 + h, z, 10, '#8b8f90');
    }
    // ---- Kavita and Lalit Bahl Smart Bridge to Newmark Lab (glass ribbon, stainless body, catenary rods)
    {
      const x0 = -17.4, x1 = -11.9, z0 = ZS, z1 = 52.6, y0 = 9.0, y1 = 13.9, Lb = z1 - z0;
      for (const side of [-1, 1]) {
        const fr = side < 0 ? frame(x0, z0, -1, 0) : frame(x1, z1, 1, 0);
        const rib = { u0: 0.5, u1: Lb - 0.5, y0: 11.2, y1: 13.3, D: 0.14 };
        wall(SM, fr, 0, Lb, 9.6, y1, [rib], 0, MET);
        bars(fr, rib, '#3a3f42', -0.11, { mull: Math.round(Lb / 1.75) - 1 });
        for (let u = 1.4; u < Lb; u += 1.4) fq(SM, fr, u - 0.015, u + 0.015, 9.6, 11.15, 0.006, '#a9afb2');
        // rounded lower edge
        const xs = side < 0 ? x0 : x1, P = (dx, y, z) => [xs - side * dx, y, z];
        quad(SM, P(0, 9.6, z0), P(0, 9.6, z1), P(0.3, 9.15, z1), P(0.3, 9.15, z0), [side, -0.6, 0], MET);
        quad(SM, P(0.3, 9.15, z0), P(0.3, 9.15, z1), P(0.75, y0, z1), P(0.75, y0, z0), [side * 0.4, -1, 0], MET);
        // red and blue light line along the soffit edge
        for (let k = 0; k < 11; k++) { const za = z0 + 0.4 + k * (Lb - 0.8) / 11, zb = za + (Lb - 0.8) / 11 - 0.05; bx(SM, xs - side * 0.42 - 0.03, xs - side * 0.42 + 0.03, y0 - 0.06, y0 + 0.02, za, zb, k % 2 ? '#3346d6' : '#d63a3a'); }
        // catenary rod with hangers ending in spindles
        const xo = xs + side * 0.25, cat = (t) => [xo, 13.55 - 2.3 * (1 - (2 * t - 1) * (2 * t - 1)), z0 + 0.6 + t * (Lb - 1.2)];
        for (let i = 0; i < 12; i++) beam(SM, cat(i / 12), cat((i + 1) / 12), 0.07, 0.07, '#b7bdc0');
        for (let i = 1; i < 12; i++) { const p = cat(i / 12); beam(SM, p, [xo, 10.35, p[2]], 0.035, 0.035, '#b7bdc0'); cyl(SM, 0.07, 0.015, 0.5, xo, 9.85, p[2], 5, '#9ca3a6'); cyl(SM, 0.015, 0.07, 0.35, xo, 10.35, p[2], 5, '#9ca3a6'); }
      }
      quad(SM, [x0 + 0.75, y0, z0], [x1 - 0.75, y0, z0], [x1 - 0.75, y0, z1], [x0 + 0.75, y0, z1], [0, -1, 0], '#d8dcdd');
      for (let z = z0 + 1.4; z < z1 - 0.5; z += 1.4) bx(SM, x0 + 0.75, x1 - 0.75, y0 - 0.05, y0 - 0.01, z - 0.03, z + 0.03, '#aeb4b6');
      bx(SM, (x0 + x1) / 2 - 0.03, (x0 + x1) / 2 + 0.03, y0 - 0.05, y0 - 0.01, z0, z1, '#aeb4b6');
      bx(SM, x0 - 0.05, x1 + 0.05, y1, y1 + 0.18, z0, z1, '#d9dcdd');
      // pylon at the Newmark end
      bx(SM, -11.8, -9.6, -0.3, 15.6, z1 - 1.55, z1, PYL);
      for (let y = 1.25; y < 15.4; y += 1.25) bx(SM, -11.83, -9.57, y, y + 0.04, z1 - 1.58, z1 + 0.01, '#bdb6a8');
      colBox(-11.8, -9.6, z1 - 1.55, z1, 15);
    }
    for (const x of [-22, -20.5, 0, 2, 20, 22]) shrub(x, ZS + 1.4, 0.7, 0.9, [1.05, 1.02, 0.8]);
    hedge(XB + 1.0, -17.5, XB + 1.0, -6.5, 0.9); hedge(XB + 1.0, 7.0, XB + 1.0, 11.5, 0.9);
    bikeRack(4, ZS + 6.5, 7, 0);
  }
  yield;

  // ======================================================================== North Campus Chiller Plant
  site(83.6, -860.4, 0);
  {
    const BRC = '#874535', PCC = '#cfc9bc', LOU = '#6b7174', LOU2 = '#8a9093', CAS = '#b4b7b2', X = 18.05, Z = 16.45, H = 9.6;
    function louvre(fr, h) { for (let y = h.y0; y < h.y1 - 0.05; y += 0.16) fq(SM, fr, h.u0, h.u1, y, Math.min(h.y1, y + 0.1), -0.08, LOU2); fq(SM, fr, h.u0, h.u1, h.y0, h.y1, -0.12, '#2c3032'); }
    const faces = [[frame(X, Z, 1, 0), 2 * Z, 'e'], [frame(X, -Z, 0, -1), 2 * X, 'n'], [frame(-X, -Z, -1, 0), 2 * Z, 'w'], [frame(-X, Z, 0, 1), 2 * X, 's']];
    for (const [fr, L, k] of faces) {
      const holes = [], lv = [], rd = [];
      if (k === 'e') { rd.push({ u0: 5.5, u1: 10, y0: 0, y1: 5, D: 0.25, open: true }, { u0: 12.5, u1: 17, y0: 0, y1: 5, D: 0.25, open: true }); lv.push({ u0: 20, u1: 30, y0: 5.6, y1: 8.4, D: 0.15, open: true }); holes.push({ u0: 1.5, u1: 2.6, y0: 0, y1: 2.3, D: 0.15, open: true }); }
      else for (let u = 2.5; u + 4 < L - 1.5; u += 6.5) lv.push({ u0: u, u1: u + 4, y0: k === 's' ? 1.2 : 3.0, y1: 8.4, D: 0.15, open: true });
      if (k === 'w') holes.push({ u0: L - 3, u1: L - 1.9, y0: 0, y1: 2.3, D: 0.15, open: true });
      wall(BK, fr, 0, L, -0.3, H, [...holes, ...lv, ...rd], 0, BRC);
      for (const h of lv) louvre(fr, h);
      for (const h of rd) { for (let y = 0; y < 5; y += 0.22) fq(SM, fr, h.u0, h.u1, y, y + 0.18, -0.22, '#9aa0a2'); fq(SM, fr, h.u0, h.u1, 0, 5, -0.24, '#5c6265'); fb(SM, fr, h.u0 - 0.15, h.u1 + 0.15, 5.0, 5.6, -0.05, 0.25, '#7b8285'); }
      for (const h of holes) fq(SM, fr, h.u0, h.u1, 0, 2.3, -0.14, '#6a5a4c');
      fb(SM, fr, -0.05, L + 0.05, -0.3, 0.5, 0, 0.06, PCC); fb(SM, fr, -0.1, L + 0.1, H - 0.55, H, 0, 0.12, PCC); fb(SM, fr, -0.12, L + 0.12, H, H + 0.14, -0.3, 0.15, PCC);
      for (let u = 0; u <= L + 0.01; u += L / Math.round(L / 6.5)) fb(BK, fr, Math.max(-0.3, u - 0.3), Math.min(L + 0.3, u + 0.3), -0.3, H - 0.55, 0, 0.22, '#7e3f31');
    }
    bx(SM, -X, X, H - 0.2, H - 0.05, -Z, Z, '#6f7273');
    // cooling towers: louvred casings, fan stacks with guards and rails
    function towers(x0, x1, z0, z1, top, n, r) {
      bx(SM, x0, x1, H, top, z0, z1, CAS);
      for (const [zz, s] of [[z0, -1], [z1, 1]]) { const f = s > 0 ? frame(x0, zz, 0, 1) : frame(x1, zz, 0, -1); for (let y = H + 0.4; y < top - 0.6; y += 0.18) fq(SM, f, 0.4, x1 - x0 - 0.4, y, y + 0.1, 0.01, LOU); }
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * (i + 0.5) / n, z = (z0 + z1) / 2;
        cyl(SM, r, r, 1.4, x, top, z, 16, '#c2c5c1', true); cylIn(SM, r * 0.98, r * 0.98, 1.4, x, top, z, 16, '#7e8381');
        bx(SM, x - r, x + r, top + 0.5, top + 0.52, z - 0.03, z + 0.03, '#2f3234');
        cyl(SM, r * 0.96, r * 0.96, 0.04, x, top + 0.45, z, 16, '#2a2d2e'); cyl(SM, 0.35, 0.35, 0.35, x, top + 0.45, z, 8, '#5b5f60');
        for (let b = 0; b < 6; b++) { const a = b / 6 * Math.PI * 2; beam(SM, [x, top + 0.62, z], [x + Math.cos(a) * r * 0.9, top + 0.66, z + Math.sin(a) * r * 0.9], 0.45, 0.03, '#6a6f70'); }
        for (let b = 0; b < 4; b++) beam(SM, [x - r, top + 1.4, z + (b - 1.5) * r * 0.45], [x + r, top + 1.4, z + (b - 1.5) * r * 0.45], 0.03, 0.03, '#9a9e9d');
      }
      for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) beam(SM, [a[0], top + 1.05, a[1]], [b[0], top + 1.05, b[1]], 0.05, 0.05, '#d9c23a');
    }
    towers(-15.5, 15.5, -14.6, -6.8, 13.4, 5, 2.55);
    towers(-11, 13, 1.0, 8.0, 12.5, 4, 2.3);
    for (const z of [-4.6, -3.6]) beam(SM, [-16, H + 0.6, z], [16, H + 0.6, z], 0.55, 0.55, '#d5d6d2');
    bx(SM, -16, -11, H, H + 2.2, 10, 14, '#a8aba6'); bx(SM, 14, 17, H, H + 1.8, 9.5, 14, '#a8aba6');
    hedge(X + 1.0, 8, X + 1.0, 15, 0.9);
  }

  // ======================================================================== Campbell Hall (Illinois Public Media)
  site(311.6, -861, 0.0045);
  yield;
  {
    const BRC = '#8e553e', BR2 = '#7c4530', STN = '#d6ccb3', RFC = '#80878a', SOF = '#e5e2db', FRC = '#3a3632', WMU = '#e9e8e2', TEAL = '#2f8582', FAS = '#d9d6cf';
    const XW = -27.3, XE2 = 27.3, ZN = -21.4, ZS = 21.1, EAV = 8.6, OV = 0.9, TOPR = 14.6;
    // a two-storey brick front: cast-stone water table, floor band and frieze, brick piers, windows in pairs
    function range(fr, L, bays, o = {}) {
      const top = o.top ?? EAV, holes = [...(o.extra || [])], nb = Math.max(1, Math.round(L / bays)), bw = L / nb;
      const rows = o.rows || [[1.3, 3.5], [4.9, 6.9]], band = o.band ?? 3.85;
      for (let k = 0; k < nb; k++) {
        if (o.skip && o.skip(k)) continue;
        const c = (k + 0.5) * bw, pair = o.single ? [0] : [-0.85, 0.85];
        for (const du of pair) for (const [y0, y1] of rows) {
          const h = { u0: c + du - 0.6, u1: c + du + 0.6, y0, y1, D: 0.22, rc: BR2 }; holes.push(h);
          bars(fr, h, FRC, -0.19, { mull: 1, tr: [y0 + (y1 - y0) * 0.7] }); fb(ST, fr, h.u0 - 0.08, h.u1 + 0.08, y0 - 0.12, y0, -0.05, 0.08, STN);
        }
      }
      for (const d of o.doors || []) holes.push({ u0: d - 1.0, u1: d + 1.0, y0: 0.0, y1: 3.0, D: 0.5 });
      wall(BK, fr, 0, L, -0.3, top, holes, 0, BRC);
      for (const d of o.doors || []) { bars(fr, { u0: d - 1.0, u1: d + 1.0, y0: 0.0, y1: 3.0 }, FRC, -0.47, { mull: 1, tr: [2.4] }); fb(SM, fr, d - 1.6, d + 1.6, 3.25, 3.5, 0, 1.6, RFC); }
      fb(ST, fr, -0.05, L + 0.05, -0.3, 0.9, 0, 0.07, STN);
      fb(ST, fr, -0.05, L + 0.05, band, band + 0.45, 0, 0.07, STN);
      fb(ST, fr, -0.05, L + 0.05, top - 1.2, top - 0.35, 0, 0.07, STN);
      if (!o.noPiers) for (let k = 0; k <= nb; k++) { const u = k * bw; fb(BK, fr, Math.max(-0.2, u - 0.45), Math.min(L + 0.2, u + 0.45), -0.3, top - 1.2, 0, 0.22, BRC); }
    }
    // the main block: brick walls under a big standing-seam roof that rises from the eaves to a flat top
    const dock = { u0: 22, u1: 26.5, y0: 0, y1: 5.0, D: 0.3, open: true }, sdoor = { u0: 28, u1: 29.1, y0: 0, y1: 2.3, D: 0.15, open: true };
    range(frame(XW, ZN, -1, 0), ZS - ZN, 6.0, { doors: [16.4] });                                   // Goodwin Avenue front
    range(frame(XE2, ZN, 0, -1), XE2 - XW, 6.1);                                                     // north
    range(frame(XE2, ZS, 1, 0), ZS - ZN, 6.0, { extra: [dock, sdoor], skip: (k) => k >= 3 && k <= 4 }); // east, loading dock
    { const f = frame(XE2, ZS, 1, 0);
      for (let y = 0; y < 5.0; y += 0.24) fq(SM, f, dock.u0, dock.u1, y, y + 0.2, -0.28, '#a4a8a8'); fq(SM, f, dock.u0, dock.u1, 0, 5.0, -0.3, '#5f6466');
      fb(SM, f, dock.u0 - 0.8, dock.u1 + 0.8, 5.1, 5.4, 0, 2.2, RFC); fq(SM, f, sdoor.u0, sdoor.u1, 0, 2.3, -0.14, '#5d4c3f');
      bx(SM, XE2, XE2 + 3.2, -0.2, 1.15, -6.2, -0.1, '#b9b5ac'); colBox(XE2, XE2 + 3.2, -6.2, -0.1, 1.2); }
    range(frame(6.4, ZS, 0, 1), XE2 - 6.4, 7.0);                                                      // south, east of the wing
    range(frame(-9.5, ZS, 0, 1), 5.7, 5.7, { single: true });                                       // south, between lobby and wing
    range(frame(XW, ZS, 0, 1), 5.8, 5.8, { single: true });                                         // south, west of the lobby
    // lobby: one tall glazed wall with three arched mullion frames, a cast-stone panel above, brick piers banded in stone
    {
      const f = frame(-21.5, ZS, 0, 1), L = 12, gl = { u0: 1.1, u1: 10.9, y0: 0.0, y1: 6.4, D: 0.35 };
      wall(BK, f, 0, L, -0.3, EAV, [gl], 0, BRC);
      bars(f, gl, WMU, -0.32, { t: 0.1, mull: 11, tr: [2.6, 4.4, 5.6] });
      for (let i = 0; i < 3; i++) {
        const c = gl.u0 + (i + 0.5) * (gl.u1 - gl.u0) / 3, r = 1.45;
        for (let k = 0; k < 8; k++) { const a0 = k / 8 * Math.PI, a1 = (k + 1) / 8 * Math.PI; beam(SM, f.P(c + Math.cos(a0) * r, 4.4 + Math.sin(a0) * r, -0.3), f.P(c + Math.cos(a1) * r, 4.4 + Math.sin(a1) * r, -0.3), 0.1, 0.08, WMU, f.n); }
        for (const s of [-1, 1]) beam(SM, f.P(c + s * r, 0, -0.3), f.P(c + s * r, 4.4, -0.3), 0.12, 0.08, WMU);
      }
      fq(SM, f, 5.3, 6.7, 0.02, 2.6, -0.3, '#30302e');
      fb(ST, f, 0.95, 11.05, 6.4, 8.3, 0, 0.12, STN);
      for (let u = 1.6; u < 10.5; u += 1.1) fb(ST, f, u - 0.02, u + 0.02, 6.5, 8.2, 0.12, 0.14, '#c2b79e');
      for (const u of [0.55, 11.45]) { fb(BK, f, u - 0.55, u + 0.55, -0.3, 7.9, 0, 0.45, BRC); for (const y of [0.9, 2.4, 3.9, 5.4]) fb(ST, f, u - 0.58, u + 0.58, y, y + 0.32, 0, 0.48, STN); fb(ST, f, u - 0.6, u + 0.6, 7.9, 8.3, 0, 0.5, STN); }
      fb(ST, f, -0.05, L + 0.05, -0.3, 0.3, 0, 0.07, STN);
    }
    // main roof: wide slopes to the west and south, steep narrow ones to the north and east, flat top with plant
    {
      const e = [XW - OV, XE2 + OV, ZN - OV, ZS + OV], t = [XW + 8.0, XE2 - 2.6, ZN + 5.0, ZS - 7.5], yE = 8.2;
      const E = (x, z) => [x, yE, z], T = (x, z) => [x, TOPR, z];
      quad(SM, E(e[0], e[3]), E(e[0], e[2]), T(t[0], t[2]), T(t[0], t[3]), [-1, 1, 0], RFC);
      quad(SM, E(e[1], e[2]), E(e[1], e[3]), T(t[1], t[3]), T(t[1], t[2]), [1, 1, 0], RFC);
      quad(SM, E(e[0], e[2]), E(e[1], e[2]), T(t[1], t[2]), T(t[0], t[2]), [0, 1, -1], RFC);
      quad(SM, E(e[1], e[3]), E(e[0], e[3]), T(t[0], t[3]), T(t[1], t[3]), [0, 1, 1], RFC);
      // standing seams
      for (let x = t[0] + 0.6; x < t[1]; x += 0.6) {
        beam(SM, [x, yE + 0.04, e[3]], [x, TOPR + 0.04, t[3]], 0.04, 0.04, '#8f9699', [0, 1, 0]);
        beam(SM, [x, yE + 0.04, e[2]], [x, TOPR + 0.04, t[2]], 0.04, 0.04, '#8f9699', [0, 1, 0]);
      }
      for (let z = t[2] + 0.6; z < t[3]; z += 0.6) { beam(SM, [e[0], yE + 0.04, z], [t[0], TOPR + 0.04, z], 0.04, 0.04, '#8f9699', [0, 1, 0]); beam(SM, [e[1], yE + 0.04, z], [t[1], TOPR + 0.04, z], 0.04, 0.04, '#8f9699', [0, 1, 0]); }
      for (const [p, q] of [[[e[0], e[2]], [t[0], t[2]]], [[e[1], e[2]], [t[1], t[2]]], [[e[0], e[3]], [t[0], t[3]]], [[e[1], e[3]], [t[1], t[3]]]]) beam(SM, [p[0], yE + 0.05, p[1]], [q[0], TOPR + 0.05, q[1]], 0.18, 0.08, '#8a9194', [0, 1, 0]);
      quad(SM, [e[0], yE - 0.02, e[2]], [e[1], yE - 0.02, e[2]], [e[1], yE - 0.02, e[3]], [e[0], yE - 0.02, e[3]], [0, -1, 0], SOF);
      fascia(SM, e[0], e[1], e[2], e[3], yE, 0.3, FAS);
      bx(SM, t[0] - 0.1, t[1] + 0.1, TOPR - 0.05, TOPR + 0.12, t[2] - 0.1, t[3] + 0.1, '#8a9194');
      ext(SM, [[t[0], t[2]], [t[1], t[2]], [t[1], t[3]], [t[0], t[3]]], TOPR + 0.08, TOPR + 0.1, '#4c4f51');
      for (const [x, z, w, d, h] of [[2, -6, 7, 4, 2.0], [14, 0, 4, 3, 1.6], [-8, -9, 3, 3, 1.3], [19, -10, 5, 3.5, 2.0]]) {
        bx(SM, x - w / 2, x + w / 2, TOPR + 0.1, TOPR + 0.1 + h, z - d / 2, z + d / 2, '#b8bbba'); cyl(SM, 0.6, 0.6, 0.35, x, TOPR + 0.1 + h, z, 10, '#8a8e8f');
      }
      // antenna mast at the south edge of the flat top
      cyl(SM, 0.05, 0.11, 7.5, -15.5, TOPR + 0.1, 12.6, 6, '#c9cccc'); bx(SM, -15.9, -15.1, TOPR + 0.1, TOPR + 0.4, 12.2, 13.0, '#8b8f90');
      for (const y of [17.5, 19.5]) bx(SM, -15.55 - 0.3, -15.45 + 0.3, y, y + 0.04, 12.6 - 0.02, 12.6 + 0.02, '#c9cccc');
    }
    // the south wing (neck and body) with a hipped end, eaves lower than the main block
    {
      const WE = 7.2, rows = [[1.2, 3.3], [4.5, 6.0]], o = { single: true, top: WE, rows, band: 3.75 };
      range(frame(-3.8, ZS, -1, 0), 4.3, 4.3, { ...o, skip: () => true }); range(frame(6.4, 25.4, 1, 0), 4.3, 4.3, { ...o, skip: () => true });
      range(frame(-3.8, 25.4, 0, -1), 1.5, 1.5, { ...o, skip: () => true, noPiers: true }); range(frame(8.2, 25.4, 0, -1), 1.8, 1.8, { ...o, skip: () => true, noPiers: true });
      range(frame(-5.3, 25.4, -1, 0), 21.8, 3.65, o); range(frame(8.2, 47.2, 1, 0), 21.8, 3.65, { ...o, doors: [16.0] }); range(frame(-5.3, 47.2, 0, 1), 13.5, 4.5, o);
      hip(SM, -6.2, 9.1, 15.0, 48.1, WE - 0.4, WE - 0.4 + 7.65 * 0.5, RFC, SOF); fascia(SM, -6.2, 9.1, ZS + OV + 0.02, 48.1, WE - 0.4, 0.25, FAS);
    }
    // courtyard: brick piers with stone bands and balls, teal benches and picnic tables, grasses
    for (const [x, z] of [[-23.5, 33], [-10.5, 33.5]]) {
      bx(BK, x - 0.45, x + 0.45, -0.2, 2.2, z - 0.45, z + 0.45, BRC); for (const y of [0.3, 1.2, 1.9]) bx(ST, x - 0.47, x + 0.47, y, y + 0.18, z - 0.47, z + 0.47, STN);
      bx(ST, x - 0.55, x + 0.55, 2.2, 2.42, z - 0.55, z + 0.55, STN); ball(ST, x, 2.75, z, 0.34, STN); colBox(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 2.5);
    }
    ext(SM, [[-21.5, ZS + 0.05], [-9.5, ZS + 0.05], [-7.5, 29.5], [-23.5, 29.5]], 0.0, 0.05, '#a06650');
    bench(-18.5, 26.0, Math.PI, TEAL); bench(-13.0, 26.0, Math.PI, TEAL); bench(-6.7, 28.5, -Math.PI / 2, TEAL);
    for (const [x, z] of [[-25, 27], [-22.5, 31]]) {
      bx(SM, x - 0.9, x + 0.9, 0.72, 0.78, z - 0.4, z + 0.4, TEAL);
      for (const s of [-1, 1]) { bx(SM, x - 0.9, x + 0.9, 0.42, 0.47, z + s * 0.72 - 0.15, z + s * 0.72 + 0.15, TEAL); for (const dx of [-0.7, 0.7]) beam(SM, [x + dx, 0, z + s * 0.85], [x + dx, 0.74, z - s * 0.1], 0.05, 0.05, '#333'); }
    }
    for (let x = -21; x < -9.5; x += 1.3) if (Math.abs(x + 15.5) > 1.2) shrub(x, ZS + 1.4, 0.8, 0.8, [1.12, 1.08, 0.78]);
    for (let z = 27; z < 46; z += 1.6) { shrub(-6.3, z, 0.75, 0.85, [1.1, 1.06, 0.8]); shrub(9.2, z, 0.75, 0.85, [1.1, 1.06, 0.8]); }
    hedge(XW - 1.1, ZN + 1, XW - 1.1, 13, 0.9); hedge(XW - 1.1, 18.5, XW - 1.1, ZS - 1, 0.9);
    tree(-16.5, 33.5, 5.5, 'orn'); tree(-27, 36, 6.0, 'orn');
    bikeRack(-1.5, 50.0, 6, 0);
    // satellite dishes in the yard east of the wing
    function dish(x, z, D, az, el) {
      const r = D / 2, f = D * 0.42, pr = []; for (let i = 0; i <= 6; i++) { const rr = r * i / 6; pr.push([rr, rr * rr / (4 * f)]); }
      const top = 1.6 + r * 0.6, m = new THREE.Matrix4().makeRotationY(az).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - el));
      const g1 = new THREE.LatheGeometry(pr.map(([a, b]) => new V2(Math.max(0.001, a), b)), 18), g2 = new THREE.LatheGeometry(pr.slice().reverse().map(([a, b]) => new V2(Math.max(0.001, a), b - 0.04)), 18);
      for (const [g, col] of [[g1, '#f1f1ee'], [g2, '#c9cac6']]) { g.applyMatrix4(m); g.translate(x, top, z); add(SM, g, col); }
      const ax = new V3(0, 1, 0).applyMatrix4(m), fp = [x + ax.x * f, top + ax.y * f, z + ax.z * f];
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, rim = new V3(Math.cos(a) * r * 0.95, r * r / (4 * f), Math.sin(a) * r * 0.95).applyMatrix4(m); beam(SM, [x + rim.x, top + rim.y, z + rim.z], fp, 0.05, 0.05, '#d8d8d4'); }
      ball(SM, fp[0], fp[1], fp[2], 0.15, '#bfc0bc');
      bx(SM, x - 0.8, x + 0.8, -0.2, 0.5, z - 0.8, z + 0.8, '#b9b5ac'); cyl(SM, 0.18, 0.22, top - 0.5, x, 0.5, z, 8, '#8e9293');
      kit.collideCircle(...W(x, z), 0.9, top + r);
    }
    dish(19, 37, 7.0, 0.15, 0.7); dish(13.5, 29.5, 4.2, -0.1, 0.75); dish(17, 46.5, 3.4, 0.25, 0.65);
  }
  yield;

  // ======================================================================== University Laboratory High School
  site(165.5, -640, 0.012);
  {
    const WALLc = '#b5ab93', TRIM = '#bfb59c', PLc = '#a3998a', RVc = '#978d78', SC = '#bdb39b', SASH = '#efede5', WOOD = '#583923', SLATE = '#525a61', COP = '#6ea18c', COPd = '#4e7e6d';
    const TOP = 12.75, BT = 13.6, LW = 0.92, LM = 0.22;
    const FLS = [{ s: 1.7, t: 4.2, a: false }, { s: 5.5, t: 7.55, a: true }, { s: 9.5, t: 11.3, a: true }];
    const R = [[7.85, -27.65], [7.85, -23.4], [10.4, -23.4], [10.4, -13.75], [7.95, -13.75], [7.95, 13.8], [10.45, 13.8], [10.45, 22.85], [8.05, 22.85], [8.05, 27.65],
      [3.2, 27.65], [3.2, 30.65], [-2.75, 30.65], [-2.75, 27.65], [-8.6, 27.65], [-8.6, 22.9], [-10.9, 22.9], [-10.9, 16.0], [-8.0, 16.0], [-8.0, -14.65],
      [-11.4, -14.65], [-11.4, -21.8], [-8.15, -21.8], [-8.15, -27.6], [-3.4, -27.6], [-3.4, -29.5], [-2.5, -30.4], [1.9, -30.4], [2.8, -29.5], [2.8, -27.65]];
    const EC = 5.85;   // west entrance, u on the west main wall (z = -8.8)
    const SP = {
      0: { g: [[2.125, 2]], bal: 1 }, 1: { g: [[1.275, 1]], top: BT, bal: 1 }, 2: { g: [[2.6, 2], [7.05, 2]], top: BT, bal: 1 }, 3: { g: [[1.225, 1]], top: BT, bal: 1 },
      4: { g: [[2.6, 3], [7.6, 3], [13.775, 2, [1, 2]], [19.95, 3], [24.95, 3]], bal: 1, door: 13.775 },
      5: { g: [[1.25, 1]], top: BT, bal: 1 }, 6: { g: [[2.45, 2], [6.6, 2]], top: BT, bal: 1 }, 7: { g: [[1.2, 1]], top: BT, bal: 1 }, 8: { g: [[2.4, 2]], bal: 1 },
      9: { g: [[2.425, 2]] }, 10: { g: [[1.5, 1, [1, 2]]], y0: 4.6, bal: 1 }, 11: { g: [[2.975, 3, [1, 2]]], y0: 4.6, bal: 1 }, 12: { g: [[1.5, 1, [1, 2]]], y0: 4.6, bal: 1 },
      13: { g: [[2.925, 2]] }, 14: { g: [[2.375, 2]], bal: 1 }, 15: { g: [[1.15, 1]], top: BT, bal: 1 }, 16: { g: [[3.45, 3]], top: BT, bal: 1 }, 17: { g: [[1.45, 1]], top: BT, bal: 1 },
      18: { g: [[1.35, 1], [11.99, 4], [17.2, 4], [22.41, 4], [27.62, 4]], bal: 1, balSeg: [[0, EC - 2.7], [EC + 2.7, 30.65]], plinthSkip: [EC - 3.1, EC + 3.1] },
      19: { g: [[1.7, 1]], top: BT, bal: 1 }, 20: { g: [[3.575, 3]], top: BT, bal: 1 }, 21: { g: [[1.625, 1]], top: BT, bal: 1 }, 22: { g: [[2.9, 2]], bal: 1 },
      23: { g: [[2.375, 2]] }, 24: { g: [[0.95, 1]], bal: 1 }, 25: { g: [[0.635, 1]], bal: 1 }, 26: { g: [[2.2, 3, [1, 2]]], bal: 1, door: 2.2 }, 27: { g: [[0.635, 1]], bal: 1 },
      28: { g: [[0.925, 1]], bal: 1 }, 29: { g: [[2.525, 2]] },
    };
    function sash(fr, h) {
      const o = -h.D + 0.035, t = 0.065, q = (a, b, c, d) => fq(SM, fr, a, b, c, d, o, SASH);
      q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0, h.u1, h.y0, h.y0 + t); q(h.u0, h.u1, h.y1 - 0.035, h.y1 + 0.035);
      const m = h.arch ? (h.y0 + h.y1) / 2 + 0.15 : (h.y0 + h.y1) / 2; q(h.u0, h.u1, m - 0.035, m + 0.035);
      q((h.u0 + h.u1) / 2 - 0.02, (h.u0 + h.u1) / 2 + 0.02, m, h.y1);
    }
    function doorUH(fr, u, w = 2.0) {
      fq(SM, fr, u - w / 2, u + w / 2, 0.3, 3.0, 0.03, WOOD);
      for (const s of [-1, 1]) fq(GL, fr, u + s * w / 4 - 0.28, u + s * w / 4 + 0.28, 1.6, 2.7, 0.05);
      fq(GL, fr, u - w / 2, u + w / 2, 3.05, 3.55, 0.03); bars(fr, { u0: u - w / 2, u1: u + w / 2, y0: 3.05, y1: 3.55 }, SASH, 0.04, { mull: 3 });
      fb(ST, fr, u - w / 2 - 0.35, u - w / 2, 0.3, 3.75, 0, 0.2, TRIM); fb(ST, fr, u + w / 2, u + w / 2 + 0.35, 0.3, 3.75, 0, 0.2, TRIM);
      fb(ST, fr, u - w / 2 - 0.5, u + w / 2 + 0.5, 3.75, 4.2, 0, 0.32, TRIM);
      fb(ST, fr, u - w / 2 - 0.3, u + w / 2 + 0.3, -0.3, 0.3, 0, 1.0, PLc); fb(ST, fr, u - w / 2 - 0.3, u + w / 2 + 0.3, -0.3, 0.15, 1.0, 1.5, PLc);
    }
    function face(fr, L, sp) {
      const top = sp.top || TOP, y0 = sp.y0 ?? -0.3, holes = [];
      for (const [c, n, fl] of sp.g) {
        const Wd = n * LW + (n - 1) * LM, a = c - Wd / 2;
        for (const f of (fl || [0, 1, 2])) {
          const F = FLS[f];
          for (let i = 0; i < n; i++) { const u0 = a + i * (LW + LM), h = { u0, u1: u0 + LW, y0: F.s, y1: F.t, arch: F.a, an: 5, D: 0.26, rc: RVc }; holes.push(h); sash(fr, h); }
          fb(ST, fr, a - 0.1, a + Wd + 0.1, F.s - 0.17, F.s, 0, 0.13, TRIM);
          const hy = F.t + (F.a ? LW / 2 : 0) + 0.08;
          fb(ST, fr, a - 0.17, a + Wd + 0.17, hy, hy + 0.2, 0, 0.14, TRIM);
          for (const e of [a - 0.17, a + Wd + 0.03]) fb(ST, fr, e, e + 0.14, hy - 0.32, hy, 0, 0.14, TRIM);
        }
      }
      wall(ST, fr, 0, L, y0, top, holes, 0, WALLc);
      if (y0 < 0) for (const [p, q] of sp.plinthSkip ? [[-0.05, sp.plinthSkip[0]], [sp.plinthSkip[1], L + 0.05]] : [[-0.05, L + 0.05]]) fb(ST, fr, p, q, -0.3, 1.25, 0, 0.09, PLc);
      for (const by of [4.78, 8.78]) if (by > y0 + 0.3) fb(ST, fr, -0.08, L + 0.08, by, by + 0.22, 0, 0.12, TRIM);
      fb(ST, fr, -0.12, L + 0.12, top - 0.55, top - 0.15, 0, 0.12, TRIM);
      fb(ST, fr, -0.28, L + 0.28, top - 0.15, top, 0, 0.3, TRIM);
      if (sp.bal) for (const [p, q] of (sp.balSeg || [[0, L]])) balus(ST, fr, p, q, top, 0.88, -0.12, TRIM);
      if (sp.door !== undefined) doorUH(fr, sp.door);
    }
    const FR = []; for (let i = 0; i < R.length; i++) FR.push(edgeFr(R[i], R[(i + 1) % R.length]));
    for (let i = 0; i < R.length; i++) { face(FR[i], FR[i].L, SP[i]); yield; }
    // flat roofs of the bays, gutters behind the balustrades
    bx(SM, -8.0, 7.95, TOP - 0.12, TOP + 0.01, -27.6, 27.65, '#77736b');
    for (const [x0, x1, z0, z1] of [[7.9, 10.4, -23.4, -13.75], [7.9, 10.45, 13.8, 22.85], [-10.9, -7.95, 16.0, 22.9], [-11.4, -7.95, -21.8, -14.65]]) bx(SM, x0, x1, BT - 0.14, BT + 0.01, z0, z1, '#77736b');
    bx(SM, -2.75, 3.2, TOP - 0.14, TOP + 0.01, 27.6, 30.65, '#77736b');
    ext(SM, [[-3.4, -27.6], [-3.4, -29.5], [-2.5, -30.4], [1.9, -30.4], [2.8, -29.5], [2.8, -27.6]], TOP - 0.14, TOP + 0.01, '#77736b');
    // slate roof and the parapeted end gables with coping, kneelers and finials
    const RG = 19.3;
    gableR(RF, 'z', -27.62, 27.67, -0.03, 7.75, TOP, RG, SLATE);
    for (const south of [true, false]) {
      const z = south ? 27.65 : -27.6, fr = south ? frame(-8.3, z, 0, 1) : frame(8.25, z, 0, -1), L = 16.55, c = L / 2, ya = RG + 0.5;
      prism(ST, fr, [[0, TOP - 0.02], [L, TOP - 0.02], [c, ya]], -0.65, 0.02, WALLc);
      const k = (ya - TOP) / c;
      for (const s of [-1, 1]) { const ue = s < 0 ? -0.15 : L + 0.15; beam(ST, fr.P(ue, TOP - 0.05 + 0.12, -0.3), fr.P(c, ya + 0.32, -0.3), 0.9, 0.3, TRIM); fb(ST, fr, s < 0 ? -0.35 : L - 0.85, s < 0 ? 0.85 : L + 0.35, TOP - 0.3, TOP + 0.55, -0.75, 0.15, TRIM); }
      void k;
      // two-light window in the gable, stone mullion and hood
      for (const du of [-0.5, 0.5]) { fq(GL, fr, c + du - 0.36, c + du + 0.36, 14.6, 16.2, 0.03); bars(fr, { u0: c + du - 0.36, u1: c + du + 0.36, y0: 14.6, y1: 16.2 }, SASH, 0.04, { tr: [15.4] }); }
      fb(ST, fr, c - 1.0, c + 1.0, 14.42, 14.6, 0, 0.14, TRIM); fb(ST, fr, c - 1.05, c + 1.05, 16.2, 16.42, 0, 0.16, TRIM);
      for (const u of [c - 1.0, c - 0.14, c + 0.86]) fb(ST, fr, u, u + 0.14, 14.6, 16.2, 0, 0.08, TRIM);
      // apex: pedestal and finial (a robed figure on the south gable)
      const p = fr.P(c, ya + 0.2, -0.3);
      bx(ST, p[0] - 0.4, p[0] + 0.4, ya + 0.2, ya + 0.75, p[2] - 0.4, p[2] + 0.4, TRIM);
      if (south) { lathe(ST, [[0.32, 0], [0.3, 0.5], [0.22, 0.95], [0.18, 1.15], [0.001, 1.2]], p[0], ya + 0.75, p[2], 8, SC); ball(ST, p[0], ya + 2.08, p[2], 0.15, SC); }
      else lathe(ST, [[0.22, 0], [0.16, 0.5], [0.24, 0.65], [0.08, 1.3], [0.001, 1.5]], p[0], ya + 0.75, p[2], 6, TRIM);
    }
    yield;
    // copper cupola on the ridge
    {
      const cz = -1.8;
      bx(RF, -1.3, 1.3, 16.8, 20.0, cz - 1.3, cz + 1.3, SLATE);
      bx(SM, -1.45, 1.45, 20.0, 20.28, cz - 1.45, cz + 1.45, COP);
      cyl(SM, 1.0, 1.0, 2.2, 0, 20.28, cz, 8, COP);
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) / 8 * Math.PI * 2, fr = frame(Math.sin(a) * 0.93, cz + Math.cos(a) * 0.93, Math.sin(a), Math.cos(a));
        fq(GL, fr, -0.25, 0.25, 20.6, 22.15, 0.02);
        for (let y = 20.75; y < 22.1; y += 0.28) fb(SM, fr, -0.27, 0.27, y, y + 0.06, 0.0, 0.1, COPd);
      }
      cyl(SM, 1.3, 1.3, 0.07, 0, 20.95, cz, 12, COP); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(SM, 0.03, 0.03, 0.62, Math.cos(a) * 1.28, 20.33, cz + Math.sin(a) * 1.28, 4, COP); }
      cyl(SM, 1.2, 1.02, 0.3, 0, 22.48, cz, 8, COP);
      cyl(SM, 0.04, 1.0, 3.0, 0, 22.78, cz, 8, COP);
      cyl(SM, 0.02, 0.05, 0.9, 0, 25.6, cz, 5, COPd); ball(SM, 0, 25.75, cz, 0.09, COPd);
    }
    yield;
    // ---- west entrance: porch of paired columns, pierced parapet with urns, oriel, sculpture group, small gable
    {
      const fr = FR[18], c = EC;
      const pf = offFr(fr, c - 3.1, 1.0);
      wall(ST, pf, 0, 6.2, -0.3, 4.5, [{ u0: 1.85, u1: 4.35, y0: 0.3, y1: 3.3, arch: true, an: 8, D: 1.0, open: true, rc: WALLc }], 0, WALLc);
      fb(ST, fr, c - 3.1, c - 2.9, -0.3, 4.5, 0, 1.0, WALLc); fb(ST, fr, c + 2.9, c + 3.1, -0.3, 4.5, 0, 1.0, WALLc);
      bx(ST, ...((p, q) => [Math.min(p[0], q[0]), Math.max(p[0], q[0]), -0.3, 0.3, Math.min(p[2], q[2]), Math.max(p[2], q[2])])(fr.P(c - 1.25, 0, 0), fr.P(c + 1.25, 0, 1.0)), PLc);
      { const g = new THREE.TorusGeometry(1.25, 0.12, 4, 10, Math.PI); fgeo(ST, pf, g, 3.1, 3.3, 0.06, TRIM); }
      fq(SM, fr, c - 1.05, c + 1.05, 0.3, 2.95, 0.03, WOOD);
      for (const s of [-1, 1]) fq(GL, fr, c + s * 0.52 - 0.3, c + s * 0.52 + 0.3, 1.0, 2.6, 0.05);
      fq(GL, fr, c - 1.05, c + 1.05, 3.0, 3.45, 0.03); bars(fr, { u0: c - 1.05, u1: c + 1.05, y0: 3.0, y1: 3.45 }, SASH, 0.04, { mull: 4 });
      for (const s of [-1, 1]) {
        const p0 = c + s * 2.45;
        fb(ST, fr, p0 - 0.65, p0 + 0.65, -0.3, 1.5, 1.0, 1.95, TRIM); fb(ST, fr, p0 - 0.72, p0 + 0.72, 1.5, 1.68, 0.95, 2.02, TRIM);
        for (const du of [-0.33, 0.33]) {
          const p = fr.P(p0 + du, 0, 1.45);
          cyl(ST, 0.27, 0.29, 0.18, p[0], 1.68, p[2], 10, TRIM); cyl(ST, 0.19, 0.22, 2.62, p[0], 1.86, p[2], 10, TRIM, true); cyl(ST, 0.28, 0.2, 0.2, p[0], 4.46, p[2], 10, TRIM);
        }
        colBox(...((a, b) => [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])])(fr.P(p0 - 0.65, 0, 0), fr.P(p0 + 0.65, 0, 1.95)), 6);
      }
      fb(ST, fr, c - 3.2, c + 3.2, 4.5, 4.66, 0, 2.0, TRIM); fb(ST, fr, c - 3.2, c + 3.2, 4.66, 5.35, 0, 1.98, WALLc);
      for (let i = 0; i < 8; i++) { const u = c - 2.9 + i * 5.8 / 7; fb(ST, fr, u - 0.12, u + 0.12, 4.75, 5.25, 1.97, 2.03, TRIM); }
      fb(ST, fr, c - 3.38, c + 3.38, 5.35, 5.62, 0, 2.15, TRIM);
      fb(ST, fr, c - 0.25, c + 0.25, 3.55, 4.95, 1.0, 1.22, TRIM);
      for (const s of [-1, 1]) { const p0 = c + s * 2.6; fb(ST, fr, p0 - 0.55, p0 + 0.55, 5.62, 6.55, 1.0, 2.05, TRIM); fb(ST, fr, p0 - 0.62, p0 + 0.62, 6.55, 6.68, 0.95, 2.1, TRIM); urn(ST, fr.P(p0, 6.68, 1.52), 0.9, TRIM); }
      const pp = offFr(fr, c - 2.05, 1.92), ov = [];
      for (let i = 0; i < 7; i++) ov.push({ u0: 0.27 + i * 0.52, u1: 0.27 + i * 0.52 + 0.3, y0: 5.78, y1: 6.3, oval: true, D: 0.15, open: true, rc: TRIM });
      wall(ST, pp, 0, 4.1, 5.62, 6.5, ov, 0, TRIM);
      fb(ST, pp, -0.02, 4.12, 6.42, 6.56, -0.18, 0.06, TRIM);
      // steps and granite benches at the porch foot
      fb(ST, fr, c - 1.9, c + 1.9, -0.3, 0.3, 1.95, 2.55, PLc); fb(ST, fr, c - 1.9, c + 1.9, -0.3, 0.15, 2.55, 3.15, PLc);
      for (const s of [-1, 1]) fb(SM, fr, c + s * 3.75 - 0.75, c + s * 3.75 + 0.75, -0.2, 0.45, 1.3, 1.85, '#a9a59c');
      // oriel on the porch: three-sided, two storeys of arched lights
      const pts = [[c + 2.3, 0], [c + 1.3, 1.0], [c - 1.3, 1.0], [c - 2.3, 0]].map(([u, o]) => { const p = fr.P(u, 0, o); return [p[0], p[2]]; });
      for (let i = 0; i < 3; i++) {
        const f = edgeFr(pts[i], pts[i + 1]), L = f.L, holes = [];
        const lights = i === 1 ? [[L / 2 - 0.58, 0.9], [L / 2 + 0.58, 0.9]] : [[L / 2, 0.78]];
        for (const [u, w] of lights) for (const [s, t] of [[6.3, 7.75], [9.5, 11.3]]) { const h = { u0: u - w / 2, u1: u + w / 2, y0: s, y1: t, arch: true, an: 5, D: 0.22, rc: RVc }; holes.push(h); sash(f, h); }
        wall(ST, f, 0, L, 5.6, 12.2, holes, 0, WALLc);
        for (const y of [6.12, 9.32]) fb(ST, f, -0.05, L + 0.05, y, y + 0.18, 0, 0.12, TRIM);
        fb(ST, f, -0.05, L + 0.05, 8.75, 8.97, 0, 0.12, TRIM);
        if (i === 1) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new V2(-0.25, 0.35), new V2(0.25, 0.35), new V2(0.25, 0.05), new V2(0, -0.2), new V2(-0.25, 0.05)]), { depth: 0.08, bevelEnabled: false }); fgeo(ST, f, g, L / 2, 8.4, 0, TRIM); }
      }
      ext(ST, [[c + 2.45, 0], [c + 1.38, 1.13], [c - 1.38, 1.13], [c - 2.45, 0]].map(([u, o]) => { const p = fr.P(u, 0, o); return [p[0], p[2]]; }), 12.2, 12.5, TRIM);
      // sculpture group (stylised): two robed figures either side of a cartouche with an open book, scrolls at the ends
      const sf = offFr(fr, c, 0.5);
      fb(ST, sf, -2.0, 2.0, 12.5, 12.78, -0.45, 0.45, SC);
      fb(ST, sf, -0.45, 0.45, 12.78, 13.9, -0.25, 0.2, SC);
      fgeo(ST, sf, new THREE.CylinderGeometry(0.45, 0.45, 0.45, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), 0, 13.9, -0.02, SC);
      for (const s of [-1, 1]) fgeo(ST, sf, new THREE.BoxGeometry(0.36, 0.5, 0.06).rotateY(s * 0.25), s * 0.19, 13.3, 0.25, '#ddd3bb');
      fgeo(ST, sf, new THREE.TorusGeometry(0.42, 0.06, 4, 10, Math.PI), 0, 14.0, 0.05, SC);
      lathe(ST, [[0.08, 0], [0.14, 0.1], [0.06, 0.2], [0.001, 0.26]], ...sf.P(0, 14.36, 0.05), 6, SC);
      for (const s of [-1, 1]) {
        const p = sf.P(s * 1.15, 12.78, 0.05);
        lathe(ST, [[0.42, 0], [0.4, 0.3], [0.3, 0.62], [0.2, 0.72], [0.001, 0.74]], p[0], p[1], p[2], 8, SC);
        const t = sf.P(s * 1.15, 13.5, -0.02); cyl(ST, 0.15, 0.2, 0.55, t[0], 13.48, t[2], 8, SC);
        ball(ST, t[0], 14.17, t[2], 0.14, SC); const hb = sf.P(s * 1.15, 14.2, -0.06); ball(ST, hb[0], hb[1], hb[2], 0.15, '#c2b69c');
        beam(ST, sf.P(s * 1.0, 13.9, 0.05), sf.P(s * 0.6, 13.55, 0.3), 0.1, 0.1, SC);
        if (s < 0) { const g = sf.P(-1.55, 13.45, 0.2); ball(ST, g[0], g[1], g[2], 0.2, SC); beam(ST, sf.P(-1.3, 13.85, 0.05), sf.P(-1.5, 13.55, 0.2), 0.09, 0.09, SC); }
        else { fb(ST, sf, 1.42, 1.62, 13.2, 13.85, 0.1, 0.18, SC); beam(ST, sf.P(1.3, 13.85, 0.05), sf.P(1.5, 13.6, 0.15), 0.09, 0.09, SC); }
        fgeo(ST, sf, new THREE.CylinderGeometry(0.22, 0.22, 0.55, 8).rotateX(Math.PI / 2), s * 1.8, 13.05, 0.0, SC);
      }
      // gable wall over the oriel, dentil cornice, twisted colonnettes with baskets, finials
      fb(ST, fr, c - 2.7, c + 2.7, TOP - 0.02, 14.4, -0.55, 0.0, WALLc);
      fb(ST, fr, c - 2.95, c + 2.95, 14.4, 14.75, -0.65, 0.28, TRIM);
      for (let i = 0; i < 16; i++) { const u = c - 2.75 + i * 5.5 / 15; fb(ST, fr, u - 0.07, u + 0.07, 14.25, 14.4, 0, 0.12, TRIM); }
      prism(ST, fr, [[c - 2.8, 14.74], [c + 2.8, 14.74], [c, 16.9]], -0.55, 0.0, WALLc);
      for (const s of [-1, 1]) beam(ST, fr.P(c + s * 2.95, 14.8, -0.25), fr.P(c, 17.05, -0.25), 0.75, 0.24, TRIM);
      { const p = fr.P(c, 17.0, -0.25); bx(ST, p[0] - 0.28, p[0] + 0.28, 17.0, 17.4, p[2] - 0.28, p[2] + 0.28, TRIM); lathe(ST, [[0.24, 0], [0.16, 0.4], [0.26, 0.55], [0.1, 1.0], [0.001, 1.15]], p[0], 17.4, p[2], 6, TRIM); }
      for (const s of [-1, 1]) {
        const p = fr.P(c + s * 2.75, 0, 0.18);
        cyl(ST, 0.15, 0.15, 3.3, p[0], 11.1, p[2], 8, TRIM); for (let y = 11.4; y < 14.3; y += 0.45) cyl(ST, 0.19, 0.19, 0.1, p[0], y, p[2], 8, TRIM);
        lathe(ST, [[0.14, 0], [0.26, 0.2], [0.3, 0.38], [0.2, 0.5], [0.001, 0.56]], p[0], 14.4, p[2], 8, TRIM);
        const q = fr.P(c + s * 2.75, 0, -0.2); cyl(ST, 0.02, 0.22, 0.85, q[0], 14.75, q[2], 4, TRIM);
      }
      // urns on pedestals flanking the walk
      for (const s of [-1, 1]) { const p = fr.P(c + s * 2.6, 0, 7.2); bx(ST, p[0] - 0.42, p[0] + 0.42, -0.2, 1.05, p[2] - 0.42, p[2] + 0.42, TRIM); bx(ST, p[0] - 0.5, p[0] + 0.5, 1.05, 1.18, p[2] - 0.5, p[2] + 0.5, TRIM); urn(ST, [p[0], 1.18, p[2]], 1.25, TRIM); colBox(p[0] - 0.45, p[0] + 0.45, p[2] - 0.45, p[2] + 0.45, 2); }
    }
    yield;
    // ---- south porch under the rectangular bay
    {
      bx(ST, -2.85, 3.3, 4.25, 4.62, 27.65, 30.75, TRIM); bx(ST, -2.95, 3.4, 4.6, 4.8, 27.65, 30.85, TRIM);
      for (const [x, z] of [[-2.35, 30.25], [2.8, 30.25], [-2.35, 28.2], [2.8, 28.2]]) {
        bx(ST, x - 0.38, x + 0.38, -0.3, 0.9, z - 0.38, z + 0.38, TRIM); cyl(ST, 0.27, 0.29, 0.16, x, 0.9, z, 10, TRIM);
        cyl(ST, 0.19, 0.22, 3.0, x, 1.06, z, 10, TRIM, true); cyl(ST, 0.28, 0.2, 0.2, x, 4.05, z, 10, TRIM); colBox(x - 0.38, x + 0.38, z - 0.38, z + 0.38, 4);
      }
      const f = frame(-2.75, 27.65, 0, 1); wall(ST, f, 0, 5.95, -0.3, 4.3, [], 0, WALLc); doorUH(f, 2.95, 1.9);
      bx(ST, -2.75, 3.2, -0.3, 0.32, 27.65, 30.65, PLc); bx(ST, -1.6, 2.1, -0.3, 0.16, 30.65, 31.25, PLc);
    }
    yield;
    // collisions and surroundings: shrubs, conifers, bollards with chains along Mathews, the school sign
    { const f = kit.footprint('w138519992'); if (f) kit.collidePoly(f.outer, 14); }
    for (let z = -6.5 + 1.2; z < 15; z += 1.15) shrub(-9.0, z, 0.85, 1.0, [0.86, 0.95, 0.86]);
    for (let z = -13.8; z < -11.6; z += 1.1) shrub(-9.0, z, 0.85, 1.0, [0.86, 0.95, 0.86]);
    for (let z = -12; z < 13; z += 1.3) shrub(9.0, z, 0.8, 1.0, [0.86, 0.95, 0.86]);
    for (const x of [-7.5, -5.5, 5, 7]) shrub(x, 28.7, 0.9, 1.1, [0.84, 0.94, 0.85]);
    tree(-12.5, 25.0, 3.2, 'conifer'); tree(-12.8, 13.5, 2.8, 'conifer'); tree(-13.3, -24, 3.0, 'conifer');
    for (let i = 0; i <= 20; i++) {
      const z = -27 + i * 2.75; cyl(SM, 0.05, 0.06, 0.95, -23.8, 0, z, 5, '#1e2022'); cyl(SM, 0.0, 0.065, 0.08, -23.8, 0.95, z, 5, '#1e2022');
      if (i < 20) for (let k = 0; k < 2; k++) { const za = z + k * 2.75 / 2, zb = z + (k + 1) * 2.75 / 2, ya = 0.82 - 0.16 * Math.sin(Math.PI * k / 2), yb = 0.82 - 0.16 * Math.sin(Math.PI * (k + 1) / 2); beam(SM, [-23.8, ya, za], [-23.8, yb, zb], 0.025, 0.025, '#2a2c2e'); }
    }
    { const x = -19, z = 29.5; for (const dz of [-0.85, 0.85]) bx(SM, x - 0.05, x + 0.05, 0, 1.6, z + dz - 0.05, z + dz + 0.05, '#1c1d1f'); bx(SM, x - 0.06, x + 0.06, 0.55, 1.55, z - 0.95, z + 0.95, '#1b1d20'); bx(SM, x - 0.07, x + 0.07, 1.4, 1.55, z - 0.95, z + 0.95, '#1d3f7a'); }
    bikeRack(11.5, 4.5, 6, Math.PI / 2);
  }
  yield;

  // ======================================================================== Uni High Gymnasium
  site(211.8, -655.7, 0.008);
  {
    const WHT = '#e3e0d7', BRC = '#8e4a38', STN = '#d0c7b2', RFC = '#56595d', CU = '#6a8e80', WOODc = '#8d7d66', X = 8.4, Z = 12.25, EV = 9.4;
    const faces = [[frame(X, Z, 1, 0), 2 * Z, 'e'], [frame(X, -Z, 0, -1), 2 * X, 'n'], [frame(-X, -Z, -1, 0), 2 * Z, 'w'], [frame(-X, Z, 0, 1), 2 * X, 's']];
    for (const [fr, L, k] of faces) {
      const np = k === 'e' || k === 'w' ? 6 : 4, holes = [];
      if (k === 'e' || k === 'w') for (let i = 0; i < np; i++) { const c = (i + 0.5) * L / np; holes.push({ u0: c - 1.3, u1: c + 1.3, y0: 5.6, y1: 8.4, D: 0.2 }); }
      if (k === 'n') for (const u of [2.6, L - 3.2]) holes.push({ u0: u, u1: u + 0.6, y0: 2.9, y1: 8.4, D: 0.2, n: 1 });
      if (k === 's') holes.push({ u0: L / 2 - 0.9, u1: L / 2 + 0.9, y0: 0.0, y1: 2.4, D: 0.15, open: true }, { u0: 2.6, u1: 5.4, y0: 5.6, y1: 8.4, D: 0.2 }, { u0: L - 5.4, u1: L - 2.6, y0: 5.6, y1: 8.4, D: 0.2 });
      wall(SM, fr, 0, L, -0.3, EV, holes, 0, WHT);
      for (const h of holes) if (h.n) { bars(fr, h, '#e9e7e0', -0.17, { tr: [4.3, 5.7, 7.1] }); fb(BK, fr, h.u0 - 0.05, h.u1 + 0.05, 0.8, h.y0 - 0.1, 0.0, 0.035, BRC); fb(SM, fr, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.1, h.y0, 0, 0.1, '#d5d2ca'); }
        else if (!h.open) bars(fr, h, '#3b3f42', -0.17, { mull: 3, tr: [6.5, 7.45] }); else { fq(SM, fr, h.u0, h.u1, 0, 2.4, -0.13, '#efeeea'); fq(GL, fr, h.u0 + 0.2, h.u1 - 0.2, 1.3, 2.1, -0.1); }
      fb(SM, fr, -0.05, L + 0.05, -0.3, 0.8, 0, 0.08, '#a8a69f');
      for (let i = 0; i <= np; i++) { const u = i * L / np; if (k === 'n' && (i === 2)) continue; fb(SM, fr, Math.max(-0.3, u - 0.45), Math.min(L + 0.3, u + 0.45), -0.3, EV + 0.2, 0, 0.3, WHT); }
      fb(SM, fr, -0.3, L + 0.3, EV - 0.35, EV, 0, 0.36, '#d8d5cc');
    }
    // gable roof with solar panels
    const RG = 12.2, hw = X + 0.4;
    gableR(SM, 'z', -Z - 0.35, Z + 0.35, 0, hw, EV - 0.05, RG, RFC, '#c9c7c0');
    for (const [z, d] of [[Z, 1], [-Z, -1]]) tri(SM, [-X, EV - 0.02, z], [X, EV - 0.02, z], [0, RG - 0.12, z], [0, 0, d], WHT);
    for (const s of [-1, 1]) {
      const sl = (RG - EV) / hw, nrm = new V3(s * sl, 1, 0).normalize(), P = (t, z) => { const x = s * (hw - t), y = EV - 0.05 + t * sl; return [x + nrm.x * 0.14, y + nrm.y * 0.14, z]; };
      const slope = Math.hypot(1, sl);
      for (let r = 0; r < 4; r++) { const t0 = (0.9 + r * 1.75) / slope, t1 = t0 + 1.62 / slope;
        for (let i = 0; i < 22; i++) { const z0 = -11.2 + i * 1.02, z1 = z0 + 0.98; quad(GL, P(t0, z0), P(t1, z0), P(t1, z1), P(t0, z1), [nrm.x, nrm.y, 0]); }
        const q = P(t0 - 0.02, 0); beam(SM, [q[0], q[1] - 0.06, -11.25], [q[0], q[1] - 0.06, 11.25], 0.06, 0.06, '#b9bcbd'); }
    }
    // red-brick entrance bay on the north (Stoughton Street) front
    {
      const fr = faces[1][0], B = bump(fr, 6.1, 10.7, 0.5), F = B.F;
      for (const S2 of [B.A, B.B]) wall(BK, S2, 0, 0.5, -0.3, 7.3, [], 0, BRC);
      const door = { u0: 0.95, u1: 3.65, y0: 0.6, y1: 3.0, D: 0.2, open: true }, tr = { u0: 0.95, u1: 3.65, y0: 3.08, y1: 3.6, D: 0.18 }, w1 = { u0: 0.8, u1: 2.15, y0: 4.55, y1: 6.2, D: 0.2 }, w2 = { u0: 2.45, u1: 3.8, y0: 4.55, y1: 6.2, D: 0.2 };
      wall(BK, F, 0, 4.6, -0.3, 7.3, [door, tr, w1, w2], 0, BRC);
      for (const s of [-1, 1]) { const a = s < 0 ? 0.95 : 2.33; fq(SM, F, a, a + 1.32, 0.6, 3.0, -0.18, '#f0efeb'); fq(GL, F, a + 0.25, a + 1.07, 1.35, 2.75, -0.16); bars(F, { u0: a + 0.2, u1: a + 1.12, y0: 0.75, y1: 1.2 }, '#c9c9c4', -0.16); }
      bars(F, tr, '#f0efeb', -0.16, { mull: 5 }); for (const w of [w1, w2]) bars(F, w, '#f0efeb', -0.17, { mull: 1, tr: [5.1, 5.65] });
      fb(SM, F, 0.85, 3.75, 3.6, 3.68, 0, 0.1, STN);
      fb(SM, F, 0.7, 3.9, 3.78, 4.38, 0, 0.06, STN);
      // GYMNASIUM in blocky raised capitals on the stone panel
      const LT = { G: [[1, 1.4, 0, 1.4], [0, 1.4, 0, 0], [0, 0, 1, 0], [1, 0, 1, 0.6], [1, 0.6, 0.5, 0.6]], Y: [[0, 1.4, 0.5, 0.7], [1, 1.4, 0.5, 0.7], [0.5, 0.7, 0.5, 0]], M: [[0, 0, 0, 1.4], [0, 1.4, 0.5, 0.7], [0.5, 0.7, 1, 1.4], [1, 1.4, 1, 0]],
        N: [[0, 0, 0, 1.4], [0, 1.4, 1, 0], [1, 0, 1, 1.4]], A: [[0, 0, 0.5, 1.4], [0.5, 1.4, 1, 0], [0.25, 0.6, 0.75, 0.6]], S: [[1, 1.4, 0, 1.4], [0, 1.4, 0, 0.7], [0, 0.7, 1, 0.7], [1, 0.7, 1, 0], [1, 0, 0, 0]], I: [[0.5, 0, 0.5, 1.4]], U: [[0, 1.4, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1.4]] };
      [...'GYMNASIUM'].forEach((ch, i) => { const u0 = 0.92 + i * 0.32, sx = 0.22, sy = 0.27; for (const [a, b, c2, d] of LT[ch]) beam(SM, F.P(u0 + a * sx, 3.88 + b * sy, 0.08), F.P(u0 + c2 * sx, 3.88 + d * sy, 0.08), 0.045, 0.035, '#b5ab95', F.n); });
      fb(SM, F, -0.08, 4.68, 7.3, 7.5, -0.55, 0.1, STN);
      // copper lanterns
      for (const u of [0.45, 4.15]) {
        fb(SM, F, u - 0.04, u + 0.04, 3.3, 3.4, 0, 0.32, CU); fb(SM, F, u - 0.03, u + 0.03, 3.4, 4.4, 0, 0.05, '#7d8a86');
        const p = F.P(u, 0, 0.34); cyl(SM, 0.13, 0.13, 1.25, p[0], 2.05, p[2], 6, '#d7dcd6'); { const [lx, lz] = W(p[0], p[2]); kit.lamp(lx, 2.68, lz, 0.36, 20); } for (const y of [2.0, 3.25]) cyl(SM, 0.16, 0.16, 0.08, p[0], y, p[2], 6, CU);
        cyl(SM, 0.02, 0.16, 0.25, p[0], 3.33, p[2], 6, CU); cyl(SM, 0.12, 0.01, 0.4, p[0], 1.6, p[2], 6, CU);
      }
      // white piers flanking the brick bay
      for (const [a, b] of [[4.9, 6.1], [10.7, 11.9]]) fb(SM, fr, a, b, -0.3, EV + 0.4, 0, 0.8, WHT);
      // landing, wooden ramp with rails and concrete cheeks
      bx(SM, -2.0, 2.0, -0.3, 0.6, -Z - 2.1, -Z - 0.5, '#b6b3aa');
      const zr0 = -Z - 2.1, zr1 = -Z - 0.75;
      quad(SM, [-2.0, 0.6, zr0], [-2.0, 0.6, zr1], [-9.2, 0.0, zr1], [-9.2, 0.0, zr0], [0, 1, 0], WOODc);
      quad(SM, [-2.0, 0.6, zr0], [-9.2, 0.0, zr0], [-9.2, -0.2, zr0], [-2.0, -0.2, zr0], [0, 0, -1], '#6f624f');
      for (const z of [zr0 + 0.05, zr1 - 0.05]) {
        beam(SM, [-2.0, 1.5, z], [-9.2, 0.9, z], 0.07, 0.09, WOODc); beam(SM, [-2.0, 1.05, z], [-9.2, 0.45, z], 0.05, 0.06, WOODc);
        for (let x = -2.0; x >= -9.2; x -= 1.2) { const y = 0.6 * (x + 9.2) / 7.2; beam(SM, [x, y - 0.1, z], [x, y + 0.95, z], 0.09, 0.09, WOODc); }
      }
      for (const x of [-2.0, 2.0]) bx(SM, x - 0.15, x + 0.15, -0.3, 1.0, -Z - 2.1, -Z - 0.5, '#a9a69c');
      colBox(-9.2, 2.0, -Z - 2.15, -Z - 0.5, 0.7);
    }
    { const f = kit.footprint('w138520030'); if (f) kit.collidePoly(f.outer, 12.4); }
    for (const x of [-7, -5.6]) shrub(x, Z + 1.0, 0.9, 1.0, [0.86, 0.95, 0.86]);
    for (let z = -10; z < 10; z += 2.6) shrub(-X - 1.0, z, 0.8, 0.9, [0.86, 0.95, 0.86]);
  }

  // ---------------------------------------------------------------- collisions on the footprints
  for (const [id, h] of [['w138519996', 21], ['w477622561', 18.3], ['w138520022', 14.8], ['w259492705', 16]]) { const f = kit.footprint(id); if (f) kit.collidePoly(f.outer, h); }

  // ---------------------------------------------------------------- materials and meshes
  const fin = (M) => {
    for (const k in M.t) {
      const T = M.t[k]; if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      if (M !== GL) kit.tint(g, k); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  yield;
  group.add(
    yield* kit.mergeSteps(fin(BK), kit.material({ color: '#ffffff', kind: 0, vertexColors: true })),
    yield* kit.mergeSteps(fin(ST), kit.material({ color: '#ffffff', kind: 1, vertexColors: true })),
    yield* kit.mergeSteps(fin(SM), kit.material({ color: '#ffffff', kind: 2, rough: 0.72, metal: 0.05, vertexColors: true })),
    yield* kit.mergeSteps(fin(GL), kit.material({ color: '#1d262b', kind: 4 })),
    yield* kit.mergeSteps(fin(RF), kit.material({ color: '#ffffff', kind: 6, vertexColors: true })),
  );
  return { object: group };
}
